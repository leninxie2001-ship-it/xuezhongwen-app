// The same as shareFile.ts for browsers. Only the picture is shared, without a text: Safari and some apps drop one of the two.

const NAME = 'aprendoso-pk.png';
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Noto Sans SC', sans-serif";
let last: { url: string; file: File } | null = null;

export async function toPng(_svg: unknown, id: string, width: number, height: number) {
  const copy = document.getElementById(id)!.cloneNode(true) as SVGElement;
  copy.setAttribute('width', String(width)); copy.setAttribute('height', String(height));
  copy.removeAttribute('style'); copy.setAttribute('font-family', FONT);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob>((yes, no) => canvas.toBlob((b) => (b ? yes(b) : no(new Error('empty'))), 'image/png'));
  if (last) URL.revokeObjectURL(last.url);
  last = { url: URL.createObjectURL(blob), file: new File([blob], NAME, { type: 'image/png' }) };
  return last.url;
}
export async function sharePng(url: string) {
  const files = last?.url === url ? [last.file] : [];
  if (!files.length || !navigator.canShare?.({ files })) return false;
  try { await navigator.share({ files }); return true; } catch (e) { return (e as Error).name === 'AbortError'; }
}
export const savePng: ((url: string) => void) | null = (url) => {
  const a = document.createElement('a');
  a.href = url; a.download = NAME;
  document.body.appendChild(a); a.click(); a.remove();
};
