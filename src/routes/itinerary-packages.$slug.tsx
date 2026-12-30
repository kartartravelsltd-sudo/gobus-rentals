import { createFileRoute, notFound } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Bus, Check, CheckCircle2, Clock3, MapPin, MessageCircle, X } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { Photo } from "@/components/site/cards";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { durationOf, enquirePackage, packageQuery, unitOf, type ItineraryPackage } from "@/lib/api/packages";
import { inr, isoDay } from "@/lib/catalog";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { queryClient } from "@/lib/query-client";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { breadcrumbSchema } from "@/lib/seo/schemas";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/itinerary-packages/$slug")({
  loader: async ({ params }) => {
    try {
      return await queryClient.ensureQueryData(packageQuery(params.slug));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) throw notFound();
      throw new Error("This package could not be loaded. Please try again.");
    }
  },
  head: ({ loaderData: p }) => {
    if (!p) return {};
    const path = `/itinerary-packages/${p.slug}`;
    const description = p.metaDescription || p.shortDescription || `${p.title}: ${durationOf(p)} from ${p.pickupLocation} to ${p.dropLocation}. ${inr(p.price)} ${unitOf(p)}.`;
    const { meta, links } = buildPageMeta({ title: p.metaTitle || `${p.title} Package`, description, path, ogImage: p.cover?.url || undefined, ogImageAlt: p.title });
    const trip = {
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      name: p.title,
      description,
      url: absoluteUrl(path),
      ...(p.cover?.url ? { image: p.cover.url.startsWith("/") ? absoluteUrl(p.cover.url) : p.cover.url } : {}),
      ...(p.itinerary.length ? { itinerary: { "@type": "ItemList", itemListElement: p.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title })) } } : {}),
      offers: { "@type": "Offer", price: p.price, priceCurrency: "INR", url: absoluteUrl(path), availability: "https://schema.org/InStock" },
    };
    const crumbs = breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Itinerary Packages", path: "/itinerary-packages" }, { name: p.title, path }]);
    return { meta: [...meta, { "script:ld+json": trip } as never, { "script:ld+json": crumbs } as never], links };
  },
  component: PackagePage,
});

function PackagePage() {
  const initial = Route.useLoaderData();
  const { data: p } = useQuery({ ...packageQuery(initial.slug), initialData: initial, initialDataUpdatedAt: 0 });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pb-16 pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Itinerary Packages", to: "/itinerary-packages" }, { label: p.title }]} />
          <div className="relative overflow-hidden rounded-2xl">
            <Photo src={p.cover?.url && cloudinaryUrl(p.cover.url, { width: 1600 })} alt={p.title} cover eager className="aspect-[4/3] w-full sm:aspect-[21/9]" />
          </div>
          <h1 className="mt-6 text-balance font-display text-3xl font-bold sm:text-4xl">{p.title}</h1>
          {p.shortDescription ? <p className="mt-2 max-w-3xl text-lg text-muted-foreground">{p.shortDescription}</p> : null}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 lg:hidden">
            <p><span className="font-display text-2xl font-bold">{inr(p.price)}</span> <span className="text-muted-foreground">{unitOf(p)}</span></p>
            <Button asChild className="h-11"><a href="#book">Request this package</a></Button>
          </div>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
            <div className="min-w-0 space-y-10">
              <dl className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
                <Fact icon={Clock3} label="Duration">{durationOf(p)}</Fact>
                <Fact icon={MapPin} label="Pickup and drop">{p.pickupLocation} to {p.dropLocation}</Fact>
                {p.departure ? <Fact icon={Clock3} label="Departure">{p.departure}</Fact> : null}
                {p.vehicle ? <Fact icon={Bus} label="Vehicle">{p.vehicle}</Fact> : null}
              </dl>

              {p.overview ? <Section title="Overview"><p className="max-w-[70ch] whitespace-pre-line leading-relaxed">{p.overview}</p></Section> : null}

              {p.itinerary.length ? (
                <Section title="Itinerary">
                  <div className="divide-y divide-border rounded-2xl border border-border bg-card">
                    {p.itinerary.map((d, i) => (
                      <details key={i} open={i === 0} className="group px-5">
                        <summary className="flex min-h-14 cursor-pointer items-center gap-3 py-3 font-semibold">
                          <span className="shrink-0 rounded-md bg-primary/10 px-2.5 py-1 text-sm text-primary">Day {i + 1}</span> {d.title.replace(/^day\s*\d+\s*[:.-]?\s*/i, "") || d.title}
                        </summary>
                        <ul className="list-disc space-y-1.5 pb-5 pl-6 leading-relaxed text-muted-foreground">{d.points.map((x) => <li key={x}>{x}</li>)}</ul>
                      </details>
                    ))}
                  </div>
                </Section>
              ) : null}

              {p.inclusions.length || p.exclusions.length ? (
                <div className="grid gap-8 sm:grid-cols-2">
                  {p.inclusions.length ? <Section title="Inclusions"><Marks items={p.inclusions} yes /></Section> : null}
                  {p.exclusions.length ? <Section title="Exclusions"><Marks items={p.exclusions} /></Section> : null}
                </div>
              ) : null}

              {p.gallery.length ? (
                <Section title="Photos">
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {p.gallery.map((g, i) => (
                      <li key={g.url}><a href={g.url} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 1}`}><Photo src={cloudinaryUrl(g.url, { width: 600 })} alt={`${p.title}, photo ${i + 1}`} cover className="aspect-[4/3] w-full rounded-xl" /></a></li>
                    ))}
                  </ul>
                </Section>
              ) : null}

              {p.terms.length ? <Section title="Terms and conditions"><ul className="max-w-[70ch] list-disc space-y-1.5 pl-5 text-muted-foreground">{p.terms.map((t) => <li key={t}>{t}</li>)}</ul></Section> : null}
            </div>

            <aside id="book" className="h-fit scroll-mt-24 lg:sticky lg:top-24"><RequestBox pack={p} /></aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return <section><h2 className="mb-4 font-display text-2xl font-bold">{title}</h2>{children}</section>;
}

function Fact({ icon: Icon, label, children }: Readonly<{ icon: typeof Bus; label: string; children: ReactNode }>) {
  return <div className="flex gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-semibold">{children}</dd></div></div>;
}

function Marks({ items, yes }: Readonly<{ items: string[]; yes?: boolean }>) {
  const Icon = yes ? Check : X;
  return <ul className="space-y-2">{items.map((t) => <li key={t} className="flex gap-2.5"><Icon className={`mt-1 h-4 w-4 shrink-0 ${yes ? "text-emerald-700" : "text-destructive"}`} aria-hidden /> {t}</li>)}</ul>;
}

const fieldClass = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

function Field({ label, onValue, ...props }: Readonly<{ label: string; onValue: (v: string) => void } & Omit<React.ComponentProps<"input">, "onChange">>) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label><input id={id} className={fieldClass} onChange={(e) => onValue(e.target.value)} {...props} /></div>;
}

function RequestBox({ pack }: Readonly<{ pack: ItineraryPackage }>) {
  const [f, setF] = useState({ name: "", phone: "", email: "", travelDate: "", travellers: "2" });
  const set = (key: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [key]: v }));
  const people = Math.max(1, Number(f.travellers) || 1);
  const send = useMutation({ mutationFn: () => enquirePackage(pack.slug, { ...f, travellers: people }), onError: () => undefined });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-lg">
      <p>
        {pack.originalPrice ? <s className="mr-2 text-muted-foreground">{inr(pack.originalPrice)}</s> : null}
        <span className="font-display text-3xl font-bold">{inr(pack.price)}</span> <span className="text-muted-foreground">{unitOf(pack)}</span>
      </p>
      {send.isSuccess ? (
        <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-emerald-950">
          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5" aria-hidden /> Request received</p>
          <p className="mt-1 text-sm">We will call {f.phone} to confirm the trip for {people} {people === 1 ? "person" : "people"}. You pay only after that.</p>
        </div>
      ) : (
        <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
          <Field label="Your name" required minLength={2} autoComplete="name" value={f.name} onValue={set("name")} />
          <Field label="Mobile number" type="tel" required autoComplete="tel" value={f.phone} onValue={set("phone")} />
          <Field label="Email (optional)" type="email" autoComplete="email" value={f.email} onValue={set("email")} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Travel date" type="date" required min={isoDay()} value={f.travelDate} onValue={set("travelDate")} />
            <Field label="Travellers" type="number" required min={1} max={2000} inputMode="numeric" value={f.travellers} onValue={set("travellers")} />
          </div>
          <p className="flex items-baseline justify-between border-t border-border pt-3"><span>Total</span><span className="font-display text-xl font-bold tabular-nums">{inr(pack.priceUnit === "group" ? pack.price : pack.price * people)}</span></p>
          {send.error ? <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{send.error.message}</p> : null}
          <Button type="submit" size="lg" className="h-12 w-full text-base font-semibold" disabled={send.isPending} loading={send.isPending}>Request this package</Button>
          <p className="text-center text-sm text-muted-foreground">Free request. We call you before any payment.</p>
        </form>
      )}
      <Button asChild variant="outline" className="mt-3 h-12 w-full"><WhatsAppLink text={`Hi, I want to book the package: ${pack.title}`}><MessageCircle className="h-4 w-4" aria-hidden /> Ask on WhatsApp</WhatsAppLink></Button>
    </div>
  );
}
