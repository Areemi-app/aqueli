import { afterEach, describe, expect, it } from "vitest";
import { setLanguageForTests } from "../i18n/i18n";
import { countryHolidays } from "./countries";
import { hinduFeasts, type HinduFeast } from "./hindu";
import { TRADITIONS } from "./traditions";
import { holidaysBetween } from "./specialDays";

/** Calendrier hindou de référence pour New Delhi, de 2024 à 2030 (mois-jour). */
const REFERENCE: Partial<Record<HinduFeast, string>> = {
  sankranti: "01-15 01-14 01-14 01-15 01-15 01-14 01-14",
  vasant: "02-14 02-02 01-23 02-11 01-31 01-19 02-07",
  shivaratri: "03-08 02-26 02-15 03-06 02-23 02-11 03-02",
  holi: "03-25 03-14 03-04 03-23 03-11 03-01 03-20",
  ugadi: "04-09 03-30 03-19 04-07 03-27 04-14 04-03",
  vaisakhi: "04-13 04-14 04-14 04-14 04-13 04-14 04-14",
  rama: "04-17 04-06 03-26 04-15 04-03 04-23 04-12",
  hanuman: "04-23 04-12 04-02 04-20 04-09 04-28 04-18",
  bouddha: "05-23 05-12 05-01 05-20 05-08 05-27 05-17",
  ratha: "07-07 06-27 07-16 07-05 06-24 07-13 07-02",
  raksha: "08-19 08-09 08-28 08-17 08-05 08-23 08-13",
  janmashtami: "08-26 08-16 09-04 08-25 08-13 09-01 08-21",
  ganesh: "09-07 08-27 09-14 09-04 08-23 09-11 09-01",
  onam: "09-15 09-05 08-26 09-12 09-01 08-22 09-09",
  navaratri: "10-03 09-22 10-11 09-30 09-19 10-08 09-28",
  dussehra: "10-12 10-02 10-20 10-09 09-27 10-16 10-06",
  karva: "10-20 10-10 10-29 10-18 10-07 10-26 10-15",
  dhanteras: "10-29 10-18 11-06 10-27 10-15 11-04 10-24",
  diwali: "10-31 10-20 11-08 10-29 10-17 11-05 10-26",
  bhai: "11-03 10-23 11-11 10-31 10-19 11-07 10-28",
  chhath: "11-07 10-27 11-15 11-04 10-23 11-11 11-01",
  nanak: "11-15 11-05 11-24 11-14 11-02 11-21 11-10",
};

describe("Inde (demande GitHub n° 5)", () => {
  afterEach(() => setLanguageForTests("fr", null));

  it.each(Object.entries(REFERENCE))("calcule %s de 2024 à 2030", (feast, dates) => {
    const found = [2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => hinduFeasts(y)[feast as HinduFeast]?.slice(5));
    expect(found.join(" ")).toBe(dates);
  });

  it("trouve chaque fête une fois par an, à sa saison, jusqu'en 2060", () => {
    for (let y = 2000; y <= 2060; y++) {
      const feasts = hinduFeasts(y);
      for (const [name, day] of Object.entries(feasts)) expect(day?.slice(0, 4), `${name} ${y}`).toBe(String(y));
      expect(feasts.diwali! >= `${y}-10-12` && feasts.diwali! <= `${y}-11-16`, `Diwali ${feasts.diwali}`).toBe(true);
      expect(feasts.holi! >= `${y}-02-25` && feasts.holi! <= `${y}-03-31`, `Holi ${feasts.holi}`).toBe(true);
    }
  });

  it("donne les 17 jours fériés de la liste officielle 2027", () => {
    expect(countryHolidays("in", 2027).map((h) => h.day.slice(5)).join(" ")).toBe(
      "01-26 03-10 03-23 03-26 04-15 04-19 05-17 05-20 06-16 08-15 08-15 08-25 10-02 10-09 10-29 11-14 12-25",
    );
  });

  it("ne répète pas une fête déjà fériée, et décale les fêtes musulmanes comme le pays", () => {
    const days = holidaysBetween({ country: "in", zones: [], traditions: ["hindoue", "musulmane"] }, "2027-01-01", "2027-12-31");
    expect(days.filter((h) => h.name === "Diwali")).toHaveLength(1);
    expect(days.filter((h) => h.name === "Aïd al-Fitr").map((h) => h.day)).toEqual(["2027-03-10"]);
  });

  it("place Navaratri jusqu'à la veille de Dussehra", () => {
    const hindu = TRADITIONS.find((t) => t.id === "hindoue")!;
    expect(hindu.periods!(2027, "in")).toMatchObject([{ from: "2027-09-30", to: "2027-10-08" }]);
  });

  it("garde les fêtes juives quand l'interface n'est pas en français", () => {
    const count = () => TRADITIONS.find((t) => t.id === "juive")!.days(2027, "aucun").length;
    const french = count();
    setLanguageForTests("en", { Nisan: "Nissan", Tishri: "Tishrei" });
    expect(count()).toBe(french);
    expect(french).toBe(9);
  });
});
