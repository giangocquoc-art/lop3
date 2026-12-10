// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import type { BankSnapshot, Choice, Difficulty, Options, Question } from '../engine/battleTypes'
import { APP_AUTHOR, APP_LICENSE } from '../config/ossInfo'
import {
  FIELD_LABELS,
  MAX_CATEGORY_NAME_LENGTH,
  UNCATEGORIZED_LABEL,
  activeQuestionsOf,
  cleanEdge,
  detectBankLanguage,
  isEnglishSpeechQuestion,
  isFormulaText,
  parseDifficulty,
  sanitizeCategories,
  sanitizeCategoryName,
  toHalfWidth,
  validateCategoryName,
  validateQuestionDraft,
} from './bankSchema'
import type {
  ImportField,
  QuestionDraftInput,
  QuestionValidationIssue,
  QuestionValidationResult,
  QuizClashFullBackup,
} from './bankSchema'
import { MicroXlsxError, readXlsxFirstSheet, writeXlsxBytes } from './microXlsx'
import type { MicroXlsxCell, MicroXlsxSheet } from './microXlsx'

export {
  MAX_CATEGORY_NAME_LENGTH,
  UNCATEGORIZED_LABEL,
  activeQuestionsOf,
  detectBankLanguage,
  isEnglishSpeechQuestion,
  isFormulaText,
  sanitizeCategories,
  sanitizeCategoryName,
  validateCategoryName,
  validateQuestionDraft,
}
export type {
  ImportField,
  QuestionDraftInput,
  QuestionValidationIssue,
  QuestionValidationResult,
  QuizClashFullBackup,
}

export type BankFormat = 'xlsx' | 'csv' | 'json'

export interface RowSource {
  readonly line: number
  readonly sheet?: string
}

export interface RowIssue {
  readonly source: RowSource
  readonly field: ImportField | null
  readonly code: 'MISSING' | 'TYPE' | 'INVALID_ANSWER' | 'AMBIGUOUS_ANSWER' | 'DUPLICATE_OPTION' | 'DIFFICULTY' | 'FORMULA'
  readonly message: string
}

export interface PreviewRow {
  readonly source: RowSource
  readonly status: 'valid' | 'cleaned' | 'error'
  readonly stem: string
  readonly answerDisplay: string
  readonly note: string
}

export type ImportReport =
  | Readonly<{
      ok: true
      suggestedName?: string
      sheetName?: string
      valid: readonly Question[]
      errors: readonly RowIssue[]
      invalidRows: number
      cleanedRows: number
      totalRows: number
      previewRows: readonly PreviewRow[]
    }>
  | Readonly<{
      ok: false
      code: 'FORMAT' | 'ENCODING' | 'HEADER' | 'READ' | 'FILE_LIMIT' | 'ABORTED'
      message: string
    }>

export const MAX_FILE_BYTES = 16 * 1024 * 1024
const MAX_DATA_ROWS = 20_000
const MAX_DATA_COLS = 100

const REQUIRED_FIELDS: readonly ImportField[] = ['question', 'optionA', 'optionB', 'optionC', 'optionD', 'answer']
const CHOICE_LABELS = ['A', 'B', 'C', 'D'] as const

const HEADER_ALIASES = new Map<string, ImportField>([
  ['câuhỏi','question'], ['đápána','optionA'], ['đápánb','optionB'], ['đápánc','optionC'], ['đápánd','optionD'], ['đápánđúng','answer'], ['nộidungđọc','speechText'], ['chủđề','tag'], ['độkhó','difficulty'], ['giảithích','explanation'], ['phiênâm','phonetic'],
  ['题目', 'question'],
  ['题干', 'question'],
  ['问题', 'question'],
  ['question', 'question'],
  ['stem', 'question'],
  ['选项a', 'optionA'],
  ['optiona', 'optionA'],
  ['a', 'optionA'],
  ['选项b', 'optionB'],
  ['optionb', 'optionB'],
  ['b', 'optionB'],
  ['选项c', 'optionC'],
  ['optionc', 'optionC'],
  ['c', 'optionC'],
  ['选项d', 'optionD'],
  ['optiond', 'optionD'],
  ['d', 'optionD'],
  ['答案', 'answer'],
  ['正确答案', 'answer'],
  ['answer', 'answer'],
  ['correct', 'answer'],
  ['朗读文本', 'speechText'],
  ['语音', 'speechText'],
  ['朗读', 'speechText'],
  ['speechtext', 'speechText'],
  ['speech', 'speechText'],
  ['标签', 'tag'],
  ['知识点', 'tag'],
  ['tag', 'tag'],
  ['难度', 'difficulty'],
  ['difficulty', 'difficulty'],
  ['解析', 'explanation'],
  ['答案解析', 'explanation'],
  ['explanation', 'explanation'],
  ['音标', 'phonetic'],
  ['phonetic', 'phonetic'],
])

const DEDUP_STRIP_RE = /[\s\u3000？?。，,、"'“”‘’《》()（）:：！!；;·\-]+/g

export function normalizeStemForDedup(stem: string): string {
  return toHalfWidth(stem).toLowerCase().replace(DEDUP_STRIP_RE, '')
}

export interface DuplicateNameHit {
  readonly bankId: string
  readonly bankName: string
  readonly builtin: boolean
  readonly category?: string
  readonly questionCount: number
}

export interface DuplicateContentOverlap {
  readonly bankId: string
  readonly bankName: string
  readonly builtin: boolean
  readonly category?: string
  readonly matchedCount: number
  readonly totalCount: number
  readonly ratio: number
  readonly percent: number
  readonly highOverlap: boolean
}

export interface ImportDuplicateAnalysis {
  readonly nameConflict: DuplicateNameHit | null
  readonly overlaps: readonly DuplicateContentOverlap[]
  readonly highOverlaps: readonly DuplicateContentOverlap[]
  readonly matchedQuestionIndices: ReadonlySet<number>
  readonly internalDuplicateIndices: ReadonlySet<number>
  readonly internalDuplicateCount: number
  readonly hasAnyWarning: boolean
}

export function analyzeImportDuplicates(
  importName: string,
  validQuestions: readonly Question[],
  existingBanks: readonly BankSnapshot[],
): ImportDuplicateAnalysis {
  const normalizedImportName = cleanEdge(importName).toLowerCase()
  let nameConflict: DuplicateNameHit | null = null
  if (normalizedImportName) {
    const hit = existingBanks.find((bank) => cleanEdge(bank.name).toLowerCase() === normalizedImportName)
    if (hit) {
      nameConflict = {
        bankId: hit.id,
        bankName: hit.name,
        builtin: Boolean(hit.builtin),
        ...(hit.category ? { category: hit.category } : {}),
        questionCount: activeQuestionsOf(hit).length,
      }
    }
  }

  const normalizedStems = validQuestions.map((q) => normalizeStemForDedup(q.stem))
  const seenInternal = new Map<string, number>()
  const internalDuplicateIndices = new Set<number>()
  for (let i = 0; i < normalizedStems.length; i++) {
    const stem = normalizedStems[i]!
    if (!stem) continue
    if (seenInternal.has(stem)) {
      internalDuplicateIndices.add(i)
    } else {
      seenInternal.set(stem, i)
    }
  }

  const overlaps: DuplicateContentOverlap[] = []
  const matchedQuestionIndices = new Set<number>()
  const totalCount = validQuestions.length

  if (totalCount > 0) {
    for (const bank of existingBanks) {
      if (bank.builtin) continue
      const bankStemSet = new Set<string>()
      for (const q of bank.questions) {
        const norm = normalizeStemForDedup(q.stem)
        if (norm) bankStemSet.add(norm)
      }
      if (bankStemSet.size === 0) continue

      const bankMatchedIndices: number[] = []
      for (let i = 0; i < normalizedStems.length; i++) {
        const norm = normalizedStems[i]!
        if (norm && bankStemSet.has(norm)) {
          bankMatchedIndices.push(i)
        }
      }
      const matchedCount = bankMatchedIndices.length
      if (matchedCount === 0) continue

      const ratio = matchedCount / totalCount
      const percent = Math.round(ratio * 100)
      const highOverlap = matchedCount >= 5 || ratio >= 0.3
      overlaps.push({
        bankId: bank.id,
        bankName: bank.name,
        builtin: false,
        ...(bank.category ? { category: bank.category } : {}),
        matchedCount,
        totalCount,
        ratio,
        percent,
        highOverlap,
      })
      if (highOverlap) {
        for (const idx of bankMatchedIndices) matchedQuestionIndices.add(idx)
      }
    }
  }

  overlaps.sort((a, b) => b.matchedCount - a.matchedCount || b.ratio - a.ratio)
  const highOverlaps = overlaps.filter((item) => item.highOverlap)

  return {
    nameConflict,
    overlaps,
    highOverlaps,
    matchedQuestionIndices,
    internalDuplicateIndices,
    internalDuplicateCount: internalDuplicateIndices.size,
    hasAnyWarning: Boolean(nameConflict || highOverlaps.length > 0 || internalDuplicateIndices.size > 0),
  }
}

function normalizeHeaderKey(raw: string): string {
  return toHalfWidth(cleanEdge(raw)).toLowerCase().replace(/[\s_-]+/g, '')
}

function parseAnswer(raw: string, options: Options):
  | { ok: true; index: Choice; cleanedNote: string | null }
  | { ok: false; code: 'INVALID_ANSWER' | 'AMBIGUOUS_ANSWER'; message: string } {
  const trimmed = cleanEdge(raw)
  const half = cleanEdge(toHalfWidth(trimmed))
  const upper = half.toUpperCase()

  // Priority 1: A-D letter markers (including full-width and common punctuation wrappers/suffixes)
  const letterMatch = /^(?:\(([A-D])\)|([A-D])(?:[.、。):：]?))$/.exec(upper)
  if (letterMatch) {
    const token = (letterMatch[1] ?? letterMatch[2])!
    const idx = token === 'A' ? 0 : token === 'B' ? 1 : token === 'C' ? 2 : 3
    const cleanedNote = trimmed !== CHOICE_LABELS[idx]
      ? `Đã tự chuẩn hóa đáp án «${trimmed}» → ${CHOICE_LABELS[idx]}`
      : null
    return { ok: true, index: idx as Choice, cleanedNote }
  }

  // Priority 2: Exact option text match (prevents numeric answers like "1" on options [2,3,4,1] from mis-indexing!)
  const matches: Choice[] = []
  for (let i = 0; i < 4; i++) {
    if (options[i] === trimmed) matches.push(i as Choice)
  }
  if (matches.length === 1) {
    const idx = matches[0]!
    return { ok: true, index: idx, cleanedNote: `Đã đối chiếu nội dung đáp án → ${CHOICE_LABELS[idx]}` }
  }
  if (matches.length > 1) {
    return { ok: false, code: 'AMBIGUOUS_ANSWER', message: `Đáp án «${trimmed}» trùng nội dung nhiều phương án, không xác định được đáp án đúng` }
  }

  // Priority 3: Fallback 1-4 positional index only when exact option text did not match
  const digitMatch = /^(?:\(([1-4])\)|([1-4])(?:[.、。):：]?))$/.exec(upper)
  if (digitMatch) {
    const token = (digitMatch[1] ?? digitMatch[2])!
    const idx = (Number(token) - 1) as Choice
    return { ok: true, index: idx, cleanedNote: `Đã tự chuẩn hóa đáp án «${trimmed}» → ${CHOICE_LABELS[idx]}` }
  }

  return { ok: false, code: 'INVALID_ANSWER', message: `Đáp án «${trimmed}» không thuộc A–D / 1–4 và không khớp phương án nào` }
}

function decodeText(bytes: ArrayBuffer): { text: string; encoding: string } | null {
  const view = new Uint8Array(bytes)
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(view)
    return { text: text.replace(/^\uFEFF/, ''), encoding: 'utf-8' }
  } catch {
    try {
      const text = new TextDecoder('gb18030', { fatal: true }).decode(view)
      return { text: text.replace(/^\uFEFF/, ''), encoding: 'gb18030' }
    } catch {
      return null
    }
  }
}

interface ParsedCsvRow {
  readonly line: number
  readonly cells: readonly string[]
}

function parseCsvRecords(text: string): { ok: true; rows: ParsedCsvRow[] } | { ok: false; message: string } {
  const rows: ParsedCsvRow[] = []
  let cells: string[] = []
  let field = ''
  let inQuotes = false
  let line = 1
  let rowStartLine = 1
  let quoteStartLine = 1

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        if (ch === '\r') {
          field += '\n'
          if (text[i + 1] === '\n') i++
          line++
        } else if (ch === '\n') {
          field += '\n'
          line++
        } else {
          field += ch
        }
      }
      continue
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true
      quoteStartLine = line
    } else if (ch === ',') {
      cells.push(field)
      field = ''
    } else if (ch === '\r' || ch === '\n') {
      cells.push(field)
      rows.push({ line: rowStartLine, cells })
      cells = []
      field = ''
      if (ch === '\r' && text[i + 1] === '\n') i++
      line++
      rowStartLine = line
    } else {
      field += ch
    }
  }

  if (inQuotes) {
    return { ok: false, message: `CSV có dấu ngoặc kép chưa đóng (từ dòng ${quoteStartLine}). Hãy kiểm tra.` }
  }

  if (field.length > 0 || cells.length > 0) {
    cells.push(field)
    rows.push({ line: rowStartLine, cells })
  }
  return { ok: true, rows }
}

type CellValue = { kind: 'text'; value: string } | { kind: 'formula' } | { kind: 'error'; reason: string }
type NormalizedRawRow = {
  readonly source: RowSource
  readonly values: Partial<Record<ImportField, CellValue>>
}

function finalizeRows(
  rows: readonly NormalizedRawRow[],
  labelPrefix: 'dòng' | 'mục',
  extra?: { suggestedName?: string; sheetName?: string },
): ImportReport {
  if (rows.length > MAX_DATA_ROWS) {
    return { ok: false, code: 'FILE_LIMIT', message: `Số câu (${rows.length}) vượt giới hạn (${MAX_DATA_ROWS})` }
  }
  const valid: Question[] = []
  const errors: RowIssue[] = []
  const previewRows: PreviewRow[] = []
  let invalidRows = 0
  let cleanedRows = 0

  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx]!
    const loc = `${labelPrefix} ${row.source.line}: `
    const rowIssues: RowIssue[] = []
    const textValues: Partial<Record<ImportField, string>> = {}
    let hadTrimClean = false

    const allKeys: ImportField[] = ['question', 'optionA', 'optionB', 'optionC', 'optionD', 'answer', 'speechText', 'tag', 'difficulty', 'explanation', 'phonetic']
    for (const field of allKeys) {
      const cell = row.values[field]
      if (!cell) {
        textValues[field] = ''
        continue
      }
      if (cell.kind === 'formula') {
        rowIssues.push({
          source: row.source,
          field,
          code: 'FORMULA',
          message: `${loc}${FIELD_LABELS[field]} chứa công thức. Hãy dùng văn bản thuần.`,
        })
        textValues[field] = ''
        continue
      }
      if (cell.kind === 'error') {
        rowIssues.push({
          source: row.source,
          field,
          code: 'TYPE',
          message: `${loc}「${FIELD_LABELS[field]}」${cell.reason}`,
        })
        textValues[field] = ''
        continue
      }
      const cleaned = cleanEdge(cell.value)
      if (cleaned !== cell.value) hadTrimClean = true
      if (cleaned && isFormulaText(cleaned)) {
        rowIssues.push({
          source: row.source,
          field,
          code: 'FORMULA',
          message: `${loc}${FIELD_LABELS[field]} bắt đầu bằng "=". Không chấp nhận công thức, hãy dùng văn bản.`,
        })
        textValues[field] = ''
        continue
      }
      textValues[field] = cleaned
    }

    for (const field of REQUIRED_FIELDS) {
      if (!textValues[field] && !rowIssues.some((issue) => issue.field === field)) {
        rowIssues.push({
          source: row.source,
          field,
          code: 'MISSING',
          message: `${loc}Thiếu ${FIELD_LABELS[field]}`,
        })
      }
    }

    const difficultyRaw = textValues.difficulty ?? ''
    const parsedDifficulty = parseDifficulty(difficultyRaw)
    if (!parsedDifficulty) {
      rowIssues.push({
        source: row.source,
        field: 'difficulty',
        code: 'DIFFICULTY',
        message: `${loc}Độ khó «${difficultyRaw}» không hợp lệ (dễ/trung bình/khó hoặc easy/normal/hard)`,
      })
    }

    const options: Options = [
      textValues.optionA ?? '',
      textValues.optionB ?? '',
      textValues.optionC ?? '',
      textValues.optionD ?? '',
    ]
    const allOptionsFilled = options.every((opt) => opt.length > 0)

    let answerIdx: Choice = 0
    let answerCleanNote: string | null = null
    if (textValues.answer && allOptionsFilled) {
      const ans = parseAnswer(textValues.answer, options)
      if (!ans.ok) {
        rowIssues.push({
          source: row.source,
          field: 'answer',
          code: ans.code,
          message: `${loc}${ans.message}`,
        })
      } else {
        answerIdx = ans.index
        answerCleanNote = ans.cleanedNote
      }
    }

    if (allOptionsFilled && new Set(options).size !== 4) {
      rowIssues.push({
        source: row.source,
        field: null,
        code: 'DUPLICATE_OPTION',
        message: `${loc}Các phương án bị trùng; cần 4 phương án khác nhau`,
      })
    }

    if (rowIssues.length > 0) {
      invalidRows++
      errors.push(...rowIssues)
      previewRows.push({
        source: row.source,
        status: 'error',
        stem: textValues.question || '(Chưa có câu hỏi)',
        answerDisplay: textValues.answer || '—',
        note: rowIssues.map((issue) => issue.message).join('；'),
      })
      continue
    }

    const cleaned = Boolean(answerCleanNote || hadTrimClean)
    if (cleaned) cleanedRows++

    const stem = textValues.question!
    const question: Question = {
      id: `q-${row.source.line}-${valid.length}`,
      stem,
      options,
      answer: answerIdx,
      difficulty: parsedDifficulty!,
      ...(textValues.speechText ? { speechText: textValues.speechText } : {}),
      ...(textValues.tag ? { tag: textValues.tag } : {}),
      ...(textValues.explanation ? { explanation: textValues.explanation } : {}),
      ...(textValues.phonetic ? { phonetic: textValues.phonetic } : {}),
    }
    valid.push(question)
    previewRows.push({
      source: row.source,
      status: cleaned ? 'cleaned' : 'valid',
      stem,
      answerDisplay: `${CHOICE_LABELS[answerIdx]} (${options[answerIdx]})`,
      note: answerCleanNote
        ?? (hadTrimClean ? 'Đã bỏ khoảng trắng thừa' : (question.tag ? `Hợp lệ · Chủ đề: ${question.tag}` : 'Hợp lệ')),
    })
  }

  return {
    ok: true,
    ...extra,
    valid,
    errors,
    invalidRows,
    cleanedRows,
    totalRows: rows.length,
    previewRows,
  }
}

function mapHeaders(headers: readonly string[]): { ok: true; map: Map<number, ImportField> } | { ok: false; message: string } {
  const map = new Map<number, ImportField>()
  const seen = new Set<ImportField>()
  for (let i = 0; i < headers.length; i++) {
    const key = normalizeHeaderKey(headers[i] ?? '')
    if (!key) continue
    const field = HEADER_ALIASES.get(key)
    if (!field) continue
    if (seen.has(field)) {
      return { ok: false, message: `Tiêu đề cột bị trùng: ${FIELD_LABELS[field]}` }
    }
    seen.add(field)
    map.set(i, field)
  }
  const missing = REQUIRED_FIELDS.filter((field) => !seen.has(field))
  if (missing.length > 0) {
    return {
      ok: false,
      message: `Thiếu cột bắt buộc: ${missing.map((field) => FIELD_LABELS[field]).join(', ')}`,
    }
  }
  return { ok: true, map }
}

function parseCsvBytes(bytes: ArrayBuffer): ImportReport {
  const decoded = decodeText(bytes)
  if (!decoded) return { ok: false, code: 'ENCODING', message: 'Không đọc được mã hóa CSV (hỗ trợ UTF-8 hoặc GB18030)' }
  const parsedCsv = parseCsvRecords(decoded.text)
  if (!parsedCsv.ok) return { ok: false, code: 'READ', message: parsedCsv.message }
  const records = parsedCsv.rows
  const headerIndex = records.findIndex((record) => record.cells.some((cell) => cleanEdge(cell).length > 0))
  if (headerIndex === -1) return { ok: false, code: 'HEADER', message: 'CSV trống hoặc không có tiêu đề cột hợp lệ' }

  const headerMap = mapHeaders(records[headerIndex]!.cells)
  if (!headerMap.ok) return { ok: false, code: 'HEADER', message: headerMap.message }

  const normalizedRows: NormalizedRawRow[] = []
  for (let i = headerIndex + 1; i < records.length; i++) {
    const rec = records[i]!
    const isEmpty = rec.cells.every((cell) => cleanEdge(cell).length === 0)
    if (isEmpty) continue
    const values: Partial<Record<ImportField, CellValue>> = {}
    for (const [colIndex, field] of headerMap.map.entries()) {
      values[field] = { kind: 'text', value: rec.cells[colIndex] ?? '' }
    }
    normalizedRows.push({ source: { line: rec.line }, values })
  }
  return finalizeRows(normalizedRows, 'dòng')
}

function convertMicroCell(cell: MicroXlsxCell | undefined): CellValue | null {
  if (!cell) return null
  if (cell.kind === 'formula') return { kind: 'formula' }
  if (cell.kind === 'error') return { kind: 'error', reason: 'Ô chứa giá trị lỗi Excel' }
  return { kind: 'text', value: cell.value }
}

async function parseXlsxBytes(bytes: ArrayBuffer): Promise<ImportReport> {
  let sheet: MicroXlsxSheet
  try {
    sheet = await readXlsxFirstSheet(bytes)
  } catch (err) {
    if (err instanceof MicroXlsxError) {
      return { ok: false, code: err.code, message: err.message }
    }
    return { ok: false, code: 'READ', message: 'Không đọc được XLSX; tệp có thể bị hỏng' }
  }

  const sheetName = sheet.sheetName || 'Sheet1'
  if (sheet.rows.length === 0 || sheet.maxCol < 0) {
    return { ok: false, code: 'HEADER', message: `Trang tính «${sheetName}» trống` }
  }
  if (sheet.maxRow - sheet.minRow > MAX_DATA_ROWS + 50) {
    return { ok: false, code: 'FILE_LIMIT', message: `Số dòng vượt giới hạn an toàn (${MAX_DATA_ROWS})` }
  }
  const colSpan = sheet.maxCol - sheet.minCol + 1
  if (colSpan > MAX_DATA_COLS) {
    return { ok: false, code: 'FILE_LIMIT', message: `Số cột (${colSpan}) vượt giới hạn an toàn (${MAX_DATA_COLS})` }
  }

  let headerRowIdx = -1
  let headerCells: string[] = []
  for (let i = 0; i < sheet.rows.length; i++) {
    const row = sheet.rows[i]!
    const rowStrings: string[] = []
    let hasContent = false
    for (let c = sheet.minCol; c <= sheet.maxCol; c++) {
      const cell = convertMicroCell(row.cells.get(c))
      const str = cell?.kind === 'text' ? cell.value : ''
      if (cleanEdge(str).length > 0) hasContent = true
      rowStrings.push(str)
    }
    if (hasContent) {
      headerRowIdx = i
      headerCells = rowStrings
      break
    }
  }
  if (headerRowIdx === -1) {
    return { ok: false, code: 'HEADER', message: `Trang tính «${sheetName}» không có tiêu đề cột` }
  }

  const headerMap = mapHeaders(headerCells)
  if (!headerMap.ok) return { ok: false, code: 'HEADER', message: headerMap.message }

  const normalizedRows: NormalizedRawRow[] = []
  for (let i = headerRowIdx + 1; i < sheet.rows.length; i++) {
    const row = sheet.rows[i]!
    let hasAnyValue = false
    for (const rawCell of row.cells.values()) {
      const cell = convertMicroCell(rawCell)
      if (cell && (cell.kind !== 'text' || cleanEdge(cell.value).length > 0)) {
        hasAnyValue = true
        break
      }
    }
    if (!hasAnyValue) continue
    const values: Partial<Record<ImportField, CellValue>> = {}
    for (const [colOffset, field] of headerMap.map.entries()) {
      const cell = convertMicroCell(row.cells.get(sheet.minCol + colOffset))
      if (cell) values[field] = cell
    }
    normalizedRows.push({ source: { line: row.rowNumber, sheet: sheetName }, values })
  }

  return finalizeRows(normalizedRows, 'dòng', { sheetName })
}

function parseJsonBytes(bytes: ArrayBuffer): ImportReport {
  const decoded = decodeText(bytes)
  if (!decoded) return { ok: false, code: 'ENCODING', message: 'JSON phải được mã hóa UTF-8' }
  let parsed: unknown
  try {
    parsed = JSON.parse(decoded.text)
  } catch {
    return { ok: false, code: 'READ', message: 'JSON sai cú pháp; kiểm tra dấu ngoặc và dấu phẩy' }
  }

  let list: unknown[]
  let suggestedName: string | undefined
  if (Array.isArray(parsed)) {
    list = parsed
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { questions?: unknown }).questions)) {
    const container = parsed as { name?: unknown; questions: unknown[] }
    list = container.questions
    if (typeof container.name === 'string' && cleanEdge(container.name)) {
      suggestedName = cleanEdge(container.name)
    }
  } else {
    return { ok: false, code: 'HEADER', message: 'JSON phải là mảng câu hỏi hoặc đối tượng chứa mảng questions' }
  }

  if (list.length === 0) return { ok: false, code: 'HEADER', message: 'Mảng câu hỏi JSON trống' }

  const normalizedRows: NormalizedRawRow[] = []
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    const values: Partial<Record<ImportField, CellValue>> = {}
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      values.question = { kind: 'error', reason: 'Mục câu hỏi không phải đối tượng JSON hợp lệ' }
      normalizedRows.push({ source: { line: i + 1 }, values })
      continue
    }
    const obj = item as Record<string, unknown>
    if (Array.isArray(obj.options)) {
      const optFields: ImportField[] = ['optionA', 'optionB', 'optionC', 'optionD']
      for (let k = 0; k < 4; k++) {
        const rawOpt = obj.options[k]
        if (typeof rawOpt === 'string') values[optFields[k]!] = { kind: 'text', value: rawOpt }
        else if (typeof rawOpt === 'number' && Number.isFinite(rawOpt)) values[optFields[k]!] = { kind: 'text', value: String(rawOpt) }
      }
    }
    for (const key of Object.keys(obj)) {
      const field = HEADER_ALIASES.get(normalizeHeaderKey(key))
      if (!field) continue
      const rawVal = obj[key]
      if (rawVal === undefined || rawVal === null) continue
      if (field === 'answer' && typeof rawVal === 'number' && Number.isInteger(rawVal) && rawVal >= 0 && rawVal <= 3 && Array.isArray(obj.options)) {
        values.answer = { kind: 'text', value: CHOICE_LABELS[rawVal]! }
      } else if (typeof rawVal === 'string') {
        values[field] = { kind: 'text', value: rawVal }
      } else if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        values[field] = { kind: 'text', value: String(rawVal) }
      } else {
        values[field] = { kind: 'error', reason: 'Giá trị phải là văn bản' }
      }
    }
    normalizedRows.push({ source: { line: i + 1 }, values })
  }

  return finalizeRows(normalizedRows, 'mục', { suggestedName })
}

export function detectFormat(filename: string): BankFormat | null {
  const lower = filename.trim().toLowerCase()
  if (lower.endsWith('.xlsx')) return 'xlsx'
  if (lower.endsWith('.csv')) return 'csv'
  if (lower.endsWith('.json')) return 'json'
  return null
}

export async function parseBankBytes(format: BankFormat, bytes: ArrayBuffer): Promise<ImportReport> {
  if (bytes.byteLength === 0) {
    return { ok: false, code: 'READ', message: 'Tệp trống (0 byte). Hãy chọn tệp chứa câu hỏi.' }
  }
  if (bytes.byteLength > MAX_FILE_BYTES) {
    return { ok: false, code: 'FILE_LIMIT', message: 'Kích thước tệp vượt giới hạn 16 MiB' }
  }
  if (format === 'csv') return parseCsvBytes(bytes)
  if (format === 'xlsx') return parseXlsxBytes(bytes)
  if (format === 'json') return parseJsonBytes(bytes)
  return { ok: false, code: 'FORMAT', message: 'Định dạng không hỗ trợ (chỉ .xlsx / .csv / .json)' }
}

const TEMPLATE_HEADERS = ['Câu hỏi', 'Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D', 'Đáp án đúng', 'Nội dung đọc', 'Phiên âm', 'Chủ đề', 'Độ khó', 'Giải thích'] as const
const TEMPLATE_ROWS: readonly (readonly string[])[] = [
  ['What is 7 + 5?', '11', '12', '13', '15', 'B', 'What is seven plus five?', '', 'Tiếng Anh · Phép cộng', 'Dễ', '7 cộng 5 bằng 12.'],
  ['9 + 8 = ?', '16', '17', '18', '15', 'B', '', '', 'Cộng trong phạm vi 20', 'Dễ', '9 + 8 = 17.'],
  ['7 × 8 = ?', '56', '54', '48', '64', 'A', '', '', 'Bảng nhân', 'Dễ', '7 nhân 8 bằng 56.'],
  ['24 : 6 = ?', '3', '5', '4', '6', 'C', '', '', 'Bảng chia', 'Trung bình', '24 chia 6 bằng 4.'],
  ['Triangle nghĩa là gì?', 'Hình tròn', 'Hình vuông', 'Hình chữ nhật', 'Hình tam giác', 'Hình tam giác', 'Triangle', '', 'Tiếng Anh · Hình khối', 'Dễ', 'Triangle là hình tam giác.'],
]

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function generateCsvTemplateString(): string {
  const lines = [TEMPLATE_HEADERS, ...TEMPLATE_ROWS].map((row) => row.map(escapeCsvCell).join(','))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

export function sanitizeSheetName(name: string): string {
  return name.replace(/[:\\/?*[\]]/g, '_').trim().slice(0, 28) || 'Bộ câu hỏi'
}

export async function generateXlsxTemplateBytes(): Promise<Uint8Array> {
  return writeXlsxBytes('Mau de Toan 3', [TEMPLATE_HEADERS, ...TEMPLATE_ROWS])
}

const DIFFICULTY_CSV_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'Dễ',
  normal: 'Trung bình',
  hard: 'Khó',
}

export function exportBankCsvString(bank: BankSnapshot, onlyEnabled = true): string {
  const questions = onlyEnabled ? activeQuestionsOf(bank) : bank.questions
  const rows = questions.map((q) => [
    q.stem,
    q.options[0],
    q.options[1],
    q.options[2],
    q.options[3],
    CHOICE_LABELS[q.answer],
    q.speechText ?? '',
    q.phonetic ?? '',
    q.tag ?? '',
    DIFFICULTY_CSV_LABELS[q.difficulty ?? 'normal'],
    q.explanation ?? '',
  ])
  const lines = [TEMPLATE_HEADERS, ...rows].map((row) => row.map(escapeCsvCell).join(','))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

export function exportBankJsonString(bank: BankSnapshot, onlyEnabled = true): string {
  const questions = onlyEnabled ? activeQuestionsOf(bank) : bank.questions
  return JSON.stringify(
    {
      name: bank.name,
      questions: questions.map((q) => ({
        question: q.stem,
        optionA: q.options[0],
        optionB: q.options[1],
        optionC: q.options[2],
        optionD: q.options[3],
        answer: CHOICE_LABELS[q.answer],
        ...(q.speechText ? { speechText: q.speechText } : {}),
        ...(q.phonetic ? { phonetic: q.phonetic } : {}),
        ...(q.tag ? { tag: q.tag } : {}),
        ...(q.difficulty ? { difficulty: q.difficulty } : {}),
        ...(q.explanation ? { explanation: q.explanation } : {}),
      })),
    },
    null,
    2,
  )
}

export async function exportBankXlsxBytes(bank: BankSnapshot, onlyEnabled = true): Promise<Uint8Array> {
  const questions = onlyEnabled ? activeQuestionsOf(bank) : bank.questions
  const rows = questions.map((q) => [
    q.stem,
    q.options[0],
    q.options[1],
    q.options[2],
    q.options[3],
    CHOICE_LABELS[q.answer],
    q.speechText ?? '',
    q.phonetic ?? '',
    q.tag ?? '',
    q.difficulty ?? 'normal',
    q.explanation ?? '',
  ])
  return writeXlsxBytes(sanitizeSheetName(bank.name), [TEMPLATE_HEADERS, ...rows])
}

export type BackupParseResult =
  | Readonly<{
      ok: true
      backup: QuizClashFullBackup
      bankCount: number
      categoryCount: number
      totalQuestions: number
      disabledQuestions: number
      skippedBanks: number
    }>
  | Readonly<{
      ok: false
      code: 'FILE_LIMIT' | 'ENCODING' | 'READ' | 'SINGLE_BANK' | 'SCHEMA' | 'EMPTY'
      message: string
    }>

export function exportFullBackupJsonString(
  snapshot: Readonly<{ categories?: readonly string[]; custom: readonly BankSnapshot[] }>,
  appVersion: string,
): string {
  const customClean: BankSnapshot[] = snapshot.custom
    .filter((bank) => !bank.builtin)
    .map((bank) => {
      const cleanCat = sanitizeCategoryName(bank.category)
      const questions: Question[] = bank.questions.map((q) => {
        const base: Question = {
          id: q.id,
          stem: q.stem,
          options: [q.options[0], q.options[1], q.options[2], q.options[3]],
          answer: q.answer,
          ...(q.difficulty ? { difficulty: q.difficulty } : {}),
          ...(q.speechText ? { speechText: q.speechText } : {}),
          ...(q.phonetic ? { phonetic: q.phonetic } : {}),
          ...(q.tag ? { tag: q.tag } : {}),
          ...(q.explanation ? { explanation: q.explanation } : {}),
          ...(q.disabled === true ? { disabled: true } : {}),
        }
        return base
      })
      const active = activeQuestionsOf({ questions })
      return {
        id: bank.id,
        name: bank.name,
        builtin: false,
        language: detectBankLanguage(active.length > 0 ? active : questions),
        ...(bank.description ? { description: bank.description } : {}),
        ...(typeof bank.createdAt === 'number' && Number.isFinite(bank.createdAt) ? { createdAt: bank.createdAt } : {}),
        ...(cleanCat ? { category: cleanCat } : {}),
        questions,
      }
    })

  const categories = sanitizeCategories(snapshot.categories, customClean)
  const payload: QuizClashFullBackup = {
    kind: 'quiz-clash-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appVersion: cleanEdge(appVersion) || '1.6.1',
    author: APP_AUTHOR,
    license: APP_LICENSE,
    categories,
    custom: customClean,
  }
  return JSON.stringify(payload, null, 2)
}

export function parseFullBackupBytes(bytes: ArrayBuffer): BackupParseResult {
  if (bytes.byteLength === 0) {
    return { ok: false, code: 'READ', message: 'Bản sao lưu trống. Hãy chọn tệp .json hợp lệ.' }
  }
  if (bytes.byteLength > MAX_FILE_BYTES) {
    return { ok: false, code: 'FILE_LIMIT', message: 'Bản sao lưu vượt giới hạn 16 MiB' }
  }
  const decoded = decodeText(bytes)
  if (!decoded) {
    return { ok: false, code: 'ENCODING', message: 'Bản sao lưu phải là JSON UTF-8' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(decoded.text)
  } catch {
    return { ok: false, code: 'READ', message: 'Bản sao lưu JSON sai cú pháp' }
  }

  if (Array.isArray(parsed)) {
    return {
      ok: false,
      code: 'SINGLE_BANK',
      message: 'Đây là tệp một bộ câu hỏi. Hãy chọn + Nhập bộ câu hỏi mới.',
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, code: 'SCHEMA', message: 'Bản sao lưu không hợp lệ; cần đối tượng JSON' }
  }

  const record = parsed as Record<string, unknown>
  if (record.kind !== 'quiz-clash-backup' && Array.isArray(record.questions)) {
    return {
      ok: false,
      code: 'SINGLE_BANK',
      message: 'Đây là tệp một bộ câu hỏi. Hãy chọn + Nhập bộ câu hỏi mới.',
    }
  }

  if (record.kind !== 'quiz-clash-backup' || record.schemaVersion !== 1 || !Array.isArray(record.custom)) {
    return {
      ok: false,
      code: 'SCHEMA',
      message: 'Bản sao lưu Quiz Clash không hợp lệ (thiếu quiz-clash-backup hoặc schemaVersion không bằng 1)',
    }
  }

  const rawCustom = record.custom
  const cleanCustomRaw: BankSnapshot[] = []
  const seenBankIds = new Set<string>()
  let skippedBanks = 0
  let totalQuestions = 0
  let disabledQuestions = 0

  for (let bIdx = 0; bIdx < rawCustom.length; bIdx++) {
    const rawBank = rawCustom[bIdx]
    if (!rawBank || typeof rawBank !== 'object' || Array.isArray(rawBank)) {
      skippedBanks++
      continue
    }
    const obj = rawBank as Record<string, unknown>
    const name = typeof obj.name === 'string' ? cleanEdge(obj.name) : ''
    if (!name || !Array.isArray(obj.questions)) {
      skippedBanks++
      continue
    }

    let bankId = typeof obj.id === 'string' ? cleanEdge(obj.id) : ''
    if (!bankId || seenBankIds.has(bankId)) {
      bankId = `backup-${bIdx}-${Date.now().toString(36)}`
      while (seenBankIds.has(bankId)) bankId += 'x'
    }

    const seenQIds = new Set<string>()
    const validQuestions: Question[] = []
    for (let qIdx = 0; qIdx < obj.questions.length; qIdx++) {
      const rawQ = obj.questions[qIdx]
      if (!rawQ || typeof rawQ !== 'object' || Array.isArray(rawQ)) continue
      const qObj = rawQ as Record<string, unknown>
      const rawOpts = Array.isArray(qObj.options)
        ? qObj.options.map((v) => (typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : ''))
        : [
            typeof qObj.optionA === 'string' ? qObj.optionA : '',
            typeof qObj.optionB === 'string' ? qObj.optionB : '',
            typeof qObj.optionC === 'string' ? qObj.optionC : '',
            typeof qObj.optionD === 'string' ? qObj.optionD : '',
          ]
      const stemStr = typeof qObj.stem === 'string' ? qObj.stem : (typeof qObj.question === 'string' ? qObj.question : '')
      let answerNum = typeof qObj.answer === 'number' ? qObj.answer : -1
      if (answerNum < 0 && typeof qObj.answer === 'string' && rawOpts.length === 4) {
        const parsedAns = parseAnswer(qObj.answer, [rawOpts[0]!, rawOpts[1]!, rawOpts[2]!, rawOpts[3]!])
        if (parsedAns.ok) answerNum = parsedAns.index
      }
      let qId = typeof qObj.id === 'string' && cleanEdge(qObj.id) ? cleanEdge(qObj.id) : `${bankId}-q${qIdx}`
      while (seenQIds.has(qId)) qId = `${qId}-${qIdx}`

      const validated = validateQuestionDraft({
        id: qId,
        stem: stemStr,
        options: rawOpts,
        answer: answerNum,
        difficulty: typeof qObj.difficulty === 'string' ? qObj.difficulty : undefined,
        speechText: typeof qObj.speechText === 'string' ? qObj.speechText : undefined,
        phonetic: typeof qObj.phonetic === 'string' ? qObj.phonetic : undefined,
        tag: typeof qObj.tag === 'string' ? qObj.tag : undefined,
        explanation: typeof qObj.explanation === 'string' ? qObj.explanation : undefined,
      }, qId)
      if (!validated.ok) continue

      seenQIds.add(validated.question.id)
      const isDisabled = qObj.disabled === true
      validQuestions.push(isDisabled ? { ...validated.question, disabled: true } : validated.question)
    }

    const active = activeQuestionsOf({ questions: validQuestions })
    if (validQuestions.length < 4 || active.length < 4) {
      skippedBanks++
      continue
    }

    seenBankIds.add(bankId)
    const cleanCat = sanitizeCategoryName(obj.category)
    const description = typeof obj.description === 'string' && cleanEdge(obj.description) ? cleanEdge(obj.description) : undefined
    const createdAt = typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now()

    cleanCustomRaw.push({
      id: bankId,
      name,
      builtin: false,
      language: detectBankLanguage(active),
      createdAt,
      ...(description ? { description } : {}),
      ...(cleanCat ? { category: cleanCat } : {}),
      questions: validQuestions,
    })
    totalQuestions += validQuestions.length
    disabledQuestions += validQuestions.length - active.length
  }

  const categories = sanitizeCategories(record.categories, cleanCustomRaw)
  const categoryLowerMap = new Map(categories.map((cat) => [cat.toLowerCase(), cat]))
  const custom = cleanCustomRaw.map((bank) => {
    if (!bank.category) return bank
    const canonical = categoryLowerMap.get(bank.category.toLowerCase()) ?? bank.category
    return canonical === bank.category ? bank : { ...bank, category: canonical }
  })

  if (rawCustom.length > 0 && custom.length === 0) {
    return {
      ok: false,
      code: 'SCHEMA',
      message: 'Không tìm thấy bộ câu hỏi tự tạo hợp lệ (mỗi bộ cần ít nhất 4 câu đang bật)',
    }
  }
  if (custom.length === 0 && categories.length === 0) {
    return {
      ok: false,
      code: 'EMPTY',
      message: 'Bản sao lưu không chứa bộ câu hỏi tự tạo hoặc danh mục',
    }
  }

  const exportedAt = typeof record.exportedAt === 'string' && cleanEdge(record.exportedAt)
    ? cleanEdge(record.exportedAt)
    : new Date().toISOString()
  const appVersion = typeof record.appVersion === 'string' && cleanEdge(record.appVersion)
    ? cleanEdge(record.appVersion)
    : 'unknown'

  return {
    ok: true,
    backup: {
      kind: 'quiz-clash-backup',
      schemaVersion: 1,
      exportedAt,
      appVersion,
      categories,
      custom,
    },
    bankCount: custom.length,
    categoryCount: categories.length,
    totalQuestions,
    disabledQuestions,
    skippedBanks,
  }
}
