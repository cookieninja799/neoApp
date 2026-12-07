import { describe, expect, it } from "vitest";
import {
  TERMS,
  TERM_LIST,
  getNeoJplLink,
  getTerm,
  type TermId,
} from "@/lib/terms";

const REQUIRED_TERM_IDS: readonly TermId[] = [
  "potentiallyHazardous",
  "missDistance",
  "closeApproach",
  "neo",
  "lunarDistance",
  "lightTravelTime",
];

const GLOSSARY_AVOID_PATTERNS: readonly RegExp[] = [
  /\bdangerous\b/i,
  /\bthreat\b/i,
  /\bmeteor\b/i,
  /\bspace rock\b/i,
  /\bdaily feed\b/i,
  /\bcurrent neos\b/i,
  /\bglobe\b/i,
  /\borbital visualization\b/i,
  /\bdashboard\b/i,
  /\bflyby\b/i,
  /\bnear miss\b/i,
  /\bdistance from earth\b/i,
  /\bcloseness\b/i,
];

function stripPotentiallyHazardous(text: string): string {
  return text.replace(/potentially hazardous/gi, "");
}

describe("terms content", () => {
  it("provides a non-empty label, explanation, and link label for every required term", () => {
    expect(TERM_LIST).toHaveLength(REQUIRED_TERM_IDS.length);

    for (const id of REQUIRED_TERM_IDS) {
      const term = getTerm(id);
      expect(term).toBe(TERMS[id]);
      expect(term.id).toBe(id);
      expect(term.label.trim().length).toBeGreaterThan(0);
      expect(term.explanation.trim().length).toBeGreaterThan(0);
      expect(term.linkLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it("links every term to an https NASA or JPL page", () => {
    for (const term of TERM_LIST) {
      expect(term.url.startsWith("https://")).toBe(true);
      expect(getNeoJplLink(term.url)?.href).toBe(term.url);
    }
  });

  it("avoids alarmist wording and glossary Avoid terms in all explanations", () => {
    for (const term of TERM_LIST) {
      for (const pattern of GLOSSARY_AVOID_PATTERNS) {
        expect(term.explanation).not.toMatch(pattern);
      }
      expect(stripPotentiallyHazardous(term.explanation)).not.toMatch(
        /\bhazardous\b/i
      );
    }
  });

  it("explains Potentially hazardous calmly as NASA's long-term orbit and size classification, not a danger on the day shown", () => {
    const explanation = TERMS.potentiallyHazardous.explanation;
    expect(explanation).toMatch(/NASA/i);
    expect(explanation).toMatch(/orbit/i);
    expect(explanation).toMatch(/size/i);
    expect(explanation).toMatch(/long term/i);
    expect(explanation).toMatch(/not a danger on the day shown/i);
    expect(explanation).not.toMatch(/\bimpact\b/i);
  });

  it("uses glossary wording for NEO and avoids unsourced Miss distance claims", () => {
    expect(TERMS.neo.explanation).toMatch(/close to Earth's orbit/i);
    expect(TERMS.missDistance.explanation).not.toMatch(/Earth's cent(er|re)/i);
  });

  it("explains light travel time as how long light takes to cross a distance, with a NASA link", () => {
    const term = TERMS.lightTravelTime;
    expect(term.label).toBe("light travel time");
    expect(term.explanation).toMatch(/how long light takes/i);
    expect(term.explanation).toMatch(/299,792/);
    expect(term.explanation).toMatch(/lunar distance/i);
    expect(new URL(term.url).hostname).toMatch(/(^|\.)nasa\.gov$/);
  });

  it("links light travel time to the general-reader explainer first, with the JPL Horizons manual as a second, expert link", () => {
    const term = TERMS.lightTravelTime;
    expect(term.url).toBe(
      "https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time"
    );
    expect(term.secondaryUrl).toBe(
      "https://ssd.jpl.nasa.gov/horizons/manual.html"
    );
    expect(term.secondaryLinkLabel?.trim().length).toBeGreaterThan(0);
    for (const href of [term.url, term.secondaryUrl!]) {
      expect(new URL(href).protocol).toBe("https:");
      expect(new URL(href).hostname).toMatch(/(^|\.)nasa\.gov$/);
    }
  });

  it("describes the lunar distance without calling it the Scene's yardstick, and says what the Scene does with it", () => {
    const explanation = TERMS.lunarDistance.explanation;
    expect(explanation).not.toMatch(/yardstick/i);
    expect(explanation).toMatch(/384,400 km/);
    expect(explanation).toMatch(/true proportion/i);
    expect(explanation).toMatch(/compressed/i);
    expect(explanation).not.toMatch(/to scale/i);
    expect(explanation).toMatch(/not in true proportion/i);
  });

  it("uses American spelling in all explanations", () => {
    for (const term of TERM_LIST) {
      expect(term.explanation).not.toMatch(
        /\b(kilometres|centre|neighbourhood)\b/i
      );
    }
  });
});

describe("getNeoJplLink", () => {
  it("returns an external https link for a valid NASA JPL URL", () => {
    const link = getNeoJplLink(
      "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2000433",
      "433 Eros"
    );

    expect(link).toEqual({
      href: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=2000433",
      label: "View 433 Eros on NASA JPL",
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });

  it("upgrades an http NASA JPL URL to https", () => {
    const link = getNeoJplLink("http://ssd.jpl.nasa.gov/sbdb.cgi?sstr=3542519");

    expect(link).toEqual({
      href: "https://ssd.jpl.nasa.gov/sbdb.cgi?sstr=3542519",
      label: "View on NASA JPL",
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });

  it("returns null for missing, malformed, unsafe, or non-NASA URLs", () => {
    expect(getNeoJplLink(undefined)).toBeNull();
    expect(getNeoJplLink(null)).toBeNull();
    expect(getNeoJplLink("")).toBeNull();
    expect(getNeoJplLink("not a url")).toBeNull();
    expect(getNeoJplLink("javascript:alert(1)")).toBeNull();
    expect(getNeoJplLink("https://example.com/neo/123")).toBeNull();
    expect(getNeoJplLink("https://evil-nasa.gov.example.com/neo")).toBeNull();
  });
});
