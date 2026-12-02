<!--
  - SPDX-FileCopyrightText: 2022 Nextcloud GmbH and Nextcloud contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

# @nextcloud/directediting

[![REUSE status](https://api.reuse.software/badge/github.com/nextcloud-libraries/nextcloud-directediting)](https://api.reuse.software/info/github.com/nextcloud-libraries/nextcloud-directediting)
[![npm](https://img.shields.io/npm/v/@nextcloud/directediting.svg)](https://www.npmjs.com/package/@nextcloud/directediting)
[![Documentation](https://img.shields.io/badge/Documentation-online-brightgreen)](https://nextcloud-libraries.github.io/nextcloud-directediting/)

One API between Nextcloud editors opened through [direct editing](https://docs.nextcloud.com/server/latest/developer_manual/digging_deeper/direct_editing.html) and the Nextcloud mobile apps, so the apps don't need a special case per editor.

## Installation

```sh
npm install @nextcloud/directediting
```

## Editors

Register what your editor supports. Every hook is optional.

```ts
import { registerDirectEditor, sendMobileMessage } from '@nextcloud/directediting'

const directEditing = registerDirectEditor({
	// save and end the session, `close` is sent to the app afterwards
	close: () => editor.saveAndClose(),
	// the app's answer to `insertGraphic`
	insertAsset: (filename, url) => editor.insertImage(filename, url),
	focus: () => editor.focus(),
})

sendMobileMessage('loading')
await editor.load()
sendMobileMessage('loaded')

// the editor's own close button shares the same close
closeButton.addEventListener('click', () => directEditing.close())
```

`close()` resolves once `close` was sent to the app, also if the hook failed or took longer than 10 s (`registerDirectEditor(hooks, { closeTimeout })` to change). Calling it again returns the same promise.

If your editor also talks to a legacy interface of its own (like `RichDocumentsMobileInterface`), only use it when `isMobileInterfaceAvailable()` is `false`. Apps that inject both would otherwise get every message twice.

## Mobile apps

The editor's API is `OCA.DirectEditing`. Call it with one script that also tells the app whether the editor has it:

```js
typeof window.OCA?.DirectEditing?.close === 'function' ? (OCA.DirectEditing.close(), true) : false
```

- `true`: close the webview when the `close` message arrives, which the apps already handle. Keep a timeout of your own a bit above the editor's 10 s, in case the page is gone
- `false`: the editor doesn't use this library, keep the old per-editor behaviour

`evaluateJavaScript` doesn't wait for promises. On iOS 14+ `callAsyncJavaScript("await OCA.DirectEditing.close()")` can, Android has no equivalent, so waiting for `close` works on both.

`insertAsset(filename, url)` and `focus()` are optional, check them the same way before calling.

Messages from the editor arrive as before: Android gets a call to the `DirectEditingMobileInterface` method with the same name and the payload as JSON string, iOS gets the name, or `{ MessageName, Values }` with a payload, on the `DirectEditingMobileInterface` message handler. See [`MobileMessages`](https://nextcloud-libraries.github.io/nextcloud-directediting/interfaces/MobileMessages.html) for the list.
