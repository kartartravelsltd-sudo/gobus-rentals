import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PageLoader } from "@/components/ui/page-loader";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import { inr, isoDay } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { boxClass, crmGet, selectClass, type ContactType, type Stage } from "./crm";

type Row = { id: string; name: string; designation: string; blocked: boolean; leads: number; stages: Record<Stage, number>; activity: Record<ContactType, number>; bookings: number; bookedValue: number; paidValue: number; conversion: number };

const COLUMNS: [string, (r: Row) => string | number][] = [
  ["Leads", (r) => r.leads],
  ["Calls", (r) => r.activity.call],
  ["WhatsApp", (r) => r.activity.whatsapp],
  ["Emails, meetings", (r) => r.activity.email + r.activity.meeting],
  ["Lost", (r) => r.stages.lost],
  ["Deals booked", (r) => r.bookings],
  ["Booked value", (r) => inr(r.bookedValue)],
  ["Paid", (r) => inr(r.paidValue)],
  ["Leads booked", (r) => `${r.conversion}%`],
];

export function CrmReport({ owner = false }: Readonly<{ owner?: boolean }>) {
  const [from, setFrom] = useState(`${isoDay().slice(0, 8)}01`);
  const [to, setTo] = useState(isoDay());
  const { data, error } = useQuery({ queryKey: ["crm", "report", from, to], queryFn: () => crmGet<{ rows: Row[] }>("report", { from, to }), placeholderData: keepPreviousData });
  const rows = data?.rows ?? [];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="space-y-1"><span className="block text-muted-foreground">From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={selectClass} /></label>
        <label className="space-y-1"><span className="block text-muted-foreground">To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={selectClass} /></label>
      </div>
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {!data && !error ? <PageLoader compact /> : null}
      {data && !rows.length ? <p className={cn(boxClass, "p-8 text-center text-sm text-muted-foreground")}>No staff yet. Add a staff member to see their report.</p> : null}
      {rows.length && owner ? (
        <ResponsiveTable minWidth="900px">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="px-3 py-3 text-left font-medium">Staff</th>{COLUMNS.map(([h]) => <th key={h} className="px-3 py-3 text-right font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-3"><span className="font-medium">{r.name}</span><span className="block text-xs text-muted-foreground">{r.blocked ? "Blocked" : r.designation}</span></td>
                  {COLUMNS.map(([h, get]) => <td key={h} className="px-3 py-3 text-right tabular-nums">{get(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      ) : null}
      {rows.length && !owner ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {COLUMNS.map(([h, get]) => <div key={h} className={cn(boxClass, "p-4")}><dt className="text-sm text-muted-foreground">{h}</dt><dd className="mt-1 font-display text-xl font-bold tabular-nums">{get(rows[0])}</dd></div>)}
        </dl>
      ) : null}
      <p className="mt-3 text-xs text-muted-foreground">Leads are counted by the day they arrived. Calls, messages and deals are counted by the day they happened.</p>
    </div>
  );
}
