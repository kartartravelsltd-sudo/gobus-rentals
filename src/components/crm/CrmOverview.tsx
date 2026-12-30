import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageLoader } from "@/components/ui/page-loader";
import { inr } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { LeadDialog } from "./LeadDialog";
import { STAGES, STAGE_LABEL, boxClass, crmGet, when, type CrmLead, type Stage } from "./crm";

type Dash = { stages: Record<Stage, number>; total: number; dueCount: number; followUps: CrmLead[]; unassigned: number; pipelineValue: number };

export function CrmOverview({ owner = false }: Readonly<{ owner?: boolean }>) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, error } = useQuery({ queryKey: ["crm", "dashboard"], queryFn: () => crmGet<Dash>("dashboard") });
  if (error) return <p className="text-sm text-destructive">{(error as Error).message}</p>;
  if (!data) return <PageLoader compact />;
  const cards = [
    [owner ? "All leads" : "My leads", data.total],
    ["Follow-ups due today", data.dueCount],
    owner ? ["Not assigned yet", data.unassigned] : ["Deals booked", data.stages.won],
    ["Value of open leads", inr(data.pipelineValue)],
  ];
  const most = Math.max(1, ...STAGES.map((s) => data.stages[s]));

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className={cn(boxClass, "p-4")}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={cn(boxClass, "p-5")}>
          <h2 className="mb-4 font-display font-semibold">Leads by stage</h2>
          <ul className="space-y-3 text-sm">
            {STAGES.map((s) => (
              <li key={s} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-3">
                <span>{STAGE_LABEL[s]}</span>
                <span className="h-2.5 rounded-full bg-muted" aria-hidden><span className="block h-full rounded-full bg-primary" style={{ width: `${(data.stages[s] / most) * 100}%` }} /></span>
                <span className="text-right font-semibold tabular-nums">{data.stages[s]}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={cn(boxClass, "p-5")}>
          <h2 className="mb-2 font-display font-semibold">Call these people today</h2>
          {data.followUps.length ? (
            <ul className="divide-y divide-border text-sm">
              {data.followUps.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => setOpenId(l.id)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:text-primary">
                    <span className="min-w-0"><span className="block truncate font-medium">{l.name}</span><span className="block truncate text-muted-foreground">{l.pickup} → {l.drop}</span></span>
                    <span className="shrink-0 text-right text-xs text-muted-foreground">{when(l.nextFollowUpAt)}{owner && l.assignedTo ? <span className="block">{l.assignedTo.name}</span> : null}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="py-4 text-sm text-muted-foreground">No follow-up is due today.</p>}
        </section>
      </div>
      <LeadDialog id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
