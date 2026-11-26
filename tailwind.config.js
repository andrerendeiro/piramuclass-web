/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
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
      borderRadius: {
        card: '12px',
        campo: '8px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};