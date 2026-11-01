import { createRouter, createWebHistory } from 'vue-router'
// import statique = chargé au demarrage du site
import HomeView from '../views/site/HomeView.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

const router = createRouter({
  history: createWebHistory(),
  routes: [
	{ path: '/', name: 'home', component: HomeView, alias: '/home', meta: { guestOnly: true } },
	// L'import dynamique () => import(...) ne charge la page que quand on la visite.
	{ path: '/login', name: 'login', component: () => import('../views/site/LoginView.vue'), meta: { guestOnly: true }  },
	{ path: '/register', name: 'register', component: () => import('../views/site/RegisterView.vue'), meta: { guestOnly: true } },

	{ path: '/dashboard', name: 'dashboard', component: () => import('../views/site/DashboardView.vue'),meta: { requiresAuth: true }},
	{ path: '/profil', name: 'profil', component: () => import('../views/site/ProfilView.vue'),	meta: { requiresAuth: true } },
	// A Decommenter par Lyes quand il aura ajouté sa page TicTacToeView.vue(nom de page modifiable)
	// { path: '/tictactoe', name: 'tictactoe', component: () => import('../views/jeux/TicTacToe.vue'), meta: { requiresAuth: true } },
	// A Decommenter par Ferdinand quand il aura ajouté sa page Tchat.vue(nom de page modifiable)
	// { path: '/tchat', name: 'tchat', component: () => import('../views/chat/chat.vue'),	meta: { requiresAuth: true } },

	{ path: '/privacy', name: 'privacy', component: () => import('../views/site/PrivacyView.vue') },
	{ path: '/terms', name: 'terms', component: () => import('../views/site/TermsView.vue') },
	{ path: '/about', name: 'about', component: () => import('../views/site/AboutView.vue') },

	// A supprimer quand vrai lien seront ajouté
	{ path: '/tictactoe', name: 'tictactoe', component: () => import('../views/jeux/CelTicTacToe.vue'), meta: { requiresAuth: true } },
	{ path: '/tchat', name: 'tchat', component: () => import('../views/chat/TchatView.vue'),	meta: { requiresAuth: true } },
	
	// Doit rester la DERNIÈRE route declarée: attrape toute adresse qui ne correspond à aucune route ci-dessus
	{ path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/site/NotFound404View.vue') },
	],
})

// Appelée automatiquement par Vue Router avant chaque navigation(renvoie sur la homepage si la page demandée est protégée et que le user n'est pas connecté)
router.beforeEach((to) =>
{
  // On appelle la verification de la connexion depuis le store 
  const authentificationStore = useAuthentificationStore()

  // Si page demandée est réservée aux visiteurs, mais l'utilisateur est connecté : on l'envoie sur dashboard
  if (to.meta.guestOnly && authentificationStore.isLoggedIn)
	return '/dashboard'

  // Si la page demandée est protégée et que l'utilisateur n'est pas connecté : on l'envoie sur homeView
  if (to.meta.requiresAuth && !authentificationStore.isLoggedIn)
	return '/'
})

export default router
