import { postRedirects } from './post-redirects.js';

function category(name, children = []) {
  return { name, children: children.map(child => typeof child === 'string' ? category(child) : child) };
}

export const categories = [
  category('Computer Science', ['Computer Architecture', 'Operating Systems', 'Network', 'Data Structures']),
  category('Programming', ['C', 'Python', 'Assembly', category('Algorithm', ['Baekjoon', 'CodeTree'])]),
  category('Cybersecurity', [
    'System Security', 'Web Security', 'Mobile Security', 'Reverse Engineering',
    'Cryptography', 'Digital Forensics'
  ]),
  category('Linux'),
  category('Wargame & CTF', ['Dreamhack', 'OverTheWire', 'CTF Writeups']),
  category('Research', ['Threat Analysis', 'Vulnerability Research', 'Paper Review']),
  category('Projects'),
  category('Misc')
];

const trails = new Map();
function indexCategories(nodes, parents = []) {
  for (const { name, children } of nodes) {
    if (trails.has(name)) throw new Error(`중복된 분류: ${name}`);
    const trail = [...parents, name];
    trails.set(name, trail);
    indexCategories(children, trail);
  }
}
indexCategories(categories);

export const allCategoryNames = () => [...trails.keys()];
export function categoryTrail(name) {
  const trail = trails.get(name);
  if (!trail) throw new Error(`등록되지 않은 분류: ${name}`);
  return trail;
}
export const categoryMatches = (postCategory, name) => categoryTrail(postCategory).includes(name);
export const categoryPath = name => categoryTrail(name)
  .map(part => part.toLowerCase().replace(/[^a-z0-9]+/g, '-')).join('/');

export function normalizeUrlSlug(value) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new Error('주소는 문자열로 입력하세요.');
  const input = value.normalize('NFC').trim();
  if (!input) return '';
  const slug = input.replace(/\.md$/i, '').trim().toLowerCase().replace(/\s+/g, '-');
  if (!/^[a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]+(?:-[a-z0-9가-힣ㄱ-ㅎㅏ-ㅣ]+)*$/.test(slug)) {
    throw new Error('주소에는 한글, 영문, 숫자와 단어 사이의 하이픈만 사용할 수 있습니다.');
  }
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(slug)) {
    throw new Error('파일명으로 사용할 수 없는 예약어입니다.');
  }
  if (new TextEncoder().encode(slug).length > 252) throw new Error('주소는 UTF-8 기준 252바이트 이하여야 합니다.');
  return slug;
}

function defaultPostPath({ id, data: { category } }) {
  let slug = id;
  if (category === 'Baekjoon') slug = id.replace(/^(?:baekjoon-|백준-?)(\d+)번?$/, '$1');
  if (category === 'Dreamhack') slug = id.replace(/^dreamhack-(?=.)/, '');
  if (category === 'OverTheWire') {
    const bandit = /^(bandit|level-\d+(?:-level-\d+)?)-[a-f0-9]{10}$/.exec(id);
    if (bandit) slug = bandit[1] === 'bandit' ? 'bandit' : 'bandit/' + bandit[1].replace('-level-', '-to-');
  }
  return `${categoryPath(category)}/${slug}`;
}

export function postPath(post) {
  const slug = normalizeUrlSlug(post.data.urlSlug);
  return slug ? `${categoryPath(post.data.category)}/${slug}` : defaultPostPath(post);
}

export function labRoutes(posts) {
  const routes = new Map();
  function add(path, props) {
    if (routes.has(path) || postRedirects.has(`/lab/${path}/`)) {
      throw new Error(`중복된 주소: /lab/${path}/`);
    }
    routes.set(path, { params: { path }, props });
  }
  for (const name of allCategoryNames()) add(categoryPath(name), { name });
  for (const post of posts) {
    const path = postPath(post);
    const original = defaultPostPath(post);
    add(path, { post });
    if (original !== path) add(original, { redirect: post });
  }
  return [...routes.values()];
}

// Keep links to category pages published before the library was reorganized.
const aliases = {
  'Information Security': 'Cybersecurity',
  'Network Security': 'Cybersecurity',
  Wargame: 'Wargame & CTF',
  'OverTheWire Bandit': 'OverTheWire',
  'Dreamhack Web': 'Dreamhack',
  'Dreamhack Misc': 'Dreamhack',
  'Dreamhack Forensics': 'Dreamhack',
  'Dreamhack System Hacking': 'Dreamhack',
  'Dreamhack Reversing': 'Dreamhack',
  'Dreamhack Pwnable': 'Dreamhack',
  'Dreamhack Crypto': 'Dreamhack',
  'Linux Basics': 'Linux',
  Commands: 'Linux',
  'Shell Scripting': 'Linux',
  'Vulnerability Analysis': 'Threat Analysis',
  'CVE Research': 'Vulnerability Research',
  'Security Tools': 'Research',
  'Study Notes': 'Computer Science'
};
export const legacyCategories = [
  ...allCategoryNames().map(name => [name, name]),
  ...Object.entries(aliases)
];
