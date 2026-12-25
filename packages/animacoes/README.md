# Animações costuradas

Cenas curtas do Paiol, feitas como as do Retomada: fotografa-se o 3D e desenha-se por cima. Lá o desenho é
gravura; aqui é pano, com chita, retalho e ponto corrido. O estilo foi
aprovado pelo dono em 25/12. Nada disto está ligado ao jogo.

| Arquivo | O que é |
| --- | --- |
| `cenas/folia-chegando.mp4` | a colcha se costura, a folia entra, a família sai à varanda (14,5 s, toca uma vez) |
| `cenas/folia-cantando-laco.mp4` | o fim da cena, em repetição sem salto (8 s) |
| `cenas/folia-chegando.jpg` | um desenho parado |
| `cenas/tropeiro-chegando.mp4` | a manhã se costura, a tropa entra pela estrada, o povo sai para ver, a banca aparece (17 s, toca uma vez) |
| `cenas/tropeiro-no-largo-laco.mp4` | o fim da cena, em repetição sem salto (8,5 s) |
| `cenas/tropeiro-chegando.jpg` | um desenho parado |

Os vídeos têm 1600 x 900, sem som: 8 desenhos por segundo, em vídeo de 24.

## Como é feito

1. **Montar** (`cena3d/folia.ts`, `cena3d/tropeiro.ts`; o que é comum está em `cena3d/palco.ts`). A casa, a varanda e a folia são os modelos do jogo; a gente é a de `gente-bichos`. As serras, o chão, as árvores
   e o céu foram montados só para a cena, já em retalhos.
2. **Fotografar** (`ferramentas/fotografar.py`). `cena3d/tesoura.ts` toma o lugar do `Builder` do jogo: em vez de cor,
   cada ponto leva o número do retalho, o lugar no pano e a luz. O telhado vira retalho no lugar de telha.
3. **Costurar** (`ferramentas/costurar.py`). Cada número recebe um pano (`ferramentas/tecidos.py`), volume, sombra e
   ponto corrido por dentro. A estampa anda junto com a roupa. Olho, bochecha e boca são bordados por cima.
4. **Filmar** (`ferramentas/filmar.sh`). O laço vai e volta.

As estampas em `tecidos/` são cópia das de `identidade/tecidos`, as mesmas dos menus. Se mudarem lá, copie de novo.

## Uma cena nova

Um arquivo em `cena3d/` com o cenário (`peca`, `pano`, `estrada`), os atores e, no fim, `abre(posa, rostos)`. Depois uma entrada
em `ferramentas/roteiro.py`: a ordem das camadas, quando cada uma é pregada, o trecho que repete e os nomes dos vídeos. As cores
próprias da cena ficam no fim de `ferramentas/tecidos.py`.

## Refazer

`CENA=tropeiro` ou `CENA=folia` (a de sempre) escolhe a cena em todos os comandos. Use uma pasta `FOTOS` para cada uma.

Precisa de Python com `numpy`, `opencv-python-headless` e `playwright`, de `ffmpeg` e do Chrome (`CHROME` é o caminho dele).
Os quadros ocupam uns 4 GB em `quadros/`, que pode ser apagada depois; `FOTOS` muda o lugar.

```bash
python ferramentas/fotografar.py                 # todos os desenhos da cena
python ferramentas/costurar.py area
python ferramentas/costurar.py fundos
python ferramentas/costurar.py finais
python ferramentas/costurar.py quadros "range(116)"   # 136 no tropeiro
bash ferramentas/filmar.sh
```

`"range(0,116,2)"` e `"range(1,116,2)"` em dois terminais andam mais depressa; na segunda vez, `CENARIO=0` em
`fotografar.py` só fotografa a gente. Mais de dois juntos enchem 16 GB de memória.

A gente e a folia vêm de `packages/gente-bichos` (`Figure`, em `src/feast.ts`). O passo de cada boneco depende do anterior,
então peça os desenhos em ordem crescente. Se os modelos mudarem, refaça com `CENARIO=0`, a partir de `fotografar.py`,
e rode `area` de novo antes de `quadros`.

A pasta se chama `cena3d`, e não `src`, para ficar fora do `pnpm check` do jogo: isto é ferramenta, não vai no jogo.

## Aberturas e a versao do jogo

`jogo/` tem os cinco videos que o jogo toca, com som, 1280 x 720, menos de 2 MB cada: `estudio`, `dedicatoria`, `paiol` (as aberturas, nesta ordem) e `folia`, `tropeiro` (as cenas).

- `src/index.ts` toca os videos por cima da janela: `playFilms({ urls, label, sound, ifSilenced })`. Devolve `done`, que sempre chega (`ended`, `skipped` ou `failed`) mesmo se o video faltar, travar ou o som for recusado. O botao Pular usa a classe `.pi` e passa um video por vez, para a dedicatoria nao sumir junto com a abertura do estudio.
- Abertura da Gamestudio 42: `ferramentas/vinheta.py`. E a do Retomada (`identidade/js/cenas-vinheta.js`), com o mesmo selo e os mesmos tempos, refeita em pano. Letra: Sansita Swashed, a do Paiol.
- Dedicatoria: `ferramentas/dedicatoria.py`. O texto fica em `abertura/dedicatoria.json` (texto, x, y, tamanho). Mudou o texto, rode `moldes.mjs` e desenhe de novo.
- Abertura do Paiol: `ferramentas/chegada.py` costura `roca.py`, que e a imagem do menu, e acaba nela, com o nome no lugar em que o menu o mostra.
- `mesa.py` e `pano.py` sao o kit de costura dos menus. `som.py` faz o som: a viola, o galo, as galinhas e o cachorro sao as gravacoes CC0 da musica do jogo (`packages/musica/CREDITOS.md`), o resto e feito em codigo. Nenhuma melodia e de outra pessoa.

```
PLAYWRIGHT=... CHROME=... node ferramentas/moldes.mjs
python3 ferramentas/vinheta.py /tmp/estudio        # tambem dedicatoria.py e chegada.py
CENA=estudio FOTOS=/tmp/estudio bash ferramentas/leve.sh   # tambem dedicatoria, paiol, folia e tropeiro
```

Letra: Sansita Swashed, licenca OFL (`abertura/moldes/letra-OFL.txt`).
