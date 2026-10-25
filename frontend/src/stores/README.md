# À quoi sert le store ?
Dans Vue, chaque page (LoginView, HomeView, le menu...) est un composant, et chaque composant est isolé : il ne voit pas les variables des autres.

**l’information « qui est connecté ?** » intéresse plusieurs composants à la fois :
- LoginView doit l’enregistrer quand le user se connecte
- le menu deroulant doit savoir s’il affiche « profil / déconnexion ...» ou non
- la page chat doit connaitre le pseudo
- ...

Le store est un fichier à part, qui contient cette information en un seul endroit.
Tous les composants peuvent aller la lire ou la modifier.
C’est comme un tableau d’affichage, n’importe qui peut venir lire ou écrire dessus.