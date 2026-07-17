import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("renders the GrantPilot dashboard shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /GrantPilot AI/);
  assert.match(html, /Policy &amp; Grant Navigator/);
  assert.match(html, /Tìm đúng chính sách/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("ships valid UTF-8 demo data", async () => {
  const [policies, profiles, watch] = await Promise.all([
    readFile(new URL("../public/data/policies.json", import.meta.url), "utf8"),
    readFile(new URL("../public/data/sample_profiles.json", import.meta.url), "utf8"),
    readFile(new URL("../public/data/policy_watch.json", import.meta.url), "utf8"),
  ]);

  const policyData = JSON.parse(policies);
  const profileData = JSON.parse(profiles);
  const watchData = JSON.parse(watch);

  assert.equal(policyData.length, 6);
  assert.equal(profileData.length, 2);
  assert.equal(watchData.length, 3);
  assert.match(policyData[0].title, /Hỗ trợ/);
  assert.equal(new Set(policyData.map((item) => item.id)).size, policyData.length);
});
