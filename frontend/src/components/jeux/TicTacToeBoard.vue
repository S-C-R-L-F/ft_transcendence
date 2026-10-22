<script setup lang="ts">
import { ref, computed } from 'vue'


// 2 fonctions utilisées sont ref et computed
// ref attribut le satut dynamique a une variable, càd qu'elle peut changer en tps reel et afficher sa vrai valeur
// computed est un calcul dynamique, càd que si un variable du calcul est changé le resultat est recalculé directement
type Player = 'X' | 'O'
type Cell = Player | null

const board = ref<Cell[]>(Array(9).fill(null))
const currentPlayer = ref<Player>('X')

const playerNames = ref<Record<Player, string>>({
  X: 'Toto',
  O: 'Jojo',
})

const winningLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

// fonction pour def le gagnant
const winner = computed<Player | null>(() => {
  for (const line of winningLines) {
    const [a, b, c] = line
    const mark = board.value[a]

    if (mark !== null) {
      if (mark === board.value[b] && mark === board.value[c]) {
        return mark
      }
    }
  }

  return null
})

// fonction de check de match nul
const isDraw = computed(() => {
  if (winner.value !== null) {
    return false
  }

  return board.value.every((cell) => cell !== null)
})

// fonction de check de partie en cours
const gameOver = computed(() => {
  if (winner.value !== null) {
    return true
  }

  if (isDraw.value) {
    return true
  }

  return false
})

// message de victoire ou de draw
const status = computed(() => {
  if (winner.value !== null) {
    return `${playerNames.value[winner.value]} wins!`
  }

  if (isDraw.value) {
    return "It's a draw!"
  }

  return `${playerNames.value[currentPlayer.value]}'s turn`
})

// fonction pour basculer d'un joueur à l'autre => cette responsabilité sera peut etre laissé au back in fine
function switchPlayer() {
  if (currentPlayer.value === 'X') {
    currentPlayer.value = 'O'
  } else {
    currentPlayer.value = 'X'
  }
}

// fonction principale un fois la partie en cours
function play(index: number) {
  // check de la validité du move => peut etre gerer par le back à voir
  if (board.value[index] !== null) {
    return
  }

  // Empeche l'interactivité si la partie est terminée
  if (gameOver.value) {
    return
  }

  // Place le jeton attibué au joueur sur le board
  board.value[index] = currentPlayer.value

  // Si la partie est toujours en cours, donne le tour au prochain joueur
  if (winner.value === null) {
    if (!isDraw.value) {
      switchPlayer()
    }
  }
}

// Relance une partie avec le meme adversaire => peut etre gerer pas le back avec un affichage de fin de partie
function restart() {
  board.value = Array(9).fill(null)
  currentPlayer.value = 'X'
}

// donne l'accesibilité au label pour le template html
function getCellLabel(index: number, cell: Cell): string {
  if (cell === null) {
    return `Cell ${index + 1}, empty`
  }

  return `Cell ${index + 1}, ${cell}`
}
</script>

<template>
  <section class="game">
    <h1>Tic-Tac-Toe</h1>

    <div class="players">
      <label for="player-x">
        Player X
        <input
          id="player-x"
          v-model="playerNames.X"
          placeholder="Player 1"
        />
      </label>

      <label for="player-o">
        Player O
        <input
          id="player-o"
          v-model="playerNames.O"
          placeholder="Player 2"
        />
      </label>
    </div>

    <p class="status" aria-live="polite">{{ status }}</p>

    <div class="board" role="group" aria-label="Tic-Tac-Toe board">
      <button
        v-for="(cell, index) in board"
        :key="index"
        class="cell"
        :class="{
          'cell-x': cell === 'X',
          'cell-o': cell === 'O'
        }"
        :aria-label="getCellLabel(index, cell)"
        :disabled="cell !== null || gameOver"
        @click="play(index)"
      >
        {{ cell }}
      </button>
    </div>

    <button class="restart" @click="restart">
      Restart game
    </button>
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

.cell:focus-visible,
.restart:focus-visible {
  outline: 3px solid #64748b;
  outline-offset: 3px;
}

.restart {
  margin-top: 1.25rem;
  padding: 0.75rem 1.25rem;
  border: none;
  border-radius: 0.5rem;
  background: #1f2937;
  color: white;
  font-weight: 600;
  cursor: pointer;
}

.restart:hover {
  background: #374151;
}
</style>