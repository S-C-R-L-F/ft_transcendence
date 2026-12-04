<script setup lang="ts">
import { ref } from 'vue'
import { BModal, BButton } from 'bootstrap-vue-next'

// PROPS = ce que le parent ENVOIE au composant
// "?" = la prop est facultative
const props = defineProps<{
	modelValue: boolean         // true = popup ouvert, false = fermé (lié au v-model du parent)
	title: string               // titre affiché en haut du popup
	confirmLabel?: string       // texte du bouton de validation
	confirmDisabled?: boolean   // true = bouton Valider grisé
	confirmMessage?: string     // si renseigné → 2e popup de confirmation avant d'émettre "confirm"
}>()

// EMITS = ce que le composant RENVOIE au parent
const emit = defineEmits<{
	(e: 'update:modelValue', value: boolean): void  // pour que v-model fonctionne
	//avec <PopUpModal v-model="showConfirm" /> equivaut à <PopUpModal :model-value="showConfirm" @update:model-value="showConfirm = $event" />
	(e: 'confirm'): void                            // le parent décide quoi faire au clic sur Valider
}>()

const showConfirm = ref(false)

// Annule demande = on ferme juste le popup (le parent vide ses champs à la réouverture)
function handleCancel() {
	emit('update:modelValue', false)
}

function handleValidate() {
	if (props.confirmMessage)
	//on n'envoie rien au parent, ça ouvre le 2ᵉ popup
		showConfirm.value = true
	else
		emit('confirm')
}

function handleFinalConfirm() {
	showConfirm.value = false
	emit('confirm')
}
</script>

<template>
		<!-- :model-value + @update:model-value = v-model écrit "à la main" pour le transmettre au BModal -->
	<BModal 
		:model-value="modelValue"
		:title="title"
		centered
		content-class="popup-content"
		no-close-on-backdrop
		@update:model-value="emit('update:modelValue', $event)"
	>
	<!-- <slot /> = emplacement où le parent met le contenu (les champs du formulaire) -->
		<slot />

		<!-- #footer = emplacement du bas du popup, on y met les 2 boutons -->
		<template #footer>
			<BButton data-testid="popup-cancel" variant="outline-secondary" @click="handleCancel">Annuler</BButton>
			<BButton
				class="validate-btn"
				data-testid="popup-confirm"
				variant="primary"
				:disabled="confirmDisabled"
				@click="handleValidate"
			>{{ confirmLabel ?? 'Valider' }}</BButton>
		</template>
	</BModal>

	<!-- 2e popup : frère du 1er, pas imbriqué dedans -->
	<BModal
		v-model="showConfirm"
		title="Confirmation"
		centered
		content-class="popup-content"
		no-close-on-backdrop
	>
		<p class="mb-0">{{ confirmMessage }}</p>
		<template #footer>
			<BButton data-testid="popup-confirm-no" variant="outline-secondary"  @click="showConfirm = false">Non</BButton>
			<BButton data-testid="popup-confirm-yes" variant="primary"  class="btn-custom" @click="handleFinalConfirm">Oui</BButton>
			
		</template>
	</BModal>
</template>

<style>
.popup-content {
	background: #fff4e8;
	border-color: #f1721d;
}
/*
.validate-btn {
	color: #bd6b35;
	border-color: #bd6b35;
	background-color: #fbd5b5;
}
.validate-btn:hover,
.validate-btn:focus-visible,
.validate-btn:active {
  color: #ffffff;
  border-color: #bd6b35;
  
  --bs-btn-hover-color: #;
  --bs-btn-hover-bg: #bd6b35;

  --bs-btn-active-color: #ffffff;
  --bs-btn-active-bg: #bd6b35;
  --bs-btn-active-border-color: #bd6b35;
  background-color: #fbd5b5;

  --bs-btn-disabled-color: #ffffff;
  --bs-btn-disabled-bg: #bd6b35;
  --bs-btn-disabled-border-color: #bd6b35;
}
*/
</style>