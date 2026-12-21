import { useState } from "react";
import { Download, IdCard, Phone, Briefcase, Droplet, Sun, Share2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { isTejashHrEmployee } from "../utils/employeeRoles";
import { fetchProfileImageBlob } from "../services/api";

const SIGNATORY = "Uttam Kumar Dalai";
const NAVY = "#1d2a6b";
const ORANGE = "#f58b16";
const INK = "#2b2b2b";
const LABEL = "#1f2a4d";
const CW = 360;
const CH = 500;
const FONT = "Arial, sans-serif";

const ICONS = {
  phone: ["M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"],
  id: ["M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M9 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M5.5 16a3.5 3.5 0 0 1 7 0", "M15 9h4", "M15 13h4"],
  briefcase: ["M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16", "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"],
  drop: ["M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"],
  sun: ["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M12 2v2", "M12 20v2", "M4.93 4.93l1.41 1.41", "M17.66 17.66l1.41 1.41", "M2 12h2", "M20 12h2", "M6.34 17.66l-1.41 1.41", "M19.07 4.93l-1.41 1.41"],
  users: ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  bulb: ["M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.3 1.5 3.5.7.7 1.3 1.5 1.5 2.5", "M9 18h6", "M10 22h4"],
  target: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z", "M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"],
};
const FIELD_ICONS = { phone: Phone, id: IdCard, briefcase: Briefcase };
const ABOUT_TEXT = [
  "This card is the property of Manyata Enterprises.",
  "This card is non-transferable and must be surrendered upon request or termination of employment.",
  "If found, please return this card to the company.",
];
const COMPANY_WEBSITE = "www.manyataenterprises.com";
const COMPANY_MOBILE = "+91 8114721300  |  +91 7077720111";
const getBranchAddress = (person) => /rourkela/i.test(String(person?.branch || ""))
  ? "Rourkela, Odisha - 769001"
  : "";

const filenamePart = (value, fallback) => String(value || fallback)
  .normalize("NFKD")
  .replace(/[^a-zA-Z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .toLowerCase() || fallback;

const partnerDepartment = (person) => {
  const department = String(person?.department || person?.designation || "").replace(/sub-vendor/gi, "Sub Vendor").trim();
  const location = `${person?.state || ""} ${person?.branch || ""}`;
  const stateCode = /west\s*bengal/i.test(location) ? "WB" : /odisha|orissa/i.test(location) ? "UD" : "";
  if (!department || !stateCode || /\((WB|UD)\)$/i.test(department)) return department;
  return `${department} (${stateCode})`;
};

const partnerStateLabel = (person) => {
  const state = String(person?.state || person?.branch?.split(",").at(-1) || "").trim();
  if (!state) return "";
  if (/west\s*bengal/i.test(state)) return "West Bengal - WB";
  if (/odisha|orissa/i.test(state)) return "Odisha - OD";
  return state;
};

const buildFields = (person) => {
  const isPartner = person?.kind === "Partner";
  const isSalesExecutive = person?.kind === "Sales Executive";
  if (isSalesExecutive) return [
    { icon: "phone", label: "Mob", value: person?.phone },
    { icon: "id", label: "ID", value: person?.id },
    { icon: "briefcase", label: "Designation", value: person?.designation || "Sales Executive" },
    { icon: "briefcase", label: "District / City", value: [person?.district, person?.city].filter(Boolean).join(" / ") },
    { icon: "briefcase", label: "State", value: partnerStateLabel(person) },
  ].filter((row) => row.value);
  return [
    { icon: "phone", label: "Mob", value: person?.phone },
    { icon: "id", label: isPartner ? "Partner ID" : isSalesExecutive ? "Sales Exec ID" : "Emp ID", value: person?.id },
    isPartner
      ? { icon: "briefcase", label: "Type", value: "Partner" }
      : { icon: "briefcase", label: "Designation", value: person?.designation || "Employee" },
    ...(isPartner ? [
      { icon: "briefcase", label: "Dept", value: partnerDepartment(person) },
      { icon: "briefcase", label: "State", value: partnerStateLabel(person) },
    ] : []),
  ].filter((row) => row.value);
};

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

function drawIcon(ctx, key, cx, cy, size, color, fill = null) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ICONS[key].forEach((d) => {
    const path = new Path2D(d);
    if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
    ctx.stroke(path);
  });
  ctx.restore();
}

async function renderIdentityCards(person, initials, mimeType) {
  const scale = 2;
  const width = CW * 2 + 20;
  const [logo, portrait] = await Promise.all([
    loadSafeImage(`${window.location.origin}/logo.png`),
    loadSafeImage(person?.photo, String(person?.photo || "").startsWith("data:") ? null : fetchProfileImageBlob),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = CH * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the ID card image.");
  ctx.scale(scale, scale);

  const roundedRect = (x, y, w, h, radius, fill, stroke, lineWidth = 1) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke(); }
  };
  const poly = (points, color) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  const centerText = (text, cx, y, font, color) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = "center";
    ctx.fillText(text, cx, y);
    ctx.textAlign = "left";
  };
  const ellipsize = (text, maxWidth) => {
    let value = String(text || "");
    if (ctx.measureText(value).width <= maxWidth) return value;
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
    return `${value}…`;
  };
  const wrapLines = (text, maxWidth) => {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) { lines.push(line); line = word; } else line = candidate;
    });
    if (line) lines.push(line);
    return lines;
  };

  const drawBase = (x) => roundedRect(x + 0.5, 0.5, CW - 1, CH - 1, 18, "#ffffff", "#dfe4ec", 1);
  const drawFoot = (x, top, fill) => {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, 0, CW, CH, 18); ctx.clip();
    ctx.fillStyle = fill; ctx.fillRect(x, top, CW, CH - top);
    ctx.beginPath(); ctx.ellipse(x + CW / 2, top, CW / 2, 45, 0, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + CW / 2, top, CW / 2, 45, 0, 0, Math.PI); ctx.lineWidth = 3; ctx.strokeStyle = ORANGE; ctx.stroke();
    ctx.restore();
  };
  const drawHeader = (x) => {
    if (logo) {
      const ratio = Math.min(160 / logo.width, 68 / logo.height);
      const w = logo.width * ratio;
      const h = logo.height * ratio;
      ctx.drawImage(logo, x + (CW - w) / 2, 10 + (68 - h) / 2, w, h);
    }
    centerText("TRANSFORMING ENERGY SOLUTIONS", x + CW / 2, 83, `800 9px ${FONT}`, "#1e3a6b");
  };
  const drawRule = (x, y, w) => {
    ctx.strokeStyle = "#e0a27a"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + CW / 2 - w / 2, y); ctx.lineTo(x + CW / 2 + w / 2, y); ctx.stroke();
    ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(x + CW / 2, y, 3, 0, Math.PI * 2); ctx.fill();
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, CH);

  /* ---------- FRONT ---------- */
  drawBase(0);
  drawFoot(0, 380, NAVY);
  drawHeader(0);
  poly([[0, 100], [110, 160], [0, 220]], ORANGE);
  poly([[0, 117], [110, 160], [0, 203]], NAVY);
  poly([[CW, 100], [CW - 110, 160], [CW, 220]], ORANGE);
  poly([[CW, 117], [CW - 110, 160], [CW, 203]], NAVY);

  const isSalesExecutive = person?.kind === "Sales Executive";
  const photoCenterY = isSalesExecutive ? 145 : 160;
  const photoRadius = isSalesExecutive ? 48 : 72;
  ctx.beginPath(); ctx.arc(180, photoCenterY, photoRadius + 5, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(180, photoCenterY, photoRadius, 0, Math.PI * 2); ctx.clip();
  if (portrait) {
    const side = Math.min(portrait.width, portrait.height);
    const photoDiameter = photoRadius * 2;
    ctx.drawImage(portrait, (portrait.width - side) / 2, (portrait.height - side) / 2, side, side, 180 - photoRadius, photoCenterY - photoRadius, photoDiameter, photoDiameter);
  } else {
    ctx.fillStyle = "#fff2dc"; ctx.fillRect(180 - photoRadius, photoCenterY - photoRadius, photoRadius * 2, photoRadius * 2);
    centerText(initials, 180, photoCenterY + 12, `900 ${isSalesExecutive ? 32 : 40}px ${FONT}`, "#0b356d");
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(180, photoCenterY, photoRadius - 1.25, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = "#2b3a63"; ctx.stroke();

  const cardName = person?.name || "Team Member";
  let nameSize = 26;
  ctx.font = `700 ${nameSize}px ${FONT}`;
  while (nameSize > 16 && ctx.measureText(cardName).width > 316) { nameSize -= 1; ctx.font = `700 ${nameSize}px ${FONT}`; }
  centerText(cardName, 180, isSalesExecutive ? 216 : 257, `700 ${isSalesExecutive ? Math.min(nameSize, 23) : nameSize}px ${FONT}`, INK);
  drawRule(0, isSalesExecutive ? 228 : 270, 120);

  let rowTop = isSalesExecutive ? 237 : 276;
  const rowHeight = isSalesExecutive ? 27 : 26;
  buildFields(person).forEach((row) => {
    const cy = rowTop + rowHeight / 2;
    ctx.beginPath(); ctx.arc(47, cy, 11, 0, Math.PI * 2); ctx.fillStyle = NAVY; ctx.fill();
    drawIcon(ctx, row.icon, 47, cy, 12, "#ffffff");
    ctx.font = `800 ${isSalesExecutive ? 10.5 : 12.5}px ${FONT}`; ctx.fillStyle = LABEL;
    ctx.fillText(row.label, 66, cy + 4.5);
    const colonX = 66 + ctx.measureText(row.label).width + 7;
    ctx.fillText(":", colonX, cy + 4.5);
    ctx.font = `700 ${isSalesExecutive ? 10.5 : 12.5}px ${FONT}`; ctx.fillStyle = "#3a3a3a";
    const valueX = colonX + 10;
    ctx.fillText(ellipsize(row.value, Math.max(80, 324 - valueX)), valueX, cy + 4.5);
    ctx.strokeStyle = "#cfd3da"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(66, rowTop + rowHeight); ctx.lineTo(324, rowTop + rowHeight); ctx.stroke();
    rowTop += rowHeight;
  });
  if (person?.kind !== "Partner" && !isSalesExecutive) {
    const cy = rowTop + 13;
    drawIcon(ctx, "drop", 47, cy, 18, "#d62828", "#d62828");
    ctx.font = `800 12.5px ${FONT}`; ctx.fillStyle = LABEL;
    ctx.fillText("Blood Group", 66, cy + 4.5);
    const labelWidth = ctx.measureText("Blood Group").width;
    ctx.fillText(":", 66 + labelWidth + 5, cy + 4.5);
    ctx.font = `700 12.5px ${FONT}`; ctx.fillStyle = "#3a3a3a";
    ctx.fillText(String(person?.bloodGroup || person?.blood_group || "Not provided"), 66 + labelWidth + 16, cy + 4.5);
  }
  drawIcon(ctx, "sun", 180, 450, 26, "#ffffff");
  centerText("BUILDING A SUSTAINABLE TOMORROW", 180, 484, `800 9px ${FONT}`, "#ffffff");

  /* ---------- BACK ---------- */
  const bx = CW + 20;
  const gradient = ctx.createLinearGradient(bx, 360, bx + CW, CH);
  gradient.addColorStop(0, "#1b2c6f");
  gradient.addColorStop(1, "#4a3a96");
  drawBase(bx);
  drawFoot(bx, 360, gradient);
  drawHeader(bx);
  drawRule(bx, 104, 170);
  roundedRect(bx + 100, 122, 160, 28, 14, "#2b3a7c");
  centerText("ABOUT CARD", bx + 180, 141, `800 14px ${FONT}`, "#ffffff");

  ctx.font = `600 11px ${FONT}`; ctx.fillStyle = "#2c3e6b";
  let textY = 166;
  const backText = isSalesExecutive ? [
    `Email: ${person?.email || ""}`,
    `Address: ${[person?.address, person?.city, person?.district, person?.state].filter(Boolean).join(", ").slice(0, 145)}${String(person?.address || "").length > 100 ? "…" : ""}`,
  ] : ABOUT_TEXT;
  backText.forEach((paragraph) => {
    wrapLines(paragraph, 300).forEach((line) => { ctx.fillText(line, bx + 30, textY); textY += 16; });
    textY += 4;
  });
  ctx.strokeStyle = "#1f3a6b"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(bx + 36, 280); ctx.lineTo(bx + 324, 280); ctx.stroke();
  roundedRect(bx + 85, 296, 190, 28, 14, "#2b3a7c");
  centerText("AUTHORIZED SIGNATURE", bx + 180, 314, `800 12.5px ${FONT}`, "#ffffff");
  centerText(SIGNATORY, bx + 180, 351, 'italic 26px "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive', "#111827");
  centerText("(Authorized Signatory)", bx + 180, 372, `600 12px ${FONT}`, "#172033");

  ctx.save();
  ctx.beginPath(); ctx.roundRect(bx, 0, CW, CH, 18); ctx.clip();
  ctx.fillStyle = "#ffffff"; ctx.fillRect(bx, 464, CW, 36);
  ctx.restore();
  const branchAddress = getBranchAddress(person);
  if (isSalesExecutive && person?.validUntil) {
    const dateLabel = (value) => new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    centerText(`ISSUED ${dateLabel(person.issuedAt)} · VALID UNTIL ${dateLabel(person.validUntil)}`, bx + 180, 410, `800 9px ${FONT}`, "#ffffff");
  }
  if (branchAddress) centerText(branchAddress, bx + 180, isSalesExecutive ? 425 : 410, `700 10px ${FONT}`, "#ffffff");
  centerText(COMPANY_WEBSITE, bx + 180, branchAddress || isSalesExecutive ? 438 : 431, `700 12px ${FONT}`, "#ffffff");
  centerText(COMPANY_MOBILE, bx + 180, branchAddress || isSalesExecutive ? 454 : 453, `700 12px ${FONT}`, "#ffffff");
  centerText("THANK YOU FOR BEING A PART OF MANYATA FAMILY", bx + 180, 485, `700 10px ${FONT}`, LABEL);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, 0.94));
  if (!blob) throw new Error("Could not create the ID card image.");
  return blob;
}

async function createIdentityCardPdf(person, initials) {
  const jpegBlob = await renderIdentityCards(person, initials, "image/jpeg");
  const bitmap = await createImageBitmap(jpegBlob);
  const cropCard = async (side) => {
    const cardCanvas = document.createElement("canvas");
    cardCanvas.width = CW * 2;
    cardCanvas.height = CH * 2;
    const cardContext = cardCanvas.getContext("2d");
    if (!cardContext) throw new Error("Your browser could not prepare the ID card PDF.");
    const sourceX = side === "front" ? 0 : (CW + 20) * 2;
    cardContext.drawImage(bitmap, sourceX, 0, CW * 2, CH * 2, 0, 0, CW * 2, CH * 2);
    const blob = await new Promise((resolve) => cardCanvas.toBlob(resolve, "image/jpeg", 0.96));
    if (!blob) throw new Error("Could not create an ID card PDF page.");
    return new Uint8Array(await blob.arrayBuffer());
  };
  const [frontBytes, backBytes] = await Promise.all([cropCard("front"), cropCard("back")]);
  bitmap.close();
  const encoder = new TextEncoder();
  const parts = [];
  const offsets = Array(9).fill(0);
  let byteLength = 0;
  const append = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    parts.push(bytes);
    byteLength += bytes.length;
  };
  const object = (number, body) => {
    offsets[number] = byteLength;
    append(`${number} 0 obj\n${body}\nendobj\n`);
  };

  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>");
  const addCardPage = (pageObject, imageObject, contentObject, imageBytes) => {
    object(pageObject, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${CW} ${CH}] /Resources << /XObject << /CardImage ${imageObject} 0 R >> >> /Contents ${contentObject} 0 R >>`);
    offsets[imageObject] = byteLength;
    append(`${imageObject} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${CW * 2} /Height ${CH * 2} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`);
    append(imageBytes);
    append("\nendstream\nendobj\n");
    const content = `q\n${CW} 0 0 ${CH} 0 0 cm\n/CardImage Do\nQ\n`;
    object(contentObject, `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}endstream`);
  };
  addCardPage(3, 4, 5, frontBytes);
  addCardPage(6, 7, 8, backBytes);
  const xrefOffset = byteLength;
  append(`xref\n0 9\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 9 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}

export default function ProfileIdentityCard({ person, className = "", allowDownload = false, allowShare = false }) {
  const { user } = useAuth();
  const [printing, setPrinting] = useState(false);
  const [exportError, setExportError] = useState("");
  const canDownload = allowDownload || user?.role === "owner" || isTejashHrEmployee(user);
  const name = person?.name || "Team Member";
  const bloodGroup = person?.bloodGroup || person?.blood_group || "";
  const safeName = filenamePart(name, "team-member");
  const safeId = filenamePart(person?.id, "no-id");
  const downloadFilename = `${safeName}-${safeId}-id-card`;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "M";
  const fields = buildFields(person);

  const downloadFile = (blob, extension) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${downloadFilename}.${extension}`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadCard = async () => {
    setExportError("");
    setPrinting(true);
    try {
      const blob = await createIdentityCardPdf(person, initials);
      downloadFile(blob, "pdf");
    } catch (error) {
      setExportError(error.message || "Could not download the PDF ID card.");
    } finally {
      setPrinting(false);
    }
  };

  const downloadImage = async (format) => {
    const pair = document.querySelector(".profile-id-pair");
    if (!pair) return;
    setPrinting(true);
    setExportError("");
    try {
      const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
      const blob = await renderIdentityCards(person, initials, mimeType);
      downloadFile(blob, format);
    } catch (error) {
      setExportError(error.message || `Could not download the ${format.toUpperCase()} ID card.`);
    } finally {
      setPrinting(false);
    }
  };

  const shareCard = async () => {
    setExportError("");
    setPrinting(true);
    let whatsappWindow = null;
    try {
      if (!(navigator.canShare && navigator.share)) whatsappWindow = window.open("about:blank", "_blank");
      const blob = await renderIdentityCards(person, initials, "image/png");
      const file = new File([blob], `${downloadFilename}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        whatsappWindow?.close();
        await navigator.share({ files: [file], title: `${name} · Manyata ID Card`, text: `Manyata Enterprises ID card for ${name} (${person?.id || ""})` });
      } else {
        downloadFile(blob, "png");
        const message = `Manyata Enterprises ID card for ${name} (${person?.id || ""}). I have downloaded the PNG card; please attach it to this WhatsApp message.`;
        if (whatsappWindow) whatsappWindow.location.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
        else window.location.href = `https://wa.me/?text=${encodeURIComponent(message)}`;
      }
    } catch (error) {
      whatsappWindow?.close();
      if (error?.name !== "AbortError") setExportError(error.message || "Could not share the ID card.");
    } finally {
      setPrinting(false);
    }
  };

  return <section className={`profile-id-section rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
    <style>{`
      .profile-id-pair { display:grid; max-width:760px; margin:0 auto; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px; }
      .profile-id-cell { container-type:inline-size; min-width:0; }
      .profile-id-card { position:relative; box-sizing:border-box; width:100%; aspect-ratio:.72; overflow:hidden; border:.1em solid #dfe4ec; border-radius:1.8em; background:#fff; box-shadow:0 8px 22px rgba(12,47,86,.12); color:#102b55; font-family:Arial,Helvetica,sans-serif; font-size:calc(100cqw / 36); }
      .profile-id-card > * { position:absolute; margin:0; }

      /* shared pieces */
      .profile-id-foot { left:0; right:0; bottom:0; top:38em; background:#1d2a6b; }
      .profile-id-back .profile-id-foot { top:36em; background:linear-gradient(110deg,#1b2c6f,#4a3a96); }
      .profile-id-foot:before { content:""; position:absolute; left:0; width:100%; top:-4.5em; height:9em; box-sizing:border-box; border-radius:50%; background:#fff; border-bottom:.3em solid #f58b16; }
      .profile-id-logo { top:1em; left:50%; width:16em; height:6.8em; margin-left:-8em !important; object-fit:contain; }
      .profile-id-tag { top:7.4em; left:0; right:0; height:1.2em; line-height:1.2em; text-align:center; }
      .profile-id-tag span { font-size:.9em; font-weight:800; color:#1e3a6b; }
      .profile-id-rule { top:27em; left:50%; width:12em; margin-left:-6em !important; height:.1em; background:#e0a27a; }
      .profile-id-rule:after { content:""; position:absolute; left:50%; top:50%; width:.6em; height:.6em; margin:-.3em 0 0 -.3em; border-radius:50%; background:#f58b16; }
      .profile-id-rule-back { top:10.4em; width:17em; margin-left:-8.5em !important; }

      /* front */
      .profile-id-sw { top:10em; width:11em; height:12em; background:#f58b16; }
      .profile-id-sw:after { content:""; position:absolute; inset:0; background:#1d2a6b; }
      .profile-id-sw-l { left:0; clip-path:polygon(0 0,100% 50%,0 100%); }
      .profile-id-sw-l:after { clip-path:polygon(0 14%,100% 50%,0 86%); }
      .profile-id-sw-r { right:0; clip-path:polygon(100% 0,0 50%,100% 100%); }
      .profile-id-sw-r:after { clip-path:polygon(100% 14%,0 50%,100% 86%); }
      .profile-id-photo { top:8.8em; left:50%; width:14.4em; height:14.4em; margin-left:-7.2em !important; box-sizing:border-box; display:grid; place-items:center; overflow:hidden; border:.25em solid #2b3a63; border-radius:50%; background:#fff2dc; box-shadow:0 0 0 .5em #fff; color:#0b356d; }
      .profile-id-photo img { width:100%; height:100%; object-fit:cover; }
      .profile-id-photo span { font-size:4em; font-weight:900; }
      .profile-id-name { top:23.2em; left:2em; right:2em; height:3.2em; line-height:3.2em; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .profile-id-name span { font-size:2.6em; font-weight:700; color:#2b2b2b; }
      .profile-id-fields { left:3.6em; right:3.6em; top:27.6em; }
      .profile-id-row { display:flex; align-items:center; height:2.6em; background:linear-gradient(#cfd3da,#cfd3da) bottom right / calc(100% - 3em) .1em no-repeat; }
      .profile-id-ico { display:grid; place-items:center; flex:none; width:2.2em; height:2.2em; margin-right:.8em; border-radius:50%; background:#1d2a6b; color:#fff; }
      .profile-id-ico svg { width:1.2em; height:1.2em; }
      .profile-id-row b { flex:none; width:5.92em; font-size:1.25em; font-weight:800; color:#1f2a4d; white-space:nowrap; }
      .profile-id-row-designation b { width:7em; }
      .profile-id-row i { flex:none; width:.64em; font-size:1.25em; font-style:normal; font-weight:800; color:#1f2a4d; }
      .profile-id-val { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:1.25em; font-weight:700; color:#3a3a3a; }
      .profile-id-blood { background:none; }
      .profile-id-blood .profile-id-ico { background:none; }
      .profile-id-blood .profile-id-ico svg { width:1.8em; height:1.8em; color:#d62828; fill:#d62828; }
      .profile-id-blood b { width:auto; }
      .profile-id-blood i { width:auto; padding:0 .4em; }
      .profile-id-sun { top:43.7em; left:50%; width:2.6em; height:2.6em; margin-left:-1.3em !important; color:#fff; }
      .profile-id-slogan { bottom:1.2em; left:0; right:0; height:1.4em; line-height:1.4em; text-align:center; }
      .profile-id-slogan span { font-size:.9em; font-weight:800; color:#fff; }

      /* back */
      .profile-id-pill { left:50%; width:16em; margin-left:-8em !important; height:2.8em; line-height:2.8em; border-radius:999px; background:#2b3a7c; color:#fff; text-align:center; }
      .profile-id-pill span { font-size:1.4em; font-weight:800; }
      .profile-id-pill-about { top:12.2em; }
      .profile-id-pill-sign { top:29.6em; width:19em; margin-left:-9.5em !important; }
      .profile-id-pill-sign span { font-size:1.25em; }
      .profile-id-about { top:15.2em; left:3em; right:3em; }
      .profile-id-about p { margin:0 0 .4em; font-size:1.1em; line-height:1.45; font-weight:600; color:#2c3e6b; }
      .profile-id-hr { top:28em; left:3.6em; right:3.6em; height:.1em; background:#1f3a6b; }
      .profile-id-sig { top:32em; left:0; right:0; height:4.2em; line-height:4.2em; text-align:center; }
      .profile-id-sig span { font-family:"Brush Script MT","Segoe Script","Lucida Handwriting",cursive; font-size:2.6em; font-style:italic; color:#111827; white-space:nowrap; }
      .profile-id-signatory { top:36em; left:0; right:0; height:1.6em; line-height:1.6em; text-align:center; }
      .profile-id-signatory span { font-size:1.2em; font-weight:600; color:#172033; }
      .profile-id-contact { top:41.2em; left:0; right:0; height:4.8em; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.6em; color:#fff; }
      .profile-id-contact-with-address { top:40.2em; height:5.8em; gap:.35em; }
      .profile-id-contact span { font-size:1.15em; line-height:1.2; font-weight:700; }
      .profile-id-sales-executive.profile-id-front .profile-id-logo { top:.6em; height:6em; }
      .profile-id-sales-executive.profile-id-front .profile-id-tag { top:6.7em; }
      .profile-id-sales-executive.profile-id-front .profile-id-photo { top:8.1em; }
      .profile-id-sales-executive.profile-id-front .profile-id-name { top:19.2em; height:2.6em; line-height:2.6em; }
      .profile-id-sales-executive.profile-id-front .profile-id-name span { font-size:2.3em; }
      .profile-id-sales-executive.profile-id-front .profile-id-rule { top:21.8em; }
      .profile-id-sales-executive.profile-id-front .profile-id-fields { top:22.8em; left:2.1em; right:2.1em; }
      .profile-id-sales-executive.profile-id-front .profile-id-row { height:2.25em; }
      .profile-id-sales-executive.profile-id-front .profile-id-row b { width:6.7em; font-size:1.05em; }
      .profile-id-sales-executive.profile-id-front .profile-id-row-designation b { width:7em; }
      .profile-id-sales-executive.profile-id-front .profile-id-row i,
      .profile-id-sales-executive.profile-id-front .profile-id-val { font-size:1.05em; }
      .profile-id-sales-executive.profile-id-back .profile-id-about { max-height:11em; overflow:hidden; }
      .profile-id-sales-executive.profile-id-back .profile-id-about p { overflow-wrap:anywhere; font-size:1em; }
      .profile-id-sales-executive.profile-id-back .profile-id-contact { top:40em; height:6em; gap:.25em; }
      .profile-id-thank { left:0; right:0; bottom:0; height:3.6em; line-height:3.6em; background:#fff; text-align:center; font-weight:700; color:#1f2a4d; }

      @media (max-width: 760px) { .profile-id-pair { grid-template-columns:1fr; } .profile-id-cell { width:min(100%,360px); margin:0 auto; } }
      @media print {
        body.printing-profile-id * { visibility:hidden !important; }
        body.printing-profile-id .profile-id-print-root, body.printing-profile-id .profile-id-print-root * { visibility:visible !important; print-color-adjust:exact !important; -webkit-print-color-adjust:exact !important; }
        body.printing-profile-id .profile-id-print-root { position:fixed !important; inset:0 auto auto 50% !important; z-index:999999 !important; width:124mm !important; padding:0 !important; transform:translateX(-50%) !important; background:white !important; }
        body.printing-profile-id .profile-id-section { border:0 !important; box-shadow:none !important; }
        body.printing-profile-id .profile-id-pair { width:124mm !important; max-width:none !important; grid-template-columns:60mm 60mm !important; gap:4mm !important; }
        body.printing-profile-id .profile-id-card { box-shadow:none !important; }
        body.printing-profile-id .profile-id-head, body.printing-profile-id .profile-id-download { display:none !important; }
        @page { size:A4 portrait; margin:12mm; }
      }
    `}</style>
    <div className="profile-id-print-root">
      <div className="profile-id-head mb-3 flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-bold text-navy">Manyata ID Card</h3><p className="text-xs text-muted">Front and back · ID: {person?.id || "—"}</p></div>
        {(canDownload || allowShare) && <div className="profile-id-download flex flex-wrap items-center gap-2">{canDownload && <><span className="text-xs font-semibold text-muted">Download:</span><button type="button" onClick={() => downloadImage("png")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>{printing ? "Preparing..." : "PNG"}</button><button type="button" onClick={() => downloadImage("jpg")} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-amber px-3 py-2 text-xs font-bold text-navy disabled:opacity-60"><Download size={13}/>JPG</button><button type="button" onClick={downloadCard} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><Download size={13}/>PDF</button></>}{allowShare && <button type="button" onClick={shareCard} disabled={printing} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-60"><Share2 size={13}/>WhatsApp</button>}</div>}
      </div>
      {exportError && <p role="alert" className="mb-3 text-xs font-semibold text-red-700">{exportError}</p>}
      <div className="profile-id-pair">
        <div className="profile-id-cell">
          <article className={`profile-id-card profile-id-front${person?.kind === "Sales Executive" ? " profile-id-sales-executive" : ""}`}>
            <div className="profile-id-foot" />
            <span className="profile-id-sw profile-id-sw-l" />
            <span className="profile-id-sw profile-id-sw-r" />
            <img className="profile-id-logo" src="/logo.png" alt="Manyata Enterprises" />
            <div className="profile-id-tag"><span>TRANSFORMING ENERGY SOLUTIONS</span></div>
            <div className="profile-id-photo">{person?.photo ? <img src={person.photo} alt={`${name} ID photo`} onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <span>{initials}</span>}</div>
            <div className="profile-id-name"><span>{name}</span></div>
            <div className="profile-id-rule" />
            <div className="profile-id-fields">
              {fields.map((row) => {
                const Icon = FIELD_ICONS[row.icon];
                return <div className={`profile-id-row${row.label === "Designation" ? " profile-id-row-designation" : ""}`} key={row.label}>
                  <span className="profile-id-ico"><Icon /></span><b>{row.label}</b><i>:</i><span className="profile-id-val">{row.value}</span>
                </div>;
              })}
              {person?.kind !== "Partner" && person?.kind !== "Sales Executive" && <div className="profile-id-row profile-id-blood">
                <span className="profile-id-ico"><Droplet /></span><b>Blood Group</b><i>:</i><span className="profile-id-val">{bloodGroup || "Not provided"}</span>
              </div>}
            </div>
            <Sun className="profile-id-sun" />
            <div className="profile-id-slogan"><span>BUILDING A SUSTAINABLE TOMORROW</span></div>
          </article>
        </div>
        <div className="profile-id-cell">
          <article className={`profile-id-card profile-id-back${person?.kind === "Sales Executive" ? " profile-id-sales-executive" : ""}`}>
            <div className="profile-id-foot" />
            <img className="profile-id-logo" src="/logo.png" alt="Manyata Enterprises" />
            <div className="profile-id-tag"><span>TRANSFORMING ENERGY SOLUTIONS</span></div>
            <div className="profile-id-rule profile-id-rule-back" />
            <div className="profile-id-pill profile-id-pill-about"><span>ABOUT CARD</span></div>
            <div className="profile-id-about">{(person?.kind === "Sales Executive" ? [
              `Email: ${person?.email || ""}`,
              `Address: ${[person?.address, person?.city, person?.district, person?.state].filter(Boolean).join(", ").slice(0, 145)}${String(person?.address || "").length > 100 ? "…" : ""}`,
            ] : ABOUT_TEXT).map((line) => <p key={line}>{line}</p>)}</div>
            <div className="profile-id-hr" />
            <div className="profile-id-pill profile-id-pill-sign"><span>AUTHORIZED SIGNATURE</span></div>
            <div className="profile-id-sig"><span>{SIGNATORY}</span></div>
            <div className="profile-id-signatory"><span>(Authorized Signatory)</span></div>
            <div className={`profile-id-contact${getBranchAddress(person) ? " profile-id-contact-with-address" : ""}`}>
              {person?.kind === "Sales Executive" && person?.validUntil && <span>ISSUED {new Date(`${String(person.issuedAt).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · VALID UNTIL {new Date(`${String(person.validUntil).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>}
              {getBranchAddress(person) && <span>{getBranchAddress(person)}</span>}
              <span>{COMPANY_WEBSITE}</span>
              <span>{COMPANY_MOBILE}</span>
            </div>
            <div className="profile-id-thank"><span>THANK YOU FOR BEING A PART OF MANYATA FAMILY</span></div>
          </article>
        </div>
      </div>
    </div>
  </section>;
}
