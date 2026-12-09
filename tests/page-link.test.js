import {test} from 'node:test';
import assert from 'node:assert/strict';

import {isCurrentPage} from '../src/files/client/custom/modules/quick-view/src/helpers/page-link.js';

test('a link to the record shown under the quick view is the current page', () => {
    assert.equal(isCurrentPage('#Lead/view/abc', '#Lead/view/abc'), true);
});

test('a link to another record or another page is not', () => {
    assert.equal(isCurrentPage('#Lead/view/abd', '#Lead/view/abc'), false);
    assert.equal(isCurrentPage('#Contact/view/abc', '#Lead/view/abc'), false);
    assert.equal(isCurrentPage('#Lead', '#Lead/view/abc'), false);
});

test('a trailing slash or an encoded character makes no difference', () => {
    assert.equal(isCurrentPage('#Lead/view/abc/', '#Lead/view/abc'), true);
    assert.equal(isCurrentPage('#Lead/list/q%3Dx', '#Lead/list/q=x'), true);
});

test('an empty hash, a bare # or a missing address is never the current page', () => {
    assert.equal(isCurrentPage('', ''), false);
    assert.equal(isCurrentPage('#', '#'), false);
    assert.equal(isCurrentPage('#Lead/view/abc', undefined), false);
    assert.equal(isCurrentPage(undefined, '#Lead/view/abc'), false);
});
