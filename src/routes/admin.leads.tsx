import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelHeader, SearchBox, usePagedList, type PageInfo } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";
import { panelPage } from "@/lib/panel-page";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/leads")({
  component: AdminLeads,
});

type LeadQuote = { id: string; vendor: string; amount: string; inclusions: string; terms: string; status: string };
type Lead = {
  id: string;
  customer: string;
  phone: string;
  email: string;
  company: string;
  from: string;
  to: string;
  date: string;
  time: string;
  returnDate: string;
  passengers: number;
  bus: string;
  purpose: string;
  notes: string;
  source: string;
  receivedAt: string;
  status: string;
  bookingId: string | null;
  quotes: LeadQuote[];
};
type Res = { leads: Lead[]; pagination: PageInfo };

const FILTERS = [
  ["", "All"],
  ["waiting", "Waiting for quotes"],
  ["quoted", "Quotes received"],
  ["booked", "Booked"],
] as const;

const SOURCES: Record<string, string> = { form: "Website form", chatbot: "Chat", instant: "Online booking", crm: "Added by team", package: "Itinerary package" };
const QUOTE_STATUS: Record<string, string> = { pending: "Waiting for customer", accepted: "Chosen by customer", declined: "Not chosen", withdrawn: "Withdrawn" };

function AdminLeads() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const { data, isLoading, error, pager } = usePagedList<Res>("admin-leads", "/api/admin/leads", { status, q });

  return (
    <div className={panelPage.standard}>
      <PanelHeader title="Trip Requests">Every request from the website and chat, with the quotations each one received.</PanelHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {FILTERS.map(([value, label]) => (
          <Button key={value} type="button" size="sm" variant={status === value ? "default" : "outline"} onClick={() => setStatus(value)}>
            {label}
          </Button>
        ))}
        <SearchBox value={q} onChange={setQ} placeholder="Name, phone or city" className="sm:ml-auto sm:w-72" />
      </div>

      {isLoading ? <PageLoader label="Loading requests…" /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {data && !data.leads.length ? (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">No requests here yet.</p>
      ) : null}

      <div className="space-y-4">
        {data?.leads.map((lead) => (
          <article key={lead.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-foreground">{lead.from} → {lead.to}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {lead.date} {lead.time}
                  {lead.returnDate ? `, return ${lead.returnDate}` : ""} · {lead.passengers} passengers{lead.bus ? ` · ${lead.bus}` : ""}
                  {lead.purpose ? ` · ${lead.purpose}` : ""}
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{lead.status}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span className="font-medium text-foreground">{lead.customer}{lead.company ? ` (${lead.company})` : ""}</span>
              {lead.phone ? <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Phone className="h-3.5 w-3.5" />{lead.phone}</a> : null}
              {lead.email ? <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Mail className="h-3.5 w-3.5" />{lead.email}</a> : null}
              <span className="text-muted-foreground">{SOURCES[lead.source] ?? lead.source}, {new Date(lead.receivedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            </div>
            {lead.notes ? <p className="mt-2 text-sm text-muted-foreground">Note: {lead.notes}</p> : null}

            {lead.quotes.length ? (
              <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
                {lead.quotes.map((quote) => (
                  <li key={quote.id} className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 text-sm", quote.status === "accepted" && "bg-primary/5")}>
                    <span className="min-w-0">
                      <span className="font-medium text-foreground">{quote.vendor}</span>
                      {quote.inclusions ? <span className="block text-xs text-muted-foreground">Includes: {quote.inclusions}</span> : null}
                      {quote.terms ? <span className="block text-xs text-muted-foreground">Terms: {quote.terms}</span> : null}
                    </span>
                    <span className="text-right">
                      <span className="font-semibold text-foreground">{quote.amount}</span>
                      <span className="block text-xs text-muted-foreground">{QUOTE_STATUS[quote.status] ?? quote.status}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {lead.bookingId ? (
              <Button asChild variant="outline" size="sm" className="mt-4"><Link to="/admin/bookings">Open bookings</Link></Button>
            ) : null}
          </article>
        ))}
      </div>

      {data?.leads.length ? pager : null}
    </div>
  );
}
