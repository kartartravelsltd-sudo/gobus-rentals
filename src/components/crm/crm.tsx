import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export type Stage = "new" | "contacted" | "follow_up" | "negotiating" | "lost" | "won";
export type ContactType = "call" | "whatsapp" | "email" | "meeting" | "note";

export type CrmLead = {
  id: string; name: string; phone: string; email: string; hasAccount: boolean;
  pickup: string; drop: string; journeyDate: string; journeyTime: string; returnDate: string; passengers: number; busType: string; purpose: string; notes: string;
  source: string; createdAt: string; stage: Stage; assignedTo: { id: string; name: string } | null;
  budget: number | null; dealValue: number | null; nextFollowUpAt: string | null; lastContactAt: string | null; lostReason: string;
};
export type LeadDetail = {
  lead: CrmLead;
  activities: { id: string; type: ContactType | "update" | "assignment" | "booking"; note: string; by: string; at: string; nextFollowUpAt: string | null }[];
  booking: { id: string; status: string; price: number; gst: number; total: number; paid: number } | null;
  quotes: { id: string; vendor: string; amount: number; status: string }[];
};
export type Paged<T> = { items: T[]; pagination: { total: number; page: number; limit: number; pages: number } };
export type Staff = { id: string; name: string; email: string; phone: string; designation: string; blocked: boolean; leads: number; joinedAt: string };

export const STAGE_LABEL: Record<Stage, string> = { new: "New", contacted: "Contacted", follow_up: "Follow-up", negotiating: "Negotiating", won: "Booked", lost: "Lost" };
export const STAGES = Object.keys(STAGE_LABEL) as Stage[];
const STAGE_COLOR: Record<Stage, string> = {
  new: "bg-primary/10 text-primary",
  contacted: "bg-sky-100 text-sky-800",
  follow_up: "bg-amber-100 text-amber-900",
  negotiating: "bg-violet-100 text-violet-800",
  won: "bg-emerald-100 text-emerald-800",
  lost: "bg-muted text-muted-foreground",
};
export const CONTACT_LABEL: Record<ContactType, string> = { call: "Call", whatsapp: "WhatsApp", email: "Email", meeting: "Meeting", note: "Note only" };
export const SOURCE_LABEL: Record<string, string> = { form: "Website form", chatbot: "Website chat", instant: "Online booking", crm: "Added by team", package: "Itinerary package" };

export const crmGet = <T,>(path: string, params: Record<string, string | number | undefined> = {}) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]));
  return api<T>(`/api/crm/${path}${q.size ? `?${q}` : ""}`);
};
export const crmSend = <T,>(method: "POST" | "PATCH", path: string, body: unknown) => api<T>(`/api/crm/${path}`, { method, body: JSON.stringify(body) });

export const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");
export const day = (v?: string | null) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-IN", { dateStyle: "medium" }) : v || "";
};

export function StageBadge({ stage }: Readonly<{ stage: Stage }>) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", STAGE_COLOR[stage])}>{STAGE_LABEL[stage]}</span>;
}

export function Pager({ page, pages, total, onPage }: Readonly<{ page: number; pages: number; total: number; onPage: (p: number) => void }>) {
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{total.toLocaleString("en-IN")} in total</span>
      {pages > 1 ? (
        <span className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(1)}>First</Button>
          <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
          <span className="tabular-nums">Page {page} of {pages}</span>
          <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
          <Button type="button" variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(pages)}>Last</Button>
        </span>
      ) : null}
    </nav>
  );
}

export const boxClass = "rounded-xl border border-border bg-card";
export const selectClass = "h-10 rounded-md border border-input bg-background px-3 text-sm";
