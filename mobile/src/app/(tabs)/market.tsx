import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, TextInput, useWindowDimensions, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/Header';
import { MarketCard } from '../../components/Cards';
import { Chip, Empty, Loading, T } from '../../components/ui';
import { getMarket, getMarketCats, MarketCat, MarketItem } from '../../lib/api';
import AudioRow from '../../components/AudioRow';
import SiteWeb from '../../components/SiteWeb';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useFocusEffect } from 'expo-router';

type Seg = 'visual' | 'elements' | 'audio';
const SEGS: { k: Seg; label: string }[] = [
  { k: 'visual', label: 'Visual' },
  { k: 'elements', label: 'Elements' },
  { k: 'audio', label: 'Audio' },
];
import { C, F, R } from '../../lib/theme';

export default function Market() {
  const { width } = useWindowDimensions();
  const [seg, setSeg] = useState<Seg>('visual');
  const [elOpened, setElOpened] = useState(false);   // load the Elements page the first time it is opened
  const [cats, setCats] = useState<MarketCat[]>([]);
  const [root, setRoot] = useState(0);
  const [main, setMain] = useState('');       // top-level category slug ('' = everything)
  const [sub, setSub] = useState('');         // sub-category slug
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<MarketItem[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const reqId = useRef(0);

  useEffect(() => {
    getMarketCats()
      .then((r) => {
        setCats(r.categories);
        setRoot(r.root);
      })
      .catch(() => null);
  }, []);

  const mains = useMemo(() => cats.filter((c) => c.parent === root && root !== 0), [cats, root]);
  const audioCat = useMemo(() => cats.find((c) => c.parent === 0 && c.slug === 'audio'), [cats]);
  const mainCat = seg === 'audio' ? audioCat : mains.find((c) => c.slug === main);
  const subs = useMemo(() => (mainCat ? cats.filter((c) => c.parent === mainCat.id) : []), [cats, mainCat]);

  const load = useCallback(
    async (p: number) => {
      const id = ++reqId.current;
      setLoading(true);
      setErr('');
      try {
        const r = await getMarket({ page: p, search: query, category: sub || (seg === 'audio' ? 'audio' : main) });
        if (id !== reqId.current) return;
        setItems((prev) => (p === 1 ? r.items : [...prev, ...r.items]));
        setPage(r.page);
        setPages(r.pages);
      } catch (e: any) {
        if (id === reqId.current) setErr(e.message);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    },
    [query, main, sub, seg]
  );

  useEffect(() => {
    if (seg !== 'elements') load(1);
  }, [load, seg]);

  /* ---- audio player (one track at a time) ---- */
  const player = useAudioPlayer(null);
  const st = useAudioPlayerStatus(player);
  const [nowId, setNowId] = useState<number | null>(null);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => null);
  }, []);
  function toggle(it: MarketItem) {
    if (!it.audio) return;
    if (nowId === it.id) {
      if (st.playing) player.pause();
      else {
        if (st.duration && st.currentTime >= st.duration - 0.3) player.seekTo(0);
        player.play();
      }
      return;
    }
    player.replace({ uri: it.audio });
    setNowId(it.id);
    player.play();
  }
  function stop() {
    try {
      player.pause();
    } catch {}
  }
  // stop the music when leaving the Audio tab or the Marketplace
  useEffect(() => {
    if (seg !== 'audio') stop();
  }, [seg]);
  useFocusEffect(
    useCallback(() => () => stop(), [])
  );

  function pick(k: Seg) {
    setSeg(k);
    setSub('');
    setItems([]);
    if (k === 'elements') setElOpened(true);
  }

  const pad = 16;
  const col = (width - pad * 2 - 12) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Marketplace" />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 12 }}>
        {SEGS.map((x) => {
          const on = seg === x.k;
          return (
            <Pressable
              key={x.k}
              onPress={() => pick(x.k)}
              style={{ flex: 1, height: 40, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.orange : C.line, backgroundColor: on ? C.orange : C.card }}>
              <T w="medium" size={13.5} color={on ? '#fff' : C.text}>{x.label}</T>
            </Pressable>
          );
        })}
      </View>
      {elOpened ? (
        <View style={{ flex: 1, display: seg === 'elements' ? 'flex' : 'none' }}>
          <SiteWeb path="/marketplace/?type=elements" active={seg === 'elements'} />
        </View>
      ) : null}
      {seg === 'elements' ? null : (
      <FlatList
        key={seg}
        data={items}
        keyExtractor={(i) => String(i.id)}
        numColumns={seg === 'audio' ? 1 : 2}
        columnWrapperStyle={seg === 'audio' ? undefined : { justifyContent: 'space-between' }}
        contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 30 }}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (!loading && page < pages) load(page + 1);
        }}
        ListHeaderComponent={
          <View style={{ paddingTop: 14, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, height: 46 }}>
              <Ionicons name="search" size={18} color={C.sub} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={() => setQuery(search.trim())}
                returnKeyType="search"
                placeholder={seg === 'audio' ? 'Search music and sounds' : 'Search designs'}
                placeholderTextColor="#a0a5bd"
                style={{ flex: 1, marginLeft: 8, fontFamily: F.regular, fontSize: 14.5, color: C.text }}
              />
              {search ? (
                <Pressable
                  onPress={() => {
                    setSearch('');
                    setQuery('');
                  }}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={18} color={C.sub} />
                </Pressable>
              ) : null}
            </View>

            {seg === 'visual' ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                <Chip label="All" on={!main} onPress={() => { setMain(''); setSub(''); }} />
                {mains.map((c) => (
                  <Chip key={c.id} label={c.name} on={main === c.slug} onPress={() => { setMain(c.slug); setSub(''); }} />
                ))}
              </ScrollView>
            ) : null}

            {subs.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                <Chip label={seg === 'audio' ? 'All' : 'All types'} on={!sub} onPress={() => setSub('')} />
                {subs.map((c) => (
                  <Chip key={c.id} label={c.name} on={sub === c.slug} onPress={() => setSub(c.slug)} />
                ))}
              </ScrollView>
            ) : null}

            <View style={{ height: 8 }} />
          </View>
        }
        renderItem={({ item }) =>
          seg === 'audio' ? (
            <AudioRow
              item={item}
              active={nowId === item.id}
              playing={nowId === item.id && st.playing}
              loading={nowId === item.id && !st.isLoaded}
              time={nowId === item.id ? st.currentTime : 0}
              duration={nowId === item.id ? st.duration : 0}
              onToggle={() => toggle(item)}
              onSeek={(f) => st.duration && player.seekTo(f * st.duration)}
            />
          ) : (
            <MarketCard item={item} width={col} />
          )
        }
        extraData={[nowId, st.playing, st.currentTime, st.isLoaded]}
        ListEmptyComponent={
          loading ? <Loading /> : err ? <Empty icon="cloud-offline-outline" title="Couldn't load the marketplace" sub={err} /> : <Empty icon="search-outline" title="Nothing found" sub="Try another search or category." />
        }
        ListFooterComponent={loading && items.length ? <Loading /> : undefined}
      />
      )}
    </View>
  );
}
