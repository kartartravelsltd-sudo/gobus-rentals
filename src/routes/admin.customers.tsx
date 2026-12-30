import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Eye, Ban } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { Badge, BookingBadge, DataTable, PanelHeader, SearchBox, Two, filterClass, niceDate, shortId, usePagedList, type Column, type PageInfo } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

type C = {
  id: string;
  name: string;
  email: string;
  phone: string;
  bookings: number;
  paid: string;
  joined: string;
  status: string;
  blocked: boolean;
};

type Booking = { id: string; route: string; journeyDate: string; amount: string; paid: string; status: string };

function CustomerBookings({ id }: Readonly<{ id: string }>) {
  const { data, error, pager } = usePagedList<{ bookings: Booking[]; pagination: PageInfo }>("admin-bookings", "/api/admin/bookings", { customerId: id });
  if (error) return <p className="text-sm text-destructive">{(error as Error).message}</p>;
  if (!data) return <PageLoader compact />;
  if (!data.bookings.length) return <p className="text-sm text-muted-foreground">No bookings yet.</p>;
  return (
    <>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {data.bookings.map((b) => (
          <li key={b.id} className="flex flex-wrap items-start justify-between gap-2 p-3 text-sm">
            <span><Two top={b.route} sub={`${shortId(b.id)}${b.journeyDate ? `, travel ${niceDate(b.journeyDate)}` : ""}`} /></span>
            <span className="text-right"><Two top={b.amount} sub={`Paid ${b.paid}`} /><BookingBadge status={b.status} /></span>
          </li>
        ))}
      </ul>
      {data.pagination.pages > 1 ? pager : null}
    </>
  );
}

function AdminCustomers() {
  const qc = useQueryClient();
  const [view, setView] = useState<C | null>(null);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const { data, isLoading, error, isPlaceholderData, pager } = usePagedList<{ users: C[]; pagination: PageInfo }>("admin-users", "/api/admin/users", { q, status });

  const blockMut = useMutation({
    mutationFn: ({ id, blocked }: { id: string; blocked: boolean }) =>
      api("/api/admin/users/" + id, { method: "PATCH", body: JSON.stringify({ blocked }) }),
    onSuccess: () => {
      toast.success("User updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  const customers = data?.users ?? [];

  const columns: Column<C>[] = [
    { head: "Customer", cell: (c) => <Two top={c.name || "No name"} sub={`Joined ${c.joined}`} /> },
    { head: "Contact", cell: (c) => <Two top={c.phone ? <a className="text-primary hover:underline" href={`tel:${c.phone}`}>{c.phone}</a> : "No phone"} sub={<a className="break-all hover:underline" href={`mailto:${c.email}`}>{c.email}</a>} /> },
    { head: "Bookings", cell: (c) => <span className="tabular-nums">{c.bookings}</span> },
    { head: "Paid so far", cell: (c) => <span className="tabular-nums">{c.paid}</span> },
    { head: "Status", cell: (c) => <Badge tone={c.blocked ? "bad" : "good"}>{c.status}</Badge> },
    {
      head: "Actions",
      cell: (c) => (
        <div className="flex gap-2 max-md:justify-end">
          <Button variant="outline" size="sm" type="button" className="gap-1" onClick={() => setView(c)}><Eye className="h-3.5 w-3.5" /> View</Button>
          <Button variant="outline" size="sm" type="button" className="gap-1 text-destructive" disabled={blockMut.isPending} onClick={() => (c.blocked || window.confirm(`Block ${c.name || c.email}? They will not be able to log in.`)) && blockMut.mutate({ id: c.id, blocked: !c.blocked })}><Ban className="h-3.5 w-3.5" /> {c.blocked ? "Unblock" : "Block"}</Button>
        </div>
      ),
    },
  ];

  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Customers">
        Everyone with a customer account. People who only sent a request are in the <Link to="/admin/crm" className="font-medium text-primary hover:underline">CRM</Link>.
      </PanelHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Name, phone or email" />
        <select aria-label="Account status" className={filterClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All accounts</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>
      <DataTable rows={customers} columns={columns} rowKey={(c) => c.id} busy={isPlaceholderData} empty={q || status ? "No customers match." : "No customer accounts yet."} />
      {pager}

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{view?.name || "Customer"}</DialogTitle>
          </DialogHeader>
          {view ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{view.phone || "No phone"}<br />{view.email}<br />Joined {view.joined}</p>
              <h3 className="font-semibold">Bookings ({view.bookings})</h3>
              <CustomerBookings key={view.id} id={view.id} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
