// ─────────────────────────────────────────────────────────────────────────────
// Galan Subcity — Design System Tokens
// ─────────────────────────────────────────────────────────────────────────────
// HOW TO USE IN A COMPONENT:
//
//   import { COLORS, FONTS, SHADOWS } from '@/styles/theme';
//
//   // For inline styles:
//   <div style={{ backgroundColor: COLORS.navy, color: COLORS.gold }}>
//
//   // For Tailwind class names — use the custom classes defined in globals.css:
//   <div className="bg-brand-navy text-brand-gold">
//
// ─────────────────────────────────────────────────────────────────────────────

// ── Custom Project Color Palette ─────────────────────────────────────────────
export const PALETTE = {
  dark:       '#003049', // Deep Space Blue
  muted:      '#669BBC', // Steel Blue
  light:      '#ffffff', // Clean White
  accent:     '#C1121F', // Brick Red
  accentDark: '#780000', // Molten Lava
} as const;

// ── Brand Palette ─────────────────────────────────────────────────────────────
export const COLORS = {
  // Custom Project Palette (Official Government Cadastre Theme)
  appDark:       '#003049',
  appMuted:      '#669BBC',
  appLight:      '#ffffff',
  appAccent:     '#C1121F',
  appAccentDark: '#780000',
  appSuccess:    '#059669',
  // Primary — Deep Navy (main brand color)
  navy:          '#0d1f3c',   // bg-brand-navy   / text-brand-navy
  navyLight:     '#1a3a5c',   // hover / lighter variant
  navyDark:      '#091628',   // pressed / darker variant
  navyMuted:     '#0d1f3c1a', // 10% opacity — subtle tints

  // Accent — Gold (call-to-action, highlights)
  gold:          '#c39849',   // bg-brand-gold   / text-brand-gold
  goldLight:     '#d4ad60',   // hover / lighter variant
  goldDark:      '#a67f30',   // pressed / darker variant
  goldMuted:     '#c3984920', // 12% opacity — subtle tints

  // Neutrals (Slate scale — matches Tailwind slate-*)
  white:         '#ffffff',
  slate50:       '#f8fafc',
  slate100:      '#f1f5f9',
  slate200:      '#e2e8f0',
  slate300:      '#cbd5e1',
  slate400:      '#94a3b8',
  slate500:      '#64748b',
  slate600:      '#475569',
  slate700:      '#334155',
  slate800:      '#1e293b',
  slate900:      '#0f172a',

  // Semantic status colors
  success:       '#10b981',   // emerald-500
  successLight:  '#d1fae5',   // emerald-100
  warning:       '#f59e0b',   // amber-500
  warningLight:  '#fef3c7',   // amber-100
  error:         '#ef4444',   // red-500
  errorLight:    '#fee2e2',   // red-100
  info:          '#3b82f6',   // blue-500
  infoLight:     '#dbeafe',   // blue-100
} as const;

// ── Typography ────────────────────────────────────────────────────────────────
export const FONTS = {
  // Font families (loaded via Geist Variable in globals.css)
  sans:    "'Geist Variable', Inter, system-ui, sans-serif",
  display: "'Geist Variable', Outfit, system-ui, sans-serif",
  mono:    "'Geist Mono', 'Fira Code', monospace",

  // Font size scale (matches the px values used across the project)
  size: {
    '2xs': '10px',
    xs:    '11px',
    sm:    '12px',
    base:  '13px',
    md:    '14px',
    lg:    '16px',
    xl:    '18px',
    '2xl': '20px',
    '3xl': '24px',
    '4xl': '28px',
    '5xl': '34px',
  },

  // Font weights
  weight: {
    normal:    400,
    medium:    500,
    semibold:  600,
    bold:      700,
    extrabold: 800,
  },

  // Line heights
  leading: {
    tight:   '1.2',
    snug:    '1.35',
    normal:  '1.5',
    relaxed: '1.65',
  },
} as const;

// ── Spacing ───────────────────────────────────────────────────────────────────
export const SPACING = {
  // Max content widths
  maxContent: '80rem',   // max-w-7xl (1280px)
  maxProse:   '65ch',

  // Page horizontal padding
  pagePx:     '1.5rem',  // px-6
  pagePxLg:   '2rem',    // lg:px-8

  // Navbar heights
  topBarH:    '36px',
  mainNavH:   '60px',
  navbarH:    '96px',    // topBar + mainNav — used for sticky offset
} as const;

// ── Shadows ───────────────────────────────────────────────────────────────────
export const SHADOWS = {
  sm:      '0 1px 2px 0 rgba(0,0,0,0.05)',
  base:    '0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)',
  md:      '0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)',
  lg:      '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
  xl:      '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
  navy:    '0 4px 20px -4px rgba(13,31,60,0.35)',
  gold:    '0 4px 16px -4px rgba(195,152,73,0.40)',
  card:    '0 1px 0 0 #e2e8f0, 0 4px 16px -4px rgba(0,0,0,0.08)',
} as const;

// ── Border Radius ─────────────────────────────────────────────────────────────
export const RADIUS = {
  none: '0px',
  sm:   '4px',
  base: '6px',
  md:   '8px',
  lg:   '10px',
  xl:   '12px',
  '2xl':'16px',
  full: '9999px',
} as const;

// ── Z-Index ───────────────────────────────────────────────────────────────────
export const Z = {
  base:    0,
  raised:  10,
  dropdown:50,
  navbar:  55,
  megaMenu:55,
  modal:   60,
  toast:   70,
  tooltip: 80,
} as const;

// ── Breakpoints (for reference — use Tailwind classes in JSX) ─────────────────
export const BREAKPOINTS = {
  sm:  '640px',
  md:  '768px',
  lg:  '1024px',
  xl:  '1280px',
  '2xl': '1536px',
} as const;

// ── Animation durations ───────────────────────────────────────────────────────
export const DURATION = {
  fast:   '150ms',
  base:   '200ms',
  slow:   '350ms',
  slower: '500ms',
} as const;

// ── Convenience re-exports (backwards-compatible with existing files) ──────────
// Many existing files use `const NAVY = '#0d1f3c'` and `const GOLD = '#c39849'`
// These named exports make migration easy — just swap the local const for the import.
export const NAVY = COLORS.navy;
export const GOLD = COLORS.gold;

// ── Default export (full theme object) ───────────────────────────────────────
const theme = { COLORS, FONTS, SPACING, SHADOWS, RADIUS, Z, BREAKPOINTS, DURATION, NAVY, GOLD };
export default theme;
