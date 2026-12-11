function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd');
}

export function matchesSearch(value: string, search: string) {
  return normalize(value).includes(normalize(search.trim()));
}
