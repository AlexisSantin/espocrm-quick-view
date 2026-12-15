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

import Backbone from 'backbone';
import {tabbedLayout} from 'quick-view:helpers/bottom-tabs';
import {reopenOnCurrentPageLink} from 'quick-view:helpers/page-link';
import {isEnabled} from 'quick-view:helpers/options';

/** The record type EspoCRM gives to the record of a quick view. */
const QUICK_VIEW_TYPE = 'detailSmall';

/** The record type of a full record, whose panels the quick view shows. */
const FULL_TYPE = 'detail';

/**
 * Shows the panels of the full record in the quick view: the side panels (activities, history,
 * tasks…) and the bottom panels (stream, relationships), as the administrator laid them out for
 * the full record. The bottom panels get a tab each, unless that layout already has tabs.
 *
 * EspoCRM's own panel views are used, so access rights, buttons and dynamic logic are theirs.
 * The fields keep the quick view's own layout. If anything fails, the quick view stays as
 * EspoCRM made it.
 *
 * A link to the page under the quick view (the parent of a call opened from its History) opens
 * that page again, closing the quick views, instead of doing nothing.
 *
 * Nothing changes when Quick View is off.
 */
export default class QuickViewRecordDetailHandler {

    /**
     * @param {import('views/record/detail').default} view
     */
    constructor(view) {
        this.view = view;
    }

    /**
     * Never rejects: EspoCRM waits for this handler before showing the record.
     */
    async process() {
        try {
            if (!isEnabled(this.view.getConfig())) {
                return;
            }
        } catch (e) {
            return;
        }

        try {
            if (this.view.type === QUICK_VIEW_TYPE) {
                // Routing the current address again: the quick views close on it, as on any
                // other link, and a page with unsaved changes still asks first.
                reopenOnCurrentPageLink(this.view, () => Backbone.history.loadUrl());
            }
        } catch (e) {
            console.warn('Quick View: links to the current page keep their usual behaviour.', e);
        }

        try {
            await this.apply();
        } catch (e) {
            console.warn('Quick View: keeping the quick view of EspoCRM.', e);
        }
    }

    /**
     * @private
     */
    async apply() {
        const view = /** @type {Object.<string, *>} */ this.view;

        if (!this.isApplicable()) {
            return;
        }

        const bottomView = await derive(view.bottomView);

        if (view.isRemoved()) {
            return;
        }

        const originalBottomView = view.bottomView;

        // build() has already created the side and bottom views without waiting for this
        // handler; rendering does wait for it, so they are created again before being shown.
        // The record keeps its own type: only its panels are those of the full record.
        try {
            view.type = FULL_TYPE;
            view.bottomView = bottomView;

            view.createSideView();
            view.createBottomView();
        } catch (e) {
            view.type = QUICK_VIEW_TYPE;
            view.bottomView = originalBottomView;

            view.createSideView();
            view.createBottomView();

            throw e;
        } finally {
            view.type = QUICK_VIEW_TYPE;
        }
    }

    /**
     * @private
     * @return {boolean}
     */
    isApplicable() {
        const view = /** @type {Object.<string, *>} */ this.view;

        return view.type === QUICK_VIEW_TYPE &&
            typeof view.bottomView === 'string' &&
            !!view.sideView &&
            !view.sideDisabled &&
            !view.bottomDisabled &&
            typeof view.createSideView === 'function' &&
            typeof view.createBottomView === 'function';
    }
}

/**
 * Defines (once) a bottom view derived from the given one and returns its name.
 *
 * @param {string} baseName
 * @return {Promise<string>}
 */
function derive(baseName) {
    const name = `quick-view:views/record/derived/bottom-${baseName.replace(/[^A-Za-z0-9]+/g, '-')}`;

    return new Promise((resolve, reject) => {
        Espo.loader.require(baseName, Base => {
            try {
                Espo.loader.define(name, null, () => withTabs(Base));
            } catch (e) {
                reject(e);

                return;
            }

            resolve(name);
        }, reject);
    });
}

/**
 * @param {Function} Base A bottom view class.
 * @return {Function}
 */
function withTabs(Base) {
    return class extends Base {

        alterPanels(layoutData) {
            try {
                const tabbed = tabbedLayout(
                    this.panelList,
                    layoutData || this.layoutData,
                    item => this.quickViewTabLabel(item),
                    name => !!this.recordHelper.getPanelStateParam(name, 'hiddenLocked')
                );

                if (tabbed) {
                    this.layoutData = tabbed;

                    return super.alterPanels(tabbed);
                }
            } catch (e) {
                console.warn('Quick View: the bottom panels stay without tabs.', e);
            }

            return super.alterPanels(layoutData);
        }

        /**
         * @param {{name: string, label?: string}} item
         * @return {string}
         */
        quickViewTabLabel(item) {
            if (item.label) {
                return this.translate(item.label, 'labels', this.scope);
            }

            if (this.getMetadata().get(['entityDefs', this.scope, 'links', item.name])) {
                return this.translate(item.name, 'links', this.scope);
            }

            return this.translate(item.name, 'labels', this.scope);
        }
    };
}
