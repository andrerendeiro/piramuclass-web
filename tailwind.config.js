/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ambar: '#F2AD0D',
        limao: '#9AFF00',
        'verde-escuro': '#1E3219',
        ciano: '#1AD1E6',
        grafite: '#303030',
        erro: '#C00000',
        fundo: '#FFFFFF',
        'fundo-claro': '#F7F7F7',
        borda: '#E5E5E5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};