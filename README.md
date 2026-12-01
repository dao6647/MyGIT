# Chat Mistral (TypeScript)

App web minimale : interface de chat dans le navigateur + serveur Node/TypeScript qui appelle l'API Mistral via le SDK officiel `@mistralai/mistralai` (modèle `mistral-small-latest`). La clé `MISTRAL_API_KEY` reste exclusivement côté serveur.

## Installation

```bash
npm install
```

Dépendances installées :

- `@mistralai/mistralai` — SDK TypeScript officiel de Mistral
- `typescript`, `tsx`, `@types/node` — outillage de développement

## Configuration

```bash
cp .env.example .env
# puis éditez .env et renseignez votre clé :
# MISTRAL_API_KEY=...
```

La clé n'est jamais envoyée au navigateur : seul le serveur contacte l'API Mistral.

## Exécution locale

Mode développement (rechargement automatique) :

```bash
npm run dev
```

Mode production :

```bash
npm run build
npm start
```

Puis ouvrez http://localhost:3000

## Structure

```
src/server.ts      Serveur HTTP + appel API Mistral (clé serveur uniquement)
public/index.html  Interface de chat
public/            Fichiers statiques servis tels quels
```
