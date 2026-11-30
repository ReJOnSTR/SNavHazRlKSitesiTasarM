import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  FileText,
  GripVertical,
  Info,
  Lightbulb,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { MathText } from "../MathInput"
import {
  PAGE_HEIGHT,
  PAGE_WIDTH,
  isContentType,
  questionTypeLabels,
} from "../data/examDefaults"
import type { ExamMeta, PaperDesign, PaperPage, Question } from "../types/exam"

export function ContentBlockView({ block }: { block: Question }) {
  if (block.type === "section") {
    const heading = block.title?.trim() || block.prompt
    const subtitle = block.title?.trim() ? block.prompt?.trim() : ""
    return (
      <div className="block-section-banner">
        <h3 className="block-section-title">
          <MathText text={heading} />
        </h3>
        {subtitle && (
          <span className="block-section-sub">
            <MathText text={subtitle} />
          </span>
        )}
      </div>
    )
  }

  if (block.type === "formula") {
    return (
      <div className="formula-block">
        {block.title && <span className="block-label">{block.title}</span>}
        <div className="formula-display">
          <MathText text={block.formula ?? ""} />
        </div>
        {block.prompt && (
          <p>
            <MathText text={block.prompt} />
          </p>
        )}
      </div>
    )
  }

  if (block.type === "info") {
    const variant = block.variant ?? "Bilgi"
    return (
      <aside className={`info-block info-${variant}`}>
        <span className="info-badge" aria-hidden="true">
          {variant === "Dikkat" ? (
            <AlertTriangle size={12} />
          ) : variant === "Bilgi" ? (
            <Info size={12} />
          ) : (
            <Lightbulb size={12} />
          )}
        </span>
        <div>
          <strong>{block.title || variant}</strong>
          <p>
            <MathText text={block.prompt} />
          </p>
        </div>
      </aside>
    )
  }

  if (block.type === "example") {
    return (
      <div className="example-block">
        <span className="block-label">{block.title || "Örnek"}</span>
        <p>
          <MathText text={block.prompt} />
        </p>
        {block.correctAnswer && (
          <div className="example-solution">
            <span className="example-solution-tag">Çözüm</span>{" "}
            <MathText text={block.correctAnswer} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="text-block">
      {block.title && <h4>{block.title}</h4>}
      <div className="text-block-body">
        <MathText text={block.prompt} />
      </div>
    </div>
  )
}

export type ExamPaperProps = {
  examMeta: ExamMeta
  questions: Question[]
  selectedQuestionId: number | null
  totalPoints: number
  showAnswerKey: boolean
  showOpticalForm?: boolean
  preview?: boolean
  design: PaperDesign
  onSelectQuestion: (id: number) => void
  onSelectExam: () => void
  onMove: (id: number, direction: -1 | 1) => void
  onReorder?: (fromId: number, toId: number) => void
  onDuplicate: (id: number) => void
  onDelete: (id: number) => void
  maxPages?: number
  zoomScale?: number
  thumbnailWidth?: number
  onQuickAddQuestion?: () => void
  onQuickImportPdf?: () => void
  onQuickOpenBank?: () => void
}

export default function ExamPaper({
  examMeta,
  questions,
  selectedQuestionId,
  totalPoints,
  showAnswerKey,
  showOpticalForm = false,
  preview,
  design,
  onSelectQuestion,
  onSelectExam,
  onMove,
  onReorder,
  onDuplicate,
  onDelete,
  maxPages,
  zoomScale = 1,
  thumbnailWidth,
  onQuickAddQuestion,
  onQuickImportPdf,
  onQuickOpenBank,
}: ExamPaperProps) {
  const [draggedId, setDraggedId] = useState<number | null>(null)
  const [dragOverId, setDragOverId] = useState<number | null>(null)

  const paperClass = [
    "exam-paper",
    `template-${design.template}`,
    `size-${design.fontSize}`,
    `spacing-${design.spacing}`,
    `options-${design.optionLayout}`,
    `font-${design.fontFamily}`,
    `frame-${design.pageBorder}`,
    `bg-${design.paperBackground ?? "white"}`,
    `num-${design.numberStyle}`,
    `logo-${design.logoSize}`,
    design.columns === 2 ? "two-columns" : "",
    design.dividers ? "with-dividers" : "",
  ].join(" ")
  const resolvedQuestionGap =
    design.questionGap ??
    (design.spacing === "compact"
      ? 6
      : design.spacing === "relaxed"
        ? 20
        : 12)
  const paperStyle = {
    "--paper-accent": design.accent,
    "--wm-opacity": design.watermarkOpacity / 100,
    "--pad": `${((design.margin ?? 15) * PAGE_WIDTH) / 210}px`,
    "--q-gap": `${resolvedQuestionGap}px`,
  } as React.CSSProperties
  const questionItems = questions.filter((item) => !isContentType(item.type))
  let counter = 0
  const numbering = questions.map((item) =>
    isContentType(item.type) ? 0 : ++counter,
  )
  const gradeLevel = examMeta.grade.match(/\d+/)?.[0] ?? ""

  const hasLogo = Boolean(design.logo)
  const initials = examMeta.school
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0].toLocaleUpperCase("tr"))
    .join("")
  const crest = (
    <span className={`logo-slot ${hasLogo ? "has-image" : "monogram"}`}>
      {hasLogo ? (
        <img src={design.logo} alt="Okul logosu" />
      ) : (
        <b>{initials || "S"}</b>
      )}
    </span>
  )
  const logoCell = hasLogo ? crest : null
  const hasDuration = examMeta.showDuration !== false && examMeta.duration > 0
  const hasDate = examMeta.showDate !== false && Boolean(examMeta.date?.trim())
  const hasGrade = Boolean(examMeta.grade?.trim())
  const hasPoints =
    design.showPoints !== false &&
    examMeta.showPoints !== false &&
    totalPoints > 0
  const hasQuestionCount = questionItems.length > 0
  const hasSchool = design.showSchoolHeader && Boolean(examMeta.school?.trim())
  const yearLabel = examMeta.academicYear?.trim() || ""
  const schoolLine = [hasSchool ? examMeta.school.trim() : "", yearLabel]
    .filter(Boolean)
    .join(" · ")
  const institutionText = examMeta.institutionLabel?.trim() ?? ""
  const examLabel =
    examMeta.showExamPeriod !== false
      ? `${examMeta.term ?? "2"}. Dönem ${examMeta.examNo ?? "1"}. Yazılı`
      : ""
  const bookletBadge =
    design.booklet && design.booklet !== "none" ? (
      <span className="booklet-badge">
        <small>Kitapçık</small>
        <b>{design.booklet}</b>
      </span>
    ) : null
  const studentFields = (
    <div className="d-student">
      <label>
        <span>Adı Soyadı</span>
        <i />
      </label>
      <label>
        <span>Sınıf / No</span>
        <i />
      </label>
      {hasPoints && (
        <label className="d-score">
          <span>Puan</span>
          <i />
        </label>
      )}
    </div>
  )
  const examTitle =
    examMeta.headerTitle !== undefined
      ? examMeta.headerTitle.trim()
      : examMeta.subject?.trim()
        ? `${examMeta.subject} Dersi`
        : ""
  const examSubtitle =
    examMeta.headerSubtitle !== undefined
      ? examMeta.headerSubtitle.trim()
      : [examMeta.topic?.trim(), examLabel].filter(Boolean).join(" · ")
  const customBadge = examMeta.headerBadge?.trim() ?? ""
  const customInstruction =
    examMeta.showInstruction === false
      ? ""
      : examMeta.instructionText?.trim() ?? ""

  const watermark =
    design.watermark === "none" ? null : (
      <div className="paper-watermark" aria-hidden="true">
        {design.watermark === "logo" && design.logo ? (
          <img src={design.logo} alt="" />
        ) : (
          <span>{design.watermarkText}</span>
        )}
      </div>
    )

  const header = (
    <button
      className={`paper-header ${hasLogo ? "has-logo" : ""}`}
      type="button"
      onClick={onSelectExam}
      disabled={preview}
    >
      {design.template === "elegant" ? (
        <div className="d-head elegant-head">
          <div className="elegant-top">
            <div className="elegant-brand">
              {crest}
              <div>
                {schoolLine && <span className="d-school">{schoolLine}</span>}
                {examTitle && <h1>{examTitle}</h1>}
                {examSubtitle && <p className="d-sub">{examSubtitle}</p>}
              </div>
            </div>
            <div className="elegant-right">
              {bookletBadge}
              {(hasGrade || hasDuration || hasPoints) && (
                <div className="elegant-facts">
                  {hasGrade && <span>{examMeta.grade}</span>}
                  {hasDuration && <span>{examMeta.duration} dk</span>}
                  {hasPoints && <b>{totalPoints} p</b>}
                </div>
              )}
              {hasDate && <small>{examMeta.date}</small>}
            </div>
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "bold" ? (
        <div className="d-head bold-head">
          <div className="bold-banner">
            {crest}
            <div>
              {schoolLine && <span className="d-school">{schoolLine}</span>}
              {examTitle && <h1>{examTitle}</h1>}
              {examSubtitle && <p className="d-sub">{examSubtitle}</p>}
            </div>
            {(hasGrade || hasDuration || hasPoints || bookletBadge) && (
              <dl>
                {hasGrade && (
                  <div>
                    <dt>Sınıf</dt>
                    <dd>{examMeta.grade}</dd>
                  </div>
                )}
                {hasDuration && (
                  <div>
                    <dt>Süre</dt>
                    <dd>{examMeta.duration} dk</dd>
                  </div>
                )}
                {hasPoints && (
                  <div>
                    <dt>Toplam</dt>
                    <dd>{totalPoints} p</dd>
                  </div>
                )}
                {bookletBadge && (
                  <div className="bold-booklet">
                    <dt>Kitapçık</dt>
                    <dd>{design.booklet}</dd>
                  </div>
                )}
              </dl>
            )}
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "playful" ? (
        <div className="d-head playful-head">
          <div className="playful-card">
            {crest}
            <div>
              {hasSchool && <span className="d-school">{examMeta.school}</span>}
              {(examMeta.topic || examTitle) && <h1>{examMeta.topic || examTitle}</h1>}
              {[examMeta.subject, hasGrade ? examMeta.grade : "", hasDate ? examMeta.date : ""]
                .filter(Boolean)
                .join(" · ") && (
                <p className="d-sub">
                  {[examMeta.subject, hasGrade ? examMeta.grade : "", hasDate ? examMeta.date : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            {bookletBadge}
            <span className="playful-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "academic" ? (
        <div className="d-head academic-head">
          <div className="academic-grid">
            {crest}
            <div className="academic-center">
              {design.showSchoolHeader && (
                <>
                  {(institutionText || yearLabel) && (
                    <span className="d-school-top">
                      {[institutionText, yearLabel].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {hasSchool && <span className="d-school">{examMeta.school}</span>}
                </>
              )}
              {examTitle && <h1>{examTitle}</h1>}
              {examSubtitle && <p className="d-sub">{examSubtitle}</p>}
            </div>
            {(hasDate || hasDuration || hasGrade || bookletBadge) && (
              <table className="academic-info">
                <tbody>
                  {hasDate && (
                    <tr>
                      <th>Tarih</th>
                      <td>{examMeta.date}</td>
                    </tr>
                  )}
                  {hasDuration && (
                    <tr>
                      <th>Süre</th>
                      <td>{examMeta.duration} dk</td>
                    </tr>
                  )}
                  {hasGrade && (
                    <tr>
                      <th>Sınıf</th>
                      <td>{examMeta.grade}</td>
                    </tr>
                  )}
                  {bookletBadge && (
                    <tr>
                      <th>Kitapçık</th>
                      <td>{design.booklet}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "classic" ? (
        <div className="meb-head">
          <div
            className={`meb-grid ${hasLogo || bookletBadge ? "has-side" : ""}`}
          >
            <div className="meb-side">{logoCell}</div>
            <div className="meb-title">
              {design.showSchoolHeader && (
                <>
                  {yearLabel && (
                    <span className="meb-year">
                      {yearLabel} Eğitim-Öğretim Yılı
                    </span>
                  )}
                  {hasSchool && (
                    <span className="meb-school">
                      {examMeta.school.toLocaleUpperCase("tr")}
                    </span>
                  )}
                </>
              )}
              {(hasGrade || examMeta.subject || examTitle) && (
                <strong>
                  {examMeta.headerTitle !== undefined
                    ? examTitle
                    : `${gradeLevel ? `${gradeLevel}. Sınıf ` : ""}${examMeta.subject ? `${examMeta.subject} Dersi` : ""}`.trim()}
                </strong>
              )}
              {(examLabel || examMeta.topic) && (
                <span className="meb-exam">
                  {examLabel ? `${examLabel} Sınavı` : ""}
                  {examMeta.topic && <i>{examMeta.topic}</i>}
                </span>
              )}
            </div>
            <div className="meb-side end">{bookletBadge}</div>
          </div>
          {design.showStudentBox && (
            <table className="meb-info">
              <tbody>
                <tr>
                  <th>Adı Soyadı</th>
                  <td />
                  <th>Numarası</th>
                  <td className="narrow" />
                  {hasPoints && (
                    <td className="score-cell" rowSpan={2}>
                      <span>Puan</span>
                    </td>
                  )}
                </tr>
                <tr>
                  <th>Sınıfı</th>
                  <td>{hasGrade ? examMeta.grade : ""}</td>
                  <th>Tarih</th>
                  <td className="narrow">
                    {[hasDate ? examMeta.date : "", hasDuration ? `${examMeta.duration} dk` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
          {customInstruction && (
            <p className="meb-instruction">{customInstruction}</p>
          )}
        </div>
      ) : design.template === "lgs" ? (
        <div className="lgs-head">
          <div className="lgs-band">
            <span className="lgs-logo">{logoCell}</span>
            <span className="lgs-meta">
              {hasGrade && <b>{examMeta.grade}</b>}
              {hasDate ? examMeta.date : ""}
            </span>
            <strong>{(examMeta.subject || examTitle).toLocaleUpperCase("tr")}</strong>
            <span className="lgs-meta end">
              {hasQuestionCount && <b>{questionItems.length} soru</b>}
              {hasDuration ? `${examMeta.duration} dakika` : ""}
            </span>
            <span className="lgs-booklet">{bookletBadge}</span>
          </div>
          {(hasSchool || examMeta.topic || examLabel) && (
            <p className="lgs-school">
              {hasSchool && <span>{examMeta.school}</span>}
              {examMeta.topic && <span>{examMeta.topic}</span>}
              {examLabel && <span>{examLabel}</span>}
            </p>
          )}
          {design.showStudentBox && (
            <div className="lgs-student">
              <span>Adı Soyadı</span>
              <i />
              <span>Numarası</span>
              <i />
            </div>
          )}
          {customInstruction && (
            <p className="lgs-instr">
              <b>Açıklama</b>
              {customInstruction}
            </p>
          )}
        </div>
      ) : design.template === "tyt" ? (
        <div className="d-head tyt-head">
          <div className="tyt-ribbon-bar">
            {logoCell}
            {(customBadge || design.booklet !== "none") && (
              <span className="tyt-ribbon">
                {customBadge || `KİTAPÇIK ${design.booklet}`}
              </span>
            )}
            <span className="tyt-ribbon-topic">{examMeta.topic || examTitle}</span>
            <span className="tyt-ribbon-meta">
              {[
                hasGrade ? examMeta.grade : "",
                hasQuestionCount ? `${questionItems.length} Soru` : "",
                hasDuration ? `${examMeta.duration} dk` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          {(hasSchool || examMeta.subject || examTitle || hasDate) && (
            <div className="tyt-subbar">
              <span>{hasSchool ? examMeta.school : ""}</span>
              <strong>
                {examMeta.headerTitle !== undefined
                  ? examTitle
                  : examMeta.subject
                    ? `${examMeta.subject.toLocaleUpperCase("tr")} TESTİ`
                    : examTitle}
              </strong>
              <span>{hasDate ? examMeta.date : ""}</span>
            </div>
          )}
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "quiz" ? (
        <div className="d-head quiz-head">
          <div className="quiz-top-strip">
            {logoCell}
            {(customBadge || hasSchool) && (
              <div className="quiz-brand-pill">
                {customBadge || examMeta.school.toLocaleUpperCase("tr")}
              </div>
            )}
            <div className="quiz-segments" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          {(examMeta.subject || examMeta.topic) && (
            <div className="quiz-center-ribbon">
              <span>
                {[examMeta.subject?.toLocaleUpperCase("tr"), examMeta.topic?.trim()]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          )}
          {(hasGrade || hasDuration || hasPoints || bookletBadge) && (
            <div className="quiz-meta-line">
              {hasGrade && <span>{examMeta.grade}</span>}
              {hasDuration && <span>{examMeta.duration} dk</span>}
              {hasPoints && <b>{totalPoints} puan</b>}
              {bookletBadge}
            </div>
          )}
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "stem" ? (
        <div className="d-head stem-head">
          <div className="stem-box">
            {crest}
            <div className="stem-main">
              {schoolLine && <span className="d-school">{schoolLine}</span>}
              {examTitle && <h1>{examTitle}</h1>}
              {examSubtitle && <p className="d-sub">{examSubtitle}</p>}
            </div>
            {(bookletBadge || hasGrade || hasDuration || hasPoints) && (
              <div className="stem-meta">
                {bookletBadge}
                {hasGrade && <span>Sınıf: {examMeta.grade}</span>}
                {hasDuration && <span>Süre: {examMeta.duration} dk</span>}
                {hasPoints && <span>Toplam: {totalPoints} p</span>}
              </div>
            )}
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "workbook" ? (
        <div className="d-head workbook-head">
          <div className="workbook-header-row">
            <div className="workbook-header-left">
              {customBadge && (
                <span className="workbook-tag">{customBadge}</span>
              )}
              {(examMeta.topic || examTitle) && <h1>{examMeta.topic || examTitle}</h1>}
              {[examMeta.subject, hasGrade ? examMeta.grade : "", hasSchool ? examMeta.school : ""]
                .filter(Boolean)
                .join(" · ") && (
                <p>
                  {[examMeta.subject, hasGrade ? examMeta.grade : "", hasSchool ? examMeta.school : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            <div className="workbook-side">
              {bookletBadge}
              {logoCell}
            </div>
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "literature" ? (
        <div className="d-head literature-head">
          <div className="literature-top">
            {logoCell}
            <div className="literature-titles">
              {schoolLine && <span className="d-school">{schoolLine}</span>}
              {examTitle && <h1>{examTitle}</h1>}
              {examSubtitle && <p className="d-sub">{examSubtitle}</p>}
            </div>
            {(bookletBadge || hasGrade || hasDuration || hasPoints) && (
              <div className="literature-meta">
                {bookletBadge}
                {hasGrade && <span>{examMeta.grade}</span>}
                {(hasDuration || hasPoints) && (
                  <span>
                    {[hasDuration ? `${examMeta.duration} dk` : "", hasPoints ? `${totalPoints} p` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </div>
            )}
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "olympiad" ? (
        <div className="d-head olympiad-head">
          <div className="olympiad-booklet-strip" aria-hidden="true">
            <span>{design.booklet !== "none" ? design.booklet : "★"}</span>
            <span>{design.booklet !== "none" ? design.booklet : "★"}</span>
            <span>{design.booklet !== "none" ? design.booklet : "★"}</span>
            <span>{design.booklet !== "none" ? design.booklet : "★"}</span>
            <span>{design.booklet !== "none" ? design.booklet : "★"}</span>
          </div>
          <div className="olympiad-split-bar">
            {logoCell}
            <strong>{examMeta.subject || examTitle}</strong>
            <span>{examMeta.topic || examLabel}</span>
            <b>
              {[hasQuestionCount ? `${questionItems.length} Soru` : "", hasDuration ? `${examMeta.duration} dk` : ""]
                .filter(Boolean)
                .join(" · ")}
            </b>
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : design.template === "lecture" ? (
        <div className="d-head lecture-head">
          <div className="lecture-top">
            {logoCell && <div className="lecture-logo">{logoCell}</div>}
            <div className="lecture-bars">
              <div className="lecture-pill-solid">
                {examMeta.topic || examTitle || examMeta.subject || "\u00a0"}
              </div>
              <div className="lecture-pill-outline">
                {[schoolLine, examMeta.subject, hasGrade ? examMeta.grade : "", hasDate ? examMeta.date : ""]
                  .filter(Boolean)
                  .join(" · ") || "\u00a0"}
              </div>
            </div>
            {bookletBadge}
          </div>
          {design.showStudentBox && studentFields}
        </div>
      ) : (
        <div className="min-head">
          <div className="min-top">
            <div className="min-titles">
              {schoolLine && <span className="min-school">{schoolLine}</span>}
              <h1>{examMeta.subject || examTitle}</h1>
              {(examMeta.topic || hasGrade) && (
                <p>
                  {[examMeta.topic, hasGrade ? examMeta.grade : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
            {(bookletBadge || logoCell) && (
              <div className="min-side">
                {bookletBadge}
                {logoCell}
              </div>
            )}
          </div>
          {design.showStudentBox && (
            <div className="min-student">
              <span>Adı Soyadı</span>
              <i />
              <span>Sınıf / No</span>
              <i className="short" />
              {hasDate && (
                <>
                  <span>Tarih</span>
                  <b>{examMeta.date}</b>
                </>
              )}
            </div>
          )}
          {(customInstruction || hasDuration || hasPoints) && (
            <div className="min-note">
              <span>{customInstruction}</span>
              {(hasDuration || hasPoints) && (
                <strong>
                  {[hasDuration ? `${examMeta.duration} dakika` : "", hasPoints ? `${totalPoints} puan` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </strong>
              )}
            </div>
          )}
        </div>
      )}
    </button>
  )

  const runningHead = (
    <div className="paper-running-head">
      <span>
        {[examMeta.subject, examMeta.topic].filter(Boolean).join(" · ")}
      </span>
      <span>
        {[hasGrade ? examMeta.grade : "", bookletBadge ? `Kitapçık ${design.booklet}` : ""]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </div>
  )

  const closing =
    questions.length > 0 && design.showSignature ? (
      <div className="paper-closing">
        <div className="paper-signature">
          <span className="sig-name">
            {examMeta.teacher?.trim() || "\u00a0"}
          </span>
          <i />
          <span className="sig-role">Ders Öğretmeni</span>
        </div>
      </div>
    ) : null

  const answerPages = (() => {
    const result: typeof questionItems[] = []
    let page: typeof questionItems = []
    let used = 0

    questionItems.forEach((question) => {
      const answer = question.correctAnswer?.trim() || "—"
      const weight = Math.min(
        4,
        Math.max(
          1,
          question.type === "classic" ? 2 : Math.ceil(answer.length / 65),
        ),
      )
      if (page.length > 0 && used + weight > 14) {
        result.push(page)
        page = []
        used = 0
      }
      page.push(question)
      used += weight
    })

    if (page.length > 0 || result.length === 0) result.push(page)
    return result
  })()

  const answerKeyLogo = ["elegant", "bold", "playful", "academic"].includes(
    design.template,
  )
    ? crest
    : logoCell

  const renderQuestion = (question: Question, index: number) => (
    <div
      data-m="q"
      className={`paper-question ${
        selectedQuestionId === question.id ? "selected" : ""
      } ${draggedId === question.id ? "is-dragging" : ""} ${
        dragOverId === question.id && draggedId !== question.id
          ? "is-drag-over"
          : ""
      } block-${question.type} ${
        isContentType(question.type) ? "is-content" : ""
      }`}
      key={question.id}
      draggable={!preview && Boolean(onReorder)}
      onDragStart={(event) => {
        if (preview || !onReorder) return
        setDraggedId(question.id)
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", String(question.id))
      }}
      onDragOver={(event) => {
        if (preview || !onReorder || draggedId === null) return
        event.preventDefault()
        event.dataTransfer.dropEffect = "move"
        if (dragOverId !== question.id) setDragOverId(question.id)
      }}
      onDragLeave={() => {
        if (dragOverId === question.id) setDragOverId(null)
      }}
      onDrop={(event) => {
        if (preview || !onReorder) return
        event.preventDefault()
        if (draggedId !== null && draggedId !== question.id) {
          onReorder(draggedId, question.id)
        }
        setDraggedId(null)
        setDragOverId(null)
      }}
      onDragEnd={() => {
        setDraggedId(null)
        setDragOverId(null)
      }}
      onClick={() => !preview && onSelectQuestion(question.id)}
      role={preview ? undefined : "button"}
      tabIndex={preview ? undefined : 0}
      onKeyDown={(event) => {
        if (!preview && (event.key === "Enter" || event.key === " ")) {
          onSelectQuestion(question.id)
        }
      }}
    >
      {!preview && (
        <div className="question-actions">
          <GripVertical
            size={16}
            className="drag-icon"
            aria-label="Sürükleyerek sırala"
          />
          <button
            type="button"
            aria-label="Soruyu yukarı taşı"
            disabled={index === 0}
            onClick={(event) => {
              event.stopPropagation()
              onMove(question.id, -1)
            }}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            aria-label="Soruyu aşağı taşı"
            disabled={index === questions.length - 1}
            onClick={(event) => {
              event.stopPropagation()
              onMove(question.id, 1)
            }}
          >
            <ArrowDown size={14} />
          </button>
          <button
            type="button"
            aria-label="Soruyu çoğalt"
            onClick={(event) => {
              event.stopPropagation()
              onDuplicate(question.id)
            }}
          >
            <Copy size={14} />
          </button>
          <button
            type="button"
            aria-label="Soruyu sil"
            onClick={(event) => {
              event.stopPropagation()
              onDelete(question.id)
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
      {isContentType(question.type) ? (
        <ContentBlockView block={question} />
      ) : (
        <div className="question-line">
          <span className="question-number">
            {design.numberStyle === "paren"
              ? `${numbering[index]})`
              : design.numberStyle === "pill"
                ? `Soru ${numbering[index]}`
                : design.numberStyle === "plain" ||
                    design.numberStyle === "underline"
                  ? `${numbering[index]}.`
                  : numbering[index]}
          </span>
          <div className="question-content">
            {question.lead && (
              <p
                className="question-lead"
                style={{
                  color: question.leadColor || undefined,
                }}
              >
                <MathText text={question.lead} />
              </p>
            )}
            {question.image && (
              <img
                className={`question-image size-${question.imageSize ?? "medium"}${
                  question.imageRawWidth && question.sourceFontPx
                    ? " auto-font-sized"
                    : question.imageScale !== undefined
                      ? " has-img-scale"
                      : ""
                }`}
                style={
                  question.imageRawWidth && question.sourceFontPx
                    ? ({
                        "--img-ratio":
                          question.imageRawWidth / question.sourceFontPx,
                        "--img-scale": (question.imageScale ?? 100) / 100,
                      } as React.CSSProperties)
                    : question.imageScale !== undefined
                      ? ({
                          "--img-scale": (question.imageScale ?? 100) / 100,
                        } as React.CSSProperties)
                      : undefined
                }
                src={question.image}
                alt=""
                onLoad={() => setImagesLoaded((count) => count + 1)}
              />
            )}
            {question.subText && (
              <p
                className="question-subtext"
                style={{
                  color: question.subTextColor || undefined,
                }}
              >
                <MathText text={question.subText} />
              </p>
            )}
            {question.prompt.trim().length > 0 && (
              <p
                style={{
                  color: question.promptColor || undefined,
                  fontWeight:
                    question.promptBold === true ||
                    (question.promptBold !== false &&
                      Boolean(question.image || question.subText || question.lead))
                      ? 700
                      : undefined,
                }}
              >
                <MathText text={question.prompt} />
              </p>
            )}
            {question.type === "multiple" && question.options && (
              <div
                className={`paper-options ${
                  question.options.length === 5 ? "has-5 " : ""
                }${
                  question.optionLayout === "grid"
                    ? "layout-grid"
                    : question.optionLayout === "inline"
                      ? "layout-inline"
                      : question.optionLayout === "list"
                        ? "layout-list"
                        : question.options.some(
                              (option) =>
                                option.length > (design.columns === 2 ? 18 : 34),
                            )
                          ? "is-long"
                          : ""
                }`}
              >
                {question.options.map((option, optionIndex) => (
                  <span key={`${question.id}-${optionIndex}`}>
                    <b>{String.fromCharCode(65 + optionIndex)}</b>
                    <MathText text={option} />
                  </span>
                ))}
              </div>
            )}
            {question.type === "trueFalse" && (
              <div className="true-false-options">
                <span>Doğru</span>
                <span>Yanlış</span>
              </div>
            )}
            {question.type === "fillBlank" && (
              <div className="answer-line short" />
            )}
            {question.type === "classic" && (
              <div className="classic-answer-lines">
                <i />
                <i />
                <i />
              </div>
            )}
            {question.solutionSpace && question.solutionSpace !== "none" && (
              <div
                className={`question-solution-space space-${question.solutionSpace}`}
                style={{ minHeight: `${question.solutionHeight ?? 76}px` }}
              >
                <span>Çözüm:</span>
              </div>
            )}
          </div>
          {design.showPoints && (
            <span className="question-points">({question.points} p.)</span>
          )}
        </div>
      )}
    </div>
  )

  const inlineOpticalForm =
    showOpticalForm && questionItems.length > 0 && !maxPages ? (
      <div className="inline-optical-form" data-m="optical">
        <div className="inline-optical-head">
          <strong>Optik Cevap Formu</strong>
          {design.booklet !== "none" && <span>Kitapçık {design.booklet}</span>}
        </div>
        <div className="inline-optical-rows">
          {questionItems.map((question, idx) => {
            const bubbleLetters =
              question.type === "trueFalse"
                ? ["D", "Y"]
                : ["A", "B", "C", "D", "E"]
            return (
              <div className="inline-optical-row" key={question.id}>
                <span className="inline-optical-num">{idx + 1}.</span>
                <div className="inline-optical-bubbles">
                  {bubbleLetters.map((letter) => (
                    <span className="inline-optical-bubble" key={letter}>
                      {letter}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    ) : null

  const measureRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<PaperPage[]>([
    { cols: [questions.map((_, index) => index)] },
  ])
  const [fitZoom, setFitZoom] = useState(1)
  const [fontsReady, setFontsReady] = useState(0)
  const [imagesLoaded, setImagesLoaded] = useState(0)

  useEffect(() => {
    document.fonts?.ready.then(() => setFontsReady((value) => value + 1))
  }, [])

  useLayoutEffect(() => {
    const root = measureRef.current
    if (!root) return
    const article = root.querySelector("article")
    if (!article) return
    const outer = (element: Element | null) => {
      if (!element) return 0
      const style = getComputedStyle(element)
      return (
        (element as HTMLElement).offsetHeight +
        parseFloat(style.marginTop) +
        parseFloat(style.marginBottom)
      )
    }
    const articleStyle = getComputedStyle(article)
    const body =
      PAGE_HEIGHT -
      parseFloat(articleStyle.paddingTop) -
      parseFloat(articleStyle.paddingBottom)
    const column = root.querySelector(".paper-col")
    const gap = column ? parseFloat(getComputedStyle(column).rowGap) || 0 : 0
    const heights = Array.from(root.querySelectorAll("[data-m='q']")).map(outer)
    const columnCount = design.columns === 2 ? 2 : 1
    const emptyCols = () =>
      Array.from({ length: columnCount }, () => [] as number[])

    const result: PaperPage[] = []
    let current: PaperPage = { cols: emptyCols() }
    let used = Array(columnCount).fill(0) as number[]
    let col = 0
    let capacity = body - outer(root.querySelector("[data-m='header']"))
    const runningCapacity =
      body - outer(root.querySelector("[data-m='running']"))

    heights.forEach((height, index) => {
      let need = used[col] === 0 ? height : height + gap
      if (used[col] > 0 && used[col] + need > capacity) {
        if (col < columnCount - 1) {
          col += 1
        } else {
          result.push(current)
          current = { cols: emptyCols() }
          used = Array(columnCount).fill(0) as number[]
          col = 0
          capacity = runningCapacity
        }
        need = height
      }
      current.cols[col].push(index)
      used[col] += need
    })

    const opticalHeight = outer(root.querySelector("[data-m='optical']"))
    if (opticalHeight > 0) {
      const targetCol = columnCount - 1
      if (col < targetCol) {
        col = targetCol
      }
      const need = used[col] === 0 ? opticalHeight : opticalHeight + gap
      if (used[col] > 0 && used[col] + need > capacity) {
        result.push(current)
        current = { cols: emptyCols() }
        used = Array(columnCount).fill(0) as number[]
        col = targetCol
        capacity = runningCapacity
      }
      current.cols[targetCol].push(-1)
      used[targetCol] += used[targetCol] === 0 ? opticalHeight : opticalHeight + gap
    }

    const closingHeight = outer(root.querySelector("[data-m='closing']"))
    if (closingHeight > 0 && (heights.length > 0 || opticalHeight > 0)) {
      const lastUsed = Math.max(...used)
      if (lastUsed + closingHeight > capacity) {
        result.push(current)
        current = { cols: emptyCols() }
      }
    }

    result.push(current)

    setPages((previous) =>
      JSON.stringify(previous) === JSON.stringify(result) ? previous : result,
    )
  }, [questions, design, examMeta, totalPoints, showOpticalForm, maxPages, fontsReady, imagesLoaded])

  useEffect(() => {
    if (thumbnailWidth) return
    const viewport = viewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(([entry]) => {
      setFitZoom(Math.min(1, entry.contentRect.width / PAGE_WIDTH))
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [thumbnailWidth])

  const effectiveZoom = Math.max(0.15, Math.min(2.2, fitZoom * zoomScale))
  const thumbnailHeight = thumbnailWidth
    ? Math.round((thumbnailWidth * PAGE_HEIGHT) / PAGE_WIDTH)
    : undefined
  const thumbnailScale = thumbnailWidth ? thumbnailWidth / PAGE_WIDTH : undefined

  const renderColumns = (cols: number[][]) => (
    <div className="paper-questions">
      {cols.map((indices, colIndex) => (
        <div className="paper-col" key={colIndex}>
          {indices
            .filter((index) => index === -1 || index < questions.length)
            .map((index) =>
              index === -1 ? (
                <div className="inline-optical-slot" key="inline-optical-slot">
                  {inlineOpticalForm}
                </div>
              ) : (
                renderQuestion(questions[index], index)
              ),
            )}
        </div>
      ))}
    </div>
  )

  return (
    <div
      className={`paper-viewport${zoomScale > 1 ? " is-zoomed" : ""}`}
      ref={viewportRef}
      style={
        thumbnailWidth && thumbnailHeight
          ? {
              width: thumbnailWidth,
              height: thumbnailHeight,
              overflow: "hidden",
              position: "relative",
            }
          : undefined
      }
    >
      <div
        className="paper-stack"
        style={
          thumbnailScale
            ? {
                position: "absolute",
                top: 0,
                left: 0,
                width: PAGE_WIDTH,
                height: PAGE_HEIGHT,
                margin: 0,
                gap: 0,
                transform: `scale(${thumbnailScale})`,
                transformOrigin: "top left",
              }
            : { zoom: effectiveZoom }
        }
      >
        {pages.slice(0, maxPages).map((page, pageIndex) => (
          <div
            className="paper-page-wrap"
            key={pageIndex}
            style={thumbnailWidth ? { display: "block" } : undefined}
          >
            {!thumbnailWidth && (
              <div className="page-label">
                Sayfa {pageIndex + 1} / {pages.length}
              </div>
            )}
            <article className={paperClass} style={paperStyle} lang="tr">
              {watermark}
              {pageIndex === 0 ? header : runningHead}
              {questions.length === 0
                ? pageIndex === 0 && (
                    <div className="paper-questions">
                      <div className="paper-empty">
                        <FileText size={28} />
                        <strong>Henüz soru veya içerik eklenmedi</strong>
                        <span>
                          Sol panelden bir öğe ekleyerek ya da aşağıdaki kısayollardan başlayın.
                        </span>
                        {!preview &&
                          (onQuickAddQuestion ||
                            onQuickImportPdf ||
                            onQuickOpenBank) && (
                            <div className="paper-empty-actions">
                              {onQuickAddQuestion && (
                                <button
                                  type="button"
                                  onClick={onQuickAddQuestion}
                                >
                                  <Plus size={13} />
                                  Soru ekle
                                </button>
                              )}
                              {onQuickImportPdf && (
                                <button
                                  type="button"
                                  onClick={onQuickImportPdf}
                                >
                                  <UploadCloud size={13} />
                                  PDF'den kırp
                                </button>
                              )}
                              {onQuickOpenBank && (
                                <button type="button" onClick={onQuickOpenBank}>
                                  <BookOpen size={13} />
                                  Bankadan seç
                                </button>
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  )
                : renderColumns(page.cols)}
              {pageIndex === pages.length - 1 && closing}
              <footer className="paper-footer">
                {design.template === "lecture" ? (
                  <div className="lecture-footer-bar">
                    <span className="lecture-page-diamond">
                      <b>{pageIndex + 1}</b>
                    </span>
                  </div>
                ) : (
                  <>
                    <span>
                      {design.template === "lgs" && pageIndex < pages.length - 1
                        ? "Diğer sayfaya geçiniz."
                        : design.footerNote}
                    </span>
                    <span className="paper-page-pill">
                      {pageIndex + 1} / {pages.length}
                    </span>
                  </>
                )}
              </footer>
            </article>
          </div>
        ))}

        {showAnswerKey && !maxPages && (
          <div className="paper-page-wrap" key="answers-0">
            <div className="page-label">Cevap anahtarı</div>
            <article
              className={`${paperClass} answer-key-paper`}
              style={paperStyle}
              lang="tr"
            >
              {watermark}
              <header className="answer-key-header">
                {answerKeyLogo && (
                  <div className="answer-key-logo">{answerKeyLogo}</div>
                )}
                <div className="answer-key-title">
                  {design.showSchoolHeader && <span>{examMeta.school}</span>}
                  <h1>
                    Cevap Anahtarı
                    {design.booklet !== "none"
                      ? ` (${design.booklet} Kitapçığı)`
                      : ""}
                  </h1>
                  <p>
                    {examMeta.subject} · {examMeta.topic} · {examMeta.grade}
                  </p>
                </div>
                <div className="answer-key-meta">
                  <span>{examLabel}</span>
                  <b>{questionItems.length} soru</b>
                  <strong>{totalPoints} puan</strong>
                </div>
              </header>

              {questionItems.length === 0 ? (
                <div className="answer-key-empty">
                  Cevabı gösterilecek soru bulunmuyor.
                </div>
              ) : (
                <div className="ak-body">
                  {(() => {
                    const indexed = questionItems.map((q, idx) => ({
                      q,
                      num: idx + 1,
                      ans: q.correctAnswer?.trim() || "—",
                    }))
                    const shortItems = indexed.filter(
                      (item) =>
                        item.q.type !== "classic" && item.ans.length <= 16,
                    )
                    const longItems = indexed.filter(
                      (item) =>
                        item.q.type === "classic" || item.ans.length > 16,
                    )
                    return (
                      <>
                        {shortItems.length > 0 && (
                          <section className="ak-section">
                            <h2 className="ak-section-title">
                              Hızlı Kontrol Tablosu
                            </h2>
                            <div className="ak-quick-grid">
                              {shortItems.map((item) => (
                                <div className="ak-quick-cell" key={item.q.id}>
                                  <span className="ak-qnum">{item.num}</span>
                                  <strong className="ak-qans">
                                    <MathText text={item.ans} />
                                  </strong>
                                  <small>{item.q.points}p</small>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                        {longItems.length > 0 && (
                          <section className="ak-section">
                            <h2 className="ak-section-title">
                              Açık Uçlu / Çözümlü Cevaplar
                            </h2>
                            <div className="ak-long-list">
                              {longItems.map((item) => (
                                <div className="ak-long-row" key={item.q.id}>
                                  <span className="ak-qnum">{item.num}</span>
                                  <div className="ak-long-text">
                                    <p>
                                      <MathText text={item.ans} />
                                    </p>
                                    {item.q.type === "classic" &&
                                    item.q.rubric &&
                                    item.q.rubric.length > 0 ? (
                                      <ul className="ak-rubric-list">
                                        {item.q.rubric.map((r) => (
                                          <li key={r.id}>
                                            <span>{r.label}</span>
                                            <strong>{r.points} p</strong>
                                          </li>
                                        ))}
                                      </ul>
                                    ) : null}
                                  </div>
                                  <strong className="ak-long-pts">
                                    {item.q.points} p
                                  </strong>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}
                      </>
                    )
                  })()}
                </div>
              )}

              <div className="answer-key-summary">
                <span>Toplam değerlendirme puanı</span>
                <strong>{totalPoints}</strong>
              </div>

              <footer className="paper-footer answer-key-footer">
                <span>Öğretmen nüshası · {yearLabel}</span>
                <span>Cevap anahtarı</span>
              </footer>
            </article>
          </div>
        )}
      </div>

      <div className="paper-measure" ref={measureRef} aria-hidden="true" inert>
        <article className={paperClass} style={paperStyle} lang="tr">
          <div data-m="header">{header}</div>
          <div data-m="running">{runningHead}</div>
          <div className="paper-questions">
            <div className="paper-col">
              {questions.map((question, index) =>
                renderQuestion(question, index),
              )}
              {inlineOpticalForm}
            </div>
          </div>
          {closing && <div data-m="closing">{closing}</div>}
        </article>
      </div>
    </div>
  )
}
