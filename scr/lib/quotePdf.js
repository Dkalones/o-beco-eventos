import { jsPDF } from "jspdf";
import { brl, fmtDay, timeLabel } from "@/lib/format";

const money = (value) => brl(value).replace(/\u00A0/g, " ");

export function buildQuoteMessage(reservation, paymentsTotal = 0) {
  const price = Number(reservation.price) || 0;
  const pending = Math.max(0, price - paymentsTotal);
  const lines = [
    "Olá! Segue o resumo do seu evento na OBECO Eventos:",
    "",
    `*${reservation.title}*`,
    `Data: ${fmtDay(reservation.date)} · ${timeLabel(reservation.start_time)} às ${timeLabel(reservation.end_time)}`,
    `Espaço: ${reservation.space_name || "—"}`,
    `Convidados: ${reservation.guests || 0}`,
  ];
  if ((reservation.services || []).length) {
    lines.push(`Serviços: ${reservation.services.join(", ")}`);
  }
  lines.push("", `Valor do evento: ${money(price)}`);
  if (paymentsTotal > 0) lines.push(`Já pago: ${money(paymentsTotal)}`);
  if (pending > 0) {
    lines.push(
      `A receber: ${money(pending)} (vencimento ${fmtDay(reservation.due_date || reservation.date)})`,
    );
  } else {
    lines.push("Evento quitado.");
  }
  if (reservation.notes) lines.push("", `Observações: ${reservation.notes}`);
  return lines.join("\n");
}

export function whatsappUrl(phone, message) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  const full = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function downloadQuotePdf(reservation, paymentsTotal = 0) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const left = 48;
  const right = pageW - left;
  const price = Number(reservation.price) || 0;
  const pending = Math.max(0, price - paymentsTotal);

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 78, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text("OBECO Eventos", left, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(163, 230, 53);
  doc.text("Orçamento de evento", left, 57);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(String(reservation.title || "Evento").slice(0, 58), left, 116);

  const rows = [
    ["Data", `${fmtDay(reservation.date)} · ${timeLabel(reservation.start_time)} às ${timeLabel(reservation.end_time)}`],
    ["Espaço", reservation.space_name || "—"],
    ["Convidados", `${reservation.guests || 0}`],
    ["Serviços", (reservation.services || []).join(", ") || "—"],
    ["Cliente", reservation.client_name || "—"],
  ];

  doc.setFontSize(10.5);
  rows.forEach(([label, value], index) => {
    const y = 146 + index * 20;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(label, left, y);
    doc.setTextColor(15, 23, 42);
    doc.text(String(value).slice(0, 76), left + 96, y);
  });

  const boxY = 146 + rows.length * 20 + 14;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(left, boxY, right - left, 112, 8, 8, "FD");

  const moneyRows = [
    ["Valor do evento", money(price), "#0F172A"],
    ["Já pago", money(paymentsTotal), "#15803D"],
    ["A receber", money(pending), pending > 0 ? "#EA580C" : "#15803D"],
    ["Vencimento do saldo", fmtDay(reservation.due_date || reservation.date), "#0F172A"],
  ];
  moneyRows.forEach(([label, value, color], index) => {
    const y = boxY + 28 + index * 22;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, left + 16, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(color);
    doc.text(value, right - 16, y, { align: "right" });
  });

  let cursorY = boxY + 150;
  if (reservation.notes) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("OBSERVAÇÕES", left, cursorY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const noteLines = doc.splitTextToSize(String(reservation.notes), right - left);
    doc.text(noteLines.slice(0, 8), left, cursorY + 16);
    cursorY += 16 + noteLines.slice(0, 8).length * 14;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Emitido em ${new Date().toLocaleDateString("pt-BR")} · OBECO Eventos · Seu próximo grande evento começa aqui.`,
    left,
    Math.max(cursorY + 30, 760),
  );

  const slug = String(reservation.title || "evento")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`orcamento-${slug || "evento"}.pdf`);
}