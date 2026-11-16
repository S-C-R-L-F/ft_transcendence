<script setup lang="ts">
import { ref, computed } from 'vue'


// 2 fonctions utilisées sont ref et computed
// ref attribut le satut dynamique a une variable, càd qu'elle peut changer en tps reel et afficher sa vrai valeur
// computed est un calcul dynamique, càd que si un variable du calcul est changé le resultat est recalculé directement
type Player = 'X' | 'O'
type Cell = Player | null
type MatchResult = {
  winner: Player | null
  winnerName: string | null
  isDraw: boolean
}

const emit = defineEmits<{
  finished: [result: MatchResult]
}>()

const board = ref<Cell[]>(Array(9).fill(null))
const currentPlayer = ref<Player>('X')

// les noms des joueurs sont changable directement depuis la page pour l'instant, il seront recuperer directement du back a la fin
const playerNames = ref<Record<Player, string>>({
  X: 'Toto',
  O: 'Jojo',
})

//toutes les combinaisons de victoire hardcodé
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

// Find the winning combination
const winningLine = computed<number[] | null>(() => {
  for (const line of winningLines) {
    const [a, b, c] = line
    const mark = board.value[a]

    if (mark !== null) {
      if (mark === board.value[b] && mark === board.value[c]) {
        return line
      }
    }
  }

  return null
})

// fonction pour def le gagnant
const winner = computed<Player | null>(() => {
  if (winningLine.value === null) {
    return null
  }

  return board.value[winningLine.value[0]]
})

function isWinningCell(index: number): boolean {
  if (winningLine.value === null) {
    return false
  }

  return winningLine.value.includes(index)
}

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

// message de victoire, de match nul ou du tour actuel.
const status = computed(() => {
  if (winner.value !== null) {
    return `${playerNames.value[winner.value]} a gagné !`
  }

  if (isDraw.value) {
    return 'Match nul !'
  }

  return `Au tour de ${playerNames.value[currentPlayer.value]}`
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
  // ignore les cases occupées
  if (board.value[index] !== null) {
    return
  }

  // ignore les tentative de jouer lorsque la partie est terminée
  if (gameOver.value) {
    return
  }

  // place le symbole du joueur dont c'est le tour
  board.value[index] = currentPlayer.value

  // vérifie si le coup est un coup gagnant
  if (winner.value !== null) {
    emit('finished', {
      winner: winner.value,
      winnerName: playerNames.value[winner.value],
      isDraw: false,
    })

    return
  }

  // vérifie si le coup donne sur un match nul
  if (isDraw.value) {
    emit('finished', {
      winner: null,
      winnerName: null,
      isDraw: true,
    })

    return
  }

  // donne le tour au prochain joueur
  switchPlayer()
}

// donne l'accesibilité au label pour le template html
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
        v-model="playerNames.X"
        placeholder="Joueur 1"
      />
    </label>

    <label for="player-o">
      Joueur O
      <input
        id="player-o"
        v-model="playerNames.O"
        placeholder="Joueur 2"
      />
    </label>
  </div>

  <p v-if="!gameOver" class="status" aria-live="polite">
  {{ status }}
</p>

  <div class="board" role="group" aria-label="Grille de morpion">
    <button
      v-for="(cell, index) in board"
      :key="index"
      class="cell"
      :class="{
        'cell-x': cell === 'X',
        'cell-o': cell === 'O',
        'winning-cell': isWinningCell(index)
      }"
      :aria-label="getCellLabel(index, cell)"
      :disabled="cell !== null || gameOver"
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

.cell:focus-visible,
.restart:focus-visible {
  outline: 3px solid #64748b;
  outline-offset: 3px;
}

.cell.winning-cell {
  background-color: #dcfce7;
  border-color: #16a34a;
  box-shadow: 0 0 8px rgba(22, 163, 74, 0.4);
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