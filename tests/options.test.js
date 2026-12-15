import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
    getDefault,
    getDefaultSettings,
    getUserOptionList,
    getValue,
    isEnabled,
    isUserEditable,
    toStoredValue,
} from '../src/files/client/custom/modules/quick-view/src/helpers/options.js';

/** Settings or preferences holding the given values. */
const store = (values = {}) => ({get: name => values[name]});

test('Quick View is on until the administrator turns it off', () => {
    assert.equal(isEnabled(store()), true);
    assert.equal(isEnabled(store({quickViewEnabled: true})), true);
    assert.equal(isEnabled(store({quickViewEnabled: false})), false);
});

test('options keep their usual behaviour while nothing is set', () => {
    assert.equal(getDefault(store(), 'quickViewRowClick'), true);
    assert.equal(getDefault(store(), 'quickViewOnNameClick'), false);
    assert.equal(isUserEditable(store(), 'quickViewRowClick'), true);
    assert.equal(isUserEditable(store(), 'quickViewOnNameClick'), true);
});

test('a user without a choice follows the administrator', () => {
    const config = store({quickViewRowClick: false, quickViewOnNameClick: true});

    assert.equal(getValue(config, store(), 'quickViewRowClick'), false);
    assert.equal(getValue(config, store({quickViewOnNameClick: null}), 'quickViewOnNameClick'), true);
});

test('a user choice applies while users may change the option', () => {
    const config = store({quickViewRowClick: true});

    assert.equal(getValue(config, store({quickViewRowClick: false}), 'quickViewRowClick'), false);
});

test('a user choice is ignored once users may no longer change the option', () => {
    const config = store({quickViewRowClick: true, quickViewRowClickUserEditable: false});

    assert.equal(getValue(config, store({quickViewRowClick: false}), 'quickViewRowClick'), true);
});

test('without preferences, the administrator value applies', () => {
    assert.equal(getValue(store({quickViewOnNameClick: true}), null, 'quickViewOnNameClick'), true);
});

test('users see the options they may change, none when Quick View is off', () => {
    assert.deepEqual(getUserOptionList(store()), ['quickViewRowClick', 'quickViewOnNameClick']);
    assert.deepEqual(
        getUserOptionList(store({quickViewRowClickUserEditable: false})),
        ['quickViewOnNameClick']
    );
    assert.deepEqual(getUserOptionList(store({quickViewEnabled: false})), []);
});

test('a choice equal to the administrator value is not stored', () => {
    const config = store({quickViewOnNameClick: true});

    assert.equal(toStoredValue(config, 'quickViewOnNameClick', true), null);
    assert.equal(toStoredValue(config, 'quickViewOnNameClick', false), false);
    assert.equal(toStoredValue(store(), 'quickViewOnNameClick', true), true);
});

test('the administration page starts from the values that apply', () => {
    assert.deepEqual(getDefaultSettings(), {
        quickViewEnabled: true,
        quickViewRowClick: true,
        quickViewRowClickUserEditable: true,
        quickViewOnNameClick: false,
        quickViewOnNameClickUserEditable: true,
    });
});
