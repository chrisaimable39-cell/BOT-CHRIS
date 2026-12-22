/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { ErrorCode } from "./localizeError.js";
import { metrics } from "../metrics.js";

export type FacebookMediaCandidate = {
  url: string;
  quality: string;
};

export type FacebookDownloadResult = {
  url: string;
  fallbackUrl?: string;
  quality: string;
};

type CacheItem = {
  data: FacebookDownloadResult;
  timestamp: number;
};

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 500;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const USER_AGENT =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

const FACEBOOK_URL_REGEX =
  /^https?:\/\/(?:(?:www|m|web|touch|lm)\.)?facebook\.com\/(?:[^\s?#]+\/(?:videos|posts|reel)|videos\/|watch\/?\?|reel\/|reels\/|share\/|video\.php|story\.php)|^https?:\/\/(?:www\.)?fb\.(?:watch|com)\/[^\s?#]+/i;

const cache = new Map<string, CacheItem>();

type RequestOptions = { signal?: AbortSignal; fetchImpl?: typeof fetch };

function requestSignal(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function getCache(key: string): FacebookDownloadResult | null {
  const item = cache.get(key);
  if (!item) {
    metrics.recordCache("facebook", false);
    return null;
  }

  if (Date.now() - item.timestamp > CACHE_TTL_MS) {
    cache.delete(key);
    metrics.recordCache("facebook", false);
    return null;
  }

  metrics.recordCache("facebook", true);
  return item.data;
}

function setCache(key: string, data: FacebookDownloadResult): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }

  cache.set(key, { data, timestamp: Date.now() });
}

export function isValidFacebookURL(urlStr: string): boolean {
  return FACEBOOK_URL_REGEX.test(urlStr.trim());
}

type RawFacebookApiBody = {
  data?: Array<{ url?: string; resolution?: string; quality?: string }>;
  result?: {
    url?: Array<{ url?: string; quality?: string; resolution?: string }>;
  };
  HD?: string;
  SD?: string;
};

function extractCandidates(body: RawFacebookApiBody): FacebookMediaCandidate[] {
  const candidates: FacebookMediaCandidate[] = [];
  const seen = new Set<string>();

  const pushCandidate = (rawUrl?: string, rawQuality?: string) => {
    const url = rawUrl?.trim();
    if (!url || seen.has(url)) return;
    seen.add(url);
    candidates.push({ url, quality: rawQuality?.trim() || "" });
  };

  for (const item of body.data ?? []) {
    pushCandidate(item.url, item.resolution ?? item.quality);
  }
  for (const item of body.result?.url ?? []) {
    pushCandidate(item.url, item.quality ?? item.resolution);
  }
  pushCandidate(body.HD, "HD");
  pushCandidate(body.SD, "SD");

  return candidates;
}

function isHdQuality(quality: string): boolean {
  return /\bhd\b|1080|720/i.test(quality);
}

/**
 * Baixa vídeo do Facebook via nayan-video-downloader, priorizando qualidade HD.
 */
export async function downloadFacebook(
  fbURL: string,
  options: RequestOptions = {},
): Promise<FacebookDownloadResult> {
  const trimmed = fbURL.trim();
  const cacheKey = `download:${trimmed}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const apiURL = `https://nayan-video-downloader.vercel.app/ndown?url=${encodeURIComponent(trimmed)}`;

  const response = await (options.fetchImpl ?? fetch)(apiURL, {
    headers: { "User-Agent": USER_AGENT },
    signal: requestSignal(options.signal, DOWNLOAD_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const body = (await response.json()) as RawFacebookApiBody;
  const hasRawEntries = Boolean(
    (body.data && body.data.length > 0) ||
    (body.result?.url && body.result.url.length > 0) ||
    body.HD ||
    body.SD,
  );

  if (!hasRawEntries) {
    throw new Error(ErrorCode.DOWNLOAD_NOT_FOUND);
  }

  const candidates = extractCandidates(body);
  if (candidates.length === 0) {
    throw new Error(ErrorCode.DOWNLOAD_NO_MEDIA);
  }

  const primary = candidates.find((item) => isHdQuality(item.quality)) ?? candidates[0];
  const fallback = candidates.find((item) => item.url !== primary.url);

  const result: FacebookDownloadResult = {
    url: primary.url,
    quality: primary.quality || "default",
    ...(fallback ? { fallbackUrl: fallback.url } : {}),
  };

  setCache(cacheKey, result);
  return result;
}
