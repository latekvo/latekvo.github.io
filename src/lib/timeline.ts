// What src/data/timeline.ts shows as of a month: the items, periods and timeline dots, with
// later milestones and the photos only they show left out.

import {
  items as allItems,
  lanes,
  periods as allPeriods,
} from "../data/timeline.ts";
import type { Item, Milestone, Period } from "../data/timeline.ts";

// Dates are "YYYY-MM"; internally, months since year 0.
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const toMonth = (s: string) => {
  const [y = 0, m = 1] = s.split("-").map(Number);
  return y * 12 + m - 1;
};
export const yearOf = (m: number) => Math.floor(m / 12);
export const fmt = (m: number) => `${MONTHS[m % 12]} ${yearOf(m)}`;
export const fmtSpan = (s: number, e: number, ongoing: boolean) =>
  ongoing ? `${fmt(s)} – now` : s === e ? fmt(s) : `${fmt(s)} – ${fmt(e)}`;
export const fmtYears = (s: number, e: number, ongoing: boolean) =>
  ongoing
    ? `${yearOf(s)} – now`
    : yearOf(s) === yearOf(e)
      ? `${yearOf(s)}`
      : `${yearOf(s)} – ${yearOf(e)}`;
export const small = (src: string) => src.replace(/\.webp$/, "-sm.webp");

export interface Span extends Period {
  s: number;
  e: number;
  ongoing: boolean;
}
export interface Dot {
  key: string;
  item: Item;
  lane: string;
  month: number;
  label: string;
  text: string;
  shots: number[];
  agents?: boolean;
}
export type View = ReturnType<typeof asOf>;

export function asOf(now: number) {
  const laneNo: Record<string, number> = Object.fromEntries(
    lanes.map((l, i) => [l.id, i + 1]),
  );
  const ongoing = (x: { end?: string }) =>
    x.end === "now" || (x.end !== undefined && toMonth(x.end) >= now); // end is inclusive and may be planned

  // A milestone dated after `now` is dropped with the photos only it shows; an item whose
  // milestones are all later waits for the first.
  const current = allItems.filter((it) => toMonth(it.date) <= now);
  const items = current
    .map((it): Item => {
      const due = it.milestones?.filter((m) => toMonth(m.date) <= now);
      if (!it.milestones || !due || due.length === it.milestones.length)
        return it;
      const later = new Set(
        it.milestones.flatMap((m) => (due.includes(m) ? [] : m.images || [])),
      );
      for (const i of due.flatMap((m) => m.images || [])) later.delete(i);
      const kept = (it.images || [])
        .map((_, i) => i)
        .filter((i) => !later.has(i));
      return {
        ...it,
        images: kept.map((i) => it.images![i]!),
        milestones: due.map((m) =>
          m.images ? { ...m, images: m.images.map((i) => kept.indexOf(i)) } : m,
        ),
      };
    })
    .filter((it) => !it.milestones || it.milestones.length);
  const byId: Record<string, Item> = Object.fromEntries(
    items.map((it) => [it.id, it]),
  );
  const lastMonth = (it: Item) =>
    ongoing(it)
      ? now
      : Math.max(
          toMonth(it.end || it.date),
          ...(it.milestones || []).map((m) => toMonth(m.date)),
        );

  const periods: Span[] = allPeriods
    .filter((p) => toMonth(p.start) <= now)
    .map((p) => ({
      ...p,
      s: toMonth(p.start),
      e: ongoing(p) ? now : Math.min(toMonth(p.end ?? p.start), now),
      ongoing: ongoing(p),
    }));
  // Rows dated later too: a mistake there would otherwise fail the build that reaches them.
  for (const x of [...allPeriods, ...allItems])
    if (!laneNo[x.lane])
      throw new Error(`"${x.id}" has unknown lane "${x.lane}"`);
  for (const lane of lanes) {
    const own = allPeriods
      .filter((p) => p.lane === lane.id)
      .map((p) => ({
        id: p.id,
        s: toMonth(p.start),
        e: p.end === "now" ? Infinity : toMonth(p.end ?? p.start),
      }))
      .sort((a, b) => a.s - b.s);
    for (let i = 1; i < own.length; i++)
      if (own[i]!.s <= own[i - 1]!.e)
        throw new Error(
          `"${own[i - 1]!.id}" and "${own[i]!.id}" overlap in ${lane.id}`,
        );
  }

  // One dot per milestone, or one per item without milestones.
  const dots: Dot[] = items
    .flatMap((it) =>
      (it.milestones || ([{ date: it.date }] as Milestone[])).map((m, k) => ({
        key: `${it.id}.${k}`,
        item: it,
        lane: it.lane,
        month: toMonth(m.date),
        label: m.label || it.short || it.title,
        text: m.text || it.text,
        shots: m.images || (it.images || []).map((_, i) => i),
        agents: m.agents ?? it.agents,
      })),
    )
    .filter((d) => d.month <= now);

  // A period's card says what it was even before its item has a dot.
  const periodText = (p: Span) =>
    p.text || current.find((x) => x.id === p.item)?.text || "";

  return {
    now,
    lanes,
    laneNo,
    items,
    byId,
    periods,
    dots,
    ongoing,
    lastMonth,
    periodText,
  };
}
