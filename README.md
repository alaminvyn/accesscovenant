# AccessCovenant

AccessCovenant uses a GenLayer Intelligent Contract to evaluate published accessibility evidence against fixed procurement requirements. The current case assesses Oracle Fusion Cloud Field Service 26B on Hosted Studionet. It does not certify software accessibility.

The owner reports a finalized successful V3 deployment and assessment. The saved case `oracle-live-01` is REVIEW REQUIRED. See the [verification record](docs/verification.md) and [reviewer guide](docs/reviewer.md).

The V3 contract source is [contracts/access_covenant_v3.py](contracts/access_covenant_v3.py). Prior Adobe contracts and fallback evidence are retained.

## Local development

Use Node.js 24 and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, `pnpm dev`, and `pnpm build`.
