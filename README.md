# Quick View for EspoCRM

**Click a row to open its quick view, and see the whole record in it: activities, history, stream and relationships.**

[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
![EspoCRM 10.0.3+](https://img.shields.io/badge/EspoCRM-10.0.3%2B-5c7cfa.svg)

![A click on the row of Claire Morel opens her quick view: the row joins the side panel like a tab, and the panel shows her fields, Activities, History, Stream and relationships in tabs](docs/screenshots/quick-view.png)

## What it does

In EspoCRM, the quick view of a record is three clicks away: the small arrow at the far right of the row, then **View**. And it only shows the fields, not the activities or the history. This extension changes both.

### One click to open the quick view

- **Click the row.** A click on the free space of a row opens its quick view, in record lists and in the lists of panels: relationships, Activities, History, also inside a quick view. Links, buttons, the checkbox and the row menu keep their own behaviour, and selecting text in a row does not open anything.
- **Click a name in the panels of a record.** In Activities, History, Tasks and the relationship panels, a click on a name opens the quick view too: on the full record, and inside a quick view, where it opens on top. Ctrl+click (Cmd+click on a Mac) and middle click still open the full record in a new tab, and the quick view has its **Full Form** button.
- **In lists, a choice.** In a list of records, a click on a name opens the full record, as usual. The quick view can open instead: see [Settings](#settings).

While the quick view is open as a side panel, the row you opened stays sharp above the blurred page and joins the panel like a tab, so you see at a glance which record you are looking at. It follows the **Previous** and **Next** buttons and steps aside when another dialog opens on top. With a centered dialog or on a narrow screen, the quick view opens as usual, without the tab.

With [Inline List Edit](https://github.com/AlexisSantin/espocrm-inline-edit) installed and enabled, a click in the free space of a cell it can edit still starts editing that cell; the rest of the row opens the quick view.

### The whole record in the quick view

The quick view shows the panels of the full record, laid out as the administrator laid out the full record:

- the side panels next to the fields: Activities, History, Tasks…
- the bottom panels below the fields: Stream and the relationships, **one tab each**. If the bottom panels of the full record already have tabs, the quick view keeps them as they are.

The fields keep the quick view's own layout (**Detail (Small)** in the Layout Manager). An email, call or meeting opened from the History panel of a quick view opens on top of it; closing it brings you back. A link to the page under the quick view, such as the parent of a call opened from that parent's History, closes the quick views and shows the page again, like any other link.

## Settings

**Administration → Customization → Quick View** turns Quick View on or off and sets its options for everyone. For each option, **Users can change it** decides whether users may choose for themselves.

| Option | Default | Users can change it |
| --- | --- | --- |
| Open the quick view when clicking a row | On | Yes |
| Open the quick view when clicking a name in lists | Off | Yes |

- **Each user, if allowed.** An option users can change shows in their **Preferences → User Interface**. A user who has not chosen follows the administrator's value, even after the administrator changes it; only a different choice is kept.
- **Not allowed: the same for everyone.** When **Users can change it** is unticked, the option leaves the Preferences and the administrator's value applies to everyone, whatever they had chosen before.
- **Quick View off.** Lists, names and quick views work as in EspoCRM, and the options leave the Preferences.

The settings are stored under these configuration keys:

| Setting | Key | Default |
| --- | --- | --- |
| Enable Quick View | `quickViewEnabled` | `true` |
| Open the quick view when clicking a row | `quickViewRowClick` | `true` |
| Users can change it | `quickViewRowClickUserEditable` | `true` |
| Open the quick view when clicking a name in lists | `quickViewOnNameClick` | `false` |
| Users can change it | `quickViewOnNameClickUserEditable` | `true` |

Upgrading from 0.2 keeps each user's choice to open the quick view on a name; users who had not ticked it follow the administrator's value. Uninstalling removes these settings; the users' own choices stay and apply again after a reinstallation.

## Access rights

Nothing new to set up: the extension uses EspoCRM's own panels, buttons and rules.

- A user sees in the quick view exactly the panels they see on the full record. A panel hidden by their role (for example History without access to activities) stays hidden.
- A row opens the quick view only where EspoCRM offers it: not in a list for selecting records, and not on a row whose menu has no **View** item.

## Installation

1. Download `quick-view-x.y.z.zip`.
2. In EspoCRM, go to **Administration → Extensions**, upload the file and click **Install**.
3. Reload the page in your browser.

Requirements: EspoCRM 10.0.3 or later. Uninstalling the extension gives you back EspoCRM's quick view and links. If something unexpected happens (a later EspoCRM version, another extension), the quick view falls back to EspoCRM's own.

## Development

Requires Node.js 20 or later.

```bash
npm install
npm test             # unit tests of the helpers
npm run sync         # copy src/ into the EspoCRM instance in ../site
npm run clear-cache
npm run extension    # build build/quick-view-x.y.z.zip
```

## License

GNU Affero General Public License v3.0 or later, like EspoCRM. See [LICENSE](LICENSE).
