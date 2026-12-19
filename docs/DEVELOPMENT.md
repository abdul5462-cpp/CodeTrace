# Local development and deployment

Install Node.js 24 with npm. Run npm ci, then npm run dev. Next configuration copies the pinned Monaco distribution into public/monaco. The copy is generated and excluded from version control. Recreate it when upgrading Monaco.

For verification run

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Windows browser tests use installed Microsoft Edge. Other platforms use Playwright Chromium. The suite serves out/ on loopback port 3100 and updates the three screenshots. Close any conflicting server before testing. Vitest runs all trusted examples against explicit expected outputs. To cross-check with a local C++17 compiler, use only reviewed, built-in programs in a disposable working directory. File examples write files with ordinary relative names under a native compiler. Never compile user input automatically.

## Vercel

Use this directory as the project root. Select the Other preset, Node.js 24, npm ci for installation, npm run build for the build and out for the output directory. Set SITE_URL to the full production HTTPS origin for social metadata. The application expects hosting at the origin root. No API routes, database or secrets are needed. Configure a public GitHub URL in the navigation after publication.

## Offline checks

Serve the production export over localhost or HTTPS. Wait for service worker installation, then disable network access and reload. Open an example, verify editor syntax highlighting, run the trace and answer a question. The static cache is replaced on new builds. To troubleshoot stale development assets, unregister the worker for the local origin or use a separate development port.
