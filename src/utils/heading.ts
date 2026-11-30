export const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360;

export type HeadingLabel = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SO' | 'O' | 'NO';

export function headingLabel(angle: number): HeadingLabel {
  const value = normalizeAngle(angle);
  if (value < 22.5 || value >= 337.5) return 'N';
  if (value < 67.5) return 'NE';
  if (value < 112.5) return 'E';
  if (value < 157.5) return 'SE';
  if (value < 202.5) return 'S';
  if (value < 247.5) return 'SO';
  if (value < 292.5) return 'O';
  return 'NO';
}

const NAMES: Record<HeadingLabel, string> = {
  N: 'Nord',
  NE: 'Nord-est',
  E: 'Est',
  SE: 'Sud-est',
  S: 'Sud',
  SO: 'Sud-ouest',
  O: 'Ouest',
  NO: 'Nord-ouest',
};

export function headingName(angle: number): string {
  return NAMES[headingLabel(angle)];
}
