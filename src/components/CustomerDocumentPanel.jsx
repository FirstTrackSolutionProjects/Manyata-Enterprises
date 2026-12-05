import { useState } from "react";
import { Download, FileText } from "lucide-react";
import { downloadCustomerDocument } from "../services/api";

export default function CustomerDocumentPanel({ app, canDownload, canDownloadQuotation, documentTypes }) {
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const download = async (type, format) => {
    setDownloading(`${type}-${format}`);
    setError("");
    setMessage("");
    try {
      await downloadCustomerDocument(app.id, type, format);
      setMessage(`${type[0].toUpperCase()}${type.slice(1)} ${format.toUpperCase()} downloaded.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading("");
    }
  };

  return <section className="mt-6 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-soft text-amber"><FileText size={21} /></span><div><h3 className="text-lg font-extrabold text-navy">Customer Agreement, Quotation & Invoice</h3><p className="mt-1 text-sm text-muted">Download customer named documents in the supplied template format. Customer details are filled from this application automatically.</p></div></div>
    {documentTypes.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-3">{documentTypes.map((type) => <div key={type} className="rounded-xl border border-navy/10 p-3"><p className="mb-2 font-semibold capitalize text-navy">{type}</p><div className="flex gap-2">{["pdf", "docx"].map((format) => <button key={format} type="button" disabled={Boolean(downloading) || (type === "quotation" ? !canDownloadQuotation && !canDownload : !canDownload)} onClick={() => download(type, format)} className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-2 text-xs font-bold uppercase text-navy disabled:opacity-50"><Download size={13} />{downloading === `${type}-${format}` ? "..." : format}</button>)}</div></div>)}</div>}
    {message && <p className="mt-3 text-sm font-semibold text-emerald-700">{message}</p>}{error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
  </section>;
}
