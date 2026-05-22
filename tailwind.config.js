/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        hering: {
          50:  '#EBF0F9',
          100: '#C8D8EF',
          200: '#A4BEE5',
          300: '#80A4DB',
          400: '#5C8AD1',
          500: '#3870C7',
          600: '#1C5AB7',
          700: '#004691',
          800: '#003571',
          900: '#002A56',
          950: '#001A38',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
