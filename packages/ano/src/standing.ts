import { CRAFTS, STEPS } from './numbers';
import { comfortsOf, hasTrade, TRADES, type Household } from './families';
import { amountOf } from './store';
import type { PieceId, Standing, Year } from './types';
import { comforts } from './wishes';

/** What a family knows how to make is at work and leaves some over. */
function doesWell(year: Year, { neighbour, farm }: Household): boolean {
  const made = neighbour ? CRAFTS[TRADES[neighbour.trade]]?.makes : undefined;
  if (neighbour && !made) return hasTrade(year, farm, neighbour.trade);
  // Any field gives rice: it takes more than that to prosper.
  return (made ? [made] : year.made.filter((food) => food !== 'white-rice')).some((food) => amountOf(year.lots, food) >= STEPS.thriving.made);
}

/** The step a family goes up to now, one at a time; null while it stays where it is. */
export function nextStep(year: Year, home: Household): Standing | null {
  const { standing, goodMonths, plentyMonths } = home.neighbour ?? year;
  if (standing === 'thriving') return null;
  const wishes = home.neighbour ? comfortsOf(home.neighbour, home.farm) : comforts(year, home.farm);
  if (standing === 'new') return goodMonths >= STEPS.settled.goodMonths && wishes >= STEPS.settled.wishes ? 'settled' : null;
  const { thriving } = STEPS;
  return plentyMonths >= thriving.plentyMonths && wishes >= thriving.wishes && doesWell(year, home) ? 'thriving' : null;
}

/** How the family of a house is doing. A house without a neighbour is the first family's. */
export const standingOf = (year: Pick<Year, 'families' | 'standing'>, house: PieceId | null): Standing =>
  year.families.find((f) => f.house !== null && f.house === house)?.standing ?? year.standing;
