// A designstager.com tool page inside the app, with the app's bottom bar always visible.
import React, { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import SiteWeb from '../components/SiteWeb';
import BottomTabs from '../components/BottomTabs';
import { C } from '../lib/theme';

export default function Web() {
  const { path, title } = useLocalSearchParams<{ path: string; title?: string }>();
  const nav = useNavigation();

  useLayoutEffect(() => {
    nav.setOptions({ title: title || '' });
  }, [nav, title]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <SiteWeb
        path={path || '/'}
        onEditor={(on) => nav.setOptions({ headerShown: !on })}
        onLeave={() => router.back()}
      />
      <BottomTabs active="/create" />
    </View>
  );
}
