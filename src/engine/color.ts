/* Colour names from the editor's swatches and HA's own palette, turned into CSS that always resolves.
   A name CSS doesn't know (amber, deep-orange, accent ...) would make every color-mix() built on it invalid,
   and the item would lose its fills, borders and switch track. */
const HA: Record<string, string> = {
  primary: '#03a9f4', red: '#f44336', pink: '#e91e63', purple: '#926bc7', 'deep-purple': '#6e41ab', indigo: '#3f51b5',
  blue: '#2196f3', 'light-blue': '#03a9f4', cyan: '#00bcd4', teal: '#009688', green: '#4caf50', 'light-green': '#8bc34a',
  lime: '#cddc39', yellow: '#ffeb3b', amber: '#ffc107', orange: '#ff9800', 'deep-orange': '#ff6f22', brown: '#795548',
  grey: '#9e9e9e', 'blue-grey': '#607d8b', black: '#000000', white: '#ffffff', disabled: '#bdbdbd',
};

/** the colour names Home Assistant knows, for the editor's words */
export const HA_COLOR_NAMES = Object.keys(HA);

export function cssColor(c?: string): string {
  if (!c) return '';
  const v = c.trim();
  if (v === 'accent') return 'var(--cc-acc)';
  if (HA[v]) return `var(--${v}-color, ${HA[v]})`;
  return v;
}
