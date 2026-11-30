export function articleTypography(font, size) {
  const families = { serif: '"Batang", "AppleMyungjo", Georgia, serif', mono: 'Consolas, "D2Coding", monospace' };
  return {
    fontFamily: Object.hasOwn(families, font) ? families[font] : 'inherit',
    fontSize: ['14px', '16px', '18px', '20px', '24px', '28px', '32px'].includes(size) ? size : '16px',
  };
}
