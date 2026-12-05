// On app startup, checks whether a user is already logged in (valid session cookie) and updates the store accordingly
/**********************************
 * main.ts = application entry point
 * creates the Vue instance and mounts App.vue
 * router/index.ts = handles navigation between pages (routes)
 ***********************************/
// Import 'bootstrap' and 'bootstrap-vue-next' to enable Bootstrap's interactive components (dropdowns, modals, collapse, etc.)
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'
import './assets/site/custom-theme.css'

// Creation functions: the Vue application and the plugins to attach to it
import { createApp } from 'vue'                       // The application
import { createPinia } from 'pinia'                   // Global state plugin

// Import project files: the root component (App.vue) and the router (router/index.ts)
import App from './App.vue'
import router from './router/index.ts'

// Import the authentication store to check whether a user is already logged in
import { useAuthentificationStore } from '@/stores/site/authentificationState'
// Import the function that asks the backend who is logged in (if the JWT cookies, access_token and refresh_token, are valid)
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

// Checks on startup whether a user is already logged in (valid session cookie) and updates the store accordingly
// This is important after a page refresh or when an address is entered directly in the browser,
// because the store is reset and the login state is lost

// Without checking whether the user is already logged in, the result would be a 401 error
async function AtStartInitStore()
{
    // Create the main Vue application instance from the root App component
    const app = createApp(App)
    // Install Pinia (global state manager) before accessing the stores
    app.use(createPinia())

    // Get the authentication store = the authentication state
    const authentificationStore = useAuthentificationStore()

    try
    {
        const backendResponse = await getCookieInfoFromBack()
        // If Django returns a username, update the store to indicate that the user is logged in
        // - If logged in: the backend returns a JSON object (username/email/avatar)
        // - If not logged in or the session has expired: the backend returns null, undefined, or an empty object {}
        // This extra check prevents a TypeError if backendResponse is null or undefined
        if (backendResponse && backendResponse.id && backendResponse.name && backendResponse.email)
            {
                // Update the store with the authenticated user
                authentificationStore.setLogIn(backendResponse.id ?? '', backendResponse.name ?? '', backendResponse.email ?? '', backendResponse.avatar ?? null,  backendResponse.date_joined ?? null)
                // console.log('DEBUG: ID retrieved from the backend:', backendResponse.id)
                // console.log('DEBUG: Username retrieved from the backend:', backendResponse.name)
                // console.log('DEBUG: Email retrieved from the backend:', backendResponse.email)
                // console.log('DEBUG: Avatar retrieved from the backend:', backendResponse.avatar)
        }
    }
    catch(receivedError)
    {
        // Handle technical errors (e.g. unreachable server, network error, HTTP 500, or rejected promise)
        // If an error occurs, the server is unreachable: start with an empty store
        // Save the error in the store so an error message can be displayed to the user
        // Server unreachable (network disconnected, backend down)
        // console.log('DEBUG: Unable to reach the server. Please try again later:', receivedErrror)
        if (receivedError instanceof TypeError)
            authentificationStore.SetSessionError('Impossible de joindre le serveur. Réessaie plus tard.')
        // The backend returned an error (500, 403, etc.); do not show the technical status
        else
            // The backend returned an error (500, 403, etc.)
            // console.log('DEBUG: Unable to verify your session right now. Reload the page in a moment:', receivedErrror)
		    authentificationStore.SetSessionError('Impossible de vérifier ta session pour le moment. Recharge la page dans un instant.')
    }
    // The error is shown to the user without blocking startup: the app simply starts in signed-out mode.
    // console.log('DEBUG: Unable to verify the session - Error retrieving the logged-in user from the backend:', receivedErrror)
    // Start the router after updating the store,
    // so the user's login state is known when the first route loads
    app.use(router)
    app.mount('#app')
}

AtStartInitStore()



// // Import Bootstrap CSS: applies styles (buttons, grid, cards, etc.) throughout the application
// import 'bootstrap/dist/css/bootstrap.min.css';
// // Import Bootstrap JavaScript: enables interactive components (dropdowns, modals, collapse, etc.)
// // import 'bootstrap';

// // Import Vue's createApp function, which creates the application
// import { createApp } from 'vue'
// // Import createPinia, which creates the Pinia store (global state shared between components)
// import { createPinia } from 'pinia'

// // Import the root App.vue component, which contains the entire interface
// import App from './App.vue'
// // Import the router (defined in ./router), which handles page navigation without reloading the browser
// import router from './router'

// // Create the Vue application with App.vue as its root component
// const app = createApp(App)

// // Attach Pinia to the application: all components can use the stores (e.g. logged-in user, shared data)
// app.use(createPinia())
// // Attach the router to the application: enables <RouterView>, <RouterLink>, and URL navigation
// app.use(router)

// // Mount the application in the HTML page: Vue fills <div id="app"> (from index.html) and displays the interface there
// app.mount('#app')
