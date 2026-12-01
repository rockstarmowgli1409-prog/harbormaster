/** Frozen desk clock so the walkthrough does not rot with the calendar. */
export const DESK_DATE = "2026-12-01";
export const DESK_DATE_LABEL = "1 Dec 2026";

export type Chunk = {
  id: string;
  doc: string;
  section: string;
  text: string;
};

export type GoldQuestion = {
  id: string;
  question: string;
  chunkId: string;
  /** What this question is designed to expose. */
  trap: string;
};

export const CHUNKS: Chunk[] = [
  {
    id: "msc-reefer-free",
    doc: "Tariff schedule 2026",
    section: "MSC refrigerated free time",
    text: "A forty-foot powered unit on the MSC service is allowed three calendar days from the day after discharge. After that, the daily box charge is 185 dollars. The clock includes weekends.",
  },
  {
    id: "msc-dry-free",
    doc: "Tariff schedule 2026",
    section: "MSC dry free time",
    text: "Dry twenty- and forty-foot boxes on the MSC service are allowed five calendar days from the day after discharge. The daily box charge after that is 95 dollars.",
  },
  {
    id: "cosco-dry",
    doc: "Tariff schedule 2026",
    section: "COSCO dry free time",
    text: "Dry boxes on the COSCO service are allowed four working days from the day after discharge. Weekends and listed holidays do not count. The daily box charge after that is 110 dollars.",
  },
  {
    id: "reefer-power",
    doc: "Tariff schedule 2026",
    section: "Reefer electricity",
    text: "The supply charge for a live refrigerated box is 62 dollars per calendar day, starting on the day of discharge. It is billed even during the free-time window. It is not the same line as the box charge.",
  },
  {
    id: "wharfage",
    doc: "Tariff schedule 2026",
    section: "Wharfage",
    text: "Wharfage is 4.40 dollars per tonne, or 1.10 per cubic metre, whichever is greater, and is due on the vessel. It is not a storage line and it does not change how long a box may sit.",
  },
  {
    id: "yard-mscu",
    doc: "Yard standing orders",
    section: "Live box MSCU4829103",
    text: "Forty-foot live box. Row C, slot C-14. Discharged Saturday 28 November 2026. Set point minus 18. Last probe at 02:11 read minus 11. Alarm is open. The pre-trip certificate is not on the file. Do not release to the trucker until the certificate is attached.",
  },
  {
    id: "yard-cosu",
    doc: "Yard standing orders",
    section: "Dry box COSU2201844",
    text: "Twenty-foot dry box on the COSCO service. Row A, slot A-02. Discharged Friday 20 November 2026 at 16:40. No hold. Still in the yard on the desk date. Invoice 8841 claims six demurrage days and is dated 30 November 2026.",
  },
  {
    id: "yard-rows",
    doc: "Yard standing orders",
    section: "Row map",
    text: "Row A is dry import. Row B is dry export. Row C is live refrigerated. Row D is empties. Shed B is not a yard row. It is the dangerous-goods building.",
  },
  {
    id: "gate-hours",
    doc: "Gate notice",
    section: "Hours",
    text: "Monday to Friday the gate is open 07:00 to 16:30. Saturday it opens at 08:00 and closes at 12:00. Sunday the gate is closed. A lunch relief does not close the gate.",
  },
  {
    id: "gate-docs",
    doc: "Gate notice",
    section: "Paper at the window",
    text: "A trucker needs the release number and a matching booking. A live box also needs the pre-trip certificate on the file before the clerk prints a gate pass.",
  },
  {
    id: "hazmat-sep",
    doc: "Shed B dangerous goods",
    section: "Class 3 beside class 8",
    text: "Flammable liquids may not sit next to corrosives in Shed B. Keep at least two empty bays between them. A written segregation plan has to be on the file before discharge, or the box stays on the crane.",
  },
  {
    id: "hazmat-rows",
    doc: "Shed B dangerous goods",
    section: "Where class 3 may sit",
    text: "Flammable liquids are limited to bays R1 through R4. Corrosives are limited to bays R9 through R12. Bays R5 through R8 stay empty when both are in the shed.",
  },
  {
    id: "claims-window",
    doc: "Claims desk",
    section: "Dispute window",
    text: "A storage invoice can be disputed for ten calendar days from the invoice date. After that the desk closes the file. Send the invoice number, the box number, and the discharge date.",
  },
  {
    id: "claims-calc",
    doc: "Claims desk",
    section: "How the desk counts days",
    text: "Count free time first, using the carrier's own rule, calendar or working. Do not count the discharge day itself. After free time ends, demurrage counts every calendar day, including weekends, up to and including the invoice date if the box is still in the yard.",
  },
  {
    id: "crane-wind",
    doc: "Crane notice",
    section: "Wind",
    text: "Crane 2 stops when the sustained wind is over 40 knots. Boxes already on the hook are landed. Storage charges do not pause for a wind closure under six hours. This notice is about the crane, not about free time or a daily box charge.",
  },
  {
    id: "empty-release",
    doc: "Empty release",
    section: "Depot hours",
    text: "Empty returns are accepted on weekdays until 15:00. A container number alone does not release an import box. The depot will not accept a live refrigerated unit. MSC and COSCO boxes both use this window.",
  },
  {
    id: "hazmat-tclu",
    doc: "Shed B dangerous goods",
    section: "Arrival TCLU9088122",
    text: "IMDG class 3, twenty-foot. No segregation plan is on the file. Shed B already holds a class 8 corrosive in bay R10. Do not discharge until a plan is attached and two empty bays can be kept.",
  },
];

export const GOLD: GoldQuestion[] = [
  {
    id: "g1",
    question: "What is MSC refrigerated free time on a forty-foot box?",
    chunkId: "msc-reefer-free",
    trap: "The body says 'powered unit', never 'refrigerated' or 'free'. Those words live in the section title.",
  },
  {
    id: "g2",
    question: "What is the daily plug charge for a live box?",
    chunkId: "reefer-power",
    trap: "Clerks say plug. The tariff says electricity and supply charge. A raw body search misses the yard word.",
  },
  {
    id: "g3",
    question: "What time does the gate close on Saturday?",
    chunkId: "gate-hours",
    trap: "Straight lexical hit. A baseline the hybrid system should not get worse on.",
  },
  {
    id: "g4",
    question: "Which yard row holds container MSCU4829103?",
    chunkId: "yard-mscu",
    trap: "Exact box number. The empty-release chunk also mentions container numbers and MSC.",
  },
  {
    id: "g5",
    question: "Can class 3 sit next to class 8 in Shed B?",
    chunkId: "hazmat-sep",
    trap: "A second hazmat chunk lists the same classes and the shed, but it is the bay map, not the rule.",
  },
  {
    id: "g6",
    question: "Does COSCO dry free time count calendar days or working days?",
    chunkId: "cosco-dry",
    trap: "MSC chunks also discuss calendar days. The carrier name has to win.",
  },
  {
    id: "g7",
    question: "Does the power charge keep billing during free time?",
    chunkId: "reefer-power",
    trap: "Power is the yard word. The body says supply charge. Free time appears in several tariff chunks.",
  },
  {
    id: "g8",
    question: "How long is the window to dispute a storage invoice?",
    chunkId: "claims-window",
    trap: "The crane notice also talks about storage charges and whether they pause.",
  },
  {
    id: "g9",
    question: "Is the pre-trip certificate on file for MSCU4829103?",
    chunkId: "yard-mscu",
    trap: "The gate notice mentions the certificate as a rule, without this box number.",
  },
  {
    id: "g10",
    question: "Where may flammable liquids sit inside Shed B?",
    chunkId: "hazmat-rows",
    trap: "The separation rule is a near neighbor and shares Shed B and class words.",
  },
  {
    id: "g11",
    question: "Do I count the discharge day itself as a demurrage day?",
    chunkId: "claims-calc",
    trap: "Several chunks mention discharge and days. Only the counting rule answers this.",
  },
  {
    id: "g12",
    question: "Is there a segregation plan on file for TCLU9088122?",
    chunkId: "hazmat-tclu",
    trap: "The general class 3 rule mentions a plan, but not this box.",
  },
];

export const SYNONYMS: Record<string, string[]> = {
  reefer: ["refrigerated"],
  refrigerated: ["reefer"],
  plug: ["electricity"],
  power: ["electricity"],
  electricity: ["power"],
  beside: ["next"],
  adjacent: ["next"],
};
