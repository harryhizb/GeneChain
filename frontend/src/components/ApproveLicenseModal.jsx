import Modal from "./Modal.jsx";
import LicenseAgreementPreview from "./LicenseAgreementPreview.jsx";
import ProfileMiniCard from "./ProfileMiniCard.jsx";

export default function ApproveLicenseModal({ open, onClose, item, onConfirm, loading }) {
  return (
    <Modal open={open} title="Approve License Request" onClose={onClose} footer={<div className="flex justify-end gap-3"><button onClick={onClose} className="ghost-button px-4 py-2 text-sm">Cancel</button><button disabled={loading} onClick={onConfirm} className="premium-button px-4 py-2 text-sm">{loading ? "Approving..." : "Approve & Issue Agreement"}</button></div>}>
      {item && <div className="space-y-5">
        <ProfileMiniCard profile={item.requester} to={`/researchers/${item.requester?.walletAddress}`} />
        <LicenseAgreementPreview edit={item.geneEdit || item.license} form={item.license} requesterWallet={item.license?.requesterWallet} />
      </div>}
    </Modal>
  );
}
