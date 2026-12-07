<script setup lang="ts">
  import BackLink from '@/components/site/BackLink.vue'
  import { useAuthentificationStore } from '@/stores/site/authentificationState'
	
	const authentificationStore = useAuthentificationStore()
</script>

<template>
	<div class="privacy-page container py-3 px-4">
		<nav aria-label="Return-home-top" class="d-flex justify-content-end align-items-end py-1 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
        {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
      </BackLink>
		</nav>
		<h1 class="text-center text-md-start mb-4">POLITIQUE DE CONFIDENTIALITÉ</h1>
    <p class="lead mb-4"><strong>SCRLF</strong></p>

    <section class="mb-5">
      <h3 class="h5 mt-4">ARTICLE 1 : PRÉAMBULE</h3>
      <p>La présente politique de confidentialité a pour but d’informer les utilisateurs du site :</p>
      <ul>
        <li>
          Sur la manière dont sont collectées leurs données personnelles. Sont considérées comme des
          données personnelles, toute information permettant d’identifier un utilisateur. A ce titre,
          il peut s’agir : de ses noms et prénoms, de son âge, de son adresse postale ou email, de
          sa localisation ou encore de son adresse IP (liste non-exhaustive) ;
        </li>
        <li>Sur les droits dont ils disposent concernant ces données ;</li>
        <li>Sur la personne responsable du traitement des données à caractère personnel collectées et traitées ;</li>
        <li>Sur les destinataires de ces données personnelles ;</li>
        <li>Sur la politique du site en matière de cookies.</li>
      </ul>
      <p>
        Cette politique complète les mentions légales et les Conditions Générales d’Utilisation
        consultables par les utilisateurs à l’adresse suivante :<br />
        <RouterLink to="/terms">Conditions Générales d'Utilisation</RouterLink>
      </p>

      <h3 class="h5 mt-4">ARTICLE 2 : PRINCIPES RELATIFS À LA COLLECTE ET AU TRAITEMENT DES DONNÉES PERSONNELLES</h3>
      <p>
        Conformément à l’article 5 du Règlement européen 2016/679, les données à caractère personnel sont :
      </p>
      <ul>
        <li>Traitées de manière licite, loyale et transparente au regard de la personne concernée ;</li>
        <li>
          Collectées pour des finalités déterminées (cf. Article 3.1 des présentes), explicites et
          légitimes, et ne pas être traitées ultérieurement d'une manière incompatible avec ces finalités ;
        </li>
        <li>Adéquates, pertinentes et limitées à ce qui est nécessaire au regard des finalités pour lesquelles elles sont traitées ;</li>
        <li>
          Exactes et, si nécessaire, tenues à jour. Toutes les mesures raisonnables doivent être prises
          pour que les données à caractère personnel qui sont inexactes, eu égard aux finalités pour
          lesquelles elles sont traitées, soient effacées ou rectifiées sans tarder ;
        </li>
        <li>
          Conservées sous une forme permettant l'identification des personnes concernées pendant une
          durée n'excédant pas celle nécessaire au regard des finalités pour lesquelles elles sont traitées ;
        </li>
        <li>
          Traitées de façon à garantir une sécurité appropriée des données collectées, y compris la
          protection contre le traitement non autorisé ou illicite et contre la perte, la destruction ou
          les dégâts d'origine accidentelle, à l'aide de mesures techniques ou organisationnelles appropriées.
        </li>
      </ul>

      <p>
        Le traitement n'est licite que si, et dans la mesure où, au moins une des conditions suivantes est remplie :
      </p>
      <ul>
        <li>La personne concernée a consenti au traitement de ses données à caractère personnel pour une ou plusieurs finalités spécifiques ;</li>
        <li>
          Le traitement est nécessaire à l'exécution d'un contrat auquel la personne concernée est partie
          ou à l'exécution de mesures précontractuelles prises à la demande de celle-ci ;
        </li>
        <li>Le traitement est nécessaire au respect d'une obligation légale à laquelle le responsable du traitement est soumis ;</li>
        <li>Le traitement est nécessaire à la sauvegarde des intérêts vitaux de la personne concernée ou d'une autre personne physique ;</li>
        <li>
          Le traitement est nécessaire à l'exécution d'une mission d'intérêt public ou relevant de
          l'exercice de l'autorité publique dont est investi le responsable du traitement ;
        </li>
        <li>
          Le traitement est nécessaire aux fins des intérêts légitimes poursuivis par le responsable du
          traitement ou par un tiers, à moins que ne prévalent les intérêts ou les libertés et droits
          fondamentaux de la personne concernée qui exigent une protection des données à caractère personnel,
          notamment lorsque la personne concernée est un enfant.
        </li>
      </ul>

      <h3 class="h5 mt-4">ARTICLE 3 : DONNÉES À CARACTÈRE PERSONNEL COLLECTÉES ET TRAITÉES DANS LE CADRE DE LA NAVIGATION SUR LE SITE</h3>
      
      <h4 class="h6 mt-3">Article 3.1 : Données collectées</h4>
      <p>
        Les données personnelles collectées dans le cadre de notre activité sont les suivantes :<br />
        Adresse email<br />
        La collecte et le traitement de ces données répond à la (aux) finalité(s) suivante(s) :<br />
        connexion a la session de l’utilisateur
      </p>

      <h4 class="h6 mt-3">Article 3.2 : Mode de collecte des données</h4>
      <p>
        Lorsque vous utilisez notre site, sont automatiquement collectées les données suivantes :<br />
        Aucune
      </p>
      <p>
        D’autres données personnelles sont collectées lorsque vous effectuez les opérations suivantes sur la plateforme :
      </p>
      <ul>
        <li>nombre de parties jouées</li>
        <li>nombre de parties gagnées</li>
      </ul>
      <p>
        Elles sont conservées par le responsable du traitement dans des conditions raisonnables de sécurité, pour une durée de : 2 ans.<br />
        La société est susceptible de conserver certaines données à caractère personnel au-delà des délais annoncés ci-dessus afin de remplir ses obligations légales ou réglementaires.
      </p>

      <h4 class="h6 mt-3">Article 3.3 : Hébergement des données</h4>
      <p>
        Le site localhost/8443 est hébergé par :<br />
        SCRLF<br />
        96 Bld Béssiére Paris
		scrlf@trance.local<br />
      </p>

      <h4 class="h6 mt-3">Article 3.4 : Transmission des données à des tiers</h4>
      <p>Aucune données ne sera transmises à des tiers.</p>

      <h4 class="h6 mt-3">Article 3.5 : Politique en matière de “cookies”</h4>
      <p>Nous utilisons des cookies techniques d'authentification strictement nécessaires au maintien de la session.</p>

      <h3 class="h5 mt-4">ARTICLE 4 : RESPONSABLE DU TRAITEMENT DES DONNÉES ET DÉLÉGUÉ À LA PROTECTION DES DONNÉES</h3>
      
      <h4 class="h6 mt-3">Article 4.1 : Le responsable du traitement des données</h4>
      <p>
        Les données à caractère personnelles sont collectées par Podman MariaDB Society.<br />
        Le responsable du traitement des données à caractère personnel peut être contacté de la manière suivante :<br />
        Par mail :scrlf@trance.local
      </p>

      <h4 class="h6 mt-3">Article 4.2 : Le délégué à la protection des données</h4>
      <p>
        Le délégué à la protection des données de l’entreprise ou du responsable est :<br />
        scrlf@trance.local
      </p>
      <p>
        Si vous estimez, après nous avoir contactés, que vos droits “Informatique et Libertés”, ne sont pas respectés, vous pouvez adresser une information à la CNIL.
      </p>

      <h3 class="h5 mt-4">ARTICLE 5 : LES DROITS DE L’UTILISATEUR EN MATIÈRE DE COLLECTE ET DE TRAITEMENT DES DONNÉES</h3>
      <p>
        Tout utilisateur concerné par le traitement de ses données personnelles peut se prévaloir des droits suivants, en application du règlement européen 2016/679 et de la Loi Informatique et Liberté (Loi 78-17 du 6 janvier 1978) :
      </p>
      <ul>
        <li>Droit d’accès, de rectification et droit à l’effacement des données (posés respectivement aux articles 15, 16 et 17 du RGPD) ;</li>
        <li>Droit à la portabilité des données (article 20 du RGPD) ;</li>
        <li>Droit à la limitation (article 18 du RGPD) et à l’opposition du traitement des données (article 21 du RGPD) ;</li>
        <li>Droit de ne pas faire l’objet d’une décision fondée exclusivement sur un procédé automatisé ;</li>
        <li>Droit de déterminer le sort des données après la mort ;</li>
        <li>Droit de saisir l’autorité de contrôle compétente (article 77 du RGPD).</li>
      </ul>
      <p>
        Pour exercer vos droits, veuillez vous rendre sur la page profil de votre session.<br />
        Afin que le responsable du traitement des données puisse faire droit à sa demande, l’utilisateur peut être tenu de lui communiquer certaines informations telles que : ses noms et prénoms, son adresse e-mail ainsi que son numéro de compte, d’espace personnel ou d’abonné.<br />
        Consultez le site cnil.fr pour plus d’informations sur vos droits.
      </p>

      <h3 class="h5 mt-4">ARTICLE 6 : CONDITIONS DE MODIFICATION DE LA POLITIQUE DE CONFIDENTIALITÉ</h3>
      <p>
        L’éditeur du site SCRLF se réserve le droit de pouvoir modifier la présente Politique à tout moment afin d’assurer aux utilisateurs du site sa conformité avec le droit en vigueur.
      </p>
      <p>
        Les éventuelles modifications ne sauraient avoir d’incidence sur les achats antérieurement effectués sur le site, lesquels restent soumis à la Politique en vigueur au moment de l’achat et telle qu’acceptée par l’utilisateur lors de la validation de l’achat.
      </p>
      <p>
        L’utilisateur est invité à prendre connaissance de cette Politique à chaque fois qu’il utilise nos services, sans qu’il soit nécessaire de l’en prévenir formellement.
      </p>
      <p class="text-muted">
        La présente politique, éditée le 16 novembre 2026, a été mise à jour le 16 novembre 2026.
      </p>
    </section>

		<!-- <hr class="my-5" /> -->
		<nav aria-label="Return-home-bottom" class="d-flex justify-content-center align-items-end mt-2 mb-2">
		  <BackLink data-testid="bottomlink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
        {{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
      </BackLink>
		</nav>
	</div>

</template>

<style scoped>
/* Styles for this component */
</style>
