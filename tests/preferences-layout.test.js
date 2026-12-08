import {test} from 'node:test';
import assert from 'node:assert/strict';
import {insertField} from '../src/files/client/custom/modules/quick-view/src/helpers/preferences-layout.js';

const names = rows => rows.map(row => row.map(cell => cell ? cell.name : null));

test('adds the preference on a row of its own below the theme', () => {
    const layout = [
        {rows: [[{name: 'language'}, false]]},
        {tabBreak: true, rows: [[{name: 'theme'}, {name: 'pageContentWidth'}], [{name: 'other'}, false]]},
    ];

    assert.equal(insertField(layout), true);
    assert.deepEqual(names(layout[1].rows), [
        ['theme', 'pageContentWidth'], ['quickViewOnNameClick', null], ['other', null],
    ]);
});

test('takes the free cell of the row below the theme', () => {
    const layout = [{rows: [[{name: 'theme'}, {name: 'pageContentWidth'}], [false, {name: 'recordContentWidth'}]]}];

    assert.equal(insertField(layout), true);
    assert.deepEqual(names(layout[0].rows), [
        ['theme', 'pageContentWidth'], ['quickViewOnNameClick', 'recordContentWidth'],
    ]);
});

test('adds it only once', () => {
    const layout = [{rows: [[{name: 'theme'}, false]]}];

    insertField(layout);

    assert.equal(insertField(layout), false);
    assert.equal(layout[0].rows.length, 2);
});

test('adds a block of its own when there is no theme field', () => {
    const layout = [{rows: [[{name: 'language'}, false]]}];

    assert.equal(insertField(layout), true);
    assert.deepEqual(names(layout[1].rows), [['quickViewOnNameClick', null]]);
});

test('ignores a layout that is not a list', () => {
    assert.equal(insertField(null), false);
});
