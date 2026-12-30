import { createFileRoute } from "@tanstack/react-router";
import { CrmReport } from "@/components/crm/CrmReport";
import { panelPage } from "@/lib/panel-page";

export const Route = createFileRoute("/staff/reports")({ component: StaffReports });

function StaffReports() {
  return (
    <div className={panelPage.wide}>
      <h1 className="font-display text-2xl font-bold">My report</h1>
      <p className="mb-5 text-sm text-muted-foreground">Your own work for the dates you choose.</p>
      <CrmReport />
    </div>
  );
}
