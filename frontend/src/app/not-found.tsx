import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] items-center bg-[#F4F2ED] py-20">
      <Container className="max-w-2xl text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#101E32] text-[#D6A94F]">
          <Compass className="h-8 w-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#147D78]">
          404 — Page Not Found
        </p>
        <h1 className="mt-3 font-heading text-3xl font-extrabold text-[#101E32] sm:text-4xl">
          We Could Not Find That Page
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#687586]">
          The page you requested may have moved or is unavailable. Return to the
          TNHOA homepage or explore our membership and bylaws sections.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3.5">
          <Button asChild variant="default" size="lg">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/contact">
              <span>Contact Association</span>
            </Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}
