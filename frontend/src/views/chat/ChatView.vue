<script setup lang="ts">
import { ref, watch } from 'vue'
import MessageList from '../../components/chat/MessageList.vue'
import MessageInput from '../../components/chat/MessageInput.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { useChat, useChaty } from '@/services/chat/chat'

const { chatContainer, scrollToBottom, updateScrollPosition } = useChaty()

const authentificationStore = useAuthentificationStore()
const {
  displayedMessages,
  chatError,
  isReady,
  isSending,
  sendMessage,
  removeMessage,
} = useChat()

// Text being typed: cleared only after the server saved the message
const draft = ref('')

async function handleSend(content: string) {
  const sent = await sendMessage(content)
  // Clear only if the user did not type something new during the send
  if (sent && draft.value.trim() === content)
    draft.value = ''
}

// New last message: scroll down only if the user is at the bottom,
// or if the new message is their own
watch(
  () => displayedMessages.value[displayedMessages.value.length - 1]?.id,
  () => {
    const lastMessage = displayedMessages.value[displayedMessages.value.length - 1]
    const isOwnMessage = lastMessage?.sender === authentificationStore.currentUserName
    void scrollToBottom(isOwnMessage)
  },
  { flush: 'post', immediate: true },
)

</script>
<template>
  <nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
	<main class="chat-page">
		<section class="chat-content">
      <p v-if="chatError" class="chat-error">{{ chatError }}</p>
      <div ref="chatContainer" class="chat-messages" @scroll="updateScrollPosition">
        <MessageList
          :messages="displayedMessages"
          :current-user-name="authentificationStore.currentUserName"
          @delete="removeMessage"
        />
      </div>
      <MessageInput v-model="draft" :disabled="!isReady || isSending" @send="handleSend" />
		</section>
	</main>

</template>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 1fr;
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

.chat-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scroll-behavior: smooth;
  padding: 16px 24px;
}

.chat-content {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  scroll-behavior: smooth;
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
    width: calc(100% - 16px);
    height: calc(100dvh - 160px);
    margin: 16px auto;
  }
}
</style>
