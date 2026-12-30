import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, Lock, Unlock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { BOOKING_STATUS, DataTable, PanelHeader, SearchBox, StatusTabs, Two, filterClass, niceDate, shortId, usePagedList, type Column, type PageInfo } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/bookings")({
  component: AdminBookings,
});

type B = {
  id: string;
  customer: string;
  customerEmail?: string;
  customerPhone?: string;
  vendor: string;
  source?: "quote" | "instant" | "crm";
  vendorId?: string | null;
  company?: string | null;
  vehicle?: string;
  route: string;
  journeyDate?: string;
  journeyTime?: string;
  passengers?: number | null;
  paid?: string;
  due?: string;
  amount: string;
  gstAmount: string;
  paymentType: string;
  paymentStatus: string;
  status: string;
  date: string;
  payoutStatus: string;
  vendorPayout: string;
};

type Detail = {
  booking: Record<string, unknown>;
  lead: Record<string, unknown>;
  customer: { name?: string; email?: string; phone?: string } | null;
  vendor: { companyName?: string; phone?: string; email?: string } | null;
  company: { companyName?: string; gstin?: string } | null;
  bus: { name?: string; registrationNumber?: string } | null;
  payments: Array<{ id: string; amount: number; status: string; purpose: string; createdAt?: string }>;
  events: Array<{ id: string; type: string; message: string; createdAt?: string }>;
  driver?: { name?: string; phone?: string };
};

const STATUSES = Object.entries(BOOKING_STATUS).map(([value, s]) => ({ value, label: s.label }));
const SOURCE: Record<string, string> = { quote: "Quotation", instant: "Online booking", crm: "By your team" };

const bookingsNeedOperator = (rows?: B[]) => !!rows?.some((b) => b.source !== "quote");

function AdminBookings() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);

  const { data, isLoading, error, isPlaceholderData, pager } = usePagedList<{ bookings: B[]; counts: Record<string, number>; pagination: PageInfo }>(
    "admin-bookings",
    "/api/admin/bookings",
    { q, status, paymentStatus, from, to },
  );

  const detailQ = useQuery({
    queryKey: ["admin-booking-detail", viewId],
    queryFn: () => api<Detail>(`/api/admin/bookings/${viewId}`),
    enabled: !!viewId,
  });

  const patchMut = useMutation({
    mutationFn: ({ id, status: st }: { id: string; status: string }) =>
      api("/api/admin/bookings/" + id, { method: "PATCH", body: JSON.stringify({ status: st }) }),
    onSuccess: () => {
      toast.success("Booking updated");
      qc.invalidateQueries({ queryKey: ["admin-bookings"] });
      if (viewId) qc.invalidateQueries({ queryKey: ["admin-booking-detail", viewId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const vendorsQ = useQuery({
    queryKey: ["admin-active-vendors"],
    queryFn: () => api<{ vendors: { id: string; name: string; status: string }[] }>("/api/admin/vendors"),
    enabled: bookingsNeedOperator(data?.bookings),
  });
  const assignMut = useMutation({
    mutationFn: ({ id, vendorId }: { id: string; vendorId: string }) =>
      api("/api/admin/bookings/" + id, { method: "PATCH", body: JSON.stringify({ vendorId }) }),
    onSuccess: () => {
      toast.success("Operator assigned and informed");
      qc.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const payoutMut = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "hold" | "release" }) =>
      api("/api/admin/bookings/" + id + "/payout-override", {
        method: "POST",
        body: JSON.stringify({ action }),
      }),
    onSuccess: () => {
      toast.success("Payout override saved");
      qc.invalidateQueries({ queryKey: ["admin-bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  const bookings = data?.bookings ?? [];
  const detail = detailQ.data;

  const filtered = !!(q || status || paymentStatus || from || to);
  const changeStatus = (b: B, next: string) => {
    if (next === "cancelled" && !window.confirm(`Cancel the booking of ${b.customer}, ${b.route}?`)) return;
    patchMut.mutate({ id: b.id, status: next });
  };

  const columns: Column<B>[] = [
    { head: "Booking", cell: (b) => <Two top={<span className="font-mono text-xs">{shortId(b.id)}</span>} sub={<>{b.date}<br />{SOURCE[b.source ?? "quote"]}</>} /> },
    {
      head: "Customer",
      cell: (b) => (
        <Two
          top={b.customer}
          sub={<>
            {b.customerPhone ? <a className="text-primary hover:underline" href={`tel:${b.customerPhone}`}>{b.customerPhone}</a> : null}
            {b.customerEmail ? <span className="block">{b.customerEmail}</span> : null}
            {b.company ? <span className="block">{b.company}</span> : null}
          </>}
        />
      ),
    },
    { head: "Trip", cell: (b) => <Two top={b.route} sub={<>{[niceDate(b.journeyDate), b.journeyTime].filter(Boolean).join(", ")}<br />{[b.vehicle, b.passengers ? `${b.passengers} passengers` : ""].filter(Boolean).join(", ")}</>} /> },
    {
      head: "Operator",
      cell: (b) =>
        b.source !== "quote" && !["completed", "cancelled"].includes(b.status) ? (
          <select
            aria-label="Operator"
            className={`h-9 w-40 rounded-md border bg-background px-2 text-xs ${b.vendorId ? "border-border" : "border-amber-500"}`}
            value={b.vendorId ?? ""}
            disabled={assignMut.isPending}
            onChange={(e) => e.target.value && assignMut.mutate({ id: b.id, vendorId: e.target.value })}
          >
            <option value="">Assign operator…</option>
            {(vendorsQ.data?.vendors ?? []).filter((v) => v.status === "Active" || v.id === b.vendorId).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        ) : b.vendor,
    },
    { head: "Amount", cell: (b) => <Two top={<span className="tabular-nums">{b.amount}</span>} sub={<span className="whitespace-nowrap">Paid {b.paid}<br />{b.due === "₹0" ? "Nothing due" : `Due ${b.due}`}</span>} /> },
    {
      head: "Operator payout",
      cell: (b) => (
        <>
          <Two top={<span className="tabular-nums">{b.vendorPayout}</span>} sub={<span className="capitalize">{b.payoutStatus}</span>} />
          {b.status === "completed" && b.payoutStatus !== "Paid" ? (
            <Button variant="outline" size="sm" className="mt-1 h-8 gap-1 text-xs" type="button" disabled={payoutMut.isPending} onClick={() => payoutMut.mutate({ id: b.id, action: b.payoutStatus === "On hold" ? "release" : "hold" })}>
              {b.payoutStatus === "On hold" ? <><Unlock className="h-3 w-3" /> Release</> : <><Lock className="h-3 w-3" /> Hold</>}
            </Button>
          ) : null}
        </>
      ),
    },
    {
      head: "Status",
      cell: (b) => (
        <div className="flex items-center gap-2 max-md:justify-end">
          <select aria-label={`Status of booking ${shortId(b.id)}`} className="h-9 rounded-md border border-border bg-background px-2 text-xs font-medium" value={b.status} disabled={patchMut.isPending} onChange={(e) => changeStatus(b, e.target.value)}>
            {STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <Button variant="outline" size="sm" type="button" className="gap-1" onClick={() => setViewId(b.id)}><Eye className="h-3.5 w-3.5" /> View</Button>
        </div>
      ),
    },
  ];

  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Bookings">
        Every booking with an accepted price. New enquiries without a price are in <Link to="/admin/leads" className="font-medium text-primary hover:underline">Trip Requests</Link>.
      </PanelHeader>

      <StatusTabs options={[{ value: "", label: "All" }, ...STATUSES]} value={status} counts={data?.counts} onChange={setStatus} />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Name, phone, city or booking ID" />
        <select aria-label="Payment" className={filterClass} value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
          <option value="">All payments</option>
          <option value="paid">Paid in full</option>
          <option value="partial">Partly paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <label className="text-xs text-muted-foreground">Booked from<Input type="date" className="bg-card" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-xs text-muted-foreground">Booked until<Input type="date" className="bg-card" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
        {filtered ? <Button type="button" variant="ghost" onClick={() => { setQ(""); setStatus(""); setPaymentStatus(""); setFrom(""); setTo(""); }}>Clear filters</Button> : null}
      </div>

      <DataTable rows={bookings} columns={columns} rowKey={(b) => b.id} busy={isPlaceholderData} empty={filtered ? "No bookings match these filters." : "No bookings yet. A booking appears here when a customer accepts a quotation."} />
      {pager}

      <Dialog open={!!viewId} onOpenChange={(o) => !o && setViewId(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Booking detail {viewId ? `· ${shortId(viewId)}` : ""}</DialogTitle>
          </DialogHeader>
          {detailQ.isLoading ? (
            <PageLoader compact />
          ) : detail ? (
            <div className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Customer</p>
                  <p className="font-medium">{detail.customer?.name || String(detail.lead?.guestName || "Guest")}</p>
                  <p className="text-muted-foreground">{detail.customer?.email || String(detail.lead?.guestEmail || "")}</p>
                  <p className="text-muted-foreground">{detail.customer?.phone || String(detail.lead?.guestPhone || "")}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Vendor</p>
                  <p className="font-medium">{detail.vendor?.companyName || "—"}</p>
                  <p className="text-muted-foreground">{detail.vendor?.email}</p>
                  <p className="text-muted-foreground">{detail.vendor?.phone}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Company / Driver</p>
                  <p>{detail.company?.companyName || "Retail"}</p>
                  <p className="text-muted-foreground">
                    Driver: {(detail.booking.driver as { name?: string } | undefined)?.name || "—"}{" "}
                    {(detail.booking.driver as { phone?: string } | undefined)?.phone || ""}
                  </p>
                  <p className="text-muted-foreground">Bus: {detail.bus?.name || detail.bus?.registrationNumber || "—"}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Trip</p>
                  <p>
                    {String(detail.lead?.pickup || "")} → {String(detail.lead?.drop || "")}
                  </p>
                  <p className="text-muted-foreground">
                    {niceDate(String(detail.lead?.journeyDate || ""))} {String(detail.lead?.journeyTime || "")}
                    {detail.lead?.passengers ? `, ${detail.lead.passengers} passengers` : ""}
                  </p>
                  <p>
                    Status: {String(detail.booking.displayStatus || detail.booking.rawStatus)} · Pay{" "}
                    {String(detail.booking.paymentStatus)}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 sm:grid-cols-4">
                {([["Price", "subtotal"], ["GST", "gstAmount"], ["Total", "totalWithGst"], ["Paid", "amountPaid"]] as const).map(([name, key]) => (
                  <div key={key}><dt className="text-xs text-muted-foreground">{name}</dt><dd className="font-semibold tabular-nums">₹{Math.round(Number(detail.booking[key] || 0)).toLocaleString("en-IN")}</dd></div>
                ))}
              </dl>

              <div>
                <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">Payment logs</p>
                <ul className="space-y-1">
                  {(detail.payments || []).length === 0 ? (
                    <li className="text-muted-foreground">No payments</li>
                  ) : (
                    detail.payments.map((p) => (
                      <li key={p.id} className="rounded border border-border px-3 py-2 text-xs">
                        ₹{p.amount} · {p.purpose} · {p.status}
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">Timeline</p>
                <ol className="relative space-y-3 border-l border-border pl-4">
                  {(detail.events || []).length === 0 ? (
                    <li className="text-muted-foreground">No events yet</li>
                  ) : (
                    detail.events.map((e) => (
                      <li key={e.id}>
                        <span className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full bg-primary" />
                        <p className="font-medium">{e.message}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {e.type}
                          {e.createdAt ? ` · ${new Date(e.createdAt).toLocaleString("en-IN")}` : ""}
                        </p>
                      </li>
                    ))
                  )}
                </ol>
              </div>
            </div>
          ) : (
            <p className="text-sm text-destructive">Failed to load detail</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
