import { describe, expect, it } from 'vitest';
import {
  addChannels,
  emptyView,
  focusedChannels,
  leaveMultiFocus,
  muteAll,
  removeChannel,
  replaceChannel,
  setFocusedChannels,
  setLayoutMode,
  setMultiScale,
  slotOrder,
  swapChannels,
  toggleFocusedChannel,
} from './operations';
import { sanitizeView } from './validate';
import { hashToView, viewToHash } from './urlHash';

const base = () => addChannels(emptyView(), ['a', 'b', 'c', 'd']);

describe('multi-focus state', () => {
  it('starts a fresh multi-focus view after the old streams have been closed', () => {
    let v = setLayoutMode(base(), 'multi-focus');
    for (const c of v.channels) v = removeChannel(v, c);
    v = addChannels(v, ['newa', 'newb', 'newc']);
    expect(focusedChannels(v)).toEqual(['newa', 'newb']);
    expect(v.audio).toEqual({ mode: 'mix', active: ['newa', 'newb'] });
  });
  it('starts with two streams and limits selection to three distinct existing channels', () => {
    let v = setLayoutMode(base(), 'multi-focus');
    expect(focusedChannels(v)).toEqual(['a', 'b']);
    expect(v.audio).toEqual({ mode: 'mix', active: ['a', 'b'] });
    v = toggleFocusedChannel(v, 'd');
    expect(slotOrder(v)).toEqual(['a', 'b', 'd', 'c']);
    expect(toggleFocusedChannel(v, 'c')).toBe(v);
    expect(toggleFocusedChannel(v, 'unknown')).toBe(v);
    v = toggleFocusedChannel(v, 'b');
    expect(v.audio.active).toEqual(['a', 'd']);
    v = toggleFocusedChannel(v, 'a');
    expect(toggleFocusedChannel(v, 'd')).toBe(v);
  });

  it('keeps focus and audio attached to replaced and swapped slots, and prunes removals', () => {
    let v = setFocusedChannels(base(), ['c', 'a']);
    v = replaceChannel(v, 'c', 'z');
    expect(focusedChannels(v)).toEqual(['z', 'a']);
    expect(v.audio.active).toEqual(['z', 'a']);
    v = swapChannels(v, 'z', 'b');
    expect(focusedChannels(v)).toEqual(['b', 'a']);
    expect(v.audio.active).toEqual(['b', 'a']);
    v = removeChannel(v, 'b');
    expect(focusedChannels(v)).toEqual(['a']);
    expect(v.audio.active).toEqual(['a']);
  });

  it('round-trips saved views and share links; invalid and duplicate focus entries are dropped', () => {
    const v = setFocusedChannels(base(), ['c', 'a', 'd']);
    expect(sanitizeView(v)).toEqual(v);
    expect(hashToView(viewToHash(v))).toEqual({
      channels: v.channels,
      mode: 'multi-focus',
      main: null,
      focused: ['c', 'a', 'd'],
    });
    expect(
      sanitizeView({ ...v, layout: { ...v.layout, focused: ['c', 'c', 'unknown', 'a', 'd', 'b'] } })
        ?.layout.focused,
    ).toEqual(['c', 'a', 'd']);
    expect(hashToView('#/a/b/c?layout=multi-focus&focus=c,c,unknown,a')?.focused).toEqual([
      'c',
      'a',
    ]);
    expect(hashToView('#/a/b/c?layout=multi-focus')?.focused).toEqual(['a', 'b']);
    expect(sanitizeView(base())?.layout).toEqual(base().layout);
  });
});

describe('multi focus size', () => {
  it('stores one clamped size for the focused streams, and Auto removes it', () => {
    const view = setFocusedChannels(addChannels(emptyView(), ['a', 'b', 'c']), ['a', 'b']);
    expect(setMultiScale(view, 0.4).layout.multiScale).toBe(0.4);
    expect(setMultiScale(view, 3).layout.multiScale).toBe(1);
    expect(setMultiScale(view, -1).layout.multiScale).toBe(0);
    expect(setMultiScale(view, Number.NaN)).toBe(view);
    expect(setMultiScale(setMultiScale(view, 0.4), 'auto').layout).not.toHaveProperty('multiScale');
  });

  it('survives saving and loading, and older or invalid saves stay automatic', () => {
    const view = setMultiScale(
      setFocusedChannels(addChannels(emptyView(), ['a', 'b', 'c']), ['a', 'b']),
      0.6,
    );
    expect(sanitizeView(JSON.parse(JSON.stringify(view)))?.layout.multiScale).toBe(0.6);
    for (const multiScale of [2, -0.1, 'big', null])
      expect(
        sanitizeView({ ...view, layout: { ...view.layout, multiScale } })?.layout,
      ).not.toHaveProperty('multiScale');
  });
});

describe('leaving multi focus for focus', () => {
  // a is the old main; b, c are the big streams you are mixing.
  const multi = () =>
    setFocusedChannels({ ...base(), layout: { ...base().layout, main: 'a' } }, ['b', 'c']);

  it('makes the big stream you last hovered the main one and hears only it, in Solo', () => {
    const v = leaveMultiFocus(multi(), { preferred: 'c' });
    expect(v.layout.mode).toBe('focus');
    expect(v.layout.main).toBe('c');
    expect(v.audio).toEqual({ mode: 'solo', active: ['c'] });
    expect(v.layout.focused).toEqual(['b', 'c']); // for coming back to Multi focus
  });

  it('falls back to the first big stream when you last hovered none of them', () => {
    for (const preferred of [null, 'd', 'gone']) {
      const v = leaveMultiFocus(multi(), { preferred });
      expect(v.layout.main).toBe('b');
      expect(v.audio).toEqual({ mode: 'solo', active: ['b'] });
    }
  });

  it('only picks a big stream that is on screen', () => {
    expect(leaveMultiFocus(multi(), { preferred: 'b', visible: ['c', 'd'] }).layout.main).toBe('c');
  });

  it('stays silent when muted, and keeps the first stream you heard without "Hear the main stream"', () => {
    expect(leaveMultiFocus(muteAll(multi()), { preferred: 'c' }).audio).toEqual({
      mode: 'solo',
      active: [],
    });
    const v = leaveMultiFocus(multi(), { preferred: 'c', hearMain: false });
    expect(v.layout.main).toBe('c');
    expect(v.audio).toEqual({ mode: 'solo', active: ['b'] });
  });
});
