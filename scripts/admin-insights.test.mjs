#!/usr/bin/env node

import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

async function load(path) {
  const out = await build({
    entryPoints: [fileURLToPath(new URL(path, import.meta.url))],
    bundle: true,
    format: "esm",
    write: false,
  });
  return import(`data:text/javascript,${encodeURIComponent(out.outputFiles[0].text)}`);
}

const { classifyReferrer } = await load("../src/lib/referrerChannels.ts");
const { formatBucket } = await load("../src/lib/formatBucket.ts");
const { parseClick } = await load("../src/lib/analyticsClicks.ts");
const { aggregateSources, aggregateGitoryx } = await load("../src/analytics-server/aggregate.ts");

// Referrers
for (const [input, source, channel] of [
  ["google.com", "Google", "search"],
  ["google.co.in", "Google", "search"],
  ["cn.bing.com", "Bing", "search"],
  ["safe.duckduckgo.com", "DuckDuckGo", "search"],
  ["search.brave.com", "Brave", "search"],
  ["in.search.yahoo.com", "Yahoo", "search"],
  ["gemini.google.com", "Gemini", "ai"],
  ["chatgpt.com", "ChatGPT", "ai"],
  ["m.facebook.com", "Facebook", "social"],
  ["t.co", "X", "social"],
  ["direct", "direct", "direct"],
  ["game4git.com", "direct", "direct"],
  [null, "direct", "direct"],
  ["moodle.insjoaquimmir.cat", "moodle.insjoaquimmir.cat", "other"],
  ["notgoogle.example.com", "notgoogle.example.com", "other"],
]) {
  assert.deepEqual(classifyReferrer(input), { source, channel }, String(input));
}

// Dates
const hour = formatBucket("2026-11-29T14:00:00Z", "es", "Europe/Madrid");
assert.match(hour, /29 nov/);
assert.match(hour, /15:00/);
assert.doesNotMatch(hour, /T|Z/);
// A day bucket is a calendar date: it must not shift with the time zone.
assert.match(formatBucket("2026-11-29", "es", "America/Los_Angeles"), /dom.*29 nov/);
assert.equal(formatBucket("garbage", "es"), "garbage");

// Click validation
assert.deepEqual(parseClick({ target: "pro", path: "/es/gitoryx/" }), { target: "pro", path: "/es/gitoryx/" });
for (const bad of [
  null,
  {},
  { target: "other", path: "/gitoryx/" },
  { target: "pro", path: "/valgrind/" },
  { target: "pro", path: "gitoryx" },
  { target: "pro", path: `/gitoryx/${"a".repeat(300)}` },
]) {
  assert.equal(parseClick(bad), null, JSON.stringify(bad));
}

// Sources: one row per session
const session = (visitor_id, referrer, path, views) => ({ visitor_id, referrer, path, views });
const sources = aggregateSources(
  [
    session("a", "google.com", "/", 3),
    session("a", "google.com", "/", 1),
    session("b", "google.es", "/gitoryx/", 1),
    session("c", "direct", "/", 1),
  ],
  [session("z", "google.com", "/", 1)],
);
assert.deepEqual(sources.sources[0], {
  source: "Google", channel: "search", visitors: 2, views: 5, share: 83.3, previousVisitors: 1, topLanding: "/",
});
assert.deepEqual(sources.channels, [
  { channel: "search", visitors: 2, views: 5 },
  { channel: "direct", visitors: 1, views: 1 },
]);

// Gitoryx
const gitoryx = aggregateGitoryx(
  [
    { visitor_id: "a", path: "/gitoryx/", views: 2 },
    { visitor_id: "b", path: "/es/gitoryx/?x=1", views: 1 },
    { visitor_id: "c", path: "/gitoryx/", views: 1 },
    { visitor_id: "d", path: "/fr/gitoryx/", views: 1 },
  ],
  [
    { visitor_id: "a", target: "download" },
    { visitor_id: "a", target: "download" },
    { visitor_id: "a", target: "pro" },
    { visitor_id: "outsider", target: "pro" },
  ],
  [{ visitor_id: "a", referrer: "google.com" }, { visitor_id: "outsider", referrer: "direct" }],
);
assert.equal(gitoryx.visitors, 4);
assert.equal(gitoryx.views, 5);
assert.deepEqual(gitoryx.languages.find((l) => l.language === "es"), { language: "es", visitors: 1, views: 1 });
assert.deepEqual(gitoryx.clicks, [
  { target: "download", clicks: 2, people: 1 },
  { target: "pro", clicks: 2, people: 2 },
  { target: "tutorials", clicks: 0, people: 0 },
]);
// Only visitors of the Gitoryx pages count towards conversion.
assert.equal(gitoryx.conversion, 25);
assert.deepEqual(gitoryx.clickSources, [
  { source: "Google", people: 1 },
  { source: "direct", people: 1 },
]);

console.log("Admin insights tests passed");
