/** Shared normalized collection shape used by feature slices. */
export interface Normalized<T> {
  byId: Record<string, T>;
  allIds: string[];
}

export function normalize<T extends { id: string }>(items: T[]): Normalized<T> {
  const byId: Record<string, T> = {};
  const allIds: string[] = [];
  for (const item of items) {
    if (!(item.id in byId)) allIds.push(item.id);
    byId[item.id] = item;
  }
  return { byId, allIds };
}
