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

export const THEME_COLOR_PALETTE = {
  teal: { swatch: '#287d7a' },
  blue: { swatch: '#2864b4' },
  violet: { swatch: '#7446b8' },
  rose: { swatch: '#b83e68' },
  orange: { swatch: '#a95514' },
  green: { swatch: '#287144' },
} as const satisfies Record<ThemeColor, { swatch: string }>;

export const THEME_COLOR_OPTIONS = THEME_COLOR_ENUM.map((value) => ({ value, ...THEME_COLOR_PALETTE[value] }));

export function isThemeColor(value: unknown): value is ThemeColor {
  return typeof value === 'string' && THEME_COLOR_ENUM.some((themeColor) => themeColor === value);
}
