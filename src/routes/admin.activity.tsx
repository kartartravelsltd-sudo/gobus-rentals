import { createFileRoute } from "@tanstack/react-router";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { usePagedList, type PageInfo } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/activity")({
  component: AdminActivity,
});

function AdminActivity() {
  const { data, isLoading, error, pager } = usePagedList<{ items: Array<{ id: string; bookingId: string; type: string; message: string; createdAt?: string }>; pagination: PageInfo }>(
    "admin-activity",
    "/api/admin/activity",
  );
  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;

  return (
    <div className={panelPage.standard}>
      <h1 className="font-display text-2xl font-bold mb-1">Activity timeline</h1>
      <p className="text-sm text-muted-foreground mb-6">Cross-booking events (status, payment, driver, trip)</p>
      <ol className="relative space-y-4 border-l border-border pl-5">
        {(data?.items ?? []).map((e) => (
          <li key={e.id}>
            <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-primary" />
            <p className="font-medium text-sm">{e.message}</p>
            <p className="text-[11px] text-muted-foreground">
              {e.type} · booking …{e.bookingId.slice(-8)}
              {e.createdAt ? ` · ${new Date(e.createdAt).toLocaleString("en-IN")}` : ""}
            </p>
          </li>
        ))}
      </ol>
      {data?.items.length ? pager : <p className="text-sm text-muted-foreground">Nothing has happened yet.</p>}
    </div>
  );
}
