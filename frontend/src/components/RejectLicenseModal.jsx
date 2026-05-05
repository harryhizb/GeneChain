import Modal from "./Modal.jsx";

export default function RejectLicenseModal({ open, onClose, value, onChange, onConfirm, loading }) {
  return (
    <Modal open={open} title="Reject License Request" onClose={onClose} footer={<div className="flex justify-end gap-3"><button onClick={onClose} className="ghost-button px-4 py-2 text-sm">Cancel</button><button disabled={loading || !value?.trim()} onClick={onConfirm} className="rounded-2xl bg-red-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">Reject</button></div>}>
      <textarea className="premium-input min-h-32 w-full" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Rejection reason is required." />
    </Modal>
  );
}
