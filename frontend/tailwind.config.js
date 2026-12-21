/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#176B43',
          dark: '#0E4F32',
          light: '#E8F5ED',
          hover: '#125836',
          muted: '#2D8A5E',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          bg: '#FCFBFC',
          subtle: '#F5F4F5',
        },
        ink: {
          DEFAULT: '#172033',
          secondary: '#64748B',
          muted: '#94A3B8',
        },
        border: {
          DEFAULT: '#E2E8F0',
          strong: '#CBD5E1',
        },
        status: {
          critical: '#DC2626',
          warning: '#D97706',
          info: '#2563EB',
          success: '#176B43',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'Inter',
          '"Noto Sans Telugu"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Gurmukhi"',
          '"Noto Sans Oriya"',
          '"Noto Sans Arabic"',
          'system-ui',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '16px',
        control: '12px',
        panel: '18px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.08)',
        nav: '0 1px 2px rgba(15, 23, 42, 0.06)',
        modal: '0 20px 45px rgba(15, 23, 42, 0.16)',
      },
    },
  },
  plugins: [],
};
