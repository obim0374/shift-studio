import { test } from 'node:test';
import assert from 'node:assert/strict';

// A minimal DOM stand-in tests the UI's state transitions without accessing
// a real camera, network, or personal image.
class Element {
  constructor() { this.listeners = {}; this.value = ''; this.hidden = true; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  async trigger(type) { await this.listeners[type]?.(); }
  removeAttribute(name) { delete this[name]; }
}
const ids = ['referenceConsent','referenceFile','referencePreview','referenceImage',
  'referenceCheck','referenceBadge','referenceStatus','referenceRemove',
  'referenceName','referenceDimensions'];
const elements = Object.fromEntries(ids.map(id => [id,new Element()]));
const image = elements.referenceImage;
image.naturalWidth = 512; image.naturalHeight = 512;
image.decode = async () => {};

globalThis.document = { getElementById: id => elements[id] };
globalThis.window = new Element();
await import('../reference-image.js');
const {referenceConsent: consent, referenceFile: input, referencePreview: preview,
referenceCheck: check, referenceBadge: badge, referenceRemove: remove} = elements;

test('consent enables selection, valid image previews, removal clears', async () => {
  assert.equal(consent.checked,false);
  assert.equal(input.disabled,true);
  consent.checked = true;
  await consent.trigger('change');
  assert.equal(input.disabled,false);
  input.files = [new File(['test'], 'authorized-test.png', {type:'image/png'})];
  await input.trigger('change');
  assert.equal(preview.hidden,false);
  assert.equal(check.disabled,false);
  assert.equal(badge.textContent,'IMAGE SELECTED');
  await remove.trigger('click');
  assert.equal(preview.hidden,true);
  assert.equal(check.disabled,true);
});

test('rejects invalid file and clears selected reference when consent is withdrawn', async () => {
  input.files = [new File(['abc'],'text.txt',{type:'text/plain'})];
  await input.trigger('change');
  assert.equal(badge.textContent,'INVALID FILE');
  assert.equal(preview.hidden,true);
  input.files = [new File(['test'],'authorized-test.webp',{type:'image/webp'})];
  await input.trigger('change');
  assert.equal(preview.hidden,false);
  consent.checked = false;
  await consent.trigger('change');
  assert.equal(input.disabled,true);
  assert.equal(preview.hidden,true);
  assert.equal(check.disabled,true);
});
