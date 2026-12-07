/**
 * Dark theme for the whole app, without a `dark:` variant on every element.
 *
 * The UI was written with light-mode utilities (bg-white, text-gray-900, bg-blue-50 ...).
 * Instead of adding a `dark:` twin to ~1,500 classes, this plugin re-points those
 * utilities by ROLE when <html> has the `dark` class:
 *
 *   surfaces  bg-white, bg-gray-50..300             -> dark surfaces
 *   text      text-gray-900..500                     -> light greys
 *   borders   border-gray-100..300, divide-gray-100  -> subtle dark lines
 *   tints     bg-{colour}-50/100, border-{colour}-200, text-{colour}-700/800/900
 *                                                    -> dark tints with light text
 *
 * Solid colours (bg-blue-600 buttons, bg-gray-900 tooltips) and text on gradients
 * (text-white, text-blue-100) keep their light-mode values, so they still read.
 * Hover and focus variants are generated too, so a hover never flashes a light colour.
 * New components can still use `dark:` utilities directly for anything special.
 */
import plugin from 'tailwindcss/plugin.js';

// Dark palette, exposed as CSS variables in index.css (:root.dark).
const surface = {
  'bg-white': 'var(--surface)',
  'bg-gray-50': 'var(--canvas)',
  'bg-gray-100': 'var(--raised)',
  'bg-gray-200': 'var(--raised-2)',
  'bg-gray-300': 'var(--raised-3)',
};
const text = {
  'text-gray-900': 'var(--ink)',
  'text-gray-800': 'var(--ink)',
  'text-gray-700': 'var(--ink-2)',
  'text-gray-600': 'var(--ink-3)',
  'text-gray-500': 'var(--ink-4)',
};
const border = {
  'border-gray-100': 'var(--line)',
  'border-gray-200': 'var(--line)',
  'border-gray-300': 'var(--line-strong)',
  'border-white': 'var(--surface)',
};

const TINTED = [
  // must exist in the theme's colours
 'blue', 'indigo', 'purple', 'violet', 'green', 'emerald', 'teal', 'red', 'rose', 'pink', 'yellow', 'amber', 'orange'];

const VARIANTS = [
  ['', ''],
  ['hover\\:', ':hover'],
  ['focus\\:', ':focus'],
  ['group-hover\\:', '', '.group:hover '],
];

function rules(map, property) {
  const out = {};
  for (const [cls, value] of Object.entries(map)) {
    for (const [prefix, pseudo, parent = ''] of VARIANTS) {
      out[`.dark ${parent}.${prefix}${cls}${pseudo}`] = { [property]: value };
    }
  }
  return out;
}

export default plugin(({ addBase, theme }) => {
  const colors = theme('colors');
  const tintBg = {};
  const tintBorder = {};
  const tintText = {};
  for (const name of TINTED) {
    const c = colors[name];
    tintBg[`bg-${name}-50`] = `color-mix(in srgb, ${c[400]} 9%, var(--surface))`;
    tintBg[`bg-${name}-100`] = `color-mix(in srgb, ${c[400]} 15%, var(--surface))`;
    tintBorder[`border-${name}-100`] = `color-mix(in srgb, ${c[400]} 22%, var(--surface))`;
    tintBorder[`border-${name}-200`] = `color-mix(in srgb, ${c[400]} 30%, var(--surface))`;
    tintText[`text-${name}-700`] = c[300];
    tintText[`text-${name}-800`] = c[200];
    tintText[`text-${name}-900`] = c[100];
  }

  addBase({
    ...rules(surface, 'background-color'),
    ...rules(tintBg, 'background-color'),
    ...rules(text, 'color'),
    ...rules(tintText, 'color'),
    ...rules(border, 'border-color'),
    ...rules(tintBorder, 'border-color'),
    '.dark .divide-gray-100 > :not([hidden]) ~ :not([hidden]), .dark .divide-gray-200 > :not([hidden]) ~ :not([hidden])': {
      borderColor: 'var(--line)',
    },
    '.dark .to-white': { '--tw-gradient-to': 'var(--surface) var(--tw-gradient-to-position)' },
    '.dark .from-white': {
      '--tw-gradient-from': 'var(--surface) var(--tw-gradient-from-position)',
      '--tw-gradient-stops': 'var(--tw-gradient-from), var(--tw-gradient-to)',
    },
    // Gradient cards that start from a pale tint (from-blue-50 to-indigo-50 ...)
    ...Object.fromEntries(
      TINTED.flatMap((name) => [
        [`.dark .from-${name}-50, .dark .from-${name}-100`, {
          '--tw-gradient-from': `color-mix(in srgb, ${colors[name][400]} 12%, var(--surface)) var(--tw-gradient-from-position)`,
          '--tw-gradient-stops': 'var(--tw-gradient-from), var(--tw-gradient-to)',
        }],
        [`.dark .to-${name}-50, .dark .to-${name}-100`, {
          '--tw-gradient-to': `color-mix(in srgb, ${colors[name][400]} 8%, var(--surface)) var(--tw-gradient-to-position)`,
        }],
      ]),
    ),
  });
});
