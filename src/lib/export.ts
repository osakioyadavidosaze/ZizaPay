"use client";

import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { naira } from "@/lib/format";

/** Export a DOM node to a sharp PNG and trigger download. */
export async function exportNodeAsPng(
  node: HTMLElement,
  filename: string,
): Promise<void> {
  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: 3,
    backgroundColor: "#ffffff",
  });
  triggerDownload(dataUrl, filename);
}

/** Export a DOM node to a PDF (via PNG) and trigger download. */
export async function exportNodeAsPdf(
  node: HTMLElement,
  filename: string,
): Promise<void> {
  const dataUrl = await toPng(node, {
    cacheBust: true,
    pixelRatio: 3,
    backgroundColor: "#ffffff",
  });
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW - 48;
  const imgH = (imgW * node.offsetHeight) / node.offsetWidth;
  const fittedH = Math.min(imgH, pageH - 48);
  pdf.addImage(dataUrl, "PNG", 24, 24, imgW, fittedH);
  pdf.save(filename);
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

/** Build a clean text summary for WhatsApp / clipboard sharing. */
export function receiptShareText(params: {
  businessName: string;
  receiptNumber: string;
  customerName: string | null;
  items: { item_name: string; qty: number; unit_price_ngn: number }[];
  total: number;
  amountPaid: number;
  balance: number;
  status: string;
  verifyUrl: string;
}): string {
  const lines: string[] = [];
  lines.push(`*${params.businessName}*`);
  lines.push(
    `${params.customerName ? `Customer: ${params.customerName}\n` : ""}Receipt #${params.receiptNumber}`,
  );
  lines.push("———————————");
  params.items.forEach((it) => {
    lines.push(
      `• ${it.item_name} x${it.qty} — ${naira(it.qty * it.unit_price_ngn)}`,
    );
  });
  lines.push("———————————");
  lines.push(`Total: *${naira(params.total)}*`);
  if (params.status !== "paid") {
    lines.push(`Paid: ${naira(params.amountPaid)}`);
    lines.push(`Balance due: *${naira(params.balance)}*`);
  } else {
    lines.push("Status: *PAID* ✅");
  }
  lines.push("");
  lines.push(`Verify receipt: ${params.verifyUrl}`);
  lines.push("_Generated with Zazi Pay_");
  return lines.join("\n");
}