/**
 * Design tokens — single source of truth for the Sneat-derived palette.
 *
 * `tokens.css` mirrors these as CSS custom properties for plain CSS/SCSS;
 * Vuetify's theme below consumes the same values. Change colors HERE only
 * (audit AUD-TOKENS / spec 001 T023).
 */

export const lightColors = {
  primary: '#696cff',
  secondary: '#8592a3',
  accent: '#03c3ec',
  error: '#ff3e1d',
  info: '#03c3ec',
  success: '#71dd37',
  warning: '#ffab00',
  surface: '#ffffff',
  background: '#f5f5f9',
  'on-primary': '#ffffff',
  'on-secondary': '#ffffff',
  'on-error': '#ffffff',
  'on-info': '#ffffff',
  'on-success': '#ffffff',
  'on-warning': '#000000',
  'on-surface': '#566a7f',
  'on-background': '#566a7f',
  'on-surface-variant': '#566a7f'
} as const

export const darkColors = {
  primary: '#696cff',
  secondary: '#8592a3',
  accent: '#03c3ec',
  error: '#ff3e1d',
  info: '#03c3ec',
  success: '#71dd37',
  warning: '#ffab00',
  surface: '#2b2c40',
  background: '#25293c',
  'on-primary': '#ffffff',
  'on-secondary': '#ffffff',
  'on-error': '#ffffff',
  'on-info': '#ffffff',
  'on-success': '#ffffff',
  'on-warning': '#000000',
  'on-surface': '#a8b1bb',
  'on-background': '#a8b1bb',
  'on-surface-variant': '#8592a3'
} as const

/** Shared non-color tokens. */
export const radii = {
  sm: '6px',
  md: '10px',
  lg: '16px',
  pill: '999px'
} as const

export type ThemeColors = typeof lightColors
