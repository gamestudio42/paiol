# Peças de festa

A vida da igreja no Paiol, modelada em código no mesmo visual do jogo: por volta de 1890, no interior
paulista. Capela, igreja matriz com sinos, quermesse, folia de reis e procissão. Nada de Natal comercial:
dezembro é da folia e do presépio. Este pacote não muda nada no jogo; aqui está como ligá-lo.

| `type` | Nome | Base (m) | O que mostra |
| --- | --- | --- | --- |
| `village-chapel` | Capela do largo | 7,6 × 8,8 | uma nave, frontão, sino numa armação ao lado |
| `church` | Igreja matriz | 11,4 × 20 | duas torres com sinos, nave, altar-mor e sacristia |
| `wayside-cross` | Cruzeiro | 2,4 × 2,4 | cruz com escada, lança, pano, flores e velas |
| `nativity` | Presépio | 2,4 × 1,8 | lapinha de palha com figuras de barro e os três reis |
| `food-stall` | Barraca de comida | 3,4 × 2,8 | milho, pamonha, frango, bolo de fubá, linguiça |
| `sweet-stall` | Barraca de doces | 3,4 × 2,8 | goiabada, cocada, doce de abóbora, rapadura, queijo |
| `drink-stall` | Barraca de quentão | 3,4 × 2,8 | quentão, café, cachaça, moringas |
| `auction` | Leilão de prendas | 5 × 6 | leitoa, bolo, frutas, colcha, bezerro, bancos |
| `music-stage` | Tablado da viola | 4,2 × 3,2 | tablado com fundo de chita |
| `feast-mast` | Mastro e bandeirinhas | 12 × 12 | mastro com a bandeira do santo e oito postes em volta |
| `feast-bonfire` | Fogueira da festa | 2,8 × 2,8 | toras empilhadas em quadrado |

A frente é +z e a origem fica no meio da base, no chão. O telhado passa um pouco da base. A capelinha do
terreiro continua sendo a `chapel` do jogo.

## Como ligar as construções

O pacote não importa nada de `apps/game`: recebe o `Builder` e os materiais de lá.

1. **Dependência.** Em `apps/game/package.json`, `"@paiol/pecas-festa": "workspace:*"`, e depois `pnpm install`.
2. **Regras** (`packages/sim`). Somar os nomes a `PieceType` e a `PIECES`, com o `width` e o `depth` de
   `FEAST_PIECES[type]`. O `sim` não deve importar este pacote, porque ele usa Three: copie os números.
   Por baixo do `feast-mast` se anda: só o mastro e os oito postes, num raio de 5,6 m, atrapalham o passo.
3. **Aparência** (`world/looks.ts`). O `Kit` é o mesmo de `pecas-comida`, com um material a mais, `glow`, para
   lanternas e velas. Sem ele, elas ficam pintadas como o resto e somem no escuro.

   ```ts
   import { buildFeast, feastKey, type Kit } from '@paiol/pecas-festa';

   const kit: Kit = {
     brush: (seed) => new Builder(createRng(seed)),
     paint,
     hanging: plantMaterial(0.1),
     flame: plantMaterial(0.3),
     glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
   };
   // em lookOf:
   return { key: feastKey(type, fill, raised), build: () => buildFeast(type, kit, fill, raised) };
   ```

   `fill` vai de 0 a 1, em cinco degraus. Nas barracas, no leilão, no mastro e na fogueira, é a fartura da
   festa. Na capela e na igreja, é o enfeite: 0 é dia comum, e acima disso vêm flores na porta e bandeirinhas.
   `raised` vai de 0 a 6 e só vale para a igreja: são as partes prontas da obra, de meia em meia (`works.ts`). Sem ele, a
   igreja sai inteira. `builderSpots(raised)` diz onde ficam os trabalhadores, no andaime e no chão.
4. **Sino e noite.** Todo quadro, para cada peça: `moveFeast(shown.view.body, time, { ringing, night })`.
   `ringing` vai de 0 a 1 e deve subir e descer devagar. `night` acende as janelas da igreja. `BELLS` traz os
   segundos de cada batida: o som cai nas pontas do balanço, em `(n + 0,5) × BELLS.bell`.
5. **Luz.** `FEAST_PIECES[type].lights` diz de onde sai a luz, no espaço da peça. Uma `PointLight` sem sombra por
   peça basta. A luz da fogueira vai melhor acima do fogo, a uns 4,4 m: perto demais, ela lava a chama.
6. **Bandeirinhas soltas.** `buildBunting(points, kit, true)` estende um varal com lanternas entre quaisquer
   pontos, de casa a casa ou de árvore a árvore.

## Gente

`Figure` é a mesma gente do jogo, nas mesmas proporções, mas com cotovelo, para segurar viola, bandeira e vela:

```ts
const figure = new Figure('violeiro', kit);   // o terceiro argumento muda a pessoa: pele, cabelo e camisa
scene.add(figure.root);
figure.pose('play', time);                    // todo quadro; o terceiro argumento é 1 andando e 0 parado
```

`FEAST_PIECES[type].posts` diz quem fica em cada peça, onde, virado para onde e fazendo o quê: o padre na porta, o
leiloeiro no tablado, quem vende e quem compra. Figuras não passam pelo `LookCache`: cada uma é um objeto próprio.

## Folia de reis e procissão

`Cortege` anda em grupo. A folia tem 12 pessoas: a bandeira na frente, o mestre e mais dois violeiros, sanfona de
oito baixos, caixa, pandeiro, duas lanternas e três palhaços mascarados, que dançam em volta e nunca param. A
procissão tem 16: estandarte, crianças com vela, padre, andor em quatro ombros e povo.

```ts
const folia = new Cortege('folia', kit, height);   // height(x, z) é o chão do jogo
scene.add(folia.group);
folia.place([{ x: 0, z: 40 }, { x: 0, z: 25 }], null);   // aparece já em fila, vindo de fora
folia.go(walk.path(from, to), { x, z, turn });     // vai até a porta; turn olha para dentro da casa
folia.update(time, dt);                            // todo quadro
```

- `folia.arrived` fica verdadeiro quando todos estão no lugar: é a hora de cantar. Eles ficam até o próximo `go`.
- Ponha a parada um metro para fora do beiral, senão o telhado esconde a cantoria. O grupo parado ocupa uns
  2 m para cada lado e 4,5 m para trás.
- O caminho precisa de uns 3 m de largura livre. As figuras seguem o caminho e não desviam de nada sozinhas.
- Sem parada (`null`), o grupo para em fila no fim do caminho, e `finished` fica verdadeiro. Serve para a
  procissão dar voltas: `if (procession.finished) procession.go(volta)`.

## Cuidados

- `src/colors.ts` repete as cores de `apps/game/src/world/palette.ts`. Se mudarem lá, mude aqui.
- Triângulos: igreja 30 mil, capela 8 mil, tablado 8 mil, mastro 7 mil, leilão 6 mil, o resto abaixo de 5 mil. A
  folia tem 14 mil e a procissão 11 mil.
- Cada figura tem de 8 a 11 malhas, então gente pesa em chamadas de desenho, não em triângulos. Na vila cheia,
  esconda quem está longe.
