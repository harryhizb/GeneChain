export default function Modal({ open, title, children, onClose, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#1e1e2e] bg-[#12121a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1e1e2e] px-5 py-4">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg px-3 py-1 text-[#6b7280] transition hover:bg-[#1e1e2e] hover:text-white">x</button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="border-t border-[#1e1e2e] px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}
