---
"@yolla-io/yolla-voice-nodejs": patch
---

Drop a leading `+` from phone numbers before sending them: `calls.create()` (`to`, `from`),
`pricing.getNumberPrice()`, `verifications.listMethods()` and `create()`, `verifiedNumbers.list()` (`phone`) and
`delete()`. The API takes digits only and rejected `+14155550100` with a `ValidationError`.
