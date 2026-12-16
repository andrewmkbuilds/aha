export type PreviewPhaseId = "diagnose" | "identify" | "rebuild" | "challenge" | "verify" | "track";

export interface PreviewPhase {
  id: PreviewPhaseId;
  step: string;
  name: string;
  blurb: string;
}

export const PHASES: ReadonlyArray<PreviewPhase> = [
  {
    id: "diagnose",
    step: "01",
    name: "Diagnose",
    blurb: "Four questions surface how you actually think about it.",
  },
  {
    id: "identify",
    step: "02",
    name: "Identify",
    blurb: "The exact step where your reasoning broke.",
  },
  {
    id: "rebuild",
    step: "03",
    name: "Rebuild",
    blurb: "A new explanation built around your gap.",
  },
  {
    id: "challenge",
    step: "04",
    name: "Challenge",
    blurb: "Fresh problems, difficulty rising with you.",
  },
  {
    id: "verify",
    step: "05",
    name: "Verify",
    blurb: "A transfer question you have never seen.",
  },
  {
    id: "track",
    step: "06",
    name: "Track",
    blurb: "Mastery only when the evidence is there.",
  },
];
