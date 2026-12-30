import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { Badge, DataTable, PanelHeader, SearchBox, StatusTabs, Two, usePagedList, type Column, type PageInfo, type Tone } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/payments")({
  component: AdminPayments,
});

type P = {
  id: string;
  booking: string;
  customer: string;
  vendor: string;
  amount: string;
  commission: string;
  payout: string;
  status: string;
  date: string;
  bookingId: string;
  paid: string;
  refunded: string;
  refundableAmount: number;
};

type Counts = Partial<Record<"pending" | "ready" | "paid" | "held" | "refunded", number>>;
type Res = { payments: P[]; counts: Counts; pagination: PageInfo };

const TABS = [{ value: "", label: "All" }, { value: "pending", label: "Payout pending" }, { value: "paid", label: "Payout paid" }, { value: "held", label: "On hold" }, { value: "refunded", label: "Refunded" }];
const TONES: Record<string, Tone> = { Paid: "good", Pending: "wait", "On hold": "bad", Refunded: "plain" };

function AdminPayments() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const { data, isLoading, error, isPlaceholderData, pager } = usePagedList<Res>("admin-payments", "/api/admin/payments", { q, status });

  const refundMut = useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      api("/api/admin/payments/" + id + "/refund", { method: "POST", body: JSON.stringify({ amount }) }),
    onSuccess: () => {
      toast.success("Refund sent to the customer through Razorpay");
      qc.invalidateQueries({ queryKey: ["admin-payments"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const askRefund = (p: P) => {
    const answer = window.prompt(
      `Refund how much for booking ${p.booking}? This sends real money back through Razorpay and cannot be undone. If the trip is not completed, the booking is also cancelled. Maximum ₹${p.refundableAmount}.`,
      String(p.refundableAmount),
    );
    if (answer === null) return;
    const amount = Number(answer.replace(/[₹,\s]/g, ""));
    if (!(amount > 0) || amount > p.refundableAmount) {
      toast.error(`Enter an amount between ₹1 and ₹${p.refundableAmount}`);
      return;
    }
    refundMut.mutate({ id: p.bookingId, amount });
  };

  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  const columns: Column<P>[] = [
    { head: "Payment", cell: (p) => <Two top={<span className="font-mono text-xs">{p.id}</span>} sub={p.date} /> },
    { head: "Customer", cell: (p) => <Two top={p.customer} sub={`Booking ${p.booking.toUpperCase()}`} /> },
    { head: "Operator", cell: (p) => p.vendor },
    { head: "Trip price", cell: (p) => <Two top={<span className="tabular-nums">{p.amount}</span>} sub={`Customer paid ${p.paid}`} /> },
    { head: "Your commission", cell: (p) => <span className="tabular-nums">{p.commission}</span> },
    { head: "Operator gets", cell: (p) => <span className="tabular-nums">{p.payout}</span> },
    { head: "Payout", cell: (p) => <Badge tone={TONES[p.status]}>{p.status}</Badge> },
    {
      head: "Refund",
      cell: (p) => (
        <>
          {p.refunded !== "₹0" ? <div className="text-xs text-muted-foreground">Refunded {p.refunded}</div> : null}
          {p.refundableAmount > 0 ? <Button variant="outline" size="sm" type="button" disabled={refundMut.isPending} onClick={() => askRefund(p)}>Refund</Button> : p.refunded === "₹0" ? <span className="text-xs text-muted-foreground">No online payment</span> : null}
        </>
      ),
    },
  ];
  const c = data?.counts ?? {};
  const counts = { pending: (c.pending ?? 0) + (c.ready ?? 0), paid: c.paid ?? 0, held: c.held ?? 0, refunded: c.refunded ?? 0 };

  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Payments">What each customer paid, your commission, and what the operator gets.</PanelHeader>
      <StatusTabs options={TABS} value={status} counts={counts} onChange={setStatus} />
      <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="Customer, operator, city or payment ID" /></div>
      <DataTable rows={data?.payments ?? []} columns={columns} rowKey={(p) => p.bookingId} busy={isPlaceholderData} empty={q || status ? "No payments match." : "No payments yet."} />
      {pager}
    </div>
  );
}
