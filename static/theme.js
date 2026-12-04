// Design tokens from the Stitch design, shared by the public app and the officer dashboard.
tailwind.config = {
  darkMode: 'class',
  theme: { extend: {
    colors: {
      'primary': '#B7FF2A', 'on-primary': '#080A08', 'primary-container': '#233600', 'on-primary-container': '#D5FF8E',
      'secondary': '#C6F17F', 'on-secondary': '#131F00',
      'surface': '#080A08', 'on-surface': '#F5F7F4', 'surface-container-low': '#0E110E', 'surface-container': '#151915',
      'surface-container-high': '#1E241E', 'on-surface-variant': '#ABACA8', 'outline': '#303630', 'outline-variant': '#454744',
      'warning': '#F5B82E', 'warning-container': '#2D2205', 'on-warning-container': '#FFE08C',
      'info': '#7AD7FF', 'info-container': '#092635', 'on-info-container': '#C7EEFF',
      'error': '#FF5449', 'error-container': '#410002', 'on-error-container': '#FFDAD6',
    },
    borderRadius: { sm: '6px', DEFAULT: '10px', md: '12px', lg: '16px', xl: '20px', full: '9999px' },
    spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px', 'gutter-xl': '32px' },
    fontFamily: {
      headline: ['"Afacad Flux"', 'sans-serif'], title: ['"Afacad Flux"', 'sans-serif'],
      body: ['"Instrument Sans"', 'sans-serif'], label: ['"Instrument Sans"', 'sans-serif'],
      mono: ['"Source Code Pro"', 'monospace'],
    },
    fontSize: {
      'display-lg': ['44px', { lineHeight: '50px', letterSpacing: '-0.5px', fontWeight: '700' }],
      'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '-0.25px', fontWeight: '700' }],
      'headline-lg': ['32px', { lineHeight: '38px', letterSpacing: '-0.25px', fontWeight: '700' }],
      'headline-md': ['24px', { lineHeight: '30px', fontWeight: '600' }],
      'title-lg': ['20px', { lineHeight: '26px', fontWeight: '600' }],
      'title-md': ['16px', { lineHeight: '22px', fontWeight: '600' }],
      'body-lg': ['16px', { lineHeight: '24px', fontWeight: '400' }],
      'body-md': ['14px', { lineHeight: '20px', fontWeight: '400' }],
      'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '600' }],
      'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.25px', fontWeight: '600' }],
      'mono-md': ['14px', { lineHeight: '20px', fontWeight: '600' }],
      'mono-sm': ['12px', { lineHeight: '16px', fontWeight: '500' }],
    },
    transitionDuration: { 'state-change': '120ms', 'surface-enter': '220ms' },
  } },
};
