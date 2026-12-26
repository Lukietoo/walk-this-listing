import { afterEach, expect, it } from "vitest";
import { useTour } from "../src/components/walk/store";
import { samplePlan } from "../src/data/sample-listing";
import { beginStick } from "../src/lib/input";
import type { Pose } from "../src/lib/schema";

afterEach(() => useTour.setState(useTour.getInitialState()));

it("retries a failed start at the front door", () => {
  const start = samplePlan.rooms.find(
    (r) => r.id === samplePlan.startRoomId,
  )!.entry;
  useTour.getState().fail("unavailable");
  expect(useTour.getState()).toMatchObject({
    status: "unavailable",
    pose: start,
  });
  useTour.getState().retry();
  expect(useTour.getState()).toMatchObject({
    status: "loading",
    destination: start,
  });
});

it("cancels active input on context loss and resumes the last walking pose and light", () => {
  const pose: Pose = { position: [14, 28], heading: 127 };
  useTour.setState({
    status: "ready",
    pose,
    evening: true,
    locked: true,
    stick: beginStick(1, [70, 70], {
      left: 0,
      top: 0,
      width: 150,
      height: 150,
    }),
  });
  useTour.getState().fail("lost");
  expect(useTour.getState()).toMatchObject({
    status: "lost",
    locked: false,
    stick: null,
  });
  useTour.getState().retry();
  expect(useTour.getState()).toMatchObject({
    status: "loading",
    destination: pose,
    evening: true,
  });
});

it("closes the map and leaves overview if the graphics context is lost", () => {
  useTour.setState({
    status: "ready",
    mapOpen: true,
    overview: true,
    lockFailed: true,
  });
  useTour.getState().fail("lost");
  expect(useTour.getState()).toMatchObject({
    status: "lost",
    mapOpen: false,
    overview: false,
    lockFailed: false,
  });
});

it("lets visitors explore in 2D across repeated failures until they request a retry", () => {
  useTour.getState().fail("unavailable");
  for (const { entry } of samplePlan.rooms) {
    useTour.getState().jump(entry);
    expect(useTour.getState()).toMatchObject({
      status: "unavailable",
      pose: entry,
    });
    useTour.getState().retry();
    expect(useTour.getState()).toMatchObject({
      status: "loading",
      destination: entry,
    });
    useTour.getState().fail("unavailable");
    expect(useTour.getState().pose).toEqual(entry);
  }
});
