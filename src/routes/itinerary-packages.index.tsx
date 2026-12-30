import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PackageCard } from "@/components/packages/PackageCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { CardSkeletons } from "@/components/site/cards";
import { Button } from "@/components/ui/button";
import { packagesQuery } from "@/lib/api/packages";
import { queryClient } from "@/lib/query-client";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { breadcrumbSchema } from "@/lib/seo/schemas";

export const Route = createFileRoute("/itinerary-packages/")({
  validateSearch: (s: Record<string, unknown>): { page?: number } => ({ page: Math.floor(Number(s.page)) > 1 ? Math.floor(Number(s.page)) : undefined }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => queryClient.ensureQueryData(packagesQuery(deps.page)).catch(() => undefined),
  head: ({ match }) => {
    const { page } = match.search;
    const { meta, links } = buildPageMeta({
      title: "Itinerary Packages by Bus",
      description: "Bus tour packages with a fixed price, pickup and drop point, day-wise itinerary and photos. Choose a trip and send a free request.",
      path: page ? `/itinerary-packages?page=${page}` : "/itinerary-packages",
      keywords: "bus tour packages, itinerary packages, Delhi to Manali bus package, group tour packages India",
    });
    return { meta: [...meta, { "script:ld+json": breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Itinerary Packages", path: "/itinerary-packages" }]) } as never], links };
  },
  component: PackagesPage,
});

function PackagesPage() {
  const initial = Route.useLoaderData();
  const { page = 1 } = Route.useSearch();
  const { data, isError } = useQuery({ ...packagesQuery(page), initialData: initial, initialDataUpdatedAt: 0, placeholderData: keepPreviousData });
  const pages = data?.pagination.pages ?? 1;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pb-16 pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Itinerary Packages" }]} />
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Itinerary Packages</h1>
          <p className="mb-8 mt-3 max-w-2xl text-muted-foreground">Complete bus trips with a fixed price. Every package shows the pickup and drop point, the plan for each day and what is included.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {!data && !isError ? <CardSkeletons count={3} /> : null}
            {data?.items.map((p) => <PackageCard key={p.slug} pack={p} />)}
          </div>
          {isError && !data ? <p className="text-destructive">Packages could not be loaded. Please refresh the page.</p> : null}
          {data && !data.items.length ? (
            <div className="max-w-xl rounded-2xl border border-border bg-card p-6">
              <p className="font-semibold">New packages are coming soon.</p>
              <p className="mt-1 text-muted-foreground">Tell us your route and dates and we will plan the trip for you.</p>
              <Button asChild className="mt-4 h-11"><Link to="/book">Request a quote</Link></Button>
            </div>
          ) : null}
          {pages > 1 ? (
            <nav aria-label="Package pages" className="mt-8 flex items-center justify-center gap-3 text-sm">
              {page > 1 ? <Button asChild variant="outline"><Link to="/itinerary-packages" search={{ page: page > 2 ? page - 1 : undefined }}>Previous</Link></Button> : null}
              <span className="text-muted-foreground">Page {page} of {pages}</span>
              {page < pages ? <Button asChild variant="outline"><Link to="/itinerary-packages" search={{ page: page + 1 }}>Next</Link></Button> : null}
            </nav>
          ) : null}
        </div>
      </main>
      <Footer />
    </div>
  );
}
