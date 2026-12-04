// eslint-disable-next-line @typescript-eslint/no-require-imports
const defaultTheme = require('tailwindcss/defaultTheme');

// Neutral, very slightly warm greys. Replaces Tailwind's blue-tinted grays so
// every existing `gray-*` class across the app picks up the calmer palette.
const ink = {
  50: '#fafaf9',
  100: '#f1f0ee',
  200: '#e0deda',
  300: '#c8c5bf',
  400: '#9d9992',
  500: '#716d67',
  600: '#4a4844',
  700: '#2e2d2b',
  800: '#1d1c1b',
  900: '#131312',
  950: '#0c0c0b',
};

// No colour accent: indigo/purple (the codebase's "primary" hues) map onto a
// neutral ramp shifted one step lighter than gray, so selected states, links
// and progress read as soft white/grey instead of a hue.
const accent = {
  50: '#fafaf9',
  100: '#f1f0ee',
  200: '#e0deda',
  300: '#d6d3ce',
  400: '#c8c5bf',
  500: '#9d9992',
  600: '#716d67',
  700: '#4a4844',
  800: '#2e2d2b',
  900: '#1d1c1b',
  950: '#131312',
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  mode: 'jit',
  // The app is dark-only; third-party widgets using dark: variants must
  // follow that regardless of the OS theme.
  darkMode: 'class',
  content: [
    './node_modules/@seerr-team/react-tailwindcss-datepicker/dist/index.esm.js',
    './src/pages/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        gray: ink,
        indigo: accent,
        purple: accent,
      },
      transitionProperty: {
        'max-height': 'max-height',
        width: 'width',
      },
      fontFamily: {
        sans: ['Geist Variable', ...defaultTheme.fontFamily.sans],
      },
      typography: (theme) => ({
        DEFAULT: {
          css: {
            color: theme('colors.gray.300'),
            a: {
              color: theme('colors.indigo.300'),
              '&:hover': {
                color: theme('colors.indigo.200'),
              },
            },

            h1: {
              color: theme('colors.gray.300'),
            },
            h2: {
              color: theme('colors.gray.300'),
            },
            h3: {
              color: theme('colors.gray.300'),
            },
            h4: {
              color: theme('colors.gray.300'),
            },
            h5: {
              color: theme('colors.gray.300'),
            },
            h6: {
              color: theme('colors.gray.300'),
            },

            strong: {
              color: theme('colors.gray.400'),
            },

            code: {
              color: theme('colors.gray.300'),
            },

            figcaption: {
              color: theme('colors.gray.500'),
            },
          },
        },
      }),
    },
    aspectRatio: {
      auto: 'auto',
      square: '1 / 1',
      video: '16 / 9',
      1: '1',
      2: '2',
      3: '3',
      4: '4',
      5: '5',
      6: '6',
      7: '7',
      8: '8',
      9: '9',
      10: '10',
      11: '11',
      12: '12',
      13: '13',
      14: '14',
      15: '15',
      16: '16',
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
  ],
};
