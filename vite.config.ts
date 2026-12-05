import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const host = process.env.TAURI_DEV_HOST;

// Node 25 以降は Web Storage (globalThis.localStorage) が既定で有効になり、jsdom
// 環境の localStorage を覆い隠して undefined にしてしまう (localStorage を使う
// テストがまとめて落ちる)。テストの worker でだけ無効にする。Node 24 以前では
// 既定で無効で、Node 20 にはこのフラグ自体が無いため、必要な版でだけ渡す。
const nodeMajor = Number(process.versions.node.split('.')[0]);
const testExecArgv = nodeMajor >= 25 ? ['--no-experimental-webstorage'] : [];

// https://vite.dev/config/
export default defineConfig(async () => ({
  plugins: [sveltekit()],
  // Tauri expects a fixed port and to fail on unavailability
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // Ignore Rust source changes; tauri-cli handles them
      // ワークスペース直下の target/ (Cargo のビルド出力) も監視しない。リンク中の
      // ファイルを監視しようとすると、Windows では EBUSY で dev サーバーごと落ちる。
      ignored: ['**/src-tauri/**', '**/target/**'],
    },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,js}', 'tests/svelte/**/*.{test,spec}.{ts,js}'],
    passWithNoTests: true,
    execArgv: testExecArgv,
  },
}));
