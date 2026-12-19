/** Gap in filigran-ui 0.42: its close icon is an svg with role="img" and no name (axe svg-img-alt). The button already has the text "Close", so hide the icon. */
export const hideUnnamedIcons = (el: HTMLElement | null) => {
  el?.querySelectorAll('svg[role="img"]:not([aria-label])').forEach((s) => s.setAttribute('aria-hidden', 'true'));
};

