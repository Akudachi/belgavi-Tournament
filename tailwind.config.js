/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070606',
          900: '#0b0a08',
          850: '#12100d',
          800: '#181511',
          700: '#241f18',
        },
        gold: {
          100: '#fbf3d5',
          200: '#f5e1a4',
          300: '#e9c873',
          400: '#d8ab4e',
          500: '#c59233',
          600: '#a37121',
          700: '#7d5218',
        },
        crimson: {
          500: '#e02424',
          600: '#b81d1d',
        },
      },
      fontFamily: {
        display: ['"Anton"', '"Oswald"', 'Impact', 'sans-serif'],
        condensed: ['"Oswald"', '"Anton"', 'sans-serif'],
        serifTitle: ['"Cinzel"', 'Georgia', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gold-glow': '0 0 24px rgba(216, 171, 78, 0.28), 0 0 60px rgba(197, 146, 51, 0.12)',
        'gold-sm': '0 0 12px rgba(216, 171, 78, 0.35)',
        'gold-lg': '0 0 40px rgba(216, 171, 78, 0.35)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #f5e1a4 0%, #d8ab4e 45%, #9f6d1f 100%)',
        'dark-radial': 'radial-gradient(ellipse at top, #1d1710 0%, #0b0a08 55%, #060504 100%)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-1deg)' },
          '50%': { transform: 'translateY(-12px) rotate(1.5deg)' },
        },
        emberRise: {
          '0%': { transform: 'translateY(0) translateX(0) scale(1)', opacity: '0' },
          '15%': { opacity: '0.8' },
          '85%': { opacity: '0.4' },
          '100%': { transform: 'translateY(-110vh) translateX(30px) scale(0.4)', opacity: '0' },
        },
        smokeDrift: {
          '0%': { transform: 'translateX(-5%) scale(1.05)' },
          '50%': { transform: 'translateX(5%) scale(1.1)' },
          '100%': { transform: 'translateX(-5%) scale(1.05)' },
        },
      },
      animation: {
        shimmer: 'shimmer 3s linear infinite',
        floatSlow: 'floatSlow 7s ease-in-out infinite',
        emberRise: 'emberRise linear infinite',
        smokeDrift: 'smokeDrift 26s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
