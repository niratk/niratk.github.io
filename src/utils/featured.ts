export interface TopDisplayItem<T> {
  item: T;
  pinned: boolean;
}

/**
 * Select items for top-page summary sections.
 * - Up to `maxPinned` newest items with `featured: true` are pinned first.
 * - Older `featured: true` items beyond `maxPinned` lose pinned priority and
 *   fall back into the normal recent order alongside non-featured items.
 */
export function selectTopItems<
  T extends { id: string; data: { featured: boolean } },
>(items: T[], limit = 3, maxPinned = 2): TopDisplayItem<T>[] {
  const effectiveMaxPinned = Math.min(limit, maxPinned);
  const pinnedItems = items
    .filter((item) => item.data.featured)
    .slice(0, effectiveMaxPinned);
  const pinnedIds = new Set(pinnedItems.map((item) => item.id));
  const recentItems = items
    .filter((item) => !pinnedIds.has(item.id))
    .slice(0, Math.max(0, limit - pinnedItems.length));

  return [
    ...pinnedItems.map((item) => ({ item, pinned: true })),
    ...recentItems.map((item) => ({ item, pinned: false })),
  ];
}
