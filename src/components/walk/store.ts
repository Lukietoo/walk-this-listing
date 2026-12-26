import { create } from "zustand";
import { samplePlan } from "@/data/sample-listing";
import type { StickGesture } from "@/lib/input";
import type { Pose } from "@/lib/schema";

const start = samplePlan.rooms.find(
  (r) => r.id === samplePlan.startRoomId,
)!.entry;
type Failure = "unavailable" | "lost";
type Tour = {
  overview: boolean;
  mapOpen: boolean;
  evening: boolean;
  pose: Pose;
  locked: boolean;
  lockFailed: boolean;
  stick: StickGesture | null;
  status: "loading" | "ready" | Failure;
  fail: (reason: Failure) => void;
  retry: () => void;
  destination: Pose;
  jump: (entry: Pose) => void;
  toggleOverview: () => void;
};
export const useTour = create<Tour>((set) => ({
  overview: false,
  mapOpen: false,
  evening: false,
  pose: start,
  locked: false,
  lockFailed: false,
  stick: null,
  status: "loading",
  fail: (status) =>
    set({
      status,
      locked: false,
      lockFailed: false,
      mapOpen: false,
      overview: false,
      stick: null,
    }),
  // Resume at the last walking position or a room selected on the 2D plan.
  retry: () => set((s) => ({ status: "loading", destination: s.pose })),
  destination: start,
  jump: (entry) =>
    set({ destination: { ...entry }, pose: entry, overview: false }),
  toggleOverview: () => set((s) => ({ overview: !s.overview })),
}));
