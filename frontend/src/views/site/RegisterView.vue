<script setup lang="ts">
import { ref, computed } from 'vue'
import { BContainer, BRow } from 'bootstrap-vue-next'

import infoIcon from '@/assets/info-circle.svg?raw'
// ?raw = modificateur qui permet de charger le fichier comme du simple texte brut et mets son contenu dans une variable. cela permet de personnaliser l'icône directement via le CSS
const userName = ref('')
const userMail = ref('')
const userPassword = ref('')
const userPassword2 = ref('')

// regles de validation des inputs
const USERNAME_REGEX = /^[a-zA-Z0-9]{6,15}$/
const MAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,40}$/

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
const isFormValid = computed(() => isUserNameValid.value && isMailValid.value && isPasswordValid.value && isPassword2Valid.value)


// Etat de chargement en cours(le boutton "envoyer" a été cliqué et on attend la réponse du serveur)
const submitState = ref(false)

// creer la condition pour passer chargement à true si les champs sont remplis et valides
</script>

<template>
  <BContainer class="d-flex justify-content-center align-items-center min-vh-100">
    <!-- <BRow class="justify-content-center g-4 mb-4"> -->
    <BRow>
      <form class="review-form">
        <h2 class="d-flex justify-content-center">Bienvenue sur notre site</h2>
        <h3 class="d-flex justify-content-center">Créez votre compte</h3>
<!-- INPUT USERNAME -->
        <div class="mt-4">
  <!-- Label avec icône d'information des regles-->
          <label for="userName" class="form-label d-flex align-items-center gap-1">
            <span>pseudo</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.'"
                  style="cursor: pointer; ">
            </span>
                  <!-- text-muted = couleur grise/atténuée -->
                  <!-- v-b-tooltip = Directive BootstrapVue pour rattacher une info-bulle au composant -->
                  <!-- .hover = modificateur qui indique déclenchement de l'affichage de la bulle quand la souris survole l'icône -->
                  <!-- cursor: pointer; = Change curseur en main cliquable quand passe sur icone -->
                  <!-- aria-label = Attribut pour synthèses vocales pour les personnes malvoyantes, cet attribut donne un texte explicite à lire à voix haute. -->
          </label>
    <!-- Champ de saisie -->
          <input id="userName" 
                v-model="userName" 
                class="form-control"
                @blur="userNameTouched = true"
                :class="{ 'is-invalid': userNameTouched && !isUserNameValid }" />
                  <!-- v-model="userName" lie l'input à la var const userName -->
                  <!-- class="form-control" = classe CSS de Bootstrap-->
                  <!-- validation dynamique du champ = :class="{ 'is-invalid': userName && !isUserNameValid }"  -->
                  <!-- : = la class CSS dépend d'une condition dynamique (un objet JavaScript)-->
                  <!-- 'is-invalid' =  classe Bootstrap qui affiche le champ en rouge si erreur-->
                  <!-- condition userName.length >= 6 && !isUserNameValid = champ devient rouge uniquement si les deux conditions sont vraies en même temps -->
    <!-- Message d'erreur en cas d'invalidation -->
          <div class="invalid-feedback">Le pseudo ne respecte pas les critères requis.</div>
      </div>
<!-- INPUT MAIL -->
        <div class="mt-4">
          <label for="userMail">e-mail</label>
          <input id="userMail" 
                v-model="userMail"
                class="form-control"
                @blur="mailTouched = true"
                :class="{ 'is-invalid': mailTouched && !isMailValid }" />
          <div class="invalid-feedback">l'e-mail ne respecte pas les critères requis.</div>
        </div>
<!-- INPUT PASSWORD --> 
        <div class="mt-4">
          <label for="userPassword" class="form-label d-flex align-items-center gap-1">
            <span>Mot de passe</span>
            <span v-html="infoIcon" 
                  class="info-icone"
                  v-b-tooltip.hover="'Minimum 8 caractères, Maximum 40 caractères. Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.'"
                  style="cursor: pointer; ">
            </span>
          </label>
          <input id="userPassword" v-model="userPassword" type="password"
          class="form-control"
          @blur="passwordTouched = true"
          :class="{ 'is-invalid': passwordTouched && !isPasswordValid }" />
          <div class="invalid-feedback">Le mot de passe ne respecte pas les critères requis.</div>
        </div>
<!-- 2nd INPUT PASSWORD -->
        <div class="mt-4">
          <label for="userPassword2">Confirmer le mot de passe</label>
          <input id="userPassword2" v-model="userPassword2" type="password"
          class="form-control"
          @blur="password2Touched = true"
          :class="{ 'is-invalid': password2Touched && !isPassword2Valid }" />
          <div class="invalid-feedback">Les mots de passe ne correspondent pas.</div>
        </div>
<!-- BOUTON ACCESSIBLE UNIQUEMENT SI LES CHAMPS SONT VALIDES -->
        <BButton class="mt-5" type="submit" variant="primary" :disabled="!isFormValid  || submitState">Envoyer</BButton>
            <!-- :disabled="..." = binding dynamique, Vue évalue la condition isFormValid et met à jour l’attribut disabled -->
      </form>
    </BRow>
  </BContainer>
</template>

<style scoped>
/* Le CSS de ce composant */
.review-form {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #ee8c8c;
  box-sizing: border-box;
}
.review-container {
  width: 425px;
  padding: 20px;
  border: 2px solid #d8d8d8;
  background: #fff;
}
.review-error {
  color: #b91c1c;
}
</style>
