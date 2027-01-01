// Canvas colours for each theme, as 'r,g,b'. They match --ink, --lime and --red in global.css.
const dark = { ink: '236,232,220', lime: '198,244,50', red: '255,90,54', field: '198,244,50', fieldStrength: 0.75 };
const light = { ink: '21,23,15', lime: '77,108,0', red: '190,46,12', field: '128,160,40', fieldStrength: 0.3 }; // field: dots near the cursor, quiet on light
export const colours = { ...dark };

/** Keeps `colours` current and calls `redraw` after each change. */
export function onTheme(redraw: () => void) {
  const apply = () => Object.assign(colours, document.documentElement.dataset.theme === 'light' ? light : dark);
  apply();
  new MutationObserver(() => { apply(); redraw(); }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}
