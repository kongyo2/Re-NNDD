import { DEFAULT_EXTRACTOR_CHAIN, type Extractor, type ExtractorName } from './extractors/index';
import type { ExtractorAttempt } from './errors';
import { extractServerResponse } from './extract';
import { parseWatchTagsJson, type WatchTag } from './parsers/watch-tags';

export type WatchTagsResult = {
  readonly tags: WatchTag[];
  readonly extractorUsed: ExtractorName;
  readonly attempts: ReadonlyArray<ExtractorAttempt>;
};

export function extractWatchTags(
  html: string,
  extractors: readonly Extractor[] = DEFAULT_EXTRACTOR_CHAIN,
): WatchTagsResult {
  const { value, extractorUsed, attempts } = extractServerResponse(
    html,
    parseWatchTagsJson,
    extractors,
  );
  return { tags: value, extractorUsed, attempts };
}
