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
 * Puts each bottom panel of a record in a tab of its own, the way EspoCRM does when an
 * administrator adds tab breaks to the bottom panels layout.
 *
 * The panels shown, and their order, follow EspoCRM's rules for the layout: a panel disabled in
 * the layout is left out, a panel disabled in the metadata is shown only if the layout lists it,
 * and the layout's index wins over the panel's own. A layout that already has tabs is kept as
 * the administrator made it.
 *
 * @param {{name?: string, index?: number, disabled?: boolean}[]} panelList Panels before the layout is applied.
 * @param {Object.<string, Object>} layoutData The bottom panels layout.
 * @param {function({name: string}): string} labelOf The tab label of a panel.
 * @param {function(string): boolean} [isLocked] Whether a panel is hidden for good (access rights).
 * @return {Object.<string, Object>|null} A layout with a tab per panel, or null to keep the layout.
 */
export function tabbedLayout(panelList, layoutData, labelOf, isLocked = () => false) {
    layoutData = layoutData || {};

    const hasTabs = Object.values(layoutData).some(item => !!item && typeof item === 'object' && item.tabBreak);

    if (hasTabs) {
        return null;
    }

    const shown = (panelList || [])
        .map((item, position) => ({item, position, data: layoutData[item.name] || {}}))
        .filter(({item, data}) =>
            !!item.name &&
            item.name !== '_delimiter_' &&
            !data.disabled &&
            !(item.disabled && !layoutData[item.name]) &&
            !isLocked(item.name)
        )
        .map(entry => ({...entry, index: indexOf(entry)}))
        .sort((a, b) => a.index - b.index || a.position - b.position);

    if (shown.length < 2) {
        return null;
    }

    const result = {};

    for (const name in layoutData) {
        result[name] = {...layoutData[name]};
    }

    if ('_delimiter_' in result) {
        result._delimiter_ = {...result._delimiter_, disabled: true};
    }

    shown.forEach(({item}, i) => {
        result[`_tabBreak_${i}`] = {
            index: 2 * i,
            tabBreak: true,
            tabLabel: labelOf(item),
        };

        result[item.name] = {
            ...(layoutData[item.name] || {}),
            index: 2 * i + 1,
            sticked: false,
        };
    });

    return result;
}

/**
 * @param {{item: Object, data: Object, position: number}} entry
 * @return {number}
 */
function indexOf({item, data, position}) {
    if (typeof data.index === 'number') {
        return data.index;
    }

    if (typeof item.index === 'number') {
        return item.index;
    }

    return position;
}
