/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFFFF',
        sidebar: '#F9FAFB',
        border: '#E5E7EB',
        ink: '#0F172A',
        slateBody: '#475569',
        slateMuted: '#94A3B8',
        emeraldOk: '#16A34A',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          '"Segoe UI"',
          'sans-serif',
        ],
        mono: ['"Cascadia Code"', '"Consolas"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
