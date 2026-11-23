<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import ConversationList from '../../components/chat/ConversationList.vue'
import MessageList from '../../components/chat/MessageList.vue'
import MessageInput from '../../components/chat/MessageInput.vue'
import type { Conversation, Message } from '../../types/chat'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

const authentificationStore = useAuthentificationStore()
const conversations = ref<Conversation[]>([])
const selectedConversationId = ref<number | null>(null)
const messages = ref<Message[]>([])
const maxMessageLength = 499
const chatError = ref('')

async function loadMessages(conversationId: number) {
  const response = await sendAuthRequestToBack(
    `https://localhost:8443/api/chat/conversations/${conversationId}/messages/`,
  )

  if (!response.ok) {
    throw new Error('Unable to load messages')
  }

  const data = await response.json()
  messages.value = data.map((message: {
    id: number
    conversation: number
    sender: { username: string }
    content: string
    created_at: string
  }) => ({
    id: message.id,
    conversationId: message.conversation,
    sender: message.sender.username,
    content: message.content,
    createdAt: message.created_at,
  }))
}

onMounted(async () => {
  try {
    const response = await sendAuthRequestToBack(
      'https://localhost:8443/api/chat/conversations/',
    )

    if (!response.ok) {
      throw new Error(`Unable to load conversations (${response.status})`)
    }

    conversations.value = await response.json()

    const firstConversation = conversations.value[0]
    if (firstConversation) {
      await selectConversation(firstConversation.id)
    }
  } catch (error) {
    chatError.value = error instanceof Error
      ? error.message
      : 'Unable to load the chat.'
  }
})

const displayedMessages = computed(() => {
  return messages.value.filter(
    (message) => message.conversationId === selectedConversationId.value,
  )
})



async function selectConversation(conversationId: number) {
  selectedConversationId.value = conversationId
  await loadMessages(conversationId)
}

async function sendMessage(content: string) {
  if (content.length > maxMessageLength) {
    chatError.value = 'Messages must contain fewer than 500 characters.'
    return
  }

  if (selectedConversationId.value === null) {
    chatError.value = 'No conversation is selected.'
    return
  }

  try {
    const response = await sendAuthRequestToBack(
      `https://localhost:8443/api/chat/conversations/${selectedConversationId.value}/messages/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken') ?? '',
        },
        body: JSON.stringify({ content }),
      },
    )

    if (!response.ok) {
      throw new Error(`Unable to send message (${response.status})`)
    }

    await loadMessages(selectedConversationId.value)
  } catch (error) {
    chatError.value = error instanceof Error
      ? error.message
      : 'Unable to send the message.'
  }
}

async function deleteMessage(messageId: number) {
  if (!window.confirm('Delete this message?')) {
    return
  }

  try {
    const response = await sendAuthRequestToBack(
      `https://localhost:8443/api/chat/messages/${messageId}/`,
      {
        method: 'DELETE',
        headers: {
          'X-CSRFToken': getCookie('csrftoken') ?? '',
        },
      },
    )

    if (!response.ok) {
      throw new Error(`Unable to delete message (${response.status})`)
    }

    if (selectedConversationId.value !== null) {
      await loadMessages(selectedConversationId.value)
    }
  } catch (error) {
    chatError.value = error instanceof Error
      ? error.message
      : 'Unable to delete the message.'
  }
}


</script>
<template>
	<nav aria-label="Return-home-top" class="d-flex justify-content-end align-items-end py-5 px-5 ">
    <BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
      {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
     </BackLink>
	</nav>
	<main class="chat-page mt-1">
    <ConversationList
      :conversations="conversations"
      :active-id="selectedConversationId ?? 0"
      @select="selectConversation"
    />
		<section class="chat-content">
      <p v-if="chatError" class="chat-error">{{ chatError }}</p>
      <MessageList
        :messages="displayedMessages"
        :current-user-name="authentificationStore.currentUserName"
        @delete="deleteMessage"
      />
      <MessageInput @send="sendMessage" />
		</section>
	</main>

</template>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 250px 1fr;
  width: min(1100px, calc(100% - 32px));
  height: min(650px, calc(100dvh - 180px));
  min-height: 0;
  margin: 32px auto;
  overflow: hidden;
  border: 1px solid #dee2e6;
  border-radius: 16px;
  background: white;
  box-shadow: 0 12px 30px rgba(0,0,0, 0.1);
}

.chat-content {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: #f8f9fa;
}

.chat-error {
  margin: 0;
  padding: 12px 24px;
  color: #842029;
  background: #f8d7da;
  border-bottom: 1px solid #f1aeb5;
}

@media (max-width:700px) {
  .chat-page{
    grid-template-columns: 1fr;
    width: calc(100% - 16px);
    height: calc(100dvh - 160px);
    margin: 16px auto;
  }
}
</style>