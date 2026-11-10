import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Player, Cell, MatchResult } from '../../services/jeux/TicTacToeTypes'

export const useTicTacToeStore = defineStore('ticTacToe', () => {
  // État de la partie
const board = ref<Cell[]>(Array(9).fill(null))
const currentPlayer = ref<Player>('X')
const playerNames = ref<Record<Player, string>>({
  X: 'Toto',
  O: 'Jojo',
})

// Toutes les combinaisons gagnantes possibles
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

// Recherche d'une combinaison gagnante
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

// Détermine le gagnant
const winner = computed<Player | null>(() => {
  if (winningLine.value === null) {
    return null
  }
  return board.value[winningLine.value[0]]
})

// duree temporaire pour test
const turnDuration = ref<number>(30)

// temps restant pour le tour
const remainingTime = ref<number>(30)

let timer: ReturnType<typeof setInterval> | null = null

// Vérifie si une case appartient à une combinaison gagnante
function isWinningCell(index: number): boolean {
  if (winningLine.value === null) {
    return false
  }
  return winningLine.value.includes(index)
}

// Vérifie si la partie est nulle
const isDraw = computed(() => {
  if (winner.value !== null) {
    return false
  }
  return board.value.every((cell) => cell !== null)
})

// Vérifie si la partie est terminée
const gameOver = computed(() => {
  if (winner.value !== null) {
    return true
  }
  if (isDraw.value) {
    return true
  }
  return false
})

// Message indiquant le joueur dont c'est le tour
const status = computed(() => {
  return `Au tour de ${playerNames.value[currentPlayer.value]}`
})

// Passe au joueur suivant
function switchPlayer() {
  if (currentPlayer.value === 'X') {
    currentPlayer.value = 'O'
  } else {
    currentPlayer.value = 'X'
  }
  startTurnTimer()
}

// Traite un coup joué par un joueur
function play(index: number): MatchResult | null {
  if (board.value[index] !== null || gameOver.value) {
    return null
  }
  board.value[index] = currentPlayer.value
  if (winner.value !== null) {
    stopTurnTimer()
    return {
      winner: winner.value,
      winnerName: playerNames.value[winner.value],
      isDraw: false,
    }
  }
  if (isDraw.value) {
    stopTurnTimer()
    return {
      winner: null,
      winnerName: null,
      isDraw: true,
    }
  }
  switchPlayer()
  return null
}

// Arrête le compte à rebours
function stopTurnTimer() {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}

// Démarre le compte à rebours pour le joueur actuel
function startTurnTimer() {
  stopTurnTimer()

  remainingTime.value = turnDuration.value

  // console.log('Timer started:', remainingTime.value)

  timer = setInterval(() => {
    if (remainingTime.value > 0) {
      remainingTime.value--
    }

    if (remainingTime.value === 0) {
      stopTurnTimer()
    }
  }, 1000)
}

// Réinitialise le plateau pour une nouvelle partie
function resetGame() {
  stopTurnTimer()
  board.value = Array(9).fill(null)
  currentPlayer.value = 'X'
  startTurnTimer()
}

return {
  board,
  currentPlayer,
  playerNames,
  winningLine,
  winner,
  isDraw,
  gameOver,
  status,
  isWinningCell,
  play,
  resetGame,
  turnDuration,
  remainingTime,
}
})