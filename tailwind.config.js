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
      fontFamily: {
        arcade: ['var(--font-arcade)', 'monospace'],
        typewriter: ['var(--font-typewriter)', 'Courier New', 'monospace'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'brutal-sm': '3px 3px 0px #000000',
        brutal: '4px 4px 0px #000000',
        'brutal-lg': '6px 6px 0px #000000',
        'brutal-emerald': '4px 4px 0px #10b981',
        'brutal-amber': '4px 4px 0px #f59e0b',
        'brutal-rose': '4px 4px 0px #f43f5e',
      },
    },
  },
  plugins: [],
};
