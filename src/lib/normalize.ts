/** Endings that say what kind of company it is, not which company. */
const LEGAL_SUFFIXES = new Set([
  "llc", "inc", "incorporated", "corp", "corporation", "co", "company", "ltd", "limited", "lp", "llp", "pllc", "pc", "plc",
]);

/** Words a company adds or drops between its own legal entities. */
const LOOSE_WORDS = new Set(["holding", "holdings", "group", "partners", "enterprises", "ventures", "associates"]);

/** Too common to identify a company when it is the only word two names share. */
const COMMON_WORDS = new Set([
  "american", "national", "united", "first", "central", "chicago", "illinois", "midwest", "lakeshore", "north", "south",
  "east", "west", "city", "street", "harbor", "river", "park", "general", "capital", "global",
]);

const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "prof", "hon"]);
const GENERATIONS = new Set(["jr", "sr", "ii", "iii", "iv", "esq"]);

const NICKNAMES = [
  ["robert", "rob", "bob", "bobby", "robbie"], ["william", "will", "bill", "billy", "liam"],
  ["elizabeth", "liz", "beth", "betsy", "eliza", "lizzie"], ["richard", "rick", "dick", "rich", "ricky"],
  ["james", "jim", "jimmy", "jamie"], ["john", "jack", "johnny", "jon"], ["jonathan", "jon", "jonny"],
  ["michael", "mike", "mick", "mikey"], ["margaret", "maggie", "meg", "peggy", "greta"],
  ["katherine", "catherine", "kathryn", "kate", "katie", "kathy", "cathy"], ["thomas", "tom", "tommy"],
  ["daniel", "dan", "danny"], ["david", "dave"], ["joseph", "joe", "joey"], ["edward", "ed", "eddie", "ted", "ned"],
  ["theodore", "ted", "theo"], ["steven", "stephen", "steve"], ["christopher", "chris"], ["christina", "christine", "chris", "tina"],
  ["anthony", "tony"], ["andrew", "andy", "drew"], ["matthew", "matt"], ["nicholas", "nick"], ["patricia", "pat", "patty", "trish"],
  ["patrick", "pat"], ["jennifer", "jen", "jenny"], ["susan", "sue", "susie"], ["deborah", "debra", "deb", "debbie"],
  ["samuel", "sam"], ["samantha", "sam"], ["alexander", "alex", "sasha"], ["alexandra", "alex", "sasha", "sandra"],
  ["benjamin", "ben"], ["gregory", "greg"], ["kenneth", "ken", "kenny"], ["lawrence", "larry"], ["raymond", "ray"],
  ["ronald", "ron"], ["timothy", "tim"], ["victoria", "vicky", "tori"], ["rebecca", "becky"], ["abigail", "abby"],
  ["francis", "frank"], ["marc", "mark"], ["philip", "phillip", "phil"], ["jeffrey", "geoffrey", "jeff"],
];

export function areNicknames(a: string, b: string) {
  return NICKNAMES.some((group) => group.includes(a) && group.includes(b));
}

export const isCommonWord = (word: string) => COMMON_WORDS.has(word);

/** Lower case, no accents, "&" read as "and", punctuation gone. "L.L.C." becomes "llc". */
export function plainWord(word: string) {
  return word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

/** A word as it was written, next to the form it is compared in. */
export type Word = { shown: string; plain: string };

function wordsOf(name: string): Word[] {
  return name
    .trim()
    .split(/[\s,]+/)
    .map((shown) => ({ shown, plain: plainWord(shown) }))
    .filter((word) => word.plain);
}

export type CompanyName = { core: Word[]; ending: Word[] };

/** Splits a company name into the words that identify it and the ending that does not. */
export function parseCompany(name: string): CompanyName {
  const core = wordsOf(name);
  if (core.length > 1 && core[0].plain === "the") core.shift();
  const ending: Word[] = [];
  const strip = (from: Set<string>) => {
    while (core.length > 1 && from.has(core[core.length - 1].plain)) ending.unshift(core.pop()!);
  };
  strip(LEGAL_SUFFIXES);
  strip(LOOSE_WORDS);
  return { core, ending };
}

export type PersonName = { first: Word | null; middle: Word[]; last: Word; generation: Word | null };

/** Reads "Robert A. Chen", "Chen, Robert A." and "Mr. Chen". */
export function parsePerson(name: string): PersonName {
  const comma = name.indexOf(",");
  const afterComma = comma < 0 ? [] : wordsOf(name.slice(comma + 1));
  const isReversed = afterComma.some((word) => !GENERATIONS.has(word.plain));
  const ordered = isReversed ? `${name.slice(comma + 1)} ${name.slice(0, comma)}` : name;

  const words = wordsOf(ordered).filter((word) => !TITLES.has(word.plain));
  const generation = words.length > 1 ? words.find((word, i) => i > 0 && GENERATIONS.has(word.plain)) ?? null : null;
  const names = words.filter((word) => word !== generation);
  const last = names.pop() ?? { shown: name, plain: plainWord(name) };
  return { first: names.shift() ?? null, middle: names, last, generation };
}
