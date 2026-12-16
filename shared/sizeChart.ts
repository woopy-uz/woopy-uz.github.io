import type { ShoeSeason } from './types.js';

export interface SizeChartRow {
  euSize: number;
  insoleCm: number;
}

/**
 * Standard Woopy / Papi Turkish orthopedic children's & teen shoe insole lengths (EU 18-39).
 */
export const WOOPY_SIZE_CHART: readonly SizeChartRow[] = [
  { euSize: 18, insoleCm: 11.5 },
  { euSize: 19, insoleCm: 12.2 },
  { euSize: 20, insoleCm: 12.8 },
  { euSize: 21, insoleCm: 13.5 },
  { euSize: 22, insoleCm: 14.2 },
  { euSize: 23, insoleCm: 14.8 },
  { euSize: 24, insoleCm: 15.5 },
  { euSize: 25, insoleCm: 16.2 },
  { euSize: 26, insoleCm: 16.8 },
  { euSize: 27, insoleCm: 17.5 },
  { euSize: 28, insoleCm: 18.2 },
  { euSize: 29, insoleCm: 18.8 },
  { euSize: 30, insoleCm: 19.5 },
  { euSize: 31, insoleCm: 20.2 },
  { euSize: 32, insoleCm: 20.8 },
  { euSize: 33, insoleCm: 21.5 },
  { euSize: 34, insoleCm: 22.2 },
  { euSize: 35, insoleCm: 22.8 },
  { euSize: 36, insoleCm: 23.5 },
  { euSize: 37, insoleCm: 24.0 },
  { euSize: 38, insoleCm: 24.7 },
  { euSize: 39, insoleCm: 25.3 },
] as const;

export const SEASON_ALLOWANCE_CM: Record<ShoeSeason, number> = {
  summer: 0.6,
  demi: 0.8,
  winter: 1.0,
};

export interface SizeRecommendation {
  euSize: number;
  insoleCm: number;
  targetInsoleCm: number;
  allowanceCm: number;
  outOfRange: 'too_small' | 'too_large' | null;
}

export function getInsoleForSize(euSize: number): number {
  const row = WOOPY_SIZE_CHART.find((r) => r.euSize === euSize);
  if (row) return row.insoleCm;
  return Number((11.5 + (euSize - 18) * 0.67).toFixed(1));
}

export function recommendSize(footLengthCm: number, season: ShoeSeason): SizeRecommendation {
  const allowanceCm = SEASON_ALLOWANCE_CM[season];
  const targetInsoleCm = Number((footLengthCm + allowanceCm).toFixed(1));

  const first = WOOPY_SIZE_CHART[0];
  const last = WOOPY_SIZE_CHART[WOOPY_SIZE_CHART.length - 1];

  if (targetInsoleCm < first.insoleCm - 0.5) {
    return {
      euSize: first.euSize,
      insoleCm: first.insoleCm,
      targetInsoleCm,
      allowanceCm,
      outOfRange: 'too_small',
    };
  }

  if (targetInsoleCm > last.insoleCm + 0.3) {
    return {
      euSize: last.euSize,
      insoleCm: last.insoleCm,
      targetInsoleCm,
      allowanceCm,
      outOfRange: 'too_large',
    };
  }

  const matched =
    WOOPY_SIZE_CHART.find((row) => row.insoleCm >= targetInsoleCm - 0.1) ?? last;

  return {
    euSize: matched.euSize,
    insoleCm: matched.insoleCm,
    targetInsoleCm,
    allowanceCm,
    outOfRange: null,
  };
}
