import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/site/HomeView.vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

import headerHome from '@/assets/site/HeaderBack/header-accueil.svg'
import headerRegister from '@/assets/site/HeaderBack/header-registration.svg'
import headerLogin from '@/assets/site/HeaderBack/header-login.svg'
import headerProfil from '@/assets/site/HeaderBack/header-electro.svg'
import headerSetting from '@/assets/site/HeaderBack/header-electro-Anime.svg'
import headerChat from '@/assets/site/HeaderBack/header-chat.svg'
import headerGame from '@/assets/site/HeaderBack/header-tictactoe.svg'
import headerDashboard from '@/assets/site/HeaderBack/header-Dashboard.svg'
import headerAbout from '@/assets/site/HeaderBack/header-About.jpg'
import headerPrivacy from '@/assets/site/HeaderBack/header-Privacy.svg'
import headerTerms from '@/assets/site/HeaderBack/header-CGU.svg'

const router = createRouter({
  history: createWebHistory(),
  routes: [
	{ path: '/', name: 'home', component: HomeView, alias: '/home', meta: { guestOnly: true, navBackground: headerHome} },
	// Dynamic imports () => import(...) only load a page when it is visited.
	{ path: '/login', name: 'login', component: () => import('../views/site/LoginView.vue'), meta: { guestOnly: true, navBackground: headerLogin}  },
	{ path: '/register', name: 'register', component: () => import('../views/site/RegisterView.vue'), meta: { guestOnly: true, navBackground: headerRegister} },

	{ path: '/dashboard', name: 'dashboard', component: () => import('../views/site/DashboardView.vue'),meta: { requiresAuth: true, navBackground: headerDashboard }},
	{ path: '/tictactoe', name: 'tictactoe', component: () => import('../views/jeux/TicTacToeView.vue'), meta: { requiresAuth: true, navBackground: headerGame} },
	{ path: '/chat', name: 'chat', component: () => import('../views/chat/ChatView.vue'), meta: { requiresAuth: true, navBackground: headerChat, fixedHeight: true } },

	{ path: '/profil', name: 'profil', component: () => import('../views/site/ProfilView.vue'),	meta: { requiresAuth: true, verifySession: true, navBackground: headerProfil} },
	{ path: '/users/:id', name: 'userProfile', component: () => import('../views/site/PublicProfilView.vue'), meta: { requiresAuth: true, navBackground: headerProfil } },
	{ path: '/settings', name: 'settings', component: () => import('../views/site/SettingsView.vue'), meta: { requiresAuth: true, verifySession: true, navBackground: headerSetting } },

	{ path: '/privacy', name: 'privacy', component: () => import('../views/site/PrivacyView.vue'), meta: { navBackground: headerPrivacy } },
	{ path: '/terms', name: 'terms', component: () => import('../views/site/TermsView.vue'), meta: { navBackground: headerTerms } },
	{ path: '/about', name: 'about', component: () => import('../views/site/AboutView.vue'), meta: { navBackground: headerAbout } },

	// Must remain the LAST declared route: catches any path that does not match the routes above
	{ path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/site/NotFound404View.vue') },
	],
})

// Automatically called by Vue Router before each navigation (redirects to the homepage if the requested page is protected and the user is not logged in)
// Async so the guard can wait for the backend response
router.beforeEach(async (to) =>
{
  // Check the connection status through the store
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
		// For safety, overwrite the store in case it has been modified
		authentificationStore.setLogIn(sessionInfo.id, sessionInfo.name, sessionInfo.email, sessionInfo.avatar, sessionInfo.date_joined )
	}
	catch
	{
		return '/'
	}
  }

  // If the requested page is for visitors only but the user is logged in, redirect to the dashboard
  if (to.meta.guestOnly && authentificationStore.isLoggedIn)
	return '/dashboard'

  // If the requested page is protected and the user is not logged in, redirect to the home page
  if (to.meta.requiresAuth && !authentificationStore.isLoggedIn)
	return '/'
})

export default router
