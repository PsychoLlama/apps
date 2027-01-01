import { imageSource, linkDestination } from '../destination';

it.each(['https://a.dev/b?c#d', 'http://a.dev/', 'mailto:a@b.dev'])(
  'links to %j',
  (url) => {
    expect(linkDestination(url)).toBe(url);
  },
);

it.each([
  'javascript:alert(1)',
  ' JavaScript:alert(1)',
  'java\nscript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'vbscript:x',
  'file:///etc/passwd',
  './guide.md',
  '//a.dev',
  '#heading',
  '',
])('goes nowhere for %j', (url) => {
  expect(linkDestination(url)).toBeUndefined();
  expect(imageSource(url)).toBeUndefined();
});
