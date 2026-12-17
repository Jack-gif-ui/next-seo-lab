const canonicalPath = /^\/w\/wholesale-([a-z0-9]+(?:-[a-z0-9]+)*)\.html$/;
const legacyPath = /^\/(?:s|wholesale)\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\.html)?$/;
const legacyWholesalePath = /^\/w\/(?:wholesale-)?([a-z0-9]+(?:-[a-z0-9]+)*)(?:\.html)?$/;

export function keywordSegment(slug: string): string {
  return `wholesale-${slug}.html`;
}

export function keywordPath(slug: string): string {
  return `/w/${keywordSegment(slug)}`;
}

export function getKeywordSlug(pathname: string): string | undefined {
  return canonicalPath.exec(pathname)?.[1];
}

export function getLegacyKeywordSlug(pathname: string): string | undefined {
  return legacyPath.exec(pathname)?.[1] ?? legacyWholesalePath.exec(pathname)?.[1];
}


// 关键词 URL 生成与解析