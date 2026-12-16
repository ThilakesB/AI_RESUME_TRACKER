import { similarity, type StaticModel } from "mini-semantic-search";
import type { Watch } from "./data";
import type { Listing } from "./Openings";

export type RequestData = { rows: Listing[]; text: string; watch: Watch };
export type Hit = { item: Listing; excerpt: string; common: string[] };

function words(text: string) {
  return new Set(
    text
      .toLowerCase()
      .match(/[a-z][a-z0-9+#.]*/g)
      ?.map((t) => t.replace(/\.+$/, ""))
      .filter(
        (t) =>
          t.length > 2 &&
          !/^(and|the|for|new|graduate|with|our|from|entry|level|team|are|year|grad|junior|program|early|career)$/.test(
            t,
          ),
      ),
  );
}

export function rank(
  model: StaticModel,
  { rows, text, watch }: RequestData,
): Hit[] {
  // Split PDF text too, even when it has no line breaks. Keep excerpts verbatim.
  const fragments = text
    .replace(/https?:\/\/\S+|\S+@\S+|\+?\d[\d ()-]{7,}\d/g, " ")
    .split(/[\n•]+|(?<=[.!?])\s+/)
    .flatMap((line) => line.match(/.{1,170}(?:\s|$)|.{170}/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => words(s).size > 0)
    .slice(0, 100);
  if (!fragments.length) return [];
  const vectors = model.embedMany(fragments);
  const resume = words(fragments.join(" "));
  const goal = watch.goal.trim() ? model.embed(watch.goal) : null;
  const similar = watch.similar ? model.embed(watch.similar) : null;
  const location = watch.location
    .trim()
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const dismissed = new Set(watch.hidden);
  const ranked = [];
  for (const item of rows) {
    if (
      dismissed.has(item.url) ||
      (watch.degree && !item.degrees.includes(watch.degree))
    )
      continue;
    const places = item.location
      .toLowerCase()
      .split(" · ")
      .map((s) => s.split(/[^\p{L}\p{N}]+/u));
    if (
      !places.some((place) => location.every((token) => place.includes(token)))
    )
      continue;
    const title = item.title.replace(
      /\b(new grad(uate)?|entry level|20\d\d)\b/gi,
      " ",
    );
    const vector = model.embed(title + " " + title + " " + item.category);
    let best = -1,
      index = 0;
    vectors.forEach((v, i) => {
      const score = similarity(v, vector);
      if (score > best) {
        best = score;
        index = i;
      }
    });
    const common = [...words(title)].filter((t) => resume.has(t));
    const target = goal ? similarity(goal, vector) : 0;
    // Similarity is a ranking signal, not an estimate of hiring probability.
    if ((best < 0.22 && !common.length) || (goal && target < 0.16)) continue;
    const fit = best + Math.min(common.length, 3) * 0.055;
    const score =
      (goal ? 0.54 * target + 0.46 * fit : fit) +
      (similar ? 0.35 * similarity(similar, vector) : 0);
    ranked.push({ item, excerpt: fragments[index], common, score });
  }
  const seen = new Set<string>();
  return ranked
    .sort((a, b) => b.score - a.score)
    .filter(({ item }) => {
      const key = [item.company, item.title, item.location]
        .join("|")
        .toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 30);
}
