/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Custom Project Palette (Official Government Cadastre Theme) ────────
        app: {
          dark:         'var(--color-app-dark, #003049)', // Deep Space Blue (Headers, hero banners, dark base)
          muted:        'var(--color-app-muted, #669BBC)', // Steel Blue (Secondary text, borders, accents)
          light:        'var(--color-app-light, #FDF0D5)', // Papaya Whip (Light accent text, highlight)
          accent:          'var(--color-app-accent, #C1121F)', // Brick Red (Primary buttons, active states)
          'accent-dark':   'var(--color-app-accent-dark, #780000)', // Molten Lava (Hover states, badges)
          accentDark:      'var(--color-app-accent-dark, #780000)',
          success:         'var(--color-app-success, #059669)', // Emerald Green (Back buttons, success pills)
          'success-hover': 'var(--color-app-success-hover, #047857)',
          successHover:    'var(--color-app-success-hover, #047857)',
          surface:         'var(--color-app-surface, #ffffff)', // Clean White Page Background & Container Canvas
        },
        palette: {
          'deep-space-blue': 'var(--color-app-dark, #003049)',
          'molten-lava':     'var(--color-app-accent-dark, #780000)',
          'brick-red':       'var(--color-app-accent, #C1121F)',
          'steel-blue':      'var(--color-app-muted, #669BBC)',
          'papaya-whip':     'var(--color-app-light, #FDF0D5)',
        },

        // ── Galan Subcity Brand ──────────────────────────────────────────────
        brand: {
          // Navy — primary brand / hero sections / navbar
          navy:        '#0d1f3c',
          'navy-light':'#1a3a5c',
          'navy-dark': '#091628',
          // Gold — accent / buttons / highlights
          gold:        '#c39849',
          'gold-light':'#d4ad60',
          'gold-dark': '#a67f30',
          // Surfaces
          surface:     '#f8fafc',
          card:        '#ffffff',
          border:      '#e2e8f0',
          // Text
          text:        '#0f172a',
          muted:       '#64748b',
        },

        // ── Legacy palette (keep for backwards compat) ───────────────────────
        primary: {
          50:  '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
        secondary: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
        accent: {
          50:  '#fdf2f8',
          100: '#fce7f3',
          200: '#fbcfe8',
          300: '#f9a8d4',
          400: '#f472b6',
          500: '#ec4899',
          600: '#db2777',
          700: '#be185d',
          800: '#9d174d',
          900: '#831843',
          950: '#500724',
        },
        dark: {
          DEFAULT: '#0f172a',
          lighter: '#1e293b',
          darker:  '#020617',
        },
      },

      fontFamily: {
        sans:    ['var(--font-sans)', 'Lexend', 'Plus Jakarta Sans', 'Inter', 'sans-serif'],
        display: ['var(--font-display)', 'Lexend', 'Outfit', 'sans-serif'],
        mono:    ['var(--font-mono)', 'JetBrains Mono', 'monospace'],
      },

      boxShadow: {
        // Brand shadows
        navy:           '0 4px 20px -4px rgba(13,31,60,0.35)',
        gold:           '0 4px 16px -4px rgba(195,152,73,0.40)',
        card:           '0 1px 0 0 #e2e8f0, 0 4px 16px -4px rgba(0,0,0,0.08)',
        // Legacy
        premium:        '0 4px 20px -2px rgba(0,0,0,0.1), 0 2px 10px -2px rgba(0,0,0,0.05)',
        'premium-hover':'0 10px 30px -5px rgba(0,0,0,0.2), 0 5px 15px -5px rgba(0,0,0,0.1)',
      },

      animation: {
        'fade-in':  'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'float':    'float 3s ease-in-out infinite',
      },

      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}
