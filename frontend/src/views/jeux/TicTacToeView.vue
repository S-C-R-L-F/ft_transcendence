<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import TicTacToeBoard from '../../components/jeux/TicTacToeBoard.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import type { MatchResult } from '../../services/jeux/TicTacToeTypes'

// écran actuellement à l'affichage
type Screen = 'lobby' | 'queue' | 'playing' | 'results'

// utilisé pour la fonction de retour au dashboard
const router = useRouter()
const authentificationStore = useAuthentificationStore()

const ticTacToe = useTicTacToeStore()

const screen = ref<Screen>('lobby')
const matchResult = ref<MatchResult | null>(null)

// retourner au dashboard
function backToDashboard() {
  router.push({ name: 'dashboard' })
}

// entrer dans la file d'attente
function findMatch() {
  matchResult.value = null
  screen.value = 'queue'
}

// démarrer une partie démo -> fonction temporaire avant le branchement back
function startDemoMatch() {
  matchResult.value = null
  ticTacToe.resetGame()
  screen.value = 'playing'
}

// afficher le résultat de la partie
function finishMatch(result: MatchResult) {
  matchResult.value = result
}

// demander une revanche
function requestRematch() {
  matchResult.value = null
  screen.value = 'queue'
}

// retourner au menu principal
function backToLobby() {
  matchResult.value = null
  screen.value = 'lobby'
}

// quitter la file d'attente
function cancelSearch() {
  screen.value = 'lobby'
}
</script>

<template>
  <nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
    <BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
      {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
    </BackLink>
  </nav>
  <main class="page">
    <!-- Écran 1 : Avant la partie -->
    <section v-if="screen === 'lobby'" class="panel">
      <h1>Morpion</h1>

      <p class="intro">
        Défiez un autre joueur dans une partie classique de morpion.
      </p>

      <h2>Règles du jeu</h2>

      <ul class="rules">
        <li>Les joueurs placent chacun à son tour un X et un O sur la grille.</li>
        <li>Le premier joueur à aligner trois symboles horizontalement, verticalement ou en diagonale remporte la partie.</li>
        <li>Si les neuf cases sont remplies sans qu'aucun joueur ne gagne, la partie se termine par un match nul.</li>
      </ul>

      <button class="primary-button" @click="findMatch">
        Trouver une partie
      </button>

      <button class="secondary-button" @click="backToDashboard">
        Retour au dashboard
      </button>
    </section>

    <!-- Écran 2 : File d'attente -->
    <section v-else-if="screen === 'queue'" class="panel">
      <h1>Recherche d'une partie</h1>

      <p class="intro">
        Vous êtes dans la file d'attente.
      </p>

      <p class="notice">
        Ne fait rien pour le moment, il faut lancer la partie démo pour tester le jeu
      </p>

      <button class="primary-button" @click="startDemoMatch">
        lancer partie démo
      </button>

      <button class="secondary-button" @click="cancelSearch">
        Annuler la recherche
      </button>
    </section>

    <!-- Écran 3 : Partie en cours ou terminée -->
    <section v-else-if="screen === 'playing'" class="panel game-panel">
      <!-- Le plateau reste affiché même après la fin de la partie -->
      <TicTacToeBoard @finished="finishMatch" />

      <!-- Afficher le résultat sous le plateau -->
      <div
        v-if="matchResult !== null"
        class="match-result"
        aria-live="polite"
      >
        <h2>Partie terminée</h2>

        <p v-if="matchResult.isDraw" class="result">
          Match nul !
        </p>

        <p v-else class="result">
          {{ matchResult.winnerName }} a gagné !
        </p>

        <p class="intro">
          Envie de rejouer une partie ?
        </p>

        <button class="primary-button" @click="requestRematch">
          Demander une revanche
        </button>

        <button class="secondary-button" @click="backToLobby">
          Retour au menu
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.page {
  min-height: 80vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 2rem 1rem;
}

.panel {
  width: min(100%, 480px);
  padding: 2rem;
  border: 1px solid #d1d5db;
  border-radius: 1rem;
  background: #ffffff;
  color: #1f2937;
  box-shadow: 0 4px 12px rgb(0 0 0 / 5%);
}

h1 {
  margin-top: 0;
  text-align: center;
}

h2 {
  margin-top: 1.5rem;
}

.intro {
  line-height: 1.6;
  text-align: center;
}

.rules {
  padding-left: 1.5rem;
  line-height: 1.8;
}

.notice {
  margin: 1.5rem 0;
  padding: 1rem;
  border-radius: 0.5rem;
  background: #f3f4f6;
  line-height: 1.6;
}

.result {
  text-align: center;
  font-size: 1.5rem;
}

.primary-button,
.secondary-button {
  display: block;
  width: 100%;
  margin-top: 1rem;
  padding: 0.8rem 1rem;
  border: none;
  border-radius: 0.5rem;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.primary-button {
  background: #1f2937;
  color: #ffffff;
}

.primary-button:hover {
  background: #374151;
}

.secondary-button {
  background: #e5e7eb;
  color: #1f2937;
}

.secondary-button:hover {
  background: #d1d5db;
}

.primary-button:focus-visible,
.secondary-button:focus-visible {
  outline: 3px solid #64748b;
  outline-offset: 3px;
}

.game-panel {
  padding: 0.5rem;
}
</style>