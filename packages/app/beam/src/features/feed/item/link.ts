/**
 * The address a shared item points at, if the whole of it is a web link.
 * Only `http` and `https`: an item came from another device, and anything
 * else it calls a link is not one this app will open.
 */
export const linkOf = (body: string): string | null => {
  if (/\s/.test(body) || !URL.canParse(body)) return null;

  const { protocol, href } = new URL(body);
  return protocol === 'https:' || protocol === 'http:' ? href : null;
};
