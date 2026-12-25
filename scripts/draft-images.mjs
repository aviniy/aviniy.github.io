import { readFile, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from 'astro/markdown';

const imagePath = /(?:^|[\s("'=<])(\/images\/[\p{L}\p{N}._/-]+\.(?:png|jpe?g|webp|gif|avif|svg))(?=[?#\s)"'>]|$)/giu;

export function draftOnlyImages(sources) {
  const drafts = new Set();
  const published = new Set();
  for (const source of sources) {
    const { frontmatter, content } = parseFrontmatter(source);
    const images = frontmatter.draft === true ? drafts : published;
    for (const [, url] of content.matchAll(imagePath)) images.add(url);
  }
  return drafts.difference(published);
}

export async function excludeDraftImages({ dir }) {
  const posts = path.resolve('src/content/posts');
  const files = await readdir(posts, { recursive: true });
  const sources = await Promise.all(files.filter(file => /\.mdx?$/.test(file))
    .map(file => readFile(path.join(posts, file), 'utf8')));
  const hidden = draftOnlyImages(sources);
  if (!hidden.size) return;

  // Only remove copies from Astro's output. Never use a post URL as a filesystem path.
  const output = fileURLToPath(dir);
  const images = await readdir(path.join(output, 'images'), { recursive: true, withFileTypes: true });
  for (const image of images) {
    if (!image.isFile()) continue;
    const file = path.join(image.parentPath, image.name);
    const url = '/' + path.relative(output, file).split(path.sep).join('/');
    if (hidden.has(url)) await unlink(file);
  }
}
