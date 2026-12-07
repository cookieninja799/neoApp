export type TermId =
  | "potentiallyHazardous"
  | "missDistance"
  | "closeApproach"
  | "neo"
  | "lunarDistance"
  | "lightTravelTime";

export interface TermContent {
  readonly id: TermId;
  readonly label: string;
  readonly explanation: string;
  readonly url: string;
  readonly linkLabel: string;
  /** An optional "more detail" link for expert readers, shown small after the first. */
  readonly secondaryUrl?: string;
  readonly secondaryLinkLabel?: string;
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
      "How far a NEO is from Earth at its Close approach, reported in lunar distances and kilometers.",
    url: "https://cneos.jpl.nasa.gov/ca/neo_ca_info.html",
    linkLabel: "NASA CNEOS: Close-Approach Data & Uncertainties",
  },
  closeApproach: {
    id: "closeApproach",
    label: "Close approach",
    explanation:
      "The moment a NEO passes nearest to Earth on a given pass, described by its Miss distance and speed. Astronomically close passages are still often millions of kilometers away.",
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
      "The average distance between Earth and the Moon, about 384,400 km (1 LD). The Scene draws it in true proportion by default, so a Miss distance of 10 LD sits ten times as far out as the Moon's orbit; where the page says its distances are compressed, they are not in true proportion.",
    url: "https://cneos.jpl.nasa.gov/glossary/LD.html",
    linkLabel: "NASA CNEOS Glossary: Lunar Distance (LD)",
  },
  lightTravelTime: {
    id: "lightTravelTime",
    label: "light travel time",
    explanation:
      "How long light takes to cross a distance. Light moves at about 299,792 km per second, so it covers one lunar distance in about 1.3 seconds. The page works it out from NASA's Miss distance.",
    url: "https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time",
    linkLabel: "NASA Science: How Does Webb See Back in Time?",
    secondaryUrl: "https://ssd.jpl.nasa.gov/horizons/manual.html",
    secondaryLinkLabel: "More detail: NASA JPL Horizons manual",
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
