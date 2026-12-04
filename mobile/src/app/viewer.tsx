import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import ReportSheet from '../components/ReportSheet';
import { T } from '../components/ui';
import { downloadAndShare } from '../lib/download';

const WebView = RNWebView as unknown as React.ComponentType<any>;
const esc = (u: string) => String(u || '').replace(/"/g, '&quot;');
// a plain full-screen player for videos and audio (inside the app)
const playerHtml = (url: string, kind: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000;display:flex;align-items:center;justify-content:center}
video{width:100%;max-height:100%}audio{width:92%}</style></head><body>
${kind === 'video' ? `<video src="${esc(url)}" controls autoplay playsinline></video>` : `<audio src="${esc(url)}" controls autoplay></audio>`}
</body></html>`;

/** Full-screen image, video or audio with Save / Share. */
export default function Viewer() {
  const { url, title, kind } = useLocalSearchParams<{ url: string; title?: string; kind?: string }>();
  const media = kind === 'video' || kind === 'audio';
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      {media ? (
        <WebView
          source={{ html: playerHtml(url, kind as string), baseUrl: 'https://designstager.com' }}
          originWhitelist={['*']}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo
          style={{ flex: 1, backgroundColor: '#000', marginTop: insets.top + 56 }}
        />
      ) : (
        <Image source={{ uri: url }} style={{ flex: 1 }} contentFit="contain" />
      )}
      <View style={{ position: 'absolute', top: insets.top + 6, left: 10, right: 10, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ padding: 8 }}>
          <Ionicons name="close" size={26} color="#fff" />
        </Pressable>
        <T w="medium" size={14} color="#fff" numberOfLines={1} style={{ flex: 1, marginLeft: 6 }}>
          {title}
        </T>
        <Pressable hitSlop={10} style={{ padding: 8 }} onPress={() => setReport(true)} accessibilityLabel="Report AI content">
          <Ionicons name="flag-outline" size={22} color="#fff" />
        </Pressable>
        <Pressable
          hitSlop={10}
          style={{ padding: 8 }}
          onPress={async () => {
            setBusy(true);
            try {
              await downloadAndShare(url, title || (media ? `designstager-${kind}` : 'designstager-image'));
            } catch (e: any) {
              Alert.alert('Download', e?.message || 'Download failed. Please try again.');
            }
            setBusy(false);
          }}
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="share-outline" size={24} color="#fff" />}
        </Pressable>
      </View>
      <ReportSheet open={report} onClose={() => setReport(false)} what={title || (media ? kind : 'AI image')} link={url} />
    </View>
  );
}
