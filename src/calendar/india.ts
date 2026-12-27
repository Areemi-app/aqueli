/**
 * Inde : les 17 jours fériés du gouvernement central (« gazetted holidays », listes officielles
 * 2024 à 2027) et les fêtes hindoues. Chaque État y ajoute les siens, qui ne sont pas repris ici.
 */
import { addDays } from "../tasks/day";
import { at, easter, HUE, on, type Holiday } from "./holidays";
import { hinduFeasts, type HinduFeast } from "./hindu";
import { hijriId, lunarDays, MOON_NOTE } from "./lunar";
import { tr } from "../i18n/i18n";

const REGION_NOTE = tr("Date indicative : elle peut varier d'un jour selon la région.");

/** Nom et couleur de chaque fête, dans l'ordre de l'année. */
const LABELS: Record<HinduFeast, readonly [string, string]> = {
  sankranti: [tr("Makar Sankranti, Pongal"), HUE.ambre],
  vasant: [tr("Vasant Panchami"), HUE.jaune],
  shivaratri: [tr("Maha Shivaratri"), HUE.indigo],
  holi: [tr("Holi"), HUE.rose],
  ugadi: [tr("Ugadi, Gudi Padwa"), HUE.pomme],
  vaisakhi: [tr("Vaisakhi"), HUE.anis],
  rama: [tr("Rama Navami"), HUE.orange],
  mahavir: [tr("Mahavir Jayanti"), HUE.corail],
  hanuman: [tr("Hanuman Jayanti"), HUE.rouge],
  bouddha: [tr("Buddha Purnima"), HUE.jaune],
  ratha: [tr("Rath Yatra"), HUE.cyan],
  raksha: [tr("Raksha Bandhan"), HUE.prune],
  janmashtami: [tr("Janmashtami"), HUE.bleu],
  ganesh: [tr("Ganesh Chaturthi"), HUE.corail],
  onam: [tr("Onam"), HUE.vert],
  navaratri: [tr("Début de Navaratri"), HUE.pourpre],
  dussehra: [tr("Dussehra"), HUE.rouge],
  karva: [tr("Karva Chauth"), HUE.prune],
  dhanteras: [tr("Dhanteras"), HUE.jaune],
  diwali: [tr("Diwali"), HUE.ambre],
  bhai: [tr("Bhai Dooj"), HUE.rose],
  chhath: [tr("Chhath Puja"), HUE.orange],
  nanak: [tr("Guru Nanak Jayanti"), HUE.ciel],
};

/** Fêtes propres au jaïnisme, au bouddhisme et au sikhisme : fériées en Inde, absentes des fêtes hindoues. */
const OTHER_FAITHS: readonly HinduFeast[] = ["mahavir", "bouddha", "nanak"];

const feast = (year: number, id: HinduFeast, kind: Holiday["kind"]): Holiday[] => {
  const day = hinduFeasts(year)[id];
  return day ? [{ ...at(day, LABELS[id][0], LABELS[id][1], kind, REGION_NOTE), id: `inde-${id}` }] : [];
};

/** Fêtes hindoues de l'année (« Fêtes et traditions »). */
export const hinduDays = (year: number): Holiday[] =>
  (Object.keys(LABELS) as HinduFeast[]).filter((id) => !OTHER_FAITHS.includes(id)).flatMap((id) => feast(year, id, "fete"));

/** Navaratri : neuf nuits, du début à la veille de Dussehra. */
export function navaratri(year: number) {
  const { navaratri: from, dussehra } = hinduFeasts(year);
  return from && dussehra ? [{ name: tr("Navaratri"), detail: "", from, to: addDays(dussehra, -1), color: HUE.pourpre }] : [];
}

/** En Inde, la lune est observée un jour après le calendrier Umm al-Qura (années 2024 à 2027). */
export const INDIA_MOON_DELAY = 1;

const muslim = (year: number, month: number, day: number, name: string, color: string): Holiday[] =>
  lunarDays("islamic-umalqura", year, month, day).map((d) => ({ ...at(addDays(d, INDIA_MOON_DELAY), name, color, "ferie", MOON_NOTE), id: hijriId(month, day) }));

export function indianHolidays(y: number): Holiday[] {
  const national = (id: HinduFeast) => feast(y, id, "ferie");
  return [
    on(y, 1, 26, tr("Fête de la République"), HUE.orange),
    ...national("holi"),
    ...national("rama"),
    ...national("mahavir"),
    at(addDays(easter(y), -2), tr("Vendredi saint"), HUE.pourpre),
    ...national("bouddha"),
    on(y, 8, 15, tr("Fête de l'Indépendance"), HUE.vert),
    ...national("janmashtami"),
    on(y, 10, 2, tr("Gandhi Jayanti"), HUE.ardoise),
    ...national("dussehra"),
    ...national("diwali"),
    ...national("nanak"),
    on(y, 12, 25, tr("Noël"), HUE.emeraude),
    ...muslim(y, 10, 1, tr("Aïd al-Fitr"), HUE.emeraude),
    ...muslim(y, 12, 10, tr("Aïd al-Adha"), HUE.vert),
    ...muslim(y, 1, 10, tr("Achoura"), HUE.indigo),
    ...muslim(y, 3, 12, tr("Mawlid"), HUE.cyan),
  ];
}
