import { afterEach, describe, expect, it } from "vitest";
import { weekdayHeads, weekdayInitials } from "./calendarNames";
import { setLanguageForTests } from "./i18n";

describe("noms du calendrier", () => {
  afterEach(() => setLanguageForTests("fr", null));

  it("donne les initiales des jours du lundi au dimanche, dans la langue de l'interface", () => {
    expect(weekdayInitials()).toEqual(["L", "M", "M", "J", "V", "S", "D"]);
  });

  it("donne les en-têtes de la vue mois dans la langue de l'interface (demande GitHub n° 6)", () => {
    expect(weekdayHeads()).toEqual(["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"]);
    setLanguageForTests("en", {});
    expect(weekdayHeads()).toEqual(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);
    setLanguageForTests("de", {});
    expect(weekdayHeads()).toEqual(["MO", "DI", "MI", "DO", "FR", "SA", "SO"]);
  });
});
