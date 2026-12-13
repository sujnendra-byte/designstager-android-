// Report AI content: lets a user flag offensive or harmful AI results (Google Play policy for AI apps).
// The report goes to the website (ds-app/v1/report), is kept in WP admin and e-mailed to the site owner.
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { T } from './ui';
import { api } from '../lib/api';
import { C, F, R } from '../lib/theme';

const REASONS: [string, string][] = [
  ['offensive', 'Offensive or hateful'],
  ['sexual', 'Sexual content'],
  ['violence', 'Violence or harm'],
  ['false', 'False or misleading'],
  ['personal', 'Personal or private information'],
  ['copyright', 'Copyright'],
  ['other', 'Something else'],
];

export default function ReportSheet({ open, onClose, what, link }: { open: boolean; onClose: () => void; what?: string; link?: string }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');

  function close() {
    onClose();
    setTimeout(() => { setReason(''); setNote(''); setDone(false); setErr(''); }, 300);
  }
  async function send() {
    if (!reason) return setErr('Please choose a reason.');
    setBusy(true);
    setErr('');
    try {
      await api('ds-app/v1/report', { body: { reason, note: note.trim(), what: what || 'AI content', link: link || '' } });
      setDone(true);
    } catch (e: any) {
      setErr(e?.message || 'The report could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  // keep the sheet's buttons above the phone's navigation bar (Android draws apps edge to edge)
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <Pressable style={{ flex: 1 }} onPress={close} />
        <View style={{ backgroundColor: C.card, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '85%', paddingBottom: insets.bottom + 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Ionicons name="flag-outline" size={20} color={C.orange} />
            <T w="bold" size={16} style={{ flex: 1, marginLeft: 8 }}>Report AI content</T>
            <Pressable onPress={close} hitSlop={10}><Ionicons name="close" size={22} color={C.sub} /></Pressable>
          </View>
          {done ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={48} color="#16a34a" />
              <T w="bold" size={16} style={{ marginTop: 10 }}>Thank you</T>
              <T size={13.5} color={C.sub} style={{ textAlign: 'center', marginTop: 6 }}>
                Your report was sent. Our team reviews every report and removes content that breaks our rules.
              </T>
              <Pressable onPress={close} style={{ marginTop: 18, paddingVertical: 12, paddingHorizontal: 28, borderRadius: R.md, backgroundColor: C.orange }}>
                <T w="bold" color="#fff">Done</T>
              </Pressable>
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
              <T size={13} color={C.sub} style={{ marginBottom: 10 }}>
                Tell us what is wrong with this AI result{what ? ` (${what})` : ''}.
              </T>
              {REASONS.map(([k, label]) => {
                const on = reason === k;
                return (
                  <Pressable key={k} onPress={() => setReason(k)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? C.orange : C.sub} />
                    <T size={14} style={{ marginLeft: 10 }}>{label}</T>
                  </Pressable>
                );
              })}
              <TextInput
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={2000}
                placeholder="Anything else we should know? (optional)"
                placeholderTextColor={C.sub}
                style={{ marginTop: 14, minHeight: 80, borderWidth: 1, borderColor: C.line, borderRadius: R.sm, padding: 12, fontFamily: F.regular, fontSize: 14, color: C.text, backgroundColor: C.input, textAlignVertical: 'top' }}
              />
              {err ? <T size={13} color="#dc2626" style={{ marginTop: 8 }}>{err}</T> : null}
              <Pressable onPress={busy ? undefined : send} style={({ pressed }) => ({ marginTop: 14, height: 50, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#c2410c' : C.orange })}>
                {busy ? <ActivityIndicator color="#fff" /> : <T w="bold" size={15} color="#fff">Send report</T>}
              </Pressable>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
