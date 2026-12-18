# Changelog

## 0.5.1

### Patch Changes

- b8ae727: Drop a leading `+` from phone numbers before sending them: `calls.create()` (`to`, `from`),
  `pricing.getNumberPrice()`, `verifications.listMethods()` and `create()`, `verifiedNumbers.list()` (`phone`) and
  `delete()`. The API takes digits only and rejected `+14155550100` with a `ValidationError`.

## 0.5.0

### Minor Changes

- 88b68b8: Add phone verification: `verifications.listMethods()`, `create()`, `get()`, `check()` and `resend()`, and
  `verifiedNumbers.list()` and `delete()`. Add the `verification.verified` and `verification.failed` webhook events
  (`VerificationVerifiedEvent`, `VerificationFailedEvent`), the `product: "verification"` option of
  `pricing.getPriceList()` and `pricing.getPriceChanges()`, and the `product` field of `pricing.changed`.

## 0.4.0

### Minor Changes

- 907356b: Add pricing sync: `pricing.getPriceList()` and `pricing.getPriceChanges()` read the whole price list and the
  upcoming price changes. Pass `{ version }` to send `If-None-Match`; the call resolves to `null` when your copy is
  still current (HTTP 304). Add the `pricing.changed` webhook event (`PricingChangedEvent`) and the `PriceList`,
  `PriceListItem`, `PriceChanges`, `PriceChange`, `PricePoint`, `PricingVersion` and `PricingReadOptions` types.

## 0.3.0

### Minor Changes

- 5633c40: New webhook event `call.billed`: sent once per call after `call.completed`, when the final billing record is
  applied. It carries the same `data.call` snapshot, with the final `price` and `billedDuration`.

## 0.2.0

### Minor Changes

- The client always talks to `https://platform.yolla.io/api`. The `baseUrl` option and the `YOLLA_BASE_URL`
  environment variable are removed. The 403 error code for a blocked partner is now `partner_blocked`
  (was `reseller_blocked`). The docs name the API the Yolla Voice Partner API and write phone numbers as digits
  without a leading `+`.

## 0.1.0

Initial release: calls, balance, pricing, webhooks.
