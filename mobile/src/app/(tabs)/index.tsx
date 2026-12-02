import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, TextInput, useWindowDimensions, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Header from '../../components/Header';
import { DeckCard, MarketCard, openWeb, timeAgo, ToolCard } from '../../components/Cards';
import { Card, T } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { Draft, getMarket, getMyDocs, getMyPpts, MarketItem, SavedDoc } from '../../lib/api';
import { TOOLS } from '../../lib/tools';
import { C, F, R } from '../../lib/theme';

// The big "What do you want to create?" box: pick a kind, type an idea, start.
type Kind = { k: string; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string };
const KINDS: Kind[] = [
  { k: 'ppt', label: 'Presentation', icon: 'easel-outline', hint: 'A 10-slide pitch deck for an eco-friendly coffee brand' },
  { k: 'doc', label: 'Document', icon: 'document-text-outline', hint: 'A quarterly business report for an online furniture store' },
  { k: 'img', label: 'Image', icon: 'image-outline', hint: 'A cosy reading corner with warm morning light' },
  { k: 'video', label: 'Video', icon: 'videocam-outline', hint: 'Slow cinematic pan across a modern home office' },
  { k: 'music', label: 'Music', icon: 'musical-notes-outline', hint: 'Upbeat pop with electric guitar for a product launch' },
];
function startCreating(k: string, idea: string) {
  const q = idea.trim() ? `ds_prompt=${encodeURIComponent(idea.trim())}` : '';
  const amp = (base: string) => (q ? base + (base.includes('?') ? '&' : '?') + q : base);
  if (k === 'doc') router.push({ pathname: '/doc/new', params: idea.trim() ? { type: 'report', prompt: idea.trim() } : { type: 'report' } });
  else if (k === 'img') openWeb(amp('/ai-studio/'), 'AI Images');
  else if (k === 'video') openWeb(amp('/ai-video/'), 'AI Video');
  else if (k === 'music') openWeb(amp('/ai-studio/ai-audio/?ds_tab=music'), 'Generate Music');
  else openWeb(amp('/ai-presentation/?ds_mode=deck'), 'AI Presentation');
}
const POPULAR = ['ppt', 'doc', 'images', 'video'];

export default function Home() {
  const { me, refresh } = useAuth();
  const { width } = useWindowDimensions();
  const [decks, setDecks] = useState<Draft[]>([]);
  const [docs, setDocs] = useState<SavedDoc[]>([]);
  const [kind, setKind] = useState('ppt');
  const [idea, setIdea] = useState('');
  const [fresh, setFresh] = useState<MarketItem[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    await Promise.all([
      refresh(),
      getMyPpts(0).then((r) => setDecks(r.drafts.slice(0, 6))).catch(() => null),
      getMyDocs(0).then((r: any) => setDocs((r.docs || []).slice(0, 6))).catch(() => null),
      getMarket({ category: 'powerpoint-templates' }).then((r) => setFresh(r.items.slice(0, 8))).catch(() => null),
    ]);
    setBusy(false);
  }, [refresh]);

  useEffect(() => {
    load();
  }, [load]);

  const pad = 18;
  const half = (width - pad * 2 - 12) / 2;
  const first = (me?.user?.name || '').split('@')[0].split(/[ ._]/)[0].replace(/^./, (c) => c.toUpperCase());

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="DesignStager" />
      <ScrollView contentContainerStyle={{ padding: pad, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
        {/* ---- hero: what do you want to create? ---- */}
        <View style={{ backgroundColor: C.navy, borderRadius: 22, padding: 18, marginBottom: 22 }}>
          <T w="bold" size={22} color="#fff">
            {first ? `Hi ${first} 👋` : 'Welcome 👋'}
          </T>
          <T size={13.5} color="#b9c0d6" style={{ marginTop: 2, marginBottom: 14 }}>
            What do you want to create today?
          </T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginBottom: 12 }}>
            {KINDS.map((x) => {
              const on = kind === x.k;
              return (
                <Pressable
                  key={x.k}
                  onPress={() => setKind(x.k)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: on ? C.orange : 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: on ? C.orange : 'rgba(255,255,255,0.16)' }}>
                  <Ionicons name={x.icon} size={15} color="#fff" />
                  <T w="medium" size={12.5} color="#fff">{x.label}</T>
                </Pressable>
              );
            })}
          </ScrollView>
          <TextInput
            value={idea}
            onChangeText={setIdea}
            multiline
            placeholder={`e.g. ${KINDS.find((x) => x.k === kind)?.hint}`}
            placeholderTextColor="#8d94ad"
            style={{ minHeight: 84, maxHeight: 140, backgroundColor: '#fff', borderRadius: R.md, padding: 12, fontFamily: F.regular, fontSize: 14.5, color: '#141a30', textAlignVertical: 'top' }}
          />
          <Pressable
            onPress={() => startCreating(kind, idea)}
            style={({ pressed }) => ({ marginTop: 12, height: 50, borderRadius: R.md, backgroundColor: pressed ? '#c2410c' : C.orange, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 })}>
            <Ionicons name="sparkles" size={18} color="#fff" />
            <T w="bold" size={15} color="#fff">Start creating</T>
          </Pressable>
        </View>

        {/* ---- the four most used tools ---- */}
        <Row title="Popular tools" more="All tools" onMore={() => router.push('/create')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {TOOLS.filter((t) => POPULAR.includes(t.id)).map((t) => (
            <ToolCard key={t.id} tool={t} width={half} />
          ))}
        </View>

        {/* ---- continue where you left off ---- */}
        {decks.length || docs.length ? (
          <>
            <Row title="Continue your work" onMore={() => router.push('/creations')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pad }} contentContainerStyle={{ paddingHorizontal: pad, gap: 12 }}>
              {decks.map((d) => (
                <DeckCard key={'p' + d.id} d={d} width={220} />
              ))}
              {docs.map((d) => (
                <Card key={'d' + d.id} style={{ width: 220, marginBottom: 14, padding: 14, justifyContent: 'space-between' }} onPress={() => openWeb(`/ai-document/?doc=${d.id}`, d.title || 'Document')}>
                  <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.soft.blue, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="document-text-outline" size={22} color="#2f6fe7" />
                  </View>
                  <View style={{ marginTop: 14 }}>
                    <T w="medium" size={14} numberOfLines={2}>{d.title || 'Document'}</T>
                    <T size={12} color={C.sub}>{[d.pages ? `${d.pages} pages` : '', d.updated ? timeAgo(new Date(d.updated * 1000).toISOString()) : ''].filter(Boolean).join(' · ')}</T>
                  </View>
                </Card>
              ))}
            </ScrollView>
          </>
        ) : null}

        {fresh.length ? (
          <>
            <Row title="New slide templates" onMore={() => router.push('/market')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -pad }} contentContainerStyle={{ paddingHorizontal: pad, gap: 12 }}>
              {fresh.map((m) => (
                <MarketCard key={m.id} item={m} width={190} />
              ))}
            </ScrollView>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Row({ title, onMore, more = 'See all' }: { title: string; onMore?: () => void; more?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 12 }}>
      <T w="bold" size={16.5} style={{ flex: 1 }}>
        {title}
      </T>
      {onMore ? (
        <Pressable onPress={onMore} hitSlop={8}>
          <T w="medium" size={13} color={C.orange}>
            {more}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}
