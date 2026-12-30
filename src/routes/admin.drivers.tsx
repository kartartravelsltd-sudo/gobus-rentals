import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { panelPage, panelStatePadding } from "@/lib/panel-page";
import { DataTable, PanelHeader, SearchBox, Two, usePagedList, type Column, type PageInfo } from "@/components/dashboards/list";
import { PageLoader } from "@/components/ui/page-loader";

export const Route = createFileRoute("/admin/drivers")({
  component: AdminDrivers,
});

type Driver = { id: string; name: string; phone: string; vendor?: string; licenseNumber?: string; status: string; assignedBus?: string | null; tripCount?: number };

const columns: Column<Driver>[] = [
  { head: "Driver", cell: (d) => <Two top={d.name} sub={d.phone} /> },
  { head: "Operator", cell: (d) => d.vendor || "Not set" },
  { head: "Licence", cell: (d) => d.licenseNumber || "Not added" },
  { head: "Bus", cell: (d) => d.assignedBus || "Not assigned" },
  { head: "Trips", cell: (d) => <span className="tabular-nums">{d.tripCount ?? 0}</span> },
  { head: "Status", cell: (d) => <span className="capitalize">{String(d.status).replace(/_/g, " ")}</span> },
];

function AdminDrivers() {
  const [q, setQ] = useState("");
  const { data, isLoading, error, isPlaceholderData, pager } = usePagedList<{ items: Driver[]; pagination: PageInfo }>("admin-drivers", "/api/admin/drivers", { q });
  if (isLoading) return <PageLoader />;
  if (error) return <div className={`${panelStatePadding} text-sm text-destructive`}>{(error as Error).message}</div>;
  return (
    <div className={panelPage.wide}>
      <PanelHeader title="Drivers">Drivers added by all your operators.</PanelHeader>
      <div className="mb-4"><SearchBox value={q} onChange={setQ} placeholder="Name, phone or licence" /></div>
      <DataTable rows={data?.items ?? []} columns={columns} rowKey={(d) => d.id} busy={isPlaceholderData} empty={q ? "No drivers match." : "No drivers yet. Operators add them from their own panel."} />
      {pager}
    </div>
  );
}
