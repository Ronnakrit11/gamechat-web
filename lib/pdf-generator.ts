import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import type { Document, CompanyInfo2 } from "@/lib/api"
import { SARABUN_REGULAR } from "@/lib/fonts/sarabun-regular"
import { SARABUN_BOLD } from "@/lib/fonts/sarabun-bold"

export async function loadImageAsBase64(url: string): Promise<string | null> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null

  console.log("[loadImageAsBase64] Loading URL:", url)

  // Use Go backend proxy to avoid CORS issues with R2 storage
  try {
    const proxyUrl = `${API_URL}/api/proxy-image?url=${encodeURIComponent(url)}`
    console.log("[loadImageAsBase64] Trying proxy:", proxyUrl)
    const headers: Record<string, string> = {}
    if (token) headers["Authorization"] = `Bearer ${token}`
    const response = await fetch(proxyUrl, { headers })
    console.log("[loadImageAsBase64] Proxy response status:", response.status)
    if (response.ok) {
      const blob = await response.blob()
      console.log("[loadImageAsBase64] Proxy blob size:", blob.size, "type:", blob.type)
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(blob)
      })
    }
  } catch (err) {
    console.log("[loadImageAsBase64] Proxy failed:", err)
  }

  // Fallback: Direct fetch (works if CORS is configured)
  try {
    console.log("[loadImageAsBase64] Trying direct fetch:", url)
    const response = await fetch(url)
    console.log("[loadImageAsBase64] Direct response status:", response.status)
    if (response.ok) {
      const blob = await response.blob()
      console.log("[loadImageAsBase64] Direct blob size:", blob.size, "type:", blob.type)
      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(blob)
      })
    }
  } catch (err) {
    console.log("[loadImageAsBase64] Direct fetch failed:", err)
  }

  console.log("[loadImageAsBase64] All methods failed, returning null")
  return null
}

const DOC_TYPE_LABELS: Record<string, string> = {
  quotation: "ใบเสนอราคา / Quotation",
  invoice: "ใบเรียกเก็บเงิน / Invoice",
  receipt: "ใบเสร็จรับเงิน / Receipt",
}

const DOC_TYPE_LABELS_SHORT: Record<string, string> = {
  quotation: "QT",
  invoice: "INV",
  receipt: "RC",
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export async function generatePDFBlob(doc: Document, companyInfo: CompanyInfo2 | null, logoBase64?: string | null): Promise<Blob> {
  const pdf = buildPDF(doc, companyInfo, logoBase64)
  return pdf.output("blob")
}

export async function generatePDF(doc: Document, companyInfo: CompanyInfo2 | null, logoBase64?: string | null) {
  const pdf = buildPDF(doc, companyInfo, logoBase64)
  const fileName = `${doc.documentNumber}.pdf`
  pdf.save(fileName)
}

function buildPDF(doc: Document, companyInfo: CompanyInfo2 | null, logoBase64?: string | null): jsPDF {
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  })

  // Register Thai fonts
  pdf.addFileToVFS("Sarabun-Regular.ttf", SARABUN_REGULAR)
  pdf.addFont("Sarabun-Regular.ttf", "Sarabun", "normal")
  pdf.addFileToVFS("Sarabun-Bold.ttf", SARABUN_BOLD)
  pdf.addFont("Sarabun-Bold.ttf", "Sarabun", "bold")

  const pageWidth = pdf.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - margin * 2
  let y = margin

  pdf.setFont("Sarabun")

  // === HEADER SECTION ===
  // Company Logo + Info (left side)
  let logoWidth = 0
  const logoSize = 18 // mm
  if (logoBase64) {
    try {
      pdf.addImage(logoBase64, "AUTO", margin, y, logoSize, logoSize)
      logoWidth = logoSize + 4 // logo width + gap
    } catch {
      logoWidth = 0
    }
  }

  const textX = margin + logoWidth
  pdf.setFontSize(16)
  pdf.setFont("Sarabun", "bold")
  const companyName = companyInfo?.companyName || "Company Name"
  pdf.text(companyName, textX, y + 6)

  pdf.setFontSize(9)
  pdf.setFont("Sarabun", "normal")
  y += 12
  if (companyInfo?.address) {
    pdf.text(companyInfo.address, textX, y)
    y += 4
  }
  if (companyInfo?.phone) {
    pdf.text("Tel: " + companyInfo.phone, textX, y)
    y += 4
  }
  if (companyInfo?.email) {
    pdf.text("Email: " + companyInfo.email, textX, y)
    y += 4
  }
  if (companyInfo?.taxId) {
    pdf.text("Tax ID: " + companyInfo.taxId, textX, y)
    y += 4
  }
  // Ensure y is below the logo if logo is taller than text
  if (logoWidth > 0) {
    const logoBottom = margin + logoSize
    if (y < logoBottom) y = logoBottom
  }

  // Document Type Title (right side)
  const titleY = margin
  pdf.setFontSize(20)
  pdf.setFont("Sarabun", "bold")
  const docTitle = DOC_TYPE_LABELS[doc.documentType] || doc.documentType
  pdf.text(docTitle, pageWidth - margin, titleY + 6, { align: "right" })

  pdf.setFontSize(10)
  pdf.setFont("Sarabun", "normal")
  pdf.text("No: " + doc.documentNumber, pageWidth - margin, titleY + 14, { align: "right" })
  pdf.text("Date: " + formatDate(doc.createdAt), pageWidth - margin, titleY + 19, { align: "right" })

  y = Math.max(y, titleY + 24) + 6

  // Divider line
  pdf.setDrawColor(200, 200, 200)
  pdf.setLineWidth(0.5)
  pdf.line(margin, y, pageWidth - margin, y)
  y += 8

  // === CUSTOMER SECTION ===
  pdf.setFontSize(11)
  pdf.setFont("Sarabun", "bold")
  pdf.text("Bill To / Customer", margin, y)
  y += 6

  pdf.setFontSize(9)
  pdf.setFont("Sarabun", "normal")
  if (doc.customerName) {
    pdf.text("Name: " + doc.customerName, margin, y)
    y += 4
  }
  if (doc.customerAddress) {
    pdf.text("Address: " + doc.customerAddress, margin, y)
    y += 4
  }
  if (doc.customerPhone) {
    pdf.text("Tel: " + doc.customerPhone, margin, y)
    y += 4
  }
  if (doc.customerEmail) {
    pdf.text("Email: " + doc.customerEmail, margin, y)
    y += 4
  }

  y += 6

  // === ITEMS TABLE ===
  const tableHead = [["#", "Description", "Qty", "Unit Price", "Amount"]]
  const tableBody = doc.items.map((item, index) => {
    const desc = item.description ? `${item.name}\n${item.description}` : item.name
    return [
      String(index + 1),
      desc,
      String(item.quantity),
      formatPrice(item.unitPrice),
      formatPrice(item.total),
    ]
  })

  autoTable(pdf, {
    startY: y,
    head: tableHead,
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [51, 51, 51],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
      halign: "center",
      font: "Sarabun",
    },
    bodyStyles: {
      fontSize: 9,
      cellPadding: 3,
      font: "Sarabun",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 12 },
      1: { cellWidth: "auto" },
      2: { halign: "center", cellWidth: 20 },
      3: { halign: "right", cellWidth: 30 },
      4: { halign: "right", cellWidth: 30 },
    },
    margin: { left: margin, right: margin },
    didDrawPage: () => {},
  })

  // Get the Y position after the table
  const finalY = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY || y + 40

  y = finalY + 8

  // === TOTALS SECTION ===
  const totalsX = pageWidth - margin - 70
  const totalsValueX = pageWidth - margin

  pdf.setFontSize(9)
  pdf.setFont("Sarabun", "normal")

  // Subtotal
  pdf.text("Subtotal:", totalsX, y)
  pdf.text(formatPrice(doc.subtotal) + " THB", totalsValueX, y, { align: "right" })
  y += 5

  // VAT
  pdf.text(`VAT ${doc.vatRate}%:`, totalsX, y)
  pdf.text(formatPrice(doc.vatAmount) + " THB", totalsValueX, y, { align: "right" })
  y += 5

  // Divider
  pdf.setDrawColor(100, 100, 100)
  pdf.line(totalsX, y, totalsValueX, y)
  y += 5

  // Total
  pdf.setFontSize(12)
  pdf.setFont("Sarabun", "bold")
  pdf.text("Total:", totalsX, y)
  pdf.text(formatPrice(doc.total) + " THB", totalsValueX, y, { align: "right" })
  y += 10

  // === NOTES ===
  if (doc.notes) {
    pdf.setFontSize(9)
    pdf.setFont("Sarabun", "bold")
    pdf.text("Notes:", margin, y)
    y += 4
    pdf.setFont("Sarabun", "normal")
    const noteLines = pdf.splitTextToSize(doc.notes, contentWidth)
    pdf.text(noteLines, margin, y)
    y += noteLines.length * 4 + 6
  }

  // === SIGNATURE SECTION ===
  y = Math.max(y + 10, 230)

  // Two signature lines
  const sigWidth = 60
  const leftSigX = margin + 20
  const rightSigX = pageWidth - margin - 80

  pdf.setDrawColor(150, 150, 150)
  pdf.setLineWidth(0.3)

  // Left signature
  pdf.line(leftSigX, y, leftSigX + sigWidth, y)
  pdf.setFontSize(8)
  pdf.setFont("Sarabun", "normal")
  pdf.text("Authorized Signature", leftSigX + sigWidth / 2, y + 4, { align: "center" })
  pdf.text("(Company)", leftSigX + sigWidth / 2, y + 8, { align: "center" })

  // Right signature
  pdf.line(rightSigX, y, rightSigX + sigWidth, y)
  pdf.text("Customer Signature", rightSigX + sigWidth / 2, y + 4, { align: "center" })
  pdf.text("(Customer)", rightSigX + sigWidth / 2, y + 8, { align: "center" })

  // === FOOTER ===
  const footerY = pdf.internal.pageSize.getHeight() - 10
  pdf.setFontSize(7)
  pdf.setTextColor(150, 150, 150)
  pdf.text(
    `Generated on ${new Date().toLocaleDateString("th-TH")} | ${DOC_TYPE_LABELS_SHORT[doc.documentType] || ""} ${doc.documentNumber}`,
    pageWidth / 2,
    footerY,
    { align: "center" }
  )

  return pdf
}
