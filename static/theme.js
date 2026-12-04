// Design tokens (Stitch design). Colors are CSS variables so the Time Machine can re-theme the
// same pages per era (see eras.css). The defaults below ARE the "Now" design.
(function () {
  const NOW = {
    'primary': '183 255 42', 'on-primary': '8 10 8', 'primary-container': '35 54 0', 'on-primary-container': '213 255 142',
    'secondary': '198 241 127', 'on-secondary': '19 31 0',
    'surface': '8 10 8', 'on-surface': '245 247 244', 'surface-container-low': '14 17 14', 'surface-container': '21 25 21',
    'surface-container-high': '30 36 30', 'on-surface-variant': '171 172 168', 'outline': '48 54 48', 'outline-variant': '69 71 68',
    'warning': '245 184 46', 'warning-container': '45 34 5', 'on-warning-container': '255 224 140',
    'info': '122 215 255', 'info-container': '9 38 53', 'on-info-container': '199 238 255',
    'error': '255 84 73', 'error-container': '65 0 2', 'on-error-container': '255 218 214',
  };
  const colors = {}, vars = [];
  for (const [k, v] of Object.entries(NOW)) { colors[k] = `rgb(var(--c-${k}) / <alpha-value>)`; vars.push(`--c-${k}:${v}`); }
  const st = document.createElement('style'); st.textContent = `:root{${vars.join(';')}}`; document.head.appendChild(st);
  tailwind.config = {
    darkMode: 'class',
    theme: { extend: {
      colors,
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
})();
