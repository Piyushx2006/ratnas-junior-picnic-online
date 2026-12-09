/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', '"Bungee"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        comic: {
          yellow: '#FEF08A',
          gold: '#FACC15',
          ink: '#111827',
          red: '#EF4444',
          blue: '#3B82F6',
          green: '#22C55E',
          pink: '#EC4899',
          purple: '#A855F7',
          cream: '#FFFBEB',
        },
      },
      boxShadow: {
        brutal: '5px 5px 0px #000000',
        'brutal-sm': '3px 3px 0px #000000',
        'brutal-lg': '8px 8px 0px #000000',
      },
    },
  },
  plugins: [],
};
