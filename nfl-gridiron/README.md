# Gridiron — NFL, clair et coloré

Application web NFL (saison en cours, semaines passées et à venir) en **React 19 + Vite 7 + Tailwind CSS 4**.
Trois onglets : **Calendrier** (sélecteur de Week, compte à rebours, matchs, fiche match), **Classement** (AFC / NFC par division) et **Playoffs** (tableau prévisionnel).

## Lancer le projet

```bash
# Node 20.19+ ou 22.12+
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production dans dist/
npm run preview    # sert dist/ sur http://localhost:4173
```

Optionnel : copier `.env.example` en `.env` pour activer BALLDONTLIE ou forcer le mode démo.

## Mettre le site en ligne

1. **GitHub** : créer un dépôt et y envoyer **tous les fichiers du dossier** (y compris `.gitignore`, `vercel.json`, `netlify.toml`). Ne pas envoyer `node_modules/` ni `dist/` (déjà exclus par `.gitignore`), ni un éventuel fichier `.env`.
2. **Vercel** (recommandé, gratuit) : vercel.com → *Add New… → Project* → importer le dépôt GitHub → *Deploy*. Vercel détecte Vite et lit `vercel.json`. Chaque `git push` met le site à jour automatiquement.
3. **Netlify** fonctionne de la même façon (`netlify.toml` est fourni).

`vercel.json` et `netlify.toml` installent le proxy `/api/espn-site` et `/api/espn-cdn` vers ESPN : le site en ligne n'a donc pas de problème de CORS. Sans proxy (GitHub Pages par exemple), l'appli tente l'appel direct à ESPN, puis passe en mode démo si le navigateur le bloque.

## Arborescence

```
gridiron/
├── index.html
├── package.json
├── vite.config.js            # plugins React + Tailwind, proxy anti-CORS (ESPN, BALLDONTLIE)
├── vercel.json               # déploiement Vercel + proxy ESPN
├── netlify.toml              # déploiement Netlify + proxy ESPN
├── .env.example
├── public/favicon.svg
└── src/
    ├── data/
    │   └── broadcasts.js     # programme TV France, semaine par semaine (à compléter chaque semaine)
    ├── assets/channels/      # logos des diffuseurs (beIN SPORTS 1/2/4, DAZN, L'Équipe, NFL Game Pass, RedZone)
    ├── main.jsx
    ├── App.jsx               # onglets synchronisés avec l'URL (#calendrier / #classement)
    ├── index.css             # thème Tailwind v4 (couleurs, polices, animations)
    ├── lib/
    │   ├── api.js            # appels réseau, timeout, cache, ESPN → BALLDONTLIE → démo
    │   ├── normalize.js      # réponses brutes → modèle unique (Game, Team, WeekEntry…)
    │   ├── mvp.js            # calcul du MVP & sélection des joueurs à suivre
    │   ├── fallback.js       # jeu de données de secours déterministe
    │   ├── teams.js          # 32 franchises : conférence, division, couleurs, stade
    │   ├── store.js          # état utilisateur persistant (pronos, équipe favorite) via localStorage
    │   ├── fun.js            # confettis canvas, pluie de ballons, file de notifications
    │   ├── playoffs.js       # seeds, tableau (WC → Super Bowl), projection, simulation, résultats réels
    │   ├── highlights.js     # liens vidéo d'un match terminé
    │   ├── matchStats.js     # mise en forme des stats d'équipe et des tableaux joueurs
    │   ├── broadcasts.js     # chaînes TV (logos) + recherche du diffuseur d'un match
    │   ├── color.js          # assombrit les couleurs d'équipe trop claires sous du texte blanc
    │   └── format.js         # dates/heures FR dans le fuseau de l'utilisateur, PCT, DIFF
    ├── hooks/
    │   ├── useAsync.js       # chargement + rafraîchissement + polling
    │   ├── useNfl.js         # useScoreboard, useStandings, useGameSummary, useNextKickoff
    │   ├── useCountdown.js   # compte à rebours seconde par seconde
    │   └── useFun.js         # célébrations (pronos, touchdowns), code Konami, 5 taps sur le logo
    └── components/
        ├── Header.jsx        # marque + onglets
        ├── CalendarView.jsx  # onglet Calendrier
        ├── Countdown.jsx     # bandeau « Prochain coup d'envoi » + chiffres J/H/M/S
        ├── WeekSelector.jsx  # Weeks 1–18 + playoffs (WC, DIV, CONF, SB)
        ├── GameCard.jsx      # carte match
        ├── GameDetail.jsx    # fiche match (modale plein écran sur mobile)
        ├── Players.jsx       # MvpCard + PlayersToWatch
        ├── Stadium.jsx       # photos de stade (ESPN) + illustration de repli + galerie
        ├── Ticker.jsx        # bandeau défilant des scores de la semaine
        ├── Picks.jsx         # pronostics : bande sur les cartes, panneau dans la fiche, bilan « Mes pronos »
        ├── TeamPicker.jsx    # choix de l'équipe favorite
        └── Toaster.jsx       # notifications (touchdown, prono gagné…)
        ├── StandingsView.jsx # onglet Classement
        └── ui.jsx            # logos, avatars, badges de statut, icônes, squelettes
```

## Sources de données

| Besoin | Endpoint |
| --- | --- |
| Semaine en cours + calendrier | `site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard` |
| Une semaine précise | `…/scoreboard?seasontype=2&week=13&dates=2026` (`seasontype=3` pour les playoffs) |
| Fiche match (boxscore, leaders) | `…/summary?event={EVENT_ID}` |
| Classement | `site.api.espn.com/apis/v2/sports/football/nfl/standings`, puis `cdn.espn.com/core/nfl/standings?xhr=1` |
| Secours optionnel | BALLDONTLIE `api.balldontlie.io/nfl/v1/games` (clé requise) |

**CORS.** En développement, toutes les requêtes passent par le proxy Vite (`/api/espn-site`, `/api/espn-cdn`, `/api/bdl`). En production, l'app appelle ESPN directement ; si votre hébergement bloque, déployez un proxy équivalent (rewrite Netlify/Vercel, Cloudflare Worker…) et pointez `VITE_ESPN_SITE_BASE` / `VITE_ESPN_CDN_BASE` dessus.

**BALLDONTLIE.** La clé (`BALLDONTLIE_API_KEY`) est lue uniquement par le proxy Vite et ajoutée en en-tête côté serveur : elle n'apparaît jamais dans le code envoyé au navigateur. En production, il faut donc un proxy qui injecte cette clé. L'adaptateur (`normalizeBdlGames`) se base sur le schéma public `/nfl/v1/games` ; vérifiez-le avec votre clé. Pour brancher NFLMeta ou une autre API, ajoutez un adaptateur dans `normalize.js` qui renvoie le même modèle `Game`.

**Erreurs et mode démo.** Chaque appel a un délai maximum de 9 s. En cas d'échec (réseau, CORS, HTTP, JSON invalide), l'interface affiche un bandeau « Mode démo » avec un bouton *Réessayer*, puis bascule sur `fallback.js` : un calendrier complet, des matchs dont l'état (à venir / en direct / final) suit l'heure réelle, des boxscores et un classement. Les joueurs de démo ont des noms fictifs. Pour un vrai match dont seul le résumé échoue, aucune stat n'est inventée : l'app réutilise les leaders du scoreboard.

**Rafraîchissement.** Les données sont mises en cache en mémoire (20 s pendant le live, 1 à 5 min sinon). Les scores et la fiche match se rechargent toutes les 30 s quand un match est en cours.

## Photos de stade

ESPN publie deux photos par stade, adressées par l'identifiant du stade (`venue.id`, présent dans le scoreboard comme dans le résumé de match) :

- extérieur : `https://a.espncdn.com/i/venues/nfl/day/{id}.jpg`
- intérieur : `https://a.espncdn.com/i/venues/nfl/day/interior/{id}.jpg`

Le résumé (`summary.gameInfo.venue.images`) donne aussi ces URL et indique le type de pelouse ; quand il est disponible, il complète les données du scoreboard. Les photos apparaissent en fond des cartes de match et du bandeau « Prochain coup d'envoi » (vue extérieure), dans la bannière de la fiche match (vue intérieure) et dans la section « Le stade » (les deux vues). Elles sont teintées aux couleurs des deux équipes.

Sous chaque photo, une illustration SVG de stade aux couleurs des équipes sert de fond pendant le chargement et de repli si l'image est indisponible (mode démo, stade sans identifiant, image bloquée). La section « Le stade » affiche alors une seule illustration, libellée comme telle.

## Direction artistique

Habillage « broadcast » : en-tête en dégradé bleu → violet → rose, bandeau défilant des scores, cartes de match coupées en diagonale aux couleurs des deux équipes, titres en Barlow Condensed italique, éléments inclinés (sélecteur de Week, onglets, badges), chiffres du compte à rebours qui basculent à chaque changement, entrées en cascade. Toutes les animations sont coupées si l'utilisateur a activé « réduire les animations ».

## Diffusion TV (France)

Chaque match affiche le logo de sa chaîne : sur la carte (à côté du stade), dans le bandeau « Prochain coup d'envoi », dans la fiche (« À suivre sur… ») et dans le mode live. Un match sans chaîne française affiche **NFL Game Pass**, qui diffuse tous les matchs en direct et en replay. Le calendrier affiche aussi le multiplex **RedZone** du dimanche et les **équipes au repos**.

**Ajouter une semaine** : compléter `src/data/broadcasts.js` à partir du programme publié. Une entrée par semaine (`'2-14'` = saison régulière, Week 14), avec pour chaque match `away`, `home`, `kickoff` (UTC) et `channels` (identifiants : `bein1`, `bein2`, `bein4`, `dazn_free`, `dazn`, `lequipe`). Une liste vide affiche Game Pass. Pour une nouvelle chaîne, ajouter son logo dans `src/assets/channels/` et une ligne dans `CHANNELS` (`src/lib/broadcasts.js`).

En mode démo, une semaine dont le programme est saisi reprend les vraies affiches et les vrais horaires.

## Stats du match

Pour un match en cours ou terminé, la fiche affiche, à partir du résumé ESPN (`summary`) :

- **Stats du match** (`boxscore.teams`) : yards totaux, à la passe, à la course, premiers downs, 3e et 4e tentatives (avec %), zone rouge, yards par jeu, pertes de balle, sacks subis, pénalités et temps de possession. Les barres montrent la part de chaque équipe, et l'équipe qui domine chaque ligne est mise en couleur. Pour les pertes de balle, les sacks et les pénalités, c'est le chiffre le plus bas qui gagne.
- **Stats joueurs** (`boxscore.players`) : onglets Passe / Course / Réception / Défense, avec les 4 meilleurs joueurs de chaque équipe.
- **Actions de points** (`scoringPlays`) : touchdowns, field goals et safeties, avec quart-temps, temps restant et score après l'action.
- **Probabilité de victoire** (`winprobability`) : courbe sur tout le match.

## Blessés et absents

Avant un match, ESPN publie la liste des blessés de chaque équipe (`summary.injuries`) :

- **Joueurs à suivre** : un joueur Forfait (Out), Douteux (Doubtful), sur la liste des blessés (IR), suspendu ou PUP n'y apparaît jamais. Il est remplacé par le leader suivant de son équipe (course, réception, puis défense), et un bandeau indique qui a été écarté et pourquoi. Un joueur Incertain (Questionable) peut jouer : il reste affiché, avec un badge « Incertain ».
- **Infirmerie** : une section liste les absents et incertains de chaque équipe (poste, blessure, statut), triés par poste (QB, RB, WR, TE d'abord).

La correspondance se fait sur l'identifiant ESPN du joueur, avec un repli sur le nom.

## Mode plein écran live

Sur un match en direct : bouton « Suivre en plein écran » sur la carte du match, en haut de la fiche et dans la fiche.

- Plein écran natif (API Fullscreen) si le navigateur l'autorise, sinon une surcouche plein cadre. L'écran reste allumé (Wake Lock) quand c'est possible. Échap ferme.
- **Tableau d'affichage géant** : scores animés à chaque point, quart-temps et horloge, équipe en possession du ballon, temps morts restants.
- **Terrain** : en-buts aux couleurs des équipes, position du ballon, ligne de mêlée (bleue), ligne du 1er down (jaune), tentative et distance, zone rouge qui clignote. Source : `competitions[0].situation` du scoreboard (`possession`, `down`, `distance`, `downDistanceText`, `possessionText`, `isRedZone`, `lastPlay`).
- **Dernière action**, **stats du match**, **probabilité de victoire**, **perfs du moment** (meilleur passeur, coureur et receveur de chaque équipe), **actions de points** (la plus récente en haut) et **stats joueurs**.
- Rafraîchissement toutes les 15 s (scoreboard + résumé), avec l'indicateur « MAJ il y a X s ». À la fin du match, un bouton renvoie au résumé et aux highlights.

### Célébrations animées (mode live)

- **Touchdown** : feu d'artifice aux couleurs de l'équipe (fusées et gerbes sur canvas, couleurs relevées pour ressortir sur le fond sombre), puis confettis. Le mot « TOUCHDOWN ! » arrive lettre par lettre, avec le logo de l'équipe, une carte du **marqueur** (photo, poste, « Passe de 36 yards de … ») et le nouveau score. Le tableau d'affichage tremble.
- **Field goal** : le ballon passe entre les poteaux (SVG animé), avec le botteur et la distance, puis un petit feu d'artifice.
- **Safety** et **turnover** (interception ou fumble repéré dans la dernière action) : écran court aux couleurs de l'équipe qui en profite.
- **Déclenchement** : à chaque nouvelle action de points dans le résumé ESPN (`scoringPlays`). Le marqueur, le passeur et les yards sont extraits du texte ESPN (« Travis Kelce 12 Yd pass from Patrick Mahomes (… Kick) »), et la photo vient du boxscore. Si le score bondit de 6 points ou plus avant que le résumé soit à jour, un touchdown sans marqueur est célébré. Rien n'est célébré à l'ouverture du mode live, seulement les nouvelles actions.
- **Revoir** : le bouton éclair de chaque touchdown ou field goal, dans « Actions de points », rejoue la célébration.
- L'écran se ferme seul (7 s pour un touchdown) ou au toucher. Le feu d'artifice reste visible en plein écran natif : le canvas est placé dans l'élément plein écran. Avec « réduire les animations », il n'y a ni feu d'artifice ni confettis.

En mode démo, la situation de jeu change chaque minute et les stats, actions de points et probabilités suivent l'avancement réel du match.

## Highlights

Dans la fiche d'un match terminé, une carte « Highlights » ouvre le résumé vidéo dans un nouvel onglet :

1. la vidéo ESPN du résumé de match (`summary.videos`) quand ESPN en publie une ;
2. sinon, une recherche YouTube formulée comme les titres de la chaîne officielle NFL (« Packers vs. Ravens Game Highlights NFL 2026 Week 12 ») ;
3. plus un lien vers la page du match sur ESPN.com (`espn.com/nfl/game/_/gameId/{id}`), pour les vrais matchs.

Le champ `videos` d'ESPN est souvent vide, surtout pour les matchs anciens : la recherche YouTube sert donc de lien principal la plupart du temps.

## Onglet Playoffs (tes pronostics)

Le tableau démarre **vide, sans prédiction** : c'est l'utilisateur qui le remplit.

- **Têtes de série** : les 14 qualifiés et leurs seeds suivent le classement actuel (4 leaders de division + 3 wild cards par conférence, seed 1 exempté). Le premier tour est donc connu.
- **Choix** : clique sur une équipe pour la qualifier. Le tour de division se remplit une fois les 3 duels Wild Card d'une conférence tranchés (le seed 1 reçoit le plus petit seed restant), puis viennent les finales de conférence et le Super Bowl. Re-cliquer annule.
- Le compteur « x/13 pronostics » suit l'avancement. Désigner le champion lance des confettis. « Tout effacer » remet le tableau à zéro, et « Remplir au hasard » complète le tableau aléatoirement, uniquement sur demande.
- Les choix sont sauvegardés dans le navigateur. Si le classement change l'affiche d'un duel, le choix correspondant est ignoré.
- **Course aux playoffs** : les 7 qualifiés de chaque conférence et les 3 premières équipes non qualifiées, avec leur retard sur le 7e.
- **Résultats réels** : dès que les playoffs commencent, les duels déjà joués sont verrouillés avec leur score.

## Fonctionnalités fun

Tout est stocké dans le navigateur (`localStorage`, clé `gridiron:v1`) : aucun compte, aucun serveur.

- **Pronostics.** Sur chaque match à venir, une bande « Prono » permet de choisir le vainqueur (re-cliquer annule). La fiche match a un grand sélecteur « Ton prono ». Les pronos se ferment au coup d'envoi. Pendant le match, la fiche indique si ton équipe mène. À la fin, la carte affiche « +10 » ou ton choix barré.
- **Mes pronos.** Bilan au-dessus des matchs : points (10 par bon prono), bilan V-D, % de réussite, série en cours (flamme à partir de 3) et meilleure série. Une barre montre combien de matchs de la semaine tu as pronostiqués.
- **Pile ou face.** Tire au sort tous les pronos restants de la semaine.
- **Équipe favorite.** Bouton étoile dans l'en-tête. Ses couleurs remplacent le dégradé de l'en-tête (« Go Jets ! »), ses matchs sont cerclés d'or et passent en tête du bandeau des scores, sa ligne est surlignée dans le classement, et le bandeau « Prochain coup d'envoi » affiche un raccourci vers son prochain match.
- **Célébrations.**
  - Prono gagnant : notification et confettis aux couleurs de l'équipe.
  - Score en direct qui grimpe d'au moins 6 points : alerte « Touchdown ! », avec confettis si c'est ton équipe favorite ou ton prono.
  - Le calendrier se recharge toutes les 30 s pendant les matchs, et toutes les minutes à l'approche d'un coup d'envoi.
- **Easter egg.** Code Konami (↑ ↑ ↓ ↓ ← → ← → B A) ou 5 taps rapides sur le logo : il pleut des ballons.

En mode démo, les scores en direct progressent action par action (touchdowns, field goals) selon l'heure réelle : on peut voir passer les alertes touchdown et la résolution des pronos sans données live.

## Logique métier

**Countdown.** `useNextKickoff` cherche le prochain match `pre` de la semaine en cours. S'il n'y en a plus (lundi soir, par exemple), il charge la Week suivante du calendrier. `useCountdown` se cale sur le changement de seconde. À zéro, l'app recharge les données 5 s plus tard.

**Heures.** Tout est formaté avec `Intl.DateTimeFormat` dans le fuseau du navigateur (ex. `Europe/Paris`), avec l'abréviation du fuseau affichée dans la fiche match.

**MVP (match terminé).** Score d'impact calculé sur le boxscore ESPN (`summary.boxscore.players`) :

| Catégorie | Pondération |
| --- | --- |
| Passes | 0,04 / yard · +4 / TD · −2 / INT |
| Course | 0,1 / yard · +6 / TD |
| Réception | 0,5 / réception · 0,1 / yard · +6 / TD |
| Défense | 0,6 / plaquage · +3 / sack · +1 / TFL · +1 / passe déviée · +5 / INT · +6 / TD |
| Divers | −2 / fumble perdu · +2,5 / field goal · +6 / TD sur retour |

Bonus ×1,1 pour l'équipe gagnante. La fiche affiche jusqu'à 4 chiffres clés et la ligne de stats complète. Pendant un match, le même calcul donne un « Meilleur joueur (provisoire) ». Sans boxscore, l'app retombe sur le meilleur leader statistique et affiche le badge « Estimation ».

**Joueurs à suivre (match à venir).** Pour chaque équipe : le leader à la passe, puis le meilleur coureur ou receveur (en yards). Cela donne 2 à 4 joueurs, avec leur poste et leur repère statistique de la saison.

**Classement.** Les divisions sont rattachées via `teams.js`, car l'endpoint ESPN regroupe seulement par conférence. Les seeds (1–4 leaders de division, 5–7 wild cards) viennent d'ESPN (`playoffSeed`). Si ESPN ne les fournit pas, ils sont calculés de façon simplifiée, sans départages officiels, et l'interface le signale.
