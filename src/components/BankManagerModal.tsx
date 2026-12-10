// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { useEffect, useRef, useState } from 'react'
import { SKILL_INSTALL_DOC_URL, SKILL_INSTALL_PROMPT, SKILL_PAGE_URL, SKILL_ZIP_URL } from '../config/skillInfo'
import { BUILTIN_BANKS } from '../data/builtinBanks'
import { speechText } from '../engine/audioEngine'
import type { BankSnapshot, BattleMode, Choice, Difficulty, Question, Side } from '../engine/battleTypes'
import {
  activeQuestionsOf,
  analyzeImportDuplicates,
  detectBankLanguage,
  exportBankCsvString,
  exportBankJsonString,
  exportBankXlsxBytes,
  exportFullBackupJsonString,
  generateCsvTemplateString,
  generateXlsxTemplateBytes,
  parseFullBackupBytes,
  validateQuestionDraft,
} from '../storage/bankParser'
import type { BackupParseResult, ImportReport, QuestionDraftInput, QuizClashFullBackup } from '../storage/bankParser'
import { BankParserClient } from '../storage/bankParserClient'
import { readFileAsArrayBuffer } from '../storage/readFileBytes'
import {
  MAX_CATEGORY_NAME_LENGTH,
  UNCATEGORIZED_LABEL,
  sanitizeCategories,
  validateCategoryName,
} from '../storage/bankStore'
import type { BankStoreView } from '../storage/bankStore'
import { ArcadeBadge } from './ui/ArcadeBadge'
import { ArcadeIcon } from './ui/ArcadeIcon'

const CHOICE_CAPS = ['A', 'B', 'C', 'D'] as const
const CATEGORY_SUGGESTIONS = ['Tiếng Anh', 'Toán', 'Tiếng Việt', 'Lịch sử', 'Vật lý', 'Khoa học'] as const
const NEW_CATEGORY_SENTINEL = '__new_category__'

const EMPTY_QUESTION_DRAFT: QuestionEditDraft = {
  stem: '',
  options: ['', '', '', ''],
  answer: 0,
  difficulty: 'normal',
  explanation: '',
  tag: '',
  speechText: '',
  phonetic: '',
}

function formatDateTag(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatBackupTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const DIFFICULTY_LABELS: Readonly<Record<Difficulty, string>> = {
  easy: 'Dễ',
  normal: 'Trung bình',
  hard: 'Khó',
}

export { SKILL_INSTALL_DOC_URL, SKILL_INSTALL_PROMPT, SKILL_PAGE_URL, SKILL_ZIP_URL }

interface QuestionEditDraft {
  readonly stem: string
  readonly options: readonly [string, string, string, string]
  readonly answer: Choice
  readonly difficulty: Difficulty
  readonly explanation: string
  readonly tag: string
  readonly speechText: string
  readonly phonetic: string
}

export interface QuestionDiffItem {
  readonly key: string
  readonly label: string
  readonly before: string
  readonly after: string
  readonly highlight?: 'answer'
}

function questionToDraft(q: Question): QuestionEditDraft {
  return {
    stem: q.stem,
    options: [q.options[0], q.options[1], q.options[2], q.options[3]],
    answer: q.answer,
    difficulty: q.difficulty ?? 'normal',
    explanation: q.explanation ?? '',
    tag: q.tag ?? '',
    speechText: q.speechText ?? '',
    phonetic: q.phonetic ?? '',
  }
}

export function buildQuestionDiff(original: Question, next: Question): QuestionDiffItem[] {
  const diffs: QuestionDiffItem[] = []
  if (original.stem.trim() !== next.stem) {
    diffs.push({ key: 'stem', label: 'Câu hỏi', before: original.stem, after: next.stem })
  }
  for (let i = 0; i < 4; i++) {
    const oldOpt = original.options[i] ?? ''
    const newOpt = next.options[i] ?? ''
    if (oldOpt.trim() !== newOpt) {
      diffs.push({
        key: `option-${i}`,
        label: `Lựa chọn ${CHOICE_CAPS[i]}`,
        before: oldOpt,
        after: newOpt,
      })
    }
  }
  if (original.answer !== next.answer) {
    diffs.push({
      key: 'answer',
      label: 'Đáp án đúng',
      before: `${CHOICE_CAPS[original.answer]} (${original.options[original.answer]})`,
      after: `${CHOICE_CAPS[next.answer]} (${next.options[next.answer]})`,
      highlight: 'answer',
    })
  }
  const origDiff: Difficulty = original.difficulty ?? 'normal'
  const nextDiff: Difficulty = next.difficulty ?? 'normal'
  if (origDiff !== nextDiff) {
    diffs.push({
      key: 'difficulty',
      label: 'Độ khó',
      before: DIFFICULTY_LABELS[origDiff],
      after: DIFFICULTY_LABELS[nextDiff],
    })
  }
  if ((original.tag ?? '').trim() !== (next.tag ?? '').trim()) {
    diffs.push({
      key: 'tag',
      label: 'Chủ đề kiến thức',
      before: original.tag?.trim() || '(Trống)',
      after: next.tag?.trim() || '(Trống)',
    })
  }
  if ((original.explanation ?? '').trim() !== (next.explanation ?? '').trim()) {
    diffs.push({
      key: 'explanation',
      label: 'Giải thích',
      before: original.explanation?.trim() || '(Trống)',
      after: next.explanation?.trim() || '(Trống)',
    })
  }
  if ((original.speechText ?? '').trim() !== (next.speechText ?? '').trim()) {
    diffs.push({
      key: 'speechText',
      label: 'Nội dung đọc',
      before: original.speechText?.trim() || '(Trống)',
      after: next.speechText?.trim() || '(Trống)',
    })
  }
  if ((original.phonetic ?? '').trim() !== (next.phonetic ?? '').trim()) {
    diffs.push({
      key: 'phonetic',
      label: 'Phiên âm',
      before: original.phonetic?.trim() || '(Trống)',
      after: next.phonetic?.trim() || '(Trống)',
    })
  }
  return diffs
}

function isDraftDirty(original: Question, draft: QuestionEditDraft): boolean {
  if (original.stem.trim() !== draft.stem.trim()) return true
  for (let i = 0; i < 4; i++) {
    if ((original.options[i] ?? '').trim() !== (draft.options[i] ?? '').trim()) return true
  }
  if (original.answer !== draft.answer) return true
  if ((original.difficulty ?? 'normal') !== draft.difficulty) return true
  if ((original.tag ?? '').trim() !== draft.tag.trim()) return true
  if ((original.explanation ?? '').trim() !== draft.explanation.trim()) return true
  if ((original.speechText ?? '').trim() !== draft.speechText.trim()) return true
  if ((original.phonetic ?? '').trim() !== draft.phonetic.trim()) return true
  return false
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to execCommand for file:// offline or restricted contexts
  }
  if (typeof document === 'undefined') return false
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  try {
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
  }
}

function triggerDownload(filename: string, content: BlobPart, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function tierLabel(view: BankStoreView): { text: string; variant: 'emerald' | 'gold' | 'crimson' } {
  const total = BUILTIN_BANKS.length + view.snapshot.custom.length
  if (view.tier === 'indexeddb') return { text: `Đã bật lưu trữ trên trình duyệt · ${total} bộ câu hỏi`, variant: 'emerald' }
  if (view.tier === 'localStorage') return { text: `Đang dùng bộ nhớ dự phòng · ${total} bộ câu hỏi`, variant: 'gold' }
  return { text: `Đang lưu tạm, dữ liệu sẽ mất khi tải lại · ${total} bộ câu hỏi`, variant: 'crimson' }
}

export function BankManagerModal({
  storeView,
  activeMode,
  voice,
  onSpeak,
  onCancelSpeech,
  onImportBank,
  onRenameBank,
  onDeleteBank,
  onUpdateQuestion,
  onAddQuestion,
  onToggleQuestionDisabled,
  onCreateCategory,
  onRenameCategory,
  onRenameUncategorized,
  onDeleteCategory,
  onSetBankCategory,
  onRestoreBackup,
  onClose,
}: {
  storeView: BankStoreView
  activeMode: BattleMode
  voice: boolean
  onSpeak: (text: string) => void
  onCancelSpeech: () => void
  onImportBank: (bank: BankSnapshot, useSides: readonly Side[]) => Promise<boolean>
  onRenameBank: (bankId: string, name: string) => Promise<boolean>
  onDeleteBank: (bankId: string) => Promise<boolean>
  onUpdateQuestion?: (bankId: string, questionId: string, nextQuestion: Question) => Promise<boolean>
  onAddQuestion?: (bankId: string, nextQuestion: QuestionDraftInput) => Promise<{ ok: boolean; question?: Question; error?: string }>
  onToggleQuestionDisabled?: (bankId: string, questionId: string, disabled: boolean) => Promise<{ ok: boolean; error?: string }>
  onCreateCategory?: (name: string) => Promise<{ ok: boolean; name?: string; error?: string }>
  onRenameCategory?: (oldName: string, newName: string) => Promise<{ ok: boolean; error?: string }>
  onRenameUncategorized?: (newName: string) => Promise<{ ok: boolean; targetCategory?: string; movedCount?: number; merged?: boolean; error?: string }>
  onDeleteCategory?: (name: string) => Promise<boolean>
  onSetBankCategory?: (bankId: string, category: string | undefined) => Promise<boolean>
  onRestoreBackup?: (
    backupData: Readonly<Pick<QuizClashFullBackup, 'categories' | 'custom'>>,
    mode: 'merge' | 'replace',
  ) => Promise<{ ok: boolean; importedBanks: number; renamedBanks: number; totalCategories: number; error?: string }>
  onClose: () => void
}) {
  const parserRef = useRef<BankParserClient | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const backupFileInputRef = useRef<HTMLInputElement>(null)
  const skillPromptRef = useRef<HTMLDivElement>(null)
  const skillCopyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleSeqRef = useRef(0)
  const mountedRef = useRef(true)
  const downloadingRef = useRef(false)
  const [rightMode, setRightMode] = useState<'import' | 'preview'>('import')
  const [selectedBankId, setSelectedBankId] = useState<string>(BUILTIN_BANKS[0]!.id)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all')
  const [pageSize, setPageSize] = useState<20 | 50>(20)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageJumpDraft, setPageJumpDraft] = useState('')
  const [dragging, setDragging] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [fileName, setFileName] = useState<string>('')
  const [report, setReport] = useState<ImportReport | null>(null)
  const [skillCardExpanded, setSkillCardExpanded] = useState(true)
  const [skillPromptCopied, setSkillPromptCopied] = useState(false)
  const [importName, setImportName] = useState('')
  const [importCategory, setImportCategory] = useState('')
  const [importNewCategoryName, setImportNewCategoryName] = useState('')
  const [importCategoryError, setImportCategoryError] = useState<string | null>(null)
  const [pendingBankId, setPendingBankId] = useState('')
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [errorToast, setErrorToast] = useState<string | null>(null)
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Module A: Single-question inline editor & manual add state
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<QuestionEditDraft | null>(null)
  const [editStep, setEditStep] = useState<'form' | 'diff' | 'discard'>('form')
  const [savingQuestion, setSavingQuestion] = useState(false)
  const [addingQuestion, setAddingQuestion] = useState(false)
  const [addDraft, setAddDraft] = useState<QuestionEditDraft>(EMPTY_QUESTION_DRAFT)
  const [addTouched, setAddTouched] = useState(false)
  const [savingNewQuestion, setSavingNewQuestion] = useState(false)

  // Module B: Level-1 category management & sidebar accordion state
  const [builtinCollapsed, setBuiltinCollapsed] = useState(() => storeView.snapshot.custom.length > 0)
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [newCategoryDraft, setNewCategoryDraft] = useState('')
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({})
  const [renamingCategory, setRenamingCategory] = useState<string | null>(null)
  const [renameCategoryDraft, setRenameCategoryDraft] = useState('')
  const [renameCategoryError, setRenameCategoryError] = useState<string | null>(null)
  const [renamingUncategorized, setRenamingUncategorized] = useState(false)
  const [renameUncatDraft, setRenameUncatDraft] = useState('')
  const [renameUncatError, setRenameUncatError] = useState<string | null>(null)
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<string | null>(null)

  // Module C: Full backup / migration panel state
  const [backupPanelOpen, setBackupPanelOpen] = useState(false)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [pendingBackup, setPendingBackup] = useState<Extract<BackupParseResult, { ok: true }> | null>(null)
  const [backupConfirmReplace, setBackupConfirmReplace] = useState(false)
  const [restoringBackup, setRestoringBackup] = useState(false)

  const clearSkillCopyTimer = () => {
    if (skillCopyTimerRef.current !== null) {
      clearTimeout(skillCopyTimerRef.current)
      skillCopyTimerRef.current = null
    }
  }

  const closeQuestionEditor = () => {
    setEditingQuestionId(null)
    setEditDraft(null)
    setEditStep('form')
    setSavingQuestion(false)
  }

  const closeAddQuestionForm = () => {
    setAddingQuestion(false)
    setAddDraft(EMPTY_QUESTION_DRAFT)
    setAddTouched(false)
    setSavingNewQuestion(false)
  }

  useEffect(() => {
    mountedRef.current = true
    parserRef.current = new BankParserClient()
    return () => {
      mountedRef.current = false
      clearSkillCopyTimer()
      parserRef.current?.dispose()
      parserRef.current = null
      onCancelSpeech()
    }
  }, [onCancelSpeech])

  useEffect(() => {
    if (rightMode !== 'import') {
      clearSkillCopyTimer()
      setSkillPromptCopied(false)
    }
  }, [rightMode])

  useEffect(() => {
    setSkillCardExpanded(report === null)
  }, [report])

  const { custom, preferences } = storeView.snapshot
  const categories = sanitizeCategories(storeView.snapshot.categories, custom)
  const activePicks = preferences.picks[activeMode]
  const allBanks: readonly BankSnapshot[] = [...BUILTIN_BANKS, ...custom]
  const previewBank = allBanks.find((b) => b.id === selectedBankId) ?? BUILTIN_BANKS[0]!
  const badge = tierLabel(storeView)

  const editingOriginal = editingQuestionId
    ? previewBank.questions.find((q) => q.id === editingQuestionId) ?? null
    : null
  const editDirty = Boolean(editingOriginal && editDraft && isDraftDirty(editingOriginal, editDraft))

  const handleEscapeFromEditor = () => {
    if (editStep === 'diff' || editStep === 'discard') {
      setEditStep('form')
      return
    }
    if (editDirty) {
      setEditStep('discard')
      return
    }
    closeQuestionEditor()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (event.defaultPrevented) return
      if (backupPanelOpen) {
        event.preventDefault()
        setBackupPanelOpen(false)
        setBackupConfirmReplace(false)
        return
      }
      if (addingQuestion) {
        event.preventDefault()
        closeAddQuestionForm()
        return
      }
      if (editingQuestionId !== null) {
        event.preventDefault()
        handleEscapeFromEditor()
        return
      }
      if (renamingId !== null) {
        event.preventDefault()
        setRenamingId(null)
        return
      }
      if (renamingUncategorized) {
        event.preventDefault()
        setRenamingUncategorized(false)
        setRenameUncatError(null)
        return
      }
      if (renamingCategory !== null) {
        event.preventDefault()
        setRenamingCategory(null)
        setRenameCategoryError(null)
        return
      }
      if (creatingCategory) {
        event.preventDefault()
        setCreatingCategory(false)
        setCategoryError(null)
        return
      }
      if (confirmDeleteCategory !== null) {
        event.preventDefault()
        setConfirmDeleteCategory(null)
        return
      }
      event.preventDefault()
      onCancelSpeech()
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    onClose,
    onCancelSpeech,
    backupPanelOpen,
    addingQuestion,
    renamingId,
    renamingUncategorized,
    renamingCategory,
    creatingCategory,
    confirmDeleteCategory,
    editingQuestionId,
    editStep,
    editDirty,
  ])

  const safeDownload = async (
    filename: string,
    makeContent: () => BlobPart | Promise<BlobPart>,
    mime: string,
    successToast?: string,
  ) => {
    if (downloadingRef.current) return
    downloadingRef.current = true
    setDownloading(true)
    try {
      setErrorToast(null)
      const content = await makeContent()
      if (!mountedRef.current) return
      triggerDownload(filename, content, mime)
      if (successToast) setStatusMessage(successToast)
    } catch {
      if (mountedRef.current) {
        setErrorToast(`Xuất tệp “${filename}” thất bại. Hãy thử lại hoặc xuất tệp JSON.`)
      }
    } finally {
      downloadingRef.current = false
      if (mountedRef.current) setDownloading(false)
    }
  }

  const switchToPreviewBank = (bankId: string) => {
    closeQuestionEditor()
    closeAddQuestionForm()
    setSelectedBankId(bankId)
    setRightMode('preview')
    setSearchQuery('')
    setStatusFilter('all')
    setCurrentPage(1)
    setPageJumpDraft('')
  }

  const switchToImportMode = () => {
    closeQuestionEditor()
    closeAddQuestionForm()
    setRightMode('import')
  }

  const handleCancelImport = () => {
    handleSeqRef.current++
    setParsing(false)
    setReport(null)
    setFileName('')
    setImportName('')
    setImportCategory('')
    setImportNewCategoryName('')
    setImportCategoryError(null)
    setPendingBankId('')
    setSkillCardExpanded(true)
  }

  const handleFile = async (file: File) => {
    const seq = ++handleSeqRef.current
    closeQuestionEditor()
    setRightMode('import')
    setStatusMessage(null)
    setErrorToast(null)
    setImportCategoryError(null)
    setParsing(true)
    setFileName(file.name)
    setReport(null)
    const baseName = file.name.replace(/\.(xlsx|csv|json)$/i, '').trim() || 'Bộ câu hỏi tự tạo'
    setImportName(baseName)
    setPendingBankId('custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6))
    const parser = parserRef.current
    if (!parser) {
      setParsing(false)
      return
    }
    try {
      const result = await parser.parseFile(file)
      if (!mountedRef.current || seq !== handleSeqRef.current) return
      if (result.ok && result.suggestedName) setImportName(result.suggestedName)
      setReport(result)
    } catch {
      if (!mountedRef.current || seq !== handleSeqRef.current) return
      setReport({ ok: false, code: 'READ', message: 'Không đọc được tệp. Kiểm tra định dạng và thử lại.' })
    } finally {
      if (mountedRef.current && seq === handleSeqRef.current) {
        setParsing(false)
      }
    }
  }

  const handleCommitImport = async () => {
    if (!report || !report.ok || report.valid.length < 4) return
    const trimmed = importName.trim() || 'Bộ câu hỏi tự tạo'
    let targetCategory: string | undefined
    if (importCategory === NEW_CATEGORY_SENTINEL) {
      const check = validateCategoryName(importNewCategoryName)
      if (!check.ok) {
        setImportCategoryError(check.error)
        return
      }
      targetCategory = check.name
    } else if (importCategory.trim()) {
      targetCategory = importCategory.trim()
    }
    setImportCategoryError(null)

    const questions = report.valid.map((q, idx) => ({ ...q, id: `${pendingBankId}-q${idx}` }))
    const bank: BankSnapshot = {
      id: pendingBankId || ('custom-' + Date.now().toString(36)),
      name: trimmed,
      builtin: false,
      language: detectBankLanguage(questions),
      createdAt: Date.now(),
      questions,
      ...(targetCategory ? { category: targetCategory } : {}),
    }
    const ok = await onImportBank(bank, [])
    if (ok) {
      if (targetCategory) {
        setCollapsedCategories((prev) => ({ ...prev, [targetCategory!]: false }))
      }
      const catSuffix = targetCategory ? `, thuộc danh mục “${targetCategory}”` : ''
      setStatusMessage(`Đã nhập “${bank.name}” (tổng ${bank.questions.length} câu${catSuffix}). Có thể chọn cho người chơi trong phòng chuẩn bị.`)
      setSelectedBankId(bank.id)
      setReport(null)
      setFileName('')
      setImportCategory('')
      setImportNewCategoryName('')
      setRightMode('preview')
    }
  }

  const handleConfirmRename = async (bankId: string) => {
    const trimmed = renameDraft.trim()
    if (!trimmed) return
    const ok = await onRenameBank(bankId, trimmed)
    if (ok) {
      setRenamingId(null)
      setStatusMessage(`Đã đổi tên thành “${trimmed}”`)
    }
  }

  const handleConfirmDelete = async (bankId: string) => {
    const target = custom.find((b) => b.id === bankId)
    const ok = await onDeleteBank(bankId)
    if (ok) {
      setConfirmDeleteId(null)
      if (selectedBankId === bankId) {
        closeQuestionEditor()
        setSelectedBankId(BUILTIN_BANKS[0]!.id)
      }
      setStatusMessage(`Đã xóa “${target?.name ?? 'Bộ câu hỏi tự tạo'}”. Nếu đang được dùng, trò chơi sẽ chuyển về bộ mặc định.`)
    }
  }

  const handleCreateCategory = async () => {
    const check = validateCategoryName(newCategoryDraft)
    if (!check.ok) {
      setCategoryError(check.error)
      return
    }
    const existingConflict = categories.find((cat) => cat.toLowerCase() === check.name.toLowerCase())
    if (existingConflict) {
      setCategoryError(`Danh mục “${existingConflict}” đã tồn tại.`)
      return
    }
    const res = onCreateCategory
      ? await onCreateCategory(check.name)
      : { ok: false, error: 'Hiện chưa hỗ trợ tạo danh mục' }
    if (!mountedRef.current) return
    if (res.ok) {
      const created = res.name ?? check.name
      setCreatingCategory(false)
      setNewCategoryDraft('')
      setCategoryError(null)
      setCollapsedCategories((prev) => ({ ...prev, [created]: false }))
      setStatusMessage(`Đã tạo danh mục “${created}”.`)
    } else {
      setCategoryError(res.error ?? 'Không tạo được danh mục. Hãy kiểm tra tên danh mục.')
    }
  }

  const handleConfirmRenameCategory = async (oldName: string) => {
    const check = validateCategoryName(renameCategoryDraft)
    if (!check.ok) {
      setRenameCategoryError(check.error)
      return
    }
    if (check.name === oldName) {
      setRenamingCategory(null)
      setRenameCategoryError(null)
      return
    }
    const existingConflict = categories.find((cat) => cat !== oldName && cat.toLowerCase() === check.name.toLowerCase())
    if (existingConflict) {
      setRenameCategoryError(`Danh mục “${existingConflict}” đã tồn tại.`)
      return
    }
    const res = onRenameCategory
      ? await onRenameCategory(oldName, check.name)
      : { ok: false, error: 'Chưa hỗ trợ đổi tên danh mục' }
    if (!mountedRef.current) return
    if (res.ok) {
      setRenamingCategory(null)
      setRenameCategoryError(null)
      if (importCategory === oldName) setImportCategory(check.name)
      setCollapsedCategories((prev) => {
        if (!(oldName in prev)) return prev
        const next = { ...prev, [check.name]: prev[oldName]! }
        delete next[oldName]
        return next
      })
      setStatusMessage(`Đã đổi tên danh mục “${oldName}” thành “${check.name}”.`)
    } else {
      setRenameCategoryError(res.error ?? 'Không đổi được tên danh mục')
    }
  }

  const handleConfirmDeleteCategory = async (catName: string) => {
    const movedCount = custom.filter((b) => b.category === catName).length
    const ok = onDeleteCategory ? await onDeleteCategory(catName) : false
    if (!mountedRef.current) return
    if (ok) {
      setConfirmDeleteCategory(null)
      if (importCategory === catName) setImportCategory('')
      setStatusMessage(
        movedCount > 0
          ? `Đã xóa danh mục “${catName}”, chuyển ${movedCount} bộ câu hỏi vào “${UNCATEGORIZED_LABEL}”.`
          : `Đã xóa danh mục trống “${catName}”.`,
      )
    }
  }

  const handleChangeBankCategory = async (bankId: string, rawCategory: string) => {
    const nextCategory = rawCategory.trim() ? rawCategory.trim() : undefined
    const target = custom.find((b) => b.id === bankId)
    const ok = onSetBankCategory ? await onSetBankCategory(bankId, nextCategory) : false
    if (!mountedRef.current) return
    if (ok) {
      const groupKey = nextCategory ?? UNCATEGORIZED_LABEL
      setCollapsedCategories((prev) => ({ ...prev, [groupKey]: false }))
      setStatusMessage(`Đã chuyển “${target?.name ?? previewBank.name}” vào “${nextCategory ?? UNCATEGORIZED_LABEL}”.`)
    }
  }

  const handleConfirmRenameUncategorized = async () => {
    const check = validateCategoryName(renameUncatDraft)
    if (!check.ok) {
      setRenameUncatError(check.error)
      return
    }
    const res = onRenameUncategorized
      ? await onRenameUncategorized(check.name)
      : { ok: false, error: 'Chưa hỗ trợ đổi tên mục Chưa phân loại' }
    if (!mountedRef.current) return
    if (res.ok) {
      const targetCat = res.targetCategory ?? check.name
      setRenamingUncategorized(false)
      setRenameUncatDraft('')
      setRenameUncatError(null)
      setCollapsedCategories((prev) => ({ ...prev, [targetCat]: false }))
      setStatusMessage(
        res.merged
          ? `Đã chuyển ${res.movedCount ?? uncategorizedBanks.length} bộ câu hỏi chưa phân loại vào danh mục «${targetCat}»`
          : `Đã tạo danh mục «${targetCat}» và chuyển ${res.movedCount ?? uncategorizedBanks.length} bộ câu hỏi chưa phân loại`,
      )
    } else {
      setRenameUncatError(res.error ?? 'Không phân loại được bộ câu hỏi')
    }
  }

  const openQuestionEditor = (q: Question) => {
    if (previewBank.builtin) return
    closeAddQuestionForm()
    setEditingQuestionId(q.id)
    setEditDraft(questionToDraft(q))
    setEditStep('form')
    setSavingQuestion(false)
  }

  const handleConfirmSaveQuestion = async (q: Question, questionNumber: number, nextQuestion: Question) => {
    if (savingQuestion || previewBank.builtin || !onUpdateQuestion) return
    setSavingQuestion(true)
    try {
      const ok = await onUpdateQuestion(previewBank.id, q.id, nextQuestion)
      if (!mountedRef.current) return
      if (ok) {
        closeQuestionEditor()
        setStatusMessage(`Đã cập nhật câu #${questionNumber} câu và lưu`)
      } else {
        setErrorToast('Không lưu được câu hỏi. Kiểm tra nội dung.')
        setSavingQuestion(false)
      }
    } catch {
      if (mountedRef.current) {
        setErrorToast('Lỗi khi lưu câu hỏi, hãy thử lại.')
        setSavingQuestion(false)
      }
    }
  }

  const handleSubmitAddQuestion = async (continueAdding: boolean) => {
    if (savingNewQuestion || previewBank.builtin || !onAddQuestion) return
    const validation = validateQuestionDraft({
      stem: addDraft.stem,
      options: addDraft.options,
      answer: addDraft.answer,
      difficulty: addDraft.difficulty,
      explanation: addDraft.explanation,
      tag: addDraft.tag,
      speechText: addDraft.speechText,
      phonetic: addDraft.phonetic,
    })
    if (!validation.ok) {
      setAddTouched(true)
      return
    }
    setSavingNewQuestion(true)
    try {
      const nextNum = previewBank.questions.length + 1
      const res = await onAddQuestion(previewBank.id, {
        stem: addDraft.stem,
        options: addDraft.options,
        answer: addDraft.answer,
        difficulty: addDraft.difficulty,
        explanation: addDraft.explanation,
        tag: addDraft.tag,
        speechText: addDraft.speechText,
        phonetic: addDraft.phonetic,
      })
      if (!mountedRef.current) return
      if (res.ok) {
        if (continueAdding) {
          setAddDraft(EMPTY_QUESTION_DRAFT)
          setAddTouched(false)
          setSavingNewQuestion(false)
          setStatusMessage(`Đã thêm câu #${nextNum} câu và lưu, có thể nhập câu tiếp theo`)
        } else {
          closeAddQuestionForm()
          setStatusMessage(`Đã thêm câu #${nextNum} câu và lưu`)
        }
      } else {
        setErrorToast(res.error ?? 'Thêm câu hỏi thất bại, hãy kiểm tra nội dung')
        setSavingNewQuestion(false)
      }
    } catch {
      if (mountedRef.current) {
        setErrorToast('Thêm câu hỏi gặp lỗi, hãy thử lại')
        setSavingNewQuestion(false)
      }
    }
  }

  const handleToggleDisabled = async (q: Question, number: number) => {
    if (previewBank.builtin || !onToggleQuestionDisabled) return
    const nextDisabled = !q.disabled
    const res = await onToggleQuestionDisabled(previewBank.id, q.id, nextDisabled)
    if (!mountedRef.current) return
    if (res.ok) {
      setErrorToast(null)
      setStatusMessage(
        nextDisabled
          ? `Đã tắt câu #${number} câu (bỏ qua khi đấu và xuất)`
          : `Đã bật lại câu #${number} câu`,
      )
    } else {
      setErrorToast(res.error ?? 'Cập nhật trạng thái câu hỏi thất bại')
    }
  }

  const handleExportFullBackup = () => {
    if (custom.length === 0 && categories.length === 0) {
      setBackupError('Chưa có bộ câu hỏi tự tạo hoặc danh mục để sao lưu')
      return
    }
    setBackupError(null)
    const appVer = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.6.1'
    const filename = `quiz-clash-backup-${formatDateTag()}.json`
    void safeDownload(
      filename,
      () => exportFullBackupJsonString(storeView.snapshot, appVer),
      'application/json;charset=utf-8',
      `Đã xuất bản sao lưu “${filename}” (${categories.length} danh mục · ${custom.length} bộ câu hỏi tự tạo).`,
    )
  }

  const handleBackupFile = async (file: File) => {
    setBackupError(null)
    setPendingBackup(null)
    setBackupConfirmReplace(false)
    try {
      const buf = await readFileAsArrayBuffer(file)
      if (!mountedRef.current) return
      const parsed = parseFullBackupBytes(buf)
      if (!parsed.ok) {
        setBackupError(parsed.message)
      } else {
        setPendingBackup(parsed)
      }
    } catch {
      if (mountedRef.current) {
        setBackupError('Không đọc được bản sao lưu. Hãy thử lại.')
      }
    }
  }

  const handleConfirmRestoreBackup = async (restoreMode: 'merge' | 'replace') => {
    if (!pendingBackup || restoringBackup || !onRestoreBackup) return
    setRestoringBackup(true)
    try {
      const res = await onRestoreBackup(pendingBackup.backup, restoreMode)
      if (!mountedRef.current) return
      if (res.ok) {
        setPendingBackup(null)
        setBackupConfirmReplace(false)
        setBackupError(null)
        setBackupPanelOpen(false)
        if (restoreMode === 'replace') {
          const stillExists = BUILTIN_BANKS.some((b) => b.id === selectedBankId) ||
            pendingBackup.backup.custom.some((b) => b.id === selectedBankId)
          if (!stillExists) setSelectedBankId(BUILTIN_BANKS[0]!.id)
          setStatusMessage(`Đã khôi phục và thay dữ liệu cũ: ${res.totalCategories} danh mục · ${res.importedBanks} bộ câu hỏi tự tạo.`)
        } else {
          const renameNote = res.renamedBanks > 0 ? ` (trong đó ${res.renamedBanks} bộ trùng tên được thêm hậu tố)` : ''
          setStatusMessage(`Đã nhập và gộp ${res.importedBanks} bộ câu hỏi tự tạo${renameNote}`)
        }
      } else {
        setBackupError(res.error ?? 'Khôi phục bản sao lưu thất bại')
      }
    } catch {
      if (mountedRef.current) {
        setBackupError('Khôi phục bản sao lưu gặp lỗi, hãy thử lại')
      }
    } finally {
      if (mountedRef.current) setRestoringBackup(false)
    }
  }

  const selectSkillPrompt = () => {
    const node = skillPromptRef.current
    if (!node || typeof window === 'undefined') return
    const selection = window.getSelection()
    if (!selection) return
    const range = document.createRange()
    range.selectNodeContents(node)
    selection.removeAllRanges()
    selection.addRange(range)
  }

  const handleCopySkillPrompt = async () => {
    const ok = await copyTextWithFallback(SKILL_INSTALL_PROMPT)
    if (!mountedRef.current) return
    if (ok) {
      setErrorToast(null)
      setSkillPromptCopied(true)
      setStatusMessage('Đã sao chép hướng dẫn cài đặt. Hãy gửi cho trợ lý tạo câu hỏi để sử dụng.')
      clearSkillCopyTimer()
      skillCopyTimerRef.current = setTimeout(() => {
        skillCopyTimerRef.current = null
        if (mountedRef.current) setSkillPromptCopied(false)
      }, 2600)
    } else {
      setSkillCardExpanded(true)
      selectSkillPrompt()
      setErrorToast('Trình duyệt chưa cho phép sao chép tự động. Bấm Ctrl/Cmd + C để sao chép.')
    }
  }

  const previewActiveCount = activeQuestionsOf(previewBank).length
  const previewDisabledCount = previewBank.questions.length - previewActiveCount

  const indexedQuestions = previewBank.questions.map((q, index) => ({ q, number: index + 1 }))
  const rawSearch = searchQuery.trim()
  const hashNumMatch = /^#(\d+)$/.exec(rawSearch)
  const pureNumMatch = /^\d+$/.exec(rawSearch)
  const lowerSearch = rawSearch.toLowerCase()

  const filteredQuestions = indexedQuestions.filter(({ q, number }) => {
    if (q.id === editingQuestionId) return true
    if (!previewBank.builtin) {
      if (statusFilter === 'enabled' && q.disabled) return false
      if (statusFilter === 'disabled' && !q.disabled) return false
    }
    if (!rawSearch) return true
    if (hashNumMatch) return number === Number(hashNumMatch[1])
    if (pureNumMatch && number === Number(pureNumMatch[1])) return true
    return (
      q.stem.toLowerCase().includes(lowerSearch) ||
      q.options.some((o) => o.toLowerCase().includes(lowerSearch)) ||
      (q.tag?.toLowerCase().includes(lowerSearch) ?? false) ||
      (q.explanation?.toLowerCase().includes(lowerSearch) ?? false)
    )
  })

  const totalFiltered = filteredQuestions.length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const pageStart = (safePage - 1) * pageSize
  const basePagedQuestions = filteredQuestions.slice(pageStart, pageStart + pageSize)
  const pagedQuestions = editingQuestionId && !basePagedQuestions.some((item) => item.q.id === editingQuestionId)
    ? [
        ...filteredQuestions.filter((item) => item.q.id === editingQuestionId),
        ...basePagedQuestions,
      ]
    : basePagedQuestions

  const dupAnalysis = report && report.ok
    ? analyzeImportDuplicates(importName, report.valid, allBanks)
    : null

  const backupConflictCount = pendingBackup
    ? pendingBackup.backup.custom.filter((inc) =>
        custom.some(
          (cur) => cur.id === inc.id || cur.name.trim().toLowerCase() === inc.name.trim().toLowerCase(),
        ),
      ).length
    : 0

  const triggerFilePicker = () => {
    fileInputRef.current?.click()
  }

  const triggerBackupFilePicker = () => {
    backupFileInputRef.current?.click()
  }

  const isNestedButtonTarget = (target: EventTarget | null, currentTarget: EventTarget | null): boolean => {
    if (!target || target === currentTarget) return false
    const maybeEl = target as { closest?: (selector: string) => unknown }
    return typeof maybeEl.closest === 'function' && Boolean(maybeEl.closest('button'))
  }

  const isInteractiveCardTarget = (target: EventTarget | null, currentTarget: EventTarget | null): boolean => {
    if (!target || target === currentTarget) return false
    const maybeEl = target as { closest?: (selector: string) => unknown }
    if (typeof maybeEl.closest !== 'function') return false
    return Boolean(
      maybeEl.closest('button') ||
      maybeEl.closest('select') ||
      maybeEl.closest('input') ||
      maybeEl.closest('.bank-item-ops') ||
      maybeEl.closest('.bank-delete-confirm') ||
      maybeEl.closest('.bank-rename-row'),
    )
  }

  const canSaveImport = Boolean(
    report &&
    report.ok &&
    report.valid.length >= 4 &&
    importName.trim().length > 0 &&
    (importCategory !== NEW_CATEGORY_SENTINEL || importNewCategoryName.trim().length > 0),
  )

  const uncategorizedBanks = custom.filter((bank) => !bank.category)
  const customGroupKeys = [...categories, ...(uncategorizedBanks.length > 0 ? [UNCATEGORIZED_LABEL] : [])]
  const allCustomCollapsed = customGroupKeys.length > 0 && customGroupKeys.every((key) => Boolean(collapsedCategories[key]))

  const toggleCategoryCollapse = (key: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const toggleAllCustomGroups = () => {
    const nextCollapsed = !allCustomCollapsed
    setCollapsedCategories((prev) => {
      const next = { ...prev }
      for (const key of customGroupKeys) next[key] = nextCollapsed
      return next
    })
  }

  const renderCustomBankItem = (bank: BankSnapshot) => {
    const inP1 = activePicks.P1.bankId === bank.id
    const inP2 = activePicks.P2.bankId === bank.id
    const selected = rightMode === 'preview' && selectedBankId === bank.id
    const isRenaming = renamingId === bank.id
    const isDeleting = confirmDeleteId === bank.id
    const activeCount = activeQuestionsOf(bank).length
    const disabledCount = bank.questions.length - activeCount
    const countLabel = disabledCount > 0
      ? `${activeCount} đang bật / tổng ${bank.questions.length}`
      : `${activeCount} câu`

    return <div
      key={bank.id}
      className={'bank-list-item custom-item ' + (selected ? 'selected' : '')}
      onClick={(e) => {
        if (isRenaming || isInteractiveCardTarget(e.target, e.currentTarget)) return
        switchToPreviewBank(bank.id)
      }}
    >
      {isRenaming ? (
        <div className="bank-rename-row" onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            value={renameDraft}
            aria-label="Tên bộ câu hỏi mới"
            onChange={(e) => setRenameDraft(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleConfirmRename(bank.id)
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                setRenamingId(null)
              }
            }}
          />
          <button type="button" onClick={() => void handleConfirmRename(bank.id)}>Lưu</button>
          <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => setRenamingId(null)}>Hủy</button>
        </div>
      ) : (
        <>
          <div className="bank-item-top">
            <strong>{bank.name}</strong>
            <div className="bank-item-badges">
              <ArcadeBadge variant="gold">Tự tạo</ArcadeBadge>
              {inP1 && <ArcadeBadge variant="crimson">Người chơi 1</ArcadeBadge>}
              {inP2 && <ArcadeBadge variant="cyan">{activeMode === 'PVE' ? 'Máy' : 'Người chơi 2'}</ArcadeBadge>}
            </div>
          </div>
          <div className="bank-item-sub">
            <span>{countLabel}{bank.language === 'en' ? ' · Tiếng Anh' : ''}</span>
            <div className="bank-item-ops" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                title="Đổi tên"
                aria-label="Đổi tên"
                onClick={(e) => {
                  e.stopPropagation()
                  setRenamingId(bank.id)
                  setRenameDraft(bank.name)
                  setConfirmDeleteId(null)
                }}
              >
                <ArcadeIcon name="edit" size={14} />
              </button>
              <select
                className="bank-card-cat-select"
                aria-label={`Chuyển danh mục ${bank.name}`}
                title="Chuyển danh mục"
                value={bank.category ?? ''}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation()
                  void handleChangeBankCategory(bank.id, e.currentTarget.value)
                }}
              >
                <option value="">{UNCATEGORIZED_LABEL}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <button
                type="button"
                title="Xóa bộ câu hỏi"
                aria-label="Xóa bộ câu hỏi"
                onClick={(e) => {
                  e.stopPropagation()
                  setConfirmDeleteId(isDeleting ? null : bank.id)
                  setRenamingId(null)
                }}
              >
                <ArcadeIcon name="trash" size={14} />
              </button>
            </div>
          </div>
          {isDeleting && (
            <div className="bank-delete-confirm" onClick={(e) => e.stopPropagation()}>
              <span>Xóa bộ câu hỏi này? Nếu đang được chọn, game sẽ dùng bộ có sẵn.</span>
              <div>
                <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => setConfirmDeleteId(null)}>Hủy</button>
                <button type="button" className="danger-btn" onClick={() => void handleConfirmDelete(bank.id)}>Xóa</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  }

  return <div className="bank-modal-backdrop" role="dialog" aria-modal="true" aria-label="Quản lý câu hỏi">
    <div className="bank-modal-window">
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.csv,.json"
        className="sr-only"
        aria-label="Chọn tệp câu hỏi"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
          e.target.value = ''
        }}
      />
      <input
        ref={backupFileInputRef}
        type="file"
        accept=".json"
        className="sr-only"
        aria-label="Chọn tệp sao lưu"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleBackupFile(file)
          e.target.value = ''
        }}
      />
      <header className="bank-modal-head">
        <button
          type="button"
          className="bank-back-btn"
          onClick={onClose}
          aria-label="Về trang trước"
        >
          <ArcadeIcon name="arrow-left" size={18} />
          <span>Quay lại</span>
        </button>
        <div className="bank-head-title">
          <span className="bank-head-icon" aria-hidden="true"><ArcadeIcon name="bank-books" size={26} /></span>
          <div>
            <h2>Quản lý câu hỏi <span>KHO CÂU HỎI</span></h2>
            <p>4 bộ luyện tập lớp 3 · Thêm câu hỏi, sửa, tìm và sao lưu</p>
          </div>
        </div>
        <div className="bank-head-actions">
          <ArcadeBadge variant={badge.variant}>{badge.text}</ArcadeBadge>
          <button
            type="button"
            className={'backup-trigger-btn ' + (backupPanelOpen ? 'active' : '')}
            aria-expanded={backupPanelOpen}
            aria-label="Sao lưu và chuyển dữ liệu"
            onClick={() => {
              setBackupPanelOpen((open) => !open)
              setBackupError(null)
              setBackupConfirmReplace(false)
            }}
          >
            <ArcadeIcon name="download" size={14} />
            <span>Sao lưu / chuyển dữ liệu</span>
          </button>
          <button
            type="button"
            className="modal-close-btn modal-close-pill"
            onClick={onClose}
            aria-label="ĐóngQuản lý câu hỏi"
          >
            <ArcadeIcon name="close" size={16} />
            <span>Đóng</span>
          </button>
        </div>
      </header>

      {backupPanelOpen && (
        <div
          className="backup-panel-layer"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setBackupPanelOpen(false)
              setBackupConfirmReplace(false)
            }
          }}
        >
          <section className="backup-panel" aria-label="Bảng sao lưu và chuyển dữ liệu">
            <div className="backup-panel-head">
              <div>
                <strong>Sao lưu / chuyển sang trình duyệt khác</strong>
                <p>Xuất hoặc khôi phục tất cả danh mục và câu hỏi tự tạo, kể cả câu đã tắt, trước khi đổi máy hoặc xóa bộ nhớ.</p>
              </div>
              <button
                type="button"
                className="backup-panel-close modal-close-pill"
                aria-label="Thu gọn bảng sao lưu"
                onClick={() => {
                  setBackupPanelOpen(false)
                  setBackupConfirmReplace(false)
                }}
              >
                <ArcadeIcon name="close" size={15} />
                <span>Thu gọn</span>
              </button>
            </div>

            <div className="backup-panel-actions">
              <button
                type="button"
                className="secondary-button backup-export-btn"
                disabled={downloading}
                onClick={handleExportFullBackup}
              >
                <ArcadeIcon name="download" size={15} />
                <span>Xuất toàn bộ bản sao lưu (.json)</span>
              </button>
              <button
                type="button"
                className="primary-button backup-import-btn"
                onClick={triggerBackupFilePicker}
              >
                <ArcadeIcon name="upload" size={15} />
                <span>Khôi phục từ bản sao lưu</span>
              </button>
            </div>

            {backupError && (
              <div className="backup-error" role="alert">
                <ArcadeIcon name="warning" size={15} className="arcade-icon-inline" />
                <span>{backupError}</span>
              </div>
            )}

            {pendingBackup && (
              <div className="backup-preview-card" role="region" aria-label="Tóm tắt kiểm tra bản sao lưu">
                <div className="backup-preview-title">
                  <ArcadeIcon name="check" size={15} />
                  <strong>Bản sao lưu hợp lệ, hãy chọn cách khôi phục</strong>
                </div>
                <div className="backup-preview-meta">
                  <span>Thời điểm xuất: <b>{formatBackupTime(pendingBackup.backup.exportedAt)}</b></span>
                  <span>Danh mục: <b>{pendingBackup.categoryCount} mục</b></span>
                  <span>Bộ câu hỏi: <b>{pendingBackup.bankCount} bộ</b></span>
                  <span>
                    Câu hỏi: <b>{pendingBackup.totalQuestions} câu</b>
                    {pendingBackup.disabledQuestions > 0 ? ` (gồm ${pendingBackup.disabledQuestions} Tắt)` : ''}
                  </span>
                  <span>Bộ trùng: <b>{backupConflictCount} bộ</b></span>
                </div>
                {backupConfirmReplace ? (
                  <div className="backup-replace-confirm" role="alert">
                    <p>
                      <ArcadeIcon name="warning" size={15} className="arcade-icon-inline" />
                      <strong>Cảnh báo ghi đè: </strong>Xóa {custom.length} bộ tự tạo và {categories.length} danh mục hiện tại, thay bằng {pendingBackup.bankCount} bộ trong bản sao lưu. Bộ đề đã chọn không còn tồn tại sẽ được chuyển về bộ có sẵn.
                    </p>
                    <div className="backup-preview-btns">
                      <button
                        type="button"
                        className="secondary-button bank-cancel-btn"
                        disabled={restoringBackup}
                        onClick={() => setBackupConfirmReplace(false)}
                      >Quay lại</button>
                      <button
                        type="button"
                        className="danger-btn backup-confirm-replace-btn"
                        disabled={restoringBackup}
                        onClick={() => void handleConfirmRestoreBackup('replace')}
                      >{restoringBackup ? 'Đang khôi phục...' : 'Xác nhận ghi đè'}</button>
                    </div>
                  </div>
                ) : (
                  <div className="backup-preview-btns">
                    <button
                      type="button"
                      className="primary-button backup-merge-btn"
                      disabled={restoringBackup}
                      onClick={() => void handleConfirmRestoreBackup('merge')}
                    >
                      <ArcadeIcon name="check" size={14} />
                      <span>{restoringBackup ? 'Đang nhập...' : 'Nhập và gộp (khuyên dùng)'}</span>
                    </button>
                    <button
                      type="button"
                      className="danger-btn backup-replace-btn"
                      disabled={restoringBackup}
                      onClick={() => setBackupConfirmReplace(true)}
                    >Khôi phục ghi đè</button>
                    <button
                      type="button"
                      className="secondary-button backup-cancel-btn bank-cancel-btn"
                      disabled={restoringBackup}
                      onClick={() => {
                        setPendingBackup(null)
                        setBackupError(null)
                        setBackupConfirmReplace(false)
                      }}
                    >Hủy</button>
                  </div>
                )}
              </div>
            )}
            <div className="backup-panel-foot">
              <button
                type="button"
                className="bank-cancel-btn backup-panel-foot-close"
                onClick={() => {
                  setBackupPanelOpen(false)
                  setBackupConfirmReplace(false)
                }}
              >
                Thu gọn bảng
              </button>
            </div>
          </section>
        </div>
      )}

      <div className="bank-modal-body">
        <aside className="bank-sidebar" aria-label="Danh sách bộ câu hỏi">
          <div className="bank-sidebar-actions">
            <button
              type="button"
              className={'sidebar-mode-btn ' + (rightMode === 'import' ? 'active' : '')}
              onClick={() => {
                switchToImportMode()
                triggerFilePicker()
              }}
            >+ Nhập bộ câu hỏi mới</button>
          </div>

          <div className="cat-accordion-group builtin-accordion-group" data-group="builtin">
            <div className="cat-group-header">
              <button
                type="button"
                className="cat-toggle-btn builtin-toggle-btn"
                aria-expanded={!builtinCollapsed}
                onClick={() => setBuiltinCollapsed((prev) => !prev)}
              >
                <span className="cat-chevron" aria-hidden="true">{builtinCollapsed ? '▸' : '▾'}</span>
                <strong className="cat-name">Bộ câu hỏi có sẵn</strong>
                <span className="cat-count">{BUILTIN_BANKS.length} bộ · {BUILTIN_BANKS.reduce((s, b) => s + b.questions.length, 0)} câu</span>
              </button>
              <ArcadeBadge variant="slate">Chỉ xem</ArcadeBadge>
            </div>
            {!builtinCollapsed && (
              <div className="cat-group-items">
                {BUILTIN_BANKS.map((bank) => {
                  const inP1 = activePicks.P1.bankId === bank.id
                  const inP2 = activePicks.P2.bankId === bank.id
                  const selected = rightMode === 'preview' && selectedBankId === bank.id
                  return <div
                    key={bank.id}
                    className={'bank-list-item ' + (selected ? 'selected' : '')}
                    onClick={() => switchToPreviewBank(bank.id)}
                  >
                    <div className="bank-item-top">
                      <strong>{bank.name}</strong>
                      <div className="bank-item-badges">
                        <ArcadeBadge variant="slate">Có sẵn</ArcadeBadge>
                        {inP1 && <ArcadeBadge variant="crimson">Người chơi 1</ArcadeBadge>}
                        {inP2 && <ArcadeBadge variant="cyan">{activeMode === 'PVE' ? 'Máy' : 'Người chơi 2'}</ArcadeBadge>}
                      </div>
                    </div>
                    <div className="bank-item-sub">
                      <span>{bank.questions.length} câu{bank.language === 'en' ? ' · Môn Tiếng Anh' : ''}</span>
                      <span className="bank-preview-link">Xem câu hỏi ›</span>
                    </div>
                  </div>
                })}
              </div>
            )}
          </div>

          <div className="bank-group-head bank-custom-head">
            <span>Bộ câu hỏi tự tạo ({custom.length} bộ)</span>
            <div className="bank-custom-head-ops">
              {customGroupKeys.length >= 1 && (
                <button
                  type="button"
                  className="sidebar-collapse-all-btn"
                  onClick={toggleAllCustomGroups}
                >{allCustomCollapsed ? 'Mở tất cả' : 'Thu gọn tất cả'}</button>
              )}
              <button
                type="button"
                className="sidebar-add-cat-btn"
                onClick={() => {
                  setCreatingCategory((open) => !open)
                  setCategoryError(null)
                  setRenamingCategory(null)
                  setConfirmDeleteCategory(null)
                }}
              >+ Tạo danh mục</button>
            </div>
          </div>

          {creatingCategory && (
            <div className="cat-create-box">
              <div className="bank-rename-row">
                <input
                  type="text"
                  value={newCategoryDraft}
                  maxLength={MAX_CATEGORY_NAME_LENGTH}
                  placeholder="Nhập tên danh mục (tối đa 24 ký tự)"
                  aria-label="Tên danh mục mới"
                  onChange={(e) => {
                    setNewCategoryDraft(e.currentTarget.value)
                    setCategoryError(null)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void handleCreateCategory()
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      e.stopPropagation()
                      setCreatingCategory(false)
                      setCategoryError(null)
                    }
                  }}
                />
                <button type="button" className="cat-save-btn" onClick={() => void handleCreateCategory()}>Tạo</button>
                <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => { setCreatingCategory(false); setCategoryError(null) }}>Hủy</button>
              </div>
              <div className="cat-chip-row" role="group" aria-label="Gợi ý danh mục">
                {CATEGORY_SUGGESTIONS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="cat-chip-btn"
                    onClick={() => {
                      setNewCategoryDraft(chip)
                      setCategoryError(null)
                    }}
                  >{chip}</button>
                ))}
              </div>
              {categoryError && <p className="cat-inline-error" role="alert">{categoryError}</p>}
            </div>
          )}

          <div className="bank-list">
            {categories.length === 0 && custom.length === 0 ? (
              <p className="bank-empty-hint">Chưa có bộ câu hỏi tự tạo. Tải mẫu hoặc kéo thả tệp .xlsx / .csv / .json để nhập.</p>
            ) : (
              <>
                {categories.map((cat) => {
                  const banksInCat = custom.filter((b) => b.category === cat)
                  const collapsed = Boolean(collapsedCategories[cat])
                  const isRenamingCat = renamingCategory === cat
                  const isDeletingCat = confirmDeleteCategory === cat
                  return <div key={cat} className="cat-accordion-group" data-category={cat}>
                    {isRenamingCat ? (
                      <div className="cat-rename-wrap">
                        <div className="bank-rename-row">
                          <input
                            type="text"
                            value={renameCategoryDraft}
                            maxLength={MAX_CATEGORY_NAME_LENGTH}
                            aria-label={`Đổi tên danh mục ${cat}`}
                            onChange={(e) => {
                              setRenameCategoryDraft(e.currentTarget.value)
                              setRenameCategoryError(null)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                void handleConfirmRenameCategory(cat)
                              }
                              if (e.key === 'Escape') {
                                e.preventDefault()
                                e.stopPropagation()
                                setRenamingCategory(null)
                                setRenameCategoryError(null)
                              }
                            }}
                          />
                          <button type="button" onClick={() => void handleConfirmRenameCategory(cat)}>Lưu</button>
                          <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => { setRenamingCategory(null); setRenameCategoryError(null) }}>Hủy</button>
                        </div>
                        {renameCategoryError && <p className="cat-inline-error" role="alert">{renameCategoryError}</p>}
                      </div>
                    ) : (
                      <div className="cat-group-header">
                        <button
                          type="button"
                          className="cat-toggle-btn"
                          aria-expanded={!collapsed}
                          onClick={() => toggleCategoryCollapse(cat)}
                        >
                          <span className="cat-chevron" aria-hidden="true">{collapsed ? '▸' : '▾'}</span>
                          <strong className="cat-name">{cat}</strong>
                          <span className="cat-count">{banksInCat.length} bộ</span>
                        </button>
                        <div className="cat-group-ops">
                          <button
                            type="button"
                            title="Đổi tên danh mục"
                            aria-label={`Đổi tên danh mục ${cat}`}
                            onClick={() => {
                              setRenamingCategory(cat)
                              setRenameCategoryDraft(cat)
                              setRenameCategoryError(null)
                              setConfirmDeleteCategory(null)
                            }}
                          >
                            <ArcadeIcon name="edit" size={13} />
                          </button>
                          <button
                            type="button"
                            title="Xóa danh mục"
                            aria-label={`Xóa danh mục ${cat}`}
                            onClick={() => {
                              setConfirmDeleteCategory(isDeletingCat ? null : cat)
                              setRenamingCategory(null)
                            }}
                          >
                            <ArcadeIcon name="trash" size={13} />
                          </button>
                        </div>
                      </div>
                    )}

                    {isDeletingCat && (
                      <div className="bank-delete-confirm cat-delete-confirm">
                        <span>Xác nhận xóa danh mục «{cat}»? {banksInCat.length} bộ câu hỏi không bị xóa mà được chuyển tới {UNCATEGORIZED_LABEL}.</span>
                        <div>
                          <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => setConfirmDeleteCategory(null)}>Hủy</button>
                          <button type="button" className="danger-btn" onClick={() => void handleConfirmDeleteCategory(cat)}>Xác nhận xóa danh mục</button>
                        </div>
                      </div>
                    )}

                    {!collapsed && (
                      <div className="cat-group-items">
                        {banksInCat.length === 0 ? (
                          <p className="cat-empty-slot">Chưa có câu hỏi. Có thể chọn danh mục khi nhập hoặc di chuyển từ bộ khác.</p>
                        ) : (
                          banksInCat.map(renderCustomBankItem)
                        )}
                      </div>
                    )}
                  </div>
                })}

                {uncategorizedBanks.length > 0 && (
                  <div className="cat-accordion-group uncategorized-group" data-category={UNCATEGORIZED_LABEL}>
                    {renamingUncategorized ? (
                      <div className="cat-rename-wrap">
                        <div className="bank-rename-row">
                          <input
                            type="text"
                            value={renameUncatDraft}
                            maxLength={MAX_CATEGORY_NAME_LENGTH}
                            placeholder="Nhập danh mục, ví dụ: Toán 3"
                            aria-label={`Đổi tên danh mục ${UNCATEGORIZED_LABEL}`}
                            onChange={(e) => {
                              setRenameUncatDraft(e.currentTarget.value)
                              setRenameUncatError(null)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                void handleConfirmRenameUncategorized()
                              }
                              if (e.key === 'Escape') {
                                e.preventDefault()
                                e.stopPropagation()
                                setRenamingUncategorized(false)
                                setRenameUncatError(null)
                              }
                            }}
                          />
                          <button type="button" onClick={() => void handleConfirmRenameUncategorized()}>Lưu</button>
                          <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => { setRenamingUncategorized(false); setRenameUncatError(null) }}>Hủy</button>
                        </div>
                        {renameUncatError && <p className="cat-inline-error" role="alert">{renameUncatError}</p>}
                      </div>
                    ) : (
                      <div className="cat-group-header">
                        <button
                          type="button"
                          className="cat-toggle-btn"
                          aria-expanded={!collapsedCategories[UNCATEGORIZED_LABEL]}
                          onClick={() => toggleCategoryCollapse(UNCATEGORIZED_LABEL)}
                        >
                          <span className="cat-chevron" aria-hidden="true">{collapsedCategories[UNCATEGORIZED_LABEL] ? '▸' : '▾'}</span>
                          <strong className="cat-name">{UNCATEGORIZED_LABEL}</strong>
                          <span className="cat-count">{uncategorizedBanks.length} bộ</span>
                        </button>
                        <div className="cat-group-ops">
                          <button
                            type="button"
                            title="Chuyển các bộ chưa phân loại vào danh mục"
                            aria-label={`Đổi tên danh mục ${UNCATEGORIZED_LABEL}`}
                            onClick={() => {
                              setRenamingUncategorized(true)
                              setRenameUncatDraft('')
                              setRenameUncatError(null)
                              setRenamingCategory(null)
                              setConfirmDeleteCategory(null)
                            }}
                          >
                            <ArcadeIcon name="edit" size={13} />
                          </button>
                        </div>
                      </div>
                    )}
                    {!collapsedCategories[UNCATEGORIZED_LABEL] && (
                      <div className="cat-group-items">
                        {uncategorizedBanks.map(renderCustomBankItem)}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <p className="bank-sidebar-tip">Xóa danh mục không làm mất bộ câu hỏi; các bộ sẽ được chuyển về mục chưa phân loại. Nếu xóa bộ đề đang chọn, game sẽ chuyển về bộ đề mặc định.</p>
        </aside>

        <section className="bank-workspace" aria-label={rightMode === 'import' ? 'Khu vực nhập và kiểm tra' : 'Xem trước câu hỏi'}>
          {statusMessage && (
            <div className="bank-status-toast" role="status">
              <span><ArcadeIcon name="check" size={15} /> {statusMessage}</span>
              <button type="button" onClick={() => setStatusMessage(null)} aria-label="Đóng thông báo">
                <ArcadeIcon name="close" size={14} />
              </button>
            </div>
          )}
          {errorToast && (
            <div className="import-fatal-error" role="alert">
              <strong><ArcadeIcon name="close" size={15} /> {errorToast}</strong>
            </div>
          )}

          {rightMode === 'import' ? (
            <div className="bank-import-view">
              <div className="template-bar">
                <div>
                  <h3>1. Tải mẫu nhập câu hỏi (hỗ trợ tiêu đề Việt/Anh/Trung)</h3>
                  <p>Bắt buộc: câu hỏi, đáp án A–D, đáp án đúng (A–D, 1–4 hoặc nội dung đúng). Tùy chọn: giọng đọc, phiên âm, chủ đề, độ khó, giải thích.</p>
                </div>
                <div className="template-buttons">
                  <button
                    type="button"
                    className="template-btn template-xlsx"
                    disabled={downloading}
                    onClick={() => void safeDownload('quiz-clash-template.xlsx', async () => (await generateXlsxTemplateBytes()) as BlobPart, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
                  >
                    {downloading
                      ? <><ArcadeIcon name="loader" size={16} /> Đang tạo Excel...</>
                      : <><ArcadeIcon name="file-xlsx" size={16} /> Tải Excel (.xlsx)</>}
                  </button>
                  <button
                    type="button"
                    className="template-btn template-csv"
                    disabled={downloading}
                    onClick={() => void safeDownload('quiz-clash-template.csv', () => generateCsvTemplateString(), 'text/csv;charset=utf-8')}
                  >
                    <ArcadeIcon name="file-csv" size={16} /> Tải CSV (.csv)
                  </button>
                </div>
              </div>

              <div
                className={'upload-dropzone ' + (dragging ? 'dragging' : '')}
                role="button"
                tabIndex={0}
                aria-label="Kéo thả hoặc bấm chọn tệp"
                onClick={(e) => {
                  if (isNestedButtonTarget(e.target, e.currentTarget)) return
                  triggerFilePicker()
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    triggerFilePicker()
                  }
                }}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) void handleFile(file)
                }}
              >
                <div className="dropzone-info">
                  <span className="dropzone-icon" aria-hidden="true">
                    <ArcadeIcon name={parsing ? 'loader' : 'upload'} size={22} />
                  </span>
                  <div>
                    <strong>{parsing ? 'Đang đọc và kiểm tra bộ câu hỏi...' : fileName ? `Đã tải: ${fileName}` : 'Kéo tệp .xlsx / .csv / .json vào đây hoặc bấm để chọn'}</strong>
                    <p>Tự làm sạch dữ liệu và bỏ dòng trống; hỗ trợ đáp án 1/2/3/4 hoặc nội dung đáp án.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={(e) => {
                    e.stopPropagation()
                    triggerFilePicker()
                  }}
                >
                  {fileName ? 'Chọn lại tệp' : 'Chọn tệp'}
                </button>
              </div>

              <div
                className={'skill-helper-card ' + (skillCardExpanded ? 'expanded' : 'collapsed')}
                data-collapsed={!skillCardExpanded ? 'true' : undefined}
              >
                <div className="skill-helper-head">
                  <div className="skill-helper-title">
                    <span className="skill-helper-badge" aria-hidden="true">
                      <ArcadeIcon name="sparkle" size={16} />
                    </span>
                    <h3>Công cụ tạo câu hỏi từ tài liệu</h3>
                  </div>
                  <div className="skill-helper-head-right">
                    <a
                      className="skill-page-link"
                      href={SKILL_PAGE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >Xem hướng dẫn tải ›</a>
                    <button
                      type="button"
                      className="skill-toggle-btn"
                      aria-expanded={skillCardExpanded}
                      onClick={() => setSkillCardExpanded((open) => !open)}
                    >{skillCardExpanded ? 'Thu gọn ▲' : 'Mở rộng ▼'}</button>
                  </div>
                </div>

                {skillCardExpanded && (
                  <div className="skill-helper-body">
                    <p className="skill-helper-desc">
                      Sao chép hướng dẫn bên dưới và gửi cho <strong>WorkBuddy</strong> hoặc trợ lý tạo câu hỏi để cài đặt; cũng có thể tải gói <code>.zip</code> để dùng khi không có mạng.
                    </p>
                    <div
                      ref={skillPromptRef}
                      className="skill-prompt-preview"
                      role="textbox"
                      aria-readonly="true"
                      aria-label="Hướng dẫn cài công cụ tạo câu hỏi"
                      tabIndex={0}
                      title="Bấm để chọn toàn bộ hướng dẫn"
                      onClick={selectSkillPrompt}
                    >{SKILL_INSTALL_PROMPT}</div>
                    <div className="skill-helper-actions">
                      <button
                        type="button"
                        className={'primary-button skill-copy-btn ' + (skillPromptCopied ? 'copied' : '')}
                        onClick={() => void handleCopySkillPrompt()}
                      >
                        <ArcadeIcon name={skillPromptCopied ? 'check' : 'copy'} size={15} />
                        <span>{skillPromptCopied ? 'Đã sao chép, gửi cho trợ lý' : 'Sao chép hướng dẫn cài đặt'}</span>
                      </button>
                      <a
                        className="secondary-button skill-zip-btn"
                        href={SKILL_ZIP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        download="quiz-clash-bank-builder.zip"
                      >
                        <ArcadeIcon name="download" size={15} />
                        <span>Tải công cụ (.zip)</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {report && !report.ok && (
                <div className="import-fatal-error import-fatal-error-row" role="alert">
                  <div>
                    <strong><ArcadeIcon name="close" size={15} /> Kiểm tra tệp thất bại ({report.code})</strong>
                    <p>{report.message}</p>
                  </div>
                  <button
                    type="button"
                    className="secondary-button import-cancel-btn bank-cancel-btn"
                    onClick={handleCancelImport}
                  >Hủy / Xóa hết</button>
                </div>
              )}

              {report && report.ok && (
                <div className="import-preview-block">
                  <div className="preview-summary-bar">
                    <h3>
                      2. Xem trước và đánh dấu dòng lỗi
                      {report.sheetName && <small> (Trang tính: {report.sheetName})</small>}
                    </h3>
                    <div className="preview-badges">
                      <ArcadeBadge variant="emerald"><ArcadeIcon name="check" size={13} /> Hợp lệ {report.valid.length} câu</ArcadeBadge>
                      <ArcadeBadge variant={report.invalidRows > 0 ? 'crimson' : 'slate'}><ArcadeIcon name="close" size={13} /> Lỗi {report.invalidRows} dòng</ArcadeBadge>
                      {report.cleanedRows > 0 && <ArcadeBadge variant="gold">Tự làm sạch {report.cleanedRows} dòng</ArcadeBadge>}
                    </div>
                  </div>

                  {dupAnalysis?.hasAnyWarning && (
                    <div className="import-dup-banner" role="alert">
                      <div className="import-dup-head">
                        <ArcadeIcon name="warning" size={16} />
                        <strong>Có câu hỏi có thể bị trùng. Hãy kiểm tra trước khi nhập.</strong>
                      </div>
                      <ul className="import-dup-list">
                        {dupAnalysis.nameConflict && (
                          <li>
                            Bộ câu hỏi trùng tên: Đã có bộ “{dupAnalysis.nameConflict.bankName}” ({dupAnalysis.nameConflict.builtin ? 'Bộ có sẵn' : (dupAnalysis.nameConflict.category ?? UNCATEGORIZED_LABEL)} · {dupAnalysis.nameConflict.questionCount} câu). Bộ cũ sẽ không bị thay. Hãy đổi tên để dễ phân biệt.
                          </li>
                        )}
                        {dupAnalysis.highOverlaps.map((item) => (
                          <li key={item.bankId}>
                            Nội dung trùng nhiều: Bộ “{item.bankName}” có {item.matchedCount}/{item.totalCount} câu giống bộ này (trùng {item.percent}%).
                          </li>
                        ))}
                        {dupAnalysis.internalDuplicateCount > 0 && (
                          <li>
                            Trùng trong tệp: Có {dupAnalysis.internalDuplicateCount} câu bị lặp. Các câu này đã được đánh dấu “Trùng” trong phần xem trước.
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  {report.valid.length < 4 && (
                    <div className="import-min-warning" role="alert">
                      <ArcadeIcon name="warning" size={15} className="arcade-icon-inline" />Cần ít nhất 4 câu hợp lệ (hiện có {report.valid.length} câu), Không nhập được. Sửa dòng lỗi và tải lại.
                    </div>
                  )}

                  <div className="preview-table-wrap">
                    <table className="preview-table">
                      <thead>
                        <tr>
                          <th>Dòng</th>
                          <th>Trạng thái</th>
                          <th>Nội dung câu hỏi</th>
                          <th>Đáp án</th>
                          <th>Kết quả kiểm tra / lý do lỗi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          let validCursor = 0
                          return report.previewRows.slice(0, 120).map((row, idx) => {
                            const rowValidIndex = row.status === 'error' ? -1 : validCursor++
                            const isDup = rowValidIndex >= 0 && Boolean(
                              dupAnalysis?.matchedQuestionIndices.has(rowValidIndex) ||
                              dupAnalysis?.internalDuplicateIndices.has(rowValidIndex),
                            )
                            return (
                              <tr
                                key={`${row.source.line}-${idx}`}
                                data-status={row.status}
                                data-duplicate={isDup ? 'true' : undefined}
                              >
                                <td className="col-line">Câu {row.source.line} dòng</td>
                                <td className="col-status">
                                  <ArcadeBadge variant={row.status === 'error' ? 'crimson' : row.status === 'cleaned' ? 'gold' : 'emerald'}>
                                    <ArcadeIcon name={row.status === 'error' ? 'close' : 'check'} size={12} />
                                    {row.status === 'error' ? 'Dòng lỗi' : row.status === 'cleaned' ? 'Đã làm sạch' : 'Hợp lệ'}
                                  </ArcadeBadge>
                                  {isDup && <ArcadeBadge variant="gold">Trùng</ArcadeBadge>}
                                </td>
                                <td className="col-stem">{row.stem}</td>
                                <td className="col-ans">{row.answerDisplay}</td>
                                <td className="col-note">{row.note}</td>
                              </tr>
                            )
                          })
                        })()}
                      </tbody>
                    </table>
                    {report.previewRows.length > 120 && (
                      <p className="preview-truncated">Chỉ xem trước 120 dòng (tổng {report.previewRows.length} dòng). Khi nhập sẽ lưu đủ {report.valid.length} câu hợp lệ.</p>
                    )}
                  </div>

                  <div className="import-commit-bar">
                    <select
                      className="import-category-select"
                      aria-label="Danh mục"
                      value={importCategory}
                      onChange={(e) => {
                        setImportCategory(e.currentTarget.value)
                        setImportCategoryError(null)
                      }}
                    >
                      <option value="">{UNCATEGORIZED_LABEL}</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                      <option value={NEW_CATEGORY_SENTINEL}>+ Tạo danh mục</option>
                    </select>
                    {importCategory === NEW_CATEGORY_SENTINEL && (
                      <input
                        type="text"
                        className="import-new-category-input"
                        value={importNewCategoryName}
                        maxLength={MAX_CATEGORY_NAME_LENGTH}
                        placeholder="Tên danh mục mới, ví dụ: Tiếng Anh"
                        aria-label="Tên danh mục khi nhập"
                        onChange={(e) => {
                          setImportNewCategoryName(e.currentTarget.value)
                          setImportCategoryError(null)
                        }}
                      />
                    )}
                    <input
                      type="text"
                      className="import-name-input"
                      value={importName}
                      placeholder="Nhập tên bộ câu hỏi"
                      aria-label="Tên bộ câu hỏi tự tạo"
                      onChange={(e) => setImportName(e.currentTarget.value)}
                    />
                    <button
                      type="button"
                      className="secondary-button import-cancel-btn bank-cancel-btn"
                      onClick={handleCancelImport}
                    >Hủy</button>
                    <button
                      type="button"
                      className="primary-button import-confirm-btn"
                      disabled={!canSaveImport}
                      onClick={() => void handleCommitImport()}
                    >
                      <ArcadeIcon name="bolt" size={16} />
                      <span>
                        {report.invalidRows > 0
                          ? `Bỏ qua ${report.invalidRows} dòng lỗi và nhập ${report.valid.length} câu`
                          : `Xác nhận nhập ${report.valid.length} câu`}
                      </span>
                    </button>
                    {importCategoryError && (
                      <p className="import-category-error" role="alert">{importCategoryError}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bank-preview-view">
              <div className="preview-bank-header">
                <div className="preview-bank-title-wrap">
                  <h3>
                    {previewBank.name}
                    <ArcadeBadge variant={previewBank.builtin ? 'slate' : 'gold'}>
                      {previewBank.builtin ? 'Có sẵnChỉ xem' : 'Tự tạo'}
                    </ArcadeBadge>
                    <ArcadeBadge variant="cyan">
                      {previewDisabledCount > 0
                        ? `${previewActiveCount} đang bật / tổng ${previewBank.questions.length} câu`
                        : `${previewBank.questions.length} câu`}
                    </ArcadeBadge>
                    {previewDisabledCount > 0 && (
                      <ArcadeBadge variant="slate">Đã Tắt {previewDisabledCount}</ArcadeBadge>
                    )}
                  </h3>
                  {previewBank.description && <p>{previewBank.description}</p>}
                  {!previewBank.builtin && (
                    <div className="preview-cat-row">
                      <label className="preview-cat-picker">
                        <span>Danh mục: </span>
                        <select
                          aria-label="Danh mục của bộ câu hỏi hiện tại"
                          value={previewBank.category ?? ''}
                          onChange={(e) => void handleChangeBankCategory(previewBank.id, e.currentTarget.value)}
                        >
                          <option value="">{UNCATEGORIZED_LABEL}</option>
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}
                </div>
                <div className="preview-bank-ops">
                  {!previewBank.builtin && (
                    <button
                      type="button"
                      className="primary-button add-question-btn"
                      onClick={() => {
                        if (addingQuestion) {
                          closeAddQuestionForm()
                        } else {
                          closeQuestionEditor()
                          setAddingQuestion(true)
                          setAddDraft(EMPTY_QUESTION_DRAFT)
                          setAddTouched(false)
                        }
                      }}
                    >
                      <ArcadeIcon name="bolt" size={14} />
                      <span>+ Thêm câu hỏi</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={downloading}
                    onClick={() => void safeDownload(
                      `${previewBank.name}.csv`,
                      () => exportBankCsvString(previewBank),
                      'text/csv;charset=utf-8',
                      previewDisabledCount > 0
                        ? `Đã xuất ${previewActiveCount} câu đang bật ra CSV (bỏ qua ${previewDisabledCount} câu đã tắt)`
                        : undefined,
                    )}
                  ><ArcadeIcon name="file-csv" size={15} /> Xuất CSV</button>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={downloading}
                    onClick={() => void safeDownload(
                      `${previewBank.name}.json`,
                      () => exportBankJsonString(previewBank),
                      'application/json;charset=utf-8',
                      previewDisabledCount > 0
                        ? `Đã xuất ${previewActiveCount} câu đang bật ra JSON (bỏ qua ${previewDisabledCount} câu đã tắt)`
                        : undefined,
                    )}
                  ><ArcadeIcon name="download" size={15} /> Xuất JSON</button>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={downloading}
                    onClick={() => void safeDownload(
                      `${previewBank.name}.xlsx`,
                      async () => (await exportBankXlsxBytes(previewBank)) as BlobPart,
                      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                      previewDisabledCount > 0
                        ? `Đã xuất ${previewActiveCount} câu đang bật ra XLSX (bỏ qua ${previewDisabledCount} câu đã tắt)`
                        : undefined,
                    )}
                  >
                    {downloading
                      ? <><ArcadeIcon name="loader" size={15} /> Đang xuất...</>
                      : <><ArcadeIcon name="download" size={15} /> Xuất XLSX</>}
                  </button>
                </div>
              </div>

              <div className="preview-search-bar">
                <div className="preview-search-input-wrap">
                  <input
                    type="search"
                    placeholder="Tìm câu hỏi, lựa chọn, giải thích, chủ đề hoặc #số câu..."
                    aria-label="Tìm câu hỏi"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.currentTarget.value)
                      setCurrentPage(1)
                    }}
                  />
                  {searchQuery.length > 0 && (
                    <button
                      type="button"
                      className="preview-search-clear-btn"
                      aria-label="Xóa tìm kiếm"
                      onClick={() => {
                        setSearchQuery('')
                        setCurrentPage(1)
                      }}
                    >
                      <ArcadeIcon name="close" size={12} />
                    </button>
                  )}
                </div>
                {!previewBank.builtin && (
                  <div className="preview-filter-chips" role="group" aria-label="Lọc trạng thái câu hỏi">
                    <button
                      type="button"
                      className={'filter-chip-btn ' + (statusFilter === 'all' ? 'active' : '')}
                      aria-pressed={statusFilter === 'all'}
                      onClick={() => { setStatusFilter('all'); setCurrentPage(1) }}
                    >Tất cả ({previewBank.questions.length})</button>
                    <button
                      type="button"
                      className={'filter-chip-btn ' + (statusFilter === 'enabled' ? 'active' : '')}
                      aria-pressed={statusFilter === 'enabled'}
                      onClick={() => { setStatusFilter('enabled'); setCurrentPage(1) }}
                    >Đang bật ({previewActiveCount})</button>
                    <button
                      type="button"
                      className={'filter-chip-btn ' + (statusFilter === 'disabled' ? 'active' : '')}
                      aria-pressed={statusFilter === 'disabled'}
                      onClick={() => { setStatusFilter('disabled'); setCurrentPage(1) }}
                    >Đã Tắt ({previewDisabledCount})</button>
                  </div>
                )}
                <span className="preview-search-count">Tìm thấy {totalFiltered} câu · Câu {safePage}/{totalPages} trang</span>
              </div>

              <div className="preview-question-list">
                {addingQuestion && !previewBank.builtin && (() => {
                  const addValidation = validateQuestionDraft({
                    stem: addDraft.stem,
                    options: addDraft.options,
                    answer: addDraft.answer,
                    difficulty: addDraft.difficulty,
                    explanation: addDraft.explanation,
                    tag: addDraft.tag,
                    speechText: addDraft.speechText,
                    phonetic: addDraft.phonetic,
                  })
                  const handleAddKeyDown = (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
                    if (e.key === 'Escape') {
                      e.preventDefault()
                      e.stopPropagation()
                      closeAddQuestionForm()
                    }
                  }
                  return <div className="preview-q-card preview-q-card-editing q-add-card" data-adding="true" onKeyDown={handleAddKeyDown}>
                    <div className="q-edit-head">
                      <span className="preview-q-num">#{previewBank.questions.length + 1}</span>
                      <strong>Thêm câu hỏi thủ công</strong>
                      <ArcadeBadge variant="emerald">Thêm vào bộ hiện tại</ArcadeBadge>
                      <button
                        type="button"
                        className="q-edit-cancel-top bank-cancel-btn bank-cancel-btn--compact"
                        onClick={closeAddQuestionForm}
                      >Hủy</button>
                    </div>
                    <div className="q-edit-form">
                      <div className="q-edit-field">
                        <label htmlFor="q-add-stem">Câu hỏi (bắt buộc)</label>
                        <input
                          id="q-add-stem"
                          type="text"
                          value={addDraft.stem}
                          aria-label="Thêm câu hỏi"
                          placeholder="Nhập câu hỏi (không bắt đầu bằng =)"
                          onChange={(e) => {
                            const val = e.currentTarget.value
                            setAddDraft((prev) => ({ ...prev, stem: val }))
                            setAddTouched(true)
                          }}
                        />
                      </div>

                      <div className="q-edit-options-grid">
                        {CHOICE_CAPS.map((cap, optIdx) => {
                          const isCorrect = addDraft.answer === optIdx
                          return <div key={cap} className={'q-edit-opt-row ' + (isCorrect ? 'is-answer' : '')}>
                            <label className="q-edit-radio-label">
                              <input
                                type="radio"
                                name="q-add-answer"
                                aria-label={`Đặt làm Thêm Đáp án đúng ${cap}`}
                                checked={isCorrect}
                                onChange={() => {
                                  setAddDraft((prev) => ({ ...prev, answer: optIdx as Choice }))
                                  setAddTouched(true)
                                }}
                              />
                              <span className="q-edit-opt-cap">{cap}</span>
                            </label>
                            <input
                              type="text"
                              value={addDraft.options[optIdx]}
                              aria-label={`Thêm Lựa chọn ${cap}`}
                              placeholder={`Lựa chọn ${cap}`}
                              onChange={(e) => {
                                const val = e.currentTarget.value
                                setAddDraft((prev) => {
                                  const nextOpts: [string, string, string, string] = [
                                    prev.options[0],
                                    prev.options[1],
                                    prev.options[2],
                                    prev.options[3],
                                  ]
                                  nextOpts[optIdx] = val
                                  return { ...prev, options: nextOpts }
                                })
                                setAddTouched(true)
                              }}
                            />
                          </div>
                        })}
                      </div>

                      <div className="q-edit-optional-grid">
                        <div className="q-edit-field">
                          <label htmlFor="q-add-diff">Độ khó</label>
                          <select
                            id="q-add-diff"
                            aria-label="Thêm Độ khó"
                            value={addDraft.difficulty}
                            onChange={(e) => {
                              const val = e.currentTarget.value as Difficulty
                              setAddDraft((prev) => ({ ...prev, difficulty: val }))
                            }}
                          >
                            <option value="easy">Dễ</option>
                            <option value="normal">Trung bình</option>
                            <option value="hard">Khó</option>
                          </select>
                        </div>
                        <div className="q-edit-field">
                          <label htmlFor="q-add-tag">Chủ đề kiến thức (tùy chọn)</label>
                          <input
                            id="q-add-tag"
                            type="text"
                            value={addDraft.tag}
                            aria-label="Thêm Chủ đề"
                            placeholder="Ví dụ: Bảng nhân"
                            onChange={(e) => {
                              const val = e.currentTarget.value
                              setAddDraft((prev) => ({ ...prev, tag: val }))
                            }}
                          />
                        </div>
                        <div className="q-edit-field">
                          <label htmlFor="q-add-speech">Nội dung đọc (tùy chọn)</label>
                          <input
                            id="q-add-speech"
                            type="text"
                            value={addDraft.speechText}
                            aria-label="Thêm Nội dung đọc"
                            placeholder="Nội dung tiếng Anh cần đọc"
                            onChange={(e) => {
                              const val = e.currentTarget.value
                              setAddDraft((prev) => ({ ...prev, speechText: val }))
                            }}
                          />
                        </div>
                        <div className="q-edit-field">
                          <label htmlFor="q-add-phonetic">Phiên âm (tùy chọn)</label>
                          <input
                            id="q-add-phonetic"
                            type="text"
                            value={addDraft.phonetic}
                            aria-label="Thêm Phiên âm"
                            placeholder="Ví dụ: /əkˈseləreɪt/"
                            onChange={(e) => {
                              const val = e.currentTarget.value
                              setAddDraft((prev) => ({ ...prev, phonetic: val }))
                            }}
                          />
                        </div>
                        <div className="q-edit-field q-edit-field-wide">
                          <label htmlFor="q-add-exp">Giải thích (tùy chọn)</label>
                          <input
                            id="q-add-exp"
                            type="text"
                            value={addDraft.explanation}
                            aria-label="Thêm Giải thích"
                            placeholder="Giải thích ngắn hoặc mẹo ghi nhớ"
                            onChange={(e) => {
                              const val = e.currentTarget.value
                              setAddDraft((prev) => ({ ...prev, explanation: val }))
                            }}
                          />
                        </div>
                      </div>

                      {addTouched && !addValidation.ok && (
                        <div className="q-edit-errors" role="alert">
                          {addValidation.issues.map((issue, i) => (
                            <p key={`${issue.code}-${i}`}>
                              <ArcadeIcon name="warning" size={13} className="arcade-icon-inline" />
                              {issue.message}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="q-edit-footer">
                        <span className="q-edit-status-hint">
                          {!addValidation.ok
                            ? 'Nhập câu hỏi và 4 lựa chọn khác nhau'
                            : 'Hợp lệ, có thể lưu'}
                        </span>
                        <div className="q-edit-actions">
                          <button
                            type="button"
                            className="secondary-button bank-cancel-btn"
                            disabled={savingNewQuestion}
                            onClick={closeAddQuestionForm}
                          >Hủy</button>
                          <button
                            type="button"
                            className="secondary-button q-add-continue-btn"
                            disabled={!addValidation.ok || savingNewQuestion}
                            onClick={() => void handleSubmitAddQuestion(true)}
                          >Lưu và tiếp tục thêm</button>
                          <button
                            type="button"
                            className="primary-button q-add-submit-btn"
                            disabled={!addValidation.ok || savingNewQuestion}
                            onClick={() => void handleSubmitAddQuestion(false)}
                          >
                            <ArcadeIcon name="check" size={15} />
                            <span>{savingNewQuestion ? 'Đang lưu...' : 'Xác nhận thêm'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                })()}

                {pagedQuestions.length === 0 && !addingQuestion && (
                  <p className="bank-empty-hint">Không tìm thấy câu phù hợp. Đổi từ khóa hoặc bộ lọc.</p>
                )}

                {pagedQuestions.map(({ q, number }) => {
                  const isEditing = !previewBank.builtin && editingQuestionId === q.id && editDraft !== null
                  const readText = speechText(q)

                  if (isEditing && editDraft) {
                    const validation = validateQuestionDraft({
                      id: q.id,
                      stem: editDraft.stem,
                      options: editDraft.options,
                      answer: editDraft.answer,
                      difficulty: editDraft.difficulty,
                      explanation: editDraft.explanation,
                      tag: editDraft.tag,
                      speechText: editDraft.speechText,
                      phonetic: editDraft.phonetic,
                    }, q.id)
                    const diffItems = validation.ok ? buildQuestionDiff(q, validation.question) : []
                    const hasChanges = validation.ok ? diffItems.length > 0 : isDraftDirty(q, editDraft)
                    const canRequestSave = validation.ok && diffItems.length > 0

                    const handleEditorKeyDown = (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
                      if (e.key === 'Escape') {
                        e.preventDefault()
                        e.stopPropagation()
                        handleEscapeFromEditor()
                      }
                    }

                    return <div key={q.id} className="preview-q-card preview-q-card-editing" data-editing="true">
                      <div className="q-edit-head">
                        <span className="preview-q-num">#{number}</span>
                        <strong>Đang sửa câu hỏi</strong>
                        <ArcadeBadge variant="gold">Có thể sửa</ArcadeBadge>
                        {editStep === 'form' && (
                          <button
                            type="button"
                            className="q-edit-cancel-top bank-cancel-btn bank-cancel-btn--compact"
                            onClick={() => {
                              if (hasChanges) setEditStep('discard')
                              else closeQuestionEditor()
                            }}
                          >Hủy</button>
                        )}
                      </div>

                      {editStep === 'diff' && validation.ok ? (
                        <div className="q-diff-confirm" role="region" aria-label="Xác nhận nội dung sửa">
                          <div className="q-diff-head">
                            <ArcadeIcon name="warning" size={16} />
                            <strong>Xác nhận lưu {diffItems.length} thay đổi của câu #{number}?</strong>
                          </div>
                          <ul className="q-diff-list">
                            {diffItems.map((item) => (
                              <li key={item.key} className={'q-diff-item ' + (item.highlight === 'answer' ? 'q-diff-answer' : '')}>
                                <span className="q-diff-label">{item.label}</span>
                                <span className="q-diff-before">{item.before}</span>
                                <span className="q-diff-arrow" aria-hidden="true">→</span>
                                <span className="q-diff-after">{item.after}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="q-diff-actions">
                            <button
                              type="button"
                              className="secondary-button bank-cancel-btn"
                              disabled={savingQuestion}
                              onClick={() => setEditStep('form')}
                            >Quay lại chỉnh sửa</button>
                            <button
                              type="button"
                              className="primary-button"
                              disabled={savingQuestion}
                              onClick={() => void handleConfirmSaveQuestion(q, number, validation.question)}
                            >
                              <ArcadeIcon name="check" size={15} />
                              <span>{savingQuestion ? 'Đang lưu...' : 'Xác nhận lưu'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="q-edit-form" onKeyDown={handleEditorKeyDown}>
                          <div className="q-edit-field">
                            <label htmlFor={`q-edit-stem-${q.id}`}>Câu hỏi (bắt buộc)</label>
                            <input
                              id={`q-edit-stem-${q.id}`}
                              type="text"
                              value={editDraft.stem}
                              aria-label="SửaCâu hỏi"
                              onChange={(e) => {
                                const val = e.currentTarget.value
                                setEditDraft((prev) => prev ? { ...prev, stem: val } : prev)
                                if (editStep === 'discard') setEditStep('form')
                              }}
                            />
                          </div>

                          <div className="q-edit-options-grid">
                            {CHOICE_CAPS.map((cap, optIdx) => {
                              const isCorrect = editDraft.answer === optIdx
                              return <div key={cap} className={'q-edit-opt-row ' + (isCorrect ? 'is-answer' : '')}>
                                <label className="q-edit-radio-label">
                                  <input
                                    type="radio"
                                    name={`q-edit-answer-${q.id}`}
                                    aria-label={`Đặt làm Đáp án đúng ${cap}`}
                                    checked={isCorrect}
                                    onChange={() => {
                                      setEditDraft((prev) => prev ? { ...prev, answer: optIdx as Choice } : prev)
                                      if (editStep === 'discard') setEditStep('form')
                                    }}
                                  />
                                  <span className="q-edit-opt-cap">{cap}</span>
                                </label>
                                <input
                                  type="text"
                                  value={editDraft.options[optIdx]}
                                  aria-label={`SửaLựa chọn ${cap}`}
                                  placeholder={`Lựa chọn ${cap}`}
                                  onChange={(e) => {
                                    const val = e.currentTarget.value
                                    setEditDraft((prev) => {
                                      if (!prev) return prev
                                      const nextOpts: [string, string, string, string] = [
                                        prev.options[0],
                                        prev.options[1],
                                        prev.options[2],
                                        prev.options[3],
                                      ]
                                      nextOpts[optIdx] = val
                                      return { ...prev, options: nextOpts }
                                    })
                                    if (editStep === 'discard') setEditStep('form')
                                  }}
                                />
                              </div>
                            })}
                          </div>

                          <div className="q-edit-optional-grid">
                            <div className="q-edit-field">
                              <label htmlFor={`q-edit-diff-${q.id}`}>Độ khó</label>
                              <select
                                id={`q-edit-diff-${q.id}`}
                                aria-label="SửaĐộ khó"
                                value={editDraft.difficulty}
                                onChange={(e) => {
                                  const val = e.currentTarget.value as Difficulty
                                  setEditDraft((prev) => prev ? { ...prev, difficulty: val } : prev)
                                  if (editStep === 'discard') setEditStep('form')
                                }}
                              >
                                <option value="easy">Dễ</option>
                                <option value="normal">Trung bình</option>
                                <option value="hard">Khó</option>
                              </select>
                            </div>
                            <div className="q-edit-field">
                              <label htmlFor={`q-edit-tag-${q.id}`}>Chủ đề kiến thức (tùy chọn)</label>
                              <input
                                id={`q-edit-tag-${q.id}`}
                                type="text"
                                value={editDraft.tag}
                                aria-label="SửaChủ đề"
                                placeholder="Ví dụ: Bảng nhân"
                                onChange={(e) => {
                                  const val = e.currentTarget.value
                                  setEditDraft((prev) => prev ? { ...prev, tag: val } : prev)
                                  if (editStep === 'discard') setEditStep('form')
                                }}
                              />
                            </div>
                            <div className="q-edit-field">
                              <label htmlFor={`q-edit-speech-${q.id}`}>Nội dung đọc (tùy chọn)</label>
                              <input
                                id={`q-edit-speech-${q.id}`}
                                type="text"
                                value={editDraft.speechText}
                                aria-label="SửaNội dung đọc"
                                placeholder="Nội dung tiếng Anh cần đọc"
                                onChange={(e) => {
                                  const val = e.currentTarget.value
                                  setEditDraft((prev) => prev ? { ...prev, speechText: val } : prev)
                                  if (editStep === 'discard') setEditStep('form')
                                }}
                              />
                            </div>
                            <div className="q-edit-field">
                              <label htmlFor={`q-edit-phonetic-${q.id}`}>Phiên âm (tùy chọn)</label>
                              <input
                                id={`q-edit-phonetic-${q.id}`}
                                type="text"
                                value={editDraft.phonetic}
                                aria-label="SửaPhiên âm"
                                placeholder="Ví dụ: /əkˈseləreɪt/"
                                onChange={(e) => {
                                  const val = e.currentTarget.value
                                  setEditDraft((prev) => prev ? { ...prev, phonetic: val } : prev)
                                  if (editStep === 'discard') setEditStep('form')
                                }}
                              />
                            </div>
                            <div className="q-edit-field q-edit-field-wide">
                              <label htmlFor={`q-edit-exp-${q.id}`}>Giải thích (tùy chọn)</label>
                              <input
                                id={`q-edit-exp-${q.id}`}
                                type="text"
                                value={editDraft.explanation}
                                aria-label="SửaGiải thích"
                                placeholder="Giải thích ngắn hoặc mẹo ghi nhớ"
                                onChange={(e) => {
                                  const val = e.currentTarget.value
                                  setEditDraft((prev) => prev ? { ...prev, explanation: val } : prev)
                                  if (editStep === 'discard') setEditStep('form')
                                }}
                              />
                            </div>
                          </div>

                          {!validation.ok && (
                            <div className="q-edit-errors" role="alert">
                              {validation.issues.map((issue, i) => (
                                <p key={`${issue.code}-${i}`}>
                                  <ArcadeIcon name="warning" size={13} className="arcade-icon-inline" />
                                  {issue.message}
                                </p>
                              ))}
                            </div>
                          )}

                          {editStep === 'discard' && (
                            <div className="q-discard-confirm" role="alert">
                              <span>Có thay đổi chưa lưu. Bạn có muốn bỏ thay đổi không?</span>
                              <div className="q-discard-actions">
                                <button type="button" className="bank-cancel-btn bank-cancel-btn--compact" onClick={() => setEditStep('form')}>Tiếp tục sửa</button>
                                <button type="button" className="danger-btn" onClick={closeQuestionEditor}>Bỏ thay đổi</button>
                              </div>
                            </div>
                          )}

                          <div className="q-edit-footer">
                            <span className="q-edit-status-hint">
                              {!validation.ok
                                ? 'Sửa lỗi được đánh dấu rồi lưu'
                                : !hasChanges
                                  ? 'Chưa thay đổi'
                                  : `Phát hiện ${diffItems.length} thay đổi, bấm Lưu để kiểm tra`}
                            </span>
                            <div className="q-edit-actions">
                              <button
                                type="button"
                                className="secondary-button bank-cancel-btn"
                                onClick={() => {
                                  if (hasChanges) setEditStep('discard')
                                  else closeQuestionEditor()
                                }}
                              >Hủy</button>
                              <button
                                type="button"
                                className="primary-button"
                                disabled={!canRequestSave}
                                onClick={() => setEditStep('diff')}
                              >
                                <ArcadeIcon name="check" size={15} />
                                <span>Lưu thay đổi</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  }

                  const isDisabled = q.disabled === true
                  const disableBlocked = !isDisabled && previewActiveCount <= 4

                  return <div
                    key={q.id}
                    className={'preview-q-card ' + (isDisabled ? 'preview-q-card-disabled' : '')}
                    data-disabled={isDisabled ? 'true' : undefined}
                  >
                    <div className="preview-q-head">
                      <span className="preview-q-num">#{number}</span>
                      <strong>{q.stem}</strong>
                      {q.phonetic && <span className="wrong-phonetic">{q.phonetic}</span>}
                      {isDisabled && <ArcadeBadge variant="slate">Đã Tắt</ArcadeBadge>}
                      <div className="preview-q-tags">
                        {readText && (
                          <button type="button" className="en-button" disabled={!voice} onClick={() => onSpeak(readText)}>
                            <ArcadeIcon name="volume-on" size={14} /> Đọc
                          </button>
                        )}
                        {q.difficulty && <ArcadeBadge variant="slate">{DIFFICULTY_LABELS[q.difficulty]}</ArcadeBadge>}
                        {q.tag && <ArcadeBadge variant="slate">{q.tag}</ArcadeBadge>}
                        {!previewBank.builtin && (
                          <>
                            <button
                              type="button"
                              className="q-card-edit-btn"
                              aria-label={`SửaCâu ${number} câu`}
                              onClick={() => openQuestionEditor(q)}
                            >
                              <ArcadeIcon name="edit" size={13} /> Sửa
                            </button>
                            <button
                              type="button"
                              className={'q-card-toggle-btn ' + (isDisabled ? 'is-restore' : 'is-disable')}
                              aria-label={isDisabled ? `Bật lạiCâu ${number} câu` : `TắtCâu ${number} câu`}
                              disabled={disableBlocked}
                              title={disableBlocked ? 'Cần giữ ít nhất 4 câu đang bật' : (isDisabled ? 'Bật lại câu này' : 'Tắt câu này (bỏ qua khi đấu và xuất)')}
                              onClick={() => void handleToggleDisabled(q, number)}
                            >
                              <ArcadeIcon name={isDisabled ? 'check' : 'close'} size={13} />
                              <span>{isDisabled ? 'Bật lại' : 'Tắt'}</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="preview-q-options">
                      {q.options.map((opt, optIdx) => (
                        <span key={optIdx} className={optIdx === q.answer ? 'correct-opt' : ''}>
                          <b>{CHOICE_CAPS[optIdx]}</b> {opt}
                        </span>
                      ))}
                    </div>
                    {q.explanation && <p className="preview-q-exp"><ArcadeIcon name="bulb" size={14} className="arcade-icon-inline" />{q.explanation}</p>}
                  </div>
                })}
              </div>

              {totalFiltered > pageSize && (
                <div className="preview-pagination-bar" role="navigation" aria-label="Chuyển trang câu hỏi">
                  <div className="pagination-size-group" role="group" aria-label="Số câu mỗi trang">
                    {([20, 50] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        className={'pagination-size-btn ' + (pageSize === size ? 'active' : '')}
                        aria-pressed={pageSize === size}
                        onClick={() => {
                          setPageSize(size)
                          setCurrentPage(1)
                        }}
                      >{size} câu/trang</button>
                    ))}
                  </div>
                  <div className="pagination-nav-group">
                    <button
                      type="button"
                      className="secondary-button pagination-prev-btn"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >Trang trước</button>
                    <span className="pagination-indicator">Câu {safePage} / {totalPages} trang</span>
                    <button
                      type="button"
                      className="secondary-button pagination-next-btn"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    >Trang sau</button>
                  </div>
                  <div className="pagination-jump-group">
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      className="pagination-jump-input"
                      aria-label="Nhập số trang"
                      placeholder={`1-${totalPages}`}
                      value={pageJumpDraft}
                      onChange={(e) => setPageJumpDraft(e.currentTarget.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const target = Number.parseInt(pageJumpDraft, 10)
                          if (Number.isFinite(target) && target >= 1) {
                            setCurrentPage(Math.min(totalPages, Math.max(1, target)))
                            setPageJumpDraft('')
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-button pagination-jump-btn"
                      onClick={() => {
                        const target = Number.parseInt(pageJumpDraft, 10)
                        if (Number.isFinite(target) && target >= 1) {
                          setCurrentPage(Math.min(totalPages, Math.max(1, target)))
                          setPageJumpDraft('')
                        }
                      }}
                    >Đi đến</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  </div>
}
