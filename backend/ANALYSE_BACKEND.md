# Analyse du backend Laravel — 24 octobre 2026

L'analyse couvre les routes API, les 13 contrôleurs, les modèles, les migrations,
les seeders, la configuration et les dépendances Composer. Les modifications
présentes avant cette intervention ont été conservées.

## Erreurs confirmées et corrigées

| Priorité | Problème | Correction |
| --- | --- | --- |
| Haute | Un compte ordinaire pouvait modifier le portfolio et consulter les messages de contact. | Contrôle du rôle `ADMIN` sur les routes d'administration. |
| Haute | Les ressources privées étaient chargées sans tenir compte de leur propriétaire. | Filtrage des demandes, transactions, notifications, événements et conversations par utilisateur, avec accès global pour l'administrateur. Un identifiant appartenant à un autre client retourne 404. |
| Haute | Les comptes désactivés pouvaient se connecter et conserver l'accès avec un jeton existant. | Refus de connexion et contrôle du compte sur chaque route protégée. |
| Haute | `two_factor_secret` pouvait apparaître dans les réponses utilisateur. | Attribut masqué lors de la sérialisation. |
| Haute | Des projets et témoignages non publiés et des services désactivés étaient exposés publiquement. | Filtrage public ; consultation complète pour l'administrateur actif. |
| Haute | Plusieurs créations échouaient avec des champs obligatoires absents ou ignoraient les données reçues. | Validations alignées sur les migrations et les modèles ; détails ci-dessous. |
| Moyenne | L'inscription ne renvoyait pas les valeurs par défaut de la base, notamment le rôle. | Rechargement de l'utilisateur avant la réponse ; le rôle reste fixé par la base à `USER`. |
| Moyenne | Aucune limite de tentatives de connexion ; les limites des routes publiques partageaient leur compteur. | Limites distinctes pour connexion, inscription et contact. |
| Moyenne | La factory utilisait `email_verified_at` et `remember_token`, absents de la table. | Migration additive et valeurs explicites de rôle et d'activation dans la factory. |
| Moyenne | Sans en-tête `Accept: application/json`, une requête API non authentifiée échouait avec `Route [login] not defined`. | Réponse JSON 401 sur les chemins API. |
| Moyenne | Les validations autorisaient des valeurs nulles sur des colonnes obligatoires, des niveaux de compétence invalides ou des dates inversées. | Validation des champs obligatoires, niveaux de 0 à 100, montants et chronologie, y compris sur PATCH. |
| Moyenne | Les booléens et certains nombres revenaient sous des types incompatibles avec les interfaces Angular. | Conversions Eloquent explicites sur les attributs concernés. |

## Alignement des contrôleurs sur le schéma

| Ressource | Contrat corrigé |
| --- | --- |
| Services | `slug` obligatoire et unique ; `price_range` remplace le champ inexistant `price`. |
| Compétences | `profile_id` obligatoire, niveau entier, ordre et icône pris en charge. |
| Expériences | `profile_id`, `type` et `location` pris en charge ; validation des dates. |
| Demandes clients | Propriétaire attribué côté serveur pour les clients ; statuts valides ; statut de traitement modifiable par l'administrateur. Les champs inexistants `budget` et `deadline` sont retirés des validations. |
| Transactions | `user_id`, `request_id`, `service_id`, `currency`, `paid_at`, `notes` ; montant borné et statut contrôlé. Écritures réservées à l'administrateur. La demande référencée doit appartenir au client concerné. |
| Notifications | `user_id`, `type`, `body`, `data`, `read_at` remplacent les champs inexistants. Le client peut modifier l'état de lecture de ses propres notifications. |
| Conversations | Jeton unique généré côté serveur, propriétaire authentifié et validation des messages. |
| Témoignages | `client_name`, `client_avatar` et `is_published` correspondent aux colonnes existantes. |
| Messages | Mise à jour de `message` au lieu de `content`, état de lecture booléen et date de réponse. |

Les listes conservent leur format de tableau JSON pour rester compatibles avec
le frontend actuel.

## Dépendances

L'audit initial des dépendances de production a signalé 23 avis concernant cinq
paquets. La mise à jour ciblée de Laravel et de ses dépendances conserve PHP 8.2
et Laravel 12. Le fichier `composer.lock` fixe les versions installées.

| Paquet | Avant | Après |
| --- | --- | --- |
| laravel/framework | 12.62.0 | 12.70.1 |
| guzzlehttp/guzzle | 7.12.3 | 7.16.0 |
| guzzlehttp/promises | 2.5.0 | 2.6.0 |
| guzzlehttp/psr7 | 2.12.3 | 2.13.2 |
| league/commonmark | 2.8.2 | 2.10.4 |
| league/flysystem | 3.35.1 | 3.36.0 |
| symfony/http-foundation | 7.4.14 | 7.4.21 |
| symfony/yaml (développement) | 7.4.14 | 7.4.21 |

L'audit complet, dépendances de développement comprises, ne signale plus d'avis
de sécurité après ces mises à jour.

Références officielles consultées : [Laravel 12.70.1](https://github.com/laravel/framework/releases/tag/v12.70.1),
[Guzzle 7.16.0](https://github.com/guzzle/guzzle/releases/tag/7.16.0),
[correctifs CommonMark](https://github.com/thephpleague/commonmark/releases/tag/2.10.2),
[avis Symfony HTTP Foundation](https://symfony.com/cve-2026-108082),
[avis Symfony YAML](https://symfony.com/cve-2026-109413).

## Vérification

Les tests utilisent SQLite en mémoire. Ils couvrent les accès anonymes, clients
et administrateurs, l'authentification, les créations et mises à jour corrigées,
la confidentialité, ainsi que les tests existants des seeders et migrations.

Résultats finaux :

- `php artisan test --compact` : **33 tests réussis, 205 assertions**. La suite
  initiale comportait 10 tests et 55 assertions.
- `composer validate --strict` : configuration valide.
- `composer --no-cache audit --locked --no-interaction` : aucun avis signalé.
- Vérification PHP : syntaxe valide dans **87 fichiers**, scripts historiques
  inclus. La vérification syntaxique de ces scripts ne les exécute pas.
- Laravel Pint : formatage conforme sur les fichiers de cette intervention.
- `git diff --check` : aucune erreur d'espacement.
- Migration `2026_10_24_000000_add_authentication_fields_to_users_table` appliquée
  sur la base SQLite locale. Elle ajoute deux colonnes nullables et ne supprime
  aucune donnée. Aucun seeder n'a été relancé sur cette base.

Pour installer ces corrections dans un autre environnement, utiliser
`composer install` avec le fichier de verrouillage mis à jour, puis
`php artisan migrate`. Le déploiement n'a pas été réalisé pendant cette analyse.

## Points restant à prévoir

- Les listes ne sont pas paginées. Une pagination nécessite une adaptation du
  frontend, qui attend actuellement des tableaux.
- Les scripts historiques à la racine de `backend`, notamment `rewrite_full.php`,
  `build_schema.php`, `setup_api.php` et `finalize_backend.php`, peuvent réécrire
  les modèles, migrations ou contrôleurs. `clean_all.php` et `test_crud.php`
  modifient ou suppriment des données. Ils ont été examinés sans être exécutés.
- `ProjectSeeder` utilise `updateOrCreate` : le relancer remplace les valeurs des
  cinq projets prédéfinis. Les tests existants vérifient l'absence de doublons et
  la préservation des comptes et des autres données de démonstration.
- Le workflow GitHub existant déploie uniquement le frontend. Aucun déploiement
  du backend n'a été effectué.
- Les tests ne remplacent pas une vérification du serveur de production, de sa
  configuration et de son moteur de base de données.
