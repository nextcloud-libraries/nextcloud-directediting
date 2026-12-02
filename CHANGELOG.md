<!--
  - SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

# Changelog

## 1.0.0

First release.

- `registerDirectEditor()` exposes the editor's optional hooks (`close`, `insertAsset`, `focus`) to the mobile apps as `OCA.DirectEditing`
- `close()` always sends `close` to the app after the editor's close hook, also if it fails or takes longer than 10 s
- `sendMobileMessage()` sends typed messages to the Android and iOS apps
- Replaces the unpublished `DirectEditEmit` and `DirectEditListen` classes
