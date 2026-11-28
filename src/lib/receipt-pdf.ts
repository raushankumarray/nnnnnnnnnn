"use client";

import { jsPDF } from "jspdf";

export interface ReceiptOrderData {
  id?: string;
  orderId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  items?: Array<{
    title?: string;
    quantity?: number;
    price?: number;
  }>;
  subtotal?: number;
  gst?: number;
  totalAmount?: number;
  merchantUpiId?: string;
  transactionRef?: string;
  utrNumber?: string;
  upiApp?: string;
  paymentStatus?: string;
  orderStatus?: string;
  createdAt?: string;
  confirmedAt?: string;
  trackingType?: string;
  projectStage?: string;
  projectProgress?: number;
  courierPartner?: string;
  trackingNumber?: string;
  dispatchStatus?: string;
}

export function downloadPaymentReceiptPdf(order: ReceiptOrderData) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const orderCode = order.orderId || order.id || "ORD-NPB";

  // Top Header Banner
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 112, "F");

  doc.setFillColor(242, 140, 48); // Primary Orange accent strip
  doc.rect(0, 112, pageWidth, 5, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("NPB MEDIA", margin, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text("OFFICIAL PAYMENT RECEIPT & TAX INVOICE", margin, 68);
  doc.text("Support: +91 8877300114  |  Merchant UPI: " + (order.merchantUpiId || "8877300114m@pnb"), margin, 86);

  // Status Pill on Header Right
  doc.setFillColor(16, 185, 129);
  doc.roundedRect(pageWidth - margin - 130, 34, 130, 28, 6, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("VERIFIED & PAID", pageWidth - margin - 65, 52, { align: "center" });

  let y = 148;

  // Invoice & Customer Info Grid
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text("BILLED TO", margin, y);
  doc.text("PAYMENT DETAILS", pageWidth / 2 + 12, y);

  y += 16;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(order.customerName || "Valued Customer", margin, y);
  doc.text(`Order ID: #${orderCode}`, pageWidth / 2 + 12, y);

  y += 16;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  if (order.customerEmail) {
    doc.text(order.customerEmail, margin, y);
  } else {
    doc.text("Registered Customer Account", margin, y);
  }
  const verifiedDate = new Date(order.confirmedAt || order.createdAt || Date.now()).toLocaleString("en-IN");
  doc.text(`Verified Date: ${verifiedDate}`, pageWidth / 2 + 12, y);

  y += 15;
  doc.text(order.customerPhone ? `Phone: ${order.customerPhone}` : " ", margin, y);
  doc.text(`UPI Ref: ${order.utrNumber || order.transactionRef || "N/A"}`, pageWidth / 2 + 12, y);

  y += 15;
  if (order.customerAddress) {
    const addrLines = doc.splitTextToSize(order.customerAddress, contentWidth / 2 - 20);
    doc.text(addrLines.slice(0, 2), margin, y);
  }
  doc.text(`Method: ${order.upiApp || "UPI QR"} (${order.merchantUpiId || "8877300114m@pnb"})`, pageWidth / 2 + 12, y);

  y += 38;

  // Table Header
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, contentWidth, 28, 4, 4, "F");
  doc.setTextColor(71, 85, 105);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("#", margin + 12, y + 18);
  doc.text("PRODUCT / MODULE / PROJECT", margin + 36, y + 18);
  doc.text("QTY", pageWidth - margin - 180, y + 18, { align: "right" });
  doc.text("UNIT PRICE", pageWidth - margin - 105, y + 18, { align: "right" });
  doc.text("AMOUNT", pageWidth - margin - 12, y + 18, { align: "right" });

  y += 42;

  const items = Array.isArray(order.items) ? order.items : [];
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);

  items.forEach((item, idx) => {
    const qty = Number(item.quantity || 1);
    const price = Number(item.price || 0);
    const lineTotal = qty * price;

    doc.text(String(idx + 1), margin + 12, y);
    const titleLines = doc.splitTextToSize(item.title || "Software Module", 240);
    doc.text(titleLines[0], margin + 36, y);
    doc.text(String(qty), pageWidth - margin - 180, y, { align: "right" });
    doc.text(`INR ${price.toLocaleString("en-IN")}`, pageWidth - margin - 105, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(`INR ${lineTotal.toLocaleString("en-IN")}`, pageWidth - margin - 12, y, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += 14;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
  });

  // Totals Summary Box
  y += 8;
  const totalsX = pageWidth - margin - 230;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(totalsX, y, 230, 96, 6, 6, "F");

  const subtotal = Number(order.subtotal || 0);
  const gst = Number(order.gst || 0);
  const totalAmount = Number(order.totalAmount || subtotal + gst);

  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text("Subtotal:", totalsX + 16, y + 24);
  doc.setTextColor(15, 23, 42);
  doc.text(`INR ${subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - margin - 16, y + 24, { align: "right" });

  doc.setTextColor(100, 116, 139);
  doc.text("GST (18%):", totalsX + 16, y + 46);
  doc.setTextColor(15, 23, 42);
  doc.text(`INR ${gst.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - margin - 16, y + 46, { align: "right" });

  doc.setDrawColor(203, 213, 225);
  doc.line(totalsX + 14, y + 60, pageWidth - margin - 14, y + 60);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(16, 185, 129);
  doc.text("Total Paid:", totalsX + 16, y + 82);
  doc.text(`INR ${totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, pageWidth - margin - 16, y + 82, { align: "right" });

  // Fulfillment / Tracking Summary if available
  y += 126;
  if (order.projectStage || order.courierPartner || order.dispatchStatus) {
    doc.setFillColor(239, 246, 255);
    doc.roundedRect(margin, y, contentWidth, 64, 6, 6, "F");
    doc.setTextColor(30, 64, 175);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("FULFILLMENT & TRACKING SUMMARY", margin + 14, y + 22);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 41, 59);
    let trackLine = "";
    if (order.projectStage) {
      trackLine += `Project Status: ${order.projectStage} (${Number(order.projectProgress || 0)}%)`;
    }
    if (order.courierPartner || order.dispatchStatus) {
      if (trackLine) trackLine += "   |   ";
      trackLine += `Courier: ${order.courierPartner || "Assigned"} - ${order.dispatchStatus || "Processing"}${order.trackingNumber ? ` (AWB: ${order.trackingNumber})` : ""}`;
    }
    doc.text(trackLine, margin + 14, y + 44);
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 48;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 14, pageWidth - margin, footerY - 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text("This is a computer-generated verified payment receipt from NPB Media.", margin, footerY);
  doc.text(`Transaction Ref: ${order.transactionRef || orderCode}`, pageWidth - margin, footerY, { align: "right" });

  doc.save(`NPB-Media-Receipt-${orderCode}.pdf`);
}
