# Galan Subcity — Design System Guide

> **Single source of truth:** `src/styles/theme.ts`  
> All brand colors, fonts, shadows, and spacing live here.

---

## Quick Import

```ts
// In any .tsx / .ts file:
import { COLORS, FONTS, SHADOWS, NAVY, GOLD } from '@/styles/theme';
```

---

## 🎨 Brand Colors

| Token | Value | Tailwind Class | When to use |
|---|---|---|---|
| `COLORS.navy` | `#0d1f3c` | `bg-brand-navy` | Hero sections, navbar, primary buttons |
| `COLORS.navyLight` | `#1a3a5c` | `bg-brand-navy-light` | Hover states on navy elements |
| `COLORS.navyDark` | `#091628` | `bg-brand-navy-dark` | Active/pressed navy states |
| `COLORS.gold` | `#c39849` | `bg-brand-gold` | CTA buttons, Search button, accents |
| `COLORS.goldLight` | `#d4ad60` | `bg-brand-gold-light` | Hover states on gold elements |
| `COLORS.goldDark` | `#a67f30` | `bg-brand-gold-dark` | Active/pressed gold states |
| `COLORS.slate50` | `#f8fafc` | `bg-brand-surface` | Page background |
| `COLORS.white` | `#ffffff` | `bg-brand-card` | Card backgrounds |
| `COLORS.slate200` | `#e2e8f0` | `border-brand-border` | Default borders |
| `COLORS.slate900` | `#0f172a` | `text-brand-text` | Body / heading text |
| `COLORS.slate500` | `#64748b` | `text-brand-muted` | Captions, metadata, muted text |

### Two ways to use colors

**Option A — Inline style (for arbitrary values):**
```tsx
import { COLORS, NAVY, GOLD } from '@/styles/theme';

// Using COLORS object:
<div style={{ backgroundColor: COLORS.navy }}>...</div>

// Using convenience aliases (same as COLORS.navy / COLORS.gold):
<div style={{ backgroundColor: NAVY, color: GOLD }}>...</div>
```

**Option B — Tailwind class (preferred for most cases):**
```tsx
<div className="bg-brand-navy text-brand-gold">...</div>
<button className="bg-brand-gold hover:bg-brand-gold-dark text-white">Apply</button>
<section className="bg-brand-surface border border-brand-border">...</section>
```

---

## 🔤 Typography

Font family is auto-applied via `globals.css` — you don't need to set it per-element.

| Role | Class | Use for |
|---|---|---|
| Body | `font-sans` | All regular text (default) |
| Headings | `font-display` | Page titles, section headings |
| Code | `font-mono` | Code blocks |

### Font Size Conventions

These sizes are used consistently across existing pages:

| px | Usage |
|---|---|
| `text-[10px]` | Badges, labels, micro text |
| `text-[11px]` | Captions, metadata, eyebrows |
| `text-[12px]` | Secondary info, timestamps |
| `text-[13px]` | Body, button text, nav items |
| `text-[14px]` | Primary body text |
| `text-[16px]` | Sub-headings |
| `text-[18px]` | Section sub-titles |
| `text-[22px]` | Section titles |
| `text-[26px]` | Page h1 |
| `text-[34px]` | Hero h1 |

---

## 🌑 Shadows

```tsx
import { SHADOWS } from '@/styles/theme';

// Inline:
<div style={{ boxShadow: SHADOWS.navy }}>...</div>

// Tailwind:
<div className="shadow-navy">...</div>
<div className="shadow-gold">...</div>
<div className="shadow-card">...</div>
```

---

## 📐 Layout Constants

```tsx
import { SPACING } from '@/styles/theme';

// Navbar height (for sticky-top offset)
<div style={{ paddingTop: SPACING.navbarH }}>...</div>

// Page content wrapper — use Tailwind:
<div className="max-w-7xl mx-auto px-6 lg:px-8">...</div>
```

---

## ✅ Common UI Patterns

### Hero Section Background
```tsx
<section className="bg-brand-navy">...</section>
// or with inline:
<section style={{ backgroundColor: NAVY }}>...</section>
```

### Primary Button (Navy)
```tsx
<button className="bg-brand-navy hover:bg-brand-navy-light text-white px-6 py-2.5 rounded text-[13px] font-semibold transition-colors">
  Submit
</button>
```

### CTA Button (Gold)
```tsx
<button className="bg-brand-gold hover:bg-brand-gold-dark text-white px-6 py-2.5 rounded text-[13px] font-semibold transition-opacity hover:opacity-90">
  Apply Now
</button>
```

### Card
```tsx
<div className="bg-brand-card border border-brand-border rounded-lg p-6 shadow-card">
  ...
</div>
```

### Page Background
```tsx
<div className="min-h-screen bg-brand-surface">
  ...
</div>
```

### Muted Text
```tsx
<p className="text-[13px] text-brand-muted leading-relaxed">
  Supporting description text
</p>
```

---

## 📁 File Map

```
src/styles/
  ├── theme.ts          ← JS/TS constants — import in .tsx files
  ├── globals.css       ← Tailwind @theme tokens + component classes
  └── THEME_GUIDE.md    ← This file
tailwind.config.js      ← Brand colors registered as Tailwind utilities
```

---

## ⚡ Migrating an Old Page

If a page has local `const NAVY = '#0d1f3c'` — replace it with:

```ts
// Before (local constant — delete this):
const NAVY = '#0d1f3c';
const GOLD = '#c39849';

// After (import from theme):
import { NAVY, GOLD } from '@/styles/theme';
```

No other changes needed — the values are identical.
