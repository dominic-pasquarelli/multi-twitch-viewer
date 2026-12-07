# Architecture

The app is a static React + TypeScript single-page app, built with Vite and served locally. It
has no backend: it talks to Twitch directly from the browser.

## Layers

Dependencies only point **down** this list. Each layer can be tested and upgraded on its own.

```
src/
├── lib/        Pure TypeScript, no React. The reusable core. Unit tested.
├── state/      Zustand stores: thin wrappers that call lib/ functions and persist.
├── ui/         Generic, app-agnostic components (Button, Dialog, Popover, Toasts, Form…).
├── features/   One folder per feature; each owns its components, hooks and CSS.
└── app/        Composition: providers, service wiring, the page shell.
```

### `lib/`: the core modules

| Module         | What it does                                                                                         | Swap / extend by…                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `layout/`      | Pure geometry: `computeLayout({mode, count, container, options})` → one rect per slot.               | Adding a mode: write `myLayout.ts`, route it in `computeLayout.ts`. |
| `view/`        | The "what I'm watching" model (`ViewState`) and pure operations: add, remove, swap, audio focus…     | Adding an operation + test; stores call it.                         |
|                | `favoritesHome.ts`: which live favorites join the Favorites view and which streams may leave it.     |                                                                     |
| `audio/`       | Volume model: per-channel volumes, or a master volume with per-channel balance; main stream level.   | Add a mode in `volumeModel.ts` + tests.                             |
| `music/`       | Validated DJ preferences, ordered live selection, and a non-persisted playback projection.           | Extend `music.ts` + tests.                                          |
| `history/`     | Log of channels watched without following them (newest first, capped, validated on load).            |                                                                     |
| `presets/`     | Preset type, export/import file format, validation, merging.                                         | Bump `EXPORT_VERSION` and migrate in `sanitizePreset`.              |
| `twitch/`      | `TwitchApi` interface, Helix client (auth headers, pagination, 401/429), OAuth helpers, mock API.    | Implement `TwitchApi` (e.g. a caching or proxy variant).            |
| `kick/`        | Direct Kick and Twitch-first fallback: official API, account links, URLs and merged live streams.    | Implement `KickApi` (another source of Kick live status).           |
| `player/`      | `PlayerAdapter` interface, Twitch and Kick embed adapters, mock player, `PlayerController`, quality. | Implement `PlayerAdapter` for another player.                       |
| `persistence/` | `KeyValueStore` interface (localStorage with memory fallback) and the zustand adapter.               | Implement `KeyValueStore` (file, sync service…).                    |
| `alerts/`      | Which streams just went live (for notifications), favorites-first sorting.                           |                                                                     |
| `channels/`    | Platform identities and parsing names, `kick:name`, Twitch/Kick/player and multitwitch links.        |                                                                     |
| `utils/`       | Formatting helpers (viewer counts, uptime, thumbnails).                                              |                                                                     |

### `state/`: stores

| Store                   | Persisted as    | Contents                                                                                                                                    |
| ----------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `viewStore`             | `session`       | Current `ViewState` (last session), kept/temporary and Favorites-view flags, undo history (memory only)                                     |
| `presetsStore`          | `presets`       | Saved presets                                                                                                                               |
| `settingsStore`         | `settings`      | Preferences (gap, audio behaviour, quality, Client ID, Kick app credentials…)                                                               |
| `channelPrefsStore`     | `channel-prefs` | Per-channel volume, favorites, app output volume, Kick links                                                                                |
| `mixStore`              | `mix`           | Immersive overlay, fixed priority/background levels and automatic/manual audio priority preferences                                         |
| `musicStore`            | `music`         | DJ priority, off/auto/pinned mode, independent volume/mute and mix preference; current/last automatic DJ and Pause all hold are memory only |
| `authStore`             | `auth`          | Twitch token + user                                                                                                                         |
| `uiStore`, `toastStore` | (not saved)     | Open dialogs, fullscreen, player status, toasts                                                                                             |

Persisted data is re-validated on load (`sanitizeView`, `sanitizePreset`), so a corrupted or
old entry falls back to defaults instead of crashing the app. All keys are prefixed `mtv:`.

### `app/services`: dependency injection

`ServicesProvider` decides which implementations features get: the real Helix API and Twitch
embed, or the mock ones (`VITE_TWITCH_MOCK=true`, used by `npm run dev:mock` and the e2e tests).
Features only use `useServices()`, so they don't know or care which one is active.

## Desktop app (`desktop/`, Electron)

Plain JavaScript modules, typechecked through `tsconfig.desktop.json` (`// @ts-check`), with no
build step:

| Module             | What it does                                                                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.mjs`         | App lifecycle: single instance, window, close-to-tray, permissions, links, Twitch sign-in window.                                                                                                                                                                       |
| `server.mjs`       | Serves `dist/` on `localhost:5757` (IPv4 + IPv6). The Twitch OAuth redirect and embed `parent` need exactly that origin.                                                                                                                                                |
| `windowState.mjs`  | Saves and restores size, position and maximized (never fullscreen: it can't be moved or left there); falls back to the primary monitor if the saved one is gone.                                                                                                        |
| `navigation.mjs`   | Only the app and `*.twitch.tv` pages may load in the window; everything else opens in the system browser. Also the permission allow-list and the Chrome-like user agent.                                                                                                |
| `tray.mjs`         | Tray icon and menu (show, restart to install update, quit).                                                                                                                                                                                                             |
| `updates.mjs`      | Compares the commit stamped into the build with the newest commit on `main` (GitHub API, or the git refs endpoint if rate-limited); **Update now** runs the installer script.                                                                                           |
| `kickPlayer.mjs`   | Mutes, sets the volume of, plays and pauses the `<video>` inside a Kick player frame (Kick's embed has no API); frames are found by the `mtv` id the page puts in their URL.                                                                                            |
| `playerChrome.mjs` | Tweaks Twitch's UI inside the player iframes (only the main process can reach them): hides the stream-info overlay (found from the channel link and Follow/Subscribe buttons, not Twitch's class names) and clicks through the "intended for certain audiences" notice. |
| `preload.cjs`      | The only bridge to the page: `window.mtvDesktop` (see `src/lib/desktop/bridge.ts`).                                                                                                                                                                                     |

Behaviour notes:

- **Hidden to the tray**, the page gets `mtvDesktop.onBackgroundChange(true)` and unmounts the
  players and chat (no hidden audio or bandwidth). The live-list polling keeps running
  (`backgroundThrottling: false`, `refetchIntervalInBackground`), so go-live notifications still
  fire. Clicking one calls `showWindow()`.
- The window is sandboxed (`contextIsolation`, `sandbox`, no Node integration). The page can only
  use the bridge functions.
- Packaging: `electron-builder.yml` (NSIS one-click installer, no publishing). The app has no
  runtime dependencies; the web app's libraries are already bundled into `dist/`.
- **Delivery without CI**: `scripts/windows/install.ps1` (run by `Install Multi Twitch Viewer.cmd`
  or by **Update now**) does the whole pipeline on the user's PC:
  1. finds the newest commit on `main`;
  2. downloads a private portable Node.js LTS and the source zip for that commit, keeping
     `node_modules` between runs;
  3. runs `npm install`, then `npm run build`, then
     `electron-builder --win -c.extraMetadata.buildCommit=<sha>`;
  4. closes the app, runs the installer silently (`/S`) and relaunches it.

  It skips the build when the installed commit is already the newest (use `-Force` to rebuild).

- Tests: `desktop/desktop.test.mjs` (unit) and `e2e/desktop.spec.ts`, which drives the real app
  with Playwright: tray hide/show, blocked navigation, and window position across restarts.

## Key design decisions

- **Streams never reload when the layout changes.** Tiles are absolutely positioned and rendered
  in a fixed (alphabetical) DOM order. Reordering, swapping or switching layouts only changes
  their `left/top/width/height`. Moving an iframe in the DOM would restart the stream.
- **Videos fill their 16:9 tiles.** The iframe uses the full tile rectangle; reserving a control
  strip inside that rectangle changes its aspect ratio and adds Twitch letterboxing.
  `StreamControls` temporarily overlays the top on hover or keyboard focus, including in Mix,
  and becomes hidden and stops intercepting input when idle. Highlights use an `outline` in
  the gap outside the player. Tiles are positioned without CSS transforms, and the layout
  engine avoids Twitch's 400×300 autoplay minimum when it can. Twitch may restrict obscured
  embeds, so controls should cover as little video as possible and never persist just because
  the stream was previously hovered.
- **Hover crosses iframe boundaries.** A transparent entry surface receives the first pointer
  movement, then disappears immediately. The iframe stays interactive throughout, so native
  player clicks still work. Transient hover uses boundary events
  and parent pointer movement rather than the remembered keyboard target; viewport exit, hidden
  groups and window focus loss clear it. This handles cross-origin players that swallow parent
  hover events when the pointer moves between videos.
- **Streams keep playing unless you paused them.** When a player reports `paused`, the tile
  resumes it after a moment unless you interacted with that player just before
  (`playerInteraction.ts`: click/focus inside it). `AutoResume` caps retries so a player that
  keeps pausing isn't fought forever. A click that selects a stream (makes it main or heard) is
  not a pause request: Twitch toggles pause on click, sometimes after several hundred ms, so
  `markSelection` opens a short grace period in which a pause is resumed at once and counts as
  neither a manual pause nor network pressure. Focus is handed back to the app after the click,
  so the next click into that player is seen and ends the grace period.
- **The Favorites view is a mode of the session, not a preset.** `viewStore.home` marks it;
  `useFavoritesHome` adds favorites as they go live (only on the transition, so one you closed
  stays closed), and `useDropOfflineStreams` always lets favorites leave once offline, with other
  streams following the temporary-view rule. Undo entries record the flag, so undoing a preset
  load returns to it.
- **Undo restores session behavior as well as the visible channels.** Entries retain the
  kept/temporary flag and pre-mute listening selection, including the DJ's independent mute.
  Loading a preset keeps its offline streams; opening a new watch-only view or link starts a
  temporary view. Undo restores the previous choice. Global mute preserves an explicitly empty
  stream selection and an independently muted DJ; changing the Solo main video or layout does
  not enable audio.
- **Twitch is primary; direct Kick channels have explicit identities.** Unprefixed channel IDs
  remain Twitch logins for backward compatibility; `kick:slug` identifies a direct Kick stream.
  `lib/channels/parseChannels.ts` normalizes these identities, and persistence/import/share-link
  boundaries retain them. Twitch API queries filter out direct Kick IDs. Kick API requests batch
  linked, watched, saved DJ, favorite and history slugs. Exact lookup is optional; player/chat
  routing uses the explicit identity even when neither API is available. `LiveStatus.knownFor`
  keeps unknown/error status for one platform from hiding or dropping another platform's streams.
  `useFollowedLive` and `useStreamsFor`
  merge linked channels live only on Kick into their results as `LiveStream`s with
  `platform: 'kick'` (`lib/kick/liveMerge.ts`; Twitch always wins), so the sidebar, Favorites,
  alerts, offline hiding and hover info can share the same live model. A tile on Kick creates
  the Kick player instead (a platform switch reloads it). Kick players report
  `capabilities.volume`: in the desktop app the main process controls the frame's video and the
  app's mute/volume are re-applied every second (Kick's player restores its own volume after an
  unmute). The frame script records trusted pointer/key/wheel input inside the frame and reports
  it to the page as `mtv:player-interaction`; a routine re-apply (`yieldToInput`) leaves the
  video alone for three seconds after such input and the adapter adopts the frame's mute/volume,
  so Kick's own buttons and slider stick, while a new setting from the app is always applied and
  Kick's self-resets are still undone. Desktop requests run one at a time, coalescing newer settings and ignoring obsolete
  replies; play/pause intent is retained until the frame has a video. In a browser it's muted
  unless heard, mute changes reload it, and a pause requested before startup prevents autoplay.
- **The main stream level is part of the volume model.** In Mix + Focus (setting on), the
  `VolumeModel` carries `priorityMain` (the stream the Viewer shows big, kept in `uiStore`) and
  `mainLevel`: that stream plays at the main level, and setting its volume anywhere (hover
  slider, Mixer, arrow keys, Twitch's own slider) sets the main level instead of its own, which
  it gets back when another stream is main.
- **Immersive Mix uses the same volume model as every other control.** `mixStore` persists
  validated overlay/role preferences under `mtv:mix`. `mixPriorities` chooses up to three visible
  videos from visual focus or a manual list, excludes the current DJ, and does not use mute state.
  `uiStore.visibleChannels` carries the Viewer's group/offline-filtered surface. In Mix only,
  fixed priority/background levels override normal per-channel/consistent/main levels without
  overwriting them; music keeps its separate level. Overlay, Mixer, hover, keyboard and native
  player changes route through `setStreamMix`/`setStreamVolume`. Shared-role keyboard adjustments
  are applied once per role, not once per member. The compact overlay leaves the iframe mounted
  and its native controls interactive, stops click/context-menu propagation, and reports intended
  output after mute/playback/app-volume scaling. Fixed levels are percentages, not an audio meter.
- **App volume is applied last.** The output level multiplies each tile's duck scale before it
  reaches the player, and is divided back out of volume changes made with Twitch's own slider, so
  per-channel volumes and the mix are unchanged.
- **Multi focus is a set of at most three streams.** `layout.focused` is optional for compatibility
  with existing sessions/presets. View operations sanitize it, preserve selection through slot
  replacement/swaps, and prune closed channels. `computeGroupedLayout` gives selected streams
  equal primary rectangles and lays out the remaining labeled group grids separately. Optional
  `layout.multiScale` (0–1, absent = automatic balance) sizes them together: 0 makes them as
  large as the other streams, 1 as large as fits with the others still shown; the focused
  streams always share one size and never get smaller than the others. Choosing Focus from
  Multi focus (`leaveMultiFocus`) makes the big stream you last hovered (else the first) the
  main stream and returns audio to Solo on it; muted stays muted and M brings back only that
  stream. Players
  stay in the same DOM order. The same visible selection controls primary quality and recovery
  protection. Changing the focus selection starts Mix with only those channels; silence is preserved.
  Volume sliders reuse per-channel/balance preferences; single-main volume priority applies only
  to the original Focus mode. The Multi focus button and Mixer's Equal levels action use
  `balanceFocusedAudio`; saved sessions retain their adjusted levels. Share links carry
  `layout=multi-focus&focus=channel1,channel2` but do not share volume preferences.
- **Music is projected into playback, not saved into the watched view.** `useMusicStream` uses
  confirmed `useStreamsFor` results to select the highest-ranked live DJ; errors and placeholder
  data preserve the current selection. `withMusic` deduplicates an existing watched player or
  appends one runtime tile, keeps it in isolated groups and suppresses inactive DJs (including in
  Duck). Viewer, Mixer, audio hotkeys and global playback controls use this projection. Base view
  state still owns presets, share links and chat following. The music level overrides video master
  and main-priority levels, then App volume applies normally. Music mute survives automatic
  switches, and Pause all freezes selection to prevent a replacement player starting unexpectedly.
  The top-bar DJ speaker (`musicStore.setDJAudible`) mutes the DJ in place (the player stays
  loaded) and, when music is Off, resumes the last mode: `resumeMode` (persisted) picks Automatic
  or the last pinned DJ, and Automatic restarts on the last automatic DJ if it is still saved.
- **Groups keep player DOM stable.** Optional groups and the selected tab are part of `ViewState`
  and validated when sessions/presets load. Grid computes separate group sections. Focus places
  one global main video ahead of the remaining labeled clusters; isolated tabs focus within their
  members. Quality, hover controls and keyboard slots use that same main. All tiles retain
  alphabetical DOM order. Isolated tabs hide mounted tiles and add a separate group
  pause reason; they do not alter saved audio state. Arrange mode alone intercepts video dragging.
- **Watched metadata survives row moves.** History and Also watching share a profile/live-status
  lookup over their combined nonfollowed logins. Cached user/search photos bridge batch changes.
  Expanded history separates Live, Offline and unresolved Checking entries, preserving
  newest-watched order within each section. The collapsed rail shows live history only;
  background polling restores icons when those channels go live.
- **Recovery is temporary state.** `PlaybackRecovery` combines sustained low buffer/frame rate,
  repeated unrequested pauses and offline events. It caps background quality, holds muted streams,
  and resumes one every eight seconds after fifteen stable seconds. Manual, group and bandwidth
  pause reasons are independent. The persisted `bandwidthSaving` setting (on by default) disables
  only network pressure handling, immediately clearing quality caps and bandwidth holds without
  releasing manual or hidden-group pauses. Re-enabling starts with fresh pressure evidence.
  A shared reload budget limits reloads across embed remounts, independently of this preference.
  Exact decoding errors are observed only in verified HTTPS Twitch player frames in Electron;
  browser recovery uses sustained playback starvation.
- **`PlayerController` reconciles desired vs actual player state.** The app says what it wants
  (muted, volume, quality). The controller restores audio on READY, ONLINE and PLAYING and sends
  volume after mute/unmute, since an embed can restore its own level when unmuted. Polling ignores
  loading, offline, ended and blocked telemetry; an unknown channel level is never latched from
  a zero-volume sample. Desktop mute changes require recent native input;
  stale iframe focus and delayed unmute echoes cannot change the listening selection. Browser
  embeds retain a focus fallback because they cannot report native input. Unsolicited volume
  changes while muted or at zero app output cannot overwrite the saved mix. A tile re-sends its
  mute whenever it starts or stops being heard, so a native mute kept only as a local choice
  (e.g. a quiet Duck stream) cannot leave a stream silent once you choose to hear it. Speaker
  buttons go through `toggleStreamAudio`: a stream that is heard but at 0% is given an audible
  level (`unmutePatch`) instead of being toggled off. Global mute also
  survives all streams leaving and new streams joining the empty view.
- **Player-script failures can be retried.** Twitch's shared script loader resets after network
  errors, missing API initialization or a fifteen-second timeout. A failed first load cannot
  leave later player reloads sharing a permanently rejected or pending promise.
- **Implicit-grant OAuth, no server.** The token comes back in the URL fragment, is checked
  against a random `state`, and is stripped from the address bar immediately. It's validated at
  startup and hourly, as Twitch requires. Only `user:read:follows` is requested.
- **Offline hiding uses Helix live status**, not the player, so a hidden channel reappears on the
  next refresh after it goes live.

## Testing

- `npm test`: Vitest unit tests next to the code (`*.test.ts`). The `lib/` modules are covered
  the most, because that's where the logic lives.
- `npm run test:e2e`: Playwright, two projects:
  - `mock`: user flows against the mock build (layouts, audio keys, drag-swap, auto-resume, presets,
    offline hiding, paste links).
  - `twitch`: the **real** build with Twitch's servers stubbed in the browser. It covers the
    OAuth redirect and state check, Helix calls and headers, the embed-script loader, the
    `parent` parameter, and player mute syncing.

## Common changes

- **Tweak how layouts choose tile sizes**: `src/lib/layout/grid.ts` (scoring in `compareScores`)
  or `focus.ts` (`autoMainWidth`). Run `npx vitest src/lib/layout`.
- **Store presets somewhere else** (file, cloud sync): implement `KeyValueStore` and pass it to
  `zustandStorage(...)` in `presetsStore.ts`.
- **New keyboard shortcut**: add it to `features/shortcuts/shortcuts.ts` (help text) and
  `useHotkeys.ts` (behaviour).
- **New setting**: add a field and default in `settingsStore.ts` and a control in
  `features/settings/SettingsDialog.tsx`. Old saved settings merge with the new defaults
  automatically.
