<script setup lang="ts">
	import { ref, computed, watch, onBeforeUnmount } from 'vue'
	import type { UpdatedUser } from '@/services/site/updateProfil'
	import { USERNAME_REGEX, MAIL_REGEX, PASSWORD_REGEX } from '@/services/site/regex'
	import popUpModal from '@/components/site/popUpModal.vue'
	import { sendAvatarToBack, sendUserNameToBack, sendUserMailToBack, sendPasswordToBack,
				sendListAvatarToBack } from '@/services/site/updateProfil'

	import IconButton from '@/components/site/IconButton.vue'
	import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
	import eyeIcon from '@/assets/site/icons/eye.svg?raw'
	import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'
	// ?raw = modifier that loads the file as plain text and stores its contents in a variable, allowing the icon to be customized directly with CSS


	// defineProps and defineEmits = compiler macros that enable communication between parent and child components
	// defineProps passes data from the parent to the child
	// defineEmits sends events from the child to the parent
	// Popup receives data from SettingsView.vue
	const props = defineProps<{ modelValue: boolean           	// popup open (true) or closed (false), bound to the parent's v-model
		field: 'userName' | 'userMail' | 'password' | 'avatar'	// the field currently being edited
	}>()

	// emit = the popup sends data to SettingsView.vue
	const emit = defineEmits<{
		(e: 'update:modelValue', value: boolean): void
		(e: 'updated', payload: { field: string; user?: UpdatedUser; avatar?: string }): void   // change accepted by the backend
	}>()

	// Current information
	const currentPassword = ref('')
	// New information
	const newUserName = ref('')
	const newUserMail = ref('')
	const newPassword = ref('')
	const newPassword2 = ref('')
	// Password visibility buttons
	const showCurrentPassword = ref(false)
	const showPassword = ref(false)
	const showPassword2 = ref(false)
	// Field interaction indicators
	const userNameTouched = ref(false)
	const mailTouched = ref(false)
	const passwordTouched = ref(false)
	const password2Touched = ref(false)
	// Validate fields against regular expressions
	const isUserNameValid = computed(() => USERNAME_REGEX.test(newUserName.value))
	const isMailValid = computed(() => MAIL_REGEX.test(newUserMail.value))
	const isPasswordValid = computed(() => PASSWORD_REGEX.test(newPassword.value))
	const isPassword2Valid = computed(() => newPassword.value === newPassword2.value)
	const isCurrentPasswordValid = computed(() => PASSWORD_REGEX.test(currentPassword.value))
	// Loading state (the Submit button was clicked and the server response is pending)
	const submitState = ref(false)
	// Error message to display if the update fails
	const errorMessage = ref('')

	// field uses the variables declared in the EditField type in SettingsView
	const isFormValid = computed(() =>{
		if (props.field === 'userName')
			return isUserNameValid.value && isCurrentPasswordValid.value
		if (props.field === 'userMail')
			return isMailValid.value && isCurrentPasswordValid.value
		if (props.field === 'password')
			return isPasswordValid.value && isPassword2Valid.value && isCurrentPasswordValid.value
		// Avatar: either an avatar from the list OR a custom file
		return selectedAvatar.value !== null || uploadedFile.value !== null
	})

	/******************************************************************
	* Avatar management: image list from the folder + custom file *
	*******************************************************************/
	// import.meta.glob: Vite lists all files in the folder (adding an image makes it appear automatically)
	// The backend only accepts PNG / JPEG / WebP (not SVG)
	const avatarFiles = import.meta.glob('/src/assets/site/Avatar/*.{png,jpg,jpeg,webp}', {
		eager: true,
		query: '?url',
		import: 'default',
	}) as Record<string, string>
	const avatarList = Object.entries(avatarFiles).map(([path, url]) => ({
		name: path.split('/').pop() ?? 'avatar.png',
		url: url,
	}))

	const MAX_AVATAR_SIZE = 2 * 1024 * 1024   // 2 MB, matching the backend limit
	const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp']
	const MAX_AVATAR_DIMENSIONS = 2048 // 2048 x 2048 pixels, matching the backend limit

	const selectedAvatar = ref<{ name: string; url: string } | null>(null)   // avatar selected from the list
	const uploadedFile = ref<File | null>(null)                              // selected custom file
	const uploadPreview = ref('')                                            // preview of the custom file
	const avatarFileInput = ref<HTMLInputElement | null>(null)               // the <input type="file">

	// Preview the custom file if present; otherwise, preview the selected avatar
	const avatarPreview = computed(() => uploadPreview.value || selectedAvatar.value?.url || '')

	// Release the preview's temporary URL and clear the file input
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
		// Selecting from the list cancels the custom file
		clearUpload()
		errorMessage.value = ''
	}

	// event.target = the <input type="file">; files[0] = the selected file
	async function handleAvatarFileChange(event: Event)
	{
		// When a file is selected, the change event is triggered on <input type="file">
		const input = event.target as HTMLInputElement	// The clicked <input> element
		const file = input.files?.[0]					// The selected file, or undefined
		errorMessage.value = ''
		if (!file)
			return
		// Check the file type
		if (!ALLOWED_AVATAR_TYPES.includes(file.type))
		{
			clearUpload()
			errorMessage.value = 'Formats acceptés : PNG, JPEG ou WebP.'
			return
		}
		// Check the file size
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
			// Free memory used by the decoded image
			clearUpload()
			errorMessage.value ='Dimensions maximales : 2048 x 2048 pixels.'
			return
		}

		errorMessage.value = ''
		// Release the previous preview before creating a new one
		if (uploadPreview.value)
			URL.revokeObjectURL(uploadPreview.value)
		uploadedFile.value = file
		selectedAvatar.value = null
		// Temporary URL for the preview
		uploadPreview.value = URL.createObjectURL(file)
	}

	/*****************
	* Choose the popup title *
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
	* Reset the popup (to start with an empty form) *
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

	// Handle popup confirmation (clicking "Confirm")
	async function handleConfirm()
	{
		if (submitState.value)
			return
		// Clear the error message before attempting the update
		errorMessage.value = ''
		// Recheck form validity before submitting the data
		if (!isFormValid.value)
			return
		// Set the submission state to true to disable the button and indicate loading
		submitState.value = true
		try
		{
			// What the backend returns after the update (depends on the field being updated)
			let updatedUser = undefined
			let updatedAvatar = undefined

			// Call the service corresponding to the field being updated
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
			// If the backend accepts the update, notify SettingsView (which updates the store) and close the popup
			emit('updated', { field: props.field, user: updatedUser, avatar: updatedAvatar })
			emit('update:modelValue', false)
		}
		catch (receivedError)
		{
			// If fetch could not reach the server (network, CORS, or server is down)
			if (receivedError instanceof TypeError)
			{
				errorMessage.value = 'Impossible de joindre le serveur. Réessaie plus tard.'
			}
			// If the backend returns an error with a message, display it
			// instanceof Error checks whether receivedError is an instance of the Error class; if so, the object has a message property
			else if (receivedError instanceof Error)
			{
				errorMessage.value = receivedError.message
			}
			else
			{
				errorMessage.value = 'Erreur inconnue lors de la modification.'
			}
		}
		finally
		{
			// Re-enable the Confirm button
			submitState.value = false
		}
	}
</script>

<template>
		<!-- :model-value + @update:model-value = v-model written out manually to pass it to PopupModal -->
	<!-- :confirm-disabled = disable the Confirm button while the form is invalid or submitting -->
	<popUpModal
		:model-value="modelValue"
		:title="popupTitle"
		:confirm-disabled="!isFormValid || submitState"
		confirm-message="Êtes-vous sûr de vouloir modifier vos informations ?"
		@update:model-value="emit('update:modelValue', $event)"
		@confirm="handleConfirm"
	>
 <!-- CURRENT PASSWORD INPUT (required for username, email, and password changes) -->
		<div v-if="field !== 'avatar'" class="form-field">
			<label for="currentPassword">Mot de passe actuel</label>
 <!-- Input field -->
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

<!-- USERNAME EDIT POPUP -->
		<div v-if="field === 'userName'" class="form-field">
	<!-- Label with an information icon about the rules -->
			<label for="newUserName" class="form-label d-flex align-items-center gap-1">
				<span>Nouveau nom d'utilisateur</span>
				<IconButton
					:iconHtml="infoIcon"
					ariaLabel="Plus d'informations sur les règles du nom d'utilisateur"
					tooltipText="Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères."
				/>
			</label>
<!-- Input field -->
			<div class="input-group has-validation">
				<input
					id="newUserName"
					v-model="newUserName"
					class="form-control"
					@blur="userNameTouched = true"
					:class="{ 'is-invalid': userNameTouched && !isUserNameValid }"/>
	<!-- Error message when the input is invalid -->
				<div data-testid="invalid-feedback1" class="invalid-feedback" :class="{ 'is-visible': userNameTouched && !isUserNameValid }">
					Veuillez respecter le format demandé.
				</div>
			</div>
		</div>

	<!-- NEW EMAIL INPUT -->
		<div v-else-if="field === 'userMail'" class="form-field">
			<label for="newUserMail">Nouvel e-mail</label>
	<!-- Input field -->
			<div class="input-group has-validation">
				<input
					id="newUserMail"
					v-model="newUserMail"
					class="form-control"
					@blur="mailTouched = true"
					:class="{ 'is-invalid': mailTouched && !isMailValid }"/>
	<!-- Error message when the input is invalid -->
				<div data-testid="invalid-feedback2" class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
					Veuillez saisir une adresse mail valide.
				</div>
			</div>
		</div>
<!-- PASSWORD EDIT POPUP + CONFIRMATION -->
		<template v-else-if="field === 'password'">
			<div class="form-field">
	<!-- Label with an information icon about the rules -->
				<label for="userPassword" class="form-label d-flex align-items-center gap-1">
					<span>Nouveau mot de passe</span>
					<IconButton
						:iconHtml="infoIcon"
						ariaLabel="Plus d'informations sur les règles du mot de passe"
						tooltipText="Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
					/>
				</label>
	<!-- Input field -->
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
	<!-- Error message when the input is invalid -->
					<div data-testid="invalid-feedback3" class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
						Veuillez respecter le format demandé.
					</div>
				</div>
			</div>

	<!-- SECOND PASSWORD INPUT -->
			<div class="form-field">
				<label for="userPassword2">Confirmer le nouveau mot de passe</label>
	<!-- Input field -->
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
	<!-- Error message when the input is invalid -->
					<div data-testid="invalid-feedback4" class="invalid-feedback" :class="{ 'is-visible': password2Touched && !isPassword2Valid }">
						Les mots de passe ne correspondent pas.
					</div>
				</div>
			</div>
		</template>
<!-- AVATAR EDIT POPUP: folder list + custom file -->
		<template v-else-if="field === 'avatar'">
			<div v-if="avatarPreview" class="text-center mb-3">
				<img :src="avatarPreview" alt="Aperçu de l'avatar" class="avatar-img avatar-preview" />
			</div>
			<p class="mb-2">Choisir dans la liste :</p>
			<div class="avatar-grid mb-3">
				<!-- v-for = one button per avatar in the avatarList array; :key = unique identifier for Vue -->
				<!-- Each avatar is a keyboard-accessible button. aria-pressed indicates whether the button is selected -->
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
<!-- IF THE BACKEND REJECTS THE UPDATE, DISPLAY THE ERROR MESSAGE CAUGHT IN THE CATCH BLOCK -->
		<!-- alert alert-danger = Bootstrap class that colors the alert red -->
		<div v-if="errorMessage" class="alert alert-danger mt-3 mb-0" data-testid="popup-error">
			{{ errorMessage }}
		</div>
	</popUpModal>
</template>

<style scoped>
/* Base styles for form input fields */
.form-field {
	width: 100%;
	min-height: 100px; /* Ensures a comfortable minimum height */
}

/* Validation error message area (manages spacing and line wrapping) */
.invalid-feedback {
	display: block;
	visibility: hidden;       /* Hidden by default */
	opacity: 0;               /* Fully transparent */
	width: 100%;
	min-height: 26px;          /* Reserves a fixed height to prevent unexpected content shifts */
	white-space: normal;       /* Allows natural line wrapping */
	overflow-wrap: break-word; /* Wraps long words to prevent overflow */
}

/* Active class for displaying the error neatly */
.invalid-feedback.is-visible {
	visibility: visible;
	opacity: 1;
}

/* Input group container that adapts to the available width */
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

/* Circular avatar */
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
