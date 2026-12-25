# Gente e bichos

Pessoas, animais e aves do Paiol, modelados em código. Substitui a `Person` de `life.ts`, os bichos de `herd.ts` e `troop.ts`, as galinhas e o cachorro de `life.ts` e a `Figure` de `pecas-festa`. Depende só de `three`.

## Como trocar no jogo

A troca já foi feita e testada numa cópia do jogo de 25/12. O resultado está em [`troca/troca.patch`](troca/troca.patch).

1. Aplique na raiz do projeto: `git apply --check packages/gente-bichos/troca/troca.patch` e depois sem o `--check`. Sem git: `patch -p1 < packages/gente-bichos/troca/troca.patch`.
2. Rode `pnpm install`. O patch põe `"@paiol/gente-bichos": "workspace:*"` em `apps/game` e em `packages/pecas-festa`.
3. Rode `pnpm check`.

O que o patch muda:

| Arquivo | Mudança |
| --- | --- |
| `world/life.ts` | Sai a `Person` antiga, e cada morador passa a ter um corpo só para andar, trabalhar, sentar e deitar. `wear` recebe a condição da família, o calçado e a festa. Entram as aves novas, e cada casa ganha um cachorro ou um gato que anda, senta e dorme. |
| `world/herd.ts` | Vacas, porcos e bezerros novos. Pasto grande ganha um cavalo; se houver carro de boi, os dois primeiros são bois. Cada carro (até três) ganha a sua junta na canga: de dia os bois estão no carro, à noite no pasto. As pombas passam a ser o `Flock`. |
| `world/troop.ts` | Mulas novas, com carga e madrinha. |
| `world/festival.ts` | O limite de pessoas na festa sobe de 18 para 32. `release` solta os ossos e poupa as formas. O leilão recebe o `AuctionLot` enquanto dura a festa. |
| `world/buildings.ts` | `buildCart` perde o varal e a canga, que agora são da `OxTeam`. |
| `world/yard.ts` | `buildDovecote` perde as pombas fixas. |
| `pecas-festa` | `index.ts` e `cortege.ts` passam a usar a `Figure` daqui. `types.ts` ganha `shape` em `Part`, para uma forma que já vem pronta. `feast.ts` perde o bezerro e a galinha de caixas, e o presépio usa `nativityImages`. |

`pecas-festa/src/figures.ts` fica sem uso. `newcomers()` e as roupas de `NEWCOMER_LOOKS` também: as cores vieram para `src/families.ts`. A parte `outside` de `NEWCOMER_LOOKS` continua em uso.

## Como usar

```ts
const p = new Person(lookOf('Silva', 'mother', { standing: 'settled', feet: 'bare' }), mood);
scene.add(p.root);
p.hold('hoe');
p.pose('hoe', time);                       // a cada quadro
p.pose('walk', time, { pace: 1.45 });      // metros por segundo: o pé não escorrega
p.wear(lookOf('Silva', 'mother', { standing: 'thriving', feet: 'shoes', feast: true }));
p.dispose();

const cow = new Beast('cow', { coat: 2, young: false }, mood);
cow.pose('graze', time);
const hen = new Bird('hen', 3, mood);
hen.pose('peck', time);
const player = new Figure('accordion', kit, 0);   // a mesma forma de usar da pecas-festa
player.pose(Figure.gestureOf('accordion'), time, step);
```

- A origem fica no chão e a frente é +z.
- Quem senta fica com a raiz no chão; o quadril vai a 0,55 m, ou à altura dada em `seat`.
- Quem deita precisa da raiz girada em −90° no X, como antes.
- `standing` muda a roupa: `new` é remendada, `settled` tem avental, `thriving` tem colete, barra e brincos. Nunca depende da origem da família.
- `far = true` troca por uma forma mais leve. O patch não usa; serve se algum computador precisar.
- `OxTeam` é a junta de bois com canga e varal. A frente do carro encosta em `OxTeam.HITCH`. Com `yoked = false` os bois somem e o varal desce ao chão.
- `Flock` cuida das pombas de até seis pombais, sete em cada: voam, planam, pousam e ciscam. À noite dormem na casinha. Chame `settle(pombais, altura)` quando a vila muda e `update(tempo, noite)` a cada quadro.
- `AuctionLot` é o bezerro na corda e a galinha no engradado, no espaço da peça `auction`.
- `nativityImages()` devolve uma forma só, sem ossos, com todas as imagens do presépio. É nova a cada chamada: quem pede pode descartar.
- `still(...)` congela qualquer pessoa ou bicho na pose em que está e devolve uma forma sem ossos.
- Estão prontos e sem uso no jogo: avô e menina em cada família; varrer, peneirar, ceifar, costurar, beber, rezar, acenar, conversar e agachar; cabra, carneiro, jumento, capivara e passarinhos.

## Bichos do mato que visitam a vila

`Marmoset` (sagui) e `Seriema` têm o corpo aqui; quem decide quando vêm e por onde andam é `apps/game/src/world/visitors.ts`.

- `new Marmoset(mood, size)`, poses `run`, `leap`, `sit`, `eat`, `look`, `call` e `ride`. `carry(filhote)` põe o pequeno nas costas; pose-o com `ride`.
- `new Seriema(mood, size)`, poses `stand`, `walk`, `peck`, `sing` e `flutter` (o voo curto por cima da cerca).
- Para outro bicho: o corpo aqui, um arquivo em `apps/game/src/world/visits/` com um `Kind`, e o nome dele em `VISITS`, em `visitors.ts`. As visitas não são salvas e não mudam o terreno.

## Peso

Cada pessoa, bicho ou ave é uma malha com ossos e um desenho por quadro. A ferramenta é mais uma. A bandeira, a vela e a lanterna também são separadas, e a sanfona usa duas a mais. Quem se veste igual usa a mesma forma.

Medido na cópia, com 13 casas (sombras incluídas, qualidade alta):

| | Antes | Agora |
| --- | --- | --- |
| Desenhos por quadro, vista do largo | 742 | 298 |
| Desenhos por quadro, quermesse | 968 | 350 |
| Triângulos, vista do largo | 1,62 milhão | 1,79 milhão |
| Triângulos, quermesse | 1,62 milhão | 1,83 milhão |
| Conta dos gestos por quadro | 0,1 ms | 0,4 ms |

A junta do carro e as pombas vieram depois dessa medida: somam 20 desenhos na vila de teste, com um carro e um pombal. O presépio tem 11 mil triângulos num desenho só.

Uma pessoa tem de 1.700 a 2.500 triângulos; um bicho, de 800 a 2.300; uma ave, cerca de 600. Falta medir quadros por segundo num computador com placa de vídeo.

## Cuidados

- Não chame `geometry.dispose()` nas formas daqui: elas são de todos (menos as de `nativityImages` e `still`). Use `dispose()` de cada um.
- O material `hide` é um só para todos. Mudar a cor dele muda todo mundo.
- `boundingSphere` é fixa. Uma pose nova que vá muito longe do corpo pede um raio maior em `living`.
- Nomes de papéis e gestos da festa são os da `pecas-festa`.

## Origem

Feito para o Paiol. As cores das famílias vieram de `NEWCOMER_LOOKS`. A bandeira, o estandarte, os instrumentos e a máscara dos palhaços foram trazidos de `pecas-festa/src/figures.ts`. Nada veio de outro jogo.
