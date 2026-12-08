import type { RawMessage, Conversation, Message, } from '@/types/chat'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { watch, nextTick } from 'vue';

const API_ROOT = '/api/chat'
const MESSAGE_REFRESH_INTERVAL = 3000
// Distance (px) from the bottom under which the user is "at the bottom" of the chat
const NEAR_BOTTOM_DISTANCE = 80

async function HTTPcheckResponse(response: Response, action: string): Promise<void> {
	if (!response.ok) {
		throw new Error(`${action} (${response.status})`)
	}
}

export async function getConversations(): Promise<Conversation[]> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/conversations/`,
	)

	await HTTPcheckResponse(response, 'Impossible de charger la conversation')
	return response.json()
}

export function useChaty() {
  const chatContainer = ref<HTMLElement | null>(null)
  // true when the user is at the bottom of the chat: new messages then scroll it down
  // false when the user scrolled up to read old messages: we do not move the chat
  let isNearBottom = true

  // Called on each scroll of the chat container
  const updateScrollPosition = () => {
    const container = chatContainer.value
    if (!container) return
    isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < NEAR_BOTTOM_DISTANCE
  }

  // force = true: scroll even if the user is reading old messages (e.g. own message)
  const scrollToBottom = async (force = false) => {
    if (!force && !isNearBottom) return
    await nextTick()

    const container = chatContainer.value

    if (!container) return

    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    })
  }

  return {
    chatContainer,
    scrollToBottom,
    updateScrollPosition,
  }
}

export async function getMessages(conversationId: number): Promise<Message[]> {
	const response = await sendAuthRequestToBack(
		`${API_ROOT}/conversations/${conversationId}/messages/`,
	)

	await HTTPcheckResponse(response, 'Impossible de charger les messages du chat')

	const data: RawMessage[] = await response.json()
	return data.map((message) => ({
		id: message.id,
		conversationId: message.conversation,
		sender: message.sender.username,
		senderId: message.sender.id,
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
	await HTTPcheckResponse(response, 'impossible d`envoyer un message')

	const data = await response.json()
	if (data.success === false)
	{
		throw new Error(`(${response.status})`)
	}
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

	await HTTPcheckResponse(response, 'Impossible de supprimer ce message')
}

export function useChat() {
	const conversationId = ref<number | null>(null)
	// true once the conversation is loaded: sending is possible only from then
	const isReady = computed(() => conversationId.value !== null)
	const messages = ref<Message[]>([])
	const chatError = ref('')
	// true while a message is being sent: blocks a second send (double click)
	const isSending = ref(false)
	const maxMessageLength = 499
	let messageRefreshTimer: ReturnType<typeof setInterval> | undefined
	let messagesLoadCount = 0
	let isMounted = false
	// true when chatError comes from the polling (not from a send or a delete)
	let errorFromRefresh = false
	// Number of the last started loading: an older answer that arrives late is ignored
	let latestLoadId = 0

	async function loadMessages(conversationId: number): Promise<void> {
		const loadId = ++latestLoadId
		messagesLoadCount += 1
		try {
			const loadedMessages = await getMessages(conversationId)
			// A newer loading started meanwhile (polling during a send): keep its result
			if (loadId === latestLoadId)
				messages.value = loadedMessages
		} finally {
			messagesLoadCount -= 1
		}
	}

	function showActionError(error: unknown, fallback: string) {
		chatError.value = error instanceof Error ? error.message : fallback
		errorFromRefresh = false
	}

	function clearError() {
		chatError.value = ''
		errorFromRefresh = false
	}

	async function refreshMessages(): Promise<void> {
		if (conversationId.value === null || messagesLoadCount > 0) return

		try {
			await loadMessages(conversationId.value)
			// The messages are back: hide an old refresh error, but keep send and delete errors
			if (errorFromRefresh)
				clearError()
		} catch (error) {
			chatError.value = error instanceof Error
				? error.message
				: 'impossible de rafraichir le chat.'
			errorFromRefresh = true
		}
	}

	onMounted(async () => {
		isMounted = true
		try {
			const conversations = await getConversations()
			const firstConversation = conversations[0]

			if (!firstConversation) {
				throw new Error('Pas de conversation disponible.')
			}

			conversationId.value = firstConversation.id
			await loadMessages(firstConversation.id)
			if (isMounted) {
				messageRefreshTimer = setInterval(
					() => void refreshMessages(),
					MESSAGE_REFRESH_INTERVAL,
				)
			}
		} catch (error) {
			chatError.value = error instanceof Error
				? error.message
				: 'Impossible de charger le chat.'
		}
	})

		onUnmounted(() => {
		isMounted = false
		if (messageRefreshTimer !== undefined) {
			clearInterval(messageRefreshTimer)
		}
	})

	// Returns true when the server saved the message: only then the input can be cleared
	async function sendMessage(content: string): Promise<boolean> {
		// A message is already being sent (double click): do nothing
		if (isSending.value) return false

		if (content.length > maxMessageLength) {
			showActionError(null, 'Les messages doivent contenir moins de 500 caractères.')
			return false
		}

		if (conversationId.value === null) {
			showActionError(null, 'Pas de conversation disponible.')
			return false
		}

		const id = conversationId.value
		isSending.value = true
		clearError()
		try {
			await sendMessageApi(id, content)
		} catch (error) {
			showActionError(error, 'Impossible d`envoyer un message.')
			return false
		} finally {
			isSending.value = false
		}

		// The message is saved: reload the list (an error here does not cancel the send)
		try {
			await loadMessages(id)
		} catch (error) {
			showActionError(error, 'impossible de rafraichir le chat.')
		}
		return true
	}

	async function removeMessage(messageId: number): Promise<void> {
		if (!window.confirm('Supprimer ce message ?')) return

		clearError()
		try {
			await deleteMessageApi(messageId)
			if (conversationId.value !== null) {
				await loadMessages(conversationId.value)
			}
		} catch (error) {
			showActionError(error, 'Impossible de supprimer ce message.')
		}
	}

	return {
		displayedMessages: messages,
		chatError,
		isReady,
		isSending,
		sendMessage,
		removeMessage,
	}
}
