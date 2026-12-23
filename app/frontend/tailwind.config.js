/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      colors: {
        canvas: '#f8faf8',
        ink: '#111c17',
        forest: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#032b22',
        },
      },
      boxShadow: {
        soft: '0 20px 50px -20px rgba(6, 78, 59, 0.14)',
        card: '0 8px 30px -16px rgba(17, 28, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
