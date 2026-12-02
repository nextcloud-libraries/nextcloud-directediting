/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { sendMobileMessage } from './messages.ts'

/**
 * What an editor implements. Every hook is optional.
 */
export interface DirectEditorHooks {
	/**
	 * Save and end the editing session.
	 * The `close` message is sent to the app afterwards, also if this fails or times out.
	 */
	close?: () => Promise<void> | void
	/**
	 * Insert an image the user picked in the app, the answer to `insertGraphic`
	 *
	 * @param filename name of the picked file
	 * @param url where the editor can fetch it
	 */
	insertAsset?: (filename: string, url: string) => void
	/** Focus the editor again after native UI was shown */
	focus?: () => void
}

/**
 * What the mobile apps call, available as `OCA.DirectEditing`.
 * Apps check optional methods with `typeof` before calling them.
 */
export interface DirectEditingApi {
	readonly apiVersion: 1
	/**
	 * Run the editor's close hook, then send `close` to the app.
	 * Resolves once `close` was sent, also if the hook failed or timed out.
	 * Calling it again returns the same promise.
	 */
	close(): Promise<void>
	insertAsset?: (filename: string, url: string) => void
	focus?: () => void
}

export interface RegisterOptions {
	/** Milliseconds to wait for the close hook, default 10 000 */
	closeTimeout?: number
}

interface OCAWindow {
	OCA?: { DirectEditing?: DirectEditingApi }
}

/**
 * Register the editor's hooks as `OCA.DirectEditing` for the mobile apps.
 * Use the returned API for the editor's own close button too, so both share one close.
 *
 * @param hooks what the editor supports
 * @param options options
 */
export function registerDirectEditor(hooks: DirectEditorHooks = {}, options: RegisterOptions = {}): DirectEditingApi {
	const { closeTimeout = 10_000 } = options
	let closing: Promise<void> | undefined

	const api: DirectEditingApi = {
		apiVersion: 1,
		close: () => {
			closing ??= closeEditor(hooks.close, closeTimeout)
			return closing
		},
	}
	if (hooks.insertAsset) {
		api.insertAsset = hooks.insertAsset
	}
	if (hooks.focus) {
		api.focus = hooks.focus
	}

	const w = window as unknown as OCAWindow
	w.OCA ??= {}
	w.OCA.DirectEditing = api
	return api
}

/**
 * @param hook the editor's close hook
 * @param timeout milliseconds to wait for it
 */
async function closeEditor(hook: DirectEditorHooks['close'], timeout: number): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined
	try {
		if (hook) {
			await Promise.race([
				Promise.resolve().then(hook),
				new Promise((resolve, reject) => {
					timer = setTimeout(() => reject(new Error(`Close hook did not finish within ${timeout} ms`)), timeout)
				}),
			])
		}
	} catch (error) {
		console.error('Closing the direct editor failed', error)
	} finally {
		clearTimeout(timer)
		sendMobileMessage('close')
	}
}
