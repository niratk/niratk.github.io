import { getCollection, type CollectionEntry } from 'astro:content';
import { selectTopItems, type TopDisplayItem } from '@/utils/featured';

export type WorkEntry = CollectionEntry<'works'>;
export type WorkCategory = WorkEntry['data']['category'];
export type WorkStatus = NonNullable<WorkEntry['data']['status']>;

export interface CategoryCount {
  name: WorkCategory;
  slug: string;
  count: number;
}

const CATEGORY_ORDER: WorkCategory[] = ['Game', 'Hardware', 'Software', 'Other'];

export async function getPublishedWorks(): Promise<WorkEntry[]> {
  const works = await getCollection('works', ({ data }) => {
    return import.meta.env.PROD ? !data.draft : true;
  });

  return works.sort((a, b) => {
    const dateDiff = b.data.sortDate.valueOf() - a.data.sortDate.valueOf();
    if (dateDiff !== 0) return dateDiff;
    return a.data.title.localeCompare(b.data.title, 'ja');
  });
}

export function getTopWorks(
  works: WorkEntry[],
  limit = 3,
  maxPinned = 2,
): TopDisplayItem<WorkEntry>[] {
  return selectTopItems(works, limit, maxPinned);
}

export function slugifyCategory(category: string): string {
  return category.trim().toLowerCase().replace(/\s+/g, '-');
}

export function getWorkCategories(works: WorkEntry[]): CategoryCount[] {
  const counts = new Map<WorkCategory, number>();

  for (const work of works) {
    const category = work.data.category;
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  return CATEGORY_ORDER.filter((category) => (counts.get(category) ?? 0) > 0).map(
    (category) => ({
      name: category,
      slug: slugifyCategory(category),
      count: counts.get(category) ?? 0,
    }),
  );
}

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}
