/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        // 60% Neutral - Backgrounds, surfaces, borders
        surface: '#f8fafc',      // Slate 50 - Main background
        'surface-alt': '#ffffff', // White - Cards, modals
        border: '#e2e8f0',       // Slate 200 - Borders, dividers
        'border-strong': '#cbd5e1', // Slate 300 - Stronger borders

        // 30% Primary - Navigation, headers, active states
        primary: {
          DEFAULT: '#1e293b',    // Slate 800 - Main brand
          light: '#334155',      // Slate 700 - Hover/active bg
          soft: '#f1f5f9',       // Slate 100 - Subtle backgrounds
          foreground: '#ffffff', // Text on primary
        },

        // 10% Accent - Actions, links, focus rings
        accent: {
          DEFAULT: '#0d9488',    // Teal 600 - Primary actions
          hover: '#0f766e',      // Teal 700 - Hover
          light: '#14b8a6',      // Teal 500 - Lighter
          soft: '#ccfbf1',       // Teal 50 - Subtle backgrounds
          foreground: '#ffffff', // Text on accent
        },
        'accent-foreground': '#ffffff', // Text on accent backgrounds

        // Semantic colors
        success: {
          DEFAULT: '#16a34a',    // Green 600
          soft: '#dcfce7',       // Green 50
        },
        warning: {
          DEFAULT: '#f59e0b',    // Amber 500
          soft: '#fef3c7',       // Amber 50
        },
        danger: {
          DEFAULT: '#dc2626',    // Red 600
          hover: '#b91c1c',      // Red 700
          soft: '#fee2e2',       // Red 50
        },
        'danger-hover': '#b91c1c', // Red 700 for hover utility

        // Text colors
        ink: '#0f172a',          // Slate 950 - Primary text
        'ink-muted': '#64748b',  // Slate 500 - Muted text
        'ink-subtle': '#94a3b8', // Slate 400 - Subtle text

        // Legacy support (gradual migration)
        bg: '#f8fafc',
        muted: '#64748b',
        line: '#e2e8f0',
        track: '#f1f5f9',
        accent: '#0d9488',
        'accent-hover': '#0f766e',
        'accent-soft': '#ccfbf1',
        warn: '#f59e0b',
        'warn-soft': '#fef3c7',
        'danger-legacy': '#dc2626',
        'danger-soft-legacy': '#fee2e2',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(0 0 0 / 0.04), 0 4px 14px rgb(0 0 0 / 0.05)',
        lift: '0 10px 30px rgb(0 0 0 / 0.10)',
        'focus-ring': '0 0 0 3px rgb(13 148 136 / 0.3)',
      },
      keyframes: {
        grow: { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'none' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'none' },
        },
        slideOut: {
          from: { opacity: '1', transform: 'none' },
          to: { opacity: '0', transform: 'translateX(16px)' },
        },
      },
      animation: {
        grow: 'grow .9s cubic-bezier(.2,.8,.2,1) both',
        fadeUp: 'fadeUp .4s ease-out both',
        'slide-in': 'slideIn .25s ease-out both',
        'slide-out': 'slideOut .2s ease-in both',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '200ms',
        'slow': '300ms',
      },
    },
  },
  plugins: [],
};