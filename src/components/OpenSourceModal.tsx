// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { useEffect } from 'react'
import wechatQrUrl from '../assets/wechat-qr.jpg'
import {
  APP_AUTHOR,
  APP_AUTHOR_DISPLAY,
  APP_LICENSE_LABEL,
  OSS_OFFLINE_DOWNLOAD_URL,
  OSS_REPO_URL,
  OSS_SKILL_DIR_URL,
  OSS_SOURCE_ZIP_URL,
  WECHAT_OFFICIAL_ACCOUNT,
} from '../config/ossInfo'
import { ArcadeIcon } from './ui/ArcadeIcon'
import type { ArcadeIconName } from './ui/ArcadeIcon'

export interface OpenSourceModalProps {
  open: boolean
  onClose: () => void
}

const LICENSE_POINTS: ReadonlyArray<Readonly<{
  id: string
  tone: string
  icon: ArcadeIconName
  title: string
  body: string
}>> = [
  {
    id: 'allow',
    tone: 'allow',
    icon: 'check',
    title: 'Cho phép',
    body: 'Học tập cá nhân, gia đình và dạy học miễn phí tại trường',
  },
  {
    id: 'sharealike',
    tone: 'sharealike',
    icon: 'sparkle',
    title: 'Chia sẻ tương tự ShareAlike',
    body: 'Bản chỉnh sửa hoặc phân phối lại phải cùng giấy phép CC BY-NC-SA 4.0 và ghi công lhong',
  },
  {
    id: 'noncommercial',
    tone: 'noncommercial',
    icon: 'shield',
    title: 'Phi thương mại NonCommercial',
    body: 'Cấm bán, tích hợp vào sản phẩm hoặc khóa học thu phí và phát triển thương mại',
  },
]

const DOWNLOAD_LINKS: ReadonlyArray<Readonly<{
  id: string
  href: string
  icon: ArcadeIconName
  title: string
  desc: string
}>> = [
  {
    id: 'repo',
    href: OSS_REPO_URL,
    icon: 'code-repo',
    title: 'Kho mã nguồn GitHub',
    desc: 'Mã nguồn, báo lỗi và cập nhật',
  },
  {
    id: 'offline',
    href: OSS_OFFLINE_DOWNLOAD_URL,
    icon: 'download',
    title: '下载离线解压即用包（ZIP）',
    desc: '国内高速直链，免翻墙下载 · 解压双击 HTML，老电脑 / 触控电视断网即玩',
  },
  {
    id: 'source',
    href: OSS_SOURCE_ZIP_URL,
    icon: 'download',
    title: '下载本地源代码打包（ZIP）',
    desc: '国内高速直链，免翻墙下载 · 直接打包主分支源码',
  },
  {
    id: 'skill',
    href: OSS_SKILL_DIR_URL,
    icon: 'sparkle',
    title: 'Mã nguồn công cụ AI tạo câu hỏi',
    desc: 'Dùng AI tạo bộ câu hỏi theo mẫu nhập',
  },
]

export function OpenSourceModal({ open, onClose }: OpenSourceModalProps) {
  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const isFileProtocol = typeof window !== 'undefined' && window.location?.protocol === 'file:'

  return (
    <div className="oss-modal-layer" role="presentation" onClick={onClose}>
      <section
        className="oss-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oss-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="oss-modal-head">
          <div className="oss-modal-title-wrap">
            <h2 id="oss-modal-title" className="oss-modal-title">Mã nguồn và bản offline · Đấu Trí</h2>
            <div className="oss-modal-badges">
              <span className="oss-modal-badge">&copy; 2026 {APP_AUTHOR}</span>
              <span className="oss-modal-badge oss-modal-badge-license">{APP_LICENSE_LABEL}</span>
            </div>
          </div>
          <button
            type="button"
            className="oss-modal-close modal-close-pill"
            aria-label="ĐóngMã nguồn và bản offline弹窗"
            onClick={onClose}
            autoFocus
          >
            <ArcadeIcon name="close" size={16} />
            <span>Đóng</span>
          </button>
        </header>

        <div className="oss-license-points">
          {LICENSE_POINTS.map((point) => (
            <article key={point.id} className="oss-license-point" data-tone={point.tone}>
              <span className="oss-license-point-icon" aria-hidden="true">
                <ArcadeIcon name={point.icon} size={18} />
              </span>
              <div className="oss-license-point-text">
                <strong>{point.title}</strong>
                <p>{point.body}</p>
              </div>
            </article>
          ))}
        </div>

        <aside className="oss-author-strip" data-oss-author="true" aria-label="Bản quyền và tài khoản WeChat">
          <div className="oss-author-text">
            <div className="oss-author-badges">
              <span className="oss-author-badge oss-author-badge-gold">Phát triển độc lập</span>
              <span className="oss-author-badge">Copyright &copy; 2026 廖宏 (lhong)</span>
              <span className="oss-author-badge oss-author-badge-license">{APP_LICENSE_LABEL}</span>
            </div>
            <strong className="oss-author-title">
              Hệ thống do {APP_AUTHOR_DISPLAY} thiết kế và phát triển độc lập
            </strong>
            <p>
              《Đấu Trí · QUIZ CLASH》全部源码、交互设计与配套工具均由 <strong>{APP_AUTHOR_DISPLAY}</strong> 独立研发维护，保留全部版权；个人学习、家庭亲子与学校课堂免费教学可放心使用，禁止任何未经书面授权的商业使用。Bộ câu hỏi定制、版本更新、AI 教育工具交流或商业授权合作，欢迎微信扫码关注公众号 <strong>【{WECHAT_OFFICIAL_ACCOUNT}】</strong> 联系作者。
            </p>
          </div>
          <figure className="oss-author-qr">
            <span className="oss-author-qr-frame">
              <img
                src={wechatQrUrl}
                alt={`微信公众号：${WECHAT_OFFICIAL_ACCOUNT}`}
                width={104}
                height={104}
                decoding="async"
              />
            </span>
            <figcaption>
              <strong>公众号：{WECHAT_OFFICIAL_ACCOUNT}</strong>
              <span>Quét mã WeChat để nhận cập nhật và dịch vụ</span>
            </figcaption>
          </figure>
        </aside>

        <div className="oss-download-grid">
          {DOWNLOAD_LINKS.map((link) => (
            <a
              key={link.id}
              className="oss-download-card"
              data-kind={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="oss-download-icon" aria-hidden="true">
                <ArcadeIcon name={link.icon} size={20} />
              </span>
              <span className="oss-download-text">
                <strong>{link.title}</strong>
                <em>{link.desc}</em>
              </span>
              <span className="oss-download-arrow" aria-hidden="true">
                <ArcadeIcon name="external-link" size={14} />
              </span>
            </a>
          ))}
        </div>

        {isFileProtocol && (
          <p className="oss-offline-hint">
            Đang chạy offline. Khi có mạng, dùng liên kết phía trên để nhận bản mới và mã nguồn.
          </p>
        )}

        <footer className="oss-modal-foot">
          <span>&copy; 2026 {APP_AUTHOR} · {APP_LICENSE_LABEL} · Giữ nguyên ghi công và giấy phép</span>
        </footer>
      </section>
    </div>
  )
}
