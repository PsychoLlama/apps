/** Unit tests for how a shared file is shown, opened, and measured. */

import { formatBytes, isPreviewable, openableType } from '../file';

describe('isPreviewable', () => {
  it('shows the image types a browser decodes as pixels', () => {
    expect(isPreviewable({ type: 'image/png', size: 10 })).toBe(true);
    expect(isPreviewable({ type: 'image/jpeg', size: 10 })).toBe(true);
  });

  it('keeps documents, unknown types, and huge images as files', () => {
    expect(isPreviewable({ type: 'image/svg+xml', size: 10 })).toBe(false);
    expect(isPreviewable({ type: 'application/pdf', size: 10 })).toBe(false);
    expect(isPreviewable({ type: '', size: 10 })).toBe(false);
    expect(isPreviewable({ type: 'image/png', size: 64 * 1024 * 1024 })).toBe(
      false,
    );
  });
});

describe('openableType', () => {
  it('opens what a browser only draws or plays', () => {
    expect(openableType({ type: 'image/png' })).toBe('image/png');
    expect(openableType({ type: 'application/pdf' })).toBe('application/pdf');
    expect(openableType({ type: 'video/mp4' })).toBe('video/mp4');
  });

  it('says for itself what encoding plain text is in', () => {
    expect(openableType({ type: 'text/plain' })).toBe(
      'text/plain;charset=utf-8',
    );
    expect(openableType({ type: 'Text/Plain; charset=utf-7' })).toBe(
      'text/plain;charset=utf-8',
    );
  });

  it('refuses anything that could run a script, and anything unknown', () => {
    expect(openableType({ type: 'text/html' })).toBeNull();
    expect(openableType({ type: 'image/svg+xml' })).toBeNull();
    expect(openableType({ type: 'application/xhtml+xml' })).toBeNull();
    expect(openableType({ type: 'application/zip' })).toBeNull();
    expect(openableType({ type: '' })).toBeNull();
  });
});

describe('formatBytes', () => {
  it('reads as people read sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1_500_000)).toBe('1.4 MB');
    expect(formatBytes(250 * 1024 * 1024)).toBe('250 MB');
    expect(formatBytes(3 * 1024 ** 3)).toBe('3.0 GB');
  });

  it('never goes below nothing', () => {
    expect(formatBytes(-1)).toBe('0 B');
  });
});
