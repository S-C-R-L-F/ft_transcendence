# Transcendence

## Password Hashing

Django never stores a password in clear text. It stores a **hash** of it.
- **Hashing**: one way transformation. A hash is computed from the password. It couldn't be recovered from the hash itself. To check a login, Django hashes the submitted password and compares the two hashes password.
- **Salt**: A random string generated for each password and combined it before the hashing action. Two users with the same passsword would get different hashes. This avoid the *rainbow tables*.
- **Iterations**: The hashing is repeated a large number of times. CHecking one password stays fast for the server, brute-force attack becomes then very slow.

### Default algorithm

By default, Django use **PBKDF2** (Password Based Key Derivation Function 2). A standard function designed to derive a hash from a password. PDKDF2 relies on **SHA-256** (Secure Hash Algorithm, 256-bit hash).
With Django 5.2, the default number of iterations is **1.000.000**

```
<algorithm>$<iterations>$<salt>$<hash>
```

Example:

```
pbkdf2_sha256$1000000$Xk3...aQ$9fJ2...Lw=
```
