import { describe, expectTypeOf, it } from "vitest";
import { YollaVoice } from "../src/client.js";
import type { RequestOptions } from "../src/http.js";
import type { CreateCallOptions } from "../src/resources/calls.js";
import type { PricingReadOptions } from "../src/resources/pricing.js";
import type {
  PriceChanges,
  PriceList,
  VerificationPriceChanges,
  VerificationPriceList,
} from "../src/types.js";
import { createWebhookHandler, type WebhookHandlerOptions } from "../src/webhooks/handler.js";
import { type SignWebhookOptions, signWebhook } from "../src/webhooks/sign.js";
import { type VerifyWebhookOptions, verifyWebhook } from "../src/webhooks/verify.js";

// Values as they come from process.env or an optional config field. This project compiles with
// exactOptionalPropertyTypes, so these checks fail if an option rejects `undefined`.
declare const maybe: string | undefined;
declare const maybeNumber: number | undefined;
declare const maybeSignal: AbortSignal | undefined;
declare const maybeSecrets: string | string[] | undefined;

describe("options accept undefined values", () => {
  it("YollaVoice options", () => {
    new YollaVoice({
      apiKey: maybe,
      timeoutMs: maybeNumber,
      maxRetries: maybeNumber,
      fetch: undefined,
      webhookSecret: maybeSecrets,
    });
  });

  it("per-call options", () => {
    const opts: RequestOptions = {
      maxRetries: maybeNumber,
      timeoutMs: maybeNumber,
      signal: maybeSignal,
    };
    const create: CreateCallOptions = { ...opts, idempotencyKey: maybe };
    expectTypeOf(create).toMatchTypeOf<RequestOptions>();
    const pricing: PricingReadOptions = { ...opts, version: maybe };
    expectTypeOf(pricing).toMatchTypeOf<RequestOptions>();
  });

  it("pricing reads are nullable only with a version", () => {
    const client = new YollaVoice();
    expectTypeOf(client.pricing.getPriceList()).resolves.toEqualTypeOf<PriceList>();
    expectTypeOf(
      client.pricing.getPriceChanges({ timeoutMs: 1 }),
    ).resolves.toEqualTypeOf<PriceChanges>();
    expectTypeOf(
      client.pricing.getPriceList({ version: "v" }),
    ).resolves.toEqualTypeOf<PriceList | null>();
    expectTypeOf(
      client.pricing.getPriceChanges({ version: maybe }),
    ).resolves.toEqualTypeOf<PriceChanges | null>();
  });

  it("verification pricing reads have their own types", () => {
    const client = new YollaVoice();
    expectTypeOf(
      client.pricing.getPriceList({ product: "verification" }),
    ).resolves.toEqualTypeOf<VerificationPriceList>();
    expectTypeOf(
      client.pricing.getPriceChanges({ product: "verification", version: "v" }),
    ).resolves.toEqualTypeOf<VerificationPriceChanges | null>();
    expectTypeOf(
      client.pricing.getPriceList({ product: "call" }),
    ).resolves.toEqualTypeOf<PriceList>();
  });

  it("webhook verify, sign and handler options", () => {
    const verify: VerifyWebhookOptions = {
      secret: maybeSecrets,
      toleranceSec: maybeNumber,
      now: undefined,
    };
    const sign: SignWebhookOptions = { secret: maybe, timestamp: maybeNumber };
    const handler: WebhookHandlerOptions = {
      secret: maybeSecrets,
      toleranceSec: maybeNumber,
      on: { "call.completed": undefined },
      onUnhandled: undefined,
      onError: undefined,
    };
    expectTypeOf(verifyWebhook).parameter(2).toMatchTypeOf<typeof verify | undefined>();
    expectTypeOf(signWebhook).parameter(1).toMatchTypeOf<typeof sign | undefined>();
    expectTypeOf(createWebhookHandler).parameter(0).toEqualTypeOf<typeof handler>();
  });

  it("client webhook helpers", () => {
    const client = new YollaVoice();
    client.webhooks.verify("{}", {}, { secret: maybeSecrets, toleranceSec: maybeNumber });
    client.webhooks.sign("{}", { secret: maybe, timestamp: maybeNumber });
    client.webhooks.createHandler({ secret: maybeSecrets, on: {} });
  });
});

describe("handler callbacks", () => {
  it("accept callbacks that return a value", () => {
    const insert = async (_row: unknown): Promise<number> => 1;
    createWebhookHandler({
      secret: "s",
      on: {
        "call.completed": (event) => insert(event.data.call),
        "balance.low": (event) => event.data.available.amount,
        "pricing.changed": (event) => event.data.version,
        "verification.verified": (event) => event.data.verificationId,
        "verification.failed": (event) => event.data.reason,
      },
      onUnhandled: (event) => insert(event),
      onError: (err) => String(err),
    });
  });
});
