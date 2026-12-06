// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyKickCommand,
  controlKickPlayer,
  kickPlayerIdFromUrl,
  normalizeKickCommand,
} from './kickPlayer.mjs';

afterEach(() => {
  document.body.replaceChildren();
  delete (/** @type {any} */ (window).__mtvKickInput);
});

describe('Kick player control', () => {
  it('finds only Kick player frames the page tagged', () => {
    expect(kickPlayerIdFromUrl('https://player.kick.com/xqc?autoplay=true&mtv=k1a')).toBe('k1a');
    expect(kickPlayerIdFromUrl('https://player.kick.com/xqc')).toBeNull();
    expect(kickPlayerIdFromUrl('http://player.kick.com/xqc?mtv=k1')).toBeNull();
    expect(kickPlayerIdFromUrl('https://evil.com/?mtv=k1')).toBeNull();
    expect(kickPlayerIdFromUrl('https://player.kick.com/x?mtv=../../a')).toBeNull();
  });

  it('accepts only known command fields', () => {
    expect(
      normalizeKickCommand({ muted: false, volume: 3, play: true, yieldToInput: true, x: 1 }),
    ).toEqual({
      muted: false,
      volume: 1,
      play: true,
      yieldToInput: true,
    });
    expect(normalizeKickCommand({ muted: 'no', volume: NaN, pause: 'yes' })).toEqual({});
    expect(normalizeKickCommand(null)).toEqual({});
  });

  it('sets the video and reports its state', () => {
    expect(applyKickCommand({})).toBeNull(); // no video yet
    const video = document.createElement('video');
    document.body.appendChild(video);
    expect(applyKickCommand({ muted: true, volume: 0.3 })).toEqual({
      paused: true,
      muted: true,
      volume: 0.3,
      input: false,
    });
  });

  it("yields routine re-applies to your own use of Kick's controls, never to scripted events", () => {
    const video = document.createElement('video');
    document.body.appendChild(video);
    applyKickCommand({ muted: false, volume: 0.4 });
    // Events the page or this script dispatch are not trusted input.
    document.dispatchEvent(new Event('pointerdown'));
    video.muted = true;
    expect(applyKickCommand({ muted: false, volume: 0.4, yieldToInput: true })).toMatchObject({
      muted: false,
      input: false,
    });
    // A real click inside the frame (recorded by the installed listener).
    /** @type {any} */ (window).__mtvKickInput.at = Date.now();
    video.muted = true;
    video.volume = 0.9;
    expect(applyKickCommand({ muted: false, volume: 0.4, yieldToInput: true })).toEqual({
      paused: true,
      muted: true,
      volume: 0.9,
      input: true,
    });
    // A new app setting is always applied.
    expect(applyKickCommand({ muted: false, volume: 0.4 })).toMatchObject({
      muted: false,
      volume: 0.4,
    });
    // Once the input is old, routine re-applies take over again.
    /** @type {any} */ (window).__mtvKickInput.at = Date.now() - 5000;
    video.muted = true;
    expect(applyKickCommand({ muted: false, volume: 0.4, yieldToInput: true })).toMatchObject({
      muted: false,
      input: false,
    });
  });

  it('runs the command in the matching frame only, as a user gesture', async () => {
    /** @type {[string, string, boolean | undefined][]} */
    const ran = [];
    const frame = (url) => ({
      url,
      executeJavaScript: async (/** @type {string} */ code, /** @type {boolean} */ gesture) => {
        ran.push([url, code, gesture]);
        return { paused: false, muted: false, volume: 0.5 };
      },
    });
    const frames = [
      frame('https://player.twitch.tv/?channel=a'),
      frame('https://player.kick.com/a?mtv=k1'),
      frame('https://player.kick.com/b?mtv=k2'),
    ];
    expect(await controlKickPlayer(frames, 'k2', { muted: false })).toEqual({
      paused: false,
      muted: false,
      volume: 0.5,
      input: false,
    });
    expect(ran).toHaveLength(1);
    expect(ran[0]?.[0]).toBe('https://player.kick.com/b?mtv=k2');
    expect(ran[0]?.[1]).toContain('{"muted":false}');
    expect(ran[0]?.[2]).toBe(true);
    expect(await controlKickPlayer(frames, 'missing', {})).toBeNull();
    expect(await controlKickPlayer(frames, 'bad id!', {})).toBeNull();
  });
});
