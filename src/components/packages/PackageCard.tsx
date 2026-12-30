import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock3, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo, SectionTitle } from "@/components/site/cards";
import { durationOf, packagesQuery, unitOf, type PackageCardData } from "@/lib/api/packages";
import { inr } from "@/lib/catalog";
import { cloudinaryUrl } from "@/lib/cloudinary";

export function PackageCard({ pack }: Readonly<{ pack: PackageCardData }>) {
  return (
    <Link
      to="/itinerary-packages/$slug"
      params={{ slug: pack.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-primary/50 hover:shadow-lg"
    >
      <div className="overflow-hidden">
        <Photo src={pack.cover?.url && cloudinaryUrl(pack.cover.url, { width: 720 })} alt={pack.title} cover className="aspect-[4/3] w-full transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-semibold leading-snug group-hover:text-primary">{pack.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Clock3 className="h-4 w-4 shrink-0" aria-hidden /> {durationOf(pack)}</p>
        <p className="flex items-start gap-1.5 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {pack.pickupLocation} to {pack.dropLocation}</p>
        <p className="mt-auto pt-2">
          {pack.originalPrice ? <s className="mr-2 text-sm text-muted-foreground">{inr(pack.originalPrice)}</s> : null}
          <span className="font-display text-xl font-bold">{inr(pack.price)}</span> <span className="text-sm text-muted-foreground">{unitOf(pack)}</span>
        </p>
      </div>
    </Link>
  );
}

/** Home page strip. It stays hidden until the first package is published. */
export function PackagesSection() {
  const { data } = useQuery({ ...packagesQuery(1), meta: { silent: true } });
  if (!data?.items.length) return null;
  const items = [...data.items].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4);
  return (
    <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 sm:pb-16 lg:px-8">
      <SectionTitle title="Itinerary packages" text="Ready trips with a fixed price, pickup point and day-wise plan." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <PackageCard key={p.slug} pack={p} />)}</div>
      <Button asChild variant="outline" size="lg" className="mt-6 h-12"><Link to="/itinerary-packages">See all packages</Link></Button>
    </section>
  );
}
