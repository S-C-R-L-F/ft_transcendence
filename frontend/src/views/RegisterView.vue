<script setup>
import { ref } from 'vue'

const name = ref('')
const review = ref('')
const rating = ref(null)
</script>


<!-- <template>
  <div class="container py-5">
    <h1>Inscription</h1>
  </div>
</template> -->



<template>
    <BContainer class="d-flex justify-content-center align-items-center min-vh-100">
      <!-- <BRow class="justify-content-center g-4 mb-4"> -->
        <Brow>
          <form class="review-form">
            <h2>Bienvenue sur notre site</h2>
            
            <h3>Créez votre compte</h3>
            
            <label for="name">Nom</label>
          <input id="name" v-model.trim="name">
          
          <label for="Surname">Prénom</label>
          <input id="Surname" v-model.trim="Surname">
          
          <label for="username">pseudo</label>
          <input id="username" v-model.trim="username">
          
          <label for="mail">e-mail</label>
          <input id="mail" v-model.trim="mail">
          
          <label for="password">Mot de passe</label>
          <input id="password" v-model="password" type="password">
          
          <label for="password">Confirmer le mot de passe</label>
          <input id="password" v-model="password" type="password">
          
          <!-- <label for="review">Avis</label>
          <textarea id="review" v-model="review"></textarea>
          
          <label for="rating">Note</label>
          <select id="rating" v-model.number="rating">
            <option disabled :value="null">Choisir une note</option>
            <option>5</option>
            <option>4</option>
            <option>3</option>
            <option>2</option>
            <option>1</option>
          </select> -->
          
          <button class="button" type="submit">Envoyer</button>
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

