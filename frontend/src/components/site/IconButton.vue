<!-- Used in RegisterView.vue and LoginView.vue for:
 - the username information tooltip
 - the password field and its eye icon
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



<!-- Without the scoped attribute, the CSS is no longer isolated and becomes global across the application -->
<style>

.tooltip {
	word-wrap: normal !important; /* Prevents words from breaking in the middle */
    overflow-wrap: normal !important; /* Prevents forced word breaks */
}

.tooltip-inner {
	max-width: 230px !important;
	white-space: normal !important;
	word-break: normal !important;
	overflow-wrap: normal !important;
	
	
}
</style>
