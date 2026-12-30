import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Users, Building2, BookOpen, IndianRupee, TrendingUp, ClipboardList, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { BookingBadge, DataTable, PanelHeader, Two, niceDate, shortId, type Column } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/dashboard")({
  component: AdminDashboard,
});

type StatsRes = {
  totalUsers: number;
  activeVendors: number;
  totalBookings: number;
  totalRequests?: number;
  totalBuses: number;
  revenueDisplay: string;
  commissionDisplay: string;
  commissionPercent?: number;
  gstEnabled?: boolean;
};

type BookRow = {
  id: string;
  customer: string;
  vendor: string;
  route: string;
  journeyDate?: string;
  date?: string;
  paid?: string;
  amount: string;
  paymentStatus?: string;
  status: string;
};
type RequestRow = { id: string; customer: string; phone: string; from: string; to: string; date: string; status: string };

type BookingsRes = { bookings: BookRow[] };

const bookingColumns: Column<BookRow>[] = [
  { head: "Booking", cell: (b) => <Two top={<span className="font-mono text-xs">{shortId(b.id)}</span>} sub={b.date} /> },
  { head: "Customer", cell: (b) => b.customer },
  { head: "Trip", cell: (b) => <Two top={b.route} sub={niceDate(b.journeyDate)} /> },
  { head: "Amount", cell: (b) => <Two top={<span className="tabular-nums">{b.amount}</span>} sub={b.paid ? <span className="whitespace-nowrap">Paid {b.paid}</span> : ""} /> },
  { head: "Status", cell: (b) => <BookingBadge status={b.status} /> },
];
const requestColumns: Column<RequestRow>[] = [
  { head: "Customer", cell: (r) => <Two top={r.customer} sub={r.phone} /> },
  { head: "Trip", cell: (r) => <Two top={`${r.from} → ${r.to}`} sub={niceDate(r.date)} /> },
  { head: "Status", cell: (r) => r.status },
];

function AdminDashboard() {
  const statsQ = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api<StatsRes>("/api/admin/stats"),
  });

  const bookQ = useQuery({
    queryKey: ["admin-bookings", "recent"],
    queryFn: () => api<BookingsRes>("/api/admin/bookings?limit=6"),
  });
  const requestQ = useQuery({
    queryKey: ["admin-leads", "recent"],
    queryFn: () => api<{ leads: RequestRow[] }>("/api/admin/leads?limit=6"),
  });

  const s = statsQ.data;
  const count = (n?: number) => (n === undefined ? "…" : n.toLocaleString("en-IN"));
  const stats = [
    { label: "Trip requests", value: count(s?.totalRequests), hint: "From the website, chat and your team", icon: ClipboardList, to: "/admin/leads" },
    { label: "Bookings", value: count(s?.totalBookings), hint: "Customers who accepted a price", icon: BookOpen, to: "/admin/bookings" },
    { label: "Booking value", value: s?.revenueDisplay ?? "…", hint: "All bookings, with GST", icon: IndianRupee, to: "/admin/payments" },
    { label: `Your commission (${s?.commissionPercent ?? 10}%)`, value: s?.commissionDisplay ?? "…", hint: "Estimate on all bookings", icon: TrendingUp, to: "/admin/payments" },
    { label: "Customers", value: count(s?.totalUsers), hint: "With an account", icon: Users, to: "/admin/customers" },
    { label: "Active vendors", value: count(s?.activeVendors), hint: `${count(s?.totalBuses)} buses in their fleets`, icon: Building2, to: "/admin/vendors" },
  ];

  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Dashboard">Your business at a glance.</PanelHeader>
      {statsQ.error ? <p className={`${panelStatePadding} text-sm text-destructive`}>{(statsQ.error as Error).message}</p> : null}

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((x) => (
          <Link key={x.label} to={x.to} className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary sm:p-5">
            <span className="flex items-center gap-2 text-sm text-muted-foreground"><x.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden /> {x.label}</span>
            <span className="mt-2 block break-words font-display text-xl font-bold tabular-nums text-foreground sm:text-2xl">{x.value}</span>
            <span className="mt-1 block text-xs text-muted-foreground">{x.hint}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-5">
        <section className="min-w-0 xl:col-span-3">
          <SectionHead title="Latest bookings" to="/admin/bookings" />
          {bookQ.isLoading ? <PageLoader compact /> : <DataTable rows={bookQ.data?.bookings ?? []} columns={bookingColumns} rowKey={(b) => b.id} empty="No bookings yet." />}
        </section>
        <section className="min-w-0 xl:col-span-2">
          <SectionHead title="Latest trip requests" to="/admin/leads" />
          {requestQ.isLoading ? <PageLoader compact /> : <DataTable rows={requestQ.data?.leads ?? []} columns={requestColumns} rowKey={(r) => r.id} empty="No requests yet." />}
        </section>
      </div>
    </div>
  );
}

function SectionHead({ title, to }: Readonly<{ title: string; to: string }>) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <Link to={to} className="flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline">See all <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>
    </div>
  );
}
