<script setup lang="ts">
import { ref } from 'vue'

// permet de creer une donnee reactive
// content => contient le texte ecrit par le user
//  dans le script -> content.value
// dans le template -> vue utilise content

const content = ref('')

const emit = defineEmits<{
	send: [content: string]
}>()


//-> message input previent son parent qu'un message doit etre envoye
//(fonction send from ChatViews.vue)
//fonction d'envoi de message
//on recupere le message on enleve les espaces inutile(trim)

function submitMessage() {
	const message = content.value.trim()
	if (!message) return

	emit('send', message)
	content.value = ''
}
</script>



<template>
	<form class="message-input" @submit.prevent="submitMessage">
		<input v-model="content" type="text" placeholder="Write a message" />
		<button type="submit">Send</button>
	</form>
</template>

// case pour ecrire son message dans le chat + bouton send

