<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased p-4 md:p-8">
    
    <!-- Conteneur principal en Grille (Responsive) -->
    <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      <!-- COLONNE 1 : Profil & User Info (Prend 3 colonnes sur 12) -->
      <aside class="lg:col-span-3 space-y-6">
        <!-- Carte Profil -->
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center shadow-xl">
          <div class="relative w-28 h-28 mx-auto mb-4">
            <!-- Avatar Picture -->
            <img 
              :src="user.avatar" 
              alt="Avatar" 
              class="w-full h-full rounded-full object-cover ring-4 ring-emerald-500/30"
            />
            <!-- Statut En ligne -->
            <span class="absolute bottom-1 right-1 w-5 h-5 bg-emerald-500 border-4 border-slate-900 rounded-full"></span>
          </div>
          
          <h2 class="text-xl font-bold text-white">{{ user.name }}</h2>
          <p class="text-sm text-slate-400 mb-4">{{ user.handle }}</p>
          
          <button @click="editProfile" class="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 text-sm font-medium rounded-xl transition-colors">
            Modifier le profil
          </button>
        </div>

        <!-- Informations utilisateur -->
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 class="text-sm font-semibold text-slate-400 uppercase tracking-wider">À propos</h3>
          <p class="text-sm text-slate-300 leading-relaxed">{{ user.bio }}</p>
          
          <div class="pt-4 border-t border-slate-800 space-y-2 text-sm text-slate-400">
            <div class="flex items-center gap-2">
               <span>{{ user.location }}</span>
            </div>
            <div class="flex items-center gap-2">
               <span>Membre depuis {{ user.joinedDate }}</span>
            </div>
          </div>
        </div>
      </aside>

      <!-- COLONNE 2 : Analytics & Stats (Prend 6 colonnes sur 12) -->
      <main class="lg:col-span-6 space-y-6">
        <!-- Grille des Mini-Stats (KPIs) -->
        <div class="grid grid-cols-3 gap-4">
          <div v-for="stat in stats" :key="stat.label" class="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-md">
            <span class="text-xs font-medium text-slate-400 block mb-1">{{ stat.label }}</span>
            <span class="text-xl font-bold text-white">{{ stat.value }}</span>
            <span :class="stat.trendUp ? 'text-emerald-400' : 'text-rose-400'" class="text-xs block mt-1">
              {{ stat.trendUp ? '▲' : '▼' }} {{ stat.change }}
            </span>
          </div>
        </div>

        <!-- Section Analytics (Graphique simulé) -->
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div class="flex justify-between items-center mb-6">
            <h3 class="font-bold text-white text-lg">Activité du profil</h3>
            <select class="bg-slate-800 border border-slate-700 rounded-lg text-xs px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500">
              <option>7 derniers jours</option>
              <option>30 derniers jours</option>
            </select>
          </div>
          
          <!-- Conteneur pour simulation de graphique -->
          <div class="h-64 flex items-end justify-between gap-2 pt-4 px-2 bg-slate-950/50 rounded-xl border border-slate-850">
            <div 
              v-for="(value, index) in analyticsData" 
              :key="index"
              class="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-md hover:opacity-80 transition-all cursor-pointer relative group"
              :style="{ height: `${value}%` }"
            >
              <!-- Tooltip au survol -->
              <span class="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-lg">
                {{ value }} visites
              </span>
            </div>
          </div>
          
          <!-- Légende des jours -->
          <div class="flex justify-between text-xs text-slate-500 mt-3 px-1">
            <span>Lun</span><span>Mar</span><span>Mer</span><span>Jeu</span><span>Ven</span><span>Sam</span><span>Dim</span>
          </div>
        </div>
      </main>

      <!-- COLONNE 3 : Friendlist (Prend 3 colonnes sur 12) -->
      <section class="lg:col-span-3">
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div class="flex justify-between items-center">
            <h3 class="font-bold text-white text-md">Amis ({{ friends.length }})</h3>
            <span class="text-xs bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full font-medium">
              {{ onlineFriendsCount }} en ligne
            </span>
          </div>

          <!-- Liste des amis -->
          <ul class="space-y-3 division-y division-slate-800">
            <li 
              v-for="friend in friends" 
              :key="friend.id" 
              class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-850 transition-colors group"
            >
              <div class="flex items-center gap-3">
                <div class="relative w-10 h-10">
                  <img :src="friend.avatar" alt="" class="w-full h-full rounded-full object-cover" />
                  <span 
                    :class="friend.isOnline ? 'bg-emerald-500' : 'bg-slate-600'" 
                    class="absolute bottom-0 right-0 w-3 h-3 border-2 border-slate-900 rounded-full"
                  ></span>
                </div>
                <div>
                  <h4 class="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">{{ friend.name }}</h4>
                  <p class="text-xs text-slate-500">{{ friend.isOnline ? 'En ligne' : 'Hors ligne' }}</p>
                </div>
              </div>
              
              <!-- Actions rapides au survol -->
              <button 
                v-if="friend.isOnline" 
                @click="openChat(friend)"
                class="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all text-xs"
                title="Envoyer un message"
              >
                💬
              </button>
            </li>
          </ul>
        </div>
      </section>

    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// 👤 Données Utilisateur
const user = ref({
  name: 'Alexandre Dupond',
  handle: '@alex_dev',
  avatar: 'https://unsplash.com',
  bio: 'Développeur Full-Stack passionné par Vue.js et le design d\'interfaces modernes. Build en public 🚀',
  location: 'Paris, France',
  joinedDate: 'Janvier 2024'
})

// 📈 Données Stats & Analytics
const stats = ref([
  { label: 'Vues Profil', value: '2,845', change: '12%', trendUp: true },
  { label: 'Projets', value: '34', change: '4%', trendUp: true },
  { label: 'Mentions', value: '112', change: '2%', trendUp: false }
])

// Valeurs en % pour remplir la hauteur des barres du graphique de lundi à dimanche
const analyticsData = ref([40, 55, 30, 85, 60, 95, 70])

// 👥 Données Friendlist
const friends = ref([
  { id: 1, name: 'Sarah Miller', avatar: 'https://unsplash.com', isOnline: true },
  { id: 2, name: 'Thomas Laurent', avatar: 'https://unsplash.com', isOnline: true },
  { id: 3, name: 'Inès Robert', avatar: 'https://unsplash.com', isOnline: false },
  { id: 4, name: 'Lucas Martin', avatar: 'https://unsplash.com', isOnline: true },
])

// 🧮 Propriété calculée pour les amis en ligne
const onlineFriendsCount = computed(() => {
  return friends.value.filter(f => f.isOnline).length
})

// ⚡ Méthodes / Actions
const editProfile = () => {
  alert('Action : Ouvrir le formulaire d\'édition du profil')
}

const openChat = (friend) => {
  alert(`Action : Ouvrir la discussion avec ${friend.name}`)
}
</script>

<style scoped>

/* Le CSS est géré par Tailwind, mais tu peux ajouter des transitions customs ici si besoin */
</style>

