import { useEffect, useState, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export type PageInfo = { total: number; page: number; limit: number; pages: number };

/** Loads one page of an admin list. Typing in a filter waits a moment, then starts again at page 1. */
export function usePagedList<T extends { pagination: PageInfo }>(key: string, path: string, filters: Record<string, string | undefined> = {}, pageSize = 25) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(pageSize);
  const wanted = new URLSearchParams(Object.entries(filters).filter((e): e is [string, string] => !!e[1]?.trim())).toString();
  const [active, setActive] = useState(wanted);

  useEffect(() => {
    if (wanted === active) return;
    const timer = setTimeout(() => { setActive(wanted); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [wanted, active]);

  const query = useQuery({
    queryKey: [key, active, page, limit],
    queryFn: () => api<T>(`${path}?${new URLSearchParams([...new URLSearchParams(active), ["page", String(page)], ["limit", String(limit)]])}`),
    placeholderData: keepPreviousData,
  });

  // The last page can disappear after a delete or a status change.
  const pages = query.data?.pagination.pages;
  useEffect(() => { if (pages && !query.isPlaceholderData && page > pages) setPage(pages); }, [pages, page, query.isPlaceholderData]);

  const pager = query.data ? (
    <Pager
      {...query.data.pagination}
      onPage={(p) => { setPage(p); document.getElementById("panel-main")?.scrollIntoView({ block: "start" }); }}
      onLimit={(n) => { setLimit(n); setPage(1); }}
    />
  ) : null;
  return { ...query, pager };
}

const pageNumbers = (page: number, pages: number) => {
  const near = [1, page - 1, page, page + 1, pages].filter((p, i, all) => p >= 1 && p <= pages && all.indexOf(p) === i).sort((a, b) => a - b);
  return near.flatMap((p, i) => (i && p - near[i - 1] > 1 ? [0, p] : [p]));
};

export function Pager({ page, pages, total, limit, onPage, onLimit }: Readonly<PageInfo & { onPage: (p: number) => void; onLimit?: (n: number) => void }>) {
  const from = total ? (page - 1) * limit + 1 : 0;
  const count = (n: number) => n.toLocaleString("en-IN");
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="tabular-nums">Showing {count(from)} to {count(Math.min(page * limit, total))} of {count(total)}</span>
        {onLimit ? (
          <label className="flex items-center gap-2">
            Rows
            <select className="h-9 rounded-md border border-input bg-card px-2 text-foreground" value={limit} onChange={(e) => onLimit(Number(e.target.value))}>
              {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      {pages > 1 ? (
        <span className="flex items-center gap-1">
          <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          {pageNumbers(page, pages).map((p, i) => p ? (
            <Button key={p} type="button" variant={p === page ? "default" : "ghost"} aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`} className="h-9 min-w-9 px-2 tabular-nums" onClick={() => onPage(p)}>{p}</Button>
          ) : <span key={`gap-${i}`} aria-hidden className="px-1">…</span>)}
          <Button type="button" variant="outline" size="icon" className="h-9 w-9" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
        </span>
      ) : null}
    </nav>
  );
}

export function PanelHeader({ title, children, action }: Readonly<{ title: string; children?: ReactNode; action?: ReactNode }>) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">{title}</h1>
        {children ? <p className="mt-1 text-sm text-muted-foreground">{children}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function SearchBox({ value, onChange, placeholder, className }: Readonly<{ value: string; onChange: (v: string) => void; placeholder: string; className?: string }>) {
  return (
    <div className={cn("relative w-full sm:w-80", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="bg-card pl-9" />
    </div>
  );
}

export const filterClass = "h-10 rounded-md border border-input bg-card px-3 text-sm text-foreground";

/** Filter buttons with the number of rows behind each one. */
export function StatusTabs({ options, value, counts, onChange }: Readonly<{ options: { value: string; label: string }[]; value: string; counts?: Record<string, number>; onChange: (v: string) => void }>) {
  const all = Object.values(counts ?? {}).reduce((sum, n) => sum + n, 0);
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border" role="group" aria-label="Status">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium", value === o.value ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
        >
          {o.label}
          {counts ? <span className="rounded-full bg-muted px-2 text-xs tabular-nums text-foreground">{(o.value ? counts[o.value] ?? 0 : all).toLocaleString("en-IN")}</span> : null}
        </button>
      ))}
    </div>
  );
}

const TONE = {
  good: "bg-emerald-100 text-emerald-800",
  info: "bg-primary/10 text-primary",
  wait: "bg-amber-100 text-amber-900",
  bad: "bg-red-100 text-red-800",
  plain: "bg-muted text-foreground",
};
export type Tone = keyof typeof TONE;
export function Badge({ tone = "plain", children }: Readonly<{ tone?: Tone; children: ReactNode }>) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[tone])}>{children}</span>;
}

export const BOOKING_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending_payment: { label: "Pending payment", tone: "wait" },
  confirmed: { label: "Confirmed", tone: "info" },
  on_trip: { label: "On trip", tone: "info" },
  completed: { label: "Completed", tone: "good" },
  cancelled: { label: "Cancelled", tone: "bad" },
};
export function BookingBadge({ status }: Readonly<{ status: string }>) {
  const s = BOOKING_STATUS[status];
  return <Badge tone={s?.tone}>{s?.label ?? status}</Badge>;
}

export type Column<T> = { head: string; cell: (row: T) => ReactNode; className?: string };

/** A table on wide screens; on phones every row becomes a card with labels, so nothing is cut off. */
export function DataTable<T>({ rows, columns, rowKey, empty, busy }: Readonly<{ rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; empty: string; busy?: boolean }>) {
  if (!rows.length) return <p className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className={cn("transition-opacity md:overflow-x-auto md:rounded-xl md:border md:border-border md:bg-card", busy && "opacity-60")} aria-busy={busy}>
      <table className="w-full text-sm max-md:block">
        <thead className="max-md:sr-only">
          <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
            {columns.map((c) => <th key={c.head} scope="col" className={cn("whitespace-nowrap px-4 py-3 font-medium", c.className)}>{c.head}</th>)}
          </tr>
        </thead>
        <tbody className="max-md:block max-md:space-y-3">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-border max-md:block max-md:rounded-xl max-md:border max-md:bg-card max-md:p-3 md:border-b md:last:border-0 md:hover:bg-muted/40">
              {columns.map((c) => (
                <td key={c.head} data-label={c.head} className={cn("align-top md:px-4 md:py-3 max-md:flex max-md:items-start max-md:justify-between max-md:gap-4 max-md:py-1.5 max-md:text-right max-md:before:shrink-0 max-md:before:text-left max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]", c.className)}>
                  <div className="min-w-0 break-words">{c.cell(row)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A main line with a smaller line under it. */
export function Two({ top, sub }: Readonly<{ top: ReactNode; sub?: ReactNode }>) {
  return <><div className="font-medium text-foreground">{top}</div>{sub ? <div className="text-xs text-muted-foreground">{sub}</div> : null}</>;
}

/** "2026-12-30" as "30 Dec 2026"; other text is shown as it is. */
export const niceDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : v || "");

export const shortId = (id: string) => id.slice(-8).toUpperCase();
