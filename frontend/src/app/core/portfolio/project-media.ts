/** Bundled assets must stay relative so they follow <base href> in a sub-folder deployment. */
export function toAssetPath(path: string): string {
  return path.startsWith('/assets/') ? path.slice(1) : path;
}

const logoCovers = new Set([
  'assets/projects/clubify-main.png',
  'assets/projects/dinecraft-main.png',
  'assets/projects/drivana-main.png',
  'assets/projects/matchup-main.png',
  'assets/projects/scolaria-main.png',
  'assets/brand/monogram-512.png',
]);

export function isLogoCover(path: string | null | undefined): boolean {
  return !path || logoCovers.has(toAssetPath(path));
}
