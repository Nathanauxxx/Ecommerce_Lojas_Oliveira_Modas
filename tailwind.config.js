module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter Tight', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter Tight', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0f172a',
        sand: '#f6f0e5',
        clay: '#c86b42',
        kola: '#7a3a1e',
        sunset: '#f6a723',
      },
    },
  },
  plugins: [],
};
