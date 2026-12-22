import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { load } from 'cheerio';
import JSZip from 'jszip';

const zip = new JSZip();
zip.file('노트.html','<html><head><title>한글 노트</title></head><body><main><h1>시작</h1><h2>개요</h2><p>내용 <a href="다음.html">다음</a></p><img src="노트/사진.png" alt="사진"><pre><code>echo hello</code></pre><table><tr><td>값</td></tr></table><details><summary>펼치기</summary><p>내용</p></details><script>alert(1)</script><a href="javascript:alert(1)">위험</a></main></body></html>');
zip.file('다음.html','<html><head><title>다음 글</title></head><body><main><h2>두 번째</h2></main></body></html>');
zip.file('bandit/Level 0.html','<html><head><title>Level 0</title></head><body><main><h2>접속</h2><a href="../다음.html">다음</a><img src="../노트/사진.png"></main></body></html>');
zip.file('Dreamhack/Web/Web Challenge.html','<html><head><title>Web Challenge</title></head><body><main><h2>분석</h2></main></body></html>');
zip.file('Programming/Algorithm/CodeTree/Example.html','<main><a href="../../../bandit/Level%200.html">Level 0</a></main>');
zip.file('Linux Basics/Intro.html','<main><h1>Intro</h1></main>');
zip.file('노트/사진.png',Buffer.from('89504e470d0a1a0a','hex'));

const project = await fs.realpath(process.cwd());
const root = await fs.mkdtemp(path.join(project,'.notion-test-'));
try {
  const postsDir = path.join(root,'src/content/posts');
  const assetDir = path.join(root,'public/assets/notion');
  const zipPath = path.join(root,'imports','sample-test.zip');
  await fs.cp(path.join(project,'src'),path.join(root,'src'),{
    recursive: true,
    filter: file => file !== path.join(project,'src/content')
  });
  for (const file of ['astro.config.mjs','package.json']) {
    await fs.copyFile(path.join(project,file),path.join(root,file));
  }
  await fs.mkdir(path.dirname(zipPath));
  await fs.writeFile(zipPath,await zip.generateAsync({type:'nodebuffer'}));
  const run = () => spawnSync(process.execPath,[path.join(project,'scripts/import-notion.mjs')],{cwd:root,encoding:'utf8',env:{...process.env,NOTION_IMPORT_FILE:'sample-test.zip'}});
  const first = run(); assert.equal(first.status,0,first.stderr);
  const created = await fs.readdir(postsDir);
  assert.equal(created.length,6);
  const readPost = prefix => fs.readFile(path.join(postsDir,created.find(x=>x.startsWith(prefix))),'utf8');
  const bandit = await readPost('level-0-');
  assert.match(bandit,/category: "OverTheWire"/);
  assert.match(bandit,/tags: \["Bandit"\]/);
  const dreamhack = await readPost('web-challenge-');
  assert.match(dreamhack,/category: "Dreamhack"/);
  assert.match(dreamhack,/tags: \["Web"\]/);
  const example = await readPost('example-');
  assert.match(example,/category: "CodeTree"/);
  assert.match(example,/href="\/lab\/wargame-ctf\/overthewire\/bandit\/level-0\/"/);
  assert.match(await readPost('intro-'),/category: "Linux"/);
  const page = await readPost('노트-');
  assert.match(page,/category: "Misc"/);
  const next = created.find(x=>x.startsWith('다음-')).replace(/\.md$/,'');
  const assets = await fs.readdir(assetDir);
  assert.equal(assets.length,1);
  const checkLinks = html => {
    assert.ok(html.includes(`href="/lab/misc/${next}/"`));
    assert.ok(html.includes(`src="/assets/notion/${assets[0]}"`));
  };
  checkLinks(page);
  checkLinks(bandit);
  assert.match(page,/<pre>/); assert.match(page,/<table>/); assert.match(page,/<details>/);
  assert.doesNotMatch(page,/<script|javascript:/i);
  const second = run(); assert.equal(second.status,0,second.stderr);
  assert.deepEqual(await fs.readdir(postsDir),created);
  assert.match(second.stdout,/0개 페이지 가져오기 완료/);

  const koreanSlug = '메모리와-포인터';
  const koreanTitle = '메모리와 포인터';
  await fs.writeFile(path.join(postsDir,`${koreanSlug}.md`),`---
title: "${koreanTitle}"
category: "Computer Architecture"
createdAt: "2026-01-01"
updatedAt: "2026-01-01"
---

포인터에는 메모리 주소가 저장됩니다.

---

# 주소
## 변수
### 예시
#### 참고
# 주소
`,{encoding:'utf8',flag:'wx'});

  const problems = [
    { id: '1000', title: '백준 1000번', slug: '', path: '1000' },
    { id: '백준-1002번', title: '백준 1002번', slug: '  ', path: '1002' },
    { id: 'original', title: '백준 1001번', slug: 'Easy Sum.md', path: 'easy-sum' },
  ];
  for (const { id, title, slug } of problems) {
    const frontmatter = [
      '---', 'title: "' + title + '"', 'category: Baekjoon', 'urlSlug: "' + slug + '"',
      'createdAt: "2026-01-01"', 'updatedAt: "2026-01-01"', '---', '', title,
    ].join('\n');
    await fs.writeFile(path.join(postsDir,id + '.md'),frontmatter,{encoding:'utf8',flag:'wx'});
  }

  const build = spawnSync(process.execPath,[path.join(project,'node_modules/astro/bin/astro.mjs'),'build'],{cwd:root,encoding:'utf8'});
  assert.equal(build.status,0,build.stderr || build.stdout);
  const categoryUrl = '/lab/computer-science/computer-architecture/';
  const articleUrl = `${categoryUrl}${encodeURIComponent(koreanSlug)}/`;
  const article = load(await fs.readFile(path.join(root,'dist',categoryUrl,koreanSlug,'index.html'),'utf8'));
  assert.equal(article('#post-title').text().trim(),koreanTitle);
  assert.equal(article('article .prose p').first().text().trim(),'포인터에는 메모리 주소가 저장됩니다.');
  assert.equal(article('.prose hr').length,1);
  const checkToc = ($, titles) => {
    const headings = $('.prose').find('h1,h2,h3').toArray();
    const ids = headings.map(h => $(h).attr('id'));
    assert.ok(ids.every(Boolean));
    assert.equal(new Set(ids).size,titles.length);
    for (const nav of ['.toc', '.mobile-toc']) {
      const links = $(nav + ' a').toArray();
      assert.deepEqual(links.map(a => $(a).text()),titles);
      assert.deepEqual(links.map(a => $(a).attr('href')),ids.map(id => '#' + id));
      assert.deepEqual(links.map(a => $(a).attr('data-depth')),headings.map(h => h.tagName.slice(1)));
    }
  };
  checkToc(article,['주소','변수','예시','주소']);
  assert.equal(new URL(article('link[rel="canonical"]').attr('href')).pathname,articleUrl);
  const breadcrumbs = article('article .breadcrumbs a').toArray().map(link => [
    article(link).text().trim(), article(link).attr('href')
  ]);
  assert.deepEqual(breadcrumbs,[
    ['Home','/lab/'],
    ['Computer Science','/lab/computer-science/'],
    ['Computer Architecture',categoryUrl]
  ]);
  const search = load(await fs.readFile(path.join(root,'dist/lab/search/index.html'),'utf8'));
  const result = JSON.parse(search('#search-data').text()).find(post => post.title === koreanTitle);
  assert.equal(result?.url,articleUrl);
  assert.equal(result.category,'Computer Science / Computer Architecture');

  const slug = created.find(x=>x.startsWith('노트-')).replace(/\.md$/,'');
  const output = await fs.readFile(path.join(root,'dist','lab','misc',slug,'index.html'),'utf8');
  checkLinks(output);
  checkLinks(await fs.readFile(path.join(root,'dist/lab/wargame-ctf/overthewire/bandit/level-0/index.html'),'utf8'));
  assert.match(output,/id="개요-0"/);
  checkToc(load(output),['시작','개요']);
  const target = '/lab/wargame-ctf/overthewire/bandit/level-0/';
  const id = created.find(file => file.startsWith('level-0-')).slice(0,-3);
  for (const prefix of ['posts', 'lab/posts']) {
    const redirect = await fs.readFile(path.join(root, 'dist', prefix, id, 'index.html'), 'utf8');
    assert.ok(redirect.includes(`content="0;url=${target}"`));
    assert.ok(redirect.includes(`data-href="${target}"`));
  }
  const sitemap = await fs.readFile(path.join(root,'dist','sitemap-0.xml'),'utf8');
  assert.ok(sitemap.includes(target));

  const base = '/lab/programming/algorithm/baekjoon/';
  const results = JSON.parse(search('#search-data').text());
  const readProblem = async id => load(await fs.readFile(path.join(root,'dist',base,id,'index.html'),'utf8'));
  for (const { title, path: slug } of problems) {
    const url = base + slug + '/';
    const post = await readProblem(slug);
    assert.equal(post('article h1').text().trim(),title);
    assert.equal(new URL(post('link[rel="canonical"]').attr('href')).pathname,url);
    assert.equal(results.find(item => item.title === title)?.url,url);
    assert.ok(sitemap.includes(url));
  }
  const original = await readProblem('original');
  assert.equal(original('script[data-href]').attr('data-href'),base + 'easy-sum/');
  assert.equal(new URL(original('link[rel="canonical"]').attr('href')).pathname,base + 'easy-sum/');
  assert.ok(!sitemap.includes(base + 'original/'));
  assert.doesNotMatch(sitemap, /\/(?:posts|category)\//);
  console.log('Notion ZIP import verified');
} finally {
  assert.equal(path.dirname(root),project);
  assert.equal(await fs.realpath(root),root);
  await fs.rm(root,{recursive:true,maxRetries:3});
}
