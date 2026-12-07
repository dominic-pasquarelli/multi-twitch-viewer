import { MIN_MAIN_SCALE, type MainScale } from '../layout';
import { EMPTY_VIEW, MAX_CHANNELS, type AudioMode, type ViewState } from './types';

/**
 * Pure state transitions for the view. The zustand store calls these, and
 * they are unit tested on their own.
 */

export function addChannels(view: ViewState, logins: string[]): ViewState {
  const fresh = logins.filter((l) => !view.channels.includes(l));
  if (!fresh.length) return view;
  const channels = [...view.channels, ...fresh].slice(0, MAX_CHANNELS);
  const wasEmpty = view.channels.length === 0;
  const initialFocus = wasEmpty && view.layout.mode === 'multi-focus' ? channels.slice(0, 2) : null;
  return normalize({
    ...view,
    channels,
    ...(initialFocus ? { layout: { ...view.layout, focused: initialFocus } } : {}),
    // Starting from nothing, the first stream you add is the one you hear.
    audio: initialFocus
      ? { mode: 'mix', active: initialFocus }
      : wasEmpty
        ? { ...view.audio, active: [channels[0]!] }
        : view.audio,
    chat: view.chat.channel ? view.chat : { ...view.chat, channel: channels[0]! },
  });
}

export function removeChannel(view: ViewState, login: string): ViewState {
  if (!view.channels.includes(login)) return view;
  return normalize({ ...view, channels: view.channels.filter((c) => c !== login) });
}

export function toggleChannel(view: ViewState, login: string): ViewState {
  return view.channels.includes(login) ? removeChannel(view, login) : addChannels(view, [login]);
}

/** Replaces the whole view with just these channels. */
export function watchOnly(view: ViewState, logins: string[]): ViewState {
  return addChannels(
    {
      ...view,
      channels: [],
      audio: { ...view.audio, active: [] },
      chat: { ...view.chat, channel: null },
    },
    logins,
  );
}

/** Puts `replacement` in the slot of `target`, keeping audio/main/chat on that slot. */
export function replaceChannel(view: ViewState, target: string, replacement: string): ViewState {
  if (!view.channels.includes(target) || target === replacement) return view;
  if (view.channels.includes(replacement)) return swapChannels(view, target, replacement);
  const swap = (c: string) => (c === target ? replacement : c);
  return normalize({
    ...view,
    channels: view.channels.map(swap),
    layout: {
      ...view.layout,
      main: view.layout.main && swap(view.layout.main),
      ...(view.layout.focused ? { focused: view.layout.focused.map(swap) } : {}),
    },
    audio: { ...view.audio, active: view.audio.active.map(swap) },
    chat: { ...view.chat, channel: view.chat.channel && swap(view.chat.channel) },
  });
}

export function swapChannels(view: ViewState, a: string, b: string): ViewState {
  const i = view.channels.indexOf(a);
  const j = view.channels.indexOf(b);
  if (i < 0 || j < 0 || i === j) return view;
  const channels = [...view.channels];
  channels[i] = b;
  channels[j] = a;
  // In focus mode the main tile is a slot: swapping with it changes the main.
  const main = view.layout.main === a ? b : view.layout.main === b ? a : view.layout.main;
  const swap = (c: string) => (c === a ? b : c === b ? a : c);
  return {
    ...view,
    channels,
    layout: {
      ...view.layout,
      main,
      ...(view.layout.focused ? { focused: view.layout.focused.map(swap) } : {}),
    },
    audio:
      view.layout.mode === 'multi-focus'
        ? { ...view.audio, active: view.audio.active.map(swap) }
        : view.audio,
  };
}

/** Moves a channel to a new index in the display order. */
export function moveChannel(view: ViewState, login: string, toIndex: number): ViewState {
  const from = view.channels.indexOf(login);
  if (from < 0) return view;
  const channels = view.channels.filter((c) => c !== login);
  channels.splice(Math.max(0, Math.min(toIndex, channels.length)), 0, login);
  return { ...view, channels };
}

export function setLayoutMode(view: ViewState, mode: ViewState['layout']['mode']): ViewState {
  if (mode === 'multi-focus') {
    const main = mainChannel(view);
    return setFocusedChannels(
      view,
      [
        ...(view.layout.focused ?? []),
        ...(main ? [main] : []),
        ...view.audio.active,
        ...view.channels,
      ]
        .filter((c, i, all) => view.channels.includes(c) && all.indexOf(c) === i)
        .slice(0, Math.max(2, view.layout.focused?.length ?? 0)),
    );
  }
  return { ...view, layout: { ...view.layout, mode } };
}

/** The explicitly selected large streams, restricted to the current surface. */
export function focusedChannels(view: ViewState, visible = view.channels): string[] {
  if (view.layout.mode === 'grid') return [];
  if (view.layout.mode === 'focus') {
    const main = mainChannel(view, visible);
    return main ? [main] : [];
  }
  return [...new Set(view.layout.focused ?? view.channels.slice(0, 2))]
    .filter((c) => visible.includes(c))
    .slice(0, 3);
}

/** Selecting a focus group starts a mix of just those streams; silence stays silent. */
export function setFocusedChannels(view: ViewState, channels: string[]): ViewState {
  const focused = [...new Set(channels)].filter((c) => view.channels.includes(c)).slice(0, 3);
  return {
    ...view,
    layout: { ...view.layout, mode: 'multi-focus', focused },
    audio: { mode: 'mix', active: view.audio.active.length ? focused : [] },
  };
}

export interface LeaveMultiFocusOptions {
  /** The big stream to keep (e.g. the one last hovered); else the first. */
  preferred?: string | null;
  /** The streams on screen (an isolated group shows only its own). */
  visible?: string[];
  /** Hear the new main stream (the "Hear the main stream" setting). */
  hearMain?: boolean;
}

/**
 * Multi focus → Focus. Multi focus mixes its big streams; Focus has one, so
 * one of them becomes the main stream and audio goes back to Solo on it. With
 * `hearMain` off the first stream you heard stays on. Silence stays silent.
 */
export function leaveMultiFocus(
  view: ViewState,
  { preferred = null, visible = view.channels, hearMain = true }: LeaveMultiFocusOptions = {},
): ViewState {
  const focused = focusedChannels(view, visible);
  const main =
    preferred && focused.includes(preferred)
      ? preferred
      : (focused[0] ?? mainChannel(view, visible));
  const next = setAudioMode({ ...view, layout: { ...view.layout, mode: 'focus', main } }, 'solo');
  return hearMain && main && next.audio.active.length ? focusAudio(next, main) : next;
}

export function toggleFocusedChannel(view: ViewState, login: string): ViewState {
  if (!view.channels.includes(login)) return view;
  const focused = focusedChannels(view);
  if (focused.includes(login)) {
    if (focused.length <= 1) return view;
    return setFocusedChannels(
      view,
      focused.filter((c) => c !== login),
    );
  }
  if (focused.length >= 3) return view;
  return setFocusedChannels(view, [...focused, login]);
}

export function setMain(view: ViewState, login: string): ViewState {
  if (!view.channels.includes(login)) return view;
  return { ...view, layout: { ...view.layout, main: login, mode: 'focus' } };
}

export function setMainScale(view: ViewState, scale: ViewState['layout']['mainScale']): ViewState {
  const mainScale = scale === 'auto' ? 'auto' : Math.min(1, Math.max(MIN_MAIN_SCALE, scale));
  return { ...view, layout: { ...view.layout, mainScale } };
}

/**
 * Multi focus: one size for every large stream, from 0 (as large as the other
 * streams) to 1 (as large as they fit); 'auto' balances them with the rest.
 */
export function setMultiScale(view: ViewState, scale: MainScale): ViewState {
  if (scale !== 'auto' && !Number.isFinite(scale)) return view;
  const { multiScale: _previous, ...layout } = view.layout;
  return scale === 'auto'
    ? { ...view, layout }
    : { ...view, layout: { ...layout, multiScale: Math.min(1, Math.max(0, scale)) } };
}

/** Hear only this stream. */
export function focusAudio(view: ViewState, login: string): ViewState {
  if (!view.channels.includes(login)) return view;
  return { ...view, audio: { ...view.audio, active: [login] } };
}

/** Solo mode: switch to it (or mute it). Mix mode: add/remove it from the mix. */
export function toggleAudio(view: ViewState, login: string): ViewState {
  if (!view.channels.includes(login)) return view;
  const isActive = view.audio.active.includes(login);
  let active: string[];
  if (hasSingleFocus(view.audio.mode)) active = isActive ? [] : [login];
  else
    active = isActive
      ? view.audio.active.filter((c) => c !== login)
      : [...view.audio.active, login];
  return { ...view, audio: { ...view.audio, active } };
}

export function muteAll(view: ViewState): ViewState {
  return { ...view, audio: { ...view.audio, active: [] } };
}

export function setAudioMode(view: ViewState, mode: AudioMode): ViewState {
  const active = hasSingleFocus(mode) ? view.audio.active.slice(0, 1) : view.audio.active;
  return { ...view, audio: { mode, active } };
}

/**
 * The user (un)muted a stream using the Twitch player's own button. In solo
 * mode unmuting one stream mutes the rest, so audio never piles up.
 */
export function externalMuteChange(view: ViewState, login: string, muted: boolean): ViewState {
  if (!view.channels.includes(login)) return view;
  if (muted)
    return {
      ...view,
      audio: { ...view.audio, active: view.audio.active.filter((c) => c !== login) },
    };
  if (view.audio.active.includes(login)) return view;
  return hasSingleFocus(view.audio.mode) ? focusAudio(view, login) : toggleAudio(view, login);
}

export function setChat(view: ViewState, chat: Partial<ViewState['chat']>): ViewState {
  return normalize({ ...view, chat: { ...view.chat, ...chat } });
}

/** Channel order used for layout slots: in focus mode the main stream goes first. */
export function slotOrder(view: ViewState, visible: string[] = view.channels): string[] {
  if (view.layout.mode === 'multi-focus') {
    const focused = focusedChannels(view, visible);
    return [...focused, ...visible.filter((c) => !focused.includes(c))];
  }
  const main = mainChannel(view, visible);
  if (view.layout.mode !== 'focus' || !main) return visible;
  return [main, ...visible.filter((c) => c !== main)];
}

export function mainChannel(view: ViewState, visible: string[] = view.channels): string | null {
  if (view.layout.main && visible.includes(view.layout.main)) return view.layout.main;
  return visible[0] ?? null;
}

/** Drops references to channels that are no longer in the view. */
export function normalize(view: ViewState): ViewState {
  const has = (c: string | null): c is string => !!c && view.channels.includes(c);
  let active = view.audio.active.filter(has);
  if (hasSingleFocus(view.audio.mode)) active = active.slice(0, 1);
  return {
    ...view,
    layout: {
      ...view.layout,
      main: has(view.layout.main) ? view.layout.main : null,
      ...(view.layout.focused
        ? { focused: [...new Set(view.layout.focused)].filter(has).slice(0, 3) }
        : {}),
    },
    audio: { ...view.audio, active },
    chat: {
      ...view.chat,
      channel: has(view.chat.channel) ? view.chat.channel : (view.channels[0] ?? null),
    },
  };
}

/** Solo and duck both have exactly one "focused" stream. */
export const hasSingleFocus = (mode: AudioMode): boolean => mode !== 'mix';

export interface AudioLevel {
  muted: boolean;
  /** Multiplier applied to the channel's own volume (1 = as set). */
  scale: number;
  /** The stream you're focused on (full volume). */
  focused: boolean;
}

/**
 * How loud a stream should play. In duck mode the non-focused streams keep
 * playing at `duckLevel` of their volume; muting everything (M) silences all.
 */
export function audioLevel(view: ViewState, login: string, duckLevel: number): AudioLevel {
  if (view.audio.suppressed?.includes(login)) return { muted: true, scale: 1, focused: false };
  const focused = view.audio.active.includes(login);
  if (focused) return { muted: false, scale: 1, focused };
  if (view.audio.mode === 'duck' && view.audio.active.length > 0 && duckLevel > 0) {
    return { muted: false, scale: duckLevel, focused };
  }
  return { muted: true, scale: 1, focused };
}

export const emptyView = (): ViewState => structuredClone(EMPTY_VIEW);
