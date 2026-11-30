import {
  ArrowLeft,
  Check,
  Paintbrush,
  Palette,
  Plus,
  Save,
  Star,
  Trash2,
} from "lucide-react"
import { type ReactNode, useEffect, useMemo, useState } from "react"
import {
  listUserTemplates,
  saveUserTemplates,
  syncToExactNativeSqlite,
  type StoredCustomTemplate,
} from "../services/db"
import PageHeader from "./PageHeader"

export const fontOptions = [
  { value: "sans", label: "Inter" },
  { value: "roboto", label: "Roboto" },
  { value: "openSans", label: "Open Sans" },
  { value: "lato", label: "Lato" },
  { value: "montserrat", label: "Montserrat" },
  { value: "poppins", label: "Poppins" },
  { value: "raleway", label: "Raleway" },
  { value: "dmSans", label: "DM Sans" },
  { value: "workSans", label: "Work Sans" },
  { value: "sourceSans", label: "Source Sans 3" },
  { value: "firaSans", label: "Fira Sans" },
  { value: "ubuntu", label: "Ubuntu" },
  { value: "rubik", label: "Rubik" },
  { value: "rounded", label: "Nunito" },
  { value: "quicksand", label: "Quicksand" },
  { value: "fredoka", label: "Fredoka" },
  { value: "serif", label: "Libre Baskerville" },
  { value: "merriweather", label: "Merriweather" },
  { value: "lora", label: "Lora" },
  { value: "playfair", label: "Playfair Display" },
  { value: "cormorant", label: "Cormorant Garamond" },
  { value: "oswald", label: "Oswald" },
  { value: "bebas", label: "Bebas Neue" },
  { value: "josefin", label: "Josefin Sans" },
  { value: "caveat", label: "Caveat" },
  { value: "patrickHand", label: "Patrick Hand" },
] as const

export type PaperFont = typeof fontOptions[number]["value"]

export type TemplateDesign = {
  template:
    | "classic"
    | "lgs"
    | "modern"
    | "minimal"
    | "elegant"
    | "bold"
    | "playful"
    | "academic"
    | "tyt"
    | "quiz"
    | "stem"
    | "workbook"
    | "literature"
    | "olympiad"
    | "lecture"
  fontSize: "small" | "normal" | "large"
  spacing: "compact" | "normal" | "relaxed"
  columns: 1 | 2
  optionLayout: "grid" | "inline" | "list"
  accent: string
  showSchoolHeader: boolean
  showStudentBox: boolean
  showPoints: boolean
  footerNote: string
  logo: string
  watermark: "none" | "text" | "logo"
  watermarkText: string
  watermarkOpacity: number
  fontFamily: PaperFont
  pageBorder:
    | "none"
    | "thin"
    | "double"
    | "rounded"
    | "dashed"
    | "corners"
    | "topBottom"
  paperBackground?: "white" | "cream" | "grid" | "dots" | "lined" | "softTint"
  numberStyle:
    | "plain"
    | "circle"
    | "outlineCircle"
    | "box"
    | "outlineBox"
    | "pill"
    | "paren"
    | "underline"
    | "ribbon"
  dividers: boolean
  logoSize: "small" | "medium" | "large"
  /** Page margin in millimetres (A4 = 210 mm wide). */
  margin: number
  /** Vertical gap between questions in pixels. */
  questionGap?: number
  /** Teacher name and signature line on the last page. */
  showSignature: boolean
  /** Booklet type badge (LGS style A / B). */
  booklet: "none" | "A" | "B"
}

export type TemplateItem = {
  id: string
  name: string
  category: "Yazılı" | "Test" | "Çalışma kâğıdı" | "Konu anlatımı" | "Şablonlarım"
  description: string
  features: string[]
  design: TemplateDesign
}

export const baseDesign: TemplateDesign = {
  template: "classic",
  fontSize: "normal",
  spacing: "normal",
  columns: 1,
  optionLayout: "grid",
  accent: "#1f2937",
  showSchoolHeader: true,
  showStudentBox: true,
  showPoints: true,
  footerNote: "Başarılar dilerim.",
  logo: "",
  watermark: "none",
  watermarkText: "ÖRNEKTİR",
  watermarkOpacity: 7,
  fontFamily: "sans",
  pageBorder: "none",
  paperBackground: "white",
  numberStyle: "plain",
  dividers: false,
  logoSize: "medium",
  margin: 15,
  showSignature: false,
  booklet: "none",
}

const base = baseDesign

export type DocumentCategory =
  | "Yazılı"
  | "Test"
  | "Çalışma kâğıdı"
  | "Konu anlatımı"

export const documentCategories: DocumentCategory[] = [
  "Yazılı",
  "Test",
  "Çalışma kâğıdı",
  "Konu anlatımı",
]

type TemplateStyleDef = {
  key: Exclude<TemplateDesign["template"], "modern">
  label: string
  feature: string
  accent: string
  fontFamily?: PaperFont
  pageBorder?: TemplateDesign["pageBorder"]
  numberStyle?: TemplateDesign["numberStyle"]
  dividers?: boolean
  logoSize?: TemplateDesign["logoSize"]
  showSchoolHeader?: boolean
  yaziliSpacing?: TemplateDesign["spacing"]
  lectureColumns?: 1 | 2
}

const templateStyleDefs: TemplateStyleDef[] = [
  {
    key: "classic",
    label: "MEB Resmî",
    feature: "Resmî okul başlığı ve çerçeveli tablo",
    accent: "#1f2937",
    fontFamily: "sans",
  },
  {
    key: "bold",
    label: "Kurumsal",
    feature: "Koyu renkli kurumsal başlık bandı",
    accent: "#1e3a8a",
    numberStyle: "box",
    dividers: true,
  },
  {
    key: "academic",
    label: "Akademik",
    feature: "Üç sütunlu akademik başlık ve ince çerçeve",
    accent: "#0f172a",
    fontFamily: "serif",
    pageBorder: "thin",
    dividers: true,
  },
  {
    key: "elegant",
    label: "Zarif",
    feature: "Ortalı arma, serif başlık ve çift çerçeve",
    accent: "#7c2d12",
    fontFamily: "serif",
    pageBorder: "double",
    logoSize: "large",
    lectureColumns: 1,
  },
  {
    key: "literature",
    label: "Edebiyat / Sözel",
    feature: "Editöryal sözel başlık ve rahat okuma aralığı",
    accent: "#9a3412",
    fontFamily: "serif",
    dividers: true,
    yaziliSpacing: "relaxed",
    lectureColumns: 1,
  },
  {
    key: "lgs",
    label: "LGS Tipi",
    feature: "Merkezi sınav ders bandı ve kitapçık üst şeridi",
    accent: "#1f2937",
  },
  {
    key: "tyt",
    label: "YKS / Deneme",
    feature: "Oturum ve kitapçık şeritli keskin başlık",
    accent: "#1d4ed8",
    numberStyle: "box",
  },
  {
    key: "quiz",
    label: "Kısa Sınav (Quiz)",
    feature: "Kompakt kurdele başlık ve daire numaralar",
    accent: "#0e7490",
    numberStyle: "circle",
  },
  {
    key: "olympiad",
    label: "Olimpiyat / Seçme",
    feature: "Seçme sınav çift çizgili prestijli başlık",
    accent: "#b45309",
    pageBorder: "thin",
    numberStyle: "box",
  },
  {
    key: "stem",
    label: "Fen / STEM Teknik",
    feature: "Sol vurgu şeritli teknik başlık",
    accent: "#126b57",
    fontFamily: "firaSans",
    dividers: true,
  },
  {
    key: "playful",
    label: "Etkinlik",
    feature: "Yuvarlak yazı tipi ve sıcak başlık kartı",
    accent: "#c2410c",
    fontFamily: "rounded",
    numberStyle: "circle",
  },
  {
    key: "workbook",
    label: "Fasikül",
    feature: "Konu odaklı fasikül başlık kartı",
    accent: "#7c3aed",
  },
  {
    key: "minimal",
    label: "Sade / Minimal",
    feature: "Dikkat dağıtmayan sade ve temiz başlık",
    accent: "#126b57",
    showSchoolHeader: false,
    lectureColumns: 1,
  },
  {
    key: "lecture",
    label: "Ders Föyü",
    feature: "Kapsül başlık ve alt sayfa numara şeridi",
    accent: "#7e74b5",
    numberStyle: "circle",
    dividers: true,
  },
]

const buildStyleDesign = (s: TemplateStyleDef): TemplateDesign => ({
  ...base,
  template: s.key,
  accent: s.accent,
  fontFamily: s.fontFamily ?? base.fontFamily,
  pageBorder: s.pageBorder ?? base.pageBorder,
  numberStyle: s.numberStyle ?? base.numberStyle,
  dividers: s.dividers ?? base.dividers,
  logoSize: s.logoSize ?? base.logoSize,
  showSchoolHeader: s.showSchoolHeader ?? base.showSchoolHeader,
})

const buildVariantForCategory = (
  s: TemplateStyleDef,
  docCat: DocumentCategory,
): TemplateItem => {
  const styleBase = buildStyleDesign(s)
  if (docCat === "Yazılı") {
    return {
      id: `${s.key}-yazili`,
      name: `${s.label} Yazılı`,
      category: "Yazılı",
      description: `${s.label} tasarımında dönem yazılısı düzeni.`,
      features: [
        s.feature,
        "Öğrenci bilgisi ve puan kutusu",
        "Öğretmen imza alanı",
      ],
      design: {
        ...styleBase,
        columns: 1,
        fontSize: "normal",
        spacing: s.yaziliSpacing ?? "normal",
        optionLayout: "grid",
        showPoints: true,
        showSignature: true,
        showStudentBox: true,
        booklet: "none",
        footerNote: "Başarılar dilerim.",
      },
    }
  }
  if (docCat === "Test") {
    return {
      id: `${s.key}-test`,
      name: `${s.label} Test`,
      category: "Test",
      description: `${s.label} tasarımında çift sütunlu çoktan seçmeli test.`,
      features: [
        s.feature,
        "Çift sütunlu kompakt test yerleşimi",
        "Kitapçık rozeti",
      ],
      design: {
        ...styleBase,
        columns: 2,
        fontSize: "small",
        spacing: "compact",
        optionLayout: "list",
        showPoints: false,
        showSignature: false,
        showStudentBox: true,
        booklet: "A",
        footerNote: "Başarılar dileriz.",
      },
    }
  }
  if (docCat === "Çalışma kâğıdı") {
    return {
      id: `${s.key}-calisma`,
      name: `${s.label} Çalışma Kâğıdı`,
      category: "Çalışma kâğıdı",
      description: `${s.label} tasarımında ödev ve etkinlik çalışma kâğıdı.`,
      features: [
        s.feature,
        "Geniş satır aralığı ve çözüm boşluğu",
        "Puansız alıştırma düzeni",
      ],
      design: {
        ...styleBase,
        columns: 1,
        fontSize: "normal",
        spacing: "relaxed",
        optionLayout: "grid",
        showPoints: false,
        showSignature: false,
        showStudentBox: true,
        booklet: "none",
        footerNote: "Kolay gelsin!",
      },
    }
  }
  const cols = s.lectureColumns ?? 2
  return {
    id: `${s.key}-konu`,
    name: `${s.label} Konu Anlatımı`,
    category: "Konu anlatımı",
    description: `${s.label} tasarımında tanım, bilgi ve örnekli konu anlatım föyü.`,
    features: [
      s.feature,
      "Tanım, bilgi ve çözümlü örnek blokları",
      "Öğrenci kutusuz temiz konu anlatımı",
    ],
    design: {
      ...styleBase,
      columns: cols,
      fontSize: cols === 2 ? "small" : "normal",
      spacing: cols === 2 ? "normal" : "relaxed",
      optionLayout: "grid",
      showPoints: false,
      showSignature: false,
      showStudentBox: false,
      booklet: "none",
      dividers: s.dividers ?? cols === 2,
      footerNote: "Ders notu — tekrar etmeyi unutma.",
    },
  }
}

export const builtInTemplates: TemplateItem[] = documentCategories.flatMap(
  (docCat) => templateStyleDefs.map((styleDef) => buildVariantForCategory(styleDef, docCat)),
)

export const inferDocumentCategory = (
  itemCategory: TemplateItem["category"] | string | undefined,
  design: TemplateDesign,
): DocumentCategory => {
  if (
    itemCategory === "Yazılı" ||
    itemCategory === "Test" ||
    itemCategory === "Çalışma kâğıdı" ||
    itemCategory === "Konu anlatımı"
  ) {
    return itemCategory
  }
  if (!design.showStudentBox) return "Konu anlatımı"
  if (design.columns === 2 && !design.showPoints) return "Test"
  if (!design.showPoints) return "Çalışma kâğıdı"
  return "Yazılı"
}

export const templateCategories = [
  "Yazılı",
  "Test",
  "Çalışma kâğıdı",
  "Konu anlatımı",
  "Favoriler",
  "Şablonlarım",
] as const
const fontLabels = Object.fromEntries(
  fontOptions.map((font) => [font.value, font.label]),
) as Record<PaperFont, string>
const STORAGE_KEY = "sinav-atolyesi-sablonlarim"
const FAVORITES_KEY = "sinav-atolyesi-favori-sablonlar"

export const loadFavoriteTemplateIds = (userId?: string): string[] => {
  try {
    const key = userId ? `${FAVORITES_KEY}-${userId}` : FAVORITES_KEY
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : []
  } catch {
    return []
  }
}

export const saveFavoriteTemplateIds = (ids: string[], userId?: string) => {
  try {
    const key = userId ? `${FAVORITES_KEY}-${userId}` : FAVORITES_KEY
    localStorage.setItem(key, JSON.stringify(ids))
    syncToExactNativeSqlite()
  } catch {
    // Ignore storage quota errors
  }
}

const loadCustom = (userId?: string): TemplateItem[] => {
  try {
    const parsed = userId
      ? listUserTemplates(userId)
      : JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    return Array.isArray(parsed)
      ? parsed.map((item: TemplateItem | StoredCustomTemplate) => ({
          ...item,
          design: { ...baseDesign, ...item.design },
        }))
      : []
  } catch {
    return []
  }
}

type TemplatesPageProps = {
  userId?: string
  onMenu: () => void
  current: TemplateDesign
  onUse: (design: TemplateDesign, name: string) => void
  renderPreview: (
    design: TemplateDesign,
    category?: TemplateItem["category"],
  ) => ReactNode
  renderInspector: (
    design: TemplateDesign,
    onChange: (design: TemplateDesign) => void,
  ) => ReactNode
}

type Draft = {
  id: string | null
  name: string
  design: TemplateDesign
  previewCategory: DocumentCategory
}

export default function TemplatesPage({
  userId,
  onMenu,
  current,
  onUse,
  renderPreview,
  renderInspector,
}: TemplatesPageProps) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<typeof templateCategories[number]>("Yazılı")
  const [custom, setCustom] = useState<TemplateItem[]>(() => loadCustom(userId))
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadFavoriteTemplateIds(userId),
  )
  const [draft, setDraft] = useState<Draft | null>(null)

  useEffect(() => {
    setCustom(loadCustom(userId))
    setFavoriteIds(loadFavoriteTemplateIds(userId))
  }, [userId])

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
      saveFavoriteTemplateIds(next, userId)
      return next
    })
  }

  useEffect(() => {
    try {
      if (userId) {
        saveUserTemplates(userId, custom)
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom))
        syncToExactNativeSqlite()
      }
    } catch {
      // Storage may be full (large logos); keep templates in memory.
    }
  }, [custom, userId])

  const all = useMemo(() => [...custom, ...builtInTemplates], [custom])

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr")
    return all.filter((item) => {
      const matchesCategory =
        category === "Favoriler"
          ? favoriteIds.includes(item.id)
          : item.category === category
      if (!matchesCategory) return false
      return (
        !query ||
        `${item.name} ${item.description} ${item.features.join(" ")}`
          .toLocaleLowerCase("tr")
          .includes(query)
      )
    })
  }, [all, search, category, favoriteIds])

  const isCurrent = (design: TemplateDesign) =>
    JSON.stringify(design) === JSON.stringify(current)

  const saveDraft = () => {
    if (!draft) return
    const name = draft.name.trim() || "Adsız şablon"
    const existing = custom.find((item) => item.id === draft.id)
    const item: TemplateItem = {
      id: existing?.id ?? `custom-${Date.now()}`,
      name,
      category: "Şablonlarım",
      description: "Kendi düzenlediğin şablon.",
      features: [],
      design: draft.design,
    }
    setCustom((list) =>
      existing
        ? list.map((entry) => (entry.id === item.id ? item : entry))
        : [item, ...list],
    )
    setDraft({ ...draft, id: item.id, name })
  }

  if (draft) {
    const isCustom = custom.some((item) => item.id === draft.id)
    return (
      <div className="home-view">
        <header className="tpl-editor-bar">
          <button
            className="back-button"
            type="button"
            aria-label="Şablonlara dön"
            onClick={() => setDraft(null)}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="tpl-editor-title">
            <span>Şablon tasarımı</span>
            <input
              value={draft.name}
              aria-label="Şablon adı"
              onChange={(event) =>
                setDraft({ ...draft, name: event.target.value })
              }
            />
          </div>
          <div
            className="tpl-preview-switcher"
            role="tablist"
            aria-label="Önizleme belge türü"
          >
            {documentCategories.map((docCat) => (
              <button
                key={docCat}
                type="button"
                role="tab"
                aria-selected={draft.previewCategory === docCat}
                className={draft.previewCategory === docCat ? "active" : ""}
                onClick={() =>
                  setDraft({ ...draft, previewCategory: docCat })
                }
              >
                {docCat}
              </button>
            ))}
          </div>
          <div className="tpl-editor-actions">
            <button
              className="button button-secondary"
              type="button"
              aria-label={isCustom ? "Kaydet" : "Şablonlarıma kaydet"}
              onClick={saveDraft}
            >
              <Save size={14} />
              <span className="tpl-save-label">
                {isCustom ? "Kaydet" : "Şablonlarıma kaydet"}
              </span>
            </button>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onUse(draft.design, draft.name)}
            >
              Editörde kullan
            </button>
          </div>
        </header>
        <div className="tpl-editor">
          <div className="paper-scroll tpl-editor-canvas">
            {renderPreview(draft.design, draft.previewCategory)}
          </div>
          <aside className="tpl-editor-panel">
            {renderInspector(draft.design, (design) =>
              setDraft({ ...draft, design }),
            )}
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div className="home-view">
      <PageHeader
        eyebrow="Tasarım"
        title="Şablonlar"
        description="Kâğıdın gerçek görünümünü incele, logonu ve filigranını ekleyerek kendi şablonunu tasarla."
        search={search}
        searchPlaceholder="Şablon ara"
        onSearch={setSearch}
        onMenu={onMenu}
      />
      <div className="home-scroll page-scroll">
        <div className="page-toolbar">
          <div className="filter-chips" role="tablist" aria-label="Kategori">
            {templateCategories.map((item) => (
              <button
                className={category === item ? "active" : ""}
                key={item}
                type="button"
                role="tab"
                aria-selected={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={() =>
              setDraft({
                id: null,
                name: "Yeni şablon",
                design: current,
                previewCategory: inferDocumentCategory(category, current),
              })
            }
          >
            <Plus size={14} />
            Mevcut tasarımdan şablon oluştur
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="page-empty">
            <Palette size={26} />
            <strong>
              {category === "Favoriler"
                ? "Henüz favori şablon yok"
                : "Henüz kayıtlı şablon yok"}
            </strong>
            <span>
              {category === "Favoriler"
                ? "Beğendiğin şablonlardaki yıldız simgesine tıklayarak favorilere ekleyebilirsin."
                : "Bir şablonu özelleştirip kaydettiğinde burada görünür."}
            </span>
          </div>
        ) : (
          <div className="template-gallery">
            {visible.map((item) => {
              const active = isCurrent(item.design)
              const own = item.category === "Şablonlarım"
              const isFav = favoriteIds.includes(item.id)
              return (
                <article
                  className={`template-tile ${active ? "active" : ""}`}
                  key={item.id}
                  style={
                    {
                      "--tile-accent": item.design.accent,
                    } as React.CSSProperties
                  }
                >
                  <div
                    className="template-stage"
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.name} şablonunu önizle ve özelleştir`}
                    onClick={() =>
                      setDraft({
                        id: own ? item.id : null,
                        name: own ? item.name : `${item.name} (özel)`,
                        design: item.design,
                        previewCategory: inferDocumentCategory(
                          item.category,
                          item.design,
                        ),
                      })
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        setDraft({
                          id: own ? item.id : null,
                          name: own ? item.name : `${item.name} (özel)`,
                          design: item.design,
                          previewCategory: inferDocumentCategory(
                            item.category,
                            item.design,
                          ),
                        })
                      }
                    }}
                  >
                    <div className="template-preview">
                      {renderPreview(item.design, item.category)}
                    </div>
                    <span className="stage-hint">
                      <Paintbrush size={12} />
                      Özelleştir
                    </span>
                    {active && (
                      <span className="in-use">
                        <Check size={12} />
                        Kullanımda
                      </span>
                    )}
                  </div>
                  <div className="template-info">
                    <span className="tile-category">
                      <span className="tile-swatch" aria-hidden="true" />
                      {item.category}
                    </span>
                    <strong>{item.name}</strong>
                    <p>{item.description}</p>
                    <ul className="template-feature-list">
                      {item.features.slice(0, 3).map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                    <div className="tile-tags">
                      <span>
                        {item.design.columns === 2 ? "Çift sütun" : "Tek sütun"}
                      </span>
                      <span>{fontLabels[item.design.fontFamily]}</span>
                    </div>
                    <div className="tile-actions">
                      <button
                        className={`button ${
                          active ? "button-secondary" : "button-primary"
                        }`}
                        type="button"
                        onClick={() => onUse(item.design, item.name)}
                      >
                        {active ? "Editörde aç" : "Kullan"}
                      </button>
                      <button
                        className={`button button-secondary tile-icon ${
                          isFav ? "is-favorite" : ""
                        }`}
                        type="button"
                        aria-label={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
                        title={isFav ? "Favorilerden çıkar" : "Favorilere ekle"}
                        onClick={() => toggleFavorite(item.id)}
                      >
                        <Star
                          size={15}
                          fill={isFav ? "currentColor" : "none"}
                        />
                      </button>
                      <button
                        className="button button-secondary tile-icon"
                        type="button"
                        aria-label="Özelleştir"
                        title="Özelleştir"
                        onClick={() =>
                          setDraft({
                            id: own ? item.id : null,
                            name: own ? item.name : `${item.name} (özel)`,
                            design: item.design,
                            previewCategory: inferDocumentCategory(
                              item.category,
                              item.design,
                            ),
                          })
                        }
                      >
                        <Paintbrush size={15} />
                      </button>
                      {own && (
                        <button
                          className="button button-secondary tile-icon danger"
                          type="button"
                          aria-label="Şablonu sil"
                          title="Sil"
                          onClick={() =>
                            setCustom((list) =>
                              list.filter((entry) => entry.id !== item.id),
                            )
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
