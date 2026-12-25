# @paiol/ano

Regras do ano (marco 3 do [GDD](../../docs/design/GDD.md)): calendário, plantio, rotação, comida com
prazo, paiol, desejos, rotina da família e clima. TypeScript puro, sem dependências, sem Three.js, DOM ou
relógio. Não importa `@paiol/sim`; só o teste usa os dois juntos.

Tudo é imutável e vira JSON sem perda. Todos os números para ajustar jogando estão em `src/numbers.ts`.
Eles são ponto de partida e ainda não foram jogados.

## Uso na tela

```ts
import { areaOf, createYear, pass, type Farm } from '@paiol/ano';
import { footprintOf, poseOf } from '@paiol/sim';

let year = createYear();

// Refaça só quando o mundo mudar (comando, desfazer, refazer).
const farmOf = (world: World): Farm => ({
  pieces: Object.values(world.pieces).map(({ id, type }) => {
    const { x, z } = poseOf(world, id);
    return { id, type, x, z, area: areaOf(footprintOf(world, id)) };
  }),
});

// A cada quadro. Pausado, passe 0: roça nova e desejo atendido aparecem na hora.
const passed = pass(year, farm, paused ? 0 : dt * speed);
year = passed.year;
for (const event of passed.events) show(event);
```

- Limite o `dt` depois que a aba ficou escondida, senão o ano corre de uma vez.
- O ano **não** entra no desfazer. Guarde os dois lado a lado no `localStorage`: `{ history, year }`.
- Uma roça desmontada fica lembrada em `year.fields`. Se voltar pelo desfazer, volta com a lavoura e a terra.
- `raised: true` em um paiol dá o prazo do paiol suspenso. Hoje nenhuma peça informa isso.

## Tempo

Um mês dura `SECONDS_PER_MONTH` (300 s) e aparece como **um dia típico daquele mês**: amanhecer 30 s, dia
180 s, entardecer 45 s e noite 45 s (`LIGHT`, em partes do mês). O ano dura uma hora. Para mudar o ritmo,
troque só `SECONDS_PER_MONTH`.

O jogo começa em outubro, já de manhã. O mês vira no fim da noite, antes do amanhecer. Trabalho, comida e
crescimento andam em 30 passos, todos com luz do dia; do entardecer ao amanhecer o estoque fica parado.

`dateOf(year)` traz `month`, `light`, `lightThrough` (0 a 1, para o sol), `through` (0 a 1 no mês, para a
cor), `season`, `year` e `sights` (o que há de novo para ver no mês). `treeLook(type, month)` diz se a árvore
está com folha, flor ou fruta. Travar a luz é só da tela: as regras seguem `year.seconds`.

## Clima

`weatherOf(year)` traz `sky` (`clear`, `cloudy`, `rain`, `storm`, `mist`) e `rain`, `cloud` e `mist` de 0 a 1,
já com passagem suave. A chance vem do mês (`CLIMATE`): verão chove mais e à tarde, inverno é seco com neblina
ao amanhecer. Todo mês tem algum sol, todo mês das águas tem alguma chuva, e em noite de festa não chove. É só ambiente: chuva não ajuda nem estraga a lavoura.

`createYear(FIRST_FAMILY, seed)` muda o sorteio do clima. É o único sorteio do pacote.

## Ofícios do arraial

- **Ferreiro:** com a ferraria de pé, `goodTools` vale para as roças de todos.
- **Açougueiro:** precisa de pasto ou chiqueiro na vila. A carne fresca (`meat`) dura meio mês e só fica em casa. Linguiça e
  carne de sol rendem `LEATHER.cuts` a mais.
- **Curtume:** faz couro (`goods.leather`) com pasto ou chiqueiro na vila, e faz mais quando há açougue.
- **Sapateiro:** um couro faz um par (`shoes.pairs`). Com pares para a família inteira, ela vai junta à sapataria
  (`shoes.fitting`, eventos `fitting` e `shod`) e fica em `shoes.shod` para sempre. `isShod` responde quem anda calçado; a família
  do sapateiro já chega calçada. Só se vende sapato depois que todos têm (`allShod`). A primeira venda faz `shoes.famous`, e o
  tropeiro passa também nos meses de `SHOES.fame`.
- Sem sapateiro na vila, o tropeiro traz `SHOES.load` pares. Sem couro, o sapateiro conserta e espera (`leatherIdle`).
- Um ano guardado sem `shoes` precisa dele: o jogo dá sapato a quem já tinha passado do primeiro degrau.

## Tropeiro e venda

`year.trader` existe enquanto ele está no largo (`TRADER.months`, de dia). `year.store` existe quando há vendeiro e venda de pé, o ano todo. `dealsOf(year, 'muleteer' | 'store')` diz o que a vila tem de sobra e o
que ele ainda tem de útil; `coinsAfter(year, barter)` mostra o baú antes de fechar; `applyToYear(year, { do: 'trade', trade: { with, gives, takes } })`
fecha. Ferro faz a comida render mais, pano põe cortina (`hasGood`), lampião só a venda tem e sal deixa queijo e carne durarem o dobro por uns meses.
Nada quebra, e perder uma visita não custa nada.

## Roça

| Cultura | Planta | Colhe | Terra |
| --- | --- | --- | --- |
| `corn` | out a dez | mar a mai | cansa |
| `beans` | out e nov; fev e mar | jan e fev; mai e jun | recupera |
| `cassava` | out e nov | de mai em diante, aos poucos | cansa um pouco |
| `rest` | | | recupera mais |

- A família prepara, planta, capina e colhe sozinha. O jogador só escolhe o plano de três anos, que se repete:
  `applyToYear(year, { do: 'plan', field, plan: ['corn', 'beans', 'rest'] })`. O que já está plantado fica até a
  colheita. `field.turn` diz qual dos três anos está valendo.
- A primeira roça nasce com milho, feijão e mandioca. A seguinte começa pelo feijão e a outra pela mandioca,
  para o paiol não ficar sem milho.
- Um ano em que não deu tempo de plantar não gasta o plano.
- Repetir a cultura do ano anterior rende menos. O pior caso ainda dá uns 40% da colheita.
- A mandioca que sobrou sai da terra em novembro, para dar lugar à cultura seguinte.

Etapas (`field.stage`): `idle`, `manure`, `dig`, `dug`, `sow`, `growing`, `waiting` (mandioca madura) e
`harvest`. `fieldLook(field)` já traz o que desenhar, de 0 a 1: `richness` (cor da terra), `height`, `gold`
(milho e feijão secando), `dug`, `standing` (quanto está de pé, linha por linha) e `weeds` (mato). Mudam em passos de
6 s, então suavize na tela.

## Comida e paiol

A unidade é a porção: o que uma pessoa come em um dia. A família come um pouco de cada coisa, sempre a mais
velha primeiro.

- `paiolLook(year, farm, id)`: `fill` (altura das espigas nas frestas) e `old` (parte das espigas escuras).
- `stockOf(year)`: total de cada comida.
- Milho e feijão vão para o paiol; o que não cabe fica na casa, com prazo menor. Desmontar o paiol leva tudo
  para a casa.
- Cada horta dá o que o jogador escolheu (`beds`), ou um pouco de tudo, e cada verdura é um lote com `plant`. Horta dá verdura, galinheiro dá ovos, pasto dá leite e as árvores dão fruta no seu mês.
- O que passa do prazo vai para o chiqueiro e vira adubo. Sem chiqueiro, vira adubo direto. O adubo volta para
  a roça cansada na hora de preparar, se houver bastante.
- Se faltar comida, vizinhos e mata completam o prato. A mesa fica `simple`, e nada mais acontece.
- `tableLevel(year.lastMeals)`: `simple`, `good` ou `plenty`, pela variedade do mês.

## Comida feita em casa

Seis construções produzem, com os números em `CRAFTS` (`src/numbers.ts`):

| Peça | Faz | Precisa de | Quando |
| --- | --- | --- | --- |
| `monjolo` | `flour` | milho ou mandioca sobrando | sempre; a água trabalha sozinha |
| `dairy` | `cheese` | pasto e leite | sempre, com alguém lá |
| `sweet-kitchen` | `sweets` | fruta sobrando | sempre, com alguém lá |
| `coffee-yard` | `coffee` | nada: o café vem da beira do mato | maio a setembro, com alguém lá |
| `smokehouse` | `sausage` | chiqueiro | dia do porco, em maio e julho, com a casa toda |
| `jerky-rack` | `jerky` | pasto | abril e agosto, com a casa toda |

- `idleReason(year, farm, type)` diz por que uma delas está parada; `craftLook` diz quanto ela mostra, de 0 a 1.
- Cada uma para quando a prateleira enche (`shelf`), e o que a mesa precisa fica de fora (`leaves`).
- Na rotina, a tarefa é `make`. Os adultos se revezam quando a roça não pede; na colheita, a avó cuida dos tachos.

## Gente

`Family.people` é uma lista de `Person`: nome, parentesco (`kin`) e, para quem ainda cresce, o mês em que nasceu (`born`). Nenhuma
regra supõe pai e mãe: use `membersOf(family, months)`, que diz quem anda e que lugar tem na casa (`who`), e `headOf`, que diz quem
toca o ofício. Um lugar pode ter várias pessoas, então quem é quem vem de `one`, a posição em `people`.

- Até 2 anos o bebê vai no colo (`babyOf`, `carrierOf`), não come nem precisa de sapato. Com 13 trabalha com os grandes, e com 18
  está crescido. Adulto não envelhece.
- `born` no futuro é filho que ainda vai nascer (evento `born`).
- Quem toca a casa sozinho rende por dois na roça (`helped`), para nenhuma família valer menos que outra.
- `peopleFrom` lê anos guardados de antes de as pessoas terem nome.

## Rotina

`routineOf(year, farm)` diz, para cada pessoa, `task`, `tool` e `at` (a peça, ou `null` para qualquer canto).

| Hora | O que fazem |
| --- | --- |
| Amanhecer | `coffee` |
| Dia | O trabalho do mês |
| Entardecer | `supper`, depois `talk` na varanda ou no banco |
| Noite | `sleep` |
| Festas | `mass`, `folia` ou `feast`, conforme a tabela de festas |

| `task` | Quem | `tool` |
| --- | --- | --- |
| `dig` | pai e mãe | `mattock` (enxadão) |
| `sow`, `weed` | pai e mãe | `hoe` (enxada) |
| `manure` | pai e mãe | `shovel` (pá) |
| `harvest` | mãe; o pai também, na mandioca ou sem paiol | `basket` (balaio); na mandioca, `mattock` |
| `store` | pai, levando ao paiol | `basket` |
| `garden` | mãe, quando a roça não pede | `hoe` nas águas, `watering-can` (regador) na seca |
| `firewood` | pai, de maio a agosto | `axe` (machado) |
| `mend` | pai, nos outros meses | `hammer` (martelo) |
| `cook` | avó; mãe sem horta | `spoon` (colher de pau) |
| `feed` | criança, se houver galinheiro ou chiqueiro | `basket` |
| `play` | criança | |

Ferramenta não quebra nem se compra. `farm.goodTools: true` (quando houver ferreiro na vila) deixa a roça 50%
mais rápida.

## Festas

`feastAt(year, farm)` diz a festa de agora, ou `null`. Todas acontecem fora do horário de trabalho.

| `feast` | Quando | Precisa de | Rotina |
| --- | --- | --- | --- |
| `mass` | Todo o amanhecer, todo mês (com capela, só o fim dele); em dezembro, a missa do galo no começo do entardecer | `church` com telhado; com `chapel`, só abril, agosto e dezembro, quando o padre passa | `mass`, na igreja ou capela |
| `folia` | Do entardecer de dezembro, noite adentro, até o amanhecer de janeiro (cerca de 1 min 40 s) | Nada: a folia vem de fora e canta de porta em porta | `folia`, na varanda ou na casa |
| `reis` | Entardecer de janeiro: a janta da chegada da bandeira | Nada | `feast`, na varanda ou na casa |
| `sao-joao` | Entardecer e noite de junho | Nada; usa a fogueira se houver | `feast` |
| `quermesse` | Entardecer e noite do mês do padroeiro. Em janeiro, só a noite; em junho e dezembro, só o entardecer. Sem padroeiro, agosto | `church`; ou `village-chapel` com padroeiro | `feast`, na igreja |

- A folia atravessa a virada do mês sem parar e só é avisada uma vez, em dezembro.
- Janeiro não tem missa ao amanhecer, porque a folia ainda está cantando.
- `year.church` guarda a obra: `patron`, `founded`, `work` e `gave`. As partes estão em `CHURCH_PARTS`; `raisedOf(year)` vai
  de 0 a 6 e `partNow(year)` diz a que está subindo. Do dia 18 ao 24, pai e mãe sem roça fazem `build`. A quermesse soma
  `giftOf(year)` uma vez por ano agrícola. Tirar a peça não perde a obra. Números em `CHURCH`, todos palpites.
- Um ano guardado sem `church` precisa de `churchFrom(true)` se a igreja já estava de pé: ela continua inteira.
- O padroeiro se escolhe com `applyToYear(year, { do: 'patron', patron })`; os meses estão em `PATRONS`.
- As regras procuram as peças `church`, `chapel` e `village-chapel` (as duas últimas valem o mesmo).

## Desejos

`year.wishes` são os abertos e `year.granted`, os atendidos. Nunca vencem. O gosto da família
(`family.taste`) decide qual vem antes. A maioria tem o nome da peça que a atende; os outros:

| `wish` | Sugestão de texto | Atende quando |
| --- | --- | --- |
| `shady-bench` | Um banco na sombra da mangueira | Há banco a até 4 m do tronco |
| `full-paiol` | Ver o paiol cheio | Um paiol passa de 90% |
| `plentiful-table` | Uma mesa farta | O mês fecha com mesa `plenty` |

## Eventos

| `kind` | Quando |
| --- | --- |
| `month` | Virou o mês; traz a mesa do mês que passou |
| `sown`, `ripe`, `harvested` | Roça plantada, madura e colhida (`amount` em porções) |
| `paiol-full` | O paiol encheu; só avisa de novo depois de baixar de 80% |
| `first-made` | A primeira vez que a família faz uma comida |
| `pig-day` | Dia do porco: só o preparo aparece |
| `wish`, `granted` | Desejo novo e desejo atendido |
| `feast` | Começou uma festa; `feast` diz qual |
| `portrait` | Entardecer de junho: o retrato do ano |
| `neighbours` | Uma vez, no São João: uma família quer vir, se a mesa não estiver simples |

## Ainda não tem

- Custo das peças, troca com o tropeiro, mais de uma família e mutirão.
- Ano ruim: hoje a colheita só depende da terra, do mato e do tamanho da roça.

## Testes

```bash
pnpm --filter @paiol/ano test        # Node 22.18 ou mais novo, sem dependências
pnpm --filter @paiol/ano typecheck
```
