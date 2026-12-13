import { useEffect, useState, type ButtonHTMLAttributes } from "react";

import portrait from "@/assets/guilherme-retrato.jpg.asset.json";
import { cn } from "@/lib/utils";

import { useGame } from "../store";

type Variant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground shadow-[0_6px_0_var(--primary-deep)] active:shadow-[0_2px_0_var(--primary-deep)]",
  secondary:
    "bg-secondary text-secondary-foreground shadow-[0_6px_0_var(--secondary-deep)] active:shadow-[0_2px_0_var(--secondary-deep)]",
  ghost: "bg-card text-foreground shadow-[0_4px_0_var(--border)] active:shadow-[0_1px_0_var(--border)]",
};

export function GameButton({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={cn(
        "pointer-events-auto cursor-pointer rounded-2xl px-7 py-3 font-display text-2xl tracking-wide transition-transform hover:brightness-110 active:translate-y-1 outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export const PANEL = "pointer-events-auto rounded-3xl border-4 border-card bg-card/85 shadow-xl backdrop-blur-md";

/** Who is in the room right now, from the transport's real roster. */
export function PlayersBadge({ className }: { className?: string }) {
  const roster = useGame((s) => s.roster);
  const name = useGame((s) => s.profile.name);
  const [imgFailed, setImgFailed] = useState(false);
  const count = roster.length;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {imgFailed ? (
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border-3 border-primary bg-primary/15 font-display text-lg text-primary">
          GD
        </div>
      ) : (
        <img
          src={portrait.url}
          alt="Guilherme Donatangelo"
          width={48}
          height={48}
          onError={() => setImgFailed(true)}
          className="size-12 shrink-0 rounded-full border-3 border-primary object-cover"
        />
      )}
      <div className="min-w-0 leading-tight">
        <div className="truncate font-display text-lg">{name}</div>
        <div className="text-sm font-bold text-muted-foreground">
          {count} {count === 1 ? "jogador" : "jogadores"} · partida solo
        </div>
      </div>
    </div>
  );
}

export function useFullscreen() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    sync();
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else {
      void document.documentElement
        .requestFullscreen()
        .then(() => {
          // Where supported, keeps Ctrl shortcuts inside the game while fullscreen.
          const kb = (navigator as Navigator & { keyboard?: { lock?: () => Promise<void> } }).keyboard;
          void kb?.lock?.().catch(() => {});
        })
        .catch(() => {});
    }
  };
  return { active, toggle };
}

export function FullscreenButton() {
  const { active, toggle } = useFullscreen();
  return (
    <GameButton variant="ghost" className="px-4 py-2 text-base" onClick={toggle}>
      {active ? "Sair da tela cheia" : "Tela cheia"}
    </GameButton>
  );
}
