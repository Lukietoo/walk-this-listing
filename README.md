# Walk This Listing

**Turn any listing’s floor plan into a walkable 3D open house.**

Open the fictional listing at **1428 Maplewood Lane**, inspect its floor plan, then step through the front door. M0 is a single-story, furnished demo designed to take a visitor from the landing page to walking in under a minute. It needs no account, API key or remote model.

| Listing and floor plan | Walkthrough |
| --- | --- |
| _Screenshot placeholder for the listing card and expanded SVG_ | _GIF placeholder for a walk from the entry to the dining area_ |

## Run locally

Use a current Node.js 22 release (22.12 or newer) or Node.js 24 and npm. The 3D tour needs a WebGL 2 browser. No environment variables are required.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Select the drawing for [the inspection view](http://localhost:3000/preview), or choose **Walk this listing** to go directly to [the tour](http://localhost:3000/walk). For a production check, run `npm run build` followed by `npm start`.

| Action | Desktop | Touch |
| --- | --- | --- |
| Look | Click for pointer lock, drag or use arrow keys | Swipe on the right side of the scene |
| Move | WASD, hold Shift for faster motion | Drag in the lower-left corner |
| Use the toolbar | Esc releases the cursor | Tap a control |
| Inspect the house | O or Overview, drag or use arrows to orbit, scroll or press + / − to zoom | Overview, drag and pinch |
| Change rooms | M, minimap or Jump to room | Tap the minimap or Jump to room |
| Toggle lighting | Evening or Day | Evening or Day |
| Return to the listing | Listing | Listing |

On a phone, put your left thumb in the lower-left area of the scene. The joystick centers on your touch. Drag farther to walk faster and lift to stop. Use your right thumb to look around while moving. Rotating your phone or leaving the app stops movement.

The minimap is north-up. The blue marker tracks the camera and the cone indicates its heading. Select a room on the expanded map or use its keyboard-accessible room list to start at the doorway. Press M even while walking with the mouse locked. It releases the cursor and opens the map. The tour pauses while the map is open. Esc closes it without changing your position. Doors are rendered open. From the living room, head north to the kitchen or turn east through the wide opening into the hall. The primary bedroom has the only entrance to its ensuite.

### When 3D is unavailable

If the renderer fails to start or the browser loses its WebGL context, the tour switches to the interactive floor plan. Select a room on the drawing or use Tab and Enter in the room list. **Retry 3D** starts at the selected room, or at your last walking position and heading if you left the selection alone. Your day or evening setting stays in place. The listing and full-size preview remain available without WebGL.

## Architecture

The floor plan is a JSON-compatible data contract. Zod checks the sample on import. The SVG, minimap, mesh generation and navigation code all consume that result. The Next.js App Router renders the listing and inspection pages with SVG. The walkthrough loads React Three Fiber and drei on the client, with Zustand coordinating navigation, lighting and the HUD. Tailwind and CSS handle layout.

```mermaid
flowchart TD
  A["Sample data"] --> B["Zod validation"]
  B --> C["FloorPlan"]
  C --> D["SVG plan and minimap"]
  C --> E["Wall segments and furniture bounds"]
  C --> F["Room polygons and materials"]
  E --> G["Collision checks"]
  E --> H["3D scene"]
  F --> H
  G --> I["Camera pose"]
  I --> D
  I --> H
```

| Path | Responsibility |
| --- | --- |
| `src/lib/schema.ts` | Defines units, listing fields, geometry, placements and references. Rejects invalid dimensions and out-of-bounds openings. |
| `src/data/sample-listing.ts` | Supplies the fictional home, room entry poses, furniture and plan labels. |
| `src/lib/geometry.ts` | Splits walls around openings and tests movement against oriented rectangles. |
| `src/components/Plan.tsx` | Draws one SVG in card, inspection and minimap modes. |
| `src/components/walk/` | Generates surfaces, furnishings, light and controls. The store holds transient tour state. |
| `src/app/walk/page.tsx` | Provides the room menu, day switch, overview, joystick, minimap and return link. |

### Geometry conventions

- All lengths use the declared plan unit. The sample uses feet. A 2D point is `[x, z]` with east along +X and south along +Z. Height is +Y. The northwest exterior wall intersection is the origin.
- Opening offsets run along the wall from its start to the near jamb. Sills are measured from the floor. A wall is split at jambs, sills and lintels, so the openings are real gaps.
- Furniture uses a footprint center, local `[width, depth, height]` and a clockwise rotation in degrees from facing south. Camera headings are clockwise degrees from north.
- The sample’s 44 × 34 ft exterior rectangle encloses 1,496 sq ft. The fictional listing reports 1,480 sq ft. Listed area is metadata. It does not rescale the walls. The 9 ft ceiling covers the indoor rooms. The back patio sits outside the footprint.
- The open living and kitchen zones include circulation space and the entry. A short hall serves both secondary bedrooms, a hall bath, laundry and the primary suite.
- The player has a 0.72 ft radius. Movement uses short steps and slides along the closest surface, including rotated furniture and door corners. The walkthrough and collision checks share the same frame and baseboard dimensions. Windows stay solid, even above low sills. Rugs are walkable. The camera can step outside onto the patio or front lawn within a bounded yard.
- Furniture parts share one merged mesh. Floor textures, plants and trees are generated in code. Rendering pauses while the camera and scene are idle.

### Rendering budget

The sample uses three instanced meshes for 210 opaque building parts, 44 trunks and 44 tree crowns. Each batch shares a geometry and material, with a transform and color per instance. Three.js culls a whole batch at once, so it can process more offscreen triangles in exchange for fewer draw calls. The 13 glass panes stay separate so Three.js can sort them by depth. Floors, furniture and shadows have their own rendering costs.

## Decisions

**Keep the schema central.** A corrected wall should move in the plan, mesh and collision system together. The schema also makes invalid references testable without starting a browser. Schema validation alone cannot establish whether a room is reachable, so separate spatial tests exercise the furnished sample.

**Keep a person in the loop.** A screenshot can omit a measurement or make a window look like a doorway. In M2 a PlanExtractor will draft a plan from a floor-plan image. The user will check scale, room boundaries and openings in the M1 editor, with a live 3D preview. Only a validated, reviewed plan should be shared. Ordinary listing photos cannot establish the complete layout.

**Avoid scraping.** Many listings lack a floor plan. Site terms, access restrictions and changing markup make direct scraping a poor foundation for a repeatable demo. A future ListingAdapter can supply permitted metadata with manual entry as fallback. Square footage can help check scale. It cannot establish room shapes.

**Separate rendering from extraction.** A future RenderProvider can produce a room image from an approved scene. Walking the home will continue to work locally. M0 makes no AI or listing requests.

## Verification

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

Vitest covers the schema, window and furniture clearances, both directions through every door, and off-center approaches at walking and sprint speeds. It also checks for two feet of unobstructed forward motion after every jump and a straight walk from the kitchen to the patio. Three.js raycasts check the actual instanced geometry at doors, windows and frames. A half-foot grid search runs the same collision code as the camera, starting at the front door and checking every destination without using the lawn as a shortcut. This checks the sample, not arbitrary future plans.

Recovery tests check the fallback markup, interrupted input, repeated failures and room selection across retries. Overview tests run the keyboard commands against a Three.js camera and the orbit controls used by drei.

For a repeatable browser smoke of the sample visitor path, run the production build locally, with Playwright installed separately (no new runtime dependency):

```sh
npm run start
# in another terminal
node tests/browser-first-tour.cjs
```

Set `WALK_TEST_BASE` to a different local server URL, `CHROMIUM_EXECUTABLE` to a separately installed Chromium executable, and `WALK_TEST_SCREENSHOT` to optionally capture the actual interior hallway. The test enters from the listing, moves its real camera through the first interior doorway using supported keyboard/drag controls, checks the adjacent solid wall blocks movement, opens the floor-plan preview and returns to the listing. It asserts reaching the Hall within 60 seconds and records elapsed wall-clock time. [Actual browser evidence](docs/first-tour-verification.png).

For a manual smoke test, open the drawing, check its dimensions, enter the house, walk from the living area to the kitchen and cross the patio slider. Return through the hall, try each room jump and toggle lighting. Confirm that O returns you to your last walking position and Esc releases the mouse. Test on a touch device before release. With WebGL disabled, confirm that the plan and room buttons are usable by keyboard and that a failed retry preserves your selection.

## Milestones

- [x] **M0** Sample listing to walkable furnished 3D house, with a read-only plan preview.
- [ ] **M1** 2D correction editor with live 3D preview and JSON save/load.
- [ ] **M2** Floor-plan image upload and vision extraction into the editor.
- [ ] **M3** Furniture, material and lighting polish plus one photoreal room render.
- [ ] **M4** GLB export, snapshot sharing, deployment and a demo video.
- [ ] **Stretch** Generated walkthrough video and a listing-URL metadata adapter.

There is no upload flow, editor, listing import, authentication, database, payment system or hosted rendering service in M0.
