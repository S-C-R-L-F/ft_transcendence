import type { Conversation, Message } from '@/types/chat'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { onMounted, ref } from 'vue'

const API_ROOT = 'https://localhost:8443/api/chat'

interface RawMessage {
	id: number
	conversation: number
	sender: { username: string }
	content: string
	created_at: string
}

async function requireResponse(response: Response, action: string): Promise<void> {
	if (!response.ok) {
		throw new Error(`${action} (${response.status})`)
	}
}

export async function getConversations(): Promise<Conversation[]> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/conversations/`,
	)

	await requireResponse(response, 'Unable to load conversations')
	return response.json()
}

export async function getMessages(conversationId: number): Promise<Message[]> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/conversations/${conversationId}/messages/`,
	)

	await requireResponse(response, 'Unable to load messages')

	const data: RawMessage[] = await response.json()
	return data.map((message) => ({
		id: message.id,
		conversationId: message.conversation,
		sender: message.sender.username,
		content: message.content,
		createdAt: message.created_at,
	}))
}

export async function sendMessageApi(
	conversationId: number,
	content: string,
): Promise<void> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/conversations/${conversationId}/messages/`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'X-CSRFToken': getCookie('csrftoken') ?? '',
			},
			body: JSON.stringify({ content }),
		},
	)

	await requireResponse(response, 'Unable to send message')
}

export async function deleteMessageApi(messageId: number): Promise<void> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/messages/${messageId}/`,
		{
			method: 'DELETE',
			headers: {
				'X-CSRFToken': getCookie('csrftoken') ?? '',
			},
		},
	)

	await requireResponse(response, 'Unable to delete message')
}

export function useChat() {
	const conversationId = ref<number | null>(null)
	const messages = ref<Message[]>([])
	const chatError = ref('')
	const maxMessageLength = 499

	async function loadMessages(conversationId: number): Promise<void> {
		messages.value = await getMessages(conversationId)
	}

	onMounted(async () => {
		try {
			const conversations = await getConversations()
			const firstConversation = conversations[0]

			if (!firstConversation) {
				throw new Error('No conversation is available.')
			}

			conversationId.value = firstConversation.id
			await loadMessages(firstConversation.id)
		} catch (error) {
			chatError.value = error instanceof Error
				? error.message
				: 'Unable to load the chat.'
		}
	})

	async function sendMessage(content: string): Promise<void> {
		if (content.length > maxMessageLength) {
			chatError.value = 'Messages must contain fewer than 500 characters.'
			return
		}

		if (conversationId.value === null) {
			chatError.value = 'No conversation is available.'
			return
		}

		try {
			await sendMessageApi(conversationId.value, content)
			await loadMessages(conversationId.value)
		} catch (error) {
			chatError.value = error instanceof Error
				? error.message
				: 'Unable to send the message.'
		}
	}

	async function removeMessage(messageId: number): Promise<void> {
		if (!window.confirm('Delete this message?')) return

		try {
			await deleteMessageApi(messageId)
			if (conversationId.value !== null) {
				await loadMessages(conversationId.value)
			}
		} catch (error) {
			chatError.value = error instanceof Error
				? error.message
				: 'Unable to delete the message.'
		}
	}

	return {
		displayedMessages: messages,
		chatError,
		sendMessage,
		removeMessage,
	}
}
