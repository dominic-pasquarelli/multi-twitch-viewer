import { _electron as electron, expect, test, type ElectronApplication } from '@playwright/test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';

/**
 * The real Electron app, showing the mock build (see playwright.config.ts).
 * Needs a display: run under xvfb-run on Linux CI.
 */

let testPort: number;
const launch = async (userData: string) => {
  if (!testPort) {
    testPort = await new Promise<number>((resolve, reject) => {
      const server = createServer();
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') return reject(new Error('No test port'));
        const port = address.port;
        server.close((error) => (error ? reject(error) : resolve(port)));
      });
    });
  }
  const app = await electron.launch({
    // Test-only: CI runners and root shells can't use Chromium's sandbox helper.
    args: ['.', ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
    env: {
      ...process.env,
      MTV_USER_DATA: userData,
      MTV_TEST_PORT: String(testPort),
      MTV_WEB_ROOT: join(process.cwd(), 'dist-e2e', 'mock'),
    },
  });
  await app.evaluate(({ shell }) => {
    const isolatedShell = Object.assign(shell, { __mtvTestExternalUrls: [] as string[] });
    isolatedShell.openExternal = async (url) => {
      isolatedShell.__mtvTestExternalUrls.push(url);
    };
  });
  return app;
};

const externalUrls = (app: ElectronApplication) =>
  app.evaluate(
    ({ shell }) =>
      (shell as typeof shell & { __mtvTestExternalUrls: string[] }).__mtvTestExternalUrls,
  );

const mainWindow = (app: ElectronApplication) =>
  app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]!;
    return { visible: w.isVisible(), bounds: w.getBounds() };
  });

// Two app launches in one test; CI runners start Electron slowly.
test.describe.configure({ mode: 'serial', timeout: 90_000 });

test('desktop app: plays streams, hides to the tray, remembers its window', async () => {
  const userData = mkdtempSync(join(tmpdir(), 'mtv-desktop-'));
  let app = await launch(userData);
  let win = await app.firstWindow();

  await expect(win).toHaveTitle('Multi Twitch Viewer');
  expect(await win.evaluate(() => navigator.userAgent.includes('Electron'))).toBe(false);
  await win.evaluate(() => (location.hash = '#/pixelpaladin/novastrike'));
  await expect(win.getByTestId('player-tile')).toHaveCount(2);
  await expect.poll(async () => (await mainWindow(app)).visible).toBe(true);

  // Closing the window keeps the app in the tray, with the streams stopped.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close());
  await expect.poll(async () => (await mainWindow(app)).visible).toBe(false);
  await expect(win.getByTestId('player-tile')).toHaveCount(0);

  // A notification click / tray click brings it back with the streams.
  await win.evaluate(() =>
    (window as unknown as { mtvDesktop: { showWindow(): void } }).mtvDesktop.showWindow(),
  );
  await expect.poll(async () => (await mainWindow(app)).visible).toBe(true);
  await expect(win.getByTestId('player-tile')).toHaveCount(2);

  // Links elsewhere never take over the app window.
  await win.evaluate(() => (location.href = 'https://example.com/'));
  await expect.poll(() => externalUrls(app)).toEqual(['https://example.com/']);
  expect(win.url()).toContain(`http://localhost:${testPort}/`);

  // Window position is remembered across restarts.
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!.setBounds({ x: 40, y: 50, width: 1100, height: 700 }),
  );
  await expect
    .poll(() => {
      try {
        return JSON.parse(readFileSync(join(userData, 'window-state.json'), 'utf8')).bounds?.width;
      } catch {
        return undefined;
      }
    })
    .toBe(1100);
  await app.evaluate(({ app: a }) => a.quit());
  await app.close().catch(() => {});

  app = await launch(userData);
  win = await app.firstWindow();
  await win.waitForLoadState('domcontentloaded');
  const { bounds } = await mainWindow(app);
  expect(bounds).toMatchObject({ width: 1100, height: 700 });
  // The last session (streams) comes back too.
  await expect(win.getByTestId('player-tile')).toHaveCount(2);
  // Every launch, including a restart, isolates the real system browser.
  expect(await externalUrls(app)).toEqual([]);
  await win.evaluate(() => (location.href = 'https://example.com/'));
  await expect.poll(() => externalUrls(app)).toEqual(['https://example.com/']);
  expect(win.url()).toContain(`http://localhost:${testPort}/`);
  await app.evaluate(({ app: a }) => a.quit());
  await app.close().catch(() => {});
});

test("desktop app: hides Twitch's stream info and content notice in the players (settings)", async () => {
  const app = await launch(mkdtempSync(join(tmpdir(), 'mtv-desktop-')));
  const win = await app.firstWindow();
  // A stand-in for Twitch's player: stream info on top, controls below.
  await app.context().route('https://player.twitch.tv/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<style>body{margin:0;height:300px}video{position:absolute;inset:0}</style><div><video></video><div>
        <div id="info"><a href="https://www.twitch.tv/tpain">TPAIN</a>
          <button data-a-target="subscribe-button">Subscribe</button></div>
        <div data-a-target="player-controls" id="controls"><button>play</button></div>
        <div id="gate"><button onclick="this.parentElement.remove()">Start Watching</button></div>
        <button data-a-target="player-overlay-play-button" onclick="window.presses = (window.presses || 0) + 1">play</button>
      </div></div>`,
    }),
  );
  await win.evaluate(() => {
    const f = document.createElement('iframe');
    f.src = 'https://player.twitch.tv/?channel=tpain&parent=localhost';
    f.style.cssText = 'position:fixed;left:300px;top:200px;width:400px;height:300px;z-index:99';
    document.body.append(f);
  });
  const player = () => win.frames().find((f) => f.url().startsWith('https://player.twitch.tv'));
  const hiddenIds = () =>
    player()!.evaluate(() => [...document.querySelectorAll('[data-mtv-hidden]')].map((e) => e.id));

  await expect.poll(() => player()?.url() ?? '').toContain('player.twitch.tv');
  await expect.poll(hiddenIds).toEqual(['info']);
  // The "intended for certain audiences" notice is clicked through.
  await expect.poll(() => player()!.evaluate(() => !!document.getElementById('gate'))).toBe(false);

  // Play all presses play inside the player itself.
  await win.evaluate(() =>
    (window as unknown as { mtvDesktop: { playAll(): void } }).mtvDesktop.playAll(),
  );
  await expect
    .poll(() => player()!.evaluate(() => (window as unknown as { presses?: number }).presses))
    .toBe(1);

  // Right-clicking inside a player closes that stream (a small one).
  await win.evaluate(() => (location.hash = '#/pixelpaladin/tpain'));
  await expect(win.locator('[data-testid=player-tile][data-channel=tpain]')).toHaveCount(1);
  const frameBox = (await win.locator('iframe[src*="player.twitch.tv"]').boundingBox())!;
  // Retried: a click that lands before the frame takes input is ignored.
  await expect(async () => {
    await win.mouse.click(frameBox.x + 200, frameBox.y + 250, { button: 'right' });
    await expect(win.locator('[data-testid=player-tile][data-channel=tpain]')).toHaveCount(0, {
      timeout: 1000,
    });
  }).toPass({ timeout: 10_000 });

  // Turning the setting off shows it again.
  await win.evaluate(() =>
    (
      window as unknown as { mtvDesktop: { setPlayerChrome(o: Record<string, boolean>): void } }
    ).mtvDesktop.setPlayerChrome({ hideStreamInfo: false, skipContentWarning: false }),
  );
  await expect.poll(hiddenIds).toEqual([]);
  await app.close();
});

test('desktop app: fullscreen never gets stuck', async () => {
  const userData = mkdtempSync(join(tmpdir(), 'mtv-desktop-'));
  // An old saved state from a session that ended in fullscreen.
  writeFileSync(
    join(userData, 'window-state.json'),
    JSON.stringify({ bounds: { x: 40, y: 50, width: 1100, height: 700 }, fullscreen: true }),
  );
  const app = await launch(userData);
  const win = await app.firstWindow();
  await win.waitForLoadState('domcontentloaded');
  const isFullScreen = () =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen());
  expect(await isFullScreen()).toBe(false); // not restored

  // F (the app's fullscreen) and back out with F again.
  await win.locator('body').click({ position: { x: 5, y: 300 } });
  await win.keyboard.press('f');
  await expect.poll(isFullScreen).toBe(true);
  await expect.poll(() => win.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await win.keyboard.press('f');
  await expect.poll(isFullScreen).toBe(false);

  // F11 toggles the window's own fullscreen; Esc leaves it.
  // Real key presses (Playwright's synthetic keys skip the app's key handler).
  const press = (keyCode: string) =>
    app.evaluate(({ BrowserWindow }, k) => {
      const wc = BrowserWindow.getAllWindows()[0]!.webContents;
      wc.sendInputEvent({ type: 'keyDown', keyCode: k });
      wc.sendInputEvent({ type: 'keyUp', keyCode: k });
    }, keyCode);
  await press('F11');
  await expect.poll(isFullScreen).toBe(true);
  await press('Escape');
  await expect.poll(isFullScreen).toBe(false);
  await app.evaluate(({ app: a }) => a.quit());
  await app.close().catch(() => {});
});

test('desktop app: decoding error 3000 reloads only the failed stream', async () => {
  const app = await launch(mkdtempSync(join(tmpdir(), 'mtv-desktop-')));
  try {
    const win = await app.firstWindow();
    await win.evaluate(() => (location.hash = '#/pixelpaladin/novastrike'));
    const mock = (login: string) => win.locator(`[data-channel=${login}] .mock-player`);
    for (const login of ['pixelpaladin', 'novastrike']) {
      await expect(mock(login)).toHaveAttribute('data-paused', 'false');
      await mock(login).evaluate((el) => el.setAttribute('data-mount-sentinel', 'original'));
    }
    await app.context().route('https://player.twitch.tv/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<div role="alert">Your browser encountered an error while decoding the video. (Error #3000)</div>',
      }),
    );
    // A verified Twitch frame exercises the main-process scanner and secure bridge.
    await win.evaluate(() => {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://player.twitch.tv/?channel=pixelpaladin&parent=localhost';
      iframe.hidden = true;
      document.body.append(iframe);
    });
    await expect(mock('pixelpaladin')).not.toHaveAttribute('data-mount-sentinel', 'original', {
      timeout: 8000,
    });
    await expect(mock('pixelpaladin')).toHaveAttribute('data-paused', 'false');
    await expect(mock('novastrike')).toHaveAttribute('data-mount-sentinel', 'original');
  } finally {
    await app.close();
  }
});

test('desktop app: controls the video inside a Kick player frame', async () => {
  const app = await launch(mkdtempSync(join(tmpdir(), 'mtv-desktop-')));
  try {
    const win = await app.firstWindow();
    // Kick's embed has no API; the main process sets the frame's own <video>.
    await app
      .context()
      .route('https://player.kick.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<video muted></video>' }),
      );
    await win.evaluate(() => {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://player.kick.com/somestreamer?autoplay=true&muted=true&mtv=ktest1';
      // On top of the app, so a real click lands inside the frame.
      iframe.style.cssText =
        'position:fixed;top:0;left:0;width:320px;height:180px;z-index:2147483647';
      document.body.append(iframe);
    });
    type Bridge = {
      mtvDesktop: { kickPlayer(id: string, command: object): Promise<unknown> };
    };
    const control = (id: string, command: object) =>
      win.evaluate(([i, c]) => (window as unknown as Bridge).mtvDesktop.kickPlayer(i, c), [
        id,
        command,
      ] as const);
    await expect.poll(() => control('ktest1', {})).toMatchObject({ muted: true });
    expect(await control('ktest1', { muted: false, volume: 0.25 })).toEqual({
      paused: true,
      muted: false,
      volume: 0.25,
      input: false,
    });
    // Only the frame with that id, and nothing for unknown or malformed ids.
    expect(await control('other', { muted: true })).toBeNull();
    expect(await control('../ktest1', { muted: true })).toBeNull();
    expect(await control('ktest1', {})).toMatchObject({ muted: false, volume: 0.25 });
    // A real click inside the frame is your own use of Kick's controls: a
    // routine re-apply leaves what you did there alone for a moment…
    await win.mouse.click(160, 90);
    expect(
      await control('ktest1', { muted: true, volume: 0.25, yieldToInput: true }),
    ).toMatchObject({ muted: false, input: true });
    // …while a new setting from the app is still applied at once.
    expect(await control('ktest1', { muted: true, volume: 0.25 })).toMatchObject({
      muted: true,
      input: true,
    });
  } finally {
    await app.close();
  }
});
