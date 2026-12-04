// A designstager.com tool page inside the app, with the app's bottom bar always visible.
import React, { useLayoutEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ReportSheet from '../components/ReportSheet';
import { SITE } from '../lib/api';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import SiteWeb from '../components/SiteWeb';
import BottomTabs from '../components/BottomTabs';
import { C } from '../lib/theme';

export default function Web() {
  const { path, title } = useLocalSearchParams<{ path: string; title?: string }>();
  const nav = useNavigation();
  const [land, setLand] = useState(false);
  const [report, setReport] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({
      title: title || '',
      // flag an AI result (offensive, harmful …)
      headerRight: () => (
        <Pressable onPress={() => setReport(true)} hitSlop={10} style={{ paddingHorizontal: 6 }} accessibilityLabel="Report AI content">
          <Ionicons name="flag-outline" size={21} color={C.sub} />
        </Pressable>
      ),
    });
  }, [nav, title]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SiteWeb
        path={path || '/'}
        onEditor={(on) => nav.setOptions({ headerShown: !on })}
        onLeave={() => router.back()}
        onLandscape={setLand}
      />
      {/* sideways slide preview uses the whole screen */}
      {land ? <StatusBar hidden /> : <BottomTabs active="/create" />}
      <ReportSheet open={report} onClose={() => setReport(false)} what={title || 'AI tool'} link={SITE + (path || '/')} />
    </View>
  );
}
