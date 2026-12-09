export const THEME_COLORS = {
  teal: 'teal',
  blue: 'blue',
  violet: 'violet',
  rose: 'rose',
  orange: 'orange',
  green: 'green',
} as const;

export type ThemeColor = (typeof THEME_COLORS)[keyof typeof THEME_COLORS];

export const THEME_COLOR_ENUM: ThemeColor[] = Object.values(THEME_COLORS);

export const THEME_COLOR_OPTIONS = [
  { value: THEME_COLORS.teal, label: 'Teal', swatch: '#287d7a' },
  { value: THEME_COLORS.blue, label: 'Blue', swatch: '#2864b4' },
  { value: THEME_COLORS.violet, label: 'Violet', swatch: '#7446b8' },
  { value: THEME_COLORS.rose, label: 'Rose', swatch: '#b83e68' },
  { value: THEME_COLORS.orange, label: 'Orange', swatch: '#a95514' },
  { value: THEME_COLORS.green, label: 'Green', swatch: '#287144' },
] as const;

export function isThemeColor(value: unknown): value is ThemeColor {
  return typeof value === 'string' && THEME_COLOR_ENUM.some((themeColor) => themeColor === value);
}
