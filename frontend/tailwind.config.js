/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        sail: {
          navy:       '#002B49',
          'navy-600': '#003d6b',
          'navy-700': '#002340',
          red:        '#C8102E',
          'red-400':  '#e8192e',
          gold:       '#F0A500',
          sky:        '#E5F1F6',
          bg:         '#f0f4f8',
          surface:    '#ffffff',
          border:     '#e2e8f0',
          text:       '#1e293b',
          muted:      '#64748b',
          // Aliases used throughout components
          dark:       '#0f172a',  // sail-dark  → deep slate (sidebar bg)
          accent:     '#C8102E',  // sail-accent → SAIL red
          light:      '#EFF6FF',  // sail-light  → pale blue badge bg
        },
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
      },
      boxShadow: {
        'card':  '0 1px 3px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.06)',
        'card-hover': '0 4px 16px rgba(0,0,0,.1)',
        'modal': '0 12px 40px rgba(0,0,0,.14)',
      },
      animation: {
        'fade-in':  'fadeIn .2s ease',
        'slide-up': 'slideUp .25s ease',
        'spin-slow': 'spin 1.5s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { transform: 'translateY(16px)', opacity: '0' }, to: { transform: 'translateY(0)', opacity: '1' } },
      },
    },
  },
  plugins: [],
}
