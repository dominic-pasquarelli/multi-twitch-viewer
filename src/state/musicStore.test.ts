import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_MUSIC, activeMusicChannel, withMusic } from '@/lib/music/music';
import { audioLevel, emptyView } from '@/lib/view/operations';
import {
  balanceFocusedAudio,
  currentVolume,
  nudgeHeard,
  setMaster,
  setStreamMix,
} from '@/features/viewer/volume';
import { useMusicStore } from './musicStore';
import { useViewStore } from './viewStore';
import { useChannelPrefs } from './channelPrefsStore';
import { DEFAULT_SETTINGS, useSettings } from './settingsStore';
import { selectOrFocusDJ } from '@/features/music/djSelection';

const music = () => useMusicStore.getState();
const view = () => useViewStore.getState();
const playback = () => withMusic(view().view, music());

beforeEach(() => {
  useMusicStore.setState({ ...DEFAULT_MUSIC, current: null, paused: false, lastChannel: null });
  useViewStore.setState({
    view: emptyView(),
    history: [],
    mutedFrom: null,
    home: false,
    pinned: false,
  });
  useSettings.setState({ ...DEFAULT_SETTINGS });
  useChannelPrefs.setState({ master: 0.5, balance: {}, volumes: {} });
});

describe('music preferences and view controls', () => {
  it('explicitly arranging or opening chat keeps an extra DJ as a watched stream in the active group', () => {
    view().addChannels(['a', 'b']);
    const group = view().createGroup('Watching');
    view().assignGroup('a', group);
    view().assignGroup('b', group);
    view().setActiveGroup(group);
    music().pin('dj');
    view().swapChannels('a', 'dj');
    expect(view().view.channels).toEqual(['dj', 'b', 'a']);
    expect(view().view.groups![0]!.channels).toContain('dj');
    music().pin('dj2');
    view().setChat({ channel: 'dj2', open: true });
    expect(view().view.chat.channel).toBe('dj2');
    expect(view().view.groups![0]!.channels).toContain('dj2');
  });

  it('preserves an ordered, unique list; pinning overrides automatic and removing a pin stops music', () => {
    music().addChannels(['DJ1', 'dj2', 'dj1']);
    music().moveChannel('dj2', -1);
    expect(music().channels).toEqual(['dj2', 'dj1']);
    music().setMode('auto');
    music().setCurrent('dj2');
    music().setMode('auto'); // Selecting the current mode must not drop the player.
    expect(activeMusicChannel(music())).toBe('dj2');
    music().pin('DJ3');
    expect(music().channels).toEqual(['dj2', 'dj1', 'dj3']);
    expect(activeMusicChannel(music())).toBe('dj3');
    music().removeChannel('dj3');
    expect(music().mode).toBe('off');
  });

  it('persists preferences but never the last live selection or Pause all hold', async () => {
    music().addChannels(['dj1', 'dj2']);
    music().setMode('auto');
    music().setCurrent('dj2');
    music().setPaused(true);
    music().setVolume(0.26);
    const saved = await useMusicStore.persist.getOptions().storage!.getItem('music');
    expect(saved?.state).toMatchObject({ channels: ['dj1', 'dj2'], mode: 'auto', volume: 0.26 });
    expect(saved?.state).not.toHaveProperty('current');
    expect(saved?.state).not.toHaveProperty('paused');
  });

  it('keeps music through focus/preset changes and lets the speaker enable mixed audio', () => {
    view().addChannels(['a', 'b', 'c']);
    music().pin('dj');
    view().setLayoutMode('multi-focus');
    view().toggleFocusedChannel('c');
    expect(playback().audio.active).toEqual(['dj']);
    view().toggleAudio('b');
    expect(music().mixWithStreams).toBe(true);
    expect(playback().audio.active).toEqual(['a', 'b', 'c', 'dj']);
    view().loadView({ ...emptyView(), channels: ['other'] });
    expect(playback().channels).toEqual(['other', 'dj']);
    expect(view().view.channels).toEqual(['other']);
  });

  it('Mute all survives automatic DJ switches and restores the video mix and new DJ', () => {
    view().addChannels(['a', 'b']);
    view().setLayoutMode('multi-focus');
    music().addChannels(['dj1', 'dj2']);
    music().setMode('auto');
    music().setCurrent('dj1');
    music().setMixWithStreams(true);
    view().toggleMuteAll();
    music().setCurrent('dj2');
    expect(playback().audio.active).toEqual([]);
    for (const login of playback().channels)
      expect(audioLevel(playback(), login, 0.2).muted).toBe(true);
    view().toggleMuteAll();
    expect(playback().audio.active).toEqual(['a', 'b', 'dj2']);
  });

  it('music speaker and player mute controls affect music only; clear and closing a DJ stop music', () => {
    view().addChannels(['a']);
    music().pin('dj');
    view().toggleAudio('dj');
    expect(music().muted).toBe(true);
    expect(view().view.audio.active).toEqual(['a']);
    view().externalMuteChange('dj', false);
    expect(music().muted).toBe(false);
    view().removeChannel('dj');
    expect(music().mode).toBe('off');
    music().pin('dj');
    view().clear();
    expect(playback().channels).toEqual([]);
    expect(music().mode).toBe('off');
  });
});

describe('music volume', () => {
  it('stays independent of consistent volume, main priority and equalizing multi focus', () => {
    view().addChannels(['a', 'dj']);
    view().setLayoutMode('multi-focus');
    useSettings.setState({ consistentVolume: true, mainPriority: true });
    const chatBeforeMusic = view().view.chat.channel;
    music().pin('dj');
    setStreamMix('dj', 0.23);
    setMaster(0.8);
    balanceFocusedAudio();
    expect(currentVolume('dj')).toBe(0.23);
    expect(currentVolume('a')).toBe(0.4);
    expect(useChannelPrefs.getState().balance).not.toHaveProperty('dj');
    nudgeHeard(['dj'], 0.05);
    expect(currentVolume('dj')).toBe(0.28);
    expect(useChannelPrefs.getState().master).toBe(0.8);
    expect(view().view.chat.channel).toBe(chatBeforeMusic);
  });
});

describe('quick DJ selection', () => {
  it('switches before focusing without changing the priority order, main stream or stream audio', () => {
    view().addChannels(['a', 'dj1', 'dj2']);
    view().setMain('a');
    music().addChannels(['dj1', 'dj2']);
    music().setMode('auto');
    music().setCurrent('dj1');
    music().setMixWithStreams(true);
    music().setVolume(0.23);
    const before = structuredClone(view().view);
    expect(selectOrFocusDJ('dj2')).toBe('switched');
    expect(view().view).toEqual(before);
    expect(music().channels).toEqual(['dj1', 'dj2']);
    expect(music().mode).toBe('pinned');
    expect(activeMusicChannel(music())).toBe('dj2');
    expect(selectOrFocusDJ('dj2')).toBe('focused');
    expect(view().view.layout.main).toBe('dj2');
    expect(view().view.audio).toEqual(before.audio);
    expect(music().volume).toBe(0.23);
    expect(music().mixWithStreams).toBe(true);
    expect(selectOrFocusDJ('dj2')).toBe('unchanged');
  });

  it('keeps mute all and Pause all intent through switching, focus and returning to Automatic', () => {
    view().addChannels(['a']);
    view().setMain('a');
    music().addChannels(['dj1', 'kick:dj2']);
    music().pin('dj1');
    music().setPaused(true);
    view().toggleMuteAll();
    selectOrFocusDJ('kick:dj2');
    selectOrFocusDJ('kick:dj2');
    expect(music().paused).toBe(true);
    expect(music().muted).toBe(true);
    expect(view().mutedFrom).toEqual(['a']);
    expect(playback().audio.active).toEqual([]);
    expect(view().view.channels).toEqual(['a', 'kick:dj2']);
    music().setMode('auto', { preservePaused: true });
    expect(music().paused).toBe(true);
    expect(activeMusicChannel(music())).toBe('kick:dj2');
    expect(music().channels).toEqual(['dj1', 'kick:dj2']);
  });

  it('leaves ordinary streams and disabled DJ mode alone', () => {
    view().addChannels(['a', 'b']);
    music().addChannels(['b']);
    expect(selectOrFocusDJ('b')).toBe('unchanged');
    expect(music().mode).toBe('off');
    music().pin('b');
    expect(selectOrFocusDJ('a')).toBe('unchanged');
    expect(activeMusicChannel(music())).toBe('b');
    expect(view().view.layout.mode).toBe('grid');
  });
});

it('Mix keeps watched DJ candidates independently audible without changing the selected music channel', () => {
  view().addChannels(['a', 'b', 'c']);
  view().setLayoutMode('multi-focus');
  music().addChannels(['a', 'b', 'dj']);
  music().pin('dj');
  view().setAudioMode('mix');
  expect(music().mixWithStreams).toBe(true);
  for (const channel of ['a', 'b', 'dj'])
    expect(audioLevel(playback(), channel, 0.2).muted).toBe(false);
  view().toggleAudio('b');
  expect(audioLevel(playback(), 'b', 0.2).muted).toBe(true);
  view().toggleAudio('b');
  expect(music().pinned).toBe('dj');
  for (const channel of ['a', 'b', 'dj'])
    expect(audioLevel(playback(), channel, 0.2).muted).toBe(false);
  view().externalMuteChange('a', true);
  view().externalMuteChange('a', false);
  expect(music().pinned).toBe('dj');
  expect(playback().audio.active).toEqual(expect.arrayContaining(['a', 'b', 'dj']));
});

it('keeps DJ trim/level independent from focus, fixed priorities, master volume and DJ switches', async () => {
  const { useMixStore } = await import('./mixStore');
  view().addChannels(['a', 'b', 'dj']);
  view().setLayoutMode('multi-focus');
  music().addChannels(['dj', 'a']);
  music().pin('dj');
  music().setVolume(0.25);
  music().setTrim('dj', 0.8);
  music().setMixWithStreams(true);
  useMixStore.getState().update({
    enabled: true,
    prioritySource: 'manual',
    priorities: ['a', 'b', 'dj'],
    priorityLevel: 0.7,
    backgroundEnabled: true,
    backgroundLevel: 0.15,
  });
  useChannelPrefs.setState({ master: 1, mainLevel: 1, output: 0.5 });
  for (const consistentVolume of [true, false, true]) {
    useSettings.setState({ consistentVolume, mainPriority: true });
    view().setMain('dj');
    expect(currentVolume('dj')).toBe(0.2);
    view().setLayoutMode('multi-focus');
    balanceFocusedAudio();
    expect(currentVolume('dj')).toBe(0.2);
    expect(music().volume).toBe(0.25);
    music().pin('a');
    expect(currentVolume('a')).toBe(0.25);
    music().pin('dj');
    expect(currentVolume('dj')).toBe(0.2);
  }
  useMixStore.getState().update({ enabled: false });
});

describe('DJ speaker (top bar)', () => {
  it('mutes silently, and unmutes the same DJ at an audible level', () => {
    view().addChannels(['a']);
    music().addChannels(['dj1', 'dj2']);
    music().setMode('auto');
    music().setCurrent('dj2');
    music().setVolume(0);
    expect(music().setDJAudible(false)).toBe(true);
    expect(music()).toMatchObject({ mode: 'auto', current: 'dj2', muted: true });
    expect(playback().channels).toContain('dj2'); // still loaded
    expect(music().setDJAudible(true)).toBe(true);
    expect(music()).toMatchObject({ mode: 'auto', current: 'dj2', muted: false, volume: 0.35 });
  });

  it('turns music back on after Off: Automatic from the last DJ, or the picked DJ', () => {
    music().addChannels(['dj1', 'dj2']);
    music().setMode('auto');
    music().setCurrent('dj2');
    music().update({ volume: 0.2 });
    music().setMode('off');
    expect(activeMusicChannel(music())).toBeNull();
    expect(music().setDJAudible(true)).toBe(true);
    expect(music()).toMatchObject({ mode: 'auto', current: 'dj2', muted: false, volume: 0.2 });

    music().pin('dj1');
    music().setDJAudible(false);
    music().setMode('off'); // e.g. "Stop music" on the DJ's tile
    music().setDJAudible(true);
    expect(music()).toMatchObject({ mode: 'pinned', pinned: 'dj1', muted: false });

    music().setMode('auto');
    music().setMode('off');
    music().setDJAudible(true);
    expect(music().mode).toBe('auto');
  });

  it('does nothing without saved DJs, and muting while Off changes nothing', () => {
    expect(music().setDJAudible(true)).toBe(false);
    expect(music().setDJAudible(false)).toBe(false);
    expect(music()).toMatchObject({ mode: 'off', muted: false });
  });
});
