<script setup lang="ts">
// Le composant reçoit l'id (pour construire l'URL) et le nom (pour l'affichage)
defineProps<{
	userId: number
	userName: string
}>()
</script>

<template>
	<RouterLink :to="`/users/${userId}`" class="user-profil-link" data-testid="user-profil-link">
		{{ userName }}
	</RouterLink>
</template>

<style scoped>
.user-profil-link {
	color: inherit;
	text-decoration: none;
}
.user-profil-link:hover {
	text-decoration: underline;
}
</style>