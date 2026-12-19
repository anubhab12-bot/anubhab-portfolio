import {
  detectMagicMimeType,
  sanitizeDisplayFileName,
  validateUploadedFileSignature,
} from './file-signature.validator';

describe('file-signature.validator', () => {
  it('detects PNG, JPEG, WebP, and PDF magic bytes', () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');
    const pdf = Buffer.from('%PDF-1.7\n1 0 obj', 'ascii');

    expect(detectMagicMimeType(png)).toBe('image/png');
    expect(detectMagicMimeType(jpg)).toBe('image/jpeg');
    expect(detectMagicMimeType(webp)).toBe('image/webp');
    expect(detectMagicMimeType(pdf)).toBe('application/pdf');
  });

  it('rejects disguised executable or SVG content', () => {
    const exe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00', 'binary');
    expect(detectMagicMimeType(exe)).toBeNull();
    expect(() =>
      validateUploadedFileSignature({
        originalName: 'avatar.png',
        declaredMimeType: 'image/png',
        buffer: exe,
        maxImageBytes: 5 * 1024 * 1024,
        maxResumeBytes: 10 * 1024 * 1024,
      }),
    ).toThrow(/Unsupported or invalid/);
  });

  it('rejects mismatched extension or MIME type', () => {
    const pdf = Buffer.from('%PDF-1.7\n1 0 obj', 'ascii');
    expect(() =>
      validateUploadedFileSignature({
        originalName: 'fake.png',
        declaredMimeType: 'application/pdf',
        buffer: pdf,
        maxImageBytes: 5 * 1024 * 1024,
        maxResumeBytes: 10 * 1024 * 1024,
      }),
    ).toThrow(/extension/);
  });

  it('sanitizes path traversal characters from display filenames', () => {
    expect(sanitizeDisplayFileName('../../etc/passwd')).toBe('passwd');
    expect(sanitizeDisplayFileName('my<script>file.pdf')).toBe('my_script_file.pdf');
  });
});
