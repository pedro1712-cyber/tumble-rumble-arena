import { cn } from "@/lib/utils";

import { HOODIE_COLORS, PANTS_COLORS, useGame } from "../store";
import { GameButton, PANEL } from "./parts";

function Swatches({
  label,
  colors,
  value,
  onPick,
}: {
  label: string;
  colors: readonly string[];
  value: string;
  onPick: (c: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display text-lg">{label}</legend>
      <div className="flex flex-wrap gap-3">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`${label} ${c}`}
            aria-pressed={value === c}
            onClick={() => onPick(c)}
            style={{ backgroundColor: c }}
            className={cn(
              "size-11 cursor-pointer rounded-full border-4 border-card shadow-md transition-transform hover:scale-110",
              value === c && "scale-110 ring-4 ring-primary",
            )}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function Customize() {
  const profile = useGame((s) => s.profile);
  const setProfile = useGame((s) => s.setProfile);
  const back = useGame((s) => s.backToMenu);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-end p-6 sm:p-12">
      <div className={`${PANEL} flex w-full max-w-sm flex-col gap-5 p-6`}>
        <h2 className="font-display text-4xl text-primary">Personalizar</h2>
        <label className="flex flex-col gap-2">
          <span className="font-display text-lg">Nome na corrida</span>
          <input
            value={profile.name}
            maxLength={14}
            onChange={(e) => setProfile({ name: e.target.value })}
            onBlur={(e) => {
              if (!e.target.value.trim()) setProfile({ name: "Guilherme" });
            }}
            className="rounded-xl border-3 border-border bg-background px-4 py-2 text-lg font-bold outline-hidden focus-visible:border-primary"
          />
        </label>
        <Swatches
          label="Cor do moletom"
          colors={HOODIE_COLORS}
          value={profile.hoodie}
          onPick={(hoodie) => setProfile({ hoodie })}
        />
        <Swatches
          label="Cor da calça"
          colors={PANTS_COLORS}
          value={profile.pants}
          onPick={(pants) => setProfile({ pants })}
        />
        <GameButton onClick={back}>PRONTO</GameButton>
      </div>
    </div>
  );
}
