#!/usr/bin/env node
// Runs the Vitest suite once per time zone (plan §A7 "test:tz"); fails on any non-zero exit.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const ZONES = ['Europe/Bucharest', 'America/New_York', 'Pacific/Kiritimati', 'America/Santiago'];
const require = createRequire(import.meta.url);
const vitestPkgPath = require.resolve('vitest/package.json');
const vitestBin = join(dirname(vitestPkgPath), require(vitestPkgPath).bin.vitest);

const results = [];
for (const tz of ZONES) {
  const env = { ...process.env, TZ: tz };
  // Make sure the zone is really in effect (an unknown TZ silently falls back to UTC).
  const probe = spawnSync(process.execPath, ['-e', 'process.stdout.write(Intl.DateTimeFormat().resolvedOptions().timeZone)'], { env, encoding: 'utf8' });
  if (probe.status !== 0 || probe.stdout !== tz) {
    console.error(`test:tz: time zone ${tz} is not available (resolved to ${JSON.stringify(probe.stdout)})`);
    process.exit(1);
  }
  console.log(`\n=== TZ=${tz} ===`);
  const run = spawnSync(process.execPath, [vitestBin, 'run'], { env, stdio: 'inherit' });
  results.push([tz, run.status]);
  if (run.status !== 0) {
    console.error(`test:tz: FAILED under TZ=${tz} (exit ${run.status ?? run.signal})`);
    process.exit(1);
  }
}
console.log(`\ntest:tz: PASSED (${results.map(([tz]) => tz).join(', ')})`);
