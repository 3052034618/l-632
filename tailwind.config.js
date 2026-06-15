/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: { center: true },
    extend: {
      colors: {
        brand: {
          50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 300: '#6EE7B7',
          400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857',
          800: '#065F46', 900: '#064E3B'
        },
        warm: {
          50: '#FFFBEB', 100: '#FEF3C7', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706'
        },
        info: { 400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB' },
        danger: { 500: '#EF4444', 600: '#DC2626' },
        ink: { 50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0', 300: '#CBD5E1', 500: '#64748B', 700: '#334155', 800: '#1E293B', 900: '#0F172A' }
      },
      fontFamily: {
        display: ['"Noto Serif SC"', 'serif'],
        sans: ['"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 4px 20px rgba(16, 185, 129, 0.08)',
        card: '0 8px 30px rgba(15, 23, 42, 0.06)',
        hover: '0 12px 40px rgba(16, 185, 129, 0.15)',
        glow: '0 0 24px rgba(16, 185, 129, 0.25)'
      },
      animation: {
        'pulse-ring': 'pulseRing 1.8s cubic-bezier(0.215, 0.61, 0.355, 1) infinite',
        'fade-up': 'fadeUp .5s ease forwards',
        'ticker': 'ticker 30s linear infinite'
      },
      keyframes: {
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(16,185,129,0.5)' }, '100%': { boxShadow: '0 0 0 16px rgba(16,185,129,0)' } },
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        ticker: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } }
      }
    }
  },
  plugins: []
};
