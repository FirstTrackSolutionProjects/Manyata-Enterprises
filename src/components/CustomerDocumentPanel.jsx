import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { downloadCustomerDocument } from "../services/api";

export default function CustomerDocumentPanel({ app, canDownload, canDownloadQuotation, documentTypes }) {
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [moneyReceiptAmount, setMoneyReceiptAmount] = useState("22000");

  const download = async (type, format) => {
    setDownloading(`${type}-${format}`);
    setError("");
    setMessage("");
    try {
      await downloadCustomerDocument(app.id, type, format, app.full_name || app.name, type === "money-receipt" ? moneyReceiptAmount : undefined);
      setMessage(`${type[0].toUpperCase()}${type.slice(1)} ${format.toUpperCase()} downloaded.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading("");
    }
  };

  const labels = { agreement: "Agreement", quotation: "Quotation", invoice: "Invoice", "money-receipt": "Money Receipt" };
  const customerName = app.full_name || app.name || "Customer";

  return <section className="mt-6 w-full min-w-0 overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-sm">
    <div className="flex min-w-0 flex-col items-start justify-between gap-3 border-b border-navy/10 bg-gradient-to-r from-amber-soft/70 to-white px-4 py-4 sm:flex-row sm:gap-4 sm:px-6 sm:py-5">
      <div className="flex min-w-0 items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-amber shadow-sm sm:h-12 sm:w-12"><FileText size={22} /></span><div className="min-w-0"><h3 className="text-lg font-extrabold text-navy">Customer Documents</h3><p className="mt-1 text-sm text-muted">Agreement, quotation, invoice and money receipt are available for download.</p></div></div>
      <span className="max-w-full break-words rounded-xl border border-navy/10 bg-white px-3 py-1.5 text-xs font-semibold text-navy sm:rounded-full">For: {customerName}</span>
    </div>
    {documentTypes.length > 0 && <div className="grid min-w-0 grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">{documentTypes.map((type) => {
      const permitted = type === "quotation" ? canDownloadQuotation || canDownload : canDownload;
      return <article key={type} className="min-w-0 rounded-xl border border-navy/10 bg-white p-3 transition hover:border-amber/50 hover:shadow-sm sm:p-4">
        <div className="mb-4 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-soft text-amber"><FileText size={16} /></span><h4 className="font-bold text-navy">{labels[type] || type}</h4></div>
        {type === "money-receipt" && <label className="mb-3 block text-xs font-semibold text-muted">Receipt amount (₹)
          <input type="number" min="1" step="1" value={moneyReceiptAmount} onChange={(event) => setMoneyReceiptAmount(event.target.value)} className="mt-1 w-full rounded-lg border border-navy/15 bg-offwhite px-3 py-2.5 text-sm font-bold text-navy outline-none focus:border-amber" />
          <span className="mt-1 block text-[11px] font-normal">Default ₹22,000; change this for a custom receipt amount.</span>
        </label>}
        <div className="grid grid-cols-2 gap-2">{[["pdf", "PDF"], ["docx", "Word"]].map(([format, label]) => <button key={format} type="button" disabled={Boolean(downloading) || !permitted} onClick={() => download(type, format)} className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy/10 bg-offwhite px-3 py-2.5 text-xs font-bold text-navy hover:border-amber hover:bg-amber-soft disabled:cursor-not-allowed disabled:opacity-50"><Download size={14} />{downloading === `${type}-${format}` ? "Preparing…" : label}</button>)}</div>
        <p className="mt-3 truncate text-[11px] text-muted" title={`${customerName}-${type}`} >{customerName} · {labels[type] || type}</p>
      </article>;
    })}</div>}
    {(message || error) && <div className="px-5 pb-5 sm:px-6">{message && <p role="status" className="text-sm font-semibold text-emerald-700">{message}</p>}{error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}</div>}
  </section>;
}
