# 0007 Filigran design system: first slice

Status: proposed, waiting for the owner to test (issue #22). Not merged.

## What was done
- Added `filigran-ui` 0.42.0 and its peer `filigran-icon`.
- Loaded `filigran-ui/theme.css` and `filigran-ui/index.css` in `src/main.tsx`.
- Both dialogs, the use-case type popin (`TypePopin`) and the keyboard shortcuts list, are now the FDS `Dialog` (Radix): focus trap, Escape, close button, click outside. The icon workaround is shared in `fdsDialog.ts`.
- MUI stays for everything else.

## Findings
- **No Tailwind v4 pipeline is needed to use the components.** `filigran-ui` ships precompiled CSS, scoped under the `.twp` class (theme variables on `:root` and `.dark`). A portal needs `className="twp dark"` on its content, as `TypePopin` does. Tailwind would only be needed to write our own utility classes, so it is not installed.
- **Bundle size.** Importing from the package root pulls in the whole library (tables, forms, editor): the JS bundle went from 962 kB to 2,334 kB (gzip 298 kB to 641 kB). The package has no deep imports and does not tree-shake. Adopting more of FDS first needs a fix (deep imports upstream, or a build that drops what is not used).
- **Fonts.** FDS CSS changes the page font (sans-serif stack); the title bar and tabs now look different from MUI's Roboto.
- **Gaps in filigran-ui 0.42.**
  - The Dialog close icon is an `svg role="img"` with no name (axe `svg-img-alt`). `TypePopin` hides it with `aria-hidden`; the button keeps its text "Close".
  - The packages `@mui/styles` 5 (a legacy MUI package) comes with it next to our MUI 9.
- FDS has no graph, no list-with-selection like the type sidebar, and no chips with a coloured border; those stay in MUI.

## To decide (owner)
Keep this slice, grow it (tabs, buttons, search input, tooltips), or drop it until the bundle size is fixed.
