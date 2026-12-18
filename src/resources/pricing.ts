import type { HttpClient, RequestOptions } from "../http.js";
import { stripPlus } from "../number.js";
import type {
  NumberPrice,
  PriceChanges,
  PriceList,
  VerificationPriceChanges,
  VerificationPriceList,
} from "../types.js";

/** Options of a conditional pricing read. */
export interface PricingReadOptions extends RequestOptions {
  /**
   * The pricing version you already have. When it is still current, the API answers
   * `304 Not Modified` and the method resolves to `null`.
   */
  version?: string | undefined;
  /**
   * `"call"` (default): call prices per minute. `"verification"`: phone verification prices per
   * code, by prefix and method; the answer has the same `version`.
   */
  product?: "call" | "verification" | undefined;
}

export class Pricing {
  readonly #http: HttpClient;

  constructor(http: HttpClient) {
    this.#http = http;
  }

  getNumberPrice(number: string, opts?: RequestOptions): Promise<NumberPrice> {
    const path = `/v1/pricing/numbers/${encodeURIComponent(stripPlus(number))}`;
    return this.#http.json<NumberPrice>({ method: "GET", path, retryable: true }, opts);
  }

  /**
   * Reads the whole price list in force now. With `version`, resolves to `null` when your copy
   * is still current.
   */
  getPriceList(
    opts: RequestOptions & { version?: undefined; product: "verification" },
  ): Promise<VerificationPriceList>;
  getPriceList(
    opts: PricingReadOptions & { product: "verification" },
  ): Promise<VerificationPriceList | null>;
  getPriceList(
    opts?: RequestOptions & { version?: undefined; product?: "call" },
  ): Promise<PriceList>;
  getPriceList(opts?: PricingReadOptions): Promise<PriceList | null>;
  getPriceList(opts?: PricingReadOptions): Promise<PriceList | VerificationPriceList | null> {
    return this.#conditional<PriceList | VerificationPriceList>("/v1/pricing", opts);
  }

  /**
   * Reads the approved price changes that have not taken effect yet. With `version`, resolves to
   * `null` when your copy is still current.
   */
  getPriceChanges(
    opts: RequestOptions & { version?: undefined; product: "verification" },
  ): Promise<VerificationPriceChanges>;
  getPriceChanges(
    opts: PricingReadOptions & { product: "verification" },
  ): Promise<VerificationPriceChanges | null>;
  getPriceChanges(
    opts?: RequestOptions & { version?: undefined; product?: "call" },
  ): Promise<PriceChanges>;
  getPriceChanges(opts?: PricingReadOptions): Promise<PriceChanges | null>;
  getPriceChanges(
    opts?: PricingReadOptions,
  ): Promise<PriceChanges | VerificationPriceChanges | null> {
    return this.#conditional<PriceChanges | VerificationPriceChanges>("/v1/pricing/changes", opts);
  }

  async #conditional<T>(path: string, opts: PricingReadOptions = {}): Promise<T | null> {
    const { version, product, ...rest } = opts;
    const headers = version === undefined ? undefined : { "If-None-Match": `"${version}"` };
    const res = await this.#http.request<T>(
      {
        method: "GET",
        path,
        retryable: true,
        ...(product && { query: { product } }),
        ...(headers && { headers }),
      },
      rest,
    );
    return res.status === 304 ? null : res.data;
  }
}
