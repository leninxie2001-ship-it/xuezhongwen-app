import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Component } from 'react';

// Turns a drawing into a PNG and hands it to the share window of the phone, where the learner picks WhatsApp, WeChat, Instagram…

export type Drawing = { toDataURL?: (done: (base64: string) => void, size?: object) => void };
/** Resolves to the address of the PNG. */
export const toPng = (svg: Component & Drawing, _id: string, width: number, height: number) => new Promise<string>((yes, no) => {
  const late = setTimeout(() => no(new Error('timeout')), 8000);
  svg.toDataURL!((data) => {
    clearTimeout(late);
    try {
      const file = new File(Paths.cache, `aprendoso-${Date.now()}.png`);
      file.create({ overwrite: true });
      file.write(data.replace(/\s/g, ''), { encoding: 'base64' });
      yes(file.uri);
    } catch (e) { no(e); }
  }, { width, height });
});
/** False when it cannot be shared here. Closing the window is not an error. */
export async function sharePng(uri: string) {
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
  return true;
}
/** On phones the share window can save it too. */
export const savePng: ((uri: string) => void) | null = null;
