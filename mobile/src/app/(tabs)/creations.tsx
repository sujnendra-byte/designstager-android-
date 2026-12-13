import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/Header';
import { DeckCard, timeAgo } from '../../components/Cards';
import { Card, Chip, Empty, Loading, T } from '../../components/ui';
import { AiImage, deleteChart, deleteDoc, deletePpt, Draft, getMyAudio, getMyCharts, getMyDocs, getMyImages, getMyPpts, getMyVideos, MediaItem, SavedChart, SavedDoc } from '../../lib/api';
import { openWeb } from '../../components/Cards';
import { DOC_TYPES } from '../../lib/docTypes';
import { downloadAndShare } from '../../lib/download';
import { C } from '../../lib/theme';

type Kind = 'ppt' | 'doc' | 'chart' | 'img' | 'audio' | 'video';
const KINDS: { k: Kind; label: string }[] = [
  { k: 'ppt', label: 'Presentations' },
  { k: 'doc', label: 'Documents' },
  { k: 'chart', label: 'Charts' },
  { k: 'img', label: 'Images' },
  { k: 'audio', label: 'Audio' },
  { k: 'video', label: 'Videos' },
];

export default function Creations() {
  const { width } = useWindowDimensions();
  const [kind, setKind] = useState<Kind>('ppt');
  const [rows, setRows] = useState<any[]>([]);
  const [next, setNext] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const req = useRef(0);

  const load = useCallback(
    async (offset: number) => {
      const id = ++req.current;
      setLoading(true);
      setErr('');
      try {
        let items: any[] = [];
        let nx = 0;
        let tot = 0;
        if (kind === 'ppt') {
          const r = await getMyPpts(offset);
          items = r.drafts; nx = r.next_offset; tot = r.total;
        } else if (kind === 'doc') {
          const r = await getMyDocs(offset);
          items = r.docs; nx = r.next_offset; tot = r.total;
        } else if (kind === 'chart') {
          const r = await getMyCharts();
          items = r.charts || []; nx = 0; tot = items.length;
        } else if (kind === 'img') {
          const r = await getMyImages(offset);
          items = r.images; nx = r.next_offset; tot = r.total;
        } else if (kind === 'audio') {
          const r = await getMyAudio(offset);
          items = (r.audios || r.items || []).filter((a) => a.url && !a.is_expired); nx = r.next_offset; tot = r.total;
        } else {
          const r = await getMyVideos(offset);
          items = (r.videos || []).filter((v) => v.url && !v.is_expired); nx = r.next_offset; tot = r.total;
        }
        if (id !== req.current) return;
        setRows((prev) => (offset === 0 ? items : [...prev, ...items]));
        setNext(nx);
        setTotal(tot);
      } catch (e: any) {
        if (id === req.current) setErr(e.message);
      } finally {
        if (id === req.current) setLoading(false);
      }
    },
    [kind]
  );

  useEffect(() => {
    setRows([]);
    load(0);
  }, [load]);

  // delete a saved presentation or document (asks first; the website removes it for good)
  function askDelete(item: any, what: 'presentation' | 'document' | 'chart') {
    Alert.alert(`Delete ${what}?`, `"${item.title || 'Untitled'}" will be deleted permanently. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (what === 'presentation') await deletePpt(item.id);
            else if (what === 'chart') await deleteChart(item.id);
            else await deleteDoc(item.id);
            setRows((prev) => prev.filter((r) => r.id !== item.id));
            setTotal((n) => Math.max(0, n - 1));
          } catch (e: any) {
            Alert.alert('Delete', e?.message || 'Could not delete. Please try again.');
          }
        },
      },
    ]);
  }

  const pad = 16;
  const cols = kind === 'img' ? 3 : kind === 'ppt' ? 2 : 1;
  const colW = (width - pad * 2 - (cols - 1) * 10) / cols;

  const render = ({ item }: { item: any }) => {
    if (kind === 'ppt') return <DeckCard d={item as Draft} width={colW} onDelete={() => askDelete(item, 'presentation')} />;
    if (kind === 'doc') {
      const d = item as SavedDoc;
      const typeName = DOC_TYPES.find((x) => x.id === d.type)?.name || 'Document';
      return (
        <Card style={{ padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }} onPress={() => openWeb(`/ai-document/?doc=${d.id}`, d.title || typeName)}>
          <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: C.soft.blue, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="document-text-outline" size={20} color="#2f6fe7" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <T w="medium" size={14} numberOfLines={1}>
              {d.title || 'Untitled'}
            </T>
            <T size={12} color={C.sub}>
              {[typeName, d.updated ? timeAgo(d.updated) : ''].filter(Boolean).join(' · ')}
            </T>
          </View>
          <Pressable
            hitSlop={10}
            onPress={() => askDelete(d, 'document')}
            style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="trash-outline" size={19} color="#dc2626" />
          </Pressable>
        </Card>
      );
    }
    if (kind === 'chart') {
      const c = item as SavedChart;
      return (
        <Card style={{ padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }} onPress={() => openWeb('/ai-charts/', c.title || 'AI Charts')}>
          <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: C.soft.green, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {c.thumb ? (
              <Image source={{ uri: c.thumb }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            ) : (
              <Ionicons name="bar-chart-outline" size={20} color="#16a34a" />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <T w="medium" size={14} numberOfLines={1}>
              {c.title || 'Chart'}
            </T>
            <T size={12} color={C.sub}>
              {['AI Chart', c.updated ? timeAgo(c.updated) : ''].filter(Boolean).join(' · ')}
            </T>
          </View>
          <Pressable
            hitSlop={10}
            onPress={() => askDelete(c, 'chart')}
            style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="trash-outline" size={19} color="#dc2626" />
          </Pressable>
        </Card>
      );
    }
    if (kind === 'img') {
      const im = item as AiImage;
      return (
        <Pressable
          onPress={() => router.push({ pathname: '/viewer', params: { url: im.url, title: im.prompt?.slice(0, 40) || 'AI image' } })}
          style={{ width: colW, aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: C.ph, marginBottom: 10 }}
        >
          <Image source={{ uri: im.url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} />
        </Pressable>
      );
    }
    const m = item as MediaItem;
    const title = m.label || m.prompt || (kind === 'audio' ? 'Audio' : 'Video');
    return (
      <Card
        style={{ padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}
        onPress={() => router.push({ pathname: '/viewer', params: { url: m.url, title: title.slice(0, 40), kind } })}>
        <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: kind === 'audio' ? C.soft.amber : C.soft.pink, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={kind === 'audio' ? 'musical-notes' : 'play'} size={20} color={kind === 'audio' ? '#d97706' : '#db2777'} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <T w="medium" size={14} numberOfLines={1}>
            {title}
          </T>
          <T size={12} color={C.sub}>
            {[m.kind, m.duration ? `${Math.round(m.duration)}s` : '', m.date ? timeAgo(m.date) : ''].filter(Boolean).join(' · ')}
          </T>
        </View>
        <MediaDownload url={m.url} title={title} />
      </Card>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="My Creations" />
      <View>
        {/* all five kinds visible at once (they wrap), so Audio and Videos are never hidden off the edge */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, paddingHorizontal: pad, paddingVertical: 12 }}>
          {KINDS.map((k) => (
            <Chip key={k.k} label={k.label} on={kind === k.k} onPress={() => setKind(k.k)} />
          ))}
        </View>
      </View>
      <FlatList
        key={kind}
        data={rows}
        keyExtractor={(r, i) => String(r.id || r.key || i)}
        numColumns={cols}
        columnWrapperStyle={cols > 1 ? { gap: 10 } : undefined}
        contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 30 }}
        renderItem={render}
        onRefresh={() => load(0)}
        refreshing={false}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (!loading && rows.length < total && next > 0) load(next);
        }}
        ListEmptyComponent={
          loading ? (
            <Loading />
          ) : err ? (
            <Empty icon="cloud-offline-outline" title="Couldn't load your creations" sub={err} />
          ) : (
            <Empty icon="sparkles-outline" title="Nothing here yet" sub="Things you create with the AI tools appear here." />
          )
        }
        ListFooterComponent={loading && rows.length ? <Loading /> : undefined}
      />
    </View>
  );
}

/** Download button for a generated video / audio: shows progress and says when something goes wrong. */
function MediaDownload({ url, title }: { url: string; title: string }) {
  const [busy, setBusy] = React.useState(false);
  const [pct, setPct] = React.useState(0);
  return (
    <Pressable
      hitSlop={10}
      onPress={async () => {
        if (busy) return;
        setBusy(true);
        setPct(0);
        try {
          await downloadAndShare(url, title, setPct);
        } catch (e: any) {
          Alert.alert('Download', e?.message || 'Download failed. Please try again.');
        } finally {
          setBusy(false);
        }
      }}
      style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
      {busy ? (
        pct > 0 && pct < 1 ? <T w="bold" size={10}>{Math.round(pct * 100)}%</T> : <ActivityIndicator size="small" color={C.orange} />
      ) : (
        <Ionicons name="download-outline" size={20} color={C.text} />
      )}
    </Pressable>
  );
}
