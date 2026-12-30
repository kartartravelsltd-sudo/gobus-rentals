import { Link } from "@tanstack/react-router";
import { MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppLink } from "@/components/site/WhatsAppLink";
import { COMPANY } from "@/lib/company";

export function StickyLeadBar() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur-md shadow-[0_-4px_24px_rgba(0,0,0,0.08)] md:hidden">
      <div className="max-w-7xl mx-auto px-3 py-2 flex items-center gap-2">
        <Link to="/book" className="flex-1">
          <Button className="h-11 w-full font-semibold">Request a quote</Button>
        </Link>
        <Button asChild variant="outline" className="h-11 shrink-0 px-4">
          <WhatsAppLink text="Hi, I want to book a vehicle." aria-label="WhatsApp">
            <MessageCircle className="w-4 h-4" />
          </WhatsAppLink>
        </Button>
        <a href={`tel:+91${COMPANY.contactPhone}`} className="shrink-0">
          <Button variant="secondary" className="h-11 px-4" aria-label="Call">
            <Phone className="w-4 h-4" />
          </Button>
        </a>
      </div>
    </div>
  );
}
