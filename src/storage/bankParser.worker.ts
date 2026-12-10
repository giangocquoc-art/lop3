// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { parseBankBytes } from './bankParser'
import type { BankFormat, ImportReport } from './bankParser'

interface WorkerRequest {
  id: number
  format: BankFormat
  bytes: ArrayBuffer
}

interface WorkerResponse {
  id: number
  report: ImportReport
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, format, bytes } = event.data
  let report: ImportReport
  try {
    report = await parseBankBytes(format, bytes)
  } catch {
    report = { ok: false, code: 'READ', message: 'Không thể đọc nội dung tệp. Hãy kiểm tra tệp rồi thử lại.' }
  }
  const response: WorkerResponse = { id, report }
  self.postMessage(response)
}
