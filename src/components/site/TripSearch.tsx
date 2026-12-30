import { useId, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaceInput } from "@/components/site/PlaceInput";
import { isoDay, type TripType } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

type Props = {
  defaultFrom?: string;
  /** Keeps the customer’s category or vehicle when they start from a listing page. */
  category?: string;
  vehicle?: string;
  className?: string;
};

export function TripSearch({ defaultFrom = "", category, vehicle, className }: Readonly<Props>) {
  const navigate = useNavigate();
  const id = useId();
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState("");
  const [trip, setTrip] = useState<TripType>("oneway");
  const [date, setDate] = useState("");
  const [ret, setRet] = useState("");
  const [pax, setPax] = useState("");

  return (
    <form
      className={cn("rounded-2xl border border-border bg-card p-4 text-foreground shadow-xl sm:p-5", className)}
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({
          to: "/book",
          search: {
            from: from.trim(),
            to: to.trim(),
            date,
            trip,
            ...(trip === "round" && ret ? { ret } : {}),
            pax: Number(pax) || undefined,
            cat: category,
            vehicle,
          },
        });
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-lg font-semibold">Request a quote</p>
        <div className="flex gap-4 text-sm" role="radiogroup" aria-label="Trip type">
          {(
            [
              ["oneway", "One way"],
              ["round", "Round trip"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-10 cursor-pointer items-center gap-2 font-medium">
              <input type="radio" name={`${id}-trip`} checked={trip === value} onChange={() => setTrip(value)} className="h-4 w-4 accent-primary" />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className={cn("grid gap-3 md:grid-cols-2", trip === "round" ? "lg:grid-cols-[1.4fr_1.4fr_1fr_1fr_.7fr_auto]" : "lg:grid-cols-[1.5fr_1.5fr_1fr_.7fr_auto]")}>
        <PlaceInput label="Pickup address" value={from} onChange={setFrom} placeholder="Area, city or PIN code" required />
        <PlaceInput label="Drop address" value={to} onChange={setTo} placeholder="City or PIN code" required />
        <div>
          <label htmlFor={`${id}-date`} className="mb-1.5 block text-sm font-medium">
            Travel date
          </label>
          <input id={`${id}-date`} type="date" required min={isoDay()} value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </div>
        {trip === "round" ? (
          <div>
            <label htmlFor={`${id}-ret`} className="mb-1.5 block text-sm font-medium">
              Return date
            </label>
            <input id={`${id}-ret`} type="date" required min={date || isoDay()} value={ret} onChange={(e) => setRet(e.target.value)} className={fieldClass} />
          </div>
        ) : null}
        <div>
          <label htmlFor={`${id}-pax`} className="mb-1.5 block text-sm font-medium">
            People
          </label>
          <input id={`${id}-pax`} type="number" inputMode="numeric" min={1} max={2000} placeholder="e.g. 12" value={pax} onChange={(e) => setPax(e.target.value)} className={fieldClass} />
        </div>
        <Button type="submit" size="lg" className="h-12 self-end px-6 text-base font-semibold md:col-span-2 lg:col-span-1">
          Request quote <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </form>
  );
}
