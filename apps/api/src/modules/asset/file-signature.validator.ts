export type AllowedMimeType = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

const ALLOWED_EXTENSION_MAP: Record<AllowedMimeType, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'application/pdf': ['.pdf'],
};

const EXT_TO_CANONICAL: Record<AllowedMimeType, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export function detectMagicMimeType(buffer: Buffer): AllowedMimeType | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  // PDF: "%PDF-"
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  return null;
}

export function validateUploadedFileSignature(input: {
  originalName: string;
  declaredMimeType: string;
  buffer: Buffer;
  maxImageBytes: number;
  maxResumeBytes: number;
}): { mimeType: AllowedMimeType; canonicalExt: string } {
  const detected = detectMagicMimeType(input.buffer);
  if (!detected) {
    throw new Error(
      'Unsupported or invalid file content. Only JPG, PNG, WebP, and PDF are allowed.',
    );
  }

  if (input.declaredMimeType.toLowerCase() !== detected) {
    throw new Error('File content does not match declared MIME type.');
  }

  const lowerName = input.originalName.toLowerCase();
  const validExt = ALLOWED_EXTENSION_MAP[detected].some((ext) => lowerName.endsWith(ext));
  if (!validExt) {
    throw new Error('File extension does not match validated file type.');
  }

  const limit = detected === 'application/pdf' ? input.maxResumeBytes : input.maxImageBytes;
  if (input.buffer.length === 0 || input.buffer.length > limit) {
    const mb = (limit / (1024 * 1024)).toFixed(1);
    throw new Error(`File size must be between 1 byte and ${mb} MB.`);
  }

  return { mimeType: detected, canonicalExt: EXT_TO_CANONICAL[detected] };
}

export function sanitizeDisplayFileName(raw: string): string {
  const base = raw.split(/[/\\]/).pop() ?? 'file';
  return (
    base
      .replace(/[^a-zA-Z0-9._ -]/g, '_')
      .trim()
      .slice(0, 140) || 'file'
  );
}
