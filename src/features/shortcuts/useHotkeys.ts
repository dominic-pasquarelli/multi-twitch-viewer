import { useEffect } from 'react';
import { MIN_MAIN_SCALE } from '@/lib/layout';
import { displayedChannels, groupedSlotOrder } from '@/lib/view/groups';
import { useSettings } from '@/state/settingsStore';
import { useUi } from '@/state/uiStore';
import { useViewStore } from '@/state/viewStore';
import { openHome } from '../favorites/useFavoritesHome';
import { toggleFullscreen } from '../topbar/fullscreen';
import { nudgeHeard, toggleStreamAudio, VOLUME_STEP } from '../viewer/volume';
import { getPlaybackView } from '../music/useMusic';
import { usePlaybackEffects } from '@/state/playbackEffectsStore';

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/** Numbered slots follow the viewer's current visibility, including offline overrides. */
export function useStreamHotkeys(visible: string[]): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isTyping(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (useUi.getState().dialog || document.querySelector('dialog[open]')) return;
      // e.code keeps working with Shift held (Shift+1 = "!").
      const digit = /^Digit([1-9])$/.exec(e.code)?.[1];
      if (!digit) return;
      const store = useViewStore.getState();
      const login = groupedSlotOrder(getPlaybackView(), visible)[Number(digit) - 1];
      if (!login) return;
      if (e.shiftKey) {
        if (store.view.audio.mode !== 'mix') store.setAudioMode('mix');
        toggleStreamAudio(login);
      } else store.focusAudio(login);
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible]);
}

/** Global keyboard shortcuts (see shortcuts.ts for the list). */
export function useHotkeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const rangeMute =
        e.target instanceof HTMLInputElement &&
        e.target.type === 'range' &&
        e.key.toLowerCase() === 'm';
      if (e.defaultPrevented || (isTyping(e.target) && !rangeMute) || e.altKey) return;
      const view = useViewStore.getState();
      const ui = useUi.getState();

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (view.undo()) e.preventDefault();
        return;
      }
      if (e.ctrlKey || e.metaKey) return;
      if (ui.dialog || document.querySelector('dialog[open]')) return; // let dialogs handle their own keys
      if (e.key.toLowerCase() === 'q' && !e.repeat) {
        const login = ui.selected ?? ui.mainStream ?? getPlaybackView().audio.active[0];
        if (login && (ui.visibleChannels ?? getPlaybackView().channels).includes(login)) {
          usePlaybackEffects.setState({ listen: login });
          e.preventDefault();
        }
        return;
      }

      const scale = view.view.layout.mainScale;
      const multi = view.view.layout.mode === 'multi-focus';
      const step = (delta: number) => {
        // Multi focus: every focused stream grows or shrinks together.
        if (multi) {
          const base = view.view.layout.multiScale ?? 0.5;
          view.setMultiScale(Math.min(1, Math.max(0, Math.round((base + delta * 2) * 20) / 20)));
          return;
        }
        const base = scale === 'auto' ? 0.75 : scale;
        view.setMainScale(
          Math.min(1, Math.max(MIN_MAIN_SCALE, Math.round((base + delta) * 20) / 20)),
        );
        if (view.view.layout.mode !== 'focus') view.setLayoutMode('focus');
      };

      const actions: Record<string, () => void> = {
        arrowup: () =>
          nudgeHeard(
            displayedChannels(getPlaybackView(), getPlaybackView().audio.active),
            VOLUME_STEP,
          ),
        arrowdown: () =>
          nudgeHeard(
            displayedChannels(getPlaybackView(), getPlaybackView().audio.active),
            -VOLUME_STEP,
          ),
        m: () => view.toggleMuteAll(),
        l: () => view.setLayoutMode(view.view.layout.mode === 'grid' ? 'focus' : 'grid'),
        '[': () => step(-0.05),
        ']': () => step(0.05),
        '\\': () => (multi ? view.setMultiScale('auto') : view.setMainScale('auto')),
        '/': () => ui.requestAddBoxFocus(),
        b: () =>
          ui.fullscreen
            ? ui.setFullscreenSidebar(!ui.fullscreenSidebar)
            : useSettings
                .getState()
                .update({ sidebarCollapsed: !useSettings.getState().sidebarCollapsed }),
        c: () => view.setChat({ open: !view.view.chat.open }),
        f: () => void toggleFullscreen(),
        p: () => ui.setPresetsMenuOpen(!ui.presetsMenuOpen),
        h: openHome,
        '?': () => ui.openDialog('shortcuts'),
      };
      const action = actions[e.key.toLowerCase()] ?? actions[e.key];
      if (action) {
        e.preventDefault();
        action();
      }
    };
    window.addEventListener('keydown', onKey);
    const release = () => usePlaybackEffects.setState({ listen: null });
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'q') release();
    };
    const onVisibility = () => {
      if (document.hidden) release();
    };
    const unsubscribe = useUi.subscribe((s) => {
      if (s.dialog || s.backgrounded) release();
    });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', onVisibility);
      unsubscribe();
      release();
    };
  }, []);
}
