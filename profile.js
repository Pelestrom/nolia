'use strict';
// Le code partagé initialise un profil vide. La restauration se fait depuis
// le menu Sauvegardes dans le navigateur, sans incorporer le fichier au dépôt.
const StartProfile = {
  apply(plan, previous) {return previous || plan.initial()}
};
if(typeof module!=='undefined')module.exports=StartProfile;
