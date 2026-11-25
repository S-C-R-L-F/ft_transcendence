import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Player, Cell, Party } from '../../services/jeux/TicTacToeTypes'

export const useTicTacToeStore = defineStore('ticTacToe', () => {
  // État de la partie
const board = ref<Cell[]>(Array(9).fill(null))
const currentPlayer = ref<Player>('X')
const gameOver = ref(false)
const playerNames = ref<Record<Player, string>>({
  X: 'Toto',
  O: 'Jojo',
})

const playerAvatars = ref<Record<Player, string | null>>({
  X: null,
  O: null,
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

// Vérifie si une case appartient à une combinaison gagnante
function isWinningCell(index: number): boolean {
  if (winningLine.value === null) {
    return false
  }
  return winningLine.value.includes(index)
}

// Initialise une partie avec les données reçues du backend
function initializeGame(party: Party) {
  if (party.session === null || party.player_2 === null) {
    return
  }

  const session = party.session

  // Récupérer les cases du plateau envoyé par le backend
  const newBoard: Cell[] = []

  for (const cell of session.board) {
    if (cell === '.') {
      newBoard.push(null)
    } else {
      newBoard.push(cell as Player)
    }
  }

  board.value = newBoard

  // Déterminer quel joueur possède X et quel joueur possède O
  if (session.x_player_slot === 1) {
    playerNames.value = {
      X: party.player_1.username,
      O: party.player_2.username,
    }
    playerAvatars.value = {
    X: party.player_1.avatar,
    O: party.player_2.avatar,
    }
  } else {
    playerNames.value = {
      X: party.player_2.username,
      O: party.player_1.username,
    }
    playerAvatars.value = {
    X: party.player_2.avatar,
    O: party.player_1.avatar,
    }
  }

  // Récupérer le joueur dont c'est le tour
  currentPlayer.value = session.current_turn

  // Le backend décide si la partie est terminée
  gameOver.value = session.status === 'FINISHED'
}

return {
  board,
  currentPlayer,
  playerNames,
  playerAvatars,
  winningLine,
  gameOver,
  isWinningCell,
  initializeGame,
}
})