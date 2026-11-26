# Performance — mesurer, corriger, vérifier

Objectif : optimiser uniquement les coûts démontrés, en conservant l'apparence,
les contrats API et les contrôles d'accès existants.

1. Établir les mesures de référence : build de production, navigateur isolé
   (mobile et réseau contraint), temps API, nombre et plans des requêtes SQL.
2. Traiter séparément chaque goulot confirmé. Comparer avec le même protocole ;
   abandonner les changements sans gain mesurable.
3. Vérifier les tests Laravel et Angular, le build et les parcours affectés.
4. Livrer les scripts reproductibles, les résultats avant/après et les limites
   des mesures. Préparer les instructions de déploiement sans déployer.

Les profils Chrome et données temporaires restent dans `.performance/`.
Les mesures SQL sur données synthétiques utilisent SQLite en mémoire.
Les mesures sur la base locale se limitent aux lectures publiques.
Les résultats locaux ne constituent pas des données utilisateurs réelles.

Critères : gain supérieur au bruit, aucune régression fonctionnelle ou visuelle,
aucun cache ou index sans mesure démontrant son utilité. L'URL API de production
du dépôt est un exemple : le banc navigateur redirige ce seul exemple vers l'API
locale, sans modifier la configuration de production de l'application.

Résultat : trois corrections conservées avec mesures distinctes. Le rapport et
les données sont dans `reports/performance/`. Les 35 tests Laravel et les 5 tests
Angular passent ; le build final produit les mêmes fichiers que ceux profilés.
