import assert from 'node:assert/strict';
import { draftOnlyImages } from '../scripts/draft-images.mjs';

const draft = `---
draft: true
---
![figure](/images/figure-1.png)
<img src="/images/posts/detail.webp?size=2">
![shared](/images/shared.jpg)
![external](https://example.org/images/external.png)
`;
const published = '![another use](/images/shared.jpg#section)';
const hidden = new Set(['/images/figure-1.png', '/images/posts/detail.webp']);
assert.deepEqual(draftOnlyImages([draft, published]), hidden);
assert.deepEqual(draftOnlyImages([published, draft]), hidden);
assert.deepEqual(draftOnlyImages([draft.replace('draft: true', 'draft: false')]), new Set());
console.log('Draft images, shared references and republication verified');
