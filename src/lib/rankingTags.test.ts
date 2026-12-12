import { describe, expect, it, vi } from 'vitest';
import { buildWatchHtml } from './nicoran/fixtures/build-fixture';
import { fetchVideoTagsWithFallback, type VideoTagSources } from './rankingTags';

vi.mock('$lib/api', () => ({
  fetchVideoTags: vi.fn(),
  fetchWatchHtml: vi.fn(),
}));

const htmlTags = [
  { name: 'VOCALOID', isLocked: true },
  { name: '初音ミク', isLocked: false },
];
const apiTags = [{ name: 'API のタグ', isLocked: false }];

function sources(overrides: Partial<VideoTagSources>): VideoTagSources & {
  calls: string[];
} {
  const calls: string[] = [];
  return {
    calls,
    fetchWatchHtml: async (id) => {
      calls.push(`html:${id}`);
      return overrides.fetchWatchHtml ? overrides.fetchWatchHtml(id) : buildWatchHtml(htmlTags);
    },
    fetchVideoTags: async (id) => {
      calls.push(`api:${id}`);
      return overrides.fetchVideoTags ? overrides.fetchVideoTags(id) : apiTags;
    },
  };
}

describe('fetchVideoTagsWithFallback', () => {
  it('視聴ページの HTML から取れたら従来の経路を呼ばない', async () => {
    const s = sources({});
    await expect(fetchVideoTagsWithFallback('sm9', s)).resolves.toEqual(htmlTags);
    expect(s.calls).toEqual(['html:sm9']);
  });

  it('視聴ページを取得できなければ従来の経路で取る', async () => {
    const s = sources({
      fetchWatchHtml: () => Promise.reject(new Error('視聴ページ取得エラー (403 Forbidden)')),
    });
    await expect(fetchVideoTagsWithFallback('sm1', s)).resolves.toEqual(apiTags);
    expect(s.calls).toEqual(['html:sm1', 'api:sm1']);
  });

  it('視聴ページにタグ一覧が無ければ従来の経路で取る', async () => {
    const s = sources({ fetchWatchHtml: async () => '<html><body>メンテナンス中</body></html>' });
    await expect(fetchVideoTagsWithFallback('sm9', s)).resolves.toEqual(apiTags);
    expect(s.calls).toEqual(['html:sm9', 'api:sm9']);
  });

  it('どちらの経路でも取れなければ従来の経路のエラーを返す', async () => {
    const s = sources({
      fetchWatchHtml: () => Promise.reject(new Error('network down')),
      fetchVideoTags: () => Promise.reject(new Error('getthumbinfo failed')),
    });
    await expect(fetchVideoTagsWithFallback('sm9', s)).rejects.toThrow('getthumbinfo failed');
  });
});
