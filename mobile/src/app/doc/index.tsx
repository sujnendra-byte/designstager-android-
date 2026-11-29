// AI Document — step 1: choose what to create.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { T } from '../../components/ui';
import { DOC_TYPES, DocType } from '../../lib/docTypes';
import { C, F, R, shadow } from '../../lib/theme';
import { withTabs } from '../../components/BottomTabs';

type IconName = keyof typeof Ionicons.glyphMap;
const GROUP: Record<string, { icon: IconName; soft: keyof typeof C.soft; tint: string }> = {
  'Business & Corporate': { icon: 'briefcase-outline', soft: 'blue', tint: '#2f6fe7' },
  'Education & Learning': { icon: 'school-outline', soft: 'green', tint: '#16a34a' },
  Career: { icon: 'person-outline', soft: 'purple', tint: '#8b5cf6' },
  'Letters & Memos': { icon: 'mail-outline', soft: 'amber', tint: '#d97706' },
  'Meetings & Planning': { icon: 'calendar-outline', soft: 'orange', tint: '#e7552f' },
  Finance: { icon: 'cash-outline', soft: 'green', tint: '#0f9d58' },
  'Marketing & Advertising': { icon: 'megaphone-outline', soft: 'pink', tint: '#db2777' },
  'Events & Print': { icon: 'color-palette-outline', soft: 'pink', tint: '#c026d3' },
};
const ICON: Record<string, IconName> = {
  resume: 'id-card-outline', cover_letter: 'document-text-outline', invoice: 'receipt-outline', calendar: 'calendar-number-outline',
  planner: 'calendar-outline', certificate: 'ribbon-outline', business_card: 'card-outline', invitation: 'gift-outline',
  menu: 'restaurant-outline', tickets: 'ticket-outline', poster: 'image-outline', flyer: 'newspaper-outline', brochure: 'book-outline',
  social_post: 'logo-instagram', infographic: 'stats-chart-outline', agenda: 'list-outline', minutes: 'create-outline', todo: 'checkbox-outline',
  memo: 'chatbox-ellipses-outline', email_draft: 'at-outline', press: 'megaphone-outline', fax: 'print-outline', expense: 'wallet-outline',
  quote: 'pricetag-outline', business_plan: 'trending-up-outline', proposal: 'hand-right-outline', case_study: 'search-outline',
  company_profile: 'business-outline', project_timeline: 'git-commit-outline',
};

function DocTypes() {
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term ? DOC_TYPES.filter((t) => t.name.toLowerCase().includes(term) || t.group.toLowerCase().includes(term)) : DOC_TYPES;
    const out: { name: string; items: DocType[] }[] = [];
    for (const t of list) {
      let g = out.find((x) => x.name === t.group);
      if (!g) out.push((g = { name: t.group, items: [] }));
      g.items.push(t);
    }
    return out;
  }, [q]);

  const pad = 16;
  const colW = (width - pad * 2 - 10) / 2;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ padding: pad, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <T w="bold" size={21}>
        What do you want to create?
      </T>
      <T size={13} color={C.sub} style={{ marginTop: 2, marginBottom: 14 }}>
        Pick a document type. AI writes it, then you can design and download it as Word.
      </T>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, height: 46, marginBottom: 6 }}>
        <Ionicons name="search" size={18} color={C.sub} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search document types"
          placeholderTextColor={C.sub}
          style={{ flex: 1, marginLeft: 8, fontFamily: F.regular, fontSize: 14.5, color: C.text }}
        />
      </View>

      {groups.map((g) => {
        const gs = GROUP[g.name] || GROUP['Business & Corporate'];
        return (
          <View key={g.name} style={{ marginTop: 16 }}>
            <T w="bold" size={15.5} style={{ marginBottom: 10 }}>
              {g.name}
            </T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {g.items.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => router.push({ pathname: '/doc/new', params: { type: t.id } })}
                  style={({ pressed }) => [
                    { width: colW, backgroundColor: C.card, borderRadius: R.md, padding: 12, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.8 : 1 },
                    shadow,
                  ]}
                >
                  <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: C.soft[gs.soft], alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={ICON[t.id] || gs.icon} size={19} color={gs.tint} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <T w="medium" size={13} numberOfLines={2}>
                      {t.name}
                    </T>
                    <T size={11} color={C.sub}>
                      {t.fixed ? '1 page' : `${t.pages}+ pages`}
                    </T>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

export default withTabs(DocTypes, '/create');
