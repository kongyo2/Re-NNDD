/**
 * 確認・通知ダイアログ。
 *
 * Tauri では tauri-plugin-dialog が window.confirm / window.alert をネイティブのダイアログに
 * 差し替え、confirm は Promise<boolean> を返す。素のブラウザやテストでは同期の boolean なので、
 * どちらでも結果を待ってから判断する (Promise をそのまま if に渡すと常に真になる)。
 */
export async function confirmDialog(message: string): Promise<boolean> {
  try {
    const answer = globalThis.confirm(message) as boolean | Promise<boolean>;
    return (await answer) === true;
  } catch (e) {
    console.warn('[dialog] confirm failed', e);
    return false;
  }
}

export async function alertDialog(message: string): Promise<void> {
  try {
    await (globalThis.alert(message) as void | Promise<void>);
  } catch (e) {
    console.warn('[dialog] alert failed', e);
  }
}
