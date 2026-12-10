import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { contributionsUrl, parseContributions } from "../lib/contributions.mjs";

// Real response of contributionsUrl("vvazquezcolina", 2026), saved on 2026-12-10.
const html = gunzipSync(readFileSync(new URL("./fixtures/contributions-2026.html.gz", import.meta.url))).toString("utf8");

test("reads the yearly total from the heading", () => {
  assert.deepEqual(parseContributions(html, 2026), { year: 2026, total: 8980 });
});

test("falls back to adding up the daily tooltips", () => {
  const withoutHeading = html.replace(/<h2[^>]*js-contribution-activity-description[\s\S]*?<\/h2>/, "");
  assert.notEqual(withoutHeading, html);
  assert.deepEqual(parseContributions(withoutHeading, 2026), { year: 2026, total: 8980 });
});

test("throws when the page has no count", () => {
  assert.throws(() => parseContributions("<html><body>Rate limited</body></html>", 2026), /No contribution count/);
});

test("builds the calendar URL for a full year", () => {
  assert.equal(
    contributionsUrl("vvazquezcolina", 2026),
    "https://github.com/users/vvazquezcolina/contributions?from=2026-01-01&to=2026-12-31",
  );
});
