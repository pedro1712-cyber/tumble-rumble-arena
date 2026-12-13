import { formatTime, useGame } from "../store";
import { GameButton, PANEL } from "./parts";

export function Victory() {
  const time = useGame((s) => s.finalTime);
  const best = useGame((s) => s.bestTime);
  const newBest = useGame((s) => s.newBest);
  const falls = useGame((s) => s.falls);
  const name = useGame((s) => s.profile.name);
  const play = useGame((s) => s.play);
  const back = useGame((s) => s.backToMenu);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-start justify-center p-6 pt-[8vh]">
      <div className={`${PANEL} flex w-full max-w-md flex-col items-center gap-4 p-8 text-center`}>
        <h2 className="font-display text-6xl text-primary">VITÓRIA!</h2>
        <p className="text-lg font-extrabold">{name} cruzou a linha de chegada.</p>
        <div className="grid w-full grid-cols-2 gap-3">
          <div className="rounded-2xl bg-muted p-3">
            <div className="text-xs font-extrabold text-muted-foreground">SEU TEMPO</div>
            <div className="font-display text-3xl tabular-nums">{time !== null ? formatTime(time) : "—"}</div>
          </div>
          <div className="rounded-2xl bg-muted p-3">
            <div className="text-xs font-extrabold text-muted-foreground">QUEDAS</div>
            <div className="font-display text-3xl tabular-nums">{falls}</div>
          </div>
        </div>
        {newBest ? (
          <p className="rounded-full bg-accent px-4 py-1 font-display text-lg text-accent-foreground">
            Novo recorde pessoal!
          </p>
        ) : (
          best !== null && <p className="font-bold text-muted-foreground">Melhor tempo: {formatTime(best)}</p>
        )}
        <div className="flex flex-wrap justify-center gap-3">
          <GameButton onClick={play}>JOGAR DE NOVO</GameButton>
          <GameButton variant="ghost" onClick={back}>
            MENU
          </GameButton>
        </div>
      </div>
    </div>
  );
}
