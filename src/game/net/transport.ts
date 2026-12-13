// The seam where online multiplayer plugs in.
// The game only talks to GameTransport. Today the only implementation is
// OfflineTransport (one local player, nothing sent). A Lovable Cloud realtime
// implementation (one broadcast + presence channel per room, <= 8 players,
// <= 8 messages/second per player) implements the same interface.
import type { AnimState } from "../sim/sim";

export type RosterEntry = { id: string; name: string; hoodie: string };

/** What each player shares about itself; small and JSON-serialisable. */
export type NetPlayerState = {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  anim: AnimState;
};

export interface GameTransport {
  readonly mode: "offline" | "online";
  connect(self: RosterEntry): void;
  updateSelf(self: RosterEntry): void;
  disconnect(): void;
  /** Called at the net tick; implementations decide whether to send. */
  sendState(state: NetPlayerState): void;
  onRemoteState(cb: (state: NetPlayerState) => void): () => void;
  onRoster(cb: (roster: RosterEntry[]) => void): () => void;
}

/** How often the stepper offers the local state to the transport. */
export const NET_TICK_SECONDS = 1 / 8;

export class OfflineTransport implements GameTransport {
  readonly mode = "offline" as const;
  private roster: RosterEntry[] = [];
  private rosterListeners = new Set<(roster: RosterEntry[]) => void>();

  connect(self: RosterEntry): void {
    this.roster = [self];
    this.emit();
  }

  updateSelf(self: RosterEntry): void {
    this.roster = [self];
    this.emit();
  }

  disconnect(): void {
    this.roster = [];
    this.emit();
  }

  sendState(): void {
    // Nobody to send to while offline.
  }

  onRemoteState(): () => void {
    return () => {};
  }

  onRoster(cb: (roster: RosterEntry[]) => void): () => void {
    this.rosterListeners.add(cb);
    cb(this.roster);
    return () => {
      this.rosterListeners.delete(cb);
    };
  }

  private emit(): void {
    for (const cb of this.rosterListeners) cb(this.roster);
  }
}
