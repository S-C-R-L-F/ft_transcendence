<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Message } from '../../types/chat'
import { onMounted, ref} from 'vue'


import ConversationList from '../../components/chat/ConversationList.vue'
import MessageList from '../../components/chat/MessageList.vue'
import MessageInput from '../../components/chat/MessageInput.vue'
import type {Conversation, Message} from '../../types/chat'
// import { currentUser, mockConversations } from '../../mocks/chatMock'

const conversations = ref<Conversation[]>([])
const selectedConversationId = ref<number | null>(null)
const messages = ref<Message[]>([])
 //j'utilise la premiere conversation dispo dans mon mockConversations
 // si il est vide on passe a la conv 1


onMounted(async ()=> {
  const response = await fetch ('https://localhost:8443/api/conversations')

  if (!response.ok){
    throw new Error('Unable to load conversations')
  }

  conversations.value = await response.json()

  
}
)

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
      :conversations="Conversations"
      :active-id="selectedConversationId ?? 0"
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

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 250px 1fr;
  width: min(1100px, calc(100% - 32px));
  min-height: 650px;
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
  background: #f8f9fa;
}

@media (max-width:700px) {
  .chat-page{
    grid-template-columns: 1fr;
    width: calc(100% - 16px);
    min-height: 600px;
    margin: 16px auto;
  }
}
</style>