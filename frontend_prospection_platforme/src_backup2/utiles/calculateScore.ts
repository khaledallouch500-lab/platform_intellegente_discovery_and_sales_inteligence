import type { ProspectSignals } from "../types/Prospect";

export function clamp01to100(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function calculateScore(s: ProspectSignals): number {
  // Score weighting for professional explanation
  const wTech = 0.30;
  const wIntent = 0.30;
  const wBudget = 0.20;
  const wEng = 0.20;

  const raw =
    Number(s.techFit ?? 0) * wTech +
    Number(s.buyingIntent ?? 0) * wIntent +
    Number(s.budgetSignal ?? 0) * wBudget +
    Number(s.engagement ?? 0) * wEng;

  return clamp01to100(raw);
}
