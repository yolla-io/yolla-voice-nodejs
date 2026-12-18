import type { HttpClient, RequestOptions } from "../http.js";
import { stripPlus } from "../number.js";
import type { ListVerifiedNumbersParams, VerifiedNumberList } from "../types.js";

export class VerifiedNumbers {
  readonly #http: HttpClient;

  constructor(http: HttpClient) {
    this.#http = http;
  }

  /**
   * One page of your verified numbers, the last verified first. Pass `nextCursor` of the previous
   * page as `cursor` to get the next one; `nextCursor` is `null` on the last page.
   */
  list(params: ListVerifiedNumbersParams = {}, opts?: RequestOptions): Promise<VerifiedNumberList> {
    return this.#http.json<VerifiedNumberList>(
      {
        method: "GET",
        path: "/v1/verified-numbers",
        query:
          params.phone === undefined
            ? { ...params }
            : { ...params, phone: stripPlus(params.phone) },
        retryable: true,
      },
      opts,
    );
  }

  /** Removes the number from your verified numbers. The verifications of the number stay. */
  async delete(phone: string, opts?: RequestOptions): Promise<void> {
    await this.#http.json<void>(
      {
        method: "DELETE",
        path: `/v1/verified-numbers/${encodeURIComponent(stripPlus(phone))}`,
        retryable: false,
      },
      opts,
    );
  }
}
