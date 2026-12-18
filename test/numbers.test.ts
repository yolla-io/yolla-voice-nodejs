import { describe, expect, it } from "vitest";
import { YollaVoice } from "../src/index.js";
import { jsonResponse, type MockReply, mockFetch } from "./helpers/mock-fetch.js";

const base = "https://platform.yolla.io/api";

function make(...replies: MockReply[]) {
  const m = mockFetch(...replies);
  const client = new YollaVoice({ apiKey: "yk_test_secret", fetch: m.fetch, maxRetries: 0 });
  return { client, calls: m.calls };
}

function body(init: RequestInit | undefined) {
  return JSON.parse(init?.body as string);
}

describe("a leading + in a number is dropped", () => {
  it("calls.create: to and from", async () => {
    const { client, calls } = make(jsonResponse(201, { id: "c1" }));
    await client.calls.create({
      to: "+4915112345678",
      from: "+442071234567",
      externalUserId: "u1",
    });
    expect(body(calls[0]?.init)).toEqual({
      to: "4915112345678",
      from: "442071234567",
      externalUserId: "u1",
    });
  });

  it("calls.create: a number without + and no from stay as they are", async () => {
    const { client, calls } = make(jsonResponse(201, { id: "c1" }));
    await client.calls.create({ to: "4915112345678", externalUserId: "u1" });
    expect(body(calls[0]?.init)).toEqual({ to: "4915112345678", externalUserId: "u1" });
  });

  it("pricing.getNumberPrice", async () => {
    const { client, calls } = make(jsonResponse(200, {}));
    await client.pricing.getNumberPrice("+4915112345678");
    expect(calls[0]?.url).toBe(`${base}/v1/pricing/numbers/4915112345678`);
  });

  it("verifications.listMethods", async () => {
    const { client, calls } = make(jsonResponse(200, { items: [] }));
    await client.verifications.listMethods("+4915112345678");
    expect(calls[0]?.url).toBe(`${base}/v1/verifications/methods?phone=4915112345678`);
  });

  it("verifications.create", async () => {
    const { client, calls } = make(jsonResponse(201, {}));
    await client.verifications.create({ phone: "+4915112345678", externalUserId: "u1" });
    expect(body(calls[0]?.init)).toEqual({ phone: "4915112345678", externalUserId: "u1" });
  });

  it("verifiedNumbers.list and delete", async () => {
    const { client, calls } = make(
      jsonResponse(200, { items: [], nextCursor: null }),
      new Response(null, { status: 204 }),
    );
    await client.verifiedNumbers.list({ phone: "+4915112345678" });
    await client.verifiedNumbers.delete("+4915112345678");
    expect(calls[0]?.url).toBe(`${base}/v1/verified-numbers?phone=4915112345678`);
    expect(calls[1]?.url).toBe(`${base}/v1/verified-numbers/4915112345678`);
  });

  it("only one leading + is dropped", async () => {
    const { client, calls } = make(jsonResponse(200, {}));
    await client.pricing.getNumberPrice("++49");
    expect(calls[0]?.url).toBe(`${base}/v1/pricing/numbers/%2B49`);
  });
});
