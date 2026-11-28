// AI Document — step 2: describe the document, then create it.
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Chip, T } from '../../components/ui';
import { DOC_TYPES } from '../../lib/docTypes';
import { docCost } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C, F, R } from '../../lib/theme';

const LANGS = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Malayalam', 'Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Arabic', 'Japanese', 'Chinese'];
const TONES = ['Professional', 'Friendly', 'Persuasive', 'Academic', 'Simple and clear', 'Formal', 'Inspiring'];
const MAX_PAGES = 20;

export default function NewDoc() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const t = useMemo(() => DOC_TYPES.find((x) => x.id === type) || DOC_TYPES[0], [type]);
  const nav = useNavigation();
  const { me } = useAuth();

  const [mode, setMode] = useState<'ai' | 'preserve'>(t.ai ? 'ai' : 'preserve');
  const [text, setText] = useState('');
  const [dir, setDir] = useState('');
  const [pages, setPages] = useState(t.fixed ? 1 : Math.max(2, t.pages));
  const [lang, setLang] = useState('English');
  const [tone, setTone] = useState('Professional');
  const [cost, setCost] = useState<number | null>(null);
  const [err, setErr] = useState('');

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
    if (short) return setErr(`You need ${cost} credits for this document. You have ${credits}.`);
    router.replace({
      pathname: '/doc/generate',
      params: { type: t.id, mode, text: v, dir: dir.trim(), pages: String(pages), lang, tone },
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
                  onPress={() => setMode(k)}
                  style={{ flex: 1, padding: 12, borderRadius: R.md, borderWidth: 1.5, borderColor: on ? C.orange : C.line, backgroundColor: on ? C.soft.orange : C.card }}
                >
                  <Ionicons name={icon} size={20} color={on ? C.orange : C.sub} />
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

        <T w="medium" size={13} color={C.sub} style={{ marginBottom: 6 }}>
          {mode === 'ai' ? 'What is your document about?' : 'Paste your text'}
        </T>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={mode === 'ai' ? 3000 : 60000}
          placeholder={mode === 'ai' ? `E.g. ${example(t.id)}` : 'Paste or type the text to lay out…'}
          placeholderTextColor={C.sub}
          style={[box, { minHeight: 130 }]}
        />
        <T size={11.5} color={C.sub} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
          {text.length} / {mode === 'ai' ? '3,000' : '60,000'}
        </T>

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
            {cost != null ? `${cost} credits` : 'Checking cost…'}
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
