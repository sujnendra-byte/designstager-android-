// Copies the shared page scripts (also used by the website plugin) into the app as strings.
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '../../server/designstager-app-api/assets/');
const out = path.join(__dirname, '../src/lib/');
const files = [
  ['ai-charts-simple.js', 'aiChartsSimple.ts', 'AI_CHARTS_SIMPLE'],
  ['ds-doc-standard.js', 'docStandard.ts', 'DOC_STANDARD'],
];
for (const [src, dst, name] of files) {
  if (!fs.existsSync(A + src)) continue;
  fs.writeFileSync(out + dst, `// Generated from server/designstager-app-api/assets/${src} by scripts/sync-shared.js. Do not edit here.\nexport const ${name} = ` + JSON.stringify(fs.readFileSync(A + src, 'utf8')) + ';\n');
}
