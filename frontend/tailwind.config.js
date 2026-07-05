/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ─── Primary Dark Palette ────────────────────────
        poker: {
          bg: {
            900: '#0a0e1a',    // Deepest background
            800: '#0f1526',    // Card/panel backgrounds
            700: '#161d33',    // Elevated surfaces
            600: '#1e2742',    // Hover states
          },
          // ─── Neon Accents ─────────────────────────────
          cyan: {
            DEFAULT: '#00e5ff',
            dim: '#00b8d4',
            glow: 'rgba(0, 229, 255, 0.15)',
            border: 'rgba(0, 229, 255, 0.3)',
          },
          emerald: {
            DEFAULT: '#00e676',
            dim: '#00c853',
            glow: 'rgba(0, 230, 118, 0.15)',
            border: 'rgba(0, 230, 118, 0.3)',
          },
          amber: {
            DEFAULT: '#ffab00',
            dim: '#ff8f00',
            glow: 'rgba(255, 171, 0, 0.15)',
          },
          red: {
            DEFAULT: '#ff1744',
            dim: '#d50000',
            glow: 'rgba(255, 23, 68, 0.15)',
          },
          purple: {
            DEFAULT: '#d500f9',
            dim: '#aa00ff',
            glow: 'rgba(213, 0, 249, 0.15)',
          },
          // ─── Text Colors ─────────────────────────────
          text: {
            primary: '#e8eaf6',
            secondary: '#9fa8da',
            muted: '#5c6bc0',
          },
        },
        // ─── Felt Green (for poker table) ───────────────
        felt: {
          DEFAULT: '#1a6b3c',
          light: '#22804a',
          dark: '#0e4d2a',
          border: '#2d8f54',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'neon-cyan': '0 0 20px rgba(0, 229, 255, 0.3), 0 0 60px rgba(0, 229, 255, 0.1)',
        'neon-emerald': '0 0 20px rgba(0, 230, 118, 0.3), 0 0 60px rgba(0, 230, 118, 0.1)',
        'neon-amber': '0 0 20px rgba(255, 171, 0, 0.3), 0 0 60px rgba(255, 171, 0, 0.1)',
        'neon-red': '0 0 20px rgba(255, 23, 68, 0.3), 0 0 60px rgba(255, 23, 68, 0.1)',
        'neon-purple': '0 0 20px rgba(213, 0, 249, 0.3), 0 0 60px rgba(213, 0, 249, 0.1)',
        'card': '0 4px 24px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.05)',
        'card-hover': '0 8px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(0, 229, 255, 0.2)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-card': 'linear-gradient(135deg, rgba(22, 29, 51, 0.8), rgba(15, 21, 38, 0.95))',
        'gradient-sidebar': 'linear-gradient(180deg, #0f1526, #0a0e1a)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 229, 255, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 229, 255, 0.4), 0 0 40px rgba(0, 229, 255, 0.1)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
