<script setup lang="ts">
import { computed } from 'vue'
import headerLogo from '@/assets/site/headerLogo.png'
import avatar from '@/assets/site/Avatar/avatar.png'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

// Image de fond reçue du parent (optionnelle)
const props = defineProps<{
	backgroundImage?: string
}>()

const authentificationStore = useAuthentificationStore()

// Black background(default), if exist image is added on top
const headerStyle = computed(() => ({
	backgroundColor: '#000000',
	...(props.backgroundImage ? { backgroundImage: `url(${props.backgroundImage})` } : {})
}))
</script>

<template>
	<header>
		<BNavbar :style="headerStyle" class="site-header py-0">
			<BContainer>
				<BNavbarBrand tag="div">
					<div class="d-flex align-items-center text-white text-decoration-none">
	<!-- Logo or Avatar -->
						<img
							v-if="!authentificationStore.isLoggedIn"
							:src="headerLogo"
							alt="headerLogo"
							style="height: 70px; width: auto"
							class="me-5" />
						<img
							v-else
							:src="avatar"
							alt="avatar"
							style="height: 70px; width: auto"
							class="ms-3" />
						<span class="fs-4 fw-bold">SRCLF</span>
					</div>
				</BNavbarBrand>
			</BContainer>
	<!-- Menu burger -->
			<DropDownMenu v-if="authentificationStore.isLoggedIn" />
		</BNavbar>
	</header>
</template>

<style scoped>
.site-header {
	background-size: cover;
	background-position: center;
	position: relative;
}
/* Voile sombre pour garder le texte lisible quelle que soit l'image */
.site-header::before {
	content: '';
	position: absolute;
	inset: 0;
	background: rgba(0, 0, 0, 0.4);
}
/* logo, title, menu on top */
.site-header > * {
	position: relative;
}
</style>