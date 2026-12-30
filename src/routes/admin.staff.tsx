import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { boxClass, crmGet, crmSend, day, type Staff } from "@/components/crm/crm";
import { TextField } from "@/components/dashboards/AdminFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageLoader } from "@/components/ui/page-loader";
import { panelPage } from "@/lib/panel-page";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/staff")({ component: AdminStaff });

function AdminStaff() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Staff | "new" | null>(null);
  const { data, error } = useQuery({ queryKey: ["crm", "staff"], queryFn: () => crmGet<{ staff: Staff[] }>("staff") });
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm"] });
  const block = useMutation({
    mutationFn: (s: Staff) => crmSend("PATCH", `staff/${s.id}`, { blocked: !s.blocked }),
    onSuccess: (_, s) => { toast.success(s.blocked ? `${s.name} can log in again` : `${s.name} can no longer log in`); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className={panelPage.standard}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Staff</h1>
          <p className="text-sm text-muted-foreground">Staff log in from the Staff tab of the login page and see only the leads you assign to them.</p>
        </div>
        <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" aria-hidden /> Add staff</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {!data && !error ? <PageLoader compact /> : null}
      {data && !data.staff.length ? <p className={cn(boxClass, "p-8 text-center text-sm text-muted-foreground")}>No staff yet. Add a person, then assign leads to them in the CRM.</p> : null}
      <ul className="space-y-2">
        {data?.staff.map((s) => (
          <li key={s.id} className={cn(boxClass, "flex flex-wrap items-center gap-x-6 gap-y-3 p-4 text-sm", s.blocked && "opacity-70")}>
            <div className="min-w-52 flex-1">
              <p className="font-semibold">{s.name}{s.blocked ? <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 text-xs text-destructive">Blocked</span> : null}</p>
              <p className="text-muted-foreground">{s.designation || "Staff"}, since {day(s.joinedAt)}</p>
            </div>
            <div className="min-w-0 break-all text-muted-foreground"><p>{s.email}</p><p>{s.phone}</p></div>
            <p className="tabular-nums">{s.leads} {s.leads === 1 ? "lead" : "leads"}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setEdit(s)}>Edit</Button>
              <Button size="sm" variant="outline" className={s.blocked ? "" : "text-destructive"} disabled={block.isPending} onClick={() => block.mutate(s)}>{s.blocked ? "Unblock" : "Block"}</Button>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{edit === "new" ? "Add staff" : `Edit ${edit?.name ?? ""}`}</DialogTitle>
            <DialogDescription>{edit === "new" ? "Share the email and password with the person. They are not emailed." : "A new password signs the person out of every device."}</DialogDescription>
          </DialogHeader>
          {edit ? <StaffForm key={edit === "new" ? "new" : edit.id} staff={edit === "new" ? null : edit} onDone={() => { setEdit(null); void refresh(); }} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StaffForm({ staff, onDone }: Readonly<{ staff: Staff | null; onDone: () => void }>) {
  const [f, setF] = useState({ name: staff?.name ?? "", designation: staff?.designation ?? "", phone: staff?.phone ?? "", email: staff?.email ?? "", password: "" });
  const set = (key: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [key]: v }));
  const save = useMutation({
    mutationFn: () => {
      const { email, password, ...rest } = f;
      return staff ? crmSend("PATCH", `staff/${staff.id}`, { ...rest, ...(password ? { password } : {}) }) : crmSend("POST", "staff", f);
    },
    onSuccess: () => { toast.success(staff ? "Saved" : "Staff member added. They can log in now."); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <TextField label="Name" required value={f.name} onChange={set("name")} />
      <TextField label="Job title" value={f.designation} onChange={set("designation")} placeholder="Sales executive" />
      <TextField label="Phone" type="tel" value={f.phone} onChange={set("phone")} />
      {staff ? null : <TextField label="Email (used to log in)" type="email" required value={f.email} onChange={set("email")} />}
      <TextField label={staff ? "New password (leave empty to keep it)" : "Password"} type="password" required={!staff} value={f.password} onChange={set("password")} hint="At least 8 characters." />
      <Button type="submit" disabled={save.isPending} loading={save.isPending}>{staff ? "Save" : "Add staff"}</Button>
    </form>
  );
}
