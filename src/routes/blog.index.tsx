import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { buildPageMeta } from "@/lib/seo/buildMeta";
import { COMPANY } from "@/lib/company";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CalendarDays, Clock3, Search } from "lucide-react";
import { api } from "@/lib/api";
import { fetchBlogs, type BlogPost } from "@/lib/api/content";
import { queryClient } from "@/lib/query-client";
import { Button } from "@/components/ui/button";
import { cloudinaryUrl } from "@/lib/cloudinary";
import { PageLoader } from "@/components/ui/page-loader";

type BlogSearch = { category?: string; tag?: string; page?: number };

const blogsQuery = (s: BlogSearch & { q?: string }) => ({
  queryKey: ["public-blogs", s.q ?? "", s.category ?? "", s.tag ?? "", s.page ?? 1],
  queryFn: () => fetchBlogs({ q: s.q, category: s.category, tag: s.tag, page: s.page }),
});

/** This is an index file on purpose: as "blog.tsx" it was the parent of every article and showed this list instead of the article. */
export const Route = createFileRoute("/blog/")({
  validateSearch: (s: Record<string, unknown>): BlogSearch => ({
    category: typeof s.category === "string" && s.category ? s.category : undefined,
    tag: typeof s.tag === "string" && s.tag ? s.tag : undefined,
    page: Math.floor(Number(s.page)) > 1 ? Math.floor(Number(s.page)) : undefined,
  }),
  loaderDeps: ({ search }) => search,
  // Loaded before the page is built, so Google finds a link to every article in the HTML.
  loader: ({ deps }) => queryClient.ensureQueryData(blogsQuery(deps)).catch(() => undefined),
  component: BlogIndex,
  head: ({ match }) => {
    const { category, tag, page } = match.search;
    const { meta, links } = buildPageMeta({
      title: `Bus Rental Blog India | ${COMPANY.platformBrand}`,
      description: `Guides on corporate bus rental, employee transport, Urbania, pricing, and fleet decisions — ${COMPANY.legalName}.`,
      path: page ? `/blog?page=${page}` : "/blog",
      // Filtered lists repeat the same articles.
      noindex: !!(category || tag),
      keywords:
        "bus rental blog India, corporate bus hire guide, employee transportation tips, Urbania rental, bus contract pricing",
    });
    return { meta, links };
  },
});

function BlogIndex() {
  const initial = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { category = "", tag = "" } = search;
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const wait = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(wait);
  }, [text]);
  const setCategory = (slug: string) => navigate({ search: { category: slug || undefined, tag: tag || undefined } });
  const setTag = (slug: string) => navigate({ search: { category: category || undefined, tag: slug || undefined } });

  const catsQ = useQuery({
    queryKey: ["public-blog-categories"],
    queryFn: () => api<{ items: { name: string; slug: string }[] }>("/api/public/blog-categories"),
  });
  const tagsQ = useQuery({
    queryKey: ["public-blog-tags"],
    queryFn: () => api<{ items: { name: string; slug: string }[] }>("/api/public/blog-tags"),
  });
  const blogsQ = useQuery({
    ...blogsQuery(q ? { q, category: search.category, tag: search.tag } : search),
    initialData: q ? undefined : initial,
    initialDataUpdatedAt: 0,
    placeholderData: keepPreviousData,
  });
  const recentQ = useQuery(blogsQuery({}));
  const page = blogsQ.data?.page ?? 1;
  const pages = blogsQ.data?.pages ?? 1;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-20 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Blog" }]} />
          <h1 className="font-display text-3xl sm:text-4xl font-bold mb-3">Corporate transport & bus rental blog</h1>
          <p className="text-muted-foreground mb-6 max-w-2xl">
            Practical guides for companies and travellers — curated by {COMPANY.legalName}.
          </p>

          <div className="flex flex-col lg:flex-row gap-8">
            <div className="flex-1 space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Search articles…"
                  aria-label="Search articles"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`text-xs px-2 py-1 rounded border ${!category ? "bg-primary text-primary-foreground" : ""}`}
                  onClick={() => setCategory("")}
                >
                  All categories
                </button>
                {(catsQ.data?.items || []).map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    className={`text-xs px-2 py-1 rounded border ${category === c.slug ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => setCategory(c.slug)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(tagsQ.data?.items || []).map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    className={`text-xs px-2 py-1 rounded-full border ${tag === t.slug ? "bg-primary text-primary-foreground" : ""}`}
                    onClick={() => setTag(tag === t.slug ? "" : t.slug)}
                  >
                    #{t.name}
                  </button>
                ))}
              </div>

              {blogsQ.isLoading && <PageLoader compact />}
              <div className="space-y-4">
                {(blogsQ.data?.items || []).map((post: BlogPost) => (
                  <Link
                    key={post.slug}
                    to="/blog/$slug"
                    params={{ slug: post.slug }}
                    className="block border rounded-xl p-5 hover:border-primary transition-colors bg-card"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {post.featuredImage?.url ? (
                        <img
                          src={cloudinaryUrl(post.featuredImage.url, { width: 640 })}
                          alt=""
                          width={640}
                          height={400}
                          className="aspect-[16/10] w-full shrink-0 rounded-lg bg-muted object-cover sm:w-48"
                          loading="lazy"
                        />
                      ) : null}
                      <div>
                        <h2 className="font-semibold text-lg mb-1">{post.title}</h2>
                        <p className="text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>
                        <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock3 className="w-3 h-3" /> {post.readTimeMinutes || 5} min
                          </span>
                          {post.publishedAt ? (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="w-3 h-3" />
                              {new Date(post.publishedAt).toLocaleDateString("en-IN")}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {blogsQ.data && !blogsQ.data.items.length ? <p className="text-sm text-muted-foreground">No article found. Try another word or category.</p> : null}
              {blogsQ.isError && !blogsQ.data ? <p className="text-sm text-destructive">Articles could not be loaded. Please try again.</p> : null}
              {pages > 1 && !q ? (
                <nav aria-label="Blog pages" className="flex items-center justify-center gap-3 pt-2 text-sm">
                  {page > 1 ? <Button asChild variant="outline"><Link to="/blog" search={{ ...search, page: page > 2 ? page - 1 : undefined }}>Newer</Link></Button> : null}
                  <span className="text-muted-foreground">Page {page} of {pages}</span>
                  {page < pages ? <Button asChild variant="outline"><Link to="/blog" search={{ ...search, page: page + 1 }}>Older</Link></Button> : null}
                </nav>
              ) : null}
            </div>

            <aside className="lg:w-72 space-y-4">
              <div className="border rounded-xl p-4 bg-card">
                <h3 className="font-semibold mb-3">Recent blogs</h3>
                <ul className="space-y-2">
                  {(recentQ.data?.items ?? []).slice(0, 5).map((p) => (
                    <li key={p.slug}>
                      <Link to="/blog/$slug" params={{ slug: p.slug }} className="text-sm hover:text-primary">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Badge variant="secondary">Updated 2026</Badge>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
