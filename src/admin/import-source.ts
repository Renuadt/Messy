import { readMenuFile } from '../domain/menu-import.ts';
import { draftFromOcr } from '../domain/ocr-menu.ts';
import { spreadsheetCsv } from './spreadsheet.ts';

export async function readSource(file: File) {
  const photo = /^image\/(?:jpeg|png|webp)$/.test(file.type);
  const limit = photo ? 12_000_000 : 1_000_000;
  if (file.size > limit) throw new Error('File exceeds the size limit.');
  const bytes = await file.arrayBuffer();
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  if (photo) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2100 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error('Photo could not be resized.'))),
        'image/jpeg',
        0.88,
      ),
    );
    const response = await fetch('./__local-ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: blob,
    });
    if (response.status === 422 || response.status === 429) throw new Error(await response.text());
    if (!response.ok)
      throw new Error(
        'Photo OCR needs the Windows local preview. You can import OCR text from the hosted processor.',
      );
    return { draft: draftFromOcr(await response.text()), fingerprint, needsReview: true };
  }
  if (/\.xlsx$/i.test(file.name))
    return {
      draft: readMenuFile('spreadsheet.csv', spreadsheetCsv(new Uint8Array(bytes))),
      fingerprint,
      needsReview: false,
    };
  const text = new TextDecoder().decode(bytes);
  if (/\.txt$/i.test(file.name)) return { draft: draftFromOcr(text), fingerprint, needsReview: true };
  return { draft: readMenuFile(file.name, text), fingerprint, needsReview: false };
}
