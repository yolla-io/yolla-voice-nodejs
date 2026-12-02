import { describe, expect, it } from "vitest";
import { ValidationError, YollaVoice } from "../src/index.js";
import { apiError, jsonResponse, type MockReply, mockFetch } from "./helpers/mock-fetch.js";

function make(...replies: MockReply[]) {
  const m = mockFetch(...replies);
  const client = new YollaVoice({
    apiKey: "yk_test_secret",
    fetch: m.fetch,
  });
  return { client, calls: m.calls };
}

describe("balance and pricing", () => {
  it("balance.get reads /v1/balance", async () => {
    const body = { available: { amount: "1.00", currency: "USD" } };
    const { client, calls } = make(jsonResponse(200, body));
    expect(await client.balance.get()).toEqual(body);
    expect(calls[0]?.url).toBe("https://platform.yolla.io/api/v1/balance");
  });

  it("getNumberPrice puts the number in the path", async () => {
    const { client, calls } = make(jsonResponse(200, {}));
    await client.pricing.getNumberPrice("4915112345678");
    expect(calls[0]?.url).toBe("https://platform.yolla.io/api/v1/pricing/numbers/4915112345678");
  });

  it("getNumberPrice encodes the path segment", async () => {
    const { client, calls } = make(jsonResponse(200, {}));
    await client.pricing.getNumberPrice("49/151");
    expect(calls[0]?.url).toBe("https://platform.yolla.io/api/v1/pricing/numbers/49%2F151");
  });

  it("maps 422 invalid_number to ValidationError", async () => {
    const { client } = make(apiError(422, "invalid_number", "bad", "r1"));
    await expect(client.pricing.getNumberPrice("x")).rejects.toBeInstanceOf(ValidationError);
  });

  const version = "rv_01J9ZK3V6H2M8Q4R5S6T7V8W9X";
  const priceList = {
    version,
    currency: "USD",
    items: [
      {
        prefix: "4915",
        description: "Germany Mobile",
        perMinute: "0.0450",
        firstIncrementSec: 60,
        nextIncrementSec: 60,
      },
    ],
  };
  const notModified = () => new Response(null, { status: 304, headers: { etag: `"${version}"` } });
  const headerOf = (init: RequestInit | undefined, name: string) =>
    new Headers(init?.headers).get(name);

  it("getPriceList reads /v1/pricing without If-None-Match", async () => {
    const { client, calls } = make(jsonResponse(200, priceList, { etag: `"${version}"` }));
    expect(await client.pricing.getPriceList()).toEqual(priceList);
    expect(calls[0]?.url).toBe("https://platform.yolla.io/api/v1/pricing");
    expect(calls[0]?.init.method).toBe("GET");
    expect(headerOf(calls[0]?.init, "if-none-match")).toBeNull();
  });

  it("getPriceList sends the version quoted in If-None-Match", async () => {
    const { client, calls } = make(jsonResponse(200, { ...priceList, version: "rv_new" }));
    const list = await client.pricing.getPriceList({ version });
    expect(list?.version).toBe("rv_new");
    expect(headerOf(calls[0]?.init, "if-none-match")).toBe(`"${version}"`);
  });

  it("getPriceList resolves to null on 304", async () => {
    const { client } = make(notModified());
    expect(await client.pricing.getPriceList({ version })).toBeNull();
  });

  it("getPriceList retries a 503", async () => {
    const { client, calls } = make(
      apiError(503, "unavailable", "busy", "r1", { "retry-after": "0" }),
      jsonResponse(200, priceList),
    );
    expect(await client.pricing.getPriceList()).toEqual(priceList);
    expect(calls).toHaveLength(2);
  });

  it("getPriceChanges reads /v1/pricing/changes with null old and new", async () => {
    const changes = {
      version,
      currency: "USD",
      items: [
        {
          prefix: "4917",
          description: "Germany Mobile",
          kind: "added",
          direction: "worse",
          effectiveFrom: "2026-12-10T00:00:00Z",
          old: null,
          new: { perMinute: "0.0500", firstIncrementSec: 60, nextIncrementSec: 60 },
        },
        {
          prefix: "4916",
          description: "Germany Mobile",
          kind: "removed",
          direction: "worse",
          effectiveFrom: "2026-12-10T00:00:00Z",
          old: { perMinute: "0.0400", firstIncrementSec: 1, nextIncrementSec: 1 },
          new: null,
        },
      ],
    };
    const { client, calls } = make(jsonResponse(200, changes));
    const res = await client.pricing.getPriceChanges({ version: "rv_old" });
    expect(res).toEqual(changes);
    expect(res?.items[0]?.old).toBeNull();
    expect(res?.items[1]?.new).toBeNull();
    expect(calls[0]?.url).toBe("https://platform.yolla.io/api/v1/pricing/changes");
    expect(headerOf(calls[0]?.init, "if-none-match")).toBe('"rv_old"');
  });

  it("getPriceChanges resolves to null on 304", async () => {
    const { client } = make(notModified());
    expect(await client.pricing.getPriceChanges({ version })).toBeNull();
  });
});
