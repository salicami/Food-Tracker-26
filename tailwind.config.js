/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F9F4',
          100: '#D4EDDA',
          200: '#A8D5BA',
          300: '#7BC89A',
          400: '#56B07A',
          500: '#3D9B63',
          600: '#2D7A4C',
          700: '#1F5C38',
          800: '#143D25',
          900: '#0A1F13',
        },
        cream: {
          50: '#FFFDF9',
          100: '#FFF8F0',
          200: '#F5F0E8',
          300: '#EDE5D8',
          400: '#D9CEBD',
          500: '#B8A98F',
        },
      },
    },
  },
  plugins: [],
};
