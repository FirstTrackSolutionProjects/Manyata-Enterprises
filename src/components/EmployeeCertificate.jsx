import { useEffect, useRef, useState } from "react";
import { Award, Download, Loader2, X } from "lucide-react";

const WIDTH = 1536;
const HEIGHT = 1024;
const NAVY = "#09265a";
const BLUE = "#123f81";
const SIGNATORY = "Uttam Kumar Dalal";

const filenamePart = (value, fallback) => String(value || fallback)
  .normalize("NFKD")
  .replace(/[^a-zA-Z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .toLowerCase() || fallback;

async function safeImage(url) {
  try {
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) return null;
    const image = new Image();
    image.src = URL.createObjectURL(await response.blob());
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function loadScriptFont() {
  return new Promise((resolve) => {
    const finish = () => (document.fonts
      ? document.fonts.load('92px "Great Vibes"').catch(() => null).then(resolve)
      : resolve());
    if (document.getElementById("great-vibes-font")) return finish();
    const link = document.createElement("link");
    link.id = "great-vibes-font";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap";
    link.onload = finish;
    link.onerror = resolve;
    document.head.appendChild(link);
    window.setTimeout(resolve, 3500);
  });
}

function drawCertificate(person, logo) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the certificate image.");

  const name = String(person?.name || "Employee").trim();
  const empId = String(person?.user_id || person?.id || "—");
  const designation = String(person?.designation || "Employee").trim();
  const script = '"Great Vibes", "Brush Script MT", "Segoe Script", cursive';
  const sans = '"Segoe UI", Arial, sans-serif';
  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "long", year: "numeric",
  }).format(new Date());
  const gold = ctx.createLinearGradient(70, 0, 1460, HEIGHT);
  gold.addColorStop(0, "#bd8010"); gold.addColorStop(0.5, "#ffe49a"); gold.addColorStop(1, "#bd8010");
  const navy = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  navy.addColorStop(0, NAVY); navy.addColorStop(1, BLUE);
  const line = (x1, y1, x2, y2, color = gold, width = 2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const star = (x, y, outer, inner) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? inner : outer;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = gold; ctx.fill();
  };
  const fitSize = (text, start, min, maxWidth, weight, family) => {
    let size = start;
    ctx.font = `${weight} ${size}px ${family}`;
    while (size > min && ctx.measureText(text).width > maxWidth) {
      size -= 2; ctx.font = `${weight} ${size}px ${family}`;
    }
    return size;
  };

  // Warm paper, restrained double frame, and a navy / gold brand palette.
  ctx.fillStyle = "#fbfaf7"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = navy; ctx.lineWidth = 22; ctx.strokeRect(20, 20, WIDTH - 40, HEIGHT - 40);
  ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.strokeRect(43, 43, WIDTH - 86, HEIGHT - 86);
  ctx.strokeStyle = "#d9c58f"; ctx.lineWidth = 1; ctx.strokeRect(54, 54, WIDTH - 108, HEIGHT - 108);
  ctx.fillStyle = navy; ctx.fillRect(22, 22, WIDTH - 44, 16); ctx.fillRect(22, HEIGHT - 38, WIDTH - 44, 16);
  ctx.fillStyle = gold; ctx.fillRect(22, 38, WIDTH - 44, 5); ctx.fillRect(22, HEIGHT - 43, WIDTH - 44, 5);
  [75, WIDTH - 75].forEach((x) => {
    ctx.beginPath(); ctx.arc(x, 75, 9, 0, Math.PI * 2); ctx.fillStyle = gold; ctx.fill();
    ctx.beginPath(); ctx.arc(x, HEIGHT - 75, 9, 0, Math.PI * 2); ctx.fill();
  });

  // Company brand lockup uses the real logo from public/logo.png.
  if (logo) {
    const scale = Math.min(158 / logo.width, 102 / logo.height);
    ctx.drawImage(logo, 148, 92, logo.width * scale, logo.height * scale);
  }
  ctx.textAlign = "left"; ctx.fillStyle = NAVY;
  ctx.font = "800 42px Arial"; ctx.fillText("MANYATA", 326, 132);
  ctx.font = "600 19px Arial"; ctx.fillStyle = BLUE;
  ctx.fillText("TRANSFORMING ENERGY SOLUTIONS", 329, 164);
  ctx.textAlign = "right"; ctx.fillStyle = "#68778d"; ctx.font = "600 16px Arial";
  ctx.fillText("PEOPLE  |  PURPOSE  |  EXCELLENCE", 1380, 133);
  line(150, 195, 1386, 195, gold, 2); star(768, 195, 9, 4);

  // Clear reading order with generous whitespace around the recipient name.
  ctx.textAlign = "center"; ctx.fillStyle = NAVY;
  ctx.font = "700 23px Arial"; ctx.letterSpacing = "6px";
  ctx.fillText("CERTIFICATE OF APPRECIATION", 768, 255); ctx.letterSpacing = "0px";
  ctx.fillStyle = "#8a6b2d"; ctx.font = "500 20px Arial";
  ctx.fillText("PROUDLY PRESENTED TO", 768, 310);
  const nameSize = fitSize(name, 106, 52, 1130, "400", script);
  ctx.font = `${nameSize}px ${script}`; ctx.fillStyle = NAVY;
  ctx.fillText(name, 768, 416);
  // Keep ornament below even the long descenders in the script typeface.
  line(370, 476, 1166, 476, gold, 2); star(768, 476, 12, 5);

  ctx.fillStyle = "#33435e"; ctx.font = "29px Georgia, 'Times New Roman', serif";
  ctx.fillText("In recognition of your dedication, hard work and valuable contribution", 768, 535);
  ctx.fillText("to the success of Manyata Enterprises.", 768, 578);
  ctx.fillStyle = NAVY; ctx.font = "700 34px Georgia, 'Times New Roman', serif";
  ctx.fillText("Thank you for making a difference.", 768, 635);

  // Employee details have their own balanced panel and adapt to long values.
  ctx.beginPath(); ctx.roundRect(190, 682, 1156, 102, 18);
  ctx.fillStyle = "#fff4d5"; ctx.fill(); ctx.strokeStyle = "#e4c574"; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "left"; ctx.fillStyle = "#8a6b2d"; ctx.font = "700 15px Arial";
  ctx.fillText("EMPLOYEE ID", 235, 718); ctx.fillText("DESIGNATION", 804, 718);
  ctx.fillStyle = NAVY;
  ctx.font = `700 ${fitSize(empId, 27, 16, 495, "700", sans)}px ${sans}`;
  ctx.fillText(empId, 235, 756);
  ctx.font = `700 ${fitSize(designation, 27, 16, 475, "700", sans)}px ${sans}`;
  ctx.fillText(designation, 804, 756);
  line(768, 701, 768, 765, "#d9c58f", 2);

  ctx.textAlign = "left"; ctx.fillStyle = "#8a6b2d"; ctx.font = "700 17px Arial";
  ctx.fillText("DATE OF ISSUE", 235, 850);
  ctx.fillStyle = NAVY; ctx.font = "700 25px Arial"; ctx.fillText(issueDate, 235, 887);
  line(235, 903, 500, 903, "#9eabc0", 1);

  // Authorized signatory and an illustrated trophy ribbon finish the award.
  ctx.textAlign = "center"; ctx.fillStyle = NAVY;
  ctx.font = `48px ${script}`; ctx.fillText(SIGNATORY, 1120, 856);
  line(925, 871, 1315, 871, "#9eabc0", 1);
  ctx.font = "700 19px Arial"; ctx.fillText(SIGNATORY, 1120, 898);
  ctx.fillStyle = "#68778d"; ctx.font = "15px Arial";
  ctx.fillText("AUTHORIZED SIGNATORY  |  MANYATA ENTERPRISES", 1120, 923);

  // Navy and gold award ribbons sit behind a bright seal.
  ctx.beginPath(); ctx.moveTo(739, 906); ctx.lineTo(758, 914); ctx.lineTo(749, 958); ctx.lineTo(730, 946); ctx.lineTo(718, 960); ctx.closePath();
  ctx.fillStyle = navy; ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(797, 906); ctx.lineTo(778, 914); ctx.lineTo(787, 958); ctx.lineTo(806, 946); ctx.lineTo(818, 960); ctx.closePath();
  ctx.fillStyle = navy; ctx.fill(); ctx.strokeStyle = gold; ctx.stroke();
  ctx.beginPath(); ctx.arc(768, 866, 57, 0, Math.PI * 2); ctx.fillStyle = "#fffaf0"; ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(768, 866, 47, 0, Math.PI * 2); ctx.strokeStyle = "#e7d39c"; ctx.lineWidth = 1.5; ctx.stroke();
  // Cup bowl, handles, stem and base, all drawn as vector paths for crisp PNG/PDF output.
  ctx.fillStyle = gold; ctx.strokeStyle = "#a66e08"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(744, 840); ctx.lineTo(792, 840); ctx.lineTo(787, 859);
  ctx.quadraticCurveTo(768, 879, 749, 859); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(742, 847, 9, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(794, 847, 9, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.fillRect(764, 872, 8, 11); ctx.fillRect(754, 883, 28, 5);
  ctx.beginPath(); ctx.roundRect(749, 889, 38, 7, 3); ctx.fill();
  ctx.fillStyle = NAVY; ctx.font = "700 10px Arial"; ctx.fillText("EXCELLENCE", 768, 907);

  // A slim footer rule anchors the motto without crowding the award seal.
  line(110, 958, 1426, 958, gold, 1.5);
  ctx.fillStyle = "#68778d"; ctx.font = "600 14px Arial";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", 768, 978);
  return { canvas, issueDate };
}

async function toBlob(canvas, type, quality) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error("Could not create the certificate file.");
  return blob;
}

async function createCertificatePdf(canvas) {
  const jpeg = await toBlob(canvas, "image/jpeg", 0.96);
  const imageBytes = new Uint8Array(await jpeg.arrayBuffer());
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = Array(6).fill(0);
  let length = 0;
  const append = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes); length += bytes.length;
  };
  const object = (id, body) => { offsets[id] = length; append(`${id} 0 obj\n${body}\nendobj\n`); };
  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 768 512] /Resources << /XObject << /Certificate 4 0 R >> >> /Contents 5 0 R >>");
  offsets[4] = length;
  append(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${WIDTH} /Height ${HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`);
  append(imageBytes); append("\nendstream\nendobj\n");
  const content = "q\n768 0 0 512 0 0 cm\n/Certificate Do\nQ\n";
  object(5, `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}endstream`);
  const xrefOffset = length;
  append(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

export default function EmployeeCertificate({ employee, onClose }) {
  const canvasRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const employeeName = employee?.name || "Employee";
  const filename = `${filenamePart(employeeName, "employee")}-${filenamePart(employee?.user_id, "employee-id")}-certificate`;

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    Promise.all([safeImage(`${window.location.origin}/logo.png`), loadScriptFont()])
      .then(([logo]) => {
        if (!active) return;
        const result = drawCertificate(employee, logo);
        canvasRef.current = result.canvas;
        setIssueDate(result.issueDate);
        setPreviewUrl(result.canvas.toDataURL("image/png"));
      })
      .catch((err) => { if (active) setError(err.message || "Could not prepare the employee certificate."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [employee]);

  const download = async (format) => {
    if (!canvasRef.current) return;
    setDownloading(format); setError("");
    try {
      const blob = format === "pdf"
        ? await createCertificatePdf(canvasRef.current)
        : await toBlob(canvasRef.current, "image/png");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `${filename}.${format}`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || `Could not download the ${format.toUpperCase()} certificate.`);
    } finally { setDownloading(""); }
  };

  return <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/70 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="employee-certificate-title" className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 bg-gradient-to-r from-white to-amber-50 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-soft text-navy"><Award size={23}/></span><div><h2 id="employee-certificate-title" className="font-black text-navy">Employee Certificate</h2><p className="text-xs text-muted">{employeeName} · {employee?.user_id || "—"} · Issued {issueDate || "today"}</p></div></div>
        <div className="flex items-center gap-2"><button type="button" onClick={() => download("png")} disabled={loading || Boolean(downloading)} className="inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2.5 text-xs font-bold text-navy disabled:opacity-50"><Download size={15}/>{downloading === "png" ? "Preparing…" : "Download PNG"}</button><button type="button" onClick={() => download("pdf")} disabled={loading || Boolean(downloading)} className="inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><Download size={15}/>{downloading === "pdf" ? "Preparing…" : "Download PDF"}</button><button type="button" onClick={onClose} className="rounded-full border border-navy/15 p-2 text-navy" aria-label="Close certificate"><X size={18}/></button></div>
      </header>
      <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-3 sm:p-6">
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {loading ? <div className="flex min-h-72 items-center justify-center gap-3 text-sm font-semibold text-muted"><Loader2 className="animate-spin"/>Preparing certificate…</div> : previewUrl && <img src={previewUrl} alt={`Employee certificate for ${employeeName}`} className="mx-auto h-auto w-full rounded-xl bg-white shadow-xl" />}
      </div>
    </section>
  </div>;
}
