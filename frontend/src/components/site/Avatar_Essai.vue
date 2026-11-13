<!-- Points clés de cette implémentation :
1. Appel au wrapper : sendAuthRequestToBack est appelé avec la bonne méthode 
(PUT / DELETE) et transmet automatiquement les cookies de session et gère 
le renouvellement du token en cas de 401.

2. Gestion de FormData : Pour le PUT, on passe un objet FormData contenant le fichier 
brut sélectionné par l'input, ce qui correspond au MultiPartParser défini côté 
Django (CurrentUserAvatarView).

3. Cache Busting (imageVersion) : Mettre à jour un ?v=timestamp dans l'URL 
de l'image force le navigateur à télécharger la nouvelle image au lieu de 
charger l'ancienne depuis son cache local après un PUT. -->

<!--
  Composant d'affichage et de gestion de l'avatar utilisateur.

  Fonctionnalités :
  - affiche l'avatar privé de l'utilisateur ;
  - permet à l'utilisateur connecté d'envoyer une image ;
  - permet de choisir un avatar par défaut ;
  - permet de supprimer son avatar ;
  - ajoute une version à l'URL pour éviter le cache navigateur.

  Le backend attend :
  PUT    /api/me/avatar/   avec un fichier dans "avatar"
  DELETE /api/me/avatar/
-->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import defaultAvatar from '@/assets/site/avatar.png'

const props = defineProps<{
  userId: number
  isCurrentUser?: boolean
}>()

const emit = defineEmits<{
  'avatar-updated': []
}>()

// Référence vers l'input fichier caché.
const fileInput = ref<HTMLInputElement | null>(null)

// Change cette valeur après une modification pour forcer le rechargement de l'image.
const imageVersion = ref(Date.now())

// Affiche un avatar de remplacement si l'avatar distant est absent.
const imageError = ref(false)

// Évite plusieurs envois simultanés.
const isLoading = ref(false)

// Message affiché en cas d'erreur.
const errorMessage = ref('')

// URL de l'endpoint qui affiche l'avatar privé.
const avatarUrl = computed(
  () => `/api/profile/${props.userId}/avatar/?v=${imageVersion.value}`,
)

// Liste des avatars disponibles par défaut.
// Ajouter d'autres fichiers dans assets/site puis les ajouter ici.
const defaultAvatars = [
  {
    label: 'Avatar par défaut',
    source: defaultAvatar,
    filename: 'default-avatar.png',
  },
]

// Ouvre la fenêtre de sélection de fichier.
function openFilePicker() {
  fileInput.value?.click()
}

// Envoie un fichier au backend.
async function uploadAvatar(file: File) {
  errorMessage.value = ''
  isLoading.value = true

  const formData = new FormData()
  formData.append('avatar', file)

  try {
    const response = await sendAuthRequestToBack('/api/me/avatar/', {
      method: 'PUT',
      body: formData,
    })

    const body = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(body?.detail ?? 'Impossible de modifier l’avatar.')
    }

    imageError.value = false
    imageVersion.value = Date.now()
    emit('avatar-updated')
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Une erreur est survenue pendant la modification.'
  } finally {
    isLoading.value = false
  }
}

// Récupère le fichier sélectionné par l'utilisateur.
async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  // Permet de sélectionner à nouveau le même fichier.
  input.value = ''

  if (file) {
    await uploadAvatar(file)
  }
}

// Télécharge un avatar par défaut puis l'envoie comme un fichier normal.
async function selectDefaultAvatar(source: string, filename: string) {
  try {
    const response = await fetch(source)

    if (!response.ok) {
      throw new Error('Impossible de charger l’avatar par défaut.')
    }

    const blob = await response.blob()
    const file = new File([blob], filename, {
      type: blob.type || 'image/png',
    })

    await uploadAvatar(file)
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Impossible de sélectionner cet avatar.'
  }
}

// Supprime l'avatar personnel de l'utilisateur.
async function deleteAvatar() {
  errorMessage.value = ''
  isLoading.value = true

  try {
    const response = await sendAuthRequestToBack('/api/me/avatar/', {
      method: 'DELETE',
    })

    const body = await response.json().catch(() => null)

    if (!response.ok) {
      throw new Error(body?.detail ?? 'Impossible de supprimer l’avatar.')
    }

    imageError.value = true
    imageVersion.value = Date.now()
    emit('avatar-updated')
  } catch (error) {
    errorMessage.value =
      error instanceof Error
        ? error.message
        : 'Une erreur est survenue pendant la suppression.'
  } finally {
    isLoading.value = false
  }
}

// Affiche l'avatar de remplacement si Django renvoie 404.
function handleImageError() {
  imageError.value = true
}
</script>

<template>
  <BCard class="text-center p-3 border-0 shadow-sm">
    <!-- Avatar actuel -->
    <div class="mb-3">
      <img
        v-if="!imageError"
        :src="avatarUrl"
        alt="Avatar de l'utilisateur"
        class="rounded-circle img-thumbnail"
        style="width: 120px; height: 120px; object-fit: cover"
        @error="handleImageError"
      />

      <div
        v-else
        class="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center mx-auto"
        style="width: 120px; height: 120px; font-size: 2rem"
      >
        👤
      </div>
    </div>

    <!-- Les actions ne sont visibles que sur son propre profil. -->
    <div v-if="props.isCurrentUser" class="d-grid gap-2">
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="d-none"
        @change="handleFileChange"
      />

      <BButton
        variant="outline-primary"
        :disabled="isLoading"
        @click="openFilePicker"
      >
        Télécharger une image
      </BButton>

      <BButton
        v-for="avatar in defaultAvatars"
        :key="avatar.filename"
        variant="outline-secondary"
        :disabled="isLoading"
        @click="selectDefaultAvatar(avatar.source, avatar.filename)"
      >
        {{ avatar.label }}
      </BButton>

      <BButton
        variant="outline-danger"
        :disabled="isLoading"
        @click="deleteAvatar"
      >
        Supprimer mon avatar
      </BButton>
    </div>

    <p v-if="errorMessage" class="text-danger mt-3 mb-0">
      {{ errorMessage }}
    </p>
  </BCard>
</template>