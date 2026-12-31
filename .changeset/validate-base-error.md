---
"assertron": patch
---

Require an actual Error instance when `throws` receives the built-in `Error` constructor. Tests that previously passed with a non-Error throw or rejection will now fail.
