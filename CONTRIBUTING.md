# Contributing

Use Node.js 22.18 or later in the 22.x line, or Node.js 24.11 or later, for development. The runtime package supports Node.js 22 and later.

1. Run `npm ci`.
2. Make changes with focused tests and update the README and changelog where appropriate.
3. Run `npm run check`, `npm run pack:check`, and `npm run test:package`.
4. Open a pull request describing the change.

CI checks Moment.js 2.29.0 and 2.30.1 with Node.js 22 and 24. Type declarations are checked with TypeScript 5 and 7.

For browser-related changes, install Playwright's browsers with `npx playwright install chromium firefox webkit` and run `npm run test:browser`. On Linux, browser system dependencies may also be needed; see the CI configuration.
