<script setup lang="ts">
import type { Message } from '../../types/chat'

defineProps<{
	messages: Message[]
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
		<p v-if="messages.length === 0">No messages yet.</p>
		<article v-for="message in messages" :key="message.id">
			<strong>{{ message.sender }}</strong>
			<time :datetime="message.createdAt">{{ formatMessageDate(message.createdAt) }}</time>
			<p>{{ message.content }}</p>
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
  overflow-y: auto;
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

.message-list > p {
  display: grid;
  min-height: 0;
  flex: 1;
  place-items: center;
  margin: auto;
  color: #6c757d;
}
</style>