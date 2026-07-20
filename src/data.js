// ---------------------------------------------------------------
// ASSUMPTION WATCH — synthetic demo
// Pipeline: Registry -> Map -> Classify -> Weigh -> Act
// Core thesis: distinguish a surprise WITHIN the model (value
// update) from a change OF the model (assumption break).
// All wire items are synthetic recreations. Items marked "real
// basis" reconstruct actual MoSPI announcements (Feb 2026).
// ---------------------------------------------------------------

export const C = {
  ink: "#0F1620",
  panel: "#161F2B",
  panelHi: "#1C2836",
  line: "#2A3747",
  paper: "#E9EDF2",
  muted: "#8A98A8",
  dim: "#5D6B7C",
  breakRed: "#F0503C",
  updateBlue: "#4FA3E3",
  noneGray: "#77828F",
  gold: "#C9A24B",
  green: "#4DB58A",
};

export const MONO =
  'ui-monospace, "SF Mono", "Cascadia Code", "Roboto Mono", Consolas, monospace';
export const SANS =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';

export const MODEL_VIEW = {
  name: "India duration long — rates RV book",
  positions: [
    {
      id: "P1",
      desc: "Long IGB 7.18% 2033 (10y point)",
      exposure: "HIGH",
      depends: ["A1", "A3", "A4", "A5"],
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
      depends: ["A4"],
    },
  ],
};

export const INITIAL_ASSUMPTIONS = [
  {
    id: "A1",
    text: "GDP series measured on base year 2011-12, single-deflator method — growth prints comparable to history",
    status: "HOLDING",
  },
  {
    id: "A2",
    text: "CPI basket & weights from 2012 CES — inflation prints comparable; RBI target measured on this series",
    status: "HOLDING",
  },
  {
    id: "A3",
    text: "RBI reaction function: 4% CPI target ±2%, data-dependent easing bias",
    status: "HOLDING",
  },
  {
    id: "A4",
    text: "FY27 fiscal path & borrowing calendar as per Feb budget",
    status: "HOLDING",
  },
  {
    id: "A5",
    text: "EM local-bond index inclusion rules for IGBs unchanged (flow assumption)",
    status: "HOLDING",
  },
];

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
