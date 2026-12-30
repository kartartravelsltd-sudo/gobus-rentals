import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { SelectField, TextField, fromLocalInput, toLocalInput } from "@/components/dashboards/AdminFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageLoader } from "@/components/ui/page-loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { inr } from "@/lib/catalog";
import { CONTACT_LABEL, SOURCE_LABEL, STAGE_LABEL, StageBadge, boxClass, crmGet, crmSend, day, when, type ContactType, type CrmLead, type LeadDetail, type Stage } from "./crm";

const OPEN_STAGES: Stage[] = ["new", "contacted", "follow_up", "negotiating"];
const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

/** Everything about one lead. Opens for the owner and for the staff member it is assigned to. */
export function LeadDialog({ id, onClose }: Readonly<{ id: string | null; onClose: () => void }>) {
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">{id ? <LeadBody key={id} id={id} /> : null}</DialogContent>
    </Dialog>
  );
}

function LeadBody({ id }: Readonly<{ id: string }>) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("follow");
  const { data, error } = useQuery({ queryKey: ["crm", "lead", id], queryFn: () => crmGet<LeadDetail>(`leads/${id}`) });
  const done = (message: string) => (fresh: LeadDetail) => {
    qc.setQueryData(["crm", "lead", id], fresh);
    void qc.invalidateQueries({ queryKey: ["crm"], predicate: (q) => q.queryKey[1] !== "lead" });
    toast.success(message);
  };

  if (!data) {
    return (
      <>
        <DialogHeader><DialogTitle>Lead</DialogTitle><DialogDescription className="sr-only">Lead details</DialogDescription></DialogHeader>
        {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : <PageLoader compact />}
      </>
    );
  }
  const { lead, booking, quotes, activities } = data;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">{lead.name} <StageBadge stage={lead.stage} /></DialogTitle>
        <DialogDescription>{lead.pickup} → {lead.drop}, {day(lead.journeyDate)}, {lead.passengers} people</DialogDescription>
      </DialogHeader>

      <div className="flex flex-wrap gap-2">
        {lead.phone ? (
          <>
            <Button asChild size="sm"><a href={`tel:${lead.phone}`}><Phone className="h-4 w-4" aria-hidden /> {lead.phone}</a></Button>
            <Button asChild size="sm" variant="outline"><a href={`https://wa.me/${waNumber(lead.phone)}`} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp</a></Button>
          </>
        ) : null}
        {lead.email ? <Button asChild size="sm" variant="outline"><a href={`mailto:${lead.email}`}><Mail className="h-4 w-4" aria-hidden /> Email</a></Button> : null}
      </div>

      <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-4">
        <Fact label="Assigned to">{lead.assignedTo?.name ?? "Nobody yet"}</Fact>
        <Fact label="Customer budget">{lead.budget != null ? inr(lead.budget) : "Not set"}</Fact>
        <Fact label="Our price">{lead.dealValue != null ? inr(lead.dealValue) : "Not set"}</Fact>
        <Fact label="Next follow-up">{when(lead.nextFollowUpAt) || "None"}</Fact>
        <Fact label="Vehicle">{lead.busType || "Not chosen"}</Fact>
        <Fact label="Purpose">{lead.purpose || "Not given"}</Fact>
        <Fact label="From">{SOURCE_LABEL[lead.source] ?? lead.source}</Fact>
        <Fact label="Received">{when(lead.createdAt)}</Fact>
        {lead.notes ? <Fact label="Customer note" wide>{lead.notes}</Fact> : null}
        {lead.lostReason ? <Fact label="Why it was lost" wide>{lead.lostReason}</Fact> : null}
      </dl>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="follow" className="min-h-9">Follow-up</TabsTrigger>
          <TabsTrigger value="edit" className="min-h-9">Edit lead</TabsTrigger>
          <TabsTrigger value="book" className="min-h-9">{booking ? "Booking" : "Book deal"}</TabsTrigger>
        </TabsList>
        <TabsContent value="follow" className="space-y-5 pt-2">
          <FollowUpForm lead={lead} onSaved={done("Follow-up saved")} />
          <section>
            <h3 className="mb-2 text-sm font-semibold">History</h3>
            {activities.length ? (
              <ol className="space-y-3 border-l-2 border-border pl-4 text-sm">
                {activities.map((a) => (
                  <li key={a.id}>
                    <p className="text-xs text-muted-foreground">{CONTACT_LABEL[a.type as ContactType]?.replace(" only", "") ?? { update: "Change", assignment: "Assignment", booking: "Booking" }[a.type as string]} by {a.by}, {when(a.at)}</p>
                    <p className="whitespace-pre-line break-words">{a.note}</p>
                    {a.nextFollowUpAt ? <p className="text-xs text-muted-foreground">Next follow-up set for {when(a.nextFollowUpAt)}</p> : null}
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-muted-foreground">Nothing yet. Save the first call above.</p>}
          </section>
        </TabsContent>
        <TabsContent value="edit" className="pt-2"><EditForm key={lead.stage} lead={lead} onSaved={done("Lead updated")} /></TabsContent>
        <TabsContent value="book" className="space-y-4 pt-2">
          {quotes.length ? (
            <section>
              <h3 className="mb-2 text-sm font-semibold">Vendor quotations (before GST)</h3>
              <ul className={`${boxClass} divide-y divide-border text-sm`}>
                {quotes.map((q) => <li key={q.id} className="flex justify-between gap-3 px-3 py-2"><span>{q.vendor}{q.status === "accepted" ? " (chosen)" : ""}</span><span className="font-semibold tabular-nums">{inr(q.amount)}</span></li>)}
              </ul>
            </section>
          ) : null}
          {booking ? (
            <dl className={`${boxClass} grid grid-cols-2 gap-3 p-4 text-sm sm:grid-cols-4`}>
              <Fact label="Status">{booking.status}</Fact>
              <Fact label="Price">{inr(booking.price)}</Fact>
              <Fact label="Total with GST">{inr(booking.total)}</Fact>
              <Fact label="Paid">{inr(booking.paid)}</Fact>
            </dl>
          ) : <BookForm lead={lead} onSaved={done("Deal booked. The customer can now pay from My Bookings.")} />}
        </TabsContent>
      </Tabs>
    </>
  );
}

function Fact({ label, wide, children }: Readonly<{ label: string; wide?: boolean; children: ReactNode }>) {
  return <div className={wide ? "col-span-full" : "min-w-0"}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words font-medium">{children}</dd></div>;
}

type Saved = { lead: CrmLead; onSaved: (d: LeadDetail) => void };

function FollowUpForm({ lead, onSaved }: Readonly<Saved>) {
  const booked = lead.stage === "won";
  const [type, setType] = useState<ContactType>("call");
  const [note, setNote] = useState("");
  const [next, setNext] = useState("");
  const [stage, setStage] = useState("");
  const save = useMutation({
    mutationFn: () => crmSend<LeadDetail>("POST", `leads/${lead.id}/activities`, { type, note, ...(next ? { nextFollowUpAt: fromLocalInput(next) } : {}), ...(stage ? { stage } : {}) }),
    onSuccess: (d) => { setNote(""); setNext(""); setStage(""); onSaved(d); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className={`${boxClass} space-y-3 p-4`} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField label="How did you contact them?" value={type} onChange={(v) => setType(v as ContactType)} options={Object.entries(CONTACT_LABEL)} />
        <TextField label="Next follow-up (optional)" type="datetime-local" value={next} onChange={setNext} />
        {booked ? null : <SelectField label="Move to stage" value={stage} onChange={setStage} options={[["", "Keep as it is"], ...OPEN_STAGES.map((s) => [s, STAGE_LABEL[s]] as const)]} />}
      </div>
      <TextField label="What was said?" area={2} required value={note} onChange={setNote} placeholder="Wants an AC bus, will confirm after talking to family" />
      <Button type="submit" disabled={save.isPending} loading={save.isPending}>Save follow-up</Button>
    </form>
  );
}

function EditForm({ lead, onSaved }: Readonly<Saved>) {
  const booked = lead.stage === "won";
  const [f, setF] = useState({
    guestName: lead.name, guestPhone: lead.phone, guestEmail: lead.email, pickup: lead.pickup, drop: lead.drop, journeyDate: lead.journeyDate, journeyTime: lead.journeyTime,
    returnDate: lead.returnDate, passengers: String(lead.passengers), busType: lead.busType, purpose: lead.purpose, notes: lead.notes,
    stage: lead.stage as string, budget: String(lead.budget ?? ""), dealValue: String(lead.dealValue ?? ""), nextFollowUpAt: toLocalInput(lead.nextFollowUpAt), lostReason: lead.lostReason,
  });
  const [start] = useState(f);
  const set = (key: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [key]: v }));
  const save = useMutation({
    // Only the changed boxes are sent, so a change made by someone else meanwhile is not overwritten.
    mutationFn: () => {
      const changed = Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== start[k as keyof typeof f]));
      if ("nextFollowUpAt" in changed) changed.nextFollowUpAt = fromLocalInput(changed.nextFollowUpAt);
      if (changed.stage === "lost") changed.lostReason = f.lostReason;
      return crmSend<LeadDetail>("PATCH", `leads/${lead.id}`, changed);
    },
    onSuccess: onSaved,
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-3 sm:grid-cols-3">
        {booked ? null : <SelectField label="Stage" value={f.stage} onChange={set("stage")} options={[...OPEN_STAGES, "lost" as Stage].map((s) => [s, STAGE_LABEL[s]] as const)} />}
        <TextField label="Customer budget (₹)" type="number" value={f.budget} onChange={set("budget")} />
        {booked ? null : <TextField label="Our price before GST (₹)" type="number" value={f.dealValue} onChange={set("dealValue")} />}
        {booked ? null : <TextField label="Next follow-up" type="datetime-local" value={f.nextFollowUpAt} onChange={set("nextFollowUpAt")} />}
      </div>
      {f.stage === "lost" ? <TextField label="Why was it lost?" required value={f.lostReason} onChange={set("lostReason")} placeholder="Price too high" /> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Name" required value={f.guestName} onChange={set("guestName")} />
        <TextField label="Phone" type="tel" value={f.guestPhone} onChange={set("guestPhone")} />
        <TextField label="Email" type="email" value={f.guestEmail} onChange={set("guestEmail")} />
      </div>
      {booked ? <p className="text-sm text-muted-foreground">Trip details are locked because this lead is booked.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Pickup" required value={f.pickup} onChange={set("pickup")} />
          <TextField label="Drop" required value={f.drop} onChange={set("drop")} />
          <TextField label="Travel date" type="date" required value={f.journeyDate} onChange={set("journeyDate")} />
          <TextField label="Pickup time" value={f.journeyTime} onChange={set("journeyTime")} />
          <TextField label="Return date" type="date" value={f.returnDate} onChange={set("returnDate")} />
          <TextField label="People" type="number" required value={f.passengers} onChange={set("passengers")} />
          <TextField label="Vehicle" value={f.busType} onChange={set("busType")} />
          <TextField label="Purpose" value={f.purpose} onChange={set("purpose")} />
        </div>
      )}
      <TextField label="Notes" area={2} value={f.notes} onChange={set("notes")} />
      <Button type="submit" disabled={save.isPending} loading={save.isPending}>Save changes</Button>
    </form>
  );
}

function BookForm({ lead, onSaved }: Readonly<Saved>) {
  const [price, setPrice] = useState(String(lead.dealValue ?? ""));
  const [paymentType, setPaymentType] = useState("advance");
  const [email, setEmail] = useState(lead.email);
  const book = useMutation({
    mutationFn: () => crmSend<LeadDetail>("POST", `leads/${lead.id}/book`, { price: Number(price), paymentType, email: email.trim() }),
    onSuccess: onSaved,
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <form className={`${boxClass} space-y-3 p-4`} onSubmit={(e) => { e.preventDefault(); book.mutate(); }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Final price before GST (₹)" type="number" required value={price} onChange={setPrice} />
        <SelectField label="Customer pays" value={paymentType} onChange={setPaymentType} options={[["advance", "Part payment first"], ["full", "Full amount"]]} />
        <TextField label="Customer email" type="email" required value={email} onChange={setEmail} />
      </div>
      <p className="text-sm text-muted-foreground">GST is added on top. The booking is confirmed when the customer pays. The office then assigns the operator.</p>
      <Button type="submit" disabled={book.isPending || !Number(price)} loading={book.isPending}>Book this deal</Button>
    </form>
  );
}
