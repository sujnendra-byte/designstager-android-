// Copies the shared page scripts (also used by the website plugin) into the app as strings.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '../../server/designstager-app-api/assets/ai-charts-simple.js');
const out = path.join(__dirname, '../src/lib/aiChartsSimple.ts');
if (fs.existsSync(src)) {
  fs.writeFileSync(out, '// Generated from server/designstager-app-api/assets/ai-charts-simple.js by scripts/sync-shared.js. Do not edit here.\nexport const AI_CHARTS_SIMPLE = ' + JSON.stringify(fs.readFileSync(src, 'utf8')) + ';\n');
}
