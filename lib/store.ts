"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Connection,
  Opportunity,
  Outreach,
  OutreachStatus,
  UserProfile,
} from "./types";

type SettleState = {
  profile: UserProfile | null;
  connections: Connection[];
  outreach: Outreach[];
  opportunities: Opportunity[];

  setProfile: (p: UserProfile) => void;
  setConnections: (c: Connection[]) => void;
  upsertOutreach: (o: Outreach) => void;
  updateOutreachStatus: (connectionId: string, status: OutreachStatus, patch?: Partial<Outreach>) => void;
  addOpportunity: (o: Opportunity) => void;
  reset: () => void;
};

const emptyProfile: UserProfile = {
  name: "",
  destinationCity: "San Francisco",
  budgetMin: 1000,
  budgetMax: 1400,
  moveInDate: "2026-09-01",
  workLocation: "SoMa",
  preferences: "",
};

import { useEffect, useState } from "react";

export const useStore = create<SettleState>()(
  persist(
    (set) => ({
      profile: null,
      connections: [],
      outreach: [],
      opportunities: [],

      setProfile: (p) => set({ profile: p }),
      setConnections: (c) => set({ connections: c }),
      upsertOutreach: (o) =>
        set((state) => {
          const idx = state.outreach.findIndex((x) => x.connectionId === o.connectionId);
          if (idx === -1) return { outreach: [...state.outreach, o] };
          const next = state.outreach.slice();
          next[idx] = { ...next[idx], ...o };
          return { outreach: next };
        }),
      updateOutreachStatus: (connectionId, status, patch = {}) =>
        set((state) => ({
          outreach: state.outreach.map((o) =>
            o.connectionId === connectionId ? { ...o, ...patch, status } : o
          ),
        })),
      addOpportunity: (o) =>
        set((state) => ({ opportunities: [...state.opportunities, o] })),
      reset: () =>
        set({ profile: null, connections: [], outreach: [], opportunities: [] }),
    }),
    { name: "settle-in-store" }
  )
);

export const defaultProfile = emptyProfile;

// Returns true once the persisted store has finished loading from
// localStorage. Guards on pages that redirect on missing state
// should wait for this, otherwise they bounce before hydration.
export function useHasHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    if (useStore.persist.hasHydrated()) setHydrated(true);
    return () => {
      unsub();
    };
  }, []);
  return hydrated;
}

