import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import {
	deleteMessageApi,
	getConversations,
	getMessages,
	sendMessageApi,
} from '@/services/chat/chat'

vi.mock('@/services/site/getCookie', () => ({
	getCookie: vi.fn(() => 'csrf-test'),
}))

vi.mock('@/services/site/sendAuthRequestToBack', () => ({
	sendAuthRequestToBack: vi.fn(),
}))

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	})
}

describe('chat API response handling', () => {
	beforeEach(() => {
		vi.mocked(sendAuthRequestToBack).mockReset()
	})

	it('returns conversations from a successful JSON response', async () => {
		const conversations = [{ id: 1, type: 'GENERAL', name: 'General' }]
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(conversations))

		await expect(getConversations()).resolves.toEqual(conversations)
	})

	it.each([401, 403, 404, 500])(
		'throws for an HTTP %i response when loading conversations',
		async (status) => {
			vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
				new Response(null, { status }),
			)

			await expect(getConversations()).rejects.toThrow(
				`Impossible de charger la conversation (${status})`,
			)
		},
	)

	it('maps messages from one successful JSON response', async () => {
		const rawMessages = [{
			id: 42,
			conversation: 7,
			sender: { username: 'test-user' },
			content: 'Hello',
			created_at: '2026-12-02T12:00:00Z',
		}]
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(rawMessages))

		await expect(getMessages(7)).resolves.toEqual([{
			id: 42,
			conversationId: 7,
			sender: 'test-user',
			content: 'Hello',
			createdAt: '2026-12-02T12:00:00Z',
		}])
	})

	it('throws when the POST returns 202 with success false', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse({ success: false, errors: { content: ['Invalid message'] } }, 202),
		)

		await expect(sendMessageApi(7, '   ')).rejects.toThrow('(202)')
	})

	it('throws on an HTTP error before parsing its body', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			new Response(null, { status: 403 }),
		)

		await expect(sendMessageApi(7, 'Hello')).rejects.toThrow(
			'impossible d`envoyer un message (403)',
		)
	})

	it('resolves when a message POST succeeds', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse({ id: 42, content: 'Hello' }, 201),
		)

		await expect(sendMessageApi(7, 'Hello')).resolves.toBeUndefined()
	})

	it('accepts a successful 204 delete with no JSON body', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			new Response(null, { status: 204 }),
		)

		await expect(deleteMessageApi(42)).resolves.toBeUndefined()
	})

	it('throws for an HTTP error when deleting a message', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			new Response(null, { status: 403 }),
		)

		await expect(deleteMessageApi(42)).rejects.toThrow(
			'Impossible de supprimer ce message (403)',
		)
	})
})