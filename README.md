# Multi Twitch Viewer

A personal, local-only replacement for multitwitch.tv. Log in once, see which of your followed
channels are live, and watch several streams at once with layouts that actually use your screen.

- **Followed channels sidebar**: live channels (viewers, category, uptime, hover preview) and
  offline follows. Click to add or remove, **Shift+click** to watch only that one, or drag a
  channel onto a stream to replace it. It collapses to an avatar rail with `B`.
- **Smart layouts with no wasted space**
  - **Multi focus** keeps two or three selected streams equally large, with the others in smaller
    windows beside or below them. Choose **Multi focus** in the top bar, then pin/unpin streams
    from their hover controls or the **Mixer**. At three, remove a pin before choosing another.
    Entering the mode starts a Mix of the selected streams at equal levels; other streams start
    muted. Each mixer/hover slider balances one stream independently, and **Equal levels** resets
    the selected mix (50% each for two, 33% each for three; relative to the master in Consistent
    volume mode). These are volume settings, not automatic loudness normalization. Existing audio
    buttons still let you change what you hear. Mute all stays muted when the selection changes.
    The **Focused streams size** slider in the top bar (or `[` / `]`, `\` for **Auto**) scales the
    selected streams up or down together; they always stay the same size as each other. At the
    lowest setting they match the other streams; at the highest they're as large as fits with the
    others still visible. **Auto** keeps the original balance. Choosing **Focus** from Multi
    focus makes the big stream you last pointed at the main one and switches audio back to
    **Solo** on it (the first big stream if you last pointed at none of them).
    Focus choices survive session/preset saves and share links. All selected streams receive main
    video quality and stay protected during bandwidth recovery, even when individually muted.
  - **Grid** picks the arrangement with the biggest videos. For example, 5 streams become
    2 large + 3 smaller instead of a 3×2 grid with a hole.
  - **Focus** makes one stream big and wraps the rest around it. Its automatic size keeps the
    others at or above Twitch's 400×300 autoplay minimum. Adjust it with the slider or `[` `]`.
    With many streams, **Auto** fills a column down the right side, then a row along the bottom,
    before adding a second column.
  - Turn on **Arrange**, then drag anywhere on a stream onto another to swap them. Streams
    never reload when they move.
  - Offline channels step aside and give their space to live ones, then come back when they go live.
- **Music / DJ priority**: open the music-note button in the top bar to add an ordered list of
  preferred DJs. **Find your DJs** offers a searchable selector for followed channels, with
  **Music & DJs**, **All followed** and **Followed favorites** filters. Add choices one at a time;
  names/links and bulk favorite import are still available. Suggestions distinguish live Music/DJs,
  current or last selected categories for offline channels, and categories previously seen by the
  app on this device (not a complete streaming history). Observations are account-scoped; category
  lookups are cached for ten minutes and need no extra Twitch permissions. **Automatic** plays the first live channel, switches
  to a higher-priority DJ when they go live, and falls back when the current DJ goes offline.
  Use the up/down arrows to change priority, or **Pin as music** on a stream to override the list.
  Music has its own volume and keeps playing while visual focus, presets and group tabs change.
  The DJ button shows the selected channel or **DJ off**, **DJ muted**, **DJ paused** or **DJ: waiting**.
  In **DJ & music**, choose **Off**, **Automatic**, or **Pick a DJ** with the saved-channel dropdown.
  A pinned DJ waits when offline; Automatic can fall back through your order. Adding a channel saves
  it without starting playback; **Play now** pins it immediately.
  By default you hear only music; choose **DJ + stream audio** to hear your watched streams
  alongside it. The music tile remains visible and reuses an already-watched DJ's player.
  `M` mutes everything, including after an automatic DJ switch; App volume scales music too.
  Once you have saved DJs, a **DJ speaker** and **DJ volume** slider sit beside App volume in the
  top bar, separate from stream audio. The speaker mutes the DJ without unloading it, so unmuting
  is instant; while music is **Off** it resumes the way music last played (**Automatic**, or the
  DJ you last picked). Drag, use the arrow keys, or scroll over the slider to adjust the shared DJ
  level without opening a menu. It stays available at 0% and while muted/paused; adjusting it
  preserves mute/pause intent.
  With two or more saved DJs, the **Live DJs** strip lets you switch between live choices: click
  another DJ to select their music while keeping your main streamer, then click the selected DJ
  again to make them the main video. Your saved order and stream audio stay unchanged;
  **Resume Automatic** returns to that order. Saved DJs' videos use the same two-click selection
  when click-to-focus is enabled. Quick switching preserves DJ volume, mute and Pause all state.
  **Pause all** holds playback and automatic selection until **Play all**. **Clear all** or
  closing the selected DJ stops music. The list, mode, volume and mix preference survive restart,
  separately from watched-stream presets and share links. Explicitly arranging/focusing a DJ or
  opening its chat keeps it in the watched view too. Live checks use Settings' refresh
  interval; failed checks retain the last selection. Pinning overrides automatic selection until
  you choose **Automatic** again.
- **DJ rules and transitions**: expand this section in DJ & music to restrict Automatic to live
  **Music / DJs** categories or keep the current DJ until they go offline. Pinning overrides
  category rules. **Skip this session** excludes a DJ from Automatic until the skips are reset
  or the app restarts; it does not remove them from your priority list. A **DJ trim** of 50%
  plays that channel at half the music level; expand a channel's **DJ options** for trims and session
  skips. **Include in Automatic** undoes an individual skip. Trims are remembered per DJ and clamp the final
  player level at 100%. Optional 0.5–5 second fades soften automatic switches and DJ starts;
  they do not guarantee a gapless handoff while a new player loads.
- **Favorites and go-live alerts**: star channels (☆ on hover in the sidebar, History and Also
  watching included, or on a stream) to
  keep them at the top. When a favorite goes live you get a Windows notification; click it to start
  watching. Settings can switch this to everyone you follow, or off.
- **Favorites view (a dynamic home)**: the Home button (or `H`, or the pinned **★ Favorites** row
  at the top of **Presets**) shows whichever favorites are live. Favorites join when they go live
  and leave about 1½ minutes after going offline; streams you add yourself stay alongside them,
  and a favorite you close stays closed until it next goes live. **Manage favorites** (✎ on that
  row) adds channels by name or link, including ones you don't follow. Loading a preset, a link
  or **Clear all** leaves the view (Undo returns to it); your presets work as before.
  **Settings → Layout → Open on Favorites at launch** starts the app there.
- **Direct Kick channels**: Twitch stays the default in **Add channels**. Select **Kick** to look
  up an exact username, or paste a `kick.com/name` link / type `kick:name` from either selection.
  With Kick set up, an exact Kick match also appears after Twitch suggestions. Enter still adds
  Twitch by default; choose the Kick result explicitly to open it.
  Kick streams work without a Twitch link or Twitch login, including their Kick chat. Names on the
  two platforms have separate identities, volumes and favorites; matching usernames are never
  assumed to belong to the same person. Direct Kick streams save in scenes, sessions, share links,
  history and backups, and can be pinned as DJs. Favorites join Home and generate alerts when live.
  Direct opening needs no API credentials; username lookup, live status and automatic selection
  use the optional [Kick setup](#kick-setup-optional). Missing/error live data is unknown, so it
  cannot hide or automatically remove a Kick stream.
- **Twitch-first fallback for streamers on both platforms** (optional): link a Twitch channel to the same
  streamer's Kick channel (🔗 on the stream, or **Settings → Account → Linked Kick channels**).
  While they're offline on Twitch but live on Kick, their stream plays from Kick (marked **Kick**)
  and counts as live in the sidebar, the Favorites view and go-live alerts, with Kick chat in the
  chat panel; it switches back the moment they go live on Twitch. Needs a free Kick app, see
  [Kick setup](#kick-setup-optional). In the desktop app Kick streams follow Solo/Duck/Mix and
  every volume control, and muting or changing the volume with Kick's own player buttons sticks;
  in a browser they're muted unless they're the one you hear (switching
  reloads the Kick player), because Kick's embedded player can't be controlled from a web page.
- **Controls on each stream**: hovering a stream shows its controls (listen, volume, make main,
  chat, reload, open on Twitch, favorite, remove), plus its category and title, in a compact overlay
  at the top of its video. The controls
  disappear when you leave the stream, and stay open while you edit its volume. If a stream pauses on its own it resumes automatically; one
  you paused yourself (clicked inside the player) stays paused. Clicking a stream to make it the
  main one (or the one you hear) keeps it playing even though Twitch pauses a video on click;
  click it again to pause it.
- **Stream groups**: **Create group / Manage groups** names related perspectives and assigns streams.
  **All groups** clusters them together; in Focus, one chosen stream stays large across the whole
  view while the others remain clustered by group. Group tabs isolate one group and pause hidden streams.
  Returning restores the same mix and volumes, keeping manual pauses. Groups save with sessions and presets.
- **Playback intent and recovery**: each tile has explicit Pause/Resume controls. A manual pause
  stays held until you resume it, including across player reloads and layout/fullscreen changes.
  The desktop app tracks trusted native Twitch play/pause clicks and playback keys separately
  from buffering and resize events; browser embeds and other players use recent interaction heuristics.
  Unexpected startup pauses, interrupted playback and players that silently stop are checked
  every second and retried at five-second intervals while online and not intentionally held.
  Known-offline streams wait for confirmed live status. Players still stuck after 30 seconds
  can be reloaded with a per-channel budget of three automatic reloads per five minutes.
  Hidden groups and bandwidth-saving holds remain respected. Browser autoplay restrictions can
  still require a user gesture. Settling mute/volume echoes during fullscreen, layout and audio
  changes do not overwrite the requested mix. **Mix** supports independently audible watched
  streams even when those channels are also in your DJ list; explicit mixing keeps the DJ
  alongside them rather than silently selecting only one channel.
- **Sleep / wake recovery**: waking or unlocking the desktop, reconnecting, returning to a
  long-hidden page, or a long scheduler suspension refreshes live data and token validation.
  Wake repairs reset old connection pressure/reload backoff, and visible players without intentional
  holds are recreated in sequence to clear stale sockets and decoders. Ordinary network reconnects
  retain the gradual background-resume policy. Duplicate wake signals are
  coalesced; offline/hidden windows defer repair until they can run. Manual pauses, hidden groups,
  expired sleep timers, DJ levels and the saved mix are preserved. Iframe focus is not itself a
  wake signal. Temporary offline removal gets a fresh grace window after suspension so stale
  pre-sleep data does not immediately close streams. Playback tools shows the latest recovery.
- **Connection recovery**: sustained playback starvation reduces background quality to 360p (or
  the lowest available rendition) and temporarily pauses muted streams. After the connection settles,
  streams resume one at a time. Turn off **Automatic bandwidth saving** in **Settings → Players**
  to keep your selected qualities and resume streams paused by this mode. Manual and hidden-group
  pauses are preserved. The desktop app also reloads decoding Error #3000 with bounded retries;
  the browser version can recover sustained stalls but cannot read an error inside Twitch's iframe.
- **Audio without the chaos**: pick a stream with `1`–`9` or its speaker button, and choose what
  the others do (top bar):
  - **Solo**: the others are muted. Unmuting inside a Twitch player also mutes the rest.
  - **Duck**: the others keep playing quietly (20% by default) so you notice when something happens.
  - **Mix** (`Shift+1`–`9`): several streams at full volume.
    Changing the main video keeps your mix. Hover a stream to adjust its volume directly on the video.
    In the focus layout the main stream plays at the **main level** (100% unless you move its
    slider) while the others keep their own levels: a small stream set to 20% plays at 100% while
    it's the main one and goes back to 20% after. Turn this off in the Mixer or Settings → Audio.
  - **Muted indicators**: by default, silent tiles show an amber dashed border and a **Muted**
    badge while hovered, keyboard focused, adjusting volume, in audio/settings panels, or with
    immersive mix enabled. Normal viewing stays clear. **Muted stream highlights** in the Mixer
    or Settings → Audio also offers **Always** and **Off**. Click a badge for its reason and audio controls
    (Solo, music-only listening, app mute, or a zero volume setting). This includes explicit mutes, 0% stream levels and
    0% App volume. Quiet streams keep their normal appearance; unsupported browser Kick volume
    adjustments are not presented as silence. Video and native player controls stay usable.
  - **Immersive mix** (overlay button beside the Mixer) keeps a compact slider, mute button,
    priority crown and percentage over every visible stream. It also works with app fullscreen.
    Each card shows its level and the output after App volume; muted streams stay muted when
    adjusting sliders. `M` works even while a slider has keyboard focus. Switch to Solo/Duck or
    toggle the overlay off to hide it; the preference survives restart.
  - **Set levels by role** (Mixer or Settings → Audio) gives up to three priority streams a
    shared percentage. Follow the large streams in Focus/Multi focus, or use crowns to select
    audio priorities independently of layout. Grid follows the first visible stream.
    Optionally give other audible streams a shared **Background level**, and set **DJ level**
    directly in the same panel. For example: priority 70%, background 15%, DJ 25%.
    Fixed percentages apply before App volume and bypass the Consistent-volume master.
    Sliders marked **linked** change every stream using that role; disabling role levels restores
    individual balances. Choosing a priority does not unmute it. These are player volume settings,
    not loudness normalization. Mix preferences are saved globally, separately from presets and links.
  - **Hold to listen**: hold **Q** for the selected stream, or hold the headphone button on
    its toolbar, to temporarily hear it while other audible streams fall to 12% of their levels.
    Release to restore the saved mix. Pointer cancellation, window blur, dialogs, hidden/removed
    targets and **M** cancel the preview. Your channels, focus, levels and DJ pin are preserved.
  - **App volume** (slider next to Mute all): one level for everything the app plays, on top of
    each stream's own volume and the mix. Scroll over it to adjust; it's remembered.
  - **Mixer** (sliders button next to them): every stream's volume in one list, to balance the
    streams you hear together. It stays open while you use a player's own controls, so you can
    watch a row follow Twitch's volume slider.
  - **Consistent volume** (in the Mixer or Settings → Audio): every stream you switch to plays at
    one master volume. Mixer sliders then just even out a loud or quiet streamer.
  - `↑`/`↓` changes the volume of the stream you're hearing, or scroll over the stream controls
    in the top bar. Volume is remembered **per channel**, so loud streamers stay tamed. `M` mutes all and restores.
- **Temporary views**: a view you put together drops streams once they go offline (after about
  1½ minutes, with Undo). A view loaded from or saved as a preset keeps them (hidden until they're
  live again). Switch it per view at the top of **Presets**, or turn it off in Settings → Layout.
- **History and following**: channels you watch without following them are kept under
  **History** in the sidebar, split into Live and Offline, to bring back later. History stays newest
  first within each section, and channels keep their profile pictures when added to Also watching. The ♡ button (top-bar controls, _Also watching_ and
  History) opens the channel's Twitch page to follow it; Twitch doesn't let apps follow for you.
  The collapsed sidebar shows live followed and history icons with the same hover preview as the
  expanded sidebar. Offline history remains available when you expand the sidebar.
- **Discovery**: the sidebar's **Discover** tab searches channel names or Twitch categories.
  Selecting a category lists its live streams. Filter loaded results by title, tags, category or language.
- **Presets**: save the current streams, layout, audio and chat as a named preset and load it in
  one click, with a live count for each. Export and import them as a JSON file for backup.
- **Complete scenes**: the Save preset dialog includes **Save as a complete scene**. Along with
  channels/layout/audio/chat/groups, this stores DJ order/rules/trims, fixed mix roles and levels,
  immersive controls, channel levels, app output, audio behavior and player-quality preferences.
  Loading or updating a scene restores that setup, and Undo restores the prior scene settings.
  Existing view-only presets remain supported. Sleep timers and momentary listening are excluded.
- **Playback tools** (activity/timer icon beside Music):
  - **Playback health** shows status, manual/bandwidth holds, current quality, buffer, FPS,
    dropped frames, bitrate and estimated live delay. Unavailable fields are shown as —.
    Individual Resume/Reload actions are available. **Rebuild visible players** recreates embeds
    in sequence, preserves the scene and explicit pauses, and releases automatic bandwidth holds;
    use this to repair a stuck player/audio state without restarting the app.
  - **Sleep timer** fades playback for the final 0/10/30/60 seconds, then pauses all streams.
    Saved app and channel volumes are untouched. Cancel restores the normal output envelope;
    Play all resumes after completion. This timer is for the current app session and is canceled
    by closing/reloading the app or restoring a backup.
  - **Backup & restore** exports the current view, all presets/scenes, settings, DJ preferences,
    favorites, linked Kick channels, watch history and locally observed music categories. Sign-ins
    and API credentials are excluded. Import validates the complete file before changing any
    state, previews its counts, and replaces preferences only after **Restore these settings**.
    An Undo restore action is available. Session skips, timers and temporary listening are not
    included. Existing preset-only exports remain usable through Presets → Import.
- **Bookmarkable links**: the address bar always matches what you're watching
  (`http://localhost:5757/#/chan1/chan2?layout=focus`). Pasting a multitwitch.tv link into the
  add box loads all of its channels.
- **Also**: tabbed chat (`C`) that follows the stream you're hearing, fullscreen (`F`), undo
  (`Ctrl+Z`). In fullscreen the sidebar is tucked away: move the pointer to the left edge to slide
  it out over the streams, or press `B` to keep it open beside them (`B` again hides it).
- **Quality where it counts**: the main stream plays at source quality, the smaller ones at a
  quality that matches their size (never below 360p), which saves bandwidth and CPU. Change both in
  **Settings → Players**.

## Windows desktop app (easiest)

### Install (once)

Pick one:

- **Double-click:** download
  [`Install Multi Twitch Viewer.cmd`](https://github.com/dominic-pasquarelli/multi-twitch-viewer/raw/main/Install%20Multi%20Twitch%20Viewer.cmd)
  (if the browser shows the text instead, right-click the link → _Save link as…_) and double-click
  it. If Windows says _"Windows protected your PC"_, click **More info → Run anyway**.
- **Or paste one line:** press Start, type **PowerShell**, open it, paste this and press Enter:

  ```powershell
  irm https://raw.githubusercontent.com/dominic-pasquarelli/multi-twitch-viewer/main/scripts/windows/install.ps1 | iex
  ```

A window shows the progress. It downloads the newest code from GitHub, builds the app on your PC
and installs it. The first time takes about 5 minutes; after that, about 1–2. When it's done, the app
opens and **Multi Twitch Viewer** shortcuts are on your desktop and in the Start menu.

Nothing else is needed: no Node.js, Git or admin rights. The installer keeps its own private copy
of the build tools in `%LOCALAPPDATA%\MultiTwitchViewer-Builder` (safe to delete; a log of the
last run is saved there as `last-run.log`).

### Updates

The app checks GitHub for new code (at start and every 6 hours). When there is some, you get a
notification and an **Update now** button (also in **Settings → App & updates** and the tray menu).
One click closes the app, rebuilds it from the latest code, reinstalls and reopens it. Your
presets, settings and Twitch login are kept.

So the whole pipeline is: **merge to `main` on GitHub → click Update now.** No GitHub Actions are
involved.

### First run

1. Do the [one-time Twitch setup](#one-time-twitch-setup-about-3-minutes) and log in when the app
   asks.
2. For Turbo in the players, open **Settings → Account → Sign in to Twitch players** once. The desktop app
   has its own built-in browser, so it doesn't use your normal browser's Twitch login.
3. Optional: the [Kick setup](#kick-setup-optional), to watch streamers who are also on Kick.

### How it behaves

- **Closing the window keeps it in the system tray** (bottom-right, near the clock). Streams stop,
  but go-live alerts for your favorites keep coming. Click the tray icon to reopen, or right-click
  → **Quit**.
- Twitch's own stream info at the top of each player (channel, title, Follow/Subscribe/Gift) is
  hidden so it doesn't get in the way; Twitch's play, volume and fullscreen buttons stay. The
  "intended for certain audiences" notice is clicked through for you (blurred streams start playing). Both can be turned off in
  **Settings → Players**.
- Fullscreen: `F` (the app) or `F11` (the window); `F`, `F11` or `Esc` leaves it. It always opens
  windowed, so it can be moved to another monitor.
- It reopens at the same size, position and monitor, maximized included, and
  restores your last streams.
- Its presets and settings are separate from the browser version (`npm start`). To move presets
  between them, use **Presets → Export / Import**.

## Run from source (any OS)

### Requirements

- [Node.js](https://nodejs.org/) **22.12 or newer** (24 LTS recommended; `.nvmrc` included).
- **Chrome or Edge** is recommended for Turbo; see [Turbo / no ads](#turbo--no-ads).

### Quick start

```bash
npm install
npm start          # builds and opens http://localhost:5757
```

To try the app without a Twitch account (fake channels and fake players):

```bash
npm run dev:mock
```

### One-time Twitch setup (about 3 minutes)

Seeing your followed channels needs a free Twitch "application" so the app can ask Twitch who you
follow. The app walks you through this (**Set up Twitch login**). The steps are:

1. Open the [Twitch developer console](https://dev.twitch.tv/console/apps/create). Twitch requires
   two-factor authentication on your account for this.
2. Register an application:
   - **Name**: anything unique that does **not** contain the word “Twitch” (Twitch rejects
     those with “Invalid client name”), e.g. `yourname-multiviewer`
   - **OAuth Redirect URL**: `http://localhost:5757` (exactly: no trailing slash, and `localhost`, not `127.0.0.1`)
   - **Category**: Website Integration
   - **Client type**: Public
3. Open the app's **Manage** page and copy the **Client ID**. You don't need the client secret.
4. Paste the Client ID into the app's setup screen and click **Save and log in**. Alternatively,
   copy `.env.example` to `.env.local` and set `VITE_TWITCH_CLIENT_ID=...`.

The app only asks for the `user:read:follows` permission. The login lasts about 60 days. After
that the app shows **Log in again**, which is one click because Twitch remembers you approved it.

### Kick setup (optional)

Optional for direct Kick opening, and needed for Kick username lookup, live status, automatic DJ
selection, favorite alerts and linked fallback. The app uses Kick's official API with your own free Kick app:

1. On [kick.com → Settings → Developer](https://kick.com/settings/developer), create an app.
   Any name works; for the redirect URL use `http://localhost:5757`. No scopes are needed.
2. Copy its **Client ID** and **Client Secret** into **Settings → Account → Kick**. They stay on
   this computer.
3. Add Kick channels directly from the top-bar selector. For Twitch-first fallback, optionally
   link accounts with 🔗 on a Twitch stream's controls, or **Linked Kick channels…** in the same place.
   The Kick name is filled in with the Twitch one; change it if theirs differs.

## Turbo / no ads

**Desktop app:** use **Settings → Account → Sign in to Twitch players** once; that's all.

**Browser version (`npm start`):** the video players are Twitch's official embedded players. They use the Twitch login from the
browser you run the app in, so your Turbo (or sub) benefits apply when:

1. You're logged in at [twitch.tv](https://www.twitch.tv) in the **same browser**, and
2. The browser lets the embedded players use their twitch.tv cookies (third-party cookies).
   - **Chrome and Edge** allow this by default. If you've blocked third-party cookies, add an
     exception: Settings → Privacy and security → Third-party cookies → _Allowed to use
     third-party cookies_ → add `[*.]twitch.tv`.
   - **Firefox, Safari and Brave** block or partition these cookies by default, so players may act
     logged out (ads, no Turbo). Use Chrome or Edge, or add a site exception for `twitch.tv` in
     their privacy settings.

A quick check: a player whose Twitch controls show your account (for example in chat, or the
lack of a "Log in" prompt) is logged in.

## Using it

| Do this                          | How                                                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Add a stream                     | Click it in the sidebar, drag it in, or type names or links in the top box (`/`)                                       |
| Remove a stream                  | Right-click its bar (or its video in the desktop app), click it again in the sidebar, or ✕ above it (then Undo)        |
| Choose what you hear             | `1`–`9`, click the stream (grid with Solo/Duck), the speaker button in the top bar, or unmute it in the player         |
| Hear the others quietly          | **Duck** in the top bar (background level in Settings)                                                                 |
| Change volume                    | `↑`/`↓`, or scroll over the stream controls in the top bar                                                             |
| Turn the whole app up or down    | The **App volume** slider next to Mute all                                                                             |
| Get told when someone goes live  | Star them in the sidebar; allow notifications in Settings → Alerts                                                     |
| Hear several at once             | `Shift+1`–`9`, or switch **Solo audio** to **Mix audio**                                                               |
| Balance volumes                  | The Mixer (sliders button in the top bar); **Consistent volume** keeps switching even                                  |
| Pause / unpause streams          | **Pause all** / **Play all** in the top bar; hidden groups stay paused                                                 |
| Watch everyone who's live        | **Watch all** next to _Live_ in the sidebar (only the matches, if you filtered)                                        |
| Start over with no streams       | 🗑 **Clear all** in the top bar (then Undo if it was a mistake)                                                         |
| Remove a stream you don't follow | Click it under **Also watching** in the sidebar, or ✕ in the Mixer                                                     |
| Make one stream big              | `L` or **Focus**; click a small playing stream (or ⤢ in the top bar) to make it main                                   |
| Rearrange                        | Enable **Arrange**, then drag a stream window onto another                                                             |
| Save the current setup           | **Presets** → **Save current…**                                                                                        |
| See whichever favorites are live | The Home button or `H` (the **★ Favorites** row in Presets); manage the list with ✎ on that row                        |
| Watch a streamer on Kick         | Select Kick in Add channels, enter `kick:name`, or paste a Kick link; 🔗 on a Twitch stream adds Twitch-first fallback |
| Keyboard shortcuts               | `?`                                                                                                                    |

Shortcuts pause while a Twitch player has keyboard focus (after you click inside it). Moving the
mouse off the player hands focus back.

### Where your data lives

Everything stays in this browser's local storage for `http://localhost:5757`: presets, settings,
per-channel volumes, the last session and the Twitch login. Nothing is sent anywhere except
Twitch. To back up or move presets, use **Presets → Export / Import**. For all portable app preferences,
use **Playback tools → Backup & restore**; configure API credentials and sign in again on a new device.

Keep using the same address (`localhost:5757`). Browser storage is per address, so a different
port or `127.0.0.1` starts with empty presets.

## Troubleshooting

- **"redirect_mismatch" / "Parameter redirect_uri does not match"**: the OAuth Redirect URL in the
  Twitch console must be exactly `http://localhost:5757`.
- **Port 5757 is busy**: set `MTV_PORT=6000` in `.env.local` (any free port), and update the
  redirect URL in the Twitch console to match.
- **A stream shows a play button**: Twitch only autoplays players that are at least 400×300 and
  not covered by anything. Click to start it, or give it more room (fewer streams, focus layout,
  hide chat or the sidebar).
- **A stream shows unmuted but makes no sound**: fixed in the desktop app, which now lets the app
  unmute players itself. If it happens anyway, use **Reload player** (hover the stream, top bar).
- **No sound after reopening the app**: browsers block sound until you interact with the page.
  Click anywhere or press any key.
- **Followed list is empty or says "login expired"**: click **Log in again**.

## Development

```bash
npm run dev          # dev server with hot reload (real Twitch)
npm run dev:mock     # dev server with fake Twitch data
npm run check        # typecheck + lint + unit tests
npm run test:e2e     # browser tests (first time: npx playwright install chromium)
npm run format       # prettier
npm run desktop      # run the desktop (Electron) app from source
npm run desktop:mock # …with fake Twitch data
npm run desktop:dist # build the Windows installer into release/ (best run on Windows)
```

The desktop app lives in `desktop/`, and the Windows install/update script in
`scripts/windows/install.ps1`. GitHub Actions (`.github/workflows/ci.yml`) only runs when started
by hand, so it never uses Actions minutes on its own; `npm run check` runs the same checks
locally.

Code is organised as independent, reusable modules. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the module map and how to extend or fix one
piece without touching the others.
