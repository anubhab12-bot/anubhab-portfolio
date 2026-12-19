import { resolveCloudinaryTarget, signCloudinaryParams } from './cloudinary-storage.adapter';

describe('cloudinary-storage.adapter', () => {
  it('signs sorted parameters with SHA-1 and API secret', () => {
    const sig = signCloudinaryParams(
      { timestamp: 1700000000, folder: 'anubhab-portfolio', public_id: 'abc' },
      'my_secret',
    );
    expect(sig).toMatch(/^[a-f0-9]{40}$/);
  });

  it('routes images to image resourceType and PDFs to raw resourceType', () => {
    const img = resolveCloudinaryTarget('1234567890abcdef1234.png');
    expect(img).toEqual({
      resourceType: 'image',
      publicId: '1234567890abcdef1234',
      fullPublicId: 'anubhab-portfolio/1234567890abcdef1234',
    });

    const pdf = resolveCloudinaryTarget('1234567890abcdef1234.pdf');
    expect(pdf).toEqual({
      resourceType: 'raw',
      publicId: '1234567890abcdef1234.pdf',
      fullPublicId: 'anubhab-portfolio/1234567890abcdef1234.pdf',
    });
  });

  it('blocks invalid or traversal storage keys', () => {
    expect(() => resolveCloudinaryTarget('../../etc/passwd')).toThrow(/Invalid asset storage key/);
  });
});
