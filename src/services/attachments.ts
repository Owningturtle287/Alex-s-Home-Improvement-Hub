import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MAX_ATTACHMENT_BYTES, type Attachment } from '../model';
import { attachmentFromData, safeFilename } from './attachmentCommon';

export async function pickAttachment(images: boolean): Promise<Attachment | null> {
  const result = await DocumentPicker.getDocumentAsync({type: images ? 'image/*' : '*/*', copyToCacheDirectory: true});
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  if (asset.size !== undefined && asset.size > MAX_ATTACHMENT_BYTES) throw new Error('Each attachment must be 10 MB or smaller.');
  const file = new File(asset.uri);
  if (file.size > MAX_ATTACHMENT_BYTES) throw new Error('Each attachment must be 10 MB or smaller.');
  return attachmentFromData(asset.name, asset.mimeType, await file.base64());
}

export async function openAttachment(attachment: Attachment) {
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable.');
  const file = new File(Paths.cache, 'hub-' + safeFilename(attachment.id) + '-' + safeFilename(attachment.name));
  file.create({overwrite: true});
  file.write(attachment.base64, {encoding: 'base64'});
  await Sharing.shareAsync(file.uri, {mimeType: attachment.mime, dialogTitle: attachment.name});
}
