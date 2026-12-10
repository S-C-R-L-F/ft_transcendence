<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import TicTacToeBoard from '../../components/jeux/TicTacToeBoard.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import BackLink from '../../components/site/BackLink.vue'
import { getCurrentUser, joinMatchmaking, getParty, cancelMatchmaking, playMove, leaveParty, requestPartyRematch, sendHeartbeat } from '../../services/jeux/TicTacToeRequests'
import type { MatchResult, RematchStatus, Party, CurrentUser, Player } from '../../services/jeux/TicTacToeTypes'

type Screen = 'lobby' | 'queue' | 'playing'

const ticTacToe = useTicTacToeStore()

const screen = ref<Screen>('lobby')
const matchResult = ref<MatchResult | null>(null)
const rematchStatus = ref<RematchStatus>('idle')
const isRematchRequesting = ref(false)
const party = ref<Party | null>(null)
const currentUser = ref<CurrentUser | null>(null)
const errorMessage = ref('')
const authentificationStore = useAuthentificationStore()

const myPlayer = computed<Player | null>(() => {
  if (currentUser.value === null || party.value === null || party.value.session === null)
    return null

  let mySlot: number | null = null

  if (party.value.player_1.id === currentUser.value.id)
    mySlot = 1
  else if (party.value.player_2 !== null && party.value.player_2.id === currentUser.value.id)
    mySlot = 2

  if (mySlot === null)
    return null

  if (party.value.session.x_player_slot === mySlot)
    return 'X'

  return 'O'
})

let pollingTimer: ReturnType<typeof setTimeout> | null = null
let pollingActive = false
let pollingRetryDelay = 2000
let pollingGeneration = 0
const MAX_POLLING_RETRY_DELAY = 15000
let currentSessionId: number | null = null
let finishedSessionId: number | null = null
let matchmakingRequestId = 0
let isUnmounted = false

function getRequestErrorMessage(error: unknown, fallback: string): string {
  if (
    error instanceof Error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.message
  )
    return error.message

  return fallback
}

async function pollParty(partyId: number)
{
  const generation = pollingGeneration

  if (!pollingActive)
    return

  
  try
  {
    const updatedParty = await getParty(partyId)

    if (!pollingActive || generation !== pollingGeneration  || party.value?.id !== partyId)
      return

    if (
      currentSessionId !== null &&
      updatedParty.session !== null &&
      updatedParty.session.id < currentSessionId
    )
      return

    pollingRetryDelay = 2000
    party.value = updatedParty

    if (updatedParty.session !== null)
    {
      const session = updatedParty.session

      if (currentSessionId !== null && currentSessionId !== session.id)
      {
        matchResult.value = null
        rematchStatus.value = 'idle'
      }

      currentSessionId = session.id

      if (session.status === 'FINISHED')
      {
        stopHeartbeat()
        ticTacToe.initializeGame(updatedParty)
        if (finishedSessionId !== session.id)
        {
          handleFinishedGame(updatedParty)
          finishedSessionId = session.id
        }

        if (updatedParty.status === 'CLOSED')
        {
          stopPartyPolling()
          return
        }

        pollingTimer = setTimeout(() => {
          pollParty(partyId)
        }, 2000)

        return
      }
    }

    if (updatedParty.status === 'WAITING')
    {
      pollingTimer = setTimeout(() => {
        pollParty(partyId)
      }, 2000)
      return
    }

    if (updatedParty.status === 'PLAYING' && updatedParty.session !== null)
    {
      ticTacToe.initializeGame(updatedParty)
      screen.value = 'playing'

      if (updatedParty.session.status === 'RUNNING')
        startHeartbeat(partyId)

      pollingTimer = setTimeout(() => {
        pollParty(partyId)
      }, 2000)

      return
    }

    if (updatedParty.status === 'CLOSED')
    {
      stopPartyPolling()
      party.value = null
      currentSessionId = null
      finishedSessionId = null
      screen.value = 'lobby'
      return
    }
  
  }
  
  catch (error)
  {
    if (!pollingActive || generation !== pollingGeneration || party.value?.id !== partyId)
      return

    if (error instanceof Error && 'status' in error && typeof error.status === 'number')
    {
      const status = error.status

      if (status === 401 || status === 403 || status === 404)
      {
        stopPartyPolling()
        party.value = null
        currentSessionId = null
        finishedSessionId = null
        screen.value = 'lobby'
        return
      }
    }

    pollingTimer = setTimeout(() => {
      pollParty(partyId)
    }, pollingRetryDelay)

    pollingRetryDelay = Math.min(
      pollingRetryDelay * 2,
      MAX_POLLING_RETRY_DELAY,
    )
  }
}

function stopPartyPolling()
{
  pollingGeneration++
  pollingActive = false

  if (pollingTimer !== null)
  {
    clearTimeout(pollingTimer)
    pollingTimer = null
  }
  stopHeartbeat()
}

function startPartyPolling(partyId: number)
{
  if (isUnmounted)
    return

  stopPartyPolling()
  pollingRetryDelay = 2000
  pollingActive = true
  startHeartbeat(partyId)
  pollParty(partyId)
}

let heartbeatTimer: ReturnType<typeof setInterval> | null = null

function startHeartbeat(partyId: number)
{
  if (heartbeatTimer !== null)
    return

  async function sendHeartbeatSafely()
  {
    try
    {
      await sendHeartbeat(partyId)
    }
    catch
    {
      //Heartbeat retries 10s later
    }
  }

  sendHeartbeatSafely()

  heartbeatTimer = setInterval(() => {
    sendHeartbeatSafely()
  }, 10000)
}

function stopHeartbeat()
{
  if (heartbeatTimer !== null)
  {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

async function findMatch()
{
  const requestId = ++matchmakingRequestId
  stopPartyPolling()

  errorMessage.value = ''
  matchResult.value = null
  rematchStatus.value = 'idle'
  party.value = null
  currentUser.value = null
  currentSessionId = null
  finishedSessionId = null
  screen.value = 'queue'

  try {
    const user = await getCurrentUser()

    if (requestId !== matchmakingRequestId)
      return

    currentUser.value = user

    const newParty = await joinMatchmaking()

    // The user may have cancelled while the matchmaking request was pending.
    if (requestId !== matchmakingRequestId) {
      try {
        await cancelMatchmaking(newParty.id)
      }
      catch {
        // The party could not be cancelled automatically.
      }
      return
    }

    party.value = newParty
    startPartyPolling(newParty.id)
  }
  catch (error)
  {
    if (requestId !== matchmakingRequestId)
      return

    errorMessage.value = getRequestErrorMessage(
      error,
      'Impossible de trouver une partie.',
    )
    party.value = null
    currentUser.value = null
    screen.value = 'lobby'
  }
}

async function handlePlayMove(position: number)
{
  if (party.value === null || party.value.session === null)
    return

  errorMessage.value = ''
  const partyId = party.value.id
  const sessionId = party.value.session.id

  try
  {
    const updatedParty = await playMove(sessionId, position)

    if (party.value?.id !== partyId || currentSessionId !== sessionId || screen.value !== 'playing')
      return

    party.value = updatedParty

    if (updatedParty.session !== null)
    {
      ticTacToe.initializeGame(updatedParty)

      if (updatedParty.session.status === 'FINISHED')
      {
        stopHeartbeat()
        handleFinishedGame(updatedParty)
        finishedSessionId = updatedParty.session.id
      }
    }
  }
  catch (error)
  {
    errorMessage.value = getRequestErrorMessage(
      error,
      'Impossible de jouer ce coup. La partie va être actualisée.',
    )
  }
}

function finishMatch(result: MatchResult)
{
  matchResult.value = result
  rematchStatus.value = 'idle'
}

function handleFinishedGame(updatedParty: Party)
{
  const session = updatedParty.session

  if (session === null)
    return

  const result: MatchResult = {
    winner: null,
    winnerName: null,
    isDraw: false,
  }

  if (session.result === 'DRAW')
    result.isDraw = true
  else if ( session.result === 'X_WIN' || session.result === 'O_WIN' || session.result === 'FORFEIT')
  {
    if (session.winner_slot === 1)
      result.winnerName = updatedParty.player_1.username
    else if (session.winner_slot === 2 && updatedParty.player_2 !== null)
      result.winnerName = updatedParty.player_2.username

    if (session.winner_slot === session.x_player_slot)
      result.winner = 'X'
    else if (session.winner_slot !== null)
      result.winner = 'O'
  }
  finishMatch(result)
}

function applyStartedRematch(updatedParty: Party, previousSessionId: number): boolean
{
  if (
    updatedParty.status !== 'PLAYING' ||
    updatedParty.session === null ||
    updatedParty.session.id === previousSessionId
  )
    return false

  party.value = updatedParty
  matchResult.value = null
  rematchStatus.value = 'idle'
  currentSessionId = updatedParty.session.id
  finishedSessionId = null

  ticTacToe.initializeGame(updatedParty)
  screen.value = 'playing'
  startHeartbeat(updatedParty.id)

  return true
}

async function requestRematch()
{
  if (party.value === null || isRematchRequesting.value)
    return

  const partyId = party.value.id
  const previousSessionId = party.value.session?.id

  if (previousSessionId === undefined)
    return

  isRematchRequesting.value = true
  errorMessage.value = ''

  try
  {
    const updatedParty = await requestPartyRematch(partyId)

    if (party.value?.id !== partyId || screen.value !== 'playing')
      return

    // Polling may already have detected the new session.
    if (party.value.session?.id !== previousSessionId)
      return

    if (applyStartedRematch(updatedParty, previousSessionId))
      return

    if (updatedParty.status === 'REMATCH')
    {
      party.value = updatedParty
      rematchStatus.value = 'pending'
    }
  }
  catch (error)
  {
    try
    {
      // Check whether the opponent already started the rematch.
      const latestParty = await getParty(partyId)

      if (party.value?.id !== partyId || screen.value !== 'playing')
        return

      // Do not overwrite a newer session received through polling.
      if (party.value.session?.id !== previousSessionId)
        return

      if (applyStartedRematch(latestParty, previousSessionId))
        return

      const myRematchRequest = currentUser.value?.id === latestParty.player_1.id
        ? latestParty.player_1_wants_rematch
        : latestParty.player_2_wants_rematch
          
      if (latestParty.status === 'REMATCH' && myRematchRequest)
      {
        party.value = latestParty
        rematchStatus.value = 'pending'
        return
      }
    }
    catch
    {
      // Keep the original rematch error if the party cannot be refreshed.
    }

    errorMessage.value = getRequestErrorMessage(
      error,
      'Impossible de demander une revanche.',
    )
  }
  finally
  {
    isRematchRequesting.value = false
  }
}

async function backToLobby()
{
  errorMessage.value = ''
  stopPartyPolling()

  try
  {
    if (party.value !== null && party.value.status !== 'CLOSED')
      await leaveParty(party.value.id)
  }
  catch (error)
  {
    errorMessage.value = getRequestErrorMessage(
      error,
      'Impossible de quitter correctement la partie.',
    )

    if (party.value !== null)
      startPartyPolling(party.value.id)

    return
  }

  matchResult.value = null
  rematchStatus.value = 'idle'
  party.value = null
  currentUser.value = null
  currentSessionId = null
  finishedSessionId = null
  screen.value = 'lobby'
}

async function cancelSearch()
{
  ++matchmakingRequestId
  errorMessage.value = ''
  stopPartyPolling()

  try
  {
    if (party.value !== null)
      await cancelMatchmaking(party.value.id)
  }
  catch (error)
  {
    errorMessage.value = getRequestErrorMessage(
      error,
      'Impossible d’annuler la recherche.',
    )

    if (party.value !== null)
      startPartyPolling(party.value.id)

    return
  }
  party.value = null
  currentUser.value = null
  currentSessionId = null
  finishedSessionId = null
  screen.value = 'lobby'
}

onUnmounted(() => {
  isUnmounted = true
  ++matchmakingRequestId
  stopPartyPolling()
})

</script>

<template>
  <div class="game-page">
    <nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3 py-1 px-3 mb-2">
      <BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
        {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
      </BackLink>
    </nav>

    <main class="page">
      <!-- Screen 1 : Rule and Matchmaking -->
      <section v-if="screen === 'lobby'" class="panel">
        <p
          v-if="errorMessage"
          class="text-danger text-center"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <h1>TIC TAC TOE</h1>

        <p class="intro">
          Défiez un autre joueur dans une partie classique de morpion.
        </p>

        <h2>Règles du jeu</h2>

        <ul class="rules">
          <li>Les joueurs placent chacun à son tour un X et un O sur la grille.</li>
          <li>Le premier joueur à aligner trois symboles horizontalement, verticalement ou en diagonale remporte la partie.</li>
          <li>Si les neuf cases sont remplies sans qu'aucun joueur ne gagne, la partie se termine par un match nul.</li>
        </ul>

        <button class="game-action-button" @click="findMatch">
          Trouver une partie
        </button>

      </section>

      <!-- Screen 2 : Matchmaking queue -->
      <section v-else-if="screen === 'queue'" class="panel">
        <p
          v-if="errorMessage"
          class="text-danger text-center"
          role="alert"
        >
          {{ errorMessage }}
        </p>
        <h1>Recherche d'une partie</h1>

        <p class="intro">
          Vous êtes dans la file d'attente.
        </p>

        <p class="notice">
          En attente d'un adversaire...
        </p>

        <button class="game-action-button" @click="cancelSearch">
          Annuler la recherche
        </button>
      </section>

      <!-- Screen 3 : Game board -->
      <section v-else-if="screen === 'playing'" class="panel game-panel">
        <p
          v-if="errorMessage"
          class="text-danger text-center"
          role="alert"
        >
          {{ errorMessage }}
        </p>
      <TicTacToeBoard
        v-if="myPlayer !== null"
        :my-player="myPlayer"
        :match-result="matchResult"
        :rematch-status="rematchStatus"
        :rematch-requesting="isRematchRequesting"
        @play-move="handlePlayMove"
        @request-rematch="requestRematch"
        @back-to-lobby="backToLobby"
      />

      <p v-else class="text-danger text-center" role="alert">
        Impossible de récupérer les informations de la partie.
      </p>
      <button
      class="game-action-button"
      @click="backToLobby"
      >
      Quitter la partie
      </button>
      </section>
    </main>
  </div>
</template>

<style scoped>
.game-page {
  --page-bg: #e6965c;
  --card-bg: #000000;
  --card-border: #f1721d;

  min-height: 100%;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  background: var(--page-bg);
  color: #212529;
}

.page {
  flex-grow: 1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 2rem 1rem;
}

.panel {
  width: min(100%, 560px);
  padding: 2rem;
  border: 1px solid var(--card-border);
  border-radius: 20px;
  background: var(--card-bg);
  color: #c9e8ff;
}

.panel h1,
.panel h2 {
  color: #8ecbff;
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
  border: 1px solid #248bdf;
  border-radius: 0.5rem;
  background: #e8f3ff;
  color: #174a73;
  line-height: 1.6;
}

.game-action-button {
  display: block;
  width: 100%;
  margin-top: 1rem;
  padding: 0.8rem 1rem;
  border: 1px solid #248bdf;
  border-radius: 12px;
  background: transparent;
  color: #248bdf;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.game-action-button:hover {
  background: #248bdf;
  color: #ffffff;
}

.game-action-button:focus-visible {
  outline: 3px solid #8ecbff;
  outline-offset: 3px;
}

.game-panel {
  padding: 0.5rem;
}
</style>