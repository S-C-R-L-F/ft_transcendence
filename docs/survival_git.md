# Survival Git

Petit rappel des commandes Git qui nous seront utiles sur **Transcendence**.

> Avant toute manipulation, pensez à vérifier votre branche avec `git branch` ou `git status`.

---

## Vérifier l'état du repository

```bash
git status
```

Permet de voir :

* la branche actuelle ;
* les fichiers modifiés ;
* les fichiers ajoutés à l'index ;
* les éventuels conflits.

---

## Branches

### Voir les branches

```bash
git branch
```

### Changer de branche

```bash
git checkout <branchname>
```

Exemple :

```bash
git checkout main
```

### Créer une branche et se placer dessus

```bash
git checkout -b <new-branch-name>
```

Exemple :

```bash
git checkout -b feature/login
```

> Bonne pratique : utiliser des noms explicites (comme par exemple `feature/login`, `fix/auth-bug`, `docs/readme`, etc.).

---

## Récupérer les modifications

### Récupérer les informations du remote

```bash
git fetch
```

`fetch` récupère les nouvelles informations du remote **sans modifier votre branche actuelle**.

### Mettre à jour sa branche

```bash
git pull
```

Equivalent approximatif à :

```bash
git fetch
git merge
```

> Avant de commencer à travailler, pensez à récupérer les dernières modifications de `main`.

---

## Ajouter des fichiers

### Ajouter un fichier précis

```bash
git add <filename>
```

### Ajouter plusieurs fichiers

```bash
git add <file1> <file2>
```

### Ajouter toutes les modifications

```bash
git add .
```

> Préférez `git add <filename>` lorsque vous voulez garder un contrôle précis sur ce qui sera commit.

---

## Commit

```bash
git commit -m "commit message"
```

Exemple :

```bash
git commit -m "Add login page"
```

Bonne pratique : faire des commits **petits et cohérents** : un commit = une modification logique.

---

## 🚀 Push

```bash
git push <remote-name> <branch>
```

Exemple :

```bash
git push origin main
```

Pour pousser une nouvelle branche pour la première fois :

```bash
git push -u origin <branch-name>
```

Exemple :

```bash
git push -u origin feature/login
```

Le `-u` permet ensuite de simplement faire :

```bash
git push
```

(En cas d'oubli du -u, vous aurez une fatal error, pas d'inquiétude, la commande à envoyer sera indiquée dans ce même log d'erreur.)

---

## Mettre sa branche à jour avec `main`

Si vous travaillez sur une branche :

```bash
git checkout feature/login
```

Puis :

```bash
git fetch origin
git rebase origin/main
```

ou, si votre `main` local est déjà à jour :

```bash
git rebase main
```

### Pourquoi ?

Cela permet de récupérer les dernières modifications de `main` dans votre branche de travail avant de continuer.

> **Ne faites pas `rebase` directement sur `main` si vous avez des modifications à conserver.**

En cas de conflit :

```bash
git status
```

Corrigez les fichiers concernés, puis :

```bash
git add <file>
git rebase --continue
```

Pour abandonner complètement le rebase :

```bash
git rebase --abort
```

Il est possible de gérer ses conflits de différentes façons, dans le terminal, dans vs code avec un éditeur, dans GitHub avec encore une autre interface.

---

## Stash

Le stash permet de mettre temporairement ses modifications de côté sans faire de commit.

### Sauvegarder les modifications

```bash
git stash -u
```

Le `-u` inclut également les fichiers non suivis (*untracked*).
`-u` est l'option qui remplace anciennement `--include`, qui fonctionne toujours mais est moins utilisée.

### Voir les stashs

```bash
git stash list
```

### Restaurer le dernier stash

```bash
git stash apply
```

Pour restaurer un stash spécifique :

```bash
git stash apply stash@{0}
```

### Supprimer un stash

```bash
git stash drop stash@{0}
```

### Restaurer puis supprimer automatiquement

```bash
git stash pop
```

---

## Inspecter les modifications

### Voir les fichiers modifiés

```bash
git status
```

### Voir les modifications non ajoutées

```bash
git diff
```

### Voir les modifications déjà ajoutées

```bash
git diff --staged
```

### Voir l'historique

```bash
git log
```

Version plus lisible :

```bash
git log --oneline --graph --decorate --all
```

---

## Annuler des modifications

### Annuler les modifications d'un fichier non commité

```bash
git restore <filename>
```

> Les modifications du fichier seront perdues.

### Retirer un fichier du `git add`

```bash
git restore --staged <filename>
```

Le fichier reste modifié, mais n'est plus dans le prochain commit.

---

## En cas d'erreur

### Vérifier où on se trouve

```bash
git status
git branch
```

### Annuler un rebase en cours

```bash
git rebase --abort
```

### Récupérer un commit supprimé ou perdu

```bash
git reflog
```

`reflog` permet généralement de retrouver les anciens états de `HEAD`.

> Avant d'utiliser des commandes destructives (`reset --hard`, `push --force`, etc.), demandez-vous toujours si quelqu'un d'autre travaille sur la même branche.

---

## À éviter sur une branche partagée

### Ne pas faire ça à l'aveugle

```bash
git push --force
```

Préférer, lorsque c'est réellement nécessaire :

```bash
git push --force-with-lease
```

Et surtout, **éviter de réécrire l'historique de `main`**.

---

## Workflow recommandé

Pour une nouvelle fonctionnalité :

```bash
git checkout main
git pull
git checkout -b feature/new-feature
```

Puis travailler normalement :

```bash
git status
git add <files>
git commit -m "Add my feature"
git push -u origin feature/new-feature
```

Avant de créer une PR :

```bash
git fetch origin
git rebase origin/main
```

Puis pousser les éventuelles modifications :

```bash
git push --force-with-lease
```

> Le `--force-with-lease` peut être nécessaire après un `rebase`, car le rebase réécrit l'historique de la branche.

---

## TLDR ;

```bash
# État
git status

# Branches
git branch
git checkout <branch>
git checkout -b <new-branch>

# Remote
git fetch
git pull

# Commit
git add <file>
git commit -m "message"

# Push
git push
git push -u origin <branch>

# Rebase
git fetch origin
git rebase origin/main

# Stash
git stash -u
git stash list
git stash apply
git stash pop

# Diff
git diff
git diff --staged

# Historique
git log --oneline --graph --decorate --all

# Annulation
git restore <file>
git restore --staged <file>

# Rebase
git rebase --continue
git rebase --abort

# Récupération
git reflog
```
