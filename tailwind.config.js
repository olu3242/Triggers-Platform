/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        fire: '#FF3B1F',
        ember: '#FF6B35',
        spark: '#FFB703',
        ink: '#0A0A0A',
        ash: '#1A1A1A',
        smoke: '#2E2E2E',
        charcoal: '#1a1a1a',
        steel: '#2d2d2d',
        graphite: '#404040',
        slate: '#595959',
        mist: '#8C8C8C',
        dim: '#a6a6a6',
        fog: '#bfbfbf',
        pearl: '#d9d9d9',
        bone: '#F5F0E8',
        white: '#FFFFFF',
      },
      fontFamily: {
        'barlow-condensed': ['"Barlow Condensed"', 'sans-serif'],
        'barlow': ['Barlow', 'sans-serif'],
        'mono': ['"IBM Plex Mono"', 'monospace'],
      },
      borderRadius: {
        'none': '0',
        DEFAULT: '0',
      },
    },
  },
  plugins: [],
};
