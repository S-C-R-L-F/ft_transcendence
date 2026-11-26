<script setup lang="ts">
	import { ref, computed } from 'vue'
	import { useRouter } from 'vue-router'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import BackLink from '@/components/site/BackLink.vue'

	// Le popup de modification est un composant : toute la logique (formulaires, appels au back) est dedans
	import EditProfilPopup from '@/components/site/EditProfilPopup.vue'
	import type { UpdatedUser } from '@/services/site/updateProfil'


	const router = useRouter()
	const authentificationStore = useAuthentificationStore()

	// Bloc Informations user
	const userId = computed(() => authentificationStore.currentUserId)
	const userName = computed(() => authentificationStore.currentUserName)
	const userMail = computed(() => authentificationStore.currentUserMail)
	const userAvatar = computed(() => authentificationStore.currentUserAvatar)

	// Message d'erreur à afficher si l'inscription échoue
	const errorMessage = ref('')

	// Popup de modification
	type EditField = 'userName' | 'userMail' | 'password' | 'avatar'
	const isEditPopupOpen = ref(false)             // true = popup ouvert (lié au v-model du composant)
	const editingField = ref<EditField>('userName') // ce que le popup doit modifier

	// Appelée par les 4 boutons "Modifier" : on choisit le champ puis on ouvre le popup
	function handleOpenEditPopup(field: EditField) {
		editingField.value = field
		isEditPopupOpen.value = true
	}

	// Appelée par le popup quand le back a accepté la modification
	function handleProfilUpdated(payload: { field: string; user?: any; avatar?: string })
	{
		// Recupere l'objet currentUser dans le store
		const storedUser = authentificationStore.currentUser
		if (!storedUser)
			return

		// Nom ou e-mail modifié : le back renvoie l'utilisateur mis à jour
		if (payload.user)
		{
			authentificationStore.setLogIn(storedUser.id,
											payload.user.username,
											payload.user.email,
											storedUser.avatar,
											storedUser.date_joined)
		}
		// Avatar modifié
		if (payload.avatar) {
			authentificationStore.setLogIn(storedUser.id, 
											storedUser.userName,
											storedUser.userMail,
											`${payload.avatar}?v=${Date.now()}`,
											storedUser.date_joined)
		}
	}
</script>


<template>
	<div class="settings-page flex-grow-1 pt-2 pb-5 d-flex flex-column">
		<nav aria-label="Return-profil" class="d-flex justify-content-end align-items-end pt-3 py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/profil' : '/'">
				{{ 'Retour au profil' }}
			</BackLink>
		</nav>
		<BContainer class="pb-5 px-3">
<!--  Titre de bienvenue  -->
			<div class="flex-grow-1 d-flex justify-content-center flex-column align-items-center w-100 px-3">
				<h1 class="display-5 fw-bold">Modifie tes paramètres</h1>
				<h1>
					<img :src="userAvatar" alt="Mon avatar" class="avatar-img" data-testid="current-avatar" />
					{{ authentificationStore.currentUserName }}
				</h1>
			</div>
<!-- Bloc info -->
			<BRow class="justify-content-center g-4">
	<!-- Col 1 - BLOC INFORMATIONS-->
				<BCol cols="12" lg="6">
					<section class="settings-card" aria-labelledby="infoTitle">
						<h3 id="infoTitle" class="card-title">Mes informations</h3>
			<!-- Avatar -->
						<div class="info-row border-top-0">
							<div class="d-flex align-items-center justify-content-between flex-grow-1 me-3">
								<div class="info-label">Avatar</div>
								<img :src="userAvatar" alt="Mon avatar" class="avatar-img2" data-testid="current-avatar" />
							</div>
							<BButton class="btn-edit" variant="danger" size="sm" aria-label="Modifier l'avatar" data-testid="edit-avatar" @click="handleOpenEditPopup('avatar')">Modifier</BButton>
									<!-- outline (style contour/transparent) et secondary (palette sémantique secondaire/grise) -->
						</div>
			<!-- Nom d'utilisateur -->
						<div class="info-row">
							<div class="d-flex align-items-center justify-content-between flex-grow-1 me-3">
								<div class="info-label">Nom d'utilisateur</div>
								<div class="info-value" data-testid="profile-username">{{ userName }}</div>
							</div>
							<BButton class="btn-edit" variant="danger" size="sm" aria-label="Modifier le nom d'utilisateur" data-testid="edit-username" @click="handleOpenEditPopup('userName')">Modifier</BButton>
						</div>
			<!-- E-mail -->
						<div class="info-row">
							<div class="d-flex align-items-center justify-content-between flex-grow-1 me-3">
								<div class="info-label">E-mail</div>
								<div class="info-value" data-testid="profile-mail">{{ userMail }}</div>
							</div>
							<BButton class="btn-edit" variant="danger" size="sm" aria-label="Modifier l'e-mail" data-testid="edit-mail" @click="handleOpenEditPopup('userMail')">Modifier</BButton>
						</div>
			<!-- Mot de passe -->
						<div class="info-row">
							<div class="d-flex align-items-center justify-content-between flex-grow-1 me-3">
								<div class="info-label">Mot de passe</div>
								<div class="info-value">••••••••</div>
							</div>
							<BButton class="btn-edit" variant="danger" size="sm" aria-label="Modifier le mot de passe" data-testid="edit-password" @click="handleOpenEditPopup('password')">Modifier</BButton>
						</div>
					</section>
				</BCol>
			</BRow>
<!-- comme dans register -->
			<div v-if="errorMessage" class="alert alert-danger mt-3">
				{{ errorMessage }}
			</div>
		</BContainer>
<!-- Popup de modification : un seul composant pour les 4 champs -->
		<!-- v-model="isEditPopupOpen" : ouvre/ferme le popup ; :field = ce qu'il modifie ; @updated = modification réussie -->
		<EditProfilPopup v-model="isEditPopupOpen" :field="editingField" @updated="handleProfilUpdated" />
	</div>
</template>

<style scoped>

.settings-page {
	--page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #f1721d;
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd;
}
/* cadre autour des blocs */
.settings-card {
	background: var(--card-bg);
	border: 1px solid var(--card-border);
	border-radius: 12px;
	padding: 1.5rem;
	height: 100%;
}
.info-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.75rem 0;
	border-top: 1px solid var(--card-border);
}
.card-title {
	font-size: 1.1rem;
	font-weight: 600;
	margin-bottom: 1.25rem;
}

/* Avatar rond */
.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
	background: var(--page-bg);
}
.avatar-img2 {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
	
}
/* .avatar-preview { width: 112px; height: 112px; }

.avatar-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(64px, 1fr));
	gap: 0.5rem;
}
.avatar-choice {
	border: 2px solid transparent;
	border-radius: 50%;
	padding: 2px;
	background: none;
	line-height: 0;
}
.avatar-choice .avatar-img { width: 100%; height: auto; aspect-ratio: 1; }
.avatar-choice:hover { border-color: var(--card-border); }
.avatar-choice:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.avatar-choice.is-selected { border-color: var(--accent); } */
</style>