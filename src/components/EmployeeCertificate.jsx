import { useEffect, useRef, useState } from "react";
import { Award, CheckCircle2, Download, Loader2, Mail, X } from "lucide-react";
import { fetchProfileImageBlob, getEmployeeCertificateStatus, publishEmployeeCertificate, sendEmployeeCertificateEmail } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { isHrEmployee } from "../utils/employeeRoles";

const WIDTH = 1536;
const HEIGHT = 1024;
const NAVY = "#0a2557";
const BLUE = "#14438c";
const INK = "#2f3f5c";
const GOLD_TEXT = "#c25a14";
const SIGNATORY = "Uttam Kumar Dalal";
const SECOND_SIGNATORY = "Tejash Parekh";
const SECOND_SIGNATORY_ROLE = "HR Head";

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
    const image = new Image();
    image.src = URL.createObjectURL(await response.blob());
    await image.decode();
    return image;
  } catch {
    // Fallback: cross-origin image (works only if the server allows CORS).
    try {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = url;
      await image.decode();
      return image;
    } catch {
      return null;
    }
  }
}

// Employee photo URL: tries the common field names, resolves relative paths.
function photoUrl(person) {
  const raw = person?.profilePhoto || person?.photo_url || person?.photo || person?.profile_photo
    || person?.profile_image || person?.profile_picture || person?.avatar || person?.image || "";
  if (!raw) return "";
  const value = String(raw);
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return `${window.location.origin}/${value.replace(/^\/+/, "")}`;
}

async function loadEmployeePhoto(person) {
  const raw = person?.profilePhoto || person?.photo_url || person?.photo || person?.profile_photo
    || person?.profile_image || person?.profile_picture || person?.avatar || person?.image || "";
  if (!raw) return null;
  const source = String(raw);
  // Uploaded profile pictures are often stored as private object keys. Fetch them
  // through the same authenticated image endpoint used by the ID card exporter.
  if (!/^(data:|blob:)/i.test(source)) {
    try {
      const blob = await fetchProfileImageBlob(source);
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
      // Public/CDN image URLs can load directly if the private image endpoint
      // does not recognize the stored value.
    }
  }
  return safeImage(photoUrl(person));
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
        document.fonts.load('italic 700 32px "Playfair Display"'),
        document.fonts.load('400 28px "Playfair Display"'),
      ]).catch(() => null).then(resolve);
    };
    if (document.getElementById("certificate-fonts")) return finish();
    const link = document.createElement("link");
    link.id = "certificate-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,700;0,800;1,400;1,700&display=swap";
    link.onload = finish;
    link.onerror = finish;
    document.head.appendChild(link);
    window.setTimeout(finish, 3500);
  });
}

function drawCertificate(person, logo, photo, issuedAt) {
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
  const ORANGE = "#e0701e";
  const issueDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "long", year: "numeric",
  }).format(issuedAt ? new Date(issuedAt) : new Date());

  // ---------- Palette & helpers ----------
  const accent = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  accent.addColorStop(0, "#f59a3c"); accent.addColorStop(0.5, "#e0701e"); accent.addColorStop(1, "#b9490f");
  const navy = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  navy.addColorStop(0, "#061b45"); navy.addColorStop(0.5, BLUE); navy.addColorStop(1, "#061b45");

  const line = (x1, y1, x2, y2, color = accent, width = 2) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  const diamond = (x, y, r, color = ORANGE) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  const fitSize = (text, start, min, maxWidth, weight, family) => {
    let size = start;
    ctx.font = `${weight} ${size}px ${family}`;
    while (size > min && ctx.measureText(text).width > maxWidth) {
      size -= 2; ctx.font = `${weight} ${size}px ${family}`;
    }
    return size;
  };
  const ornamentRule = (x1, x2, y, r = 6) => {
    const grad = ctx.createLinearGradient(x1, 0, x2, 0);
    grad.addColorStop(0, "rgba(224,112,30,0)"); grad.addColorStop(0.3, "#e0701e");
    grad.addColorStop(0.5, "#f59a3c"); grad.addColorStop(0.7, "#e0701e"); grad.addColorStop(1, "rgba(224,112,30,0)");
    line(x1, y, x2, y, grad, 2);
    diamond((x1 + x2) / 2, y, r);
  };
  const titleText = (text, x, y, width) => {
    const g = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
    g.addColorStop(0, "#0a2557"); g.addColorStop(0.45, "#14438c"); g.addColorStop(0.55, "#e0701e"); g.addColorStop(1, "#b9490f");
    ctx.fillStyle = g; ctx.fillText(text, x, y);
  };

  // ---------- Paper, sunburst, watermark ----------
  const paper = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  paper.addColorStop(0, "#d6e5ff"); paper.addColorStop(0.45, "#f7faff"); paper.addColorStop(0.6, "#fffaf4"); paper.addColorStop(1, "#ffdcbd");
  ctx.fillStyle = paper; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const centerGlow = ctx.createRadialGradient(CX, 540, 60, CX, 540, 700);
  centerGlow.addColorStop(0, "rgba(255,255,255,0.95)"); centerGlow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = centerGlow; ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.beginPath(); ctx.rect(50, 50, WIDTH - 100, HEIGHT - 100); ctx.clip();
  for (let i = 0; i < 72; i += 1) {
    const a0 = (i * Math.PI * 2) / 72; const a1 = a0 + Math.PI / 144;
    ctx.beginPath(); ctx.moveTo(CX, 540);
    ctx.lineTo(CX + Math.cos(a0) * 1000, 540 + Math.sin(a0) * 1000);
    ctx.lineTo(CX + Math.cos(a1) * 1000, 540 + Math.sin(a1) * 1000);
    ctx.closePath(); ctx.fillStyle = i % 2 ? "rgba(224,112,30,0.12)" : "rgba(20,67,140,0.09)"; ctx.fill();
  }
  ctx.strokeStyle = "rgba(20,67,140,0.09)"; ctx.lineWidth = 1;
  for (let r = 140; r <= 760; r += 44) {
    ctx.beginPath(); ctx.arc(CX, 540, r, 0, Math.PI * 2); ctx.stroke();
  }
  [[150, 340, 16], [1386, 400, 16], [128, 620, 12], [1412, 640, 12], [232, 480, 9], [1306, 520, 9], [1190, 336, 9], [352, 352, 8], [210, 700, 8], [1330, 720, 8]].forEach(([sx, sy, sr], i) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - sr); ctx.closePath();
    ctx.fillStyle = i % 2 ? "rgba(224,112,30,0.8)" : "rgba(20,67,140,0.6)"; ctx.fill();
  });
  if (logo) {
    const s = Math.min(420 / logo.width, 330 / logo.height);
    ctx.globalAlpha = 0.06;
    ctx.drawImage(logo, CX - (logo.width * s) / 2, 560 - (logo.height * s) / 2, logo.width * s, logo.height * s);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // ---------- Frame ----------
  ctx.strokeStyle = navy; ctx.lineWidth = 26; ctx.strokeRect(21, 21, WIDTH - 42, HEIGHT - 42);
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.strokeRect(44, 44, WIDTH - 88, HEIGHT - 88);
  ctx.strokeStyle = "#9db3d6"; ctx.lineWidth = 1; ctx.strokeRect(54, 54, WIDTH - 108, HEIGHT - 108);

  // Corner sweeps (top-right & bottom-left), navy with an orange stripe.
  ctx.fillStyle = navy;
  ctx.beginPath(); ctx.moveTo(WIDTH - 34, 34); ctx.lineTo(WIDTH - 300, 34); ctx.lineTo(WIDTH - 34, 200); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(34, HEIGHT - 34); ctx.lineTo(300, HEIGHT - 34); ctx.lineTo(34, HEIGHT - 200); ctx.closePath(); ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(WIDTH - 300, 34); ctx.lineTo(WIDTH - 346, 34); ctx.lineTo(WIDTH - 34, 252); ctx.lineTo(WIDTH - 34, 200); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(300, HEIGHT - 34); ctx.lineTo(346, HEIGHT - 34); ctx.lineTo(34, HEIGHT - 252); ctx.lineTo(34, HEIGHT - 200); ctx.closePath(); ctx.fill();

  // ---------- Header: logo on the LEFT ----------
  ctx.textAlign = "left";
  if (logo) {
    const scale = Math.min(340 / logo.width, 138 / logo.height);
    const lw = logo.width * scale; const lh = logo.height * scale;
    ctx.drawImage(logo, 106, 62, lw, lh);
  } else {
    ctx.fillStyle = NAVY; ctx.font = "800 52px Arial"; ctx.fillText("MANYATA", 110, 135);
    ctx.fillStyle = BLUE; ctx.font = "600 15px Arial"; ctx.fillText("TRANSFORMING ENERGY SOLUTIONS", 110, 162);
  }
  ctx.fillStyle = "#5b6b86"; ctx.font = "700 12px Arial"; ctx.letterSpacing = "2px";
  ctx.fillText("PEOPLE  |  PURPOSE  |  EXCELLENCE", 112, 218); ctx.letterSpacing = "0px";
  ornamentRule(110, 420, 232, 4);

  // ---------- Title ----------
  ctx.textAlign = "center";
  ctx.font = `800 70px ${serif}`; ctx.letterSpacing = "14px";
  ctx.shadowColor = "rgba(9,38,90,0.2)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  titleText("CERTIFICATE", CX + 57, 160, 720);
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.letterSpacing = "8px"; ctx.fillStyle = ORANGE; ctx.font = `700 24px ${serif}`;
  ctx.fillText("OF OUTSTANDING PERFORMANCE", CX + 54, 208);
  ctx.letterSpacing = "0px";
  ornamentRule(CX + 380, CX + 500, 200, 4);

  // ---------- Employee ID + Designation banner (below the title) ----------
  const bx = 300, by = 232, bw = 936, bh = 76, br = 38;
  ctx.save();
  ctx.shadowColor = "rgba(9,38,90,0.35)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, br);
  ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(bx + 4, by + 4, bw - 8, bh - 8, br - 4); ctx.clip();
  ctx.fillStyle = navy; ctx.fillRect(bx, by, bw, bh);
  const orangeFill = ctx.createLinearGradient(CX, by, bx + bw, by + bh);
  orangeFill.addColorStop(0, "#ffa54a"); orangeFill.addColorStop(1, "#dc620f");
  ctx.beginPath(); ctx.moveTo(CX + 22, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(CX - 22, by + bh); ctx.closePath();
  ctx.fillStyle = orangeFill; ctx.fill();
  line(CX + 22, by, CX - 22, by + bh, "#ffffff", 4);
  const gloss = ctx.createLinearGradient(0, by, 0, by + bh / 2);
  gloss.addColorStop(0, "rgba(255,255,255,0.25)"); gloss.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gloss; ctx.fillRect(bx, by, bw, bh / 2);
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, br);
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center"; ctx.letterSpacing = "3px"; ctx.font = "700 14px Arial";
  ctx.fillStyle = "#ffb36b"; ctx.fillText("EMPLOYEE ID", CX - 242, by + 28);
  ctx.fillStyle = NAVY; ctx.fillText("DESIGNATION", CX + 242, by + 28);
  ctx.letterSpacing = "0px"; ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${fitSize(empId, 30, 16, 380, "700", sans)}px ${sans}`;
  ctx.fillText(empId, CX - 242, by + 60);
  ctx.font = `700 ${fitSize(designation, 30, 16, 380, "700", sans)}px ${sans}`;
  ctx.fillText(designation, CX + 242, by + 60);

  // ---------- Employee photo (left, circular with ring) ----------
  const PX = CX, PY = 412, PR = 54;
  const photoGlow = ctx.createRadialGradient(PX, PY, PR, PX, PY, PR + 46);
  photoGlow.addColorStop(0, "rgba(245,154,60,0.55)"); photoGlow.addColorStop(1, "rgba(245,154,60,0)");
  ctx.fillStyle = photoGlow; ctx.fillRect(PX - PR - 50, PY - PR - 50, (PR + 50) * 2, (PR + 50) * 2);
  ctx.save();
  ctx.shadowColor = "rgba(9,38,90,0.3)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.arc(PX, PY, PR + 14, 0, Math.PI * 2);
  ctx.fillStyle = accent; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.arc(PX, PY, PR + 7, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.beginPath(); ctx.arc(PX, PY, PR + 3, 0, Math.PI * 2); ctx.fillStyle = navy; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(PX, PY, PR, 0, Math.PI * 2); ctx.clip();
  if (photo) {
    const ps = Math.max((PR * 2) / photo.width, (PR * 2) / photo.height);
    ctx.drawImage(photo, PX - (photo.width * ps) / 2, PY - (photo.height * ps) / 2, photo.width * ps, photo.height * ps);
  } else {
    ctx.fillStyle = navy; ctx.fillRect(PX - PR, PY - PR, PR * 2, PR * 2);
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "E";
    ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = `700 44px ${sans}`;
    ctx.fillText(initials, PX, PY + 16);
  }
  ctx.restore();
  ctx.textAlign = "center";

  // ---------- Recipient ----------
  ctx.fillStyle = GOLD_TEXT; ctx.font = `italic 400 24px ${serif}`;
  ctx.fillText("This certificate is proudly presented to", CX, 512);
  // Use a clear, formal serif for the recipient name so long names remain
  // readable in both the preview and the exported PNG/PDF.
  const nameSize = fitSize(name, 78, 46, 1130, "italic 700", serif);
  ctx.font = `italic 700 ${nameSize}px ${serif}`;
  ctx.shadowColor = "rgba(9,38,90,0.16)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = NAVY; ctx.fillText(name, CX, 602);
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ornamentRule(360, 1176, 644, 8);

  // ---------- Citation ----------
  ctx.fillStyle = "#1c2c4d"; ctx.font = `400 28px ${serif}`;
  ctx.fillText("In recognition of your outstanding performance, dedication and", CX, 688);
  ctx.fillText("exceptional contribution to the success of Manyata Enterprises.", CX, 724);
  ctx.fillStyle = NAVY; ctx.font = `italic 700 32px ${serif}`;
  ctx.fillText("Keep up the excellent work!", CX, 768);
  const keepW = ctx.measureText("Keep up the excellent work!").width;
  const star = (x, y, outer) => {
    const inner = outer * 0.42;
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5; const r = k % 2 ? inner : outer;
      if (k === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fillStyle = ORANGE; ctx.fill();
  };
  [-1, 1].forEach((d) => {
    star(CX + d * (keepW / 2 + 38), 757, 13);
    star(CX + d * (keepW / 2 + 72), 757, 9);
  });

  // ---------- Date (left) ----------
  ctx.textAlign = "left"; ctx.fillStyle = GOLD_TEXT; ctx.font = "700 15px Arial";
  ctx.letterSpacing = "2px"; ctx.fillText("DATE OF ISSUE", 170, 790); ctx.letterSpacing = "0px";
  ctx.fillStyle = NAVY; ctx.font = "700 25px Arial"; ctx.fillText(issueDate, 170, 826);
  line(170, 840, 455, 840, "#9eabc0", 1);

  // ---------- Signatory (right) ----------
  const signBlock = (who, role, cx) => {
    ctx.textAlign = "center"; ctx.fillStyle = NAVY;
    const size = fitSize(who, 46, 28, 240, "400", script);
    ctx.font = `${size}px ${script}`; ctx.fillText(who, cx, 822);
    line(cx - 120, 840, cx + 120, 840, "#9eabc0", 1);
    ctx.fillStyle = NAVY; ctx.font = "700 18px Arial"; ctx.fillText(who, cx, 866);
    ctx.fillStyle = GOLD_TEXT; ctx.font = "700 13px Arial"; ctx.letterSpacing = "1.5px";
    ctx.fillText(role.toUpperCase(), cx, 888);
    ctx.fillStyle = "#5b6b86"; ctx.font = "600 12px Arial";
    ctx.fillText("MANYATA ENTERPRISES", cx, 908);
    ctx.letterSpacing = "0px";
  };
  signBlock(SIGNATORY, "Authorized Signatory", 1010);
  signBlock(SECOND_SIGNATORY, SECOND_SIGNATORY_ROLE, 1320);

  // ---------- Seal (centered at CX, 810) ----------
  ctx.save();
  ctx.translate(CX, 852); ctx.scale(0.8, 0.8);
  [1, -1].forEach((d) => {
    ctx.save(); ctx.scale(d, 1);
    for (let k = 0; k < 9; k += 1) {
      const th = ((128 + k * 11) * Math.PI) / 180;
      const px = Math.cos(th) * 82; const py = Math.sin(th) * 82;
      [-0.6, 0.6].forEach((off) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(th + off);
        ctx.beginPath(); ctx.ellipse(0, off > 0 ? 7 : -7, 5.5, 14, 0, 0, Math.PI * 2);
        ctx.fillStyle = k % 2 ? "#e0701e" : "#14438c"; ctx.fill();
        ctx.restore();
      });
    }
    ctx.restore();
  });
  [[-1], [1]].forEach(([d]) => {
    ctx.beginPath();
    ctx.moveTo(d * 18, 30); ctx.lineTo(d * 44, 44); ctx.lineTo(d * 34, 92);
    ctx.lineTo(d * 18, 78); ctx.lineTo(d * 4, 94); ctx.closePath();
    ctx.fillStyle = navy; ctx.fill(); ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.stroke();
  });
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
  foil.addColorStop(0, "#ffb45e"); foil.addColorStop(0.4, "#e0701e"); foil.addColorStop(0.7, "#ffc98a"); foil.addColorStop(1, "#b9490f");
  ctx.fillStyle = foil; ctx.fill();
  ctx.strokeStyle = "#a83f08"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fillStyle = navy; ctx.fill();
  ctx.strokeStyle = "#ffb36b"; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  // Trophy cup
  ctx.save(); ctx.translate(CX, 852 - 6); ctx.scale(0.8, 0.8);
  ctx.fillStyle = "#ffb45e"; ctx.strokeStyle = "#ffe0b8"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, -16); ctx.lineTo(20, -16); ctx.lineTo(15, 2);
  ctx.quadraticCurveTo(0, 18, -15, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-22, -10, 7, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(22, -10, 7, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.fillRect(-3.5, 12, 7, 9); ctx.fillRect(-12, 21, 24, 5);
  ctx.beginPath(); ctx.roundRect(-16, 26, 32, 6, 3); ctx.fill();
  ctx.restore();

  // ---------- Footer ----------
  ctx.save();
  ctx.shadowColor = "rgba(9,38,90,0.3)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.beginPath(); ctx.roundRect(CX - 340, 934, 680, 34, 17);
  ctx.fillStyle = navy; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(CX - 340, 934, 680, 34, 17);
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = "700 13px Arial";
  ctx.letterSpacing = "4px";
  ctx.fillText("BUILDING A SUSTAINABLE TOMORROW", CX + 2, 956);
  ctx.letterSpacing = "0px";

  return { canvas, issueDate };
}

async function toBlob(canvas, type, quality) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error("Could not create the certificate file.");
  return blob;
}

export async function createEmployeeCertificatePng(person, issuedAt) {
  await loadFonts();
  const [logo, photo] = await Promise.all([
    safeImage(`${window.location.origin}/logo.png`),
    loadEmployeePhoto(person),
  ]);
  const { canvas } = drawCertificate(person, logo, photo, issuedAt);
  return toBlob(canvas, "image/png");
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
  const { user } = useAuth();
  const canvasRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [published, setPublished] = useState(false);
  const [publishedMimeType, setPublishedMimeType] = useState("");
  const [managerAction, setManagerAction] = useState("");
  const canManageCertificate = user?.role === "owner" || isHrEmployee(user);
  const employeeName = employee?.name || "Employee";
  const filename = `${filenamePart(employeeName, "employee")}-${filenamePart(employee?.user_id, "employee-id")}-certificate`;

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    Promise.all([safeImage(`${window.location.origin}/logo.png`), loadEmployeePhoto(employee), loadFonts()])
      .then(([logo, photo]) => {
        if (!active) return;
        const result = drawCertificate(employee, logo, photo);
        canvasRef.current = result.canvas;
        setIssueDate(result.issueDate);
        setPreviewUrl(result.canvas.toDataURL("image/png"));
      })
      .catch((err) => { if (active) setError(err.message || "Could not prepare the employee certificate."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [employee]);

  useEffect(() => {
    let active = true;
    if (!canManageCertificate || !employee?.id) return () => { active = false; };
    getEmployeeCertificateStatus(employee.id)
      .then((result) => {
        if (!active) return;
        setPublished(Boolean(result?.data?.published));
        setPublishedMimeType(result?.data?.mimeType || "");
      })
      .catch(() => { if (active) { setPublished(false); setPublishedMimeType(""); } });
    return () => { active = false; };
  }, [canManageCertificate, employee?.id]);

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

  const publish = async () => {
    if (!canvasRef.current || !employee?.id) return;
    setManagerAction("publish"); setError(""); setNotice("");
    try {
      const png = await toBlob(canvasRef.current, "image/png");
      const result = await publishEmployeeCertificate(employee.id, png);
      setPublished(true);
      setPublishedMimeType("image/png");
      setNotice(result?.message || "Certificate is now published on the employee profile.");
    } catch (err) {
      setError(err.message || "Could not publish the certificate.");
    } finally { setManagerAction(""); }
  };

  const emailCertificate = async () => {
    if (!published || !employee?.id) return;
    setManagerAction("email"); setError(""); setNotice("");
    try {
      if (publishedMimeType && publishedMimeType !== "image/png") {
        const png = await toBlob(canvasRef.current, "image/png");
        await publishEmployeeCertificate(employee.id, png);
        setPublishedMimeType("image/png");
      }
      const result = await sendEmployeeCertificateEmail(employee.id);
      setNotice(result?.message || `Certificate sent to ${employee.email || "the employee"}.`);
    } catch (err) {
      setError(err.message || "Could not email the certificate.");
    } finally { setManagerAction(""); }
  };

  return <div className="fixed inset-0 z-[90] grid place-items-center bg-navy/70 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="employee-certificate-title" className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 bg-gradient-to-r from-white to-amber-50 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-soft text-navy"><Award size={23}/></span><div><h2 id="employee-certificate-title" className="font-black text-navy">Employee Certificate</h2><p className="text-xs text-muted">{employeeName} · {employee?.user_id || "—"} · Issued {issueDate || "today"}</p></div></div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => download("png")} disabled={loading || Boolean(downloading) || Boolean(managerAction)} className="inline-flex items-center gap-2 rounded-full bg-amber px-4 py-2.5 text-xs font-bold text-navy disabled:opacity-50"><Download size={15}/>{downloading === "png" ? "Preparing…" : "Download PNG"}</button><button type="button" onClick={() => download("pdf")} disabled={loading || Boolean(downloading) || Boolean(managerAction)} className="inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"><Download size={15}/>{downloading === "pdf" ? "Preparing…" : "Download PDF"}</button>{canManageCertificate && <><button type="button" onClick={publish} disabled={loading || Boolean(downloading) || Boolean(managerAction)} className="inline-flex items-center gap-2 rounded-full border border-emerald-700/20 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 disabled:opacity-50">{managerAction === "publish" ? <Loader2 size={15} className="animate-spin"/> : <CheckCircle2 size={15}/>} {managerAction === "publish" ? "Publishing…" : published ? "Republish" : "Publish"}</button><button type="button" onClick={emailCertificate} disabled={!published || loading || Boolean(downloading) || Boolean(managerAction) || !employee?.email} title={!employee?.email ? "Employee email is missing." : !published ? "Publish this certificate first." : `Send from the HR mailbox to ${employee.email}`} className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-4 py-2.5 text-xs font-bold text-navy disabled:opacity-50">{managerAction === "email" ? <Loader2 size={15} className="animate-spin"/> : <Mail size={15}/>} {managerAction === "email" ? "Sending…" : "Email"}</button></>}<button type="button" onClick={onClose} className="rounded-full border border-navy/15 p-2 text-navy" aria-label="Close certificate"><X size={18}/></button></div>
      </header>
      <div className="min-h-0 flex-1 overflow-auto bg-slate-100 p-3 sm:p-6">
        {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={17}/>{notice}</p>}
        {canManageCertificate && published && <p className="mb-3 text-xs font-semibold text-emerald-800">Published: this certificate is available in the employee profile.</p>}
        {canManageCertificate && published && publishedMimeType && publishedMimeType !== "image/png" && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">This is an older PDF certificate. Click <strong>Republish</strong> to replace it with the PNG used in employee profiles and email attachments.</p>}
        {loading ? <div className="flex min-h-72 items-center justify-center gap-3 text-sm font-semibold text-muted"><Loader2 className="animate-spin"/>Preparing certificate…</div> : previewUrl && <img src={previewUrl} alt={`Employee certificate for ${employeeName}`} className="mx-auto h-auto w-full rounded-xl bg-white shadow-xl" />}
      </div>
    </section>
  </div>;
}
