import { useEffect, useRef, useState } from "react";
import { Award, Download, Loader2, X } from "lucide-react";

const WIDTH = 1536;
const HEIGHT = 1024;
const NAVY = "#09265a";
const BLUE = "#123f81";
const INK = "#33435e";
const GOLD_TEXT = "#8a6b2d";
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

function loadFonts() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (!document.fonts) return resolve();
      Promise.all([
        document.fonts.load('96px "Great Vibes"'),
        document.fonts.load('800 60px "Playfair Display"'),
        document.fonts.load('700 30px "Playfair Display"'),
        document.fonts.load('italic 400 28px "Playfair Display"'),
        document.fonts.load('400 28px "Playfair Display"'),
      ]).catch(() => null).then(resolve);
    };
    if (document.getElementById("certificate-fonts")) return finish();
    const link = document.createElement("link");
    link.id = "certificate-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,700;0,800;1,400&display=swap";
    link.onload = finish;
    link.onerror = finish;
    document.head.appendChild(link);
    window.setTimeout(finish, 3500);
  });
}

function drawCertificate(person, logo) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the certificate image.");

  const name = String(person?.name || "Employee").trim();
  const empId = String(person?.user_id || person?.id || "—").trim();
  const designation = String(person?.designation || "Employee").trim();
  const script = '"Great Vibes", "Brush Script MT", "Segoe Script", cursive';
  const serif = '"Playfair Display", Georgia, "Times New Roman", serif';
  const sans = '"Segoe UI", Arial, sans-serif';
  const CX = WIDTH / 2;
  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "long", year: "numeric",
  }).format(new Date());

  // ---------- Palette & helpers ----------
  const gold = ctx.createLinearGradient(70, 0, 1460, HEIGHT);
  gold.addColorStop(0, "#b8760c"); gold.addColorStop(0.35, "#f4d27a");
  gold.addColorStop(0.55, "#ffeeb4"); gold.addColorStop(0.8, "#d9a22f"); gold.addColorStop(1, "#b8760c");
  const navy = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  navy.addColorStop(0, "#071d45"); navy.addColorStop(0.5, BLUE); navy.addColorStop(1, "#071d45");

  const line = (x1, y1, x2, y2, color = gold, width = 2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const diamond = (x, y, r, color = gold) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  const star = (x, y, outer, inner, points = 5) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / points;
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
  // Fading gold rule with a diamond in the middle.
  const ornamentRule = (x1, x2, y, r = 6) => {
    const grad = ctx.createLinearGradient(x1, 0, x2, 0);
    grad.addColorStop(0, "rgba(212,160,48,0)"); grad.addColorStop(0.3, "#d4a030");
    grad.addColorStop(0.5, "#ffe49a"); grad.addColorStop(0.7, "#d4a030"); grad.addColorStop(1, "rgba(212,160,48,0)");
    line(x1, y, x2, y, grad, 2);
    diamond((x1 + x2) / 2, y, r);
  };
  const goldText = (text, x, y, width) => {
    const g = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
    g.addColorStop(0, "#9a6408"); g.addColorStop(0.3, "#d9a22f"); g.addColorStop(0.5, "#f7dd8b");
    g.addColorStop(0.7, "#d9a22f"); g.addColorStop(1, "#9a6408");
    ctx.fillStyle = g; ctx.fillText(text, x, y);
  };

  // ---------- Paper, guilloche watermark, logo watermark ----------
  const paper = ctx.createRadialGradient(CX, 500, 80, CX, 500, 900);
  paper.addColorStop(0, "#fffefa"); paper.addColorStop(0.7, "#fbf8ef"); paper.addColorStop(1, "#f1e9d3");
  ctx.fillStyle = paper; ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.beginPath(); ctx.rect(54, 54, WIDTH - 108, HEIGHT - 108); ctx.clip();
  // Rosette of thin overlapping ellipses (security-print look).
  ctx.strokeStyle = "rgba(184, 118, 12, 0.07)"; ctx.lineWidth = 1;
  for (let i = 0; i < 48; i += 1) {
    ctx.save(); ctx.translate(CX, 520); ctx.rotate((i * Math.PI) / 48);
    ctx.beginPath(); ctx.ellipse(0, 0, 640, 210, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  for (let r = 120; r <= 720; r += 40) {
    ctx.beginPath(); ctx.arc(CX, 520, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(18, 63, 129, 0.035)"; ctx.stroke();
  }
  // Sunburst rays radiating from behind the recipient name.
  for (let i = 0; i < 72; i += 1) {
    const a0 = (i * Math.PI * 2) / 72; const a1 = a0 + Math.PI / 144;
    ctx.beginPath(); ctx.moveTo(CX, 430);
    ctx.lineTo(CX + Math.cos(a0) * 900, 430 + Math.sin(a0) * 900);
    ctx.lineTo(CX + Math.cos(a1) * 900, 430 + Math.sin(a1) * 900);
    ctx.closePath(); ctx.fillStyle = "rgba(217,162,47,0.06)"; ctx.fill();
  }
  const glow = ctx.createRadialGradient(CX, 430, 20, CX, 430, 420);
  glow.addColorStop(0, "rgba(255,244,205,0.9)"); glow.addColorStop(1, "rgba(255,244,205,0)");
  ctx.fillStyle = glow; ctx.fillRect(CX - 420, 250, 840, 360);
  // Four-point sparkles scattered in the margins.
  [[130, 330, 14], [1406, 330, 14], [118, 640, 10], [1418, 640, 10], [210, 470, 8], [1326, 470, 8],
    [260, 250, 7], [1276, 250, 7], [150, 800, 9], [1386, 800, 9]].forEach(([sx, sy, sr]) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - sr); ctx.closePath();
    ctx.fillStyle = "rgba(217,162,47,0.75)"; ctx.fill();
  });
  if (logo) {
    const s = Math.min(380 / logo.width, 300 / logo.height);
    ctx.globalAlpha = 0.05;
    ctx.drawImage(logo, CX - (logo.width * s) / 2, 520 - (logo.height * s) / 2, logo.width * s, logo.height * s);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // ---------- Frame ----------
  ctx.strokeStyle = navy; ctx.lineWidth = 22; ctx.strokeRect(20, 20, WIDTH - 40, HEIGHT - 40);
  ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.strokeRect(43, 43, WIDTH - 86, HEIGHT - 86);
  ctx.strokeStyle = "#d9c58f"; ctx.lineWidth = 1; ctx.strokeRect(54, 54, WIDTH - 108, HEIGHT - 108);
  ctx.fillStyle = navy; ctx.fillRect(22, 22, WIDTH - 44, 16); ctx.fillRect(22, HEIGHT - 38, WIDTH - 44, 16);
  ctx.fillStyle = gold; ctx.fillRect(22, 38, WIDTH - 44, 5); ctx.fillRect(22, HEIGHT - 43, WIDTH - 44, 5);

  // Security-style microtext running along the gold frame.
  ctx.save();
  ctx.font = "700 7px Arial"; ctx.letterSpacing = "2px"; ctx.fillStyle = "rgba(138,107,45,0.85)";
  ctx.textAlign = "left";
  const micro = "MANYATA ENTERPRISES  •  CERTIFIED  •  ".repeat(14);
  ctx.save(); ctx.beginPath(); ctx.rect(120, 40, WIDTH - 240, 16); ctx.clip(); ctx.fillText(micro, 120, 51); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(120, HEIGHT - 56, WIDTH - 240, 16); ctx.clip(); ctx.fillText(micro, 120, HEIGHT - 46); ctx.restore();
  ctx.letterSpacing = "0px"; ctx.restore();

  // Ornate corner brackets: nested quarter arcs + a diamond.
  const corner = (x, y, sx, sy) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = gold; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI / 2); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI / 2); ctx.stroke();
    diamond(40, 40, 8);
    diamond(92, 8, 4); diamond(8, 92, 4);
    ctx.restore();
  };
  corner(54, 54, 1, 1); corner(WIDTH - 54, 54, -1, 1);
  corner(54, HEIGHT - 54, 1, -1); corner(WIDTH - 54, HEIGHT - 54, -1, -1);

  // ---------- Brand header ----------
  // Centered logo with a soft gold halo and flanking ornament rules.
  const halo = ctx.createRadialGradient(CX, 118, 10, CX, 118, 150);
  halo.addColorStop(0, "rgba(255,228,154,0.55)"); halo.addColorStop(1, "rgba(255,228,154,0)");
  ctx.fillStyle = halo; ctx.fillRect(CX - 160, 70, 320, 100);
  ctx.textAlign = "center";
  if (logo) {
    const scale = Math.min(300 / logo.width, 100 / logo.height);
    const lw = logo.width * scale; const lh = logo.height * scale;
    ctx.drawImage(logo, CX - lw / 2, 72 + (100 - lh) / 2, lw, lh);
  } else {
    ctx.fillStyle = NAVY; ctx.font = "800 56px Arial"; ctx.fillText("MANYATA", CX, 135);
    ctx.fillStyle = BLUE; ctx.font = "600 17px Arial"; ctx.fillText("TRANSFORMING ENERGY SOLUTIONS", CX, 162);
  }
  ornamentRule(150, 560, 122, 5);
  ornamentRule(976, 1386, 122, 5);
  ctx.fillStyle = "#68778d"; ctx.font = "600 14px Arial"; ctx.letterSpacing = "5px";
  ctx.fillText("PEOPLE  |  PURPOSE  |  EXCELLENCE", CX + 2, 190); ctx.letterSpacing = "0px";
  ornamentRule(150, 1386, 206, 7);

  // ---------- Title ----------
  ctx.textAlign = "center";
  ctx.font = `800 62px ${serif}`; ctx.letterSpacing = "14px";
  ctx.shadowColor = "rgba(9,38,90,0.18)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  goldText("CERTIFICATE", CX + 7, 266, 640);
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.letterSpacing = "9px"; ctx.fillStyle = NAVY; ctx.font = `700 24px ${serif}`;
  ctx.fillText("OF APPRECIATION", CX + 4, 306);
  ctx.letterSpacing = "0px";
  ornamentRule(240, 560, 297, 5);
  ornamentRule(976, 1296, 297, 5);

  ctx.fillStyle = GOLD_TEXT; ctx.font = `italic 400 24px ${serif}`;
  ctx.fillText("This certificate is proudly presented to", CX, 356);

  // ---------- Recipient ----------
  const nameSize = fitSize(name, 112, 52, 1130, "400", script);
  ctx.font = `${nameSize}px ${script}`;
  ctx.shadowColor = "rgba(184,118,12,0.35)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = NAVY; ctx.fillText(name, CX, 450);
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ornamentRule(360, 1176, 506, 8);

  // ---------- Citation ----------
  ctx.fillStyle = INK; ctx.font = `400 28px ${serif}`;
  ctx.fillText("In recognition of your dedication, hard work and valuable contribution", CX, 556);
  ctx.fillText("to the success of Manyata Enterprises.", CX, 596);
  ctx.fillStyle = NAVY; ctx.font = `italic 400 32px ${serif}`;
  ctx.fillText("Thank you for making a difference.", CX, 646);

  // ---------- Details panel ----------
  const panelGrad = ctx.createLinearGradient(0, 676, 0, 764);
  panelGrad.addColorStop(0, "#fff8e1"); panelGrad.addColorStop(1, "#ffefc2");
  ctx.beginPath(); ctx.roundRect(190, 676, 1156, 88, 16);
  ctx.fillStyle = panelGrad; ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(197, 683, 1142, 74, 11);
  ctx.strokeStyle = "rgba(184,118,12,0.25)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.textAlign = "left"; ctx.fillStyle = GOLD_TEXT; ctx.font = "700 14px Arial";
  ctx.letterSpacing = "2px";
  ctx.fillText("EMPLOYEE ID", 235, 712); ctx.fillText("DESIGNATION", 804, 712);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = NAVY;
  ctx.font = `700 ${fitSize(empId, 27, 16, 495, "700", sans)}px ${sans}`;
  ctx.fillText(empId, 235, 746);
  ctx.font = `700 ${fitSize(designation, 27, 16, 475, "700", sans)}px ${sans}`;
  ctx.fillText(designation, 804, 746);
  line(768, 696, 768, 746, "#d9c58f", 2);

  // ---------- Date (left) ----------
  ctx.textAlign = "left"; ctx.fillStyle = GOLD_TEXT; ctx.font = "700 15px Arial";
  ctx.letterSpacing = "2px"; ctx.fillText("DATE OF ISSUE", 235, 810); ctx.letterSpacing = "0px";
  ctx.fillStyle = NAVY; ctx.font = "700 25px Arial"; ctx.fillText(issueDate, 235, 846);
  line(235, 858, 520, 858, "#9eabc0", 1);

  // ---------- Signatory (right) ----------
  ctx.textAlign = "center"; ctx.fillStyle = NAVY;
  ctx.font = `48px ${script}`; ctx.fillText(SIGNATORY, 1120, 842);
  line(925, 858, 1315, 858, "#9eabc0", 1);
  ctx.font = "700 19px Arial"; ctx.fillText(SIGNATORY, 1120, 886);
  ctx.fillStyle = "#68778d"; ctx.font = "15px Arial";
  ctx.fillText("AUTHORIZED SIGNATORY  |  MANYATA ENTERPRISES", 1120, 910);

  // ---------- Gold foil seal with ribbons (centered at CX, 824) ----------
  ctx.save();
  ctx.translate(CX, 824);
  // Laurel wreath hugging both sides of the seal
  [1, -1].forEach((d) => {
    ctx.save(); ctx.scale(d, 1);
    for (let k = 0; k < 9; k += 1) {
      const th = ((128 + k * 11) * Math.PI) / 180;
      const px = Math.cos(th) * 82; const py = Math.sin(th) * 82;
      [-0.6, 0.6].forEach((off) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(th + off);
        ctx.beginPath(); ctx.ellipse(0, off > 0 ? 7 : -7, 5.5, 14, 0, 0, Math.PI * 2);
        ctx.fillStyle = k % 2 ? "#d9a22f" : "#b8760c"; ctx.fill();
        ctx.restore();
      });
    }
    ctx.restore();
  });
  // Ribbons
  [[-1], [1]].forEach(([d]) => {
    ctx.beginPath();
    ctx.moveTo(d * 18, 30); ctx.lineTo(d * 44, 44); ctx.lineTo(d * 34, 92);
    ctx.lineTo(d * 18, 78); ctx.lineTo(d * 4, 94); ctx.closePath();
    ctx.fillStyle = navy; ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 2; ctx.stroke();
  });
  // Scalloped burst
  const teeth = 40;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = (i * Math.PI) / teeth;
    const r = i % 2 ? 58 : 66;
    const px = Math.cos(a) * r; const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const foil = ctx.createLinearGradient(-60, -60, 60, 60);
  foil.addColorStop(0, "#f7dd8b"); foil.addColorStop(0.4, "#c68a1a"); foil.addColorStop(0.7, "#ffeeb4"); foil.addColorStop(1, "#b8760c");
  ctx.fillStyle = foil; ctx.fill();
  ctx.strokeStyle = "#a66e08"; ctx.lineWidth = 1.5; ctx.stroke();
  // Inner medallion
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fillStyle = "#fffaf0"; ctx.fill();
  ctx.strokeStyle = "#b8760c"; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.strokeStyle = "#e7d39c"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  // Trophy cup
  ctx.save(); ctx.translate(CX, 824 - 4);
  ctx.fillStyle = gold; ctx.strokeStyle = "#a66e08"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-22, -18); ctx.lineTo(22, -18); ctx.lineTo(17, 2);
  ctx.quadraticCurveTo(0, 20, -17, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-24, -11, 8, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(24, -11, 8, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.fillRect(-4, 13, 8, 9); ctx.fillRect(-13, 22, 26, 5);
  ctx.beginPath(); ctx.roundRect(-18, 27, 36, 6, 3); ctx.fill();
  ctx.fillStyle = NAVY; ctx.textAlign = "center"; ctx.font = "700 9px Arial"; ctx.letterSpacing = "1px";
  ctx.fillText("EXCELLENCE", 0, 43); ctx.letterSpacing = "0px";
  ctx.restore();

  // ---------- Footer ----------
  ornamentRule(110, 1426, 934, 5);
  ctx.textAlign = "center"; ctx.fillStyle = "#68778d"; ctx.font = "600 14px Arial";
  ctx.letterSpacing = "4px";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", CX, 958);
  ctx.letterSpacing = "0px";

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
    Promise.all([safeImage(`${window.location.origin}/logo.png`), loadFonts()])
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