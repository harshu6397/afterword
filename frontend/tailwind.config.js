/** @type {import('tailwindcss').Config} */
import darkTheme from './tailwind.dark-theme.js';

export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"DM Serif Display"', 'ui-serif', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Brand palette, shared with the home page. Remapping the stock scales here
        // re-themes every existing bg-blue-600 / text-gray-900 in the app at once.
        gray: {
          50: '#f6f2ea', // paper
          100: '#efe9de',
          200: '#e3dccf',
          300: '#cfc6b6',
          400: '#a39a8a',
          500: '#776f63',
          600: '#58524a',
          700: '#423d37',
          800: '#2a2722',
          900: '#16181d', // ink
          950: '#0b0e14',
        },
        blue: {
          // coral "record" red; 600 is the button colour (4.6:1 with white text)
          50: '#fff4f0',
          100: '#ffe4db',
          200: '#ffc6b4',
          300: '#ffa087',
          400: '#ff7a5c',
          500: '#ff5a3c',
          600: '#c8452d',
          700: '#a83a26',
          800: '#87301f',
          900: '#6b271b',
        },
        // gold: premium and highlights (replaces stock purple/violet); 600 carries white text
        purple: { 50: '#fff9e8', 100: '#fff0c2', 200: '#ffe08f', 300: '#ffd04d', 400: '#f5b82e', 500: '#d9951a', 600: '#9e620a', 700: '#834f08', 800: '#683f09', 900: '#53330b' },
        violet: { 50: '#fff9e8', 100: '#fff0c2', 200: '#ffe08f', 300: '#ffd04d', 400: '#f5b82e', 500: '#d9951a', 600: '#9e620a', 700: '#834f08', 800: '#683f09', 900: '#53330b' },
        // pink only appeared in gradients next to purple; keep it in the coral family
        pink: { 50: '#fff4f0', 100: '#ffe4db', 200: '#ffc6b4', 300: '#ffa087', 400: '#ff7a5c', 500: '#f0553a', 600: '#c8452d', 700: '#a83a26', 800: '#87301f', 900: '#6b271b' },
        highlight: '#ffd84d',
        paper: '#fbf8f1',
        ink: '#16181d',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [darkTheme],
}