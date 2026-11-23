import { createRouter, createWebHistory } from 'vue-router'
// import statique = chargé au demarrage du site
import HomeView from '../views/site/HomeView.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

import headerHome from '@/assets/site/HeaderBack/header-accueil.svg'

import headerRegister from '@/assets/site/HeaderBack/header-registration.svg'

import headerLogin from '@/assets/site/HeaderBack/header-login.svg'

import headerProfil from '@/assets/site/HeaderBack/header-electro.svg'
import headerSetting from '@/assets/site/HeaderBack/header-electro-Anime.svg'

import headerChat from '@/assets/site/HeaderBack/header-chat.svg'
// import headerChat from '@/assets/site/HeaderBack/header-chats1.svg'

// import headerGame from '@/assets/site/HeaderBack/header-Tictactoe.svg'
import headerGame from '@/assets/site/HeaderBack/header-tictactoe.svg'

const router = createRouter({
  history: createWebHistory(),
  routes: [
	{ path: '/', name: 'home', component: HomeView, alias: '/home', meta: { guestOnly: true, navBackground: headerHome} },
	// L'import dynamique () => import(...) ne charge la page que quand on la visite.
	{ path: '/login', name: 'login', component: () => import('../views/site/LoginView.vue'), meta: { guestOnly: true, navBackground: headerLogin}  },
	{ path: '/register', name: 'register', component: () => import('../views/site/RegisterView.vue'), meta: { guestOnly: true, navBackground: headerRegister} },

	{ path: '/dashboard', name: 'dashboard', component: () => import('../views/site/DashboardView.vue'),meta: { requiresAuth: true }},
	{ path: '/tictactoe', name: 'tictactoe', component: () => import('../views/jeux/TicTacToeView.vue'), meta: { requiresAuth: true, navBackground: headerGame} },
	// { path: '/chat', name: 'chat', component: () => import('../views/chat/ChatView.vue'), meta: { requiresAuth: true, navBackground: headerChat} },
	{ path: '/chat', name: 'chat', component: () => import('../views/chat/CelTchatView.vue'), meta: { requiresAuth: true, navBackground: headerChat} },

	{ path: '/profil', name: 'profil', component: () => import('../views/site/ProfilView.vue'),	meta: { requiresAuth: true, verifySession: true, navBackground: headerProfil} },
	{ path: '/users/:id', name: 'userProfile', component: () => import('../views/site/PublicProfilView.vue'), meta: { requiresAuth: true, navBackground: headerProfil } },
	// { path: '/settings', name: 'settings', component: () => import('../views/site/SettingsView.vue'), meta: { requiresAuth: true, verifySession: true, navBackground: headerSetting } },

	{ path: '/privacy', name: 'privacy', component: () => import('../views/site/PrivacyView.vue') },
	{ path: '/terms', name: 'terms', component: () => import('../views/site/TermsView.vue') },
	{ path: '/about', name: 'about', component: () => import('../views/site/AboutView.vue') },

	// { path: '/profil1', name: 'profil1', component: () => import('../views/site/ProfilView1.vue'),	meta: { requiresAuth: true } },

	// Doit rester la DERNIÈRE route declarée: attrape toute adresse qui ne correspond à aucune route ci-dessus
	{ path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/site/NotFound404View.vue') },
	],
})

// Appelée automatiquement par Vue Router avant chaque navigation(renvoie sur la homepage si la page demandée est protégée et que le user n'est pas connecté)
// Async pour que le guard attend ela reponse du back
router.beforeEach(async (to) =>
{
  // On appelle la verification de la connexion depuis le store 
  const authentificationStore = useAuthentificationStore()

  if (to.meta.requiresAuth && to.meta.verifySession)
  {
	try
	{
		const sessionInfo = await getCookieInfoFromBack()
		if (!sessionInfo)
		{
			authentificationStore.setLogOut()
			return '/'
		}
		// par secu on ecrase le store, au cas où le store a été modifié
		authentificationStore.setLogIn(sessionInfo.id, sessionInfo.name, sessionInfo.email, sessionInfo.avatar, sessionInfo.date_joined )
	}
	catch (error)
	{
		return '/'
	}
  }

  // Si page demandée est réservée aux visiteurs, mais l'utilisateur est connecté : on l'envoie sur dashboard
  if (to.meta.guestOnly && authentificationStore.isLoggedIn)
	return '/dashboard'

  // Si la page demandée est protégée et que l'utilisateur n'est pas connecté : on l'envoie sur homeView
  if (to.meta.requiresAuth && !authentificationStore.isLoggedIn)
	return '/'
})

export default router
