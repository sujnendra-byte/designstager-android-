// One audio track in the Marketplace: play / pause, progress, time and download (like the website's audio list).
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { T } from './ui';
import { MarketItem, marketDownload } from '../lib/api';
import { downloadAndShare } from '../lib/download';
import { C, R } from '../lib/theme';

const fmt = (s: number) => {
  if (!s || !isFinite(s)) return '--:--';
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r < 10 ? '0' : ''}${r}`;
};

// a fixed, random-looking waveform (same for a track every time)
function bars(id: number, n = 42) {
  const out: number[] = [];
  let x = id * 9301 + 49297;
  for (let i = 0; i < n; i++) {
    x = (x * 9301 + 49297) % 233280;
    out.push(0.25 + (x / 233280) * 0.75);
  }
  return out;
}

type Props = {
  item: MarketItem;
  active: boolean;          // this track is loaded in the player
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  onToggle: () => void;
  onSeek: (fraction: number) => void;
};

export default function AudioRow({ item, active, playing, loading, time, duration, onToggle, onSeek }: Props) {
  const [busy, setBusy] = useState(false);
  const [w, setW] = useState(1);
  const wave = React.useMemo(() => bars(item.id), [item.id]);
  const frac = active && duration ? Math.min(1, time / duration) : 0;
  const sub = (item.categories || []).filter((c) => c !== 'Audio' && c !== 'Marketplace')[0] || 'Audio';

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await marketDownload(item.id);
      await downloadAndShare(r.url, r.title || item.title);
    } catch (e: any) {
      Alert.alert('Download', e?.message || 'Download failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: active ? C.orange : C.line, padding: 12, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ backgroundColor: C.soft.blue, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
          <T w="bold" size={10} color="#2563eb">AUDIO</T>
        </View>
        <T w="medium" size={13} numberOfLines={1} style={{ flex: 1 }}>{item.title}</T>
        {item.pro ? (
          <View style={{ backgroundColor: '#f59e0b', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
            <T w="bold" size={10} color="#fff">PRO</T>
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 10 }}>
        <Pressable
          onPress={item.audio ? onToggle : undefined}
          accessibilityLabel={playing ? 'Pause' : 'Play'}
          style={({ pressed }) => ({
            width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center',
            backgroundColor: item.audio ? (pressed ? '#c2410c' : C.orange) : C.line,
          })}>
          {active && loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Ionicons name={playing ? 'pause' : 'play'} size={22} color="#fff" style={{ marginLeft: playing ? 0 : 2 }} />
          )}
        </Pressable>

        {/* waveform: tap to jump */}
        <Pressable
          style={{ flex: 1, height: 40, flexDirection: 'row', alignItems: 'center', gap: 2 }}
          onLayout={(e) => setW(e.nativeEvent.layout.width || 1)}
          onPress={(e) => active && onSeek(Math.max(0, Math.min(1, e.nativeEvent.locationX / w)))}>
          {wave.map((h, i) => (
            <View
              key={i}
              style={{ flex: 1, height: 6 + h * 30, borderRadius: 2, backgroundColor: i / wave.length < frac ? C.orange : C.line }}
            />
          ))}
        </Pressable>

        <Pressable onPress={download} hitSlop={8} style={{ width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
          {busy ? <ActivityIndicator size="small" color={C.orange} /> : <Ionicons name="download-outline" size={18} color={C.text} />}
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <T size={11.5} color={C.sub}>{sub}</T>
        <T size={11.5} color={C.sub}>{active ? `${fmt(time)} / ${fmt(duration)}` : item.audio ? 'Tap play to listen' : 'Preview not available'}</T>
      </View>
    </View>
  );
}
