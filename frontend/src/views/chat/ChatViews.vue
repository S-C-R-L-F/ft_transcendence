<script setup lang="ts">
import MessageList from '../../components/chat/MessageList.vue'
import MessageInput from '../../components/chat/MessageInput.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { useChat } from '@/services/chat/chat'

const authentificationStore = useAuthentificationStore()
const {
  displayedMessages,
  chatError,
  sendMessage,
  removeMessage,
} = useChat()
</script>
<template>

	<main class="chat-page">
		<section class="chat-content">
      <p v-if="chatError" class="chat-error">{{ chatError }}</p>
      <MessageList
        :messages="displayedMessages"
        :current-user-name="authentificationStore.currentUserName"
        @delete="removeMessage"
      />
      <MessageInput @send="sendMessage" />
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
    width: calc(100% - 16px);
    height: calc(100dvh - 160px);
    margin: 16px auto;
  }
}
</style>