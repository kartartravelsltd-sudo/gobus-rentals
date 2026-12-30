import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { PageLoader } from "@/components/ui/page-loader";
import { Badge, DataTable, PanelHeader, SearchBox, Two, filterClass, niceDate, usePagedList, type Column, type PageInfo, type Tone } from "@/components/dashboards/list";

export const Route = createFileRoute("/admin/quotes")({
  component: AdminQuotes,
});

type Q = { id: string; vendor: string; route: string; amount: string; status: string; customer: string; phone: string; journeyDate: string; inclusions: string; terms: string; sentAt?: string };

const TONES: Record<string, Tone> = { accepted: "good", declined: "bad", withdrawn: "plain" };

const columns: Column<Q>[] = [
  { head: "Trip", cell: (q) => <Two top={q.route} sub={q.journeyDate ? `Travel ${niceDate(q.journeyDate)}` : ""} /> },
  { head: "Customer", cell: (q) => <Two top={q.customer} sub={q.phone} /> },
  { head: "Operator", cell: (q) => <Two top={q.vendor} sub={q.sentAt ? `Sent ${new Date(q.sentAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}` : ""} /> },
  { head: "Price", cell: (q) => <span className="font-semibold tabular-nums">{q.amount}</span> },
  { head: "Includes and terms", cell: (q) => <span className="text-muted-foreground">{[q.inclusions, q.terms].filter(Boolean).join(". ") || "Not mentioned"}</span> },
  { head: "Status", cell: (q) => <Badge tone={TONES[q.status] ?? "wait"}><span className="capitalize">{q.status}</span></Badge> },
];

function AdminQuotes() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const { data, isLoading, error, isPlaceholderData, pager } = usePagedList<{ quotes: Q[]; pagination: PageInfo }>("admin-quotes", "/api/admin/quotes", { q, status });

  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Quote Monitor">Every price your operators sent to customers.</PanelHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Customer, phone, city or operator" />
        <select aria-label="Quote status" className={filterClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All quotes</option>
          {["pending", "accepted", "declined", "withdrawn"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>
      <DataTable rows={data?.quotes ?? []} columns={columns} rowKey={(row) => row.id} busy={isPlaceholderData} empty={q || status ? "No quotes match." : "No quotes yet."} />
      {pager}
    </div>
  );
}
