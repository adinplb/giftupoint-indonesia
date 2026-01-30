/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens: {
      'xs': '375px',      // Small mobile
      'sm': '640px',      // Large mobile
      'md': '768px',      // iPad Mini / iPad 10" portrait
      'lg': '1024px',     // iPad 10" landscape / iPad 12" portrait
      'xl': '1280px',     // iPad 13" / Desktop
      '2xl': '1536px',    // Large desktop
      // iPad-specific breakpoints
      'ipad-portrait': { 'min': '768px', 'max': '1024px' },
      'ipad-landscape': { 'min': '1024px', 'max': '1366px' },
    },
    extend: {
      colors: {
        // Giftu Brand Colors - New v2.0
        'brand-purple': '#8B5CF6',
        'brand-teal': '#5EEAD4',
        'dark-navy': '#0F172A',
        // Legacy colors
        'giftu-purple': '#DDBCFD',
        'accent-mint': '#B2E0D8',
        'expressive-green': '#7BC692',
        'expressive-yellow': '#ECD79F',
        'expressive-coral': '#E16565',
        'expressive-blue': '#82A6E1',
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        accent: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
      },
      fontFamily: {
        'heading': ['"Plus Jakarta Sans"', 'sans-serif'],
        'body': ['"SF Pro"', 'system-ui', 'sans-serif'],
        'serif-elegant': ['"Playfair Display"', 'serif'],
      },
      animation: {
        'sticker': 'sticker-float 4s ease-in-out infinite',
      },
      keyframes: {
        'sticker-float': {
          '0%, 100%': { transform: 'translateY(0) rotate(-5deg)' },
          '50%': { transform: 'translateY(-15px) rotate(5deg)' },
        },
      },
    },
  },
  plugins: [],
}
