import {
  ChevronRight,
  Clock,
  FileText,
  LayoutTemplate,
  Menu,
  Plus,
  Search,
  Sparkles,
  UploadCloud,
} from "lucide-react"
import { useMemo, useState } from "react"
import { isContentType } from "../data/examDefaults"
import { inferDocumentCategory } from "../pages/TemplatesPage"
import { TopbarTitle, TopbarTools } from "../pages/PageHeader"
import type { StoredExam, UserAccount } from "../services/db"

function formatRelativeDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
  }).format(date)
}

export default function HomeView({
  user,
  exams,
  bankCount,
  onMenu,
  onNewExam,
  onPdf,
  onTemplate,
  onOpenExam,
  onAllExams,
}: {
  user: UserAccount
  exams: StoredExam[]
  bankCount: number
  onMenu: () => void
  onNewExam: () => void
  onPdf: () => void
  onTemplate: () => void
  onOpenExam: (id: string) => void
  onAllExams: () => void
}) {
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<
    "Tümü" | StoredExam["status"]
  >("Tümü")

  const visibleExams = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr")
    const filtered = exams.filter((e) => {
      if (statusFilter !== "Tümü" && e.status !== statusFilter) return false
      if (!q) return true
      return `${e.examMeta.title} ${e.examMeta.subject} ${e.examMeta.topic} ${e.examMeta.grade}`
        .toLocaleLowerCase("tr")
        .includes(q)
    })
    return q || statusFilter !== "Tümü" ? filtered : filtered.slice(0, 6)
  }, [exams, query, statusFilter])

  const totalExamQuestions = useMemo(
    () =>
      exams.reduce(
        (sum, exam) =>
          sum + exam.questions.filter((q) => !isContentType(q.type)).length,
        0,
      ),
    [exams],
  )

  return (
    <div className="home-view">
      <header className="home-topbar">
        <button
          className="icon-button mobile-menu"
          type="button"
          aria-label="Menüyü aç"
          onClick={onMenu}
        >
          <Menu size={20} />
        </button>
        <TopbarTitle title="Ana sayfa" />
        <label className="home-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Belgelerinde ara"
            aria-label="Ara"
          />
        </label>
        <TopbarTools />
      </header>

      <div className="home-scroll">
        <section className="home-hero">
          <div>
            <p className="eyebrow">Hoş geldin, {user.name}</p>
            <h1>Bugün hangi belgeyi hazırlıyoruz?</h1>
            <p>
              Sorularını ekle, şablonunu seç ve dakikalar içinde yazdırmaya
              hazır bir belge oluştur.
            </p>
            <div className="hero-actions">
              <button
                className="button button-primary large"
                type="button"
                onClick={onNewExam}
              >
                <Plus size={18} />
                Belge oluştur
              </button>
              <button
                className="button button-secondary large"
                type="button"
                onClick={onPdf}
              >
                <UploadCloud size={18} />
                PDF'den soru ekle
              </button>
              <button
                className="button button-secondary large"
                type="button"
                onClick={onTemplate}
              >
                <LayoutTemplate size={18} />
                Şablon seç
              </button>
            </div>
          </div>
          <div className="hero-paper" aria-hidden="true">
            <div className="hero-sheet back" />
            <div className="hero-sheet">
              <span className="sheet-title" />
              <span className="sheet-sub" />
              <span className="sheet-box" />
              {[0, 1, 2].map((row) => (
                <div className="sheet-question" key={row}>
                  <b>{row + 1}.</b>
                  <span />
                  <span className="short" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="home-grid">
          <section className="home-card recent-card">
            <div className="home-card-header">
              <div className="home-card-title-row">
                <h2>Son belgeler</h2>
                {exams.length > 0 && (
                  <div className="home-status-pills" role="tablist">
                    {(["Tümü", "Taslak", "Hazır", "Yazdırıldı"] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          role="tab"
                          aria-selected={statusFilter === st}
                          className={statusFilter === st ? "active" : ""}
                          onClick={() => setStatusFilter(st)}
                        >
                          {st}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
              <button type="button" className="home-see-all" onClick={onAllExams}>
                Tümünü gör
              </button>
            </div>
            {visibleExams.length === 0 ? (
              <div className="page-empty" style={{ padding: "28px 12px" }}>
                <FileText size={24} />
                <strong>
                  {exams.length === 0
                    ? "Henüz belgen yok"
                    : "Eşleşen belge bulunamadı"}
                </strong>
                <span>
                  {exams.length === 0
                    ? "İlk belgeni oluşturarak başla."
                    : "Arama veya durum filtresini temizleyebilirsin."}
                </span>
              </div>
            ) : (
              <ul className="home-exam-list">
                {visibleExams.map((exam) => {
                  const qCount = exam.questions.filter(
                    (q) => !isContentType(q.type),
                  ).length
                  const pts = exam.questions.reduce(
                    (s, q) => (isContentType(q.type) ? s : s + q.points),
                    0,
                  )
                  const docType = inferDocumentCategory(undefined, exam.design)
                  const subParts = [
                    exam.examMeta.subject?.trim(),
                    exam.examMeta.grade?.trim(),
                    exam.examMeta.topic?.trim(),
                  ].filter(Boolean)
                  return (
                    <li key={exam.id}>
                      <button
                        type="button"
                        className="home-exam-row"
                        onClick={() => onOpenExam(exam.id)}
                      >
                        <span
                          className="recent-icon"
                          style={{
                            borderLeft: `3px solid ${exam.design.accent || "var(--accent)"}`,
                          }}
                        >
                          <FileText size={16} />
                        </span>
                        <span className="recent-text">
                          <strong>{exam.examMeta.title || "İsimsiz belge"}</strong>
                          <small>
                            {subParts.length > 0
                              ? `${subParts.join(" · ")} · `
                              : ""}
                            {qCount} soru · {pts} puan
                            {exam.examMeta.duration > 0 ? (
                              <>
                                {" · "}
                                <Clock size={10} className="inline-clock" />{" "}
                                {exam.examMeta.duration} dk
                              </>
                            ) : null}
                          </small>
                        </span>
                        <span className="doc-type-badge">{docType}</span>
                        <span className={`status status-${exam.status}`}>
                          {exam.status}
                        </span>
                        <span className="recent-date">
                          {formatRelativeDate(exam.updatedAt)}
                        </span>
                        <ChevronRight size={15} className="recent-arrow" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <aside className="home-side">
            <section className="home-card stats-card">
              <h2>Hesap özeti</h2>
              <div className="stats">
                <div>
                  <strong>{exams.length}</strong>
                  <span>Kayıtlı belge</span>
                </div>
                <div>
                  <strong>{bankCount}</strong>
                  <span>Soru bankasında</span>
                </div>
                <div>
                  <strong>{totalExamQuestions}</strong>
                  <span>Toplam soru</span>
                </div>
              </div>
            </section>
            <section className="home-card tip-card">
              <Sparkles size={18} />
              <div>
                <strong>İpucu</strong>
                <p>
                  Editörde “Kâğıt tasarımı” ile şablon, yazı boyutu ve sütun
                  düzenini tek tıkla değiştirebilirsin.
                </p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
