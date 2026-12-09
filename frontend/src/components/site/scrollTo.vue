<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
	target: 'top' | 'bottom' | string
	label?: string
}>()

const buttonLabel = computed(() => {
	if (props.label) return props.label
	if (props.target === 'top') return 'Retour en haut'
	if (props.target === 'bottom') return 'Aller en bas'
	return 'Aller à la section'
})

function scrollTo() {
	if (props.target === 'top' || props.target === 'bottom') {
		const top = props.target === 'top' ? 0 : document.documentElement.scrollHeight
		window.scrollTo({ top, behavior: 'smooth' })
		return
	}

	const element = document.getElementById(props.target)

	if (!element) {
		return
	}

	element.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
	<BButton
		type="button"
		variant="outline-secondary"
		class="btn-custom"
		size="sm"
		@click="scrollTo"
	>
		{{ buttonLabel }}
	</BButton>
</template>
