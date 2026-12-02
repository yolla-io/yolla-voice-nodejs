import type { HttpClient, RequestOptions } from "../http.js";
import type { NumberPrice, PriceChanges, PriceList } from "../types.js";

/** Options of a conditional pricing read. */
export interface PricingReadOptions extends RequestOptions {
  /**
   * The pricing version you already have. When it is still current, the API answers
   * `304 Not Modified` and the method resolves to `null`.
   */
  version?: string | undefined;
}

export class Pricing {
  readonly #http: HttpClient;

  constructor(http: HttpClient) {
    this.#http = http;
  }

  getNumberPrice(number: string, opts?: RequestOptions): Promise<NumberPrice> {
    const path = `/v1/pricing/numbers/${encodeURIComponent(number)}`;
    return this.#http.json<NumberPrice>({ method: "GET", path, retryable: true }, opts);
  }

  /**
   * Reads the whole price list in force now. With `version`, resolves to `null` when your copy
   * is still current.
   */
  getPriceList(opts?: RequestOptions & { version?: undefined }): Promise<PriceList>;
  getPriceList(opts?: PricingReadOptions): Promise<PriceList | null>;
  getPriceList(opts?: PricingReadOptions): Promise<PriceList | null> {
    return this.#conditional<PriceList>("/v1/pricing", opts);
  }

  /**
   * Reads the approved price changes that have not taken effect yet. With `version`, resolves to
   * `null` when your copy is still current.
   */
  getPriceChanges(opts?: RequestOptions & { version?: undefined }): Promise<PriceChanges>;
  getPriceChanges(opts?: PricingReadOptions): Promise<PriceChanges | null>;
  getPriceChanges(opts?: PricingReadOptions): Promise<PriceChanges | null> {
    return this.#conditional<PriceChanges>("/v1/pricing/changes", opts);
  }

  async #conditional<T>(path: string, opts: PricingReadOptions = {}): Promise<T | null> {
    const { version, ...rest } = opts;
    const headers = version === undefined ? undefined : { "If-None-Match": `"${version}"` };
    const res = await this.#http.request<T>(
      { method: "GET", path, retryable: true, ...(headers && { headers }) },
      rest,
    );
    return res.status === 304 ? null : res.data;
  }
}
