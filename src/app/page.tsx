import Link from "next/link";
import {
  Bath,
  BedDouble,
  Expand,
  Footprints,
  House,
  Scan,
  Layers2,
} from "lucide-react";
import { samplePlan as plan } from "@/data/sample-listing";
import { Header } from "@/components/Header";
import { Plan } from "@/components/Plan";

export default function Home() {
  const home = plan.listing!;
  return (
    <>
      <Header />
      <main className="wrap landing">
        <h1>
          Turn any listing’s floor plan into a <br />
          <span>walkable 3D open house.</span>
        </h1>
        <article className="listing">
          <Link
            href="/preview"
            aria-label="Expand floor plan"
            className="paper drawing"
          >
            <span className="plan-title">
              <Layers2 size={17} />
              Floor plan
            </span>
            <span className="tool expand">
              <Expand size={19} />
            </span>
            <Plan plan={plan} />
            <span className="compass">
              N
              <svg width="17" height="21" viewBox="0 0 16 20">
                <path d="M8 0L16 20 8 15 0 20Z" fill="#405e80" />
                <path d="M8 0V15L16 20Z" fill="#9eb4cd" />
              </svg>
            </span>
          </Link>
          <div className="details">
            <div className="badge">
              <House size={16} strokeWidth={2.2} />
              Sample listing
            </div>
            <h2>${home.price?.toLocaleString("en-US")}</h2>
            <p className="address">{home.address}</p>
            <div className="stats">
              <span>
                <BedDouble />
                {home.beds} bd
              </span>
              <span>
                <Bath />
                {home.baths} ba
              </span>
              <span>
                <Scan />
                {home.sqft?.toLocaleString("en-US")} sqft
              </span>
            </div>
            <Link href="/walk" className="primary">
              <Footprints size={21} />
              Walk this listing
            </Link>
            <p className="caption">
              {home.stories === 1 ? "Single story" : home.stories + " stories"}{" "}
              <span>·</span> No sign-up required
            </p>
          </div>
        </article>
        <p className="note">
          This sample home is fictional. Floor plan uploads and listing import
          are coming later.
        </p>
      </main>
    </>
  );
}
