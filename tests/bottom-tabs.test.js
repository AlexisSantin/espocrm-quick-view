import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tabbedLayout} from '../src/files/client/custom/modules/quick-view/src/helpers/bottom-tabs.js';

const label = item => `L:${item.name}`;

/** The order EspoCRM shows: panels sorted by their index, each after its tab break. */
const order = layout => Object.entries(layout)
    .filter(([, item]) => !item.disabled)
    .sort(([, a], [, b]) => a.index - b.index)
    .map(([name, item]) => item.tabBreak ? `|${item.tabLabel}` : name);

test('puts each panel in a tab of its own, in the order of the layout', () => {
    const panelList = [
        {name: 'stream', index: 2},
        {name: 'opportunities', index: 5},
        {name: 'cases', index: 5},
    ];
    const layout = {opportunities: {index: 5}, cases: {index: 4}};

    const result = tabbedLayout(panelList, layout, label);

    assert.deepEqual(order(result), [
        '|L:stream', 'stream', '|L:cases', 'cases', '|L:opportunities', 'opportunities',
    ]);
    assert.equal(result.cases.sticked, false);
});

test('keeps a layout that already has tabs', () => {
    const layout = {_tabBreak_0: {index: 0, tabBreak: true, tabLabel: 'History'}, history: {index: 1}};

    assert.equal(tabbedLayout([{name: 'history'}, {name: 'stream'}], layout, label), null);
});

test('leaves out panels disabled in the layout or in the metadata', () => {
    const panelList = [
        {name: 'activities', disabled: true},
        {name: 'history', disabled: true},
        {name: 'stream', index: 2},
        {name: 'cases', index: 5},
        {name: 'targetLists', index: 6},
    ];
    const layout = {history: {index: 1}, targetLists: {disabled: true}};

    const result = tabbedLayout(panelList, layout, label);

    assert.deepEqual(order(result), ['|L:history', 'history', '|L:stream', 'stream', '|L:cases', 'cases']);
    assert.equal(result.targetLists.disabled, true);
    assert.equal(result.activities, undefined);
});

test('leaves out panels hidden for good by access rights', () => {
    const panelList = [{name: 'stream', index: 2}, {name: 'cases', index: 5}, {name: 'documents', index: 6}];

    const result = tabbedLayout(panelList, {}, label, name => name === 'documents');

    assert.deepEqual(order(result), ['|L:stream', 'stream', '|L:cases', 'cases']);
});

test('no tabs for a single panel', () => {
    assert.equal(tabbedLayout([{name: 'stream', index: 2}], {}, label), null);
    assert.equal(tabbedLayout([], null, label), null);
});

test('turns the delimiter off', () => {
    const panelList = [{name: 'stream', index: 2}, {name: 'cases', index: 5}, {name: '_delimiter_'}];
    const layout = {_delimiter_: {index: 3}};

    const result = tabbedLayout(panelList, layout, label);

    assert.equal(result._delimiter_.disabled, true);
    assert.deepEqual(order(result), ['|L:stream', 'stream', '|L:cases', 'cases']);
});

test('does not change the layout it is given', () => {
    const layout = {cases: {index: 4}};
    const copy = structuredClone(layout);

    tabbedLayout([{name: 'stream', index: 2}, {name: 'cases'}], layout, label);

    assert.deepEqual(layout, copy);
});
