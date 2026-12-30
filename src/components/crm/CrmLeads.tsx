import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { TextField } from "@/components/dashboards/AdminFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { inr, isoDay } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { LeadDialog } from "./LeadDialog";
import { Pager, SOURCE_LABEL, STAGES, STAGE_LABEL, StageBadge, boxClass, crmGet, crmSend, day, selectClass, when, type CrmLead, type LeadDetail, type Paged, type Staff } from "./crm";

/** One list for both panels. The server decides which leads each person may see. */
export function CrmLeads({ owner = false, customerId, onClearCustomer }: Readonly<{ owner?: boolean; customerId?: string; onClearCustomer?: () => void }>) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState({ stage: "", followUp: "", assigned: "", limit: "25" });
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [target, setTarget] = useState("");
  const params = { ...filter, q, page, customerId };
  const { data, error, isFetching } = useQuery({ queryKey: ["crm", "leads", params], queryFn: () => crmGet<Paged<CrmLead>>("leads", params), placeholderData: keepPreviousData });
  const { data: staff } = useQuery({ queryKey: ["crm", "staff"], queryFn: () => crmGet<{ staff: Staff[] }>("staff"), enabled: owner });
  const active = (staff?.staff ?? []).filter((s) => !s.blocked);
  const change = (patch: Partial<typeof filter>) => { setFilter((f) => ({ ...f, ...patch })); setPage(1); setPicked([]); };
  const goTo = (p: number) => { setPage(p); setPicked([]); };

  const assign = useMutation({
    mutationFn: () => crmSend<{ updated: number }>("POST", "leads/assign", { leadIds: picked, staffId: target === "none" ? null : target }),
    onSuccess: (r) => {
      toast.success(r.updated ? `${r.updated} ${r.updated === 1 ? "lead" : "leads"} updated` : "These leads already had this person");
      setPicked([]);
      void qc.invalidateQueries({ queryKey: ["crm"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const items = data?.items ?? [];
  const allPicked = items.length > 0 && picked.length === items.length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <form className="flex min-w-0 flex-1 basis-60 gap-2" onSubmit={(e) => { e.preventDefault(); setQ(text.trim()); goTo(1); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, phone, email or city" aria-label="Search leads" />
          <Button type="submit" variant="outline" size="icon" aria-label="Search" className="shrink-0"><Search className="h-4 w-4" /></Button>
        </form>
        <select aria-label="Stage" className={selectClass} value={filter.stage} onChange={(e) => change({ stage: e.target.value })}>
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
        </select>
        <select aria-label="Follow-up" className={selectClass} value={filter.followUp} onChange={(e) => change({ followUp: e.target.value })}>
          <option value="">Any follow-up</option>
          <option value="due">Due today or late</option>
        </select>
        {owner ? (
          <select aria-label="Assigned to" className={selectClass} value={filter.assigned} onChange={(e) => change({ assigned: e.target.value })}>
            <option value="">Everyone</option>
            <option value="none">Not assigned</option>
            {(staff?.staff ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        ) : null}
        <Button type="button" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden /> Add lead</Button>
      </div>

      {customerId ? <p className="mb-3 text-sm">Showing one customer. <button type="button" className="font-semibold text-primary underline" onClick={onClearCustomer}>Show all leads</button></p> : null}

      {owner ? (
        <div className={cn(boxClass, "mb-3 flex flex-wrap items-center gap-3 px-4 py-2 text-sm")}>
          <label className="flex min-h-9 cursor-pointer items-center gap-2">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={allPicked} disabled={!items.length} onChange={() => setPicked(allPicked ? [] : items.map((l) => l.id))} />
            {picked.length ? `${picked.length} selected` : "Select all on this page"}
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select aria-label="Assign selected leads to" className={selectClass} value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Assign to…</option>
              {active.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              <option value="none">Remove assignment</option>
            </select>
            <Button type="button" disabled={!picked.length || !target || assign.isPending} loading={assign.isPending} onClick={() => assign.mutate()}>Assign</Button>
          </div>
          {staff && !active.length ? <p className="w-full text-muted-foreground">Add your first staff member in the Staff page to assign leads.</p> : null}
        </div>
      ) : null}

      {!data && !error ? <PageLoader compact /> : null}
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {data && !items.length ? <p className={cn(boxClass, "p-8 text-center text-sm text-muted-foreground")}>{owner ? "No leads match this search." : "No leads here. New leads appear when the office assigns them to you."}</p> : null}

      <ul className={cn("space-y-2", isFetching && "opacity-70")}>
        {items.map((l) => {
          const late = l.nextFollowUpAt && new Date(l.nextFollowUpAt) < new Date() && l.stage !== "won";
          return (
            <li key={l.id} className={cn(boxClass, "flex items-start gap-3 p-4 hover:border-primary/50")}>
              {owner ? <input type="checkbox" aria-label={`Select ${l.name}`} className="mt-1 h-4 w-4 shrink-0 accent-primary" checked={picked.includes(l.id)} onChange={() => setPicked((p) => (p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]))} /> : null}
              <button type="button" onClick={() => setOpenId(l.id)} className="grid min-w-0 flex-1 gap-x-4 gap-y-1 text-left text-sm md:grid-cols-[1.2fr_1.6fr_1fr_7rem]">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-foreground">{l.name}</span>
                  <span className="block truncate text-muted-foreground">{l.phone || l.email || "No contact"}</span>
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2">{l.pickup} → {l.drop}</span>
                  <span className="block text-muted-foreground">{day(l.journeyDate)}, {l.passengers} people · {SOURCE_LABEL[l.source] ?? l.source}</span>
                </span>
                <span className="min-w-0">
                  <span className="block">{l.dealValue != null ? `Price ${inr(l.dealValue)}` : l.budget != null ? `Budget ${inr(l.budget)}` : <span className="text-muted-foreground">No budget yet</span>}</span>
                  {l.nextFollowUpAt ? <span className={cn("block text-muted-foreground", late && "font-medium text-destructive")}>{late ? "Late: " : "Next: "}{when(l.nextFollowUpAt)}</span> : null}
                </span>
                <span className="flex items-center gap-2 md:flex-col md:items-end">
                  <StageBadge stage={l.stage} />
                  {owner ? <span className="text-xs text-muted-foreground">{l.assignedTo?.name ?? "Not assigned"}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {data ? <Pager {...data.pagination} onPage={goTo} /> : null}

      <LeadDialog id={openId} onClose={() => setOpenId(null)} />
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Add lead</DialogTitle><DialogDescription>For phone calls and walk-in customers.</DialogDescription></DialogHeader>
          <AddLead onDone={(id) => { setAdding(false); setOpenId(id); void qc.invalidateQueries({ queryKey: ["crm"] }); }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AddLead({ onDone }: Readonly<{ onDone: (id: string) => void }>) {
  const [f, setF] = useState({ guestName: "", guestPhone: "", guestEmail: "", pickup: "", drop: "", journeyDate: isoDay(1), journeyTime: "", passengers: "", busType: "", budget: "", notes: "" });
  const set = (key: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [key]: v }));
  const save = useMutation({
    mutationFn: () => crmSend<LeadDetail>("POST", "leads", f),
    onSuccess: (d) => { toast.success("Lead added"); onDone(d.lead.id); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Name" required value={f.guestName} onChange={set("guestName")} />
        <TextField label="Phone" type="tel" required value={f.guestPhone} onChange={set("guestPhone")} />
        <TextField label="Email" type="email" value={f.guestEmail} onChange={set("guestEmail")} />
        <TextField label="Customer budget (₹)" type="number" value={f.budget} onChange={set("budget")} />
        <TextField label="Pickup" required value={f.pickup} onChange={set("pickup")} />
        <TextField label="Drop" required value={f.drop} onChange={set("drop")} />
        <TextField label="Travel date" type="date" required value={f.journeyDate} onChange={set("journeyDate")} />
        <TextField label="Pickup time" type="time" value={f.journeyTime} onChange={set("journeyTime")} />
        <TextField label="People" type="number" required value={f.passengers} onChange={set("passengers")} />
        <TextField label="Vehicle" value={f.busType} onChange={set("busType")} placeholder="Tempo traveller" />
      </div>
      <TextField label="Notes" area={2} value={f.notes} onChange={set("notes")} />
      <Button type="submit" disabled={save.isPending} loading={save.isPending}>Add lead</Button>
    </form>
  );
}
