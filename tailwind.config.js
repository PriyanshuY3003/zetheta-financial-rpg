// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'quest-gold':    '#F59E0B',
        'quest-silver':  '#94A3B8',
        'quest-bronze':  '#92400E',
        'xp-blue':       '#3B82F6',
        'danger-red':    '#EF4444',
        'success-green': '#22C55E',
        'world-budget':  '#4CAF50',
        'world-savings': '#2196F3',
        'world-invest':  '#9C27B0',
        'world-credit':  '#FF9800',
        'world-tax':     '#F44336',
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        body:    ['Inter', 'sans-serif'],
        mono:    ['Geist Mono', 'monospace'],
      },
      backgroundImage: {
        'quest-map': "url('/public/sprites/quest_map_bg.svg')",
      },
      keyframes: {
        'xp-pop': {
          '0%':   { transform: 'scale(1)', opacity: '1' },
          '50%':  { transform: 'scale(1.3)', opacity: '1' },
          '100%': { transform: 'scale(1) translateY(-20px)', opacity: '0' },
        },
        'level-flash': {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(245,158,11,0)' },
          '50%':     { boxShadow: '0 0 0 12px rgba(245,158,11,0.3)' },
        },
      },
      animation: {
        'xp-pop':      'xp-pop 1s ease-out forwards',
        'level-flash': 'level-flash 1s ease-in-out 3',
      },
    },
  },
  plugins: [],
}
