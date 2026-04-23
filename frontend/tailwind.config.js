/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f7f7f5',
          100: '#ebeae8',
          200: '#d8d6d2',
          300: '#b8b5af',
          400: '#8a8680',
          500: '#5f5b56',
          600: '#3f3c38',
          700: '#2d2b28',
          800: '#1f1e1c',
          900: '#141311',
        },
      },
    },
  },
  plugins: [],
};
