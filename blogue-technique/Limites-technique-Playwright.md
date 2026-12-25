# Automatiser les tests de l'application avec Playwright : possibilités, limites et choix techniques.

Dans le cadre du développement de Koto, j’ai voulu automatiser les tests de l’application avec Playwright afin de vérifier que les parcours importants, comme la connexion, la publication d’une annonce et la messagerie, continuaient de fonctionner après chaque modification du code.

J’ai toutefois constaté qu’automatiser une application ne consiste pas seulement à reproduire les actions d’un utilisateur dans un navigateur. Koto repose sur plusieurs services et composants : un frontend en HTML, CSS et JavaScript, une API Node.js avec Express, une base PostgreSQL, Supabase Auth et Supabase Storage, ainsi qu’un déploiement sur Render utilisant un service pour le backend et un autre pour le frontend.

## Le choix de Playwright

Playwright permet de piloter un navigateur pour simuler des actions comme ouvrir une page, remplir des formulaires, cliquer sur des boutons, intéragir avec les cookies d'un navigateur et vérifier les résultats affichés.

Pour Koto, plusieurs scénarios semblent adaptés à cette approche :

- Ouvrir la page de découverte et vérifier que les annonces s’affichent.
- Vérifier qu’un visiteur non connecté est redirigé vers la connexion lorsqu’il ouvre sa messagerie.
- Vérifier qu’un formulaire affiche un message lorsque des champs obligatoires sont manquants.
- Vérifier qu’un utilisateur connecté peut publier une annonce, contacter un vendeur ou supprimer sa propre annonce.

Les premiers scénarios dépendent surtout du navigateur et de l’interface. Les derniers traversent plusieurs services sont plus compléxes et demandent plus de configuration.

## Limitation Supabase Auth

Koto utilise Supabase Auth pour gérer l’authentification. Le frontend récupère une session et transmet un jeton d’accès à l’API. Le backend vérifie ce jeton auprès de Supabase, puis associe l’identité authentifiée à un utilisateur dans la base de données.

Un test de connexion complet doit donc tenir compte de plusieurs éléments : un compte de test valide, la disponibilité de Supabase, la création de la session et la redirection après connexion. Si le test échoue, la cause peut se trouver dans l’interface, la configuration ou un service externe.

Par exemple une approche possible consiste à conserver un test qui vérifie la connexion réelle, puis à réutiliser un état d’authentification pour les autres tests. Playwright permet d’enregistrer l’état du navigateur avec `storageState`, mais Il faut  faire attention au leakage des données. Il faut vérifier que cet état contient bien les données nécessaires à Koto et éviter de le publier sur GitHub : il peut contenir des jetons permettant d’accéder au compte.

Il faut aussi prévoir l’expiration des sessions et utiliser des comptes réservés aux tests plutôt que des comptes personnels.

## Les difficultés avec la messagerie

Pour tester la messagerie end 2 end, il faut un acheteur, un vendeur et une annonce associée au vendeur. Le test doit créer ou retrouver ces données, ouvrir une conversation, envoyer un message et vérifier sa réception.

La suppression d’une annonce pose un autre problème : le test doit vérifier que le propriétaire peut la supprimer et qu’un autre utilisateur ne le peut pas. Dans Koto, la suppression peut également entraîner celle des conversations liées à l’annonce et nécessite de gérer les photos dans Supabase Storage.

Si plusieurs tests utilisent les mêmes comptes ou les mêmes annonces, ils risquent de se perturber. Une annonce supprimée par un test peut être attendue par un autre. Il faut donc prévoir des données isolées, un ordre de préparation fiable et un nettoyage après les tests, même en cas d’échec.

## Les fichiers et les services externes

La publication d’une annonce avec photos ne se limite pas à vérifier qu’un formulaire a été envoyé. Elle implique aussi le téléversement des images, leur association à l’annonce et leur affichage. Un test complet peut détecter une incohérence entre ces étapes, mais risquerait de créer ou de supprimer de vraies données. Un environnement de test séparé est donc préférable pour les scénarios qui modifient des données.

## Le temps et la maintenance

Le plus un scénario comporte d’étapes, plus il existe de raisons pour lesquelles il peut échouer sans que la fonctionnalité ciblée soit nécessairement cassée ou défectueuse. Une réponse lente, une session expirée ou un élément qui change de nom peut rendre le test instable.

Autrement dit, un test Playwright peut échouer parce que la fonctionnalité est cassée, mais aussi parceque le test a mal attendu la réponse ou que son envirennement n'était pas prêt, par exemple:

Un test qui se connecte, publie une annonce avec photo, ouvre une conversation et envoie un message dépend de Supabase Auth, du stockage, de l’API et de la base de données. Si la photo ne se téléverse pas, le test n’atteint jamais la messagerie. Le test n'explique donc pas si l’envoi du message fonctionne, il faut comprendre pourquoi le test échoue et à quelle niveau, ce qui rend la maintenance couteuse.

## Conclusion

J'ai appris beaucoup de choses durant cette expérimentation, les difficultés rencontrées avec Playwright ne se résume pas à Supabase Auth. L’authentification en est un premier défi, mais l’automatisation complète implique aussi la gestion des rôles, des données, des fichiers, des services externes et de l’environnement d’exécution ainsi que la maintennace des tests.