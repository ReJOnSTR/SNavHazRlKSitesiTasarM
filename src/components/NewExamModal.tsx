import { Check, FilePlus2, X } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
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
}

export default function NewExamModal({
  open,
  userId,
  onClose,
  onCreate,
}: NewExamModalProps) {
  const [title, setTitle] = useState("")
  const [category, setCategory] =
    useState<(typeof templateCategories)[number]>("Tümü")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      setTitle("")
      setCategory("Tümü")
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
    if (category === "Tümü") return allTemplates
    return allTemplates.filter((item) => item.category === category)
  }, [allTemplates, category])

  if (!open) return null

  const selectedTemplate = allTemplates.find((t) => t.id === selectedId) ?? null
  const canSubmit = title.trim().length > 0 && selectedTemplate !== null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError("Lütfen sınav adını yazın.")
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
      aria-label="Yeni Sınav Oluştur"
      onClick={onClose}
    >
      <form
        className="modal-card new-exam-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <div className="new-exam-head-title">
            <FilePlus2 size={18} />
            <div>
              <h2>Yeni Sınav Oluştur</h2>
              <p>Başlamak için sınav adını girin ve bir şablon seçin.</p>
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

        <label className="new-exam-name-field">
          <span>
            Sınav adı <b>*</b>
          </span>
          <input
            autoFocus
            type="text"
            value={title}
            placeholder="Örn. 10. Sınıf Matematik 1. Dönem Yazılısı"
            onChange={(e) => {
              setTitle(e.target.value)
              if (error) setError("")
            }}
          />
        </label>

        <div className="new-exam-tpl-section">
          <div className="new-exam-tpl-head">
            <span>
              Şablon seçin <b>*</b>
            </span>
            <div className="filter-chips" role="tablist" aria-label="Şablon kategorisi">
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
                Bu kategoride henüz kayıtlı şablon yok.
              </p>
            ) : (
              visibleTemplates.map((tpl) => {
                const isSelected = selectedId === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`new-exam-tpl-card ${isSelected ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedId(tpl.id)
                      if (error) setError("")
                    }}
                  >
                    <div className="new-exam-tpl-top">
                      <span
                        className="new-exam-tpl-swatch"
                        style={{ background: tpl.design.accent }}
                      />
                      <span className="new-exam-tpl-cat">{tpl.category}</span>
                      {isSelected && (
                        <span className="new-exam-tpl-check">
                          <Check size={12} />
                        </span>
                      )}
                    </div>
                    <strong>{tpl.name}</strong>
                    <small>
                      {tpl.design.columns === 2 ? "Çift sütun" : "Tek sütun"} ·{" "}
                      {tpl.description}
                    </small>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {error && <p className="settings-error">{error}</p>}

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
            Sınavı Oluştur
          </button>
        </div>
      </form>
    </div>
  )
}
