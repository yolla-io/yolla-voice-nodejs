import { HttpClient, type RequestOptions } from "./http.js";
import { BalanceResource } from "./resources/balance.js";
import { Calls } from "./resources/calls.js";
import { Pricing } from "./resources/pricing.js";
import { Verifications } from "./resources/verifications.js";
import { VerifiedNumbers } from "./resources/verified-numbers.js";
import { Webhooks } from "./webhooks/index.js";

export type { RequestOptions };

const BASE_URL = "https://platform.yolla.io/api";

export interface YollaVoiceOptions {
  /** Defaults to the YOLLA_API_KEY environment variable. */
  apiKey?: string | undefined;
  /** Per-attempt timeout. Default 30000. */
  timeoutMs?: number | undefined;
  /** Retries after a 429, 5xx, network error or timeout. Default 2. */
  maxRetries?: number | undefined;
  /** Custom `fetch`, for proxies or tests. Default: the global `fetch`. */
  fetch?: typeof fetch | undefined;
  /** Webhook signing secret (or several, during rotation). Defaults to YOLLA_WEBHOOK_SECRET. */
  webhookSecret?: string | string[] | undefined;
}

export class YollaVoice {
  readonly calls: Calls;
  readonly balance: BalanceResource;
  readonly pricing: Pricing;
  readonly verifications: Verifications;
  readonly verifiedNumbers: VerifiedNumbers;
  readonly webhooks: Webhooks;

  constructor(opts: YollaVoiceOptions = {}) {
    const apiKey = opts.apiKey || process.env.YOLLA_API_KEY;
    if (!apiKey) throw new Error("Missing API key: pass apiKey or set YOLLA_API_KEY");

    const http = new HttpClient({
      apiKey,
      baseUrl: BASE_URL,
      timeoutMs: opts.timeoutMs ?? 30_000,
      maxRetries: opts.maxRetries ?? 2,
      fetch: opts.fetch ?? globalThis.fetch,
    });
    this.calls = new Calls(http);
    this.balance = new BalanceResource(http);
    this.pricing = new Pricing(http);
    this.verifications = new Verifications(http);
    this.verifiedNumbers = new VerifiedNumbers(http);
    this.webhooks = new Webhooks(opts.webhookSecret);
  }
}
