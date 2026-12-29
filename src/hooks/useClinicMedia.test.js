import { describe, expect, it } from 'vitest';
import { MEDIA_MAX_BYTES, MEDIA_MAX_FILES, mediaFileProblem } from './useClinicMedia';

const file = (type, size = 1000) => ({ type, size });

describe('mediaFileProblem', () => {
  it('accepts a small JPG, PNG or WebP', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(mediaFileProblem(file(type), 0)).toBeNull();
    }
  });

  it('refuses other types, big files and a full clinic, with the reason', () => {
    expect(mediaFileProblem(file('application/pdf'), 0)).toMatch(/JPG, PNG or WebP/);
    expect(mediaFileProblem(file('image/png', MEDIA_MAX_BYTES + 1), 0)).toMatch(/5 MB/);
    expect(mediaFileProblem(file('image/png'), MEDIA_MAX_FILES)).toMatch(/already has 20 photos/);
  });
});
