import { invoke } from '@tauri-apps/api/core';
import { extractAndParse, parseServerResponseJson, type ServerResponse } from '$lib/nicoran';

/**
 * ランキングページ取得の依存関係。テストではフェイクに差し替える。
 * fetchText は Rust 側 `fetch_ranking_html` コマンドの薄いラッパで、
 * 指定 URL の本文を文字列で返す（HTML / JSON を問わない）。
 */
export interface RankingFetchDeps {
  fetchText: (url: string) => Promise<string>;
  sleep: (ms: number) => Promise<void>;
  /** 取得全体の最大試行回数（初回を含む）。既定 3。 */
  maxAttempts?: number;
  /** リトライ間隔の基準ミリ秒（試行回数に応じて線形に伸ばす）。既定 800。 */
  retryDelayMs?: number;
}

const defaultDeps: RankingFetchDeps = {
  fetchText: (url) => invoke<string>('fetch_ranking_html', { url }),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

type RouteResult =
  | { ok: true; parsed: ServerResponse }
  | { ok: false; stage: 'fetch' | 'parse'; error: unknown };

async function tryHtmlRoute(
  fetchText: RankingFetchDeps['fetchText'],
  url: string,
): Promise<RouteResult> {
  let html: string;
  try {
    html = await fetchText(url);
  } catch (error) {
    return { ok: false, stage: 'fetch', error };
  }
  try {
    return { ok: true, parsed: extractAndParse(html).parsed };
  } catch (error) {
    return { ok: false, stage: 'parse', error };
  }
}

async function tryJsonRoute(
  fetchText: RankingFetchDeps['fetchText'],
  url: string,
): Promise<RouteResult> {
  let text: string;
  try {
    text = await fetchText(url);
  } catch (error) {
    return { ok: false, stage: 'fetch', error };
  }
  try {
    return { ok: true, parsed: parseServerResponseJson(text) };
  } catch (error) {
    return { ok: false, stage: 'parse', error };
  }
}

/**
 * ジャンルランキングの1ページ分を取得し、検証済みのレスポンスを返す。
 *
 * まず通常の HTML ページから埋め込みデータを抽出する。取得または抽出に
 * 失敗した場合は、同じ URL に `responseType=json` を付けた JSON ルートで
 * 同じデータを取りに行く。どちらかが取得段階（HTTP / ネットワーク）で
 * 失敗した場合は一時的な障害の可能性があるため間隔を空けて再試行するが、
 * 両ルートともパース段階で失敗した場合は再試行しても直らないため即時に投げる。
 */
export async function fetchRankingPage(
  genreKey: string,
  term: string,
  page: number,
  deps: RankingFetchDeps = defaultDeps,
): Promise<ServerResponse> {
  const maxAttempts = deps.maxAttempts ?? 3;
  const retryDelayMs = deps.retryDelayMs ?? 800;
  const base = `https://www.nicovideo.jp/ranking/genre/${genreKey}`;
  const htmlUrl = `${base}?${new URLSearchParams({ term, page: String(page) })}`;
  // JSON ルートは Accept が `application/json` だけだと 406 を返す (`text/html` や `*/*` を
  // 含めれば 200 で JSON が返る)。fetch_ranking_html は `text/html,application/xhtml+xml`
  // を送るのでそのまま使えるが、JSON ルート用に Accept を JSON に変えると壊れる。
  const jsonUrl = `${base}?${new URLSearchParams({ term, page: String(page), responseType: 'json' })}`;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const htmlResult = await tryHtmlRoute(deps.fetchText, htmlUrl);
    if (htmlResult.ok) return htmlResult.parsed;
    const jsonResult = await tryJsonRoute(deps.fetchText, jsonUrl);
    if (jsonResult.ok) return jsonResult.parsed;
    if (htmlResult.stage === 'parse' && jsonResult.stage === 'parse') {
      throw htmlResult.error;
    }
    lastError = htmlResult.stage === 'fetch' ? htmlResult.error : jsonResult.error;
    if (attempt < maxAttempts) {
      await deps.sleep(retryDelayMs * attempt);
    }
  }
  throw lastError;
}
