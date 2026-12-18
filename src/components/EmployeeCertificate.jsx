import { useEffect, useRef, useState } from "react";
import { Award, Download, Loader2, X } from "lucide-react";

const WIDTH = 1536;
const HEIGHT = 1024;
const NAVY = "#09265a";
const BLUE = "#123f81";
const GOLD = "#f5b41b";
const PALE_GOLD = "#fff0c1";
const SIGNATORY = "Uttam Kumar Dalai";

const filenamePart = (value, fallback) => String(value || fallback)
  .normalize("NFKD")
  .replace(/[^a-zA-Z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .toLowerCase() || fallback;

async function safeImage(url) {
  if (!url) return null;
  try {
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function drawCertificate(person, logo) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the certificate image.");

  const line = (x1, y1, x2, y2, color, width = 2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const star = (cx, cy, outer, inner, color) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? inner : outer;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  const drawMedal = (cx, cy, radius) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = NAVY;
    ctx.beginPath(); ctx.arc(0, 0, radius + 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 13; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, radius + 3, 0, Math.PI * 2); ctx.stroke();
    const points = 48;
    ctx.beginPath();
    for (let i = 0; i < points; i += 1) {
      const angle = (i / points) * Math.PI * 2;
      const r = i % 2 ? radius + 15 : radius + 32;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.fillStyle = NAVY; ctx.fill();
    ctx.strokeStyle = "#ffe38a"; ctx.lineWidth = 4; ctx.stroke();
    // Trophy and laurel mark.
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(-48, -45); ctx.lineTo(48, -45); ctx.lineTo(38, 15); ctx.quadraticCurveTo(0, 55, -38, 15); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 13; ctx.strokeStyle = GOLD;
    ctx.beginPath(); ctx.arc(-48, -24, 24, Math.PI / 2, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(48, -24, 24, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillRect(-9, 20, 18, 42); ctx.fillRect(-35, 59, 70, 13);
    star(0, 100, 18, 8, GOLD);
    ctx.restore();
  };

  ctx.fillStyle = "#fffefa"; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // Subtle paper texture, clipped inside the certificate border.
  ctx.save(); ctx.beginPath(); ctx.rect(35, 35, WIDTH - 70, HEIGHT - 70); ctx.clip();
  ctx.strokeStyle = "rgba(9,38,90,.035)"; ctx.lineWidth = 1;
  for (let x = -HEIGHT; x < WIDTH; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, 35); ctx.lineTo(x + HEIGHT, HEIGHT - 35); ctx.stroke();
  }
  ctx.restore();

  // Bold company-color frame and corner ribbons.
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, 38, HEIGHT); ctx.fillRect(0, 0, WIDTH, 24); ctx.fillRect(0, HEIGHT - 30, WIDTH, 30);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 10; ctx.strokeRect(50, 42, WIDTH - 100, HEIGHT - 84);
  ctx.strokeStyle = NAVY; ctx.lineWidth = 3; ctx.strokeRect(68, 60, WIDTH - 136, HEIGHT - 120);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(286, 0); ctx.lineTo(38, 248); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(WIDTH, 0); ctx.lineTo(WIDTH - 235, 0); ctx.lineTo(WIDTH, 235); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(38, HEIGHT); ctx.lineTo(285, HEIGHT); ctx.lineTo(38, HEIGHT - 247); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(WIDTH, HEIGHT); ctx.lineTo(WIDTH - 250, HEIGHT); ctx.lineTo(WIDTH, HEIGHT - 250); ctx.closePath(); ctx.fill();

  if (logo) {
    const scale = Math.min(620 / logo.width, 125 / logo.height);
    ctx.drawImage(logo, WIDTH / 2 - (logo.width * scale) / 2, 48, logo.width * scale, logo.height * scale);
  } else {
    ctx.textAlign = "center"; ctx.fillStyle = NAVY; ctx.font = "900 54px Arial";
    ctx.fillText("MANYATA", WIDTH / 2, 115);
    ctx.font = "600 22px Arial"; ctx.fillText("TRANSFORMING ENERGY SOLUTIONS", WIDTH / 2, 151);
  }
  line(310, 184, 1226, 184, GOLD, 5);

  // Side rosette and hanging ribbons echo the award seal in the reference.
  ctx.fillStyle = BLUE;
  ctx.beginPath(); ctx.moveTo(138, 562); ctx.lineTo(256, 583); ctx.lineTo(286, 773); ctx.lineTo(225, 725); ctx.lineTo(178, 805); ctx.closePath(); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(105, 562); ctx.lineTo(218, 583); ctx.lineTo(248, 763); ctx.lineTo(210, 713); ctx.lineTo(158, 785); ctx.closePath(); ctx.fill();
  drawMedal(190, 487, 104);

  // Certificate title ribbon.
  ctx.fillStyle = BLUE; ctx.fillRect(340, 210, 870, 112);
  ctx.fillStyle = NAVY;
  ctx.beginPath(); ctx.moveTo(340, 210); ctx.lineTo(285, 236); ctx.lineTo(340, 270); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1210, 210); ctx.lineTo(1265, 236); ctx.lineTo(1210, 270); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.strokeRect(354, 219, 842, 94);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#ffffff";
  ctx.font = "bold 72px Georgia"; ctx.fillText("Employee Certificate", 775, 266);
  star(309, 266, 19, 9, GOLD); star(1242, 266, 19, 9, GOLD);

  ctx.fillStyle = NAVY; ctx.font = "600 26px Arial"; ctx.letterSpacing = "5px";
  ctx.fillText("THIS CERTIFICATE IS PROUDLY PRESENTED TO", 775, 362);
  ctx.letterSpacing = "0px";
  line(398, 362, 520, 362, GOLD, 3); line(1030, 362, 1152, 362, GOLD, 3);

  const name = String(person?.name || "Employee").trim();
  let nameSize = 86;
  ctx.font = `italic 700 ${nameSize}px "Brush Script MT", "Segoe Script", cursive`;
  while (nameSize > 48 && ctx.measureText(name).width > 970) {
    nameSize -= 2; ctx.font = `italic 700 ${nameSize}px "Brush Script MT", "Segoe Script", cursive`;
  }
  ctx.fillStyle = NAVY; ctx.fillText(name, 775, 443);
  line(505, 503, 1045, 503, GOLD, 3); star(775, 503, 20, 9, GOLD);

  ctx.fillStyle = NAVY; ctx.font = "28px Georgia";
  ctx.fillText("In recognition of your hard work, dedication and valuable contribution", 835, 552);
  ctx.fillText("to the success of Manyata Enterprises.", 835, 591);
  ctx.fillText("Your commitment and positive attitude inspire us all.", 835, 630);
  ctx.font = "bold 34px Georgia"; ctx.fillText("Keep up the great work!", 835, 675);
  star(780, 721, 19, 8, GOLD); star(825, 721, 16, 7, GOLD); star(745, 721, 16, 7, GOLD);

  // Employee identity strip.
  const details = [
    ["Emp ID", String(person?.id || "—")],
    ["Designation", String(person?.designation || "Employee")],
  ];
  ctx.beginPath(); ctx.roundRect(380, 744, 1000, 76, 20); ctx.fillStyle = PALE_GOLD; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "left"; ctx.fillStyle = NAVY; ctx.font = "bold 25px Arial";
  ctx.fillText(`${details[0][0]}:  ${details[0][1]}`, 424, 791);
  line(815, 762, 815, 802, NAVY, 2);
  ctx.fillText(`${details[1][0]}:  ${details[1][1]}`, 850, 791);

  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date()).replaceAll("/", "-");
  // Issue date block.
  ctx.textAlign = "left"; ctx.fillStyle = NAVY;
  ctx.font = "bold 24px Arial"; ctx.fillText("DATE OF ISSUE", 372, 875);
  line(372, 888, 566, 888, NAVY, 2);
  ctx.font = "bold 29px Arial"; ctx.fillText(issueDate, 372, 927);

  // Gold seal.
  drawMedal(774, 883, 61);

  // Authorized signatory.
  line(1080, 891, 1410, 891, NAVY, 2);
  ctx.textAlign = "center"; ctx.fillStyle = NAVY;
  ctx.font = 'italic 700 43px "Brush Script MT", "Segoe Script", cursive';
  ctx.fillText(SIGNATORY, 1245, 871);
  ctx.font = "bold 25px Arial"; ctx.fillText(SIGNATORY, 1245, 925);
  ctx.font = "19px Arial"; ctx.fillText("Authorized Signatory · Manyata Enterprises", 1245, 951);

  // Footer band.
  ctx.fillStyle = NAVY; ctx.fillRect(38, 965, WIDTH - 38, 59);
  line(150, 994, 390, 994, "#ffffff", 2); line(1214, 994, 1454, 994, "#ffffff", 2);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = "bold 23px Arial"; ctx.letterSpacing = "7px";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", 800, 1002); ctx.letterSpacing = "0px";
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
  object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 768 512] /Resources << /XObject << /Certificate 4 0 R >> >> /Contents 5 0 R >>`);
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
    safeImage(`${window.location.origin}/logo.png`)
      .then((logo) => {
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
