<script setup lang="ts">
import { ref, computed } from 'vue'

// Permet de naviguer par code
import { useRouter } from 'vue-router'

import { extractBackendMessage } from '@/services/site/extractBackendMessage'

import { USERNAME_REGEX } from '@/services/site/regex'
import { MAIL_REGEX } from '@/services/site/regex'
import { PASSWORD_REGEX } from '@/services/site/regex'

import IconButton from '@/components/site/IconButton.vue'
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash-fill.svg?raw'
// ?raw = modificateur qui permet de charger le fichier comme du simple texte brut et mets son contenu dans une variable. cela permet de personnaliser l'icône directement via le CSS

// Permet d'utiliser le routeur de Vue pour naviguer entre les pages du site
const router = useRouter()

const userName = ref('')
const userMail = ref('')
const userPassword = ref('')
const userPassword2 = ref('')
const acceptTerms = ref(false)

// États pour savoir si l'utilisateur a quitté le champ (blur)
const userNameTouched = ref(false)
const mailTouched = ref(false)
const passwordTouched = ref(false)
const password2Touched = ref(false)

// computed se recalcule automatiquement à chaque modification de userName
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

// Etat d'affichage du password (masqué par defaut)
const showPassword = ref(false)
const showPassword2 = ref(false)

// Etat de chargement en cours(le boutton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// Message d'erreur à afficher si l'inscription échoue
const errorMessage = ref('')


// Fonction pour gérer la soumission du formulaire
async function handleRegister() 
{
  // On réinitialise le message d'erreur avant de tenter l'inscription
  errorMessage.value = '' 
  // Re-check de la validité du formulaire avant de soumettre les données
  if (!isFormValid.value)
	return
  // On met l'état de soumission à true pour désactiver le bouton et indiquer un chargement
  submitState.value = true
try 
  {
	const url = 'https://localhost:8443/api/register/' // (l'URL dépend de l'API) '/api/register'
	const response = await fetch(url, 
	{
	  // on precise un envoie au serveur avec POST
	  method: 'POST',
	  // on precise au serveur que le corps de la requête est en JSON(Content-Type)
	  headers: { 'Content-Type': 'application/json' },
	  // on fourni les données dans body de la requête, on les convertit en JSON avec JSON.stringify
	  body: JSON.stringify(
	  {
	    username: userName.value,
	    email: userMail.value,
	    password: userPassword.value,
	    password_confirm: userPassword2.value
	  })
	})
	// On récupere la reponse du backend, on la convertit en JSON pour l'utiliser pour afficher un message de succès ou autre
	// si n'est pas du JSON valide, donne null à la place d'une exception
	const backendResponse = await response.json().catch(() => null);
	// si le back refuse (pseudo déjà pris, erreur de format ...) on lance une erreur pour la catch
	if (!response.ok) 
	{
	  // Renvoie sur la console la reponse du back et le statut HTTP(400, 404, 500 ...) pour debug
	  console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
	  //ou console.error('DEBUG: Réponse du back :', backendResponse, `Statut : ${ response.status }`)
	  // si extractBackendMessage(backendResponse) est défini, on l'utilise sinon on utilise le message par défaut 'Une erreur est survenue'
	  const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
	  throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
	}
	console.log('Inscription réussie :', backendResponse)
	// si le back accepte l'inscription, on peut rediriger l'utilisateur vers la page de login
	await router.push('/login')
  } 
  catch (receivedError) 
  {
	  // console.error = console.log mais en rouge
	  //ne contient pas le statut http (donc on garrde le double log avec celui du if (!response.ok))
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
	    errorMessage.value = 'Erreur inconnue lors de l\'inscription.'
	  }
  } 
  finally 
  {
	console.log('Fin de la tentative d\'inscription') // dégrise le bouton envoie
	submitState.value = false
  }
}
</script>


<template>
	<nav aria-label="Return-home" class="d-flex justify-content-end py-5 px-5 mb-2">
  	  <BackToHomeLink data-testid="toplink" />
	</nav>
    <div class="team-page flex-grow-1 pt-2 pb-5 d-flex flex-column">
		<!-- w-100 et px-3 garantiune marge mini sur les côtés en format mobile -->
		<div class="flex-grow-1 d-flex justify-content-center align-items-center w-100 px-3">
			<BContainer class="mb-0">
				<!-- <BRow class="justify-content-center g-4 mb-4"> -->
				<BRow class="justify-content-center">
					<!-- BCol indispensable dans BRow pour gérer largeurs et éviter débordements -->
					<BCol cols="12" sm="10" md="8" lg="6" xl="5">
						<!-- @submit.prevent="handleRegister" appel handleRegister() -->
						<!-- .prevent appelle event.preventDefault() pour éviter rechargement de la page par défaut du nav -->
						<form class="review-form" @submit.prevent="handleRegister">
						<h2 class="d-flex justify-content-center">Bienvenue sur notre site</h2>
						<h3 class="d-flex justify-content-center">Créez votre compte</h3>
<!-- INPUT USERNAME -->
							<div class="mt-5">
								<div class="form-field">
		<!-- Label avec icône d'information des regles-->
									<label for="userName" class="form-label d-flex align-items-center gap-1">
										<span>nom d'utilisateur</span>
										<IconButton
											:iconHtml="infoIcon"
											ariaLabel="Plus d'informations sur les règles du nom d'utilisateur"
											tooltipText="Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères."
										/>
											<!-- aria-label = Attribut pour synthèses vocales pour les personnes malvoyantes, cet attribut donne un texte explicite à lire à voix haute. -->
									</label>
		<!-- Champ de saisie -->
									<div class="input-group has-validation">
										<input 
											id="userName" 
											v-model="userName" 
											class="form-control"
											@blur="userNameTouched = true"
											:class="{ 'is-invalid': userNameTouched && !isUserNameValid }" 
										/>
											<!-- v-model="userName" lie l'input à la var const userName -->
											<!-- class="form-control" = classe CSS de Bootstrap-->
											<!-- : = la class CSS dépend d'une condition dynamique (un objet JavaScript)-->
											<!-- validation dynamique du champ = :class="{ 'is-invalid': userName && !isUserNameValid }"  -->
											<!-- 'is-invalid' =  classe Bootstrap qui affiche le champ en rouge si erreur-->
											<!-- condition userName.length >= 6 && !isUserNameValid = champ devient rouge uniquement si les deux conditions sont vraies en même temps -->
		<!-- Message d'erreur en cas d'invalidation -->
										<div data-testid="invalid-feedback1" class="invalid-feedback" :class="{ 'is-visible': userNameTouched && !isUserNameValid }">
											 Veuillez respecter le format demandé.
										</div>	
									</div>
								</div>
							</div>
<!-- INPUT MAIL -->
							<div class="form-field" >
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
									<div data-testid="invalid-feedback2" class="invalid-feedback" :class="{ 'is-visible': mailTouched && !isMailValid }">
										Veuillez saisir une adresse mail valide.
									</div>
								</div>
							</div>
<!-- INPUT PASSWORD --> 
							<div class="form-field">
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
		<!-- Champ de saisie -->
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
					<!-- Message d'erreur en cas d'invalidation -->
									<div data-testid="invalid-feedback3" class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
										Veuillez respecter le format demandé.
									</div>
								</div>
							</div>
<!-- 2nd INPUT PASSWORD -->
							<div class="form-field">
								<!-- Label avec icône d'information des regles-->
								<label for="userPassword2">Confirmer le mot de passe</label>
	<!-- Champ de saisie -->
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
			<!-- Message d'erreur en cas d'invalidation -->
									<div data-testid="invalid-feedback4" class="invalid-feedback" :class="{ 'is-visible': password2Touched && !isPassword2Valid }">
										Les mots de passe ne correspondent pas.
									</div>
								</div>
							</div>
			<!-- Case validation des CGU -->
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
									<RouterLink to="/terms" target="_blank" rel="noopener noreferrer">conditions générales d'utilisation</RouterLink>
									et je les accepte.</p>
								</label>
			<!-- Message d'erreur en cas d'invalidation -->
								<div data-testid="invalid-feedback5" class="invalid-feedback" :class="{ 'is-visible': showTermsError }">
									Veuillez accepter les CGU.
								</div>
							</div>
			<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
							<!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
							<div v-if="errorMessage" class="alert alert-danger mt-3">
								{{ errorMessage }}
							</div>
		<!-- BOUTON SUBMIT ACCESSIBLE UNIQUEMENT SI LES CHAMPS SONT VALIDES -->
							<BButton id="submitBtn" class="mt-1" type="submit" variant="primary" :disabled="!isFormValid  || submitState">Envoyer</BButton>
								<!-- :disabled="..." = binding dynamique, Vue évalue la condition isFormValid et met à jour l’attribut disabled -->
						</form>
					</BCol>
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
  min-height: 26px;          /* Réserve une hauteur fixe pour éviter les sauts de contenu inopinés */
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
A VERIFIER
si le back renvoie une erreur 500 avec du HTML au lieu de JSON, 
response.json() lancera lui-même une erreur, qui tombera dans le catch
************************************************************************ */ -->
