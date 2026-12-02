import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Badge, Card, T } from './ui';
import { Draft, MarketItem, marketDownload } from '../lib/api';
import { downloadAndShare } from '../lib/download';
import { Tool } from '../lib/tools';
import { C, R } from '../lib/theme';

export function openWeb(path: string, title: string) {
  router.push({ pathname: '/web', params: { path, title } });
}

export function ToolCard({ tool, width }: { tool: Tool; width: number }) {
  return (
    <Card style={{ width, padding: 14, marginBottom: 12 }} onPress={() => (tool.route ? router.push(tool.route as any) : openWeb(tool.path, tool.title))}>
      <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: C.soft[tool.soft], alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={tool.icon} size={24} color={tool.tint} />
      </View>
      <T w="medium" size={14.5} style={{ marginTop: 12 }} numberOfLines={1}>
        {tool.title}
      </T>
      <T size={12} color={C.sub} numberOfLines={1}>
        {tool.sub}
      </T>
    </Card>
  );
}

export function openDeck(d: Draft) {
  openWeb(`/ai-presentation/?ds_load_ppt=${encodeURIComponent(d.id)}`, d.title || 'Presentation');
}

export function DeckCard({ d, width, onDelete }: { d: Draft; width: number; onDelete?: () => void }) {
  const img = d.first_slide?.image_data;
  return (
    <Card style={{ width, marginBottom: 14, overflow: 'hidden' }} onPress={() => openDeck(d)}>
      <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: C.ph }}>
        {img ? (
          <Image source={{ uri: img }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="easel-outline" size={28} color={C.sub} />
          </View>
        )}
      </View>
      <View style={{ padding: 10 }}>
        <T w="medium" size={13} numberOfLines={1}>
          {d.title || 'Untitled'}
        </T>
        <T size={11.5} color={C.sub}>
          {d.slides_count} slides · {timeAgo(d.updated)}
        </T>
      </View>
      {onDelete ? (
        <Pressable
          hitSlop={8}
          onPress={onDelete}
          style={{ position: 'absolute', top: 6, right: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="trash-outline" size={15} color="#fff" />
        </Pressable>
      ) : null}
    </Card>
  );
}

export function MarketCard({ item, width }: { item: MarketItem; width: number }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/market-item', params: { item: JSON.stringify(item) } })}
      style={({ pressed }) => [{ width, marginBottom: 14, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={{ borderRadius: R.sm, overflow: 'hidden', backgroundColor: C.ph, aspectRatio: 16 / 10 }}>
        {item.thumb ? (
          <Image source={{ uri: item.thumb }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} />
        ) : (
          <NoThumb item={item} />
        )}
        <Badge pro={item.pro} />
        <QuickDownload item={item} />
      </View>
      <T w="medium" size={12.5} numberOfLines={2} style={{ marginTop: 6 }}>
        {item.title}
      </T>
    </Pressable>
  );
}

/** Small round button on a Marketplace card: download straight away (same daily limits as the item page). */
function QuickDownload({ item }: { item: MarketItem }) {
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  async function go() {
    if (busy) return;
    setBusy(true);
    setPct(0);
    try {
      const r = await marketDownload(item.id);
      await downloadAndShare(r.url, r.title || item.title, setPct);
    } catch (e: any) {
      Alert.alert('Download', e?.message || 'Download failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Pressable
      onPress={go}
      hitSlop={8}
      accessibilityLabel={`Download ${item.title}`}
      style={({ pressed }) => ({
        position: 'absolute',
        right: 6,
        bottom: 6,
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? C.orange : 'rgba(20,26,48,0.72)',
      })}>
      {busy ? (
        pct > 0 && pct < 1 ? (
          <T w="bold" size={9} color="#fff">{Math.round(pct * 100)}%</T>
        ) : (
          <ActivityIndicator size="small" color="#fff" />
        )
      ) : (
        <Ionicons name="download-outline" size={17} color="#fff" />
      )}
    </Pressable>
  );
}

export function timeAgo(ts: number | string) {
  const t = typeof ts === 'number' ? (ts < 1e12 ? ts * 1000 : ts) : Date.parse(ts);
  if (!t || isNaN(t)) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)} d ago`;
  return new Date(t).toLocaleDateString();
}

const AUDIO_WORDS = /audio|music|ambience|jingle|cinematic|trailer|sound|voice/i;
export function isAudio(item: MarketItem) {
  return (item.categories || []).some((c) => AUDIO_WORDS.test(c));
}
/** Items without a picture (mostly audio): a coloured tile with an icon. */
export function NoThumb({ item }: { item: MarketItem }) {
  const audio = isAudio(item);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: audio ? C.soft.amber : C.ph }}>
      <Ionicons name={audio ? 'musical-notes' : 'document-outline'} size={34} color={audio ? '#d97706' : C.sub} />
      {audio ? (
        <T size={11} color={C.sub} style={{ marginTop: 4 }} numberOfLines={1}>
          {(item.categories || []).filter((c) => c !== 'Audio' && c !== 'Marketplace')[0] || 'Audio'}
        </T>
      ) : null}
    </View>
  );
}
