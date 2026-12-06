import { describe, expect, it } from 'vitest';
import {
  setHeardVolume,
  setMasterVolume,
  setMixVolume,
  streamVolume,
  unmutePatch,
  type VolumeModel,
} from './volumeModel';

const model = (patch: Partial<VolumeModel> = {}): VolumeModel => ({
  consistent: false,
  master: 0.5,
  volumes: {},
  balance: {},
  ...patch,
});

describe('per-channel volume', () => {
  it('uses each channel’s remembered volume, or none yet', () => {
    const m = model({ volumes: { loud: 0.2, quiet: 0.9 } });
    expect(streamVolume(m, 'loud')).toBe(0.2);
    expect(streamVolume(m, 'quiet')).toBe(0.9);
    expect(streamVolume(m, 'new')).toBeNull();
  });
  it('changes only that channel, from anywhere', () => {
    const m = model({ volumes: { a: 0.2 } });
    expect(setHeardVolume(m, 'b', 0.7)).toEqual({ volumes: { a: 0.2, b: 0.7 } });
    expect(setMixVolume(m, 'a', 1.4)).toEqual({ volumes: { a: 1 } });
  });
});

describe('consistent volume', () => {
  it('plays every stream at the master volume', () => {
    const m = model({ consistent: true, master: 0.6, volumes: { loud: 0.2 } });
    expect(streamVolume(m, 'loud')).toBe(0.6);
    expect(streamVolume(m, 'other')).toBe(0.6);
  });
  it('lets the mixer balance one stream against the rest', () => {
    const m = model({ consistent: true, master: 0.5 });
    const patch = setMixVolume(m, 'loud', 0.25);
    expect(patch).toEqual({ balance: { loud: 0.5 } });
    const next = { ...m, ...patch };
    expect(streamVolume(next, 'loud')).toBe(0.25);
    // Raising the master keeps the balance.
    expect(streamVolume({ ...next, ...setMasterVolume(0.8) }, 'loud')).toBe(0.4);
  });
  it('turning a stream up or down moves the master volume', () => {
    const m = model({ consistent: true, master: 0.5, balance: { loud: 0.5 } });
    expect(setHeardVolume(m, 'other', 0.7)).toEqual({ master: 0.7 });
    // Hearing the balanced stream at 0.3 means the master is 0.6.
    expect(setHeardVolume(m, 'loud', 0.3)).toEqual({ master: 0.6 });
  });
  it('never goes above 100% and survives zeros', () => {
    const m = model({ consistent: true, master: 0.8, balance: { quiet: 2 } });
    expect(streamVolume(m, 'quiet')).toBe(1);
    expect(setMixVolume({ ...m, master: 0 }, 'x', 0.5)).toEqual({});
    expect(setHeardVolume({ ...m, balance: { x: 0 } }, 'x', 0.5)).toEqual({});
    expect(setMasterVolume(3)).toEqual({ master: 1 });
  });
});

describe('main stream priority (Mix + Focus)', () => {
  it('plays the main stream at the main level and the others at their own', () => {
    const m = model({ volumes: { small: 0.2, other: 0.6 }, priorityMain: 'small' });
    expect(streamVolume(m, 'small')).toBe(1); // 100% by default while it's the main one
    expect(streamVolume(m, 'other')).toBe(0.6);
    // Another stream becomes main: the first one is back at its own 20%.
    const next = { ...m, priorityMain: 'other' };
    expect(streamVolume(next, 'small')).toBe(0.2);
    expect(streamVolume(next, 'other')).toBe(1);
    expect(streamVolume({ ...m, priorityMain: null }, 'small')).toBe(0.2);
  });

  it("sets the main level from the main stream's sliders, keeping its own level", () => {
    const m = model({ volumes: { small: 0.2 }, priorityMain: 'small', mainLevel: 1 });
    expect(setMixVolume(m, 'small', 0.8)).toEqual({ mainLevel: 0.8 });
    expect(setHeardVolume(m, 'small', 0.7)).toEqual({ mainLevel: 0.7 });
    expect(setMixVolume(m, 'other', 0.3)).toEqual({ volumes: { small: 0.2, other: 0.3 } });
    expect(streamVolume({ ...m, mainLevel: 0.8 }, 'small')).toBe(0.8);
  });

  it('is a share of the master volume in consistent mode', () => {
    const m = model({
      consistent: true,
      master: 0.5,
      balance: { small: 0.4 },
      priorityMain: 'small',
    });
    expect(streamVolume(m, 'small')).toBe(0.5);
    expect(streamVolume({ ...m, priorityMain: null }, 'small')).toBe(0.2);
    expect(setMixVolume(m, 'small', 0.25)).toEqual({ mainLevel: 0.5 });
    expect(setHeardVolume({ ...m, mainLevel: 0.5 }, 'small', 0.4)).toEqual({ master: 0.8 });
  });
});

describe('unmuting a stream that sits at 0%', () => {
  const base = { consistent: false, master: 0.5, volumes: {}, balance: {} };

  it('lifts a per-channel or main level to the unmute level, and leaves audible ones alone', () => {
    expect(unmutePatch({ ...base, volumes: { a: 0, b: 0.3 } }, 'a')).toEqual({
      volumes: { a: 0.5, b: 0.3 },
    });
    expect(unmutePatch({ ...base, volumes: { a: 0.3 } }, 'a')).toBeNull();
    expect(unmutePatch(base, 'a')).toBeNull(); // the player's own level
    expect(unmutePatch({ ...base, priorityMain: 'a', mainLevel: 0 }, 'a', 0.4)).toEqual({
      mainLevel: 0.4,
    });
  });

  it('consistent mode raises a silent master or a zero balance, not both needlessly', () => {
    const consistent = { ...base, consistent: true };
    expect(unmutePatch({ ...consistent, master: 0 }, 'a')).toEqual({ master: 0.5 });
    expect(unmutePatch({ ...consistent, balance: { a: 0 } }, 'a')).toEqual({
      balance: { a: 1 },
    });
    expect(unmutePatch({ ...consistent, master: 0, balance: { a: 0, b: 0.5 } }, 'a', 0.4)).toEqual({
      master: 0.4,
      balance: { a: 1, b: 0.5 },
    });
    const raised = { ...consistent, ...unmutePatch({ ...consistent, master: 0 }, 'a') };
    expect(streamVolume(raised, 'a')).toBe(0.5);
  });
});
