/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMobileInterfaceAvailable, sendMobileMessage } from '../lib/index.ts'

const w = window as any

afterEach(() => {
	delete w.DirectEditingMobileInterface
	delete w.webkit
	vi.restoreAllMocks()
})

/**
 * Inject an Android interface that implements close and hyperlink
 */
function mockAndroid() {
	w.DirectEditingMobileInterface = { close: vi.fn(), hyperlink: vi.fn() }
	return w.DirectEditingMobileInterface
}

/**
 * Inject an iOS message handler
 */
function mockIos() {
	const postMessage = vi.fn()
	w.webkit = { messageHandlers: { DirectEditingMobileInterface: { postMessage } } }
	return postMessage
}

describe('sendMobileMessage', () => {
	it('calls the Android method without arguments', () => {
		const android = mockAndroid()
		sendMobileMessage('close')
		expect(android.close).toHaveBeenCalledWith()
	})

	it('passes the payload to Android as JSON string', () => {
		const android = mockAndroid()
		sendMobileMessage('hyperlink', { Url: 'https://example.com' })
		expect(android.hyperlink).toHaveBeenCalledWith('{"Url":"https://example.com"}')
	})

	it('keeps the receiver of the Android interface', () => {
		const android = {
			self: null as unknown,
			close() {
				android.self = this
			},
		}
		w.DirectEditingMobileInterface = android
		sendMobileMessage('close')
		expect(android.self).toBe(android)
	})

	it('skips messages the Android app does not implement', () => {
		mockAndroid()
		expect(() => sendMobileMessage('share')).not.toThrow()
	})

	it('posts the bare name to iOS', () => {
		const postMessage = mockIos()
		sendMobileMessage('loaded')
		expect(postMessage).toHaveBeenCalledWith('loaded')
	})

	it('posts name and values to iOS', () => {
		const postMessage = mockIos()
		sendMobileMessage('fileRename', { NewName: 'b.md' })
		expect(postMessage).toHaveBeenCalledWith({ MessageName: 'fileRename', Values: { NewName: 'b.md' } })
	})

	it('posts the message to the page', () => {
		const postMessage = vi.spyOn(window, 'postMessage')
		sendMobileMessage('downloadAs', { URL: 'https://example.com/f', Type: 'print' })
		expect(postMessage).toHaveBeenCalledWith({ MessageName: 'downloadAs', Values: { URL: 'https://example.com/f', Type: 'print' } }, window.location.origin)
	})

	it('works without a mobile app', () => {
		expect(() => sendMobileMessage('loading')).not.toThrow()
	})

	it('checks payloads at compile time', () => {
		// @ts-expect-error hyperlink needs a payload
		sendMobileMessage('hyperlink')
		// @ts-expect-error close has no payload
		sendMobileMessage('close', {})
		// @ts-expect-error unknown message
		sendMobileMessage('unknown')
	})
})

describe('isMobileInterfaceAvailable', () => {
	it('is false in a browser', () => {
		expect(isMobileInterfaceAvailable()).toBe(false)
	})

	it('detects Android', () => {
		mockAndroid()
		expect(isMobileInterfaceAvailable()).toBe(true)
	})

	it('detects iOS', () => {
		mockIos()
		expect(isMobileInterfaceAvailable()).toBe(true)
	})
})
