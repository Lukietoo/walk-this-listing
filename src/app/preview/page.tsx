import Link from "next/link";
import { ChevronLeft, Footprints } from "lucide-react";
import { samplePlan as plan } from "@/data/sample-listing";
import { Plan } from "@/components/Plan";
export default function Preview() {
  return (
    <main className="preview paper">
      <header className="bar">
        <Link className="inline-flex items-center gap-1 font-semibold" href="/">
          <ChevronLeft size={19} />
          Listing
        </Link>
        <h1>
          {plan.listing?.address} <span> / Floor plan</span>
        </h1>
        <Link href="/walk" className="primary">
          <Footprints size={18} />
          Walk this listing
        </Link>
      </header>
      <Plan plan={plan} mode="inspect" />
      <div className="legend">
        <span>
          <i />
          Starting position
        </span>
        <span>
          <i />
          Wall
        </span>
        <span>
          <i />
          Window
        </span>
      </div>
    </main>
  );
}
