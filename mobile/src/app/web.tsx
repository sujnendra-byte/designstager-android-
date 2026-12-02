// A designstager.com tool page inside the app, with the app's bottom bar always visible.
import React, { useLayoutEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import SiteWeb from '../components/SiteWeb';
import BottomTabs from '../components/BottomTabs';
import { C } from '../lib/theme';

export default function Web() {
  const { path, title } = useLocalSearchParams<{ path: string; title?: string }>();
  const nav = useNavigation();
  const [land, setLand] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({ title: title || '' });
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
    </View>
  );
}
