<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

import { sendLogInToBack } from '@/services/site/sendLogInToBack'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import BackLink from '@/components/site/BackLink.vue'

import { USERNAME_REGEX } from '@/services/site/regex'
import { MAIL_REGEX } from '@/services/site/regex'
import { PASSWORD_REGEX } from '@/services/site/regex'

// Import icons from src/assets/site/icons/
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash.svg?raw'

// Use the Vue router to navigate between pages
const router = useRouter()

const userMail = ref('')
const userPassword = ref('')

// Track whether the user has left each field (blur)
const mailTouched = ref(false)
const passwordTouched = ref(false)

// computed recalculates automatically whenever userName changes
const isMailValid = computed(() => MAIL_REGEX.test(userMail.value))
const isPasswordValid = computed(() => PASSWORD_REGEX.test(userPassword.value))
const isFormValid = computed(() => isMailValid.value && isPasswordValid.value)

// Password visibility state (hidden by default)
const showPassword = ref(false)

// Loading state (the Submit button was clicked and the server response is pending)
const submitState = ref(false)

// Error message to display if login fails
const errorMessage = ref('')

// Access the Pinia store to manage authentication state
const authentificationStore = useAuthentificationStore()

// Handle form submission
async function handleLogin()
{
  // Clear the error message before attempting to log in
  errorMessage.value = '' 
  // Recheck form validity before submitting the data
  if (!isFormValid.value)
	return
  // Set the submission state to true to disable the button and indicate loading
  submitState.value = true
	try 
	{
		try
		{
			// Call sendLogInToBack to send the login credentials to the backend
			const backendResponse = await sendLogInToBack(userMail.value, userPassword.value)
			// If the backend rejects the request, execution goes directly to catch with the error thrown by sendLogInToBack() when !response.ok
			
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
				errorMessage.value =  receivedError.message
			}
			else
			{
				errorMessage.value = 'Erreur inconnue lors de la connexion.'
			}
			return
		}
	// SEPARATE THE TWO REQUESTS IN CASE THE BACKEND REJECTS getCookieInfoFromBack()
	// Otherwise, the user could be logged in without a profile in the store, making the dashboard unavailable; show a message to refresh
		
		// Declare this outside the try/catch scope so it can be used after the catch
		// ReturnType gets the promise's type, and Awaited extracts the resolved value
		let userInfo: Awaited<ReturnType<typeof getCookieInfoFromBack>>
		try 
		{
			userInfo = await getCookieInfoFromBack()
		}
	catch (receivedError)
		{
			errorMessage.value = receivedError instanceof TypeError
				? 'Connexion réussie, mais le serveur ne répond plus. Recharge la page dans un instant.'
				: 'Connexion réussie, mais impossible de charger ton profil. Recharge la page pour réessayer.'
			return
		} 
		// The backend accepted the login but does not recognize the session (cookies were rejected)
		if (!userInfo)
		{
			errorMessage.value = "Connexion acceptée, mais ta session n'a pas pu être ouverte. Vérifie que les cookies sont autorisés, puis réessaie."
			return
		}
		// If the backend accepted the login and the cookie request, populate the store
		authentificationStore.setLogIn(
			userInfo.id,
			userInfo.name,
			userInfo.email,
			userInfo.avatar,
			userInfo.date_joined)
		
		// If the backend accepts the login, redirect the user to the dashboard
		await router.push('/dashboard')
	}
	finally 
	{
		// Re-enable the Submit button
		submitState.value = false
	}
}
</script>


<template>
	  <div class="login-page flex-grow-1 d-flex flex-column">
	<nav aria-label="Return-home" class="d-flex justify-content-end py-3 px-5 ">
		<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
			{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
		</BackLink>
	</nav>
		<!-- w-100 and px-3 ensure minimum side margins on mobile screens -->
	<div class="connection-page flex-grow-1 pt-2 pb-5 px-3 w-100 d-flex flex-column justify-content-center align-items-center">
		<BContainer class="mb-0">
				<!-- <BRow class="justify-content-center g-4 mb-4"> -->
				<BRow class="justify-content-center">
					<!-- BCol is required inside BRow to manage widths and prevent overflow -->
					<BCol cols="12" sm="10" md="8" lg="6" xl="5">
						<!-- @submit.prevent="handleLogin" calls the handler -->
						<form class="review-form" @submit.prevent="handleLogin">
							<h2 class="d-flex justify-content-center">Heureux de te revoir</h2>
							<h3 class="d-flex justify-content-center">Connecte-toi à ton compte</h3>
<!-- EMAIL INPUT -->
							<div class="form-field mt-5">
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
									<div class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
										Veuillez saisir une adresse mail valide.
									</div>
								</div>
							</div>
<!-- PASSWORD INPUT -->
							<div class="form-field mt-1">
								<!-- Label with an information icon about the rules -->
								<label for="userPassword" class="form-label d-flex align-items-center gap-1">
									<span>Mot de passe</span>
									<IconButton
										class="info-custom"
										:iconHtml="infoIcon"
										ariaLabel="Plus d'informations sur les règles du mot de passe"
										tooltipText="Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
									/>
								</label>
								<div class="input-group password-input-group has-validation">
		<!-- Input field -->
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
									<div class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
										Veuillez respecter le format demandé.
									</div>
								</div>
							</div>
<!-- IF THE BACKEND REJECTS THE REQUEST, DISPLAY THE ERROR MESSAGE CAUGHT IN THE CATCH BLOCK -->
							<!-- alert alert-danger = Bootstrap class that colors the alert red -->
							<div v-if="errorMessage" class="alert alert-danger mt-3">
								{{ errorMessage }}
							</div>
<!-- SUBMIT BUTTON IS ACCESSIBLE ONLY WHEN ALL FIELDS ARE VALID -->
							<BButton id="submitBtn" variant="outline-primary" class="btn-custom mt-4" type="submit" :disabled="!isFormValid  || submitState">Envoyer</BButton>
								<!-- :disabled="..." = dynamic binding; Vue evaluates isFormValid and updates the disabled attribute -->
						</form>
					</BCol>
				</BRow>
			</BContainer>
		</div>
	</div>
</template>

<style scoped>
.login-page{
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
  /* color: red; */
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

/* Specific styles for the password input group to round the corners correctly */
.password-input-group > .form-control {
  border-top-left-radius: 0.375rem !important;
  border-bottom-left-radius: 0.375rem !important;
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
/* Specific styles for the password input group button to round the corners correctly */
.password-input-group > .btn {
  border-top-right-radius: 0.375rem !important;
  border-bottom-right-radius: 0.375rem !important;
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
}

</style>
