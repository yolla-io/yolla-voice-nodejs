---
"@yolla-io/yolla-voice-nodejs": minor
---

Add pricing sync: `pricing.getPriceList()` and `pricing.getPriceChanges()` read the whole price list and the
upcoming price changes. Pass `{ version }` to send `If-None-Match`; the call resolves to `null` when your copy is
still current (HTTP 304). Add the `pricing.changed` webhook event (`PricingChangedEvent`) and the `PriceList`,
`PriceListItem`, `PriceChanges`, `PriceChange`, `PricePoint`, `PricingVersion` and `PricingReadOptions` types.
