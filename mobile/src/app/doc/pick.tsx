// Choose a document design or colour theme from the website's own gallery (same previews as the website).
import React, { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import SiteWeb from '../../components/SiteWeb';
import BottomTabs from '../../components/BottomTabs';
import { setPick } from '../../lib/pickStore';

export default function PickScreen() {
  const { kind, type } = useLocalSearchParams<{ kind: string; type: string }>();
  const nav = useNavigation();
  const k = kind === 'theme' ? 'theme' : 'design';
  useLayoutEffect(() => {
    nav.setOptions({ title: k === 'theme' ? 'Choose colours' : 'Choose a design' });
  }, [nav, k]);
  return (
    <View style={{ flex: 1 }}>
      <SiteWeb
        path={`/ai-document/?ds_pick=${k}&ds_type=${encodeURIComponent(type || 'report')}`}
        onPick={(p) => {
          setPick({ kind: k, id: p.id, name: p.name, pro: !!p.pro });
          router.back();
        }}
        onLeave={() => router.back()}
      />
      <BottomTabs active="/create" />
    </View>
  );
}
