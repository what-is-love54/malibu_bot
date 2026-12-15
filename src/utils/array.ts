/** Splits an array into rows of the given size: chunk([1, 2, 3], 2) → [[1, 2], [3]]. */
export function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}
