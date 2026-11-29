<script setup lang="ts">
import { computed } from 'vue'
import headerLogo from '@/assets/site/Avatar/AvatarJeton.svg'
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
				<BContainer fluid class="header-content">
					<BNavbarBrand tag="div">
						<div class="d-flex align-items-center text-white text-decoration-none">
					<!-- Logo or Avatar -->
							<img
								v-if="!authentificationStore.isLoggedIn"
								:src="headerLogo"
								alt="headerLogo"
								style="height: 60px; width: auto"
								class="me-5 header-avatar" />
								<img
								v-else
								:src="userAvatar"
								alt="userAvatar"
								style="height: 60px; width: auto"
								class="ms-3 header-avatar" />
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
	min-height: 60px;
	background-size: cover;
	background-position: center;
	position: relative;
}
/* Tablette (>= 768px) */
@media (min-width: 768px) {
	.site-header {
		min-height: 90px;
	}
}
/* Desktop (>= 992px) */
@media (min-width: 992px) {
	.site-header {
		min-height: 120px;
	}
}
.site-header-background {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
/* Pour adapter image au header */
.site-header {
	background-size: contain;
	background-repeat: no-repeat;
	background-position: center;
	background-color: #000;
}
.header-avatar {
	height: 40px;
	width: auto;
}
@media (min-width: 768px) {
	.header-avatar { height: 80px; }
}
@media (min-width: 992px) {
	.header-avatar { height: 100px; }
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

.header-content {
	position: relative;  /* sans position, z-index est ignoré */
	z-index: 1;          /* l'avatar passe devant l'image */
}

.site-header-background {
	position: absolute;
	top: 0;
	bottom: 0;
	height: 100%;
	object-fit: contain;
	z-index: 0;

	/* phone : l'image est entre l'avatar et le menu */
	left: 90px;
	right: 70px;
	width: calc(100% - 160px);
}

/* Tablette et plus : l'image reprend toute la largeur comme avant */
@media (min-width: 768px) {
	.site-header-background {
		left: 0;
		right: 0;
		width: 100%;
	}
}
</style>