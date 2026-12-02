/**
 * SPDX-FileCopyrightText: 2022 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export type { DirectEditingApi, DirectEditorHooks, RegisterOptions } from './editor.ts'
export type { MobileMessageName, MobileMessagePayload, MobileMessages } from './messages.ts'

export { registerDirectEditor } from './editor.ts'
export { isMobileInterfaceAvailable, sendMobileMessage } from './messages.ts'
