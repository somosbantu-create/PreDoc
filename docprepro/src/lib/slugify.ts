export function slugify(input: string): string {
  const withoutDiacritics = input.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = withoutDiacritics
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'projeto';
}
