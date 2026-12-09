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
 * Whether a link of the application leads to the page already shown under the quick view, such
 * as the parent of a call opened from the History of that parent.
 *
 * @param {string} hash The link's hash, such as "#Lead/view/abc".
 * @param {string} currentUrl The router's current URL, such as "#Lead/view/abc".
 * @return {boolean}
 */
export function isCurrentPage(hash, currentUrl) {
    const link = fragmentOf(hash);

    return link !== null && link === fragmentOf(currentUrl);
}

/**
 * @param {string} url
 * @return {string|null}
 */
function fragmentOf(url) {
    if (typeof url !== 'string' || !url.startsWith('#')) {
        return null;
    }

    let fragment = url.slice(1).replace(/\/+$/, '');

    try {
        fragment = decodeURIComponent(fragment);
    } catch (e) {
        // A malformed escape: compared as it is.
    }

    return fragment === '' ? null : fragment;
}

/**
 * In a quick view, a click on a link to the page already shown opens that page again, as any
 * other link opens its page: the quick views close and the record is shown afresh. The browser
 * alone does nothing there, the address being the same.
 *
 * Clicks taken by another handler, with a modifier key or opening another tab are left alone.
 *
 * @param {Object.<string, *>} view The record view of a quick view.
 * @param {function(): void} reopen Opens the current page again.
 */
export function reopenOnCurrentPageLink(view, reopen) {
    /** @type {HTMLElement|null} */
    let element = null;

    const onClick = e => {
        if (
            e.defaultPrevented ||
            e.button !== 0 ||
            e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
        ) {
            return;
        }

        const target = e.target instanceof Element ? e.target : null;
        const link = target ? target.closest('a[href]') : null;

        if (
            !link ||
            !element ||
            !element.contains(link) ||
            !link.closest('.modal') ||
            (link.target && link.target !== '_self') ||
            link.hasAttribute('download') ||
            link.origin !== window.location.origin ||
            link.pathname !== window.location.pathname ||
            link.search !== window.location.search ||
            !isCurrentPage(link.hash, view.getRouter().getCurrentUrl())
        ) {
            return;
        }

        e.preventDefault();

        reopen();
    };

    const detach = () => {
        if (element) {
            element.removeEventListener('click', onClick);
        }

        element = null;
    };

    const attach = () => {
        const current = view.element || (view.$el && view.$el.get(0)) || null;

        if (current === element) {
            return;
        }

        detach();

        element = current;

        if (element) {
            element.addEventListener('click', onClick);
        }
    };

    view.on('after:render', attach);
    view.once('remove', detach);

    if (view.isRendered()) {
        attach();
    }
}
