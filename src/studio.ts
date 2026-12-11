import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";

export const CONTRACT = "0x6F1b4148e601d03E87a889E9D1515A1352c85B20";
export const DEPLOYMENT = "0x76af21b04b59515e46d43979df0d16387ffd46c44d7f64ef8b134080de442eb0";
export const REPORT = "https://docs.oracle.com/en/corporate/accessibility/templates/fa-1431.html";
export const validCaseId = (id: string) => /^[A-Za-z0-9_-]{1,64}$/.test(id);
export const chain = studionet;

let reader: Promise<ReturnType<typeof import("genlayer-js").createClient>> | undefined;
export type Finding = { criterion: string; status: string; excerpt: string };
export type CaseRecord = { verdict: string; reason: string; digest: string; findings: Finding[] };

export async function readCase(id: string): Promise<CaseRecord | null> {
  if (!validCaseId(id)) throw new Error("Enter a valid case ID.");
  reader ??= import("genlayer-js").then(({ createClient }) => createClient({ chain }));
  const value = await (await reader).readContract({
    address: CONTRACT, functionName: "get_case", args: [id],
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });
  if (!value || typeof value !== "object" || !("found" in value)) throw new Error("Unexpected contract response.");
  if (value.found === false) return null;
  const record = value as Record<string, unknown>;
  if (record.found !== true || record.evidence_url !== REPORT ||
      typeof record.verdict !== "string" || !["SATISFIED", "NOT MET", "REVIEW REQUIRED"].includes(record.verdict) ||
      typeof record.evidence_excerpt !== "string" || typeof record.evidence_digest !== "string" ||
      !/^(?:[0-9a-f]{64})?$/.test(record.evidence_digest) || typeof record.findings !== "string") {
    throw new Error("Unexpected case format.");
  }
  const findings: Finding[] = JSON.parse(record.findings);
  if (!Array.isArray(findings) || ![0, 2].includes(findings.length) ||
      (findings.length === 0 && record.verdict !== "REVIEW REQUIRED") ||
      (findings.length > 0 && !record.evidence_digest) ||
      findings.some((item, index) => !item || item.criterion !== ["1.3.4", "1.4.3"][index] ||
        !["supported", "material_exception", "unclear"].includes(item.status) ||
        typeof item.excerpt !== "string" || item.excerpt.length > 320)) {
    throw new Error("Unexpected criterion findings.");
  }
  return { verdict: record.verdict, reason: record.evidence_excerpt, digest: record.evidence_digest, findings };
}
