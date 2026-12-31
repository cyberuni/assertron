---
'assertron': patch
---

`repeat(fn, 0)` now returns `undefined` without calling `fn`. A rejection on the last call now throws `FailOnOccurrence` with the original error and call number.
