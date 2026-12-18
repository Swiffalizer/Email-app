// Inline video for emails with a video attachment. It starts muted, follows the
// autoplay setting (Wi-Fi only by default), pauses as soon as the email is no
// longer in front, and has captions, mute and full screen.
import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import * as Network from 'expo-network';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDuration } from '@/core/contentKind';
import { media } from '@/core/media';
import { useSettings } from '@/core/settingsStore';
import type { Attachment } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import { useBlockBackSwipe } from '@/stream/backSwipe';
import type { Palette } from '@/theme/palette';
import { formatSize } from '@/components/bits';

type Video = Extract<Attachment, { kind: 'video' }>;

function useAutoplayAllowed() {
  const mode = useSettings((s) => s.autoplay);
  const [wifi, setWifi] = useState(Platform.OS === 'web');
  useEffect(() => {
    if (mode !== 'wifi' || Platform.OS === 'web') return;
    let live = true;
    Network.getNetworkStateAsync()
      .then((s) => live && setWifi(s.type === Network.NetworkStateType.WIFI || s.type === Network.NetworkStateType.ETHERNET))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [mode]);
  return mode === 'always' || (mode === 'wifi' && wifi);
}

export function VideoBlock({ att, active, p, maxHeight }: { att: Video; active: boolean; p: Palette; maxHeight: number }) {
  const autoplay = useAutoplayAllowed();
  const captionsDefault = useSettings((s) => s.captions);
  const [captions, setCaptions] = useState(captionsDefault);
  const [started, setStarted] = useState(false);
  const view = useRef<VideoView>(null);
  const player = useVideoPlayer(media(att.src) ?? null, (pl) => {
    pl.loop = true;
    pl.muted = true;
    pl.timeUpdateEventInterval = 0.25;
  });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  // Play only while this email is the one in front; pause when navigating away.
  useEffect(() => {
    if (active && autoplay) player.play();
    else if (!active) player.pause();
  }, [active, autoplay, player]);
  const shown = started || (active && autoplay);

  const cue = captions ? att.captions?.find((c) => currentTime >= c.start && currentTime < c.end) : undefined;
  const width = Math.min(400, maxHeight * att.aspect);
  const blockBack = useBlockBackSwipe();

  return (
    // Scrubbing the video must not count as a swipe back to Gallery.
    <View style={{ alignItems: 'center', gap: 8 }} onTouchStart={blockBack}>
      <View style={[styles.frame, { width: '100%', maxWidth: width, aspectRatio: att.aspect, maxHeight }]}>
        <VideoView
          ref={view}
          player={player}
          style={StyleSheet.absoluteFill}
          nativeControls={shown}
          contentFit="contain"
          fullscreenOptions={{ enable: true }}
          accessibilityLabel={`Video attachment ${att.name}, ${formatDuration(att.durationSec)}`}
        />
        {!shown ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              haptics.impact('light');
              player.play();
              setStarted(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Play video"
          >
            <Image source={media(att.poster)} style={StyleSheet.absoluteFill} resizeMode="contain" />
            <View style={styles.playWrap}>
              <View style={styles.play}>
                <Ionicons name="play" size={30} color="#fff" />
              </View>
              <Text style={styles.playNote}>{autoplay ? 'Tap to play' : 'Autoplay is off · tap to play'}</Text>
            </View>
          </Pressable>
        ) : null}
        {cue ? (
          <View pointerEvents="none" style={styles.cueWrap}>
            <Text style={styles.cue}>{cue.text}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.controls}>
        <Text style={{ color: p.textMuted, fontSize: 12, flex: 1 }} numberOfLines={1}>
          {att.name} · {formatDuration(att.durationSec)} · {formatSize(att.sizeKb)}
          {isPlaying ? ' · playing' : ''}
        </Text>
        <Ctl
          p={p}
          icon={muted ? 'volume-mute' : 'volume-high'}
          label={muted ? 'Unmute' : 'Mute'}
          onPress={() => {
            setMuted(player, !player.muted);
            haptics.tick();
          }}
        />
        {att.captions?.length ? (
          <Ctl
            p={p}
            icon={captions ? 'text' : 'text-outline'}
            label={captions ? 'Hide captions' : 'Show captions'}
            active={captions}
            onPress={() => {
              setCaptions((c) => !c);
              haptics.tick();
            }}
          />
        ) : null}
        <Ctl
          p={p}
          icon="expand"
          label="Full screen"
          onPress={() => {
            if (!shown) {
              player.play();
              setStarted(true);
            }
            view.current?.enterFullscreen().catch(() => {});
          }}
        />
      </View>
    </View>
  );
}

function setMuted(pl: VideoPlayer, value: boolean) {
  pl.muted = value;
}

function Ctl({ p, icon, label, onPress, active }: { p: Palette; icon: string; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.ctl, { backgroundColor: active ? p.accent : p.surfaceAlt, opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon as never} size={17} color={active ? p.accentText : p.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 18, overflow: 'hidden', backgroundColor: '#000' },
  playWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 4,
  },
  playNote: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  cueWrap: { position: 'absolute', left: 12, right: 12, bottom: 56, alignItems: 'center' },
  cue: {
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.7)',
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
    textAlign: 'center',
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  ctl: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
