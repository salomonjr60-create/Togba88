const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');

test('sitemap URLs match the canonical URLs of their pages', () => {
  const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.ok(locations.length > 0);
  for (const [, location] of locations) {
    const url = new URL(location);
    assert.equal(url.origin, 'https://togbalocalhub.com');
    const file = url.pathname.endsWith('/')
      ? `${url.pathname.slice(1)}index.html`
      : `${url.pathname.slice(1)}.html`;
    const canonical = read(file).match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
    assert.ok(canonical, `Missing canonical URL in ${file}`);
    assert.equal(canonical[1], location, `Incorrect sitemap URL for ${file}`);
  }
});

test('blog links and article metadata use directory URLs without redirecting', () => {
  const index = read('blog.html');
  for (const slug of [
    'digital-marketing-uae-small-business',
    'dubai-small-business-marketing-tips',
    'healthcare-marketing-dubai',
  ]) {
    const articlePath = `/blog/${slug}/`;
    const article = read(`blog/${slug}/index.html`);
    assert.ok(index.includes(`href="${articlePath}"`));
    assert.ok(article.includes(`"mainEntityOfPage": "https://togbalocalhub.com${articlePath}"`));
  }
});
