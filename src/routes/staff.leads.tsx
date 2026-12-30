import { createFileRoute } from "@tanstack/react-router";
import { CrmLeads } from "@/components/crm/CrmLeads";
import { panelPage } from "@/lib/panel-page";

export const Route = createFileRoute("/staff/leads")({ component: StaffLeads });

function StaffLeads() {
  return (
    <div className={panelPage.wide}>
      <h1 className="font-display text-2xl font-bold">My leads</h1>
      <p className="mb-5 text-sm text-muted-foreground">Open a lead to save a follow-up, set the budget or book the deal.</p>
      <CrmLeads />
    </div>
  );
}
