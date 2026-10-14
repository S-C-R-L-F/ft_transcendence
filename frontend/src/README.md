frontend/
├── index.html                  ← la coquille vide (<div id="app">)
├── package.json                ← dépendances (vue, pinia, bootstrap-vue-next...)
├── vite.config.ts              ← configuration de l'outil de build
├── tsconfig.json               ← configuration TypeScript
├── public/
│   └── logo.png                ← fichiers servis tels quels (logo, favicon)
└── src/
    ├── main.ts                 ← point d'entrée : crée l'app, branche Pinia, router, Bootstrap
    ├── App.vue                 ← composant racine : header + <RouterView /> + footer
    ├── router/
    │   └── index.ts            ← la liste des routes (URL → page)
    ├── views/                  ← les PAGES (une par route)
    │   ├── HomeView.vue
    │   ├── LoginView.vue
    │   ├── RegisterView.vue
    │   ├── TermsView.vue
    │   └── PrivacyView.vue
    ├── components/             ← les morceaux réutilisables 
    ├── stores/                 ← les stores Pinia (état global, ex : utilisateur connecté)
    └── assets/                 ← images et styles importés dans le code