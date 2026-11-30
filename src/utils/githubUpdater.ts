import pkg from "../../package.json"

export const GITHUB_REPO = "ReJOnSTR/SNavHazRlKSitesiTasarM"
export const CURRENT_APP_VERSION: string = pkg.version || "1.0.0"

const CACHE_KEY = "sinavatolyesi_update_cache_v1"
const DISMISSED_KEY = "sinavatolyesi_update_dismissed_v1"
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

export type ReleaseAsset = {
  name: string
  url: string
  size: number
}

export type UpdateCheckResult = {
  status: "up-to-date" | "available" | "error"
  currentVersion: string
  latestVersion: string
  releaseName: string
  releaseNotes: string
  publishedAt: string
  htmlUrl: string
  downloadUrl: string
  downloadName: string
  downloadSizeBytes: number
  assets: ReleaseAsset[]
  checkedAt: string
  errorMessage?: string
}

type GitHubApiAsset = {
  name?: string
  browser_download_url?: string
  size?: number
}

type GitHubApiRelease = {
  tag_name?: string
  name?: string
  body?: string
  published_at?: string
  html_url?: string
  assets?: GitHubApiAsset[]
}

export function normalizeVersion(ver: string): string {
  return ver.trim().replace(/^v/i, "").split("-")[0] || "0.0.0"
}

/** Returns > 0 if `a > b`, < 0 if `a < b`, 0 if equal. */
export function compareSemver(a: string, b: string): number {
  const pa = normalizeVersion(a).split(".").map((n) => parseInt(n, 10) || 0)
  const pb = normalizeVersion(b).split(".").map((n) => parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length, 3)
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0
    const vb = pb[i] ?? 0
    if (va > vb) return 1
    if (va < vb) return -1
  }
  return 0
}

export function detectClientPlatform(): "macos" | "windows" | "web" {
  if (typeof navigator === "undefined") return "web"
  const ua = `${navigator.userAgent} ${navigator.platform}`.toLowerCase()
  if (ua.includes("mac")) return "macos"
  if (ua.includes("win")) return "windows"
  return "web"
}

function pickBestAsset(assets: ReleaseAsset[]): ReleaseAsset | undefined {
  const platform = detectClientPlatform()
  if (platform === "macos") {
    return (
      assets.find((a) => /\.dmg$/i.test(a.name)) ??
      assets.find((a) => /mac/i.test(a.name) && /\.zip$/i.test(a.name))
    )
  }
  if (platform === "windows") {
    return (
      assets.find((a) => /win/i.test(a.name) && /\.(exe|msi|zip)$/i.test(a.name)) ??
      assets.find((a) => /\.(exe|msi)$/i.test(a.name))
    )
  }
  return assets.find((a) => /web/i.test(a.name) && /\.zip$/i.test(a.name))
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return ""
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

export function isVersionDismissed(version: string): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === normalizeVersion(version)
  } catch {
    return false
  }
}

export function dismissUpdateVersion(version: string): void {
  try {
    localStorage.setItem(DISMISSED_KEY, normalizeVersion(version))
  } catch {
    // Ignore storage errors
  }
}

export async function checkForGitHubUpdate(
  force = false,
): Promise<UpdateCheckResult> {
  if (!force) {
    try {
      const raw = localStorage.getItem(CACHE_KEY)
      if (raw) {
        const cached = JSON.parse(raw) as {
          ts: number
          result: UpdateCheckResult
        }
        if (
          Date.now() - cached.ts < CACHE_TTL_MS &&
          cached.result?.currentVersion === CURRENT_APP_VERSION
        ) {
          return cached.result
        }
      }
    } catch {
      // Ignore cache read error
    }
  }

  const checkedAt = new Date().toISOString()
  try {
    let res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
      {
        headers: { Accept: "application/vnd.github+json" },
      },
    )
    if (res.status === 404) {
      res = await fetch(
        `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=1`,
        {
          headers: { Accept: "application/vnd.github+json" },
        },
      )
      if (res.ok) {
        const list = (await res.json()) as GitHubApiRelease[]
        const first = list[0]
        if (!first) {
          return {
            status: "up-to-date",
            currentVersion: CURRENT_APP_VERSION,
            latestVersion: CURRENT_APP_VERSION,
            releaseName: `v${CURRENT_APP_VERSION}`,
            releaseNotes: "",
            publishedAt: "",
            htmlUrl: `https://github.com/${GITHUB_REPO}/releases`,
            downloadUrl: `https://github.com/${GITHUB_REPO}/releases`,
            downloadName: "",
            downloadSizeBytes: 0,
            assets: [],
            checkedAt,
          }
        }
        return buildResult(first, checkedAt)
      }
    }

    if (!res.ok) {
      throw new Error(`GitHub yanıt kodu: ${res.status}`)
    }

    const release = (await res.json()) as GitHubApiRelease
    const result = buildResult(release, checkedAt)
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ ts: Date.now(), result }),
      )
    } catch {
      // Ignore cache write error
    }
    return result
  } catch (err) {
    return {
      status: "error",
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION,
      releaseName: "",
      releaseNotes: "",
      publishedAt: "",
      htmlUrl: `https://github.com/${GITHUB_REPO}/releases`,
      downloadUrl: `https://github.com/${GITHUB_REPO}/releases`,
      downloadName: "",
      downloadSizeBytes: 0,
      assets: [],
      checkedAt,
      errorMessage:
        err instanceof Error
          ? err.message
          : "GitHub sürüm sunucusuna bağlanılamadı.",
    }
  }
}

function buildResult(
  release: GitHubApiRelease,
  checkedAt: string,
): UpdateCheckResult {
  const latestVersion = normalizeVersion(release.tag_name ?? CURRENT_APP_VERSION)
  const assets: ReleaseAsset[] = (release.assets ?? [])
    .filter((a) => a.name && a.browser_download_url)
    .map((a) => ({
      name: String(a.name),
      url: String(a.browser_download_url),
      size: Number(a.size ?? 0),
    }))
  const best = pickBestAsset(assets)
  const htmlUrl =
    release.html_url || `https://github.com/${GITHUB_REPO}/releases`
  const isNewer = compareSemver(latestVersion, CURRENT_APP_VERSION) > 0

  return {
    status: isNewer ? "available" : "up-to-date",
    currentVersion: CURRENT_APP_VERSION,
    latestVersion,
    releaseName: release.name?.trim() || `v${latestVersion}`,
    releaseNotes: (release.body ?? "").trim(),
    publishedAt: release.published_at ?? "",
    htmlUrl,
    downloadUrl: best?.url || htmlUrl,
    downloadName: best?.name || "",
    downloadSizeBytes: best?.size ?? 0,
    assets,
    checkedAt,
  }
}
