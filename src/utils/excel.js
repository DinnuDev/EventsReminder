import * as XLSX from 'xlsx'
import dayjs from 'dayjs'

// Pick the densest row in the first 25 rows as header row
function detectHeaderRow(aoa) {
  let bestIdx = 0, bestScore = -1
  const limit = Math.min(25, aoa.length)
  for (let i = 0; i < limit; i++) {
    const row = aoa[i] || []
    const score = row.filter(c => c !== null && c !== undefined && String(c).trim() !== '').length
    if (score > bestScore) { bestScore = score; bestIdx = i }
  }
  return bestIdx
}

function slugify(key, i) {
  if (!key || String(key).trim() === '') return 'col_' + (i + 1)
  return String(key).replace(/\n/g, ' ').trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

function normalizeValue(v) {
  if (v instanceof Date) return v
  if (typeof v === 'number' && !Number.isNaN(v)) return v
  if (typeof v === 'boolean') return v
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

export function parseWorkbookToRows(wb) {
  const allRows = []
  const sheetsMeta = []
  const detectedDateColumnsSet = new Set()

  wb.SheetNames.forEach((name) => {
    const ws = wb.Sheets[name]
    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' })
    if (!aoa || aoa.length === 0) return

    const headerRowIndex = detectHeaderRow(aoa)
    const header = (aoa[headerRowIndex] || []).map((h, i) => slugify(h, i))
    const dataRows = aoa.slice(headerRowIndex + 1)

    let count = 0
    for (const row of dataRows) {
      const rec = { __sheet: name }
      header.forEach((key, i) => { rec[key] = normalizeValue(row[i]) })
      const nonEmpty = Object.keys(rec).some(k => k !== '__sheet' && rec[k] !== '')
      if (nonEmpty) { allRows.push(rec); count++ }
    }

    // Detect date-like columns
    const sampleRows = dataRows.slice(0, 50)
    header.forEach((key, idx) => {
      let dateish = 0, checked = 0
      for (const r of sampleRows) {
        const v = r[idx]
        if (v === '' || v === null || v === undefined) continue
        checked++
        let parsed = null
        if (v instanceof Date) parsed = dayjs(v)
        else if (typeof v === 'number') {
          const d = XLSX.SSF ? XLSX.SSF.parse_date_code(v) : null
          if (d) parsed = dayjs(new Date(d.y, d.m - 1, d.d))
        } else {
          const tryParse = dayjs(v)
          if (tryParse.isValid()) parsed = tryParse
        }
        if (parsed?.isValid()) dateish++
      }
      if (checked > 0 && dateish / checked >= 0.6) detectedDateColumnsSet.add(key)
    })

    sheetsMeta.push({ name, headerRowIndex, count })
  })

  return { rows: allRows, meta: { sheets: sheetsMeta, detectedDateColumns: [...detectedDateColumnsSet] } }
}

export async function readFileOrUrlToWorkbook({ file, url, authType, token, customHeaderKey, customHeaderValue }) {
  let data
  if (file) {
    data = await file.arrayBuffer()
  } else if (url) {
    const headers = {}
    if (authType === 'bearer' && token) headers['Authorization'] = 'Bearer ' + token
    if (authType === 'basic' && token) headers['Authorization'] = 'Basic ' + token
    if (authType === 'custom' && customHeaderKey && customHeaderValue) headers[customHeaderKey] = customHeaderValue

    const res = await fetch(url, { headers })
    if (!res.ok) throw new Error('Failed to fetch file. HTTP ' + res.status + ' ' + res.statusText)
    const blob = await res.blob()
    data = await blob.arrayBuffer()
  } else {
    throw new Error('Provide a file or a URL')
  }

  return XLSX.read(data, { type: 'array', cellDates: true })
}

export function filterRows(rows, search, filters) {
  const s = (search || '').trim().toLowerCase()
  return rows.filter((r) => {
    const searchPass = !s || Object.values(r).some(v => (v !== null && v !== undefined ? String(v).toLowerCase().includes(s) : false))
    let filtersPass = true
    if (filters) {
      for (const [key, val] of Object.entries(filters)) {
        if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) continue
        const rv = r[key]
        if (Array.isArray(val)) { if (!val.includes(rv)) { filtersPass = false; break } }
        else if (String(rv) !== String(val)) { filtersPass = false; break }
      }
    }
    return searchPass && filtersPass
  })
}

export function findTodaysEvents(rows, dateKeys) {
  const today = dayjs()
  const tMonth = today.month()
  const tDate = today.date()
  const matched = []

  for (const r of rows) {
    for (const key of dateKeys) {
      const raw = r[key]
      if (!raw && raw !== 0) continue

      let d = null
      if (raw instanceof Date) d = dayjs(raw)
      else if (typeof raw === 'number') {
        const parsed = XLSX.SSF ? XLSX.SSF.parse_date_code(raw) : null
        if (parsed) d = dayjs(new Date(parsed.y, parsed.m - 1, parsed.d))
      } else {
        const tryParse = dayjs(raw)
        if (tryParse.isValid()) d = tryParse
      }
      if (d?.isValid() && d.month() === tMonth && d.date() === tDate) {
        matched.push({ ...r, __matchedOn: key })
        break
      }
    }
  }
  return matched
}
