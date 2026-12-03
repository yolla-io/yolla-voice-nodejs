---
"@yolla-io/yolla-voice-nodejs": minor
---

Add phone verification: `verifications.listMethods()`, `create()`, `get()`, `check()` and `resend()`, and
`verifiedNumbers.list()` and `delete()`. Add the `verification.verified` and `verification.failed` webhook events
(`VerificationVerifiedEvent`, `VerificationFailedEvent`), the `product: "verification"` option of
`pricing.getPriceList()` and `pricing.getPriceChanges()`, and the `product` field of `pricing.changed`.
