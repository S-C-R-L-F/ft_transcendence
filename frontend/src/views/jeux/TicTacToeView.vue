<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import TicTacToeBoard from '../../components/jeux/TicTacToeBoard.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import { getCurrentUser, joinMatchmaking, getParty, cancelMatchmaking, playMove } from '../../services/jeux/TicTacToeRequests'
import type { MatchResult, RematchStatus, Party, CurrentUser, Player } from '../../services/jeux/TicTacToeTypes'

// écran actuellement à l'affichage
type Screen = 'lobby' | 'queue' | 'playing' | 'results'

// utilisé pour la fonction de retour au dashboard
const router = useRouter()
const authentificationStore = useAuthentificationStore()

const ticTacToe = useTicTacToeStore()

const screen = ref<Screen>('lobby')
const matchResult = ref<MatchResult | null>(null)
const rematchStatus = ref<RematchStatus>('idle')
const party = ref<Party | null>(null)
const currentUser = ref<CurrentUser | null>(null)

const myPlayer = computed<Player | null>(() => {
  if (currentUser.value === null || party.value === null || party.value.session === null) {
    return null
  }

  let mySlot: number | null = null

  if (party.value.player_1.id === currentUser.value.id) {
    mySlot = 1
  } else if (
    party.value.player_2 !== null &&
    party.value.player_2.id === currentUser.value.id
  ) {
    mySlot = 2
  }

  if (mySlot === null) {
    return null
  }

  if (party.value.session.x_player_slot === mySlot) {
    return 'X'
  }

  return 'O'
})

let pollingTimer: ReturnType<typeof setTimeout> | null = null
let pollingActive = false

async function pollParty(partyId: number) {
  if (!pollingActive) {
    return
  }

  try {
    const updatedParty = await getParty(partyId)

    if (!pollingActive) {
      return
    }

    party.value = updatedParty

    if (updatedParty.status === 'WAITING') {
      pollingTimer = setTimeout(() => {
        pollParty(partyId)
      }, 2000)

      return
    }

    if (updatedParty.status === 'PLAYING' && updatedParty.session !== null) {
      stopPartyPolling()

      ticTacToe.initializeGame(updatedParty)
      screen.value = 'playing'

      return
    }

    if (updatedParty.status === 'CLOSED') {
      stopPartyPolling()
      party.value = null
      screen.value = 'lobby'
    }
  } catch (error) {
    console.error('Erreur pendant le matchmaking:', error)

    stopPartyPolling()
    party.value = null
    screen.value = 'lobby'
  }
}

function stopPartyPolling() {
  pollingActive = false

  if (pollingTimer !== null) {
    clearTimeout(pollingTimer)
    pollingTimer = null
  }
}

function startPartyPolling(partyId: number) {
  stopPartyPolling()
  pollingActive = true

  pollParty(partyId)
}

// retourner au dashboard
function backToDashboard() {
  router.push({ name: 'dashboard' })
}

// entrer dans la file d'attente
async function findMatch() {
  stopPartyPolling()

  matchResult.value = null
  rematchStatus.value = 'idle'
  party.value = null
  currentUser.value = null
  screen.value = 'queue'

  try {
    currentUser.value = await getCurrentUser()
    party.value = await joinMatchmaking()
    console.log('Party received:', party.value)

    startPartyPolling(party.value.id)
  } catch (error) {
    console.error('Erreur matchmaking:', error)
    party.value = null
    currentUser.value = null
    screen.value = 'lobby'
  }
}

// démarrer une partie démo -> fonction temporaire avant le branchement back
// function startDemoMatch() {
//   matchResult.value = null
//   rematchStatus.value = 'idle'
//   ticTacToe.resetGame()
//   screen.value = 'playing'
// }

async function handlePlayMove(position: number) {
  if (party.value === null || party.value.session === null) {
    return
  }

  const sessionId = party.value.session.id

  try {
    const updatedParty = await playMove(sessionId, position)

    party.value = updatedParty

    if (updatedParty.session !== null) {
      ticTacToe.initializeGame(updatedParty)

      if (updatedParty.session.status === 'FINISHED') {
        const result: MatchResult = {
          winner: ticTacToe.winner,
          winnerName: ticTacToe.winnerName,
          isDraw: ticTacToe.isDraw,
        }

        finishMatch(result)
      }
    }
  } catch (error) {
    console.error('Erreur pendant le coup:', error)
  }
}

// afficher le résultat de la partie
function finishMatch(result: MatchResult) {
  matchResult.value = result
  rematchStatus.value = 'idle'
}

// demander une revanche
function requestRematch() {
  rematchStatus.value = 'pending'
}

// retourner au menu principal
function backToLobby() {
  matchResult.value = null
  rematchStatus.value = 'idle'
  screen.value = 'lobby'
}

// quitter la file d'attente
async function cancelSearch() {
  stopPartyPolling()

  try {
    await cancelMatchmaking()
  } catch (error) {
    console.error('Erreur pendant l’annulation:', error)
  }
  party.value = null
  currentUser.value = null
  screen.value = 'lobby'
}

// Arrête le polling quand on quitte la page
onUnmounted(() => {
  stopPartyPolling()
})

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
        En attente d'un adversaire...
      </p>

      <!-- <button class="primary-button" @click="startDemoMatch">
        lancer partie démo
      </button> -->

      <button class="secondary-button" @click="cancelSearch">
        Annuler la recherche
      </button>
    </section>

    <!-- Écran 3 : Partie en cours ou terminée -->
    <section v-else-if="screen === 'playing'" class="panel game-panel">
      
    <TicTacToeBoard
      v-if="myPlayer !== null"
      :my-player="myPlayer"
      :match-result="matchResult"
      :rematch-status="rematchStatus"
      @play-move="handlePlayMove"
      @request-rematch="requestRematch"
      @back-to-lobby="backToLobby"
    />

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