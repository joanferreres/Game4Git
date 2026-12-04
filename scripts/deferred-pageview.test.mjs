#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { transform } from "esbuild";

const source = await readFile(new URL("../src/lib/deferredPageview.ts", import.meta.url), "utf8");
const { code } = await transform(source, { loader: "ts", format: "esm" });
const { sendDeferredPageview } = await import(`data:text/javascript,${encodeURIComponent(code)}`);

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  const page = new EventTarget();
  const sent = [];
  let interact;
  let giveToken;
  let tokenRequests = 0;
  const done = sendDeferredPageview({
    page,
    ready: new Promise((resolve) => (interact = resolve)),
    getToken: () => {
      tokenRequests += 1;
      return new Promise((resolve) => (giveToken = resolve));
    },
    send: async (token, leaving) => {
      sent.push({ token, leaving });
    },
  });
  return {
    page,
    sent,
    done,
    interact: () => interact(),
    giveToken: (token) => giveToken(token),
    tokenRequests: () => tokenRequests,
    leave: () => page.dispatchEvent(new Event("pagehide")),
  };
}

// Leaving before any interaction still records the visit, without loading Turnstile.
{
  const t = setup();
  t.leave();
  await t.done;
  assert.deepEqual(t.sent, [{ token: null, leaving: true }]);
  t.interact();
  await tick();
  assert.equal(t.sent.length, 1, "a late interaction must not send a second pageview");
  assert.equal(t.tokenRequests(), 0, "a left page must not start Turnstile");
}

// Leaving while the token is still pending records the visit once.
{
  const t = setup();
  t.interact();
  await tick();
  t.leave();
  t.giveToken("late");
  await t.done;
  await tick();
  assert.deepEqual(t.sent, [{ token: null, leaving: true }]);
}

// A normal visit sends one verified pageview and ignores the later unload.
{
  const t = setup();
  t.interact();
  await tick();
  t.giveToken("abc");
  await t.done;
  t.leave();
  await tick();
  assert.deepEqual(t.sent, [{ token: "abc", leaving: false }]);
}

// A Turnstile failure still records the visit.
{
  const sent = [];
  await sendDeferredPageview({
    page: new EventTarget(),
    ready: Promise.resolve(),
    getToken: () => Promise.reject(new Error("blocked")),
    send: async (token, leaving) => sent.push({ token, leaving }),
  });
  assert.deepEqual(sent, [{ token: null, leaving: false }]);
}

console.log("Deferred pageview tests passed");
