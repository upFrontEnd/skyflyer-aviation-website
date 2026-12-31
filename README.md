# Skyflyer Aviation

Site vitrine de la chaine Twitch/Youtube Skyflyer Aviation 

## Preview

![Aperçu complet de la page d'accueil](docs/preview.png)

## Stack

- [Vue 3](https://vuejs.org/) (`<script setup>`, JavaScript uniquement, pas de TypeScript)
- [Vite](https://vitejs.dev/)
- SCSS
- [Bun](https://bun.sh/) comme gestionnaire de paquets, en local et dans la CI

## Démarrage

```bash
bun install
bun run dev
```

L'application est servie sur [http://localhost:5173](http://localhost:5173).

## Scripts

| Commande                      | Description                                                                 |
| ----------------------------- | --------------------------------------------------------------------------- |
| `bun run dev`                 | Lance le serveur de développement Vite                                      |
| `bun run build`               | Build de production dans `dist/` (exécute automatiquement `prebuild`)       |
| `bun run preview`             | Sert le build de production localement                                      |
| `bun run fetch:contributions` | Rafraîchit `flightsim-contributions.json` depuis flightsim.to               |
| `bun run fetch:behance`       | Rafraîchit `behance-contributions.json` depuis le profil Behance            |

Le script `prebuild` s'exécute automatiquement avant chaque `bun run build` : il appelle les deux scripts `fetch:*` ci-dessus pour que les données soient à jour au moment du déploiement. Si l'un des deux sites est injoignable, le build continue avec le dernier fichier JSON enregistré.

## Intégration Twitch

La section "Live en cours" (`src/components/LiveStream.vue`) affiche le vrai lecteur Twitch, plus le jeu joué et le titre du live via l'API Twitch (Helix). Ça nécessite deux identifiants dans un fichier `.env` (jamais commité, à créer en copiant `.env.example`) :

```bash
cp .env.example .env
```

1. Créer une application sur [dev.twitch.tv/console/apps](https://dev.twitch.tv/console/apps) (catégorie "Website Integration", n'importe quelle OAuth Redirect URL, ex. `http://localhost:5173`).
2. Récupérer le **Client ID** et le **Client Secret** de cette application.
3. Pour travailler en local, générer un **App Access Token** (jamais depuis le navigateur) :
   ```bash
   curl -X POST 'https://id.twitch.tv/oauth2/token' \
     -d 'client_id=TON_CLIENT_ID' \
     -d 'client_secret=TON_CLIENT_SECRET' \
     -d 'grant_type=client_credentials'
   ```
   Renseigner le `client_id` et l'`access_token` de la réponse dans `.env` (`VITE_TWITCH_CLIENT_ID` / `VITE_TWITCH_ACCESS_TOKEN`).

⚠️ **Le Client Secret ne doit jamais aller dans `.env` ni dans le code** : en local, seul l'access token généré ci-dessus y va. Il expire au bout d'environ 60 jours, il suffit alors de relancer la commande.

Pour le site en ligne, `deploy.yml` génère un token neuf à chaque déploiement, et se relance chaque lundi pour qu'il n'expire jamais. Il lui faut le secret GitHub `TWITCH_CLIENT_SECRET` (à défaut, il utilise le secret `VITE_TWITCH_ACCESS_TOKEN`, à renouveler à la main). Le token est visible dans le bundle JS, car le site est 100% statique. C'est un compromis assumé : il ne permet que de lire des données publiques (streams/jeux en cours).

Sans `.env` renseigné, le lecteur Twitch fonctionne quand même (il n'a besoin d'aucune clé), seuls le jeu et le titre du live affichent un message d'indisponibilité.

## Formulaire de contact

Le formulaire de la section Contact (`src/components/Contact.vue`) envoie les messages à `adelkamel1982@gmail.com` via [Web3Forms](https://web3forms.com/), un service gratuit qui évite d'avoir à héberger un backend juste pour recevoir des e-mails.

1. Aller sur [web3forms.com](https://web3forms.com/), renseigner `adelkamel1982@gmail.com`, récupérer la clé d'accès reçue par e-mail.
2. L'ajouter dans `.env` : `VITE_WEB3FORMS_ACCESS_KEY=ta_clé`.

Cette clé est publique par nature (Web3Forms est conçu pour qu'elle soit visible côté client, comme le Client ID Twitch) : elle permet uniquement d'envoyer des messages vers l'adresse configurée, rien d'autre. Sans `.env` renseigné, le formulaire affiche un message d'erreur clair au lieu d'échouer silencieusement.

### Anti-spam

Le formulaire inclut un piège à bots : un champ caché, invisible pour un humain, que les robots remplissent. Si ce champ est rempli, le message n'est pas envoyé.

## Espace admin (Supabase)

Le contenu éditable du site (événement, partenaires, setup, mentions légales, chaîne Twitch et vidéo YouTube) n'est pas codé en dur : il vient de [Supabase](https://supabase.com/), modifiable depuis une mini-application séparée accessible sur `/admin.html`, protégée par un compte email/mot de passe.

### 1. Créer le projet Supabase

1. Créer un compte et un nouveau projet sur [supabase.com](https://supabase.com/).
2. Dans Project Settings → API, récupérer l'**URL du projet** et la clé **anon public**.
3. Les ajouter dans `.env` : `VITE_SUPABASE_URL=` et `VITE_SUPABASE_ANON_KEY=`.

### 2. Créer les tables et les droits d'accès (Row Level Security)

Dans Supabase → SQL Editor, exécuter :

```sql
-- Événement à venir (une seule ligne, id = 1)
create table event (
  id int primary key default 1,
  active boolean not null default false,
  title text not null default '',
  description_fr text not null default '',
  description_en text not null default '',
  scheduled_flight text not null default '',
  aircraft text not null default '',
  simulator text not null default '',
  date_fr text not null default '',
  date_en text not null default '',
  url text not null default '',
  image_path text,
  image_width int,
  image_height int,
  updated_at timestamptz default now(),
  constraint event_single_row check (id = 1)
);

create table partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  href text not null,
  logo_path text,
  logo_width int,
  logo_height int,
  display_order int not null default 0
);

-- Mentions légales (une seule ligne, id = 1)
create table legal_notice (
  id int primary key default 1,
  content_html text not null default '',
  updated_at timestamptz default now(),
  constraint legal_notice_single_row check (id = 1)
);

-- Matériel (section Setup)
create table setup_items (
  id uuid primary key default gen_random_uuid(),
  side text not null check (side in ('left', 'right')),
  display_order int not null default 0,
  category_fr text not null default '',
  category_en text not null default '',
  name text not null,
  specs text not null default '',
  icon_svg text not null default '',
  href text
);

-- Réglages clé/valeur (chaîne Twitch, vidéo YouTube, brouillon d'annonce)
create table settings (
  key text primary key,
  value text
);

-- Compagnies aériennes, lues par l'overlay OBS (projet stream-navi-overlay)
create table airlines (
  id uuid primary key default gen_random_uuid(),
  icao text not null unique check (icao ~ '^[A-Z0-9]{3}$'),
  name text not null check (name <> ''),
  logo_path text,
  logo_width int,
  logo_height int,
  logo_bg text not null default '#ffffff' check (logo_bg ~ '^#[0-9a-f]{6}$')
);

alter table event enable row level security;
alter table partners enable row level security;
alter table legal_notice enable row level security;
alter table setup_items enable row level security;
alter table settings enable row level security;
alter table airlines enable row level security;

create policy "Lecture publique" on event for select using (true);
create policy "Lecture publique" on partners for select using (true);
create policy "Lecture publique" on legal_notice for select using (true);
create policy "Lecture publique" on setup_items for select using (true);
create policy "Lecture publique" on settings for select using (true);
create policy "Lecture publique" on airlines for select using (true);

create policy "Écriture admin uniquement" on event for all using (auth.role() = 'authenticated');
create policy "Écriture admin uniquement" on partners for all using (auth.role() = 'authenticated');
create policy "Écriture admin uniquement" on legal_notice for all using (auth.role() = 'authenticated');
create policy "Écriture admin uniquement" on setup_items for all using (auth.role() = 'authenticated');
create policy "Écriture admin uniquement" on settings for all using (auth.role() = 'authenticated');
create policy "Écriture admin uniquement" on airlines for all using (auth.role() = 'authenticated');
```

Puis dans Storage, créer un bucket **public** nommé `site-uploads`, avec les mêmes policies (lecture publique, écriture réservée aux utilisateurs authentifiés).

⚠️ Sans ces policies RLS, la clé publique (`VITE_SUPABASE_ANON_KEY`, forcément visible dans le code du site une fois déployé) donnerait un accès total en lecture/écriture à n'importe qui. RLS est ce qui rend cette clé sans danger : ne jamais désactiver RLS sur ces tables.

### 3. Créer le compte admin

Dans Supabase → Authentication → Users, créer manuellement un utilisateur (email + mot de passe) : c'est ce compte qui se connecte sur `/admin.html`. Puis, dans Authentication → Providers → Email, désactiver **"Allow new user signups"** : il ne doit jamais être possible de créer un compte depuis le site, seulement depuis le tableau de bord Supabase.

### 4. Utiliser l'admin

Avec `bun run dev`, ouvrir `http://localhost:5173/admin.html` et se connecter avec le compte créé à l'étape 3. Les pages disponibles :

- **Contenu du site** : Événement, Twitch et YouTube, Setup, Partenaires, Mentions légales.
- **Communication** : Annonce Stream, qui publie sur Discord.
- **Overlay navigation** : Compagnies (logo, couleur de fond, code OACI, nom).

Les images sont automatiquement redimensionnées et compressées en WebP par le navigateur avant l'envoi. Seuls les logos de compagnie en SVG sont envoyés tels quels.

Sans `.env` configuré, le site public et l'admin affichent un message d'erreur clair au lieu d'échouer silencieusement (même principe que Twitch/Web3Forms).

## Structure

```
.github/workflows/      # déploiement sur GitHub Pages (deploy.yml)
docs/                   # aperçu du site affiché en haut de ce README
public/                 # fichiers statiques servis tels quels (favicons...)
scripts/                # scripts Node exécutés hors navigateur (avant chaque build)
supabase/functions/     # fonction serveur discord-announce (page Annonce Stream)
admin.html              # point d'entrée de la mini-app d'administration (voir plus haut)
src/
  App.vue               # composant racine, assemble les sections de la page dans <main>
  main.js               # point d'entrée du site public, monte l'app Vue sur #app
  admin/                 # mini-app d'administration séparée, jamais livrée au site public
                         #   (voir vite.config.js : deux points d'entrée = deux bundles distincts)
  components/           # une SFC .vue par section de page (Header, Shop, Contact...)
  composables/          # état réactif partagé entre plusieurs composants (voir plus bas)
  lib/                   # clients de services externes partagés (ex. supabase.js)
  data/                 # données statiques ou pré-générées, importées par les composants
  styles/                # SCSS, organisé en base/ (reset, variables, polices, typo),
                         #   components/ (un partiel par composant) et layout/
  assets/                # images/animations importées directement par un composant précis
  logo/                  # logos des partenaires/plateformes (Displate, MSFS, X-Plane...)
  fonts/                 # polices auto-hébergées (.woff2), déclarées dans styles/base/_fonts.scss
  screenshots/           # captures de vol (fond de header)
```

**`src/composables/`** : chacun expose un état réactif *partagé* (le même pour tout le monde qui l'importe, pas une nouvelle instance à chaque appel), pour éviter de faire remonter un état entre composants sans lien parent/enfant direct (props/emit) :
- `useContactModal.js` / `useLegalModal.js` : ouverture/fermeture des popups de contact et de mentions légales.
- `useLocale.js` : langue détectée (`fr`/`en`) via `navigator.language`, lue par tous les composants traduits.
- `useTwitchStream.js` : récupère le live en cours via l'API Twitch pour `LiveStream.vue` et la pastille rouge du menu.
- `useEventData.js`, `usePartnersData.js`, `useLegalNoticeData.js`, `useSetupData.js`, `useSiteSettings.js` : lecture (site public) et écriture (admin) des données Supabase.

**`src/data/`** : deux types de fichiers à ne pas confondre :
- Données écrites à la main (`navigation.js`, `shop.js`, `xplane-contributions.js`) : à modifier directement pour changer le contenu du site.
- `flightsim-contributions.json` : généré automatiquement par `scripts/fetch-contributions.js`. Ne pas éditer à la main, il sera écrasé au prochain build.
- `behance-contributions.json` : généré automatiquement par `scripts/fetch-behance.js`. Même règle.

Les contenus modifiables depuis l'admin ne sont pas dans `src/data/` : ils viennent de Supabase (voir "Espace admin" plus haut).
