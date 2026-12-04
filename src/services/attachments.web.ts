import * as DocumentPicker from 'expo-document-picker';
import { MAX_ATTACHMENT_BYTES, type Attachment } from '../model';
import { attachmentFromData, safeFilename } from './attachmentCommon';

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function pickAttachment(images: boolean): Promise<Attachment | null> {
  const result = await DocumentPicker.getDocumentAsync({type: images ? 'image/*' : '*/*', base64: false});
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  if (asset.size !== undefined && asset.size > MAX_ATTACHMENT_BYTES) throw new Error('Each attachment must be 10 MB or smaller.');
  try {
    const blob = asset.file ?? await (await fetch(asset.uri)).blob();
    if (blob.size > MAX_ATTACHMENT_BYTES) throw new Error('Each attachment must be 10 MB or smaller.');
    return attachmentFromData(asset.name, asset.mimeType || blob.type, await toBase64(blob));
  } finally { if (asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri); }
}
export async function openAttachment(attachment: Attachment) {
  const bytes = Uint8Array.from(atob(attachment.base64), char => char.charCodeAt(0));
  const file = new File([bytes], safeFilename(attachment.name), {type: attachment.mime});
  if (navigator.canShare?.({files: [file]})) {
    try { await navigator.share({files: [file]}); return; }
    catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return; }
  }
  // Download rather than navigating to arbitrary uploaded content.
  const url = URL.createObjectURL(new Blob([bytes], {type: 'application/octet-stream'}));
  const link = document.createElement('a');
  link.href = url; link.download = file.name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
