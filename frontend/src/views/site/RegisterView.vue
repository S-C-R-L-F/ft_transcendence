<script setup lang="ts">
import { ref, computed } from 'vue'

// Enables programmatic navigation
import { useRouter } from 'vue-router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

import BackLink from '@/components/site/BackLink.vue'
import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { sendRegisterToBack } from '@/services/site/sendRegisterToBack'

import { USERNAME_REGEX, MAIL_REGEX, PASSWORD_REGEX } from '@/services/site/regex'

import IconButton from '@/components/site/IconButton.vue'
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'
// ?raw = modifier that loads the file as plain text and stores its contents in a variable, allowing the icon to be customized directly with CSS

// Use the Vue router to navigate between pages
const authentificationStore = useAuthentificationStore()
const router = useRouter()

const userName = ref('')
const userMail = ref('')
const userPassword = ref('')
const userPassword2 = ref('')
const acceptTerms = ref(false)

// Track whether the user has left each field (blur)
const userNameTouched = ref(false)
const mailTouched = ref(false)
const passwordTouched = ref(false)
const password2Touched = ref(false)

// computed recalculates automatically whenever userName changes
const isUserNameValid = computed(() => USERNAME_REGEX.test(userName.value))
const isMailValid = computed(() => MAIL_REGEX.test(userMail.value))
const isPasswordValid = computed(() => PASSWORD_REGEX.test(userPassword.value))
const isPassword2Valid = computed(() => userPassword.value === userPassword2.value)
const isFormValid = computed(() => isUserNameValid.value && 
									isMailValid.value && 
									isPasswordValid.value && 
									isPassword2Valid.value &&
									acceptTerms.value)
const showTermsError = computed(() => !acceptTerms.value && 
										isUserNameValid.value && 
										isMailValid.value && 
										isPasswordValid.value && 
										isPassword2Valid.value
);								

// Password visibility state (hidden by default)
const showPassword = ref(false)
const showPassword2 = ref(false)

// Loading state (the Submit button was clicked and the server response is pending)
const submitState = ref(false)

// Error message to display if registration fails
const errorMessage = ref('')

// Handle form submission
async function handleRegister() 
{
  // Clear the error message before attempting to register
  errorMessage.value = '' 
  // Recheck form validity before submitting the data
  if (!isFormValid.value)
	return
  // Set the submission state to true to disable the button and indicate loading
  submitState.value = true
try 
  {
	const backendResponse = await sendRegisterToBack(
				userName.value, userMail.value, userPassword.value, userPassword2.value)

	// If the backend rejects the request (username already taken, format error, etc.), throw an error for the catch block
	
	// If the backend accepts the registration, redirect the user to the login page
	await router.push('/login')
	} 
	catch (receivedError) 
	{
	// If fetch could not reach the server (network, CORS, or server is down)
	if (receivedError instanceof TypeError) 
	{
		errorMessage.value = 'Impossible de joindre le serveur. Réessaie plus tard.'
	}
	// If the backend returns an error with a message, use it; otherwise, use the default message
	// instanceof Error checks whether receivedError is an instance of the Error class; if so, the object has a message property
	else if (receivedError instanceof Error) 
	{
		errorMessage.value = receivedError.message
	}
	else
	{
		errorMessage.value = 'Erreur inconnue lors de l\'inscription.'
	}
  } 
  finally 
  {
		// Re-enable the Submit button
		submitState.value = false
  }
}
</script>


<template>
	<div class="register-page flex-grow-1 d-flex flex-column">
		<nav aria-label="Return-home" class="d-flex justify-content-end py-3 px-5 ">
		<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<div class="register-page flex-grow-1 pt-2 pb-5 px-3 w-100 d-flex flex-column justify-content-center align-items-center">
			<!-- w-100 and px-3 ensure minimum side margins on mobile screens -->
				<BContainer class="mb-0">
					<!-- <BRow class="justify-content-center g-4 mb-4"> -->
					<BRow class="justify-content-center">
						<!-- BCol is required inside BRow to manage widths and prevent overflow -->
						<BCol cols="12" sm="10" md="8" lg="6" xl="5">
							<!-- @submit.prevent="handleRegister" calls handleRegister() -->
							<!-- .prevent calls event.preventDefault() to prevent the browser's default page reload -->
							<form class="review-form" @submit.prevent="handleRegister">
							<h2 class="d-flex justify-content-center">Bienvenue sur notre site</h2>
							<h3 class="d-flex justify-content-center">Créez votre compte</h3>
	<!-- USERNAME INPUT -->
								<div class="mt-5">
									<div class="form-field">
			<!-- Label with an information icon about the rules -->
										<label for="userName" class="form-label d-flex align-items-center gap-1">
											<span>nom d'utilisateur</span>
											<IconButton
												class="info-custom"
												:iconHtml="infoIcon"
												ariaLabel="Plus d'informations sur les règles du nom d'utilisateur"
												tooltipText="Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères."
											/>
												<!-- aria-label = attribute for screen readers that provides descriptive text to read aloud -->
										</label>
			<!-- Input field -->
										<div class="input-group has-validation">
											<input 
												id="userName" 
												v-model="userName" 
												class="form-control"
												@blur="userNameTouched = true"
												:class="{ 'is-invalid': userNameTouched && !isUserNameValid }" 
											/>
												<!-- v-model="userName" binds the input to the userName variable -->
												<!-- class="form-control" = Bootstrap CSS class -->
												<!-- : = the CSS class depends on a dynamic condition (a JavaScript object) -->
												<!-- Dynamic field validation = :class="{ 'is-invalid': userName && !isUserNameValid }" -->
												<!-- 'is-invalid' = Bootstrap class that displays the field in red when invalid -->
												<!-- condition userName.length >= 6 && !isUserNameValid = the field turns red only when both conditions are true -->
			<!-- Error message when the input is invalid -->
											<div data-testid="invalid-feedback1" class="invalid-feedback" :class="{ 'is-visible': userNameTouched && !isUserNameValid }">
												Veuillez respecter le format demandé.
											</div>	
										</div>
									</div>
								</div>
	<!-- EMAIL INPUT -->
								<div class="form-field" >
									<label for="userMail">e-mail</label>
			<!-- Input field -->
									<div class="input-group has-validation">
										<input 
											id="userMail" 
											v-model="userMail"
											class="form-control"
											@blur="mailTouched = true"
											:class="{ 'is-invalid': mailTouched && !isMailValid }"
										/>
			<!-- Error message when the input is invalid -->
										<div data-testid="invalid-feedback2" class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
											Veuillez saisir une adresse mail valide.
										</div>
									</div>
								</div>
	<!-- PASSWORD INPUT -->
								<div class="form-field">
									<!-- Label with an information icon about the rules -->
									<label for="userPassword" class="form-label d-flex align-items-center gap-1">
										<span>Mot de passe</span>
										<IconButton
											class="info-custom"
											:iconHtml="infoIcon"
											ariaLabel="Plus d'informations sur les règles du mot de passe"
											tooltipText="Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
										/>
										<!-- <span v-html="infoIcon" 
										class="info-icone"
										v-b-tooltip.hover="'Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.'"
										style="cursor: pointer; ">
										</span> -->
									</label>
			<!-- Input field -->
									<!-- <div class="input-group has-validation"> -->
									<div class="input-group password-input-group has-validation">
										<input
											id="userPassword"
											v-model="userPassword"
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
											@click="showPassword = !showPassword"
										/>
						<!-- Error message when the input is invalid -->
										<div data-testid="invalid-feedback3" class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
											Veuillez respecter le format demandé.
										</div>
									</div>
								</div>
	<!-- SECOND PASSWORD INPUT -->
								<div class="form-field">
									<!-- Label with an information icon about the rules -->
									<label for="userPassword2">Confirmer le mot de passe</label>
		<!-- Input field -->
									<div class="input-group password-input-group has-validation">
										<input
											id="userPassword2"
											v-model="userPassword2"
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
											@click="showPassword2 = !showPassword2"
										/>
				<!-- Error message when the input is invalid -->
										<div data-testid="invalid-feedback4" class="invalid-feedback" :class="{ 'is-visible': password2Touched && !isPassword2Valid }">
											Les mots de passe ne correspondent pas.
										</div>
									</div>
								</div>
				<!-- Terms of use consent checkbox -->
								<div class="form-check mt-2 mb-3">
									<input
										id="acceptTerms"
										v-model="acceptTerms"
										class="form-check-input"
										type="checkbox"
										required
									/>
										<label for="acceptTerms" class="form-check-label">
										<p> Je reconnais avoir lu et compris les
										<RouterLink to="/terms" target="_blank" rel="noopener noreferrer" class="info-custom">conditions générales d'utilisation</RouterLink>
										et je les accepte.</p>
									</label>
				<!-- Error message when the input is invalid -->
									<div data-testid="invalid-feedback5" class="invalid-feedback" :class="{ 'is-visible': showTermsError }">
										Veuillez accepter les CGU.
									</div>
								</div>
				<!-- IF THE BACKEND REJECTS THE REQUEST, DISPLAY THE ERROR MESSAGE CAUGHT IN THE CATCH BLOCK -->
								<!-- alert alert-danger = Bootstrap class that colors the alert red -->
								<div v-if="errorMessage" class="alert alert-danger mt-3">
									{{ errorMessage }}
								</div>
			<!-- SUBMIT BUTTON IS ACCESSIBLE ONLY WHEN ALL FIELDS ARE VALID -->
								<BButton id="submitBtn" class="btn-custom mt-1" type="submit" variant="outline-primary" :disabled="!isFormValid  || submitState">Envoyer</BButton>
									<!-- :disabled="..." = dynamic binding; Vue evaluates isFormValid and updates the disabled attribute -->
							</form>
						</BCol>
					</BRow>
			</BContainer>
		</div>
	</div>
</template>

<style scoped>
.register-page{
	--page-bg: #e6965c;
	background: var(--page-bg);
}
/* Main form container (column layout, limited width, and framed design) */
.review-form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 425px;
  padding: 20px;
  border: 2px solid #f1721d;
  border-radius: 20px;
  background: #fff4e8;
  box-sizing: border-box; /* Includes borders and padding in the width calculation */
}

/* Base styles for form input fields and text areas */
.form-field {
  width: 100%;
  min-height: 100px; /* Ensures a comfortable minimum height (e.g. for text areas) */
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

/* Input group container that adapts to the available width without overflowing */
.input-group {
  width: 100%;
  min-width: 0; /* Prevents overflow issues inherent to flex containers */
}

/* Input field inside a group (allows it to shrink correctly) */
.input-group .form-control {
  min-width: 0; /* Prevents the input from forcing its parent container to expand */
}

/* Active class for displaying the error neatly */
.invalid-feedback.is-visible {
  visibility: visible;
  opacity: 1;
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
</style>

<!-- /***********************************************************************
TO VERIFY
If the backend returns an HTTP 500 error with HTML instead of JSON,
response.json() will throw an error, which will be caught
************************************************************************ */ -->
