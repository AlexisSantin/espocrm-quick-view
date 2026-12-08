/************************************************************************
 * This file is part of Quick View for EspoCRM.
 *
 * Copyright (C) 2026 Alexis SANTIN
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 ************************************************************************/

/**
 * The geometry of the tab that joins the opened row to the side panel of the quick view: the
 * part of the row left of the panel, rounded on the page side, and two inward curves where its
 * edges meet the panel's edge. Pure functions, without the DOM.
 */

/** Radius of the tab's corners on the page side. */
export const TAB_RADIUS = 12;

/** Radius of the curves joining the tab's edges to the panel's edge. */
export const FILLET_RADIUS = 12;

/** A narrower tab is not worth showing. */
export const MIN_WIDTH = 48;

/**
 * How far the curves run over the tab and the panel: no gap opens between them where the
 * browser rounds a position to the pixel.
 */
export const OVERLAP = 1;

/**
 * @typedef {{left: number, top: number, right: number, bottom: number}} Box
 */

/**
 * @typedef {{
 *     tab: Box,
 *     radius: number,
 *     fillet: number,
 *     fillets: {top: Box, bottom: Box},
 * }} TabGeometry
 */

/**
 * Where the tab goes, or null when the panel does not stand beside the row: a centered dialog,
 * a full-width one, a row too close to the panel's rounded corners or out of the window.
 *
 * @param {Box} row The visible part of the row, in the window.
 * @param {Box & {border?: number, radius?: number}} panel The panel's box, with the width of its
 *     left border and the radius of its corners on the page side.
 * @param {{width: number, height: number}} viewport
 * @return {TabGeometry|null}
 */
export function tabGeometry(row, panel, viewport) {
    const border = Math.max(panel.border || 0, 0);
    const corner = Math.max(panel.radius || 0, 0);
    const height = row.bottom - row.top;

    if (
        !(height > 0) ||
        row.left < 0 ||
        panel.left - row.left < MIN_WIDTH ||
        row.right < panel.left + border
    ) {
        return null;
    }

    const fillet = Math.min(FILLET_RADIUS, (panel.left - row.left) / 4);
    const top = Math.max(panel.top + corner, 0);
    const bottom = Math.min(panel.bottom - corner, viewport.height);

    if (row.top - fillet < top || row.bottom + fillet > bottom) {
        return null;
    }

    const edge = panel.left + border;
    const left = panel.left - fillet;

    return {
        tab: {left: row.left, top: row.top, right: edge, bottom: row.bottom},
        radius: Math.min(TAB_RADIUS, height / 2),
        fillet: fillet,
        // Each curve is drawn from the corner of its box: top left above the tab, bottom left below.
        fillets: {
            top: {left: left, top: row.top - fillet, right: edge + OVERLAP, bottom: row.top + OVERLAP},
            bottom: {left: left, top: row.bottom - OVERLAP, right: edge + OVERLAP, bottom: row.bottom + fillet},
        },
    };
}

/**
 * An SVG mask for an element: everything is kept but the tab, cut out with its rounded
 * corners on the page side.
 *
 * @param {{left: number, top: number, width: number, height: number}} element The masked
 *     element's box, in the window.
 * @param {Box} tab
 * @param {number} radius
 * @return {string} The SVG source.
 */
export function maskSvg(element, tab, radius) {
    const n = value => String(Math.round(value * 100) / 100);

    const w = element.width;
    const h = element.height;
    const l = tab.left - element.left;
    const t = tab.top - element.top;
    const r = tab.right - element.left;
    const b = tab.bottom - element.top;
    const c = Math.max(Math.min(radius, (b - t) / 2, (r - l) / 2), 0);

    const path =
        `M0 0H${n(w)}V${n(h)}H0Z` +
        `M${n(l + c)} ${n(t)}H${n(r)}V${n(b)}H${n(l + c)}` +
        `A${n(c)} ${n(c)} 0 0 1 ${n(l)} ${n(b - c)}` +
        `V${n(t + c)}` +
        `A${n(c)} ${n(c)} 0 0 1 ${n(l + c)} ${n(t)}Z`;

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" ` +
        `viewBox="0 0 ${n(w)} ${n(h)}" preserveAspectRatio="none">` +
        `<path fill="#000" fill-rule="evenodd" d="${path}"/></svg>`;
}
