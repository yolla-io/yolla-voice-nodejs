import { randomUUID } from "node:crypto";
import type { HttpClient, RequestOptions } from "../http.js";
import { stripPlus } from "../number.js";
import type {
  CheckVerificationParams,
  CreateVerificationParams,
  ResendVerificationParams,
  Verification,
  VerificationChecked,
  VerificationMethods,
  VerificationSent,
} from "../types.js";

const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

export interface CreateVerificationOptions extends RequestOptions {
  /** Defaults to a random UUID, which stays the same across the SDK's own retries. */
  idempotencyKey?: string | undefined;
}

export class Verifications {
  readonly #http: HttpClient;

  constructor(http: HttpClient) {
    this.#http = http;
  }

  /** The methods a code can be sent to the number by, in the recommended order, with their prices. */
  listMethods(phone: string, opts?: RequestOptions): Promise<VerificationMethods> {
    return this.#http.json<VerificationMethods>(
      {
        method: "GET",
        path: "/v1/verifications/methods",
        query: { phone: stripPlus(phone) },
        retryable: true,
      },
      opts,
    );
  }

  /** Sends a code. The price of the send is charged before the code goes out. */
  create(
    params: CreateVerificationParams,
    opts: CreateVerificationOptions = {},
  ): Promise<VerificationSent> {
    const { idempotencyKey = randomUUID(), ...requestOpts } = opts;
    if (idempotencyKey.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
      throw new RangeError(
        `idempotencyKey must be at most ${MAX_IDEMPOTENCY_KEY_LENGTH} characters`,
      );
    }
    return this.#http.json<VerificationSent>(
      {
        method: "POST",
        path: "/v1/verifications",
        body: { ...params, phone: stripPlus(params.phone) },
        headers: { "Idempotency-Key": idempotencyKey },
        retryable: true,
      },
      requestOpts,
    );
  }

  get(verificationId: string, opts?: RequestOptions): Promise<Verification> {
    return this.#http.json<Verification>(
      { method: "GET", path: path(verificationId), retryable: true },
      opts,
    );
  }

  /**
   * Checks the code the user typed. A wrong code throws a `ValidationError` with code `invalid_code`
   * and uses one of the 5 checks. Not retried by the SDK: a repeat could use another check.
   */
  check(
    verificationId: string,
    params: CheckVerificationParams,
    opts?: RequestOptions,
  ): Promise<VerificationChecked> {
    return this.#http.json<VerificationChecked>(
      {
        method: "POST",
        path: `${path(verificationId)}/check`,
        body: params,
        retryable: false,
      },
      opts,
    );
  }

  /**
   * Sends a new code, by the same method or another one, and charges the price of the send. Not
   * retried by the SDK: a repeat could charge twice.
   */
  resend(
    verificationId: string,
    params: ResendVerificationParams = {},
    opts?: RequestOptions,
  ): Promise<VerificationSent> {
    return this.#http.json<VerificationSent>(
      {
        method: "POST",
        path: `${path(verificationId)}/resend`,
        body: params,
        retryable: false,
      },
      opts,
    );
  }
}

function path(verificationId: string): string {
  return `/v1/verifications/${encodeURIComponent(verificationId)}`;
}
