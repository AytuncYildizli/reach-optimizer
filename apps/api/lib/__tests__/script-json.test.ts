import { describe, expect, it } from 'vitest';
import { jsonForScript } from '../script-json';

describe('jsonForScript', () => {
  it('cannot close the script block it is inlined in', () => {
    const payload = { name: '</script><script>alert(1)</script>', bio: '<!-- & -->' };
    const inlined = jsonForScript(payload);

    expect(inlined).not.toContain('<');
    expect(inlined).not.toContain('>');
    expect(inlined).not.toContain('&');
  });

  it('still parses back to the original value', () => {
    const payload = {
      token: 'abc.def.ghi',
      user: { xDisplayName: 'Ada </script> & co', xUsername: 'ada' },
      lines: 'one\u2028two\u2029three',
    };
    expect(JSON.parse(jsonForScript(payload))).toEqual(payload);
  });

  it('escapes the Unicode line and paragraph separators', () => {
    const inlined = jsonForScript({ text: 'a\u2028b\u2029c' });
    expect(inlined).not.toContain('\u2028');
    expect(inlined).not.toContain('\u2029');
  });

  it('leaves ordinary JSON unchanged', () => {
    expect(jsonForScript({ ok: true, count: 3, label: 'plain "quoted" text' })).toBe(
      '{"ok":true,"count":3,"label":"plain \\"quoted\\" text"}',
    );
  });
});
