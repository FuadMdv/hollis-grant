import { addDays, daysBetween, TODAY } from "@/lib/clock";
import type { Area, Matter, MatterRole, RecordEntry } from "@/lib/types";

/**
 * Older matters around the ones the story needs, so a check runs against a record of a believable size. All names are
 * put together from the lists below, always in the same way. A test makes sure that none of them matches an inquiry.
 */

const FIRST_NAMES = (
  "Adele Bruno Celia Dorian Edith Felix Gemma Hugo Imogen Jasper Keiko Lionel Mabel Nestor Opal Percy Renata Silas Thea Ulrich " +
  "Vera Wendell Xenia Yusuf Zelda Amos Bettina Cyrus Delphine Emil Flora Gideon Hester Ingrid Jonas Kirsten Lorenzo Miriam Nolan " +
  "Odette Pascal Ramona Stefan Talia Umar Viola Winston Yvette Alma Boris Clara Dmitri"
).split(" ");

const LAST_NAMES = (
  "Abernathy Balcombe Castellano Drummond Eastlake Fairbairn Galloway Haverford Ibsen Jankowski Kowalczyk Lombardi Mansfield Nakamura " +
  "Oyelaran Pemberton Quintero Rasmussen Sorensen Thackeray Underhill Valdivia Westbrook Yamada Zielinski Ashcombe Birchall Cardenas " +
  "Dufresne Ellingsen Fontaine Goldfarb Huxtable Iverson Jeppesen Kirkbride Lachance Mirzoyan Nordstrom Osgood Pellegrino Ravenscroft " +
  "Schofield Tarkowski Vandermeer Wojcik Yarborough"
).split(" ");

const COMPANY_WORDS = (
  "Ashgrove Beechcroft Coppergate Dunhaven Elmsworth Foxhollow Greyfield Hawksmoor Ironbridge Juniper Kingfisher Larchmont Mapleton " +
  "Norwood Oakridge Pinecrest Quillfeather Redfern Saltmarsh Thornbury Umberland Vinehall Willowmere Yewdale Amberline Bluestem " +
  "Cinderford Driftwood Emberley Fernbank Gladstone Heathrow Inkwell Jadestone Knollwood Lanternwood Millrace Nightingale Orchardson " +
  "Peregrine Quarrystone Rosemont Silverbirch Tamarack Verity Windermere"
).split(" ");

const TRADES = [
  "Bakery", "Roofing", "Textiles", "Books", "Dairy", "Tools", "Glass", "Travel", "Foods", "Paper", "Motors", "Optics", "Furniture",
  "Brewing", "Plumbing", "Records", "Flooring", "Catering", "Freight", "Pharmacy", "Lighting",
];
const DISTRICTS = ["Pilsen", "Uptown", "Beverly", "Edgewater", "Lincoln Square", "Bronzeville", "Avondale", "Bridgeport", "Hyde Park"];

const ATTORNEYS: Record<Area, string[]> = {
  employment: ["feld", "okafor", "sorel"],
  business: ["mercer", "grant", "rao", "brandt"],
  real_estate: ["calloway", "ibarra", "keane", "dunmore"],
};

/** The day each number was reached, year by year. The story's own matters lie on the same lines. */
const YEARS: Record<string, [number: number, day: string][]> = {
  2022: [[0, "2022-01-03"], [39, "2022-05-10"], [98, "2022-12-19"]],
  2023: [[0, "2023-01-03"], [52, "2023-04-18"], [114, "2023-09-11"], [142, "2023-12-18"]],
  2024: [[0, "2024-01-03"], [21, "2024-02-27"], [67, "2024-08-06"], [108, "2024-12-17"]],
  2025: [[0, "2025-01-03"], [18, "2025-02-18"], [43, "2025-05-22"], [90, "2025-11-12"], [101, "2025-12-18"]],
  2026: [[0, "2026-01-05"], [12, "2026-02-03"], [41, "2026-06-09"], [57, "2026-11-05"]],
};

function onWorkingDay(day: string) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return weekday === 6 ? addDays(day, -1) : weekday === 0 ? addDays(day, 1) : day;
}

function dayOf(number: number, anchors: [number, string][]) {
  const next = anchors.findIndex(([reached]) => reached >= number);
  const [[fromNumber, fromDay], [toNumber, toDay]] = [anchors[next - 1], anchors[next]];
  const share = (number - fromNumber) / (toNumber - fromNumber);
  return onWorkingDay(addDays(fromDay, Math.round(daysBetween(fromDay, toDay) * share)));
}

/** Matters under every third number that is still free. */
export function buildArchive(usedNumbers: string[]): { entries: RecordEntry[]; matters: Matter[] } {
  const entries: RecordEntry[] = [];
  const matters: Matter[] = [];
  let people = 0;
  let companies = 0;

  // The lists have lengths without a common factor, so walking through them side by side never repeats a pair.
  function person(id: string) {
    const name = `${FIRST_NAMES[(people * 7) % FIRST_NAMES.length]} ${LAST_NAMES[(people * 11 + 5) % LAST_NAMES.length]}`;
    people += 1;
    entries.push({ id, name, kind: "person", aliases: [] });
    return name;
  }
  function company(id: string) {
    const ending = ["", " LLC", " Inc.", " Co."][companies % 4];
    const name = `${COMPANY_WORDS[(companies * 5) % COMPANY_WORDS.length]} ${TRADES[(companies * 2) % TRADES.length]}`;
    companies += 1;
    entries.push({ id, name: name + ending, kind: "company", aliases: [] });
    return name;
  }

  function addMatter(number: string, openedOn: string) {
    const index = matters.length;
    const area = (["employment", "business", "real_estate", "business"] as const)[index % 4];
    const [clientId, otherId, relatedId] = ["client", "other", "related"].map((role) => `${number}-${role}`);
    const parties: [string, MatterRole][] = [[clientId, "client"]];

    const client = area === "business" ? company(clientId) : person(clientId);
    let title = `${client}, home purchase in ${DISTRICTS[index % DISTRICTS.length]}`;
    if (area !== "real_estate" || index % 3 === 0) {
      const other = area === "business" && index % 5 === 0 ? person(otherId) : company(otherId);
      parties.push([otherId, "adverse"]);
      title = `${client} v. ${other}`;
    }
    if (index % 2 === 0) {
      person(relatedId);
      parties.push([relatedId, index % 6 === 0 ? "witness" : "related"]);
    }

    const closedOn = onWorkingDay(addDays(openedOn, 90 + ((index * 67) % 420)));
    matters.push({
      id: `m-${number}`, number, title, area, openedOn,
      attorneyId: ATTORNEYS[area][index % ATTORNEYS[area].length],
      closedOn: closedOn < TODAY ? closedOn : null,
      parties: parties.map(([recordId, role]) => ({ recordId, role })),
    });
  }

  for (const [year, anchors] of Object.entries(YEARS)) {
    const last = anchors[anchors.length - 1][0];
    for (let n = 1; n <= last; n += 3) {
      const number = `${year}-${String(n).padStart(3, "0")}`;
      if (!usedNumbers.includes(number)) addMatter(number, dayOf(n, anchors));
    }
  }
  return { entries, matters };
}
