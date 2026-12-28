/** An invented month for the landing page. 1 January 2026 is a Thursday. */
export const SAMPLE_MONTH = 'Sample month, January 2026';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface SampleDay {
  day: number;
  hindi: string;
  weekday: string;
  notes: string[];
  signs: number;
}

const NOTES: string[][] = [
  ['Feed Check done', 'Eggs 1,842'],
  ['Feed supplier visited', 'Vehicle washed'],
  ['Shed A disinfected', 'Eggs 1,838'],
  ['Water tank cleaned'],
  ['Vaccination, Shed A'],
  ['Waste composted'],
  ['Dr. Rajesh Kumar visited'],
  ['14 feed bags in'],
  ['Cold night, 11°C'],
  ['Vaccination, Shed B'],
  ['Eggs 1,849'],
  ['Shed C disinfected'],
  ['Egg buyer visited'],
  ['Water tank cleaned'],
  ['Fan 2 repaired'],
  ['Eggs 1,850'],
  ['Footbath filled'],
  ['Green droppings, 2 birds'],
  ['Green droppings, 5 birds', 'Gasping and coughing', 'Soft-shelled eggs'],
  ['Twisted neck, 4 birds', 'Water intake down 27%'],
  ['Birds huddling', 'Feed intake at 58%', 'Water intake down 38%'],
];

const SIGNS: Record<number, number> = { 18: 1, 19: 3, 20: 5, 21: 7 };
const THURSDAY = 4;

export const sampleDays: SampleDay[] = NOTES.map((notes, index) => ({
  day: index + 1,
  hindi: String(index + 1).replace(/\d/g, (digit) => '०१२३४५६७८९'[Number(digit)]),
  weekday: WEEKDAYS[(index + THURSDAY) % 7],
  notes,
  signs: SIGNS[index + 1] || 0,
}));
