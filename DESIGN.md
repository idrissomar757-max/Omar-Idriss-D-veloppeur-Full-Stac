---
name: Omar Idriss
description: Portfolio Full Stack Developer, monogramme OI métallique et composition éditoriale charbon, or et ivoire.
colors:
  charcoal: "#0c0c0b"
  gold: "#c4a66a"
  ivory: "#e5ded2"
  gold-highlight: "#ead8a3"
  gold-shadow: "#8e713c"
  surface: "#151512"
typography:
  display:
    fontFamily: '"Times New Roman", "Noto Naskh Arabic", Georgia, serif'
  body:
    fontFamily: '"Segoe UI", ui-sans-serif, system-ui, sans-serif'
rounded:
  control: "999px"
  card: "14px"
  field: "6px"
spacing:
  page-max: "1180px"
  page-gutter: "clamp(20px, 4vw, 48px)"
  section-gap: "clamp(64px, 8vw, 112px)"
---

# Omar Idriss

## Overview

Identité issue de la référence fournie par l’utilisateur, conservée dans
`design/omar-idriss-brand-reference.jfif`. Le nom est **Omar Idriss** et la signature
de marque **Full Stack Developer**. Le monogramme associe les lettres O et I en or
métallique. Le fichier maître préparé à partir de la référence est conservé dans
`design/omar-idriss-monogram-master.png`.

Le portfolio sert à découvrir les réalisations, le parcours et les services, puis
à prendre contact ou télécharger le CV. Les données, liens de projets, langues
FR/EN/AR/DE et fonctionnalités existantes restent disponibles.

Les valeurs exécutées dans `frontend/src/styles.css` sont la source canonique des
tokens. `ThemeService` choisit uniquement `data-theme`; chaque écran consomme les
mêmes variables. Ce document décrit ces décisions et peut servir de référence à
la génération de composants avec Stitch.

## Colors

Charbon `#0c0c0b`, or `#c4a66a`, ivoire `#e5ded2`. L’or métallique utilise un
dégradé contenu dans les boutons et le grand nom de l’accueil. Le texte de ces
boutons reste sombre dans les deux thèmes. En thème clair, les liens et titres
dorés utilisent `#77602e` pour conserver leur lisibilité.

Les légendes, séparateurs, erreurs et confirmations ont leurs propres rôles
sémantiques. Le logo principal et les portraits s’affichent sur le fond de la
page, sans panneau opaque. Leurs contours sont définis par le canal alpha.

## Typography

Titres et nom de marque en sérif contrastée, contenus et contrôles en sans-sérif.
Les fichiers des fontes nommées dans la planche ne sont pas fournis : des piles
locales réalisent ces rôles, sans téléchargement bloquant ni dépendance réseau.
Le nom de marque reste en alphabet latin, y compris dans l’interface arabe.

## Layout

Composition d’accueil en deux colonnes : nom et présentation à gauche, logo
principal à droite. Le header reprend le logo
horizontal et les liens À propos, Projets, Parcours, Contact avec une action CV.
Services et Compétences restent accessibles depuis les sections et le menu.

Sous 1100px, le menu se replie et les contenus se recomposent en une colonne.
Les commandes restent dans le flux du document. Les captures de projets gardent
leur ratio; la galerie peut être parcourue au clavier. Aucun contenu métier ne
doit être incorporé à une image de maquette.

Le parcours Expérience emploie une frise horizontale automatique à
partir de 1101px de largeur et 700px de hauteur, lorsqu'il contient plusieurs
entrées et que les animations sont autorisées. Les étapes avancent seules lorsque
la section est visible, sans épingler la page ni déplacer son scroll. Dans les
autres cas, la même liste reste verticale dans
le flux du document; à partir de 900px, ses textes alternent autour de l'axe central.
La préférence de réduction des animations conserve cette lecture verticale.

## Elevation & Depth

Fonds opaques, séparateurs dorés fins, profondeur limitée aux surfaces. Le design
général reste sans halo lumineux, curseur personnalisé ni grille décorative
héritée de l'ancien design. Dans le seul parcours Expérience, un réseau de traits
et de points dorés accompagne la frise; le jalon actif porte une lumière contenue.
Ce décor local ne reçoit aucun événement et reste masqué aux technologies
d'assistance. Les captures réelles et le logo gardent leur rôle dans les autres sections.

## Shapes

Boutons principaux en capsule, champs de 6px, cartes de 14px. Le logo principal
reste sans cadre. Les icônes gardent un trait cohérent.

## Components

`shared/brand/BrandComponent` fournit les variantes horizontale, principale et
monogramme. Il possède le nom et la signature; les pages ne les recréent pas dans
des logos indépendants. Le PNG transparent 512px est partagé et mis en cache.
Les favicons 32px/192px, l’icône Apple 180px et `favicon.ico` utilisent le même
monogramme.

Les portraits, EDS et les couvertures de projets constituées d’un logo utilisent
des PNG transparents. Les captures d’application et scènes de jeu conservent leur
contenu. Le médaillon Dinecraft garde sa matière à l’intérieur du cercle. Les
lettres blanches de MatchUP et DRIVANA reçoivent un contour discret en thème clair,
sans ajouter de panneau. Les sources et la méthode sont conservées dans
`design/source-images` et `design/transparent-media.md`.

`shared/cv-download/CvDownloadComponent` possède le lien et le nom de téléchargement
du CV. La référence `design/omar-idriss-cv-buttons-reference.jfif` guide ses variantes :
capsule dorée principale, capsule à contour doré et commande compacte « CV » dans le
header. Sur téléphone, la commande du header devient une capsule lisible sur deux
lignes. Les capsules montrent le monogramme, « Download CV », une traduction dans
la langue active et une icône de téléchargement. En anglais, la seconde ligne
indique le format PDF. Aucun poids de fichier fictif n’est repris de la maquette.
Le reflet d’or au survol reste limité au composant; le focus clavier demeure visible.

Navigation, boutons, cartes, formulaire, fiche projet et galerie emploient les
tokens globaux. Les écrans Connexion et Dashboard conservent leurs règles et
leurs routes existantes tout en adoptant cette identité.

Chaque action présente un focus visible, un état survol et une cible utilisable.
Le formulaire relie ses erreurs aux champs et conserve les données en cas
d’échec. La boîte native `dialog` gère le focus, Échap et le fond inerte.

`shared/experience-journey/ExperienceJourneyComponent` présente les expériences
et formations dans une liste ordonnée commune aux deux dispositions. Les dates,
intitulés, organisations, lieux, logos et descriptions viennent des données API
ou du repli existant. Le lien de certification LinkedIn reste disponible. Les
jalons annelés, la progression et l'étape active utilisent l'or du thème. Les
puces électroniques sont construites en géométrie CSS 3D, sans fond rectangulaire
autour de l'objet, et portent les vrais noms des organisations. Leur copie
décorative est masquée aux technologies d'assistance; le texte de l'article
reste la source accessible.

Le parcours conserve chaque étape 4 secondes, puis effectue une transition
douce de 0,8 seconde vers la suivante et revient à la première après la dernière.
La frise n'affiche ni indicateurs, ni compteur, ni bouton de pause. Le survol
d'un texte ou le focus sur son lien suspend la lecture; le focus rend
immédiatement son étape visible. L'avancement suit le sens de lecture en arabe.
Sur mobile, les étapes restent toutes lisibles dans la frise verticale et leurs
révélations accompagnent le scroll.

## Motion

Les offres de services occupent la largeur disponible dans une grille adaptative.
Leurs titres reprennent la fonte de présentation; les liens de contact forment
un pied aligné, sans prix affiché. L’action « Parlons de votre projet » mène au formulaire et renseigne
le service choisi dans le sujet, tout en préservant un sujet personnalisé et les
autres champs déjà rédigés. Ce libellé est traduit dans les quatre langues.
Les icônes se tracent à l’apparition des offres et le filet doré suit le scroll.

La frise Expérience reprend les scènes horizontale et verticale de
`gemini_generated_video_ff509425.mp4`, dont les images de référence sont conservées
dans `reports/ui/experience-reference/`. Son module `experience-motion.ts` est
chargé à la demande avec le moteur GSAP existant. La progression horizontale est
automatique et ne modifie jamais la position de la page;
les textes apparaissent dans une courte transition et les puces changent d'inclinaison avec
l'étape active. L'avancement s'arrête lorsque moins de 60% de la section est
visible, dans un onglet masqué ou pendant une pause de lecture. Le flottement CSS
s'arrête hors écran, dans un onglet masqué et
quand les animations sont réduites. Le réseau reste limité à cette section. Un
échec de chargement laisse la frise verticale complète. Les changements de
dimensions, de langue ou de préférence et la destruction du composant révoquent
les effets concernés; l'ancienne `TimelineRevealDirective` a été supprimée.

Le mouvement suit la référence vidéo fournie : défilement à inertie Lenis,
apparition 3D du nom et du titre des projets avec GSAP/SplitText, puis distorsion
liquide des images au survol. Lenis et ScrollTrigger partagent le ticker GSAP.
Les liens d’ancrage conservent l’espace nécessaire au header fixe.

Les shaders OGL répondent à la direction et à la vitesse du pointeur. Ils restent
limités aux images de projets, conservent leur transparence et cessent de dessiner
au repos, hors écran ou lorsque l’onglet est masqué. Le tactile conserve son
défilement natif et ses images ordinaires.
Le pointeur laisse un court sillage de trois vagues amorties, plus marqué pour un
geste rapide. Les pixels suivent le mouvement et retrouvent leur position au repos.
La distorsion s’atténue aux bords du cadre; les contours transparents des logos
gardent leur couleur et leur alpha. Le canvas partage la boucle GSAP et s’initialise
uniquement au premier survol de chaque carte.

Le défilement fluide démarre automatiquement, sans bouton d’activation, à la demande
de l’utilisateur. Angular gère l’historique et Lenis effectue les déplacements;
les restaurations de position sont immédiates. Le clavier reprend la main sur
l’inertie et le bandeau de chargement reste hors du flux pour éviter les sauts.
La préférence de réduction des animations reste appliquée aux titres, au texte
défilant et aux shaders. Le nom rejoue son apparition quand on remonte dans la page.
Les titres restent lisibles sans les
modules d’animation. L’arabe est animé par mots pour préserver les liaisons des
lettres; le nom latin reste animé lettre par lettre dans cette interface.
« OMAR IDRISS » et « Projets » se déploient à l’entrée dans l’écran avec une
rotation X de 90° à 0°, un décalage de 28 ms entre les lettres et une déformation
élastique brève. L’opacité progresse séparément pour éviter les clignotements.
Le grand monogramme de l’accueil reçoit un reflet chaud et diagonal qui se répète
toutes les 5,2 secondes. Le masque reprend le PNG transparent pour que la lumière
reste sur l’or. Le reflet s’arrête hors écran, dans un onglet masqué et quand les
animations sont réduites.
Les détails techniques sont consignés dans `design/motion.md`.

Le fond du portfolio reprend les courbes ouvertes du monogramme dans de fins
contours dorés. Leur dérive lente, un reflet qui parcourt un trait et six éclats
discrets donnent de la matière au fond charbon ou ivoire. Le défilement déplace
l'ensemble avec retenue. Ce décor SVG reste derrière les contenus, sans capter
le pointeur; il se fige dans un onglet masqué et quand les animations sont
réduites. Sur mobile, les éclats et les courbes secondaires sont retirés.

Le portrait accompagne légèrement la lecture sur grand écran. Les images de
projets se dévoilent par un recadrage bref à leur première apparition, puis
retrouvent leur cadre entier. Le focus clavier les dévoile immédiatement. Le
filet doré du contact suit la progression de la section. Ces traitements
utilisent le moteur existant; ils conservent le contenu et le défilement natif
sur téléphone, ainsi qu'une présentation statique complète avec les animations
réduites.
