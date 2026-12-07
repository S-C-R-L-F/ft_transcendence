# Git Survival Guide

A quick reminder of the Git commands that will be useful throughout
the **Transcendence** project.

> Before performing any operation, remember to check your current
> branch using `git branch` or `git status`.

---

## Check the Repository Status

```bash
git status
```

This command displays:

- The current branch.
- Modified files.
- Staged files.
- Potential conflicts.

---

## Branches

### List Branches

```bash
git branch
```

### Switch Branches

```bash
git checkout <branchname>
```

Example:

```bash
git checkout main
```

### Create and Switch to a New Branch

```bash
git checkout -b <new-branch-name>
```

Example:

```bash
git checkout -b feature/login
```

> Good practice: use descriptive branch names
> (e.g. `feature/login`, `fix/auth-bug`, `docs/readme`, etc.).

---

## Retrieve Changes

### Fetch Remote Information

```bash
git fetch
```

`fetch` retrieves the latest information from the remote repository
**without modifying your current branch**.

### Update Your Branch

```bash
git pull
```

Approximately equivalent to the following when using a merge-based
pull configuration:

```bash
git fetch
git merge
```

> Before starting work, remember to retrieve the latest changes
> from `main`.

---

## Stage Files

### Stage a Specific File

```bash
git add <filename>
```

### Stage Multiple Files

```bash
git add <file1> <file2>
```

### Stage All Changes

```bash
git add .
```

> Prefer `git add <filename>` when you want precise control
> over which changes will be included in your commit.

---

## Commit

```bash
git commit -m "commit message"
```

Example:

```bash
git commit -m "Add login page"
```

Good practice: keep commits **small and consistent**:
one commit = one logical change.

---

## Push

```bash
git push <remote-name> <branch>
```

Example:

```bash
git push origin main
```

To push a new branch for the first time:

```bash
git push -u origin <branch-name>
```

Example:

```bash
git push -u origin feature/login
```

The `-u` option sets the upstream branch, allowing you to simply run:

```bash
git push
```

If you forget the `-u` option, Git may display a fatal error.
Don't worry: the command you need to run will usually be provided
in the error message.

---

## Update Your Branch with `main`

If you are working on a branch:

```bash
git checkout feature/login
```

Then:

```bash
git fetch origin
git rebase origin/main
```

Or, if your local `main` branch is already up to date:

```bash
git rebase main
```

### Why?

This allows you to integrate the latest changes from `main`
into your working branch before continuing development.

> **Do not rebase `main` directly if you have changes that
> need to be preserved.**

If a conflict occurs:

```bash
git status
```

Resolve the conflicts in the affected files, then:

```bash
git add <file>
git rebase --continue
```

To cancel the entire rebase:

```bash
git rebase --abort
```

Conflicts can be resolved in several ways: directly in the terminal,
using an editor such as VS Code, or through GitHub's conflict
resolution interface when applicable.

---

## Stash

Stashing allows you to temporarily set aside your changes
without creating a commit.

### Save Changes

```bash
git stash -u
```

The `-u` option also includes untracked files.
It is the short form of `--include-untracked`.

### List Stashes

```bash
git stash list
```

### Restore the Latest Stash

```bash
git stash apply
```

To restore a specific stash:

```bash
git stash apply stash@{0}
```

### Delete a Stash

```bash
git stash drop stash@{0}
```

### Restore and Automatically Remove a Stash

```bash
git stash pop
```

---

## Inspect Changes

### View Modified Files

```bash
git status
```

### View Unstaged Changes

```bash
git diff
```

### View Staged Changes

```bash
git diff --staged
```

### View Commit History

```bash
git log
```

A more readable version:

```bash
git log --oneline --graph --decorate --all
```

---

## Undo Changes

### Discard Unstaged Changes to a File

```bash
git restore <filename>
```

> Unstaged changes to the file will be lost.

### Unstage a File

```bash
git restore --staged <filename>
```

The file remains modified, but its changes are no longer
staged for the next commit.

---

## In Case of an Error

### Check Your Current State

```bash
git status
git branch
```

### Cancel an Ongoing Rebase

```bash
git rebase --abort
```

### Recover a Deleted or Lost Commit

```bash
git reflog
```

`reflog` generally allows you to retrieve previous states of `HEAD`.

> Before using destructive commands (`reset --hard`,
> `push --force`, etc.), always consider whether someone else
> is working on the same branch.

---

## What to Avoid on a Shared Branch

### Do Not Run This Blindly

```bash
git push --force
```

When force pushing is genuinely necessary, prefer:

```bash
git push --force-with-lease
```

Most importantly, **avoid rewriting the history of `main`**.

---

## Recommended Workflow

For a new feature:

```bash
git checkout main
git pull
git checkout -b feature/new-feature
```

Then work as usual:

```bash
git status
git add <files>
git commit -m "Add my feature"
git push -u origin feature/new-feature
```

Before creating a pull request:

```bash
git fetch origin
git rebase origin/main
```

Then push the changes, using the following command if the rebase
has rewritten previously pushed commits:

```bash
git push --force-with-lease
```

> `--force-with-lease` may be necessary after a `rebase`,
> because rebasing rewrites the branch's commit history.

---

## TL;DR

```bash
# Status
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

# History
git log --oneline --graph --decorate --all

# Undo changes
git restore <file>
git restore --staged <file>

# Rebase conflict management
git rebase --continue
git rebase --abort

# Recovery
git reflog
```