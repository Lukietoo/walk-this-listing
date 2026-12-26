import { create } from "zustand";
import { samplePlan } from "@/data/sample-listing";
import type { Pose, Point } from "@/lib/schema";

export const start = samplePlan.rooms.find(
  (r) => r.id === samplePlan.startRoomId,
)!.entry;
type Tour = {
  overview: boolean;
  mapOpen: boolean;
  evening: boolean;
  pose: Pose;
  locked: boolean;
  lockFailed: boolean;
  stick: Point;
  ready: boolean;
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
  stick: [0, 0],
  ready: false,
  destination: start,
  jump: (entry) =>
    set({ destination: { ...entry }, pose: entry, overview: false }),
  toggleOverview: () => set((s) => ({ overview: !s.overview })),
}));
