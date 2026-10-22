<script setup lang="ts">
import type { Conversation } from '../types/chat'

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


//selection des convs