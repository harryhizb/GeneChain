import { Timeline } from "./ui.jsx";

export default function VerificationTimeline({ certificate, auditLogs = [] }) {
  const provenance = certificate?.provenance || [];
  const items = [
    { title: "Certificate draft created", description: "GeneChain created an off-chain registration certificate record.", time: certificate?.createdAt ? new Date(certificate.createdAt).toLocaleString() : "Not available" },
    ...provenance.map((entry) => ({ title: entry.action, description: entry.note, hash: entry.transactionHash, time: entry.timestamp ? new Date(entry.timestamp).toLocaleString() : "" })),
    ...auditLogs.map((entry) => ({ title: entry.action, description: entry.note || entry.targetType, time: entry.timestamp ? new Date(entry.timestamp).toLocaleString() : "" })),
  ];
  return <Timeline items={items.length ? items : [{ title: "No provenance events yet", description: "Older records may not include detailed certificate history." }]} />;
}
