import assert from 'node:assert/strict';
import fs from 'node:fs';

const worker = fs.readFileSync(new URL('../src/worker.ts', import.meta.url), 'utf8');
const dashboard = fs.readFileSync(new URL('../src/pages/AdminStats.tsx', import.meta.url), 'utf8');

assert.match(worker, /timeline\.results/);
assert.match(worker, /previous:/);
assert.match(worker, /changes:/);
assert.match(worker, /strftime\('\%Y-\%m-\%d'/);

// Task 5: worker contracts (filters, heatmap, verification, hourly)
assert.match(worker, /includeUnverified/);
assert.match(worker, /verified\s*=\s*1|AND verified = 1|verified = \?/);
assert.match(worker, /heatmap/);
assert.match(worker, /verification/);
assert.match(worker, /strftime\('\%Y-\%m-\%dT\%H|\%Y-\%m-%dT\%H|hour/);

// Dashboard UI contracts: the page holds the shell, one component per tab.
const tab = (name) => fs.readFileSync(new URL(`../src/components/admin/stats/${name}.tsx`, import.meta.url), 'utf8');
assert.match(dashboard, /includeUnverified|verifiedOnly/);
assert.match(dashboard, /adminStats\.exportCsv/);
for (const value of ['summary', 'sources', 'gitoryx', 'audience']) {
  assert.match(dashboard, new RegExp(`TabsTrigger value="${value}"`));
}
assert.match(tab('SummaryTab'), /DualTimelineChart/);
assert.match(tab('AudienceTab'), /WeeklyHeatmap/);
assert.match(tab('SourcesTab'), /traffic/);
assert.match(tab('GitoryxTab'), /clicksAvailable/);

console.log('Admin stats data contract passed');
