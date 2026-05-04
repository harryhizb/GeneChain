const STATUS = {
  draft: "bg-gray-500/15 text-gray-300 border-gray-500/30",
  pending_review: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  rejected: "bg-red-500/15 text-red-300 border-red-500/30",
  flagged: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  pending_verification: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  verified: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

const LABEL = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  flagged: "Flagged",
  pending: "Pending",
  pending_verification: "Pending Verification",
  verified: "Verified",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS[status] || STATUS.draft}`}>
      {LABEL[status] || status || "Draft"}
    </span>
  );
}
