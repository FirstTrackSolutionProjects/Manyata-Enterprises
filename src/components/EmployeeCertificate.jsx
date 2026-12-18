import { useEffect, useRef, useState } from "react";
import { Award, Download, Loader2, X } from "lucide-react";

const WIDTH = 1536;
const HEIGHT = 1024;
const NAVY = "#09265a";
const BLUE = "#123f81";
const GOLD = "#f5b41b";
const PALE_GOLD = "#fff0c1";
const SIGNATORY = "Uttam Kumar Dalal";
const TEMPLATE_URL = "/certificate-template.jpg"; // public/ folder me rakho
const USE_LOGO_FILE = false; // sirf fallback design ke liye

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


// Great Vibes script font: khud load hota hai, index.html me kuch add nahi karna.
function loadScriptFont() {
  return new Promise((resolve) => {
    const done = () => (document.fonts ? document.fonts.load('104px "Great Vibes"').catch(() => null).then(resolve) : resolve());
    if (document.getElementById("great-vibes-font")) return done();
    const link = document.createElement("link");
    link.id = "great-vibes-font"; link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap";
    link.onload = done; link.onerror = () => resolve();
    document.head.appendChild(link);
    window.setTimeout(resolve, 4000);
  });
}

function drawFallbackCertificate(person, logo) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the certificate image.");

  const CX = 918; // content center (right of the left medal)
  const SCRIPT = '"Great Vibes", "Brush Script MT", "Segoe Script", cursive';

  const goldGrad = (x0, y0, x1, y1) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "#ffe27a"); g.addColorStop(0.5, GOLD); g.addColorStop(1, "#c98a08");
    return g;
  };
  const line = (x1, y1, x2, y2, color, width = 2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const poly = (pts, fill, stroke, width = 3) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "miter"; ctx.stroke(); }
  };
  const star = (cx, cy, outer, inner, color = GOLD) => {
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
  // Pointed leaf drawn along `angle`, centred on (x, y).
  const leaf = (x, y, angle, len, wid, color) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, -wid, len / 2, 0);
    ctx.quadraticCurveTo(0, wid, -len / 2, 0);
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  };
  // Laurel branch: leaves travel from angle a0 to a1 (degrees, canvas coords) on a circle.
  const laurelBranch = (cx, cy, r, a0, a1, n, len, wid, color) => {
    const dir = a1 > a0 ? 1 : -1;
    for (let i = 0; i < n; i += 1) {
      const t = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
      const side = i % 2 ? 1 : -1;
      const rr = r + side * wid * 0.55;
      const axis = t + (dir * Math.PI) / 2 - dir * side * 0.5;
      leaf(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, axis, len, wid, color);
    }
  };
  const laurelPair = (cx, cy, r, n, len, wid, color) => {
    laurelBranch(cx, cy, r, 100, 205, n, len, wid, color);
    laurelBranch(cx, cy, r, 80, -25, n, len, wid, color);
  };
  const scallopDisc = (cx, cy, R, bumps, bumpR, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < bumps; i += 1) {
      const a = (i / bumps) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, bumpR, 0, Math.PI * 2); ctx.fill();
    }
  };
  const fitText = (text, weight, family, targetWidth) => {
    ctx.font = `${weight} 100px ${family}`;
    const size = (100 * targetWidth) / ctx.measureText(text).width;
    ctx.font = `${weight} ${size}px ${family}`;
  };

  // ---------- Background ----------
  const bg = ctx.createRadialGradient(920, 480, 60, 920, 480, 950);
  bg.addColorStop(0, "#ffffff"); bg.addColorStop(1, "#eef3fa");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // ---------- Left navy curve + gold ribbons ----------
  const leftEdge = () => {
    ctx.beginPath();
    ctx.moveTo(410, 0);
    ctx.bezierCurveTo(300, 70, 215, 160, 212, 300);
    ctx.bezierCurveTo(210, 450, 270, 560, 262, 700);
    ctx.bezierCurveTo(255, 800, 200, 850, 120, 905);
  };
  const navyG = ctx.createLinearGradient(0, 0, 300, HEIGHT);
  navyG.addColorStop(0, "#0b2f70"); navyG.addColorStop(1, "#061b45");
  leftEdge(); ctx.lineTo(0, HEIGHT); ctx.lineTo(0, 0); ctx.closePath();
  ctx.fillStyle = navyG; ctx.fill();
  ctx.lineCap = "round";
  leftEdge(); ctx.strokeStyle = goldGrad(200, 0, 300, 900); ctx.lineWidth = 12; ctx.stroke();
  ctx.save(); ctx.translate(22, -4);
  leftEdge(); ctx.strokeStyle = goldGrad(200, 0, 300, 900); ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();

  // ---------- Top-right navy + gold swoosh ----------
  ctx.beginPath(); ctx.moveTo(1230, 0); ctx.lineTo(WIDTH, 0); ctx.lineTo(WIDTH, 205);
  ctx.bezierCurveTo(1460, 120, 1350, 45, 1230, 0); ctx.closePath();
  ctx.fillStyle = navyG; ctx.fill();
  ctx.beginPath(); ctx.moveTo(1240, 0); ctx.bezierCurveTo(1360, 50, 1460, 105, WIDTH, 185);
  ctx.strokeStyle = goldGrad(1240, 0, WIDTH, 200); ctx.lineWidth = 16; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1290, 0); ctx.bezierCurveTo(1390, 40, 1480, 85, WIDTH, 140);
  ctx.lineWidth = 5; ctx.stroke();

  // ---------- Bottom wave + footer ----------
  ctx.beginPath(); ctx.moveTo(0, HEIGHT); ctx.lineTo(0, 870);
  ctx.bezierCurveTo(200, 900, 330, 958, 700, 960);
  ctx.bezierCurveTo(1000, 962, 1300, 950, WIDTH, 952);
  ctx.lineTo(WIDTH, HEIGHT); ctx.closePath(); ctx.fillStyle = NAVY; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 810); ctx.bezierCurveTo(180, 845, 330, 944, 700, 947);
  ctx.bezierCurveTo(1000, 949, 1300, 938, WIDTH, 940);
  ctx.strokeStyle = goldGrad(0, 800, WIDTH, 940); ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 842); ctx.bezierCurveTo(160, 870, 300, 958, 700, 964);
  ctx.lineWidth = 3; ctx.stroke();
  ctx.lineCap = "butt";

  // ---------- Logo (vector, always drawn; /logo.png only if USE_LOGO_FILE) ----------
  if (USE_LOGO_FILE && logo) {
    const scale = Math.min(700 / logo.width, 112 / logo.height);
    ctx.drawImage(logo, 869 - (logo.width * scale) / 2, 30, logo.width * scale, logo.height * scale);
  } else {
    // sun
    const sun = ctx.createLinearGradient(0, 36, 0, 96);
    sun.addColorStop(0, "#f7a928"); sun.addColorStop(1, "#e8741c");
    ctx.beginPath(); ctx.arc(604, 64, 33, 0, Math.PI * 2); ctx.fillStyle = sun; ctx.fill();
    // mountain "M"
    poly([[520, 137], [579, 74], [601, 104], [633, 70], [684, 137], [632, 137], [601, 106], [572, 137]], "#0b2a68");
    poly([[633, 70], [684, 137], [632, 137], [613, 112]], "#1b4f9f");
    // divider + wordmark
    line(711, 42, 711, 137, NAVY, 3);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0b2a68";
    fitText("MANYATA", "900", "Arial, Helvetica, sans-serif", 398);
    ctx.fillText("MANYATA", 741, 103);
    ctx.fillStyle = BLUE;
    fitText("TRANSFORMING ENERGY SOLUTIONS", "bold", "Arial, Helvetica, sans-serif", 478);
    ctx.fillText("TRANSFORMING ENERGY SOLUTIONS", 741, 136);
  }
  ctx.textBaseline = "middle";

  // ---------- Left medal with ribbon tails ----------
  const MX = 207, MY = 343, MR = 118;
  poly([[118, 462], [228, 500], [163, 624], [132, 588], [68, 582]], BLUE, GOLD, 5);
  poly([[296, 462], [186, 500], [251, 624], [282, 588], [346, 582]], "#0e3573", GOLD, 5);
  scallopDisc(MX, MY, MR + 30, 40, 13, goldGrad(MX - 150, MY - 150, MX + 150, MY + 150));
  ctx.beginPath(); ctx.arc(MX, MY, MR + 14, 0, Math.PI * 2); ctx.fillStyle = goldGrad(MX + 120, MY + 120, MX - 120, MY - 120); ctx.fill();
  ctx.beginPath(); ctx.arc(MX, MY, MR + 6, 0, Math.PI * 2); ctx.fillStyle = "#082250"; ctx.fill();
  ctx.beginPath(); ctx.arc(MX, MY, MR - 2, 0, Math.PI * 2); ctx.strokeStyle = "#ffe38a"; ctx.lineWidth = 2; ctx.stroke();
  laurelPair(MX, MY + 8, 94, 10, 32, 11, GOLD);
  ctx.save(); ctx.translate(MX, MY - 14); ctx.scale(1.1, 1.1);
  ctx.fillStyle = goldGrad(-50, -50, 50, 60);
  ctx.beginPath(); ctx.moveTo(-40, -50); ctx.lineTo(40, -50); ctx.lineTo(32, 6); ctx.quadraticCurveTo(0, 42, -32, 6); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 9; ctx.strokeStyle = GOLD; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(-40, -30, 18, Math.PI / 2, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(40, -30, 18, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillRect(-7, 18, 14, 30); ctx.fillRect(-28, 46, 56, 11); ctx.fillRect(-20, 57, 40, 7);
  ctx.restore();
  star(MX - 32, MY + 92, 11, 5); star(MX, MY + 96, 13, 6); star(MX + 32, MY + 92, 11, 5);

  // ---------- Title ribbon ----------
  poly([[392, 214], [525, 205], [525, 300], [397, 308], [430, 258]], "#0a2a63", GOLD, 3);
  poly([[1433, 214], [1300, 205], [1300, 300], [1428, 308], [1395, 258]], "#0a2a63", GOLD, 3);
  star(451, 256, 15, 7); star(1374, 256, 15, 7);
  const banner = ctx.createLinearGradient(0, 185, 0, 283);
  banner.addColorStop(0, "#0f3a80"); banner.addColorStop(1, "#071f4d");
  ctx.fillStyle = banner; ctx.fillRect(465, 185, 895, 98);
  line(465, 183, 1360, 183, GOLD, 4); line(465, 286, 1360, 286, GOLD, 4);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.font = "bold 70px Georgia, 'Times New Roman', serif"; ctx.fillText("Employee Certificate", CX, 232);

  // ---------- Presented to ----------
  ctx.fillStyle = NAVY; ctx.font = "600 25px Arial"; ctx.letterSpacing = "5px";
  ctx.fillText("THIS CERTIFICATE IS PROUDLY PRESENTED TO", CX, 326);
  ctx.letterSpacing = "0px";
  line(410, 328, 532, 328, GOLD, 3); line(1293, 328, 1415, 328, GOLD, 3);

  const name = String(person?.name || "Employee").trim();
  let nameSize = 112;
  ctx.font = `${nameSize}px ${SCRIPT}`;
  while (nameSize > 56 && ctx.measureText(name).width > 860) {
    nameSize -= 2; ctx.font = `${nameSize}px ${SCRIPT}`;
  }
  ctx.fillStyle = NAVY; ctx.fillText(name, CX + 10, 424);
  line(497, 471, CX - 22, 471, GOLD, 2); line(CX + 22, 471, 1355, 471, GOLD, 2);
  star(CX, 474, 18, 8);

  // ---------- Body text ----------
  const SERIF = "Georgia, 'Times New Roman', serif";
  ctx.fillStyle = NAVY; ctx.font = `31px ${SERIF}`;
  ctx.fillText("In recognition of your hard work, dedication and valuable contribution", CX, 518);
  const pre = "to the success of ";
  ctx.font = `31px ${SERIF}`; const wPre = ctx.measureText(pre).width;
  ctx.font = `bold 31px ${SERIF}`; const wBold = ctx.measureText("Manyata Enterprises").width;
  ctx.font = `31px ${SERIF}`; const wDot = ctx.measureText(".").width;
  const startX = CX - (wPre + wBold + wDot) / 2;
  ctx.textAlign = "left";
  ctx.font = `31px ${SERIF}`; ctx.fillText(pre, startX, 557);
  ctx.font = `bold 31px ${SERIF}`; ctx.fillText("Manyata Enterprises", startX + wPre, 557);
  ctx.font = `31px ${SERIF}`; ctx.fillText(".", startX + wPre + wBold, 557);
  ctx.textAlign = "center";
  ctx.fillText("Your commitment and positive attitude inspire us all.", CX, 597);
  ctx.font = `bold 40px ${SERIF}`; ctx.fillText("Keep up the great work!", CX, 648);
  line(765, 692, 850, 692, GOLD, 2); line(990, 692, 1078, 692, GOLD, 2);
  star(CX, 692, 19, 8); star(877, 692, 13, 6); star(962, 692, 13, 6);

  // ---------- Emp ID / Designation pill ----------
  const pill = ctx.createLinearGradient(0, 702, 0, 773);
  pill.addColorStop(0, "#fff6d9"); pill.addColorStop(1, "#ffeab0");
  ctx.beginPath(); ctx.roundRect(420, 702, 988, 71, 22); ctx.fillStyle = pill; ctx.fill();
  ctx.strokeStyle = "#f2cf78"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = NAVY; ctx.strokeStyle = NAVY;
  ctx.beginPath(); ctx.arc(463, 727, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(448, 752); ctx.quadraticCurveTo(463, 726, 478, 752); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(857, 728, 36, 26, 5); ctx.fill();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(867, 720, 16, 10, 3); ctx.stroke();
  ctx.fillStyle = PALE_GOLD; ctx.fillRect(857, 739, 36, 2);
  ctx.fillStyle = NAVY; ctx.textAlign = "left"; ctx.font = "26px Arial";
  const empId = String(person?.user_id || person?.id || "—");
  ctx.fillText(`Emp ID  :  ${empId}`, 499, 739);
  line(824, 722, 824, 756, NAVY, 2);
  ctx.fillText(`Designation  :  ${String(person?.designation || "Employee")}`, 913, 739);

  // ---------- Date of issue ----------
  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date()).replaceAll("/", "-");
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(314, 816, 42, 42, 6); ctx.stroke();
  ctx.fillStyle = NAVY; ctx.fillRect(314, 816, 42, 12);
  ctx.fillRect(323, 811, 4, 10); ctx.fillRect(343, 811, 4, 10);
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) ctx.fillRect(320 + c * 9, 833 + r * 8, 6, 5);
  ctx.fillStyle = NAVY; ctx.font = "23px Arial"; ctx.fillText("Date of Issue", 388, 826);
  line(388, 846, 584, 846, NAVY, 2);
  ctx.font = "bold 31px Arial"; ctx.fillText(issueDate, 388, 872);

  // ---------- Center gold seal ----------
  const SX = 868, SY = 846;
  laurelPair(SX, SY + 6, 76, 8, 26, 9, GOLD);
  scallopDisc(SX, SY, 54, 28, 6, goldGrad(SX - 60, SY - 60, SX + 60, SY + 60));
  ctx.beginPath(); ctx.arc(SX, SY, 46, 0, Math.PI * 2); ctx.fillStyle = goldGrad(SX + 45, SY + 45, SX - 45, SY - 45); ctx.fill();
  ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(SX, SY, 36, 0, Math.PI * 2); ctx.strokeStyle = "#fff0b0"; ctx.lineWidth = 2; ctx.stroke();
  star(SX, SY, 27, 12, "#9b6405");

  // ---------- Authorized signatory ----------
  line(1145, 836, 1497, 836, NAVY, 2);
  ctx.textAlign = "center"; ctx.fillStyle = NAVY;
  ctx.save(); ctx.translate(1320, 806); ctx.rotate(-0.05);
  ctx.font = `50px ${SCRIPT}`; ctx.fillText(SIGNATORY.split(" ")[0] + " " + SIGNATORY.split(" ").slice(-1), 0, 0);
  ctx.restore();
  ctx.font = "bold 27px Arial"; ctx.fillText(SIGNATORY, 1320, 862);
  ctx.font = "20px Arial"; ctx.fillText("(Authorized Signatory)", 1320, 887);
  ctx.font = "22px Arial"; ctx.fillText("Manyata Enterprises", 1320, 911);

  // ---------- Footer text ----------
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 22px Arial"; ctx.letterSpacing = "9px";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", 780, 992);
  ctx.letterSpacing = "0px";
  line(152, 992, 396, 992, "#ffffff", 2); line(1150, 992, 1393, 992, "#ffffff", 2);

  return { canvas, issueDate };
}

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

// Reference design image ko background banake sirf dynamic text upar draw karta hai.
function drawTemplateCertificate(person, template) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the certificate image.");
  ctx.drawImage(template, 0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = NAVY; ctx.strokeStyle = NAVY; ctx.textBaseline = "alphabetic";

  // ---- Name (script) ----
  const name = String(person?.name || "Employee").trim();
  const SCRIPT = '"Great Vibes", "Brush Script MT", "Segoe Script", cursive';
  let size = 122;
  ctx.font = `${size}px ${SCRIPT}`;
  while (size > 56 && ctx.measureText(name).width > 780) { size -= 2; ctx.font = `${size}px ${SCRIPT}`; }
  ctx.save();
  ctx.translate(928, 440);
  ctx.transform(1, 0, -0.1, 1, 0, 0);
  ctx.textAlign = "center";
  ctx.lineWidth = 2.4; ctx.lineJoin = "round";
  ctx.strokeText(name, 0, 0); ctx.fillText(name, 0, 0);
  ctx.restore();

  // ---- Emp ID + Designation ----
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const empId = String(person?.user_id || person?.id || "—");
  const empText = `Emp ID  :  ${empId}`;
  let eSize = 27;
  ctx.font = `500 ${eSize}px ${SANS}`;
  while (eSize > 16 && ctx.measureText(empText).width > 305) { eSize -= 1; ctx.font = `500 ${eSize}px ${SANS}`; }
  ctx.fillText(empText, 499, 739);
  const desText = `Designation  :  ${String(person?.designation || "Employee")}`;
  let dSize = 27;
  ctx.font = `500 ${dSize}px ${SANS}`;
  while (dSize > 18 && ctx.measureText(desText).width > 485) { dSize -= 1; ctx.font = `500 ${dSize}px ${SANS}`; }
  ctx.fillText(desText, 913, 739);

  // ---- Date of issue ----
  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(new Date()).replaceAll("/", "-");
  ctx.font = `700 31px ${SANS}`;
  ctx.fillText(issueDate, 387, 872);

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
    Promise.all([
      safeImage(`${window.location.origin}${TEMPLATE_URL}`),
      USE_LOGO_FILE ? safeImage(`${window.location.origin}/logo.png`) : Promise.resolve(null),
      loadScriptFont(),
    ])
      .then(([template, logo]) => {
        if (!active) return;
        const result = template
          ? drawTemplateCertificate(employee, template)
          : drawFallbackCertificate(employee, logo);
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