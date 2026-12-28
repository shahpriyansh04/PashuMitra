// One family per script, so translated pages keep the same look
const anek = [
  ...['Latin', 'Devanagari', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Gujarati', 'Gurmukhi', 'Bangla', 'Odia'].map((script) => `Anek ${script} Variable`),
  'system-ui',
  'sans-serif',
];

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#20242C',
        stone: '#4B515C',
        rule: '#D3D6DB',
        brick: { DEFAULT: '#9A4536', dark: '#7F3629', wash: '#F8F2F1' },
        ochre: '#7C5A14',
        leaf: '#3F6650',
      },
      fontFamily: {
        sans: anek,
        display: ['Eczar Variable', ...anek],
      },
    },
  },
  plugins: [],
};
