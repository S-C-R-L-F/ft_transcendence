<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Message } from '../types/chat'

import ConversationList from '../components/ConversationList.vue'
import MessageList from '../components/MessageList.vue'
import MessageInput from '../components/MessageInput.vue'
import { currentUser, mockConversations, mockMessages } from '../mocks/chatMock'

const selectedConversationId = ref(mockConversations[0]?.id ?? 1)
const messages = ref<Message[]>([...mockMessages])
 //j'utilise la premiere conversation dispo dans mon mockConversations
 // si il est vide on passe a la conv 1


const displayedMessages = computed(() => {
  return messages.value.filter(
    (message) => message.conversationId === selectedConversationId.value,
  )
})



function selectConversation(conversationId: number) {
  selectedConversationId.value = conversationId
}

function sendMessage(content: string) {
  messages.value.push({
    id: messages.value.length + 1,
    conversationId: selectedConversationId.value,
    sender: currentUser.name,
    content,
    createdAt: new Date().toISOString(),
  })
}
</script>

<template>
	<main class="chat-page">
    <ConversationList
      :conversations="mockConversations"
      :active-id="selectedConversationId"
      @select="selectConversation"
    />
		<section class="chat-content">
      <MessageList :messages="displayedMessages" />
      <MessageInput @send="sendMessage" />
		</section>
	</main>
</template>

//on selectionne la conv mock conversations avec son id


//on display les messages