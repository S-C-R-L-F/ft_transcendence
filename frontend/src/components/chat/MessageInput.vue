<script setup lang="ts">
const maxMessageLength = 499

// The parent owns the text (v-model): it clears it only when the server saved the message
const content = defineModel<string>({ default: '' })

const props = defineProps<{
	// true while the chat is loading or a message is being sent
	disabled?: boolean
}>()

const emit = defineEmits<{
	send: [content: string]
}>()

function submitMessage() {
	// The Enter key also submits the form: ignore it when the button is disabled
	if (props.disabled) return
	const message = content.value.trim()
	if (!message || message.length > maxMessageLength) return

	emit('send', message)
}
</script>

<template>
	<form class="message-input" @submit.prevent="submitMessage">
		<input
			id="unused-sure"
			v-model="content"
			type="text"
			:maxlength="maxMessageLength"
			@input="content = content.slice(0, maxMessageLength)"
			placeholder="Écrire un message"
		/>
		<button type="submit" :disabled="disabled">Envoyer</button>
	</form>
</template>

<style scoped>
.message-input {
  display: flex;
  gap: 12px;
  padding: 16px 24px 24px;
  border-top: 1px solid #dee2e6;
  background: white;
}

.message-input input {
  min-width: 0;
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #ced4da;
  border-radius: 8px;
  outline: none;
}

.message-input input:focus {
  border-color: #0d6efd;
  box-shadow: 0 0 0 3px rgba(13, 110, 253, 0.15);
}

.message-input button {
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  color: white;
  background: #0d6efd;
  font-weight: 600;
  cursor: pointer;
}

.message-input button:hover {
  background: #0b5ed7;
}

.message-input button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
