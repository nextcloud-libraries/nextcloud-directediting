/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Messages an editor sends to the mobile app, with their payload.
 * `undefined` means the message has no payload.
 */
export interface MobileMessages {
	/** The editor started loading */
	loading: undefined
	/** The editor finished loading */
	loaded: undefined
	/** @deprecated Use `loaded`, kept for apps older than Nextcloud 34 */
	documentLoaded: undefined
	/** The editor asks the app to close the webview */
	close: undefined
	/** Open the native share UI for the file */
	share: undefined
	/** The editor asks for a reload, e.g. after its session was invalidated */
	reload: undefined
	/** Paste the native clipboard into the editor */
	paste: undefined
	/** Let the user pick an image, the app answers with `insertAsset` */
	insertGraphic: undefined
	/** Download or export the file */
	downloadAs: {
		URL: string
		/** `print` and `slideshow` get special handling, anything else is a download */
		Type?: 'print' | 'slideshow' | (string & {})
		filename?: string
	}
	/** The file was renamed */
	fileRename: { NewName: string }
	/** Open a link natively */
	hyperlink: { Url: string }
}

export type MobileMessageName = keyof MobileMessages

/** Arguments after the name: none, or the payload */
export type MobileMessagePayload<K extends MobileMessageName> = MobileMessages[K] extends undefined ? [] : [values: MobileMessages[K]]

type AndroidInterface = Partial<Record<string, (values?: string) => void>>

interface MobileWindow {
	DirectEditingMobileInterface?: AndroidInterface
	webkit?: {
		messageHandlers?: {
			DirectEditingMobileInterface?: { postMessage(message: unknown): void }
		}
	}
}

const INTERFACE = 'DirectEditingMobileInterface'

/**
 * Whether the page runs inside a Nextcloud mobile app
 */
export function isMobileInterfaceAvailable(): boolean {
	const w = window as unknown as MobileWindow
	return Boolean(w[INTERFACE] || w.webkit?.messageHandlers?.[INTERFACE])
}

/**
 * Send a message to the mobile app.
 * Android gets a call to the method with the same name and the payload as JSON string,
 * iOS gets the name, or `{ MessageName, Values }` if there is a payload.
 * The message is also posted to the page itself, e.g. for tests.
 *
 * @param name the message name
 * @param args the payload, required for messages that have one
 */
export function sendMobileMessage<K extends MobileMessageName>(name: K, ...args: MobileMessagePayload<K>): void {
	const [values] = args as [MobileMessages[K]?]
	const message = values === undefined ? name : { MessageName: name, Values: values }
	const w = window as unknown as MobileWindow

	const android = w[INTERFACE]
	if (typeof android?.[name] === 'function') {
		if (values === undefined) {
			android[name]()
		} else {
			android[name](JSON.stringify(values))
		}
	}

	w.webkit?.messageHandlers?.[INTERFACE]?.postMessage(message)

	window.postMessage(message, window.location.origin)
}
