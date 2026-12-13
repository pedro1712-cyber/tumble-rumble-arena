
// What the interface shows. Fast-changing values stay in runtime.ts.
import { create } from "zustand";

import type { RosterEntry } from "./net/transport";
import { getRuntime } from "./runtime";
import { resetToIdle, startRace } from "./sim/sim";

export type Phase = "menu" | "customize" | "missions" | "countdown" | "racing" | "finished";
export type Profile = { name: string; hoodie: string; pants: string };

export const HOODIE_COLORS = ["#e8232f", "#2f6bff", "#18b56b", "#ff9d1c", "#8a4bff", "#1f1f2b"] as const;
export const PANTS_COLORS = ["#2b3a67", "#1f1f2b", "#8a6a4a", "#d8dbe6"] as const;

export type Mission = {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  progress: number;
  claimed: boolean;
  type: "daily" | "permanent";
  date?: string;
};

const DEFAULT_PROFILE: Profile = { name: "Guilherme", hoodie: HOODIE_COLORS[0], pants: PANTS_COLORS[0] };
const PROFILE_KEY = "dona-run:profile:v1";
const BEST_KEY = "dona-run:best:v1";
const ECONOMY_KEY = "dona-run:economy:v1";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function makeMissions(): Mission[] {
  return [
    { id: "daily-race", title: "Primeira corrida", description: "Complete 1 corrida hoje.", target: 1, reward: 100, progress: 0, claimed: false, type: "daily", date: todayKey() },
    { id: "daily-checkpoints", title: "Explorador", description: "Alcance 3 checkpoints hoje.", target: 3, reward: 50, progress: 0, claimed: false, type: "daily", date: todayKey() },
    { id: "daily-fall", title: "Equilíbrio total", description: "Termine uma corrida sem cair.", target: 1, reward: 150, progress: 0, claimed: false, type: "daily", date: todayKey() },
    { id: "total-races", title: "Corredor iniciante", description: "Complete 10 corridas.", target: 10, reward: 300, progress: 0, claimed: false, type: "permanent" },
    { id: "total-checkpoints", title: "Rei dos checkpoints", description: "Alcance 50 checkpoints.", target: 50, reward: 500, progress: 0, claimed: false, type: "permanent" },
    { id: "first-race", title: "Bem-vindo ao Dona Run", description: "Complete sua primeira corrida.", target: 1, reward: 100, progress: 0, claimed: false, type: "permanent" },
  ];
}

type Economy = {
  coins: number;
  missions: Mission[];
  totalRaces: number;
  totalCheckpoints: number;
};

function loadEconomy(): Economy {
  const defaults: Economy = {
    coins: 500,
    missions: makeMissions(),
    totalRaces: 0,
    totalCheckpoints: 0,
  };

  if (typeof window === "undefined") return defaults;

  try {
    const raw = localStorage.getItem(ECONOMY_KEY);
    if (!raw) return defaults;

    const saved = JSON.parse(raw) as Partial<Economy>;
    const missions = Array.isArray(saved.missions) ? saved.missions : defaults.missions;

    const daily = todayKey();
    const refreshed = makeMissions().map((fresh) => {
      if (fresh.type !== "daily") {
        return missions.find((m) => m.id === fresh.id) ?? fresh;
      }

      const old = missions.find((m) => m.id === fresh.id);
      if (!old || old.date !== daily) return fresh;
      return old;
    });

    return {
      coins: typeof saved.coins === "number" ? saved.coins : 500,
      missions: refreshed,
      totalRaces: saved.totalRaces ?? 0,
      totalCheckpoints: saved.totalCheckpoints ?? 0,
    };
  } catch {
    return defaults;
  }
}

function saveEconomy(economy: Economy) {
  try {
    localStorage.setItem(ECONOMY_KEY, JSON.stringify(economy));
  } catch {
    // Progress stays available for this visit.
  }
}

function loadProfile(): Profile {
  if (typeof window === "undefined") return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const p = JSON.parse(raw) as Partial<Profile>;
    return {
      name: typeof p.name === "string" && p.name.trim() ? p.name.slice(0, 14) : DEFAULT_PROFILE.name,
      hoodie: typeof p.hoodie === "string" ? p.hoodie : DEFAULT_PROFILE.hoodie,
      pants: typeof p.pants === "string" ? p.pants : DEFAULT_PROFILE.pants,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadBest(): number | null {
  if (typeof window === "undefined") return null;
  const v = Number(window.localStorage.getItem(BEST_KEY));
  return Number.isFinite(v) && v > 0 ? v : null;
}

type GameStore = {
  phase: Phase;
  countdown: number;
  raceTime: number;
  progress: number;
  checkpoint: number;
  falls: number;
  finalTime: number | null;
  bestTime: number | null;
  newBest: boolean;
  toast: { id: number; text: string } | null;
  profile: Profile;
  roster: RosterEntry[];
  cameraLocked: boolean;

  coins: number;
  missions: Mission[];
  totalRaces: number;
  totalCheckpoints: number;

  play: () => void;
  openCustomize: () => void;
  openMissions: () => void;
  backToMenu: () => void;
  setProfile: (patch: Partial<Profile>) => void;
  finish: (time: number, falls: number) => void;
  showToast: (text: string) => void;
  recordCheckpoint: () => void;
  recordRace: (falls: number) => void;
  claimMission: (id: string) => void;
};

const selfEntry = (p: Profile): RosterEntry => ({ id: "local", name: p.name, hoodie: p.hoodie });

export const useGame = create<GameStore>((set, get) => ({
  phase: "menu",
  countdown: 0,
  raceTime: 0,
  progress: 0,
  checkpoint: 0,
  falls: 0,
  finalTime: null,
  bestTime: loadBest(),
  newBest: false,
  toast: null,
  profile: loadProfile(),
  roster: [],
  cameraLocked: false,

  ...loadEconomy(),

  play: () => {
    const rt = getRuntime();
    startRace(rt.game);
    rt.camYaw = 0;
    rt.camPitch = -0.32;
    rt.keys.clear();
    set({
      phase: "countdown",
      countdown: 3,
      raceTime: 0,
      progress: 0,
      checkpoint: 0,
      falls: 0,
      finalTime: null,
      newBest: false,
      toast: null,
    });
  },

  openCustomize: () => {
    resetToIdle(getRuntime().game);
    set({ phase: "customize" });
  },

  openMissions: () => {
    resetToIdle(getRuntime().game);
    set({ phase: "missions" });
  },

  backToMenu: () => {
    resetToIdle(getRuntime().game);
    if (typeof document !== "undefined" && document.pointerLockElement) document.exitPointerLock();
    set({ phase: "menu", toast: null });
  },

  setProfile: (patch) => {
    const profile = { ...get().profile, ...patch };
    set({ profile });
    getRuntime().transport.updateSelf(selfEntry(profile));
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Private mode.
    }
  },

  recordCheckpoint: () => {
    const s = get();
    const totalCheckpoints = s.totalCheckpoints + 1;
    const missions = s.missions.map((m) =>
      m.id === "daily-checkpoints"
        ? { ...m, progress: Math.min(m.target, m.progress + 1) }
        : m.id === "total-checkpoints"
          ? { ...m, progress: Math.min(m.target, totalCheckpoints) }
          : m
    );
    const economy = { coins: s.coins, missions, totalRaces: s.totalRaces, totalCheckpoints };
    set({ totalCheckpoints, missions });
    saveEconomy(economy);
  },

  recordRace: (falls) => {
    const s = get();
    const totalRaces = s.totalRaces + 1;
    const missions = s.missions.map((m) => {
      if (m.id === "daily-race") return { ...m, progress: Math.min(m.target, m.progress + 1) };
      if (m.id === "daily-fall" && falls === 0) return { ...m, progress: 1 };
      if (m.id === "total-races" || m.id === "first-race") {
        return { ...m, progress: Math.min(m.target, m.progress + 1) };
      }
      return m;
    });
    const economy = { coins: s.coins, missions, totalRaces, totalCheckpoints: s.totalCheckpoints };
    set({ totalRaces, missions });
    saveEconomy(economy);
  },

  claimMission: (id) => {
    const s = get();
    const mission = s.missions.find((m) => m.id === id);
    if (!mission || mission.claimed || mission.progress < mission.target) return;

    const missions = s.missions.map((m) => m.id === id ? { ...m, claimed: true } : m);
    const coins = s.coins + mission.reward;
    const economy = { coins, missions, totalRaces: s.totalRaces, totalCheckpoints: s.totalCheckpoints };
    set({ coins, missions, toast: { id: Date.now(), text: `+${mission.reward} moedas!` } });
    saveEconomy(economy);
  },

  finish: (time, falls) => {
    const s = get();
    const best = s.bestTime;
    const newBest = best === null || time < best;
    if (newBest) {
      try {
        window.localStorage.setItem(BEST_KEY, String(time));
      } catch {
        // ignore
      }
    }
    if (typeof document !== "undefined" && document.pointerLockElement) document.exitPointerLock();

    // Only record a race once, when the finish event occurs.
    s.recordRace(falls);
    set({ phase: "finished", finalTime: time, falls, newBest, bestTime: newBest ? time : best });
  },

  showToast: (text) => set({ toast: { id: Date.now(), text } }),
}));

export function connectTransport(): () => void {
  const rt = getRuntime();
  const off = rt.transport.onRoster((roster) => useGame.setState({ roster }));
  rt.transport.connect(selfEntry(useGame.getState().profile));
  return () => {
    off();
    rt.transport.disconnect();
  };
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}
