/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Giftu Brand Colors
        'giftu-purple': '#DDBCFD', // Giftu Gentle Purple - Primary brand color
        'accent-mint': '#B2E0D8', // Accent Mint - Secondary/accent color
        'expressive-green': '#7BC692', // Expressive color 1
        'expressive-yellow': '#ECD79F', // Expressive color 2
        'expressive-coral': '#E16565', // Expressive color 3
        'expressive-blue': '#82A6E1', // Expressive color 4
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#DDBCFD', // Giftu Purple as primary
          600: '#c99ef9',
          700: '#a56cf5',
          800: '#8b5cf6',
          900: '#7c3aed',
        },
        accent: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#B2E0D8', // Accent Mint
          600: '#14b8a6',
          700: '#0d9488',
          800: '#0f766e',
          900: '#115e59',
        },
      },
      fontFamily: {
        // Giftu Brand Typography
        'heading': ['"Plus Jakarta Sans"', 'sans-serif'], // For headings
        'body': ['"SF Pro"', 'system-ui', 'sans-serif'], // For body text and numbers
      },
    },
  },
  plugins: [],
}
