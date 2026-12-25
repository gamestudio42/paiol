# @paiol/sim

Regras de montar a propriedade (marco 2 do [GDD](../../docs/design/GDD.md)): colocar, girar, encostar,
mover, esticar, desmontar e desfazer. TypeScript puro, sem dependências, sem Three.js, DOM ou relógio.

- Metros no chão, `x` e `z`. **+z aponta para a porteira.**
- `rotation` em radianos em torno de Y, com o mesmo sinal de `rotation.y` do Three.js: 0 olha para +z e
  um quarto de volta olha para +x. A pose pode ir direto para o `Object3D`.
- A origem de toda peça é o centro da sua base, no chão.
- O terreno é um retângulo centrado em 0,0.
- Tudo é imutável e vira JSON sem perda.

## Uso na tela

```ts
import { aimPlace, changesBetween, createHistory, createWorld, execute, poseOf, undo } from '@paiol/sim';

let history = createHistory(createWorld({ width: 60, depth: 60 }, { x: 0, z: 0, rotation: 0 }));

// A cada movimento do mouse: a prévia usa a mesma validação do comando.
const aim = aimPlace(history.world, 'porch', { x, z, rotation }, { magnet: !altKey });
ghost.position.set(aim.pose.x, 0, aim.pose.z);
ghost.rotation.y = aim.pose.rotation;
// aim.problem === null quer dizer que cabe.

// No clique:
const before = history.world;
const done = execute(history, aim.command);
if (done.ok) {
  history = done.history;
  const { added, removed, moved } = changesBetween(before, history.world);
  // redesenha só isso, com poseOf(history.world, id)
}

// Ctrl+Z: a mesma comparação diz o que animar.
history = undo(history);
```

Para mover, use `aimMove(world, id, pointer)` enquanto a pessoa arrasta e chame `execute` só ao soltar,
senão cada quadro vira um passo de desfazer. A distância entre o ponto agarrado e o centro da peça é da
tela: some-a antes de passar o `pointer`. Passe em `rotation` a rotação atual da peça.

`aim.carried` traz as poses do que vai junto (o quarto encostado na casa, a varanda do quarto).

## Peça

`PIECES[type]` traz `width` (x) e `depth` (z) de fábrica e o `kind`. O tamanho de uma peça já colocada
sai de `sizeOf(piece)` e as paredes que ela oferece, de `socketsOf(piece)`. `PALETTE` lista as 51 que o jogador
escolhe. A casa já nasce no terreno.

| `type` | Nome | `kind` | Base (x × z) | Encaixe |
| --- | --- | --- | --- | --- |
| `house` | Casa | `yard` | 7,4 × 4,8 | Oferece quatro paredes; não se desmonta |
| `room` | Quarto | `attached` | 3,5 × 3,5 | Encosta e oferece três paredes |
| `porch` | Varanda | `attached` | 5 × 2,1 | Encosta e estica até ocupar o trecho livre da parede; a única que pode ficar na frente da porta |
| `outdoor-kitchen` | Cozinha de fora | `attached` | 3,8 × 3,1 | Encosta |
| `paiol` | Paiol | `yard` | 4,5 × 4,6, com a escada | Livre, com ímã |
| `coop` | Galinheiro | `yard` | 3 × 3,2, com a rampa | Livre, com ímã |
| `well` | Poço | `yard` | 2,2 × 1,8 | Livre, com ímã |
| `oven` | Forno | `yard` | 2,8 × 2,8 | Livre, com ímã |
| `garden` | Horta | `area` | 5 × 4, ou desenhada | Livre |
| `bench` | Banco | `charm` | 1,8 × 0,5 | Livre |
| `clothesline` | Varal | `charm` | 6,4 × 0,6 | Livre |
| `cart` | Carro de boi | `charm` | 2 × 5,1, com a lança dos bois | Livre |
| `mango-tree` | Mangueira | `charm` | 0,9 × 0,9 (só o tronco) | Livre; cabe um banco na sombra |

Mais peças, todas soltas no terreiro (medidas em `src/pieces.ts`): `shed` (rancho), `pigsty` (chiqueiro),
`dovecote` (pombal), `bonfire` (fogueira), `chapel` (capelinha), `orange-tree` (laranjeira), `banana`
(bananeira), `flowers` (flores), `privy` (casinha) e, de desenhar, `pasture` (pasto), `field` (roça) e `fence` (cerca).
Da comida: `smokehouse` (defumador), `jerky-rack` (varal de carne), `monjolo`, `sweet-kitchen` (casa do tacho),
`dairy` (queijaria) e `coffee-yard` (terreiro de café).
Da igreja e das festas: `church`, `village-chapel`, `wayside-cross`, `nativity`, `food-stall`, `sweet-stall`, `drink-stall`,
`auction`, `music-stage`, `feast-mast` e `feast-bonfire`.

`world.more` são outros terrenos além do quintal, como o largo. Uma peça fica inteira dentro de um deles. O comando `clear`
abre mais um, com o que já crescia ali (`wild`), e pode ser desfeito.

As medidas são ponto de partida. Se o modelo for diferente, mude `src/pieces.ts`: as regras acompanham.
A base não inclui beiral nem copa, então eles podem passar por cima de outra peça.

## Tamanho

Peça com `resize` estica: casa, quarto e paiol. `resize.min` e `resize.max` são os limites. O tamanho novo fica
em `piece.size`; sem ele vale o de fábrica.

- `pullableSides(world, id)` diz os lados que se puxam. No quarto, o lado encostado não.
- `aimResize(world, id, side, by, { magnet })` é a prévia: `by` são os metros puxados para fora (negativo
  encolhe). Volta `{ command, size, problem }`, já dentro dos limites e em passos de `PULL_STEP`.
- O lado oposto não sai do lugar. O que está encostado acompanha a parede e a varanda se refaz.

## Por dentro

Casa, quarto e cozinha (`hasInside`) têm um `Home`: paredes de dentro (`walls`, posições ao longo da largura),
piso e cor de cada cômodo (`rooms`, um a mais que as paredes), cores de fora (`outside`) e móveis (`things`).

- `homeOf(world, id)` dá o interior como ele está agora. Sem `piece.home`, vale o de fábrica, já mobiliado.
- O que o jogador escolheu fica guardado como estava. Se uma porta nova ou uma parede mais curta atrapalha, o
  móvel se afasta só na leitura e volta ao lugar quando o motivo some.
- `doorwaysOf` e `contactsOf` dizem as portas e as passagens para o que encosta. Móvel não tampa porta.
- `aimThing` e `aimPartition` são as prévias. `{ do: 'furnish', homes: [{ id, home }] }` grava; com duas casas no
  mesmo comando, um móvel muda de lugar num passo só de desfazer.
- `THINGS[type].layer`: `floor` ocupa o chão, `flat` fica embaixo de tudo, `hung` pendura na parede de fora.

## Encaixe

Um `Socket` é um trecho de parede, no espaço local da peça que o oferece: meio (`x`, `z`), direção para
fora (`facing`), comprimento, altura do topo (`height`) e o que o telhado faz ali (`under`: `eave` é
beiral, `gable` é oitão). Com `height` e `under` a tela decide como emendar o telhado.

- A peça encostada toca a parede com o lado -z e olha para fora.
- `offset` desliza a peça ao longo da parede, a partir do meio, no sentido do +x da peça. O limite é
  ficar rente às pontas.
- Várias peças cabem na mesma parede, se não se sobrepuserem.
- A parede com `door` só aceita peça com `keepsDoor`.
- Peça com `stretchesFrom` (a varanda) guarda também `width` no `spot`: o trecho livre da parede quando foi
  colocada. `sizeOf(piece)` já conta com isso. Se a vizinha sair, ela só estica de novo ao mover.
- A posição guardada é só o `spot`: `{ on: 'ground', x, z, rotation }` ou
  `{ on: 'wall', host, socket, offset }`. A pose no mundo sai sempre de `poseOf(world, id)`. Por isso,
  mover ou girar a casa leva tudo o que está encostado.

## Comando

| Comando | O que faz |
| --- | --- |
| `{ do: 'place', piece, spot, outline? }` | Coloca. O id novo é `p1`, `p2`… |
| `{ do: 'move', id, spot }` | Move, com tudo o que está encostado; também troca de parede |
| `{ do: 'turn', id, angle }` | No chão, gira no lugar (`TURN_STEP` = 15°). Na parede, passa para a próxima parede em que couber; só o sinal de `angle` conta |
| `{ do: 'resize', id, side, by }` | Puxa um lado (`front`, `right`, `back`, `left`) `by` metros para fora |
| `{ do: 'remove', id }` | Desmonta a peça **e tudo o que está encostado nela**; `groupOf(world, id)` diz o quê |

`apply(world, command)` é a função pura. A tela usa `execute`, que também guarda o passo. Durante a prévia
não há peça para `turn`: mude a `rotation` do `pointer`.

Quando não dá, a resposta traz um `problem.code`. O texto é da tela; sugestões:

| `code` | Sugestão |
| --- | --- |
| `needs-wall` | Encoste em uma parede |
| `needs-ground` | Esta peça fica solta no terreiro |
| `blocks-door` | A porta precisa ficar livre |
| `off-wall` | Não cabe nesta parede |
| `blocked` | Já tem algo aqui (`blockedBy` traz os ids, para destacar) |
| `outside` | Fora do terreno |
| `bad-outline` | Desenhe sem cruzar as linhas (de 2 a 400 m², até 64 pontos) |
| `bad-size` | Não dá para passar deste tamanho |
| `no-other-wall` | Não cabe em outra parede |
| `permanent` | A casa fica |
| `own-wall` | Não dá para encostar nela mesma |
| `unknown` | Erro de quem chamou: id, peça ou parede não existe |

## Ímã

- **Encostada:** a até 4,5 m, gruda na parede mais próxima e puxa para o meio, as pontas ou o lado da
  vizinha. Se o lugar está ocupado, desliza para o ponto livre mais perto na mesma parede.
- **Terreiro:** alinha com a construção mais próxima (direção, meio, rente ou lado a lado) quando já está
  quase lá. Se alinhada não couber, fica onde o mouse está.
- **Área e capricho:** sem ímã.
- `magnet: false` desliga o ímã; a peça encostada continua presa à parede.

As distâncias ficam em `MAGNET`, em `src/aim.ts`, e ainda precisam ser ajustadas jogando.

## Horta desenhada

`drawArea(points)` transforma os pontos desenhados no chão em `{ spot, outline }`:

```ts
execute(history, { do: 'place', piece: 'garden', ...drawArea(points) });
```

Pasto e roça usam a mesma função. A cerca usa `drawLine(points)`, que devolve o contorno fino em volta da linha.

Sem `outline`, a horta é o retângulo da tabela. O polígono no mundo sai de `footprintOf(world, id)`.

## Desfazer

`undo` e `redo` devolvem outro `History`; sem nada para fazer, devolvem o mesmo. Não há limite de passos.
Comando recusado ou que não muda nada não vira passo. Um comando novo apaga o refazer.

Depois de desfazer, um id pode voltar em outra peça. `changesBetween` trata isso como `removed` e `added`,
então processe `removed` antes de `added`.

## Ainda não tem

Cerca que se fecha sozinha, cenas entre peças, custo e produção (marco 3), banco em cima da varanda e
editar o contorno de uma horta pronta.

## Testes

```bash
pnpm --filter @paiol/sim test        # Node 22.18 ou mais novo, sem dependências
pnpm --filter @paiol/sim typecheck
```

## Oficinas

As oficinas esticam para os lados, até 6 m a mais, e têm paredes marcadas com `shop`. Só peças com `forShops`, como o telheiro
(`lean-to`), encostam nelas, e essas peças não encostam em casa. `suits(tipo, parede)` responde se combina.
