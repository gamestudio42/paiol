import { CHURCH_PARTS, clearingsFor, suitsTown, coinsAfter, CRAFTS, CROPS, dateOf, GARDEN_PLANTS, gardenLook, pickedStock, pickingMonths, plantsOf, SECONDS_PER_MONTH, dealsOf, DIAMOND, feastMonth, hasSaint, isLent, ideaOf, idleReason, isMan, isShod, LEATHER, leatherIdle, monthOf, NEWCOMERS, parishOf, partNow, PATRONS, raisedOf, seasonOf, stockOf, traderMonths, TRADER, TRADES, weatherOf } from '@paiol/ano';
import type { Barter, ChurchPart, Crop, Farm, Field, Food, GardenPlant, GemChoice, Good, Jar, MadeFood, Month, Patron, Picked, Plan, Seller, Standing, Turn, Ware, WishId, Year, YearEvent } from '@paiol/ano';
import { CLEARINGS } from '../world/clearings';
import { NAMES } from '../build/words';
import { aboutOf, coupleOf, TRADE_NAMES, tradeOf } from '../year/newcomers';
import { SPEEDS } from '../year/almanac';
import type { Hour, SkyChoice, Speed } from '../year/almanac';
import { panel } from './panels';
import { almostOpen } from './unlocks';
import type { Panels } from './panels';

const MONTHS: Record<Month, string> = { 1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril', 5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto', 9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro' };
const SPEED_NAMES: Record<Speed, [string, string]> = { 0: ['❚❚', 'Parar o tempo'], 1: ['▶', 'Tempo normal'], 4: ['▶▶', 'Tempo rápido'] };
const HOUR_NAMES: Record<Hour, string> = { month: 'Do mês', dawn: 'Amanhecer', day: 'Dia', dusk: 'Entardecer', night: 'Noite' };
const SKY_NAMES: Record<SkyChoice, string> = { month: 'Do mês', clear: 'Limpo', cloudy: 'Nublado', rain: 'Chuva' };
const FOODS: Record<Food, string> = { corn: 'Milho', beans: 'Feijão', peanut: 'Amendoim', cane: 'Cana', pumpkin: 'Abóbora', cassava: 'Mandioca', greens: 'Verdura', chayote: 'Chuchu', mango: 'Manga', orange: 'Laranja', banana: 'Banana', guava: 'Goiaba', fig: 'Figo', pepper: 'Pimenta', milk: 'Leite', eggs: 'Ovos', flour: 'Farinha', sausage: 'Linguiça e toucinho', jerky: 'Carne de sol', cheese: 'Queijo', sweets: 'Doces', coffee: 'Café', meat: 'Carne fresca', butter: 'Manteiga', cocada: 'Cocada', preserves: 'Conservas', pamonha: 'Pamonha', bread: 'Pão e broa', cake: 'Bolo de fubá', pie: 'Torta de fruta', rice: 'Arroz em casca', 'white-rice': 'Arroz', 'rice-pudding': 'Arroz-doce', fish: 'Lambari frito' };
/** The first batch, in the words of whoever made it. */
export const GREENS: Record<GardenPlant, string> = { lettuce: 'Alface', kale: 'Couve', carrot: 'Cenoura', tomato: 'Tomate', eggplant: 'Berinjela', 'cherry-tomato': 'Tomate cereja', oregano: 'Orégano', coriander: 'Coentro', chili: 'Dedo-de-moça', 'goat-pepper': 'Pimenta-de-cheiro' };
/** The stitched pictures of `foods.webp`, seven to a row. */
const PICTURED: readonly (Food | Good | 'coins' | 'shoes' | GardenPlant | 'cumari' | 'diamond')[] = ['corn', 'beans', 'peanut', 'cane', 'pumpkin', 'cassava', 'greens', 'chayote', 'mango', 'orange', 'banana', 'milk', 'eggs', 'flour', 'sausage', 'jerky', 'cheese', 'sweets', 'coffee', 'meat', 'coins', 'salt', 'leather', 'shoes', 'iron', 'cloth', 'lamp', 'lettuce', 'kale', 'carrot', 'tomato', 'eggplant', 'cherry-tomato', 'oregano', 'coriander', 'butter', 'guava', 'fig', 'pepper', 'cocada', 'preserves', 'coconut', 'chili', 'goat-pepper', 'cumari', 'pamonha', 'bread', 'cake', 'pie', 'rice', 'white-rice', 'rice-pudding', 'diamond', 'fish'];
function pictureOf(thing: (typeof PICTURED)[number]): HTMLElement {
  const picture = Object.assign(document.createElement('i'), { className: 'th' });
  const at = PICTURED.indexOf(thing);
  picture.style.setProperty('--at', String(at % 7));
  picture.style.setProperty('--row', String(Math.floor(at / 7)));
  return picture;
}
/** A thing kept at home: its picture, how much there is and its name. */
function keptThing(thing: (typeof PICTURED)[number], name: string, amount: string): HTMLElement {
  const tile = document.createElement('div');
  tile.append(pictureOf(thing), Object.assign(document.createElement('dt'), { textContent: name }), Object.assign(document.createElement('dd'), { textContent: amount }));
  return tile;
}
const FIRSTS: Record<MadeFood, string> = { flour: 'A primeira farinha do monjolo', sausage: 'A primeira linguiça no fumeiro', jerky: 'A primeira carne de sol', cheese: 'O primeiro queijo', sweets: 'O primeiro tacho de doce', coffee: 'O primeiro café torrado aqui', meat: 'Carne fresca no balcão do açougue', butter: 'A primeira manteiga batida em casa', cocada: 'A primeira cocada', preserves: 'A primeira conserva', pamonha: 'A primeira pamonha saiu do tacho', bread: 'O primeiro pão saiu do forno', cake: 'O primeiro bolo de fubá', pie: 'A primeira torta de fruta', 'white-rice': 'O primeiro arroz sem casca, pronto para a panela', 'rice-pudding': 'O primeiro arroz-doce, com canela, para a festa', fish: 'O primeiro lambari frito, pescado no rio' };
/** What is inside a jar on the shelf. */
const JARS: Record<Jar, string> = { pumpkin: 'doce de abóbora', fig: 'doce de figo', guava: 'goiabada', orange: 'doce de laranja', banana: 'bananada', mango: 'doce de manga', peanut: 'pé de moleque', cane: 'melado', pepper: 'pimenta curtida', chayote: 'chuchu em conserva', greens: 'legumes em conserva' };
export const TURNS: Record<Turn, string> = { corn: 'Milho', beans: 'Feijão', peanut: 'Amendoim', cane: 'Cana roxa', pumpkin: 'Abóbora', cassava: 'Mandioca', rice: 'Arroz', rest: 'Descanso' };
const WISHES: Partial<Record<WishId, string>> = {
  garden: 'Uma horta perto de casa', coop: 'Galinhas no terreiro', field: 'Uma roça para plantar', porch: 'Uma varanda para o fim da tarde', paiol: 'Um paiol para guardar o milho', bonfire: 'Uma fogueira para São João',
  'shady-bench': 'Um banco na sombra da mangueira', 'mango-tree': 'Um pé de manga', 'orange-tree': 'Um pé de laranja', banana: 'Umas bananeiras', pigsty: 'Um chiqueiro', pasture: 'Um pasto com vaca', dovecote: 'Um pombal', shed: 'Um rancho para as ferramentas',
  well: 'Um poço', oven: 'Um forno de barro', clothesline: 'Um varal', flowers: 'Flores no terreiro', chapel: 'Uma capelinha', church: 'Uma igreja no largo', smokehouse: 'Um defumador para a linguiça', 'jerky-rack': 'Um varal de carne de sol', monjolo: 'Um monjolo para a farinha', 'sweet-kitchen': 'Uma casa do tacho', dairy: 'Uma queijaria', 'coffee-yard': 'Um terreiro de café', bakery: 'Uma padaria', carpentry: 'Uma carpintaria', pottery: 'Uma olaria', store: 'Uma venda no largo', smithy: 'Uma ferraria', butchery: 'Um açougue', tannery: 'Um curtume', 'shoe-shop': 'Uma sapataria', room: 'Um quarto a mais', 'outdoor-kitchen': 'Uma cozinha maior', 'tile-roof': 'Telha no lugar da palha', 'full-paiol': 'Ver o paiol cheio', 'plentiful-table': 'Uma mesa farta',
  school: 'Uma escola para as crianças', playground: 'Um parquinho para as crianças', haberdashery: 'Uma loja de panos e aviamentos', 'notice-board': 'Um quadro de avisos no largo', 'street-lamp': 'Um lampião na porta', 'square-bench': 'Um banco na frente de casa', planter: 'Uma floreira', 'hand-pump': 'Uma bomba de água',
  'milk-cart': 'Uma carrocinha de leite', buggy: 'Uma charrete', 'hitching-post': 'Um lugar para amarrar os cavalos', privy: 'Uma casinha no fundo', cart: 'Um carro de boi', woodpile: 'Uma pilha de lenha', kiln: 'Um forno de queimar barro', trough: 'Um cocho para a criação', 'salt-lick': 'Um cocho de sal', barrels: 'Uns barris',
  'herb-bed': 'Um canteiro de ervas', guava: 'Um pé de goiaba', 'jar-table': 'Uma mesa para os potes de doce', grindstone: 'Uma pedra de amolar', 'tool-rack': 'Um lugar para as ferramentas', wheelbarrow: 'Um carrinho de mão', 'chopping-block': 'Um cepo', 'wash-trough': 'Um tanque', 'rain-barrel': 'Um barril para a água da chuva',
  'coffee-row': 'Uns pés de café', 'drying-mat': 'Uma esteira para secar ao sol', mortar: 'Um pilão', 'yard-table': 'Uma mesa no quintal', sacks: 'Uns sacos para guardar', 'bread-table': 'Uma mesa para o pão', roses: 'Umas roseiras', 'flower-tins': 'Umas latinhas de flor', doghouse: 'Uma casinha de cachorro',
};
/** For the middle of a sentence. The saints keep their capitals. */
export const inText = (words: string): string => words.charAt(0).toLowerCase() + words.slice(1);
/** Instead of an empty list. */
export function nextIdea(year: Year, farm: Farm): string {
  const idea = ideaOf(year, farm);
  return idea ? `Estão contentes assim. Uma ideia para agora: ${inText(wishName(idea))}` : 'Estão contentes assim. Que tal mobiliar a casa? Dois cliques nela para entrar';
}
export const wishName = (wish: WishId): string => WISHES[wish] ?? (NAMES as Record<string, string>)[wish] ?? wish;

/** How a neighbour is doing, after its trade. No bar and no points. */
const STANDINGS: Record<Standing, string> = { new: '', settled: ', casa arrumada', thriving: ', vida próspera' };

/** What comes from outside, and what it is good for. */
const GOODS: Record<Good, readonly [string, string]> = {
  iron: ['Tachos e ganchos de ferro', 'Queijo, doce e carne rendem mais'],
  cloth: ['Pano estampado', 'Cortina nova na janela'],
  lamp: ['Lampião', 'Uma luz na porta de casa'],
  salt: ['Saco de sal', `Queijo e carne duram o dobro, ${TRADER.saltLasts} meses`],
  leather: ['Couro', `Dá para uns ${LEATHER.bale} pares de sapato`],
  shoes: ['Cinco pares de sapato', 'Calçam uma família inteira'],
  coconut: ['Saco de coco', 'Dá para umas boas cocadas'],
};
/** Each part of the church: its name, what they are doing, and the news when it is ready. */
const PARTS: Record<ChurchPart, readonly [string, string, string]> = {
  walls: ['Paredes', 'levantando as paredes', 'As paredes da igreja estão de pé'],
  roof: ['Telhado e altar', 'fazendo o telhado', 'A igreja tem telhado e altar: já dá para rezar missa'],
  towers: ['Torres', 'erguendo as torres', 'As torres da igreja estão prontas'],
  bells: ['Sinos', 'subindo os sinos', 'Os sinos subiram: escute no amanhecer'],
  floor: ['Piso e escadaria', 'assentando o piso', 'A igreja ganhou piso e escadaria'],
  paint: ['Pintura', 'pintando', 'A igreja está pronta e pintada'],
};
/** The month and the year, counted in months since the start. */
export const dateName = (months: number): string => `${MONTHS[monthOf(months)].toLowerCase()}, ano ${dateOf({ months, days: 0, seconds: 0 }).year}`;
const SAINTS: Record<Patron, string> = { sebastian: 'São Sebastião', anthony: 'Santo Antônio', anne: 'Sant’Ana', roch: 'São Roque', conception: 'Nossa Senhora da Conceição' };
const coinsOf = (n: number): string => `${n} ${n === 1 ? 'moeda' : 'moedas'}`;
/** What they say in the store about the month that comes. */
const RUMOURS: Record<Month, string> = {
  1: 'vem Dia de Reis e depois o feijão', 2: 'o milho está verde, e é tempo de pamonha', 3: 'o milho vai estar no ponto', 4: 'o tropeiro passa por aqui', 5: 'esfria, e é tempo de porco e de café', 6: 'tem fogueira de São João', 7: 'é tempo de lenha e de linguiça', 8: 'o tropeiro volta, e é tempo de queijo', 9: 'a laranjeira floresce', 10: 'a chuva volta, e é hora de plantar', 11: 'o tropeiro chega antes das águas grandes', 12: 'a folia sai cantando',
};
export function rumourOf(year: Year, farm: Farm): string {
  const next = ((monthOf(year.months) % 12) + 1) as Month;
  const { patron } = year.church;
  if (patron && feastMonth(year, farm) === next) return `Na venda dizem: em ${MONTHS[next].toLowerCase()} tem quermesse de ${SAINTS[patron]}`;
  return `Na venda dizem: em ${MONTHS[next].toLowerCase()} ${RUMOURS[next]}`;
}
/** The pictures of the hoop, from left to right and from top to bottom. */
const LIGHTS: readonly Exclude<Hour, 'month'>[] = ['dawn', 'day', 'dusk', 'night'];
const HOOP_SKIES: readonly Exclude<SkyChoice, 'month'>[] = ['clear', 'cloudy', 'rain'];
type LightChoice = { readonly hour: Hour; readonly sky: SkyChoice };
const plural = (n: number): string => `${Math.round(n).toLocaleString('pt-BR')} ${Math.round(n) === 1 ? 'porção' : 'porções'}`;

const endOf = (crop: Crop): string => (crop === 'corn' || crop === 'beans' || crop === 'peanut' || crop === 'rice' ? 'o' : 'a');

const MASS = 'Hoje tem missa';
/** News for the player, in words. Null for what already shows on the ground. */
export function newsOf(event: YearEvent): string | null {
  switch (event.kind) {
    case 'month': return event.table === 'plenty' ? 'A mesa do mês foi farta' : '';
    case 'sown': return `${TURNS[event.crop]} plantad${endOf(event.crop)}`;
    case 'ripe': return `${TURNS[event.crop]} no ponto de colher`;
    case 'harvested': return `${TURNS[event.crop]} colhid${endOf(event.crop)}: ${plural(event.amount)}`;
    case 'first-made': return FIRSTS[event.food];
    case 'first-jar': return `Potinho novo na prateleira: ${JARS[event.jar]}`;
    case 'pig-day': return 'Dia do porco: todo mundo ajuda';
    case 'paiol-full': return 'O paiol está cheio';
    case 'wish': return null;
    case 'granted': return `${event.family ? `A família ${event.family}` : 'A família'} gostou: ${inText(wishName(event.wish))}`;
    // Said over the button to build.
    case 'unlocked': return null;
    case 'feast': return { mass: MASS, folia: 'A folia de Reis chegou cantando', reis: 'Janta de Reis', 'sao-joao': 'Noite de São João', quermesse: 'Quermesse no largo', wedding: null }[event.feast];
    case 'portrait': return null;
    case 'trader': return 'O tropeiro chegou ao largo';
    case 'neighbours': return 'Uma família ouviu falar bem daqui';
    case 'offer': return '';
    case 'born': return `Nasceu ${event.person.name ?? 'um bebê'}, da família ${event.family}${event.midwife ? `, pelas mãos ${event.midwife.name ? `de ${event.midwife.name}` : 'da avó'}` : ''}`;
    case 'called': return `${event.midwife.name ? `${event.midwife.name}, a parteira,` : 'A avó'} foi para a casa da família ${event.family}: vem bebê aí`;
    case 'engaged': return `${coupleOf(event.wedding)} vão se casar em ${MONTHS[monthOf(event.wedding.at)].toLowerCase()}`;
    case 'wedding': return `Hoje tem casamento: ${coupleOf(event.wedding)}`;
    case 'own-house': return `${coupleOf(event.wedding)} queriam uma casa só deles`;
    case 'arrived': return event.couple ? `${coupleOf(event.couple)} estrearam a casa nova` : `A família ${event.family} chegou`;
    case 'step': {
      const who = event.family ? `A família ${event.family}` : 'A família';
      return event.standing === 'thriving' ? `${who} prosperou: tem roupa de festa e visita em casa` : `${who} se arrumou: a casa ganhou flor na janela`;
    }
    case 'fitting': return `A família ${event.family} foi junta à sapataria`;
    case 'shod': return `A família ${event.family} estreou o primeiro par de sapatos`;
    case 'founded': return 'O chão da igreja está marcado';
    case 'raised': return PARTS[event.part][2];
    case 'church-day': return 'Mutirão na igreja';
    case 'pamonhada': return 'Pamonhada: os vizinhos se juntaram para descascar e ralar milho verde';
    case 'diamond': return `${event.person.name ?? 'Uma criança'}, da família ${event.family}, achou um diamante no rio`;
    // The quilt tells it by itself.
    case 'patch': return null;
    case 'mutirao': return 'Mutirão: os vizinhos vieram ajudar na colheita';
  }
}

/** Why a building where food is made is quiet now, in one line. Null while it works. */
function quietOf(type: string, year: Year, farm: Farm): string | null {
  const craft = CRAFTS[type];
  switch (idleReason(year, farm, type)) {
    case 'needs-piece': return craft?.needs?.length === 2 ? 'falta um pasto ou um chiqueiro' : craft?.needs?.[0] === 'pigsty' ? 'falta um chiqueiro' : 'falta um pasto com vaca';
    case 'needs-food': return type === 'monjolo' ? 'falta milho sobrando' : type === 'dairy' ? 'falta leite' : type === 'bakery' ? 'falta farinha' : 'falta fruta sobrando';
    case 'off-season': return craft?.months ? `trabalha em ${list(craft.months)}` : null;
    case 'shelf-full': return 'prateleira cheia';
    case null: return 'trabalhando';
  }
}

/** How the leather and the shoes are going. */
function leatherOf(type: string, year: Year, farm: Farm): string {
  if (!year.families.some((f) => f.house && TRADES[f.trade] === type)) return 'falta quem saiba o ofício';
  switch (leatherIdle(year, farm, type)) {
    case 'needs-hides': return 'falta um pasto ou um chiqueiro';
    case 'needs-leather': return 'consertando, à espera de couro';
    case 'shelf-full': return 'prateleira cheia';
    case null: return 'trabalhando';
  }
}

const STAGES: Record<Field['stage'], string> = {
  idle: 'esperando a época de plantar', manure: 'recebendo adubo', dig: 'terra sendo preparada', dug: 'terra pronta', sow: 'plantando', growing: 'crescendo', waiting: 'no ponto, sai aos poucos', harvest: 'colhendo',
};
const list = (months: readonly Month[]): string => {
  const short = months.map((m) => MONTHS[m].slice(0, 3).toLowerCase());
  return short.length > 1 ? `${short.slice(0, -1).join(', ')} e ${short.at(-1)}` : short.join('');
};

const FARM_YEAR: readonly Month[] = [10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export interface CalendarActions {
  setSpeed(speed: Speed): void;
  chooseLight(view: { hour?: Hour; sky?: SkyChoice }): void;
  plan(field: string, plan: Plan): void;
  /** Chooses what a garden grows. */
  sow(garden: string, plants: readonly GardenPlant[]): void;
  /** Says yes to a family. */
  welcome(name: string): void;
  /** Picks up the house of the family that is waiting. */
  placeHouse(): void;
  /** Closes a deal with the muleteer or in the store. */
  trade(barter: Barter): void;
  lookAtSeller(seller: Seller): void;
  /** Shows where the diamond was found, and does with it what the village decided. */
  lookAtStream(): void;
  settleGem(choice: GemChoice): void;
  /** Chooses the patron saint. */
  christen(patron: Patron): void;
  lookAtChurch(): void;
  /** Opens a clearing in the woods. */
  openClearing(id: string): void;
  /** Who lives on a clearing or in the largo, and whether one more house fits there. */
  groundOf(id: string): { who: readonly string[]; room: boolean };
  lookAtGround(id: string): void;
  /** Something new waits for the player. */
  notice(): void;
}

export interface CalendarCard {
  show(year: Year, farm: Farm, state: { speed: Speed; hour: Hour; sky: SkyChoice }): void;
  tell(text: string): void;
  /** Clearings that are already open, by id. */
  showClearings(open: readonly string[]): void;
  /** The field whose plan the panel shows; null closes it. */
  showField(id: string | null): void;
  /** The garden that the panel is about; null closes it. */
  showGarden(id: string | null): void;
  /** Opens the counter of the store, if someone keeps it. */
  showStore(): void;
  /** Opens the card of the church. */
  showChurch(): void;
}

const choices = (attribute: string, names: Record<string, string>): string => Object.entries(names).map(([id, name]) => `<button class="choice" data-${attribute}="${id}" aria-pressed="false">${name}</button>`).join('');

/** The light of the picture, for the settings. */
export const LIGHT = `<h4>Hora</h4><div class="choices">${choices('hour', HOUR_NAMES)}</div><h4>Céu</h4><div class="choices">${choices('sky', SKY_NAMES)}</div>`;

/** The month, the light, what the family would like and what there is to eat. */
export function createCalendar(root: HTMLElement, panels: Panels, actions: CalendarActions): CalendarCard {
  const row = (id: string, title: string, text: string): string => `<div class="li" id="${id}" hidden><span><strong id="${id}-title">${title}</strong><small id="${id}-text">${text}</small></span><button class="pi lt" id="${id}-go">Ver</button></div>`;
  root.insertAdjacentHTML('beforeend', `
    <div class="corner"><button class="hd almanac" data-opens="month" aria-expanded="false" title="Ver o calendário"><i class="hoop" id="hoop" role="img"></i><span><b id="month"></b><span id="season"></span></span><span class="day"><small>dia</small><b id="day"></b></span></button>
      <button class="hd leaf" id="woods" data-opens="woods" aria-expanded="false" hidden>A mata pode abrir</button><button class="hd" id="news-pill" data-opens="news" aria-expanded="false" hidden><i class="bo"></i><span id="news" role="status"></span></button></div>
    ${panel('month', 'k-mes', 'O ano na roça', `
      <div class="year12">${FARM_YEAR.map((m) => `<button class="mo ${seasonOf(m)}" data-about="${m}" aria-pressed="false" aria-label="${MONTHS[m]}"><i style="--at:${m - 1}"></i>${MONTHS[m].slice(0, 3)}</button>`).join('')}</div>
      <p class="about"><b id="about-name"></b> <span id="about-text"></span></p>
      <div class="hours" aria-hidden="true"><i id="hour"></i></div>
      <div class="sp" role="group" aria-label="Tempo">${SPEEDS.map((s) => `<button data-speed="${s}" aria-label="${SPEED_NAMES[s][1]}" title="${SPEED_NAMES[s][1]}">${SPEED_NAMES[s][0]}</button>`).join('')}</div>`)}
    ${panel('news', 'k-ped', 'Notícias', `
      ${row('gem', 'Acharam um diamante', 'Estava no cascalho do rio')}${row('guests', '', '')}${row('trader', 'O tropeiro chegou', 'Fica no largo até o fim da tarde')}${row('store', 'A venda está aberta', 'Ver o que tem no balcão')}${row('church', '', '')}
      <ul id="told"></ul>`, ' id="news-title"')}
    ${panel('woods', 'k-des wide', 'Clareiras na mata', `<div class="map" role="img" aria-label="Mapa costurado da vila e das clareiras">${CLEARINGS.map((c) => `<i class="open ${c.id}" data-open="${c.id}" hidden></i>`).join('')}${[...CLEARINGS.map((c) => c.id), 'largo'].map((id) => `<button class="pk ${id}" data-ground="${id}" aria-pressed="false"></button>`).join('')}</div>
      <div class="lin tall"><span><b id="ground-name"></b><br><span id="ground-text"></span></span><button class="pi" id="ground-go"></button></div>`)}
    ${panel('wishes', 'k-ped', 'A família queria', '<ul id="wishes"></ul><div id="almost-box"><h3>Quase liberando</h3><div id="almost"></div></div>')}
    ${panel('stock', 'k-des', 'Despensa', '<dl class="kept" id="stock-list"></dl><div id="garden-box"><h3>Da horta e do mato</h3><dl class="kept" id="picked"></dl></div><p class="soft" id="stock-unit"></p><div id="kept-box"><h3>No baú da vila</h3><dl class="kept" id="kept"></dl></div><div id="crafts-box"><h3>Quem está produzindo</h3><dl id="crafts"></dl></div>')}
    ${panel('gem', 'k-ped', 'O diamante', '<p>Pequeno e claro como água. O que a vila faz com ele?</p><div id="gem-list"></div>')}
    ${panel('village', 'k-viz', 'Vizinhos', '<div id="village-list"></div><div id="offers"></div>')}
    ${panel('plan', 'k-des', 'O que plantar', `<p id="plan-now"></p>
      ${[0, 1, 2].map((i) => `<p class="year"><b>${i + 1}º ano</b> <span data-this="${i}">este ano</span></p><div class="crops" data-turn="${i}">${Object.entries(TURNS).map(([id, name], k) => `<button class="pl" data-crop="${id}" aria-pressed="false"><i style="--at:${k}"></i>${name}</button>`).join('')}</div>`).join('')}
      <div class="lin"><b id="crop-name"></b><span class="key"><i class="p"></i>planta <i class="c"></i>colhe</span></div><div class="months">${FARM_YEAR.map((m) => `<span data-month="${m}" title="${MONTHS[m]}">${MONTHS[m][0]}</span>`).join('')}</div>
      <p class="soft" id="plan-hint"></p>`)}
    ${panel('beds', 'k-des', 'O que plantar na horta', `<button class="li mixed" id="mixed" aria-pressed="false"><span><strong>De tudo um pouco</strong><small>As dez plantas, divididas pelos canteiros</small></span></button>
      <p class="year">Ou escolha as suas</p><div class="greens" id="greens"></div>
      <div class="lin"><b>O ano desta horta</b><span class="key"><i class="c"></i>colhe</span></div><div class="months">${FARM_YEAR.map((m) => `<span data-picks="${m}" title="${MONTHS[m]}">${MONTHS[m][0]}</span>`).join('')}</div>
      <p class="soft" id="beds-hint"></p>`)}
    ${panel('works', 'k-viz', 'Igreja', `<div id="works-list"><div class="photo" id="photo" role="img"></div><div class="lin"><b id="part-name"></b><span id="part-state"></span></div><div class="parts">${CHURCH_PARTS.map((p, i) => `<button class="pt" data-part="${i}" style="--at:${i}" title="${PARTS[p][0]}" aria-label="${PARTS[p][0]}"></button>`).join('')}</div><p class="soft" id="works-hint"></p></div>
      <h3>Padroeiro</h3><div class="choices">${Object.entries(SAINTS).map(([id, name]) => `<button class="choice" data-saint="${id}" aria-pressed="false">${name}</button>`).join('')}</div><p class="soft" id="saint-hint"></p>`)}
    <div class="trade" id="trade-box" data-panel="trade" aria-label="Trocas" hidden>
      <section class="pop k-des"><div class="in"><header><h2>A vila oferece</h2></header><div id="gives"></div></div></section>
      <section class="pop k-viz"><div class="in"><header><h2 id="takes-name"></h2></header><div id="takes"></div><p class="soft" id="trade-next"></p></div></section>
      <div class="hd sum"><span id="trade-sum" role="status"></span><button class="pi" id="trade-go">Trocar</button><button class="pi lt" data-closes>Fechar</button></div>
    </div>`);
  const get = <T extends HTMLElement>(id: string): T => root.querySelector<T>(`#${id}`)!;
  const all = (selector: string): HTMLButtonElement[] => [...root.querySelectorAll<HTMLButtonElement>(selector)];
  const put = (id: string, text: string): void => { const at = get(id); if (at.textContent !== text) at.textContent = text; };
  let field: string | null = null;
  let garden: string | null = null;
  let now: Year | null = null;
  let lands: Farm = { pieces: [] };
  let drawn = '';

  for (const button of all('[data-speed]')) button.addEventListener('click', () => { actions.setSpeed(Number(button.dataset.speed) as Speed); button.blur(); });
  for (const button of all('[data-hour]')) button.addEventListener('click', () => { actions.chooseLight({ hour: button.dataset.hour as Hour }); button.blur(); });
  for (const button of all('[data-sky]')) button.addEventListener('click', () => { actions.chooseLight({ sky: button.dataset.sky as SkyChoice }); button.blur(); });
  for (const row of root.querySelectorAll<HTMLElement>('[data-turn]')) {
    for (const button of row.querySelectorAll<HTMLButtonElement>('[data-crop]')) {
      button.addEventListener('click', () => {
        const known = field ? now?.fields[field] : undefined;
        if (!known) return;
        const plan = [...known.plan] as [Turn, Turn, Turn];
        plan[Number(row.dataset.turn)] = button.dataset.crop as Turn;
        actions.plan(known.id, plan);
        button.blur();
      });
    }
  }
  /** What the open garden has of its own: nothing while it grows a bit of everything. */
  const chosenIn = (year: Year, id: string): readonly GardenPlant[] => year.beds[id] ?? [];
  for (const plant of GARDEN_PLANTS) {
    const button = Object.assign(document.createElement('button'), { className: 'pl' });
    button.dataset.plant = plant;
    button.append(pictureOf(plant), GREENS[plant], document.createElement('small'));
    button.addEventListener('click', () => {
      button.blur();
      if (!garden || !now) return;
      const had = chosenIn(now, garden);
      actions.sow(garden, had.includes(plant) ? had.filter((p) => p !== plant) : [...had, plant]);
    });
    get('greens').append(button);
  }
  get('mixed').addEventListener('click', () => { get('mixed').blur(); if (garden) actions.sow(garden, []); });
  /** What the garden grows, how each plant is now and the months with something to pick. */
  const showBeds = (year: Year, farm: Farm): void => {
    if (!garden || !farm.pieces.some((p) => p.id === garden)) { panels.close('beds'); return; }
    const own = chosenIn(year, garden);
    const plants = plantsOf(year, garden);
    const when = monthOf(year.months) - 1 + year.seconds / SECONDS_PER_MONTH;
    get('mixed').setAttribute('aria-pressed', String(!own.length));
    for (const button of all('[data-plant]')) {
      const plant = button.dataset.plant as GardenPlant;
      const { size, ripe } = gardenLook(plant, when);
      button.setAttribute('aria-pressed', String(own.includes(plant)));
      button.querySelector('small')!.textContent = ripe >= 1 ? 'no ponto' : size > 0 ? 'crescendo' : 'fora da época';
    }
    const picks = pickingMonths(plants);
    for (const at of all('[data-picks]')) {
      const m = Number(at.dataset.picks) as Month;
      at.className = `${picks.includes(m) ? 'c' : ''}${m === monthOf(year.months) ? ' now' : ''}`.trim();
    }
    const without = FARM_YEAR.filter((m) => !picks.includes(m));
    put('beds-hint', without.length ? `Sem nada para colher em ${list(without)}. Mais plantas enchem o ano.` : 'Sempre tem alguma coisa para colher.');
  };
  get('church-go').addEventListener('click', () => { panels.open('works'); actions.lookAtChurch(); });
  let works = '';
  let built = -1;
  let shownPart = 0;
  let share = 0;
  /** One part of the church, in a photo of the day it was ready. */
  const showPart = (i: number, done = share): void => {
    share = done;
    shownPart = i;
    get('photo').style.setProperty('--at', String(i));
    get('photo').setAttribute('aria-label', PARTS[CHURCH_PARTS[i]!][0]);
    put('part-name', PARTS[CHURCH_PARTS[i]!][0]);
    put('part-state', i < built ? 'Pronto' : i > built ? 'Vem depois' : share < 0.25 ? 'Começando agora' : share < 0.75 ? 'Pela metade' : 'Quase pronto');
    for (const button of all('[data-part]')) {
      const k = Number(button.dataset.part);
      button.className = `pt${k < built ? ' ok' : k > built ? ' fu' : ''}${k === i ? ' on' : ''}`;
    }
  };
  for (const button of all('[data-part]')) button.addEventListener('click', () => { button.blur(); showPart(Number(button.dataset.part)); });
  for (const button of all('[data-saint]')) button.addEventListener('click', () => { actions.christen(button.dataset.saint as Patron); button.blur(); });
  /** The parts of the church, ready and to come, and its saint. */
  const showWorks = (year: Year, farm: Farm): void => {
    const { patron, founded } = year.church;
    const parish = parishOf(farm);
    const part = founded && farm.pieces.some((p) => p.type === 'church') ? partNow(year) : null;
    if (!parish) panels.close('works');
    const key = `${parish} ${part} ${patron} ${founded} ${part && Math.floor(raisedOf(year) * 4)}`;
    if (key === works) return;
    works = key;
    get('church').hidden = !parish || (!part && patron !== null);
    put('church-title', part ? `Igreja: ${PARTS[part][1]}` : 'Quem é o padroeiro?');
    put('church-text', part && patron ? 'Ver a obra' : part ? 'Ver a obra e escolher o padroeiro' : 'O santo marca o mês da festa');
    get('works-list').hidden = !part;
    const ready = Math.floor(raisedOf(year));
    if (part && ready !== built) { built = ready; shownPart = ready; }
    showPart(shownPart, raisedOf(year) - ready);
    put('works-hint', 'Todo mês, quem está livre da roça ajuda. A quermesse adianta bastante.');
    put('saint-hint', patron ? `A quermesse de ${SAINTS[patron]} é em ${MONTHS[PATRONS[patron]].toLowerCase()}.` : 'Escolha o santo. O mês dele é o mês da quermesse.');
    press('[data-saint]', 'saint', patron ?? '');
  };
  const picked = { gives: new Set<Ware>(), takes: new Set<Good>() };
  let offered = '';
  /** Whose card is open. */
  let seller: Seller | null = null;
  const ROWS: Record<Seller, string> = { muleteer: 'trader', store: 'store' };
  const SELLERS: readonly Seller[] = ['muleteer', 'store'];
  const showTrade = (who: Seller): void => {
    seller = who;
    offered = '';
    picked.gives.clear();
    picked.takes.clear();
    if (!now) return;
    panels.open('trade');
    showDeals(now);
  };
  for (const who of SELLERS) get(`${ROWS[who]}-go`).addEventListener('click', () => { showTrade(who); actions.lookAtSeller(who); });
  get('trade-go').addEventListener('click', () => {
    get('trade-go').blur();
    if (!seller) return;
    const barter = { with: seller, gives: [...picked.gives], takes: [...picked.takes] };
    picked.gives.clear();
    picked.takes.clear();
    actions.trade(barter);
  });
  /** The card of who sells: what leaves, what comes and what stays in the box, before anything is done. */
  const showDeals = (year: Year): void => {
    get('trader').hidden = !year.trader;
    get('store').hidden = !year.store;
    if (!seller || panels.now !== 'trade') return;
    const deals = dealsOf(year, seller);
    if (!deals) return panels.close('trade');
    const { sold } = (seller === 'store' ? year.store : year.trader)!;
    for (const food of picked.gives) if (!deals.sales.some((s) => s.food === food)) picked.gives.delete(food);
    for (const good of picked.takes) if (!deals.loads.some((l) => l.good === good)) picked.takes.delete(good);
    const key = JSON.stringify([seller, year.months, deals, year.goods, [...picked.gives], [...picked.takes]]);
    if (key === offered) return;
    offered = key;
    const row = <T extends (typeof PICTURED)[number]>(set: Set<T>, id: T, name: string, text: string, coins: number): HTMLElement => {
      const button = Object.assign(document.createElement('button'), { className: 'li deal' });
      button.setAttribute('aria-pressed', String(set.has(id)));
      const words = document.createElement('span');
      words.append(Object.assign(document.createElement('strong'), { textContent: name }), Object.assign(document.createElement('small'), { textContent: text }));
      button.append(Object.assign(document.createElement('i'), { className: 'tick' }), pictureOf(id), words, Object.assign(document.createElement('b'), { textContent: coinsOf(coins) }));
      button.addEventListener('click', () => {
        if (!set.delete(id)) set.add(id);
        if (now) showDeals(now);
      });
      return button;
    };
    const none = (textContent: string): HTMLElement => Object.assign(document.createElement('p'), { className: 'soft', textContent });
    get('gives').replaceChildren(...(deals.sales.length ? deals.sales.map((s) => row(picked.gives, s.food, s.food === 'shoes' ? 'Sapatos' : FOODS[s.food], s.food === 'shoes' ? `${s.amount} pares` : plural(s.amount), s.coins)) : [none(sold.length ? 'O que sobrava já foi vendido.' : 'Ainda não sobra nada para vender.')]));
    get('takes').replaceChildren(...(deals.loads.length ? deals.loads.map((l) => row(picked.takes, l.good, ...GOODS[l.good], l.coins)) : [none(seller === 'store' ? 'A vila já tem de tudo do balcão.' : 'A vila já tem tudo o que ele trouxe.')]));
    const left = coinsAfter(year, { with: seller, gives: [...picked.gives], takes: [...picked.takes] });
    const nothing = !picked.gives.size && !picked.takes.size;
    put('trade-sum', nothing ? !year.goods.coins ? 'O baú da vila ainda está sem moedas.' : `A vila tem ${coinsOf(year.goods.coins)} no baú.` : left < 0 ? `Falta${left < -1 ? 'm' : ''} ${coinsOf(-left)}. Ofereça mais alguma coisa.` : `Depois da troca, fica${left === 1 ? '' : 'm'} ${coinsOf(left)} no baú.`);
    get<HTMLButtonElement>('trade-go').disabled = nothing || left < 0;
    put('takes-name', seller === 'store' ? 'No balcão' : 'O tropeiro trouxe');
    if (seller === 'store') {
      put('trade-next', `${rumourOf(year, lands)}. A venda compra um pouco de cada coisa por mês.`);
      return;
    }
    const month = monthOf(year.months);
    const back = traderMonths(year).find((m) => m > month) ?? traderMonths(year)[0]!;
    put('trade-next', `O que a família precisa para comer não entra na lista. Ele vai embora no fim da tarde e volta em ${MONTHS[back].toLowerCase()}.`);
  };
  let opened: readonly string[] = [];
  let mayOpen: boolean | null = null;
  let ground = CLEARINGS[0]!.id;
  /** The map of the village: where the woods may open, who lives where and where a house still fits. */
  const showMap = (): void => {
    if (!now) return;
    const waiting = now.families.some((f) => !f.house);
    for (const button of all('[data-ground]')) {
      const id = button.dataset.ground!;
      const open = id === 'largo' || opened.includes(id);
      const { who, room } = open ? actions.groundOf(id) : { who: [], room: false };
      const state = !open ? (mayOpen ? 'Pode abrir' : 'Mata fechada') : room ? 'Ainda cabe uma casa' : who.length ? (who.length > 1 ? `${who.length} famílias moram aqui` : `Família ${who[0]}`) : 'Sem lugar para casa';
      button.textContent = state;
      button.classList.toggle('gold', open && room);
      button.setAttribute('aria-pressed', String(id === ground));
      if (id !== ground) continue;
      const clearing = CLEARINGS.find((c) => c.id === id);
      put('ground-name', clearing?.name ?? 'Largo');
      const here = who.length ? ` ${who.length > 1 ? 'Moram' : 'Mora'} aqui: ${who.join(', ')}.` : '';
      put('ground-text', !open && !mayOpen ? 'Abre quando mais famílias vierem morar.' : `${clearing?.text ?? 'Depois da porteira, no meio da vila'}.${here}`);
      const go = get<HTMLButtonElement>('ground-go');
      go.hidden = !open && !mayOpen;
      go.textContent = !open ? 'Abrir esta' : room && waiting ? 'Pôr a casa' : 'Ver de perto';
      go.classList.toggle('lt', open && !(room && waiting));
      go.onclick = () => {
        panels.close();
        if (!open) return actions.openClearing(id);
        actions.lookAtGround(id);
        if (room && waiting) actions.placeHouse();
      };
    }
    for (const patch of root.querySelectorAll<HTMLElement>('[data-open]')) patch.hidden = !opened.includes(patch.dataset.open!);
  };
  for (const button of all('[data-ground]')) button.addEventListener('click', () => { button.blur(); ground = button.dataset.ground!; showMap(); });
  let mapped = '';
  /** The woods open little by little, as families come. */
  const showWoods = (year: Year): void => {
    const may = clearingsFor(year) > opened.length;
    if (may && mayOpen === false) actions.notice();
    mayOpen = may;
    get('woods').hidden = !may;
    const key = panels.now === 'woods' ? JSON.stringify([may, opened, year.families.length, lands.pieces.length]) : '';
    if (key === mapped) return;
    if (key && !mapped) ground = CLEARINGS.find((c) => (opened.includes(c.id) ? false : may))?.id ?? 'largo';
    mapped = key;
    if (key) showMap();
  };
  let asked = '';
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, textContent = '', className = ''): HTMLElementTagNameMap[K] => Object.assign(document.createElement(tag), { textContent, className });
  const line = (title: string, text: string, does?: readonly [string, () => void]): HTMLElement => {
    const at = make('div', '', 'li');
    const words = make('span');
    words.append(make('strong', title), make('small', text));
    at.append(words);
    if (does) {
      const button = make('button', does[0], 'pi lt');
      button.addEventListener('click', () => { button.blur(); does[1](); });
      at.append(button);
    }
    return at;
  };
  get('gem-go').addEventListener('click', () => { panels.open('gem'); actions.lookAtStream(); });
  let gemmed = '';
  /** Keep it, sell it or give it to the saint. */
  const showGem = (year: Year, farm: Farm): void => {
    const { kept, fresh } = year.gems;
    get('gem').hidden = !fresh;
    if (!kept) panels.close('gem');
    const saint = hasSaint(year, farm);
    const key = `${kept} ${fresh} ${saint} ${year.church.founded}`;
    if (key === gemmed) return;
    gemmed = key;
    const does = (choice: GemChoice) => (): void => { panels.close(); actions.settleGem(choice); };
    get('gem-list').replaceChildren(
      ...(fresh ? [line('Guardar no baú', 'Fica na despensa, e dá para mudar de ideia', ['Guardar', does('keep')])] : []),
      line('Vender', `Um comprador de pedras paga ${coinsOf(DIAMOND.coins)}`, ['Vender', does('sell')]),
      ...(saint ? [line('Dar ao santo', year.church.founded ? 'Fica no altar, e a obra da igreja anda' : 'Fica no altar', ['Dar', does('give')])] : []),
    );
  };
  get('guests-go').addEventListener('click', () => {
    if (now?.families.some((f) => !f.house)) { panels.close(); actions.placeHouse(); } else panels.open('village');
  });
  /** Who wants to come, or whose house has no place yet. */
  const showGuests = (year: Year): void => {
    const waiting = year.families.find((f) => !f.house);
    const key = `${year.offers.join()} ${waiting?.name} ${opened.length > 0}`;
    if (key === asked) return;
    asked = key;
    get('guests').hidden = !waiting && !year.offers.length;
    const likes = (trade: (typeof year.families)[number]['trade']): string => (suitsTown(trade) ? 'Combina com o largo.' : 'Combina com a roça.');
    const where = opened.length ? 'No largo, perto de vocês ou numa clareira' : 'No largo ou perto de vocês';
    put('guests-title', waiting ? (waiting.couple ? `${coupleOf(waiting.couple)} se casaram` : `A família ${waiting.name} está a caminho`) : year.offers.length > 1 ? 'Duas famílias querem vir' : 'Mais uma família quer vir');
    put('guests-text', waiting ? (waiting.couple ? 'Escolha o lugar da casa nova' : 'Escolha o lugar da casa') : 'Querem morar na vila');
    put('guests-go', waiting ? 'Escolher' : 'Ver');
    const names = year.offers.flatMap((name) => NEWCOMERS.filter((n) => n.name === name));
    get('offers').replaceChildren(...(waiting
      ? [make('h3', waiting.couple ? 'Recém-casados' : 'A caminho'), line(`Família ${waiting.name}`, waiting.couple ? where : `${where}. ${likes(waiting.trade)}`, ['Escolher o lugar', () => { panels.close(); actions.placeHouse(); }])]
      : names.length ? [make('h3', names.length > 1 ? 'Quem vem morar aqui?' : 'Mais uma família quer vir'), ...names.map((n) => line(`Família ${n.name}`, `${aboutOf(n) ?? ''} ${tradeOf(n)}: ${TRADE_NAMES[n.trade][1].toLowerCase()}. ${likes(n.trade)}`, ['Chamar', () => { panels.close(); actions.welcome(n.name); }]))] : []));
  };
  let latest = '';
  /** What the pill said before the bells: mass is news only while it lasts. */
  let beforeMass: string | null = null;
  let told: string[] = [];
  let toldIn = -1;
  /** The pill says the last news; without any, what waits for the player. */
  const showPill = (): void => {
    const waiting = ['gem', 'guests', 'trader', 'church'].filter((id) => !get(id).hidden);
    const text = latest || (waiting.length ? get(`${waiting[0]}-title`).textContent! : '');
    put('news', text);
    get('news-pill').hidden = !text;
    if (!text && get('store').hidden) panels.close('news');
  };
  /** The month whose patch is chosen, while it is not the one that is passing. */
  let about: Month | null = null;
  const showAbout = (): void => {
    if (!now) return;
    const passing = monthOf(now.months);
    const month = about ?? passing;
    const { patron } = now.church;
    const feast = patron && feastMonth(now, lands) === month ? `Tem quermesse de ${SAINTS[patron]}.` : '';
    put('about-name', `${MONTHS[month]}, ${seasonOf(month) === 'dry' ? 'tempo da seca' : 'tempo das águas'}.`);
    put('about-text', feast || `${RUMOURS[month][0]!.toUpperCase()}${RUMOURS[month].slice(1)}.`);
    for (const button of all('[data-about]')) {
      const m = Number(button.dataset.about);
      button.classList.toggle('now', m === passing);
      button.setAttribute('aria-pressed', String(m === month));
    }
  };
  for (const button of all('[data-about]')) button.addEventListener('click', () => { button.blur(); about = Number(button.dataset.about) as Month; showAbout(); });
  let shownMonth = -1;
  let sewn = '';
  /** The hoop in the corner: the hour, the sky and the season, as they are out there. */
  const showHoop = (year: Year, state: LightChoice): void => {
    const date = dateOf(year);
    const weather = weatherOf(year);
    const light = state.hour === 'month' ? date.light : state.hour;
    const sky = state.sky !== 'month' ? state.sky : weather.rain > 0.15 ? 'rain' : weather.cloud > 0.5 ? 'cloudy' : 'clear';
    const key = `${light} ${sky} ${date.season}`;
    if (key === sewn) return;
    sewn = key;
    const hoop = get('hoop');
    hoop.style.setProperty('--x', String(LIGHTS.indexOf(light) + (date.season === 'dry' ? LIGHTS.length : 0)));
    hoop.style.setProperty('--y', String(HOOP_SKIES.indexOf(sky)));
    hoop.setAttribute('aria-label', `${HOUR_NAMES[light]}, ${SKY_NAMES[sky].toLowerCase()}`);
    get('hour').classList.toggle('moon', light === 'night');
  };
  const press = (selector: string, key: string, value: string): void => { for (const b of all(selector)) b.setAttribute('aria-pressed', String(b.dataset[key] === value)); };

  return {
    show(year, farm, state) {
      now = year;
      lands = farm;
      if (beforeMass !== null && year.feast !== 'mass') { latest = beforeMass; beforeMass = null; }
      showGem(year, farm);
      showGuests(year);
      showWoods(year);
      showDeals(year);
      showWorks(year, farm);
      showPill();
      const date = dateOf(year);
      showHoop(year, state);
      get('hour').style.left = `${(date.through * 100).toFixed(1)}%`;
      const key = JSON.stringify([year.months, year.days, state, field, year.wishes, year.families, year.goods, year.gems.kept, year.shoes, farm.pieces.length, field && year.fields[field], garden, garden && year.beds[garden]]);
      if (key === drawn) return;
      drawn = key;
      put('month', MONTHS[date.month]);
      put('day', String(date.dayOfMonth));
      if (year.months !== shownMonth) { shownMonth = year.months; about = null; }
      showAbout();
      put('season', `${date.season === 'dry' ? 'Seca' : 'Águas'}, ano ${date.year}${state.speed ? '' : ', parado'}`);
      put('news-title', `Notícias de ${MONTHS[date.month].toLowerCase()}`);
      press('[data-speed]', 'speed', String(state.speed));
      press('[data-hour]', 'hour', state.hour);
      press('[data-sky]', 'sky', state.sky);
      // What a trade needs to start comes along with the wishes of the first family.
      const settled = year.families.filter((f) => f.house);
      const starting = settled.filter((f) => !f.couple && f.wishes.includes(TRADES[f.trade] as WishId));
      const wanted = [...year.wishes.slice(0, starting.length ? 3 : 4).map(wishName), ...starting.slice(0, 2).map((f) => `${wishName(f.wishes[0]!)} para os ${f.name}`)];
      get('wishes').replaceChildren(...(wanted.length ? wanted : [nextIdea(year, farm)]).map((text) => make('li', text, 'li')));
      const almost = almostOpen(year, farm, 3);
      get('almost-box').hidden = !almost.length;
      get('almost').replaceChildren(...almost.map(({ type, line: text }) => line(NAMES[type], text)));
      get('village-list').replaceChildren(...(settled.length ? settled.map((f) => line(f.name, `${f.couple ? tradeOf(f) : TRADE_NAMES[f.trade][0]}${STANDINGS[f.standing]}${isShod(year, f.name) ? ', calçados' : ''}${f.wishes.length ? `. Queria ${inText(wishName(f.wishes[0]!))}` : ''}`)) : [make('p', 'Ainda não há vizinhos. Com três meses de mesa boa, alguém pede para vir.')]));
      // Greens and peppers show one by one. Only what was kept before they were told apart is still together.
      const picked = pickedStock(year);
      const total = stockOf(year);
      for (const { food, plant, amount } of year.lots) if (plant) total[food]! -= amount;
      // What goes from the yard straight to the table never piles up, but it is there.
      const eaten = [...new Set([...year.meals.kinds, ...(year.days < 3 ? year.lastMeals?.kinds ?? [] : [])])];
      const stock = (Object.keys(FOODS) as Food[]).filter((food) => (total[food] ?? 0) >= 0.5 || (food !== 'greens' && eaten.includes(food)));
      const place = (food: Food): number => PICTURED.indexOf(food);
      const amountText = (amount = 0): string => (amount >= 0.5 ? Math.round(amount).toLocaleString('pt-BR') : 'na mesa');
      get('stock-list').replaceChildren(...stock.sort((a, b) => place(a) - place(b)).map((food) => keptThing(food, FOODS[food], amountText(total[food]))));
      const when = date.month - 1 + year.seconds / SECONDS_PER_MONTH;
      const growing = new Set(farm.pieces.flatMap((p) => (p.type === 'garden' ? plantsOf(year, p.id) : [])).filter((plant) => gardenLook(plant, when).ripe >= 1));
      const fresh = ([...GARDEN_PLANTS, 'cumari'] as const).filter((plant) => (picked[plant] ?? 0) >= 0.5 || (plant !== 'cumari' && growing.has(plant)));
      get('garden-box').hidden = !fresh.length;
      get('picked').replaceChildren(...fresh.map((plant) => keptThing(plant, plant === 'cumari' ? 'Cumari' : GREENS[plant], amountText(picked[plant]))));
      const { coins, salt, leather, coconut } = year.goods;
      const { pairs } = year.shoes;
      const gem = keptThing('diamond', year.gems.kept < 2 ? 'diamante' : 'diamantes', String(year.gems.kept));
      const open = Object.assign(document.createElement('button'), { className: 'pi lt', textContent: 'Ver' });
      open.addEventListener('click', () => { open.blur(); panels.open('gem'); });
      gem.append(open);
      const inBox = [
        ...(year.gems.kept ? [gem] : []),
        ...(coins ? [keptThing('coins', coins === 1 ? 'moeda' : 'moedas', String(coins))] : []),
        ...(salt ? [keptThing('salt', `${salt === 1 ? 'mês' : 'meses'} de sal`, String(salt))] : []),
        ...(coconut >= 1 ? [keptThing('coconut', coconut < 2 ? 'coco' : 'cocos', String(Math.floor(coconut)))] : []),
        ...(leather >= 1 ? [keptThing('leather', `couro para ${leather < 2 ? 'par' : 'pares'}`, String(Math.floor(leather)))] : []),
        ...(pairs >= 1 ? [keptThing('shoes', `${pairs < 2 ? 'par' : 'pares'} de sapatos`, String(Math.floor(pairs)))] : []),
      ];
      get('kept-box').hidden = !inBox.length;
      put('stock-unit', stock.length || fresh.length ? `${eaten.includes('white-rice') && eaten.includes('beans') ? 'Tem arroz com feijão na mesa. ' : ''}${isLent(year) ? 'É Quaresma, e tem peixe todo dia. ' : ''}Em porções. “Na mesa” é o que vai fresco para a panela.` : 'Ainda vazia. A primeira comida vem da horta e da roça.');
      get('kept').replaceChildren(...inBox);
      const crafts = [...new Set(farm.pieces.map((p) => p.type))].filter((type) => type in CRAFTS || type === 'tannery' || type === 'shoe-shop');
      get('crafts-box').hidden = !crafts.length;
      get('crafts').replaceChildren(...crafts.flatMap((type) => [
        Object.assign(document.createElement('dt'), { textContent: (NAMES as Record<string, string>)[type] }),
        Object.assign(document.createElement('dd'), { textContent: type in CRAFTS ? quietOf(type, year, farm) ?? '' : leatherOf(type, year, farm) }),
      ]));
      showBeds(year, farm);
      const land = field ? year.fields[field] : undefined;
      if (!land) { panels.close('plan'); return; }
      const what = land.crop ? TURNS[land.crop] : TURNS[land.plan[land.turn]];
      const soil = land.soil > 0.8 ? 'terra boa' : land.soil > 0.5 ? 'terra meio cansada' : 'terra cansada';
      put('plan-now', `${what}: ${land.stage === 'idle' && land.plan[land.turn] === 'rest' ? 'a terra está descansando' : STAGES[land.stage]}. ${soil[0]!.toUpperCase()}${soil.slice(1)}.`);
      for (const row of root.querySelectorAll<HTMLElement>('[data-turn]')) {
        const i = Number(row.dataset.turn);
        root.querySelector<HTMLElement>(`[data-this="${i}"]`)!.hidden = i !== land.turn;
        for (const b of row.querySelectorAll<HTMLButtonElement>('[data-crop]')) b.setAttribute('aria-pressed', String(b.dataset.crop === land.plan[i]));
      }
      const turn = land.plan[land.turn];
      put('crop-name', `${TURNS[turn]} neste ano`);
      for (const at of root.querySelectorAll<HTMLElement>('[data-month]')) {
        const m = Number(at.dataset.month) as Month;
        const plants = turn !== 'rest' && CROPS[turn].plant.includes(m);
        const reaps = turn !== 'rest' && CROPS[turn].harvest.includes(m);
        at.className = `${plants ? 'p' : ''}${reaps ? 'c' : ''}${m === date.month ? ' now' : ''}`.trim();
      }
      put('plan-hint', land.wet && turn === 'rice' ? `Terra de brejo: aqui o arroz rende mais e pode repetir todo ano. Planta em ${list(CROPS.rice.plant)}.` : turn === 'rest' ? 'O descanso devolve a força da terra.' : `${TURNS[turn]}: planta em ${list(CROPS[turn].plant)}. ${CROPS[turn].soil > 0 ? 'Ajuda a terra a se recuperar.' : 'Repetir todo ano cansa a terra.'}${land.wet && turn !== 'rice' ? ' Esta terra de brejo é boa para arroz.' : ''}`);
    },
    showStore: () => { if (now?.store) showTrade('store'); },
    showChurch: () => panels.open('works'),
    showClearings: (open) => { opened = open; if (now) { showGuests(now); showWoods(now); } },
    tell(text) {
      if (now && now.months !== toldIn) { toldIn = now.months; told = []; }
      if (text === MASS) beforeMass ??= latest;
      else beforeMass = null;
      latest = text;
      if (text && !told.includes(text)) told = [text, ...told].slice(0, 6);
      get('told').replaceChildren(...told.map((news) => make('li', news, 'li')));
      showPill();
    },
    showGarden(id) {
      garden = id;
      drawn = '';
      if (!id) panels.close('beds');
    },
    showField(id) {
      field = id;
      drawn = '';
      if (!id) panels.close('plan');
    },
  };
}
