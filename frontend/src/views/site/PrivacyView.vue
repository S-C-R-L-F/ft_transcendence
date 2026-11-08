<script setup lang="ts">
import BackToHomeLink from '@/components/site/BackToHomeLink.vue'
</script>

<template>
  <nav aria-label="Return-home-top" class="d-flex justify-content-end align-items-end py-5 px-5 mb-2">
    <BackToHomeLink data-testid="toplink" />
  </nav>
  <div class="privacy-page py-5 container">
	<nav aria-label="Return-home-top" class="d-flex justify-content-end align-items-end mb-2">
  	  <BackToHomeLink data-testid="toplink" />
	</nav>
	<h1>Politique de confidentialité</h1>

	<p>
	  Votre vie privée est importante pour nous. Cette politique de confidentialité explique comment
	  nous collectons, utilisons et protégeons vos informations personnelles lorsque vous utilisez
	  notre site web.
	</p>

	<br />
	<ul>
	  <!--liste non ordonnée == met une puces devant chaque élément-->
	  <li>
	    <strong>Identité :</strong> Mentionnez le nom de l'entreprise, adresse et contact du
	    responsable du traitement des données
	  </li>
	  <li>
	    <strong>Données collectées :</strong> Liste exact de ce que l'on récupére (nom, email,
	    adresse IP, cookies)
	  </li>
	  <li>
	    <strong>Finalité :</strong> Expliquer pourquoi on collecte les données (envoi d'une
	    newsletter, traitement d'une commande, statistiques)
	  </li>
	  <li>
	    <strong>Destinataires :</strong> Indiquer si des tiers y ont accès (hébergeur, outils
	    d'analyse comme Google Analytics, services de paiement)
	  </li>
	  <li>
	    <strong>Durée de conservation :</strong> Préciser combien de temps on garde les données
	  </li>
	  <li>
	    <strong>Droits des utilisateurs :</strong> Rappeler que user a un droit d'accès, de
	    modification et de suppression de ses données (avec un email pour vous contacter)
	  </li>
	</ul>
	<h4>Liens vers des modèles de politique de confidentialité :</h4>
	<p>https://www.wonder.legal/fr/modele/politique-confidentialite</p>
	<p>
	  https://www.rocketlawyer.com/fr/fr/entreprise/respecter-le-rgpd/document/mentions-legales-et-politique-de-confidentialite
	</p>
	<p></p>
	<nav aria-label="Return-home-bottom" class="d-flex justify-content-center align-items-end mt-5 mb-2">
	  <BackToHomeLink data-testid="bottomlink" />
	</nav>
  </div>
</template>

<style scoped>
/* Le CSS de ce composant */
</style>
