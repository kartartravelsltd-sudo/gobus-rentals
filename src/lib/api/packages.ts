import { api } from "@/lib/api";

type PackagePhoto = { url: string; publicId?: string };
export type PackageCardData = {
  _id: string; title: string; slug: string; shortDescription?: string; pickupLocation: string; dropLocation: string; days: number; nights: number;
  price: number; originalPrice?: number | null; priceUnit: "person" | "group"; cover?: PackagePhoto; vehicle?: string; featured?: boolean;
};
export type ItineraryPackage = PackageCardData & {
  overview?: string; departure?: string; gallery: PackagePhoto[]; itinerary: { title: string; points: string[] }[];
  inclusions: string[]; exclusions: string[]; terms: string[]; metaTitle?: string; metaDescription?: string; sortOrder?: number; status: "draft" | "published";
};
export type PackageList<T = PackageCardData> = { items: T[]; pagination: { total: number; page: number; limit: number; pages: number } };

export const packagesQuery = (page = 1) => ({
  queryKey: ["packages", page],
  queryFn: () => api<PackageList>(`/api/public/packages?page=${page}`),
});
export const packageQuery = (slug: string) => ({
  queryKey: ["package", slug],
  queryFn: () => api<ItineraryPackage>(`/api/public/packages/${encodeURIComponent(slug)}`),
});
export const enquirePackage = (slug: string, body: unknown) => api(`/api/public/packages/${encodeURIComponent(slug)}/enquire`, { method: "POST", body: JSON.stringify(body) });

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const durationOf = (p: Pick<PackageCardData, "days" | "nights">) => (p.nights ? `${count(p.nights, "night")}, ${count(p.days, "day")}` : count(p.days, "day"));
export const unitOf = (p: Pick<PackageCardData, "priceUnit">) => (p.priceUnit === "group" ? "for the full group" : "per person");
