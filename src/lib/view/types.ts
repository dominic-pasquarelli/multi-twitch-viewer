import type { LayoutMode, MainScale } from '../layout';

/**
 * solo: one stream audible, the rest muted.
 * duck: one stream at full volume, the rest quietly in the background.
 * mix:  any number of streams at full volume.
 */
export type AudioMode = 'solo' | 'duck' | 'mix';

export interface StreamGroup {
  id: string;
  name: string;
  channels: string[];
}

/**
 * Everything that describes "what I'm watching": the channels in display
 * order, the layout, which streams are audible and the chat panel.
 * Saved presets, the last session and share links all store this shape.
 */
export interface ViewState {
  channels: string[];
  /** Optional for compatibility with existing sessions and presets. */
  groups?: StreamGroup[];
  /** null shows all groups as clusters; a group id isolates its streams. */
  activeGroup?: string | null;
  layout: {
    mode: LayoutMode;
    /** Channel shown big in focus mode (defaults to the first channel). */
    main: string | null;
    /** Up to three large streams in multi-focus mode; absent in older saves. */
    focused?: string[];
    mainScale: MainScale;
    /**
     * Multi focus: size of the large streams, all equal, from 0 (as large as
     * the other streams) to 1 (as large as they fit with the others visible).
     * Absent = automatic balance against the other streams.
     */
    multiScale?: number;
  };
  audio: {
    mode: AudioMode;
    /** Channels that are unmuted. */
    active: string[];
    /** Runtime-only playback exclusions (e.g. inactive DJs); never persisted by music. */
    suppressed?: string[];
  };
  chat: {
    open: boolean;
    channel: string | null;
  };
}

export const EMPTY_VIEW: ViewState = {
  channels: [],
  layout: { mode: 'grid', main: null, mainScale: 'auto' },
  audio: { mode: 'solo', active: [] },
  chat: { open: false, channel: null },
};

export const MAX_CHANNELS = 16;
