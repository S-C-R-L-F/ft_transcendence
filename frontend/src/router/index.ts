import { createRouter, createWebHistory } from 'vue-router'
// import statique = chargé au demarrage du site
import HomeView from '../views/site/HomeView.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, alias: '/home' },
    // L'import dynamique () => import(...) ne charge la page que quand on la visite.
    { path: '/about', name: 'about', component: () => import('../views/site/AboutView.vue') },
    { path: '/login', name: 'login', component: () => import('../views/site/LoginView.vue') },
    { path: '/privacy', name: 'privacy', component: () => import('../views/site/PrivacyView.vue') },
    { path: '/register', name: 'register', component: () => import('../views/site/RegisterView.vue') },
    { path: '/terms', name: 'terms', component: () => import('../views/site/TermsView.vue') },
    { path: '/dashboard', name: 'dashboard', component: () => import('../views/site/DashboardView.vue'),meta: { requiresAuth: true }},
    // A Decommenter par Lyes quand il aura ajouté sa page TicTacToeView.vue(nom de page modifiable)
    // { path: '/tictactoe', name: 'tictactoe', component: () => import('../views/site/TicTacToeView.vue'), meta: { requiresAuth: true } },
    // A Decommenter par Ferdinand quand il aura ajouté sa page Tchat.vue(nom de page modifiable)
    // { path: '/tchat', name: 'tchat', component: () => import('../views/site/Tchat.vue'),	meta: { requiresAuth: true } },
    // { path: '/profile', name: 'profile', component: () => import('../views/site/ProfileView.vue'),	meta: { requiresAuth: true } }
  ],
})

// Appelée automatiquement par Vue Router avant chaque navigation(renvoie sur la homepage si la page demandée est protégée et que le user n'est pas connecté)
router.beforeEach((to) =>
{
  // On appelle la verification de la connexion depuis le store 
  const authentificationStore = useAuthentificationStore()

  // Si la page demandée est protégée et que personne n'est connecté : retour au homeView
  if (to.meta.requiresAuth && !authentificationStore.isLoggedIn)
    return '/'
})

export default router

/****************************************
 * Version originale de l'exemple Vue.js
 *****************************************/
// import { createRouter, createWebHistory } from 'vue-router'
// import HomeView from '../views/HomeView.vue'

// const router = createRouter({
//   history: createWebHistory(import.meta.env.BASE_URL),
//   routes: [
//     {
//       path: '/',
//       name: 'home',
//       component: HomeView,
//     },
//     {
//       path: '/about',
//       name: 'about',
//       // route level code-splitting
//       // this generates a separate chunk (About.[hash].js) for this route
//       // which is lazy-loaded when the route is visited.
//       component: () => import('../views/AboutView.vue'),
//     },
//   ],
// })

// export default router
