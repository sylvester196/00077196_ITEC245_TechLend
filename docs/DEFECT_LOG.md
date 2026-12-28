# TechLend defect log

The following entries preserve the defect details supplied for the project. Git references are limited to what can be verified in the repository history included with the submitted ZIP. A hash is not invented where the exact fix commit is not present.

## DEF-001 – Application startup failure due to missing return statement

| Field                 | Details                                                                                                                                                                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Defect ID             | DEF-001                                                                                                                                                                                                                                                   |
| Title                 | Application startup failure due to missing return statement                                                                                                                                                                                               |
| Affected files        | `storage.js`, with the error reported during `app.js` initialization                                                                                                                                                                                      |
| Error observed        | `TypeError: Cannot read properties of undefined (reading 'id')`                                                                                                                                                                                           |
| Detection method      | Browser Developer Tools, Console                                                                                                                                                                                                                          |
| Root cause identified | Missing `return` in the `.map()` callback used to restore `Loan` instances.                                                                                                                                                                               |
| Correction            | The loan hydration callback now explicitly returns `new Loan(item);`.                                                                                                                                                                                     |
| Result                | Success                                                                                                                                                                                                                                                   |
| Git commit            | Closest matching load-data history entry: `ff1937f032cd7dbc0b54093fc14d5b57039dee1b` — **Load data update; fix**. The supplied Git history does not separately show the exact explicit-return edit; the current recovery copy makes that return explicit. |

## DEF-002 – WebSocket connection failure during local development

| Field              | Details                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Defect ID          | DEF-002                                                                                                                          |
| Title              | WebSocket connection failure during local development                                                                            |
| Affected component | VS Code Live Server / Browser                                                                                                    |
| Error observed     | `WebSocket connection to 'ws://127.0.0.1:5500/index.html/ws' failed: Page entered Back-Forward Cache.`                           |
| Detection method   | Browser Developer Tools, Console                                                                                                 |
| Cause              | The browser entered Back-Forward Cache, interrupting the WebSocket connection used by Live Server for automatic page refreshing. |
| Correction         | Refreshed the browser page to re-establish the connection.                                                                       |
| Result             | The supplied project notes state that the WebSocket error was resolved after refreshing the page.                                |
| Git commit         | Not applicable; no source-code changes were required.                                                                            |

## DEF-003 – Browser tracking prevention blocked external Font Awesome resource storage access

| Field            | Details                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Defect ID        | DEF-003                                                                                                                                     |
| Title            | Browser tracking prevention blocked external Font Awesome resource storage access                                                           |
| Affected file    | `index.html`                                                                                                                                |
| Error observed   | `Tracking Prevention blocked access to storage for https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css.`        |
| Detection method | Browser Developer Tools, Console                                                                                                            |
| Cause            | The browser's tracking prevention restricted storage access associated with the externally hosted Font Awesome stylesheet.                  |
| Correction       | Removed the external Font Awesome CDN link from `index.html` and used the local icon images in `assets/images/`.                            |
| Result           | The delivered recovery copy no longer depends on the external Font Awesome CDN. Confirm that all five navigation icons load in the browser. |
| Git commit       | n/a                                                                                                                                         |

## Additional recovery issue – Feedback region not visible

| Field                 | Details                                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Defect ID             | REC-001                                                                                                                                                                                                            |
| Title                 | Duplicate feedback element ID caused messages to target the wrong region                                                                                                                                           |
| Affected file         | `index.html`, with display behavior in `js/ui.js` and `css/styles.css`                                                                                                                                             |
| Error observed        | Feedback messages were not visibly displayed in the main application area.                                                                                                                                         |
| Detection method      | Source inspection of duplicate IDs and feedback rendering.                                                                                                                                                         |
| Root cause identified | Two elements used `id="feedback"`. `document.querySelector()` selected the first one in the fixed-height header rather than the main-content feedback region.                                                      |
| Correction            | Removed the duplicate and retained one accessible feedback region inside the main content. `showFeedback()` now checks that the region exists, sets the message safely and changes its role to `alert` for errors. |
| Result                | The markup now contains one unique feedback ID. Confirm success and error messages in the browser.                                                                                                                 |
| Git commit            | commit hash not yet available.                                                                                                                                                                                     |
