import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { toCircuitJSON, type Circuit } from './circuit';
import { fromCircuitJSON } from './validate';

export const SHARE_PREFIX = '#c=';
export const SHARE_MAX_LENGTH = 8000;

export function toShareHash(circuit: Circuit): string {
  const payload = compressToEncodedURIComponent(toCircuitJSON(circuit));
  if (payload.length > SHARE_MAX_LENGTH) {
    throw new Error('线路过大，分享链接超过长度上限，请改用 JSON 导出');
  }
  return `${SHARE_PREFIX}${payload}`;
}

export function fromShareHash(hash: string): Circuit | null {
  const marker = hash.indexOf(SHARE_PREFIX);
  if (marker < 0) return null;
  const payload = hash.slice(marker + SHARE_PREFIX.length);
  if (!payload || payload.length > SHARE_MAX_LENGTH) return null;
  try {
    const json = decompressFromEncodedURIComponent(payload);
    if (!json) return null;
    return fromCircuitJSON(json);
  } catch {
    return null;
  }
}

export function shareUrl(circuit: Circuit, baseUrl = typeof window === 'undefined' ? '' : window.location.href): string {
  const clean = baseUrl.split('#')[0].split('?')[0];
  return `${clean}${toShareHash(circuit)}`;
}
