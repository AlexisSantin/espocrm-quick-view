import {test} from 'node:test';
import assert from 'node:assert/strict';
import {insertFields} from '../src/files/client/custom/modules/quick-view/src/helpers/preferences-layout.js';

const names = rows => rows.map(row => row.map(cell => cell ? cell.name : null));
const BOTH = ['quickViewRowClick', 'quickViewOnNameClick'];

test('adds the preferences on rows of their own below the theme, in order', () => {
    const layout = [
        {rows: [[{name: 'language'}, false]]},
        {tabBreak: true, rows: [[{name: 'theme'}, {name: 'pageContentWidth'}], [{name: 'other'}, false]]},
    ];

    assert.equal(insertFields(layout, BOTH), true);
    assert.deepEqual(names(layout[1].rows), [
        ['theme', 'pageContentWidth'],
        ['quickViewRowClick', null],
        ['quickViewOnNameClick', null],
        ['other', null],
    ]);
});

test('takes the free cell of the row below the theme for the first one', () => {
    const layout = [{rows: [[{name: 'theme'}, {name: 'pageContentWidth'}], [false, {name: 'recordContentWidth'}]]}];

    assert.equal(insertFields(layout, BOTH), true);
    assert.deepEqual(names(layout[0].rows), [
        ['theme', 'pageContentWidth'],
        ['quickViewRowClick', 'recordContentWidth'],
        ['quickViewOnNameClick', null],
    ]);
});

test('adds only the given preferences', () => {
    const layout = [{rows: [[{name: 'theme'}, false]]}];

    assert.equal(insertFields(layout, ['quickViewOnNameClick']), true);
    assert.deepEqual(names(layout[0].rows), [['theme', null], ['quickViewOnNameClick', null]]);
});

test('adds each one only once', () => {
    const layout = [{rows: [[{name: 'theme'}, false]]}];

    insertFields(layout, BOTH);

    assert.equal(insertFields(layout, BOTH), false);
    assert.equal(layout[0].rows.length, 3);
});

test('adds a block of its own when there is no theme field', () => {
    const layout = [{rows: [[{name: 'language'}, false]]}];

    assert.equal(insertFields(layout, BOTH), true);
    assert.deepEqual(names(layout[1].rows), [['quickViewRowClick', null], ['quickViewOnNameClick', null]]);
});

test('adds nothing without preferences', () => {
    const layout = [{rows: [[{name: 'theme'}, false]]}];

    assert.equal(insertFields(layout, []), false);
    assert.equal(layout[0].rows.length, 1);
});

test('ignores a layout that is not a list', () => {
    assert.equal(insertFields(null, BOTH), false);
});
