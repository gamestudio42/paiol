# Peças de comida

As construções de comida do terreiro, modeladas em código no mesmo visual do jogo: por volta de 1890, no
interior paulista. O abate não aparece. Este pacote não muda nada no jogo; aqui está como ligá-lo.

| `type` | Nome | Base (m) | O que mostra | O que se move |
| --- | --- | --- | --- | --- |
| `smokehouse` | Casa de defumar | 3,8 × 4 | linguiça, presunto, toucinho, mesa de encher linguiça | carnes na brisa, brasa, fumaça |
| `jerky-rack` | Varal de carne | 5,6 × 2,4 | mantas de carne de sol, mesa de salgar | carnes na brisa |
| `monjolo` | Monjolo | 5,8 × 4,2 | bica, pilão, milho e farinha | haste, água |
| `sweet-kitchen` | Casa do tacho | 5,1 × 4,6 | rapadura, goiabada, cana, engenhoca | pás nos tachos, fogo, fumaça |
| `dairy` | Queijaria | 3,9 × 3,2 | queijo escorrendo, na prensa e curando | pano da coalhada |
| `coffee-yard` | Terreiro de café | 6,2 × 4 | café secando, torrador de bola, pilão, bule | torrador, fogo, fumaça |

A frente é +z e a origem fica no meio da base, no chão. O telhado passa um pouco da base.

## Como ligar no jogo

O pacote não importa nada de `apps/game`: recebe o `Builder` e os materiais de lá.

1. **Dependência.** Em `apps/game/package.json`, `"@paiol/pecas-comida": "workspace:*"`, e depois `pnpm install`.
   O pacote usa `three`, na mesma versão do jogo. Sem o `pnpm install`, o `pnpm typecheck` da raiz não acha o
   `three` daqui.
2. **Regras** (`packages/sim`). Somar os seis nomes a `PieceType` e a `PIECES`, com `kind: 'yard'` e o `width` e o
   `depth` de `FOOD_PIECES[type]`. O `sim` não deve importar este pacote, porque ele usa Three: copie os números.
3. **Aparência** (`world/looks.ts`). `fill` vai de 0 a 1 e diz quanta comida aparece, em cinco degraus:

   ```ts
   import { buildFood, foodKey, type Kit } from '@paiol/pecas-comida';

   const kit: Kit = {
     brush: (seed) => new Builder(createRng(seed)),
     paint,
     hanging: plantMaterial(0.1),
     flame: plantMaterial(0.3),
   };
   // em lookOf:
   return { key: foodKey(type, fill), build: () => buildFood(type, kit, fill) };
   ```

4. **Movimento** (`Property.update`). Para cada peça de comida, todo quadro:
   `moveFood(shown.view.body, time + phase)`. `phase` é um número diferente por peça, para dois monjolos não
   baterem juntos. As partes móveis são achadas pelo nome, que sobrevive ao `clone()` do `LookCache`.
5. **Gente e fumaça** (`world/household.ts`). `FOOD_PIECES[type]` traz `entry` (para `wayIn`), `work` (lugar, giro e
   gesto para `postsOf`) e `smoke` (pontos para `chimneys`), tudo no espaço da peça. O limite
   `MOST_CHIMNEYS`, em `life.ts`, é 6 hoje.
6. **Painel** (`build/words.ts`). O nome está em `FOOD_PIECES[type].name`; falta pôr as peças numa aba.

Para o som, `MONJOLO.beat` é a duração de um ciclo e `MONJOLO.lands`, o instante da batida, em segundos.

## Cuidados

- `src/colors.ts` repete as cores de `apps/game/src/world/palette.ts`. Se mudarem lá, mude aqui.
- Cada peça tem de 1,8 mil a 11 mil triângulos e de 2 a 4 malhas. A mais pesada é o terreiro de café.
- O monjolo traz a própria água, porque o mapa não tem riacho.
