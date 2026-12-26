import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Walk from "@/app/walk/page";
import { useTour } from "@/components/walk/store";
import { samplePlan } from "@/data/sample-listing";

it.each(["lost", "unavailable"] as const)(
  "renders a usable plan instead of the 3D controls when the scene is %s",
  (status) => {
    // React reads Zustand's initial snapshot during server rendering.
    const initial = useTour.getInitialState();
    const previous = initial.status;
    try {
      initial.status = status;
      const markup = renderToStaticMarkup(<Walk />);
      expect(markup).toContain(
        status === "lost" ? "3D view interrupted" : "3D view unavailable",
      );
      expect(markup).toContain("Retry 3D");
      expect(markup).toContain('href="/preview"');
      expect(markup).toContain('href="/"');
      expect(markup).toContain("Furnished floor plan");
      expect(markup).toContain('aria-current="location"');
      expect(markup.match(/<button/g)).toHaveLength(
        samplePlan.rooms.length + 1,
      );
      expect(markup).not.toContain("Preparing the house");
      expect(markup).not.toContain("Jump to room");
    } finally {
      initial.status = previous;
    }
  },
);
