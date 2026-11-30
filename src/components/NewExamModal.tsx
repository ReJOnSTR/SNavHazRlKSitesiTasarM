import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  ClipboardList,
  Eye,
  FilePlus2,
  FileText,
  Layers,
  ListChecks,
  Search,
  Star,
  X,
} from "lucide-react"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  builtInTemplates,
  loadFavoriteTemplateIds,
  saveFavoriteTemplateIds,
  templateCategories,
  type TemplateItem,
} from "../pages/TemplatesPage"
import { listUserTemplates } from "../services/db"
import type { PaperDesign } from "../types/exam"

type CategoryKey = (typeof templateCategories)[number]

type NewExamModalProps = {
  open: boolean
  userId?: string
  onClose: () => void
  onCreate: (title: string, design: PaperDesign, templateName: string) => void
  renderPreview: (
    design: PaperDesign,
    category?: TemplateItem["category"],
    thumbnailWidth?: number,
  ) => ReactNode
}

const docCategoryNav: Array<{
  key: CategoryKey
  label: string
  heading: string
  icon: typeof FileText
}> = [
  { key: "Yazılı", label: "Yazılı", heading: "Yazılı şablonları", icon: FileText },
  { key: "Test", label: "Test", heading: "Test şablonları", icon: ListChecks },
  {
    key: "Çalışma kâğıdı",
    label: "Çalışma kâğıdı",
    heading: "Çalışma kâğıdı şablonları",
    icon: ClipboardList,
  },
  {
    key: "Konu anlatımı",
    label: "Konu anlatımı",
    heading: "Konu anlatımı şablonları",
    icon: BookOpen,
  },
]

const personalCategoryNav: Array<{
  key: CategoryKey
  label: string
  heading: string
  icon: typeof Star
}> = [
  { key: "Favoriler", label: "Favoriler", heading: "Favori şablonlar", icon: Star },
  { key: "Şablonlarım", label: "Şablonlarım", heading: "Şablonlarım", icon: Layers },
]

const categoryHeadings: Record<CategoryKey, string> = {
  Yazılı: "Yazılı şablonları",
  Test: "Test şablonları",
  "Çalışma kâğıdı": "Çalışma kâğıdı şablonları",
  "Konu anlatımı": "Konu anlatımı şablonları",
  Favoriler: "Favori şablonlar",
  Şablonlarım: "Şablonlarım",
}

export default function NewExamModal({
  open,
  userId,
  onClose,
  onCreate,
  renderPreview,
}: NewExamModalProps) {
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<CategoryKey>("Yazılı")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [previewTemplate, setPreviewTemplate] = useState<TemplateItem | null>(null)
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadFavoriteTemplateIds(userId),
  )
  const [error, setError] = useState("")
  const titleInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setTitle("")
    setCategory("Yazılı")
    setSearch("")
    setSelectedId(null)
    setPreviewTemplate(null)
    setFavoriteIds(loadFavoriteTemplateIds(userId))
    setError("")
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus()
    }, 30)
    return () => window.clearTimeout(timer)
  }, [open, userId])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (previewTemplate) {
          setPreviewTemplate(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose, previewTemplate])

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
      saveFavoriteTemplateIds(next, userId)
      return next
    })
  }

  const allTemplates = useMemo<TemplateItem[]>(() => {
    const custom = userId
      ? (listUserTemplates(userId) as unknown as TemplateItem[])
      : []
    return [...custom, ...builtInTemplates]
  }, [userId, open])

  const categoryCounts = useMemo<Record<CategoryKey, number>>(() => {
    const counts: Record<CategoryKey, number> = {
      Yazılı: 0,
      Test: 0,
      "Çalışma kâğıdı": 0,
      "Konu anlatımı": 0,
      Favoriler: 0,
      Şablonlarım: 0,
    }
    const favSet = new Set(favoriteIds)
    for (const item of allTemplates) {
      if (item.category in counts) {
        counts[item.category] += 1
      }
      if (favSet.has(item.id)) {
        counts.Favoriler += 1
      }
    }
    return counts
  }, [allTemplates, favoriteIds])

  const visibleTemplates = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr")
    return allTemplates.filter((item) => {
      const matchesCategory =
        category === "Favoriler"
          ? favoriteIds.includes(item.id)
          : item.category === category
      if (!matchesCategory) return false
      if (!q) return true
      return `${item.name} ${item.category} ${item.description}`
        .toLocaleLowerCase("tr")
        .includes(q)
    })
  }, [allTemplates, category, search, favoriteIds])

  if (!open) return null

  const selectedTemplate = allTemplates.find((t) => t.id === selectedId) ?? null
  const hasTitle = title.trim().length > 0
  const canSubmit = hasTitle && selectedTemplate !== null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError("Lütfen belge adını yazın.")
      titleInputRef.current?.focus()
      return
    }
    if (!selectedTemplate) {
      setError("Lütfen bir şablon seçin.")
      return
    }
    onCreate(title.trim(), selectedTemplate.design, selectedTemplate.name)
  }

  return (
    <div
      className="modal-backdrop new-exam-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Belge oluştur"
      onClick={onClose}
    >
      <form
        className="modal-card new-exam-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="new-exam-header">
          <div className="new-exam-head-title">
            <span className="new-exam-head-icon">
              <FilePlus2 size={18} />
            </span>
            <div>
              <h2>Belge oluştur</h2>
              <p>Belge adını yazın, belge türünü ve şablonu seçerek hemen başlayın.</p>
            </div>
          </div>
          <button
            aria-label="Kapat"
            className="icon-button"
            type="button"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="new-exam-body">
          <aside className="new-exam-sidebar">
            <label className="new-exam-name-field">
              <span>
                Belge adı <b>*</b>
              </span>
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                placeholder="Örn. 10. Sınıf Matematik 1. Yazılı"
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (error) setError("")
                }}
              />
            </label>
            {error && <p className="new-exam-inline-error">{error}</p>}

            <div className="new-exam-sidebar-group">
              <span className="new-exam-sidebar-label">Belge türü</span>
              <div
                className="new-exam-cat-nav"
                role="tablist"
                aria-label="Belge türü ve koleksiyonlar"
              >
                {docCategoryNav.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={category === key}
                    className={`new-exam-nav-item ${category === key ? "active" : ""}`}
                    onClick={() => setCategory(key)}
                  >
                    <Icon size={15} />
                    <span>{label}</span>
                    <em>{categoryCounts[key]}</em>
                  </button>
                ))}

                <hr className="new-exam-nav-divider" />

                {personalCategoryNav.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={category === key}
                    className={`new-exam-nav-item ${category === key ? "active" : ""}`}
                    onClick={() => setCategory(key)}
                  >
                    <Icon size={15} />
                    <span>{label}</span>
                    <em>{categoryCounts[key]}</em>
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`new-exam-selected-card ${
                selectedTemplate ? "has-selection" : ""
              }`}
            >
              {selectedTemplate ? (
                <>
                  <div className="new-exam-selected-top">
                    <span
                      className="new-exam-tpl-swatch"
                      style={{ background: selectedTemplate.design.accent }}
                    />
                    <strong>{selectedTemplate.name}</strong>
                  </div>
                  <span className="new-exam-selected-tags">
                    {selectedTemplate.category} ·{" "}
                    {selectedTemplate.design.columns === 2
                      ? "Çift sütun"
                      : "Tek sütun"}
                  </span>
                  <p>{selectedTemplate.description}</p>
                  <button
                    type="button"
                    className="new-exam-selected-preview-btn"
                    onClick={() => setPreviewTemplate(selectedTemplate)}
                  >
                    <Eye size={13} />
                    <span>Tam sayfa incele</span>
                  </button>
                </>
              ) : (
                <p className="new-exam-selected-hint">
                  Sağdaki galeriden bir şablon seçin.
                </p>
              )}
            </div>
          </aside>

          <section className="new-exam-gallery-pane">
            <div className="new-exam-gallery-bar">
              <div className="new-exam-gallery-title">
                <h3>{categoryHeadings[category]}</h3>
                <span>{visibleTemplates.length} şablon</span>
              </div>
              <div className="new-exam-search-input">
                <Search size={14} />
                <input
                  type="text"
                  aria-label="Şablon ara"
                  value={search}
                  placeholder="Şablon ara…"
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="new-exam-search-clear"
                    aria-label="Aramayı temizle"
                    onClick={() => setSearch("")}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="new-exam-tpl-scroll">
              <div className="new-exam-tpl-grid">
                {visibleTemplates.length === 0 ? (
                <p className="new-exam-tpl-empty">
                  {search.trim()
                    ? "Arama kriteriyle eşleşen şablon bulunamadı."
                    : category === "Favoriler"
                      ? "Henüz favori şablon eklemediniz. Kartların sol üstündeki yıldız simgesine tıklayarak favorilere ekleyebilirsiniz."
                      : category === "Şablonlarım"
                        ? "Henüz kayıtlı özel şablonunuz yok. Şablonlar sayfasından kendi tasarımınızı kaydedebilirsiniz."
                        : "Bu kategoride şablon bulunamadı."}
                </p>
              ) : (
                visibleTemplates.map((tpl) => {
                  const isSelected = selectedId === tpl.id
                  const isFav = favoriteIds.includes(tpl.id)
                  return (
                    <div
                      key={tpl.id}
                      role="button"
                      tabIndex={0}
                      className={`new-exam-tpl-card ${isSelected ? "selected" : ""}`}
                      style={
                        {
                          "--tile-accent": tpl.design.accent,
                        } as React.CSSProperties
                      }
                      onClick={() => {
                        setSelectedId(tpl.id)
                        if (error) setError("")
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          setSelectedId(tpl.id)
                          if (error) setError("")
                        }
                      }}
                    >
                      <div className="new-exam-preview-stage">
                        <div className="new-exam-preview-box">
                          {renderPreview(tpl.design, tpl.category, 166)}
                        </div>
                        <button
                          type="button"
                          className={`new-exam-fav-btn ${isFav ? "active" : ""}`}
                          aria-label={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
                          title={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleFavorite(tpl.id)
                          }}
                        >
                          <Star size={13} fill={isFav ? "currentColor" : "none"} />
                        </button>
                        {isSelected && (
                          <span className="new-exam-tpl-check">
                            <Check size={13} />
                          </span>
                        )}
                        <button
                          type="button"
                          className="new-exam-zoom-btn"
                          aria-label={`${tpl.name} tam önizleme`}
                          title="Tam sayfa önizle"
                          onClick={(e) => {
                            e.stopPropagation()
                            setPreviewTemplate(tpl)
                          }}
                        >
                          <Eye size={13} />
                        </button>
                      </div>
                      <div className="new-exam-tpl-meta">
                        <strong>{tpl.name}</strong>
                        <div className="new-exam-tpl-sub">
                          <span
                            className="new-exam-tpl-swatch"
                            style={{ background: tpl.design.accent }}
                          />
                          <span>
                            {tpl.design.columns === 2 ? "Çift sütun" : "Tek sütun"}
                          </span>
                        </div>
                        <p>{tpl.description}</p>
                      </div>
                    </div>
                  )
                })
              )}
              </div>
            </div>
          </section>
        </div>

        <div className="new-exam-footer">
          <div className="new-exam-readiness">
            <span className={`new-exam-step ${hasTitle ? "done" : ""}`}>
              {hasTitle ? <CheckCircle2 size={15} /> : <Circle size={15} />}
              <span>Belge adı</span>
            </span>
            <span className="new-exam-step-sep" aria-hidden="true" />
            <span className={`new-exam-step ${selectedTemplate ? "done" : ""}`}>
              {selectedTemplate ? <CheckCircle2 size={15} /> : <Circle size={15} />}
              <span>
                {selectedTemplate
                  ? `Şablon: ${selectedTemplate.name}`
                  : "Şablon seçimi"}
              </span>
            </span>
          </div>
          <div className="new-exam-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={onClose}
            >
              Vazgeç
            </button>
            <button
              className="button button-primary"
              type="submit"
              disabled={!canSubmit}
            >
              Belgeyi oluştur
            </button>
          </div>
        </div>

        {previewTemplate && (
          <div
            className="new-exam-full-preview"
            role="dialog"
            aria-modal="true"
            aria-label={`${previewTemplate.name} tam sayfa önizleme`}
            onClick={() => setPreviewTemplate(null)}
          >
            <div
              className="new-exam-full-bar"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="new-exam-full-info">
                <span
                  className="new-exam-tpl-swatch"
                  style={{ background: previewTemplate.design.accent }}
                />
                <strong>{previewTemplate.name}</strong>
                <span>{previewTemplate.category}</span>
              </div>
              <div className="new-exam-full-actions">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => {
                    setSelectedId(previewTemplate.id)
                    if (error) setError("")
                    setPreviewTemplate(null)
                  }}
                >
                  Bu şablonu seç
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Önizlemeyi kapat"
                  onClick={() => setPreviewTemplate(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div
              className="new-exam-full-canvas"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="new-exam-full-sheet">
                {renderPreview(previewTemplate.design, previewTemplate.category, 460)}
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
