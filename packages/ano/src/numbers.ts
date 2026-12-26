import type { Crop, Food, GardenPlant, Good, MadeFood, Month, Patron } from './types';

/** Every number to tune by playing lives here. Portions are what one person eats in a day. */

/** The only number to change for a slower or faster year: 5 minutes a month, an hour a year. */
export const SECONDS_PER_MONTH = 300;

/**
 * Each month is shown as one typical day of that month. Shares of the month, in order:
 * the month turns just before dawn.
 */
export const LIGHT = { dawn: 0.1, day: 0.6, dusk: 0.15, night: 0.15 } as const;

/** The work, the meals and the growth of a month happen in these steps, all in daylight. */
export const DAYS_PER_MONTH = 30;

export interface CropDefinition {
  /** Lists, because the windows cross the turn of the year. */
  readonly plant: readonly Month[];
  readonly harvest: readonly Month[];
  readonly growsFor: number;
  /** Portions per square metre in rich soil. */
  readonly gives: number;
  /** What one harvest does to the soil. */
  readonly soil: number;
  /** Stays in the ground until someone wants it. */
  readonly waits?: true;
}

export const CROPS: Readonly<Record<Crop, CropDefinition>> = {
  corn: { plant: [10, 11, 12], harvest: [3, 4, 5], growsFor: 150, gives: 8, soil: -0.25 },
  beans: {
    plant: [10, 11, 2, 3],
    harvest: [1, 2, 5, 6],
    growsFor: 90,
    gives: 3.5,
    soil: 0.12,
  },
  // Fixes the soil like beans do, and is dug up in the middle of the rains.
  peanut: { plant: [10, 11], harvest: [2, 3, 4], growsFor: 110, gives: 3.2, soil: 0.1 },
  // The purple cane of the back yards, cut a little at a time through the dry months.
  cane: { plant: [10, 11], harvest: [5, 6, 7, 8, 9, 10, 11], growsFor: 200, gives: 5, soil: -0.2, waits: true },
  pumpkin: { plant: [10, 11, 12], harvest: [3, 4, 5], growsFor: 105, gives: 5, soil: -0.1 },
  cassava: {
    plant: [10, 11],
    harvest: [5, 6, 7, 8, 9, 10, 11],
    growsFor: 180,
    gives: 6,
    soil: -0.15,
    waits: true,
  },
  // Upland rice, sown dry with the first rains, as in the hills of São Paulo. It needs no flooded ground.
  rice: { plant: [10, 11, 12], harvest: [3, 4], growsFor: 115, gives: 5, soil: -0.15 },
};

export interface GardenCycle {
  /** When it is sown, each time in the year. */
  readonly sow: readonly Month[];
  /** Months from seed to ripe, and months it is picked before the bed is cleared. */
  readonly grows: number;
  readonly lasts: number;
}
/** The garden goes round all year, and there is always something ripe. In the order the beds are filled. */
export const GARDEN: Readonly<Record<GardenPlant, GardenCycle>> = {
  lettuce: { sow: [2, 5, 8, 11], grows: 1.5, lasts: 1 },
  kale: { sow: [2], grows: 2.5, lasts: 9 },
  carrot: { sow: [3, 8, 12], grows: 2.4, lasts: 1 },
  tomato: { sow: [3, 9], grows: 2.6, lasts: 3 },
  eggplant: { sow: [9], grows: 2.8, lasts: 5.5 },
  'cherry-tomato': { sow: [8], grows: 2.4, lasts: 6.5 },
  oregano: { sow: [8], grows: 2, lasts: 9.6 },
  coriander: { sow: [1, 4, 7, 10], grows: 1.3, lasts: 1.2 },
  // Peppers bear for months on the same bush.
  chili: { sow: [9], grows: 2.8, lasts: 7 },
  'goat-pepper': { sow: [10], grows: 3, lasts: 6.5 },
};

export const SOIL = {
  poorest: 0.25,
  rest: 0.3,
  manure: 0.25,
  /** Portions of manure per square metre. */
  manurePerArea: 0.25,
  /** Rich enough to leave the manure for later. */
  enough: 0.9,
  /** Yield of the poorest soil imaginable; rich soil gives 1. */
  floor: 0.4,
  /** Yield when the crop is the same as the year before. */
  repeated: 0.8,
} as const;

export const WEEDS = { perDay: 1 / 50, from: 0.4, cost: 0.2 } as const;

/** Square metres one person does in a day. Tools never break and are never bought. */
export const WORK = { manure: 10, dig: 5, sow: 8, weed: 10, harvest: 4 } as const;
/** When a blacksmith lives nearby. */
export const GOOD_TOOLS = 1.5;

/** Life in months: loose in the house, in the paiol, in a raised paiol. */
export const LIFE: Readonly<Record<Food, { house: number; paiol?: number; raised?: number }>> = {
  corn: { house: 4, paiol: 10, raised: 18 },
  beans: { house: 4, paiol: 10, raised: 18 },
  peanut: { house: 5, paiol: 10, raised: 18 },
  // In its husk it keeps until the next harvest.
  rice: { house: 6, paiol: 13, raised: 18 },
  'white-rice': { house: 5 },
  'rice-pudding': { house: 0.5 },
  // Fried, it goes fast.
  fish: { house: 0.15 },
  // Whole pumpkins keep for months on a shelf.
  pumpkin: { house: 5, paiol: 7, raised: 9 },
  cane: { house: 0.5 },
  cassava: { house: 0.5 },
  greens: { house: 1 },
  chayote: { house: 1 },
  mango: { house: 1 },
  orange: { house: 1 },
  banana: { house: 1 },
  guava: { house: 0.7 },
  fig: { house: 0.7 },
  // Strung up to dry by the stove.
  pepper: { house: 4 },
  milk: { house: 0.5 },
  eggs: { house: 0.5 },
  flour: { house: 24 },
  sausage: { house: 12 },
  jerky: { house: 12 },
  cheese: { house: 6 },
  butter: { house: 3 },
  sweets: { house: 12 },
  cocada: { house: 2 },
  preserves: { house: 14 },
  coffee: { house: 14 },
  // Fresh meat lasts 15 days, and that is all.
  meat: { house: 0.5 },
  pamonha: { house: 0.5 },
  bread: { house: 0.5 },
  cake: { house: 0.5 },
  pie: { house: 0.5 },
};

export const PAIOL_PER_AREA = 20;
/** From here on the ears look dark. */
export const LOOKS_OLD = 0.7;

/** What came with the family in the ox cart. */
export const SUPPLIES: Readonly<Partial<Record<Food, number>>> = { corn: 160, beans: 120 };

/** Portions a day. */
export const GARDEN_PER_AREA = 0.05;
export const MILK_PER_AREA = 0.0125;
export const EGGS_PER_COOP = 1;
/** Peppers from a garden while they bear, how many times that when it grows little else, and what is picked from the wild cumari of the wayside. */
export const PEPPERS = { garden: 0.15, most: 3, wild: 0.06, months: [1, 2, 3, 4, 5, 6] as readonly Month[] } as const;

export interface TreeDefinition {
  readonly fruit: Food;
  readonly flowers: readonly Month[];
  readonly bears: readonly Month[];
  readonly perDay: number;
}

export const TREES: Readonly<Record<string, TreeDefinition>> = {
  'mango-tree': { fruit: 'mango', flowers: [7, 8], bears: [11, 12, 1], perDay: 1 },
  'orange-tree': { fruit: 'orange', flowers: [9, 10], bears: [5, 6, 7, 8], perDay: 0.7 },
  'chayote-vine': { fruit: 'chayote', flowers: [10, 11], bears: [12, 1, 2, 3, 4, 5, 6], perDay: 0.7 },
  'pumpkin-vine': { fruit: 'pumpkin', flowers: [11, 12, 1], bears: [2, 3, 4, 5, 6], perDay: 0.4 },
  guava: { fruit: 'guava', flowers: [10, 11], bears: [1, 2, 3], perDay: 0.8 },
  fig: { fruit: 'fig', flowers: [], bears: [12, 1, 2, 3], perDay: 0.6 },
  banana: {
    fruit: 'banana',
    flowers: [],
    bears: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    perDay: 0.3,
  },
};

export const PIGS = { eat: 2, manure: 0.5 } as const;
/** The yard only holds so much old food and manure. */
export const HEAP = 200;

export interface Recipe {
  readonly makes: MadeFood;
  /** Any of these, taken from the stock, whichever is oldest. */
  readonly from?: readonly Food[];
  /** What always stays for the table, of each food in `from`. */
  readonly leaves: number;
  /** Portions of raw food turned in a day with someone there. */
  readonly perDay: number;
  /** Portions made of each portion used. */
  readonly gives: number;
  /** Nobody makes more than this at once: the shelf is full. */
  readonly shelf: number;
  /** Uses this many of the coconuts of the muleteer a day, instead of food. */
  readonly coconuts?: number;
  /** A little of any of these goes in too. Without it, something else is made. */
  readonly with?: readonly Food[];
}
/** Portions of what goes `with` a batch. */
export const PINCH = 0.4;

export interface CraftDefinition extends Recipe {
  /** Made there too, first thing on one day out of `every`, or whenever there is nothing else to make. */
  readonly also?: readonly (Recipe & { readonly every: number; readonly on: number })[];
  /** The animal or the plot it lives from: any of these will do. */
  readonly needs?: readonly string[];
  /** Only in these months. */
  readonly months?: readonly Month[];
  /** Only on these days of the month, all hands together. */
  readonly days?: readonly [number, number];
  /** Water does the work. */
  readonly alone?: true;
}

/** What goes in a cake, and in a pie. */
const CAKE: readonly Food[] = ['eggs', 'milk'];
const PIE: readonly Food[] = ['guava', 'fig', 'banana', 'orange', 'mango', 'pumpkin'];

/** The months of the pig day and of the salted beef are the cool, dry ones, when meat keeps. */
export const CRAFTS: Readonly<Record<string, CraftDefinition>> = {
  smokehouse: { makes: 'sausage', leaves: 0, perDay: 40, gives: 1, shelf: 180, needs: ['pigsty'], months: [5, 7], days: [11, 14] },
  'jerky-rack': { makes: 'jerky', leaves: 0, perDay: 20, gives: 1, shelf: 90, needs: ['pasture'], months: [4, 8], days: [18, 21] },
  monjolo: { makes: 'flour', from: ['corn', 'cassava'], leaves: 20, perDay: 3, gives: 1.15, shelf: 45, alone: true, also: [{ makes: 'white-rice', from: ['rice'], leaves: 0, perDay: 8, gives: 1, shelf: 80, every: 3, on: 1 }] },
  dairy: { makes: 'cheese', from: ['milk'], leaves: 0.4, perDay: 6, gives: 1, shelf: 60, needs: ['pasture'], also: [{ makes: 'butter', from: ['milk'], leaves: 0.4, perDay: 6, gives: 0.6, shelf: 24, every: 3, on: 2 }] },
  'sweet-kitchen': {
    makes: 'sweets', from: ['guava', 'fig', 'mango', 'orange', 'banana', 'pumpkin', 'peanut', 'cane'], leaves: 2, perDay: 6, gives: 1.1, shelf: 70,
    also: [
      { makes: 'preserves', from: ['pepper', 'chayote', 'greens'], leaves: 0.5, perDay: 3, gives: 1, shelf: 40, every: 4, on: 1 },
      { makes: 'cocada', coconuts: 1, leaves: 0, perDay: 3, gives: 1, shelf: 16, every: 4, on: 3 },
    ],
  },
  // Coffee is picked ripe from the bushes at the edge of the woods and dried in the sun.
  'coffee-yard': { makes: 'coffee', leaves: 0, perDay: 4, gives: 1, shelf: 80, months: [5, 6, 7, 8, 9] },
  // The butcher shares out what the families raise. Only the counter is ever shown.
  // Bread most days, and a cake or a pie when there are eggs or fruit at hand.
  bakery: {
    makes: 'bread', from: ['flour'], leaves: 3, perDay: 1.6, gives: 1.6, shelf: 18,
    also: [
      { makes: 'cake', from: ['flour'], with: CAKE, leaves: 3, perDay: 1.6, gives: 1.6, shelf: 10, every: 3, on: 1 },
      { makes: 'pie', from: ['flour'], with: PIE, leaves: 3, perDay: 1.6, gives: 1.6, shelf: 8, every: 6, on: 5 },
    ],
  },
  butchery: { makes: 'meat', leaves: 0, perDay: 3, gives: 1, shelf: 16, needs: ['pasture', 'pigsty'] },
};
/**
 * What a house makes in its own kitchen, now and then: a cheese and a bit of butter where there is a cow, and cocada
 * while there is coconut. Days are those of the month.
 */
export const HOMEMADE = {
  cheese: { days: [4, 14, 24], milk: 2.5, leaves: 0.3, gives: 1, most: 5 },
  butter: { days: [9, 19, 29], milk: 2, leaves: 0.3, gives: 0.6, most: 3 },
  cocada: { days: [2, 17], coconuts: 1, gives: 3, most: 4 },
} as const;
/** What comes out of the clay oven of a yard, now and then, where there is flour. Days are those of the month. */
export const OVEN: { readonly flour: number; readonly leaves: number; readonly gives: number; readonly most: number; readonly bakes: readonly { readonly makes: MadeFood; readonly days: readonly number[]; readonly with?: readonly Food[] }[] } = {
  flour: 1.5, leaves: 3, gives: 1.6, most: 5,
  bakes: [{ makes: 'bread', days: [5, 15, 25] }, { makes: 'cake', days: [10, 21], with: CAKE }, { makes: 'pie', days: [27], with: PIE }],
};
/**
 * Rice dries in the yard of one house for these days of the month and is pounded by hand, up to `most` ready for the pot.
 * On `day` of a month with a feast some of it is cooked in milk: `rice` of each house. Portions; guesses, to tune by playing.
 */
export const RICE = { days: [4, 14], perDay: 8, most: 80, pudding: { day: 20, rice: 2, gives: 1.5, most: 24 } } as const;
/** Coconuts in the ox cart of the first family, in a sack of the muleteer, and the most the village keeps. */
export const COCONUT = { cart: 6, sack: 8, most: 12 } as const;
/** Days of the month when the cow is milked where it can be seen. */
export const MILKING: readonly (readonly [number, number])[] = [[3, 10], [17, 24]];

/** People stay this many days at one craft before going to another. */
export const CRAFT_TURN = 3;

/** How the village grows. All guesses, to tune by playing. */
export const VILLAGE = {
  /** Families besides the first. */
  most: 11,
  /** With this many neighbours the woods open for the first time, for the second and for the third. */
  clearings: [2, 5, 8],
  goodMonths: 3,
  /** Months between one arrival and the next invitation. */
  gap: 2,
  /** Portions that come in the ox cart. */
  supplies: { corn: 80, beans: 60 },
  /** Share of a neighbour's meals that comes from what the village has to spare. */
  share: 0.25,
  /** Days of food that always stay for the first family. */
  reserve: 60,
  /** Days of the month when neighbours help with a harvest. */
  mutirao: [8, 15],
  /** A specialist works faster and keeps more on the shelf. */
  skill: 1.5,
  shelf: 2,
} as const;

/**
 * What takes a family to each step: months of table, things around the house that it wished for, and
 * for the last one portions of what it knows how to make. Guesses, to tune by playing.
 */
export const STEPS = {
  settled: { goodMonths: 3, wishes: 5 },
  thriving: { plentyMonths: 6, wishes: 12, made: 20 },
} as const;

/**
 * The muleteer: when he comes, what he buys and what he brings. No mules in the mud of the heavy rains.
 * He buys in packs, up to `packs` of each food or its own `most`, and never what the table needs (`keep`). All guesses.
 */
export const TRADER: {
  readonly months: readonly Month[];
  readonly pack: number;
  readonly packs: number;
  readonly buys: Readonly<Partial<Record<Food, { readonly coins: number; readonly keep: number; readonly most?: number }>>>;
  readonly brings: Readonly<Partial<Record<Good, number>>>;
  /** How much more food is made, and kept ready, with iron pots in every house. */
  readonly pots: number;
  /** Months of one sack, and the most the village keeps. */
  readonly purse: number;
  readonly saltLasts: number;
  readonly saltMost: number;
  /** With salt, meat and cheese age this much slower. */
  readonly salted: number;
} = {
  months: [4, 8, 11],
  pack: 10,
  packs: 2,
  buys: {
    cheese: { coins: 4, keep: 15 },
    butter: { coins: 4, keep: 8 },
    sweets: { coins: 4, keep: 15 },
    preserves: { coins: 4, keep: 12 },
    coffee: { coins: 5, keep: 20 },
    sausage: { coins: 5, keep: 40 },
    jerky: { coins: 5, keep: 25 },
    flour: { coins: 2, keep: 15 },
    corn: { coins: 1, keep: 100, most: 8 },
  },
  /** Coins that the family has put by when it arrives, so the first visit already brings something. */
  purse: 8,
  brings: { iron: 14, cloth: 9, salt: 2, leather: 8, shoes: 12, coconut: 4 },
  pots: 1.4,
  saltLasts: 6,
  saltMost: 12,
  salted: 0.5,
};

/**
 * The store: buys a little of everything each month, for what the muleteer pays, and sells what he left there for a
 * bit more. Guesses too.
 */
export const STORE: { readonly packs: number; readonly sells: Readonly<Partial<Record<Good, number>>> } = {
  packs: 1,
  sells: { lamp: 10, cloth: 12, iron: 18, salt: 3, leather: 10, coconut: 5 },
};

/** Hides from the pasture, or from the butcher, turn into leather. One leather makes one pair. Guesses too. */
export const LEATHER = {
  perDay: 0.3,
  /** With a butcher there are more hides. */
  butcher: 1.6,
  /** And better cuts go to the smokehouse and to the jerky rack. */
  cuts: 1.25,
  most: 24,
  /** What the muleteer brings at a time. */
  bale: 8,
} as const;

export const SHOES = {
  perDay: 0.35,
  most: 30,
  /** Days that a family takes to go to the shop and come out with shoes on. */
  fitting: 7,
  /** Pairs in a pack for the road, and what they pay for it. */
  pack: 5,
  coins: 9,
  /** What the muleteer brings at a time while there is no shoemaker here. */
  load: 5,
  /** Once the shoes are known, the muleteer also comes in these months. */
  fame: [6, 9],
} as const;

/** Days of cassava or cane taken at a time. */
export const FIELD_BASKET = 4;

export const TABLE = {
  good: { kinds: 3, share: 0.6 },
  plenty: { kinds: 5, share: 0.95 },
} as const;

export const OPEN_WISHES = 3;
/** Metres from the trunk to the bench. */
export const SHADE = 4;

/**
 * Chances of each sky: `storm` is the share of the rain that comes with thunder, `mist` is for
 * dawn. Drawn by hand from the usual wet summer and dry winter of the region.
 */
export const CLIMATE: Readonly<
  Record<Month, { rain: number; storm: number; cloud: number; mist: number }>
> = {
  1: { rain: 0.55, storm: 0.5, cloud: 0.25, mist: 0 },
  2: { rain: 0.45, storm: 0.5, cloud: 0.25, mist: 0 },
  3: { rain: 0.35, storm: 0.35, cloud: 0.25, mist: 0.1 },
  4: { rain: 0.15, storm: 0.1, cloud: 0.2, mist: 0.25 },
  5: { rain: 0.08, storm: 0, cloud: 0.2, mist: 0.6 },
  6: { rain: 0.04, storm: 0, cloud: 0.15, mist: 0.7 },
  7: { rain: 0.03, storm: 0, cloud: 0.1, mist: 0.6 },
  8: { rain: 0.03, storm: 0, cloud: 0.1, mist: 0.2 },
  9: { rain: 0.12, storm: 0.3, cloud: 0.25, mist: 0 },
  10: { rain: 0.3, storm: 0.4, cloud: 0.25, mist: 0 },
  11: { rain: 0.4, storm: 0.4, cloud: 0.25, mist: 0 },
  12: { rain: 0.5, storm: 0.5, cloud: 0.25, mist: 0 },
};
/** Share of the month to go from one sky to the next. */
export const WEATHER_BLEND = 0.04;

/** Green corn is picked before it dries, once a year, and the neighbours make pamonha together. Guesses. */
export const PAMONHADA = {
  month: 2,
  /** Days of work. The evening after them is for eating. */
  days: [21, 30],
  /** Growth from which the ears are full: corn sown until December gets there in time. */
  green: 0.4,
  /** Portions that one person turns into pamonha in a day, and the most a field gives in a day. */
  hand: 1,
  share: 0.015,
} as const;

/** Seconds of the year for the shortest song at a door, and what the folia keeps for setbacks on the way. Guesses. */
export const FOLIA = { song: 8, spare: 4 } as const;

/** The midwife and the healer, in days of the month. Guesses. */
export const CARE = {
  /** The midwife goes to the house on this day of the month before a birth, and stays until the baby comes. */
  called: 24,
  /** Neighbours come to see the baby. */
  visits: [3, 9],
  /** The healer goes to one of the houses. */
  blessing: [11, 16],
  /** One family goes to the house of another for coffee and a talk; it may be a long walk. In a village with this many houses, two do. */
  company: [15, 25],
  crowded: 7,
  /** She sees to her herbs. */
  herbs: [[0, 3], [16, 17], [25, 29]],
  /** Months before the birth from which it shows. */
  shows: 5,
} as const;

/** Weddings, one at a time. Guesses. */
export const WEDDING = {
  /** Neither mud nor another big feast. */
  months: [5, 9] as readonly Month[],
  /** Months from one couple going home to the next wedding. */
  gap: 11,
  grown: 18,
  /** From this age on, who has nobody in the village marries someone from a farm nearby. */
  waits: 19,
  /** The day everyone starts out for the church. */
  day: 22,
  /** Months from the wedding to each baby. */
  babies: [11, 34],
  /** Houses of couples, besides the families that come from outside, and how many people must stay in each house they leave. */
  houses: 3,
  company: 2,
  /** With this many people in the village, nobody else comes and no more babies are on the way. */
  most: 72,
} as const;

/** Years here after which the first grey hairs show, then white ones, a bent back and a cane. Guesses. */
export const AGING = { grey: 3, white: 8, old: 14, cane: 16, elder: 2 } as const;

/** Months when a priest comes by a place that only has a chapel. Christmas always has its mass. */
export const MASS_AT_CHAPEL: readonly Month[] = [4, 8];

/** A paiol that was full is only announced again after emptying below this. */
export const FULL_AGAIN = 0.8;

/** The church goes up part by part. Guesses, to tune by playing. */
export const CHURCH = {
  /** Work that each part takes. */
  part: 18,
  /** Days of the month when whoever has no field work goes there to help. */
  days: [18, 24],
  /** Work of one person in one day. */
  hand: 0.1,
  /** What a quermesse raises, and the most that the stalls may add. */
  feast: 4,
  stalls: 8,
} as const;

/** Washing at the stream. Guesses, to tune by playing. */
export const STREAM = {
  /** Days of the month when the women take the clothes there, and the most houses that go at a time. */
  washing: [[5, 11], [20, 27]],
  houses: 3,
  /** With more rain than this everyone stays home. */
  rain: 0.15,
  /** A field on the low ground gives this much more rice, and rice does not tire it. */
  rice: 1.4,
} as const;

/** Fishing for lambari, and the fish of Lent. Guesses, to tune by playing. */
export const FISHING = {
  /** From this day until this much of the dusk, so that everyone is home for supper. */
  from: 23,
  until: 0.5,
  houses: 2,
  children: 2,
  /** With more rain than this everyone stays home. */
  rain: 0.15,
  /** Portions a day from each rod. */
  perRod: 0.6,
  /** What each one eats of it in a day, beside everything else, and for how many days it is fried ahead: none is left to spoil. */
  bite: 0.2,
  ahead: 3,
  lent: [2, 3] as readonly Month[],
} as const;

/** A diamond in the gravel is great luck: a chance each month, on this day, and never two close together. Guesses. */
export const DIAMOND = { day: 23, chance: 0.045, from: 8, gap: 18, coins: 40, church: 18 } as const;

/** The saint gives the month of the feast. */
export const PATRONS: Readonly<Record<Patron, Month>> = { sebastian: 1, anthony: 6, anne: 7, roch: 8, conception: 12 };

/** Neighbours who live here when the village gets its patch of five families. A guess. */
export const QUILT = { families: 5 } as const;
