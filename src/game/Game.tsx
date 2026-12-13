import { useCallback, useEffect, useRef } from "react";

import { installDebug } from "./debug";
import { useGameInput } from "./input";
import { GameCanvas } from "./scene/GameCanvas";
import { connectTransport, useGame } from "./store";
import { Customize } from "./ui/Customize";
import { Hud } from "./ui/Hud";
import { Menu } from "./ui/Menu";
import { Missions } from "./ui/Missions";
import { Victory } from "./ui/Victory";

export function Game() {
  const surface = useRef<HTMLDivElement>(null);
  const phase = useGame((s) => s.phase);
  useGameInput(surface);
  useEffect(() => connectTransport(), []);
  useEffect(() => installDebug(), []);
  const onReady = useCallback(() => {
    if (surface.current) surface.current.dataset["sceneReady"] = "1";
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-background font-sans text-foreground select-none">
      <div ref={surface} className="absolute inset-0">
        <GameCanvas onReady={onReady} />
      </div>
      {phase === "menu" && <Menu />}
      {phase === "customize" && <Customize />}
      {phase === "missions" && <Missions />}
      {(phase === "countdown" || phase === "racing") && <Hud />}
      {phase === "finished" && <Victory />}
    </main>
  );
}
