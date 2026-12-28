import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        'primary': 'var(--color-primary)',
        'on-primary': 'var(--color-on-primary)',
        'surface': 'var(--color-surface)',
        'surface-elevated': 'var(--color-surface-elevated)',
        'surface-card': 'var(--color-surface-card)',
        'surface-muted': 'var(--color-surface-muted)',
        'on-surface': 'var(--color-primary)',
        'on-surface-muted': 'var(--color-muted-text)',
        'action': 'var(--color-primary)',
        'on-action': 'var(--color-on-primary)',
        'progression': 'var(--color-secondary)',
        'on-progression': 'var(--color-on-secondary)',
        'simulated': 'var(--color-surface)',
        'on-simulated': 'var(--color-primary)',
        'outline': 'var(--color-border)',
        'outline-muted': 'var(--color-border-subtle)',
        'danger': 'var(--color-danger)',
        'on-danger': 'var(--color-on-danger)',
        'warning': 'var(--color-warning)',
        'on-warning': 'var(--color-on-warning)',
      },
      borderRadius: {
        'sm': '8px',
        'DEFAULT': '10px',
        'md': '14px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section': '48px',
        'page-margin': '24px',
      },
      fontFamily: {
        'display': ['"Caveat"', 'cursive'],
        'headline': ['"Caveat"', 'cursive'],
        'title': ['"Quicksand"', 'system-ui', 'sans-serif'],
        'body': ['"Quicksand"', 'system-ui', 'sans-serif'],
        'label': ['"Quicksand"', 'system-ui', 'sans-serif'],
        'mono': ['"Fira Code"', 'monospace'],
        'sans': ['"Quicksand"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['56px', { lineHeight: '1.0', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg-mobile': ['40px', { lineHeight: '1.05', letterSpacing: '-0.015em', fontWeight: '700' }],
        'display-md': ['44px', { lineHeight: '1.05', letterSpacing: '-0.015em', fontWeight: '700' }],
        'display-md-mobile': ['34px', { lineHeight: '1.1', letterSpacing: '-0.01em', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '1.15', letterSpacing: '-0.01em', fontWeight: '700' }],
        'headline-md': ['26px', { lineHeight: '1.2', letterSpacing: '0px', fontWeight: '700' }],
        'title-md': ['17px', { lineHeight: '1.35', letterSpacing: '0px', fontWeight: '700' }],
        'body-lg': ['16px', { lineHeight: '1.5', letterSpacing: '0px', fontWeight: '500' }],
        'body-md': ['14px', { lineHeight: '1.45', letterSpacing: '0px', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '1.2', letterSpacing: '0.06em', fontWeight: '700' }],
      },
      transitionDuration: {
        'press': '100ms',
        'surface-enter': '200ms',
      },
      transitionTimingFunction: {
        'press': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [],
}
