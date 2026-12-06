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
];

const GLOSSARY_AVOID_PATTERNS: readonly RegExp[] = [
  /\bdangerous\b/i,
  /\bdanger\b/i,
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
      const parsed = new URL(term.url);
      expect(parsed.protocol).toBe("https:");
      expect(
        parsed.hostname === "nasa.gov" || parsed.hostname.endsWith(".nasa.gov")
      ).toBe(true);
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

  it("explains Potentially hazardous calmly as NASA's long-term orbit and size classification", () => {
    const explanation = TERMS.potentiallyHazardous.explanation;
    expect(explanation).toMatch(/NASA/i);
    expect(explanation).toMatch(/orbit/i);
    expect(explanation).toMatch(/size/i);
    expect(explanation).toMatch(/long term/i);
    expect(explanation).toMatch(/day shown/i);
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
    const link = getNeoJplLink(
      "http://ssd.jpl.nasa.gov/sbdb.cgi?sstr=3542519"
    );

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
