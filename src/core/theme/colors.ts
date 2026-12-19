export const colors = {
  primary: '#10b981',
  primaryDark: '#006c49',
  primarySoft: '#ecfdf5',
  accent: '#10b981',
  background: '#f9f9ff',
  surface: '#ffffff',
  surfaceMuted: '#f3f4f6',
  border: '#e5e7eb',
  text: '#111827',
  textMuted: '#6b7280',
  white: '#ffffff',
  black: '#111827',
  success: '#10b981',
  warning: '#f59e0b',
  warningSoft: '#fffbeb',
  error: '#ef4444',
  errorSoft: '#fef2f2',
  info: '#2563eb',
  infoSoft: '#eff6ff',
  shadow: '#111827',
} as const;

export type ColorToken = keyof typeof colors;
