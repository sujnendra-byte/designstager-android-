// AI Document — step 2: describe the document, then create it.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { takePick } from '../../lib/pickStore';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Chip, T } from '../../components/ui';
import { DOC_TYPES } from '../../lib/docTypes';
import { AI_PAID_MSG, docCost } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C, F, R } from '../../lib/theme';
import { DOC_SAMPLES } from '../../lib/docSamples';
import { pickDocumentFile } from '../../lib/readFile';
import PdfReader from '../../components/PdfReader';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { withTabs } from '../../components/BottomTabs';

const LANGS = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Malayalam', 'Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Arabic', 'Japanese', 'Chinese'];
const TONES = ['Professional', 'Friendly', 'Persuasive', 'Academic', 'Simple and clear', 'Formal', 'Inspiring'];
const MAX_PAGES = 20;

function NewDoc() {
  const { type, prompt } = useLocalSearchParams<{ type: string; prompt?: string }>();
  const t = useMemo(() => DOC_TYPES.find((x) => x.id === type) || DOC_TYPES[0], [type]);
  const nav = useNavigation();
  const { me } = useAuth();

  const [mode, setMode] = useState<'ai' | 'preserve'>(t.ai ? 'ai' : 'preserve');
  const [text, setText] = useState(prompt ? String(prompt).slice(0, 3000) : '');
  const [dir, setDir] = useState('');
  const [pages, setPages] = useState(t.fixed ? 1 : Math.max(2, t.pages));
  const [lang, setLang] = useState('English');
  const [tone, setTone] = useState('Professional');
  const [cost, setCost] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const aiLocked = !!me?.use_ai_free;   // free plans: Use My Text places the words without AI (as on the website)
  const [useAi, setUseAi] = useState(!aiLocked);
  const [reading, setReading] = useState(false);
  const [pdf, setPdf] = useState<string | null>(null);
  // design (template) and colour theme, chosen from the website's own galleries
  const [design, setDesign] = useState<{ id: string; name: string; pro: boolean }>({ id: '', name: 'Recommended design', pro: false });
  const [theme, setTheme] = useState<{ id: string; name: string }>({ id: '', name: 'Design colours' });
  useFocusEffect(
    useCallback(() => {
      const p = takePick();
      if (!p) return;
      if (p.kind === 'design') setDesign({ id: p.id, name: p.name, pro: p.pro });
      else setTheme({ id: p.id, name: p.name });
    }, [])
  );
  // Free: your own text, Use AI off and a free design. Nothing goes to the AI, so no credits are used.
  const noAi = mode === 'preserve' && !(useAi && !aiLocked);
  const freeDoc = noAi && !design.pro;
  // free plans can't use "Write with AI" (the website answers ai_paid), so say so before anything starts
  const aiBlocked = aiLocked && mode === 'ai';
  // free plans start on "Use my text" (Write with AI is locked for them); once, so they can still tap the locked card
  const freeStart = useRef(false);
  useEffect(() => {
    if (aiLocked && !freeStart.current) {
      freeStart.current = true;
      setMode('preserve');
    }
  }, [aiLocked]);
  const max = mode === 'ai' ? 3000 : 60000;
  const sample = DOC_SAMPLES[t.id];

  function flash(m: string) {
    setNote(m);
    setTimeout(() => setNote(''), 4000);
  }
  async function upload() {
    setErr('');
    try {
      const f = await pickDocumentFile();
      if (!f) return;
      if (f.pdfBase64) {
        setReading(true);
        setPdf(f.pdfBase64);
        return;
      }
      putText(f.text || '', f.name);
    } catch (e: any) {
      setErr(e?.message || 'This file could not be read.');
    }
  }
  function putText(v: string, name: string) {
    const clean = v.replace(/\r/g, '').trim();
    if (!clean) return setErr('No text was found in this file.');
    if (mode === 'ai') setMode('preserve');
    setText(clean.slice(0, 60000));
    flash(clean.length > 60000 ? `Added the first 60,000 characters of ${name}.` : `Text from ${name} added.`);
  }
  function useSample() {
    if (!sample) return;
    setText(mode === 'preserve' ? sample.text : sample.prompt);
    flash(`Sample ${t.name.toLowerCase()} added. Change it to your own words.`);
  }
  async function sampleFormat() {
    if (!sample) return;
    try {
      const name = `DesignStager-${t.name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}-Sample.txt`;
      const f = new File(Paths.cache, name);
      f.write(sample.text);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(f.uri, { mimeType: 'text/plain', dialogTitle: name });
    } catch {
      setErr('The sample file could not be saved.');
    }
  }
  function toggleAi() {
    if (aiLocked) return flash('Use AI is part of the paid plans. On your plan, your text is laid out by its headings, lists and line breaks.');
    const v = !useAi;
    setUseAi(v);
    flash(v ? 'Use AI is on: AI arranges your words into the design.' : 'Use AI is off: your text is placed exactly as you typed it.');
  }

  useLayoutEffect(() => {
    nav.setOptions({ title: t.name });
  }, [nav, t]);

  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      docCost(pages, mode)
        .then((r) => live && setCost(r.cost))
        .catch(() => live && setCost(null));
    }, 250);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [pages, mode]);

  const credits = me?.credits ?? 0;
  const short = cost != null && credits < cost;

  function create() {
    setErr('');
    const v = text.trim();
    if (mode === 'ai' && v.length < 3) return setErr('Please describe what your document is about.');
    if (mode === 'preserve' && v.length < 40) return setErr('Paste the text you want laid out (at least a few sentences).');
    if (aiBlocked) return setErr(AI_PAID_MSG);
    if (short && !freeDoc) return setErr(`You need ${cost} credits for this document. You have ${credits}.`);
    router.replace({
      pathname: '/doc/generate',
      params: {
        type: t.id, mode, text: v, dir: dir.trim(), pages: String(pages), lang, tone,
        useAi: mode === 'preserve' && useAi && !aiLocked ? '1' : mode === 'ai' ? '1' : '0',
        tpl: design.id, theme: theme.id, free: freeDoc ? '1' : '0',
      },
    });
  }

  const box = { backgroundColor: C.input, borderWidth: 1, borderColor: C.line, borderRadius: R.sm, padding: 12, fontFamily: F.regular, fontSize: 14.5, color: C.text, textAlignVertical: 'top' as const };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {t.ai ? (
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            {(
              [
                ['ai', 'Write with AI', 'AI writes it for you', 'sparkles-outline'],
                ['preserve', 'Use my text', 'AI only lays it out', 'create-outline'],
              ] as const
            ).map(([k, title, sub, icon]) => {
              const on = mode === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    setMode(k);
                    setErr(k === 'ai' && aiLocked ? AI_PAID_MSG : '');
                  }}
                  style={{ flex: 1, padding: 12, borderRadius: R.md, borderWidth: 1.5, borderColor: on ? C.orange : C.line, backgroundColor: on ? C.soft.orange : C.card }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Ionicons name={icon} size={20} color={on ? C.orange : C.sub} />
                    {k === 'ai' && aiLocked ? <Ionicons name="lock-closed" size={14} color={C.sub} /> : null}
                  </View>
                  <T w="medium" size={14} style={{ marginTop: 6 }}>
                    {title}
                  </T>
                  <T size={11.5} color={C.sub}>
                    {sub}
                  </T>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Card style={{ padding: 12, marginBottom: 16, flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="information-circle-outline" size={20} color={C.sub} />
            <T size={12.5} color={C.sub} style={{ flex: 1, marginLeft: 8 }}>
              Paste your details below and AI lays them out as a {t.name.toLowerCase()}.
            </T>
          </Card>
        )}

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
          <PickRow icon="color-palette-outline" label="Design" value={design.name} pro={design.pro}
            onPress={() => router.push({ pathname: '/doc/pick', params: { kind: 'design', type: t.id } })} />
          <PickRow icon="brush-outline" label="Colours" value={theme.name}
            onPress={() => router.push({ pathname: '/doc/pick', params: { kind: 'theme', type: t.id } })} />
        </View>

        <T w="medium" size={13} color={C.sub} style={{ marginBottom: 6 }}>
          {mode === 'ai' ? 'What is your document about?' : useAi && !aiLocked ? 'Paste your text (we keep your words)' : 'Paste your text (no AI — placed exactly as you type it)'}
        </T>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={max}
          placeholder={mode === 'ai' ? `E.g. ${example(t.id)}` : 'Paste the text of your document here, or upload a file…'}
          placeholderTextColor={C.sub}
          style={[box, { minHeight: 130 }]}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, alignItems: 'center' }}>
          <Tool icon="attach" label={reading ? 'Reading file…' : 'Upload PDF, Word or text'} onPress={reading ? undefined : upload} busy={reading} />
          {sample ? <Tool icon="document-text-outline" label="Use Sample" onPress={useSample} /> : null}
          {mode === 'preserve' && sample ? <Tool icon="download-outline" label="Sample format" onPress={sampleFormat} /> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          {mode === 'preserve' ? (
            <Pressable onPress={toggleAi} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <Switch
                value={useAi && !aiLocked}
                onValueChange={toggleAi}
                trackColor={{ false: '#b9c0cf', true: '#2563eb' }}
                thumbColor={useAi && !aiLocked ? '#fff' : '#f4f5f9'}
              />
              <T w="bold" size={13.5}>Use AI</T>
              {aiLocked ? <Ionicons name="lock-closed" size={13} color={C.sub} /> : null}
            </Pressable>
          ) : (
            <View style={{ flex: 1 }} />
          )}
          <T size={11.5} color={C.sub}>
            {text.length.toLocaleString()} / {max.toLocaleString()}
          </T>
        </View>
        {note ? (
          <T size={12.5} color={C.green || C.sub} style={{ marginTop: 6 }}>
            {note}
          </T>
        ) : null}
        {pdf ? (
          <PdfReader
            base64={pdf}
            onDone={(r) => {
              setPdf(null);
              setReading(false);
              if (r.ok) putText(r.text || '', 'the PDF');
              else setErr(r.error || 'This PDF could not be read.');
            }}
          />
        ) : null}

        <T w="medium" size={13} color={C.sub} style={{ marginTop: 10, marginBottom: 6 }}>
          Specific directions (optional)
        </T>
        <TextInput
          value={dir}
          onChangeText={setDir}
          multiline
          placeholder="E.g. Add a pricing table · Include a 12-month timeline"
          placeholderTextColor={C.sub}
          style={[box, { minHeight: 70 }]}
        />

        {!t.fixed && mode === 'ai' ? (
          <>
            <T w="medium" size={13} color={C.sub} style={{ marginTop: 16, marginBottom: 6 }}>
              Pages
            </T>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Step icon="remove" onPress={() => setPages((p) => Math.max(2, p - 1))} />
              <T w="bold" size={18} style={{ width: 60, textAlign: 'center' }}>
                {pages}
              </T>
              <Step icon="add" onPress={() => setPages((p) => Math.min(MAX_PAGES, p + 1))} />
            </View>
          </>
        ) : null}

        <T w="medium" size={13} color={C.sub} style={{ marginTop: 16, marginBottom: 8 }}>
          Language
        </T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {LANGS.map((l) => (
            <Chip key={l} label={l} on={lang === l} onPress={() => setLang(l)} />
          ))}
        </ScrollView>

        {mode === 'ai' ? (
          <>
            <T w="medium" size={13} color={C.sub} style={{ marginTop: 16, marginBottom: 8 }}>
              Tone
            </T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {TONES.map((l) => (
                <Chip key={l} label={l} on={tone === l} onPress={() => setTone(l)} />
              ))}
            </ScrollView>
          </>
        ) : null}

        <Card style={{ padding: 14, marginTop: 20, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="star" size={18} color={C.gold} />
          <T size={13.5} style={{ flex: 1, marginLeft: 8 }}>
            {aiBlocked ? 'Paid plans only' : freeDoc ? 'Free · no AI used' : cost != null ? `${cost} credits` : 'Checking cost…'}
            <T size={12.5} color={C.sub}>{`   ·   you have ${credits}`}</T>
          </T>
        </Card>

        {err ? (
          <T size={13} color="#dc2626" style={{ marginTop: 12 }}>
            {err}
          </T>
        ) : null}

        <Button title="Create document" icon="sparkles" onPress={create} style={{ marginTop: 16 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PickRow({ icon, label, value, pro, onPress }: { icon: any; label: string; value: string; pro?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flex: 1, padding: 12, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.soft.blue : C.card })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name={icon} size={16} color={C.orange} />
        <T size={11.5} color={C.sub} style={{ flex: 1 }}>{label}</T>
        <T w="medium" size={11.5} color={C.orange}>Change</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <T w="bold" size={13.5} numberOfLines={1} style={{ flexShrink: 1 }}>{value}</T>
        {pro ? <T w="bold" size={9.5} color="#fff" style={{ backgroundColor: C.orange, paddingHorizontal: 5, borderRadius: 4, overflow: 'hidden' }}>PRO</T> : null}
      </View>
    </Pressable>
  );
}

function Step({ icon, onPress }: { icon: 'add' | 'remove'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color={C.text} />
    </Pressable>
  );
}

function example(id: string) {
  const ex: Record<string, string> = {
    resume: 'Product designer, 6 years in fintech, Bengaluru',
    cover_letter: 'Applying for a marketing manager role at an EV startup',
    business_plan: 'An online bakery in Bengaluru with delivery and catering',
    proposal: 'Website redesign proposal for a dental clinic chain',
    invoice: 'Invoice for 3 logo designs for Acme Pvt Ltd',
  };
  return ex[id] || 'A business plan for an online bakery in Bengaluru with delivery and catering';
}

function Tool({ icon, label, onPress, busy }: { icon: any; label: string; onPress?: () => void; busy?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: C.line,
        backgroundColor: pressed ? C.soft.blue : C.card,
      })}>
      {busy ? <ActivityIndicator size="small" color={C.orange} /> : <Ionicons name={icon} size={16} color={C.text} />}
      <T w="medium" size={12.5}>{label}</T>
    </Pressable>
  );
}

export default withTabs(NewDoc, '/create');
