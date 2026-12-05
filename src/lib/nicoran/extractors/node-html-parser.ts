import { parse } from 'node-html-parser';
import type { Extractor } from './types';

export const nodeHtmlParserExtractor: Extractor = {
  name: 'node-html-parser',
  extract(html: string): string {
    const root = parse(html, { lowerCaseTagName: false, comment: false });
    const tag =
      root.querySelector('meta[name="server-response"]') ??
      root.querySelector("meta[name='server-response']");
    if (!tag) {
      throw new Error('meta[name="server-response"] not found via node-html-parser');
    }
    // getAttribute() は属性値の文字参照をデコード済みで返す。ここでさらに
    // decodeHtmlEntitiesManual を通すと、JSON 文字列の中に文字どおり含まれる
    // `&nbsp;` や `&apos;` まで二重にデコードしてしまい、cheerio など他の
    // 抽出器と結果が食い違う (実ページの shortDescription で確認)。
    const content = tag.getAttribute('content');
    if (content === undefined || content === null || content.length === 0) {
      throw new Error('content attribute is empty (node-html-parser)');
    }
    return content;
  },
};
