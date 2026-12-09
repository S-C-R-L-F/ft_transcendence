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
	<div class="chat-page flex-grow-1 d-flex flex-column">
		<nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 ">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<BContainer class="chat-container flex-grow-1 d-flex flex-column px-3"> <!-- </BContainer>pb-5 px-3"> -->
			<BRow class="chat-card flex-grow-1 flex-nowrap justify-content-center mt-1 mb-2">
				<BCol cols="12" class="chat-col d-flex flex-column">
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
				</BCol>
			</BRow>
		</BContainer>
	</div>
</template>

<style scoped>
.chat-page{
	--page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #f1721d; 
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd;
	min-height: 0;
	overflow: hidden;
}

.chat-container,
.chat-col {
/* without this, a flex child refuses to shrink */
	min-height: 0;
}

.chat-card {
	background: #fff4e8;
	border: 1px solid var(--card-border);
	border-radius: 12px;
	padding: 1.5rem;
	min-height: 0;
}

.chat-content {
  display: flex;
  flex-direction: column;
/* takes up the full height of the column */
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-radius: 12px;
  /* fixed height: this is what prevents the page from stretching */
  /* height: min(600px, calc(100dvh - 300px));
  min-height: 0; */
}
.chat-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scroll-behavior: smooth;
  padding: 16px 24px;
}

.chat-error {
  margin: 0;
  padding: 12px 24px;
  color: #842029;
  background: #f8d7da;
  border-bottom: 1px solid #f1aeb5;
}
/* @media (max-width: 700px) {
	.chat-card {
		height: calc(100dvh - 220px);
	}
} */
/* @media (max-width:700px) {
  .chat-page{
    width: calc(100% - 16px);
    height: calc(100dvh - 160px);
    margin: 16px auto;
  } */
/* } */
</style>
