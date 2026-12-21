import { useEffect, useState } from "react";
import { Clock3, IdCard, Loader2, MapPin, UserRound } from "lucide-react";
import ProfileIdentityCard from "./ProfileIdentityCard";
import { getPartnerSalesExecutiveHistory } from "../services/api";

const dateText = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function PartnerSalesExecutiveHistory({ partnerId, partnerName }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return <section className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex flex-wrap items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-soft text-navy"><Clock3 size={20}/></span>
      <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold text-navy">Sales Executive ID Card History</h2><p className="mt-1 text-sm text-muted">All cards created by {partnerName}, including archived cards, creator and issue/expiry dates.</p></div>
      <span className="rounded-full bg-navy/5 px-3 py-1 text-xs font-bold text-navy">{items.length} {items.length === 1 ? "record" : "records"}</span>
    </div>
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
