import {test} from 'node:test';
import assert from 'node:assert/strict';

import {
    tabGeometry,
    maskSvg,
    TAB_RADIUS,
    FILLET_RADIUS,
    OVERLAP,
    MIN_WIDTH,
} from '../src/files/client/custom/modules/quick-view/src/helpers/tab-geometry.js';

const viewport = {width: 1440, height: 900};
const drawer = {left: 510, top: 0, right: 1440, bottom: 900, border: 1, radius: 16};
const row = {left: 248, top: 484.5, right: 1414, bottom: 527};

test('the tab runs from the row to the panel, past its border', () => {
    const geometry = tabGeometry(row, drawer, viewport);

    assert.deepEqual(geometry.tab, {left: 248, top: 484.5, right: 511, bottom: 527});
    assert.equal(geometry.radius, TAB_RADIUS);
});

test('the curves sit against the panel edge, above and below the row, overlapping both', () => {
    const {fillet, fillets} = tabGeometry(row, drawer, viewport);
    const f = FILLET_RADIUS;
    const o = OVERLAP;

    assert.equal(fillet, f);
    assert.deepEqual(fillets.top, {left: 510 - f, top: 484.5 - f, right: 511 + o, bottom: 484.5 + o});
    assert.deepEqual(fillets.bottom, {left: 510 - f, top: 527 - o, right: 511 + o, bottom: 527 + f});
});

test('the narrowest tab keeps whole curves', () => {
    const geometry = tabGeometry(row, {...drawer, left: 248 + MIN_WIDTH}, viewport);

    assert.equal(geometry.tab.right - geometry.tab.left, MIN_WIDTH + 1);
    assert.equal(geometry.fillet, FILLET_RADIUS);
});

test('no tab when the panel does not stand beside the row', () => {
    // A full-width dialog, on a phone.
    assert.equal(tabGeometry(row, {...drawer, left: 0}, viewport), null);
    // Too narrow a gap between the row start and the panel.
    assert.equal(tabGeometry(row, {...drawer, left: 280}, viewport), null);
    // A row that ends before the panel.
    assert.equal(tabGeometry({...row, right: 400}, drawer, viewport), null);
    // A row scrolled out of the window on the left.
    assert.equal(tabGeometry({...row, left: -20}, drawer, viewport), null);
});

test('no tab where the curves would meet the rounded corners of the panel', () => {
    assert.equal(tabGeometry({...row, top: 10, bottom: 52}, drawer, viewport), null);
    assert.equal(tabGeometry({...row, top: 860, bottom: 890}, drawer, viewport), null);
    assert.ok(tabGeometry({...row, top: 30, bottom: 72}, drawer, viewport));
});

test('no tab beside a short dialog, above or below it', () => {
    const dialog = {...drawer, top: 100, bottom: 400};

    assert.equal(tabGeometry(row, dialog, viewport), null);
});

test('the radius never exceeds half of a short row', () => {
    const geometry = tabGeometry({...row, bottom: row.top + 16}, drawer, viewport);

    assert.equal(geometry.radius, 8);
});

test('the mask keeps the whole element and cuts the tab out', () => {
    const svg = maskSvg({left: 0, top: 0, width: 1440, height: 900}, {left: 248, top: 484.5, right: 511, bottom: 527}, 12);

    assert.match(svg, /fill-rule="evenodd"/);
    assert.match(svg, /preserveAspectRatio="none"/);
    assert.match(svg, /d="M0 0H1440V900H0Z/);
    assert.match(svg, /M260 484.5H511V527H260A12 12 0 0 1 248 515V496.5A12 12 0 0 1 260 484.5Z/);
});

test('the mask is drawn in the masked element coordinates', () => {
    const svg = maskSvg({left: 100, top: 50, width: 400, height: 300}, {left: 150, top: 100, right: 300, bottom: 140}, 10);

    assert.match(svg, /M60 50H200V90H60A10 10 0 0 1 50 80V60A10 10 0 0 1 60 50Z/);
});
