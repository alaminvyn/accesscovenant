import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Eip1193Provider, PolicyQuote, SubmitInput } from "@genlayer/transaction-kit";
import { chain, CONTRACT, REPORT, finalizedAssessmentError, readAssessmentReceipt, readCase, validCaseId } from "./studio";
import type { CaseRecord } from "./studio";

type Hex = `0x${string}`;
type Prepared = { quote: PolicyQuote; account: Hex; id: string; expires: number };
type Submission = { hash: Hex; id: string };
const SESSION_KEY = "accesscovenant.studionet.v3.assessment";
const errorText = (error: unknown) => error instanceof Error ? error.message.slice(0, 220) : "The request failed.";
const transaction = (id: string): SubmitInput => ({ kind: "write", address: CONTRACT, method: "assess", args: [id, REPORT] });

function recover(): Submission | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    return saved && validCaseId(saved.id) && /^0x[\da-f]{64}$/i.test(saved.hash) ? saved : null;
  } catch { return null; }
}

function formatGen(value: bigint) {
  const digits = value.toString().padStart(19, "0");
  const fraction = digits.slice(-18).replace(/0+$/, "");
  return digits.slice(0, -18) + (fraction ? "." + fraction : "");
}

async function wallet(): Promise<{ provider: Eip1193Provider; account: Hex }> {
  const provider = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
  if (!provider) throw new Error("Open this page in a browser with an EIP-1193 wallet.");
  const chainId = await provider.request({ method: "eth_chainId" });
  if (typeof chainId !== "string" || Number(chainId) !== chain.id) {
    throw new Error("Select Hosted Studionet (chain 61999) in your wallet.");
  }
  const accounts = await provider.request({ method: "eth_requestAccounts" });
  const account = Array.isArray(accounts) ? accounts[0] : null;
  if (typeof account !== "string" || !/^0x[\da-f]{40}$/i.test(account)) throw new Error("No valid wallet account was returned.");
  return { provider, account: account as Hex };
}

export function Review() {
  const [id, setId] = useState("oracle-live-01");
  const [record, setRecord] = useState<{ id: string; value: CaseRecord } | null>(null);
  const [readStatus, setReadStatus] = useState("");
  const [txStatus, setTxStatus] = useState("");
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [submission, setSubmission] = useState(recover);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  async function work(action: () => Promise<void>, onError: (message: string) => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try { await action(); }
    catch (error) { onError(errorText(error)); }
    finally { locked.current = false; setBusy(false); }
  }

  async function lookup(caseId: string) {
    setRecord(null);
    setReadStatus("Reading finalized contract state…");
    const value = await readCase(caseId);
    if (value) setRecord({ id: caseId, value });
    setReadStatus(value ? "Finalized case received." : "No finalized case found for this ID.");
    return value;
  }

  function read(event: FormEvent) {
    event.preventDefault();
    void work(async () => { await lookup(id.trim()); }, message => setReadStatus("Record unavailable. " + message));
  }

  function quote() {
    void work(async () => {
      setPrepared(null);
      setTxStatus("Connecting wallet and requesting a fee quote…");
      const caseId = id.trim();
      if (!validCaseId(caseId)) throw new Error("Enter a case ID using 1–64 letters, numbers, underscores or hyphens.");
      const { provider, account } = await wallet();
      if (await readCase(caseId)) throw new Error("This case ID already has a finalized record. Choose a new ID.");
      const { createTransactionKit } = await import("@genlayer/transaction-kit");
      const kit = createTransactionKit({ chain, provider, account });
      const fee = await kit.estimate({ preset: "standard" }, transaction(caseId));
      if (fee.verification.status !== "verified" && !(fee.gasless && fee.verification.status === "unavailable")) {
        throw new Error("The current fee policy could not be verified.");
      }
      setPrepared({ quote: fee, expires: Date.now() + 60_000, id: caseId, account });
      setTxStatus("Fee quote received. Review the details before opening your wallet to sign.");
    }, message => setTxStatus(message));
  }

  async function track(pending: Submission, provider: Eip1193Provider) {
    const { createTransactionKit } = await import("@genlayer/transaction-kit");
    const kit = createTransactionKit({ chain, provider });
    const result = await kit.track(pending.hash, update => {
      setTxStatus("Transaction " + (update.statusName || update.phase) + " · " + pending.id);
    }, { until: "finalized" });
    if (result.phase !== "finalized") {
      setTxStatus("Transaction finality could not be verified.");
      return;
    }
    setTxStatus("Finalized · Checking consensus and stored result…");
    try {
      const error = finalizedAssessmentError(await readAssessmentReceipt(pending.hash));
      if (error) {
        setTxStatus(error);
        return;
      }
      const value = await lookup(pending.id);
      setTxStatus(value
        ? "Finalized · Assessment verified in contract state."
        : "Finalized · Consensus accepted the assessment, but the case is missing from finalized state.");
    } catch (error) {
      setTxStatus("Finalized · Consensus or case verification is unavailable.");
      setReadStatus(errorText(error));
    }
  }

  function sign() {
    if (!prepared || submission) return;
    const snapshot = prepared;
    void work(async () => {
      setPrepared(null);
      if (Date.now() >= snapshot.expires) throw new Error("Fee quote expired. Request a new quote.");
      const { provider, account } = await wallet();
      if (account.toLowerCase() !== snapshot.account.toLowerCase()) throw new Error("Wallet account changed. Request a new quote.");
      const { createTransactionKit } = await import("@genlayer/transaction-kit");
      const kit = createTransactionKit({ chain, provider, account });
      const tx = transaction(snapshot.id);
      const fresh = await kit.estimate({ preset: "standard" }, tx);
      if (Date.now() >= snapshot.expires ||
          fresh.verification.status !== snapshot.quote.verification.status ||
          fresh.total !== snapshot.quote.total || fresh.gasless !== snapshot.quote.gasless ||
          kit.verification(fresh, tx).feeConfigHash !== kit.verification(snapshot.quote, tx).feeConfigHash) {
        throw new Error("Fee quote changed or expired. Request a new quote.");
      }
      setTxStatus("Review and approve the transaction in your wallet.");
      const { genlayerTxId } = await kit.submit(fresh, tx);
      const pending = { hash: genlayerTxId, id: snapshot.id };
      setSubmission(pending);
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(pending)); } catch { /* Tracking can continue in this tab. */ }
      await track(pending, provider);
    }, message => setTxStatus(message + " If your wallet shows a submitted transaction, check it before retrying."));
  }

  return <section className="lookup review-workspace" aria-labelledby="review-title">
    <h3 id="review-title">Review a case</h3>
    <form onSubmit={read}>
      <label htmlFor="case-id">CASE IDENTIFIER</label>
      <div className="lookup-row">
        <input id="case-id" value={id} required maxLength={64} pattern={String.raw`[A-Za-z0-9_\-]{1,64}`} autoComplete="off"
          onChange={event => { setId(event.target.value); setPrepared(null); }} disabled={busy} />
        <button disabled={busy}>Read finalized record</button>
      </div>
    </form>
    <p role="status">{readStatus}</p>
    {record && <div className="result">
      <b>{record.id} · {record.value.verdict}</b>
      <span>{record.value.reason}</span>
      {record.value.digest && <code>Evidence digest {record.value.digest}</code>}
      {record.value.findings.map(item => <article key={item.criterion}>
        <h4>{item.criterion} · {item.status.replaceAll("_", " ")}</h4>
        <p>{item.excerpt || "No supporting excerpt recorded."}</p>
      </article>)}
    </div>}
    <details>
      <summary>Submit an assessment</summary>
      <p>This action requires the contract owner or an authorized reviewer. Reviewers can read finalized cases without a wallet.</p>
      <button type="button" disabled={busy || !validCaseId(id.trim()) || !!submission} onClick={quote}>Connect wallet and request fee quote</button>
      {prepared && <div className="result">
        <span>Case {prepared.id} · {prepared.account}</span>
        <span>Protocol deposit {formatGen(prepared.quote.total)} GEN · {prepared.quote.source === "developer" ? "Measured allocations" : "Network defaults"}</span>
        <span>Your wallet shows any separate network gas before signing.</span>
        <button type="button" disabled={busy} onClick={sign}>Review transaction in wallet</button>
      </div>}
      <p role="status">{txStatus}</p>
      {submission && <div className="result"><span>Submitted case {submission.id}</span><code>{submission.hash}</code>
        <button type="button" disabled={busy} onClick={() => void work(async () => {
          const { provider } = await wallet();
          await track(submission, provider);
        }, setTxStatus)}>Check transaction status</button>
        <button type="button" disabled={busy} onClick={() => {
          try { sessionStorage.removeItem(SESSION_KEY); } catch { /* Clear the in-memory entry too. */ }
          setSubmission(null);
          setTxStatus("");
        }}>Clear local tracking</button>
      </div>}
    </details>
  </section>;
}
