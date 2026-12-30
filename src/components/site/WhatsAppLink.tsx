import type { ComponentProps } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { COMPANY } from "@/lib/company";

/** The number is set in Admin → Settings. The one in company.ts is used only until it loads, or if none is saved. */
const siteContactQuery = queryOptions({
  queryKey: ["site-contact"],
  queryFn: () => api<{ whatsappNumber: string }>("/api/public/site-contact"),
  staleTime: 60_000,
  // The website keeps working with the fallback number, so visitors need no error message.
  retry: false,
  meta: { silent: true },
});

export function useWhatsappNumber() {
  const { data } = useQuery(siteContactQuery);
  const number = data?.whatsappNumber || COMPANY.whatsappE164;
  const display = /^91\d{10}$/.test(number) ? `+91 ${number.slice(2, 7)} ${number.slice(7)}` : `+${number}`;
  return { number, display };
}

/** Opens a WhatsApp chat with the business, with the first message already typed. */
export function WhatsAppLink({ text, children, ...props }: Readonly<{ text: string } & Omit<ComponentProps<"a">, "href">>) {
  const { number } = useWhatsappNumber();
  return (
    <a href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}
