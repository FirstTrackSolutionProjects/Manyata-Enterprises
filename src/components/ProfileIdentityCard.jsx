import { useState } from "react";
import { Download, IdCard, MapPin, Phone, Globe, Briefcase } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { isTejashHrEmployee } from "../utils/employeeRoles";

const COMPANY_ADDRESS = "Plot No. 1176, Dagarapada, Turigadia, Khaira, Balasore - 756047, Odisha";
const COMPANY_PHONE = "+91 7008581300";

const fileToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

async function renderIdentityCards(element, mimeType) {
  const width = 740;
  const height = Math.round(width / 1.48);
  const clone = element.cloneNode(true);
  const originalNodes = [element, ...element.querySelectorAll("*")];
  const clonedNodes = [clone, ...clone.querySelectorAll("*")];
  const pseudoRules = [];

  originalNodes.forEach((original, index) => {
    const copy = clonedNodes[index];
    const computed = window.getComputedStyle(original);
    for (const property of computed) copy.style.setProperty(property, computed.getPropertyValue(property));
    copy.setAttribute("data-export-node", String(index));
    ["before", "after"].forEach((pseudo) => {
      const pseudoStyle = window.getComputedStyle(original, `::${pseudo}`);
      if (pseudoStyle.content === "none" || pseudoStyle.content === "normal") return;
      const declarations = [...pseudoStyle].map((property) => `${property}:${pseudoStyle.getPropertyValue(property)};`).join("");
      pseudoRules.push(`[data-export-node="${index}"]::${pseudo}{${declarations}}`);
    });
  });

  const pair = clone;
  Object.assign(pair.style, { display: "grid", width: `${width}px`, maxWidth: "none", margin: "0", gridTemplateColumns: "360px 360px", gap: "20px" });
  clone.querySelectorAll(".profile-id-card").forEach((card) => Object.assign(card.style, { width: "360px", maxWidth: "none", height: "auto", minHeight: "0", aspectRatio: ".72", margin: "0" }));

  const sourceImages = [...element.querySelectorAll("img")];
  const clonedImages = [...clone.querySelectorAll("img")];
  await Promise.all(sourceImages.map(async (source, index) => {
    try {
      const response = await fetch(source.currentSrc || source.src, { mode: "cors" });
      if (!response.ok) throw new Error("Image could not be loaded");
      clonedImages[index].src = await fileToDataUrl(await response.blob());
    } catch {
      clonedImages[index]?.remove();
    }
  }));

  const markup = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${pseudoRules.join("")}</style>${markup}</div></foreignObject></svg>`;
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image();
    image.src = svgUrl;
    await image.decode();
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, 0.94));
    if (!blob) throw new Error("Could not create the ID card image.");
    return blob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export default function ProfileIdentityCard({ person, className = "" }) {
  const { user } = useAuth();
  const [printing, setPrinting] = useState(false);
  const [exportError, setExportError] = useState("");
  const canDownload = user?.role === "owner" || isTejashHrEmployee(user);
  const name = person?.name || "Team Member";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "M";

  const downloadCard = (event) => {
    setExportError("");
    setPrinting(true);
    const section = event.currentTarget.closest(".profile-id-section");
    const printRoot = section?.querySelector(".profile-id-print-root");
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printRoot || !printWindow) {
      setPrinting(false);
      return;
    }
    const styles = [...section.querySelectorAll("style")].map((style) => style.outerHTML).join("");
    const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((link) => `<link rel="stylesheet" href="${link.href}">`).join("");
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${window.location.origin}/"><title>Manyata ID Card</title>${stylesheets}${styles}</head><body class="printing-profile-id">${printRoot.outerHTML}</body></html>`);
    printWindow.document.close();
    const cleanup = () => {
      setPrinting(false);
      if (!printWindow.closed) printWindow.close();
    };
    printWindow.onafterprint = cleanup;
    window.setTimeout(async () => {
      try {
        await printWindow.document.fonts.ready;
        await Promise.all([...printWindow.document.images].map((image) => image.decode().catch(() => {})));
        printWindow.focus();
        printWindow.print();
      } catch {
        cleanup();
      }
    }, 250);
    window.setTimeout(cleanup, 30000);
  };

  const downloadImage = async (format) => {
    const pair = document.querySelector(".profile-id-pair");
    if (!pair) return;
    setPrinting(true);
    setExportError("");
    try {
      const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
      const blob = await renderIdentityCards(pair, mimeType);
      const url = URL.createObjectURL(blob);
      const safeName = (person?.name || "team-member").normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "team-member";
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${safeName}-id-card.${format}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(error.message || `Could not download the ${format.toUpperCase()} ID card.`);
    } finally {
      setPrinting(false);
    }
  };

  return <section className={`profile-id-section rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
    <style>{`
      .profile-id-pair { display:grid; max-width:760px; margin:0 auto; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; }
      .profile-id-card { position:relative; aspect-ratio:.72; min-height:0; overflow:hidden; border:2px solid #0d477f; border-radius:22px; background:#fff; box-shadow:0 8px 22px rgba(12,47,86,.12); color:#102b55; }
      .profile-id-front:before,.profile-id-back:before { content:""; position:absolute; inset:0 0 auto; height:18px; background:linear-gradient(90deg,#0b4d87,#0872bd); }
      .profile-id-front:after,.profile-id-back:after { content:""; position:absolute; left:-8%; right:-8%; bottom:-40px; height:82px; border-radius:50% 50% 0 0; border-top:10px solid #f58b16; background:#0a4b82; }
      .profile-id-content { position:relative; z-index:1; padding:26px 20px 44px; }
      .profile-id-brand { display:flex; align-items:center; justify-content:center; gap:12px; color:#0b356d; text-align:left; }
      .profile-id-brand img { width:42px; height:42px; object-fit:contain; }
      .profile-id-brand strong { display:block; font-size:19px; line-height:1; letter-spacing:.04em; }
      .profile-id-brand small { display:block; margin-top:5px; color:#086ac0; font-size:9px; font-weight:800; letter-spacing:.08em; }
      .profile-id-person { display:flex; align-items:center; gap:14px; margin-top:16px; }
      .profile-id-photo { display:grid; width:78px; height:78px; flex:0 0 78px; place-items:center; overflow:hidden; border:3px solid #0b4d87; border-radius:50%; background:#fff2dc; color:#0b356d; font-size:25px; font-weight:900; }
      .profile-id-photo img { width:100%; height:100%; object-fit:cover; }
      .profile-id-name { overflow-wrap:anywhere; color:#0b356d; font-size:20px; font-weight:900; line-height:1.1; text-transform:uppercase; }
      .profile-id-role { margin-top:5px; color:#0a67b7; font-size:11px; font-weight:800; text-transform:uppercase; }
      .profile-id-fields { display:grid; gap:6px; margin-top:14px; }
      .profile-id-field { display:flex; align-items:center; gap:8px; border-bottom:1px solid #b7d6ef; padding-bottom:5px; font-size:11px; }
      .profile-id-field b { color:#086ac0; }
      .profile-id-field span { overflow-wrap:anywhere; font-weight:800; }
      .profile-id-slogan { position:absolute; z-index:2; right:12px; bottom:10px; left:12px; color:white; text-align:center; font-size:10px; font-weight:900; letter-spacing:.04em; }
      .profile-id-back .profile-id-content { padding:30px 22px 46px; }
      .profile-id-about { margin:18px 0 12px; color:#0a67c3; font-size:11px; font-weight:700; line-height:1.5; }
      .profile-id-signature-label { border-radius:999px; background:#0b4d87; padding:6px 12px; color:#fff; text-align:center; font-size:11px; font-weight:900; letter-spacing:.05em; }
      .profile-id-signature { display:table; position:relative; margin:8px auto 2px; border-bottom:2px solid #172033; padding:0 14px 2px; color:#111827; text-align:center; font-family:"Segoe Script","Brush Script MT",cursive; font-size:30px; font-style:italic; line-height:1.1; }
      .profile-id-signatory { color:#172033; text-align:center; font-size:10px; font-weight:600; }
      .profile-id-address { display:grid; gap:5px; margin-top:12px; color:white; font-size:10px; font-weight:700; line-height:1.35; }
      .profile-id-address div { display:flex; gap:8px; }
      @media (max-width: 760px) { .profile-id-pair { grid-template-columns:1fr; } .profile-id-card { width:min(100%,360px); margin:0 auto; } }
      @media print {
        body.printing-profile-id * { visibility:hidden !important; }
        body.printing-profile-id .profile-id-print-root, body.printing-profile-id .profile-id-print-root * { visibility:visible !important; }
        body.printing-profile-id .profile-id-print-root { position:fixed !important; inset:0 auto auto 50% !important; z-index:999999 !important; width:112mm !important; padding:0 !important; transform:translateX(-50%) !important; background:white !important; }
        body.printing-profile-id .profile-id-section { border:0 !important; box-shadow:none !important; }
        body.printing-profile-id .profile-id-pair { width:112mm !important; grid-template-columns:54mm 54mm !important; gap:4mm !important; }
        body.printing-profile-id .profile-id-card { width:54mm !important; height:86mm !important; min-height:86mm !important; aspect-ratio:auto !important; border-radius:4mm !important; box-shadow:none !important; print-color-adjust:exact !important; -webkit-print-color-adjust:exact !important; }
        body.printing-profile-id .profile-id-content { padding:4mm 3mm 10mm !important; }
        body.printing-profile-id .profile-id-brand strong { font-size:12pt !important; }
        body.printing-profile-id .profile-id-person { margin-top:4mm !important; }
        body.printing-profile-id .profile-id-photo { width:20mm !important; height:20mm !important; flex-basis:20mm !important; }
        body.printing-profile-id .profile-id-name { font-size:12pt !important; }
        body.printing-profile-id .profile-id-field { font-size:7pt !important; }
        body.printing-profile-id .profile-id-about,.profile-id-address { font-size:7pt !important; }
        body.printing-profile-id .profile-id-signature { font-size:17pt !important; }
        body.printing-profile-id .profile-id-download { display:none !important; }
        @page { size:A4 portrait; margin:12mm; }
      }
    `}</style>
    <div className="profile-id-print-root">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-bold text-navy">Manyata ID Card</h3><p className="text-xs text-muted">Front and back · ID: {person?.id || "—"}</p></div>
        {canDownload && <div className="profile-id-download flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-muted">Download:</span><button type="button" onClick={() => downloadImage("png")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>{printing ? "Preparing..." : "PNG"}</button><button type="button" onClick={() => downloadImage("jpg")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>JPG</button><button type="button" onClick={downloadCard} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>PDF</button></div>}
      </div>
      {exportError && <p role="alert" className="mb-3 text-xs font-semibold text-red-700">{exportError}</p>}
      <div className="profile-id-pair">
        <article className="profile-id-card profile-id-front">
          <div className="profile-id-content">
            <div className="profile-id-brand"><img src="/logo.png" alt="Manyata Enterprises"/><span><strong>MANYATA ENTERPRISES</strong><small>SOLAR TODAY · BRIGHTER TOMORROW</small></span></div>
            <div className="profile-id-person"><div className="profile-id-photo">{person?.photo ? <img src={person.photo} alt={`${name} ID photo`} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : initials}</div><div className="min-w-0"><div className="profile-id-name">{name}</div><div className="profile-id-role">{person?.kind || "Employee"}</div></div></div>
            <div className="profile-id-fields">
              <div className="profile-id-field"><IdCard size={14}/><b>ID</b><span>{person?.id || "—"}</span></div>
              {person?.phone && <div className="profile-id-field"><Phone size={14}/><b>Mobile</b><span>{person.phone}</span></div>}
              {(person?.designation || person?.department) && <div className="profile-id-field"><Briefcase size={14}/><b>Role</b><span>{[person.designation, person.department].filter(Boolean).join(" · ")}</span></div>}
              {person?.branch && <div className="profile-id-field"><MapPin size={14}/><b>Branch</b><span>{person.branch}</span></div>}
            </div>
          </div>
          <div className="profile-id-slogan">BUILDING A SUSTAINABLE TOMORROW</div>
        </article>
        <article className="profile-id-card profile-id-back">
          <div className="profile-id-content">
            <div className="profile-id-brand"><img src="/logo.png" alt="Manyata Enterprises"/><span><strong>MANYATA ENTERPRISES</strong><small>ABOUT CARD</small></span></div>
            <p className="profile-id-about">This card is the property of Manyata Enterprises. It is non-transferable and must be surrendered upon request or termination. If found, please return it to the address below.</p>
            <div className="profile-id-signature-label">AUTHORIZED SIGNATURE</div>
            <div className="profile-id-signature">Ramesh</div>
            <div className="profile-id-signatory">(Authorized Signatory)</div>
            <div className="profile-id-address"><div><MapPin size={14}/><span>{COMPANY_ADDRESS}</span></div><div><Globe size={14}/><span>www.manyataenterprises.com</span></div><div><Phone size={14}/><span>{COMPANY_PHONE}</span></div></div>
          </div>
        </article>
      </div>
    </div>
  </section>;
}
