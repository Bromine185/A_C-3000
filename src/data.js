// ---------------------------------------------------------------
// ASSUMPTION WATCH — synthetic demo
//
// Pipeline: INGEST -> SCAN bank -> WEIGH materiality -> (DEEP?) -> VERDICT
//
// Core thesis: distinguish a surprise WITHIN the model (value update)
// from a change OF the model (assumption break). Cheap screen on
// everything; the expensive engine only where it matters.
//
// All wire items are synthetic recreations. Items marked "real basis"
// reconstruct actual MoSPI announcements (Feb 2026).
// ---------------------------------------------------------------

export const C = {
  bg: "#0A0C0F",
  field: "#0E1116",
  line: "#1E242C",
  paper: "#E9ECF0",
  muted: "#8B95A1",
  dim: "#59636E",
  red: "#E8503A",
  blue: "#7CA8CE",
  gray: "#77828F",
  gold: "#C0A468",
  green: "#59B389",
};

export const MONO =
  'ui-monospace, "SF Mono", "Cascadia Code", "Roboto Mono", Consolas, monospace';
export const SANS =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';

// ----------------------------- the bank --------------------------

export const INITIAL_ASSUMPTIONS = [
  {
    id: "A1",
    short: "GDP measurement regime",
    text: "GDP series on base year 2011-12, single-deflator method — growth prints comparable to history",
    status: "HOLDING",
  },
  {
    id: "A2",
    short: "CPI basket & weights",
    text: "CPI basket & weights from 2012 CES — inflation prints comparable; RBI target measured on this series",
    status: "HOLDING",
  },
  {
    id: "A3",
    short: "RBI reaction function",
    text: "4% CPI target ±2%, data-dependent easing bias",
    status: "HOLDING",
  },
  {
    id: "A4",
    short: "Fiscal path",
    text: "FY27 fiscal path & borrowing calendar as per Feb budget",
    status: "HOLDING",
  },
  {
    id: "A5",
    short: "Index inclusion rules",
    text: "EM local-bond index inclusion rules for IGBs unchanged (flow assumption)",
    status: "HOLDING",
  },
  {
    id: "A6",
    short: "FX regime",
    text: "RBI managed float continues — no step change in intervention policy",
    status: "HOLDING",
  },
  {
    id: "A7",
    short: "Global beta",
    text: "IGB moves dominated by local factors; beta to UST ~0.3",
    status: "HOLDING",
  },
  {
    id: "A8",
    short: "Data cadence",
    text: "Statistical-office release calendar & revision policy unchanged",
    status: "HOLDING",
  },
];

// ----------------------------- the book --------------------------

export const MODEL_VIEW = {
  name: "India duration long — rates RV book",
  positions: [
    {
      id: "P1",
      desc: "Long 10y IGB benchmark (2036 maturity)",
      exposure: "HIGH",
      depends: ["A1", "A3", "A4", "A5", "A7"],
    },
    {
      id: "P2",
      desc: "Receive 5y INR OIS",
      exposure: "HIGH",
      depends: ["A2", "A3"],
    },
    {
      id: "P3",
      desc: "Short USDINR fwd (hedge)",
      exposure: "LOW",
      depends: ["A4", "A6"],
    },
  ],
};

// ----------------------------- the wire --------------------------

export const WIRE = [
  {
    id: "N1",
    source: "STAT OFFICE",
    cadence: "SLOW / DECADAL",
    reliability: "OFFICIAL",
    realBasis: true,
    headline:
      "MoSPI releases new national accounts series: base year moves 2011-12 → 2022-23; double deflation adopted; FY25 growth revised 6.5% → 7.1%",
  },
  {
    id: "N2",
    source: "NEWSWIRE",
    cadence: "FAST / QUARTERLY",
    reliability: "OFFICIAL",
    realBasis: false,
    headline: "India Q1 GDP prints 7.2% y/y vs 7.4% consensus",
  },
  {
    id: "N3",
    source: "STAT OFFICE",
    cadence: "SLOW / DECADAL",
    reliability: "OFFICIAL",
    realBasis: true,
    headline:
      "MoSPI: CPI base year to move to 2024; new basket weights drawn from CES 2023-24",
  },
  {
    id: "N4",
    source: "CENTRAL BANK",
    cadence: "SCHEDULED",
    reliability: "OFFICIAL",
    realBasis: false,
    headline:
      "RBI cuts repo 25bp; statement retains 4% CPI target, reiterates data-dependence",
  },
  {
    id: "N5",
    source: "SOCIAL",
    cadence: "INSTANT",
    reliability: "UNVERIFIED",
    realBasis: false,
    headline:
      "Viral post claims GDP numbers are 'cooked' and real growth is nearer 4%",
  },
  {
    id: "N6",
    source: "INDEX PROVIDER",
    cadence: "SLOW / CONSULTATION",
    reliability: "OFFICIAL",
    realBasis: false,
    headline:
      "Index provider opens consultation on capping EM local-bond index country weights",
  },
];
