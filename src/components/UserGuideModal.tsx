// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import wechatQrUrl from '../assets/wechat-qr.jpg'
import {
  APP_AUTHOR,
  APP_AUTHOR_DISPLAY,
  APP_LICENSE_LABEL,
  OSS_DOWNLOAD_CENTER_URL,
  OSS_OFFLINE_DOWNLOAD_URL,
  OSS_ONLINE_URL,
  OSS_REPO_URL,
  OSS_SKILL_DIR_URL,
  OSS_SOURCE_ZIP_URL,
  WECHAT_OFFICIAL_ACCOUNT,
} from '../config/ossInfo'
import { SKILL_INSTALL_DOC_URL, SKILL_INSTALL_PROMPT, SKILL_PAGE_URL } from '../config/skillInfo'
import { AI_CHARACTER_PROFILES, AI_PRESETS } from '../config/tuning'
import { BUILTIN_BANK_COUNT, BUILTIN_QUESTION_TOTAL } from '../data/builtinBankMeta'
import { CHARACTERS } from '../data/characters'
import type { AiDifficulty } from '../config/tuning'
import type { CharacterId } from '../engine/battleTypes'
import { ArcadeIcon } from './ui/ArcadeIcon'
import type { ArcadeIconName } from './ui/ArcadeIcon'

export interface UserGuideModalProps {
  open: boolean
  onClose: () => void
}

interface GuideSectionDef {
  readonly id: string
  readonly num: string
  readonly navLabel: string
  readonly icon: ArcadeIconName
  readonly title: string
  readonly desc: string
}

const GUIDE_SECTIONS: readonly GuideSectionDef[] = [
  {
    id: 'quickstart',
    num: '01',
    navLabel: 'Bắt đầu (online / offline)',
    icon: 'bolt',
    title: '01. Bắt đầu chơi trong 3 bước',
    desc: 'Không cần tài khoản hay ứng dụng. Chơi trên lớp hoặc tại nhà, online hoặc offline.',
  },
  {
    id: 'home',
    num: '02',
    navLabel: 'Trang chủ và thanh công cụ',
    icon: 'home',
    title: '02. Trang chủ và các nút điều khiển',
    desc: 'Trang chủ có 6 nhân vật, thanh công cụ, ba chế độ chính và hướng dẫn.',
  },
  {
    id: 'lobby',
    num: '03',
    navLabel: 'Phòng chuẩn bị: nhân vật và luật',
    icon: 'shield',
    title: '03. Chọn nhân vật, câu hỏi và luật đấu',
    desc: 'Vào phòng PVP hoặc PVE để chọn nhân vật. Bấm Về trang chủ để quay lại.',
  },
  {
    id: 'battle',
    num: '04',
    navLabel: 'Luật đấu và điều khiển',
    icon: 'pvp-swords',
    title: '04. Luật đấu, thao tác và ôn câu sai',
    desc: 'Câu hỏi xáo ngẫu nhiên. Đúng thì ra đòn, sai thì tạm khóa. Đủ năng lượng để tung chiêu. Hỗ trợ bàn phím và cảm ứng.',
  },
  {
    id: 'pve-ai',
    num: '05',
    navLabel: 'Hướng dẫn đấu với AI',
    icon: 'pve-bot',
    title: '05. Cơ chế đấu với AI',
    desc: 'AI có tốc độ suy nghĩ và độ khó khác nhau, không đọc phím của người chơi trước khi trả lời.',
  },
  {
    id: 'banks',
    num: '06',
    navLabel: 'Quản lý, sửa và sao lưu câu hỏi',
    icon: 'bank-books',
    title: '06. Nhập, sửa và sao lưu bộ câu hỏi',
    desc: `Có sẵn ${BUILTIN_BANK_COUNT} bộ đề với ${BUILTIN_QUESTION_TOTAL} lượt câu hỏi. Nhập thêm đề riêng, sắp xếp theo danh mục và sao lưu giữa các thiết bị.`,
  },
  {
    id: 'ai-skill',
    num: '07',
    navLabel: 'Hướng dẫn công cụ AI tạo câu hỏi',
    icon: 'sparkle',
    title: '07. Công cụ AI tạo bộ câu hỏi',
    desc: 'Dùng trợ lý AI để tạo câu hỏi từ giáo án, tài liệu hoặc danh sách từ vựng; luôn kiểm tra nội dung và đáp án trước khi nhập.',
  },
  {
    id: 'faq',
    num: '08',
    navLabel: 'Câu hỏi thường gặp và giấy phép',
    icon: 'bulb',
    title: '08. FAQ, liên kết chính thức và giấy phép',
    desc: 'Giải đáp các vấn đề thường gặp trên màn hình lớp học, hướng dẫn tải bản gốc và giấy phép CC BY-NC-SA 4.0.',
  },
]

const GUIDE_FIGHTER_IDS: readonly CharacterId[] = [
  'astra',
  'gale',
  'ignis',
  'aegis',
  'zero-x',
  'spark',
]

const RULE_ROWS: ReadonlyArray<readonly [string, string, string, string]> = [
  ['Thể thức', 'BO1 (một trận) / BO3 (thắng 2 trên 3 trận)', 'BO1', 'BO1 cho giờ học nhanh; BO3 khi có nhiều thời gian'],
  ['Máu ban đầu', '600 / 800 / 1000 / 1500 HP', '1000 HP', 'Chọn 600 để chơi nhanh; 1500 để luyện nhiều câu'],
  ['Thời lượng mỗi trận', '60s / 90s / 120s / Không giới hạn', '90s', 'Thi đấu trên lớp: 60–90 giây; luyện tập: không giới hạn'],
  ['Thời gian mỗi câu', 'Tắt / 15s / 20s', 'Tắt', 'Nếu bật, hết thời gian sẽ bỏ qua câu và ngắt combo'],
  ['Hồi máu khi đối phương sai', 'Tắt (0) / +50 / +65 / +80 / +100 HP', '+65 HP', 'Khuyến khích học sinh suy nghĩ kỹ trước khi chọn'],
  ['Độ khó AI (chỉ PVE)', 'Tân thủ / Nâng cao / Cao thủ', 'Nâng cao', 'Chọn một trong ba mức tại thẻ AI bên phải'],
]

const DIFFICULTY_ROWS: ReadonlyArray<readonly [AiDifficulty, string, string, string]> = [
  [
    'easy',
    'Luyện tập nhẹ nhàng, thích hợp với học sinh nhỏ tuổi hoặc bộ đề mới',
    'Khoảng 4.5–6.5 giây',
    'Cảnh báo trước 1.4–2.2 giây để người chơi kịp phản ứng; AI giảm nhịp nhẹ khi đúng liên tiếp',
  ],
  [
    'normal',
    'Mức mặc định, linh hoạt theo tốc độ của người chơi',
    'Khoảng 2.6–4.2 giây',
    'Cảnh báo 0.75–1.3 giây; AI có thể chờ phá khiên trước khi tung chiêu (tối đa 1.8 giây)',
  ],
  [
    'hard',
    'Thử thách tốc độ cao dành cho người chơi đã thành thạo',
    'Khoảng 1.8–2.8 giây',
    'Có thể chờ phá khiên (tối đa 3.2 giây); luôn có cảnh báo ít nhất 450 ms trước tuyệt chiêu',
  ],
]

const CSV_SAMPLE = `Câu hỏi,Đáp án A,Đáp án B,Đáp án C,Đáp án D,Đáp án đúng,Độ khó,Chủ đề,Giải thích,Nội dung đọc,Phiên âm
"7 × 8 = ?","56","54","48","64",A,easy,Bảng nhân,"7 nhân 8 bằng 56.",,
"24 : 6 = ?","3","4","5","6",B,easy,Bảng chia,"24 chia 6 bằng 4.",,
"What is 7 + 5?","11","12","13","15",B,easy,English · Addition,"7 cộng 5 bằng 12.","What is seven plus five?",
"Triangle nghĩa là gì?","Hình vuông","Hình tròn","Hình tam giác","Hình chữ nhật",C,easy,English · Shapes,"Triangle là hình tam giác.","Triangle",`

const XLSX_SAMPLE = 'Câu hỏi\tĐáp án A\tĐáp án B\tĐáp án C\tĐáp án D\tĐáp án đúng\tĐộ khó\tChủ đề\tGiải thích\tNội dung đọc\tPhiên âm'

const JSON_SAMPLE = `{
  "name": "Toán 3 - Bài luyện tập",
  "questions": [
    {
      "stem": "7 × 8 = ?",
      "options": ["54", "48", "56", "64"],
      "answer": "C",
      "difficulty": "easy",
      "tag": "Bảng nhân",
      "explanation": "7 nhân 8 bằng 56."
    },
    {"stem":"24 : 6 = ?","options":["3","4","5","6"],"answer":"B","difficulty":"easy","tag":"Bảng chia"},
    {"stem":"What is 7 + 5?","options":["11","12","13","15"],"answer":"B","difficulty":"easy","tag":"English · Addition","speechText":"What is seven plus five?"},
    {"stem":"Triangle nghĩa là gì?","options":["Hình vuông","Hình tròn","Hình tam giác","Hình chữ nhật"],"answer":"C","difficulty":"easy","tag":"English · Shapes","speechText":"Triangle"}
  ]
}`

export const GUIDE_TEMPLATE_TABS = [
  { id: 'csv', label: 'Mẫu CSV (khuyên dùng)', sample: CSV_SAMPLE, copyLabel: 'Sao chép ví dụ' },
  { id: 'xlsx', label: 'Mẫu Excel (.xlsx)', sample: XLSX_SAMPLE, copyLabel: 'Sao chép tên cột' },
  { id: 'json', label: 'Định dạng JSON', sample: JSON_SAMPLE, copyLabel: 'Sao chép ví dụ' },
] as const

export type GuideTemplateTabId = (typeof GUIDE_TEMPLATE_TABS)[number]['id']

/**
 * Copies text through the async Clipboard API and falls back to the legacy
 * `execCommand('copy')` path for `file://` offline builds and older WebViews.
 */
export async function copyGuideText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the textarea fallback below.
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

function aiStyleLabel(id: CharacterId): string {
  const profile = AI_CHARACTER_PROFILES[id]
  if (profile.ultFactor < 0.93) return 'Tung chiêu quyết đoán'
  if (profile.speedFactor < 1) return 'Combo nhanh'
  if (profile.accuracyDelta > 0) return 'Bình tĩnh và chính xác'
  return 'Chiến thuật cân bằng'
}

function difficultyTitle(difficulty: AiDifficulty): string {
  return AI_PRESETS[difficulty].label
}

function difficultyAccuracy(difficulty: AiDifficulty): string {
  return `~${Math.round(AI_PRESETS[difficulty].accuracy * 100)}%`
}

export function UserGuideModal({ open, onClose }: UserGuideModalProps) {
  // v1.14.1: the guide opens scrolled to the top so the copyright / WeChat
  // spotlight card is the very first thing visitors see.
  const [activeSection, setActiveSection] = useState<string>('author')
  const [templateTab, setTemplateTab] = useState<GuideTemplateTabId>('csv')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [])

  if (!open) return null

  const handleJump = (id: string) => {
    setActiveSection(id)
    const container = bodyRef.current
    const target = sectionRefs.current[id]
    if (!container || !target) return
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: Math.max(0, target.offsetTop - 8), behavior: 'smooth' })
    } else {
      container.scrollTop = Math.max(0, target.offsetTop - 8)
    }
  }

  const handleJumpSpotlight = () => {
    setActiveSection('author')
    const container = bodyRef.current
    if (!container) return
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      container.scrollTop = 0
    }
  }

  const handleBodyScroll = () => {
    const container = bodyRef.current
    if (!container) return
    // The spotlight sits above the hero; treat the first ~120px as "00 版权与公众号".
    if (container.scrollTop < 120) {
      setActiveSection('author')
      return
    }
    const threshold = container.scrollTop + 96
    let current = GUIDE_SECTIONS[0]!.id
    for (const section of GUIDE_SECTIONS) {
      const element = sectionRefs.current[section.id]
      if (element && element.offsetTop <= threshold) current = section.id
    }
    setActiveSection(current)
  }

  const handleCopy = async (key: string, text: string) => {
    const ok = await copyGuideText(text)
    if (!ok) return
    setCopiedKey(key)
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null
      setCopiedKey(null)
    }, 1600)
  }

  const activeTab = GUIDE_TEMPLATE_TABS.find((tab) => tab.id === templateTab) ?? GUIDE_TEMPLATE_TABS[0]

  return (
    <div className="guide-modal-layer" role="presentation" onClick={onClose}>
      <section
        className="guide-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="guide-modal-head">
          <button
            type="button"
            className="guide-back-btn"
            aria-label="Về trang trước"
            onClick={onClose}
            autoFocus
          >
            <ArcadeIcon name="arrow-left" size={18} />
            <span>Quay lại</span>
          </button>
          <div className="guide-modal-title-wrap">
            <span className="guide-modal-eyebrow">
              <ArcadeIcon name="book-open" size={15} />
              <span>Hướng dẫn đầy đủ · Bản trực tuyến &amp; ngoại tuyến</span>
            </span>
            <h2 id="guide-modal-title" className="guide-modal-title">
              Đấu Trí · QUIZ CLASH — Hướng dẫn (v{__APP_VERSION__})
            </h2>
          </div>
          <button
            type="button"
            className="guide-close-btn modal-close-pill"
            aria-label="ĐóngHướng dẫn"
            onClick={onClose}
          >
            <ArcadeIcon name="close" size={16} />
            <span>Đóng</span>
          </button>
        </header>

        <div className="guide-modal-body">
          <aside className="guide-toc" aria-label="Mục lục hướng dẫn">
            <div className="guide-toc-brand">
              <span className="guide-toc-mark" aria-hidden="true">
                <ArcadeIcon name="book-open" size={22} />
              </span>
              <div>
                <strong>Hướng dẫn</strong>
                <span>QUIZ CLASH · v{__APP_VERSION__}</span>
              </div>
            </div>

            <p className="guide-toc-title">Mục lục</p>
            <ul className="guide-toc-list">
              <li>
                <button
                  type="button"
                  className="guide-toc-link"
                  data-guide-spotlight="true"
                  data-active={activeSection === 'author' ? 'true' : 'false'}
                  aria-current={activeSection === 'author' ? 'true' : undefined}
                  onClick={handleJumpSpotlight}
                >
                  <span className="guide-toc-num">00</span>
                  <span>Bản quyền và liên hệ tác giả</span>
                </button>
              </li>
              {GUIDE_SECTIONS.map((section) => (
                <li key={section.id}>
                  <button
                    type="button"
                    className="guide-toc-link"
                    data-guide-target={section.id}
                    data-active={activeSection === section.id ? 'true' : 'false'}
                    aria-current={activeSection === section.id ? 'true' : undefined}
                    onClick={() => handleJump(section.id)}
                  >
                    <span className="guide-toc-num">{section.num}</span>
                    <span>{section.navLabel}</span>
                  </button>
                </li>
              ))}
            </ul>

            <div className="guide-toc-links">
              <a className="guide-toc-link-btn guide-toc-link-red" href={OSS_ONLINE_URL} target="_blank" rel="noopener noreferrer">
                Mở bản trực tuyến gốc
                <ArcadeIcon name="external-link" size={13} />
              </a>
              <a className="guide-toc-link-btn" href={OSS_DOWNLOAD_CENTER_URL} target="_blank" rel="noopener noreferrer">
                Trang tải bản gốc
                <ArcadeIcon name="external-link" size={13} />
              </a>
              <a className="guide-toc-link-btn" href={OSS_REPO_URL} target="_blank" rel="noopener noreferrer">
                Kho mã nguồn GitHub gốc
                <ArcadeIcon name="external-link" size={13} />
              </a>
            </div>
          </aside>

          <div className="guide-body" ref={bodyRef} onScroll={handleBodyScroll}>
            <aside className="guide-author-spotlight" data-guide-author="true" aria-label="Bản quyền và tài khoản WeChat">
              <div className="guide-author-main">
                <div className="guide-author-badges">
                  <span className="guide-author-badge guide-author-badge-gold">Tác giả phát triển bản gốc</span>
                  <span className="guide-author-badge">Copyright &copy; 2026 廖宏 (lhong)</span>
                  <span className="guide-author-badge guide-author-badge-license">{APP_LICENSE_LABEL}</span>
                </div>
                <h2 className="guide-author-title">
                  Bản gốc được <strong>{APP_AUTHOR_DISPLAY}</strong> thiết kế và phát triển.
                </h2>
                <p className="guide-author-desc">
                  Mã nguồn, giao diện và công cụ QUIZ CLASH gốc do <strong>{APP_AUTHOR_DISPLAY}</strong> phát triển, bảo lưu bản quyền theo giấy phép <strong>{APP_LICENSE_LABEL}</strong>. <strong>Được sử dụng miễn phí cho học tập cá nhân, gia đình và giảng dạy trên lớp.</strong> Bản phái sinh phải chia sẻ theo cùng giấy phép, ghi công tác giả; không được sử dụng thương mại khi chưa có sự cho phép.
                </p>
                <p className="guide-author-desc">
                  Để trao đổi về bộ đề, bản cập nhật, công cụ AI giáo dục hoặc quyền sử dụng thương mại, quét mã WeChat và liên hệ tác giả qua <strong>【{WECHAT_OFFICIAL_ACCOUNT}】</strong>.
                </p>
              </div>
              <figure className="guide-author-qr">
                <span className="guide-author-qr-frame">
                  <img
                    src={wechatQrUrl}
                    alt={`Tài khoản WeChat: ${WECHAT_OFFICIAL_ACCOUNT}`}
                    width={136}
                    height={136}
                    decoding="async"
                  />
                </span>
                <figcaption>
                  <strong>WeChat: {WECHAT_OFFICIAL_ACCOUNT}</strong>
                  <span>Quét mã WeChat để theo dõi cập nhật và liên hệ</span>
                </figcaption>
              </figure>
            </aside>

            <header className="guide-hero">
              <span className="guide-hero-eyebrow">
                <ArcadeIcon name="bolt" size={14} />
                <span>Hướng dẫn đầy đủ · v{__APP_VERSION__} · Trực tuyến &amp; ngoại tuyến</span>
              </span>
              <h1>
                Đấu Trí <span>· QUIZ CLASH</span> — Hướng dẫn
              </h1>
              <p className="guide-hero-desc">
                Game <strong>chạy trên trình duyệt, không cần máy chủ riêng</strong>, phù hợp với học sinh lớp 3, chơi trên màn hình lớp học hoặc tại nhà. Hai bên chọn bộ đề riêng, cân bằng sát thương, chọn một trong 6 nhân vật, đấu với AI và nhập đề từ Excel / CSV / JSON.
              </p>
              <div className="guide-hero-pills">
                <span className="guide-pill">Bản gốc: <strong>zhiren.17m.top</strong></span>
                <span className="guide-pill">Tương thích: <strong>Chrome 80+ / Safari 14+</strong></span>
                <span className="guide-pill">Giấy phép: <strong>{APP_LICENSE_LABEL} (miễn phí cho lớp học)</strong></span>
              </div>
            </header>

            {/* 01 Quick start */}
            <section
              className="guide-section"
              id="quickstart"
              data-guide-section="quickstart"
              ref={(element) => { sectionRefs.current.quickstart = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[0]!} />
              <div className="guide-grid-2">
                <article className="guide-card guide-card-red">
                  <h4>Cách 1: Mở trực tuyến <span className="guide-tag guide-tag-red">Đơn giản nhất</span></h4>
                  <p>
                    Dùng trình duyệt trên máy tính, máy tính bảng hoặc màn hình cảm ứng để mở trò chơi tại {' '}
                    <a href={OSS_ONLINE_URL} target="_blank" rel="noopener noreferrer"><strong>lop3.psharehub.com</strong></a>{' '}
                    và bắt đầu chơi. Bộ đề tự tạo lưu trên trình duyệt, không tải lên đám mây.
                  </p>
                </article>
                <article className="guide-card guide-card-gold">
                  <h4>Cách 2: Tải bản gốc ngoại tuyến <span className="guide-tag guide-tag-gold">Khi lớp học không có mạng</span></h4>
                  <p>
                    Truy cập trang tải bản gốc {' '}
                    <a href={OSS_DOWNLOAD_CENTER_URL} target="_blank" rel="noopener noreferrer"><strong>zhiren.17m.top/downloads/</strong></a>{' '}
                    Tải <code>quiz-clash-offline-latest.zip</code>, giải nén và mở tệp <strong><code>智刃对决-直接双击打开.html</code></strong>. Bản HTML gốc chạy ngoại tuyến, tương thích Chrome 80+.
                  </p>
                  <p className="guide-muted">
                    Trong gói tải có tệp hướng dẫn <strong><code>Hướng dẫn.html</code></strong>; cũng có thể mở hướng dẫn ngay trên trang chủ.
                  </p>
                </article>
              </div>

              <div className="guide-steps">
                <article className="guide-step">
                  <span className="guide-step-num">STEP 1</span>
                  <strong>Chọn chế độ chơi</strong>
                  <p>Chọn <strong>Hai bạn đối kháng</strong> để chơi cùng bạn hoặc <strong>Luyện tập với AI</strong> ở một trong ba mức độ.</p>
                </article>
                <article className="guide-step">
                  <span className="guide-step-num">STEP 2</span>
                  <strong>Chọn nhân vật, bộ đề và hệ số sát thương</strong>
                  <p>Hai bên chọn bộ đề độc lập, có thể điều chỉnh sát thương từ 0.5x–2.0x để cân bằng và chỉnh luật chơi theo nhu cầu.</p>
                </article>
                <article className="guide-step">
                  <span className="guide-step-num">STEP 3</span>
                  <strong>Trả lời đúng để tích năng lượng và tung chiêu</strong>
                  <p>Dùng bàn phím hoặc màn hình cảm ứng. Trả lời đúng để tấn công và tích năng lượng; đủ 4 ô có thể tung tuyệt chiêu. Sau trận, xem lại các câu sai.</p>
                </article>
              </div>

              <div className="guide-callout guide-callout-tip">
                <strong>Mẹo khi chơi trên màn hình lớp học:</strong> Bấm <code>F11</code> hoặc nút <strong>Toàn màn hình F11</strong>. Nếu máy cũ, chuyển từ <strong>Chất lượng chuẩn</strong> sang <strong>Tiết kiệm hiệu năng</strong> để giảm tải đồ họa.
              </div>
            </section>

            {/* 02 Home */}
            <section
              className="guide-section"
              id="home"
              data-guide-section="home"
              ref={(element) => { sectionRefs.current.home = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[1]!} />
              <div className="guide-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Khu vực / nút</th>
                      <th>Chức năng</th>
                      <th>Mẹo sử dụng</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Hướng dẫn</strong> (thanh trên / dưới)</td>
                      <td>Mở cẩm nang 8 mục, dùng được cả trực tuyến và ngoại tuyến <code>file://</code></td>
                      <td>Bấm <code>Esc</code>, vùng nền hoặc nút Quay lại / Đóng để thoát.</td>
                    </tr>
                    <tr>
                      <td><strong>Mã nguồn &amp; bản ngoại tuyến</strong> (thanh trên)</td>
                      <td>Xem giấy phép, gói tải bản gốc, GitHub và công cụ AI tạo câu hỏi.</td>
                      <td>Khi mở ngoại tuyến, sẽ có thông báo chế độ ngoại tuyến.</td>
                    </tr>
                    <tr>
                      <td><strong>Chất lượng chuẩn / Tiết kiệm hiệu năng</strong></td>
                      <td>Đổi mức hiệu ứng đồ họa; cài đặt tự lưu trên trình duyệt.</td>
                      <td>Với máy tính bảng yếu hoặc màn hình lớp học cũ, chọn <strong>Tiết kiệm hiệu năng</strong>.</td>
                    </tr>
                    <tr>
                      <td><strong>Bật / tắt âm thanh</strong></td>
                      <td>Điều khiển nhạc nền, hiệu ứng, giọng thông báo và đọc tiếng Anh.</td>
                      <td>Bấm một nút trên trang để trình duyệt cho phép phát âm thanh.</td>
                    </tr>
                    <tr>
                      <td><strong>Toàn màn hình F11</strong></td>
                      <td>Vào / thoát chế độ toàn màn hình.</td>
                      <td>Nên bật trên màn hình lớp học để tránh chạm nhầm thanh địa chỉ.</td>
                    </tr>
                    <tr>
                      <td><strong>Sân khấu 6 nhân vật</strong></td>
                      <td>Di chuột để xem tư thế tấn công; bấm nhân vật để xem tuyệt chiêu và âm thanh.</td>
                      <td>Trên màn hình cảm ứng, nhân vật tự trở về tư thế ban đầu.</td>
                    </tr>
                    <tr>
                      <td><strong>Ba chế độ chính</strong></td>
                      <td><strong>Hai bạn đối kháng</strong> (PVP), <strong>Luyện tập với AI</strong> (PVE), <strong>Quản lý câu hỏi</strong></td>
                      <td>Quản lý câu hỏi hiển thị số bộ đề và tổng số câu hiện có.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="guide-muted">
                Sân khấu 6 nhân vật và ba thẻ chế độ là các khu vực chính. Hướng dẫn nằm ở thanh trên và liên kết nhanh ở thanh dưới.
              </p>
            </section>

            {/* 03 Lobby */}
            <section
              className="guide-section"
              id="lobby"
              data-guide-section="lobby"
              ref={(element) => { sectionRefs.current.lobby = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[2]!} />
              <h3>6 nhân vật và phong cách AI</h3>
              <div className="guide-fighter-grid">
                {GUIDE_FIGHTER_IDS.map((id) => {
                  const fighter = CHARACTERS[id]
                  return (
                    <article
                      key={id}
                      className="guide-fighter"
                      data-guide-fighter={id}
                      style={{ '--guide-fc': fighter.color } as CSSProperties}
                    >
                      <div className="guide-fighter-head">
                        <span className="guide-fighter-name">{fighter.name}</span>
                        <span className="guide-fighter-title">{fighter.title}</span>
                      </div>
                      <div className="guide-fighter-meta">
                        Tuyệt chiêu: <strong>{fighter.skill}</strong> ｜ Phong cách AI: <strong>{aiStyleLabel(id)}</strong>
                      </div>
                      <p className="guide-fighter-quote">“{fighter.quote}”</p>
                    </article>
                  )
                })}
              </div>

              <h3>Thi đấu công bằng: bộ đề và hệ số sát thương</h3>
              <ul className="guide-list">
                <li><strong>Chọn bộ đề độc lập</strong>: P1 và P2 / AI có thể chọn các bộ đề khác nhau. Mặc định cả hai dùng Kết nối tri thức · Tổng hợp; cũng có thể chọn đề riêng theo học kỳ.</li>
                <li><strong>Cân bằng sát thương</strong>: chọn <strong>1.0x mặc định</strong> cho hai học sinh cùng trình độ, hoặc chọn <strong>Tùy chỉnh</strong> (từ <strong>0.5x – 2.0x</strong>, mỗi bước 0.1x) rồi bấm <strong>Hoàn tất</strong>. Giáo viên có thể điều chỉnh khi cần hỗ trợ học sinh.</li>
              </ul>

              <h3>Tóm tắt và thiết lập luật chơi</h3>
              <p>Phòng chuẩn bị hiển thị 6 mục luật hiện tại. Bấm <strong>Chỉnh luật</strong> để thay đổi, cài đặt được lưu tự động:</p>
              <div className="guide-table-wrap">
                <table>
                  <thead>
                    <tr><th>Luật</th><th>Lựa chọn</th><th>Mặc định</th><th>Gợi ý sử dụng</th></tr>
                  </thead>
                  <tbody>
                    {RULE_ROWS.map((row) => (
                      <tr key={row[0]}>
                        <td><strong>{row[0]}</strong></td>
                        <td>{row[1]}</td>
                        <td><strong>{row[2]}</strong></td>
                        <td>{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 04 Battle */}
            <section
              className="guide-section"
              id="battle"
              data-guide-section="battle"
              ref={(element) => { sectionRefs.current.battle = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[3]!} />
              <h3>Điều khiển bằng bàn phím và màn hình cảm ứng</h3>
              <div className="guide-keymap-grid">
                <article className="guide-card guide-card-red">
                  <h4>Người chơi 1 (bên trái P1) <span className="guide-tag guide-tag-red">Phím tay trái</span></h4>
                  <div className="guide-key-row">
                    <span className="guide-key-label">Chọn A / B / C / D: </span>
                    <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd>
                  </div>
                  <div className="guide-key-row">
                    <span className="guide-key-label">Tung tuyệt chiêu khi đủ năng lượng: </span>
                    <kbd className="guide-ult-key">W</kbd>
                    <span className="guide-key-label">(phím dự phòng <kbd>Q</kbd>)</span>
                  </div>
                </article>
                <article className="guide-card guide-card-cyan">
                  <h4>Người chơi 2 (bên phải P2 · PVP) <span className="guide-tag guide-tag-cyan">Phím tay phải</span></h4>
                  <div className="guide-key-row">
                    <span className="guide-key-label">Chọn A / B / C / D: </span>
                    <kbd>J</kbd><kbd>K</kbd><kbd>L</kbd><kbd>;</kbd>
                  </div>
                  <div className="guide-key-row">
                    <span className="guide-key-label">Tung tuyệt chiêu khi đủ năng lượng: </span>
                    <kbd className="guide-ult-key">I</kbd>
                    <span className="guide-key-label">(phím dự phòng <kbd>U</kbd>)</span>
                  </div>
                </article>
              </div>
              <div className="guide-callout guide-callout-tip">
                <strong>Chơi trên màn hình cảm ứng:</strong> Hai bạn bấm một trong 4 đáp án ở nửa màn hình của mình. Hỗ trợ <strong>chạm đồng thời</strong>. Khi đủ năng lượng, bấm quả cầu tuyệt chiêu trên sân khấu. Bấm <code>Esc</code> hoặc <strong>Ⅱ Tạm dừng</strong> để dừng, về phòng chuẩn bị hoặc trang chủ.
              </div>

              <h3>Luật và thông số chiến đấu</h3>
              <div className="guide-grid-2">
                <article className="guide-card">
                  <h4>Đòn thường, combo và đòn mạnh</h4>
                  <ul className="guide-list">
                    <li>Sát thương cơ bản <strong>70 HP</strong> (theo hệ số riêng từng bên).</li>
                    <li>Trả lời đúng liên tiếp tăng sức mạnh combo: <strong>100% → 110% → 125%</strong>.</li>
                    <li>Mỗi <strong>3 combo</strong> kích hoạt đòn mạnh thêm <strong>+45 HP</strong> và hiệu ứng rung.</li>
                  </ul>
                </article>
                <article className="guide-card">
                  <h4>Khiên và phá khiên</h4>
                  <ul className="guide-list">
                    <li>Hai bên bắt đầu với <strong>1 khiên năng lượng</strong>, giảm <strong>70% sát thương</strong> của đòn tiếp theo rồi vỡ.</li>
                    <li>Trả lời đúng liên tiếp <strong>4 câu</strong> để tự tạo lại khiên.</li>
                    <li>Mẹo: dùng đòn thường phá khiên đối phương trước khi tung tuyệt chiêu.</li>
                  </ul>
                </article>
                <article className="guide-card">
                  <h4>Tuyệt chiêu và thời gian 5 giây</h4>
                  <ul className="guide-list">
                    <li>Mỗi câu đúng tích <strong>1 ô năng lượng</strong>; đủ <strong>4 ô</strong> mở tuyệt chiêu (sát thương cơ bản <strong>190 HP</strong>).</li>
                    <li>Khi đủ năng lượng, bạn có <strong>5 giây để tung chiêu</strong>; 1.5 giây cuối có cảnh báo đỏ. Hết giờ, năng lượng trở về 0.</li>
                  </ul>
                </article>
                <article className="guide-card">
                  <h4>Khi trả lời sai, đọc tiếng Anh và điều chỉnh</h4>
                  <ul className="guide-list">
                    <li>Khi trả lời sai, game hiện đáp án đúng và <strong>tạm khóa trả lời</strong> (1.5s → 2.0s → tối đa 3.0s). Đối phương được hồi máu theo cài đặt (mặc định +65 HP).</li>
                    <li>Với câu tiếng Anh, bấm <strong>Đọc tiếng Anh</strong> để nghe bằng giọng có sẵn trên thiết bị.</li>
                    <li>Nút <strong>Chỉnh thông số</strong> ở phía trên cho phép điều chỉnh âm thanh, hiệu ứng hoặc chơi lại.</li>
                  </ul>
                </article>
              </div>

              <h3>Kết quả và ôn tập câu sai</h3>
              <p>Trận kết thúc khi một bên hết máu hoặc hết thời gian (BO3 tự cộng số trận thắng). Sau hoạt ảnh MVP, trang kết quả hiển thị độ chính xác, combo cao nhất, số lần tung chiêu và <strong>danh sách câu sai</strong> cùng đáp án đúng. Bấm <strong>Sao chép câu sai</strong> để gửi cho giáo viên hoặc phụ huynh.</p>
            </section>

            {/* 05 PVE AI */}
            <section
              className="guide-section"
              id="pve-ai"
              data-guide-section="pve-ai"
              ref={(element) => { sectionRefs.current['pve-ai'] = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[4]!} />
              <div className="guide-table-wrap">
                <table>
                  <thead>
                    <tr><th>Độ khó</th><th>Đặc điểm</th><th>Tốc độ</th><th>Độ chính xác</th><th>Chiến thuật và cảnh báo</th></tr>
                  </thead>
                  <tbody>
                    {DIFFICULTY_ROWS.map((row) => (
                      <tr key={row[0]}>
                        <td><strong>{difficultyTitle(row[0])}</strong></td>
                        <td>{row[1]}</td>
                        <td>{row[2]}</td>
                        <td>{difficultyAccuracy(row[0])}</td>
                        <td>{row[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h3>5 trạng thái của AI trong trận</h3>
              <div className="guide-mood-grid">
                <article className="guide-card"><h4>AI đang suy nghĩ <span className="guide-tag guide-tag-cyan">Bình thường</span></h4><p>AI đọc câu hỏi theo độ dài và độ khó, có thể trả lời nhanh hoặc chậm tùy câu.</p></article>
                <article className="guide-card guide-card-gold"><h4>AI đang tạo combo <span className="guide-tag guide-tag-gold">Combo 2+</span></h4><p>AI trả lời nhanh và ổn định hơn. Bạn hãy bình tĩnh suy nghĩ.</p></article>
                <article className="guide-card guide-card-red"><h4>AI đang phản công <span className="guide-tag guide-tag-red">Ít máu / gần hết giờ</span></h4><p>Khi còn ≤ 35% máu, bị dẫn xa hoặc còn ≤ 15 giây, AI tập trung phản công.</p></article>
                <article className="guide-card guide-card-emerald"><h4>AI đang tích lực phá khiên <span className="guide-tag guide-tag-emerald">Chiến thuật</span></h4><p>AI đã có 4 ô năng lượng và đang tìm cách phá khiên của bạn trước khi tung chiêu.</p></article>
                <article className="guide-card"><h4>AI đang điều chỉnh nhịp <span className="guide-tag guide-tag-cyan">Hồi phục</span></h4><p>Sau khi bị choáng hoặc trúng tuyệt chiêu, AI chậm lại trong thời gian ngắn.</p></article>
                <article className="guide-card"><h4>Đảm bảo công bằng <span className="guide-tag guide-tag-gold">Giới hạn</span></h4><p>Mỗi câu AI suy nghĩ ít nhất <strong>1.35 giây</strong> và có cảnh báo tuyệt chiêu ít nhất <strong>0.45 giây</strong>.</p></article>
              </div>
            </section>

            {/* 06 Banks */}
            <section
              className="guide-section"
              id="banks"
              data-guide-section="banks"
              ref={(element) => { sectionRefs.current.banks = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[5]!} />
              <p>
                <strong>{BUILTIN_BANK_COUNT} bộ đề có sẵn:</strong>
                <code>Kết nối tri thức · Tổng hợp</code> (416 câu), <code>Toán 3 – Học kỳ I</code> (160 câu), <code>Toán 3 – Học kỳ II</code> (160 câu), <code>Toán 3 – Thuần tiếng Việt</code> (320 câu).
                Để thoát, bấm <strong>← Quay lại ở góc trái hoặc Đóng × ở góc phải</strong>.
              </p>

              <h3>Nhập bộ đề riêng (.csv / .xlsx / .json)</h3>
              <div className="guide-tabs" role="tablist" aria-label="Định dạng mẫu bộ đề">
                {GUIDE_TEMPLATE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`guide-tab-${tab.id}`}
                    aria-selected={templateTab === tab.id}
                    aria-controls={`guide-panel-${tab.id}`}
                    className="guide-tab-btn"
                    data-guide-tab={tab.id}
                    data-active={templateTab === tab.id ? 'true' : 'false'}
                    onClick={() => setTemplateTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                className="guide-tab-panel"
                role="tabpanel"
                id={`guide-panel-${activeTab.id}`}
                aria-labelledby={`guide-tab-${activeTab.id}`}
                data-guide-panel={activeTab.id}
              >
                {activeTab.id === 'csv' && (
                  <p>Khuyên dùng <strong>CSV UTF-8 có BOM</strong> để mở bằng Excel / WPS. Hỗ trợ tiêu đề cột tiếng Việt, Anh và Trung. Mỗi bộ đề cần ít nhất <strong>4 câu hợp lệ</strong>:</p>
                )}
                {activeTab.id === 'xlsx' && (
                  <>
                    <p>Tải lên tệp <code>.xlsx</code> (đọc trang tính đầu tiên), có các cột giống CSV. Trình đọc hỗ trợ trình duyệt cũ Chrome 80–102.</p>
                    <div className="guide-callout guide-callout-warn">
                      <strong>Lưu ý Excel:</strong> Khi nhập phân số <code>3/4</code>, hãy đặt ô ở <strong>định dạng văn bản</strong> hoặc nhập <code>'3/4</code> để tránh bị đổi thành ngày tháng.
                    </div>
                  </>
                )}
                {activeTab.id === 'json' && (
                  <p>Hỗ trợ mảng câu hỏi hoặc đối tượng <code>{'{ "name": "Tên bộ đề", "questions": [...] }'} </code>:</p>
                )}
                <div className="guide-code-box">
                  <button
                    type="button"
                    className="guide-copy-btn"
                    data-guide-copy={`template-${activeTab.id}`}
                    onClick={() => void handleCopy(`template-${activeTab.id}`, activeTab.sample)}
                  >
                    <ArcadeIcon name={copiedKey === `template-${activeTab.id}` ? 'check' : 'copy'} size={14} />
                    <span>{copiedKey === `template-${activeTab.id}` ? 'Đã sao chép' : activeTab.copyLabel}</span>
                  </button>
                  <pre className="guide-code"><code>{activeTab.sample}</code></pre>
                </div>
              </div>

              <h3>Kiểm tra trùng, quản lý và sao lưu</h3>
              <div className="guide-grid-2">
                <article className="guide-card">
                  <h4>Kiểm tra dữ liệu và câu trùng</h4>
                  <ul className="guide-list">
                    <li>Khi tải lên, game <strong>kiểm tra trùng trong bộ đề và với bộ tự tạo hiện có</strong>, đồng thời chỉ ra từng dòng lỗi.</li>
                    <li>Xem trước dữ liệu, xác nhận nhập rồi chọn bộ đề cho P1 / P2.</li>
                  </ul>
                </article>
                <article className="guide-card">
                  <h4>Danh mục, chỉnh sửa và tắt câu hỏi</h4>
                  <ul className="guide-list">
                    <li>Tạo, đổi tên hoặc xóa danh mục ở bên trái; sắp xếp các bộ đề bằng kéo thả hoặc danh sách chọn.</li>
                    <li>Bên phải có <strong>tìm kiếm, lọc trạng thái, phân trang 20 / 50 câu</strong>, thêm và chỉnh sửa câu hỏi, xem thay đổi trước khi lưu.</li>
                    <li>Để giữ câu hỏi gốc, có thể <strong>tắt câu</strong> thay vì xóa; mỗi bộ giữ ít nhất 4 câu đang bật.</li>
                  </ul>
                </article>
              </div>

              <div className="guide-callout guide-callout-danger">
                <strong>Khi đổi máy hoặc chơi ngoại tuyến, hãy sao lưu để không mất bộ đề:</strong>
                <p>
                  Bộ đề tự tạo lưu trong IndexedDB của trình duyệt. Nếu cài lại máy, xóa bộ nhớ trình duyệt hoặc di chuyển tệp HTML chạy bằng <code>file://</code>, dữ liệu có thể bị xóa.
                </p>
                <p>
                  <strong>Nên</strong> chọn <strong>Sao lưu / chuyển dữ liệu → Xuất toàn bộ bản sao lưu (.json)</strong> sau khi chuẩn bị bộ đề. Lưu trên USB hoặc ổ đĩa đám mây. Khi đổi máy, chọn <strong>Khôi phục từ bản sao lưu</strong> rồi gộp hoặc ghi đè dữ liệu.
                </p>
              </div>
            </section>

            {/* 07 AI skill */}
            <section
              className="guide-section"
              id="ai-skill"
              data-guide-section="ai-skill"
              ref={(element) => { sectionRefs.current['ai-skill'] = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[6]!} />
              <p>
                Dự án gốc có công cụ Python 3 tạo bộ đề <code>quiz-clash-bank-builder</code>, tương thích WorkBuddy / Claude Code / Antigravity / Codex / OpenClaw / Trae và các trợ lý AI:
              </p>
              <ul className="guide-list">
                <li><strong>Hướng dẫn cài đặt trực tuyến</strong>: <a href={SKILL_PAGE_URL} target="_blank" rel="noopener noreferrer">{SKILL_PAGE_URL}</a></li>
                <li><strong>Mã nguồn công cụ</strong>: <a href={OSS_SKILL_DIR_URL} target="_blank" rel="noopener noreferrer">github.com/kbtime/zhiren-quiz-clash/tree/main/skills/quiz-clash-bank-builder</a></li>
                <li><strong>Định dạng mặc định</strong>: <strong>CSV UTF-8 có BOM</strong>. Nếu cần giữ định dạng phân số trong Excel, yêu cầu xuất <code>.xlsx</code>.</li>
                <li><strong>Hướng dẫn đầy đủ</strong>: <a href={SKILL_INSTALL_DOC_URL} target="_blank" rel="noopener noreferrer">{SKILL_INSTALL_DOC_URL}</a></li>
              </ul>

              <h3>Bước 1: Gửi lệnh cho trợ lý AI để cài đặt</h3>
              <div className="guide-code-box">
                <button
                  type="button"
                  className="guide-copy-btn"
                  data-guide-copy="skill-prompt"
                  onClick={() => void handleCopy('skill-prompt', SKILL_INSTALL_PROMPT)}
                >
                  <ArcadeIcon name={copiedKey === 'skill-prompt' ? 'check' : 'copy'} size={14} />
                  <span>{copiedKey === 'skill-prompt' ? 'Đã sao chép' : 'Sao chép lệnh'}</span>
                </button>
                <pre className="guide-code"><code>{SKILL_INSTALL_PROMPT}</code></pre>
              </div>

              <h3>Bước 2: Gửi tài liệu cho AI tạo câu hỏi</h3>
              <p>Gửi giáo án, bài tập hoặc từ vựng và yêu cầu: <em>“Tạo 30 câu Toán lớp 3, xen kẽ 20% câu tiếng Anh đơn giản, có 4 đáp án và lời giải bằng tiếng Việt.”</em> Giáo viên kiểm tra kiến thức và đáp án trước khi nhập vào Quản lý câu hỏi.</p>
            </section>

            {/* 08 FAQ & license */}
            <section
              className="guide-section"
              id="faq"
              data-guide-section="faq"
              ref={(element) => { sectionRefs.current.faq = element }}
            >
              <SectionHead section={GUIDE_SECTIONS[7]!} />
              <details className="guide-faq" open>
                <summary>Q1: Vì sao game không có âm thanh?</summary>
                <p>Trình duyệt không cho tự phát âm thanh trước khi tương tác. Bấm một nút hoặc bật âm thanh trên trang chủ. Nếu vẫn không nghe, kiểm tra âm lượng thiết bị và các tùy chọn nhạc, hiệu ứng, giọng thông báo trong trận.</p>
              </details>
              <details className="guide-faq">
                <summary>Q2: Máy lớp học cũ hoặc không có mạng có chơi và nhập Excel được không?</summary>
                <p>Với bản gốc, tải gói ngoại tuyến tại <a href={OSS_DOWNLOAD_CENTER_URL} target="_blank" rel="noopener noreferrer">zhiren.17m.top/downloads/</a>, giải nén và mở <code>智刃对决-直接双击打开.html</code>. Game hỗ trợ Chrome 80+ / Safari 14+ và nhập <code>.xlsx</code> / <code>.csv</code> / <code>.json</code>. Gói tải này là bản gốc, không phải bản Việt hóa.</p>
              </details>
              <details className="guide-faq">
                <summary>Q3: Bộ đề tự tạo trên máy dùng chung có bị mất không?</summary>
                <p>Nếu máy có phần mềm khôi phục, xóa bộ nhớ trình duyệt hoặc thay đổi đường dẫn tệp HTML chạy bằng <code>file://</code>, dữ liệu có thể mất. Xuất bản sao lưu <code>.json</code> trong Quản lý câu hỏi và lưu vào USB để nhập lại khi cần.</p>
              </details>
              <details className="guide-faq">
                <summary>Q4: Giáo viên có thể dùng miễn phí trên lớp hoặc dùng thương mại không?</summary>
                <p><strong>Được sử dụng miễn phí trong giảng dạy.</strong> Giấy phép <strong>{APP_LICENSE_LABEL}</strong> cho phép học tập cá nhân, gia đình, lớp học miễn phí và nghiên cứu phi thương mại. Bản sửa đổi hoặc phân phối lại phải theo cùng giấy phép, ghi công <code>{APP_AUTHOR}</code>. <strong>Không được</strong> bán, tích hợp vào sản phẩm thu phí hoặc xóa thông tin bản quyền nếu chưa có sự cho phép. Liên hệ <code>{APP_AUTHOR}</code> khi cần quyền thương mại.</p>
              </details>

              <h3>Liên kết chính thức của dự án gốc</h3>
              <div className="guide-table-wrap">
                <table>
                  <thead><tr><th>Tên</th><th>Địa chỉ</th><th>Mục đích</th></tr></thead>
                  <tbody>
                    <tr><td><strong>Bản gốc trực tuyến</strong></td><td><a href={OSS_ONLINE_URL} target="_blank" rel="noopener noreferrer">{OSS_ONLINE_URL}</a></td><td>Chơi bản gốc mới nhất</td></tr>
                    <tr><td><strong>Trang tải bản gốc</strong></td><td><a href={OSS_DOWNLOAD_CENTER_URL} target="_blank" rel="noopener noreferrer">{OSS_DOWNLOAD_CENTER_URL}</a></td><td>Tải bản ngoại tuyến và mã nguồn gốc</td></tr>
                    <tr><td><strong>Gói ngoại tuyến gốc</strong></td><td><a href={OSS_OFFLINE_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">{OSS_OFFLINE_DOWNLOAD_URL}</a></td><td>Tải ZIP ngoại tuyến gốc</td></tr>
                    <tr><td><strong>Mã nguồn gốc ZIP</strong></td><td><a href={OSS_SOURCE_ZIP_URL} target="_blank" rel="noopener noreferrer">{OSS_SOURCE_ZIP_URL}</a></td><td>Tải mã nguồn nhánh chính</td></tr>
                    <tr><td><strong>Công cụ AI tạo câu hỏi</strong></td><td><a href={SKILL_PAGE_URL} target="_blank" rel="noopener noreferrer">{SKILL_PAGE_URL}</a></td><td>Hướng dẫn và gói công cụ gốc</td></tr>
                    <tr><td><strong>GitHub gốc</strong></td><td><a href={OSS_REPO_URL} target="_blank" rel="noopener noreferrer">{OSS_REPO_URL}</a></td><td>Mã nguồn, phiên bản và trao đổi</td></tr>
                  </tbody>
                </table>
              </div>

              <div className="guide-license-card">
                <div className="guide-license-head">
                  <ArcadeIcon name="shield" size={18} />
                  <strong>Giấy phép {APP_LICENSE_LABEL}</strong>
                </div>
                <p>
                  Copyright &copy; 2026 {APP_AUTHOR}. Cho phép học tập cá nhân, gia đình, giảng dạy miễn phí và nghiên cứu phi thương mại. Mọi bản sửa đổi hoặc phân phối lại phải giữ giấy phép {APP_LICENSE_LABEL} và ghi công {APP_AUTHOR}. Không bán, tích hợp vào sản phẩm thu phí hoặc dùng thương mại khi chưa được phép. Liên hệ {APP_AUTHOR} để xin quyền thương mại.
                </p>
              </div>
            </section>
          </div>
        </div>

        <footer className="guide-modal-foot">
          <span className="guide-modal-copy">
            &copy; 2026 {APP_AUTHOR} · {APP_LICENSE_LABEL} · Giữ nguyên thông tin tác giả và giấy phép
          </span>
        </footer>
      </section>
    </div>
  )
}

function SectionHead({ section }: { section: GuideSectionDef }) {
  return (
    <header className="guide-section-head">
      <span className="guide-section-icon" aria-hidden="true">
        <ArcadeIcon name={section.icon} size={20} />
      </span>
      <div>
        <h2>{section.title}</h2>
        <p>{section.desc}</p>
      </div>
    </header>
  )
}
