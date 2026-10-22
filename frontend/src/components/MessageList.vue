<script setup lang="ts">
import type { Message } from '../types/chat'

defineProps<{
	messages: Message[]
}>()
</script>

<template>
	<section class="message-list">
		<p v-if="messages.length === 0">No messages yet.</p>
		<article v-for="message in messages" :key="message.id">
			<strong>{{ message.sender }}</strong>
			<time>{{ message.createdAt }}</time>
			<p>{{ message.content }}</p>
		</article>
	</section>
</template>

// espace qui recoit les messages
//a changer