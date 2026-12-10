// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { createBankParserWorker } from 'virtual:bank-parser-worker'
import { MAX_FILE_BYTES, detectFormat, parseBankBytes } from './bankParser'
import type { BankFormat, ImportReport } from './bankParser'
import { readFileAsArrayBuffer } from './readFileBytes'

const WORKER_TIMEOUT_MS = 12_000

export class BankParserClient {
  private worker: Worker | null = null
  private requestSeq = 0
  private activeResolve: ((report: ImportReport) => void) | null = null
  private timer: ReturnType<typeof setTimeout> | null = null

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null
    if (this.worker) return this.worker
    try {
      this.worker = createBankParserWorker()
      return this.worker
    } catch {
      return null
    }
  }

  private settlePendingAsAborted() {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
    if (this.activeResolve) {
      const resolve = this.activeResolve
      this.activeResolve = null
      resolve({ ok: false, code: 'ABORTED', message: 'Đã hủy lần phân tích tệp trước' })
    }
  }

  cancel() {
    this.requestSeq++
    this.settlePendingAsAborted()
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
  }

  async parseFile(file: File): Promise<ImportReport> {
    const format = detectFormat(file.name)
    if (!format) {
      return { ok: false, code: 'FORMAT', message: 'Định dạng tệp chưa được hỗ trợ. Hãy chọn tệp .xlsx, .csv hoặc .json.' }
    }
    if (file.size === 0) {
      return { ok: false, code: 'READ', message: 'Tệp đang trống. Hãy chọn tệp có câu hỏi.' }
    }
    if (file.size > MAX_FILE_BYTES) {
      return { ok: false, code: 'FILE_LIMIT', message: 'Tệp lớn hơn giới hạn 16 MiB.' }
    }
    let bytes: ArrayBuffer
    try {
      bytes = await readFileAsArrayBuffer(file)
    } catch {
      return { ok: false, code: 'READ', message: 'Không đọc được tệp. Hãy chọn lại tệp.' }
    }
    return this.parseBytes(format, bytes)
  }

  async parseBytes(format: BankFormat, bytes: ArrayBuffer): Promise<ImportReport> {
    // Settle any previous in-flight parse cleanly before starting a new request.
    this.settlePendingAsAborted()
    const requestId = ++this.requestSeq

    const worker = this.ensureWorker()
    if (!worker) {
      try {
        return await parseBankBytes(format, bytes)
      } catch {
        return { ok: false, code: 'READ', message: 'Không thể đọc nội dung tệp. Hãy kiểm tra tệp rồi thử lại.' }
      }
    }

    const backup = bytes.slice(0)

    return new Promise<ImportReport>((resolve) => {
      this.activeResolve = resolve
      const settle = (report: ImportReport) => {
        if (this.timer !== null) {
          clearTimeout(this.timer)
          this.timer = null
        }
        if (this.activeResolve === resolve) this.activeResolve = null
        if (requestId !== this.requestSeq) {
          resolve({ ok: false, code: 'ABORTED', message: 'Đã hủy lần phân tích tệp trước' })
          return
        }
        resolve(report)
      }

      this.timer = setTimeout(() => {
        if (requestId !== this.requestSeq) return
        this.worker?.terminate()
        this.worker = null
        settle({ ok: false, code: 'ABORTED', message: 'Đọc tệp quá lâu (hơn 12 giây). Hãy rút gọn bảng rồi thử lại.' })
      }, WORKER_TIMEOUT_MS)

      worker.onmessage = (event: MessageEvent<{ id: number; report: ImportReport }>) => {
        if (event.data.id !== requestId) return
        settle(event.data.report)
      }

      worker.onerror = () => {
        this.worker?.terminate()
        this.worker = null
        void parseBankBytes(format, backup).then(settle, () => settle({ ok: false, code: 'READ', message: 'Không thể đọc nội dung tệp. Hãy kiểm tra tệp rồi thử lại.' }))
      }

      try {
        worker.postMessage({ id: requestId, format, bytes }, [bytes])
      } catch {
        this.worker?.terminate()
        this.worker = null
        void parseBankBytes(format, backup).then(settle, () => settle({ ok: false, code: 'READ', message: 'Không thể đọc nội dung tệp. Hãy kiểm tra tệp rồi thử lại.' }))
      }
    })
  }

  dispose() {
    this.cancel()
  }
}
