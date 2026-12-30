import { createFileRoute } from "@tanstack/react-router";
import { CrmOverview } from "@/components/crm/CrmOverview";
import { panelPage } from "@/lib/panel-page";

export const Route = createFileRoute("/staff/dashboard")({ component: StaffDashboard });

function StaffDashboard() {
  return (
    <div className={panelPage.wide}>
      <h1 className="font-display text-2xl font-bold">My dashboard</h1>
      <p className="mb-5 text-sm text-muted-foreground">Your leads and the people to call today.</p>
      <CrmOverview />
    </div>
  );
}
