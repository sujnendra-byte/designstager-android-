// Android's page viewer forces any text under 8px up to 8px ("minimum logical font size").
// The site draws slide previews and the editor canvas small and scales them, so that rule made
// slide text overlap. react-native-webview only exposes minimumFontSize; set the logical one too.
const fs = require('fs');
const f = require.resolve('react-native-webview/package.json').replace('package.json',
  'android/src/main/java/com/reactnativecommunity/webview/RNCWebViewManagerImpl.kt');
let s = fs.readFileSync(f, 'utf8');
if (!s.includes('minimumLogicalFontSize')) {
  s = s.replace('view.settings.minimumFontSize = value', 'view.settings.minimumFontSize = value\n        view.settings.minimumLogicalFontSize = value');
  fs.writeFileSync(f, s);
  console.log('patched webview minimumLogicalFontSize');
}
