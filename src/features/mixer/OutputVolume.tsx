import { useChannelPrefs } from '@/state/channelPrefsStore';
import { Volume2, VolumeX } from 'lucide-react';
import { channelName } from '@/lib/channels/parseChannels';
import { activeMusicChannel, resumeMusic } from '@/lib/music/music';
import { IconButton } from '@/ui/Button';
import { useMusicStore } from '@/state/musicStore';
import { VOLUME_STEP } from '../viewer/volume';
import styles from './OutputVolume.module.css';

/**
 * The app's overall volume (top bar, next to Mute all): scales everything it
 * plays without changing any stream's own level or the mix between them.
 */
export function OutputVolume() {
  const output = useChannelPrefs((s) => s.output);
  const setOutput = useChannelPrefs((s) => s.setOutput);
  const pct = Math.round(output * 100);
  return (
    <label
      className={styles.output}
      title={`App volume: ${pct}% of every stream (scroll to adjust)`}
    >
      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        onChange={(e) => setOutput(Number(e.target.value) / 100)}
        onWheel={(e) => {
          if (e.deltaY) setOutput(output + (e.deltaY < 0 ? VOLUME_STEP : -VOLUME_STEP));
        }}
        aria-label="App volume"
        data-testid="output-volume"
      />
      <span className={styles.percent}>{pct}%</span>
    </label>
  );
}

/** What the DJ speaker does now, and how to say it. */
function djSpeaker(music: ReturnType<typeof useMusicStore.getState>) {
  const channel = activeMusicChannel(music);
  if (!channel) {
    const resume = resumeMusic(music, music.lastChannel);
    if (!resume) return null;
    const label =
      resume.mode === 'pinned' ? `Resume DJ ${channelName(music.pinned!)}` : 'Resume Automatic DJ';
    return { state: 'off' as const, channel: null, label };
  }
  const silent = music.muted || music.volume <= 0;
  return {
    state: silent ? ('muted' as const) : ('on' as const),
    channel,
    label: silent ? `Unmute DJ ${channelName(channel)}` : `Mute DJ ${channelName(channel)}`,
  };
}

/**
 * The independent DJ level and mute, always within reach once you have saved
 * DJs. Muting keeps the DJ loaded but silent; unmuting (or pressing it while
 * music is Off) picks up the way music last played: Automatic, or your DJ.
 */
export function DJVolume() {
  const music = useMusicStore();
  const speaker = djSpeaker(music);
  if (!speaker) return null;
  const { volume, setVolume, setDJAudible } = music;
  const pct = Math.round(volume * 100);
  const name = speaker.channel ? channelName(speaker.channel) : 'off';
  return (
    <div
      className={`${styles.output} ${styles.dj}`}
      data-channel={speaker.channel ?? undefined}
      data-state={speaker.state}
      data-testid="dj-control"
    >
      <IconButton
        size="sm"
        label={speaker.label}
        active={speaker.state === 'on'}
        icon={speaker.state === 'on' ? <Volume2 size={15} /> : <VolumeX size={15} />}
        onClick={() => setDJAudible(speaker.state !== 'on')}
        data-testid="dj-mute"
      />
      <label
        className={styles.output}
        title={`DJ volume: ${pct}% · ${name}. App volume and per-DJ trim still apply (scroll to adjust).`}
      >
        <span className={styles.djLabel} aria-hidden="true">
          DJ
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={pct}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          onWheel={(e) => {
            if (e.deltaY) setVolume(volume + (e.deltaY < 0 ? VOLUME_STEP : -VOLUME_STEP));
          }}
          aria-label="DJ volume"
          aria-valuetext={`${pct}%${speaker.state === 'on' ? '' : ` (${speaker.state === 'off' ? 'music off' : 'muted'})`}`}
          data-testid="dj-volume"
        />
        <span className={styles.percent}>{pct}%</span>
      </label>
    </div>
  );
}
