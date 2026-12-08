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

import {tabGeometry, maskSvg} from 'quick-view:helpers/tab-geometry';

/** Put on the opened row: it takes the colour of the panel's edge. */
const ROW_CLASS = 'quick-view-joined';

/** The colour of the panel's edge, for the row. */
const COLOR_PROPERTY = '--quick-view-tab-color';

const MASK_PROPERTIES = {
    'mask-image': null,
    'mask-size': '100% 100%',
    'mask-repeat': 'no-repeat',
    'mask-position': '0 0',
};

/**
 * @typedef {{backdrop: HTMLElement, modal: HTMLElement, content: HTMLElement}} Panel
 */

/**
 * Joins the opened row to the side panel of its quick view, as a tab coming out of the panel:
 * the row stays sharp above the blurred page, takes the colour of the panel's edge and meets it
 * through two inward curves; the panel's shadow and border are cut where they would separate
 * them.
 *
 * Only drawn while the panel stands beside the row (a side panel on a wide screen) and is the
 * top dialog. Nothing is drawn over the panel itself, and nothing takes the pointer.
 */
export default class JoinedTab {

    /**
     * @param {function(): (Panel|null)} getPanel
     * @param {function(): (HTMLElement|null)} findRow
     */
    constructor(getPanel, findRow) {
        this.getPanel = getPanel;
        this.findRow = findRow;

        /** @type {HTMLElement|null} */
        this.shadow = null;
        /** @type {HTMLElement[]} */
        this.fillets = [];
        /** @type {MutationObserver|null} */
        this.observer = null;
        /** @type {Object|null} */
        this.layout = null;
        this.frame = 0;

        this.schedule = this.schedule.bind(this);
    }

    show() {
        if (this.observer) {
            return;
        }

        this.shadow = createPart('quick-view-tab-shadow');
        this.fillets = [createPart('quick-view-tab-fillet'), createPart('quick-view-tab-fillet')];

        // The list is rendered again, a dialog stacks on top, the panel changes record.
        this.observer = new MutationObserver(this.schedule);
        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class'],
        });

        window.addEventListener('resize', this.schedule);
        document.addEventListener('scroll', this.schedule, {capture: true, passive: true});

        this.update();
    }

    /**
     * Follows another row: the panel switched to another record.
     *
     * @param {function(): (HTMLElement|null)} findRow
     */
    follow(findRow) {
        this.findRow = findRow;
        this.schedule();
    }

    hide() {
        if (this.frame) {
            cancelAnimationFrame(this.frame);
            this.frame = 0;
        }

        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }

        window.removeEventListener('resize', this.schedule);
        document.removeEventListener('scroll', this.schedule, {capture: true});

        this.clear();

        for (const part of [this.shadow, ...this.fillets]) {
            if (part) {
                part.remove();
            }
        }

        this.shadow = null;
        this.fillets = [];
    }

    /** @private */
    schedule() {
        if (this.frame || !this.observer) {
            return;
        }

        this.frame = requestAnimationFrame(() => {
            this.frame = 0;
            this.update();
        });
    }

    /** @private */
    update() {
        if (!this.observer) {
            return;
        }

        let layout = null;

        try {
            layout = this.measure();
        } catch (e) {
            console.warn('Quick View: the row is not joined to the panel.', e);
        }

        if (layout && this.layout && sameLayout(layout, this.layout)) {
            return;
        }

        this.clear();

        if (layout) {
            this.apply(layout);
        }
    }

    /**
     * @private
     * @return {Object|null}
     */
    measure() {
        const panel = this.getPanel();

        if (!panel || !isShown(panel)) {
            return null;
        }

        const row = this.findRow();
        const rowBox = row && row.isConnected ? visibleBox(row) : null;

        if (!rowBox) {
            return null;
        }

        const rect = panel.content.getBoundingClientRect();
        const style = getComputedStyle(panel.content);
        const border = parseFloat(style.borderLeftWidth) || 0;

        const geometry = tabGeometry(rowBox, {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            border: border,
            radius: Math.max(
                parseFloat(style.borderTopLeftRadius) || 0,
                parseFloat(style.borderBottomLeftRadius) || 0
            ),
        }, {width: window.innerWidth, height: window.innerHeight});

        if (!geometry) {
            return null;
        }

        // Just inside the panel, past its border: the colour the tab must continue.
        const x = rect.left + border + 1;
        const {tab, fillets} = geometry;

        const colors = [
            colorAt(panel.content, x, (tab.top + tab.bottom) / 2),
            colorAt(panel.content, x, tab.top - geometry.fillet / 2),
            colorAt(panel.content, x, tab.bottom + geometry.fillet / 2),
        ];

        if (!colors[0]) {
            return null;
        }

        return {
            row: row,
            backdrop: panel.backdrop,
            modal: panel.modal,
            geometry: geometry,
            colors: colors.map(color => color || colors[0]),
            boxes: [boxOf(panel.backdrop), boxOf(panel.modal)],
            layers: [zIndexOf(panel.backdrop, 1040), zIndexOf(panel.modal, 1050)],
        };
    }

    /**
     * @private
     * @param {Object} layout
     */
    apply(layout) {
        const {row, geometry, colors, boxes, layers} = layout;
        const {tab, radius, fillets} = geometry;

        row.classList.add(ROW_CLASS);
        row.style.setProperty(COLOR_PROPERTY, colors[0]);

        // A window through the blur, and through the panel's shadow and border.
        setMask(layout.backdrop, maskSvg(boxes[0], tab, radius));
        setMask(layout.modal, maskSvg(boxes[1], tab, radius));

        // The tab's own shadow, on the blurred page: under the panel, which covers its right end.
        place(this.shadow, tab, layers[0] + 1);
        this.shadow.style.borderRadius = `${radius}px 0 0 ${radius}px`;

        // The inward curves, over the panel's shadow.
        const size = geometry.fillet;

        [fillets.top, fillets.bottom].forEach((box, i) => {
            const part = this.fillets[i];
            const at = i === 0 ? '0 0' : '0 100%';

            place(part, box, layers[1] + 1);
            part.style.background =
                `radial-gradient(circle ${size}px at ${at}, transparent ${Math.max(size - 0.75, 0)}px, ` +
                `${colors[i + 1]} ${size}px)`;
        });

        this.layout = layout;
    }

    /** @private */
    clear() {
        const layout = this.layout;

        this.layout = null;

        for (const part of [this.shadow, ...this.fillets]) {
            if (part) {
                part.style.display = 'none';
            }
        }

        if (!layout) {
            return;
        }

        clearMask(layout.backdrop);
        clearMask(layout.modal);

        layout.row.classList.remove(ROW_CLASS);
        layout.row.style.removeProperty(COLOR_PROPERTY);
    }
}

/**
 * @param {string} className
 * @return {HTMLElement}
 */
function createPart(className) {
    const element = document.createElement('div');

    element.className = className;
    element.setAttribute('aria-hidden', 'true');
    element.style.display = 'none';

    document.body.appendChild(element);

    return element;
}

/**
 * @param {HTMLElement} element
 * @param {{left: number, top: number, right: number, bottom: number}} box
 * @param {number} zIndex
 */
function place(element, box, zIndex) {
    element.style.left = `${box.left}px`;
    element.style.top = `${box.top}px`;
    element.style.width = `${box.right - box.left}px`;
    element.style.height = `${box.bottom - box.top}px`;
    element.style.zIndex = String(zIndex);
    element.style.display = '';
}

/**
 * @param {Panel} panel
 * @return {boolean}
 */
function isShown(panel) {
    const {backdrop, modal, content} = panel;

    return backdrop.isConnected &&
        modal.isConnected &&
        // A dialog opened over this one hides its backdrop.
        !backdrop.classList.contains('hidden') &&
        !content.classList.contains('hidden') &&
        getComputedStyle(backdrop).display !== 'none' &&
        getComputedStyle(modal).display !== 'none';
}

/**
 * The row's box, cut to what the scrolling areas around it show; null when they hide part of
 * its height.
 *
 * @param {HTMLElement} row
 * @return {{left: number, top: number, right: number, bottom: number}|null}
 */
function visibleBox(row) {
    const rect = row.getBoundingClientRect();
    const box = {left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom};

    for (let element = row.parentElement; element && element !== document.body; element = element.parentElement) {
        const style = getComputedStyle(element);

        if (style.overflowX === 'visible' && style.overflowY === 'visible') {
            continue;
        }

        const clip = element.getBoundingClientRect();

        if (style.overflowX !== 'visible') {
            box.left = Math.max(box.left, clip.left + element.clientLeft);
            box.right = Math.min(box.right, clip.left + element.clientLeft + element.clientWidth);
        }

        if (
            style.overflowY !== 'visible' &&
            (rect.top < clip.top + element.clientTop - 0.5 ||
                rect.bottom > clip.top + element.clientTop + element.clientHeight + 0.5)
        ) {
            return null;
        }
    }

    return box.right > box.left ? box : null;
}

/**
 * The colour seen at a point of the panel: the first background behind it.
 *
 * @param {HTMLElement} content
 * @param {number} x
 * @param {number} y
 * @return {string|null}
 */
function colorAt(content, x, y) {
    const stack = document.elementsFromPoint(x, y);

    for (const element of stack) {
        if (element !== content && !content.contains(element)) {
            continue;
        }

        const color = getComputedStyle(element).backgroundColor;

        if (isVisibleColor(color)) {
            return color;
        }
    }

    return null;
}

/**
 * @param {string} color
 * @return {boolean}
 */
function isVisibleColor(color) {
    if (!color || color === 'transparent') {
        return false;
    }

    // rgba(r, g, b, 0), or another notation with a null alpha.
    return !/[,/]\s*0(\.0+)?\s*\)$/.test(color);
}

/**
 * @param {HTMLElement} element
 * @return {{left: number, top: number, width: number, height: number}}
 */
function boxOf(element) {
    const rect = element.getBoundingClientRect();

    return {left: rect.left, top: rect.top, width: rect.width, height: rect.height};
}

/**
 * @param {HTMLElement} element
 * @param {number} fallback
 * @return {number}
 */
function zIndexOf(element, fallback) {
    const value = parseInt(getComputedStyle(element).zIndex, 10);

    return Number.isFinite(value) ? value : fallback;
}

/**
 * @param {HTMLElement} element
 * @param {string} svg
 */
function setMask(element, svg) {
    const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

    for (const [name, value] of Object.entries(MASK_PROPERTIES)) {
        element.style.setProperty(name, value || image);
        element.style.setProperty(`-webkit-${name}`, value || image);
    }
}

/**
 * @param {HTMLElement} element
 */
function clearMask(element) {
    for (const name of Object.keys(MASK_PROPERTIES)) {
        element.style.removeProperty(name);
        element.style.removeProperty(`-webkit-${name}`);
    }
}

/**
 * @param {Object} a
 * @param {Object} b
 * @return {boolean}
 */
function sameLayout(a, b) {
    return a.row === b.row &&
        a.backdrop === b.backdrop &&
        a.modal === b.modal &&
        JSON.stringify([a.geometry, a.colors, a.boxes, a.layers]) ===
        JSON.stringify([b.geometry, b.colors, b.boxes, b.layers]);
}
