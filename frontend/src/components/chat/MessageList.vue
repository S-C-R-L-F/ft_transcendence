<script setup lang="ts">
import type { Message } from '../../types/chat'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import IconButton from '@/components/site/IconButton.vue'
import trashIcon from '@/assets/chat/trash3-fill.svg?raw'

const authentificationStore = useAuthentificationStore()

defineProps<{
	messages: Message[]
	currentUserName: string
}>()

const emit = defineEmits<{
	delete: [messageId: number]
}>()

function formatMessageDate(createdAt: string) {
	return new Date(createdAt)
		.toLocaleString('fr-FR', {
			timeZone: 'Europe/Paris',
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
			hour12: false,
		})
		.replace(',', '')
}
</script>

<template>
  <nav aria-label="Return-home" class="d-flex justify-content-end py-3 px-5 ">
  	  <BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
			{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
		</BackLink>
  </nav>
	<section class="message-list">
		<p v-if="messages.length === 0">No messages yet.</p>
		<article v-for="message in messages" :key="message.id">
      <strong>{{ message.sender }}</strong>
			<time :datetime="message.createdAt">{{ formatMessageDate(message.createdAt) }}</time>
			<p>{{ message.content }}</p>
			<button
				v-if="message.sender === currentUserName"
				type="button"
				class="delete-message"
				@click="emit('delete', message.id)"
			>
				Supprimer
			</button>
      <!-- <div class="titre d-flex justify-content-between align-items-center">
        <strong>{{ message.sender }}</strong>
        <time :datetime="message.createdAt">
          {{ formatMessageDate(message.createdAt) }}
        </time>
        <IconButton
          v-if="message.sender === currentUserName"
          :icon-html="trashIcon"
          :ariaLabel="'Masquer le mot de passe'"
          :tooltipText="'Masquer le mot de passe'"
          buttonClass="btn btn-outline-secondary"
          @click="emit('delete', message.id)"
          />
      </div>
      <p>{{ message.content }}</p> -->
		</article>
	</section>
</template>


<style scoped>

/* .titre {
	display: flex;
	align-items: center;
  gap: 0.5rem;
} 
*/
.message-list {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
}

.message-list article {
  width: fit-content;
  max-width: 70%;
  padding: 12px 16px;
  border: 1px solid #e9ecef;
  border-radius: 14px 14px 14px 4px;
  background: white;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.message-list strong {
  display: block;
  margin-bottom: 4px;
  color: #0d6efd;
  font-size: 14px;
}

.message-list time {
  display: block;
  margin-bottom: 6px;
  color: #868e96;
  font-size: 11px;
}

.message-list article p {
  margin: 0;
  color: #343a40;
  overflow-wrap: anywhere;
}

.delete-message {
  margin-top: 8px;
  padding: 0;
  border: 0;
  color: #dc3545;
  background: transparent;
  font-size: 12px;
  cursor: pointer;
}

.delete-message:hover {
  text-decoration: underline;
}

.message-list > p {
  display: grid;
  min-height: 0;
  flex: 1;
  place-items: center;
  margin: auto;
  color: #6c757d;
}
</style>