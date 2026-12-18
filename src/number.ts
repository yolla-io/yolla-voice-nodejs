/** Drops one leading `+`: the API takes numbers as digits only, and E.164 numbers often come with it. */
export function stripPlus(number: string): string {
  // Not a string (callers without types) is left for the API to reject.
  return typeof number === "string" && number.startsWith("+") ? number.slice(1) : number;
}
