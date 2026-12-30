import { createFileRoute } from "@tanstack/react-router";
import { CrmCustomers } from "@/components/crm/CrmCustomers";
import { CrmLeads } from "@/components/crm/CrmLeads";
import { CrmOverview } from "@/components/crm/CrmOverview";
import { CrmReport } from "@/components/crm/CrmReport";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { panelPage } from "@/lib/panel-page";

const TABS = [["overview", "Overview"], ["leads", "Leads"], ["customers", "Customers"], ["reports", "Reports"]] as const;
type Tab = (typeof TABS)[number][0];

export const Route = createFileRoute("/admin/crm")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; customer?: string } => ({
    tab: TABS.find(([key]) => key === s.tab)?.[0],
    customer: typeof s.customer === "string" ? s.customer : undefined,
  }),
  component: AdminCrm,
});

function AdminCrm() {
  const { tab = "overview", customer } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div className={panelPage.wide}>
      <h1 className="font-display text-2xl font-bold">CRM</h1>
      <p className="mb-5 text-sm text-muted-foreground">Every lead and customer. Assign leads to your staff and see their work.</p>
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab } })} className="mb-5">
        <TabsList className="grid h-auto w-full grid-cols-4 sm:w-auto sm:max-w-lg">
          {TABS.map(([key, label]) => <TabsTrigger key={key} value={key} className="min-h-10 px-2">{label}</TabsTrigger>)}
        </TabsList>
      </Tabs>
      {tab === "overview" ? <CrmOverview owner /> : null}
      {tab === "leads" ? <CrmLeads key={customer} owner customerId={customer} onClearCustomer={() => navigate({ search: { tab: "leads" } })} /> : null}
      {tab === "customers" ? <CrmCustomers onShowLeads={(id) => navigate({ search: { tab: "leads", customer: id } })} /> : null}
      {tab === "reports" ? <CrmReport owner /> : null}
    </div>
  );
}
