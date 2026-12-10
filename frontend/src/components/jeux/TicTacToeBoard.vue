<script setup lang="ts">
import { computed } from 'vue'
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import DefaultAvatar from '@/assets/site/Avatar/AvatarJeton.svg'
import type { Cell, MatchResult, Player, RematchStatus } from '../../services/jeux/TicTacToeTypes'

const game = useTicTacToeStore()
const defaultAvatar = DefaultAvatar

function getPlayerAvatar(player: Player): string
{
  const avatar = game.playerAvatars[player]

  if (avatar === null || avatar === '')
    return defaultAvatar

  return avatar
}

const props = defineProps<{
  myPlayer: Player
  matchResult: MatchResult | null
  rematchStatus: RematchStatus
  rematchRequesting: boolean
}>()

const opponentName = computed(() => {
  if (props.myPlayer === 'X')
    return game.playerNames.O

  return game.playerNames.X
})

const emit = defineEmits<{
  playMove: [position: number]
  requestRematch: []
  backToLobby: []
}>()

function play(index: number)
{
  if (game.board[index] !== null || game.gameOver)
    return

  if (game.currentPlayer !== props.myPlayer)
    return

  emit('playMove', index)
}

function requestRematch()
{
  emit('requestRematch')
}

function backToLobby()
{
  emit('backToLobby')
}

function getCellLabel(index: number, cell: Cell): string
{
  if (cell === null)
    return `Case ${index + 1}, vide`

  return `Case ${index + 1}, ${cell}`
}
</script>

<template>
  <section class="game">
    <!-- Players informations -->
    <div class="players">
      <div
        class="player-card player-x"
        :class="{ active: game.currentPlayer === 'X' && !game.gameOver }"
      >
        <div class="avatar">
          <img
            :src="getPlayerAvatar('X')"
            :alt="`Avatar de ${game.playerNames.X}`"
          />
        </div>

        <span class="player-name">{{ game.playerNames.X }}</span>
      </div>

      <div
        class="player-card player-o"
        :class="{ active: game.currentPlayer === 'O' && !game.gameOver }"
      >
        <div class="avatar">
          <img
            :src="getPlayerAvatar('O')"
            :alt="`Avatar de ${game.playerNames.O}`"
          />
        </div>

        <span class="player-name">{{ game.playerNames.O }}</span>
      </div>
    </div>

   <!-- Game result -->
  <div
    v-if="props.matchResult !== null"
    class="match-result"
    aria-live="polite"
  >
    <h2>Partie terminée</h2>
    <p v-if="props.matchResult.isDraw" class="result">
      Match nul !
    </p>
    <p v-else class="result">
      {{ props.matchResult.winnerName }} a gagné !
    </p>
    <!-- Waiting for opponent response -->
    <p v-if="props.rematchStatus === 'pending'" class="rematch-message">
      En attente de la réponse de {{ opponentName }}...
    </p>

    <!-- Opponent has left -->
    <p v-else-if="props.rematchStatus === 'opponent-left'" class="rematch-message">
      Votre adversaire a quitté la partie.
    </p>

    <!-- Available actions while no actions are queued -->
    <template v-else>
    <p class="intro">
      Envie de rejouer une partie ?
    </p>
    <button class="game-primary-button" :disabled="props.rematchRequesting" @click="requestRematch">
      Demander une revanche
    </button>
  </template>

    <button class="game-secondary-button" @click="backToLobby">
      Retour au menu
    </button>
  </div>

  <!-- Turn message -->
<div v-if="!game.gameOver" class="turn-info">
  <p class="status">
    <span v-if="game.currentPlayer === props.myPlayer">
      Votre tour
    </span>

    <span v-else>
      Au tour de l'adversaire
    </span>
  </p>
</div>
    <!-- Board -->
    <div class="board" role="group" aria-label="Grille de morpion">
      <button
        v-for="(cell, index) in game.board"
        :key="index"
        class="cell"
        :class="{
          'cell-x': cell === 'X',
          'cell-o': cell === 'O',
          'winning-cell': game.isWinningCell(index)
        }"
        :aria-label="getCellLabel(index, cell)"
        :disabled="cell !== null || game.gameOver || game.currentPlayer !== props.myPlayer"
        @click="play(index)"
      >
        {{ cell }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.game {
  width: min(100%, 420px);
  margin: 2rem auto;
  padding: 1.5rem;
  text-align: center;
}

.players {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.player-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 0.5rem;
  border: 2px solid #444444;
  border-radius: 0.75rem;
  background: #171717;
  color: #ffffff;
  transition: border-color 0.2s, background-color 0.2s;
}

.player-card.player-x {
  border-color: #ff3b81;
}

.player-card.player-o {
  border-color: #ffd400;
}

.player-card.player-x.active {
  background: #351323;
  border-color: #ff3b81;
}

.player-card.player-o.active {
  background: #352f0c;
  border-color: #ffd400;
}

.player-card.player-x .player-name {
  color: #ff3b81;
}

.player-card.player-o .player-name {
  color: #ffd400;
}

.avatar {
  width: 64px;
  height: 64px;
  flex: 0 0 64px;
  border-radius: 50%;
  overflow: hidden;
}

.avatar img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.player-name {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.player-card span:last-child {
  font-size: 0.85rem;
  font-weight: 600;
}

.match-result {
  margin-bottom: 1.5rem;
  padding: 1rem;
  border: 1px solid #248bdf;
  border-radius: 0.75rem;
  background: #171717;
  color: #c9e8ff;
  text-align: center;
}

.match-result h2 {
  margin: 0 0 0.5rem;
  color: #8ecbff;
}

.result {
  margin: 0 0 1rem;
  font-size: 1.2rem;
  font-weight: 700;
}

.intro {
  margin: 0.5rem 0;
  line-height: 1.6;
}

.game-primary-button,
.game-secondary-button {
  display: block;
  width: 100%;
  margin-top: 0.75rem;
  padding: 0.8rem 1rem;
  border: 1px solid #248bdf;
  border-radius: 0.75rem;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.game-primary-button {
  background: #248bdf;
  color: #ffffff;
}

.game-primary-button:hover {
  background: #1769aa;
  border-color: #1769aa;
}

.game-primary-button:disabled {
  opacity: 0.6;
  cursor: wait;
}

.game-secondary-button {
  background: #171717;
  color: #248bdf;
}

.game-secondary-button:hover {
  background: #102a43;
  color: #8ecbff;
}

.game-primary-button:focus-visible,
.game-secondary-button:focus-visible {
  outline: 3px solid #8ecbff;
  outline-offset: 3px;
}

.turn-info {
  margin-bottom: 1.5rem;
  text-align: center;
  color: #8ecbff;
}

.status {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
}

.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
}

.cell {
  aspect-ratio: 1;
  border: 2px solid #248bdf;
  border-radius: 0.75rem;
  background: #171717;
  color: #c9e8ff;
  font-size: clamp(2rem, 10vw, 3.5rem);
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s, border-color 0.2s;
}

.cell:disabled {
  cursor: default;
}

.cell-x {
  color: #ff3b81;
}

.cell-o {
  color: #ffd400;
}

.cell:focus-visible {
  outline: 3px solid #8ecbff;
  outline-offset: 3px;
}

.cell.winning-cell {
  background-color: #16466b;
  border-color: #8ecbff;
  box-shadow: 0 0 8px rgba(36, 139, 223, 0.5);
}

.rematch-message {
  margin: 1rem 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.5;
}

</style>