import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_IMAGE_BYTES, validateReferenceFile,
  validateReferenceDimensions, validateFaceCount
} from '../reference-validation.mjs';

test('accepts supported formats at the file size limit', () => {
  for (const type of ['image/jpeg','image/png','image/webp']) {
    assert.equal(validateReferenceFile({type,size:MAX_IMAGE_BYTES}),null);
  }
});
test('rejects missing, wrong-format, empty and oversized files', () => {
  for (const f of [null,{type:'image/svg+xml',size:100},{type:'image/png',size:0},
    {type:'image/jpeg',size:MAX_IMAGE_BYTES+1}]) {
    assert.ok(validateReferenceFile(f));
  }
});
test('accepts minimum and maximum dimensions', () => {
  assert.equal(validateReferenceDimensions(256,256),null);
  assert.equal(validateReferenceDimensions(4096,4096),null);
});
test('rejects tiny, oversized or invalid dimensions', () => {
  for(const dims of [[255,512],[512,4097],[NaN,512],[512,0]]) {
    assert.ok(validateReferenceDimensions(...dims));
  }
});
test('only accepts exactly one detected face', () => {
  assert.equal(validateFaceCount(1),null);
  for (const n of [0,2,3]) assert.ok(validateFaceCount(n));
});
