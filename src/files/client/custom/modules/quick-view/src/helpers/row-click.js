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

/** Elements that keep their own click: links, buttons, form controls, menus. */
const CONTROL_SELECTOR = [
    'a',
    'button',
    'input',
    'select',
    'textarea',
    'label',
    'iframe',
    '[contenteditable="true"]',
    '[role="button"]',
    '[data-action]',
    '.dropdown-menu',
    '.selectize-control',
    '.selectize-dropdown',
].join(', ');

/** Cells whose free space belongs to their control: the checkbox and the row menu. */
const OWN_CELL_SELECTOR = '[data-name="r-checkbox"], [data-name="buttons"], .list-row-buttons';

/** A field being edited in its cell. */
const EDITING_SELECTOR = [
    'input:not([disabled]):not([type="checkbox"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[contenteditable="true"]',
    '.selectize-control',
].join(', ');

/**
 * Whether a click on a list row is a click on its free space, the one that opens the quick view.
 *
 * Not when another handler has taken the click (inline editing of a cell), with a modifier key
 * or another button than the main one, on a link, a button, a form control or a menu, in the
 * checkbox or menu cell, in a cell being edited, or at the end of a text selection in the row.
 *
 * @param {MouseEvent} e
 * @param {Element} row
 * @param {Selection|null} [selection]
 * @return {boolean}
 */
export function isRowClick(e, row, selection) {
    if (
        e.defaultPrevented ||
        (e.button ?? 0) !== 0 ||
        e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
    ) {
        return false;
    }

    const target = e.target instanceof Element ? e.target : null;

    if (!target || !row.contains(target)) {
        return false;
    }

    const control = target.closest(CONTROL_SELECTOR);

    if (control && row.contains(control)) {
        return false;
    }

    const ownCell = target.closest(OWN_CELL_SELECTOR);

    if (ownCell && row.contains(ownCell)) {
        return false;
    }

    const cell = target.closest('td, .cell');

    if (cell && row.contains(cell) && cell.querySelector(EDITING_SELECTOR)) {
        return false;
    }

    return !isSelectingIn(row, selection);
}

/**
 * @param {Element} row
 * @param {Selection|null|undefined} selection
 * @return {boolean}
 */
function isSelectingIn(row, selection) {
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
        return false;
    }

    return [selection.anchorNode, selection.focusNode].some(node => !!node && row.contains(node));
}
