// AI Document — step 3: write the document (same steps as the website), save it, then open it.
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, T } from '../../components/ui';
import { openWeb } from '../../components/Cards';
import { DOC_TYPES } from '../../lib/docTypes';
import { deleteDoc, docFinish, docSection, docStart, getMyDocs, MktImage, saveDoc, SavedDoc, searchDocPhotos } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';
import { withTabs } from '../../components/BottomTabs';

const uid = () => 'b' + Math.random().toString(36).slice(2, 9);
const withIds = (blocks: any[]) => (blocks || []).map((b) => (b && !b.id ? { ...b, id: uid() } : b));
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const TOC_TYPES = ['report', 'ebook', 'business_plan', 'whitepaper', 'research'];
const STEPS = ['Planning the document', 'Writing the content', 'Saving your document'];

function Generate() {
  const p = useLocalSearchParams<{ type: string; mode: string; text: string; dir: string; pages: string; lang: string; tone: string; useAi?: string; tpl?: string; theme?: string; free?: string }>();
  const t = DOC_TYPES.find((x) => x.id === p.type) || DOC_TYPES[0];
  const { me, refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [frac, setFrac] = useState(0.03);
  const [sections, setSections] = useState<{ heading: string; state: 'wait' | 'ok' | 'fail' }[]>([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const running = useRef(true);
  // the website keeps a limited number of saved documents; when it is full, delete one here and carry on
  const [full, setFull] = useState<SavedDoc[] | null>(null);
  const [fullMsg, setFullMsg] = useState('');
  const [fullLoading, setFullLoading] = useState(false);
  const [fullErr, setFullErr] = useState('');
  const [deleting, setDeleting] = useState(0);
  const pending = useRef<any>(null); // a finished document still waiting to be saved
  const started = useRef(false);

  // no going back while the document is being written (credits are already reserved)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => running.current);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run() {
    const mode = p.mode === 'preserve' ? 'preserve' : 'ai';
    const doc: any = {
      v: 1, type: t.id, tpl: p.tpl || t.tpl, theme: p.theme || '', size: 'A4', lang: p.lang || 'English',
      title: '', subtitle: '', kicker: t.name, author: me?.user?.name || 'Your Name', org: '', date: today(),
      cover: { q: '' }, blocks: [],
    };
    let job = '';
    // Standard design + Use AI off: the text is laid out right here, nothing goes to the AI, no credits used
    if (p.free === '1') {
      try {
        setStep(1);
        setFrac(0.4);
        buildWithoutAi(doc, String(p.text || ''), t);
        setStep(2);
        setFrac(0.8);
        await fillPhotos(doc).catch(() => null);
        pending.current = doc;
        await saveAndOpen(doc);
      } catch (e: any) {
        running.current = false;
        if (isFull(e)) return showFull(e);
        setErr(e?.message || 'Something went wrong. Please try again.');
      }
      return;
    }
    try {
      const r = await docStart({
        type: t.id,
        topic: mode === 'ai' ? p.text : '',
        source_text: mode === 'preserve' ? p.text : '',
        mode,
        use_ai: p.useAi !== '0',
        pages: Number(p.pages) || 1,
        language: p.lang,
        tone: p.tone,
        directives: p.dir || '',
        example: t.fixed ? t.example || null : null,
      });
      job = r.job;
      if (r.fixed) {
        doc.title = r.doc?.title || t.name;
        doc.subtitle = r.doc?.subtitle || '';
        doc.blocks = withIds(r.doc?.blocks || []);
        setStep(1);
        setFrac(0.7);
      } else {
        const o = r.outline || {};
        doc.title = o.title || (p.text || '').slice(0, 80);
        doc.subtitle = o.subtitle || '';
        doc.kicker = o.kicker || doc.kicker;
        doc.cover = { q: o.cover_q || '' };
        const secs = o.sections || [];
        setSections(secs.map((s) => ({ heading: s.heading, state: 'wait' })));
        setStep(1);
        setFrac(0.1);
        const results: any[][] = new Array(secs.length);
        let done = 0;
        let failed = 0;
        let next = 0;
        const mark = (i: number, state: 'ok' | 'fail') =>
          setSections((prev) => prev.map((s, k) => (k === i ? { ...s, state } : s)));
        const one = async (i: number, attempt: number): Promise<void> => {
          try {
            const x = await docSection(job, i);
            results[i] = withIds(x.blocks || []);
            done++;
            mark(i, 'ok');
          } catch (e: any) {
            if (attempt < 1 && e?.status !== 404) return one(i, attempt + 1);
            failed++;
            mark(i, 'fail');
          }
          setFrac(0.1 + (0.75 * (done + failed)) / Math.max(1, secs.length));
        };
        const lane = async (): Promise<void> => {
          while (next < secs.length) await one(next++, 0);
        };
        await Promise.all([lane(), lane()]); // two sections at a time, like the website
        if (!done) throw new Error('The AI could not write this document. Your credits were refunded.');
        if ((Number(p.pages) || 0) >= 8 && TOC_TYPES.includes(t.id)) doc.blocks.push({ t: 'toc', id: uid() });
        results.forEach((b) => b && (doc.blocks = doc.blocks.concat(b)));
        if (failed) setNote(`${failed} section${failed > 1 ? 's' : ''} could not be written; you were not charged for ${failed > 1 ? 'them' : 'it'}.`);
      }

      setStep(2);
      setFrac(0.9);
      const fin = await docFinish(job).catch(() => null);
      if (fin?.refund) setNote(`${fin.refund} credits were refunded for the part that could not be written.`);
      // pick real photos for the cover and the photo blocks, like the website does after writing
      await fillPhotos(doc).catch(() => null);
      pending.current = doc;
      await saveAndOpen(doc);
    } catch (e: any) {
      running.current = false;
      if (isFull(e)) return showFull(e);
      if (job) docFinish(job).catch(() => null);
      refresh();
      setErr(e?.message || 'Something went wrong. Your credits were refunded for anything that was not written.');
    }
  }

  /* The AI only describes the photos it wants (cover.q, block q). The website then finds a matching image
     in the marketplace and stores it (cover.pid / cover.url, block src); without this the design's photo
     frames stay empty. Same search and order as the website: free images first for free accounts,
     each photo used once, and simpler words when a phrase finds nothing. */
  async function fillPhotos(doc: any) {
    const used: Record<number, 1> = {};
    const free = !me?.plan || /free/i.test(String(me.plan));
    const cache: Record<string, MktImage[]> = {};
    const words = (s: string) =>
      String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((w) => w.length > 3 && !STOP.has(w));
    async function search(q: string) {
      q = q.trim();
      if (!q) return [];
      if (!cache[q]) cache[q] = (await searchDocPhotos(q).catch(() => ({ items: [] as MktImage[] }))).items || [];
      return cache[q];
    }
    async function find(...hints: string[]): Promise<MktImage | null> {
      const tries: string[] = [];
      hints.filter(Boolean).forEach((h) => tries.push(h));
      hints.forEach((h) => words(h).sort((a, b) => b.length - a.length).forEach((w) => tries.push(w)));
      tries.push('business');
      const seen = new Set<string>();
      for (const q of tries) {
        if (seen.has(q)) continue;
        seen.add(q);
        let items = (await search(q)).filter((it) => it && it.id && it.full);
        if (!items.length) continue;
        if (free) items = items.filter((it) => it.tier === 'free').concat(items.filter((it) => it.tier !== 'free'));
        const pick = items.find((it) => !used[it.id]) || items[0];
        used[pick.id] = 1;
        return pick;
      }
      return null;
    }
    if (!doc.cover?.url && !doc.cover?.pid) {
      const c = await find(doc.cover?.q || '', doc.title || '', doc.kicker || '');
      if (c) doc.cover = { ...(doc.cover || {}), pid: c.id, url: c.full, src: '' };
    }
    let n = 0;
    for (const b of doc.blocks || []) {
      if (n >= 8) break;
      if (!/photo|image/i.test(String(b.t || '')) || b.src) continue;
      const x = await find(b.q || b.query || b.alt || b.caption || '', doc.cover?.q || '', doc.title || '');
      if (x) { b.src = x.full; b.pid = x.id; n++; }
    }
  }

  async function saveAndOpen(doc: any) {
    const saved = await saveDoc(doc);
    pending.current = null;
    running.current = false;
    setFrac(1);
    setStep(3);
    refresh();
    // open the finished document in the designer
    setTimeout(() => {
      router.back();
      openWeb(`/ai-document/?doc=${saved.doc_id}`, doc.title || t.name);
    }, 700);
  }

  function isFull(e: any) {
    const d = e?.data || {};
    return e?.message === 'saved_full' || d.code === 'saved_full' || d.error === 'saved_full';
  }

  async function showFull(e: any) {
    const d = e?.data || {};
    const lim = Number(d.total || d.limit || d.max || 0);
    const used = Number(d.used || 0);
    // the limit covers every saved item (images, presentations, audio, videos and documents), not only documents
    setFullMsg(
      (lim ? `Your saved items are full (${used || lim} of ${lim} used: images, presentations, audio, videos and documents together).` : 'Your saved items are full.') +
        ' Delete a document below and this one will carry on automatically, or free up space in My Creations.'
    );
    setFull([]);
    setFullErr('');
    setFullLoading(true);
    try {
      let all: SavedDoc[] = [];
      let off = 0;
      for (let i = 0; i < 5; i++) {
        const r = await getMyDocs(off);
        all = all.concat(r.docs || []);
        if (!r.next_offset || all.length >= r.total) break;
        off = r.next_offset;
      }
      setFull(all);
      if (!all.length)
        setFullErr('You have no saved documents to delete here. Your space is used by other items: open My Creations, delete something there, then create this document again.');
    } catch (x: any) {
      setFull([]);
      setFullErr(x?.message || 'Your saved documents could not be loaded. Please try again.');
    } finally {
      setFullLoading(false);
    }
  }

  function askDelete(d: SavedDoc) {
    Alert.alert('Delete document?', `"${d.title || 'Untitled'}" will be deleted permanently. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(d.id);
          try {
            await deleteDoc(d.id);
          } catch (e: any) {
            setDeleting(0);
            Alert.alert('Delete', e?.message || 'Could not delete. Please try again.');
            return;
          }
          setDeleting(0);
          // space made: carry on with the new document
          setFull(null);
          setErr('');
          running.current = true;
          if (pending.current) {
            setStep(2);
            saveAndOpen(pending.current).catch((x: any) => {
              running.current = false;
              if (isFull(x)) showFull(x);
              else setErr(x?.message || 'Could not save the document.');
            });
          } else {
            setStep(0);
            setFrac(0.03);
            setSections([]);
            run();
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <T w="bold" size={20}>
        {t.name}
      </T>
      <T size={13} color={C.sub} style={{ marginTop: 2 }}>
        Writing and designing your document. This takes about a minute — please keep the app open.
      </T>

      <View style={{ height: 8, backgroundColor: C.chip, borderRadius: 4, marginTop: 18, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(frac * 100)}%`, height: '100%', backgroundColor: C.orange }} />
      </View>

      <Card style={{ padding: 14, marginTop: 18 }}>
        {STEPS.map((s, i) => {
          const ok = step > i;
          const on = step === i && !err;
          return (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}>
              <Ionicons name={ok ? 'checkmark-circle' : on ? 'ellipse' : 'ellipse-outline'} size={20} color={ok ? C.green : on ? C.orange : C.sub} />
              <T w={on ? 'medium' : 'regular'} size={14} color={ok || on ? C.text : C.sub} style={{ marginLeft: 10 }}>
                {s}
                {i === 1 && sections.length ? `  (${sections.filter((x) => x.state !== 'wait').length} of ${sections.length})` : ''}
              </T>
            </View>
          );
        })}
      </Card>

      {sections.length ? (
        <Card style={{ padding: 14, marginTop: 12 }}>
          {sections.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 5 }}>
              <Ionicons
                name={s.state === 'ok' ? 'checkmark' : s.state === 'fail' ? 'close' : 'time-outline'}
                size={16}
                color={s.state === 'ok' ? C.green : s.state === 'fail' ? '#dc2626' : C.sub}
              />
              <T size={13} color={s.state === 'wait' ? C.sub : C.text} style={{ marginLeft: 8, flex: 1 }} numberOfLines={1}>
                {s.heading}
              </T>
            </View>
          ))}
        </Card>
      ) : null}

      {note ? (
        <T size={13} color={C.sub} style={{ marginTop: 14 }}>
          {note}
        </T>
      ) : null}

      {full ? (
        <Card style={{ padding: 14, marginTop: 18, borderWidth: 1, borderColor: C.orange }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="folder-open-outline" size={20} color={C.orange} />
            <T w="bold" size={15}>Saved items are full</T>
          </View>
          <T size={13} color={C.sub} style={{ marginTop: 6, marginBottom: 8 }}>
            {fullMsg}
          </T>
          {fullLoading ? (
            <ActivityIndicator color={C.orange} style={{ marginVertical: 14 }} />
          ) : !full.length ? (
            <>
              <T size={13} color="#dc2626" style={{ marginVertical: 8 }}>
                {fullErr}
              </T>
              <Button title="Open My Creations" onPress={() => router.replace('/creations')} style={{ marginTop: 4 }} />
            </>
          ) : (
            full.map((d) => (
              <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.line }}>
                <Ionicons name="document-text-outline" size={18} color="#2f6fe7" />
                <View style={{ flex: 1, marginHorizontal: 10 }}>
                  <T w="medium" size={13.5} numberOfLines={1}>{d.title || 'Untitled'}</T>
                  {d.updated ? <T size={11.5} color={C.sub}>{new Date(d.updated < 1e12 ? d.updated * 1000 : d.updated).toLocaleDateString()}</T> : null}
                </View>
                <Pressable
                  hitSlop={8}
                  disabled={!!deleting}
                  onPress={() => askDelete(d)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: '#fde8e8' }}>
                  {deleting === d.id ? <ActivityIndicator size="small" color="#dc2626" /> : <Ionicons name="trash-outline" size={15} color="#dc2626" />}
                  <T w="medium" size={12.5} color="#dc2626">Delete</T>
                </Pressable>
              </View>
            ))
          )}
          <Button title="Cancel" kind="dark" onPress={() => router.back()} style={{ marginTop: 12 }} />
        </Card>
      ) : null}

      {err ? (
        <>
          <T size={14} color="#dc2626" style={{ marginTop: 18 }}>
            {err}
          </T>
          <Button title="Back" kind="dark" onPress={() => router.back()} style={{ marginTop: 14 }} />
        </>
      ) : null}
    </ScrollView>
  );
}

/* Lay out the user's own text without AI.
   Documents that flow (reports, plans …): first line = title; "# Heading" or a short line without a full stop
   followed by text = heading; "-", "*", "•" or "1." lines = lists; everything else = paragraphs.
   One-page designs (flyer, letter, resume …): the design's sample layout is kept and its texts are replaced,
   in order, by the user's lines, so every part of the design is filled. */
function buildWithoutAi(doc: any, raw: string, t: any) {
  const lines = raw.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const nonEmpty = lines.filter(Boolean);
  const bullet = /^([-*•●▪]|\d+[.)])\s+/;
  if (t.fixed && Array.isArray(t.example)) {
    const queue = nonEmpty.slice();
    const take = () => (queue.length ? queue.shift()!.replace(bullet, '') : '');
    const blocks = JSON.parse(JSON.stringify(t.example)).map((b: any) => {
      if (typeof b.text === 'string' && b.text && queue.length) b.text = take();
      if (Array.isArray(b.items) && b.items.every((x: any) => typeof x === 'string') && queue.length) {
        const its: string[] = [];
        while (queue.length && (bullet.test(queue[0]) || its.length === 0) && its.length < b.items.length + 4) its.push(take());
        if (its.length) b.items = its;
      }
      return b;
    });
    // anything left over goes into one more paragraph at the end
    if (queue.length) blocks.push({ t: 'p', text: queue.join(' ') });
    doc.title = nonEmpty[0] || t.name;
    doc.blocks = blocks.map((b: any) => ({ ...b, id: b.id || uid() }));
    return;
  }
  const out: any[] = [];
  let list: { t: string; items: string[] } | null = null;
  let para: string[] = [];
  const flushPara = () => { if (para.length) { out.push({ t: 'p', text: para.join(' ') }); para = []; } };
  const flushList = () => { if (list) { out.push(list); list = null; } };
  let i = 0;
  if (nonEmpty.length > 1 && nonEmpty[0].length <= 120) {
    doc.title = nonEmpty[0].replace(/^#+\s*/, '');
    i = lines.indexOf(nonEmpty[0]) + 1;
  } else doc.title = (nonEmpty[0] || t.name).slice(0, 80);
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l) { flushPara(); flushList(); continue; }
    const h = l.match(/^(#{1,3})\s+(.*)$/);
    if (h) { flushPara(); flushList(); out.push({ t: h[1].length === 1 ? 'h1' : 'h2', text: h[2] }); continue; }
    if (bullet.test(l)) {
      flushPara();
      const kind = /^\d+[.)]/.test(l) ? 'ol' : 'ul';
      if (!list || list.t !== kind) { flushList(); list = { t: kind, items: [] }; }
      list.items.push(l.replace(bullet, ''));
      continue;
    }
    flushList();
    const next = lines[i + 1] || '';
    if (l.length <= 60 && !/[.!?:,;]$/.test(l) && next && !para.length) { out.push({ t: 'h1', text: l }); continue; }
    para.push(l);
  }
  flushPara();
  flushList();
  doc.blocks = (out.length ? out : [{ t: 'p', text: raw.trim() }]).map((b) => ({ ...b, id: uid() }));
}

const STOP = new Set(['with', 'from', 'that', 'this', 'your', 'about', 'flyer', 'report', 'document', 'weekend', 'their', 'into', 'over', 'more', 'most', 'some', 'what', 'when', 'where', 'which', 'will', 'have', 'been', 'were', 'they', 'them', 'than', 'then', 'also', 'only', 'each', 'very']);

export default withTabs(Generate, '/create');
