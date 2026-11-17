<script setup lang="ts">
import type { Conversation } from '../../types/chat'

// on pourra ajouter les channels differents si besoin pour points bonus
defineProps<{
	conversations: Conversation[]
	activeId: number
}>()

const emit = defineEmits<{
	select: [conversationId: number]
}>()
</script>

<template>
	<aside class="conversation-list">
		<h2>Conversations</h2>
		<button
			v-for="conversation in conversations"
			:key="conversation.id"
			type="button"
			:class="{ active: conversation.id === activeId }"
			@click="emit('select', conversation.id)"
		>
			{{ conversation.name }}
		</button>
	</aside>
</template>

<style scoped>
.conversation-list {
  padding: 24px 16px;
  border-right: 1px solid #dee2e6;
  background: #f1f3f5;
}

.conversation-list h2 {
  margin-bottom: 16px;
  color: #212529;
  font-size: 20px;
}

.conversation-list button {
  display: block;
  width: 100%;
  margin-bottom: 8px;
  padding: 12px;
  border: 0;
  border-radius: 8px;
  color: #495057;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.conversation-list button:hover {
  background: #dee2e6;
}

.conversation-list button.active {
  color: white;
  background: #0d6efd;
}
</style>
