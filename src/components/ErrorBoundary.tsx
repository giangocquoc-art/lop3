// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { ArcadeIcon } from './ui/ArcadeIcon'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : 'Ứng dụng gặp lỗi không mong muốn'
    return { hasError: true, message }
  }

  componentDidCatch(_error: unknown, _info: ErrorInfo) {
    // Error is rendered via fallback UI; keep console clean in production
  }

  private handleReset = () => {
    try {
      window.localStorage?.removeItem('quiz-clash:state:v1')
    } catch {
      // ignore storage errors
    }
    try {
      window.indexedDB?.deleteDatabase('quiz-clash')
    } catch {
      // ignore IDB errors
    }
    this.setState({ hasError: false, message: '' })
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return <main className="page-shell error-fallback-page" role="alert">
      <div className="error-fallback-card">
        <h1><ArcadeIcon name="warning" size={24} /> Trang gặp lỗi</h1>
        <p>Đã chặn lỗi để tránh màn hình trắng：{this.state.message || 'Lỗi trạng thái không xác định'}</p>
        <div className="error-fallback-actions">
          <button type="button" className="primary-button" onClick={this.handleReset}>
            Đặt lại thiết lập và về trang chủ
          </button>
        </div>
      </div>
    </main>
  }
}
