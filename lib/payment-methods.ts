export const PAYMENT_METHODS = [
  { value: "cash", label: "เงินสด" },
  { value: "transfer", label: "โอนเงิน" },
  { value: "credit_card", label: "บัตรเครดิต" },
  { value: "qr", label: "QR พร้อมเพย์" },
] as const

export const PAYMENT_SOURCES = [
  { value: "course", label: "ซื้อคอร์ส" },
  { value: "treatment", label: "ค่ารักษา / หัตถการ" },
  { value: "product", label: "สินค้า / ยา" },
  { value: "deposit", label: "มัดจำ" },
  { value: "other", label: "อื่นๆ" },
] as const

export const PAYMENT_CHANNELS = [
  { value: "walk_in", label: "หน้าร้าน" },
  { value: "line", label: "LINE" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "telegram", label: "Telegram" },
  { value: "tiktokshop", label: "TikTok Shop" },
  { value: "phone", label: "โทรศัพท์" },
] as const

export const paymentMethodLabel = (value: string) =>
  PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value
