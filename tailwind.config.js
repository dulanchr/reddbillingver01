const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: c('paper'), card: c('card'), ink: c('ink'), muted: c('muted'), line: c('line'),
        brand: c('brand'), 'on-brand': c('on-brand'), good: c('good'), bad: c('bad'), warn: c('warn'),
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
};
