/**
 * Unit tests for `resolveNative` — the shared detector behind `<Link>` and
 * `<LinkButton>`'s `native` prop. It decides whether a link renders a native
 * `<a>` (verbatim href) or the router's `<A>` (path resolution).
 */

import { resolveNative, resolveNativeRel, resolveRouterHref } from '../native';

describe('native links', () => {
  describe('resolveNative', () => {
    it.each([
      'mailto:hi@example.com',
      'tel:+15551234',
      'sms:+15551234',
      'blob:https://example.com/uuid',
    ])('infers native for the allow-listed scheme %s', (href) => {
      expect(resolveNative(undefined, href)).toBe(true);
    });

    it.each([
      '/about',
      'https://example.com',
      '//cdn.example.com/x',
      'javascript:alert(1)',
      'data:text/html,<script>',
    ])('infers the router link for %s', (href) => {
      // Everything outside the allow-list — in-app paths, http(s) URLs, and
      // script-executing schemes alike — falls to the router, which neutralizes
      // the dangerous ones instead of rendering a clickable native anchor.
      expect(resolveNative(undefined, href)).toBe(false);
    });

    it('treats a missing href as non-native', () => {
      expect(resolveNative(undefined, undefined)).toBe(false);
    });

    it('honors an explicit `native` over the inferred default', () => {
      expect(resolveNative(true, '/about')).toBe(true);
      expect(resolveNative(false, 'mailto:hi@example.com')).toBe(false);
    });
  });

  describe('resolveNativeRel', () => {
    it("leaves a router link's rel alone", () => {
      expect(resolveNativeRel(false, undefined)).toBeUndefined();
      expect(resolveNativeRel(false, 'noopener')).toBe('noopener');
    });

    it('marks a native link external', () => {
      expect(resolveNativeRel(true, undefined)).toBe('external');
    });

    it('adds external beside what was passed', () => {
      expect(resolveNativeRel(true, 'noopener  noreferrer')).toBe(
        'noopener noreferrer external',
      );
    });

    it('does not repeat an external already there', () => {
      expect(resolveNativeRel(true, 'external noopener')).toBe(
        'external noopener',
      );
    });
  });

  describe('resolveRouterHref', () => {
    it.each(['/about', 'about', '?tab=2', '#top', 'https://example.com/x'])(
      'keeps %s',
      (href) => {
        expect(resolveRouterHref(href)).toBe(href);
      },
    );

    it.each([
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      '  javascript:alert(1)',
      'java\tscript:alert(1)',
      'data:text/html,<script>',
      'vbscript:msgbox(1)',
    ])('drops %j, which would run script', (href) => {
      expect(resolveRouterHref(href)).toBeUndefined();
    });
  });
});
