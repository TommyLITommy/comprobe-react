/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        win32: {
          bg: '#f0f0f0',
          border: '#d4d4d4',
          title: '#0078d7',
          menuHover: '#e5f3ff',
          menuActive: '#cce8ff',
          tabActive: '#e8f4ff',
          status: '#f0f0f0',
        },
        hci: { blue: '#0066cc', green: '#009900', orange: '#cc6600', purple: '#9900cc', red: '#cc0000' }
      },
      fontFamily: {
        mono: ['Consolas', 'Courier New', 'monospace'],
      }
    },
  },
  plugins: [],
}