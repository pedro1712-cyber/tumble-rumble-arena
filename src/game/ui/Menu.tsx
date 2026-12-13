import { formatTime, useGame } from "../store";
import { FullscreenButton, GameButton, PANEL, PlayersBadge } from "./parts";

const CONTROLS: [string, string][] = [
  ["W A S D", "andar"],
  ["Shift", "correr"],
  ["Espaço", "pular"],
  ["Ctrl ou E", "mergulhar"],
  ["Mouse", "girar a câmera"],
];

export function Menu() {
  const play = useGame((s) => s.play);
  const openCustomize = useGame((s) => s.openCustomize);
  const openMissions = useGame((s) => s.openMissions);
  const best = useGame((s) => s.bestTime);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center p-6 sm:p-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <h1 className="font-display text-7xl leading-[0.85] text-primary drop-shadow-[0_5px_0_var(--card)] sm:text-8xl">
          DONA
          <span className="block text-secondary">RUN</span>
        </h1>
        <p className="text-lg font-extrabold text-foreground">
          Corra, pule e mergulhe pela arena de obstáculos até a linha de chegada.
        </p>
        <div className={`${PANEL} flex flex-col gap-4 p-5`}>
          <PlayersBadge />
          <GameButton onClick={play} className="text-4xl">
            JOGAR
          </GameButton>
          <GameButton variant="secondary" onClick={openCustomize}>
            PERSONALIZAR
          </GameButton>
          <GameButton variant="secondary" onClick={openMissions}>
            MISSÕES
          </GameButton>
          {best !== null && (
            <p className="text-center font-bold text-muted-foreground">
              Seu melhor tempo: <span className="text-foreground">{formatTime(best)}</span>
            </p>
          )}
        </div>
        <div className={`${PANEL} p-4`}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm font-bold">
            {CONTROLS.map(([key, what]) => (
              <div key={key} className="contents">
                <dt className="rounded-md bg-foreground px-2 py-0.5 text-center text-background">{key}</dt>
                <dd className="self-center">{what}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <FullscreenButton />
        </div>
      </div>
    </div>
  );
}
