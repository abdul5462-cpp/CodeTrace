# Architecture

The static Next.js app uses hash routes. The entry point restores IndexedDB state before processing a shared fragment. The homepage runs a bundled demonstration. Visiting a shared project loads text only. Run and step controls start the interpreter.

- src/data holds programs, algorithm generators and lessons.
- src/engine/parser.ts creates line-numbered tokens and AST nodes. Binary operators use precedence climbing.
- src/engine/runtime.ts implements scopes, cells, expression evaluation, control flow, simulated storage, virtual streams and snapshots.
- src/engine/client.ts creates one disposable worker per request. Stop aborts the worker. A wall-clock watchdog also terminates it.
- src/engine/table.ts and explain.ts derive study material from trace records.
- src/components binds Monaco, playback controls and study views to the selected snapshot. What If reruns a deterministic prefix and applies an address-based override at a chosen step.
- src/store.ts owns Zustand state and debounced IndexedDB persistence. The dashboard aggregates browser activity.
- scripts/cache.mjs builds the service worker from the production export, including local fonts and Monaco assets.

No server-side C++ runtime or external AI service is used. CI runs tests on pull requests. The static distribution and editable source can be delivered independently.
