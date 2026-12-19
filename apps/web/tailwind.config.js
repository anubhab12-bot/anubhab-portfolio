/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#080A0E',
        surface: {
          DEFAULT: '#0F131A',
          elevated: '#141923',
        },
        border: {
          subtle: 'rgba(255, 255, 255, 0.08)',
          strong: 'rgba(255, 255, 255, 0.16)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          soft: 'rgb(var(--accent-rgb) / 0.14)',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        trajan: ['"Trajan Pro"', 'Cinzel', 'Georgia', 'serif'],
        futura: ['"Futura Condensed Extra Bold"', 'Futura', 'Oswald', 'Jost', 'sans-serif'],
        bank: ['"Bank Gothic"', '"BankGothic Md BT"', 'Michroma', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
