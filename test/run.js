import { check } from '../public/engine.js';
import { dev, held, hard } from './messages.js';
import { fresh } from './fresh.js';
import { facebook } from './facebook.js';
const show = !process.argv.includes('--quiet');
let failed = false;
for (const [name, set] of [['dev (used for tuning)', dev], ['held out (not used for tuning)', held], ['harder (now tuned)', hard], ['fresh (now tuned)', fresh], ['Facebook (now tuned)', facebook]]) {
  const bad = set.filter((x) => x[0] === 'bad'), ok = set.filter((x) => x[0] === 'ok');
  const missed = bad.filter((x) => check(x[1]).verdict === 'none');
  const alarms = ok.filter((x) => check(x[1]).verdict !== 'none');
  const red = bad.filter((x) => check(x[1]).verdict === 'danger').length;
  console.log(`${name}: caught ${bad.length - missed.length}/${bad.length} scams (${red} as danger), ${alarms.length}/${ok.length} false alarms`);
  if (show) for (const m of [...missed, ...alarms]) { const r = check(m[1]); console.log(`   ${m[0] === 'bad' ? 'MISSED' : 'FALSE ALARM'} [${r.score}: ${r.reasons}] ${m[1].slice(0, 90)}`); }
  if (missed.length || alarms.length) failed = true;
}
process.exitCode = failed ? 1 : 0;
