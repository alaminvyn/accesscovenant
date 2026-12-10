# Reviewer guide

Open the app and review the Adobe evidence source and the two fixed procurement requirements. The initial workspace says **Awaiting live assessment**. That label reflects the current release evidence.

## Read a finalized case

1. Enter a case identifier from an assessment transaction in **Review a case**.
2. Choose **Read finalized record**. This uses the Hosted Studionet contract's finalized-state read and needs no wallet.
3. Read the verdict, criterion decisions, excerpts, and evidence digest. **No finalized case found** means the contract returned an empty result. **Record unavailable** means the request or response failed validation.

## Submit an assessment

A contract owner or authorized reviewer needs an EIP-1193 wallet on Hosted Studionet, chain 61999. Enter a fresh case ID and expand **Submit an assessment**. Request a quote, review the test GEN amount and case ID, then choose **Review transaction in wallet**. Confirm only the intended transaction. The contract enforces authorization and rejects reused IDs.

The interface tracks consensus finality and execution outcome separately, then attempts finalized readback for the same case. If automatic tracking stops, use **Check transaction status** for the saved hash. Check your wallet history before trying again if you confirmed a transaction but the page did not receive its hash.

**SATISFIED** means the report supports both requirements. **NOT MET** means it documents a material exception. **REVIEW REQUIRED** calls for human review when the report cannot support a clear decision. These outcomes evaluate evidence and do not certify the software.
