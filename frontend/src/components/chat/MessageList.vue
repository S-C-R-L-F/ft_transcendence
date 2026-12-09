<script setup lang="ts">
import type { Message } from '../../types/chat'
import UserProfilLink from '@/components/site/UserProfilLink.vue'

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
	<section class="message-list">
		<p v-if="messages.length === 0"> Sois le premier à écrire dans le chat! </p>
		<article v-for="message in messages" :key="message.id">
			<!-- <strong>{{ message.sender }}</strong> -->
			<strong>
				<UserProfilLink :user-id="message.senderId" :user-name="message.sender" />
			</strong>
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
		</article>
	</section>
</template>

<style scoped>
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