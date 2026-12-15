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

import SettingsEditRecordView from 'views/settings/record/edit';
import {ENABLED, OPTION_LIST, getDefaultSettings, userEditableParam} from 'quick-view:helpers/options';

/**
 * Administration › Quick View: switches Quick View on or off, gives each option a value for
 * everyone and lets users change it or not. The options show only while Quick View is on.
 */
export default class QuickViewSettingsView extends SettingsEditRecordView {

    layoutName = 'quickView'

    setup() {
        // Settings never saved yet show the values that apply.
        for (const [name, value] of Object.entries(getDefaultSettings())) {
            if (typeof this.model.get(name) !== 'boolean') {
                this.model.set(name, value);
            }
        }

        const visibleWhenEnabled = {
            visible: {
                conditionGroup: [
                    {
                        attribute: ENABLED,
                        type: 'isTrue',
                    },
                ],
            },
        };

        const fields = {};

        for (const name of OPTION_LIST) {
            fields[name] = visibleWhenEnabled;
            fields[userEditableParam(name)] = visibleWhenEnabled;
        }

        this.dynamicLogicDefs = {
            fields: fields,
            panels: {
                quickViewOptions: visibleWhenEnabled,
            },
        };

        super.setup();
    }
}
