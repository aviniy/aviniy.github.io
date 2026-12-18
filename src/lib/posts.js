import { getCollection } from 'astro:content';
import { categoryPath, postPath } from '../config/categories.js';
import { sortPostsByUpdated } from './category-sort.js';

export const basePath = import.meta.env.BASE_URL;
export const rootUrl = (path = '') => `${basePath}${path.replace(/^\//, '')}`;
export const url = (path = '') => rootUrl(`lab/${path.replace(/^\//, '')}`);
export async function allPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return sortPostsByUpdated(posts);
}
export const categoryUrl = name => url(`${categoryPath(name)}/`);
export const postUrl = post => url(postPath(post).split('/').map(encodeURIComponent).join('/') + '/');
export const date = value => new Intl.DateTimeFormat('ko-KR', { year:'numeric', month:'2-digit', day:'2-digit' }).format(value);
