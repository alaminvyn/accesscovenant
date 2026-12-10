# Verification and release status

## Deployment evidence

| Field | Recorded value |
| --- | --- |
| Network | Hosted Studionet, chain 61999 |
| Studio | v0.123.8 |
| Contract | `0x6f8762af72a2646d000fC101A2Ff81322108be0d` |
| Deployment transaction | `0xa97c76632c8165a91b58a4d9de889deb7da9d007ff5ac35e1f5f8d0dc02cc37` |
| Owner authenticated receipt | FINALIZED, execution SUCCESS |
| Prior contract suite | 13 direct-mode cases passed |
| Live Adobe assessment | Pending |
| Live finalized readback | Pending |

## Local verification

The production build passed TypeScript checking and Vite bundling. Local Chrome passed layout checks at 1440, 768, 390, and 320 CSS pixels, axe WCAG 2.0/2.1 A/AA checks, keyboard focus, and reduced motion. Browser tests also passed for finalized lookup, missing cases, RPC failure, missing wallet, and wrong chain. Local screenshots are in `artifacts/frontend/`.

The browser suite uses synthetic RPC responses with all external requests intercepted. These responses are test artifacts. Each mocked contract read asserts the deployed address and the SDK's `latest-final` selector. The logo is an opaque RGB PNG, 1024 × 1024 pixels and 69,890 bytes, rasterized from the preserved SVG.

## Transaction and security review

- Reads use GenLayerJS 2.2.0. Writes use the official Transaction Kit core with an injected wallet. The app checks account, chain, case ID, quote expiry, and refreshed network policy before asking for wallet confirmation.
- The quote uses network defaults. A representative Hosted Studionet assessment has not executed, so measured fee allocations and live Transaction Kit compatibility remain unverified.
- The app fixes the target contract and Adobe URL, renders returned evidence as text, validates the result shape, and distinguishes a failed read from a missing case. Authorization and durable replay protection are enforced by the deployed contract. Transaction tracking metadata uses session storage with no credentials.
- Prior direct Hosted Studionet requests returned HTTP 403 in this environment. This release contains no substitute live assessment data.

## Live completion evidence

Record the assessment transaction hash, finalized execution result, case ID and independent finalized `get_case` readback. Confirm both criterion excerpts and a nonempty evidence digest. Publish only with owner approval. Anonymous hosted access and hosted desktop and mobile checks remain publication steps.
