/** Daily steps are stored as a Workout of this type (one per day). */
export const STEPS_TYPE = 'Steps';

/** Stride ≈ 41.5% of height; falls back to an average 0.7 m stride. */
export function stepsToKm(steps: number, heightCm?: number): number {
  const strideM = heightCm ? heightCm * 0.00415 : 0.7;
  return Math.round(steps * strideM) / 1000;
}

/**
 * Net (active) calories from walking ≈ 0.5 kcal per kg per km — what walking adds on top of what you
 * burn at rest anyway. Uses 65 kg when weight is unknown.
 */
export function estimateStepsKcal(steps: number, weightKg?: number, heightCm?: number): number {
  return Math.round(0.5 * (weightKg || 65) * stepsToKm(steps, heightCm));
}
