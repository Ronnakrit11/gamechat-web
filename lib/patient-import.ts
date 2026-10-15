// Parse patient lists from Excel / CSV / PDF / DOC(X) and auto-map to Patient fields.
// Everything runs in the browser; missing fields are simply left empty.

export type PatientField =
  | "fullName" | "firstName" | "lastName" | "idCard" | "dateOfBirth" | "gender"
  | "bloodType" | "address" | "phone" | "email" | "allergies" | "chronicDiseases" | "notes"

export const FIELD_LABELS: Record<PatientField, string> = {
  fullName: "ชื่อ-นามสกุล (รวม)",
  firstName: "ชื่อ",
  lastName: "นามสกุล",
  idCard: "เลขบัตรประชาชน",
  dateOfBirth: "วันเกิด",
  gender: "เพศ",
  bloodType: "กรุ๊ปเลือด",
  address: "ที่อยู่",
  phone: "เบอร์โทร",
  email: "อีเมล",
  allergies: "แพ้ยา",
  chronicDiseases: "โรคประจำตัว",
  notes: "หมายเหตุ",
}

export const FIELD_ORDER = Object.keys(FIELD_LABELS) as PatientField[]

// Header synonyms (normalized: lowercase, no spaces/punctuation)
const SYNONYMS: Record<PatientField, string[]> = {
  fullName: ["ชื่อนามสกุล", "ชื่อสกุล", "ชื่อ-สกุล", "ชื่อผู้ป่วย", "ชื่อคนไข้", "ผู้ป่วย", "คนไข้", "ลูกค้า", "ชื่อลูกค้า", "name", "fullname", "patientname", "customername", "patient", "customer"],
  firstName: ["ชื่อ", "ชื่อจริง", "ชื่อต้น", "firstname", "first", "givenname", "fname"],
  lastName: ["นามสกุล", "สกุล", "lastname", "last", "surname", "familyname", "lname"],
  idCard: ["เลขบัตรประชาชน", "เลขประจำตัวประชาชน", "บัตรประชาชน", "เลขบัตร", "เลขที่บัตร", "เลขปชช", "ปชช", "idcard", "id", "nationalid", "citizenid", "cid", "idnumber", "pid", "เลข13หลัก"],
  dateOfBirth: ["วันเกิด", "วดป เกิด", "วันเดือนปีเกิด", "วดปเกิด", "เกิดวันที่", "dob", "dateofbirth", "birthdate", "birthday", "birth"],
  gender: ["เพศ", "gender", "sex"],
  bloodType: ["กรุ๊ปเลือด", "กรุปเลือด", "หมู่เลือด", "เลือด", "bloodtype", "bloodgroup", "blood"],
  address: ["ที่อยู่", "ที่อยู่ปัจจุบัน", "ที่อยู่ตามทะเบียนบ้าน", "address", "addr"],
  phone: ["เบอร์โทร", "เบอร์โทรศัพท์", "โทรศัพท์", "เบอร์", "โทร", "มือถือ", "เบอร์มือถือ", "หมายเลขโทรศัพท์", "tel", "telephone", "phone", "phonenumber", "mobile", "cell", "contact"],
  email: ["อีเมล", "อีเมล์", "email", "mail", "emailaddress"],
  allergies: ["แพ้ยา", "ประวัติแพ้ยา", "ยาที่แพ้", "แพ้", "การแพ้", "allergy", "allergies", "drugallergy", "allergic"],
  chronicDiseases: ["โรคประจำตัว", "โรคเรื้อรัง", "โรค", "ประวัติโรค", "chronicdisease", "chronicdiseases", "underlyingdisease", "disease", "condition", "conditions", "medicalhistory"],
  notes: ["หมายเหตุ", "บันทึก", "โน้ต", "note", "notes", "remark", "remarks", "comment", "comments"],
}

const norm = (s: unknown) =>
  String(s ?? "").toLowerCase().replace(/[\s_\-./:()（）*#"'`]+/g, "").trim()

const SYN_INDEX: Map<string, PatientField> = (() => {
  const m = new Map<string, PatientField>()
  // Process in this order so that exact, more specific matches win
  for (const f of FIELD_ORDER) for (const s of SYNONYMS[f]) {
    const k = norm(s)
    if (k && !m.has(k)) m.set(k, f)
  }
  return m
})()

export function matchHeader(header: string): PatientField | null {
  const k = norm(header)
  if (!k) return null
  const exact = SYN_INDEX.get(k)
  if (exact) return exact
  // fuzzy: header contains a long-enough synonym (e.g. "เบอร์โทรศัพท์ติดต่อ")
  let best: { f: PatientField; len: number } | null = null
  for (const [syn, f] of SYN_INDEX) {
    if (syn.length >= 3 && k.includes(syn) && (!best || syn.length > best.len)) best = { f, len: syn.length }
  }
  return best?.f ?? null
}

export interface ParsedTable {
  headers: string[]
  rows: string[][]
}

export interface ImportRecord {
  firstName: string
  lastName: string
  idCard: string
  dateOfBirth: string
  gender: string
  bloodType: string
  address: string
  phone: string
  email: string
  allergies: string
  chronicDiseases: string
  notes: string
}

export type ColumnMapping = (PatientField | null)[]

// ---------- File → table ----------

export async function parseFile(file: File): Promise<ParsedTable> {
  const name = file.name.toLowerCase()
  if (/\.(xlsx|xls|xlsm|csv|tsv|ods)$/.test(name)) return parseSpreadsheet(file)
  if (name.endsWith(".docx")) return parseDocx(file)
  if (name.endsWith(".pdf")) return parsePdf(file)
  if (name.endsWith(".doc")) {
    throw new Error("ไฟล์ .doc รุ่นเก่ายังอ่านไม่ได้ กรุณาบันทึกเป็น .docx หรือ .xlsx แล้วลองใหม่")
  }
  if (name.endsWith(".txt")) return textToTable(await file.text())
  throw new Error("รองรับเฉพาะไฟล์ Excel (.xlsx/.xls), CSV, PDF และ Word (.docx)")
}

async function parseSpreadsheet(file: File): Promise<ParsedTable> {
  const XLSX = await import("xlsx")
  const buf = await file.arrayBuffer()
  const isCsv = /\.(csv|tsv)$/i.test(file.name)
  let wb
  if (isCsv) {
    // Thai CSVs from legacy systems are often TIS-620/Windows-874; try UTF-8 first
    let text = new TextDecoder("utf-8").decode(buf)
    if (text.includes("�")) {
      try { text = new TextDecoder("windows-874").decode(buf) } catch { /* keep utf-8 */ }
    }
    wb = XLSX.read(text, { type: "string", raw: true })
  } else {
    wb = XLSX.read(buf, { type: "array", cellDates: true })
  }

  // pick the sheet with the most non-empty rows
  let best: string[][] = []
  for (const sn of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sn], { header: 1, raw: true, defval: "", blankrows: false })
    const cleaned = rows.map(r => r.map(cellToString))
    if (cleaned.length > best.length) best = cleaned
  }
  return tableFromGrid(best)
}

function cellToString(v: unknown): string {
  if (v == null) return ""
  if (v instanceof Date) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, "0")}-${String(v.getDate()).padStart(2, "0")}`
  }
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(v)
  return String(v).trim()
}

async function parseDocx(file: File): Promise<ParsedTable> {
  const mammoth = await import("mammoth")
  const arrayBuffer = await file.arrayBuffer()
  const html = (await mammoth.convertToHtml({ arrayBuffer })).value
  const doc = new DOMParser().parseFromString(html, "text/html")
  const tables = Array.from(doc.querySelectorAll("table"))
  if (tables.length > 0) {
    // merge all tables that share the biggest table's column count
    const grids = tables.map(t =>
      Array.from(t.querySelectorAll("tr")).map(tr =>
        Array.from(tr.querySelectorAll("th,td")).map(c => (c.textContent || "").replace(/\s+/g, " ").trim())
      ).filter(r => r.some(Boolean))
    )
    const biggest = grids.reduce((a, b) => (b.length > a.length ? b : a), [] as string[][])
    if (biggest.length >= 1) {
      const cols = biggest[0].length
      const merged = grids.filter(g => g.length && g[0].length === cols).flat()
      const t = tableFromGrid(merged)
      if (t.headers.some(h => matchHeader(h))) return t
    }
  }
  const text = (await mammoth.extractRawText({ arrayBuffer })).value
  return textToTable(text)
}

async function parsePdf(file: File): Promise<ParsedTable> {
  const pdfjs = await import("pdfjs-dist")
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs" // copied from node_modules/pdfjs-dist/build (keep version in sync)
  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await pdfjs.getDocument({ data }).promise

  const grid: string[][] = []
  const lines: string[] = []
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    type Item = { str: string; x: number; y: number; w: number }
    const items: Item[] = (content.items as Array<{ str?: string; transform?: number[]; width?: number }>)
      .filter(i => i.str && i.str.trim() && i.transform)
      .map(i => ({ str: i.str as string, x: i.transform![4], y: i.transform![5], w: i.width || 0 }))
    // group by y (tolerance 3pt), top → bottom
    items.sort((a, b) => b.y - a.y || a.x - b.x)
    const rowsByY: Item[][] = []
    for (const it of items) {
      const last = rowsByY[rowsByY.length - 1]
      if (last && Math.abs(last[0].y - it.y) <= 3) last.push(it)
      else rowsByY.push([it])
    }
    for (const row of rowsByY) {
      row.sort((a, b) => a.x - b.x)
      // split into cells where the horizontal gap is large
      const cells: string[] = []
      let cur = row[0].str
      let prevEnd = row[0].x + row[0].w
      for (let i = 1; i < row.length; i++) {
        const gap = row[i].x - prevEnd
        if (gap > 8) { cells.push(cur.trim()); cur = row[i].str }
        else cur += (gap > 1.5 ? " " : "") + row[i].str
        prevEnd = row[i].x + row[i].w
      }
      cells.push(cur.trim())
      grid.push(cells)
      lines.push(cells.join("   "))
    }
  }

  // Table-like if there's a header row with ≥2 recognised columns
  const t = tableFromGrid(grid)
  if (t.headers.filter(h => matchHeader(h)).length >= 2) return t
  return textToTable(lines.join("\n"))
}

// Find the header row (most recognised column names) and return rows below it.
function tableFromGrid(grid: string[][]): ParsedTable {
  if (grid.length === 0) return { headers: [], rows: [] }
  let headerIdx = 0, bestScore = -1
  const scan = Math.min(grid.length, 15)
  for (let i = 0; i < scan; i++) {
    const score = grid[i].filter(c => c && matchHeader(c)).length
    if (score > bestScore) { bestScore = score; headerIdx = i }
  }
  if (bestScore <= 0) headerIdx = 0
  const width = Math.max(...grid.slice(headerIdx).map(r => r.length))
  const pad = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? "")
  const headers = pad(grid[headerIdx]).map((h, i) => h || `คอลัมน์ ${i + 1}`)
  const rows = grid.slice(headerIdx + 1).map(pad).filter(r => r.some(c => c.trim()))
  return { headers, rows }
}

// Free text → either delimited table or "key: value" record blocks.
function textToTable(text: string): ParsedTable {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length === 0) return { headers: [], rows: [] }

  // 1) delimited lines (tab / | / 2+ spaces / comma)
  for (const sep of [/\t+/, /\s*\|\s*/, /\s{2,}/, /\s*,\s*/]) {
    const grid = lines.map(l => l.split(sep).map(c => c.trim()))
    const t = tableFromGrid(grid)
    if (t.headers.filter(h => matchHeader(h)).length >= 2) return t
  }

  // 2) key: value blocks; a new record starts when a key repeats
  const records: Record<string, string>[] = []
  let cur: Record<string, string> = {}
  for (const l of lines) {
    const m = l.match(/^([^:：=]{1,40})\s*[:：=]\s*(.*)$/)
    if (!m) continue
    const field = matchHeader(m[1])
    if (!field) continue
    if (cur[field] !== undefined) { records.push(cur); cur = {} }
    cur[field] = m[2].trim()
  }
  if (Object.keys(cur).length) records.push(cur)
  if (records.length > 0) {
    const fields = FIELD_ORDER.filter(f => records.some(r => r[f] !== undefined))
    return {
      headers: fields.map(f => FIELD_LABELS[f]),
      rows: records.map(r => fields.map(f => r[f] ?? "")),
    }
  }

  // 3) fallback: one raw column, user can map it to a field
  return { headers: ["ข้อมูล"], rows: lines.map(l => [l]) }
}

// ---------- mapping + normalization ----------

export function autoMap(headers: string[]): ColumnMapping {
  const used = new Set<PatientField>()
  return headers.map(h => {
    const f = matchHeader(h)
    if (!f || used.has(f)) return null
    used.add(f)
    return f
  })
}

const PREFIX_RE = /^(นาย|นางสาว|น\.ส\.|นส\.|นาง|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง|คุณ|ดร\.|mr\.?|mrs\.?|ms\.?|miss)\s*/i

export function splitName(full: string): { firstName: string; lastName: string } {
  const s = full.trim().replace(PREFIX_RE, "").trim()
  const parts = s.split(/\s+/)
  if (parts.length <= 1) return { firstName: s, lastName: "" }
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") }
}

export function normalizeGender(v: string): string {
  const s = v.trim().toLowerCase()
  if (!s) return ""
  if (/^(m|male|ชาย|ช|นาย|ด\.ช\.|เด็กชาย|1)$/.test(s) || s.startsWith("ชาย")) return "male"
  if (/^(f|female|หญิง|ญ|นาง|นางสาว|น\.ส\.|ด\.ญ\.|เด็กหญิง|2)$/.test(s) || s.startsWith("หญิง")) return "female"
  return ""
}

export function normalizeBlood(v: string): string {
  const m = v.toUpperCase().replace(/\s|RH|\+|-|\(|\)|POSITIVE|NEGATIVE/g, "").match(/^(AB|A|B|O)$/)
  return m ? m[1] : ""
}

export function normalizeDate(v: string): string {
  const s = v.trim()
  if (!s) return ""
  const toIso = (y: number, mo: number, d: number) => {
    if (y > 2400) y -= 543
    if (y < 100) y += y > 30 ? 1900 : 2000 // 2-digit year
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1900 || y > 2100) return ""
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`
  }
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return toIso(+m[1], +m[2], +m[3])
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (m) return toIso(+m[3], +m[2], +m[1]) // DD/MM/YYYY (Thai convention)
  m = s.match(/^(\d{8})$/)
  if (m) return toIso(+s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8))
  return ""
}

export function normalizeIdCard(v: string): string {
  const d = v.replace(/\D/g, "")
  return d.length === 13 ? d : v.trim()
}

export function normalizePhone(v: string): string {
  let s = v.trim()
  // Excel often drops the leading 0 on numeric cells
  if (/^\d{9}$/.test(s) && /^[689]/.test(s)) s = "0" + s
  return s
}

export function buildRecords(table: ParsedTable, mapping: ColumnMapping): ImportRecord[] {
  const idx = (f: PatientField) => mapping.indexOf(f)
  const out: ImportRecord[] = []
  for (const row of table.rows) {
    const get = (f: PatientField) => {
      const i = idx(f)
      return i >= 0 ? (row[i] ?? "").trim() : ""
    }
    let firstName = get("firstName")
    let lastName = get("lastName")
    const full = get("fullName")
    if (full && (!firstName || !lastName)) {
      const s = splitName(full)
      firstName = firstName || s.firstName
      lastName = lastName || s.lastName
    } else if (firstName && !lastName && idx("lastName") < 0 && /\s/.test(firstName.trim())) {
      // single "ชื่อ" column that actually holds the full name
      const s = splitName(firstName)
      firstName = s.firstName
      lastName = s.lastName
    } else {
      firstName = firstName.replace(PREFIX_RE, "").trim()
    }
    out.push({
      firstName,
      lastName,
      idCard: normalizeIdCard(get("idCard")),
      dateOfBirth: normalizeDate(get("dateOfBirth")),
      gender: normalizeGender(get("gender")),
      bloodType: normalizeBlood(get("bloodType")),
      address: get("address"),
      phone: normalizePhone(get("phone")),
      email: get("email"),
      allergies: get("allergies"),
      chronicDiseases: get("chronicDiseases"),
      notes: get("notes"),
    })
  }
  return out
}
