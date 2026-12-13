import { createFileRoute } from "@tanstack/react-router";

import { Game } from "@/game/Game";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
// ssr: false — the 3D canvas needs the browser.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Dona Run — corrida 3D de obstáculos" },
      {
        name: "description",
        content: "Jogo 3D de obstáculos no navegador: corra, pule e mergulhe com o Guilherme até a linha de chegada.",
      },
      { property: "og:title", content: "Dona Run — corrida 3D de obstáculos" },
      {
        property: "og:description",
        content: "Jogo 3D de obstáculos no navegador: corra, pule e mergulhe com o Guilherme até a linha de chegada.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Game,
});
