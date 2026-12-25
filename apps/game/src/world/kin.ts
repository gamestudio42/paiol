import { ageOf, AGES, isMan } from '@paiol/ano';
import type { Family, Person } from '@paiol/ano';
import type { Who as Body } from '@paiol/gente-bichos';

/** Which body and clothes someone has, for `lookOf`. Who married into the house has the looks of another `family`. */
export interface Figure { readonly body: Body; readonly nth: number; readonly age?: number; readonly family?: string }

const growing = (p: Person): boolean => p.born !== undefined;
const adultBody = ({ kin }: Person): Body => {
  switch (kin) {
    case 'mother': case 'father': case 'grandmother': case 'grandfather': case 'uncle': return kin;
    default: return isMan({ kin }) ? 'father' : 'aunt';
  }
};

/** Brothers and sisters keep their colours as they grow, for it is their place among `people` that gives them. */
export function figureOf({ people }: Pick<Family, 'people'>, one: number, months: number): Figure {
  const person = people[one]!;
  const man = isMan(person);
  const age = ageOf(person, months);
  if (age === null) {
    const nth = people.slice(0, one).filter((p) => !growing(p) && adultBody(p) === adultBody(person)).length;
    // The first of two sisters is the woman of the house, in the clothes the family has for her.
    const body = person.kin === 'sister' || person.kin === 'aunt' ? (people.some((p) => p.kin === 'mother') || nth ? 'aunt' : 'mother') : adultBody(person);
    return { body, nth: Math.max(0, nth - (person.kin === 'sister' ? 1 : 0)) };
  }
  const { from } = person;
  const nth = from?.nth ?? people.slice(0, one).filter((p) => growing(p) && !p.from && isMan(p) === man).length;
  return { body: age >= AGES.youth ? (man ? 'lad' : 'lass') : man ? 'boy' : 'girl', nth, age: Math.max(0, age), ...(from ? { family: from.family } : {}) };
}
