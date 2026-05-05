/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base:     '#060d12',
          surface:  '#0c1a22',
          elevated: '#112330',
          hover:    '#162c3a',
        },
        brand: {
          green:  '#25f29a',
          cyan:   '#38d9f2',
          purple: '#9b8cff',
          amber:  '#f4b942',
          red:    '#ff5d6c',
        },
        text: {
          primary:   '#e8fff4',
          secondary: '#8db5a8',
          muted:     '#4d6b62',
        },
        // Legacy aliases kept for backwards compat
        bg2: '#0a0a0f',
        card: '#12121a',
        accent: '#25f29a',
        'accent-dim': '#1ad485',
        'accent-glow': 'rgba(37, 242, 154, 0.15)',
        border: 'rgba(56, 217, 242, 0.10)',
        muted: '#4d6b62',
        text2: '#e8fff4',
        'text-dim': '#8db5a8',
        warning: '#f4b942',
        danger: '#ff5d6c',
        info: '#38d9f2',
        success: '#25f29a',
      },
      fontFamily: {
        sans:  ['Manrope', 'system-ui', 'sans-serif'],
        head:  ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Courier New', 'monospace'],
      },
      boxShadow: {
        'glow-green':  '0 0 20px rgba(37, 242, 154, 0.20)',
        'glow-cyan':   '0 0 20px rgba(56, 217, 242, 0.15)',
        'card':        '0 4px 24px rgba(0, 0, 0, 0.30)',
        'panel':       '0 8px 40px rgba(0, 0, 0, 0.40)',
        accent: '0 0 20px rgba(37, 242, 154, 0.30)',
        'accent-sm': '0 0 10px rgba(37, 242, 154, 0.20)',
      },
      borderRadius: {
        'card': '12px',
        'sm-card': '8px',
      },
      backgroundImage: {
        'grid-dots': 'radial-gradient(circle, rgba(56,217,242,0.04) 1px, transparent 1px)',
        'hero-glow': 'radial-gradient(ellipse at 70% 40%, rgba(155,140,255,0.08) 0%, transparent 60%)',
        'btn-primary': 'linear-gradient(135deg, #25f29a 0%, #1ad485 100%)',
        'btn-wallet':  'linear-gradient(135deg, #9b8cff 0%, #38d9f2 100%)',
        'text-brand':  'linear-gradient(90deg, #25f29a, #9b8cff)',
      },
      backgroundSize: {
        'dots': '28px 28px',
      },
      animation: {
        'pulse-green': 'pulse-green 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.4s ease-out',
        'fade-in': 'fade-in 0.4s ease-out',
        'float': 'float 4s ease-in-out infinite',
        'pulse-dot': 'pulse-dot 2s ease-in-out infinite',
      },
      keyframes: {
        'pulse-green': {
          '0%, 100%': { boxShadow: '0 0 5px rgba(37, 242, 154, 0.2)' },
          '50%': { boxShadow: '0 0 25px rgba(37, 242, 154, 0.5)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
      },
    },
  },
  plugins: [],
};
