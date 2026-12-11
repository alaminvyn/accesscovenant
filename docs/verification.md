# Verification and release status

The owner supplied the following authenticated Hosted Studionet Studio receipt and finalized readback. Live browser readback depends on Studionet availability.

| Item | Evidence |
| --- | --- |
| Network | Hosted Studionet, chain 61999 |
| V3 contract | `0x6F1b4148e601d03E87a889E9D1515A1352c85B20` |
| Deployment | `0x76af21b04b59515e46d43979df0d16387ffd46c44d7f64ef8b134080de442eb0` — FINALIZED / SUCCESS |
| Assessment | `0x8a5c69a44c3c27478c60d7aa5dbf5307bfacea1e2b5392a7432a7786ce9759fc` — FINALIZED / SUCCESS |
| Case | `oracle-live-01`, found true, REVIEW REQUIRED |
| Finding 1.3.4 | unclear |
| Finding 1.4.3 | supported |
| Evidence digest | `10dbd50d5223047ffa1a0fd3b3699077bd164d68a69e9bcc5e965a5528cc7ac8` |

The digest matched an independent Oracle retrieval simulation. The application displays the owner's saved readback separately from an on-demand finalized read. The assessment evaluates Oracle's published evidence, not the product itself.

## Prior evidence

- Adobe V1 contract `0x6f8762af72a2646d000fC101A2Ff81322108be0d`, case `adobe-live-01`, transaction `0xe447b85ae17341b5d295ce760d1a47bc7d6fc00aa8d1146bbcc24a8b11c6bd3a`. Owner reported FINALIZED / SUCCESS and REVIEW REQUIRED due to unavailable or missing evidence.
- Adobe V2 contract `0x4Ed36b1B5c08b9ABd419f003a65bC76BD1ED8837`, case `adobe-live-02`. Owner reported FINALIZED / SUCCESS and REVIEW REQUIRED due to retrieval unavailable.
- A read-only Hosted Studionet leader simulation retrieved Oracle's report and produced a matching digest. Seven V3 direct-mode tests passed using mocked web and model responses. These are distinct from the finalized Studio assessment.
- Public-testnet consensus and live demonstrations of all three verdicts have not been verified.

## Production wallet lifecycle

The authorized reviewer submitted `oracle-live-02` through the production website on V3. Studionet returned transaction `0x2a5f557e25ea86893300281c90bb088f79a900b22fad5faaae0b2f42932cc124`. The receipt's transaction ID and decoded calldata matched the V3 contract, case ID and Oracle report URL. Its status was FINALIZED and the leader execution returned successfully, but the consensus result was MAJORITY_DISAGREE (undetermined). Both finalized and latest nonfinal reads returned `found: false`. The existing `oracle-live-01` record remained readable.

The frontend now checks the consensus outcome on the Studionet receipt and requires a successful finalized case read before reporting a verified assessment. This transaction demonstrates production wallet submission and a finalized disagreement. A successfully committed assessment submitted through the production wallet still has to be demonstrated.
