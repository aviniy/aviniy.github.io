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

export function postPath({ id, data: { category } }) {
  let slug = id;
  if (category === 'Baekjoon') slug = id.replace(/^baekjoon-(?=\d+$)/, '');
  if (category === 'Dreamhack') slug = id.replace(/^dreamhack-(?=.)/, '');
  if (category === 'OverTheWire') {
    const bandit = /^(bandit|level-\d+(?:-level-\d+)?)-[a-f0-9]{10}$/.exec(id);
    if (bandit) slug = bandit[1] === 'bandit' ? 'bandit' : 'bandit/' + bandit[1].replace('-level-', '-to-');
  }
  return `${categoryPath(category)}/${slug}`;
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
