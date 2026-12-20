// There is no industry-to-category link in the schema, so we match on words.
// A category is relevant when one of its key words (e.g. "laboratory", "water", "detergent")
// appears in the industry's name, summary or description. With no match we show every category.
const STOP = new Set(['and', 'chemicals', 'chemical', 'the', 'for', 'of', 'products']);

const stem = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '').slice(0, 5);

export function relevantCategories<C extends { name: string; summary: string }>(
  industry: { name: string; summary: string; description: string },
  categories: C[],
): C[] {
  const text = `${industry.name} ${industry.summary} ${industry.description}`.toLowerCase();
  const words = new Set(text.split(/[^a-z]+/).filter((w) => w.length > 3).map(stem));
  const hits = categories.filter((c) =>
    c.name.split(/\s+/).map((w) => w.toLowerCase()).filter((w) => w.length > 2 && !STOP.has(w)).some((w) => words.has(stem(w))),
  );
  return hits.length ? hits : categories;
}
