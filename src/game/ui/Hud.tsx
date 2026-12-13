import { useEffect, useState } from "react";

import { formatTime, useGame } from "../store";
import { FullscreenButton, GameButton, PANEL, PlayersBadge } from "./parts";

function Toast() {
  const toast = useGame((s) => s.toast);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) {
      setShown(null);
      return;
    }
    setShown(toast.text);
    const id = window.setTimeout(() => setShown(null), 1600);
    return () => window.clearTimeout(id);
  }, [toast]);
  if (!shown) return null;
  return (
    <div
      role="status"
      className="absolute top-28 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-6 py-2 font-display text-xl text-background shadow-lg"
    >
      {shown}
    </div>
  );
}

function RaceBar() {
  const time = useGame((s) => s.raceTime);
  const progress = useGame((s) => s.progress);
  return (
    <div className={`${PANEL} flex w-72 flex-col gap-2 px-5 py-3`}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-extrabold text-muted-foreground">TEMPO</span>
        <span className="font-display text-3xl tabular-nums">{formatTime(time)}</span>
      </div>
      <div
        className="h-4 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Progresso na corrida"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="flex justify-between text-xs font-extrabold text-muted-foreground">
        <span>LARGADA</span>
        <span>{Math.round(progress * 100)}%</span>
        <span>CHEGADA</span>
      </div>
    </div>
  );
}

export function Hud() {
  const phase = useGame((s) => s.phase);
  const countdown = useGame((s) => s.countdown);
  const falls = useGame((s) => s.falls);
  const locked = useGame((s) => s.cameraLocked);
  const back = useGame((s) => s.backToMenu);
  return (
    <div className="pointer-events-none absolute inset-0 p-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-4">
        <div className={`${PANEL} w-fit max-w-64 px-4 py-3`}>
          <PlayersBadge />
          <div className="mt-1 text-sm font-bold text-muted-foreground">Quedas: {falls}</div>
        </div>
        <RaceBar />
        <div className="flex flex-wrap justify-end gap-2">
          <FullscreenButton />
          <GameButton variant="ghost" className="px-4 py-2 text-base" onClick={back}>
            Sair
          </GameButton>
        </div>
      </div>

      {phase === "countdown" && countdown > 0 && (
        <div
          key={countdown}
          className="absolute inset-0 flex items-center justify-center font-display text-[10rem] text-primary drop-shadow-[0_8px_0_var(--card)]"
        >
          {countdown}
        </div>
      )}
      <Toast />

      {!locked && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-card/85 px-5 py-2 text-sm font-extrabold shadow-md">
          Clique na arena para girar a câmera com o mouse
        </div>
      )}
      <div className="absolute bottom-4 left-4 rounded-2xl bg-card/75 px-4 py-2 text-xs font-extrabold leading-relaxed">
        WASD andar · Shift correr · Espaço pular · Ctrl/E mergulhar
      </div>
    </div>
  );
}
