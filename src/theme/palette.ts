export type Palette = {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  accent2: string;
  danger: string;
  success: string;
  star: string;
  overlay: string;
};

/** Original, readable avatar color from a hue. */
export function hueColor(hue: number, dark: boolean, alpha = 1) {
  return `hsla(${hue}, 62%, ${dark ? 58 : 52}%, ${alpha})`;
}

export function hueTint(hue: number, dark: boolean) {
  return `hsl(${hue}, 45%, ${dark ? 22 : 92}%)`;
}
