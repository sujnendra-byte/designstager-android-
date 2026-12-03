// The app's bottom bar (Home · Create · Market · Creations · Account), also shown on screens that open
// on top of the tabs (tool pages, documents, item page), so it is never hidden.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Home', icon: 'home-outline' },
  { href: '/create', label: 'Create', icon: 'sparkles-outline' },
  { href: '/market', label: 'Market', icon: 'bag-handle-outline' },
  { href: '/creations', label: 'Creations', icon: 'folder-outline' },
  { href: '/account', label: 'Account', icon: 'person-circle-outline' },
];

export function goTab(href: string) {
  // Switch the tab first (navigating to the tabs closes the pages opened on top of them), then make sure
  // nothing is left on top. Closing first and switching afterwards sometimes landed on Home.
  router.navigate(href as any);
  setTimeout(() => {
    if (router.canDismiss()) router.dismissAll();
    setTimeout(() => router.navigate(href as any), 30);
  }, 30);
}

export default function BottomTabs({ active }: { active?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: C.card,
        borderTopWidth: 1,
        borderTopColor: C.line,
        paddingTop: 6,
        paddingBottom: Math.max(insets.bottom, 6),
      }}>
      {TABS.map((t) => {
        const on = active === t.href;
        const color = on ? C.orange : '#8a90aa';
        return (
          <Pressable key={t.href} onPress={() => goTab(t.href)} style={{ flex: 1, alignItems: 'center', paddingVertical: 2 }} hitSlop={4}>
            <Ionicons name={on ? (t.icon.replace('-outline', '') as IconName) : t.icon} size={23} color={color} />
            <Text style={{ fontFamily: F.medium, fontSize: 11, color, marginTop: 2 }}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Wraps a screen so the bottom bar shows under it. */
export function withTabs<P extends object>(Screen: React.ComponentType<P>, active?: string) {
  return function WithTabs(props: P) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flex: 1 }}>
          <Screen {...props} />
        </View>
        <BottomTabs active={active} />
      </View>
    );
  };
}
