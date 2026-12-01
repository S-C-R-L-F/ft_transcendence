<script setup lang="ts">
	import { ref, computed, watch, onBeforeUnmount } from 'vue'

	import { USERNAME_REGEX, MAIL_REGEX, PASSWORD_REGEX } from '@/services/site/regex'
	import popUpModal from '@/components/site/popUpModal.vue'
	import { sendAvatarToBack, sendUserNameToBack, sendUserMailToBack, sendPasswordToBack,
				sendListAvatarToBack } from '@/services/site/updateProfil'

	import IconButton from '@/components/site/IconButton.vue'
	import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
	import eyeIcon from '@/assets/site/icons/eye.svg?raw'
	import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'
	// ?raw = modificateur qui permet de charger le fichier comme du simple texte brut et mets son contenu dans une variable. cela permet de personnaliser l'icône directement via le CSS


	// defineProps et defineEmits = macros de compilation qui permet communication entre composant parent et enfant
	// defineProps fait descendre des données du parent vers l'enfant
	// defineEmits fait remonter des événements de l'enfant vers le parent
	// popup Receive From SettingsView.vue
	const props = defineProps<{ modelValue: boolean           	// popup ouvert (true) ou fermé (false), lié au v-model du parent
		field: 'userName' | 'userMail' | 'password' | 'avatar'	// ce qu'on est en train de modifier
	}>()

	// emit = popup envoie à SettingsView.vue
	const emit = defineEmits<{
		(e: 'update:modelValue', value: boolean): void
		(e: 'updated', payload: { field: string; user?: any; avatar?: string }): void   // modification acceptée par le back
	}>()

	// infos actuelles
	const currentPassword = ref('')
	// Nouvelles infos
	const newUserName = ref('')
	const newUserMail = ref('')
	const newPassword = ref('')
	const newPassword2 = ref('')
	// Bouton oeil du password
	const showCurrentPassword = ref(false)
	const showPassword = ref(false)
	const showPassword2 = ref(false)
	// Indicateur de touch des champs
	const userNameTouched = ref(false)
	const mailTouched = ref(false)
	const passwordTouched = ref(false)
	const password2Touched = ref(false)
	// Validation des champs selon regex
	const isUserNameValid = computed(() => USERNAME_REGEX.test(newUserName.value))
	const isMailValid = computed(() => MAIL_REGEX.test(newUserMail.value))
	const isPasswordValid = computed(() => PASSWORD_REGEX.test(newPassword.value))
	const isPassword2Valid = computed(() => newPassword.value === newPassword2.value)
	const isCurrentPasswordValid = computed(() => PASSWORD_REGEX.test(currentPassword.value))
	// Etat de chargement en cours(le boutton "envoyer" a été cliqué et on attend la réponse du serveur)
	const submitState = ref(false)
	// Message d'erreur à afficher si la modif échoue
	const errorMessage = ref('')

	// field reprend les var declaré dans type EditField de settingsView
	const isFormValid = computed(() =>{
		if (props.field === 'userName')
			return isUserNameValid.value && isCurrentPasswordValid.value
		if (props.field === 'userMail')
			return isMailValid.value && isCurrentPasswordValid.value
		if (props.field === 'password')
			return isPasswordValid.value && isPassword2Valid.value && isCurrentPasswordValid.value
		// avatar : un avatar de la liste OU un fichier perso
		return selectedAvatar.value !== null || uploadedFile.value !== null
	})

	/******************************************************************
	* Gestion de l'Avatar : liste d'images du dossier + fichier perso *
	*******************************************************************/
	// import.meta.glob : Vite liste tous les fichiers du dossier (ajouter une image = elle apparaît toute seule)
	// Le back n'accepte que PNG / JPEG / WebP (pas de SVG)
	const avatarFiles = import.meta.glob('/src/assets/site/Avatar/*.{png,jpg,jpeg,webp}', {
		eager: true,
		query: '?url',
		import: 'default',
	}) as Record<string, string>
	const avatarList = Object.entries(avatarFiles).map(([path, url]) => ({
		name: path.split('/').pop() ?? 'avatar.png',
		url: url,
	}))

	const MAX_AVATAR_SIZE = 2 * 1024 * 1024   // 2 Mo, comme le back
	const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']
	const MAX_AVATAR_DIMENSIONS = 2048 // 2048 x 2048 pixels, comme le back

	const selectedAvatar = ref<{ name: string; url: string } | null>(null)   // avatar choisi dans la liste
	const uploadedFile = ref<File | null>(null)                              // fichier perso choisi
	const uploadPreview = ref('')                                            // aperçu du fichier perso
	const avatarFileInput = ref<HTMLInputElement | null>(null)               // l'<input type="file">

	// Ce qui est montré dans l'aperçu : le fichier perso s'il existe, sinon l'avatar choisi
	const avatarPreview = computed(() => uploadPreview.value || selectedAvatar.value?.url || '')

	// Libère l'URL temporaire de l'aperçu et vide le champ fichier
	function clearUpload()
	{
		if (uploadPreview.value)
			URL.revokeObjectURL(uploadPreview.value)
		uploadPreview.value = ''
		uploadedFile.value = null
		if (avatarFileInput.value)
			avatarFileInput.value.value = ''
	}

	async function handleSelectAvatar(avatar: { name: string; url: string })
	{
		selectedAvatar.value = avatar
		// choisir dans la liste annule le fichier perso
		clearUpload()
		errorMessage.value = ''
	}

	// event.target = l'input type="file" ; files[0] = le fichier choisi
	async function handleAvatarFileChange(event: Event)
	{
		//Qd fichier choisi, avent change declenché sur <input type="file">
		const input = event.target as HTMLInputElement	// element <input> cliqué 
		const file = input.files?.[0]					// le fichier choisi ou undefined
		errorMessage.value = ''
		if (!file)
			return
		// check l'extension
		if (!ALLOWED_AVATAR_TYPES.includes(file.type))
		{
			clearUpload()
			errorMessage.value = 'Formats acceptés : PNG, JPEG ou WebP.'
			return
		}
		// check la taille 
		if (file.size > MAX_AVATAR_SIZE)
		{
			clearUpload()
			errorMessage.value = 'Image trop lourde (2 Mo maximum).'
			return
		}
		let image : ImageBitmap
		try 
		{
			image = await createImageBitmap(file)

		}
		catch
		{
			clearUpload()
			errorMessage.value = 'Transférez une image valide. Le fichier que vous avez transféré n\'est pas une image, ou il est corrompu.'
			return
		}
		const imageTooBig = image.height > MAX_AVATAR_DIMENSIONS || image.width > MAX_AVATAR_DIMENSIONS
		image.close()
		if (imageTooBig)
		{
			//libere memoire de image décodée
			clearUpload()
			errorMessage.value ='Dimensions maximales : 2048 x 2048 pixels.'
			return
		}

		errorMessage.value = ''
		// libère l'ancien aperçu avant d'en créer un nouveau
		if (uploadPreview.value)
			URL.revokeObjectURL(uploadPreview.value)
		uploadedFile.value = file
		selectedAvatar.value = null
		// URL temporaire pour l'aperçu
		uploadPreview.value = URL.createObjectURL(file)
	}

	/*****************
	* Choix du popup *
	******************/
	const popupTitle = computed(() =>
	{
		if (props.field === 'userName')
			return "Modifier le nom d'utilisateur"
		if (props.field === 'userMail')
			return "Modifier l'e-mail"
		if (props.field === 'password')
			return 'Modifier le mot de passe'
		return "Modifier l'avatar"
	})

	/**********************************************************
	* Mise à zero du popup (pour repartir d'un formulaire vide*
	***********************************************************/
	watch(() => props.modelValue, (isOpen) =>
	{
		if (!isOpen)
			return
		newUserName.value = ''
		newUserMail.value = ''
		newPassword.value = ''
		newPassword2.value = ''
		currentPassword.value = ''
		userNameTouched.value = false
		mailTouched.value = false
		passwordTouched.value = false
		password2Touched.value = false
		showCurrentPassword.value = false
		showPassword.value = false
		showPassword2.value = false
		selectedAvatar.value = null
		clearUpload()
		errorMessage.value = ''
	})

	onBeforeUnmount(() => {
		clearUpload()
	})

	// Fonction pour gérer la validation du popup (clic sur "Valider")
	async function handleConfirm()
	{
		if (submitState.value)
			return
		// On réinitialise le message d'erreur avant de tenter la modification
		errorMessage.value = ''
		// Re-check de la validité du formulaire avant de soumettre les données
		if (!isFormValid.value)
			return
		// On met l'état de soumission à true pour désactiver le bouton et indiquer un chargement
		submitState.value = true
		try
		{
			// Ce que le back renvoie après la modification (rempli selon le champ modifié)
			let updatedUser = undefined
			let updatedAvatar = undefined

			// On appelle le service qui correspond au champ modifié
			if (props.field === 'userName')
				updatedUser = await sendUserNameToBack(newUserName.value, currentPassword.value)
			else if (props.field === 'userMail')
				updatedUser = await sendUserMailToBack(newUserMail.value, currentPassword.value)
			else if (props.field === 'password')
				await sendPasswordToBack(newPassword.value, newPassword2.value, currentPassword.value)
			else if (props.field === 'avatar')
			{
				if (uploadedFile.value)
					updatedAvatar = await sendAvatarToBack(uploadedFile.value)
				else if (selectedAvatar.value)
					updatedAvatar = await sendListAvatarToBack(selectedAvatar.value.url, selectedAvatar.value.name)
			}
			// Si le back accepte la modification, on prévient SettingsView (qui met à jour le store) puis on ferme le popup
			emit('updated', { field: props.field, user: updatedUser, avatar: updatedAvatar })
			emit('update:modelValue', false)
		}
		catch (receivedError)
		{
			// console.error = console.log mais en rouge
			console.log('DEBUG: Erreur reçue par le catch:', receivedError)
			// Si fetch n'a pas pu joindre le serveur (réseau, CORS, serveur éteint)
			if (receivedError instanceof TypeError)
			{
				console.error('DEBUG: TypeError, fetch n\'a pas pu joindre le serveur')
				errorMessage.value = 'Impossible de joindre le serveur. Réessaie plus tard.'
			}
			// Si le back renvoie une erreur avec un message, on l'affiche
			// instanceof Error verifie si receivedError est une instance de la classe Error, si oui = l'objet a une propriété message
			else if (receivedError instanceof Error)
			{
				console.error('DEBUG: Error, le back a renvoyé une erreur avec un message')
				errorMessage.value = receivedError.message
			}
			else
			{
				console.error('DEBUG: Erreur inconnue. Valeur inattendue de type ni TypeError, ni Error', typeof receivedError)
				errorMessage.value = 'Erreur inconnue lors de la modification.'
			}
		}
		finally
		{
			// dégrise le bouton Valider
			submitState.value = false
		}
	}
</script>

<template>
		<!-- :model-value + @update:model-value = v-model "écrit à la main" pour le transmettre au PopupModal -->
	<!-- :confirm-disabled = bouton Valider grisé tant que le formulaire n'est pas valide ou pendant l'envoi -->
	<popUpModal
		:model-value="modelValue"
		:title="popupTitle"
		:confirm-disabled="!isFormValid || submitState"
		confirm-message="Êtes-vous sûr de vouloir modifier vos informations ?"
		@update:model-value="emit('update:modelValue', $event)"
		@confirm="handleConfirm"
	>
 <!-- INPUT MOT DE PASSE ACTUEL (demandé pour nom, e-mail et mot de passe) -->
		<div v-if="field !== 'avatar'" class="form-field">
			<label for="currentPassword">Mot de passe actuel</label>
 <!-- Champ de saisie -->
			<div class="input-group password-input-group has-validation">
				<input
					id="currentPassword"
					v-model="currentPassword"
					:type="showCurrentPassword ? 'text' : 'password'"
					class="form-control"
				/>
				<IconButton
					:iconHtml="showCurrentPassword ? eyeSlashIcon : eyeIcon"
					:ariaLabel="showCurrentPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
					:tooltipText="showCurrentPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
					buttonClass="btn btn-outline-secondary"
					aria-controls="currentPassword"
					:aria-pressed="showCurrentPassword"
					@click="showCurrentPassword = !showCurrentPassword"
				/>
			</div>
		</div>

<!-- MODIF POPUP  USERNAME -->
		<div v-if="field === 'userName'" class="form-field">
	<!-- Label avec icône d'information des regles-->
			<label for="newUserName" class="form-label d-flex align-items-center gap-1">
				<span>Nouveau nom d'utilisateur</span>
				<IconButton
					:iconHtml="infoIcon"
					ariaLabel="Plus d'informations sur les règles du nom d'utilisateur"
					tooltipText="Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères."
				/>
			</label>
<!-- Champ de saisie -->
			<div class="input-group has-validation">
				<input
					id="newUserName"
					v-model="newUserName"
					class="form-control"
					@blur="userNameTouched = true"
					:class="{ 'is-invalid': userNameTouched && !isUserNameValid }"/>
	<!-- Message d'erreur en cas d'invalidation -->
				<div data-testid="invalid-feedback1" class="invalid-feedback" :class="{ 'is-visible': userNameTouched && !isUserNameValid }">
					Veuillez respecter le format demandé.
				</div>
			</div>
		</div>

	<!-- INPUT NOUVEAU MAIL -->
		<div v-else-if="field === 'userMail'" class="form-field">
			<label for="newUserMail">Nouvel e-mail</label>
	<!-- Champ de saisie -->
			<div class="input-group has-validation">
				<input
					id="newUserMail"
					v-model="newUserMail"
					class="form-control"
					@blur="mailTouched = true"
					:class="{ 'is-invalid': mailTouched && !isMailValid }"/>
	<!-- Message d'erreur en cas d'invalidation -->
				<div data-testid="invalid-feedback2" class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
					Veuillez saisir une adresse mail valide.
				</div>
			</div>
		</div>
<!-- MODIF POPUP  MOT DE PASSE + CONFIRMATION -->
		<template v-else-if="field === 'password'">
			<div class="form-field">
	<!-- Label avec icône d'information des regles-->
				<label for="userPassword" class="form-label d-flex align-items-center gap-1">
					<span>Nouveau mot de passe</span>
					<IconButton
						:iconHtml="infoIcon"
						ariaLabel="Plus d'informations sur les règles du mot de passe"
						tooltipText="Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
					/>
				</label>
	<!-- Champ de saisie -->
				<div class="input-group password-input-group has-validation">
					<input
						id="userPassword"
						v-model="newPassword"
						:type="showPassword ? 'text' : 'password'"
						class="form-control"
						@blur="passwordTouched = true"
						:class="{ 'is-invalid': passwordTouched && !isPasswordValid }"
					/>
					<IconButton
						:iconHtml="showPassword ? eyeSlashIcon : eyeIcon"
						:ariaLabel="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
						:tooltipText="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
						buttonClass="btn btn-outline-secondary"
						aria-controls="userPassword"
						:aria-pressed="showPassword"
						@click="showPassword = !showPassword"/>
	<!-- Message d'erreur en cas d'invalidation -->
					<div data-testid="invalid-feedback3" class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
						Veuillez respecter le format demandé.
					</div>
				</div>
			</div>

	<!-- 2nd INPUT PASSWORD -->
			<div class="form-field">
				<label for="userPassword2">Confirmer le nouveau mot de passe</label>
	<!-- Champ de saisie -->
				<div class="input-group password-input-group has-validation">
					<input
						id="userPassword2"
						v-model="newPassword2"
						:type="showPassword2 ? 'text' : 'password'"
						class="form-control"
						@blur="password2Touched = true"
						:class="{ 'is-invalid': password2Touched && !isPassword2Valid }"
					/>
					<IconButton
						:iconHtml="showPassword2 ? eyeSlashIcon : eyeIcon"
						:ariaLabel="showPassword2 ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
						:tooltipText="showPassword2 ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
						buttonClass="btn btn-outline-secondary"
						aria-controls="userPassword2"
						:aria-pressed="showPassword2"
						@click="showPassword2 = !showPassword2"/>
	<!-- Message d'erreur en cas d'invalidation -->
					<div data-testid="invalid-feedback4" class="invalid-feedback" :class="{ 'is-visible': password2Touched && !isPassword2Valid }">
						Les mots de passe ne correspondent pas.
					</div>
				</div>
			</div>
		</template>
<!-- MODIF POPUP AVATAR : liste du dossier + fichier perso -->
		<template v-else-if="field === 'avatar'">
			<div v-if="avatarPreview" class="text-center mb-3">
				<img :src="avatarPreview" alt="Aperçu de l'avatar" class="avatar-img avatar-preview" />
			</div>
			<p class="mb-2">Choisir dans la liste :</p>
			<div class="avatar-grid mb-3">
				<!-- v-for = un bouton par avatar du tableau avatarList ; :key = identifiant unique pour Vue -->
				<!-- Chaque avatar est un bouton : accessible au clavier. aria-pressed = bouton "sélectionné" -->
				<button
					v-for="avatar in avatarList"
					:key="avatar.name"
					type="button"
					class="avatar-choice"
					:class="{ 'is-selected': selectedAvatar?.name === avatar.name }"
					:aria-pressed="selectedAvatar?.name === avatar.name"
					:aria-label="`Choisir ${avatar.name}`"
					@click="handleSelectAvatar(avatar)"
				>
					<img :src="avatar.url" alt="" class="avatar-img" />
				</button>
			</div>

			<label for="avatarFile" class="form-label">Ou téléverse le tien (PNG, JPEG, WebP, 2 Mo max) :</label>
			<input id="avatarFile" ref="avatarFileInput" type="file" class="form-control" accept="image/png,image/jpeg,image/webp" @change="handleAvatarFileChange"/>
		</template>
<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
		<!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
		<div v-if="errorMessage" class="alert alert-danger mt-3 mb-0" data-testid="popup-error">
			{{ errorMessage }}
		</div>
	</popUpModal>
</template>

<style scoped>
/* Style de base pour les champs de saisie du formulaire */
.form-field {
	width: 100%;
	min-height: 100px; /* Garantit une hauteur minimale confortable */
}

/* Zone d'affichage des messages d'erreur de validation (gestion de l'espace et des retours à la ligne) */
.invalid-feedback {
	display: block;
	visibility: hidden;       /* Invisible par défaut */
	opacity: 0;               /* Totalement transparent */
	width: 100%;
	min-height: 26px;          /* Réserve une hauteur fixe pour éviter les sauts de contenu inopinés */
	white-space: normal;       /* Autorise les retours à la ligne naturels */
	overflow-wrap: break-word; /* Force la coupe des mots trop longs pour éviter les dépassements */
}

/* Classe active pour afficher l'erreur proprement */
.invalid-feedback.is-visible {
	visibility: visible;
	opacity: 1;
}

/* Conteneur de groupe de champs (input group) s'adaptant à la largeur disponible */
.input-group {
	width: 100%;
	min-width: 0;
}
.input-group .form-control {
	min-width: 0;
}

.password-input-group > .form-control {
	border-top-left-radius: 0.375rem !important;
	border-bottom-left-radius: 0.375rem !important;
	border-top-right-radius: 0 !important;
	border-bottom-right-radius: 0 !important;
}

.password-input-group > .btn {
	border-top-right-radius: 0.375rem !important;
	border-bottom-right-radius: 0.375rem !important;
	border-top-left-radius: 0 !important;
	border-bottom-left-radius: 0 !important;
}

/* Avatar rond */
.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
	background: #f1f3f5;
}
.avatar-preview { width: 112px; height: 112px; }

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
.avatar-choice:hover { border-color: #e3e6ec; }
.avatar-choice:focus-visible { outline: 2px solid #3b5bdb; outline-offset: 2px; }
.avatar-choice.is-selected { border-color: #3b5bdb; }
</style>
