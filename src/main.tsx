import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Review } from "./review";
import { CONTRACT, DEPLOYMENT, REPORT as reportUrl } from "./studio";

function App() {
  const [copied, setCopied] = React.useState(false);
  async function copyAddress() {
    try { await navigator.clipboard.writeText(CONTRACT); }
    catch { setCopied(false); return; }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }
  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#" aria-label="AccessCovenant home">
          <img src="/brand/logo.svg" alt="" aria-hidden="true" />
          <span>ACCESS<span className="brand-light">COVENANT</span></span>
        </a>
        <div className="network"><i /> HOSTED STUDIONET <span>·</span> OWNER-VERIFIED RECORD</div>
        <a className="top-link" href="#method">Method <span aria-hidden="true">↗</span></a>
      </header>

      <section className="hero">
        <div className="hero-graphic" aria-hidden="true">
          <div className="grid-label label-a">01 / REQUIREMENT</div>
          <div className="grid-label label-b">02 / DECLARATION</div>
          <div className="grid-label label-c">03 / REVIEW</div>
          <div className="axis axis-x" /><div className="axis axis-y" />
          <div className="corner c1" /><div className="corner c2" />
          <div className="corner c3" /><div className="corner c4" />
          <div className="survey-line line-one" /><div className="survey-line line-two" />
          <div className="survey-line line-three" />
          <div className="survey-node n1">R</div><div className="survey-node n2">E</div>
          <div className="survey-node n3">V</div>
          <div className="measure measure-one">WCAG 2.2 AA</div>
          <div className="measure measure-two">PUBLIC RECORD / 2026</div>
        </div>
        <div className="hero-copy">
          <p className="eyebrow">PROCUREMENT EVIDENCE / CASE 001</p>
          <h1>Make the<br /><em>record</em> legible.</h1>
          <p className="intro">A shared review of what accessibility reports say, measured against requirements agreed before procurement.</p>
          <a className="text-action" href="#assessment">View evidence record <span>↓</span></a>
        </div>
        <div className="hero-meta">
          <span>INDEPENDENT EVIDENCE REVIEW</span>
          <span>NOT AN ACCESSIBILITY CERTIFICATION</span>
        </div>
      </section>

      <section className="assessment" id="assessment">
        <div className="section-head">
          <div><p className="eyebrow">01 — CURRENT CASE</p><h2>Oracle Fusion Cloud Field Service 26B</h2></div>
          <div className="pending"><span className="pending-dot" /> FINALIZED · OWNER-VERIFIED</div>
        </div>
        <div className="case-row">
          <div className="source-card">
            <div className="card-top"><span>SOURCE DOCUMENT</span><span>01 / HTML</span></div>
            <h3>Accessibility<br />Conformance Report</h3>
            <p>Oracle Fusion Cloud Field Service 26B<br />Report date · May 2026</p>
            <a href={reportUrl} target="_blank" rel="noreferrer">Open vendor report <span>↗</span></a>
          </div>
          <div className="requirements">
            <div className="card-top"><span>REQUIREMENT SET</span><span>IMMUTABLE / V3</span></div>
            <article><span className="criterion">1.3.4</span><div><h3>Orientation</h3><p>Interface remains operable in either screen orientation.</p></div><span className="status pending-status">UNCLEAR</span></article>
            <article><span className="criterion">1.4.3</span><div><h3>Contrast (Minimum)</h3><p>Text meets minimum contrast thresholds in scope.</p></div><span className="status pending-status">SUPPORTED</span></article>
            <div className="verdict-bar"><span>CONSENSUS VERDICT</span><b>REVIEW REQUIRED</b><small>At least one mandatory criterion has insufficient evidence</small></div>
          </div>
        </div>
        <div className="notice">
          <p>Saved owner-verified finalized Studio readback · oracle-live-01</p>
          <p>1.3.4 · The product was tested for : Text is displayed in both device orientations without loss of functionality or visibility of the text. A fixed display orientation is required for essential functionality.</p>
          <p>1.4.3 · The product was tested for: Large-scale text and images of large-scale text have a contrast ratio of at least 3:1 Other text and images of text have a contrast ratio of at least 4.5:1</p>
          <p>Evidence digest <code>10dbd50d5223047ffa1a0fd3b3699077bd164d68a69e9bcc5e965a5528cc7ac8</code></p>
          <p>Assessment transaction <code>0x8a5c69a44c3c27478c60d7aa5dbf5307bfacea1e2b5392a7432a7786ce9759fc</code> · FINALIZED / SUCCESS</p>
        </div>
      </section>

      <section className="proof">
        <div><p className="eyebrow">02 — ONCHAIN RECORD</p><h2>One judgment.<br />Shared in public.</h2><p className="proof-text">The contract stores the verdict, criterion findings, cited evidence and report digest after validator agreement.</p></div>
        <div className="contract">
          <div className="card-top"><span>INTELLIGENT CONTRACT</span><span>STUDIONET</span></div>
          <code>{CONTRACT}</code>
          <button onClick={copyAddress}>{copied ? "COPIED" : "COPY ADDRESS"} <span aria-hidden="true">⧉</span></button>
          <div className="deploy-state"><i /> DEPLOYED · EXECUTION VERIFIED BY OWNER</div>
          <p className="tx">Deployment receipt <span>{DEPLOYMENT}</span></p>
        </div>
      </section>

      <Review />

      <section className="method" id="method">
        <p className="eyebrow">03 — HOW TO READ THIS</p>
        <div className="method-grid">
          <h2>Evidence is<br />not the product.</h2>
          <p>AccessCovenant evaluates published documentation against a fixed procurement rule. It does not test the software, certify accessibility or determine legal compliance. Missing, unclear or unavailable evidence requires human review.</p>
          <div className="outcomes"><span><i className="satisfied" /> SATISFIED</span><span><i className="notmet" /> NOT MET</span><span><i className="review" /> REVIEW REQUIRED</span></div>
        </div>
      </section>
      <footer><span>ACCESSCOVENANT / EVIDENCE REGISTER</span><span>BUILT FOR PROCUREMENT REVIEW <b>↗</b></span></footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
