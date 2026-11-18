import { test } from "node:test";
import assert from "node:assert/strict";
import { redactKeys } from "../src/brain.ts";

test("roll call error text never carries a key", () => {
  // Built at run time so secret scanners (gitleaks) don't mistake this fake for a real key.
  const fake = ["sk", "or", "v1", "0123456789abcdef".repeat(2)].join("-");
  const out = redactKeys(`Invalid key ${fake}; header Bearer abc.def`);
  assert.doesNotMatch(out, /0123456789abcdef/);
  assert.doesNotMatch(out, /abc\.def/);
  assert.match(redactKeys("No endpoints found matching your data policy"), /data policy/);
});
