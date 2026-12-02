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

// 2) Run the app's page code at the true start of every page (Android "document start script").
// The library only injects it from onPageStarted (often too early and lost) with a fallback at
// onPageFinished, which on picture-heavy pages (Marketplace Elements) comes many seconds late.
let k = fs.readFileSync(f, 'utf8');
if (!k.includes('addDocumentStartJavaScript')) {
  k = k.replace(
    '        view.injectedJSBeforeContentLoaded = value\n',
    '        view.injectedJSBeforeContentLoaded = value\n' +
    '        try {\n' +
    '            docStartHandlers.remove(view)?.remove()\n' +
    '            if (!value.isNullOrEmpty() && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {\n' +
    '                docStartHandlers[view] = androidx.webkit.WebViewCompat.addDocumentStartJavaScript(view, value, setOf("*"))\n' +
    '            }\n' +
    '        } catch (e: Exception) { }\n'
  );
  k = k.replace(/(class RNCWebViewManagerImpl[^{]*\{)/, '$1\n    private val docStartHandlers = java.util.WeakHashMap<android.webkit.WebView, androidx.webkit.ScriptHandler>()\n');
  if (!k.includes('docStartHandlers = java.util.WeakHashMap')) throw new Error('webview patch: class not found');
  if (!k.includes('addDocumentStartJavaScript')) throw new Error('webview patch: setter not found');
  fs.writeFileSync(f, k);
  console.log('patched webview document-start script');
}
