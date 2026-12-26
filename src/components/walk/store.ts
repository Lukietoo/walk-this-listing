import { create } from "zustand";
import { samplePlan } from "@/data/sample-listing";
import type { StickGesture } from "@/lib/input";
import type { Pose } from "@/lib/schema";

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
  stick: StickGesture | null;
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
  stick: null,
  ready: false,
  destination: start,
  jump: (entry) =>
    set({ destination: { ...entry }, pose: entry, overview: false }),
  toggleOverview: () => set((s) => ({ overview: !s.overview })),
}));
