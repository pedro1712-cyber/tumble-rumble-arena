# Tumble Rumble Arena

Quero transformar este projeto em um jogo 3D de obstáculos multiplayer inspirado em Stumble Guys, mas com identidade visual própria.

IMPORTANTE: Não crie apenas um site que parece um jogo. Quero um jogo 3D jogável diretamente no navegador.

TECNOLOGIAS:
- React
- Three.js ou React Three Fiber
- Sistema de física 3D
- Preparar arquitetura para multiplayer online com Supabase Realtime.

PRIMEIRA VERSÃO:

1. PERSONAGEM
- Criar um personagem humanoide 3D provisório.
- Proporções e animações naturais.
- Animação de corrida, caminhada, salto e queda.
- Preparar o sistema para substituir o modelo pelo personagem autorizado do influenciador Guilherme Donatangelo.

2. MOVIMENTAÇÃO
- WASD para movimentar.
- Espaço para pular.
- Shift para correr.
- Tecla Ctrl para mergulhar (DIVE).
- Movimentação fluida e responsiva.
- Física de gravidade e colisões.

3. CÂMERA
- Câmera em terceira pessoa.
- Posicionada atrás do personagem.
- Seguir suavemente o personagem.
- Rotação da câmera com o mouse.
- Não deixar a câmera atravessar paredes ou o chão.

4. MAPA
- Arena 3D colorida.
- Plataformas.
- Rampas.
- Obstáculos móveis.
- Plataformas que possam fazer o personagem cair.
- Linha de chegada.

5. INTERFACE
- Menu inicial bonito.
- Botão JOGAR.
- Botão PERSONALIZAR.
- Indicador de jogadores.
- Interface de corrida.
- Tela de vitória.

6. DESEMPENHO
- Otimizar para computadores modestos.
- Evitar modelos 3D excessivamente pesados.
- Manter FPS estável.
- Permitir jogar em tela cheia.

REGRAS:
- Priorize primeiro a movimentação e a jogabilidade 3D.
- Não simule funcionalidades que ainda não funcionam.
- Não coloque botões decorativos sem funcionalidade.
- Organize o código para permitir adicionar multiplayer real posteriormente.
- Não implemente autenticação ou sistemas complexos antes de termos o

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://tumble-rumble-arena.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/da4f104c-6888-4000-a975-86f42a3f151b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
