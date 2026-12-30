import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PanelGate } from "@/components/dashboards/PanelGate";
import { ResponsivePanelLayout } from "@/components/dashboards/ResponsivePanelLayout";
import { staffPanelLinks } from "@/components/dashboards/panel-links";
import { usePanelAccess } from "@/hooks/use-panel-access";

export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Staff | Luxury Bus Rental" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: StaffLayout,
});

function StaffLayout() {
  if (!usePanelAccess("staff")) return <PanelGate />;
  return (
    <ResponsivePanelLayout links={staffPanelLinks} panelLabel="Staff Panel" logoutTo="/login">
      <Outlet />
    </ResponsivePanelLayout>
  );
}
