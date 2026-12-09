/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
    './src/lib/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        amar: {
          navy: '#101B31',
          'navy-deep': '#0A1222',
          graphite: '#252D3A',
          gold: '#D6AA42',
          'gold-light': '#E8C56B',
          silver: '#E8E9EC',
          green: '#287B67',
          'green-bright': '#34A88B',
          red: '#A9363B',
          'red-bright': '#D6454C',
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
        arcade: ['var(--font-arcade)', 'monospace'],
      },
      boxShadow: {
        'brutal-sm': '3px 3px 0px #050912',
        brutal: '4px 4px 0px #050912',
        'brutal-lg': '6px 6px 0px #050912',
        'brutal-gold': '4px 4px 0px #D6AA42',
        'brutal-green': '4px 4px 0px #287B67',
        'brutal-red': '4px 4px 0px #A9363B',
      },
    },
  },
  plugins: [],
};
