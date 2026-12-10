import { getBool } from '$lib/stores/settings.svelte';
import {
  advanceQueue,
  getQueue,
  hasNextInQueue,
  itemHref,
  type PlaybackQueue,
} from '$lib/stores/playbackQueue';

export type BackLink = { href: string; label: string };

export function tagSearchHref(tag: string): string {
  return `/search?q=${encodeURIComponent(tag)}&targets=tagsExact`;
}

function openedFromQueue(url: URL): boolean {
  return url.searchParams.get('from') === 'queue';
}

export function computeDefaultLoop(url: URL, videoId: string): boolean {
  if (!getBool('playback.always_loop')) return false;
  return !(openedFromQueue(url) && hasNextInQueue(videoId));
}

export function shouldForceAutoplay(url: URL, videoId: string): boolean {
  if (!openedFromQueue(url)) return false;
  const q = getQueue();
  if (!q) return false;
  return q.items[q.index]?.videoId === videoId;
}

export function advanceQueueAfter(currentVideoId: string): string | null {
  if (!getBool('playback.autoplay_queue')) return null;
  const q = getQueue();
  if (!q) return null;
  const idx = q.items.findIndex((it) => it.videoId === currentVideoId);
  if (idx < 0) return null;
  const nxt = q.items[idx + 1];
  if (!nxt) return null;
  advanceQueue();
  return itemHref(nxt);
}

export function queueBackLink(q: PlaybackQueue): BackLink | null {
  switch (q.context) {
    case 'series':
      return { href: `/series/${q.contextId}`, label: `← シリーズ「${q.label}」に戻る` };
    case 'mylist':
      return {
        href: `/playlists?mylistId=${encodeURIComponent(q.contextId)}`,
        label: `← マイリスト「${q.label}」に戻る`,
      };
    case 'smart':
      return {
        href: `/playlists/smart/${q.contextId}`,
        label: `← スマートプレイリスト「${q.label}」に戻る`,
      };
    case 'library':
      return { href: '/library', label: '← ライブラリに戻る' };
    default:
      return null;
  }
}
