import { describe, expect, it } from 'vitest';
import { cssImageUrl } from '@/lib/stations/css-image-url';

describe('cssImageUrl', () => {
  it('wraps a normal address', () => {
    expect(cssImageUrl('https://cdn.example.com/a.jpg')).toBe('url("https://cdn.example.com/a.jpg")');
  });
  it('accepts http too', () => {
    expect(cssImageUrl('http://cdn.example.com/a.jpg')).toBe('url("http://cdn.example.com/a.jpg")');
  });
  it.each([['javascript:alert(1)'], ['data:image/png;base64,AAA'], ['ftp://x.com/a.jpg'], ['file:///etc/passwd'], ['not a url'], [''], ['/relative.jpg']])(
    'refuses %s',
    (address) => {
      expect(cssImageUrl(address)).toBeNull();
    },
  );
  it('cannot be used to close the url and add other CSS', () => {
    const result = cssImageUrl('https://x.com/a.jpg") ; background: red ; ("');
    expect(result).not.toBeNull();
    const inner = (result ?? '').slice('url("'.length, -'")'.length);
    expect(inner).not.toContain('"');
    expect(inner).not.toContain(' ');
  });
  it('turns a backslash and a line break into harmless text', () => {
    const inner = (cssImageUrl('https://x.com/a\\b\nc.jpg') ?? '').slice('url("'.length, -'")'.length);
    expect(inner).not.toContain('\\');
    expect(inner).not.toContain('\n');
  });
});
