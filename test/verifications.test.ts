import { describe, expect, it } from "vitest";
import { NotFoundError, ValidationError, YollaVoice } from "../src/index.js";
import { apiError, jsonResponse, type MockReply, mockFetch } from "./helpers/mock-fetch.js";

const base = "https://platform.yolla.io/api";
const sent = {
  verificationId: "ver_1",
  method: "sms",
  expiresAt: "2026-12-03T10:10:12.000Z",
  codeLength: 6,
  price: "0.02",
  currency: "USD",
};

function make(...replies: MockReply[]) {
  const m = mockFetch(...replies);
  const client = new YollaVoice({ apiKey: "yk_test_secret", fetch: m.fetch, maxRetries: 2 });
  return { client, calls: m.calls };
}

function header(init: RequestInit, name: string) {
  return (init.headers as Record<string, string>)[name];
}

describe("verifications.listMethods", () => {
  it("sends the phone as a query parameter", async () => {
    const body = { items: [{ method: "sms", price: "0.02", currency: "USD" }] };
    const { client, calls } = make(jsonResponse(200, body));
    expect(await client.verifications.listMethods("4915112345678")).toEqual(body);
    expect(calls[0]?.url).toBe(`${base}/v1/verifications/methods?phone=4915112345678`);
    expect(calls[0]?.init.method).toBe("GET");
  });
});

describe("verifications.create", () => {
  const params = { phone: "4915112345678", externalUserId: "u1" };

  it("posts the body with a UUID idempotency key", async () => {
    const { client, calls } = make(jsonResponse(201, sent));
    expect(await client.verifications.create({ ...params, method: "sms" })).toEqual(sent);
    expect(calls[0]?.url).toBe(`${base}/v1/verifications`);
    expect(calls[0]?.init.method).toBe("POST");
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({ ...params, method: "sms" });
    expect(header(calls[0]?.init as RequestInit, "Idempotency-Key")).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("uses a given key and keeps it across retries", async () => {
    const { client, calls } = make(
      apiError(503, "provider_unavailable", "down", "r1", { "retry-after": "0" }),
      jsonResponse(201, sent),
    );
    await client.verifications.create(params, { idempotencyKey: "k1" });
    expect(calls).toHaveLength(2);
    expect(header(calls[0]?.init as RequestInit, "Idempotency-Key")).toBe("k1");
    expect(header(calls[1]?.init as RequestInit, "Idempotency-Key")).toBe("k1");
  });

  it("rejects an idempotency key over 128 characters", () => {
    const { client } = make();
    expect(() => client.verifications.create(params, { idempotencyKey: "k".repeat(129) })).toThrow(
      RangeError,
    );
  });
});

describe("verifications.get, check, resend", () => {
  it("get encodes the id", async () => {
    const { client, calls } = make(jsonResponse(200, { verificationId: "a/b" }));
    await client.verifications.get("a/b");
    expect(calls[0]?.url).toBe(`${base}/v1/verifications/a%2Fb`);
  });

  it("check posts the code and is not retried", async () => {
    const checked = { status: "verified", phone: "4915112345678", externalUserId: "u1" };
    const { client, calls } = make(jsonResponse(200, checked));
    expect(await client.verifications.check("ver_1", { code: "482913" })).toEqual(checked);
    expect(calls[0]?.url).toBe(`${base}/v1/verifications/ver_1/check`);
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({ code: "482913" });

    const failing = make(apiError(503, "service_unavailable", "down", "r1"));
    await expect(failing.client.verifications.check("ver_1", { code: "1" })).rejects.toMatchObject({
      status: 503,
    });
    expect(failing.calls).toHaveLength(1);
  });

  it("a wrong code is a ValidationError with code invalid_code", async () => {
    const { client } = make(apiError(422, "invalid_code", "wrong", "r1"));
    await expect(client.verifications.check("ver_1", { code: "1" })).rejects.toMatchObject({
      code: "invalid_code",
    });
    const second = make(apiError(422, "invalid_code", "wrong", "r2"));
    await expect(second.client.verifications.check("ver_1", { code: "1" })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("an expired verification is a 410 error with its code", async () => {
    const { client } = make(apiError(410, "verification_expired", "expired", "r1"));
    await expect(client.verifications.check("ver_1", { code: "1" })).rejects.toMatchObject({
      status: 410,
      code: "verification_expired",
    });
  });

  it("resend posts an empty object by default and is not retried", async () => {
    const { client, calls } = make(jsonResponse(200, sent));
    await client.verifications.resend("ver_1");
    expect(calls[0]?.url).toBe(`${base}/v1/verifications/ver_1/resend`);
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({});

    const voice = make(jsonResponse(200, sent));
    await voice.client.verifications.resend("ver_1", { method: "voice", language: "en" });
    expect(JSON.parse(voice.calls[0]?.init.body as string)).toEqual({
      method: "voice",
      language: "en",
    });

    const failing = make(apiError(503, "provider_unavailable", "down", "r1"));
    await expect(failing.client.verifications.resend("ver_1")).rejects.toMatchObject({
      status: 503,
    });
    expect(failing.calls).toHaveLength(1);
  });
});

describe("verifiedNumbers", () => {
  it("list sends the filters and the cursor", async () => {
    const body = { items: [], nextCursor: null };
    const { client, calls } = make(jsonResponse(200, body));
    const res = await client.verifiedNumbers.list({ externalUserId: "u1", limit: 10, cursor: "c" });
    expect(res).toEqual(body);
    expect(calls[0]?.url).toBe(`${base}/v1/verified-numbers?externalUserId=u1&limit=10&cursor=c`);
  });

  it("list without params has no query", async () => {
    const { client, calls } = make(jsonResponse(200, { items: [], nextCursor: null }));
    await client.verifiedNumbers.list();
    expect(calls[0]?.url).toBe(`${base}/v1/verified-numbers`);
  });

  it("delete sends DELETE and resolves to undefined on 204", async () => {
    const { client, calls } = make(new Response(null, { status: 204 }));
    await expect(client.verifiedNumbers.delete("4915112345678")).resolves.toBeUndefined();
    expect(calls[0]?.url).toBe(`${base}/v1/verified-numbers/4915112345678`);
    expect(calls[0]?.init.method).toBe("DELETE");
  });

  it("delete maps 404 to NotFoundError", async () => {
    const { client } = make(apiError(404, "verified_number_not_found", "none", "r1"));
    await expect(client.verifiedNumbers.delete("4915112345678")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

describe("pricing product=verification", () => {
  it("adds product to the query and keeps If-None-Match", async () => {
    const list = { version: "rv_1", currency: "USD", items: [] };
    const { client, calls } = make(jsonResponse(200, list), new Response(null, { status: 304 }));
    expect(await client.pricing.getPriceList({ product: "verification" })).toEqual(list);
    expect(calls[0]?.url).toBe(`${base}/v1/pricing?product=verification`);
    const again = await client.pricing.getPriceChanges({
      product: "verification",
      version: "rv_1",
    });
    expect(again).toBeNull();
    expect(calls[1]?.url).toBe(`${base}/v1/pricing/changes?product=verification`);
    expect(header(calls[1]?.init as RequestInit, "If-None-Match")).toBe('"rv_1"');
  });
});
