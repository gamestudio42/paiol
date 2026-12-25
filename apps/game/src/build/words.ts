import { NEW_LINES, NEW_PIECES, NEW_THINGS } from '@paiol/pecas-novas';
import type { FloorType, NewPieceType, NewThingType, PaintType, PieceType, Problem, ThingType } from '@paiol/sim';

type Named = { readonly name: string; readonly styles?: readonly string[]; readonly source?: { readonly text: string } };
const FROM_YARD: Readonly<Record<NewPieceType, Named>> = { ...NEW_PIECES, ...NEW_LINES };
const FROM_HOME: Readonly<Record<NewThingType, Named>> = NEW_THINGS;
const namesOf = <T extends string>(all: Readonly<Record<T, Named>>): Record<T, string> => Object.fromEntries(Object.entries<Named>(all).map(([type, { name }]) => [type, name])) as Record<T, string>;

export const NAMES: Record<PieceType, string> = {
  house: 'Casa',
  room: 'Quarto',
  porch: 'Varanda',
  'outdoor-kitchen': 'Cozinha',
  paiol: 'Paiol',
  coop: 'Galinheiro',
  well: 'Poço',
  oven: 'Forno',
  garden: 'Horta',
  bench: 'Banco',
  'mango-tree': 'Mangueira',
  clothesline: 'Varal',
  cart: 'Carro de boi',
  shed: 'Rancho',
  pigsty: 'Chiqueiro',
  pasture: 'Pasto',
  dovecote: 'Pombal',
  field: 'Roça',
  'orange-tree': 'Laranjeira',
  flowers: 'Flores',
  fence: 'Cerca',
  bonfire: 'Fogueira',
  chapel: 'Capelinha',
  privy: 'Casinha',
  smokehouse: 'Defumador',
  'jerky-rack': 'Varal de carne',
  monjolo: 'Monjolo',
  'sweet-kitchen': 'Casa do tacho',
  dairy: 'Queijaria',
  'coffee-yard': 'Café',
  carpentry: 'Carpintaria',
  'big-tree': 'Figueira',
  spout: 'Bica',
  pottery: 'Olaria',
  store: 'Venda',
  smithy: 'Ferraria',
  butchery: 'Açougue',
  tannery: 'Curtume',
  'shoe-shop': 'Sapataria',
  'lean-to': 'Telheiro',
  'village-chapel': 'Capela',
  church: 'Igreja',
  'wayside-cross': 'Cruzeiro',
  nativity: 'Presépio',
  'food-stall': 'Comidas',
  'sweet-stall': 'Doces',
  'drink-stall': 'Quentão',
  auction: 'Leilão',
  'music-stage': 'Tablado',
  'feast-mast': 'Mastro',
  'feast-bonfire': 'Fogueira alta',
  ...namesOf(FROM_YARD),
};

/** Names of the variations of a piece or of a thing. Empty when there is only one. */
export const stylesOf = (type: PieceType | ThingType): readonly string[] =>
  (({ ...FROM_YARD, ...FROM_HOME }) as Partial<Record<string, Named>>)[type]?.styles ?? [];

/** Where a design comes from, for what was learnt from a people. */
export const originOf = (type: string): string => (FROM_HOME as Partial<Record<string, Named>>)[type]?.source?.text ?? '';

const PROBLEMS: Record<Problem['code'], string> = {
  'needs-wall': 'Encoste em uma parede',
  'needs-ground': 'Esta peça fica solta no terreiro',
  'blocks-door': 'A porta precisa ficar livre',
  'off-wall': 'Não cabe nesta parede',
  blocked: 'Já tem algo aqui',
  outside: 'Só no terreiro, no largo ou em uma clareira aberta',
  'bad-outline': 'Desenhe um contorno maior, sem cruzar as linhas',
  'bad-size': 'Não dá para passar deste tamanho',
  'no-other-wall': 'Não cabe em outra parede',
  permanent: 'A casa fica, porque tem gente morando',
  'own-wall': 'Não dá para encostar nela mesma',
  unknown: 'Não deu certo aqui',
};

export const THING_NAMES: Record<ThingType, string> = {
  stove: 'Fogão', worktable: 'Bancada', cupboard: 'Guarda-louça', lard: 'Banha', jar: 'Talha', pans: 'Tachos', sausages: 'Embutidos',
  table: 'Mesa', chair: 'Cadeira', rocker: 'Balanço', hammock: 'Rede', oratory: 'Oratório', sewing: 'Costura', mat: 'Tapete',
  bed: 'Cama larga', cot: 'Cama', cradle: 'Berço', chest: 'Baú', washstand: 'Bacia',
  ...namesOf(FROM_HOME),
};

export const FLOOR_NAMES: Record<FloorType, string> = {
  earth: 'Terra batida', brick: 'Tijolo', plank: 'Tábua larga', tile: 'Ladrilho', cement: 'Cimento', 'red-cement': 'Vermelhão',
};

export const PAINT_NAMES: Record<PaintType, string> = {
  lime: 'Cal', cream: 'Creme', rose: 'Rosa', sky: 'Céu', mint: 'Menta', ochre: 'Ocre', blue: 'Azul', green: 'Verde', red: 'Barro', brown: 'Madeira', yellow: 'Amarelo', violet: 'Violeta',
};

/** A stretch of a shelf, under its own title. */
export interface Row<T> { readonly title: string; readonly items: readonly T[] }
export interface Shelf<T> { readonly name: string; readonly rows: readonly Row<T>[] }

/** Inside, what any house has and what comes when life gets better. */
export const THING_SHELVES: readonly Shelf<ThingType>[] = [
  { name: 'Cozinha', rows: [
    { title: 'Simples', items: ['stove', 'worktable', 'pans', 'sausages', 'lard', 'jar', 'cupboard', 'ground-fire', 'plank-table', 'stump', 'water-bench', 'dish-rack', 'sacks-on-poles', 'crate-shelf', 'gourds', 'mug-nails', 'sieves', 'bread-basket'] },
    { title: 'Arrumada', items: ['coffee-corner', 'wall-shelf', 'braids', 'dry-herbs', 'dough-trough', 'churn', 'pantry-bin', 'wood-box', 'stool', 'small-table', 'broom-corner', 'laundry-basket'] },
  ] },
  { name: 'Sala', rows: [
    { title: 'Simples', items: ['table', 'chair', 'rocker', 'hammock', 'oratory', 'sewing', 'mat', 'plank-bench', 'hide-stool', 'crate-table', 'saddle', 'hoes', 'rag-rug', 'cob-toys', 'lamp-shelf', 'saint-print', 'almanac'] },
    { title: 'Arrumada', items: ['settee', 'armchair', 'long-bench', 'side-table', 'wall-clock', 'portraits', 'saint-picture', 'viola', 'hat-rack', 'bookcase', 'writing-desk', 'loom', 'spinning-wheel', 'crochet-rug', 'hide', 'plant-stand', 'toy-horse'] },
  ] },
  { name: 'Quarto', rows: [
    { title: 'Simples', items: ['bed', 'cot', 'cradle', 'chest', 'washstand', 'pole-bed', 'straw-bed', 'hide-trunk', 'wash-stool', 'bundles', 'nail-clothes', 'clothes-pole', 'sack-curtain'] },
    { title: 'Arrumada', items: ['canopy-bed', 'iron-bed', 'wardrobe', 'dresser', 'nightstand', 'bath-tub', 'screen', 'wall-mirror', 'curtain', 'suitcases', 'folded-quilts'] },
  ] },
  { name: 'Ateliê', rows: [
    { title: 'Pintura', items: ['easel', 'paint-table', 'pigment-shelf', 'canvases', 'paintings', 'drawing-desk', 'drawings'] },
    { title: 'Linha e pano', items: ['embroidery-stand', 'hoops', 'thread-cabinet', 'strip-loom', 'strip-cloths'] },
    { title: 'Barro, contas e cestos', items: ['sculpture-stand', 'clay-tub', 'sculpture-shelf', 'painted-pots', 'bead-table', 'guarani-baskets'] },
  ] },
];
/** The pieces by what they are for, as the panel shows them. */
export const SHELVES: readonly Shelf<PieceType>[] = [
  { name: 'Casa', rows: [
    { title: 'Da casa', items: ['room', 'porch', 'outdoor-kitchen', 'paiol', 'shed', 'well', 'oven'] },
  ] },
  { name: 'Bichos', rows: [
    { title: 'Criação', items: ['coop', 'pigsty', 'pasture', 'dovecote'] },
    { title: 'Para os bichos', items: ['trough', 'salt-lick', 'beehives', 'nests', 'doghouse'] },
  ] },
  { name: 'Plantio', rows: [
    { title: 'Roça e horta', items: ['field', 'garden', 'chayote-vine', 'pumpkin-vine', 'herb-bed', 'coffee-row', 'pineapple', 'nursery', 'scarecrow', 'compost'] },
    { title: 'Pomar', items: ['mango-tree', 'orange-tree', 'banana', 'papaya', 'jabuticaba', 'guava', 'lemon', 'tangerine', 'acerola', 'mulberry', 'pitanga', 'cashew', 'avocado', 'pomegranate', 'fig', 'peach', 'persimmon', 'jackfruit', 'grapevine', 'passionfruit'] },
    { title: 'Jardim', items: ['flowers', 'ipe', 'glory-tree', 'silk-floss', 'flamboyant', 'palm', 'bamboo', 'roses', 'hydrangea', 'bougainvillea', 'sunflowers', 'tall-flowers', 'flower-ring', 'sword-plants', 'flower-tins', 'wheel-planter', 'fern'] },
  ] },
  { name: 'Comida', rows: [
    { title: 'Fazer', items: ['smokehouse', 'jerky-rack', 'monjolo', 'sweet-kitchen', 'dairy', 'coffee-yard', 'cane-mill'] },
    { title: 'Guardar', items: ['harvest', 'pumpkins', 'sacks', 'barrels', 'jars', 'jar-table', 'drying-mat', 'bread-table'] },
  ] },
  { name: 'Ofícios', rows: [
    { title: 'Oficinas', items: ['store', 'carpentry', 'pottery', 'smithy', 'butchery', 'tannery', 'shoe-shop', 'lean-to'] },
  ] },
  { name: 'Terreiro', rows: [
    { title: 'Trabalho', items: ['clothesline', 'cart', 'privy', 'mortar', 'woodpile', 'chopping-block', 'grindstone', 'wash-trough', 'rain-barrel', 'haystack', 'wheelbarrow', 'tool-rack', 'hitching-post'] },
    { title: 'Prosa e brincadeira', items: ['bench', 'bonfire', 'swing', 'seesaw', 'yard-table', 'yard-hammock', 'stumps', 'kiosk'] },
    { title: 'Enfeites', items: ['chapel', 'pond', 'footbridge', 'yard-lamp', 'cart-wheel'] },
    { title: 'Arte', items: ['atelier', 'yard-easel', 'potters-wheel', 'kiln', 'statue', 'dyed-thread', 'art-line'] },
    { title: 'Cercas e caminhos', items: ['fence', 'wattle', 'picket', 'stone-wall', 'bamboo-fence', 'hedge', 'stepping-stones', 'brick-path', 'farm-gate', 'garden-gate', 'roofed-gate', 'stile'] },
  ] },
  { name: 'Largo', rows: [
    { title: 'Fé', items: ['church', 'village-chapel', 'wayside-cross', 'nativity'] },
    { title: 'Casas e lojas', items: ['town-house', 'two-floor-house', 'bakery', 'apothecary', 'haberdashery', 'inn'] },
    { title: 'Escola e crianças', items: ['school', 'library', 'ball-field', 'playground'] },
    { title: 'Praça', items: ['big-tree', 'spout', 'bandstand', 'fountain', 'street-lamp', 'square-bench', 'market-stall', 'notice-board', 'hand-pump', 'planter', 'town-clock', 'buggy', 'milk-cart'] },
  ] },
  { name: 'Festa', rows: [
    { title: 'Quermesse', items: ['food-stall', 'sweet-stall', 'drink-stall', 'auction', 'music-stage', 'feast-mast', 'feast-bonfire', 'bunting'] },
  ] },
];

export const explain = (problem: Problem): string => PROBLEMS[problem.code];
