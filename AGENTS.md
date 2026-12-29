# Walk This Listing

Turn any listing’s floor plan into a walkable 3D open house. The first visit should take less than a minute from the listing to a furnished room. Keep the sample path available without accounts or API keys.

## Scope and sequence

- M0 covers one fictional home, a listing card at `/`, SVG inspection at `/preview`, and a procedural WebGL walkthrough at `/walk`. Preserve the front-door spawn, pointer lock and drag fallback, keyboard and touch movement, collision, minimap, room jumps, overview and lighting switch.
- M1 adds a 2D correction editor, live 3D preview and JSON round trips.
- M2 adds floor-plan image extraction. A future PlanExtractor returns a draft for human correction. Never infer a definitive layout from listing photos.
- M3 improves furniture, materials and lighting and adds a single photoreal room image through a RenderProvider.
- M4 adds GLB export, snapshot sharing, deployment and a demo video.
- Stretch work includes generated walkthrough video and a ListingAdapter for permitted metadata only. Never scrape listing sites. Keep manual entry available.

Do not add later features in M0. Keep auth, databases, payments and external scene assets out of the sample path.

## Architecture

- Keep strict TypeScript, Next.js App Router, Tailwind, R3F, drei, Zustand, Zod and Vitest.
- Start with `src/lib/schema.ts`. Validate at every input boundary. The single sample lives in `src/data/sample-listing.ts`. No sample coordinates, room IDs or room-specific meshes belong in the renderers.
- Plan points are [east, south]. Z is south and Y is up in Three.js. The README defines dimensions, angles and offsets.
- Keep solid geometry and collision derived from the same wall segments. Keep the SVG plan, ceiling, furniture and minimap synchronized. Check doorway clearances whenever moving fixtures.
- Keep browser APIs inside client components. Avoid server credentials, network requests and runtime asset downloads for the demo.

## Verification

Use Node 22.12+ and npm. Run `npm ci`, `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. Use `npm run dev` to check all three routes. Test every jump, cross doors, try walls and windows, release pointer lock with Esc and return to the listing. Check mobile drag and joystick on touch hardware when available.
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Issue workflow

1. Read [the spec](SPEC.md) and [the plan](PLAN.md). Check open PRs and assignments before claiming a Ready issue. Keep dependent work in Backlog until prerequisites merge.
2. Move the issue to In Progress when work starts. Use a separate branch per issue. Coordinate shared files before editing.
3. Follow the verification section above. Keep the sample path independent of editing tools.
4. Open a PR with `Closes #<number>`, evidence for each acceptance check, and any untested cases. Include a short recording for visual changes. Move to In Review.
5. Leave merging to the maintainer unless authorized. Mark Done after merge and verification. If the board is unavailable, record progress on the issue.
