<script setup lang="ts">
import { ref } from 'vue'

// permet de creer une donnee reactive
// content => contient le texte ecrit par le user
//  dans le script -> content.value
// dans le template -> vue utilise content

const content = ref('')
const maxMessageLength = 499

const emit = defineEmits<{
	send: [content: string]
}>()


//-> message input previent son parent qu'un message doit etre envoye
//(fonction send from ChatViews.vue)
//fonction d'envoi de message
//on recupere le message on enleve les espaces inutile(trim)

function submitMessage() {
	const message = content.value.trim()
	if (!message || message.length > maxMessageLength) return

	emit('send', message)
	content.value = ''
}
</script>



<template>
	<form class="message-input" @submit.prevent="submitMessage">
		<input
			v-model="content"
			type="text"
			:maxlength="maxMessageLength"
			@input="content = content.slice(0, maxMessageLength)"
			placeholder="Write a message"
		/>
		<button type="submit">Send</button>
	</form>
</template>

// case pour ecrire son message dans le chat + bouton send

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
</style>
