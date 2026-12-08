import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#022c22',
        },
        clinical: {
          green: '#15803d',     // Tier A Bioequivalent
          greenBg: '#f0fdf4',
          greenBorder: '#86efac',
          amber: '#b45309',     // Tier B Clinically Similar
          amberBg: '#fffbeb',
          amberBorder: '#fde68a',
          red: '#b91c1c',       // Critical/Mismatch
          redBg: '#fef2f2',
          redBorder: '#fca5a5',
          blue: '#1d4ed8',      // Generic/PMBJP
          blueBg: '#eff6ff',
          blueBorder: '#bfdbfe',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(6, 78, 59, 0.05), 0 8px 24px -6px rgba(6, 78, 59, 0.06)',
        elevated: '0 12px 32px -8px rgba(4, 62, 54, 0.14), 0 2px 6px rgba(4, 62, 54, 0.05)',
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
} satisfies Config;
