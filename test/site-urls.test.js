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
    'seo-for-gyms-in-dubai',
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

test('healthcare article and services page link to each other', () => {
  assert.ok(read('services.html').includes('href="/blog/healthcare-marketing-dubai/"'));
  assert.ok(read('blog/healthcare-marketing-dubai/index.html').includes('href="/services">Our local SEO and marketing services</a>'));
});

test('gym SEO article includes its featured image, schema and requested links', () => {
  const articlePath = '/blog/seo-for-gyms-in-dubai/';
  const article = read(`${articlePath.slice(1)}index.html`);
  const headline = 'SEO for Gyms in Dubai: How to Attract More Members and Grow Your Fitness Business Online';
  assert.ok(article.includes(`<h1>${headline}</h1>`));
  assert.ok(article.includes('href="/services"'));
  assert.ok(read('services.html').includes(`href="${articlePath}"`));
  assert.ok(article.includes('href="https://support.google.com/business/answer/3038177?hl=en"'));
  assert.match(article, /href="\/contact\?service=seo">Get an SEO consultation/);
  const schema = JSON.parse(article.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema['@type'], 'BlogPosting');
  assert.equal(schema.headline, headline);
  assert.equal(schema.mainEntityOfPage, `https://togbalocalhub.com${articlePath}`);
  assert.equal(schema.image, `https://togbalocalhub.com${articlePath}dubai-gym.webp`);
  assert.ok(article.includes(`src="${articlePath}dubai-gym.webp"`));
  const image = readFileSync(path.join(root, articlePath.slice(1), 'dubai-gym.webp'));
  assert.equal(image.toString('ascii', 0, 4), 'RIFF');
  assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  const redirects = read('_redirects');
  assert.match(redirects, /\/blog\/seo-for-gym-in-Dubai\s+\/blog\/seo-for-gyms-in-dubai\/\s+301!/);
  assert.match(redirects, /\/blog\/seo-for-gym-in-Dubai\/\s+\/blog\/seo-for-gyms-in-dubai\/\s+301!/);
});
