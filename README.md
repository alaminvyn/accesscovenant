# AccessCovenant

AccessCovenant evaluates an Adobe accessibility conformance report against two fixed WCAG procurement requirements. Reviewers can look up finalized cases without a wallet. The contract stores structured findings and a digest of the evidence supplied to validators.

**Deployment confirmed from the owner's Hosted Studionet receipt. Live Adobe assessment and finalized readback are pending.**

## Run locally

Use Node.js 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm test:frontend
```

The browser suite checks the production build in Chrome. Set `ACCESSCOVENANT_CHROME` if Chrome is installed outside the default macOS location. The build output is `dist/`. The lockfile uses Rollup's official WebAssembly distribution for compatibility with the desktop runtime.

## Project files

- [Reviewer guide](docs/reviewer.md)
- [Verification and release status](docs/verification.md)
- [GenLayer contract](contracts/access_covenant.py)
- [1024 × 1024 portal logo](submission-assets/project-logo.png)
