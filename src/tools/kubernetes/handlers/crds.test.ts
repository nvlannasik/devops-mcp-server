import { test } from "node:test";
import assert from "node:assert/strict";
import { compactCustomResources } from "./crds.js";

test("compact CR rows carry the Ready condition and cap its message", () => {
  const rows = compactCustomResources([
    {
      metadata: { name: "devops-ai-agent", namespace: "devops-tools", creationTimestamp: "2026-07-10T10:00:00Z" },
      status: {
        conditions: [
          { type: "Released", status: "True", message: "ok" },
          { type: "Ready", status: "False", message: "M".repeat(300) },
        ],
      },
    },
    { metadata: { name: "bare" } }, // no status at all
  ]);
  assert.equal(rows[0].ready, "False");
  assert.equal(rows[0].message!.length, 200);
  assert.deepEqual(rows[1], { name: "bare", namespace: undefined, ready: undefined, message: undefined, age: undefined });
});

test("compact CR rows say since when Ready is what it is, and mark a suspended Flux object", () => {
  const [stalled, paused, plain] = compactCustomResources([
    {
      metadata: { name: "checkout-gateway", namespace: "flux-app" },
      status: { conditions: [{ type: "Ready", status: "False", message: "Failed to install after 4 attempt(s)", lastTransitionTime: "2026-11-09T17:09:18Z" }] },
    },
    { metadata: { name: "loadgen", namespace: "flux-app" }, spec: { suspend: true }, status: { conditions: [{ type: "Ready", status: "True" }] } },
    { metadata: { name: "x" }, spec: { suspend: false } },
  ]);
  assert.equal(stalled!.since, "2026-11-09T17:09:18Z");
  assert.equal(paused!.suspended, true);
  assert.equal("since" in paused!, false, "no transition time, no field");
  assert.equal("suspended" in plain!, false, "suspend: false is not worth a field");
});
