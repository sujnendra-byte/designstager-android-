// Reads the text out of a PDF with pdf.js (the same reader designstager.com uses), in an invisible page.
import React from 'react';
import { View } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';

const WebView = RNWebView as unknown as React.ComponentType<any>;

const html = (b64: string) => `<!doctype html><html><body><script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script><script>
(function(){
  function post(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    var raw = atob('${b64}'), buf = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    pdfjsLib.getDocument({ data: buf }).promise.then(function(pdf){
      var jobs = [];
      for (var p = 1; p <= Math.min(pdf.numPages, 60); p++) jobs.push(pdf.getPage(p).then(function(pg){ return pg.getTextContent(); }).then(function(tc){
        return tc.items.map(function(it){ return it.str + (it.hasEOL ? '\\n' : ' '); }).join('');
      }));
      return Promise.all(jobs);
    }).then(function(pp){ post({ ok: true, text: pp.join('\\n\\n') }); })
      .catch(function(e){ post({ ok: false, error: 'This PDF could not be read.' }); });
  } catch (e) { post({ ok: false, error: 'This PDF could not be read.' }); }
})();
</script></body></html>`;

export default function PdfReader({ base64, onDone }: { base64: string; onDone: (r: { ok: boolean; text?: string; error?: string }) => void }) {
  return (
    <View style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }} pointerEvents="none">
      <WebView
        source={{ html: html(base64), baseUrl: 'https://designstager.com' }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={(e: any) => {
          try {
            onDone(JSON.parse(e.nativeEvent.data));
          } catch {
            onDone({ ok: false, error: 'This PDF could not be read.' });
          }
        }}
        onError={() => onDone({ ok: false, error: 'This PDF could not be read. Check your internet connection.' })}
      />
    </View>
  );
}
