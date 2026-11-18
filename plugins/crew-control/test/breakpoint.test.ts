import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMobileWidth, MOBILE_QUERY } from '../web/src/app/lib/breakpoint.js';

test('HP bila lebar di bawah 900 px, desktop mulai 900', () => {
  assert.equal(isMobileWidth(375), true);
  assert.equal(isMobileWidth(899), true);
  assert.equal(isMobileWidth(900), false);
  assert.equal(MOBILE_QUERY, '(max-width: 899px)');
});
