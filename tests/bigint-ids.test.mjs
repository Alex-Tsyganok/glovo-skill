import assert from "node:assert/strict";
import { GlovoClient, parseJsonExact, basketProduct } from "../src/glovo/api.mjs";

// Two real-shaped Glovo product ids that plain JSON.parse rounds onto the same Number.
const AVOCADO = "4611686018553294123";
const ORANGE = "4611686018553294124";
assert.equal(Number(AVOCADO), Number(ORANGE), "fixture must collide under plain JSON.parse");

const body = `{"results":[{"id":${AVOCADO},"externalId":"122429","price":53.0},` +
  `{"id":${ORANGE},"externalId":"122511","price":11.95}],` +
  `"safe":9007199254740991,"neg":-4611686018553294123,"float":1.2345678901234567,` +
  `"exp":1.5e300,"text":"order ${AVOCADO} note","escaped":"a\\"${ORANGE}\\"b","ts":1795444185798}`;

const parsed = parseJsonExact(body);
assert.equal(parsed.results[0].id, AVOCADO);
assert.equal(parsed.results[1].id, ORANGE);
assert.notEqual(parsed.results[0].id, parsed.results[1].id);
assert.equal(parsed.results[0].price, 53);
assert.equal(parsed.safe, 9007199254740991, "safe integers stay numbers");
assert.equal(parsed.neg, "-4611686018553294123");
assert.equal(parsed.float, 1.2345678901234567, "decimals are not touched");
assert.equal(parsed.exp, 1.5e300);
assert.equal(parsed.text, `order ${AVOCADO} note`, "digits inside strings are not touched");
assert.equal(parsed.escaped, `a"${ORANGE}"b`);
assert.equal(parsed.ts, 1795444185798);
assert.deepEqual(parseJsonExact("[]"), []);

// call() keeps exact ids end to end, and basket payloads carry them unchanged.
const client = new GlovoClient("/tmp/unused", { session: null });
const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response(body, { status: 200, headers: { "Content-Type": "application/json" } });
try {
  const res = await client.call("/v3/stores/1/addresses/2/search?query=x");
  assert.equal(res.results[1].id, ORANGE);
  const product = basketProduct({ productId: res.results[1].id, externalId: "122511", storeProductId: "122511" });
  assert.equal(product.ids.id, ORANGE);

  globalThis.fetch = async () => new Response("", { status: 200 });
  assert.equal(await client.call("/empty"), null);
} finally {
  globalThis.fetch = realFetch;
}

console.log("bigint id tests passed");
