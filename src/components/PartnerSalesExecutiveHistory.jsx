import { useEffect, useState } from "react";
import { BadgePlus, Clock3, IdCard, Loader2, MapPin, UserRound } from "lucide-react";
import ProfileIdentityCard from "./ProfileIdentityCard";
import { createPartnerSalesExecutive, getPartnerSalesExecutiveHistory } from "../services/api";

const dateText = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const inputClass = "mt-1 w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-amber focus:ring-2 focus:ring-amber/20";
const blankForm = { name: "", email: "", phone: "", designation: "Sales Executive", state: "", district: "", city: "", address: "", photoDataUrl: "" };

const readPhoto = (file) => new Promise((resolve, reject) => {
  if (!file) return resolve("");
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) return reject(new Error("This photo format is not supported. Choose a JPG, PNG, or WebP image."));
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      if (file.size <= 1024 * 1024) return resolve(String(reader.result || ""));
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      let quality = 0.86; let output = canvas.toDataURL("image/jpeg", quality);
      while (output.length > 1_350_000 && quality > 0.45) { quality -= 0.1; output = canvas.toDataURL("image/jpeg", quality); }
      if (output.length > 1_350_000) return reject(new Error("This photo is still too large after compression. Choose a smaller image."));
      resolve(output);
    } catch { reject(new Error("Could not process this photo. Try a JPG or PNG image.")); }
  };
  reader.onerror = () => reject(new Error("Could not read the selected photo."));
  reader.readAsDataURL(file);
});

export default function PartnerSalesExecutiveHistory({ partnerId, partnerName }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getPartnerSalesExecutiveHistory(partnerId).then((response) => {
      if (!active) return;
      const records = response.data.items || [];
      setItems(records);
      setSelected(records[0] || null);
    }).catch((err) => active && setError(err.message || "Could not load Sales Executive ID card history.")).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [partnerId]);

  const createCard = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await createPartnerSalesExecutive(partnerId, form);
      const item = response.data.item;
      setItems((current) => [item, ...current]);
      setSelected(item);
      setForm(blankForm);
      formElement.reset();
      setNotice(`ID card created for ${item.name}; valid for one year.`);
    } catch (err) { setError(err.message || "Could not create the Sales Executive card."); }
    finally { setSaving(false); }
  };

  return <section className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex flex-wrap items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-soft text-navy"><Clock3 size={20}/></span>
      <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold text-navy">Sales Executive ID Card History</h2><p className="mt-1 text-sm text-muted">All cards created by {partnerName}, including archived cards, creator and issue/expiry dates.</p></div>
      <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-bold text-navy">{items.length} {items.length === 1 ? "record" : "records"}</span>
    </div>
    <form onSubmit={createCard} className="mb-4 rounded-2xl border border-amber/30 bg-amber-50/40 p-4">
      <div className="mb-3 flex items-center gap-2 font-bold text-navy"><BadgePlus size={18} className="text-amber"/>Create a card as Owner / HR</div>
      <p className="mb-3 text-xs text-muted">This card will belong to {partnerName} and also appear in the partner dashboard if Sales Executive ID Cards access is enabled.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs font-semibold text-navy">Full name<input required minLength={2} maxLength={120} className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy">Email<input required type="email" maxLength={180} className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy">Mobile<input required inputMode="numeric" maxLength={10} className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}/></label>
        <label className="text-xs font-semibold text-navy">Designation<input className={inputClass} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy">State<select required className={inputClass} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}><option value="">Select state</option><option>Odisha</option><option>West Bengal</option><option>Other</option></select></label>
        <label className="text-xs font-semibold text-navy">District<input required maxLength={100} className={inputClass} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy">City<input required maxLength={100} className={inputClass} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy sm:col-span-2">Full address<textarea required maxLength={500} rows={2} className={inputClass} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })}/></label>
        <label className="text-xs font-semibold text-navy">Photo<input required type="file" accept="image/png,image/jpeg,image/webp" className={inputClass} onChange={async (e) => { try { setForm({ ...form, photoDataUrl: await readPhoto(e.target.files?.[0]) }); setError(""); } catch (err) { setError(err.message); e.target.value = ""; } }}/><span className="mt-1 block text-[11px] font-normal text-muted">PNG/JPG/WebP; large photos compress automatically</span></label>
      </div>
      <button disabled={saving} className="mt-3 inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"><BadgePlus size={15}/>{saving ? "Creating..." : "Create Sales Executive ID Card"}</button>
      {notice && <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-2.5 text-sm font-semibold text-emerald-800">{notice}</p>}
    </form>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <div className="flex min-h-28 items-center justify-center gap-2 text-sm text-muted"><Loader2 size={18} className="animate-spin"/>Loading history...</div>
      : items.length ? <>
        <div className="overflow-x-auto rounded-xl border border-navy/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted"><tr><th className="px-3 py-2.5">Sales Executive</th><th className="px-3 py-2.5">ID</th><th className="px-3 py-2.5">City / District</th><th className="px-3 py-2.5">Created by</th><th className="px-3 py-2.5">Issued</th><th className="px-3 py-2.5">Valid until</th><th className="px-3 py-2.5">Status</th></tr></thead>
            <tbody>{items.map((item) => <tr key={item.recordId} className={`cursor-pointer border-t border-navy/5 transition hover:bg-amber-50/60 ${selected?.recordId === item.recordId ? "bg-amber-50/50" : ""}`} onClick={() => setSelected(item)}>
              <td className="px-3 py-2.5"><span className="flex items-center gap-2 font-bold text-navy"><UserRound size={15} className="shrink-0 text-amber"/>{item.name}</span><span className="ml-5 block text-xs text-muted">{item.email}</span></td>
              <td className="px-3 py-2.5 font-mono text-xs font-semibold text-navy">{item.cardId}</td>
              <td className="px-3 py-2.5 text-navy"><span className="flex items-center gap-1.5"><MapPin size={13} className="text-amber"/>{[item.city, item.district, item.state].filter(Boolean).join(", ") || "—"}</span></td>
              <td className="px-3 py-2.5 text-navy">{item.created_by_name || "Partner account"}<span className="block text-xs text-muted">{item.created_by_login || ""}</span></td>
              <td className="px-3 py-2.5 text-navy">{dateText(item.created_at)}</td>
              <td className="px-3 py-2.5 text-navy">{dateText(item.valid_until)}</td>
              <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${item.deleted_at ? "bg-slate-100 text-slate-600" : new Date(`${String(item.valid_until).slice(0, 10)}T23:59:59`) < new Date() ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{item.deleted_at ? `Archived${item.deleted_by_name ? ` by ${item.deleted_by_name}` : ""}` : new Date(`${String(item.valid_until).slice(0, 10)}T23:59:59`) < new Date() ? "Expired" : "Active"}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
        {selected && <div className="mt-5"><div className="mb-2 flex items-center gap-2 text-sm font-bold text-navy"><IdCard size={16} className="text-amber"/>Selected card · {selected.name}</div><ProfileIdentityCard person={{ name: selected.name, id: selected.cardId, email: selected.email, phone: selected.phone, designation: selected.designation, state: selected.state, district: selected.district, city: selected.city, address: selected.address, issuedAt: selected.created_at, validUntil: selected.valid_until, photo: selected.photo_data_url, kind: "Sales Executive" }} allowDownload/></div>}
      </> : !error ? <div className="rounded-xl border border-dashed border-navy/15 bg-slate-50 px-4 py-8 text-center"><IdCard size={22} className="mx-auto text-amber"/><p className="mt-2 text-sm font-bold text-navy">No Sales Executive cards created for this partner yet.</p></div> : null}
  </section>;
}
