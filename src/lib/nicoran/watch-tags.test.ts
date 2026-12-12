// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ExtractError } from './errors';
import { DEFAULT_EXTRACTOR_CHAIN } from './extractors/index';
import { buildFixtureHtml, buildWatchHtml } from './fixtures/build-fixture';
import { extractWatchTags } from './watch-tags';

const realWatchPage = readFileSync(
  new URL(
    '../../../src-tauri/tests/fixtures/niconico/watch_page_v4_guest_sm9.html',
    import.meta.url,
  ),
  'utf8',
);

function expectExtractError(run: () => unknown, attempts = DEFAULT_EXTRACTOR_CHAIN.length) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ExtractError);
    if (error instanceof ExtractError) expect(error.attempts).toHaveLength(attempts);
    return;
  }
  throw new Error('expected ExtractError');
}

describe('extractWatchTags', () => {
  it('実際の視聴ページからタグとロック状態を読む', () => {
    const { tags, extractorUsed, attempts } = extractWatchTags(realWatchPage);
    expect(extractorUsed).toBe('cheerio');
    expect(attempts).toHaveLength(0);
    expect(tags).toHaveLength(11);
    expect(tags[0]).toEqual({ name: '陰陽師', isLocked: true });
    expect(tags).toContainEqual({ name: 'sm9', isLocked: false });
    expect(tags.filter((tag) => tag.isLocked)).toHaveLength(5);
  });

  for (const extractor of DEFAULT_EXTRACTOR_CHAIN) {
    it(`${extractor.name} だけでも同じタグを読める`, () => {
      const { tags, extractorUsed } = extractWatchTags(realWatchPage, [extractor]);
      expect(extractorUsed).toBe(extractor.name);
      expect(tags).toEqual(extractWatchTags(realWatchPage).tags);
    });
  }

  it('タグ名の実体参照を戻す (属性の順序によらない)', () => {
    const special = [
      { name: 'A&B "引用" <tag>', isLocked: true },
      { name: "it's 💯", isLocked: false },
    ];
    for (const order of ['name-first', 'content-first'] as const) {
      expect(extractWatchTags(buildWatchHtml(special, order)).tags).toEqual(special);
    }
  });

  it('タグの無い動画は空の一覧を返し、名前の無いタグは捨てる', () => {
    expect(extractWatchTags(buildWatchHtml([])).tags).toEqual([]);
    const tags = extractWatchTags(
      buildWatchHtml([
        { name: '', isLocked: false },
        { name: 'VOCALOID', isLocked: true },
      ]),
    ).tags;
    expect(tags).toEqual([{ name: 'VOCALOID', isLocked: true }]);
  });

  it('タグ一覧の無い server-response (ランキングのページなど) は失敗にする', () => {
    const ranking = buildFixtureHtml({
      featuredKey: 'all',
      label: '総合',
      term: '24h',
      itemCount: 2,
    });
    expectExtractError(() => extractWatchTags(ranking));
  });

  it('ロック状態の無いタグは失敗にする', () => {
    const html = buildWatchHtml([
      { name: 'VOCALOID' } as unknown as { name: string; isLocked: boolean },
    ]);
    expectExtractError(() => extractWatchTags(html));
  });

  it('server-response の無いページは失敗にする', () => {
    expectExtractError(() => extractWatchTags('<html><head><title>エラー</title></head></html>'));
  });
});
