import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { sortCategoryPosts, sortPostsByUpdated } from '../src/lib/category-sort.js';
import { allCategoryNames, categories, categoryMatches, categoryPath, categoryTrail, labRoutes, legacyCategories, normalizeUrlSlug, postPath } from '../src/config/categories.js';

const titles = ['Level 10 → Level 11', 'Level 2 → Level 3', 'bandit', 'Level 0', 'Level 1 → Level 2'];
const posts = titles.map(title => ({ data: { title } }));
assert.deepEqual(sortCategoryPosts(posts, 'OverTheWire').map(post => post.data.title), [
  'bandit', 'Level 0', 'Level 1 → Level 2', 'Level 2 → Level 3', 'Level 10 → Level 11'
]);
console.log('Bandit level order verified');
const dated = posts.map(post => ({ data: { ...post.data, category: 'OverTheWire', updatedAt: new Date('2026-11-03') } }));
assert.deepEqual(sortPostsByUpdated(dated).map(post => post.data.title), [
  'bandit', 'Level 0', 'Level 1 → Level 2', 'Level 2 → Level 3', 'Level 10 → Level 11'
]);
console.log('Homepage Bandit order verified');
assert.deepEqual(categories.map(c => c.name), [
  'Computer Science', 'Programming', 'Cybersecurity', 'Linux', 'Wargame & CTF', 'Research', 'Projects', 'Misc'
]);
assert.deepEqual(categoryTrail('Baekjoon'), ['Programming', 'Algorithm', 'Baekjoon']);
assert.equal(categoryMatches('CodeTree', 'Programming'), true);
assert.equal(categoryMatches('Algorithm', 'Baekjoon'), false);
assert.equal(categoryMatches('Dreamhack', 'Wargame & CTF'), true);
assert.equal(categoryMatches('Dreamhack', 'Cybersecurity'), false);
assert.equal(categoryMatches('Research', 'Research'), true);
assert.equal(categoryPath('Computer Architecture'), 'computer-science/computer-architecture');
assert.equal(categoryPath('CTF Writeups'), 'wargame-ctf/ctf-writeups');
assert.equal(new Set(allCategoryNames().map(categoryPath)).size, 30);
assert.ok(legacyCategories.every(([, target]) => allCategoryNames().includes(target)));
const pathFor = (category, id) => postPath({ id, data: { category } });
assert.equal(pathFor('Baekjoon', '1002'), 'programming/algorithm/baekjoon/1002');
assert.equal(pathFor('Baekjoon', 'baekjoon-1032'), 'programming/algorithm/baekjoon/1032');
assert.equal(pathFor('Baekjoon', '백준-1000번'), 'programming/algorithm/baekjoon/1000');
assert.equal(pathFor('Misc', '백준-1000번'), 'misc/백준-1000번');
assert.equal(pathFor('Dreamhack', 'dreamhack-dreamhack-tools-cyberchef'), 'wargame-ctf/dreamhack/dreamhack-tools-cyberchef');
assert.equal(pathFor('OverTheWire', 'bandit-75b2803eb6'), 'wargame-ctf/overthewire/bandit');
assert.equal(pathFor('OverTheWire', 'level-1-level-2-11e9e8936e'), 'wargame-ctf/overthewire/bandit/level-1-to-2');
assert.equal(pathFor('Research', 'talktalk-pilot'), 'research/talktalk-pilot');
assert.equal(pathFor('Misc', '하위/한글'), 'misc/하위/한글');

const sample = (id, urlSlug, category = 'Misc') => ({ id, data: { category, urlSlug } });
for (const value of [null, undefined, '', ' \t ']) {
  assert.equal(postPath(sample('백준-1000번', value, 'Baekjoon')), 'programming/algorithm/baekjoon/1000');
}
const custom = sample('백준-1000번', '  나의   Sum.MD  ', 'Baekjoon');
assert.equal(postPath(custom), 'programming/algorithm/baekjoon/나의-sum');
assert.equal(postPath({ id: 'old', data: { category: 'Misc', title: '새 제목' } }), 'misc/old');
assert.equal(normalizeUrlSlug('한글'.normalize('NFD')), '한글');
assert.equal(normalizeUrlSlug('ㄱ ㅏ ABC 123.md'), 'ㄱ-ㅏ-abc-123');
assert.equal(normalizeUrlSlug('한'.repeat(84)), '한'.repeat(84));
for (const value of [
  'https://example.com', '/lab/foo', '../foo', 'a/b', 'a\\b', 'a?b', 'a#b', '%2F', 'a_b', 'a--b',
  '-a', 'a-', '.md', 'a.md.md', '🍎', 'CON', 'aux.md', 'Lpt1', 'com9', '한'.repeat(85), 1000, {}
]) assert.throws(() => normalizeUrlSlug(value));

const routes = labRoutes([custom, sample('unchanged', 'unchanged')]);
const route = path => routes.find(entry => entry.params.path === path)?.props;
assert.equal(route('programming/algorithm/baekjoon/나의-sum').post, custom);
assert.equal(route('programming/algorithm/baekjoon/1000').redirect, custom);
assert.equal(routes.filter(entry => entry.props.redirect).length, 1);
assert.throws(() => labRoutes([sample('a', 'Same'), sample('b', 'same')]), /중복된 주소/);
assert.throws(() => labRoutes([sample('a', 'new'), sample('b', 'a')]), /중복된 주소/);
assert.throws(() => labRoutes([sample('a', 'python', 'Programming')]), /중복된 주소/);
assert.throws(() => labRoutes([sample('a', 'galaxy-a-quantum-home-server', 'Projects')]), /중복된 주소/);
console.log('Post URL overrides, redirects and collision checks verified');

const config = parse(readFileSync(new URL('../.pages.yml', import.meta.url), 'utf8'));
const collection = config.content.find(item => item.name === 'posts');
assert.equal(collection.fields.find(field => field.name === 'urlSlug')?.options.labSlug, true);
const { hierarchy, values } = collection.fields.find(field => field.name === 'category').options;
assert.equal(hierarchy.length, Math.max(...allCategoryNames().map(name => categoryTrail(name).length)));
assert.deepEqual(values, allCategoryNames().map(value => {
  const parent = categoryTrail(value).at(-2);
  return parent ? { value, parent } : value;
}), 'CMS choices and parents must follow the Lab navigation');
console.log('Library paths and CMS category hierarchy verified');
