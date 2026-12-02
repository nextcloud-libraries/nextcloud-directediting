/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerDirectEditor } from '../lib/index.ts'

const w = window as any
let android: { close: ReturnType<typeof vi.fn> }

beforeEach(() => {
	android = { close: vi.fn() }
	w.DirectEditingMobileInterface = android
	vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
	delete w.DirectEditingMobileInterface
	delete w.OCP
	vi.useRealTimers()
	vi.restoreAllMocks()
})

describe('registerDirectEditor', () => {
	it('exposes the API as OCP.DirectEditing', () => {
		const api = registerDirectEditor()
		expect(w.OCP.DirectEditing).toBe(api)
		expect(api.apiVersion).toBe(1)
	})

	it('keeps what is already on OCP', () => {
		w.OCP = { Toast: { foo: 1 } }
		registerDirectEditor()
		expect(w.OCP.Toast).toEqual({ foo: 1 })
	})

	it('only exposes the optional methods the editor implements', () => {
		const focus = vi.fn()
		const api = registerDirectEditor({ focus })
		expect('insertAsset' in api).toBe(false)
		api.focus?.()
		expect(focus).toHaveBeenCalled()
	})

	it('passes insertAsset through', () => {
		const insertAsset = vi.fn()
		registerDirectEditor({ insertAsset })
		w.OCP.DirectEditing.insertAsset('a.png', 'https://example.com/a.png')
		expect(insertAsset).toHaveBeenCalledWith('a.png', 'https://example.com/a.png')
	})
})

describe('close', () => {
	it('sends close without a hook', async () => {
		await registerDirectEditor().close()
		expect(android.close).toHaveBeenCalledOnce()
	})

	it('sends close after the hook finished', async () => {
		const order: string[] = []
		android.close.mockImplementation(() => order.push('close'))
		await registerDirectEditor({
			close: async () => {
				await Promise.resolve()
				order.push('hook')
			},
		}).close()
		expect(order).toEqual(['hook', 'close'])
	})

	it('sends close when the hook rejects', async () => {
		await expect(registerDirectEditor({ close: () => Promise.reject(new Error('save failed')) }).close()).resolves.toBeUndefined()
		expect(android.close).toHaveBeenCalledOnce()
		expect(console.error).toHaveBeenCalled()
	})

	it('sends close when the hook throws', async () => {
		await registerDirectEditor({
			close: () => {
				throw new Error('boom')
			},
		}).close()
		expect(android.close).toHaveBeenCalledOnce()
	})

	it('sends close after 10 s when the hook hangs', async () => {
		vi.useFakeTimers()
		const closed = registerDirectEditor({ close: () => new Promise(() => {}) }).close()
		await vi.advanceTimersByTimeAsync(9_999)
		expect(android.close).not.toHaveBeenCalled()
		await vi.advanceTimersByTimeAsync(1)
		await closed
		expect(android.close).toHaveBeenCalledOnce()
	})

	it('uses the configured timeout', async () => {
		vi.useFakeTimers()
		const closed = registerDirectEditor({ close: () => new Promise(() => {}) }, { closeTimeout: 500 }).close()
		await vi.advanceTimersByTimeAsync(500)
		await closed
		expect(android.close).toHaveBeenCalledOnce()
	})

	it('closes only once when called twice', async () => {
		const hook = vi.fn()
		const api = registerDirectEditor({ close: hook })
		const first = api.close()
		expect(api.close()).toBe(first)
		await first
		await api.close()
		expect(hook).toHaveBeenCalledOnce()
		expect(android.close).toHaveBeenCalledOnce()
	})
})
