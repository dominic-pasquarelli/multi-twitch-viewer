import { describe, expect, it } from 'vitest';
import { DEFAULT_LAYOUT_OPTIONS, type Size } from '@/lib/layout';
import type { ViewState } from '@/lib/view/types';
import { streamSections } from '@/lib/view/groups';
import {
  addChannels,
  emptyView,
  setMain,
  setFocusedChannels,
  setMultiScale,
} from '@/lib/view/operations';
import { computeGroupedLayout, SECTION_LABEL_HEIGHT } from './groupedLayout';

function expectGeometry(view: ViewState, size: Size) {
  const layout = computeGroupedLayout(view, streamSections(view), size, DEFAULT_LAYOUT_OPTIONS);
  const shown = streamSections(view).flatMap((section) => section.channels);
  expect([...layout.tiles.keys()].sort()).toEqual([...shown].sort());
  expect(new Set(layout.order).size).toBe(shown.length);
  expect(layout.rects).toEqual(layout.order.map((channel) => layout.tiles.get(channel)));
  for (const rect of layout.rects) {
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThan(0);
    expect(rect.x).toBeGreaterThanOrEqual(-1);
    expect(rect.y).toBeGreaterThanOrEqual(-1);
    expect(rect.x + rect.width).toBeLessThanOrEqual(size.width + 1);
    expect(rect.y + rect.height).toBeLessThanOrEqual(size.height + 1);
    expect(Math.abs(rect.height - rect.width / DEFAULT_LAYOUT_OPTIONS.aspect)).toBeLessThanOrEqual(
      1,
    );
  }
  const regions = [
    ...layout.sections,
    ...(layout.focused ? [layout.focused] : []),
    ...(layout.focuses ?? []),
  ];
  regions.forEach(({ rect: a }, i) =>
    regions.slice(i + 1).forEach(({ rect: b }) => {
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      expect(overlapX <= 1 || overlapY <= 1).toBe(true);
    }),
  );
  for (const section of layout.sections) {
    for (const channel of section.channels) {
      const tile = layout.tiles.get(channel)!;
      expect(tile.x).toBeGreaterThanOrEqual(section.rect.x - 1);
      expect(tile.y).toBeGreaterThanOrEqual(
        section.rect.y + (view.groups?.length ? SECTION_LABEL_HEIGHT : 0) - 1,
      );
      expect(tile.x + tile.width).toBeLessThanOrEqual(section.rect.x + section.rect.width + 1);
      expect(tile.y + tile.height).toBeLessThanOrEqual(section.rect.y + section.rect.height + 1);
    }
  }
  if (layout.focused) {
    const main = layout.tiles.get(layout.focused.channel)!;
    expect(main.y).toBe(layout.focused.rect.y + SECTION_LABEL_HEIGHT);
    expect(layout.order[0]).toBe(layout.focused.channel);
    for (const [channel, rect] of layout.tiles) {
      if (channel !== layout.focused.channel) expect(main.width).toBeGreaterThan(rect.width);
    }
  }
  layout.rects.forEach((a, i) =>
    layout.rects.slice(i + 1).forEach((b) => {
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      expect(overlapX <= 1 || overlapY <= 1).toBe(true);
    }),
  );
  return layout;
}

describe('grouped viewer geometry', () => {
  it.each([
    { width: 1920, height: 1080 },
    { width: 800, height: 1100 },
    { width: 640, height: 360 },
    { width: 360, height: 640 },
  ])(
    'fits two and three equal focus peers with smaller non-overlapping backgrounds at %j',
    (size) => {
      for (const count of [2, 3, 4, 8, 16]) {
        const channels = Array.from({ length: count }, (_, i) => `stream${i}`);
        for (const focusCount of [2, 3].filter((n) => n <= count)) {
          for (const grouped of [false, true]) {
            const v = setFocusedChannels(
              {
                ...addChannels(emptyView(), channels),
                ...(grouped
                  ? {
                      groups: [
                        {
                          id: 'first',
                          name: 'First',
                          channels: channels.slice(0, Math.ceil(count / 2)),
                        },
                        {
                          id: 'second',
                          name: 'Second',
                          channels: channels.slice(Math.ceil(count / 2)),
                        },
                      ],
                    }
                  : {}),
              },
              channels.slice(0, focusCount),
            );
            const layout = expectGeometry(v, size);
            expect(layout.order.slice(0, focusCount)).toEqual(channels.slice(0, focusCount));
            const width = layout.tiles.get(channels[0]!)!.width;
            for (const c of channels.slice(0, focusCount)) {
              expect(Math.abs(layout.tiles.get(c)!.width - width)).toBeLessThanOrEqual(1);
            }
            for (const c of channels.slice(focusCount)) {
              expect(layout.tiles.get(c)!.width).toBeLessThan(width);
            }
          }
        }
      }
    },
  );
  const view = {
    ...addChannels(emptyView(), ['a', 'b', 'c', 'd', 'e']),
    groups: [
      { id: 'gta', name: 'GTA', channels: ['a', 'b', 'c'] },
      { id: 'minecraft', name: 'Minecraft', channels: ['d', 'e'] },
    ],
  };
  it.each([
    { width: 1800, height: 900 },
    { width: 800, height: 1100 },
  ])('keeps every tile inside its labeled section at %j', (size) => {
    const layout = computeGroupedLayout(view, streamSections(view), size, DEFAULT_LAYOUT_OPTIONS);
    expect(layout.tiles.size).toBe(5);
    for (const section of layout.sections) {
      for (const channel of section.channels) {
        const rect = layout.tiles.get(channel)!;
        expect(rect.x).toBeGreaterThanOrEqual(section.rect.x - 1);
        expect(rect.y).toBeGreaterThanOrEqual(section.rect.y + 23);
        expect(rect.x + rect.width).toBeLessThanOrEqual(section.rect.x + section.rect.width + 1);
        expect(rect.y + rect.height).toBeLessThanOrEqual(section.rect.y + section.rect.height + 1);
      }
    }
    const rects = layout.rects;
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach((b) => {
        const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        expect(overlapX <= 1 || overlapY <= 1).toBe(true);
      }),
    );
  });
  it('focuses one stream across groups and isolated tabs use only their members', () => {
    const focused = setMain(view, 'b');
    const all = computeGroupedLayout(
      focused,
      streamSections(focused),
      { width: 1800, height: 900 },
      DEFAULT_LAYOUT_OPTIONS,
    );
    expect(all.focused?.channel).toBe('b');
    expect(all.tiles.get('b')!.width).toBeGreaterThan(all.tiles.get('a')!.width);
    expect(all.tiles.get('b')!.width).toBeGreaterThan(all.tiles.get('d')!.width);
    expect(all.sections.find((section) => section.id === 'gta')?.channels).toEqual(['a', 'c']);
    const selected = { ...focused, activeGroup: 'minecraft' };
    const single = computeGroupedLayout(
      selected,
      streamSections(selected),
      { width: 1800, height: 900 },
      DEFAULT_LAYOUT_OPTIONS,
    );
    expect([...single.tiles.keys()]).toEqual(['d', 'e']);
    expect(single.tiles.get('d')!.width).toBeGreaterThan(single.tiles.get('e')!.width);
  });

  it.each(['a', 'c', 'd', 'e'])(
    'keeps the focus on %s authoritative across first and last groups',
    (main) => {
      for (const size of [
        { width: 1800, height: 900 },
        { width: 480, height: 780 },
      ]) {
        const layout = expectGeometry(setMain(view, main), size);
        expect(layout.focused?.channel).toBe(main);
        expect(layout.sections.every((section) => !section.channels.includes(main))).toBe(true);
      }
    },
  );

  it('uses shown view order for fallback and gives an ungrouped focus its own label', () => {
    const ungrouped = {
      ...view,
      channels: ['u', 'd', 'a', 'b', 'c', 'e'],
      layout: { ...view.layout, mode: 'focus' as const },
    };
    const layout = expectGeometry(ungrouped, { width: 1800, height: 900 });
    expect(layout.focused?.channel).toBe('u');
    expect(layout.focused?.groupId).toBe('ungrouped');
    expect(layout.sections.map((section) => section.id)).toEqual(['gta', 'minecraft']);
    const noMain = { ...ungrouped, channels: ungrouped.channels.filter((c) => c !== 'u') };
    expect(expectGeometry(noMain, { width: 1800, height: 900 }).focused?.channel).toBe('d');
  });

  it.each([
    { width: 1800, height: 900 },
    { width: 480, height: 780 },
    { width: 320, height: 200 },
  ])('keeps all singleton groups reachable with a global focus at %j', (size) => {
    const channels = Array.from({ length: 16 }, (_, i) => `channel${i}`);
    const singletons = {
      ...addChannels(emptyView(), channels),
      groups: channels.map((channel, i) => ({
        id: `g${i}`,
        name: `Group ${i}`,
        channels: [channel],
      })),
    };
    for (const main of [channels[0]!, channels.at(-1)!]) {
      const layout = expectGeometry(setMain(singletons, main), size);
      expect(layout.focused?.channel).toBe(main);
      expect(layout.sections).toHaveLength(15);
      expect(layout.sections.some((section) => section.id === layout.focused?.groupId)).toBe(false);
    }
  });

  it('honors manual main sizing while retaining clustered peers', () => {
    const focused = setMain(view, 'e');
    const size = { width: 1800, height: 1000 };
    const small = expectGeometry(
      { ...focused, layout: { ...focused.layout, mainScale: 0.5 } },
      size,
    );
    const big = expectGeometry({ ...focused, layout: { ...focused.layout, mainScale: 0.9 } }, size);
    expect(big.tiles.get('e')!.width).toBeGreaterThan(small.tiles.get('e')!.width);
    expect(small.tiles.get('e')!.width).toBeCloseTo(
      ((size.height - SECTION_LABEL_HEIGHT) * 16) / 9 / 2,
      -1,
    );
    expectGeometry(
      { ...focused, layout: { ...focused.layout, mainScale: 1 } },
      { width: 320, height: 200 },
    );
  });

  it('fits sixteen streams in uneven and large clusters while focus moves between them', () => {
    const channels = Array.from({ length: 16 }, (_, i) => `channel${i}`);
    for (const groupSizes of [
      [8, 8],
      [15, 1],
      [9, 3, 2, 1, 1],
    ]) {
      let offset = 0;
      const groups = groupSizes.map((count, i) => {
        const group = {
          id: `g${i}`,
          name: `Group ${i}`,
          channels: channels.slice(offset, offset + count),
        };
        offset += count;
        return group;
      });
      const grouped = { ...addChannels(emptyView(), channels), groups };
      for (const size of [
        { width: 1800, height: 900 },
        { width: 480, height: 780 },
      ]) {
        for (const main of [channels[0]!, channels.at(-1)!]) {
          const layout = expectGeometry(setMain(grouped, main), size);
          expect(layout.focused?.channel).toBe(main);
        }
      }
    }
  });

  it('keeps every stream reachable when a group is too small for a focus side strip', () => {
    const crowded = setMain(view, 'b');
    const layout = computeGroupedLayout(
      crowded,
      streamSections(crowded),
      { width: 320, height: 200 },
      DEFAULT_LAYOUT_OPTIONS,
    );
    expect(layout.tiles.size).toBe(5);
    expect(layout.order).toHaveLength(5);
  });

  it('uses native video aspect ratios without reserving per-stream controls space', () => {
    for (const mode of ['grid', 'focus'] as const) {
      const layoutView = { ...view, layout: { ...view.layout, mode } };
      const layout = computeGroupedLayout(
        layoutView,
        streamSections(layoutView),
        { width: 1800, height: 1000 },
        DEFAULT_LAYOUT_OPTIONS,
      );
      expect(layout.tiles.size).toBe(5);
      for (const rect of layout.tiles.values()) {
        expect(
          Math.abs(rect.height - rect.width / DEFAULT_LAYOUT_OPTIONS.aspect),
        ).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('multi focus size', () => {
  const sizes = [
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
    { width: 800, height: 1100 },
  ];
  const multi = (count: number, focusCount: number, grouped = false) => {
    const channels = Array.from({ length: count }, (_, i) => `stream${i}`);
    return setFocusedChannels(
      {
        ...addChannels(emptyView(), channels),
        ...(grouped
          ? {
              groups: [
                { id: 'one', name: 'One', channels: channels.slice(0, Math.ceil(count / 2)) },
                { id: 'two', name: 'Two', channels: channels.slice(Math.ceil(count / 2)) },
              ],
            }
          : {}),
      },
      channels.slice(0, focusCount),
    );
  };
  type Layout = ReturnType<typeof expectGeometry>;
  const focusedWidths = (layout: Layout, focusCount: number) =>
    layout.order.slice(0, focusCount).map((c) => layout.tiles.get(c)!.width);
  const otherWidths = (layout: Layout, focusCount: number) =>
    layout.order.slice(focusCount).map((c) => layout.tiles.get(c)!.width);

  it.each(sizes)('keeps every focused stream the same size as it scales, at %j', (size) => {
    for (const [count, focusCount] of [
      [2, 2],
      [3, 3],
      [5, 2],
      [8, 3],
      [12, 3],
    ] as const) {
      for (const grouped of [false, true]) {
        let previous = 0;
        for (const scale of [0, 0.25, 0.5, 0.75, 1]) {
          const layout = expectGeometry(
            setMultiScale(multi(count, focusCount, grouped), scale),
            size,
          );
          const widths = focusedWidths(layout, focusCount);
          expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
          // Bigger never gets smaller, and the others never outgrow the focused streams.
          expect(widths[0]!).toBeGreaterThanOrEqual(previous - 1);
          previous = widths[0]!;
          for (const width of otherWidths(layout, focusCount))
            expect(width).toBeLessThanOrEqual(widths[0]! + 1);
        }
      }
    }
  });

  it('runs from "as large as the others" to "as large as they fit", giving the others the room', () => {
    const size = { width: 1920, height: 1080 };
    const at = (scale: number) => expectGeometry(setMultiScale(multi(6, 2), scale), size);
    const smallest = at(0);
    const middle = at(0.5);
    const largest = at(1);
    // Smallest: the focused streams match the largest other stream.
    expect(Math.max(...otherWidths(smallest, 2))).toBeGreaterThanOrEqual(
      focusedWidths(smallest, 2)[0]! * 0.9,
    );
    expect(focusedWidths(middle, 2)[0]!).toBeGreaterThan(focusedWidths(smallest, 2)[0]! + 20);
    expect(focusedWidths(largest, 2)[0]!).toBeGreaterThan(focusedWidths(middle, 2)[0]! + 20);
    // Others get more room as the focused streams shrink, and all stay visible.
    expect(Math.min(...otherWidths(smallest, 2))).toBeGreaterThan(
      Math.min(...otherWidths(largest, 2)),
    );
    expect(largest.tiles.size).toBe(6);
  });

  it('Auto keeps the balanced layout exactly as before', () => {
    const size = { width: 1280, height: 720 };
    const view = multi(8, 3);
    const auto = computeGroupedLayout(
      setMultiScale(setMultiScale(view, 0.3), 'auto'),
      streamSections(view),
      size,
      DEFAULT_LAYOUT_OPTIONS,
    );
    const before = computeGroupedLayout(view, streamSections(view), size, DEFAULT_LAYOUT_OPTIONS);
    expect(auto.rects).toEqual(before.rects);
  });

  it('with only focused streams, they shrink in place around the center', () => {
    const size = { width: 1600, height: 900 };
    const full = expectGeometry(setMultiScale(multi(2, 2), 1), size);
    const half = expectGeometry(setMultiScale(multi(2, 2), 0), size);
    expect(focusedWidths(half, 2)[0]!).toBeLessThan(focusedWidths(full, 2)[0]! * 0.5);
    const [a, b] = half.order.map((c) => half.tiles.get(c)!);
    const left = a!.x;
    const right = size.width - (b!.x + b!.width);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  });
});
