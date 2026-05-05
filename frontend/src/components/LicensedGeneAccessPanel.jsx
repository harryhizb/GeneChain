import toast from "react-hot-toast";
import { decryptFile } from "../utils/encryption.js";
import { HashDisplay } from "./ui.jsx";

function downloadText(filename, content) {
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function LicensedGeneAccessPanel({ payload }) {
  const gene = payload?.geneEdit || {};
  const agreement = payload?.agreement || {};
  const licensedFile = payload?.licensedFile;

  function downloadDecrypted() {
    try {
      if (!licensedFile?.encryptedContent) throw new Error("Owner has not provided the licensed gene file yet.");
      const decrypted = decryptFile(licensedFile.encryptedContent, agreement.verificationHash);
      downloadText(licensedFile.fileName || `${gene.title || "licensed-gene"}.txt`, decrypted);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <section className="surface p-6">
      <h2 className="text-xl font-black text-white">Licensed Gene File Access</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Gene title</p><p className="mt-1 font-bold text-white">{gene.title}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Token ID</p><p className="mt-1 font-bold text-white">#{gene.tokenId}</p></div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <HashDisplay label="Agreement ID" value={agreement.agreementId} />
        <HashDisplay label="Verification hash" value={agreement.verificationHash} />
      </div>
      <div className={`mt-5 rounded-2xl border p-4 text-sm leading-6 ${licensedFile ? "border-[#00ff88]/30 bg-[#00ff88]/10 text-[#bbf7d0]" : "border-amber-400/30 bg-amber-400/10 text-amber-100"}`}>
        {licensedFile
          ? "Owner-provided licensed gene file is available. It will download as a decrypted readable file."
          : "License approval is valid, but the owner has not provided the real gene file for this license yet. Ask the owner to use Provide Gene File from Incoming Requests."}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button disabled={!licensedFile} onClick={downloadDecrypted} className="premium-button disabled:opacity-40">Download Decrypted Gene File</button>
      </div>
    </section>
  );
}
