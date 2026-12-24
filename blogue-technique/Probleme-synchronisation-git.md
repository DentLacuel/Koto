## Conflit de synchronisation Git avant une Pull Request

J'ai rencontré une difficulté avec `git` lors d'une modification que je voulais mettre en place pour améliorer mon pipeline CI/CD. L'bjectif était d'ajouter des vérifications supplémentaires à GitHub Actions, notamment la vérification de la syntaxe JavaScript et la présence des fichiers essentiels du frontend.

Lorsque j'ai voulu envoyer mes modifications sur GitHub, Git a refusé le push:

```shell
J'ai eu ce problème avec git lors d'un pousse vers ma branche main :
Koto> git commit -m "Ajout Vérification syntaxe JavaScript pour CI"
[main affe5fd] Ajout Vérification syntaxe JavaScript pour CI
 1 file changed, 23 insertions(+)
PS C:\Users\Koto> git push origin main
To https://github.com/Koto
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'https://github.com/Koto'
```
```shell
Koto> git status
On branch main
Your branch and 'origin/main' have diverged,
and have 1 and 3 different commits each, respectively.
  (use "git pull" if you want to integrate the remote branch with yours)
```

Cette erreur indiquait que la branche distante origin/main contenait des commits que ma branche locale ne possédait pas.

En vérifiant l'historique, j'ai constaté la branche distante contenait trois commits supplémentaires provenant de précédentes Pull Requests. Il n'était donc pas possible d'effectuer un simple push sans d'abord synchroniser les historiques.

Chat-GPT m'introduit à la notion de `stash` et `rebase`(comme j'avais d'autres fichiers que git reconaissait mais n'avait pas stagé) au lieu de juste récupérer une ancienne version de l'historique Github, modifier le fichier local et repousser.

J'ai compris que le git stash permet de mettre temporairement de côté des modifications sans devoir les intégrer immédiatement dans un commit. Le rebase permet de replacer les commits d'une branche au-dessus d'une autre base. Il aide à maintenir un historique plus linéaire.

Avant de synchroniser ma branche, j'ai constaté que plusieurs fichiers locaux n'étaient pas encore suivis par Git. J'ai donc profiter de cette occasion pour faire un ménage interne de mes fichiers afin de les mieux organiser et les stacher pour ne pas les perdre apres le stash.

Après le stash j'ai vérifié l'état de mon dépôt :

```shell
Koto> git status
On branch feature/verification-ci
nothing to commit, working tree clean
```

Mon répertoire de travail était maintenant propre et prêt pour le rebase.

J'ai Synchronisé ensuite la branche avec git rebase:

```shell
git fetch origin
```
Cette commande récupère les dernières informations de GitHub sans modifier directement mes fichiers de travail.

J'ai ensuite exécuté :
```shell
git rebase origin/main
```
Le résultat obtenu était :
```shell
Successfully rebased and updated refs/heads/feature/verification-ci.
```
Le rebase avait réussi sans conflit. Contrairement à une fusion classique (merge), le rebase a replacé mes commits locaux au-dessus des derniers commits de origin/main.

J'ai fait un push vers Github et ensuite créé une Pull Request pour vérifier les modifications avant leur intégration dans la branche principale, GitHub Actions a automatiquement exécuté les vérifications configurées dans mon fichier ci.yml et le résultat des vérifications était favorables.


## Ce que cette difficulté m'a appris

Cette expérience m'a permis de mieux comprendre plusieurs concepts importants du développement avec Git :

- Une branche locale peut être différente de sa version distante. Avant de publier des modifications, il faut vérifier et synchroniser les historiques.

- git stash permet de mettre temporairement de côté des modifications sans devoir les intégrer immédiatement dans un commit.

- Le rebase permet de replacer les commits d'une branche au-dessus d'une autre base. Il aide à maintenir un historique plus linéaire, mais il réécrit les identifiants des commits concernés.

- Avant de pousser des modifications, il est important de vérifier si la branche locale est à jour avec la branche distante.