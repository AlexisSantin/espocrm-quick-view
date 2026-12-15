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

import {isRowClick} from 'quick-view:helpers/row-click';
import JoinedTab from 'quick-view:helpers/joined-tab';
import {getValue, isEnabled} from 'quick-view:helpers/options';

/** The class put on a list whose rows open the quick view. */
const LIST_CLASS = 'quick-view-rows';

/** Set on a row under the pointer: "1" when a click on it opens the quick view. */
const ROW_ATTRIBUTE = 'data-quick-view';

/** The option: a click on the free space of a row opens the quick view. */
const ROW_CLICK = 'quickViewRowClick';

/** The option: a click on the name opens the quick view in lists too. */
const NAME_CLICK = 'quickViewOnNameClick';

/**
 * Opens the quick view of a row in one click, in record lists and in the lists of panels
 * (relationships, activities, history): a click on the free space of the row opens it, unless
 * that option is off. A click on the name opens it too in the panels of a record, where the full
 * record would take the user away from the record they are on; in other lists, only if that
 * option is on. The administrator sets both options, and may let each user choose (see
 * helpers/options). Nothing changes when Quick View is off.
 *
 * Links, buttons, checkboxes, the row menu and fields being edited keep their own behaviour; a
 * click that another handler has already taken (inline editing of a cell) is left to it. It
 * follows EspoCRM's own rule for the quick view: none in a list for selecting records, none
 * when the list disables it, none on a row whose menu has no View action.
 *
 * While the quick view is open beside the list, its row is joined to it as a tab.
 */
export default class QuickViewRecordListHandler {

    /**
     * @param {import('views/record/list').default} view
     */
    constructor(view) {
        this.view = view;
    }

    process() {
        try {
            const view = /** @type {Object.<string, *>} */ this.view;

            if (
                view.selectable ||
                typeof view.actionQuickView !== 'function' ||
                !isEnabled(view.getConfig())
            ) {
                return;
            }

            new QuickOpen(view).init();
        } catch (e) {
            console.warn('Quick View: the list keeps its usual behaviour.', e);
        }
    }
}

class QuickOpen {

    /**
     * @param {Object.<string, *>} view A record list view.
     */
    constructor(view) {
        this.view = view;
        /** @type {HTMLElement|null} */
        this.element = null;

        this.onNameClick = this.onNameClick.bind(this);
        this.onRowClick = this.onRowClick.bind(this);
        this.onPointerOver = this.onPointerOver.bind(this);
    }

    init() {
        this.wrapQuickView();

        this.view.on('after:render', () => this.attach());
        this.view.once('remove', () => this.detach());

        if (this.view.isRendered()) {
            this.attach();
        }
    }

    /**
     * Joins the row to the quick view however it was opened: a click on the row, on the name,
     * or the View action of the row menu.
     *
     * @private
     */
    wrapQuickView() {
        const view = this.view;
        const original = view.actionQuickView;
        const join = id => this.join(id);

        view.actionQuickView = async function (data, ...rest) {
            const result = await original.call(this, data, ...rest);

            try {
                join(data && data.id);
            } catch (e) {
                console.warn('Quick View: the row is not joined to the panel.', e);
            }

            return result;
        };
    }

    /**
     * @private
     * @param {string|null|undefined} id
     */
    join(id) {
        const modal = this.view.getView('modal');

        if (!id || !modal || modal.isRemoved()) {
            return;
        }

        const tab = new JoinedTab(() => panelOf(modal), () => this.findRow(id));

        tab.show();

        this.view.listenTo(modal, 'switch-model', model => {
            tab.follow(() => this.findRow(model && model.id));
        });

        this.view.listenToOnce(modal, 'remove', () => {
            this.view.stopListening(modal, 'switch-model');
            tab.hide();
        });
    }

    /**
     * @private
     * @param {string|null|undefined} id
     * @return {HTMLElement|null}
     */
    findRow(id) {
        if (!id || !this.element) {
            return null;
        }

        return this.element.querySelector(`.list-row[data-id="${CSS.escape(id)}"]`);
    }

    /** @private */
    attach() {
        const element = this.view.element || (this.view.$el && this.view.$el.get(0));

        if (!element || element === this.element) {
            return;
        }

        this.detach();

        this.element = element;
        element.classList.add(LIST_CLASS);

        // Capture: the list's own handler would otherwise open the full record first.
        element.addEventListener('click', this.onNameClick, true);
        // Bubbling: a cell that handles the click itself (inline editing) keeps it.
        element.addEventListener('click', this.onRowClick);
        element.addEventListener('pointerover', this.onPointerOver);
    }

    /** @private */
    detach() {
        if (!this.element) {
            return;
        }

        this.element.classList.remove(LIST_CLASS);
        this.element.removeEventListener('click', this.onNameClick, true);
        this.element.removeEventListener('click', this.onRowClick);
        this.element.removeEventListener('pointerover', this.onPointerOver);
        this.element = null;
    }

    /**
     * Marks the row under the pointer, for the pointer cursor.
     *
     * @private
     * @param {PointerEvent} e
     */
    onPointerOver(e) {
        const target = e.target instanceof Element ? e.target : null;
        const row = target && target.closest('.list-row[data-id]');

        if (!row || row.hasAttribute(ROW_ATTRIBUTE)) {
            return;
        }

        row.setAttribute(ROW_ATTRIBUTE, this.opensOnRow() && this.getRow(e) ? '1' : '0');
    }

    /**
     * @private
     * @param {MouseEvent} e
     */
    onRowClick(e) {
        if (!this.opensOnRow()) {
            return;
        }

        const row = this.getRow(e);

        if (!row || !isRowClick(e, row, window.getSelection())) {
            return;
        }

        e.preventDefault();

        this.open(row.getAttribute('data-id'));
    }

    /**
     * @private
     * @param {MouseEvent} e
     */
    onNameClick(e) {
        const target = e.target instanceof Element ? e.target : null;
        const link = target && target.closest('a.link[data-id]');

        if (
            !link ||
            e.button !== 0 ||
            e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
            !this.opensOnName()
        ) {
            return;
        }

        const row = this.getRow(e);

        if (!row || row.getAttribute('data-id') !== link.getAttribute('data-id')) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.open(row.getAttribute('data-id'));
    }

    /**
     * Whether a click on the free space of a row opens the quick view.
     *
     * @private
     * @return {boolean}
     */
    opensOnRow() {
        return getValue(this.view.getConfig(), this.view.getPreferences(), ROW_CLICK);
    }

    /**
     * Whether a click on a name opens the quick view: always in the panels of a record (Activities,
     * History, Tasks, relationships), in the full record as in a quick view; elsewhere, as the
     * option says.
     *
     * @private
     * @return {boolean}
     */
    opensOnName() {
        const parent = typeof this.view.getParentView === 'function' ? this.view.getParentView() : null;

        // Side and bottom panels take their name from their definition; a list view has none.
        if (parent && typeof parent.panelName === 'string' && parent.panelName !== '') {
            return true;
        }

        return getValue(this.view.getConfig(), this.view.getPreferences(), NAME_CLICK);
    }

    /**
     * The row of this list that was clicked, if the quick view is offered for it.
     *
     * @private
     * @param {MouseEvent} e
     * @return {HTMLElement|null}
     */
    getRow(e) {
        const target = e.target instanceof Element ? e.target : null;
        const row = target && target.closest('.list-row[data-id]');

        if (!row || !this.element || !this.element.contains(row) || this.view.quickDetailDisabled) {
            return null;
        }

        // EspoCRM's rule: no quick view on a row whose menu has no View action.
        const menu = row.querySelector('ul.list-row-dropdown-menu');

        if (menu && !menu.querySelector('[data-action="quickView"]')) {
            return null;
        }

        // A record row links to its record (a note of the stream, for example, does not).
        const id = row.getAttribute('data-id');

        if (!row.querySelector(`a.link[data-id="${CSS.escape(id)}"]`)) {
            return null;
        }

        return /** @type {HTMLElement} */ row;
    }

    /**
     * @private
     * @param {string|null} id
     */
    open(id) {
        if (!id) {
            return;
        }

        this.view.actionQuickView({id: id});
    }
}

/**
 * The parts of a quick view dialog, read each time: EspoCRM builds them again when the quick
 * view switches to another record.
 *
 * @param {Object.<string, *>} modal
 * @return {{backdrop: HTMLElement, modal: HTMLElement, content: HTMLElement}|null}
 */
function panelOf(modal) {
    const dialog = modal && !modal.isRemoved() ? modal.dialog : null;
    const element = dialog && typeof dialog.getElement === 'function' ? dialog.getElement() : null;
    const backdrop = dialog ? dialog._backdropElement : null;
    const content = element instanceof HTMLElement ?
        element.querySelector(':scope > .modal-dialog > .modal-content') : null;

    if (
        !(element instanceof HTMLElement) ||
        !(backdrop instanceof HTMLElement) ||
        !(content instanceof HTMLElement)
    ) {
        return null;
    }

    return {backdrop: backdrop, modal: element, content: content};
}
