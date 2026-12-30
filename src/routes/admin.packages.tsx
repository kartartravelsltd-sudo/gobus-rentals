import { createFileRoute } from "@tanstack/react-router";
import { useId, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit, ExternalLink, Plus, Trash2, X } from "lucide-react";
import { Pager, boxClass } from "@/components/crm/crm";
import { CheckField, ImageField, SelectField, TextField, lines, toFormData } from "@/components/dashboards/AdminFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageLoader } from "@/components/ui/page-loader";
import { api } from "@/lib/api";
import { durationOf, unitOf, type ItineraryPackage, type PackageList } from "@/lib/api/packages";
import { inr } from "@/lib/catalog";
import { panelPage } from "@/lib/panel-page";

export const Route = createFileRoute("/admin/packages")({ component: AdminPackages });

type Day = { title: string; points: string };
const toForm = (p?: ItineraryPackage) => ({
  title: p?.title ?? "", slug: p?.slug ?? "", shortDescription: p?.shortDescription ?? "", overview: p?.overview ?? "",
  pickupLocation: p?.pickupLocation ?? "", dropLocation: p?.dropLocation ?? "", departure: p?.departure ?? "", vehicle: p?.vehicle ?? "",
  days: String(p?.days ?? 1), nights: String(p?.nights ?? 0), price: String(p?.price ?? ""), originalPrice: String(p?.originalPrice ?? ""), priceUnit: p?.priceUnit ?? "person",
  itinerary: (p?.itinerary.length ? p.itinerary.map((d) => ({ title: d.title, points: d.points.join("\n") })) : [{ title: "", points: "" }]) as Day[],
  inclusions: (p?.inclusions ?? []).join("\n"), exclusions: (p?.exclusions ?? []).join("\n"), terms: (p?.terms ?? []).join("\n"),
  metaTitle: p?.metaTitle ?? "", metaDescription: p?.metaDescription ?? "", featured: !!p?.featured, sortOrder: String(p?.sortOrder ?? 100), status: p?.status ?? "published",
});
type Form = ReturnType<typeof toForm>;

function AdminPackages() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<ItineraryPackage | "new" | null>(null);
  const { data, error } = useQuery({ queryKey: ["admin-packages", page], queryFn: () => api<PackageList<ItineraryPackage>>(`/api/admin/packages?page=${page}`), placeholderData: keepPreviousData });
  const refresh = () => ["admin-packages", "packages", "package"].forEach((key) => void qc.invalidateQueries({ queryKey: [key] }));
  const remove = useMutation({
    mutationFn: (id: string) => api(`/api/admin/packages/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Package deleted"); refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className={panelPage.standard}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Itinerary Packages</h1>
          <p className="text-sm text-muted-foreground">Fixed price trips on the website. Customer requests arrive in the CRM.</p>
        </div>
        <Button onClick={() => setEdit("new")}><Plus className="h-4 w-4" aria-hidden /> Add package</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{(error as Error).message}</p> : null}
      {!data && !error ? <PageLoader compact /> : null}
      {data && !data.items.length ? <p className={`${boxClass} p-8 text-center text-sm text-muted-foreground`}>No packages yet. Add your first one, for example Delhi to Manali.</p> : null}
      <ul className="space-y-2">
        {data?.items.map((p) => (
          <li key={p._id} className={`${boxClass} flex flex-wrap items-center gap-4 p-3 text-sm`}>
            {p.cover?.url ? <img src={p.cover.url} alt="" loading="lazy" className="h-16 w-24 rounded-md object-cover" /> : <span className="h-16 w-24 rounded-md bg-muted" />}
            <div className="min-w-48 flex-1">
              <p className="font-semibold">{p.title}{p.status === "draft" ? <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-medium">Draft</span> : null}</p>
              <p className="text-muted-foreground">{p.pickupLocation} to {p.dropLocation}, {durationOf(p)}</p>
            </div>
            <p className="tabular-nums"><span className="font-semibold">{inr(p.price)}</span> {unitOf(p)}</p>
            <div className="flex gap-2">
              {p.status === "published" ? <Button asChild size="sm" variant="outline"><a href={`/itinerary-packages/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`See ${p.title} on the website`}><ExternalLink className="h-4 w-4" /></a></Button> : null}
              <Button size="sm" variant="outline" aria-label={`Edit ${p.title}`} onClick={() => setEdit(p)}><Edit className="h-4 w-4" /></Button>
              <Button size="sm" variant="destructive" aria-label={`Delete ${p.title}`} onClick={() => window.confirm(`Delete ${p.title} and its photos?`) && remove.mutate(p._id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
      </ul>
      {data?.items.length ? <Pager {...data.pagination} onPage={setPage} /> : null}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{edit === "new" ? "Add package" : `Edit ${edit?.title ?? ""}`}</DialogTitle>
            <DialogDescription>Only the title, pickup, drop, price and a cover photo are needed to publish.</DialogDescription>
          </DialogHeader>
          {edit ? <PackageForm key={edit === "new" ? "new" : edit._id} pack={edit === "new" ? null : edit} onCancel={() => setEdit(null)} onDone={() => { setEdit(null); refresh(); }} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PackageForm({ pack, onDone, onCancel }: Readonly<{ pack: ItineraryPackage | null; onDone: () => void; onCancel: () => void }>) {
  const galleryId = useId();
  const [f, setF] = useState<Form>(() => toForm(pack ?? undefined));
  const [cover, setCover] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [kept, setKept] = useState(pack?.gallery ?? []);
  const set = <K extends keyof Form>(key: K) => (v: Form[K]) => setF((x) => ({ ...x, [key]: v }));
  const setDay = (i: number, patch: Partial<Day>) => setF((x) => ({ ...x, itinerary: x.itinerary.map((d, n) => (n === i ? { ...d, ...patch } : d)) }));

  const save = useMutation({
    mutationFn: () => {
      const itinerary = f.itinerary.map((d) => ({ title: d.title.trim(), points: lines(d.points) })).filter((d) => d.title || d.points.length);
      const body = toFormData({ ...f, slug: f.slug || undefined, itinerary, inclusions: lines(f.inclusions), exclusions: lines(f.exclusions), terms: lines(f.terms), ...(pack ? { keepGallery: kept.map((g) => g.publicId) } : {}) }, cover, "cover");
      photos.forEach((p) => body.append("gallery", p));
      return api(`/api/admin/packages${pack ? `/${pack._id}` : ""}`, { method: pack ? "PATCH" : "POST", body });
    },
    onSuccess: () => { toast.success(f.status === "published" ? "Saved. It is live on the website now." : "Saved as a draft."); onDone(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><TextField label="Title" required value={f.title} onChange={set("title")} placeholder="Delhi to Manali" /></div>
        <TextField label="Pickup location" required value={f.pickupLocation} onChange={set("pickupLocation")} placeholder="Kashmere Gate, Delhi" />
        <TextField label="Drop location" required value={f.dropLocation} onChange={set("dropLocation")} placeholder="Mall Road, Manali" />
        <TextField label="Price (₹)" type="number" required value={f.price} onChange={set("price")} />
        <SelectField label="Price is" value={f.priceUnit} onChange={(v) => set("priceUnit")(v as Form["priceUnit"])} options={[["person", "Per person"], ["group", "For the full group"]]} />
        <TextField label="Old price, shown crossed out (optional)" type="number" value={f.originalPrice} onChange={set("originalPrice")} />
        <TextField label="Vehicle" value={f.vehicle} onChange={set("vehicle")} placeholder="AC Volvo bus" />
        <TextField label="Days" type="number" required value={f.days} onChange={set("days")} />
        <TextField label="Nights" type="number" required value={f.nights} onChange={set("nights")} />
        <TextField label="Departure" value={f.departure} onChange={set("departure")} placeholder="Every Friday, 9:00 PM" />
        <SelectField label="Status" value={f.status} onChange={(v) => set("status")(v as Form["status"])} options={[["published", "Live on the website"], ["draft", "Draft, hidden"]]} />
      </div>

      <ImageField label="Cover photo" current={pack?.cover?.url} onFile={setCover} />
      <div className="space-y-1.5">
        <Label htmlFor={galleryId}>More photos</Label>
        {kept.length ? (
          <ul className="flex flex-wrap gap-2">
            {kept.map((g, i) => (
              <li key={g.publicId ?? g.url} className="relative">
                <img src={g.url} alt={`Gallery ${i + 1}`} className="h-20 w-28 rounded-md object-cover" />
                <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setKept(kept.filter((x) => x !== g))} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-slate-950/75 text-white"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        ) : null}
        <Input id={galleryId} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhotos([...(e.target.files ?? [])])} />
        <p className="text-xs text-muted-foreground">Choose up to 12 photos at once. A package can have 20.</p>
      </div>

      <TextField label="Short description" value={f.shortDescription} onChange={set("shortDescription")} hint="One line, shown under the title." />
      <TextField label="Overview" area={5} value={f.overview} onChange={set("overview")} />

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Day-wise itinerary</legend>
        {f.itinerary.map((d, i) => (
          <div key={i} className="space-y-3 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between text-sm font-semibold">Day {i + 1}
              {f.itinerary.length > 1 ? <Button type="button" size="sm" variant="ghost" aria-label={`Remove day ${i + 1}`} onClick={() => set("itinerary")(f.itinerary.filter((_, n) => n !== i))}><Trash2 className="h-4 w-4" /></Button> : null}
            </div>
            <TextField label="Title" value={d.title} onChange={(title) => setDay(i, { title })} placeholder="Night journey from Delhi" />
            <TextField label="Plan, one point per line" area={3} value={d.points} onChange={(points) => setDay(i, { points })} />
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => set("itinerary")([...f.itinerary, { title: "", points: "" }])}><Plus className="h-4 w-4" aria-hidden /> Add day</Button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Inclusions, one per line" area={4} value={f.inclusions} onChange={set("inclusions")} />
        <TextField label="Exclusions, one per line" area={4} value={f.exclusions} onChange={set("exclusions")} />
      </div>
      <TextField label="Terms and conditions, one per line" area={4} value={f.terms} onChange={set("terms")} />

      <details className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-sm font-semibold">Google and display settings</summary>
        <div className="mt-3 space-y-4">
          <TextField label="Web address" value={f.slug} onChange={set("slug")} hint="Leave empty to make it from the title. Changing it later breaks old links." />
          <TextField label="Google title" value={f.metaTitle} onChange={set("metaTitle")} />
          <TextField label="Google description" area={2} value={f.metaDescription} onChange={set("metaDescription")} />
          <TextField label="Order (small number first)" type="number" value={f.sortOrder} onChange={set("sortOrder")} />
          <CheckField label="Show first on the home page" checked={f.featured} onChange={set("featured")} />
        </div>
      </details>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={save.isPending} loading={save.isPending}>Save package</Button>
      </DialogFooter>
    </form>
  );
}
