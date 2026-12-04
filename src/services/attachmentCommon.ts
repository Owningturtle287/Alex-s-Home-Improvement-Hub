import { base64Size, id, MAX_ATTACHMENT_BYTES, type Attachment } from '../model';
const imageTypes: Record<string, string> = {jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif'};
export function attachmentFromData(name: string, mime: string | undefined, base64: string): Attachment {
  const size = base64Size(base64);
  if (size > MAX_ATTACHMENT_BYTES) throw new Error('Each attachment must be 10 MB or smaller.');
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const safeMime = mime && /^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(mime) ? mime.toLowerCase() : 'application/octet-stream';
  return {id: id(), name: name || 'Attachment', mime: safeMime === 'application/octet-stream' ? imageTypes[extension] ?? safeMime : safeMime, base64, size};
}
export function safeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/^\.+/, '_').slice(0, 160) || 'attachment';
}
