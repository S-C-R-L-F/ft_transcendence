<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

import { sendLogInToBack } from '@/services/site/sendLogInToBack'

import { useAuthentificationStore } from '@/stores/site/authentificationState'

import { MAIL_REGEX } from '@/services/site/regex'
import { PASSWORD_REGEX } from '@/services/site/regex'

// Importe les icones depuis src/assets/site/icons/ 
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'

const router = useRouter()

const userPassword = ref('')
const userMail = ref('')

// États pour savoir si l'utilisateur a quitté le champ (blur)
const mailTouched = ref(false)
const passwordTouched = ref(false)

// computed se recalcule automatiquement à chaque modification de userName
const isMailValid = computed(() => MAIL_REGEX.test(userMail.value))
const isPasswordValid = computed(() => PASSWORD_REGEX.test(userPassword.value))
const isFormValid = computed(() => isMailValid.value && isPasswordValid.value)

// Etat d'affichage du password (masqué par defaut)
const showPassword = ref(false)

// Etat de chargement en cours(le bouton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// Message d'erreur à afficher si la connexion échoue
const errorMessage = ref('')

// Accès au store Pinia pour gérer l'état d'authentification
const authentificationStore = useAuthentificationStore()

// Fonction pour gérer la soumission du formulaire
async function handleLogin()
{
  // On réinitialise le message d'erreur avant de tenter la connexion
  errorMessage.value = '' 
  // Re-check de la validité du formulaire avant de soumettre les données
  if (!isFormValid.value)
	return
  // On met l'état de soumission à true pour désactiver le bouton et indiquer un chargement
  submitState.value = true
try 
  {
	// Appel à la fonction sendLogInToBack qui envoie les informations de connexion au backend
	const backendResponse = await sendLogInToBack(userMail.value, userPassword.value)
	//si le back refuse, on passe direct dans le catch avec l'erreur renvoyée par le if (!response.ok) de sendLogInToBack()
	
	// si le back a accepté : on enregistre dans le store que l'utilisateur est connecté
	authentificationStore.setLogIn(userMail.value)

	console.log('Connexion réussie :', backendResponse)
	// si le back accepte le login, on peut rediriger l'utilisateur vers la page du dashboard
	await router.push('/dashboard')
  } 
  catch (receivedError) 
  {
	  // console.error = console.log mais en rouge
	  // ne contient pas le statut http (donc on garde le double log avec celui du if (!response.ok) de sendLogInToBack())
	  console.error('DEBUG: Erreur reçue par le catch:', receivedError)
	  // Si fetch n'a pas pu joindre le serveur (réseau, CORS, serveur éteint)
	  if (receivedError instanceof TypeError) 
	  {
	    console.error('DEBUG: TypeError, fetch n\'a pas pu joindre le serveur')
	    errorMessage.value = 'Impossible de joindre le serveur. Réessaie plus tard.'
	  }
	  // Si le back renvoie une erreur avec un message, renvoie l'erreur ou msg par defaut
	  // instanceof Error verifie si receivedError est une instance de la classe Error, si oui = l'objet a une propriété message
	  else if (receivedError instanceof Error) 
	  {
	    console.error('DEBUG: Error, le back a renvoyé une erreur avec un message')
	    errorMessage.value =  receivedError.message
	  }
	  else
	  {
	    console.error('DEBUG: Erreur inconnue. Valeur inattendue de type ni TypeError, ni Error', typeof receivedError)
	    errorMessage.value = 'Erreur inconnue lors de la connexion.'
	  }
  } 
  finally 
  {
	console.log('Fin de la tentative de login') //dégrise le bouton envoie
	submitState.value = false
  }

}
</script>

<template>
  <div class="team-page flex-grow-1 pt-2 pb-5 d-flex flex-column">
	<BackToHomeLink class="w-100 px-4" />
	<div class="flex-grow-1 d-flex justify-content-center align-items-center mb-5">
	  <BContainer class="d-flex justify-content-center align-items-center min-vh-100">
		<!-- <BRow class="justify-content-center g-4 mb-4"> -->
		<BRow>
		<!-- @submit.prevent="handleLogin" appel handle -->
		  <form class="review-form" @submit.prevent="handleLogin">
			<h2 class="d-flex justify-content-center">Heureux de te revoir</h2>
			<h3 class="d-flex justify-content-center">Connecte-toi à ton compte</h3>
	<!-- INPUT MAIL -->
			<div class="form-field">
			  <label for="userMail">e-mail</label>
		<!-- Champ de saisie -->
			  <div class="input-group has-validation">
				<input 
				  id="userMail" 
				  v-model="userMail"
				  class="form-control"
				  @blur="mailTouched = true"
				  :class="{ 'is-invalid': mailTouched && !isMailValid }"
				/>
		<!-- Message d'erreur en cas d'invalidation -->
				<div class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
					Veuillez saisir une adresse mail valide.
				</div>
			  </div>
			</div>
	<!-- INPUT MAIL
				<div class="mt-4">
				<label for="userMail">e-mail</label>
				<input id="userMail" 
						v-model="userMail"
						class="form-control"
						@blur="mailTouched = true"
						:class="{ 'is-invalid': mailTouched && !isMailValid }" />
				<div class="invalid-feedback">l'e-mail n'est pas une adresse mail valide.</div>
				</div> -->
	<!-- INPUT PASSWORD --> 
			<div class="form-field mt-5">
			  <!-- Label avec icône d'information des regles-->
			  <label for="userPassword" class="form-label d-flex align-items-center gap-1">
				<span>Mot de passe</span>
				<IconButton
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
			  <div class="input-group has-validation">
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
				<div class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
				   Ne respecte pas les critères requis.
				</div>
						<!-- <div v-if="passwordTouched && !isPasswordValid" class="invalid-feedback">
							Le mot de passe ne respecte pas les critères requis. -->
						<!-- </div> -->
			  </div>
			</div>
		<!-- INPUT PASSWORD 
				<div class="mt-4">
					<label for="userName" class="form-label d-flex align-items-center gap-1">
						<span>nom d'utilisateur</span>
						<<IconButton
							:iconHtml="infoIcon"
							ariaLabel="Plus d'informations sur les règles du mot de passe"
							tooltipText="Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial."
						/> -->
				<!-- <label for="userPassword" class="form-label d-flex align-items-center gap-1">
					<span>Mot de passe</span>
					<span v-html="infoIcon" 
						class="info-icone"
						v-b-tooltip.hover="'Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.'"
						style="cursor: pointer; ">
					</span> -->
				<!-- </label>
				<div class="input-group has-validation">
					<input id="userPassword" v-model="userPassword"
					:type="showPassword ? 'text' : 'password'"
					class="form-control"
					@blur="passwordTouched = true"
					:class="{ 'is-invalid': passwordTouched && !isPasswordValid }" /> -->
					<!-- :type rend l'attribut dynamique -->
					<!-- <button type="button"
					class="btn btn-outline-secondary"
					@click="showPassword = !showPassword"
					v-html="showPassword ? eyeSlashIcon : eyeIcon">
					</button> -->
					<!-- :aria-label="showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'" -->
					<!-- input-group : classe Bootstrap qui aligne l’input et le bouton sur la même ligne -->
					<!-- has-validation : classe Bootstrap pour afficher les messages de validation sinon coins non arrondis-->
					<!-- <div class="invalid-feedback">Le mot de passe ne respecte pas les critères requis.</div>
				</div>
				</div> -->

		<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
				<!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
			<div v-if="errorMessage" class="alert alert-danger mt-3">
				{{ errorMessage }}
			</div>
		<!-- BOUTON ACCESSIBLE UNIQUEMENT SI LES CHAMPS SONT VALIDES -->
			<BButton class="mt-5" type="submit" variant="primary" :disabled="!isFormValid  || submitState">Envoyer</BButton>
				<!-- :disabled="..." = binding dynamique, Vue évalue la condition isFormValid et met à jour l’attribut disabled -->
		  </form>
		</BRow>
	  </BContainer>
	</div>
  </div>
</template>

<style scoped>
/* Conteneur principal du formulaire de avis (mise en page en colonne, largeur limitée et design encadré) */
.review-form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #ee8c8c;
  box-sizing: border-box; /* Inclut les bordures et les paddings dans le calcul de la largeur */
}

/* Style de base pour les champs de saisie ou zones de texte du formulaire */
.form-field {
  width: 100%;
  min-height: 100px; /* Garantit une hauteur minimale confortable (ex: pour les textarea) */
}

/* Zone d'affichage des messages d'erreur de validation (gestion de l'espace et des retours à la ligne) */
.invalid-feedback {
  display: block;
  visibility: hidden;       /* Invisible par défaut */
  opacity: 0;               /* Totalement transparent */
  width: 100%;
  min-height: 40px;          /* Réserve une hauteur fixe pour éviter les sauts de contenu inopinés */
  white-space: normal;       /* Autorise les retours à la ligne naturels */
  overflow-wrap: break-word; /* Force la coupe des mots trop longs pour éviter les dépassements */
}

/* Conteneur de groupe de champs (input group) s'adaptant à la largeur disponible sans saturer l'espace */
.input-group {
  width: 100%;
  min-width: 0; /* Évite les problèmes de dépassement inhérents aux conteneurs flexibles */
}

/* Champ de saisie situé à l'intérieur d'un groupe (autorise le rétrécissement correct) */
.input-group .form-control {
  min-width: 0; /* Empêche l'input de forcer l'élargissement du conteneur parent */
}

/* Classe active pour afficher l'erreur proprement */
.invalid-feedback.is-visible {
  visibility: visible;
  opacity: 1;
}
</style>
