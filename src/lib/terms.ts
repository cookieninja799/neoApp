export type TermId =
  | "potentiallyHazardous"
  | "missDistance"
  | "closeApproach"
  | "neo"
  | "lunarDistance";

export interface TermContent {
  readonly id: TermId;
  readonly label: string;
  readonly explanation: string;
  readonly url: string;
  readonly linkLabel: string;
}

export interface ExternalLink {
  readonly href: string;
  readonly label: string;
  readonly target: "_blank";
  readonly rel: "noopener noreferrer";
}

export const TERMS: Readonly<Record<TermId, TermContent>> = {
  potentiallyHazardous: {
    id: "potentiallyHazardous",
    label: "Potentially hazardous",
    explanation:
      "NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term and is not a danger on the day shown. NASA defines it as an Earth MOID (minimum orbit intersection distance) of 0.05 au (astronomical units, where 1 au is Earth's average distance from the Sun) or less and an absolute magnitude (a measure of intrinsic brightness used to estimate size) of 22.0 or less.",
    url: "https://cneos.jpl.nasa.gov/about/neo_groups.html",
    linkLabel: "NASA CNEOS: NEO Groups",
  },
  missDistance: {
    id: "missDistance",
    label: "Miss distance",
    explanation:
      "How far a NEO is from Earth at its Close approach, reported in lunar distances and kilometres.",
    url: "https://cneos.jpl.nasa.gov/ca/neo_ca_info.html",
    linkLabel: "NASA CNEOS: Close-Approach Data & Uncertainties",
  },
  closeApproach: {
    id: "closeApproach",
    label: "Close approach",
    explanation:
      "The moment a NEO passes nearest to Earth on a given pass, described by its Miss distance and speed. Astronomically close passages are still often millions of kilometres away.",
    url: "https://cneos.jpl.nasa.gov/ca/neo_ca_intro.html",
    linkLabel: "NASA CNEOS: NEO Earth Close Approaches",
  },
  neo: {
    id: "neo",
    label: "NEO",
    explanation:
      "A near-Earth object: an asteroid or comet whose orbit brings it close to Earth's orbit. The Scene shows the ones NASA lists for a given UTC day.",
    url: "https://cneos.jpl.nasa.gov/about/basics.html",
    linkLabel: "NASA CNEOS: NEO Basics",
  },
  lunarDistance: {
    id: "lunarDistance",
    label: "lunar distance",
    explanation:
      "The average distance between Earth and the Moon, about 384,400 km (1 LD). Used as the Scene's yardstick so Miss distances are easier to picture.",
    url: "https://cneos.jpl.nasa.gov/glossary/LD.html",
    linkLabel: "NASA CNEOS Glossary: Lunar Distance (LD)",
  },
};

export const TERM_LIST: readonly TermContent[] = Object.values(TERMS);

export function getTerm(id: TermId): TermContent {
  return TERMS[id];
}

function isNasaHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return normalized === "nasa.gov" || normalized.endsWith(".nasa.gov");
}

export function getNeoJplLink(
  nasaJplUrl: string | null | undefined,
  neoName?: string
): ExternalLink | null {
  const raw = nasaJplUrl?.trim();
  if (!raw) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  if (!isNasaHostname(parsed.hostname)) {
    return null;
  }

  parsed.protocol = "https:";

  const trimmedName = neoName?.trim();
  const label = trimmedName
    ? `View ${trimmedName} on NASA JPL`
    : "View on NASA JPL";

  return {
    href: parsed.toString(),
    label,
    target: "_blank",
    rel: "noopener noreferrer",
  };
}
