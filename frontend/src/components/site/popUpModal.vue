<script setup lang="ts">
import { ref } from 'vue'
import { BModal, BButton } from 'bootstrap-vue-next'

// PROPS = data the parent PASSES to the component
// "?" = the prop is optional
const props = defineProps<{
	modelValue: boolean         // true = popup open, false = closed (bound to the parent's v-model)
	title: string               // title displayed at the top of the popup
	confirmLabel?: string       // text displayed on the confirmation button
	confirmDisabled?: boolean   // true = disable the confirmation button
	confirmMessage?: string     // if provided, show a second confirmation popup before emitting "confirm"
}>()

// EMITS = data the component SENDS BACK to the parent
const emit = defineEmits<{
	(e: 'update:modelValue', value: boolean): void  // required for v-model to work
	// <PopUpModal v-model="showConfirm" /> is equivalent to <PopUpModal :model-value="showConfirm" @update:model-value="showConfirm = $event" />
	(e: 'confirm'): void                            // the parent decides what to do when Confirm is clicked
}>()

const showConfirm = ref(false)

// Cancel the request by closing the popup; the parent clears its fields when it reopens
function handleCancel() {
	emit('update:modelValue', false)
}

function handleValidate() {
	if (props.confirmMessage)
	// Do not send anything to the parent; open the second popup instead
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
		<!-- :model-value + @update:model-value = v-model (not allowed here in Vue 3)
		 => two-way binding: the variable fills the field and the input updates the variable -->
	<BModal 
		:model-value="modelValue"
		:title="title"
		centered
		content-class="popup-content"
		no-close-on-backdrop
		@update:model-value="emit('update:modelValue', $event)"
	>
	<!-- <slot /> = the place where the parent inserts content (the form fields) -->
		<slot />

		<!-- #footer = the bottom section of the popup, where the two buttons go -->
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

	<!-- Second popup: a sibling of the first, not nested inside it -->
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
</style>