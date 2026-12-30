import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageLoader } from "@/components/ui/page-loader";
import { ResponsiveTable } from "@/components/ui/responsive-table";
import { inr } from "@/lib/catalog";
import { Pager, crmGet, day, selectClass, type Paged } from "./crm";

type Customer = { key: string; kind: "account" | "guest"; name: string; email: string; phone: string; since: string; blocked: boolean; leads: number; lastLeadAt: string | null; bookings: number; bookedValue: number; paidValue: number };

export function CrmCustomers({ onShowLeads }: Readonly<{ onShowLeads: (customerId: string) => void }>) {
  const [text, setText] = useState("");
  const [f, setF] = useState({ q: "", kind: "", page: 1, limit: 25 });
  const { data, error } = useQuery({ queryKey: ["crm", "customers", f], queryFn: () => crmGet<Paged<Customer>>("customers", f), placeholderData: keepPreviousData });

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <form className="flex min-w-0 flex-1 basis-60 gap-2" onSubmit={(e) => { e.preventDefault(); setF({ ...f, q: text.trim(), page: 1 }); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, phone or email" aria-label="Search customers" />
          <Button type="submit" variant="outline" size="icon" aria-label="Search" className="shrink-0"><Search className="h-4 w-4" /></Button>
        </form>
        <select aria-label="Customer type" className={selectClass} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, page: 1 })}>
          <option value="">All customers</option>
          <option value="account">With an account</option>
          <option value="guest">Sent a request only</option>
        </select>
        <select aria-label="Rows per page" className={selectClass} value={f.limit} onChange={(e) => setF({ ...f, limit: Number(e.target.value), page: 1 })}>
          {[25, 50, 100].map((n) => <option key={n} value={n}>{n} per page</option>)}
        </select>
      </div>
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {!data && !error ? <PageLoader compact /> : null}
      {data ? (
        <>
          <ResponsiveTable minWidth="860px">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  {["Customer", "Contact", "Customer since", "Leads", "Bookings", "Booked value", "Paid", ""].map((h, i) => <th key={h || "action"} className={`px-4 py-3 font-medium ${i >= 3 && i <= 6 ? "text-right" : ""}`}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c.key} className="border-b border-border last:border-0">
                    <td className="px-4 py-3"><span className="font-medium">{c.name}</span><span className="block text-xs text-muted-foreground">{c.blocked ? "Blocked" : c.kind === "account" ? "Has an account" : "Request only"}</span></td>
                    <td className="px-4 py-3">{c.phone ? <a href={`tel:${c.phone}`} className="block text-primary hover:underline">{c.phone}</a> : null}{c.email ? <a href={`mailto:${c.email}`} className="block break-all text-muted-foreground hover:underline">{c.email}</a> : null}</td>
                    <td className="px-4 py-3 text-muted-foreground">{day(c.since)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.leads}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.bookings}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{inr(c.bookedValue)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{inr(c.paidValue)}</td>
                    <td className="px-4 py-3 text-right">{c.leads && c.kind === "account" ? <Button size="sm" variant="outline" onClick={() => onShowLeads(c.key)}>Leads</Button> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length ? <p className="p-8 text-center text-sm text-muted-foreground">No customer matches this search.</p> : null}
          </ResponsiveTable>
          <Pager {...data.pagination} onPage={(page) => setF({ ...f, page })} />
        </>
      ) : null}
    </div>
  );
}
