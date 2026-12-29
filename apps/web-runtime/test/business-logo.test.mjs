import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { WexWebsitePartSchema } from '@weerax/schemas';
import { businessLogo, setBusinessLogo } from '../src/business-logo.js';
import { renderTemplate } from '../src/website/render-template.js';
import { templateForWebsite } from '../src/website/website-version.js';
import { headerTemplateTestSnapshot } from '../studio-host/header-template-test-snapshot.js';

const logo = { src: 'https://media.example/logo.svg', alt: 'Logo' };
const imagesIn = (element) => [...(element.type === 'image' ? [element] : []), ...element.children.flatMap(imagesIn)];

function withLogo() {
  const template = structuredClone(headerTemplateTestSnapshot());
  const [image] = template.roots.flatMap(imagesIn);
  image.settings.all = { ...image.settings.all, 'image-source': 'business-logo' };
  return { template, own: image.content.image.src };
}

test('an Image shows the business logo the host gives, and the record never holds its address', async () => {
  const { template, own } = withLogo();
  const { record, part } = await templateForWebsite(template, logo);
  assert.equal(WexWebsitePartSchema.safeParse(part).success, true);
  assert.ok(JSON.stringify(part).includes(logo.src));
  assert.ok(!JSON.stringify(part).includes(own));
  assert.ok(!record.includes(logo.src));
});

test('without a logo there is no picture, and any other Image is as it was', () => {
  const { template, own } = withLogo();
  assert.ok(!renderTemplate(template).html.includes(own));
  assert.ok(renderTemplate(headerTemplateTestSnapshot()).html.includes(own));
});

test('the logo is the one of the host connection', () => {
  setBusinessLogo({ imageUrl: logo.src });
  assert.deepEqual(businessLogo(), logo);
  setBusinessLogo({});
  assert.equal(businessLogo(), null);
  const host = readFileSync(new URL('../src/studio-host.js', import.meta.url), 'utf8');
  assert.match(host, /options\.businessLogoBinding \?\? options\.logoImageBinding/);
});

test('the scuba Header names the business logo and holds no picture for it', () => {
  const header = JSON.parse(readFileSync(new URL('../../../kits/scuba/templates/header.saved.json', import.meta.url), 'utf8'));
  const [image] = header.roots.flatMap(imagesIn);
  assert.equal(image.settings.all['image-source'], 'business-logo');
  assert.equal(image.content, undefined);
});
