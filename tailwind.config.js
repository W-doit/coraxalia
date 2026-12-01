/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Coraxalia brand (warm orange / coral)
        primary: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
          800: '#9a3412',
          900: '#7c2d12',
          950: '#431407',
        },
        brand: {
          DEFAULT: '#f97316',
          soft: '#fff7ed',
          strong: '#c2410c',
          ink: '#7c2d12',
        },
        accent: {
          DEFAULT: '#6d28d9',
          soft: '#f5f3ff',
          strong: '#5b21b6',
          ink: '#4c1d95',
        },
      },
    },
  },
  plugins: [],
}
