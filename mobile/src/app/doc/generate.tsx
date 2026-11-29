// AI Document — step 3: write the document (same steps as the website), save it, then open it.
import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, T } from '../../components/ui';
import { openWeb } from '../../components/Cards';
import { DOC_TYPES } from '../../lib/docTypes';
import { docFinish, docSection, docStart, saveDoc } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';
import { withTabs } from '../../components/BottomTabs';

const uid = () => 'b' + Math.random().toString(36).slice(2, 9);
const withIds = (blocks: any[]) => (blocks || []).map((b) => (b && !b.id ? { ...b, id: uid() } : b));
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const TOC_TYPES = ['report', 'ebook', 'business_plan', 'whitepaper', 'research'];
const STEPS = ['Planning the document', 'Writing the content', 'Saving your document'];

function Generate() {
  const p = useLocalSearchParams<{ type: string; mode: string; text: string; dir: string; pages: string; lang: string; tone: string; useAi?: string }>();
  const t = DOC_TYPES.find((x) => x.id === p.type) || DOC_TYPES[0];
  const { me, refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [frac, setFrac] = useState(0.03);
  const [sections, setSections] = useState<{ heading: string; state: 'wait' | 'ok' | 'fail' }[]>([]);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const running = useRef(true);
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
      v: 1, type: t.id, tpl: t.tpl, theme: '', size: 'A4', lang: p.lang || 'English',
      title: '', subtitle: '', kicker: t.name, author: me?.user?.name || 'Your Name', org: '', date: today(),
      cover: { q: '' }, blocks: [],
    };
    let job = '';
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
      const saved = await saveDoc(doc);
      running.current = false;
      setFrac(1);
      setStep(3);
      refresh();
      // open the finished document in the designer
      setTimeout(() => {
        router.back();
        openWeb(`/ai-document/?doc=${saved.doc_id}`, doc.title || t.name);
      }, 700);
    } catch (e: any) {
      running.current = false;
      if (job) docFinish(job).catch(() => null);
      refresh();
      setErr(e?.message || 'Something went wrong. Your credits were refunded for anything that was not written.');
    }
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

export default withTabs(Generate, '/create');
