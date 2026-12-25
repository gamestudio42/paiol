import type { Outside } from '@paiol/sim';
import type { Betrothed, Neighbour, Newcomer, Trade, Wedding } from '@paiol/ano';
import { isMan } from '@paiol/ano';
import { SKIN, STRAW } from '../world/palette';

interface Wear { skin: string; mother: { shirt: string; skirt: string; scarf?: string }; father: { shirt: string; trousers: string; hat: string }; child: { shirt: string; trousers: string } }

const FAIR = '#e0ac86';

/** How each family that may come dresses and paints its house. */
export const NEWCOMER_LOOKS: Readonly<Record<string, { outside: Outside; wear: Wear }>> = {
  Nogueira: { outside: { wall: 'ochre', trim: 'green' }, wear: { skin: SKIN[1], mother: { shirt: '#e8743b', skirt: '#3f6fb0', scarf: '#f6efe0' }, father: { shirt: '#4f8a6a', trousers: '#6b5138', hat: STRAW[0] }, child: { shirt: '#d8342b', trousers: '#4b6079' } } },
  Rezende: { outside: { wall: 'cream', trim: 'brown' }, wear: { skin: SKIN[2], mother: { shirt: '#f6efe0', skirt: '#5d8a4a' }, father: { shirt: '#c9a13b', trousers: '#4a4038', hat: STRAW[1] }, child: { shirt: '#8fb7cf', trousers: '#6b5138' } } },
  Tavares: { outside: { wall: 'sky', trim: 'brown' }, wear: { skin: SKIN[2], mother: { shirt: '#c9d8b0', skirt: '#a3392c', scarf: '#f6efe0' }, father: { shirt: '#f6efe0', trousers: '#3f4d63', hat: '#4a3a30' }, child: { shirt: '#e2a0a8', trousers: '#4b6079' } } },
  Bianchi: { outside: { wall: 'rose', trim: 'blue' }, wear: { skin: FAIR, mother: { shirt: '#9fc3d6', skirt: '#7a3f56', scarf: '#d8342b' }, father: { shirt: '#f0e8d6', trousers: '#5c4a3a', hat: '#6b4a30' }, child: { shirt: '#5d8a4a', trousers: '#5c4a3a' } } },
  Conceição: { outside: { wall: 'sky', trim: 'red' }, wear: { skin: SKIN[0], mother: { shirt: '#f6efe0', skirt: '#f0c23b', scarf: '#d8463b' }, father: { shirt: '#3f6fb0', trousers: '#4a4038', hat: STRAW[2] }, child: { shirt: '#f6efe0', trousers: '#1c8a7a' } } },
  Lopes: { outside: { wall: 'mint', trim: 'ochre' }, wear: { skin: SKIN[2], mother: { shirt: '#e2a0a8', skirt: '#4b6079' }, father: { shirt: '#a3392c', trousers: '#5c4a3a', hat: STRAW[0] }, child: { shirt: '#f0c23b', trousers: '#7a5232' } } },
  Prado: { outside: { wall: 'lime', trim: 'red' }, wear: { skin: SKIN[0], mother: { shirt: '#5fa39a', skirt: '#8a4a2c', scarf: '#f0c23b' }, father: { shirt: '#e8e0cc', trousers: '#3d4a3a', hat: STRAW[1] }, child: { shirt: '#e8743b', trousers: '#3f6fb0' } } },
  Borges: { outside: { wall: 'cream', trim: 'red' }, wear: { skin: SKIN[0], mother: { shirt: '#f0c23b', skirt: '#4b6079', scarf: '#f6efe0' }, father: { shirt: '#8f3b2c', trousers: '#3f3a36', hat: '#4a3a30' }, child: { shirt: '#9fc3d6', trousers: '#6b5138' } } },
  Assis: { outside: { wall: 'mint', trim: 'blue' }, wear: { skin: SKIN[1], mother: { shirt: '#fbf4e4', skirt: '#7a3f56', scarf: '#5fa39a' }, father: { shirt: '#f0e8d6', trousers: '#3f4d63', hat: '#3f342c' }, child: { shirt: '#5fa39a', trousers: '#5c4a3a' } } },
  Queiroz: { outside: { wall: 'ochre', trim: 'brown' }, wear: { skin: SKIN[2], mother: { shirt: '#c8433a', skirt: '#5b5048' }, father: { shirt: '#b9a27a', trousers: '#5c4a3a', hat: STRAW[1] }, child: { shirt: '#f6efe0', trousers: '#3f6fb0' } } },
  Barbosa: { outside: { wall: 'lime', trim: 'green' }, wear: { skin: FAIR, mother: { shirt: '#9a86b8', skirt: '#3f7f5a', scarf: '#f6efe0' }, father: { shirt: '#fbf4e4', trousers: '#4b6079', hat: STRAW[2] }, child: { shirt: '#e8743b', trousers: '#4a4038' } } },
  Machado: { outside: { wall: 'yellow', trim: 'violet' }, wear: { skin: SKIN[1], mother: { shirt: '#c9d8b0', skirt: '#6a4f86' }, father: { shirt: '#c98a45', trousers: '#3f4d63', hat: STRAW[2] }, child: { shirt: '#d8342b', trousers: '#5c4a3a' } } },
};

/** The paint of a new house. A couple that has both names takes the one of her family, or else of his. */
export const outsideOf = (name: string): Outside => (name.split(' ').map((n) => NEWCOMER_LOOKS[n]).find((look) => look) ?? NEWCOMER_LOOKS.Tavares!).outside;

/** The trade in a word, and what it brings to the village. */
export const TRADE_NAMES: Readonly<Record<Trade, readonly [string, string]>> = {
  carpenter: ['Carpinteiro', 'Reforça o paiol, e o milho dura mais'],
  potter: ['Oleiro', 'Faz telha para trocar os telhados de palha'],
  cheese: ['Queijeiros', 'Rendem mais queijo para todo mundo'],
  sweets: ['Doceiros', 'Rendem mais doce e quitanda, e levam o tabuleiro ao largo'],
  coffee: ['Gente do café', 'Rendem mais café para todo mundo'],
  sausage: ['Mestres da linguiça', 'Rendem mais linguiça para todo mundo'],
  shopkeeper: ['Vendeiros', 'Abrem uma venda, com troca o ano todo'],
  blacksmith: ['Ferreiro', 'Com boa ferramenta, a roça rende metade a mais'],
  butcher: ['Açougueiros', 'Carne fresca na mesa, e mais linguiça e carne de sol'],
  tanner: ['Curtidores', 'Fazem do couro o material dos sapatos'],
  shoemaker: ['Sapateiros', 'Calçam cada família da vila'],
  flour: ['Moleiros', 'Rendem mais farinha para todo mundo'],
};

/** Only women in the house: the trade goes by their name. */
export const tradeOf = ({ trade, people, couple }: Newcomer & Pick<Partial<Neighbour>, 'couple'>): string => {
  if (couple) return 'Gente daqui mesmo';
  const [name] = TRADE_NAMES[trade];
  return people.some((p) => isMan(p) && p.left === undefined) ? name : name.replace(/eiros$/, 'eiras');
};

/** Who they are, in a line or two. */
const ABOUT: Readonly<Record<string, string>> = {
  Nogueira: 'Rosa e Joaquim têm uma escadinha de quatro filhos: Tião, Zefa, Bento e Lia.',
  Rezende: 'Luzia ficou viúva e toca a queijaria. Antero e Cecília ajudam a mãe.',
  Tavares: 'Amélia e Olívia são irmãs, donas da venda, e criam a sobrinha Dora.',
  Bianchi: 'Pietro aprendeu o barro com o pai, Giuseppe. Moram todos juntos, com Carmela e o pequeno Nino.',
  Borges: 'Inês e Jorge casaram faz pouco e vieram começar a vida aqui.',
  Conceição: 'Dona Benedita é mestra doceira. Ensinou a filha, Jacinta, e agora ensina as netas.',
  Assis: 'Teresa, Raimundo e os filhos dividem a casa com Celeste, tia solteira.',
  Queiroz: 'Anselmo é viúvo e cria os filhos com a ajuda do pai, Damião.',
  Lopes: 'Eulália e Honório criam o neto. A filha deles, Carolina, cuida do café.',
  Barbosa: 'Matilde, Abílio e três filhos. Elisa, a mais velha, trabalha com os pais.',
  Prado: 'Joana e Cosme chegaram com dois filhos bem pequenos.',
  Machado: 'Firmina ficou viúva, toca o monjolo e criou três filhos com ele.',
};
const nameOf = ({ family, person }: Betrothed): string => person.name ?? `${isMan(person) ? 'o filho' : 'a filha'} da família ${family}`;
export const coupleOf = ({ bride, groom }: Pick<Wedding, 'bride' | 'groom'>): string => { const text = `${nameOf(bride)} e ${nameOf(groom)}`; return `${text[0]!.toUpperCase()}${text.slice(1)}`; };

/** Null for a family that came before its people had names, or once a wedding changed who lives there. */
export const aboutOf = ({ name, people, couple }: Newcomer & Pick<Partial<Neighbour>, 'couple'>): string | null => (couple ? `${coupleOf(couple)} se casaram aqui e têm casa própria.` : people.some((p) => p.name) && people.every((p) => p.wed === undefined) ? ABOUT[name] ?? null : null);
