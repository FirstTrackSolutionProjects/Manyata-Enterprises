import { useEffect, useRef, useState } from "react";
import { BadgePlus, IdCard, Loader2, Trash2, UserRound } from "lucide-react";
import ProfileIdentityCard from "./ProfileIdentityCard";
import { createMySalesExecutive, deleteMySalesExecutive, getMySalesExecutives } from "../services/api";

const inputClass = "mt-1 w-full rounded-xl border border-navy/15 bg-white px-3.5 py-2.5 text-sm text-navy outline-none transition focus:border-amber focus:ring-2 focus:ring-amber/25";
const emptyForm = { name: "", email: "", phone: "", designation: "Sales Executive", state: "", district: "", city: "", address: "", photoDataUrl: "" };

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

export default function PartnerSalesExecutiveCards({ defaultState = "" }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ ...emptyForm, state: defaultState });
  const formRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const response = await getMySalesExecutives();
    const next = response.data.items || [];
    setItems(next);
    setSelected((current) => next.find((item) => item.recordId === current?.recordId) || next[0] || null);
  };
  useEffect(() => {
    let active = true;
    getMySalesExecutives().then((response) => {
      if (!active) return;
      const next = response.data.items || [];
      setItems(next);
      setSelected(next[0] || null);
    }).catch((err) => active && setError(err.message || "Could not load Sales Executive cards.")).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await createMySalesExecutive(form);
      const item = response.data.item;
      setItems((current) => [item, ...current]);
      setSelected(item);
      setForm({ ...emptyForm, state: defaultState });
      formRef.current?.reset();
      setNotice("Sales Executive ID card generated. It is valid for one year from the issue date.");
    } catch (err) {
      setError(err.message || "Could not save Sales Executive details.");
    } finally { setSaving(false); }
  };

  const remove = async (item) => {
    if (!window.confirm(`Remove ${item.name}'s Sales Executive ID card?`)) return;
    setError(""); setNotice("");
    try {
      await deleteMySalesExecutive(item.recordId);
      const next = items.filter((entry) => entry.recordId !== item.recordId);
      setItems(next); setSelected(next[0] || null);
      setNotice("Sales Executive card archived. Owner / HR can still see its history.");
    } catch (err) { setError(err.message || "Could not remove this card."); }
  };

  return <section className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex flex-wrap items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-soft text-navy"><IdCard size={21}/></span>
      <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold text-navy">Sales Executive ID Cards</h2><p className="mt-1 text-sm text-muted">Add the executive’s photo, contact and address details. Cards remain valid for one year from issue.</p></div>
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Published by Owner / HR</span>
    </div>
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
    {notice && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{notice}</p>}
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(250px,.8fr)_minmax(0,1.2fr)]">
      <form ref={formRef} onSubmit={save} className="rounded-2xl border border-navy/10 bg-slate-50 p-4">
        <h3 className="mb-3 flex items-center gap-2 font-bold text-navy"><BadgePlus size={18} className="text-amber"/>Executive details</h3>
        <label className="block text-xs font-semibold text-navy">Full name<input className={inputClass} required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sales executive name"/></label>
        <label className="mt-3 block text-xs font-semibold text-navy">Email<input className={inputClass} type="email" required maxLength={180} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com"/></label>
        <label className="mt-3 block text-xs font-semibold text-navy">Mobile number<input className={inputClass} required inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="10-digit mobile number"/></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-navy">Designation<input className={inputClass} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })}/></label>
          <label className="block text-xs font-semibold text-navy">State<select className={inputClass} required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}><option value="">Select state</option><option>Odisha</option><option>West Bengal</option><option>Other</option></select></label>
          <label className="block text-xs font-semibold text-navy">District<input className={inputClass} required maxLength={100} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}/></label>
          <label className="block text-xs font-semibold text-navy">City<input className={inputClass} required maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}/></label>
        </div>
        <label className="mt-3 block text-xs font-semibold text-navy">Full address<textarea className={inputClass} required maxLength={500} rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="House, street, area and PIN code"/></label>
        <label className="mt-3 block text-xs font-semibold text-navy">Profile photo<input className={`${inputClass} file:mr-2 file:rounded-full file:border-0 file:bg-amber-soft file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-navy`} type="file" required accept="image/png,image/jpeg,image/webp" onChange={async (e) => { try { setForm({ ...form, photoDataUrl: await readPhoto(e.target.files?.[0]) }); setError(""); } catch (err) { setError(err.message); e.target.value = ""; } }}/><span className="mt-1 block font-normal text-muted">PNG, JPG or WebP · large photos are compressed automatically</span></label>
        <button type="submit" disabled={saving} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-amber px-4 py-3 text-sm font-extrabold text-navy shadow-sm transition hover:bg-amber-hover disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin"/> : <BadgePlus size={16}/>} {saving ? "Generating card..." : "Generate ID Card"}</button>
      </form>
      <div className="min-w-0">
        {loading ? <div className="flex min-h-36 items-center justify-center gap-2 text-sm text-muted"><Loader2 size={18} className="animate-spin"/>Loading cards...</div> : items.length ? <>
          <div className="mb-3 flex flex-wrap gap-2">{items.map((item) => <div key={item.recordId} className={`flex items-center gap-1 rounded-full border px-2 py-1 ${selected?.recordId === item.recordId ? "border-amber bg-amber-50" : "border-navy/10 bg-white"}`}><button type="button" onClick={() => setSelected(item)} className="max-w-48 truncate px-2 text-xs font-bold text-navy">{item.name}</button><button type="button" onClick={() => remove(item)} aria-label={`Remove ${item.name}`} className="rounded-full p-1 text-red-600 hover:bg-red-50"><Trash2 size={13}/></button></div>)}</div>
          {selected && <ProfileIdentityCard person={{ name: selected.name, id: selected.cardId, email: selected.email, phone: selected.phone, designation: selected.designation, state: selected.state, district: selected.district, city: selected.city, address: selected.address, issuedAt: selected.created_at, validUntil: selected.valid_until, photo: selected.photo_data_url, kind: "Sales Executive" }} allowDownload allowShare/>}
        </> : <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-navy/15 bg-slate-50 px-5 text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-amber shadow-sm"><UserRound size={22}/></span><h3 className="mt-3 font-bold text-navy">No Sales Executive cards yet</h3><p className="mt-1 max-w-sm text-sm text-muted">Enter an executive’s details to generate the first ID card.</p></div>}
        <p className="mt-3 text-xs leading-relaxed text-muted">Download the ID card as PNG, JPG or PDF. WhatsApp sharing uses your phone’s share menu when available.</p>
      </div>
    </div>
  </section>;
}
