<!-- utilisé dans RegisterView.vue et LoginView.vue pour 
 - l'infobulle "i" du username
 - password et pour le eyeIcon du password 
-->
 
<script setup lang="ts">
defineProps<{
  iconHtml: string;
  ariaLabel: string;
  tooltipText?: string;
  buttonClass?: string;
}>();
</script>

<template>
  <button
    type="button"
    :class="buttonClass || 'btn btn-link p-0 border-0 text-decoration-none d-inline-flex align-items-center'"
    :aria-label="ariaLabel"
    v-b-tooltip.hover="tooltipText"
  >
    <span v-html="iconHtml"></span>
  </button>
</template>

<style scoped>
/* Supprime les effets de focus agressifs des boutons Bootstrap si besoin */
/* .btn-link:focus {
  box-shadow: none;
} */
</style>

<!-- sans l'attribut scoped = le code CSS n'est plus isolé : il devient global pour toute l'application -->
<style>
/* Ajustement du conteneur global des infobulles pour éviter les césures inopinées */
.tooltip {
	word-wrap: normal !important; /* Empêche de couper les mots au milieu  */
    overflow-wrap: normal !important; /* Empêche le découpage forcé des mots */
}
/* Personnalisation du contenu interne de l'infobulle (largeur fixe et retours à la ligne propres) */
.tooltip-inner {
	max-width: 230px !important;
	white-space: normal !important;
	word-break: normal !important;
	overflow-wrap: normal !important;
	
	
}
</style>
