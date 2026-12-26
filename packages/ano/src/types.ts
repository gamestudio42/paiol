export type PieceId = string;

/** 1 is January. */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type Season = 'rains' | 'dry';
export type Light = 'dawn' | 'day' | 'dusk' | 'night';

/** What the year needs to know about a piece on the ground. The screen fills it in from the world. */
export interface Placed {
  readonly id: PieceId;
  /** A `PieceType` of @paiol/sim. */
  readonly type: string;
  readonly x: number;
  readonly z: number;
  /** Square metres of its base. */
  readonly area: number;
  /** A paiol high off the ground keeps food longer. */
  readonly raised?: boolean;
  /** A house still under a straw roof. */
  readonly straw?: boolean;
  /** A house on a clearing of its own, with room for a field and a pasture. */
  readonly wide?: boolean;
  /** A house in the largo: town life, with the trade at the door and little room around. */
  readonly town?: boolean;
  /** The house whose family looks after it. Without one, it is the first family's. */
  readonly home?: PieceId;
  /** A field on the low ground by the stream, which rice likes. */
  readonly wet?: boolean;
}

export interface Farm {
  readonly pieces: readonly Placed[];
  /** Tools from a blacksmith: the same work, faster. */
  readonly goodTools?: boolean;
  /** Everything in the village, when `pieces` is only what one family looks after. */
  readonly all?: readonly Placed[];
}

export type Crop = 'corn' | 'beans' | 'peanut' | 'cane' | 'pumpkin' | 'cassava' | 'rice';
/** What grows in the beds of a garden. On the table the peppers are `pepper`, and all the rest `greens`. */
export type GardenPlant = 'lettuce' | 'kale' | 'carrot' | 'eggplant' | 'tomato' | 'cherry-tomato' | 'oregano' | 'coriander' | 'chili' | 'goat-pepper';
/** What was picked, when a food has several kinds. The cumari grows wild. */
export type Picked = GardenPlant | 'cumari';
/** What a field does in one year of the plan. */
export type Turn = Crop | 'rest';
export type Plan = readonly [Turn, Turn, Turn];

/** Made by hand from what the farm gives, and kept for the lean months. */
export type MadeFood = 'flour' | 'sausage' | 'jerky' | 'cheese' | 'butter' | 'sweets' | 'cocada' | 'preserves' | 'coffee' | 'meat' | 'pamonha' | 'bread' | 'cake' | 'pie' | 'white-rice' | 'rice-pudding' | 'fish';
/** The crop `rice` is still in its husk, and nobody eats it before the pestle. */
export type Food = Crop | 'greens' | 'chayote' | 'mango' | 'orange' | 'banana' | 'guava' | 'fig' | 'pepper' | 'milk' | 'eggs' | MadeFood;
/** What a jar on the shelf has inside, named after what went in the pot. */
export type Jar = 'pumpkin' | 'fig' | 'guava' | 'orange' | 'banana' | 'mango' | 'peanut' | 'cane' | 'pepper' | 'chayote' | 'greens';

/**
 * `dug` waits for the planting month. `waiting` is ripe cassava or cane, taken as the family wants it.
 * In `manure`, `dig`, `sow`, `harvest` and `waiting`, `done` says how far it is.
 */
export type Stage = 'idle' | 'manure' | 'dig' | 'dug' | 'sow' | 'growing' | 'waiting' | 'harvest';

export interface Field {
  readonly id: PieceId;
  readonly area: number;
  /** Three years, over and over. */
  readonly plan: Plan;
  /** Which year of the plan is running. */
  readonly turn: 0 | 1 | 2;
  readonly stage: Stage;
  /** 0 to 1 within the stage. */
  readonly done: number;
  /** What is in the ground, from `sow` to `harvest`. */
  readonly crop: Crop | null;
  /** How much of the field got planted, 0 to 1. */
  readonly sown: number;
  /** 0 to 1, from seed to ripe. */
  readonly growth: number;
  readonly weeds: number;
  readonly weeding: boolean;
  /** 0.25 is tired, 1 is rich. */
  readonly soil: number;
  /** Portions of the whole harvest, known once it starts. */
  readonly yield: number;
  /** The farm year of the last sowing. */
  readonly sownIn: number;
  /** What grew this year and the year before. */
  readonly grew: Crop | null;
  readonly before: Crop | null;
  /** On the low ground by the stream. */
  readonly wet?: boolean;
  /** The field was taken down. It is kept in case it comes back. */
  readonly gone?: boolean;
}

/** Food of one kind and age, in one place. */
export interface Lot {
  readonly food: Food;
  /** Which one, for greens and peppers. Those kept from before it was told apart have none. */
  readonly plant?: Picked;
  /** Portions: what one person eats in a day. */
  readonly amount: number;
  /** Share of its life already gone. At 1 it leaves the table. */
  readonly used: number;
  readonly at: 'house' | PieceId;
}

/**
 * The place someone has in the day of the house, by the name of who most often has it: an aunt works as a mother
 * does, a son of fifteen as a father does, and a grandfather sits where a grandmother would.
 */
export type Who = 'mother' | 'father' | 'grandmother' | 'child';
/** What someone is to the others of the house. */
export type Kin = 'mother' | 'father' | 'grandmother' | 'grandfather' | 'aunt' | 'uncle' | 'sister'
  | 'daughter' | 'son' | 'niece' | 'nephew' | 'granddaughter' | 'grandson' | 'daughter-in-law' | 'son-in-law';

export interface Person {
  /** The first family has none: they are the player's. */
  readonly name?: string;
  readonly kin: Kin;
  /** The month of birth, counted as `Year.months`, for who is still growing. It may be before the start, or yet to come. */
  readonly born?: number;
  /** Runs the trade of the house. */
  readonly head?: true;
  /** The month of the wedding, for who grew up here and married. */
  readonly wed?: number;
  /** The month they went to live with the family of who they married. They stay on the list, so nobody changes place. */
  readonly left?: number;
  /** Where who married into the family comes from, and which of its people they were. Without `one`, from a farm nearby, dressed like that family. `nth` is their place among the brothers or the sisters. */
  readonly from?: { readonly family: string; readonly nth: number; readonly one?: number };
  /** Which of `people` the mother is, when it is not the first mother of the house. */
  readonly mother?: number;
}

/** One of the two who marry. `family` is null for who comes from a farm nearby, and then `like` is a family that dresses as they do. */
export interface Betrothed {
  readonly family: string | null;
  readonly one: number;
  readonly person: Person;
  readonly like?: string;
}
/** Two young people of the village, or one of them and someone from nearby. It comes about by itself. */
export interface Wedding {
  /** The month of the feast, counted as `Year.months`. */
  readonly at: number;
  readonly bride: Betrothed;
  readonly groom: Betrothed;
  /** The family they go to live with, when they do not get a house of their own. */
  readonly home: string;
}
export type Taste = 'orchard' | 'animals' | 'workshop' | 'comfort';

export interface Family {
  readonly name: string;
  readonly taste: Taste;
  readonly people: readonly Person[];
}

/** What a family that comes to live here knows how to do. */
export type Trade = 'carpenter' | 'potter' | 'cheese' | 'sweets' | 'coffee' | 'sausage' | 'flour' | 'shopkeeper'
  | 'blacksmith' | 'butcher' | 'tanner' | 'shoemaker';

export interface Newcomer extends Family {
  readonly trade: Trade;
}

/** How well a family is doing. It only ever goes up. */
export type Standing = 'new' | 'settled' | 'thriving';

/** A family that came after the first. It never leaves. */
export interface Neighbour extends Newcomer {
  /** Null while the player has not chosen where the house goes. */
  readonly house: PieceId | null;
  /** The month it moved in; null while it waits for the house. */
  readonly since: number | null;
  readonly wishes: readonly WishId[];
  readonly granted: readonly WishId[];
  readonly standing: Standing;
  /** Months lived here with a good table, and with a plentiful one. */
  readonly goodMonths: number;
  readonly plentyMonths: number;
  /** The two who grew up here, married and asked for a house of their own. Until it stands, each one stays where they were. */
  readonly couple?: Pick<Wedding, 'bride' | 'groom'>;
}

export type Task =
  | 'manure'
  | 'dig'
  | 'sow'
  | 'weed'
  | 'harvest'
  | 'store'
  | 'garden'
  | 'feed'
  /** Eggs from the nests, and milk from the cow. */
  | 'gather'
  | 'milk'
  | 'cook'
  /** Working where food is made: at the smokehouse, the copper pans, the cheese. */
  | 'make'
  | 'firewood'
  | 'mend'
  /** Raising the church with everyone else. */
  | 'build'
  /** Husking, grating and tying green corn with the neighbours, and eating it in the evening. */
  | 'pamonhada'
  /** The whole family at the shoemaker's, for the first pair of each one. */
  | 'fitting'
  /** In class, or at recess. */
  | 'school'
  | 'play'
  | 'coffee'
  | 'supper'
  | 'talk'
  | 'sleep'
  | 'mass'
  | 'folia'
  | 'feast';

export type Tool =
  | 'mattock'
  | 'hoe'
  | 'shovel'
  | 'basket'
  | 'watering-can'
  | 'axe'
  | 'hammer'
  | 'spoon'
  | 'eggs'
  | 'pail'
  /** An ear of green corn half husked, and a pamonha. */
  | 'ear'
  | 'pamonha'
  | 'sickle'
  | 'book';

export interface Assignment {
  /** Which of the family's `people`. */
  readonly one: number;
  readonly who: Who;
  readonly task: Task;
  readonly tool: Tool | null;
  /** The piece where it happens; null is anywhere around the yard. */
  readonly at: PieceId | null;
  /** Works for two: whoever runs a house alone never falls behind, for the neighbours see to it. */
  readonly helped?: true;
}

/** What comes from outside. The lamp is only sold over the counter. */
export type Good = 'iron' | 'cloth' | 'salt' | 'lamp' | 'leather' | 'shoes' | 'coconut';
/** What the village can sell: food, and shoes by the pack. */
export type Ware = Food | 'shoes';
/** Who trades with the village: the muleteer, now and then, and the store, all year. */
export type Seller = 'muleteer' | 'store';

/** What came from far away and stays. Nothing here breaks. */
export interface Goods {
  /** The village's, together. Coins only count with the muleteer and in the store. */
  readonly coins: number;
  /** Houses with iron pots and hooks, and houses with new cloth. */
  readonly iron: number;
  readonly cloth: number;
  /** Houses with a lamp at the door. */
  readonly lamp: number;
  /** Months of salt in the barrel. */
  readonly salt: number;
  /** Enough for this many pairs of shoes. */
  readonly leather: number;
  /** For cocada. It does not grow in these hills. */
  readonly coconut: number;
}

export interface Counter {
  readonly sold: readonly Ware[];
}

export interface Barter {
  readonly with: Seller;
  readonly gives: readonly Ware[];
  readonly takes: readonly Good[];
}

export type TableLevel = 'simple' | 'good' | 'plenty';

/** How the family has been eating. */
export interface Meals {
  readonly kinds: readonly Food[];
  /** Portions eaten from the farm, and wanted. */
  readonly eaten: number;
  readonly wanted: number;
}

export type WishId =
  | 'garden'
  | 'coop'
  | 'field'
  | 'porch'
  | 'paiol'
  | 'bonfire'
  | 'shady-bench'
  | 'mango-tree'
  | 'orange-tree'
  | 'banana'
  | 'pigsty'
  | 'pasture'
  | 'dovecote'
  | 'shed'
  | 'well'
  | 'oven'
  | 'clothesline'
  | 'flowers'
  | 'chapel'
  | 'church'
  | 'smokehouse'
  | 'jerky-rack'
  | 'monjolo'
  | 'sweet-kitchen'
  | 'dairy'
  | 'coffee-yard'
  | 'bakery'
  | 'carpentry'
  | 'pottery'
  | 'store'
  | 'smithy'
  | 'butchery'
  | 'tannery'
  | 'shoe-shop'
  | 'tile-roof'
  | 'room'
  | 'outdoor-kitchen'
  | 'full-paiol'
  | 'plentiful-table'
  // What goes with a trade, or with a house in the largo.
  | 'school' | 'playground' | 'haberdashery' | 'notice-board' | 'street-lamp' | 'square-bench' | 'planter' | 'hand-pump'
  | 'milk-cart' | 'buggy' | 'hitching-post' | 'privy' | 'cart' | 'woodpile' | 'kiln' | 'trough' | 'salt-lick' | 'barrels'
  | 'herb-bed' | 'guava' | 'jar-table' | 'grindstone' | 'tool-rack' | 'wheelbarrow' | 'chopping-block' | 'wash-trough'
  | 'rain-barrel' | 'coffee-row' | 'drying-mat' | 'mortar' | 'yard-table' | 'sacks' | 'bread-table' | 'roses'
  | 'flower-tins' | 'doghouse';

/** What the church is made of, in the order it goes up. */
export type ChurchPart = 'walls' | 'roof' | 'towers' | 'bells' | 'floor' | 'paint';
export type Patron = 'sebastian' | 'anthony' | 'anne' | 'roch' | 'conception';

export interface Church {
  /** The saint the player chose. */
  readonly patron: Patron | null;
  /** The ground was marked. What was built stays built, even if the piece is moved or taken up. */
  readonly founded: boolean;
  /** All the work put into it so far. */
  readonly work: number;
  /** Farm year of the last quermesse that helped: once a year, whatever the saint. */
  readonly gave: number | null;
}

/** Made to last: a pair never wears out. */
export interface Shoes {
  /** Ready in the shop, waiting for feet. */
  readonly pairs: number;
  /** Families that already have theirs, by name, the first family too. */
  readonly shod: readonly string[];
  /** The family that is getting its first shoes, and the day it leaves with them. */
  readonly fitting: { readonly family: string; readonly until: number } | null;
  /** Shoes from here went down the road, so the muleteer comes more often. */
  readonly famous: boolean;
}

/** What the stream gave, by great luck. */
export interface Gems {
  /** In the box of the village. */
  readonly kept: number;
  /** Given to the saint. */
  readonly given: number;
  /** Just found: the player has not said what to do with it. */
  readonly fresh: boolean;
  /** The month of the last one, counted as `Year.months`. */
  readonly last: number | null;
}
/** What to do with a diamond. */
export type GemChoice = 'keep' | 'sell' | 'give';

/** What the village has done that becomes a patch on its quilt. */
export type Deed = 'harvest' | 'bread' | 'fish' | 'neighbour' | 'sao-joao' | 'shoes' | 'cheese' | 'wedding' | 'full-paiol' | 'coffee' | 'folia' | 'school' | 'whole'
  | 'church' | 'sweets' | 'pamonha' | 'trade' | 'baby' | 'plenty' | 'store' | 'secret' | 'five' | 'quermesse' | 'atelier' | 'thriving';
export interface Patch {
  readonly deed: Deed;
  /** The month it was sewn, counted as `Year.months`. Null for what was done before there was a quilt. */
  readonly at: number | null;
  /** The player has not seen it yet. */
  readonly fresh?: true;
}

/** Immutable plain data, safe for JSON. */
export interface Year {
  /** Draws the weather. The same seed always gives the same skies. */
  readonly seed: number;
  /** Whole months since the first October. */
  readonly months: number;
  /** Seconds into the month, from dawn. */
  readonly seconds: number;
  /** Days of the month already lived, 0 to 30. All of them pass in daylight. */
  readonly days: number;
  readonly family: Family;
  /** Also remembers fields that were taken down, in case they come back. */
  readonly fields: Readonly<Record<PieceId, Field>>;
  /** What the player chose for each garden. One that is not here grows a bit of everything. */
  readonly beds: Readonly<Record<PieceId, readonly GardenPlant[]>>;
  readonly lots: readonly Lot[];
  /** Paióis already announced as full. */
  readonly full: readonly PieceId[];
  /** Food past its time: for the pigs, and for the soil. */
  readonly feed: number;
  readonly manure: number;
  readonly meals: Meals;
  readonly lastMeals: Meals | null;
  /** What the family has already learned to make. */
  readonly made: readonly MadeFood[];
  /** Portions of each food gathered or made since the start, eaten or not. It never goes down. Fruit counts together. */
  readonly gathered: Readonly<Partial<Record<Food | 'fruit', number>>>;
  /** Pieces that opened so far, of those in `UNLOCKS`. They never close again. */
  readonly unlocked: readonly string[];
  /** Every kind of sweet and pickle already put in jars, the latest first. */
  readonly jars: readonly Jar[];
  /** Open wishes, oldest first. They never expire. */
  readonly wishes: readonly WishId[];
  readonly granted: readonly WishId[];
  /** The feast going on, already announced. */
  readonly feast: Feast | null;
  /** Someone already heard that this is a good place to live. */
  readonly neighbours: boolean;
  /** Months with a good table so far. */
  readonly goodMonths: number;
  readonly plentyMonths: number;
  /** Of the first family. */
  readonly standing: Standing;
  /** Families asking to come, by name. The player picks one, whenever they like. */
  readonly offers: readonly string[];
  readonly families: readonly Neighbour[];
  readonly goods: Goods;
  /** The muleteer is in the largo, and this is what he already bought on this visit. */
  readonly trader: Counter | null;
  /** The store has someone behind the counter, and this is what it already bought this month. */
  readonly store: Counter | null;
  readonly church: Church;
  readonly shoes: Shoes;
  readonly gems: Gems;
  /** In the order they were sewn. They never come off. Null in a village from before the quilt, until someone looks at what it has done. */
  readonly quilt: readonly Patch[] | null;
  /** Already announced, until the couple goes home. */
  readonly wedding: Wedding | null;
}

export type YearCommand =
  | { readonly do: 'plan'; readonly field: PieceId; readonly plan: Plan }
  /** Chooses what a garden grows. All of it, or nothing, is a bit of everything. */
  | { readonly do: 'beds'; readonly garden: PieceId; readonly plants: readonly GardenPlant[] }
  /** Says yes to one of the families that want to come. */
  | { readonly do: 'welcome'; readonly name: string }
  /** Closes a deal with the muleteer or in the store. */
  | { readonly do: 'trade'; readonly trade: Barter }
  /** Chooses the patron saint, which sets the month of the feast. */
  | { readonly do: 'patron'; readonly patron: Patron }
  /** Keeps a diamond, sells it to the buyer of stones or gives it to the saint. */
  | { readonly do: 'gem'; readonly choice: GemChoice }
  /** Looks at the new patches of the quilt. */
  | { readonly do: 'admire' };

export type YearResult =
  | { readonly ok: true; readonly year: Year }
  | { readonly ok: false; readonly problem: { readonly code: 'unknown' | 'bad-plan' | 'bad-trade' | 'no-gem' } };

/** Something worth showing. None of them asks for a hurry. */
export type YearEvent =
  | { readonly kind: 'month'; readonly month: Month; readonly table: TableLevel }
  | { readonly kind: 'sown'; readonly field: PieceId; readonly crop: Crop }
  | { readonly kind: 'ripe'; readonly field: PieceId; readonly crop: Crop }
  | {
      readonly kind: 'harvested';
      readonly field: PieceId;
      readonly crop: Crop;
      readonly amount: number;
    }
  | { readonly kind: 'paiol-full'; readonly paiol: PieceId }
  /** The first batch ever of a food made by hand. */
  | { readonly kind: 'first-made'; readonly food: MadeFood }
  /** The first jar of a kind. */
  | { readonly kind: 'first-jar'; readonly jar: Jar }
  /** Everyone gathers to salt, stuff and smoke. Only the work after it is ever shown. */
  | { readonly kind: 'pig-day' }
  /** `family` is the neighbour's name; without it, it is the first family. */
  | { readonly kind: 'wish'; readonly wish: WishId; readonly family?: string }
  | { readonly kind: 'granted'; readonly wish: WishId; readonly family?: string }
  /** From now on these can be built, the most important first. */
  | { readonly kind: 'unlocked'; readonly pieces: readonly string[] }
  | { readonly kind: 'feast'; readonly feast: Feast }
  | { readonly kind: 'portrait'; readonly year: number }
  | { readonly kind: 'neighbours' }
  /** The muleteer comes to the largo. He never asks for a hurry, and comes back in a few months. */
  | { readonly kind: 'trader' }
  | { readonly kind: 'offer'; readonly names: readonly string[] }
  | { readonly kind: 'arrived'; readonly family: string; readonly couple?: Pick<Wedding, 'bride' | 'groom'> }
  /** After the feast, two who married ask for a house. */
  | { readonly kind: 'own-house'; readonly wedding: Wedding }
  /** A baby. */
  /** The midwife was the one who helped, when there is one. */
  | { readonly kind: 'born'; readonly family: string; readonly person: Person; readonly midwife?: Person }
  /** The midwife goes to a house where a baby is on the way. */
  | { readonly kind: 'called'; readonly family: string; readonly midwife: Person }
  /** Two people are going to marry next month; and then it is the day. */
  | { readonly kind: 'engaged'; readonly wedding: Wedding }
  | { readonly kind: 'wedding'; readonly wedding: Wedding }
  /** A family does better than before. */
  | { readonly kind: 'step'; readonly standing: Standing; readonly family?: string }
  /** Neighbours come to help with a harvest. */
  | { readonly kind: 'mutirao'; readonly field: PieceId }
  /** The neighbours get together at a house with green corn. */
  | { readonly kind: 'pamonhada'; readonly house: PieceId }
  /** The ground of the church is marked, and later a part of it is ready. */
  | { readonly kind: 'founded' }
  | { readonly kind: 'raised'; readonly part: ChurchPart }
  /** Everyone goes to build the church. */
  | { readonly kind: 'church-day' }
  /** A family goes to the shoemaker's, and comes out with shoes on. */
  | { readonly kind: 'fitting'; readonly family: string }
  | { readonly kind: 'shod'; readonly family: string }
  /** A deed became a patch of the quilt. */
  | { readonly kind: 'patch'; readonly deed: Deed }
  /** Someone found a diamond in the stream. */
  | { readonly kind: 'diamond'; readonly family: string; readonly person: Person };

export type Feast = 'mass' | 'folia' | 'reis' | 'sao-joao' | 'quermesse' | 'wedding';

export type Mutable<T> = { -readonly [K in keyof T]: T[K] };
