/**
 * Unit tests for `resolveHref`, the guard `<Link>` and `<LinkButton>`
 * put every `href` through.
 */

import { resolveHref } from '../anchor';

describe('resolveHref', () => {
  it.each([
    '/about',
    'about',
    '?tab=2',
    '#top',
    'https://example.com/x',
    'mailto:hi@example.com',
    'tel:+15551234',
    'sms:+15551234',
    'blob:https://example.com/uuid',
  ])('keeps %s', (href) => {
    expect(resolveHref(href)).toBe(href);
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    '  javascript:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>',
    'vbscript:msgbox(1)',
  ])('drops %j, which would run script', (href) => {
    expect(resolveHref(href)).toBeUndefined();
  });
});
