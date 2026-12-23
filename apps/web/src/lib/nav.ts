// The Atlas modules, arranged into seven navigation groups. `n` is the module's position in the site index.
export type Module = { n: number; href: string; title: string; purpose: string; icon: string };
export type NavGroup = { key: string; title: string; blurb: string; modules: Module[] };

const group = (key: string, title: string, blurb: string, modules: [href: string, title: string, purpose: string, icon: string][]) => ({ key, title, blurb, modules });

const GROUPS = [
  group("explore", "Explore", "Start here: the sector at a glance, by mode, by state and as a network of ideas.", [
    ["/overview", "National Overview", "Dated national measures in four separate panels", "LayoutDashboard"],
    ["/modes", "Seven Modes", "Air, road, water, transit, pipeline, freight rail and post", "Waypoints"],
    ["/atlas", "State Atlas", "State totals, Georgia, and a two-state comparison", "Map"],
    ["/sectors", "All 16 Sectors", "The directory of critical infrastructure sectors", "Layers"],
    ["/graph", "Knowledge Graph", "How ideas, rules and practices connect", "Share2"],
  ]),
  group("move", "Goods and People", "Follow one shipment, one load and one traveler.", [
    ["/freight", "Follow a Load", "One shipment, three legs, one count of the cargo", "Truck"],
    ["/passengers", "Passenger Journey", "People, journeys, boardings and miles", "TrainFront"],
    ["/dispatch", "Dispatch Workbench", "Compare fictional loads with exact money math", "Calculator"],
    ["/encyclopedia", "Encyclopedia", "Vehicles, infrastructure classes, services and cargo units", "Container"],
    ["/commodities", "Commodity Groups", "What kinds of goods move, by weight and value", "Package"],
    ["/glossary", "Glossary", "Plain definitions with an example and a common mistake", "BookA"],
  ]),
  group("numbers", "Numbers", "Statistics with a unit, a place, a period and a source.", [
    ["/statistics", "Trends", "Freight, passenger and infrastructure series", "BarChart3"],
    ["/economy", "Economy", "Output, prices, spending and capital", "TrendingUp"],
    ["/workforce", "Workforce", "Jobs, pay and occupations", "HardHat"],
    ["/industries", "Industry Codes", "NAICS transportation and warehousing categories", "Factory"],
    ["/environment", "Environment", "Emissions shares and how intensity works", "Leaf"],
    ["/ecosystem", "Who Does What", "Shippers, brokers, carriers, terminals and agencies", "Network"],
    ["/organizations", "Organizations", "Public agencies and bodies, with official links", "Landmark"],
  ]),
  group("protect", "Protection and Continuity", "Keeping records, services and people safe. Defensive guidance only.", [
    ["/dependencies", "Dependencies", "What transportation needs and who needs it", "GitBranch"],
    ["/technology", "Technology", "Business and support systems, explained", "Cpu"],
    ["/threats", "Threats to Records", "What can go wrong with data and paperwork", "ShieldAlert"],
    ["/defense", "Defense Practices", "Controls grouped by NIST CSF 2.0 function", "ShieldCheck"],
    ["/safety", "Safety Management", "How organizations look for problems early", "Siren"],
    ["/continuity", "Continuity", "Planning, a tabletop and recovery", "LifeBuoy"],
    ["/regulations", "Rules and Guidance", "Binding, proposed, superseded and guidance", "Scale"],
    ["/cases", "Historical Cases", "What official records say happened", "History"],
  ]),
  group("research", "Practice and Research", "Experiment with fictional numbers and find the literature.", [
    ["/lab", "Four Labs", "Bounded experiments you can check by hand", "FlaskConical"],
    ["/research", "Research Index", "Scholarly work on freight, transit and resilience", "BookOpen"],
  ]),
  group("learn", "Learn", "Courses, quizzes and things to share.", [
    ["/academy", "Academy", "Seven mode primers and seventeen skill courses", "GraduationCap"],
    ["/reports", "Reports and Sharing", "Save pages, build a brief, publish a collection", "FileText"],
  ]),
  group("data", "Data", "Where every number comes from, and how it is reviewed.", [
    ["/sources", "Sources and Methods", "Datasets, definitions, limits and exports", "Database"],
  ]),
];

let n = 0;
export const NAV: NavGroup[] = GROUPS.map((g) => ({ ...g, modules: g.modules.map(([href, title, purpose, icon]) => ({ n: ++n, href, title, purpose, icon })) }));

export const EXTRA_LINKS = [
  { href: "/assistant", title: "Ask the Atlas", purpose: "Answers from published Atlas pages, with sources", icon: "MessagesSquare" },
  { href: "/assessment", title: "Readiness Self-Check", purpose: "Private, voluntary questions in thirteen areas", icon: "ClipboardCheck" },
];

export const ALL_MODULES: Module[] = NAV.flatMap((g) => g.modules);

/** The stable sector entry. Every route is also served underneath it (see `rewrites` in next.config.ts). */
export const SECTOR_PREFIX = "/sectors/transportation-systems";
export function stripPrefix(pathname: string): string {
  if (pathname === SECTOR_PREFIX) return "/";
  return pathname.startsWith(SECTOR_PREFIX + "/") ? pathname.slice(SECTOR_PREFIX.length) : pathname;
}

export function findModule(raw: string): { group: NavGroup; module: Module } | null {
  const pathname = stripPrefix(raw);
  let best: { group: NavGroup; module: Module } | null = null;
  for (const group of NAV) for (const module of group.modules) {
    if (pathname === module.href || pathname.startsWith(module.href + "/")) {
      if (!best || module.href.length > best.module.href.length) best = { group, module };
    }
  }
  return best;
}
