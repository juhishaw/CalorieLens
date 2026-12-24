export type BmiBand = 'under' | 'normal' | 'over' | 'obese';

export interface BmiCategory {
  band: BmiBand;
  label: string;
}

export function computeBmi(heightCm: number, weightKg: number): number | null {
  if (!(heightCm > 0) || !(weightKg > 0)) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** WHO international cut-offs. */
export function whoCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return { band: 'under', label: 'Underweight' };
  if (bmi < 25) return { band: 'normal', label: 'Healthy' };
  if (bmi < 30) return { band: 'over', label: 'Overweight' };
  return { band: 'obese', label: 'Obese' };
}

/** Lower cut-offs recommended for Asian Indians (Misra et al., 2009 consensus). */
export function asianIndianCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) return { band: 'under', label: 'Underweight' };
  if (bmi < 23) return { band: 'normal', label: 'Healthy' };
  if (bmi < 25) return { band: 'over', label: 'Overweight' };
  return { band: 'obese', label: 'Obese' };
}

/** Weight range (kg) for a BMI range at this height. */
export function weightRange(heightCm: number, lowBmi: number, highBmi: number): [number, number] {
  const m2 = (heightCm / 100) ** 2;
  return [lowBmi * m2, highBmi * m2];
}

export const cmToFtIn = (cm: number): [number, number] => {
  const totalIn = cm / 2.54;
  let ft = Math.floor(totalIn / 12);
  let inches = Math.round(totalIn - ft * 12);
  if (inches === 12) {
    ft += 1;
    inches = 0;
  }
  return [ft, inches];
};

export const ftInToCm = (ft: number, inches: number) => (ft * 12 + inches) * 2.54;
