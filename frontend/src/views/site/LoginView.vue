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

// Importe les icones depuis src/assets/site/icons/ 
import infoIcon from '@/assets/site/icons/info-circle.svg?raw'
import eyeIcon from '@/assets/site/icons/eye.svg?raw'
import eyeSlashIcon from '@/assets/site/icons/eye-slash.svg?raw'

// Permet d'utiliser le routeur de Vue pour naviguer entre les pages du site
const router = useRouter()

const userMail = ref('')
const userPassword = ref('')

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
		try
		{
			// Appel à la fonction sendLogInToBack qui envoie les informations de connexion au backend
			const backendResponse = await sendLogInToBack(userMail.value, userPassword.value)
			console.log('DEBUG: Connexion réussie :', backendResponse)
			//si le back refuse, on passe direct dans le catch avec l'erreur renvoyée par le if (!response.ok) de sendLogInToBack()
			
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
			return
		}
	// ON SEPARE LES 2 REQUETES POUR LE CAS OU LA DEMANDE DE getCookieInfoFromBack() SOIT REFUSEE PAR LE BACK
	// SINON user connecté mais pas de profil dans le store, donc pas de dashboard possible ==> message de faire un F5
		
		// on declare en dehors du scope try/catch pour pouvoir l'utiliser après le catch
		// ReturnType récupère ce type de promesse et Awaited en extrait ce qu'elle donne une fois attendue
		let userInfo: Awaited<ReturnType<typeof getCookieInfoFromBack>>
		try 
		{
			userInfo = await getCookieInfoFromBack()
		}
	catch (receivedError)
		{
			console.error('DEBUG: Login accepté, mais profil impossible à charger :', receivedError)
			errorMessage.value = receivedError instanceof TypeError
				? 'Connexion réussie, mais le serveur ne répond plus. Recharge la page dans un instant.'
				: 'Connexion réussie, mais impossible de charger ton profil. Recharge la page pour réessayer.'
			return
		} 
		// Si le back a accepté le login mais ne reconnaît pas la session (cookies refusés)
		if (!userInfo)
		{
			errorMessage.value = "Connexion acceptée, mais ta session n'a pas pu être ouverte. Vérifie que les cookies sont autorisés, puis réessaie."
			return
		}
		// si le back a accepté la connexion et la demande de cookie, on rémplit le store
		authentificationStore.setLogIn(
			userInfo.id,
			userInfo.name,
			userInfo.email,
			userInfo.avatar,
			userInfo.date_joined)
		
		// si le back accepte le login, on peut rediriger l'utilisateur vers la page du dashboard
		await router.push('/dashboard')
	}
	finally 
	{
		console.log('Fin de la tentative de login') //dégrise le bouton envoie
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
		<!-- w-100 et px-3 garantiune marge mini sur les côtés en format mobile -->
	<div class="connection-page flex-grow-1 pt-2 pb-5 px-3 w-100 d-flex flex-column justify-content-center align-items-center">
		<BContainer class="mb-0">
				<!-- <BRow class="justify-content-center g-4 mb-4"> -->
				<BRow class="justify-content-center">
					<!-- BCol indispensable dans BRow pour gérer largeurs et éviter débordements -->
					<BCol cols="12" sm="10" md="8" lg="6" xl="5">
						<!-- @submit.prevent="handleLogin" appel handle -->
						<form class="review-form" @submit.prevent="handleLogin">
							<h2 class="d-flex justify-content-center">Heureux de te revoir</h2>
							<h3 class="d-flex justify-content-center">Connecte-toi à ton compte</h3>
<!-- INPUT MAIL -->
							<div class="form-field mt-5">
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
<!-- INPUT PASSWORD --> 
							<div class="form-field mt-1">
								<!-- Label avec icône d'information des regles-->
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
		<!-- Champ de saisie -->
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
									<div class="invalid-feedback" :class="{ 'is-visible': passwordTouched && !isPasswordValid }">
										Veuillez respecter le format demandé.
									</div>
								</div>
							</div>
<!-- SI REFUS DU BACKEND DISPLAY LE MESSAGE D'ERREUR RECUPERE DANS LE CATCH -->
							<!-- alert alert-danger = classe Bootstrap qui le colore en rouge -->
							<div v-if="errorMessage" class="alert alert-danger mt-3">
								{{ errorMessage }}
							</div>
<!-- BOUTON SUBMIT ACCESSIBLE UNIQUEMENT SI LES CHAMPS SONT VALIDES -->
							<BButton id="submitBtn" variant="outline-primary" class="btn-custom mt-4" type="submit" :disabled="!isFormValid  || submitState">Envoyer</BButton>
								<!-- :disabled="..." = binding dynamique, Vue évalue la condition isFormValid et met à jour l’attribut disabled -->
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
/* Conteneur principal du formulaire de avis (mise en page en colonne, largeur limitée et design encadré) */
.review-form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 425px;
  padding: 20px;
  border: 2px solid #f1721d;
  border-radius: 20px;
  background: #fff4e8;
  box-sizing: border-box; /* Inclut les bordures et les paddings dans le calcul de la largeur */
}

/* Style de base pour les champs de saisie ou zones de texte du formulaire */
.form-field {
  width: 100%;
  min-height: 100px; /* Garantit une hauteur minimale confortable (ex: pour les textarea) */
}

/* .errorMessage {
	visibility: visible;
  	opacity: 1;
	color: red;
} */

/* Zone d'affichage des messages d'erreur de validation (gestion de l'espace et des retours à la ligne) */
.invalid-feedback {
  display: block;
  visibility: hidden;       /* Invisible par défaut */
  /* color: red; */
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

/* Styles spécifiques pour le groupe de saisie du mot de passe afin d'arrondir correctement les coins */
.password-input-group > .form-control {
  border-top-left-radius: 0.375rem !important;
  border-bottom-left-radius: 0.375rem !important;
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
/* Styles spécifiques pour le bouton du groupe de saisie du mot de passe afin d'arrondir correctement les coins */
.password-input-group > .btn {
  border-top-right-radius: 0.375rem !important;
  border-bottom-right-radius: 0.375rem !important;
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
}

</style>
