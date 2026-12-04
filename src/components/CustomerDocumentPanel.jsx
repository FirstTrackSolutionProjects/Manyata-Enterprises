import { useEffect, useState } from "react";
import { Download, FileText, Plus, Save, Trash2 } from "lucide-react";
import { downloadCustomerDocument, saveCustomerDocumentData } from "../services/api";

const today = () => new Date().toISOString().slice(0, 10);
const inputClass = "mt-1 w-full rounded-xl border border-navy/15 bg-white px-3 py-2.5 text-sm text-navy focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/25";
const labelClass = "text-xs font-semibold text-muted";
const blank = (app) => ({
  discomName: "",
  agreementDate: today(),
  quotationDate: today(),
  quotationValidUntil: today(),
  invoiceNumber: `MNY-${app.application_no || app.id}`,
  invoiceDate: today(),
  moduleMake: "",
  moduleWattage: "",
  moduleEfficiency: "",
  inverterMake: "",
  items: [{ description: "Solar rooftop system and installation", quantity: 1, unit: "system", rate: 0 }],
  amountPaid: 0,
  paymentTerms: "",
});

export default function CustomerDocumentPanel({ app, canEdit, canDownload, canDownloadQuotation, documentTypes, onSaved }) {
  const [data, setData] = useState(() => {
    let existing = app.commercial_document_data;
    if (typeof existing === "string") { try { existing = JSON.parse(existing); } catch { existing = null; } }
    return { ...blank(app), ...(existing || {}) };
  });
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let existing = app.commercial_document_data;
    if (typeof existing === "string") { try { existing = JSON.parse(existing); } catch { existing = null; } }
    setData({ ...blank(app), ...(existing || {}) });
  }, [app.id, app.commercial_document_data]);

  const set = (key, value) => setData((current) => ({ ...current, [key]: value }));
  const updateItem = (index, key, value) => setData((current) => ({ ...current, items: current.items.map((item, i) => i === index ? { ...item, [key]: value } : item) }));
  const save = async () => {
    setSaving(true); setError(""); setMessage("");
    try {
      const payload = { ...data, items: data.items.map((item) => ({ ...item, quantity: Number(item.quantity), rate: Number(item.rate) })), amountPaid: Number(data.amountPaid || 0) };
      const response = await saveCustomerDocumentData(app.id, payload);
      setData({ ...payload, ...(response?.data?.application?.commercial_document_data || {}) });
      setMessage("Document details saved.");
      await onSaved?.();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  const download = async (type, format) => {
    setDownloading(`${type}-${format}`); setError(""); setMessage("");
    try { await downloadCustomerDocument(app.id, type, format); setMessage(`${type} ${format.toUpperCase()} downloaded.`); }
    catch (err) { setError(err.message); }
    finally { setDownloading(""); }
  };
  const field = (label, key, type = "text", required = true) => <label className={labelClass}>{label}{required && " *"}<input className={inputClass} type={type} value={data[key] ?? ""} onChange={(event) => set(key, event.target.value)} disabled={!canEdit} /></label>;

  return <section className="mt-6 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-soft text-amber"><FileText size={21} /></span><div><h3 className="text-lg font-extrabold text-navy">Customer Agreement, Quotation & Invoice</h3><p className="mt-1 text-sm text-muted">Enter the customer’s approved system, DISCOM and payment details. Saved data is used to create customer-named PDF and Word files.</p></div></div>

    {canEdit && <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {field("Customer’s DISCOM", "discomName")}{field("Agreement date", "agreementDate", "date")}{field("Quotation date", "quotationDate", "date")}{field("Quotation valid until", "quotationValidUntil", "date")}{field("Invoice number", "invoiceNumber")}{field("Invoice date", "invoiceDate", "date")}{field("Solar module make", "moduleMake")}{field("Module wattage (Wp)", "moduleWattage")}{field("Module efficiency", "moduleEfficiency")}{field("Inverter make", "inverterMake")}
    </div>}

    {canEdit && <div className="mt-6"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold text-navy">Quotation / invoice line items</h4><button type="button" className="inline-flex items-center gap-1 rounded-full border border-navy/15 px-3 py-2 text-xs font-bold text-navy" onClick={() => setData((current) => ({ ...current, items: [...current.items, { description: "", quantity: 1, unit: "Nos", rate: 0 }] }))}><Plus size={14} />Add item</button></div>
      <div className="space-y-3">{data.items.map((item, index) => <div key={index} className="grid gap-3 rounded-xl bg-offwhite p-3 sm:grid-cols-2 lg:grid-cols-[minmax(180px,2fr)_minmax(75px,.6fr)_minmax(80px,.7fr)_minmax(110px,1fr)_36px]">
        <label className={labelClass}>Description<input className={inputClass} value={item.description} onChange={(e) => updateItem(index, "description", e.target.value)} /></label><label className={labelClass}>Quantity<input className={inputClass} type="number" min="0.01" step="0.01" value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} /></label><label className={labelClass}>Unit<input className={inputClass} value={item.unit} onChange={(e) => updateItem(index, "unit", e.target.value)} /></label><label className={labelClass}>Rate (INR)<input className={inputClass} type="number" min="0" step="0.01" value={item.rate} onChange={(e) => updateItem(index, "rate", e.target.value)} /></label><button type="button" aria-label="Remove item" disabled={data.items.length <= 1} onClick={() => setData((current) => ({ ...current, items: current.items.filter((_, i) => i !== index) }))} className="mt-5 grid h-9 w-9 place-items-center rounded-full text-red-600 disabled:opacity-30"><Trash2 size={16} /></button>
      </div>)}</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className={labelClass}>Amount already paid (INR)<input className={inputClass} type="number" min="0" step="0.01" value={data.amountPaid} onChange={(e) => set("amountPaid", e.target.value)} /></label><label className={labelClass}>Payment terms<textarea className={inputClass} rows="2" value={data.paymentTerms} onChange={(e) => set("paymentTerms", e.target.value)} /></label></div>
      <button type="button" onClick={save} disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"><Save size={16} />{saving ? "Saving…" : "Save document details"}</button>
    </div>}

    {documentTypes.length > 0 && <div className="mt-6 border-t border-navy/10 pt-5"><h4 className="font-bold text-navy">Download customer files</h4><div className="mt-3 grid gap-3 sm:grid-cols-3">{documentTypes.map((type) => <div key={type} className="rounded-xl border border-navy/10 p-3"><p className="mb-2 font-semibold capitalize text-navy">{type}</p><div className="flex gap-2">{["pdf", "docx"].map((format) => <button key={format} type="button" disabled={Boolean(downloading)} onClick={() => download(type, format)} className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-2 text-xs font-bold uppercase text-navy disabled:opacity-50"><Download size={13} />{downloading === `${type}-${format}` ? "…" : format}</button>)}</div></div>)}</div></div>}
    {message && <p className="mt-3 text-sm font-semibold text-emerald-700">{message}</p>}{error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
    {!canEdit && !canDownload && !canDownloadQuotation && <p className="mt-4 text-sm text-muted">The Owner must grant application edit, download, or quotation access to see and manage these files.</p>}
  </section>;
}
