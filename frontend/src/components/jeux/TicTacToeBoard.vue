<script setup lang="ts">
import { useTicTacToeStore } from '../../stores/jeux/TicTacToe'
import type { Cell, MatchResult } from '../../services/jeux/TicTacToeTypes'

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
    <h1>Morpion</h1>

    <div class="players">
      <label for="player-x">
        Joueur X
        <input
          id="player-x"
          v-model="game.playerNames.X"
          placeholder="Joueur 1"
        />
      </label>

      <label for="player-o">
        Joueur O
        <input
          id="player-o"
          v-model="game.playerNames.O"
          placeholder="Joueur 2"
        />
      </label>
    </div>

    <p v-if="!game.gameOver" class="status" aria-live="polite">
      {{ game.status }}
    </p>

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
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
}

.players label {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.4rem;
  text-align: left;
  font-weight: 600;
}

.players input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 0.5rem;
  font: inherit;
}

.status {
  min-height: 1.5rem;
  margin-bottom: 1.25rem;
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

</style>