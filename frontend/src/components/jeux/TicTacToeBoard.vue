<script setup lang="ts">
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import type { Cell, MatchResult, Player } from '../../services/jeux/TicTacToeTypes'

// Joueur contrôlé par cet utilisateur (temporaire)
const myPlayer: Player = 'X'

const game = useTicTacToeStore()

const emit = defineEmits<{
  finished: [result: MatchResult]
}>()

// Transmet le coup au store et informe le parent si la partie est terminée
function play(index: number) {
  const result = game.play(index)

  if (result !== null) {
    emit('finished', result)
  }
}

// Récupère la première lettre du pseudo
function getInitial(name: string): string {
  if (name.length === 0) {
    return '?'
  }

  return name.charAt(0).toUpperCase()
}

// Définit le label d'accessibilité de chaque case
function getCellLabel(index: number, cell: Cell): string {
  if (cell === null) {
    return `Case ${index + 1}, vide`
  }

  return `Case ${index + 1}, ${cell}`
}
</script>

<template>
  <section class="game">
    <!-- Informations des joueurs -->
    <div class="players">
      <div
  class="player-card player-x"
  :class="{ active: game.currentPlayer === 'X' && !game.gameOver }"
>
  <div class="avatar">
    {{ getInitial(game.playerNames.X) }}
  </div>

  <span class="player-name">{{ game.playerNames.X }}</span>
</div>

<div
  class="player-card player-o"
  :class="{ active: game.currentPlayer === 'O' && !game.gameOver }"
>
  <div class="avatar">
    {{ getInitial(game.playerNames.O) }}
  </div>

  <span class="player-name">{{ game.playerNames.O }}</span>
</div>
    </div>

    <!-- Tour et compte à rebours -->
    <div class="turn-info">
  <p v-if="!game.gameOver" class="status">
    <span v-if="game.currentPlayer === myPlayer">
      Votre tour
    </span>

    <span v-else>
      Au tour de l'adversaire
    </span>
  </p>

  <p v-else class="status">
    Partie terminée
  </p>

  <p class="timer-label">
    Temps restant
  </p>

  <p class="timer">
    {{ game.remainingTime }} secondes
  </p>
</div>

    <!-- Plateau -->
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
        :disabled="cell !== null || game.gameOver"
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
  border: 2px solid #d1d5db;
  border-radius: 0.75rem;
  background: #f9fafb;
  transition: border-color 0.2s, background-color 0.2s;
}

.player-card.active {
  border-color: #2563eb;
  background: #eff6ff;
}

.player-card.player-o.active {
  border-color: #db2777;
  background: #fdf2f8;
}

.avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #2563eb;
  color: white;
  font-size: 1.3rem;
  font-weight: 700;
}

.player-o .avatar {
  background: #db2777;
}

.player-name {
  font-weight: 700;
  overflow-wrap: anywhere;
}

.player-card span:last-child {
  font-size: 0.85rem;
  font-weight: 600;
}

.turn-info {
  margin-bottom: 1.5rem;
  text-align: center;
}

.status {
  margin: 0 0 0.4rem;
  font-size: 1.1rem;
  font-weight: 600;
}

.timer {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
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
  border: 2px solid #d1d5db;
  border-radius: 0.75rem;
  background: #ffffff;
  color: #1f2937;
  font-size: clamp(2rem, 10vw, 3.5rem);
  font-weight: 700;
  cursor: pointer;
}

.cell:disabled {
  cursor: default;
}

.cell-x {
  color: #2563eb;
}

.cell-o {
  color: #db2777;
}

.cell:focus-visible {
  outline: 3px solid #64748b;
  outline-offset: 3px;
}

.cell.winning-cell {
  background-color: #dcfce7;
  border-color: #16a34a;
  box-shadow: 0 0 8px rgba(22, 163, 74, 0.4);
}

.timer-label {
  margin: 0;
  font-size: 0.9rem;
  color: #6b7280;
}

.timer {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

</style>