**npm run test:all** se mettre dans le dossier frontend
Lance tous les .spec.ts d'un coup, où qu'ils se trouvent
info de tous les test

ou **npx vitest run** se mettre dans le dossier frontend
mais juste info de fail

**npx vitest run.Nom_du_fichier** se mettre dans le dossier frontend
Lance un script en particulier

**@vitest-environment jsdom**
simule un navigateur web léger en mémoire

**@cible: src/services/site/getCookie.ts**
balise personnalisée pour le script general de test

Les **mocks** sont des fausses versions d'éléments utilisés par le code

**fetchMock** simule les appels réseau


Peux tu me donner un commentaire de debut expliquant tout les test fait dans ce fichier, puis des commentaires a chaque test
et voit tu d'autre test à faire?
ne fini pas tes ligne de commentaire ni avec ";" ni avec "."
ajoute les nouveau test dans le commentaire de debut
ajoute it('\x1b[36m au test