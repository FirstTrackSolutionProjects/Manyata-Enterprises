import { useState } from "react";
import { Download, IdCard, MapPin, Phone, Globe, Briefcase } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { isTejashHrEmployee } from "../utils/employeeRoles";
import { fetchProfileImageBlob } from "../services/api";

const COMPANY_ADDRESS = "Plot No. 1176, Dagarapada, Turigadia, Khaira, Balasore - 756047, Odisha";
const COMPANY_PHONE = "+91 7008581300";

const fileToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

async function loadSafeImage(source, fetchImageBlob = null) {
  if (!source) return null;
  try {
    const blob = fetchImageBlob
      ? await fetchImageBlob(source)
      : await (async () => {
          const response = await fetch(source, { mode: "cors", credentials: "same-origin" });
          if (!response.ok) throw new Error("Image could not be loaded");
          return response.blob();
        })();
    const image = new Image();
    image.src = await fileToDataUrl(blob);
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function renderIdentityCards(person, initials, mimeType) {
  const scale = 2;
  const width = 740;
  const height = 500;
  const [logo, portrait] = await Promise.all([
    loadSafeImage(`${window.location.origin}/logo.png`),
    loadSafeImage(person?.photo, fetchProfileImageBlob),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the ID card image.");
  ctx.scale(scale, scale);

  const roundedRect = (x, y, w, h, radius, fill, stroke, lineWidth = 1) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  const wrapText = (text, x, y, maxWidth, lineHeight, maxLines = 3) => {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lineNumber = 0;
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineNumber * lineHeight);
        line = word;
        lineNumber += 1;
      } else line = candidate;
      if (lineNumber === maxLines - 1 && word !== words[words.length - 1]) return;
    });
    if (line && lineNumber < maxLines) ctx.fillText(line, x, y + lineNumber * lineHeight);
  };
  const drawBrand = (x, subtitle) => {
    if (logo) ctx.drawImage(logo, x + 143, 23, 74, 58);
    ctx.fillStyle = "#0b356d";
    ctx.textAlign = "center";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText("MANYATA", x + 180, 106);
    ctx.fillStyle = "#086ac0";
    ctx.font = "800 9px Arial, sans-serif";
    ctx.fillText(subtitle, x + 180, 120);
    ctx.textAlign = "left";
  };
  const drawCardBase = (x) => {
    roundedRect(x, 0, 360, 500, 22, "#ffffff", "#0d477f", 2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 1, 1, 358, 498, 21);
    ctx.clip();
    ctx.fillStyle = "#0b4d87";
    ctx.fillRect(x, 0, 360, 18);
    ctx.fillStyle = "#0a4b82";
    ctx.fillRect(x, 460, 360, 40);
    if (x === 0) {
      ctx.fillStyle = "#0a4b82";
      ctx.beginPath(); ctx.moveTo(x, 176); ctx.lineTo(x + 360, 176); ctx.lineTo(x + 360, 260); ctx.lineTo(x, 260); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#f58b16";
      ctx.beginPath(); ctx.moveTo(x, 176); ctx.lineTo(x + 70, 205); ctx.lineTo(x, 232); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 360, 176); ctx.lineTo(x + 290, 205); ctx.lineTo(x + 360, 232); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x, 181, 7, 47); ctx.fillRect(x + 353, 181, 7, 47);
    }
    ctx.beginPath();
    ctx.moveTo(x, 460);
    ctx.quadraticCurveTo(x + 180, 420, x + 360, 460);
    ctx.lineTo(x + 360, 468);
    ctx.quadraticCurveTo(x + 180, 430, x, 468);
    ctx.closePath();
    ctx.fillStyle = "#f58b16";
    ctx.fill();
    ctx.restore();
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  drawCardBase(0);
  drawCardBase(380);

  drawBrand(0, "TRANSFORMING ENERGY SOLUTIONS");
  if (portrait) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(180, 190, 55, 0, Math.PI * 2);
    ctx.clip();
    const ratio = Math.max(110 / portrait.width, 110 / portrait.height);
    const cropWidth = 110 / ratio;
    const cropHeight = 110 / ratio;
    ctx.drawImage(portrait, (portrait.width - cropWidth) / 2, (portrait.height - cropHeight) / 2, cropWidth, cropHeight, 125, 135, 110, 110);
    ctx.restore();
  } else {
    ctx.beginPath(); ctx.arc(180, 190, 55, 0, Math.PI * 2); ctx.fillStyle = "#fff2dc"; ctx.fill();
    ctx.fillStyle = "#0b356d"; ctx.font = "800 32px Arial"; ctx.textAlign = "center"; ctx.fillText(initials, 180, 201); ctx.textAlign = "left";
  }
  ctx.beginPath(); ctx.arc(180, 190, 55, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = "#0b4d87"; ctx.stroke();
  const cardName = person?.name || "Team Member";
  ctx.fillStyle = "#0b356d";
  ctx.textAlign = "center"; ctx.font = "900 23px Arial, sans-serif"; wrapText(cardName, 180, 278, 326, 25, 2); ctx.strokeStyle = "#c8b99a"; ctx.beginPath(); ctx.moveTo(116, 296); ctx.lineTo(244, 296); ctx.stroke(); ctx.fillStyle = "#f58b16"; ctx.beginPath(); ctx.arc(180, 296, 3, 0, Math.PI * 2); ctx.fill(); ctx.textAlign = "left";

  const fields = [
    ["ID", person?.id],
    ["Mobile", person?.phone],
    [person?.kind === "Partner" ? "Type" : "Dept", [person?.designation, person?.department].filter(Boolean).join(" Â· ") || person?.kind],
    ...(person?.bloodGroup ? [["Blood Group", person.bloodGroup]] : []),
  ].filter(([, value]) => value);
  let fieldY = 326;
  fields.forEach(([label, value]) => {
    ctx.strokeStyle = "#d4d0ca"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(74, fieldY + 11); ctx.lineTo(338, fieldY + 11); ctx.stroke(); ctx.fillStyle = "#0b356d"; ctx.beginPath(); ctx.arc(40, fieldY - 3, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = "700 8px Arial"; ctx.textAlign = "center"; ctx.fillText(label === "Mobile" ? "TEL" : label === "ID" ? "ID" : label === "Blood Group" ? "B+" : "•", 40, fieldY); ctx.textAlign = "left"; ctx.fillStyle = "#102b55"; ctx.font = "800 13px Arial"; ctx.fillText(label, 61, fieldY); ctx.font = "800 13px Arial"; wrapText(value, 158, fieldY, 180, 15, 1); fieldY += 36;
  });
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.font = "900 10px Arial, sans-serif";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", 180, 485); ctx.textAlign = "left";

  drawBrand(380, "TRANSFORMING ENERGY SOLUTIONS"); roundedRect(455, 123, 210, 32, 16, "#152855"); ctx.fillStyle = "#fff"; ctx.font = "800 12px Arial"; ctx.textAlign = "center"; ctx.fillText("ABOUT CARD", 560, 144);
  ctx.fillStyle = "#0a67c3"; ctx.font = "700 11px Arial, sans-serif";
  wrapText("This card is the property of Manyata Enterprises. This card is non-transferable and must be surrendered upon request or termination of employment. If found, please return this card to the company.", 402, 190, 315, 22, 5); ctx.strokeStyle = "#152855"; ctx.beginPath(); ctx.moveTo(412, 318); ctx.lineTo(708, 318); ctx.stroke(); roundedRect(445, 330, 230, 32, 16, "#152855");
  ctx.fillStyle = "#ffffff"; ctx.font = "900 11px Arial, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("AUTHORIZED SIGNATURE", 560, 351); ctx.fillStyle = "#111827"; ctx.font = 'italic 28px "Brush Script MT", "Segoe Script", cursive'; ctx.fillText("Uttam Kumar Dalai", 560, 405); ctx.fillStyle = "#172033"; ctx.font = "600 10px Arial"; ctx.fillText("(Authorized Signatory)", 560, 427);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffffff"; ctx.font = "700 10px Arial, sans-serif";
  wrapText(COMPANY_ADDRESS, 402, 452, 310, 12, 2); ctx.fillText("www.manyataenterprises.com  ·  +91 7008581300", 402, 483);
  ctx.textAlign = "left";

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, 0.94));
  if (!blob) throw new Error("Could not create the ID card image.");
  return blob;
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
      const blob = await renderIdentityCards(person, initials, mimeType);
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
      .profile-id-about-label { width:max-content; margin:10px auto 0; border-radius:999px; background:#152855; padding:6px 18px; color:#fff; text-align:center; font-size:11px; font-weight:900; }
      .profile-id-signature-label { border-radius:999px; background:#0b4d87; padding:6px 12px; color:#fff; text-align:center; font-size:11px; font-weight:900; letter-spacing:.05em; }
      .profile-id-signature { display:table; position:relative; margin:8px auto 2px; border-bottom:2px solid #172033; padding:0 14px 2px; color:#111827; text-align:center; font-family:"Segoe Script","Brush Script MT",cursive; font-size:30px; font-style:italic; line-height:1.1; }
      .profile-id-signatory { color:#172033; text-align:center; font-size:10px; font-weight:600; }
      .profile-id-address { display:grid; gap:5px; margin-top:12px; color:white; font-size:10px; font-weight:700; line-height:1.35; }
      .profile-id-address div { display:flex; gap:8px; }
      .profile-id-front .profile-id-content { padding:24px 20px 44px; }
      .profile-id-front { background:linear-gradient(155deg,transparent 0 36%,#f58b16 36% 39%,#0a4b82 39% 50%,transparent 50%) left center/50% 100% no-repeat,linear-gradient(205deg,transparent 0 36%,#f58b16 36% 39%,#0a4b82 39% 50%,transparent 50%) right center/50% 100% no-repeat,#fff; }
      .profile-id-front .profile-id-brand,.profile-id-back .profile-id-brand { flex-direction:column; gap:0; text-align:center; }
      .profile-id-front .profile-id-brand img,.profile-id-back .profile-id-brand img { width:74px; height:58px; }
      .profile-id-front .profile-id-brand strong,.profile-id-back .profile-id-brand strong { font-size:28px; letter-spacing:.02em; }
      .profile-id-front .profile-id-brand small,.profile-id-back .profile-id-brand small { color:#364963; font-size:9px; letter-spacing:0; }
      .profile-id-front .profile-id-person { justify-content:center; margin:12px 0 4px; }
      .profile-id-front .profile-id-photo { width:110px; height:110px; flex-basis:110px; border-width:3px; background:#f7f7f7; }
      .profile-id-front .profile-id-name { margin-top:6px; text-align:center; font-size:23px; text-transform:none; }
      .profile-id-front .profile-id-role { margin-top:4px; text-align:center; color:#152855; font-size:10px; }
      .profile-id-front .profile-id-fields { gap:5px; margin-top:14px; }
      .profile-id-front .profile-id-field { gap:8px; border-color:#d4d0ca; padding-bottom:4px; font-size:12px; }
      .profile-id-front .profile-id-field b { min-width:76px; color:#102b55; }
      .profile-id-front .profile-id-field svg { color:#fff; background:#0b356d; border-radius:50%; padding:3px; width:22px; height:22px; }
      .profile-id-back .profile-id-content { padding:24px 22px 46px; }
      .profile-id-back .profile-id-about { margin:14px 0; line-height:1.6; }
      .profile-id-back .profile-id-signature-label { margin:0 8px; border-radius:999px; background:#152855; }
      .profile-id-back .profile-id-signature { margin-top:14px; }
      .profile-id-back .profile-id-address { margin-top:14px; }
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
        <div><h3 className="font-bold text-navy">Manyata ID Card</h3><p className="text-xs text-muted">Front and back Â· ID: {person?.id || "â€”"}</p></div>
        {canDownload && <div className="profile-id-download flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-muted">Download:</span><button type="button" onClick={() => downloadImage("png")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>{printing ? "Preparing..." : "PNG"}</button><button type="button" onClick={() => downloadImage("jpg")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>JPG</button><button type="button" onClick={downloadCard} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>PDF</button></div>}
      </div>
      {exportError && <p role="alert" className="mb-3 text-xs font-semibold text-red-700">{exportError}</p>}
      <div className="profile-id-pair">
        <article className="profile-id-card profile-id-front">
          <div className="profile-id-content">
            <div className="profile-id-brand"><img src="/logo.png" alt="Manyata Enterprises"/><span><strong>MANYATA</strong><small>TRANSFORMING ENERGY SOLUTIONS</small></span></div>
            <div className="profile-id-person"><div className="profile-id-photo">{person?.photo ? <img src={person.photo} alt={`${name} ID photo`} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : initials}</div></div><div className="profile-id-name">{name}</div><div className="profile-id-role">{person?.kind || "Employee"}</div>
            <div className="profile-id-fields">
              <div className="profile-id-field"><IdCard size={14}/><b>ID</b><span>{person?.id || "â€”"}</span></div>
              {person?.phone && <div className="profile-id-field"><Phone size={14}/><b>Mobile</b><span>{person.phone}</span></div>}
              {(person?.designation || person?.department) && <div className="profile-id-field"><Briefcase size={14}/><b>{person?.kind === "Partner" ? "Type" : "Dept"}</b><span>{[person.designation, person.department].filter(Boolean).join(" · ")}</span></div>}
              {person?.bloodGroup && <div className="profile-id-field"><span>🩸</span><b>Blood Group</b><span>{person.bloodGroup}</span></div>}
            </div>
          </div>
          <div className="profile-id-slogan">BUILDING A SUSTAINABLE TOMORROW</div>
        </article>
        <article className="profile-id-card profile-id-back">
          <div className="profile-id-content">
            <div className="profile-id-brand"><img src="/logo.png" alt="Manyata Enterprises"/><span><strong>MANYATA</strong><small>TRANSFORMING ENERGY SOLUTIONS</small></span></div><div className="profile-id-about-label">ABOUT CARD</div>
            <p className="profile-id-about">This card is the property of Manyata Enterprises. It is non-transferable and must be surrendered upon request or termination. If found, please return it to the address below.</p>
            <div className="profile-id-signature-label">AUTHORIZED SIGNATURE</div>
            <div className="profile-id-signature">Uttam Kumar Dalai</div>
            <div className="profile-id-signatory">(Authorized Signatory)</div>
            <div className="profile-id-address"><div><MapPin size={14}/><span>{COMPANY_ADDRESS}</span></div><div><Globe size={14}/><span>www.manyataenterprises.com</span></div><div><Phone size={14}/><span>{COMPANY_PHONE}</span></div></div>
          </div>
        </article>
      </div>
    </div>
  </section>;
}
