import { cn } from "@/lib/utils";

import { useGame, type Mission } from "../store";
import { GameButton, PANEL } from "./parts";

function CoinBadge({ className }: { className?: string }) {
  const coins = useGame((s) => s.coins);
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-full border-4 border-card bg-background/80 px-4 py-1.5 shadow-md backdrop-blur-md",
        className,
      )}
    >
      <span
        aria-hidden
        className="grid size-7 place-items-center rounded-full border-2 border-[#b8860b] bg-gradient-to-b from-[#ffd94a] to-[#f0a819] font-display text-sm text-[#7a5200] shadow-inner"
      >
        $
      </span>
      <span className="font-display text-xl text-foreground">{coins}</span>
    </div>
  );
}

function MissionCard({ mission }: { mission: Mission }) {
  const claim = useGame((s) => s.claimMission);
  const done = mission.progress >= mission.target;
  const pct = Math.min(100, (mission.progress / mission.target) * 100);

  return (
    <div
      className={cn(
        "rounded-2xl border-3 border-card bg-card/85 p-4 shadow-md backdrop-blur-md",
        mission.claimed && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="font-display text-lg leading-tight">{mission.title}</h4>
          <p className="text-sm font-bold text-muted-foreground">{mission.description}</p>
        </div>
        {mission.claimed ? (
          <span className="shrink-0 rounded-full bg-success/20 px-3 py-1 text-sm font-extrabold text-success">
            Resgatada
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-background/70 px-3 py-1 text-sm font-extrabold text-[#b8860b]">
            <span
              aria-hidden
              className="grid size-5 place-items-center rounded-full border-2 border-[#b8860b] bg-gradient-to-b from-[#ffd94a] to-[#f0a819] text-[10px] text-[#7a5200]"
            >
              $
            </span>
            {mission.reward}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div
          className="h-4 flex-1 overflow-hidden rounded-full border-2 border-border bg-background"
          role="progressbar"
          aria-valuenow={mission.progress}
          aria-valuemin={0}
          aria-valuemax={mission.target}
          aria-label={mission.title}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500",
              done ? "bg-success" : "bg-primary",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="shrink-0 text-sm font-extrabold tabular-nums text-foreground">
          {mission.progress}/{mission.target}
        </span>
        {done && !mission.claimed && (
          <GameButton variant="secondary" className="px-4 py-1.5 text-base" onClick={() => claim(mission.id)}>
            RESGATAR
          </GameButton>
        )}
      </div>
    </div>
  );
}

function MissionSection({ title, type }: { title: string; type: Mission["type"] }) {
  const missions = useGame((s) => s.missions);
  const list = missions.filter((m) => m.type === type);
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-display text-2xl text-secondary drop-shadow-[0_2px_0_var(--card)]">{title}</h3>
      {list.map((m) => (
        <MissionCard key={m.id} mission={m} />
      ))}
    </section>
  );
}

export function Missions() {
  const back = useGame((s) => s.backToMenu);
  return (
    <div className="pointer-events-none absolute inset-0 flex justify-center p-4 sm:p-8">
      <div className={`${PANEL} flex w-full max-w-xl flex-col gap-5 overflow-y-auto p-6`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-4xl text-primary drop-shadow-[0_3px_0_var(--card)]">Missões</h2>
          <CoinBadge />
        </div>
        <p className="-mt-2 text-sm font-bold text-muted-foreground">
          Complete corridas e alcance checkpoints para ganhar moedas.
        </p>
        <MissionSection title="Diárias" type="daily" />
        <MissionSection title="Permanentes" type="permanent" />
        <GameButton onClick={back} className="self-center">
          VOLTAR
        </GameButton>
      </div>
    </div>
  );
}
