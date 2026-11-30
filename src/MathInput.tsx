import { List, ListOrdered, Sigma } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

// Lightweight math & inline style notation: [a/b] fraction, x^2 / x^{10} superscript,
// a_1 / a_{12} subscript, √{x} square root, **bold**, {#rrggbb|colored text}.
export const mathPattern =
  /\{(#[0-9a-fA-F]{6})\|([^}]+)\}|\*\*([^*]+)\*\*|\[([^[\]/]+)\/([^[\]]+)\]|\^(\{[^}]*\}|[^\s{])|_(\{[^}]*\}|[^\s{_])|√\{([^}]*)\}/g

function MathInline({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const strip = (value: string) => value.replace(/^\{|\}$/g, "")
  let last = 0

  for (const match of text.matchAll(mathPattern)) {
    const index = match.index ?? 0
    if (index > last) parts.push(text.slice(last, index))
    if (match[1] !== undefined && match[2] !== undefined) {
      parts.push(
        <span key={index} style={{ color: match[1] }}>
          <MathInline text={match[2]} />
        </span>,
      )
    } else if (match[3] !== undefined) {
      parts.push(
        <strong key={index}>
          <MathInline text={match[3]} />
        </strong>,
      )
    } else if (match[4] !== undefined) {
      parts.push(
        <span className="frac" key={index}>
          <span>{match[4].trim()}</span>
          <span>{match[5].trim()}</span>
        </span>,
      )
    } else if (match[6] !== undefined) {
      parts.push(<sup key={index}>{strip(match[6])}</sup>)
    } else if (match[7] !== undefined) {
      parts.push(<sub key={index}>{strip(match[7])}</sub>)
    } else if (match[8] !== undefined) {
      parts.push(
        <span className="sqrt" key={index}>
          √<span>{match[8]}</span>
        </span>,
      )
    }
    last = index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

const BULLET_LINE_RE = /^\s*(?:•|-|\*)\s+(.+)$/
const ORDERED_LINE_RE = /^\s*((?:\d+|I{1,3}|IV|V|VI{0,3}|[a-zçğıöşü])[.)])\s+(.+)$/

export function MathText({ text }: { text: string }) {
  if (!text.includes("\n")) {
    const b = text.match(BULLET_LINE_RE)
    if (b) {
      return (
        <ul className="math-list is-bullet">
          <li>
            <MathInline text={b[1]} />
          </li>
        </ul>
      )
    }
    const o = text.match(ORDERED_LINE_RE)
    if (o) {
      return (
        <ol className="math-list is-ordered">
          <li>
            <span className="math-list-marker">{o[1]}</span>
            <span>
              <MathInline text={o[2]} />
            </span>
          </li>
        </ol>
      )
    }
    return <MathInline text={text} />
  }

  const lines = text.split("\n")
  const hasAnyListLine = lines.some(
    (l) => BULLET_LINE_RE.test(l) || ORDERED_LINE_RE.test(l),
  )
  if (!hasAnyListLine) {
    return <MathInline text={text} />
  }

  const nodes: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const bulletMatch = lines[i].match(BULLET_LINE_RE)
    if (bulletMatch) {
      const items: string[] = [bulletMatch[1]]
      let j = i + 1
      while (j < lines.length) {
        const m = lines[j].match(BULLET_LINE_RE)
        if (!m) break
        items.push(m[1])
        j += 1
      }
      nodes.push(
        <ul className="math-list is-bullet" key={`ul-${i}`}>
          {items.map((item, idx) => (
            <li key={idx}>
              <MathInline text={item} />
            </li>
          ))}
        </ul>,
      )
      i = j
      continue
    }

    const orderedMatch = lines[i].match(ORDERED_LINE_RE)
    if (orderedMatch) {
      const items: { marker: string; body: string }[] = [
        { marker: orderedMatch[1], body: orderedMatch[2] },
      ]
      let j = i + 1
      while (j < lines.length) {
        const m = lines[j].match(ORDERED_LINE_RE)
        if (!m) break
        items.push({ marker: m[1], body: m[2] })
        j += 1
      }
      nodes.push(
        <ol className="math-list is-ordered" key={`ol-${i}`}>
          {items.map((item, idx) => (
            <li key={idx}>
              <span className="math-list-marker">{item.marker}</span>
              <span>
                <MathInline text={item.body} />
              </span>
            </li>
          ))}
        </ol>,
      )
      i = j
      continue
    }

    const plainLines: string[] = [lines[i]]
    let j = i + 1
    while (
      j < lines.length &&
      !BULLET_LINE_RE.test(lines[j]) &&
      !ORDERED_LINE_RE.test(lines[j])
    ) {
      plainLines.push(lines[j])
      j += 1
    }
    const plainText = plainLines.join("\n")
    if (plainText.length > 0) {
      nodes.push(
        <span className="math-list-prose" key={`p-${i}`}>
          <MathInline text={plainText} />
        </span>,
      )
    }
    i = j
  }
  return <>{nodes}</>
}

type Item = {
  id: string
  name: string
  keys: string
  preview: ReactNode
  before: string
  after?: string
  symbol?: boolean
}

const structures: Item[] = [
  {
    id: "frac",
    name: "Kesir",
    keys: "kesir bolu bölü oran",
    before: "[",
    after: "/]",
    preview: (
      <span className="frac">
        <span>a</span>
        <span>b</span>
      </span>
    ),
  },
  { id: "pow", name: "Üs", keys: "us üs kuvvet kare küp", before: "^{", after: "}", preview: <>x<sup>n</sup></> },
  { id: "sub", name: "Alt indis", keys: "alt indis", before: "_{", after: "}", preview: <>x<sub>n</sub></> },
  {
    id: "sqrt",
    name: "Karekök",
    keys: "kok kök karekok karekök",
    before: "√{",
    after: "}",
    preview: (
      <span className="sqrt">
        √<span>x</span>
      </span>
    ),
  },
  { id: "par", name: "Parantez", keys: "parantez", before: "(", after: ")", preview: "( )" },
  { id: "abs", name: "Mutlak değer", keys: "mutlak deger değer", before: "|", after: "|", preview: "|x|" },
]

const sym = (symbol: string, name: string, keys: string): Item => ({
  id: symbol,
  name,
  keys,
  before: symbol,
  preview: symbol,
  symbol: true,
})

const symbolItems: Item[] = [
  sym("×", "Çarpı", "carpi çarpı carpma"),
  sym("÷", "Bölme", "bolme bölme"),
  sym("·", "Nokta çarpım", "nokta carpim"),
  sym("±", "Artı eksi", "arti eksi artı"),
  sym("≠", "Eşit değil", "esit degil eşit"),
  sym("≈", "Yaklaşık", "yaklasik yaklaşık"),
  sym("≤", "Küçük eşit", "kucuk esit küçük"),
  sym("≥", "Büyük eşit", "buyuk esit büyük"),
  sym("π", "Pi", "pi"),
  sym("°", "Derece", "derece"),
  sym("∞", "Sonsuz", "sonsuz"),
  sym("∠", "Açı", "aci açı"),
  sym("△", "Üçgen", "ucgen üçgen"),
  sym("⊥", "Dik", "dik"),
  sym("∥", "Paralel", "paralel"),
  sym("α", "Alfa", "alfa"),
  sym("β", "Beta", "beta"),
  sym("θ", "Teta", "teta"),
  sym("∑", "Toplam", "toplam sigma"),
  sym("Δ", "Delta", "delta fark"),
  sym("Ω", "Ohm", "ohm omega"),
  sym("∈", "Elemanıdır", "eleman kume küme"),
  sym("∉", "Elemanı değildir", "eleman degil kume küme"),
  sym("∪", "Birleşim", "birlesim birleşim kume"),
  sym("∩", "Kesişim", "kesisim kesişim kume"),
  sym("⊂", "Alt küme", "alt kume küme"),
  sym("∅", "Boş küme", "bos kume küme"),
  sym("≡", "Denktir", "denk denktir"),
  sym("∼", "Benzer", "benzer benzerlik"),
  sym("→", "Ok", "ok sag sağ"),
  sym("⇒", "İse", "ise gerektirme ok"),
  sym("⇔", "Ancak ve ancak", "ancak cift ok"),
]

const allItems = [...structures, ...symbolItems]

const normalize = (value: string) =>
  value
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")

const filterItems = (query: string) => {
  const q = normalize(query)
  if (!q) return allItems
  return allItems.filter((item) =>
    normalize(`${item.name} ${item.keys}`)
      .split(/\s+/)
      .some((word) => word.startsWith(q)),
  )
}

type MathInputProps = {
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  rows?: number
  label?: string
  placeholder?: string
  compact?: boolean
}

type Menu = { start: number; query: string; active: number; fromSlash: boolean }

export default function MathInput({
  value,
  onChange,
  multiline,
  rows = 4,
  label,
  placeholder,
  compact,
}: MathInputProps) {
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<Menu | null>(null)
  const items = menu ? filterItems(menu.query) : []

  useEffect(() => {
    listRef.current
      ?.querySelector(".is-active")
      ?.scrollIntoView({ block: "nearest" })
  }, [menu?.active])

  const setCaret = (position: number) =>
    requestAnimationFrame(() => {
      fieldRef.current?.focus()
      fieldRef.current?.setSelectionRange(position, position)
    })

  // Insert an item at the selection (wrapping it), or replace the "/query" trigger.
  const apply = (item: Item) => {
    const field = fieldRef.current
    let start = field?.selectionStart ?? value.length
    let end = field?.selectionEnd ?? value.length
    let inner = value.slice(start, end)

    if (menu?.fromSlash) {
      start = menu.start
      end = menu.start + 1 + menu.query.length
      inner = ""
      // "3/" + Kesir → [3/…]: take the number/word right before the slash as numerator.
      if (item.id === "frac") {
        const prev = value.slice(0, start).match(/([\p{L}\p{N}]+)$/u)
        if (prev) {
          start -= prev[1].length
          inner = prev[1]
        }
      }
    }

    const after = item.after ?? ""
    const next = value.slice(0, start) + item.before + inner + after + value.slice(end)
    onChange(next)
    const caret =
      start + item.before.length + inner.length + (inner && after.startsWith("/") ? 1 : 0)
    setMenu(null)
    setCaret(caret)
  }

  const openPalette = () => {
    const position = fieldRef.current?.selectionStart ?? value.length
    setMenu({ start: position, query: "", active: 0, fromSlash: false })
    fieldRef.current?.focus()
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = event.target.value
    const caret = event.target.selectionStart ?? next.length
    onChange(next)

    if (menu?.fromSlash) {
      const query = next.slice(menu.start + 1, caret)
      if (next[menu.start] !== "/" || caret <= menu.start || /\s/.test(query) || query.length > 14) {
        setMenu(null)
      } else {
        setMenu({ ...menu, query, active: 0 })
      }
      return
    }

    // A freshly typed "/" opens the formula menu.
    if (next.length > value.length && next[caret - 1] === "/") {
      setMenu({ start: caret - 1, query: "", active: 0, fromSlash: true })
    } else if (menu) {
      setMenu(null)
    }
  }

  const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]

  const applyListPrefix = (kind: "bullet" | "number" | "roman") => {
    if (!multiline) return
    const field = fieldRef.current
    const start = field?.selectionStart ?? value.length
    const end = field?.selectionEnd ?? value.length
    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1
    const nextNl = value.indexOf("\n", end)
    const lineEnd = nextNl === -1 ? value.length : nextNl

    const selectedSlice = value.slice(lineStart, lineEnd)
    const rawLines = selectedSlice.split("\n")
    const prefixStripRe =
      /^\s*(?:•|-|\*|(?:\d+|I{1,3}|IV|V|VI{0,3}|[a-zçğıöşü])[.)])\s*/
    const allAlreadyKind = rawLines.every((l) => {
      if (kind === "bullet") return /^\s*(?:•|-|\*)\s+/.test(l)
      if (kind === "number") return /^\s*\d+[.)]\s+/.test(l)
      return /^\s*(?:I{1,3}|IV|V|VI{0,3})[.)]\s+/.test(l)
    })

    const nextLines = rawLines.map((l, idx) => {
      const stripped = l.replace(prefixStripRe, "")
      if (allAlreadyKind) return stripped
      if (kind === "bullet") return `• ${stripped}`
      if (kind === "number") return `${idx + 1}. ${stripped}`
      const roman = ROMAN_NUMERALS[idx] ?? String(idx + 1)
      return `${roman}. ${stripped}`
    })

    const replaced = nextLines.join("\n")
    const next = value.slice(0, lineStart) + replaced + value.slice(lineEnd)
    onChange(next)
    setCaret(lineStart + replaced.length)
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (menu) {
      if (event.key === "Escape") {
        event.preventDefault()
        setMenu(null)
        return
      }
      if (!items.length) return
      const columns = 1
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault()
        const step = (event.key === "ArrowDown" ? 1 : -1) * columns
        setMenu({ ...menu, active: (menu.active + step + items.length) % items.length })
      } else if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault()
        apply(items[menu.active] ?? items[0])
      }
      return
    }

    if (multiline && event.key === "Enter" && !event.shiftKey) {
      const field = fieldRef.current
      const pos = field?.selectionStart ?? value.length
      const endPos = field?.selectionEnd ?? pos
      if (pos !== endPos) return
      const lineStart = value.lastIndexOf("\n", Math.max(0, pos - 1)) + 1
      const currentLine = value.slice(lineStart, pos)

      const bulletM = currentLine.match(/^(\s*)(•|-|\*)\s(.*)$/)
      const numM = currentLine.match(/^(\s*)(\d+)([.)])\s(.*)$/)
      const romanM = currentLine.match(/^(\s*)(I{1,3}|IV|V|VI{0,3})([.)])\s(.*)$/)

      if (bulletM) {
        event.preventDefault()
        if (!bulletM[3].trim()) {
          const next = value.slice(0, lineStart) + value.slice(pos)
          onChange(next)
          setCaret(lineStart)
        } else {
          const insert = `\n${bulletM[1]}${bulletM[2]} `
          onChange(value.slice(0, pos) + insert + value.slice(pos))
          setCaret(pos + insert.length)
        }
      } else if (numM) {
        event.preventDefault()
        if (!numM[4].trim()) {
          const next = value.slice(0, lineStart) + value.slice(pos)
          onChange(next)
          setCaret(lineStart)
        } else {
          const insert = `\n${numM[1]}${Number(numM[2]) + 1}${numM[3]} `
          onChange(value.slice(0, pos) + insert + value.slice(pos))
          setCaret(pos + insert.length)
        }
      } else if (romanM) {
        event.preventDefault()
        if (!romanM[4].trim()) {
          const next = value.slice(0, lineStart) + value.slice(pos)
          onChange(next)
          setCaret(lineStart)
        } else {
          const curIdx = ROMAN_NUMERALS.indexOf(romanM[2])
          const nextRoman =
            curIdx >= 0 && curIdx + 1 < ROMAN_NUMERALS.length
              ? ROMAN_NUMERALS[curIdx + 1]
              : String(ROMAN_NUMERALS.length + 1)
          const insert = `\n${romanM[1]}${nextRoman}${romanM[3]} `
          onChange(value.slice(0, pos) + insert + value.slice(pos))
          setCaret(pos + insert.length)
        }
      }
    }
  }

  const fieldProps = {
    ref: fieldRef,
    value,
    placeholder: placeholder ?? (compact ? undefined : "Yazmaya başlayın — formül için / yazın"),
    "aria-label": label,
    "aria-expanded": Boolean(menu),
    onChange: handleChange,
    onKeyDown: handleKeyDown,
    onBlur: () => setMenu(null),
  }

  const structuresShown = items.filter((item) => !item.symbol)
  const symbolsShown = items.filter((item) => item.symbol)

  return (
    <div className={`math-input ${compact ? "is-compact" : ""} ${menu ? "menu-open" : ""}`}>
      <div className="math-field-wrap">
        {multiline ? <textarea rows={rows} {...fieldProps} /> : <input {...fieldProps} />}
        {menu && (
          <div
            className="math-menu"
            ref={listRef}
            role="listbox"
            onMouseDown={(event) => event.preventDefault()}
          >
            {menu.fromSlash && (
              <div className="math-menu-query">
                <span>/</span>
                {menu.query || <em>yazarak arayın: kesir, kök, üs, pi…</em>}
              </div>
            )}
            {items.length === 0 && <div className="math-menu-empty">Sonuç yok — Esc ile kapatın</div>}
            {structuresShown.length > 0 && (
              <>
                <div className="math-menu-label">Yapılar</div>
                {structuresShown.map((item) => {
                  const index = items.indexOf(item)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={index === menu.active}
                      className={`math-menu-item ${index === menu.active ? "is-active" : ""}`}
                      onMouseEnter={() => setMenu({ ...menu, active: index })}
                      onClick={() => apply(item)}
                    >
                      <span className="math-menu-preview"><span>{item.preview}</span></span>
                      <span>{item.name}</span>
                      <code>
                        {item.before}
                        {item.after ? "…" + item.after : ""}
                      </code>
                    </button>
                  )
                })}
              </>
            )}
            {symbolsShown.length > 0 && (
              <>
                <div className="math-menu-label">Semboller</div>
                <div className="math-menu-symbols">
                  {symbolsShown.map((item) => {
                    const index = items.indexOf(item)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        title={item.name}
                        aria-label={item.name}
                        aria-selected={index === menu.active}
                        className={`math-menu-symbol ${index === menu.active ? "is-active" : ""}`}
                        onMouseEnter={() => setMenu({ ...menu, active: index })}
                        onClick={() => apply(item)}
                      >
                        {item.preview}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            <div className="math-menu-foot">
              <span><kbd>↑</kbd><kbd>↓</kbd> seç</span>
              <span><kbd>Enter</kbd> ekle</span>
              <span><kbd>Esc</kbd> kapat</span>
            </div>
          </div>
        )}

      </div>

      <div
        className="math-toolbar"
        role="toolbar"
        aria-label="Matematik araçları"
        onMouseDown={(event) => event.preventDefault()}
      >
        {structures.slice(0, 4).map((item) => (
          <button
            key={item.id}
            type="button"
            className="math-tool math-tool-structure"
            title={item.name}
            aria-label={item.name}
            onClick={() => apply(item)}
          >
            <span>{item.preview}</span>
          </button>
        ))}
        {multiline && (
          <>
            <span className="math-toolbar-sep" aria-hidden="true" />
            <button
              type="button"
              className="math-tool"
              title="Madde işaretli liste (•)"
              aria-label="Madde işaretli liste"
              onClick={() => applyListPrefix("bullet")}
            >
              <List size={13} />
            </button>
            <button
              type="button"
              className="math-tool"
              title="Numaralı liste (1. 2. 3.)"
              aria-label="Numaralı liste"
              onClick={() => applyListPrefix("number")}
            >
              <ListOrdered size={13} />
            </button>
            <button
              type="button"
              className="math-tool math-tool-roman"
              title="Romen öncül listesi (I. II. III.)"
              aria-label="Romen öncül listesi"
              onClick={() => applyListPrefix("roman")}
            >
              I·II
            </button>
          </>
        )}
        <button
          type="button"
          className={`math-tool math-tool-more ${menu && !menu.fromSlash ? "active" : ""}`}
          onClick={() => (menu ? setMenu(null) : openPalette())}
        >
          <Sigma size={13} />
          Formül
        </button>
        <span className="math-hint-key">
          <kbd>/</kbd> hızlı ekle
        </span>
      </div>
    </div>
  )
}
