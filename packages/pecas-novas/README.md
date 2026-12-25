# Peças novas

197 peças para montar, modeladas em código no mesmo visual do jogo: por volta de 1890, no interior paulista. São
103 peças de fora, 7 cercas e caminhos e 87 móveis e enfeites de dentro. Com as cores e variações, dão 338 aparências,
sem contar as épocas do ano. Este pacote não muda nada no jogo; aqui está como ligá-lo.

A frente é +z e a origem fica no meio da base, no chão. A copa das árvores e os telhados passam da base. Nos móveis,
as costas ficam em -z, como em `THINGS`.

### Pomar (21)

| `type` | Nome | Base (m) | Variações | Flor | Fruta | Sem folhas |
| --- | --- | --- | --- | --- | --- | --- |
| `banana` | Bananeira | 0,7 × 0,7 | – | – | todo o ano | – |
| `papaya` | Mamoeiro | 0,6 × 0,6 | – | – | todo o ano | – |
| `jabuticaba` | Jabuticabeira | 0,9 × 0,9 | – | ago | set, out | – |
| `guava` | Goiabeira | 0,7 × 0,7 | – | out, nov | jan, fev, mar | – |
| `lemon` | Limoeiro | 0,6 × 0,6 | Limão-galego, Limão-cravo, Limão-siciliano | set, out | mar, abr, mai, jun, jul | – |
| `tangerine` | Mexeriqueira | 0,6 × 0,6 | – | set | mai, jun, jul, ago | – |
| `acerola` | Pé de acerola | 0,6 × 0,6 | – | set, nov, jan | out, dez, fev | – |
| `mulberry` | Amoreira | 0,7 × 0,7 | – | ago | set, out, nov | jul |
| `pitanga` | Pitangueira | 0,6 × 0,6 | – | ago, set | out, nov | – |
| `cashew` | Cajueiro | 0,9 × 0,9 | – | jun, jul, ago | set, out, nov, dez | – |
| `avocado` | Abacateiro | 0,9 × 0,9 | – | ago, set | mar, abr, mai, jun, jul | – |
| `pomegranate` | Romãzeira | 0,6 × 0,6 | – | out, nov | dez, jan, fev | – |
| `fig` | Figo | 0,6 × 0,6 | – | – | dez, jan, fev, mar | jun, jul |
| `peach` | Pessegueiro | 0,6 × 0,6 | – | jul, ago | out, nov, dez | jun |
| `persimmon` | Caquizeiro | 0,7 × 0,7 | – | – | mar, abr, mai | jul, ago |
| `jackfruit` | Jaqueira | 1 × 1 | – | – | dez, jan, fev, mar, abr | – |
| `coffee-row` | Pé de café | 2,6 × 0,9 | – | set, out | mai, jun, jul | – |
| `grapevine` | Parreira | 4 × 3 | Uva preta, Uva verde | set, out | dez, jan, fev | jun, jul, ago |
| `passionfruit` | Maracujá | 2,8 × 0,5 | – | out, nov, dez | jan, fev, mar, abr, mai, jun | – |
| `chayote-vine` | Chuchuzeiro | 3,4 × 2,4 | – | out, nov | dez, jan, fev, mar, abr, mai, jun | ago |
| `pumpkin-vine` | Aboboreira | 2,8 × 2,4 | – | nov, dez, jan | fev, mar, abr, mai, jun | ago, set |
| `pineapple` | Abacaxi | 2,2 × 1,4 | – | ago, set | nov, dez, jan | – |
| `nursery` | Mudas | 2 × 1,1 | – | – | – | – |

### Jardim, árvores e flores (17)

| `type` | Nome | Base (m) | `kind` | Variações | Observações |
| --- | --- | --- | --- | --- | --- |
| `ipe` | Ipê | 0,8 × 0,8 | `charm` | Amarelo, Roxo, Branco | flor: jul, ago, set; sem folhas: jun |
| `glory-tree` | Quaresmeira | 0,7 × 0,7 | `charm` | Roxa, Rosa | flor: fev, mar, abr, ago |
| `silk-floss` | Paineira | 1,4 × 1,4 | `charm` | – | flor: mar, abr, mai; paina: ago, set; sem folhas: jun, jul |
| `flamboyant` | Flamboyant | 0,9 × 0,9 | `charm` | – | flor: out, nov, dez, jan; sem folhas: ago |
| `palm` | Palmeira | 0,7 × 0,7 | `charm` | Jerivá, Macaúba | – |
| `bamboo` | Bambuzal | 2 × 1,6 | `charm` | – | – |
| `roses` | Roseira | 1,3 × 1,2 | `charm` | Vermelha, Rosa, Branca, Amarela | – |
| `hydrangea` | Hortênsia | 1,6 × 1,5 | `charm` | Azul, Rosa, Lilás | – |
| `bougainvillea` | Primavera | 2,8 × 0,7 | `charm` | Magenta, Laranja, Branca | – |
| `sunflowers` | Girassóis | 2 × 1 | `charm` | – | – |
| `tall-flowers` | Canteiro alto | 2,1 × 0,9 | `charm` | Agapanto, Lírio, Margarida, Misturado | – |
| `flower-ring` | Canteiro redondo | 2,4 × 2,4 | `charm` | – | – |
| `sword-plants` | Espada-de-são-jorge | 1,4 × 0,5 | `charm` | – | – |
| `flower-tins` | Vasos e latas | 1,9 × 1,1 | `charm` | Flores, Folhagens, Temperos | – |
| `wheel-planter` | Roda florida | 1,9 × 1 | `charm` | – | – |
| `herb-bed` | Canteiro de chás | 2,2 × 1,3 | `charm` | – | 1 lugar de gente |
| `fern` | Samambaia no xaxim | 0,9 × 0,9 | `charm` | – | – |

### Terreiro (35)

| `type` | Nome | Base (m) | `kind` | Variações | Observações |
| --- | --- | --- | --- | --- | --- |
| `mortar` | Pilão | 1,3 × 1,1 | `charm` | – | 1 lugar de gente |
| `woodpile` | Pilha de lenha | 2,7 × 1,5 | `charm` | Aberta, Coberta | – |
| `chopping-block` | Cepo e machado | 1,3 × 1,1 | `charm` | – | 1 lugar de gente |
| `grindstone` | Rebolo | 1,2 × 0,9 | `charm` | – | 1 lugar de gente |
| `wash-trough` | Batedor de roupa | 2,3 × 1,4 | `charm` | – | 1 lugar de gente |
| `rain-barrel` | Tonel de água | 0,9 × 0,9 | `charm` | – | – |
| `trough` | Cocho | 2,2 × 0,8 | `charm` | Água, Milho, Capim | – |
| `salt-lick` | Cocho de sal | 2,3 × 1,8 | `charm` | – | – |
| `haystack` | Meda de palha | 2,2 × 2,2 | `charm` | – | – |
| `beehives` | Abelhas | 2,4 × 1,5 | `charm` | Caixas, Troncos | – |
| `scarecrow` | Espantalho | 1,8 × 0,8 | `charm` | – | – |
| `wheelbarrow` | Carrinho de mão | 0,9 × 2 | `charm` | Terra, Abóboras, Flores | – |
| `doghouse` | Casa do cachorro | 1,5 × 1,5 | `charm` | – | – |
| `nests` | Ninhos | 1,6 × 1,1 | `charm` | – | – |
| `compost` | Composteira | 1,7 × 1,5 | `charm` | – | – |
| `tool-rack` | Ferramentas | 1,9 × 0,7 | `charm` | – | – |
| `drying-mat` | Feijão no terreiro | 2,4 × 1,8 | `charm` | Feijão, Milho, Pimenta | 1 lugar de gente |
| `cane-mill` | Engenho de boi | 6 × 6 | `yard` | – | move-se; 1 lugar de gente |
| `harvest` | Cestos da colheita | 1,6 × 1,2 | `charm` | Milho, Laranja, Abóbora, Mandioca | – |
| `pumpkins` | Abóboras | 1,7 × 1,4 | `charm` | – | – |
| `sacks` | Sacas | 1,8 × 1,2 | `charm` | Café, Milho, Farinha | – |
| `barrels` | Barris | 1,7 × 1,3 | `charm` | – | – |
| `jars` | Potes de barro | 1,5 × 1,3 | `charm` | – | – |
| `bread-table` | Mesa de quitandas | 1,8 × 0,9 | `charm` | – | – |
| `swing` | Balanço | 2,4 × 1,6 | `charm` | Um lugar, Dois lugares | move-se; 1 lugar de gente |
| `seesaw` | Gangorra | 3 × 0,7 | `charm` | – | move-se |
| `yard-table` | Mesa no terreiro | 2,6 × 1,9 | `charm` | Vazia, Café da tarde, Almoço | 3 lugares de gente |
| `yard-hammock` | Rede no terreiro | 3,2 × 1 | `charm` | Vermelha, Azul, Amarela | 1 lugar de gente |
| `stumps` | Tocos de prosa | 2 × 1,8 | `charm` | – | 2 lugares de gente |
| `kiosk` | Quiosque de palha | 3,6 × 3,6 | `yard` | – | 1 lugar de gente |
| `yard-lamp` | Lampião do terreiro | 0,6 × 0,6 | `charm` | – | luz |
| `hitching-post` | Palanque e arreios | 2,2 × 0,8 | `charm` | – | – |
| `cart-wheel` | Roda de carro | 1,5 × 0,7 | `charm` | – | – |
| `pond` | Laguinho | 4,6 × 3,6 | `yard` | – | 1 lugar de gente |
| `footbridge` | Pontezinha | 1,5 × 3,4 | `charm` | – | – |

### Porteiras e portões (4)

| `type` | Nome | Base (m) | `kind` | Variações | Observações |
| --- | --- | --- | --- | --- | --- |
| `farm-gate` | Porteira | 3,4 × 0,5 | `charm` | Madeira, Branca, Azul | – |
| `garden-gate` | Portãozinho | 1,3 × 0,4 | `charm` | Branco, Azul, Verde, Amarelo | – |
| `roofed-gate` | Portal da entrada | 4 × 1 | `charm` | Telha, Palha | – |
| `stile` | Passadiço | 1,2 × 1,6 | `charm` | – | – |

### Vila (19)

| `type` | Nome | Base (m) | `kind` | Variações | Observações |
| --- | --- | --- | --- | --- | --- |
| `town-house` | Casinha de rua | 5,2 × 5,6 | `yard` | Creme e azul, Rosa e verde, Céu e barro, Amarela e azul, Menta e marrom, Cal e barro | 1 lugar de gente |
| `two-floor-house` | Sobrado | 7 × 6,6 | `yard` | Creme e azul, Rosa e verde, Céu e barro, Amarela e azul, Menta e marrom, Cal e barro | 1 lugar de gente |
| `school` | Escola | 9,2 × 7,4 | `yard` | – | 2 lugares de gente |
| `bakery` | Padaria | 6,2 × 6,4 | `yard` | – | fumaça; 1 lugar de gente |
| `apothecary` | Botica | 6,2 × 6,4 | `yard` | – | 1 lugar de gente |
| `haberdashery` | Armarinho | 6,2 × 6,4 | `yard` | – | 1 lugar de gente |
| `inn` | Pouso dos tropeiros | 9,4 × 7 | `yard` | – | luz; fumaça; 2 lugares de gente |
| `bandstand` | Coreto | 5,2 × 6,3 | `yard` | – | 1 lugar de gente |
| `fountain` | Chafariz | 3,8 × 3,8 | `yard` | – | 1 lugar de gente |
| `street-lamp` | Lampião de rua | 0,7 × 0,7 | `charm` | Verde, Preto | luz |
| `square-bench` | Banco da praça | 1,9 × 0,8 | `charm` | Madeira, Verde, Azul | 2 lugares de gente |
| `market-stall` | Banca de feira | 2,8 × 2,4 | `yard` | Frutas, Verduras, Panos, Louça de barro, Flores | 2 lugares de gente |
| `notice-board` | Quadro de avisos | 1,9 × 0,9 | `charm` | – | 1 lugar de gente |
| `hand-pump` | Bomba de água | 1,4 × 1,5 | `charm` | – | 1 lugar de gente |
| `bunting` | Bandeirinhas | 6,4 × 0,5 | `charm` | Coloridas, Azul e branco, Vermelho e branco | – |
| `planter` | Floreira | 1,9 × 0,7 | `charm` | Vermelha, Amarela, Roxa, Misturada | – |
| `town-clock` | Relógio da praça | 1,1 × 1,1 | `charm` | – | – |
| `buggy` | Charrete | 1,9 × 3,6 | `charm` | Vermelha, Verde, Azul | – |
| `milk-cart` | Carrocinha de leite | 1,4 × 2,4 | `charm` | – | – |

### Cercas e caminhos (7)

| `type` | Nome | `kind` | Variações |
| --- | --- | --- | --- |
| `wattle` | Cerca de varas | `fence` | – |
| `picket` | Cerquinha pintada | `fence` | Branca, Azul, Verde, Amarela |
| `stone-wall` | Muro de pedra | `fence` | – |
| `bamboo-fence` | Cerca de bambu | `fence` | – |
| `hedge` | Cerca viva | `fence` | Verde, Florida |
| `stepping-stones` | Caminho de pedra | `path` | – |
| `brick-path` | Caminho de tijolo | `path` | – |

### Cozinha (12)

| `type` | Nome | Base (m) | `layer` | Encosta na parede | Variações |
| --- | --- | --- | --- | --- | --- |
| `coffee-corner` | Canto do café | 0,95 × 0,5 | `floor` | sim | – |
| `wall-shelf` | Prateleira | 1,2 × 0,28 | `hung` | sim | Mantimentos, Louça, Conservas |
| `braids` | Réstias | 0,95 × 0,22 | `hung` | sim | – |
| `dry-herbs` | Ervas secando | 1,1 × 0,24 | `hung` | sim | – |
| `dough-trough` | Masseira | 1,1 × 0,6 | `floor` | sim | – |
| `churn` | Batedeira de manteiga | 0,5 × 0,5 | `floor` | sim | – |
| `pantry-bin` | Tulha | 1,35 × 0,6 | `floor` | sim | – |
| `wood-box` | Caixa de lenha | 0,8 × 0,5 | `floor` | sim | – |
| `stool` | Banquinho | 0,42 × 0,42 | `floor` | não | Madeira, Azul, Vermelho |
| `small-table` | Mesinha | 0,9 × 0,9 | `floor` | não | Frutas, Bolo, Costura |
| `broom-corner` | Vassouras | 0,6 × 0,32 | `floor` | sim | – |
| `laundry-basket` | Cesto de roupa | 0,6 × 0,6 | `floor` | não | – |

### Sala (17)

| `type` | Nome | Base (m) | `layer` | Encosta na parede | Variações |
| --- | --- | --- | --- | --- | --- |
| `settee` | Marquesa | 1,75 × 0,65 | `floor` | sim | Palhinha, Vermelha, Verde |
| `armchair` | Poltrona | 0,75 × 0,75 | `floor` | não | Verde, Vinho, Florida |
| `long-bench` | Banco comprido | 1,8 × 0,45 | `floor` | sim | – |
| `side-table` | Mesa de canto | 0,55 × 0,5 | `floor` | sim | Lampião, Flores, Livros |
| `wall-clock` | Relógio de parede | 0,45 × 0,2 | `hung` | sim | – |
| `portraits` | Retratos da família | 1,15 × 0,12 | `hung` | sim | – |
| `saint-picture` | Quadro de santo | 0,6 × 0,2 | `hung` | sim | Nossa Senhora, São João, São Benedito |
| `viola` | Viola na parede | 0,5 × 0,18 | `hung` | sim | – |
| `hat-rack` | Cabideiro | 1,05 × 0,28 | `hung` | sim | – |
| `bookcase` | Estante | 1,05 × 0,4 | `floor` | sim | Livros, Lembranças |
| `writing-desk` | Escrivaninha | 1,15 × 0,65 | `floor` | sim | – |
| `loom` | Tear | 1,5 × 1,25 | `floor` | não | Vermelho, Azul |
| `spinning-wheel` | Roda de fiar | 0,95 × 0,5 | `floor` | não | – |
| `crochet-rug` | Tapete de crochê | 1,4 × 1,4 | `flat` | não | Colorido, Azul, Rosa |
| `hide` | Couro de boi | 1,9 × 1,4 | `flat` | não | – |
| `plant-stand` | Vaso de sala | 0,6 × 0,6 | `floor` | não | Samambaia, Flores, Antúrio |
| `toy-horse` | Cavalinho de pau | 0,45 × 0,95 | `floor` | não | – |

### Quarto (11)

| `type` | Nome | Base (m) | `layer` | Encosta na parede | Variações |
| --- | --- | --- | --- | --- | --- |
| `canopy-bed` | Cama com mosquiteiro | 1,6 × 2,05 | `floor` | sim | Azul, Rosa, Branca |
| `iron-bed` | Cama de ferro | 1 × 1,95 | `floor` | sim | Colcha verde, Colcha amarela, Colcha azul |
| `wardrobe` | Guarda-roupa | 1,25 × 0,6 | `floor` | sim | Madeira, Azul, Creme |
| `dresser` | Cômoda | 1,05 × 0,55 | `floor` | sim | – |
| `nightstand` | Criado-mudo | 0,5 × 0,45 | `floor` | sim | Vela, Lampião, Moringa |
| `bath-tub` | Banheira de lata | 1,35 × 0,8 | `floor` | não | – |
| `screen` | Biombo | 1,5 × 0,5 | `floor` | não | Florido, Listrado |
| `wall-mirror` | Espelho | 0,6 × 0,12 | `hung` | sim | Oval, Quadrado |
| `curtain` | Cortina | 1,5 × 0,2 | `hung` | sim | Chita, Renda, Azul |
| `suitcases` | Malas de viagem | 0,8 × 0,5 | `floor` | sim | – |
| `folded-quilts` | Colchas dobradas | 0,8 × 0,45 | `floor` | sim | – |
### Casa simples (29)

Feitas em casa, para quem tem pouco. Levam `simple: true` e combinam com as 19 que já estavam no jogo.

| `type` | Nome | Cômodo | Base (m) | `layer` | Encosta na parede | Variações |
| --- | --- | --- | --- | --- | --- | --- |
| `ground-fire` | Fogo de chão | Cozinha | 0,95 × 0,95 | `floor` | não | – |
| `plank-table` | Mesa de tábua | Cozinha | 1,25 × 0,75 | `floor` | não | Feijão, Café, Limpa |
| `stump` | Toco de sentar | Cozinha | 0,42 × 0,42 | `floor` | não | – |
| `water-bench` | Banco de água | Cozinha | 0,95 × 0,45 | `floor` | sim | – |
| `dish-rack` | Jirau de louça | Cozinha | 1,05 × 0,5 | `floor` | sim | – |
| `sacks-on-poles` | Sacos no estrado | Cozinha | 1,1 × 0,55 | `floor` | sim | – |
| `crate-shelf` | Prateleira de caixote | Cozinha | 0,95 × 0,28 | `hung` | sim | – |
| `gourds` | Cuias e cabaças | Cozinha | 0,9 × 0,26 | `hung` | sim | – |
| `mug-nails` | Canecas no prego | Cozinha | 0,8 × 0,16 | `hung` | sim | – |
| `sieves` | Peneiras | Cozinha | 1 × 0,12 | `hung` | sim | – |
| `bread-basket` | Cesto no gancho | Cozinha | 0,5 × 0,45 | `hung` | sim | – |
| `plank-bench` | Banco de tábua | Sala | 1,4 × 0,36 | `floor` | não | – |
| `hide-stool` | Mocho de couro | Sala | 0,45 × 0,45 | `floor` | não | Malhado, Marrom |
| `crate-table` | Mesinha de caixote | Sala | 0,55 × 0,45 | `floor` | sim | Lamparina, Flores do mato |
| `saddle` | Arreio no cavalete | Sala | 0,75 × 0,8 | `floor` | não | – |
| `hoes` | Ferramentas no canto | Sala | 0,75 × 0,35 | `floor` | sim | – |
| `rag-rug` | Tapete de retalho | Sala | 1,3 × 0,75 | `flat` | não | Misturado, Azulado, Avermelhado |
| `cob-toys` | Brinquedos de sabugo | Sala | 0,7 × 0,6 | `floor` | não | – |
| `lamp-shelf` | Lamparina de lata | Sala | 0,35 × 0,22 | `hung` | sim | – |
| `saint-print` | Santinho de papel | Sala | 0,45 × 0,12 | `hung` | sim | – |
| `almanac` | Folhinha | Sala | 0,4 × 0,1 | `hung` | sim | – |
| `pole-bed` | Cama de vara | Quarto | 1,25 × 1,95 | `floor` | sim | Colcha de retalho, Cobertor cinza, Colcha azul |
| `straw-bed` | Colchão de palha | Quarto | 0,95 × 1,8 | `floor` | não | Listrado, De saco |
| `hide-trunk` | Canastra de couro | Quarto | 0,85 × 0,5 | `floor` | sim | – |
| `wash-stool` | Bacia no mocho | Quarto | 0,5 × 0,5 | `floor` | não | – |
| `bundles` | Trouxas de roupa | Quarto | 0,85 × 0,55 | `floor` | sim | – |
| `nail-clothes` | Roupa no prego | Quarto | 1 × 0,2 | `hung` | sim | De trabalho, De missa, De criança |
| `clothes-pole` | Vara de roupa | Quarto | 1,3 × 0,25 | `hung` | sim | – |
| `sack-curtain` | Cortina de saco | Quarto | 1,1 × 0,16 | `hung` | sim | Crua, Bordada |

### Ateliê, por fora (7)

| `type` | Nome | Base (m) | `kind` | Variações | Observações |
| --- | --- | --- | --- | --- | --- |
| `atelier` | Ateliê | 7 × 6,6 | `yard` | Laranja e azul, Rosa e verde, Amarela e roxa | 2 lugares de gente |
| `yard-easel` | Cavalete no terreiro | 1,5 × 1,5 | `charm` | Sítio, Flores, Ipê, Passarinho, Rio | 1 lugar de gente |
| `potters-wheel` | Torno de barro | 1,7 × 1,5 | `charm` | – | move-se; 1 lugar de gente |
| `kiln` | Forno de barro cozido | 2,2 × 2,3 | `charm` | – | luz; fumaça; 1 lugar de gente |
| `statue` | Escultura | 1,1 × 1,1 | `charm` | Passarinho, Boi, Mãe e filho | – |
| `dyed-thread` | Tintura de linha | 2,8 × 1,8 | `charm` | – | 1 lugar de gente |
| `art-line` | Varal de arte | 3,4 × 0,7 | `charm` | Pinturas, Bordados, Desenhos, Panos em tiras | – |

### Ateliê, por dentro (18)

| `type` | Nome | Base (m) | `layer` | Encosta na parede | Variações |
| --- | --- | --- | --- | --- | --- |
| `strip-loom` | Tear de tiras | 0,75 × 1,6 | `floor` | não | Índigo, Colorido |
| `strip-cloths` | Panos da costa | 1,45 × 0,16 | `hung` | sim | Índigo e branco, Índigo e carmim, Muita cor |
| `guarani-baskets` | Cestos guarani | 0,95 × 0,7 | `floor` | não | Losangos, Linhas retas, Ziguezague |
| `bead-table` | Mesa de contas | 0,95 × 0,55 | `floor` | sim | – |
| `painted-pots` | Potes pintados | 0,95 × 0,5 | `floor` | sim | – |
| `easel` | Cavalete | 0,85 × 0,75 | `floor` | não | Ipê, Sítio, Flores, Passarinho, Rio, Tela em branco |
| `paint-table` | Mesa de tintas | 1,35 × 0,65 | `floor` | sim | – |
| `pigment-shelf` | Prateleira de pigmentos | 1,15 × 0,26 | `hung` | sim | – |
| `paintings` | Quadros da artista | 1,6 × 0,12 | `hung` | sim | Do sítio, De flores e bichos |
| `canvases` | Telas encostadas | 1,1 × 0,45 | `floor` | sim | – |
| `drawing-desk` | Mesa de desenho | 1,05 × 0,7 | `floor` | não | – |
| `drawings` | Desenhos na parede | 1,2 × 0,1 | `hung` | sim | – |
| `embroidery-stand` | Bastidor de pé | 0,7 × 0,55 | `floor` | não | Guirlanda, Ramo, Passarinho |
| `hoops` | Bordados na parede | 1,15 × 0,1 | `hung` | sim | – |
| `thread-cabinet` | Armário de linhas | 0,95 × 0,42 | `floor` | sim | – |
| `sculpture-stand` | Escultura no cavalete | 0,6 × 0,6 | `floor` | não | Passarinho, Boi, Mãe e filho |
| `clay-tub` | Tina de barro | 0,75 × 0,6 | `floor` | sim | – |
| `sculpture-shelf` | Estante de esculturas | 1,15 × 0,42 | `floor` | sim | – |

#### De onde vêm as referências do ateliê

O texto e as fontes estão em `source`, em cada peça, para o jogo poder contar a quem joga.

- **Varal de arte.** Pano da costa: pano de origem africana, tecido em tiras estreitas num tear de pedal e depois costurado tira com tira. O mais antigo era azul e branco, de índigo; há registro de 1852 com listras carmim. As cores vivas vieram depois, no Brasil. Fontes: <https://www.scielo.br/j/cpa/a/BWn36FWrSP6t5nL7z5TQL9w/?lang=pt>.
- **Cestos guarani.** Cestaria do povo Guarani Mbya, de taquara com cipó imbé, que é escuro. Os trançados se chamam ypará korá (losangos), ypará jaxá (linhas retas) e ypará ixy (ziguezague), e lembram a pele das cobras. Os cestos são obra dos Guarani, não da artista. Fontes: <https://licenciaturaindigena.ufsc.br/files/2015/04/Alexandrina-da-Silva.pdf>, <https://www.maxwell.vrac.puc-rio.br/7049/7049_5.PDF>, <https://econtents.bc.unicamp.br/inpec/index.php/proa/article/download/17826/12485/46673>.
- **Mesa de contas.** Duas contas de colar coloridas foram achadas no chão da senzala da Fazenda do Pinhal, em São Carlos, do século XIX. Em Salvador, crioulas usavam contas de coral, cornalina e azeviche. Aqui as cores são livres, sem imitar os fios de nenhum santo. Fontes: <https://jornal.usp.br/?p=1002808>, <https://www.scielo.br/j/cpa/a/BWn36FWrSP6t5nL7z5TQL9w/?lang=pt>.
- **Potes pintados.** Cerâmica paulista, criada por mulheres tupiniquins e feita no Vale do Ribeira até o século XX. O vermelho é de taguá e o branco, de tabatinga; os sulcos em pé no ombro do pote estão numa peça registrada. Fontes: <https://revistapesquisa.fapesp.br/no-rastro-da-ceramica-paulista/>, <https://periodicos.ufpel.edu.br/index.php/lepaarq/article/download/22874/14599>.

O que ficou de fora, de propósito:

- **Grafismos kaingang.** As marcas Kamé e Kairu dizem quem a pessoa é, e lideranças kaingang criticam o uso delas como
  enfeite: <https://www.brasildefato.com.br/2025/10/19/indigenas-criticam-apropriacao-cultural-em-adornos-gauchos/>.
- **Coisas de reza**, como o cachimbo guarani e os fios de contas de cada orixá.
- **Marcas de escarificação** que arqueólogos veem em potes feitos por africanos escravizados.

Os cestos guarani levam o nome do povo e não devem virar estampa de outra peça. Antes de lançar o jogo, vale mostrar
essas peças a pessoas guarani e a quem estuda o pano da costa. As pinturas, os bordados e as esculturas são inventados:
não copiam obra de ninguém.

## Como ligar no jogo

O pacote não importa nada de `apps/game`: recebe de lá quem desenha e os materiais.

1. **Dependência.** Em `apps/game/package.json`, `"@paiol/pecas-novas": "workspace:*"`, e depois `pnpm install`.
   O pacote usa `three`, na mesma versão do jogo.
2. **Regras** (`packages/sim`). Some os nomes de `NEW_PIECES` a `PieceType` e a `PIECES`, com o `kind`, o `width` e o
   `depth` das tabelas. O `sim` não deve importar este pacote, porque ele usa Three: copie os números.
   A variação escolhida (`style`, um número a partir de 0) precisa ser guardada em cada peça.
3. **Aparência** (`world/looks.ts`):

   ```ts
   import { buildNewPiece, newPieceKey, seasonOf, type Kit } from '@paiol/pecas-novas';

   const kit: Kit = {
     brush: (seed) => new Builder(createRng(seed)),
     sprout: (seed) => new Plant(seed),
     paint,
     leaves: plantMaterial(0.07),
     hanging: plantMaterial(0.12),
     flame: plantMaterial(0.3),
   };
   // em lookOf, com `seed` tirado do id da peça:
   const look = { season: seasonOf(type, month), style, seed };
   return { key: newPieceKey(type, look), build: () => buildNewPiece(type, kit, look) };
   ```

   `seed` só muda a forma do que está em Pomar e em Jardim, e há três formas de cada, para o cache não crescer.
4. **Meses.** `seasonOf` devolve `leaves`, `flowers`, `fruit` ou `bare`. O último é novo: a árvore sem folhas no
   inverno, que `treeLook`, de `packages/ano`, ainda não tem. Os meses de cada planta estão em `NEW_PIECES[type].year`.
   Se a fruta for colhida, copie os meses para `TREES`.
5. **Bananeira.** `banana` tem o mesmo nome da que já existe e foi feita para ficar no lugar dela. A nova tem mais pés,
   cacho e coração.
6. **Cercas e caminhos** (`world/yard.ts`). `buildNewLine(type, kit, linha, style)` recebe a mesma linha do meio que a
   cerca atual, com quantos pontos houver. Nas regras são `kind: 'area'` com `line: true`. As de `kind: 'path'` não
   devem barrar quem passa.
7. **Movimento** (`Property.update`). Para cada peça, todo quadro: `moveNewPiece(corpo, time + phase)`, em que `corpo` é
   o pai direto das malhas. As partes que se movem são achadas pelo nome, que sobrevive ao `clone()`.
8. **Gente, luz e fumaça** (`world/household.ts`). `spots` diz onde alguém trabalha ou descansa e com qual gesto;
   `lights` e `smoke` são pontos no espaço da peça.
9. **Móveis** (`packages/sim/src/home.ts` e `world/furniture.ts`). Some os nomes de `NEW_THINGS` a `ThingType` e a
   `THINGS`, com os números das tabelas. Em `furnish`, use `buildNewThing(type, kit, style)`. `MOST_THINGS` é 60 hoje e
   pode ficar pouco.
10. **Painel** (`build/words.ts`). Os nomes estão em `name` e os das variações, em `styles`. As abas sugeridas são os
    grupos das tabelas.

## O que combina

- A linha da cerca pintada, `picket`, com `garden-gate` da mesma cor; `stone-wall` com `roofed-gate`; `wattle` e
  `bamboo-fence` com `farm-gate` ou `stile`.
- `town-house` e `two-floor-house` têm as mesmas seis pinturas, para fazer uma rua.
- `bandstand`, `fountain`, `square-bench`, `street-lamp`, `planter` e `bunting` fazem a praça.
- `spinning-wheel`, `loom` e `folded-quilts` contam o caminho do algodão até a colcha.
- A paineira dá paina em agosto e setembro, com travesseiros no chão. Fica pronta para uma cadeia de travesseiros, que
  ainda não existe nas regras.

## Cuidados

- Os meses de flor e fruta são palpites de quem modelou, para o interior paulista. Falta conferir com quem planta.
- A acerola só se espalhou no Brasil no século XX. Entrou porque foi pedida.
- As casas e lojas da vila e o ateliê não têm interior. As peças de dentro do ateliê (`room: 'studio'`) vão em qualquer
  cômodo.
- `src/colors.ts` repete as cores de `apps/game/src/world/palette.ts`. Se mudarem lá, mude aqui.
- As peças de fora têm até 11 mil triângulos. As mais pesadas são a paineira com paina, o flamboyant e o ipê em flor e
  o canteiro redondo. Um bosque de ipês em flor pede uma versão mais leve para longe.
- Os móveis têm até 4 mil triângulos e uma malha cada.
