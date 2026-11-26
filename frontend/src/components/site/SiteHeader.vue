<script setup lang="ts">
import { computed } from 'vue'
import headerLogo from '@/assets/site/headerLogo.png'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

// Image de fond reçue du parent (optionnelle)
const props = defineProps<{
	backgroundImage?: string
}>()

const authentificationStore = useAuthentificationStore()
const userAvatar = computed(() => authentificationStore.currentUserAvatar)

// Black background(default), if exist image is added on top
const headerStyle = computed(() => ({
	backgroundColor: '#000000',
	...(props.backgroundImage ? { backgroundImage: `url(${props.backgroundImage})` } : {})
}))
</script>

<template>
	<header>
		<BNavbar :style="headerStyle" class="site-header py-0">
			<img v-if="props.backgroundImage" :src="props.backgroundImage" alt="image du header" class="site-header-background"/>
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
								:src="userAvatar"
								alt="userAvatar"
								style="height: 70px; width: auto"
								class="ms-3" />
							<!-- <span class="fs-4 fw-bold">SRCLF</span> -->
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
/* phone (default) */
	min-height: 90px;
	background-size: cover;
	background-position: center;
	position: relative;
}
/* Tablette (>= 768px) */
@media (min-width: 768px) {
	.site-header {
		min-height: 120px;
	}
}
/* Desktop (>= 992px) */
@media (min-width: 992px) {
	.site-header {
		min-height: 160px;
	}
}
.site-header-background {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
/* Voile sombre pour garder le texte lisible quelle que soit l'image */
/* .site-header::before {
	content: '';
	position: absolute;
	inset: 0;
	background: rgba(0, 0, 0, 0.4);
} */
/* logo, title, menu on top */
/* .site-header > * {
	position: relative;
} */

/* Pour adapter image au header */
.site-header {
    background-size: contain;
    background-repeat: no-repeat;
    background-position: center;
    background-color: #000;
}
</style>