const colors = require('tailwindcss/colors');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class', // تم تیره با کلاس dark روی <html> (ThemeService)
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: { brand: colors.teal },
      fontFamily: {
        sans: ['"Vazirmatn Variable"', 'Vazirmatn', 'Tahoma', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
