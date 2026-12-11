const rgb = name => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ['./index.html'],
  theme: {
    colors: {
      transparent: 'transparent',
      white: '#EDE7DF',
      slate: { 50: rgb('surface'), 100: rgb('surface-alt') },
      brand: {
        dark: rgb('ink'),
        slate: rgb('ink'),
        soft: rgb('copy'),
        muted: rgb('copy'),
        line: rgb('rule'),
        light: rgb('surface-alt'),
        primary: rgb('accent'),
        primaryDark: rgb('copy'),
        secondary: rgb('metal'),
        accent: rgb('accent'),
        sky: rgb('accent'),
        rose: rgb('metal')
      }
    },
    boxShadow: { none: 'none' }
  }
};
