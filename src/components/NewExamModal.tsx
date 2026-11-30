import { Check, FilePlus2, Search, X } from "lucide-react"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import {
  builtInTemplates,
  templateCategories,
  type TemplateItem,
} from "../pages/TemplatesPage"
import { listUserTemplates } from "../services/db"
import type { PaperDesign } from "../types/exam"

type NewExamModalProps = {
  open: boolean
  userId?: string
  onClose: () => void
  onCreate: (title: string, design: PaperDesign, templateName: string) => void
  renderPreview: (
    design: PaperDesign,
    category?: TemplateItem["category"],
  ) => ReactNode
}

export default function NewExamModal({
  open,
  userId,
  onClose,
  onCreate,
  renderPreview,
}: NewExamModalProps) {
  const [title, setTitle] = useState("")
  const [category, setCategory] =
    useState<(typeof templateCategories)[number]>("Tümü")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      setTitle("")
      setCategory("Tümü")
      setSearch("")
      setSelectedId(null)
      setError("")
    }
  }, [open])

  const allTemplates = useMemo<TemplateItem[]>(() => {
    const custom = userId
      ? (listUserTemplates(userId) as unknown as TemplateItem[])
      : []
    return [...custom, ...builtInTemplates]
  }, [userId, open])

  const visibleTemplates = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr")
    return allTemplates.filter((item) => {
      if (category !== "Tümü" && item.category !== category) return false
      if (!q) return true
      return `${item.name} ${item.category} ${item.description}`
        .toLocaleLowerCase("tr")
        .includes(q)
    })
  }, [allTemplates, category, search])

  if (!open) return null

  const selectedTemplate = allTemplates.find((t) => t.id === selectedId) ?? null
  const canSubmit = title.trim().length > 0 && selectedTemplate !== null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError("Lütfen belge adını yazın.")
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
      className="modal-backdrop"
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
              <p>Belge adını yazın ve kullanmak istediğiniz şablonu seçin.</p>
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

        <div className="new-exam-top-controls">
          <label className="new-exam-name-field">
            <span>
              Belge adı <b>*</b>
            </span>
            <input
              autoFocus
              type="text"
              value={title}
              placeholder="Örn. 10. Sınıf Matematik Polinomlar Föyü"
              onChange={(e) => {
                setTitle(e.target.value)
                if (error) setError("")
              }}
            />
          </label>
          <label className="new-exam-search-field">
            <span>Şablon ara</span>
            <div className="new-exam-search-input">
              <Search size={14} />
              <input
                type="text"
                value={search}
                placeholder="Yazılı, test, föy…"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </label>
        </div>

        <div className="new-exam-tpl-section">
          <div className="new-exam-tpl-head">
            <span>
              Şablon seçin <b>*</b>
            </span>
            <div
              className="filter-chips"
              role="tablist"
              aria-label="Şablon kategorisi"
            >
              {templateCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={category === cat ? "active" : ""}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="new-exam-tpl-grid">
            {visibleTemplates.length === 0 ? (
              <p className="new-exam-tpl-empty">
                Bu kategoride veya aramada eşleşen şablon bulunamadı.
              </p>
            ) : (
              visibleTemplates.map((tpl) => {
                const isSelected = selectedId === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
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
                  >
                    <div className="new-exam-preview-stage">
                      <div className="new-exam-preview-box">
                        {renderPreview(tpl.design, tpl.category)}
                      </div>
                      {isSelected && (
                        <span className="new-exam-tpl-check">
                          <Check size={13} />
                        </span>
                      )}
                    </div>
                    <div className="new-exam-tpl-meta">
                      <div className="new-exam-tpl-top">
                        <span
                          className="new-exam-tpl-swatch"
                          style={{ background: tpl.design.accent }}
                        />
                        <span className="new-exam-tpl-cat">{tpl.category}</span>
                        <span className="new-exam-tpl-cols">
                          {tpl.design.columns === 2 ? "2 sütun" : "1 sütun"}
                        </span>
                      </div>
                      <strong>{tpl.name}</strong>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {error && <p className="settings-error">{error}</p>}

        <div className="new-exam-footer">
          <div className="new-exam-selected-summary">
            {selectedTemplate ? (
              <>
                Seçili şablon: <strong>{selectedTemplate.name}</strong>
              </>
            ) : (
              <span>Devam etmek için bir şablon seçin</span>
            )}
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
      </form>
    </div>
  )
}
