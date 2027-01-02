// French (fr). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { fr } from "date-fns/locale/fr";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Afficher les aperçus multimédias",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Affiche les images, vidéos et aperçus de liens dans les messages.",
    "messagesMediaSettings.mediaPreviewsAlways": "Toujours",
    "messagesMediaSettings.mediaPreviewsPrivate":
        "Uniquement dans les salons privés",
    "messagesMediaSettings.mediaPreviewsNever": "Jamais",
    "messagesMediaSettings.inviteAvatars":
        "Afficher les avatars dans les invitations",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Affiche l'avatar d'un salon auquel vous êtes invité.",
    "settingsSearch.mediaPreviews": "Afficher les aperçus multimédias",
    "settingsSearch.inviteAvatars": "Afficher les avatars dans les invitations",
    "roomSettings.mediaPreviews": "Aperçus multimédias",
    "roomSettings.mediaPreviewsDefault":
        "Utiliser la valeur par défaut ({label})",
    "mediaPreview.saveFailed":
        "Impossible d'enregistrer le paramètre d'aperçu multimédia",
    "mediaPreview.hidden": "Médias masqués",
    "mediaPreview.show": "Afficher les médias",
    "mediaPreview.hiddenInvite": "Avatar d'invitation masqué",

    // Shared
    "common.turnOffCamera": "Désactiver la caméra",
    "common.turnOnCamera": "Activer la caméra",
    "common.stopSharing": "Arrêter le partage",
    "common.changeShareSource": "Changer ce que vous partagez",
    "common.screenShareOptions": "Options de partage d'écran",
    "common.shareYourScreen": "Partager votre écran",
    "fileShare.shareAFile": "Partager un fichier",
    "fileShare.controls": "Commandes du fichier partagé",
    "fileShare.play": "Lecture",
    "fileShare.pause": "Pause",
    "fileShare.seek": "Position",
    "fileShare.localVolume": "Votre volume (non envoyé à l'appel)",
    "fileShare.cannotPlay":
        "Impossible de lire ce fichier, il n'a donc pas été partagé.",
    "common.joining": "Connexion…",
    "common.join": "Rejoindre",
    "common.back": "Retour",
    "common.deleteNamed": "Supprimer « {name} » ?",
    "common.closeDialog": "Fermer la boîte de dialogue",
    "common.settings": "Paramètres",
    "common.searchResults": "Résultats de recherche",
    "common.default": "Par défaut",
    "common.mute": "Mettre en sourdine",
    "common.saving": "Enregistrement…",
    "common.unblock": "Débloquer",
    "common.block": "Bloquer",
    "common.ignore": "Ignorer",
    "common.stopIgnoring": "Ne plus ignorer",
    "common.closeMenu": "Fermer le menu",
    "common.openRoomList": "Ouvrir la liste des salons",
    "common.uploading": "Envoi en cours…",
    "common.uploadImage": "Envoyer une image",
    "common.emoji": "Émoji",
    "common.decline": "Refuser",
    "common.invitePeople": "Inviter des personnes",
    "common.close": "Fermer",
    "common.cancel": "Annuler",
    "common.loading": "Chargement…",
    "common.loadMore": "Charger plus",
    "common.notifications": "Notifications",
    "common.save": "Enregistrer",
    "common.rename": "Renommer",
    "common.nameTaken": "Ce nom est déjà utilisé dans ce pack.",
    "common.renameFailed": "Impossible de renommer.",
    "common.topic": "Sujet",
    "common.videoRoom": "Salon vidéo",
    "common.reasonOptional": "Motif (facultatif)",
    "common.actions": "Actions",
    "common.copy": "Copier",
    "common.remove": "Retirer",
    "common.add": "Ajouter",
    "common.starting": "Démarrage…",
    "common.verify": "Vérifier",
    "common.removeFromFavourites": "Retirer des favoris",
    "common.addToFavourites": "Ajouter aux favoris",
    "common.stickers": "Stickers",
    "common.retry": "Réessayer",
    "common.delete": "Supprimer",
    "common.checking": "Vérification…",
    "common.gifs": "GIF",
    "common.dragOrUseArrowKeysTo":
        "Faites glisser ou utilisez les flèches pour redimensionner",
    "common.resizePicker": "Redimensionner le sélecteur",
    "common.noResults": "Aucun résultat",
    "common.memberCount": "{count, plural, one {# membre} other {# membres}}",
    "common.replyCount": "{count, plural, one {# réponse} other {# réponses}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Mises à jour automatiques",
    "aboutSettings.updateOnMetered":
        "Mettre à jour sur les connexions limitées",
    "aboutSettings.updateOnMeteredHint":
        "Téléchargements automatiques aussi en données mobiles",
    "aboutSettings.version": "Version",
    "aboutSettings.currentVersionV": "Version actuelle v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Rechercher des mises à jour",
    "aboutSettings.autoUpdateHint":
        "Télécharger et installer les mises à jour automatiquement.",
    "aboutSettings.autoUpdateOneTapHint":
        "Télécharger les mises à jour automatiquement. Il faut encore toucher une fois pour installer.",
    "aboutSettings.updateAvailable": "Mise à jour disponible",
    "aboutSettings.reloading": "Rechargement…",
    "aboutSettings.update": "Mettre à jour",
    "aboutSettings.reloadToUpdate": "Recharger pour mettre à jour",
    "aboutSettings.youReOnTheLatestVersion":
        "Vous utilisez la dernière version.",
    "aboutSettings.credits": "Crédits",
    "aboutSettings.creditsMidiInstruments": "Instruments MIDI",
    "aboutSettings.creditsSoundFont":
        "par {author}, d'après Phoenix de {original}. Sous licence CC BY ; adapté au General MIDI et compressé pour Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Instruments absents du MT-32 : {microgm} par {microgmAuthor} (WTFPL) et {generalUser} par {generalUserAuthor}.",
    "aboutSettings.installApp": "Installer l’application",
    "aboutSettings.installAppDesc":
        "Ajouter Zam à l’écran d’accueil ou au dock",
    "aboutSettings.installIosHint":
        "Appuyez sur Partager, puis sur « Sur l’écran d’accueil ».",
    "aboutSettings.install": "Installer",
    "aboutSettings.troubleshooting": "Dépannage",
    "aboutSettings.clearCacheAndResync": "Vider le cache et resynchroniser",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Répare les salons manquants ou bloqués. Vous restez connecté.",
    "aboutSettings.resyncing": "Resynchronisation…",
    "aboutSettings.clearCache": "Vider le cache",
    "aboutSettings.updateCheckFailed": "Échec de la recherche de mises à jour",
    "aboutSettings.downloadFailed": "Échec du téléchargement",
    "aboutSettings.installFailed": "Échec de l'installation",
    "aboutSettings.failedToCheckForUpdates":
        "Impossible de rechercher des mises à jour.",
    "aboutSettings.sourceCodeOnGitHub": "Code source sur GitHub",
    "aboutSettings.pushGatewaySource":
        "Code source de la passerelle push (Zygnal)",
    "links.website": "Site web",
    "links.github": "GitHub",
    "links.downloadApps": "Télécharger les applications",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Profil",
    "accountSettings.yourAvatar": "Votre avatar",
    "accountSettings.changeAvatar": "Changer d'avatar",
    "accountSettings.yourDisplayName": "Votre nom d'affichage",
    "accountSettings.saved": "Enregistré",
    "accountSettings.account": "Compte",
    "accountSettings.userId": "Identifiant utilisateur",
    "accountSettings.homeserver": "Serveur d'accueil",
    "accountSettings.connection": "Connexion",
    "accountSettings.presence": "Présence",
    "accountSettings.password": "Mot de passe",
    "accountSettings.currentPassword": "Mot de passe actuel",
    "accountSettings.newPassword": "Nouveau mot de passe",
    "accountSettings.confirmNewPassword": "Confirmer le nouveau mot de passe",
    "accountSettings.signOutAllOtherSessions":
        "Déconnecter toutes les autres sessions",
    "accountSettings.changing": "Modification…",
    "accountSettings.changePassword": "Changer le mot de passe",
    "accountSettings.passwordChanged": "Mot de passe modifié.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Ce serveur ne permet pas de changer votre mot de passe depuis cette application.",
    "accountSettings.managedByProvider":
        "Votre mot de passe, vos sessions et votre compte sont gérés sur la page de compte de votre fournisseur de connexion.",
    "accountSettings.manageAccount": "Gérer le compte",
    "accountSettings.emailPhoneNumbers": "E-mail et numéros de téléphone",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "Aucune adresse e-mail ni aucun numéro de téléphone n'est associé à ce compte.",
    "accountSettings.email": "E-mail",
    "accountSettings.phone": "Téléphone",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Ce serveur ne permet pas de les gérer depuis cette application.",
    "accountSettings.threePidsManagedByProvider":
        "Ils sont gérés sur la page de compte de votre fournisseur de connexion.",
    "accountSettings.logOut": "Se déconnecter",
    "accountSettings.lastDeviceTitle": "C’est votre seul appareil connecté",
    "accountSettings.lastDeviceBackedUp":
        "Votre historique chiffré est sauvegardé, mais vous aurez besoin de votre clé de récupération pour le lire après vous être reconnecté.",
    "accountSettings.lastDeviceNoBackup":
        "La déconnexion fera perdre définitivement les clés de chiffrement stockées sur cet appareil. Sans sauvegarde des clés ni autre appareil vérifié, votre historique de messages chiffrés ne pourra pas être récupéré.",
    "accountSettings.logOutAnyway": "Se déconnecter quand même",
    "accountSettings.dangerZone": "Zone de danger",
    "accountSettings.deactivateAccount": "Désactiver le compte…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "La désactivation est définitive et ne peut pas être annulée.",
    "accountSettings.eraseMessagesWherePossible":
        "Effacer les messages si possible",
    "accountSettings.deactivating": "Désactivation…",
    "accountSettings.deactivateAccount2": "Désactiver le compte",
    "accountSettings.avatarUploadFailed": "Échec de l'envoi de l'avatar",
    "accountSettings.failedToRemoveAvatar": "Impossible de retirer l'avatar",
    "accountSettings.failedToSaveName": "Impossible d'enregistrer le nom",
    "accountSettings.couldNotSetPresence": "Impossible de définir la présence",
    "accountSettings.failedToChangePassword":
        "Impossible de changer le mot de passe",
    "accountSettings.failedToDeactivateAccount":
        "Impossible de désactiver le compte",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Déconnecter {userId}",
    "accountSwitcher.confirm": "Confirmer",
    "accountSwitcher.signOut2": "Se déconnecter",
    "accountSwitcher.addAccount": "Ajouter un compte",
    "accountSwitcher.accountMenu": "Menu du compte",
    "accountSwitcher.closeAccountMenu": "Fermer le menu du compte",
    "accountSwitcher.back": "Retour",
    "accountSwitcher.setYourStatus": "Définir votre statut",
    "accountSwitcher.setAStatus": "Définir un statut",
    "accountSwitcher.editProfile": "Modifier le profil",
    "accountSwitcher.switchAccounts": "Changer de compte",
    "accountSwitcher.couldNotSetPresence": "Impossible de définir la présence",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Ouvrir l'appel",
    "activeCallBanner.open": "Ouvrir",
    "activeCallBanner.ringing": "Sonnerie…",
    "activeCallBanner.voiceCallInCall": "Appel vocal · {length} dans l'appel",
    "activeCallBanner.leave": "Quitter",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Aligner mes messages à droite (bulles)",
    "appearanceSettings.bubbleAllMessages": "Bulles pour tous les messages",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Les messages de tout le monde, pas seulement les vôtres",
    "appearanceSettings.floatingComposer": "Zone de saisie flottante",
    "appearanceSettings.floatingComposerDesc":
        "Les messages s’affichent derrière et autour",
    "appearanceSettings.highlightMentions": "Surligner les mentions",
    "appearanceSettings.highlightMentionsDesc":
        "Mentions, réponses et règles de surbrillance en jaune",
    "appearanceSettings.showNameColours": "Afficher les couleurs des noms",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Noms dans la couleur choisie par chacun",
    "appearanceSettings.spaceClickOverview": "Afficher l’aperçu de l’espace",
    "appearanceSettings.spaceClickOverviewDesc":
        "Au lieu d’ouvrir le dernier salon",
    "appearanceSettings.hideMutedUnread":
        "Masquer les points de non-lus des salons en sourdine",
    "appearanceSettings.hideMutedUnreadDesc":
        "Les mentions et salons marqués non lus restent visibles",
    "appearanceSettings.splitHomeDms":
        "Séparer les messages privés de l'accueil",
    "appearanceSettings.splitHomeDmsDesc":
        "Leur propre bouton dans la barre des espaces",
    "appearanceSettings.hideEmptyHome": "Masquer l'accueil lorsqu'il est vide",
    "appearanceSettings.hideEmptyHomeDesc":
        "Tant que tous vos salons sont dans des espaces",
    "appearanceSettings.homeAllRooms":
        "Afficher toutes les discussions dans l'accueil",
    "appearanceSettings.homeAllRoomsDesc":
        "Ajoute un bouton # pour les salons qui ne sont dans aucun espace",
    "appearanceSettings.keepRoomListOpen": "Garder la liste des salons ouverte",
    "appearanceSettings.roomListStyle": "Style de la liste des salons",
    "appearanceSettings.roomListStyleHint":
        "Avec des icônes ou les images des salons. L'ordre se choisit dans le menu de la liste des salons.",
    "appearanceSettings.roomListChannels": "Salons",
    "appearanceSettings.roomListClassic": "Classique",
    "appearanceSettings.roomListClassicNames": "Classique, sans messages",
    "appearanceSettings.roomPictureSize": "Taille des images",
    "appearanceSettings.roomPictureLarge": "Grande",
    "appearanceSettings.roomPictureMedium": "Moyenne",
    "appearanceSettings.roomPictureSmall": "Petite",
    "appearanceSettings.donTAutoCloseTheRoom":
        "En changeant d’espace. Ouvrir un salon la ferme.",
    "appearanceSettings.timestamps": "Horodatage",
    "appearanceSettings.timeFormat": "Format de l'heure",
    "appearanceSettings.dateFormat": "Format de la date",
    "appearanceSettings.customDatePattern": "Format de date personnalisé",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Aperçu :",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· jetons date-fns, par ex. yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Format invalide - utilisez des jetons date-fns en minuscules comme yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Toujours afficher les dates complètes",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "Au lieu de « Aujourd’hui » et « Hier »",
    "appearanceSettings.reduceMotion": "Réduire les animations",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "Le réglage de votre appareil s’applique toujours aussi",
    "appearanceSettings.custom": "Personnalisé",
    "appearanceSettings.12Hour": "12 heures",
    "appearanceSettings.24Hour": "24 heures",
    "appearanceSettings.language": "Langue",
    "appearanceSettings.displayLanguage": "Langue d'affichage",
    "appearanceSettings.displayLanguageHint":
        "Le changement recharge l’application.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Redirection…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Fermer les paramètres",
    "appSettings.searchSettings": "Rechercher dans les paramètres…",
    "appSettings.clearSearch": "Effacer la recherche",
    "appSettings.searchSettings2": "Rechercher dans les paramètres",
    "appSettings.noSettingsMatch": "Aucun paramètre ne correspond",
    "appSettings.noSettingsMatch2":
        "Aucun paramètre ne correspond à « {searchQuery} ».",
    "appSettings.resultCount":
        "{count, plural, one {# résultat} other {# résultats}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Redirection…",
    "appShell.notificationAccountNotSignedIn":
        "Cette notification est pour {userId}, qui n'est pas connecté sur cet appareil.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Fil",
    "appShell.noRoomsYet": "Aucun salon pour l'instant",
    "appShell.resizeRoomList": "Redimensionner la liste des salons",
    "appShell.createARoomOrStartA":
        "Créez un salon ou démarrez une conversation privée pour commencer.",
    "appShell.nothingInHome": "Rien dans l'Accueil",
    "appShell.allOfYourRoomsLiveIn":
        "Tous vos salons se trouvent dans des espaces - ouvrez-en un pour les voir. Les salons et messages directs hors espace apparaissent ici.",
    "appShell.noDmOpen": "Aucune conversation ouverte",
    "appShell.noDmOpenDesc":
        "Choisissez un message privé dans la liste ou démarrez-en un nouveau.",
    "appShell.openRoomList": "Ouvrir la liste des salons",
    "appShell.someone": "Quelqu'un",
    "appShell.isCalling": "{name} vous appelle",
    "appShell.incomingCall": "Appel entrant",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "Le stockage hors ligne des messages est indisponible pour cette session : l'historique ne sera pas conservé pour la prochaine fois.",
    "appShell.couldnTSendYourReplyIt":
        "Impossible d'envoyer votre réponse. Elle a été enregistrée comme brouillon.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Votre réponse depuis la notification a été enregistrée comme brouillon",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Votre serveur cesse de vous envoyer les messages des utilisateurs bloqués : les nouveaux ne peuvent donc pas être affichés. Pour masquer les messages de quelqu'un tout en pouvant les lire, ignorez cette personne. La liste est stockée sur votre compte et s'applique à toutes vos sessions.",
    "blockedUsersSettings.youHavenTBlockedAnyone":
        "Vous n'avez bloqué personne.",
    "blockedUsersSettings.failed": "Échec",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Utilisateurs ignorés",
    "ignoredUsers.description":
        "Les messages des utilisateurs ignorés sont réduits, et vous pouvez afficher chacun d'eux. Vous ne recevez pas de notifications de leur part, et leurs messages privés et invitations sont masqués. La liste s'applique à toutes vos sessions, mais d'autres applications peuvent ne rien masquer.",
    "ignoredUsers.enabled": "Masquer les utilisateurs ignorés",
    "ignoredUsers.none": "Vous n'ignorez personne.",
    "ignoredUsers.failed":
        "Impossible de modifier votre liste d'utilisateurs ignorés. Réessayez.",
    "ignoredUsers.ignoreFor": "Ignorer pendant",
    "ignoredUsers.oneDay": "1 jour",
    "ignoredUsers.oneWeek": "1 semaine",
    "ignoredUsers.untilTurnedOff": "Jusqu'à ce que je le désactive",
    "ignoredUsers.until": "Ignoré jusqu'à {time}",
    "ignoredUsers.messageFrom": "Message d'un utilisateur ignoré",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# message ignoré} other {# messages ignorés}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# message bloqué} other {# messages bloqués}}",
    "ignoredUsers.show": "Afficher",
    "ignoredUsers.hide": "Masquer",
    "ignoredUsers.invitesHidden":
        "Invitations d'utilisateurs ignorés : {count} masquée(s).",
    "ignoredUsers.invitesShown":
        "Affichage des invitations d'utilisateurs ignorés.",
    "ignoredUsers.ignoreHint":
        "Réduit ses messages. Vous pouvez toujours les afficher.",
    "ignoredUsers.blockHint":
        "Votre serveur cesse de vous envoyer ses messages.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Les autocollants de ces personnes sont masqués sur cet appareil. Leurs messages restent visibles.",
    "hiddenStickerSendersSettings.noneHidden":
        "Vous n'avez masqué les autocollants de personne.",
    "hiddenStickerSendersSettings.unhide": "Afficher",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Profil",
    "callParticipantMenu.input": "Entrée",
    "callParticipantMenu.output": "Sortie",
    "callParticipantMenu.opening": "Ouverture…",
    "callParticipantMenu.message": "Message",
    "callParticipantMenu.mention": "Mentionner",
    "callParticipantMenu.userVolume": "Volume de l'utilisateur",
    "callParticipantMenu.soundboardVolume": "Volume de la table de sons",
    "callParticipantMenu.suppressNoise": "Supprimer son bruit de fond",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Inutile : son application le fait déjà",
    "callParticipantMenu.hideVideo": "Masquer la vidéo",
    "callParticipantMenu.kicking": "Expulsion…",
    "callParticipantMenu.confirmKick": "Confirmer l'expulsion de {name} ?",
    "callParticipantMenu.kickFromRoom": "Expulser {name} du salon",
    "callParticipantMenu.banning": "Bannissement…",
    "callParticipantMenu.confirmBan": "Confirmer le bannissement de {name} ?",
    "callParticipantMenu.ban": "Bannir {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Impossible d'ouvrir un message direct",
    "callParticipantMenu.couldNotKick": "Impossible d'expulser {name}",
    "callParticipantMenu.couldNotBan": "Impossible de bannir {name}",
    "callParticipantMenu.disconnectFromVoice": "Déconnecter du vocal",
    "callParticipantMenu.disconnecting": "Déconnexion…",
    "callParticipantMenu.confirmDisconnect":
        "Confirmer la déconnexion de {name} du vocal ?",
    "callParticipantMenu.couldNotDisconnect":
        "Impossible de déconnecter {name}",
    "callKick.notPermitted":
        "Vous ne pouvez pas déconnecter ce membre du vocal",
    "callKick.removedFromVoice": "{name} vous a retiré du salon vocal",
    "callKick.removedByServer": "Vous avez été retiré de l'appel",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Chiffré de bout en bout : seules les personnes de cet appel peuvent le voir et l'entendre.",
    "callEncryption.encryptedShort": "Chiffré",
    "callEncryption.partial":
        "Chiffré de bout en bout, sauf {names} : leur application envoie le son et la vidéo sans chiffrement. Vous pouvez les entendre et les voir, mais pas l'inverse tant que leur application ne prend pas en charge les appels chiffrés.",
    "callEncryption.partialShort": "Partiellement chiffré",
    "callEncryption.notEncrypted":
        "Pas chiffré de bout en bout : le serveur d'appel peut voir et entendre cet appel. Les appels dans les salons chiffrés sont chiffrés.",
    "callPopout.blocked":
        "Impossible d'ouvrir la fenêtre détachée. Autorisez les pop-ups pour ce site et réessayez.",
    "callPopout.bringBack": "Ramener",
    "callPopout.focusWindow": "Afficher la fenêtre",
    "callPopout.inOtherWindow":
        "Cet appel est ouvert dans une fenêtre détachée.",
    "callPopout.popOut": "Détacher l'appel",
    "callPopout.returnToMain": "Revenir à la fenêtre principale",
    "callPopout.windowTitle": "{room} (appel)",
    "callView.ringing": "Sonnerie…",
    "callView.openChat": "Ouvrir la discussion",
    "callView.noOneIsInThisCall": "Personne n'est dans cet appel",
    "callView.backToGrid": "Retour à la grille",
    "callView.widgets": "Widgets",
    "callView.noWidgets": "Aucun widget dans ce salon.",
    "callView.openWidgetInCall": "Ouvrir {widget} dans l'appel",
    "callView.closeWidgetInCall": "Fermer {widget} dans l'appel",
    "callView.focusWidget": "Afficher {widget}",
    "callView.closeWidget": "Fermer le widget",
    "callView.widgetInMainWindow": "Ouvrir dans la fenêtre principale",
    "callView.widgetInCall": "Ouvert dans l'appel",
    "callView.openInCall": "Ouvrir dans l'appel",
    "callView.showWidgetHere": "Afficher ici à la place",
    "callView.screenShareQuality": "Qualité du partage d'écran",
    "callView.optionsFor": "Options pour {name}",
    "callView.muted": "Micro coupé",
    "callView.deafened": "Son coupé",
    "callView.mutedForYou": "Rendu muet pour vous",
    "callView.deviceCountPill": "{count} appareils",
    "callView.thisDevice": "Cet appareil",
    "callView.enableAudio": "Activer l'audio",
    "callView.onHold": "En attente pendant un autre appel",
    "callView.resume": "Reprendre",
    "callView.speakerOn": "Utiliser le haut-parleur",
    "callView.speakerOff": "Désactiver le haut-parleur",
    "callView.unmute": "Réactiver le micro",
    "callView.undeafen": "Réactiver le son",
    "callView.deafen": "Couper le son",
    "callView.disconnect": "Se déconnecter",
    "callView.joinCall": "Rejoindre l'appel",
    "callView.muteShareAudio": "Couper le son du partage",
    "callView.unmuteShareAudio": "Réactiver le son du partage",
    "callView.you": "Vous",
    "callView.sScreen": "Écran de {name}",
    "callView.yourScreen": "Votre écran",
    "callView.exitSpotlightFor": "Quitter la mise en avant de {label}",
    "callView.spotlight": "Mettre en avant {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Créer un sondage",
    "createPollDialog.create": "Créer",
    "createPollDialog.hideResultsUntilClosed":
        "Masquer les résultats jusqu’à la clôture",
    "createPollDialog.question": "Question",
    "createPollDialog.askSomething": "Posez une question…",
    "createPollDialog.options": "Options",
    "createPollDialog.option": "Option {value}",
    "createPollDialog.removeOption": "Retirer l'option",
    "createPollDialog.addOption": "+ Ajouter une option",
    "createPollDialog.allowSelectingMultipleOptions":
        "Autoriser plusieurs choix",
    "createPollDialog.creating": "Création…",
    "createPollDialog.failedToCreatePoll": "Impossible de créer le sondage",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "Le chiffrement est désactivé sur cet appareil car son stockage est plein : les messages chiffrés ne peuvent être ni lus ni envoyés. Libérez de l'espace, puis réessayez.",
    "cryptoUnavailableBanner.offLocked":
        "Le chiffrement est désactivé sur cet appareil car une notification utilisait encore ses clés : les messages chiffrés ne peuvent être ni lus ni envoyés.",
    "cryptoUnavailableBanner.offOther":
        "Le chiffrement est désactivé sur cet appareil : les messages chiffrés ne peuvent être ni lus ni envoyés, et ses clés de chiffrement n'ont pas été publiées.",
    "cryptoUnavailableBanner.tryAgain": "Réessayer",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Libérez d'abord de l'espace",
    "cryptoUnavailableBanner.syncPaused":
        "Le chiffrement n'a pas pu démarrer : cette session ne se synchronise plus, pour conserver les clés que les autres vous envoient. Rechargez pour réessayer.",
    "cryptoUnavailableBanner.syncPaused.app":
        "Le chiffrement n'a pas pu démarrer : cette session ne se synchronise plus, pour conserver les clés que les autres vous envoient. Redémarrez Zam pour réessayer.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Ignorer l'avertissement de chiffrement",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Table de sons",
    "soundboard.yourVolume": "Volume de vos sons",
    "soundboard.empty":
        "Aucun son pour l'instant. Ajoutez-en dans Paramètres, Émotes, ou dans les paramètres d'un salon.",
    "soundboard.sendFailed": "Impossible d'envoyer ce son dans l'appel.",
    "soundboard.add": "Ajouter un son",
    "soundboard.limits":
        "Fichiers audio jusqu'à {seconds} secondes et {kb} Ko.",
    "soundboard.pack": "Pack",
    "soundboard.newPack": "Nouveau pack",
    "soundboard.packName": "Nom du pack",
    "soundboard.enterAPackName": "Saisissez un nom de pack.",
    "soundboard.name": "Nom du son",
    "soundboard.uploadFailed": "Impossible d'envoyer le son.",
    "soundboard.removeFailed": "Impossible de le retirer.",
    "soundboard.previewFailed": "Impossible de lire ce son.",
    "soundboard.preview": "Écouter",
    "soundboard.remove": "Retirer le son",
    "soundboard.notFound": "Ce son n'est plus dans le pack.",
    "soundboard.noSounds": "Aucun son dans ce pack",
    "soundboard.deletePack": "Supprimer le pack",
    "soundboard.deletePackDetail": "Le pack et tous ses sons seront supprimés.",
    "soundboard.normalizeTitle": "Normaliser « {name} » ?",
    "soundboard.normalizeDetail":
        "Chaque son à 1 dB ou plus du volume cible est réencodé, ce qui peut légèrement réduire sa qualité.",
    "soundboard.inheritedFrom": "De {sourceName}",
    "soundboard.addToMine": "Ajouter aux miens",
    "soundboard.useEverywhere": "Utiliser dans tous les appels",
    "soundboard.usedEverywhere": "Dans tous les appels",
    "soundboard.useEverywhereHint":
        "Proposer ce pack dans vos appels de tous les salons, pas seulement celui-ci.",
    "soundboard.globalFailed": "Impossible de modifier où ce pack est proposé.",
    "soundboard.addedToYours":
        "{count, plural, one {# son ajouté à votre pack.} other {# sons ajoutés à votre pack.}}",
    "soundboard.heardInCall": "Joués dans cet appel",
    "soundboard.addToMySoundboard": "Ajouter à ma soundboard",
    "soundboard.addToMineNamed": "Ajouter {name} à ma soundboard",
    "soundboard.copyFailed": "Impossible d'ajouter le son.",
    "soundboard.joinSoundFailed": "Impossible d'enregistrer ton son d'arrivée.",
    "soundboard.alreadyYours": "Déjà dans votre pack.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Utilisez de 1 à 100 lettres, chiffres, tirets ou tirets bas (A-Z, 0-9). Les espaces deviennent des tirets bas.",
    "soundboard.noPermission":
        "Vous ne pouvez pas modifier les sons dans ce salon.",
    "soundboard.notAudio": "Ce n'est pas un fichier audio.",
    "soundboard.tooBig": "Ce fichier est trop volumineux.",
    "soundboard.tooLong":
        "Les sons peuvent durer au maximum {seconds} secondes.",
    "soundboard.unreadable": "Impossible de lire ce fichier audio.",
    "soundboard.emoji": "Emoji",
    "soundboard.noEmoji": "Aucun emoji",
    "soundboard.clearEmoji": "Effacer l'emoji",
    "soundboard.editEmoji": "Modifier l'emoji",
    "soundboard.emojiFailed": "Impossible d'enregistrer cet emoji.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Choisir une image",
    "packUpload.chooseSound": "Choisir un son",
    "packUpload.stop": "Arrêter",
    "packUpload.notAnImage":
        "Ce fichier n'est pas une image. Utilisez une image, ou une vidéo de 20 secondes et 8 Mo au plus.",
    "packUpload.imageHint":
        "Pour une image nette, utilisez au moins 128×128 pixels pour les émojis et 512×512 pour les stickers. Les émojis et stickers ne sont pas chiffrés, même dans les salons chiffrés : votre serveur peut donc les voir.",
    "packUpload.failed": "Impossible d'ajouter ce fichier.",
    "packUpload.volume": "Volume",
    "packUpload.normalize": "Normaliser",
    "packUpload.clipping":
        "À ce volume, le son saturera. Baissez-le pour éviter la distorsion.",
    "soundboard.normalize": "Normaliser le volume",
    "soundboard.normalizeProgress": "{done} sur {total} normalisés",
    "soundboard.normalizeStop": "Arrêter",
    "soundboard.normalizeDone":
        "Normalisés : {changed}, ignorés : {skipped}, échecs : {failed}.",
    "soundboard.normalizeStopped":
        "Arrêté. Normalisés : {changed}, ignorés : {skipped}, échecs : {failed}.",
    "soundboard.normalizeFailed":
        "Impossible d'enregistrer les sons normalisés.",
    "customPackSettings.add": "Ajouter : {singular}",
    "customPackSettings.shortcode": "code court",
    "customPackSettings.sticker": "Sticker",
    "customPackSettings.remove": "Retirer : {toLowerCase}",
    "customPackSettings.removeDetail":
        "Les messages déjà envoyés continueront de l'afficher.",
    "customPackSettings.image": "Image",
    "customPackSettings.chooseAtLeastOneUsage": "Choisissez au moins un usage.",
    "customPackSettings.failedToRemove": "Impossible de retirer : {singular}",
    "customPackSettings.failedToUpdateUsage":
        "Impossible de mettre à jour l'usage",
    "customPackSettings.noCustomImages": "Aucune image personnalisée",
    "customPackSettings.noCustomEmojis": "Aucun émoji personnalisé",
    "customPackSettings.noCustomStickers": "Aucun sticker personnalisé",
    "customPackSettings.stagedPreview": "Aperçu de l'image sélectionnée",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(vide)",
    "debugEventItem.redacted": "SUPPRIMÉ",
    "debugEventItem.id": "id : {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "PANNEAU DE DÉBOGAGE",
    "debugPanel.sync": "Synchro :",
    "debugPanel.refresh": "↻ actualiser",
    "debugPanel.copied": "copié",
    "debugPanel.copy": "⧉ copier",
    "debugPanel.unreadState": "ÉTAT NON LU",
    "debugPanel.unread": "non lus :",
    "debugPanel.highlight": "surlignés :",
    "debugPanel.userid": "userId :",
    "debugPanel.readuptoid": "readUpToId :",
    "debugPanel.readidxInTimeline": "readIdx dans le fil :",
    "debugPanel.noReceipt": "aucun accusé",
    "debugPanel.n1NotInWindow": "-1 (hors de la fenêtre !)",
    "debugPanel.events": "/ {totalEvents} événements",
    "debugPanel.lastEventSender": "expéditeur du dernier événement :",
    "debugPanel.me": "(moi :",
    "debugPanel.notificationEventsAfterReadMarker":
        "événements notifiants après le marqueur de lecture :",
    "debugPanel.from": "[{formatTs}] {getType} de {value} - {msgPreview}",
    "debugPanel.pushRules": "RÈGLES PUSH",
    "debugPanel.default": "(par défaut)",
    "debugPanel.actions": "actions : {stringify}",
    "debugPanel.conditions": "conditions : {stringify}",
    "debugPanel.noPushRulesFound": "aucune règle push trouvée",
    "debugPanel.readReceiptsEventsWithReceipts":
        "ACCUSÉS DE LECTURE ({length} événements avec accusés)",
    "debugPanel.noReceipts": "aucun accusé",
    "debugPanel.urlPreviewInspector": "INSPECTEUR D'APERÇU D'URL",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "MESSAGES DU STORE ({length}) - ce qu'affiche l'interface",
    "debugPanel.redacted": "SUPPRIMÉ",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "vide",
    "debugPanel.pendingEvents": "ÉVÉNEMENTS EN ATTENTE ({length})",
    "debugPanel.rawTimelineEvents": "FIL BRUT ({length} événements)",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Accélération matérielle",
    "gpuDebug.hardwareAccelerationHint":
        "À désactiver si les vidéos sont noires. Redémarrage requis.",
    "gpuDebug.gameAuto": "Redémarrer sans le GPU si un jeu le fait planter",
    "gpuDebug.gameAutoHint":
        "Si un jeu occupe la mémoire du GPU et que l'affichage de Zam plante à répétition, Zam redémarre sans accélération matérielle jusqu'à la fermeture du jeu. La fois suivante, il redémarre dès le lancement de ce jeu. Nécessite la détection des jeux dans Paramètres > Général. Attend la fin d'un appel.",
    "gpuDebug.gameAutoBlind":
        "Zam ne voit pas vos jeux : activez la détection des jeux dans Paramètres > Général et autorisez l'accès demandé.",
    "gpuDebug.gameAutoActive":
        "Fonctionne sans GPU jusqu'à la fermeture du jeu.",
    "gpuDebug.restartToApply": "Redémarrez Zam pour appliquer ce changement.",
    "gpuDebug.restart": "Redémarrer",
    "gpuDebug.videoDecoding": "Décodage vidéo",
    "gpuDebug.decodeHardware": "Matériel",
    "gpuDebug.decodeSoftware": "Logiciel",
    "gpuDebug.decodeUnsupported": "Non pris en charge",
    "gpuDebug.videoEncode": "Encodage vidéo matériel",
    "gpuDebug.videoEncodeHint":
        "À désactiver si votre image est corrompue. Redémarrage requis.",
    "gpuDebug.videoEncodeCrashed":
        "Désactivé automatiquement car le pilote graphique a planté pendant l'encodage. Se réactive après une mise à jour du pilote, ou réactivez-le pour réessayer.",
    "gpuDebug.videoEncoding": "Encodage vidéo",
    "gpuDebug.videoEncodingHint":
        "Les appels envoient le codec choisi dans Voix et vidéo (H.264 par défaut). Le panneau des statistiques d'appel indique quel encodeur un appel utilise.",
    "gpuDebug.encodeTest": "Lancer le test d'encodage H.264",
    "gpuDebug.encodeTestHint":
        "Encode 60 images par taille comme le fait un appel. Le matériel devrait être bien plus rapide par image que le logiciel.",
    "gpuDebug.encodeTestRejected": "Refusé par l'encodeur",
    "gpuDebug.encodeTestResult": "{chunks} blocs, {ms} ms par image",
    "gpuDebug.skiaGraphite": "Moteur de rendu Skia Graphite (expérimental)",
    "gpuDebug.skiaGraphiteHint":
        "À désactiver si la fenêtre clignote. Redémarrage requis.",
    "gpuDebug.skiaGraphiteFailed":
        "Désactivé automatiquement car le démarrage a échoué ou le processus GPU a planté. Réactivez-le pour réessayer.",
    "gpuDebug.nvidiaEncode": "Encodage vidéo NVIDIA (expérimental)",
    "gpuDebug.nvidiaEncodeHint":
        "Appels et partages H.264 avec NVENC. Redémarrage requis.",
    "gpuDebug.featureStatus": "État des fonctionnalités",
    "gpuDebug.details": "Détails",
    "gpuExperiments.title": "Expériences GPU",
    "gpuExperiments.intro":
        "Pour tester les problèmes vidéo. Les changements s'appliquent après un redémarrage. Si Zam ne reste pas ouvert 15 secondes, le prochain démarrage les ignore.",
    "gpuExperiments.paused":
        "Le dernier démarrage avec ces options a échoué, elles sont donc désactivées. Modifiez-en une pour réessayer.",
    "gpuExperiments.driver": "Pilote vidéo et couche Vulkan",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Journaux",
    "gpuExperiments.on": "Activé",
    "gpuExperiments.test": "Tester la lecture vidéo",
    "gpuExperiments.testHint":
        "Lit cinq courts extraits et vérifie l'image. Chacun doit montrer des barres rouge, verte et bleue.",
    "gpuExperiments.run": "Lancer",
    "gpuExperiments.testing": "Test en cours…",
    "gpuExperiments.report": "Rapport",
    "gpuExperiments.reportHint":
        "Résultats, détails du GPU, options et journal en un seul texte. Il peut contenir des noms de serveurs.",
    "gpuExperiments.tenBitHint":
        "nv12 : images 8 bits (par défaut sur NVIDIA). p010 : 10 bits complets. relabel : images 8 bits présentées comme 10 bits. off : pas de vidéo 10 bits sur le GPU.",
    "gpuExperiments.sandboxHint": "Moins sûr. Uniquement pour un test rapide.",
    "gpuExperiments.keepAfterCrash": "Garder Vulkan après un plantage",
    "gpuExperiments.keepAfterCrashHint":
        "Sinon, Zam revient au chemin GL après deux plantages du GPU pendant une vidéo.",
    "gpuExperiments.log": "Enregistrer la sortie dans un journal",
    "gpuExperiments.logHint": "À activer avec les journaux ci-dessous.",
    "gpuExperiments.allLogs": "Activer tous les journaux",
    "gpuExperiments.showLog": "Afficher le journal",
    "gpuExperiments.clearLog": "Vider le journal",
    "gpuExperiments.logEmpty": "Le journal est vide.",
    "gpuExperiments.extraEnv": "Variables d'environnement supplémentaires",
    "gpuExperiments.extraEnvHint":
        "NOM=valeur, séparées par des espaces. Seules NVD_, ZAM_VK_, __GL_ et quelques autres sont acceptées.",
    "gpuExperiments.extraFeatures": "Fonctionnalités Chromium supplémentaires",
    "gpuExperiments.extraDisabledFeatures":
        "Fonctionnalités Chromium à désactiver",
    "gpuExperiments.extraSwitches": "Options Chromium supplémentaires",
    "gpuExperiments.extraSwitchesHint":
        "Séparées par des espaces. Seules les options graphiques et vidéo sont acceptées.",
    "gpuExperiments.reset": "Tout réinitialiser",
    "gpuDebug.nvidiaVideo": "Décodage vidéo NVIDIA",
    "gpuDebug.nvidiaVideoHint":
        "Automatique utilise Vulkan, sauf sous Wayland (désactivé)",
    "gpuDebug.nvidiaVideoActive": "Utilisé en ce moment.",
    "gpuDebug.nvidiaVideoInactive": "Pas utilisé en ce moment.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam est revenu au rendu GL après un plantage du processus GPU. Choisissez Vulkan pour réessayer.",
    "gpuDebug.nvidiaVideoAuto": "Automatique",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Désactivé",
    "settingsNav.keybinds": "Raccourcis clavier",
    "settingsSearch.spaceClickOverview":
        "Afficher l'aperçu de l'espace au lieu d'ouvrir un salon",
    "settingsSearch.keyboardShortcuts": "Raccourcis clavier",
    "keybinds.intro":
        "Cliquez sur un raccourci pour le modifier, puis appuyez sur les nouvelles touches. Les raccourcis fonctionnent quand Zam est au premier plan. Appuyer pour parler et appuyer pour couper peuvent aussi utiliser un bouton latéral de souris ou une seule touche de modification.",
    "keybinds.resetAll": "Tout réinitialiser",
    "keybinds.removedFrom": "Ces touches ont été retirées de : {actions}",
    "keybinds.changeFor": "Modifier le raccourci de {action}",
    "keybinds.pressKey": "Appuyez sur des touches… (Échap pour annuler)",
    "keybinds.pressKeyOrButton":
        "Appuyez sur une touche ou un bouton de souris… (Échap pour annuler)",
    "keybinds.notSet": "Non défini",
    "keybinds.clear": "Retirer le raccourci",
    "keybinds.clearFor": "Retirer le raccourci de {action}",
    "keybinds.reset": "Rétablir la valeur par défaut",
    "keybinds.resetFor": "Rétablir {action} par défaut",
    "keybinds.pushToTalkHint":
        "Définir une touche active « appuyer pour parler » : en appel, votre micro n'émet que pendant qu'elle est enfoncée.",
    "keybinds.pushToMuteHint":
        "Votre micro est coupé tant que cette touche est enfoncée.",
    "keybinds.navigateBackHint":
        "Le bouton Précédent de votre souris le fait aussi.",
    "keybinds.navigateForwardHint":
        "Le bouton Suivant de votre souris le fait aussi.",
    "keybinds.globalVoice": "Fonctionner quand Zam n'est pas au premier plan",
    "keybinds.globalVoiceHint":
        "Les touches vocales et du mode streamer marchent partout",
    "keybinds.globalWayland":
        "Indisponible ici : ce bureau Wayland ne propose pas de raccourcis globaux aux applications (le portail GlobalShortcuts), donc les raccourcis vocaux ne fonctionnent que quand Zam est au premier plan.",
    "keybinds.globalPermission":
        "macOS doit d'abord l'autoriser : activez Zam dans Réglages Système > Confidentialité et sécurité > Accessibilité, puis revenez dans Zam.",
    "keybinds.globalOpenSettings": "Ouvrir les Réglages Système",
    "keybinds.globalError":
        "Zam n'a pas pu écouter les touches des autres applications ({error}). Les raccourcis vocaux fonctionnent quand Zam est au premier plan.",
    "keybinds.globalPortalHint":
        "Marche dans les autres apps. Votre bureau peut demander confirmation.",
    "keybinds.globalPortalAssigned": "Touches attribuées par votre bureau :",
    "keybinds.globalPortalMouse":
        "Les boutons de souris ne peuvent pas être des raccourcis du bureau : choisissez-leur une touche dans les paramètres de votre bureau.",
    "keybinds.globalPortalConfigure": "Modifier dans les paramètres système",
    "keybinds.globalPortalError":
        "Votre bureau n'a pas configuré les raccourcis ({error}). Désactivez puis réactivez cette option pour réessayer.",
    "keybinds.helpTitle": "Raccourcis clavier",
    "keybinds.customize": "Personnaliser",
    "keybinds.category.navigation": "Navigation",
    "keybinds.category.chat": "Discussion",
    "keybinds.category.voice": "Voix et appels",
    "keybinds.category.app": "Application",
    "keybinds.category.plugins": "Plugins",
    "keybinds.action.quickSwitcher": "Sélecteur rapide",
    "keybinds.action.prevChannel": "Salon précédent",
    "keybinds.action.nextChannel": "Salon suivant",
    "keybinds.action.prevUnreadChannel": "Salon non lu précédent",
    "keybinds.action.nextUnreadChannel": "Salon non lu suivant",
    "keybinds.action.prevMentionChannel": "Salon précédent avec mentions",
    "keybinds.action.nextMentionChannel": "Salon suivant avec mentions",
    "keybinds.action.prevServer": "Espace précédent",
    "keybinds.action.nextServer": "Espace suivant",
    "keybinds.action.goToHome": "Aller à l'accueil",
    "keybinds.action.goToSpace": "Aller à l'espace {n}",
    "keybinds.action.navigateBack": "Retour",
    "keybinds.action.navigateForward": "Suivant",
    "keybinds.action.previousTextChannel": "Revenir au salon précédent",
    "keybinds.action.returnToCall": "Revenir à l'appel",
    "keybinds.action.markChannelRead": "Marquer le salon comme lu",
    "keybinds.action.markServerRead": "Marquer l'espace comme lu",
    "keybinds.action.jumpToOldestUnread": "Aller au plus ancien message non lu",
    "keybinds.action.emojiPicker": "Sélecteur d'émojis",
    "keybinds.action.gifPicker": "Sélecteur de GIF",
    "keybinds.action.stickerPicker": "Sélecteur d'autocollants",
    "keybinds.action.uploadFile": "Envoyer un fichier",
    "keybinds.action.search": "Rechercher",
    "keybinds.action.togglePins": "Messages épinglés",
    "keybinds.action.toggleInbox": "Boîte des notifications",
    "keybinds.action.toggleMembers": "Liste des membres",
    "keybinds.action.toggleMute": "Activer/couper le micro",
    "keybinds.action.toggleDeafen": "Activer/couper le son",
    "keybinds.action.pushToTalk": "Appuyer pour parler",
    "keybinds.action.pushToMute": "Appuyer pour couper le micro",
    "keybinds.action.answerCall": "Répondre à l'appel entrant",
    "keybinds.action.declineCall": "Refuser l'appel entrant",
    "keybinds.action.startCall": "Démarrer ou rejoindre un appel dans ce salon",
    "keybinds.action.toggleCamera": "Activer/désactiver la caméra",
    "keybinds.action.toggleScreenShare": "Activer/arrêter le partage d'écran",
    "keybinds.action.leaveCall": "Quitter l'appel",
    "keybinds.action.openSettings": "Ouvrir les paramètres",
    "keybinds.action.createDm": "Nouveau message direct",
    "draftDm.intro": "C'est le début de vos messages directs avec {name}.",
    "draftDm.lazyNote":
        "Rien n'est créé avant l'envoi de votre premier message. {name} sera invité à ce moment-là.",
    "draftDm.placeholder": "Message à {name}",
    "draftDm.send": "Envoyer",
    "draftDm.starting": "Démarrage de la conversation...",
    "draftDm.encrypted": "Sera chiffré de bout en bout",
    "draftDm.discard": "Abandonner le brouillon",
    "draftDm.couldNotStart": "Impossible de démarrer la conversation",
    "keybinds.action.createOrJoinSpace": "Créer ou rejoindre un espace",
    "keybinds.action.shortcutsHelp": "Afficher les raccourcis clavier",
    "keybinds.action.toggleDebug": "Afficher/masquer le panneau de débogage",
    "keybinds.action.toggleStreamerMode": "Activer/désactiver le mode streamer",
    "quickSwitcher.title": "Où voulez-vous aller ?",
    "quickSwitcher.placeholder":
        "Rechercher des salons, messages directs et espaces",
    "quickSwitcher.recentAndUnread": "Récents et non lus",
    "quickSwitcher.noResults": "Aucun résultat",
    "quickSwitcher.mentioned": "Mentionné",
    "quickSwitcher.space": "Espace",
    "quickSwitcher.home": "Accueil",
    "quickSwitcher.hint":
        "↑↓ pour se déplacer, Entrée pour ouvrir, Échap pour fermer",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Développeur",
    "debugSettings.showAllEvents": "Afficher tous les événements",
    "debugSettings.orderHints": "Indications d'ordre des messages",
    "debugSettings.orderHintsHint":
        "Trier selon ce que chacun a vu en dernier, pas selon le serveur",
    "debugSettings.disableGallerySend": "Ne pas envoyer de galeries",
    "debugSettings.disableGallerySendHint":
        "Envoyer chaque fichier à part, pas en galerie (MSC4274)",
    "debugSettings.preUploadAttachments":
        "Téléverser les pièces jointes avant l'envoi",
    "debugSettings.preUploadAttachmentsHint":
        "Envoi plus rapide. Les fichiers retirés comptent dans le quota.",
    "debugSettings.lowMemoryDecoding": "Décodage des photos économe en mémoire",
    "debugSettings.lowMemoryDecodingHint":
        "Décode les photos chiffrées une par une. Moins de mémoire, plus lent.",
    "debugSettings.matrixUriRoomLinks": "Liens de salon en URI matrix:",
    "debugSettings.matrixUriRoomLinksHint":
        "Au lieu de matrix.to. Certains clients ne les ouvrent pas.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Menu de message système sur ordinateur",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "Le clic droit ouvre le menu du système, pas celui de Zam",
    "debugSettings.imageMaxMegabytes": "Taille maximale d'image (Mo)",
    "debugSettings.imageMaxMegabytesHint":
        "Les images plus grandes affichent une carte de téléchargement au lieu de se charger. 0 = aucune limite.",
    "debugSettings.imageMaxMegapixels":
        "Résolution maximale d'image (mégapixels)",
    "debugSettings.imageMaxMegapixelsHint":
        "Les images ayant plus de pixels affichent une carte de téléchargement au lieu de se charger. 0 = aucune limite.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Votre serveur domestique ne prend pas en charge les événements sticky.",
    "debugSettings.stickyCallMembership": "Appartenance aux appels en sticky",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Les clients qui ne lisent que l’état ne vous verront pas.",
    "debugSettings.indexSync": "Synchronisation de l'index des messages",
    "debugSettings.indexSyncHint":
        "Les entrées de l'index de recherche sont échangées avec vos autres sessions vérifiées. Les deux sessions doivent utiliser cette version. Sessions : éligibles / vérifiées / toutes. Fragments : envoyés / reçus.",
    "debugSettings.indexSyncOff":
        "La synchronisation de l'index est inactive : l'indexation des salons chiffrés doit être activée.",
    "debugSettings.indexSyncNow": "Synchroniser maintenant",
    "debugSettings.indexSyncNever": "jamais",
    "debugSettings.searchIndex": "Index de recherche",
    "debugSettings.searchIndexHint":
        "Indexe maintenant tout l'historique de chaque salle chiffrée de cet appareil, au lieu de le faire lentement en arrière-plan. Utilise le réseau et le stockage pendant l'exécution.",
    "debugSettings.searchIndexBuild": "Construire l'index complet maintenant",
    "debugSettings.searchIndexCancel": "Annuler",
    "debugSettings.searchIndexBar": "Progression de l'index complet",
    "debugSettings.searchIndexProgress":
        "{done} salles sur {total} terminées, {messages} messages ajoutés",
    "debugSettings.searchIndexPages": "{pages} pages récupérées",
    "debugSettings.searchIndexCurrentRoom": "Indexation : {room}",
    "debugSettings.searchIndexRecentRoom":
        "Rattrapage des messages récents de {room}",
    "debugSettings.searchIndexHistoryRoom":
        "Indexation de {room}, jusqu'au {date}",
    "debugSettings.searchIndexStartRoom":
        "Indexation de {room}, premier message atteint",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# salle a rencontré une erreur et sera réessayée plus tard} other {# salles ont rencontré une erreur et seront réessayées plus tard}}",
    "debugSettings.searchIndexWaitingSync": "En attente de la synchronisation",
    "debugSettings.searchIndexComplete":
        "Terminé : toutes les salles chiffrées sont indexées.",
    "debugSettings.searchIndexPartial":
        "Terminé, mais {failed} salles ne sont pas encore prêtes. Le robot d'arrière-plan réessaiera.",
    "debugSettings.searchIndexStorage":
        "Arrêté : le stockage est presque plein.",
    "debugSettings.prefetchTitle": "Téléchargement en arrière-plan (Android)",
    "debugSettings.prefetchHint":
        "Télécharge des pages d'historique chiffrées en arrière-plan lorsque l'application n'est pas au premier plan. Elles restent chiffrées jusqu'à leur lecture par l'index.",
    "debugSettings.prefetchPages": "Pages en attente",
    "debugSettings.prefetchSize": "Taille",
    "debugSettings.prefetchRooms": "Salons",
    "debugSettings.prefetchLastRun": "Dernière exécution",
    "debugSettings.prefetchLastResult": "Dernier résultat",
    "debugSettings.prefetchLastError": "Dernière erreur",
    "debugSettings.prefetchRefresh": "Actualiser",
    "debugSettings.searchIndexAborted": "Annulé.",
    "debugSettings.searchIndexUnavailable":
        "Arrêté : l'index ne fonctionne pas sur cet appareil.",
    "debugSettings.searchIndexDisabled":
        "Activez d'abord l'indexation des salles chiffrées dans les paramètres de confidentialité.",
    "debugSettings.searchIndexNotRunning":
        "L'index ne fonctionne pas pour le moment. Il démarre une fois l'app chargée.",
    "debugSettings.indexSyncSessions": "Sessions",
    "debugSettings.indexSyncAsked": "Demandé",
    "debugSettings.indexSyncRoomsMissing": "Salons avec des trous",
    "debugSettings.indexSyncRequestsReceived": "Demandes reçues",
    "debugSettings.indexSyncChunks": "Fragments",
    "debugSettings.indexSyncMerged": "Entrées fusionnées",
    "debugSettings.indexSyncRedactions": "Suppressions synchronisées",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Afficher chaque événement Matrix du fil dans la discussion.",
    "debugSettings.ignoreCodecSupport":
        "Ignorer la prise en charge des codecs annoncée",
    "debugSettings.ignoreCodecSupportHint":
        "Envoyer le codec choisi même si d’autres ne peuvent le lire",
    "debugSettings.h264ProfileFix": "Correctif du profil H.264 GPU",
    "debugSettings.h264ProfileFixHint":
        "Garder H.264 sur GPU si le serveur demande Constrained Baseline",
    "debugSettings.voiceProcessing": "Traitement de la voix",
    "debugSettings.pauseGate": "Porte de pause",
    "debugSettings.pauseGateHint":
        "Pauses 20 dB plus basses. Peut couper les débuts doux.",
    "debugSettings.noiseAttenuationLimit":
        "Limite de suppression du bruit : {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "Pour DeepFilterNet3 et DPDFNet. 100 : illimité (défaut {value}).",
    "debugSettings.soundboardInterval": "Intervalle du soundboard : {value} ms",
    "debugSettings.soundboardIntervalHint":
        "Les sons plus rapprochés d’une personne sont ignorés (défaut 250)",
    "debugSettings.syncStatus": "État de la synchronisation",
    "debugSettings.clientLogs": "Journaux du client",
    "debugSettings.clientLogsHint":
        "Tout ce que l'application a journalisé depuis son démarrage, sans jetons, mots de passe ni clés. Envoyez-le pour signaler un bug.",
    "debugSettings.copyLogs": "Copier les journaux",
    "debugSettings.saveLogs": "Enregistrer les journaux",
    "debugSettings.clientLogsCopyFailed": "Impossible de copier les journaux",
    "debugSettings.clientLogsSaveFailed":
        "Impossible d'enregistrer les journaux",
    "debugSettings.webViewDebugging": "Débogage WebView",
    "debugSettings.webViewDebuggingHint":
        "Inspection par USB via chrome://inspect. Reste actif après redémarrage.",
    "debugSettings.syncLog": "Journal de synchronisation",
    "debugSettings.syncLogEmpty":
        "Rien n'est encore journalisé. Les redémarrages, les requêtes échouées et les réinitialisations de fil apparaissent ici.",
    "debugSettings.refresh": "Actualiser",
    "debugSettings.copied": "Copié",
    "debugSettings.startupTiming": "Temps de démarrage",
    "debugSettings.startupTimingHint":
        "Temps entre le chargement de la page et chaque étape de démarrage. Copiez pour partager.",
    "debugSettings.startupTimingEmpty":
        "Aucune étape de démarrage enregistrée pour l'instant.",
    "debugSettings.startupTimingRow": "+{dt} ms (à {at} ms)",
    "debugSettings.copyTiming": "Copier les temps",
    "debugSettings.useSlidingSync": "Utiliser la synchronisation glissante",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Expérimental. Le changement recharge l’application.",
    "debugSettings.pushStatus": "État des notifications push",
    "debugSettings.lastError": "Dernière erreur : {lastError}",
    "debugSettings.runDiagnostics": "Lancer le diagnostic",
    "debugSettings.homeserverPushers": "Pushers du serveur d'accueil",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "Le serveur d'accueil n'a aucun pusher enregistré pour ce compte.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Un pusher correspond à l'URL de passerelle configurée.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Aucun pusher ne correspond à l'URL de passerelle configurée.",
    "debugSettings.appId": "app_id : {app_id}",
    "debugSettings.none": "(aucun)",
    "debugSettings.url": "url : {value}",
    "debugSettings.pushkey": "pushkey : {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(manquant)",
    "debugSettings.vapidKey": "Clé VAPID : {value}",
    "debugSettings.permission": "autorisation : {permission}",
    "debugSettings.subscription": "abonnement : {value}",
    "debugSettings.notFound": "introuvable",
    "debugSettings.homeserverPusher": "pusher du serveur d'accueil : {value}",
    "debugSettings.error": "erreur : {error}",
    "debugSettings.gatewaySygnalFirebase": "Passerelle (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Passerelle joignable",
    "debugSettings.gatewayNotReachable": "Passerelle injoignable",
    "debugSettings.nativeSessionPushEnrichment":
        "Session native (enrichissement des notifications)",
    "debugSettings.homeserver": "serveur d'accueil : {value}",
    "debugSettings.user": "utilisateur : {value}",
    "debugSettings.device": "appareil : {value}",
    "debugSettings.accessToken": "jeton d'accès : {value}",
    "debugSettings.hideMessageText": "masquer le texte des messages : {value}",
    "debugSettings.notificationRulesServer": "Règles de notification (serveur)",
    "debugSettings.syncMode": "Mode de synchronisation",
    "debugSettings.slidingSyncMsc4186": "Synchronisation glissante (MSC4186)",
    "debugSettings.classicSyncV2": "/sync classique (v2)",
    "debugSettings.syncState": "État de la synchronisation",
    "debugSettings.fallback": "Repli",
    "debugSettings.slidingSyncEndpoint":
        "Point d'accès de la synchronisation glissante",
    "debugSettings.joinedRoomsLoaded": "Salons rejoints chargés",
    "debugSettings.roomListWindow": "Fenêtre de la liste des salons",
    "debugSettings.of": "{requested} sur {total}",
    "debugSettings.platform": "Plateforme",
    "debugSettings.webOrDesktop": "Web/Bureau",
    "debugSettings.nativeCapacitor": "Native (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push activé dans la version",
    "debugSettings.yes": "Oui",
    "debugSettings.no": "Non",
    "debugSettings.hideUpdatePrompts": "Masquer les invites de mise à jour",
    "debugSettings.hideUpdatePromptsHint":
        "Ni bannière ni notification. Les mises à jour auto continuent.",
    "debugSettings.gatewayUrl": "URL de la passerelle",
    "debugSettings.appId2": "ID de l'application",
    "debugSettings.notificationPermission": "Autorisation des notifications",
    "debugSettings.fcmToken": "Jeton FCM",
    "debugSettings.pushProvider": "Fournisseur push",
    "debugSettings.unifiedPushDistributor": "Distributeur UnifiedPush",
    "debugSettings.unifiedPushEndpoint": "Point de terminaison UnifiedPush",
    "debugSettings.unifiedPushGateway": "Passerelle UnifiedPush",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher enregistré dans cette session",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Impossible de récupérer les pushers du serveur d'accueil.",
    "debugSettings.set": "défini",
    "debugSettings.active": "actif",
    "debugSettings.allNotificationsMasterRule":
        "Toutes les notifications (règle principale)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Rechercher un émoji…",
    "emojiPicker.searchEmoji2": "Rechercher un émoji",
    "emojiPicker.myEmojis": "Mes émojis",
    "emojiPicker.custom": "Personnalisés",
    "emojiPicker.standard": "Standard",
    "emojiPicker.myEmojis2": "Mes émojis",
    "emojiPicker.recentlyUsed": "Récemment utilisés",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Ignorer",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Profil étendu",
    "extendedProfileDebug.fetchFromServer": "Récupérer depuis le serveur",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Ce serveur ne prend pas en charge les profils étendus.",
    "extendedProfileDebug.noneOrTheServerRefused":
        "aucun, ou le serveur a refusé",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Présence (GET /presence, directement depuis le serveur) : {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "non annoncé (aucune restriction)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Règles du serveur pour les champs (m.profile_fields) : {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "Impossible de récupérer le profil",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Impossible de copier dans le presse-papiers",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Suspendre",
    "flashEmbed.resize": "Redimensionner le lecteur",
    "flashEmbed.resizeHint":
        "Faites glisser ou utilisez les flèches pour redimensionner. Double-cliquez pour réinitialiser.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Transférer le message",
    "forwardMessageDialog.directMessage": "Message privé",
    "forwardMessageDialog.searchRooms": "Rechercher des salons",
    "forwardMessageDialog.noJoinedRoomsFound": "Aucun salon rejoint trouvé",
    "forwardMessageDialog.forwarding": "Transfert…",
    "forwardMessageDialog.forward": "Transférer",
    "forwardMessageDialog.failedToForwardMessage":
        "Impossible de transférer le message",
    "forwardMessageDialog.all": "Tout",
    "forwardMessageDialog.forwardedTo": "Transféré à {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Transféré à # discussion} other {Transféré à # discussions}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Bureau",
    "proxySettings.network": "Réseau",
    "proxySettings.proxy": "Proxy",
    "proxySettings.modeSystem": "Utiliser les paramètres du système",
    "proxySettings.modeDirect": "Pas de proxy",
    "proxySettings.modeManual": "Manuel",
    "proxySettings.modePac": "Configuration automatique (PAC)",
    "proxySettings.launchFlagsInUse": "Paramètres de lancement actifs :",
    "proxySettings.server": "Serveur proxy",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// ou https:// avec hôte et port. Tor est en général socks5://127.0.0.1:9050.",
    "proxySettings.username": "Nom d'utilisateur (facultatif)",
    "proxySettings.password": "Mot de passe (facultatif)",
    "proxySettings.isolate": "Circuits Tor séparés par compte",
    "proxySettings.isolateHint":
        "Se connecte au proxy SOCKS5 avec des identifiants aléatoires pour chaque compte et chaque serveur, afin que Tor utilise un circuit différent pour chacun. Remplace le nom d'utilisateur et le mot de passe.",
    "proxySettings.isolateUpdate":
        "Mettez l'application à jour pour une séparation complète : d'ici là, les requêtes en arrière-plan de vos autres comptes sur le même serveur d'accueil peuvent encore partager un circuit.",
    "proxySettings.bypass": "Ne pas utiliser le proxy pour",
    "proxySettings.pacUrl": "URL du fichier PAC",
    "proxySettings.calls": "Appels",
    "proxySettings.callsDefault": "Par défaut (UDP direct, TCP par le proxy)",
    "proxySettings.callsDirect":
        "Se connecter directement aux serveurs d'appel",
    "proxySettings.callsProxy": "Uniquement par le proxy",
    "proxySettings.callsDefaultHint":
        "UDP ne passe pas par un proxy : le son des appels va donc normalement en direct et ne passe par le proxy que lorsqu'un appel doit utiliser TCP.",
    "proxySettings.callsDirectHint":
        "Tout l'appel contourne le proxy : la connexion à l'appel, au serveur d'appel, et l'audio et la vidéo en UDP ou en TCP. Tout le reste passe toujours par le proxy. Les serveurs d'appel voient votre adresse IP.",
    "proxySettings.callsProxyHint":
        "Aucune connexion directe, et les serveurs d'appel ne voient jamais votre adresse IP : les appels passent par le proxy vers le relais TURN du serveur d'appel en TCP ou TLS. Si le serveur ne propose pas de relais TURN, les appels ne se connecteront pas. Attendez-vous à plus de latence.",
    "proxySettings.callsDirectUnavailable":
        "Les appels ne peuvent pas contourner les paramètres de proxy du système. Réglez le proxy ici (Manuel ou PAC) pour que cela fonctionne.",
    "proxySettings.callsDirectUnavailableManual":
        "Les appels ne peuvent pas contourner les paramètres de proxy du système. Réglez le proxy ici (Manuel) pour que cela fonctionne.",
    "proxySettings.androidBackgroundHint":
        "Les notifications et réponses rapides sont récupérées hors de la WebView et ne fonctionnent qu'avec des proxys socks5:// ou http://.",
    "proxySettings.unsupported":
        "Cette version d'Android System WebView ne peut pas définir de proxy. Mettez-la à jour depuis le Play Store.",
    "proxySettings.callsDirectAddresses": "Envoyé en direct :",
    "proxySettings.save": "Enregistrer",
    "proxySettings.saved": "Enregistré",
    "proxySettings.applyFailed": "Impossible d'appliquer : {error}",
    "generalSettings.minimiseToTrayOnClose":
        "Réduire dans la zone de notification à la fermeture",
    "generalSettings.keepZamRunningInTheSystem":
        "Garder Zam dans la zone de notification au lieu de quitter",
    "generalSettings.runAtStartup": "Lancer au démarrage",
    "generalSettings.startZamWhenYouLogIn":
        "Démarrer Zam lorsque vous ouvrez votre session.",
    "generalSettings.runAtStartupFailed":
        "Votre système n'a pas autorisé cette action.",
    "generalSettings.startMinimized":
        "Démarrer réduit dans la zone de notification",
    "generalSettings.startMinimizedDesc":
        "Au lancement à la connexion, Zam s'ouvre dans la zone de notification.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "Aucun paramètre général n'est disponible sur cette plateforme.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Les favoris sont verrouillés sur cet appareil. Déverrouillez-les avant de les modifier.",
    "favourites.saveFailed":
        "Impossible d'enregistrer vos favoris. La modification a été annulée.",
    "favourites.lockedHint":
        "Les favoris sont verrouillés sur cet appareil. Saisissez votre clé de récupération ou vérifiez cet appareil pour les voir et les modifier.",
    "favourites.unlock": "Déverrouiller",
    "privateData.locked":
        "Les données privées sont verrouillées sur cet appareil. Déverrouillez d'abord le chiffrement.",
    "privateData.keySaveFailed":
        "Impossible d'enregistrer la clé des données privées dans le stockage secret de votre compte. Une nouvelle tentative aura lieu au prochain déverrouillage.",
    "privateData.unlockToEncrypt":
        "Pour chiffrer tes GIF favoris, cet appareil doit d'abord être confirmé, afin que tes autres appareils puissent les lire. Utilise ta clé de récupération ou approuve cet appareil depuis un autre.",
    "privateData.unlockToDecrypt":
        "Tes GIF favoris sont chiffrés. Pour les lire sur cet appareil, récupère la clé depuis un autre de tes appareils ou saisis ta clé de récupération.",
    "settingsSearch.encryptFavouriteGifs": "Chiffrer les GIF favoris",
    "privateData.toggleLabel": "Chiffrer les GIF favoris",
    "privateData.toggleHelp":
        "Vos autres appareils ont besoin de la clé de récupération",
    "privateData.offWarning":
        "En désactivant cette option, vos GIF favoris redeviendront lisibles par le serveur d'accueil.",
    "privateData.turnOff": "Désactiver le chiffrement",
    "privateData.enableFailed":
        "Impossible de chiffrer vos GIF favoris. Rien n'a été modifié.",
    "privateData.disableFailed":
        "Impossible de désactiver le chiffrement de vos GIF favoris. Rien n'a été modifié.",
    "gifPicker.searchFavourites": "Rechercher dans les favoris…",
    "gifPicker.searchKlipy": "Rechercher sur KLIPY…",
    "gifPicker.searchTenor": "Rechercher sur Tenor…",
    "gifPicker.searchFavourites2": "Rechercher dans les favoris",
    "gifPicker.searchGifs": "Rechercher des GIF",
    "gifPicker.gifResults": "Résultats GIF",
    "gifPicker.noFavouriteGifsYetStarA":
        "Aucun GIF favori pour l'instant. Ajoutez une étoile à un GIF pour l'enregistrer ici.",
    "gifPicker.favourites": "Favoris",
    "gifPicker.gifTagged": "GIF avec les tags {join}",
    "gifPicker.favouriteGif": "GIF favori {value}",
    "gifPicker.editTags": "Modifier les tags",
    "gifPicker.catFunny": "chat, drôle",
    "gifPicker.commaSeparatedEnterToSave":
        "Séparés par des virgules · Entrée pour enregistrer",
    "gifPicker.trending": "Tendances",
    "gifPicker.gifResult": "Résultat GIF {value}",
    "gifPicker.favourite": "Favori",
    "gifPicker.poweredByKlipy": "Propulsé par KLIPY",
    "gifPicker.searchGifsOn": "Rechercher des GIF sur",
    "gifPicker.poweredByTenor": "Propulsé par Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Ajouter une image",
    "imagePackEditor.newPack": "Nouveau pack",
    "imagePackEditor.packName": "Nom du pack",
    "imagePackEditor.shortcode": "code court",
    "imagePackEditor.useAsEmoji": "Utiliser comme émoji",
    "imagePackEditor.useAsSticker": "Utiliser comme sticker",
    "imagePackEditor.inheritedFrom": "Hérité de {sourceName}",
    "imagePackEditor.sticker": "Sticker",
    "imagePackEditor.removeImage": "Retirer l'image",
    "imagePackEditor.noCustomImages": "Aucune image personnalisée",
    "imagePackEditor.emotes": "Émotes de {value}",
    "imagePackEditor.room": "Salon",
    "imagePackEditor.chooseAtLeastOneUsage": "Choisissez au moins un usage.",
    "imagePackEditor.enterAPackName": "Saisissez un nom de pack.",
    "imagePackEditor.uploadFailed": "Échec de l'envoi",
    "imagePackEditor.failedToUpdateUsage":
        "Impossible de mettre à jour l'usage",
    "imagePackEditor.failedToRemoveImage": "Impossible de retirer l'image",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Boîte de réception",
    "inboxPanel.noPendingInvites": "Aucune invitation en attente",
    "inboxPanel.roomInvitesWillAppearHere":
        "Les invitations aux salons apparaîtront ici.",
    "inboxPanel.pendingInvites": "Invitations en attente : {length}",
    "inboxPanel.invitedBy": "Invité par {sender}",
    "inboxPanel.invitedYou": "{sender} vous a invité",
    "inboxPanel.ignore": "Ignorer",
    "inboxPanel.accept": "Accepter",
    "inboxPanel.pendingJoinRequests": "Demandes d'accès en attente : {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Vous avez demandé à rejoindre - en attente que quelqu'un vous accepte.",
    "inboxPanel.cancelRequest": "Annuler la demande",
    "inboxPanel.failedToAcceptInvite": "Impossible d'accepter l'invitation",
    "inboxPanel.failedToRejectInvite": "Impossible de refuser l'invitation",
    "inboxPanel.failedToCancelJoinRequest":
        "Impossible d'annuler la demande d'accès",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Appel entrant",
    "incomingCallCard.declineCallFrom": "Refuser l'appel de {name}",
    "incomingCallCard.accept": "Accepter",
    "incomingCallCard.acceptCallFrom": "Accepter l'appel de {name}",
    "incomingCallCard.unknown": "Inconnu",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Inviter des personnes dans",
    "invitePanel.invited": "Invité",
    "invitePanel.failed": "Échec",
    "invitePanel.inviteByEmail": "Inviter par e-mail",
    "invitePanel.nameExampleCom": "nom@exemple.fr",
    "invitePanel.inviting": "Invitation…",
    "invitePanel.invite": "Inviter",
    "invitePanel.invite2": "Inviter {length}",
    "invitePanel.enterAValidEmailAddress":
        "Saisissez une adresse e-mail valide.",
    "invitePanel.couldNotSendTheEmailInvite":
        "Impossible d'envoyer l'invitation par e-mail",
    "invitePanel.couldNotSendTheInvite": "Impossible d'envoyer l'invitation",
    "invitePanel.sharesHistory":
        "Les personnes que vous invitez pourront peut-être lire les messages précédents, y compris les messages chiffrés.",
    "invitePanel.thisRoom": "ce salon",
    "invitePanel.thisSpace": "cet espace",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Rejoindre ce salon ?",
    "joinConsentDialog.youClickedALinkTo": "Vous avez cliqué sur un lien vers",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". Le rejoindre partage votre identifiant Matrix avec tous les membres du salon et l'ajoute à votre liste de salons.",
    "joinConsentDialog.thisOpensRoom": "Ceci ouvre le salon",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Attention : ce lien pointe vers un autre serveur que celui du salon visé. Ne continuez que si vous faites confiance à l'expéditeur.",
    "joinConsentDialog.joinRoom": "Rejoindre le salon",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Fermer la visionneuse ({mediaNoun})",
    "lightbox.viewer": "Visionneuse ({MediaNoun}){value}",
    "lightbox.jumpToMessage": "Aller au message",
    "lightbox.download": "Télécharger",
    "lightbox.previous": "Précédent",
    "lightbox.previous2": "Précédent ({mediaNoun})",
    "lightbox.next": "Suivant",
    "lightbox.next2": "Suivant ({mediaNoun})",
    "lightbox.couldNotLoadThisVideoUse":
        "Impossible de charger cette vidéo. Utilisez Télécharger pour l'enregistrer.",
    "lightbox.video": "Vidéo",
    "lightbox.image": "Image",
    "lightbox.videoNoun": "vidéo",
    "lightbox.imageNoun": "image",
    "lightbox.zoomIn": "Zoom avant",
    "lightbox.zoomOut": "Zoom arrière",
    "lightbox.zoomReset": "Réinitialiser le zoom",
    "lightbox.fitToScreen": "Ajuster à l'écran",
    "lightbox.actualSize": "Taille réelle",
    "messagesMediaSettings.fitImagesToScreen": "Ajuster les images à l'écran",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Agrandir les petites images dans la visionneuse",
    "messagesMediaSettings.blurredPreviews": "Aperçus flous",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Affiche une version floue de l'image pendant son chargement, si l'application de l'expéditeur en a inclus une.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "Vidéo YouTube",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Le charger contacte le site qui l'héberge, ce qui révèle votre adresse IP",
    "linkPreview.loadPreviewMedia": "Charger le média de l'aperçu",
    "linkPreview.playVideo": "Lire la vidéo",
    "linkPreview.showPostFrom": "Afficher la publication de {site}",
    "linkPreview.replyingTo": "En réponse à",
    "linkPreview.showMore": "Afficher plus",
    "linkPreview.showLess": "Afficher moins",
    "linkPreview.translatedFrom": "Traduit depuis : {language}",
    "linkPreview.showOriginal": "Voir l'original",
    "linkPreview.showTranslation": "Voir la traduction",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} vote} other {{votes} votes}}",
    "linkPreview.pollFinal": "Résultats finaux",
    "linkPreview.pollEnds": "Se termine {date}",
    "linkPreview.quoteUnavailable": "Ce post n'est pas disponible.",
    "linkPreview.communityNote": "Des lecteurs ont ajouté du contexte",
    "linkPreview.repostCount":
        "{count, plural, one {# repost} other {# reposts}}",
    "linkPreview.likeCount": "{count, plural, one {# j'aime} other {# j'aime}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Ouvrir la carte",
    "liveLocationBanner.sharingLiveLocation":
        "Partage de la position en direct",
    "liveLocationBanner.lastUpdatedAt":
        " · mise à jour à {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Carte",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} partage sa position en direct",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length} personnes partagent leur position en direct",
    "liveLocationBanner.viewMap": "Voir la carte",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Retour",
    "liveLocationMapView.liveLocation": "Position en direct",
    "liveLocationMapView.recenter": "Recentrer",
    "liveLocationMapView.waitingForALocationFix": "En attente d'une position…",
    "liveLocationMapView.sharingLiveLocation":
        "Partage de la position en direct",
    "liveLocationMapView.lastUpdatedAt":
        "mise à jour à {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "Aucun partage de position actif dans ce salon.",
    "liveLocationMapView.you": "Vous",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Connexion",
    "loginView.register": "Inscription",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Ajouter un compte",
    "loginView.welcomeBack": "Bon retour !",
    "loginView.signInWithAnotherMatrixAccount":
        "Se connecter avec un autre compte Matrix",
    "loginView.signInToYourMatrixAccount":
        "Connectez-vous à votre compte Matrix",
    "loginView.createAnAccount": "Créer un compte",
    "loginView.registerOnAMatrixHomeserver":
        "S'inscrire sur un serveur d'accueil Matrix",
    "loginView.homeserver": "Serveur d'accueil",
    "loginView.username": "Nom d'utilisateur",
    "loginView.password": "Mot de passe",
    "loginView.showPassword": "Afficher le mot de passe",
    "loginView.registrationToken": "Jeton d'inscription",
    "loginView.ifRequired": "(si nécessaire)",
    "loginView.leaveBlankIfNotRequired": "Laisser vide si non nécessaire",
    "loginView.useSlidingSync": "Utiliser la synchronisation glissante",
    "loginView.fasterStartupOnServersThatSupport":
        "Démarrage plus rapide sur les serveurs compatibles.",
    "loginView.pleaseWait": "Veuillez patienter…",
    "loginView.logIn": "Se connecter",
    "loginView.createAccount": "Créer le compte",
    "loginView.donTHaveAnAccount": "Pas encore de compte ?",
    "loginView.alreadyHaveAnAccount": "Vous avez déjà un compte ?",
    "loginView.signIn2": "Se connecter",
    "loginView.backTo": "← Retour à {activeUserId}",
    "loginView.orContinueAs": "Ou continuer en tant que",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Vos identifiants sont envoyés directement à votre serveur d'accueil et ne sont jamais stockés par cette application ailleurs que sur votre appareil.",
    "loginView.loggingIn": "Connexion…",
    "loginView.loginFailedCheckYourCredentials":
        "Échec de la connexion. Vérifiez vos identifiants.",
    "loginView.creatingAccount": "Création du compte…",
    "loginView.registrationFailed": "Échec de l'inscription.",
    "loginView.or": "ou",
    "loginView.continueWithSso": "Continuer avec le SSO",
    "loginView.continueWith": "Continuer avec {name}",
    "loginView.redirectingToSso":
        "Redirection vers votre fournisseur de connexion…",
    "loginView.finishSsoInBrowser":
        "Terminez la connexion dans votre navigateur, puis revenez ici.",
    "loginView.ssoCouldNotBeVerified":
        "L'authentification unique n'a pas pu être vérifiée. Veuillez réessayer.",
    "loginView.ssoFailed": "Échec de l'authentification unique.",
    "loginView.continue": "Continuer",
    "loginView.signInOnProviderPage":
        "Vous vous connecterez sur la page de votre serveur d'accueil, puis vous reviendrez ici.",
    "loginView.oauthCancelled": "La connexion a été annulée.",
    "loginView.oauthDenied":
        "Le fournisseur de connexion a refusé la demande : {reason}",
    "loginView.oauthCouldNotBeVerified":
        "La connexion n'a pas pu être vérifiée. Veuillez réessayer.",
    "loginView.oauthFailed": "Échec de la connexion. Veuillez réessayer.",
    "loginView.oauthRegistrationRefused":
        "Ce serveur n'a pas autorisé Zam à s'enregistrer pour la connexion.",
    "loginView.oauthRegistrationRefusedFallback":
        "Ce serveur n'a pas autorisé Zam à s'enregistrer pour la connexion. Utilisez l'une des autres options ci-dessous.",
    "loginView.oauthRegistrationRefusedReason":
        "Le serveur a répondu : {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam n'a pas pu joindre le serveur pour s'enregistrer à la connexion. Vérifiez votre connexion et réessayez.",
    "loginView.checkingServer": "Vérification du serveur…",
    "loginView.homeserverHint":
        "La partie après les deux-points dans @vous:serveur.",
    "loginView.homeserverHintRegister":
        "Votre compte sera hébergé sur ce serveur. Vous hésitez ? matrix.org est gratuit et ouvert à tous.",
    "loginView.oauthLoginExplainer":
        "{server} vous connecte sur sa propre page de compte. Zam l'ouvre, puis vous revenez ici directement connecté.",
    "loginView.oauthRegisterExplainer":
        "{server} crée les nouveaux comptes sur sa propre page de compte. Zam l'ouvre ; choisissez-y un nom d'utilisateur et un mot de passe, puis vous revenez ici directement connecté.",
    "loginView.continueTo": "Continuer vers {host}",
    "loginView.createAccountOn": "Créer un compte sur {server}",
    "loginView.advancedOptions": "Options avancées",
    "encryptionSetup.setupTitle": "Protégez vos messages",
    "encryptionSetup.setupBody":
        "Vos discussions privées sont chiffrées de bout en bout. Configurez la récupération pour pouvoir les lire sur tout appareil où vous vous connecterez plus tard, même si vous perdez celui-ci. Cela ne prend que quelques secondes.",
    "encryptionSetup.passwordBody":
        "Saisissez le mot de passe de votre compte pour confirmer que c'est bien vous.",
    "encryptionSetup.setUp": "Configurer la récupération",
    "encryptionSetup.later": "Plus tard",
    "encryptionSetup.saveKeyTitle": "Enregistrez votre clé de récupération",
    "encryptionSetup.saveKeyBody":
        "Cette clé déverrouille vos messages chiffrés sur un nouvel appareil. Elle n'est affichée qu'une fois : enregistrez-la dans un gestionnaire de mots de passe ou téléchargez-la. Sans elle, perdre un appareil peut signifier perdre des messages.",
    "encryptionSetup.downloadKey": "Télécharger",
    "encryptionSetup.keyFileHeader": "Clé de récupération Zam pour {userId}",
    "encryptionSetup.doneTitle": "Tout est prêt",
    "encryptionSetup.doneBody":
        "Le chiffrement est configuré sur cet appareil. Vos messages, et votre historique d'autres appareils, sont disponibles ici.",
    "encryptionSetup.confirmTitle": "Confirmez que c'est vous",
    "encryptionSetup.confirmBody":
        "Ce compte utilise déjà le chiffrement. Confirmez ce nouvel appareil pour qu'il puisse lire vos messages chiffrés et votre historique.",
    "encryptionSetup.useAnotherDevice": "Utiliser un autre appareil",
    "encryptionSetup.useRecoveryKey": "Utiliser la clé de récupération",
    "encryptionSetup.verifyInsteadHint":
        "Approuver cet appareil depuis un appareil où tu es déjà connecté fonctionne sans la clé de récupération.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Aucun appareil n'a répondu. Ouvre Zam sur un appareil où cela fonctionne déjà, puis réessaie.",
    "encryptionSetup.fromOtherDeviceNone":
        "Aucun autre appareil vérifié à qui demander. Utilise plutôt ta clé de récupération.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Garde Zam ouvert sur un appareil où cela fonctionne déjà. Il envoie la clé tout seul ; rien à approuver.",
    "encryptionSetup.fromOtherDeviceTitle": "Demande à tes autres appareils",
    "encryptionSetup.fromOtherDevice": "La récupérer depuis un autre appareil",
    "encryptionSetup.anotherDeviceHint":
        "Un autre appareil est un appareil où vous êtes déjà connecté, comme l'app Zam ou Element sur votre téléphone. Une demande à approuver s'y affichera.",
    "encryptionSetup.recoveryKeyHint":
        'Votre clé de récupération commence par "EsT". Vous l\'avez enregistrée lors de la première configuration du chiffrement.',
    "encryptionSetup.cantConfirm":
        "Clé de récupération et autres appareils perdus ?",
    "encryptionSetup.enterKeyTitle": "Saisissez votre clé de récupération",
    "encryptionSetup.enterKeyBody":
        "Collez la clé de récupération enregistrée lors de la configuration du chiffrement. Les espaces n'ont pas d'importance.",
    "encryptionSetup.enterPassphraseBody":
        "Saisissez la phrase de récupération choisie lors de la configuration du chiffrement.",
    "encryptionSetup.back": "Retour",
    "encryptionSetup.connectBackupTitle":
        "Restaurez votre historique de messages",
    "encryptionSetup.connectBackupBody":
        "Cet appareil est vérifié, mais n'est pas encore relié à votre sauvegarde chiffrée des messages. Saisissez votre clé de récupération pour restaurer votre historique.",
    "encryptionSetup.checking": "Vérification de votre chiffrement…",
    "encryptionSetup.tryAgain": "Réessayer",
    "encryptionSetup.openSecuritySettings": "Ouvrir les paramètres de sécurité",
    "registration.cancelled": "La création du compte a été annulée.",
    "registration.noSupportedFlow":
        "Ce serveur demande une étape d'inscription que Zam ne sait pas effectuer. Essayez de créer le compte sur le site du serveur.",
    "registration.stageKeptFailing":
        "Le serveur a refusé une étape d'inscription à plusieurs reprises. Veuillez réessayer.",
    "registration.userInUse":
        "Ce nom d'utilisateur est déjà pris. Essayez-en un autre.",
    "registration.invalidUsername":
        "Ce nom d'utilisateur n'est pas autorisé. Utilisez des minuscules, des chiffres et . _ = - /",
    "registration.exclusiveUsername":
        "Ce nom d'utilisateur est réservé sur ce serveur. Essayez-en un autre.",
    "registration.weakPassword":
        "Ce mot de passe est trop faible. Essayez-en un plus long.",
    "registration.weakPasswordReason":
        "Ce mot de passe est trop faible : {reason}",
    "registration.emailInUse":
        "Cette adresse e-mail est déjà utilisée par un autre compte.",
    "registration.emailNotAllowed":
        "Ce serveur n'accepte pas cette adresse e-mail.",
    "registration.rateLimited":
        "Trop de tentatives. Patientez une minute, puis réessayez.",
    "registration.stepNotAccepted":
        "Le serveur n'a pas accepté cette étape. Veuillez réessayer.",
    "registration.closed": "Ce serveur n'accepte pas de nouveaux comptes.",
    "registration.invalidToken":
        "Ce jeton d'inscription n'est pas valide. Vérifiez-le et réessayez.",
    "registration.refused": "Le serveur a refusé de créer le compte.",
    "registration.refusedReason":
        "Le serveur a refusé de créer le compte : {reason}",
    "registration.serverUnreachable":
        "Impossible de joindre le serveur. Vérifiez l'adresse et votre connexion.",
    "registration.usernameLowercase":
        "Les noms d'utilisateur doivent être en minuscules.",
    "registration.usernameCharacters":
        "Utilisez uniquement des minuscules, des chiffres et . _ = - /",
    "registration.usernameHint":
        "Choisissez un nom d'utilisateur. Les gens vous trouveront grâce à lui.",
    "registration.usernameAvailable": "{userId} est disponible",
    "registration.yourAddressWillBe": "Votre adresse sera {userId}",
    "registration.confirmPassword": "Confirmer le mot de passe",
    "registration.passwordsDontMatch":
        "Les mots de passe ne correspondent pas.",
    "registration.closedOnServer":
        "{server} n'accepte pas de nouveaux comptes pour le moment. Choisissez un autre serveur pour en créer un.",
    "registration.useOtherServer": "Créer plutôt un compte sur {server}",

    "registration.tokenTitle": "Jeton d'inscription",
    "registration.tokenBody":
        "{server} est sur invitation. Saisissez le jeton d'inscription fourni par l'administration du serveur.",
    "registration.termsTitle": "Acceptez les conditions du serveur",
    "registration.termsBody":
        "{server} vous demande d'accepter ceci avant de créer votre compte :",
    "registration.termsAccept": "J'ai lu et j'accepte ces conditions",
    "registration.emailTitle": "Confirmez votre e-mail",
    "registration.emailBody":
        "{server} a besoin d'une adresse e-mail pour créer votre compte. Nous vous enverrons un lien pour la confirmer.",
    "registration.emailPlaceholder": "vous@example.com",
    "registration.sendEmail": "Envoyer l'e-mail",
    "registration.emailSent":
        "Nous avons envoyé un lien à {email}. Ouvrez-le, puis revenez ici et appuyez sur Continuer.",
    "registration.emailNotConfirmed":
        "L'e-mail n'est pas encore confirmé. Ouvrez le lien qu'il contient, puis appuyez sur Continuer.",
    "registration.emailConfirmed": "Continuer",
    "registration.captchaTitle": "Prouvez que vous n'êtes pas un robot",
    "registration.captchaBody":
        "{server} vous demande de résoudre un captcha. Il s'ouvre sur la page du serveur ; revenez ici une fois terminé.",
    "registration.fallbackTitle": "Encore une étape",
    "registration.fallbackBody":
        "{server} vous demande de terminer une étape sur sa propre page. Revenez ici une fois terminé.",
    "registration.openStepPage": "Ouvrir la page",
    "registration.stepDone": "C'est fait",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Membres : {length}",
    "memberList.activeOnly": "Affichage des membres actifs uniquement",
    "memberList.creators": "Créateurs : {length}",
    "memberList.admins": "Administrateurs : {length}",
    "memberList.admin": "Administrateur",
    "memberList.moderators": "Modérateurs : {length}",
    "memberList.defaultRoleMember": "Membre",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label} ce message ?",
    "messageActionsSheet.messageActions": "Actions du message",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Déposer pour joindre",
    "messageArea.unreadNotifications": "Notifications non lues",
    "messageArea.encryptionEnabled": "Chiffrement activé",
    "messageArea.joiningVoiceCall": "Connexion à l'appel vocal…",
    "messageArea.startVoiceCall": "Démarrer un appel vocal",
    "messageArea.showCall": "Ouvrir la vue de l'appel",
    "messageArea.searchMessages": "Rechercher des messages",
    "messageArea.threads": "Fils",
    "messageArea.toggleThreadsList": "Afficher/masquer la liste des fils",
    "messageArea.unreadThreadMentions": "Mentions non lues dans les fils",
    "messageArea.unreadThreads": "Fils non lus",
    "messageArea.pinnedMessages": "Messages épinglés",
    "messageArea.notificationsInbox": "Boîte des notifications",
    "messageArea.mediaAndFiles": "Médias et fichiers",
    "messageArea.toggleMemberList": "Afficher/masquer la liste des membres",
    "messageArea.more": "Plus",
    "messageArea.moreRoomOptions": "Plus d'options du salon",
    "messageArea.messageTimeline": "Fil des messages",
    "messageArea.welcomeTo": "Bienvenue dans #",
    "messageArea.thisIsTheBeginningOfThe": "Ceci est le début du salon #",
    "messageArea.loadingHistory": "Chargement des messages précédents",
    "messageArea.room": ".",
    "messageArea.dmStart":
        "Ceci est le début de votre historique de messages privés avec {name}.",
    "messageArea.newMessages": "Nouveaux messages",
    "messageArea.unreadSince":
        "{count, plural, one {# nouveau message depuis {since}} other {# nouveaux messages depuis {since}}}",
    "messageArea.markAsRead": "Marquer comme lu",
    "messageArea.unreadSinceMany": "{count}+ nouveaux messages depuis {since}",
    "messageArea.unreadMany": "{count}+ nouveaux messages",
    "messageArea.messageFromABlockedUser": "Message d'un utilisateur bloqué",
    "messageArea.thisRoomHasBeenUpgraded": "Ce salon a été mis à niveau",
    "messageArea.goToNewRoom": "Aller au nouveau salon",
    "messageArea.joinNewRoom": "Rejoindre le nouveau salon",
    "messageArea.jumpToPresent": "Revenir au présent",
    "messageArea.searchingForMessage": "Recherche du message…",
    "messageArea.viewingMessageContext": "Affichage du contexte du message",
    "messageArea.returnToLive": "Revenir au direct",
    "messageArea.closePanel": "Fermer le panneau",
    "messageArea.someone": "Quelqu'un",
    "messageArea.pinnedMessagesCount": "Messages épinglés ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Afficher les arrivées",
    "messagesMediaSettings.showJoinEventsDesc":
        "Une ligne dans le fil quand quelqu'un rejoint le salon.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Masquer les arrivées des personnes qui ne peuvent pas écrire",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "Dans les salons où seules certaines personnes peuvent écrire, seules leurs arrivées ont une ligne.",
    "messagesMediaSettings.showLeaveEvents": "Afficher les départs",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Une ligne quand quelqu'un quitte le salon, est expulsé ou banni.",
    "membershipLine.joined": "a rejoint le salon",
    "membershipLine.left": "a quitté le salon",
    "membershipLine.kicked": "a été expulsé par {actor}",
    "membershipLine.banned": "a été banni par {actor}",
    "membershipLine.reason": "Motif : {reason}",
    "messagesMediaSettings.pingOnReply": "Notifier en répondant",
    "messagesMediaSettings.pingOnReplyDescription":
        "Les réponses notifient l’auteur. Modifiable à chaque réponse.",
    "messageInput.pingOn": "@ OUI",
    "messageInput.pingOff": "@ NON",
    "messageInput.pingOnTitle": "Notifier l'auteur",
    "messageInput.pingOffTitle": "Ne pas notifier l'auteur",
    "messageInput.replyingTo": "En réponse à {replyTargetName}",
    "messageInput.cancelReplyEsc": "Annuler la réponse (Échap)",
    "messageInput.editingMessage": "Modification du message",
    "messageInput.cancelEditEsc": "Annuler la modification (Échap)",
    "messageInput.editFailed": "Impossible d'enregistrer la modification",
    "messageInput.editAttachment": "Modifier la pièce jointe",
    "messageInput.editAttachment2": "Modifier la pièce jointe {name}",
    "messageInput.custom": "personnalisé",
    "messageInput.yourEmotes": "Vos émojis",
    "messageInput.yourNextMessageWillStartA":
        "Votre prochain message démarrera un",
    "messageInput.thread": "fil",
    "messageInput.cancelThreadCreation": "Annuler la création du fil",
    "messageInput.favouriteGifs": "GIF favoris",
    "messageInput.sendMessage": "Envoyer le message",
    "messageInput.isTyping": "{value} est en train d'écrire…",
    "messageInput.andAreTyping": "{value} et {value2} sont en train d'écrire…",
    "messageInput.andAreTyping2":
        "{value}, {value2} et {value3} sont en train d'écrire…",
    "messageInput.severalPeopleAreTyping":
        "Plusieurs personnes sont en train d'écrire…",
    "messageInput.noPermissionToSend":
        "Vous n'avez pas la permission d'envoyer des messages ici",
    "messageInput.selectARoomToStartChatting":
        "Choisissez un salon pour commencer à discuter",
    "messageInput.replyInThread": "Répondre dans le fil...",
    "messageInput.replyTo": "Répondre à {replyTargetName}...",
    "messageInput.message": "Message dans {roomName}",
    "messageInput.isNotAValidUser":
        "« {token} » n'est pas un utilisateur valide",
    "messageInput.noRoomSelected": "Aucun salon sélectionné",
    "messageInput.isNotInThisRoom": "{userId} n'est pas dans ce salon",
    "messageInput.youDonTHavePermissionTo":
        "Vous n'avez pas l'autorisation de modifier les niveaux de pouvoir dans ce salon",
    "messageInput.unhandledCommand": "Commande non gérée : /{name}",
    "messageInput.commandFailed": "Échec de la commande",
    "messageInput.failedToSend": "Échec de l'envoi",
    "messageInput.unknownCommandEnterAgain":
        "Commande inconnue : /{unknown}. Appuyez de nouveau sur Entrée pour l’envoyer comme message.",
    "messageInput.unknownCommandTapAgain":
        "Commande inconnue : /{unknown}. Touchez de nouveau Envoyer pour l’envoyer comme message.",
    "messageInput.sedNoMessage": "Vous n’avez aucun message à modifier ici",
    "messageInput.sedNoMatch":
        "« {pattern} » ne figure pas dans votre dernier message",
    "messageInput.sedEmpty": "Votre dernier message serait vide",
    "messageInput.sedFailed": "Impossible de modifier votre dernier message",
    "messageInput.sendingAttachments":
        "{count, plural, one {Envoi de # pièce jointe…} other {Envoi de # pièces jointes…}}",
    "messageInput.cancelSendingAttachments": "Annuler l'envoi",
    "attachmentSend.failedIn":
        "Les pièces jointes pour {room} n'ont pas été envoyées. Elles sont de nouveau dans la zone de saisie de cette discussion.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Voir le profil",
    "messageItem.jumpToTheRepliedToMessage": "Aller au message d'origine :",
    "messageItem.originalMessageNotLoaded": "Message d'origine non chargé",
    "messageItem.originalMessageDeleted": "Message d'origine supprimé",
    "messageItem.originalMessageUnavailable": "Message d'origine indisponible",
    "messageItem.replyPreviewSticker": "Autocollant",
    "messageItem.forwarded": "Transféré",
    "messageItem.forwardedFrom": "Transféré de {name}",
    "messageItem.forwardedEmoteActor": "Expéditeur",
    "messageItem.requestKeys": "Demander les clés",
    "messageItem.keysRequested": "Clés demandées",
    "messageItem.requestKeysHelp":
        "Réessayer, vérifier votre sauvegarde de clés et demander la clé de ce message aux sessions de l’expéditeur",
    "messageItem.replyPreviewPoll": "Sondage",
    "messageItem.replyPreviewImage": "Image",
    "messageItem.replyPreviewVideo": "Vidéo",
    "messageItem.replyPreviewAudio": "Audio",
    "messageItem.replyPreviewFile": "Fichier",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# pièce jointe} other {# pièces jointes}}",
    "messageItem.galleryLabel":
        "Galerie, {n, plural, one {# élément} other {# éléments}}",
    "messageItem.galleryOpenItem": "Ouvrir {name}",
    "messageItem.galleryDownload": "Télécharger {name}",
    "messageItem.galleryEmpty": "Galerie vide",
    "messageItem.edited": "(modifié)",
    "messageItem.messageLoading": "Chargement du message",
    "codeBlock.showMore": "Afficher plus",
    "codeBlock.showLess": "Afficher moins",
    "messageItem.decryptingImage": "Déchiffrement de l'image...",
    "messageItem.couldnTDecryptImage": "Impossible de déchiffrer l'image",
    "messageItem.imageUnavailable": "[Image indisponible]",
    "messageItem.imageLoadFailed": "Impossible de charger l'image",
    "messageItem.largeImage": "Trop grande pour un aperçu.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Ouvrir quand même",
    "messageItem.spoiler": "Spoiler",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Ouvrir le GIF",
    "messageItem.revealSpoiler": "Afficher le spoiler",
    "messageItem.decryptingVideo": "Déchiffrement de la vidéo...",
    "messageItem.couldnTDecryptVideo": "Impossible de déchiffrer la vidéo",
    "messageItem.couldnTDownloadVideo": "Impossible de télécharger la vidéo",
    "messageItem.couldnTDownloadImage": "Impossible de télécharger l'image",
    "messageItem.mediaTooLargeForServer":
        "Trop volumineux pour votre serveur ({size}, limite {limit})",
    "messageItem.video": "Vidéo",
    "messageItem.canTBePlayedHere": "Lecture impossible ici",
    "messageItem.playbackFailedClickToRetry":
        "Échec de la lecture · Cliquez pour réessayer",
    "messageItem.clickToPlay": "{videoDuration} · Cliquez pour lire",
    "messageItem.clickToPlay2": "Cliquez pour lire",
    "messageItem.audio": "Audio",
    "messageItem.kb": "{toFixed} Ko",
    "messageItem.mb": "{toFixed} Mo",
    "mediaProgress.ofTotal": "{loaded} sur {total}",
    "messageItem.fileAttachment": "Fichier joint",
    "messageItem.download": "Télécharger",
    "messageItem.openThread": "Ouvrir le fil",
    "messageItem.failedToSend": "Échec de l'envoi.",
    "sendError.blockedByEarlier":
        "Non envoyé : un message précédent de ce salon a échoué, et les messages partent dans l'ordre. Réessayez ou supprimez d'abord celui qui a échoué.",
    "sendError.retryAll": "Tout réessayer",
    "sendError.retryAllFailed":
        "Le renvoi des messages en échec n'a pas fonctionné. Vérifiez votre connexion et réessayez.",
    "messageItem.waitingOnEarlier":
        "Non envoyé : en attente d'un message précédent en échec.",
    "sendError.blockedByPolicyServer":
        "Bloqué par le serveur de politiques de ce salon",
    "sendError.blockedByPolicyServerReason":
        "Bloqué par le serveur de politiques de ce salon : {reason}",
    "messageItem.retrying": "Nouvelle tentative…",
    "messageItem.showWhoReadThisMessage": "Voir qui a lu ce message",
    "messageItem.readThis":
        "{count, plural, one {# personne a lu ceci} other {# personnes ont lu ceci}}",
    "messageItem.readBy": "Lu par",
    "messageItem.messageActions": "Actions du message",
    "messageItem.editMessage": "Modifier le message",
    "messageItem.delete": "Supprimer ?",
    "messageItem.yesDeleteMessage": "Oui, supprimer le message",
    "messageItem.yes": "Oui",
    "messageItem.noKeepMessage": "Non, garder le message",
    "messageItem.no": "Non",
    "messageItem.deleteMessage": "Supprimer le message",
    "messageItem.unpinMessage": "Désépingler le message",
    "messageItem.pinMessage": "Épingler le message",
    "messageItem.addReaction": "Ajouter une réaction",
    "messageItem.quickReact": "Réaction rapide",
    "messageItem.reactWith": "Réagir avec {emoji}",
    "messageItem.couldnTAddReaction": "Impossible d'ajouter la réaction.",
    "messageItem.reply": "Répondre",
    "messageItem.replyInThread": "Répondre dans un fil",
    "messageItem.forwardMessage": "Transférer le message",
    "messageItem.moreActions": "Plus d'actions",
    "messageItem.linkCopied": "Lien copié !",
    "messageItem.copyMessageLink": "Copier le lien du message",
    "messageItem.linkCopied2": "Lien copié",
    "messageItem.couldnTDeleteTheMessage": "Impossible de supprimer le message",
    "messageItem.couldnTCopyTheMessageLink":
        "Impossible de copier le lien du message",
    "messageItem.failedToUnpinMessage": "Impossible de désépingler le message",
    "messageItem.failedToPinMessage": "Impossible d'épingler le message",
    "messageItem.couldNotOpenTheMatrixLink":
        "Impossible d'ouvrir le lien Matrix",
    "messageItem.viewSource": "Voir la source",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Source du message",
    "viewSource.decrypted": "Événement déchiffré",
    "viewSource.encrypted": "Événement d'origine (chiffré)",
    "viewSource.copied": "Copié",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Retirer le message",
    "messageRedactAction.removeThisMessage": "Retirer ce message ?",
    "messageRedactAction.removing": "Suppression…",
    "messageRedactAction.failedToRemoveMessage":
        "Impossible de retirer le message",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Signaler le message",
    "messageReportAction.reportSent": "Signalement envoyé",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Pourquoi signalez-vous ce message ?",
    "messageReportAction.markAsExtremelyOffensive":
        "Marquer comme extrêmement offensant",
    "messageReportAction.reporting": "Signalement…",
    "messageReportAction.report": "Signaler",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Rechercher des messages",
    "messageSearchPanel.thisRoom": "Ce salon",
    "messageSearchPanel.allRooms": "Tous les salons",
    "messageSearchPanel.searchSpace": "Rechercher dans {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Rechercher (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Rechercher des messages dans ce salon.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Rechercher des messages dans tous les salons.",
    "messageSearchPanel.thisSpace": "Cet espace",
    "messageSearchPanel.thisSpaceTitle": "Espace : {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Rechercher des messages dans tous les salons de {name}.",
    "messageSearchPanel.dateToday": "Aujourd'hui",
    "messageSearchPanel.dateYesterday": "Hier",
    "messageSearchPanel.dateWeekAgo": "Il y a 7 jours",
    "messageSearchPanel.dateMonthAgo": "Il y a 30 jours",
    "messageSearchPanel.dateThisMonth": "Ce mois-ci",
    "messageSearchPanel.dateThisYear": "Cette année",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "Aucune correspondance dans les résultats chargés jusqu'ici.",
    "messageSearchPanel.noResultsFor": "Aucun résultat pour « {searched} ».",
    "messageSearchPanel.searchFailed": "Échec de la recherche",
    "messageSearchPanel.jumpFailed":
        "Impossible de trouver ce message sur le serveur.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# résultat} other {# résultats}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Messages",
    "messagesMediaSettings.writing": "Rédaction",
    "messagesMediaSettings.previews": "Aperçus",
    "messagesMediaSettings.viewingMedia": "Affichage des médias",
    "messagesMediaSettings.sendingMedia": "Envoi de médias",
    "messagesMediaSettings.emojiReactions": "Émojis et réactions",
    "messagesMediaSettings.showMatrixIds": "Afficher les identifiants Matrix",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server au lieu des noms affichés",
    "messagesMediaSettings.readReceiptAvatars":
        "Avatars des accusés de lecture",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Qui a lu chaque message. Les autres voient toujours les vôtres.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Maintenir pour ouvrir le menu du message",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "Sur écran tactile. Sinon, un appui ouvre le menu.",
    "messagesMediaSettings.checkSpelling": "Vérifier l'orthographe",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Contrôle aussi la correction automatique sur cet appareil",
    "messagesMediaSettings.linkPreviews": "Aperçus des liens",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Sinon, votre serveur ne charge jamais les pages liées",
    "messagesMediaSettings.sendLinkPreviews":
        "Joindre les aperçus de liens aux messages que j'envoie",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "Dans les apps bureau et Android, les sites voient votre IP",
    "messagesMediaSettings.autoplayGifVideos":
        "Lecture automatique des vidéos GIF",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Sinon, touchez-en un pour le lire",
    "messagesMediaSettings.pauseVideosOffScreen":
        "Mettre en pause les vidéos hors écran",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Économise la batterie. À relancer vous-même.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Envoyer des vidéos qui démarrent plus vite",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "Les MP4 se lisent pendant le téléchargement. Même qualité.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Envoyer des photos qui s'affichent plus vite",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "Les photos JPEG s’affinent au chargement. Même qualité.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Supprimer la position et les autres métadonnées des envois",
    "messagesMediaSettings.stripMetadataDescription":
        "Position GPS, infos de l’appareil photo et autres données",
    "messagesMediaSettings.stripMetadataWarning":
        "Avertissement : si cette option est désactivée, les fichiers que vous envoyez peuvent divulguer vos informations personnelles, y compris le lieu où ils ont été pris.",
    "messagesMediaSettings.hideEmojiCodes": "Masquer les codes des émojis",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "La zone de saisie n’affiche que l’image d’un émoji personnalisé, sans son :code:",
    "messagesMediaSettings.hideRecentEmoji":
        "Masquer la section des émojis récemment utilisés",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "En haut du sélecteur d’emojis",
    "messagesMediaSettings.recentEmojiCount": "Emoji récents affichés",
    "messagesMediaSettings.recentEmojiCountDescription":
        "En haut du sélecteur d’emojis",
    "messagesMediaSettings.quickReactions": "Réactions rapides",
    "messagesMediaSettings.quickReactionsDescription":
        "Emojis récents en réactions rapides dans les menus",
    "messagesMediaSettings.quickReactionsOff": "Désactivé",
    "messagesMediaSettings.randomizeFileNames":
        "Rendre les noms de fichiers aléatoires",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Lettres et chiffres aléatoires. L’extension est gardée.",
    "messagesMediaSettings.sendGifsAsGifv":
        "Envoyer les GIF sous forme de vidéos GIF",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Bien plus légers. Certaines apps affichent une vidéo normale.",
    "messagesMediaSettings.discordImportTitle":
        "Importer les favoris depuis Discord",
    "messagesMediaSettings.discordImportDescription":
        "Depuis l’app Discord. Les GIF envoyés exigent un service de renouvellement.",
    "messagesMediaSettings.discordImportButton": "Importer",
    "messagesMediaSettings.discordImportBusy": "Vérification des liens...",
    "messagesMediaSettings.discordImportChecking":
        "Vérification des liens... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {# GIF importé.} other {# GIF importés.}}",
    "messagesMediaSettings.discordImportSkipped":
        "{discord} envoyés sur Discord et {broken} liens cassés ignorés.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {Ce GIF était déjà dans vos favoris.} other {Les # GIF étaient déjà dans vos favoris.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Impossible de trouver les données de l'application de bureau Discord sur cet ordinateur.",
    "messagesMediaSettings.discordImportNoneImportable":
        "Aucun GIF n'a pu être importé.",
    "messagesMediaSettings.discordImportFailed":
        "Impossible d'importer les favoris depuis Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {Impossible de copier # GIF envoyé sur Discord.} other {Impossible de copier # GIF envoyés sur Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Service de rafraîchissement Discord",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Les liens vers les GIF envoyés sur Discord expirent. Pour importer aussi ces GIF, saisissez l'adresse d'un service de rafraîchissement que vous exploitez vous-même (services/discord-refresh-proxy dans le code source de Zam). Les GIF sont ensuite envoyés sur votre serveur d'accueil.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Les liens vers les GIF envoyés sur Discord expirent. Zam les rafraîchit via un service de rafraîchissement et envoie les GIF sur votre serveur d'accueil. Laissez vide pour utiliser le service intégré, ou saisissez l'adresse d'un service que vous exploitez vous-même (services/discord-refresh-proxy dans le code source de Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Utiliser mon propre service de rafraîchissement",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Saisissez une adresse https:// (http:// ne fonctionne que pour cet ordinateur).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Impossible de joindre le service de rafraîchissement Discord.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "Le service de rafraîchissement Discord limite les requêtes. Réessayez plus tard.",
    "messagesMediaSettings.discordRefreshHttpError":
        "Le service de rafraîchissement Discord a renvoyé une erreur ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "Le service de rafraîchissement Discord a refusé la clé de cette application.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "Le service de rafraîchissement Discord a envoyé une réponse que Zam n'a pas pu lire.",
    "messagesMediaSettings.defaultTab": "Onglet par défaut",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "L'onglet sur lequel s'ouvre le sélecteur de GIF.",
    "messagesMediaSettings.defaultGifTab": "Onglet GIF par défaut",
    "messagesMediaSettings.favourites": "Favoris",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Banque de sons",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Les sons d'instruments utilisés pour lire les pièces jointes MIDI.",
    "midiSoundBank.system": "Système",
    "midiSoundBank.included": "Incluse",
    "midiSoundBank.custom": "Personnalisée",
    "midiSoundBank.noSystemSoundBankFound":
        "Aucune banque de sons système trouvée sur cet appareil : la banque incluse est utilisée.",
    "midiSoundBank.chooseFile": "Choisir un fichier",
    "midiSoundBank.chooseAnotherFile": "Choisir un autre fichier",
    "midiSoundBank.saving": "Enregistrement…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Personnalisée : un fichier SF2, SF3 ou DLS de 256 Mo max., conservé sur cet appareil.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Utilisez un fichier SF2, SF3 ou DLS.",
    "midiSoundBank.thatFileIsEmpty": "Ce fichier est vide.",
    "midiSoundBank.fileIsTooLarge":
        "Ce fichier est trop volumineux (256 Mo max.).",
    "midiSoundBank.notASoundBank": "Ce fichier n'est pas une banque de sons.",
    "midiSoundBank.couldNotSave":
        "Impossible d'enregistrer la banque de sons sur cet appareil (le stockage est peut-être plein).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Boîte de dialogue de test",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Trajet des pushs",
    "pushRoute.intro":
        "Les pushs ne contiennent jamais le texte des messages. Ils contiennent les identifiants du salon et du message, le nombre de non-lus et une étiquette aléatoire de votre compte. Zam récupère ensuite le message auprès de votre serveur. Le trajet détermine qui d’autre peut les lire.",
    "pushRoute.auto": "Automatique",
    "pushRoute.autoHint":
        "Direct si votre serveur le propose et que cela fonctionne. Sinon, la passerelle Matrix du serveur push s’il en a une, ou le relais.",
    "pushRoute.autoHintBrowser":
        "Direct si votre serveur le propose et que cela fonctionne. Sinon, le relais.",
    "pushRoute.direct": "Direct, chiffré",
    "pushRoute.directHint":
        "Votre serveur → serveur push → cet appareil. Personne entre les deux ne peut les lire. Le serveur push voit seulement quand un push est envoyé et sa taille.",
    "pushRoute.directUnsupported": "Votre serveur ne le propose pas (MSC4174).",
    "pushRoute.directMixed":
        "Impossible ici : vos comptes sont sur des serveurs différents, et un navigateur n’accepte les pushs que d’un seul expéditeur.",
    "pushRoute.relay": "Relais, chiffré",
    "pushRoute.relayHint":
        "Votre serveur → relais → serveur push → cet appareil. Le relais ({host}) peut les lire. Le serveur push voit seulement quand un push est envoyé et sa taille.",
    "pushRoute.gateway": "Passerelle Matrix, non chiffré",
    "pushRoute.gatewayHint":
        "Votre serveur → passerelle → serveur push → cet appareil. La passerelle et le serveur push peuvent tous deux les lire. Certains serveurs push sont leur propre passerelle ; pour les autres, c’est la passerelle publique {host}.",
    "pushRoute.inUse": "Trajet utilisé",
    "pushRoute.encryptedFull":
        "Chiffré. Aucun serveur intermédiaire ne peut lire vos push.",
    "pushRoute.encryptedPartial": "Chiffré, mais le relais peut lire vos push.",
    "pushRoute.encryptedNone":
        "Non chiffré. Tous les serveurs intermédiaires peuvent lire vos push.",
    "pushRoute.hopEncrypted": "Ne peut pas lire vos push",
    "pushRoute.hopNotEncrypted": "Peut lire vos push",
    "pushRoute.hopServer": "Votre serveur",
    "pushRoute.hopRelay": "Relais",
    "pushRoute.hopGateway": "Passerelle Matrix",
    "pushRoute.hopPush": "Serveur push",
    "pushRoute.hopDevice": "Cet appareil",
    "pushRoute.seesServer": "Envoie le push et connaît son contenu",
    "pushRoute.seesDevice": "Ouvre le push",
    "pushRoute.seesIds": "Voit les identifiants, le nombre et l’étiquette",
    "pushRoute.seesSealed": "Voit seulement quand il est envoyé et sa taille",
    "pushRoute.confirming":
        "En attente d’un push de test de votre serveur. Cela prend jusqu’à une minute.",
    "pushRoute.unconfirmed":
        "Le push de test de votre serveur n’est pas arrivé, vous risquez donc de ne rien recevoir par ce trajet. Choisissez-en un autre.",
    "pushRoute.unconfirmedAuto":
        "Votre serveur propose les pushs directs, mais son push de test n’est pas arrivé. Zam utilise un autre trajet et réessaiera dans un jour.",
    "pushRoute.unsupported":
        "Cet appareil ne reçoit aucun push : ils ne peuvent pas être envoyés par ce trajet. Choisissez-en un autre.",
    "pushRoute.shell":
        "Cet appareil ne reçoit aucun push : l’app installée est trop ancienne pour les déchiffrer. Mettez-la à jour ou choisissez un autre trajet.",
    "pushRoute.autoHintFcm":
        "Direct si votre serveur le propose et que cela fonctionne. Sinon, le relais. Si les pushs chiffrés n’arrivent pas à temps sur cet appareil, ceux de Google.",
    "pushRoute.fcm": "Google (Firebase), non chiffré",
    "pushRoute.fcmHint":
        "Votre serveur → relais → Google → cet appareil. Le relais ({host}) et Google peuvent tous deux les lire.",
    "pushRoute.slow":
        "Le relais ne marque pas ses pushs chiffrés comme urgents : ils peuvent arriver en retard quand cet appareil est en veille. Si c’est le cas, choisissez un autre trajet.",
    "pushRoute.slowDirect":
        "Votre serveur ne marque pas les push directs comme urgents ; ils peuvent donc arriver en retard quand cet appareil est en veille. Le mode automatique utilise le relais à la place.",
    "pushRoute.lost":
        "Le push de test chiffré du relais n’est pas arrivé : vous risquez de ne recevoir aucune notification par ce trajet. Choisissez-en un autre.",
    "pushRoute.noAddress":
        "Google n’a pas donné à cet appareil d’adresse pour les pushs chiffrés : il n’en reçoit aucun par ce trajet. Choisissez-en un autre.",
    "pushRoute.plain":
        "Les pushs chiffrés n’arrivent pas à temps sur cet appareil. Zam utilise donc ceux de Google, qui ne sont pas chiffrés, et réessaiera plus tard.",
    "pushRoute.switchFailed": "Impossible de changer le trajet des pushs",
    "notificationSettings.thisDevice": "Cet appareil",
    "notificationSettings.systemPermission": "Autorisation système",
    "notificationSettings.pushNotifications": "Notifications push",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "L'autorisation est bloquée dans les paramètres système",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Les notifications ne sont pas prises en charge ici",
    "notificationSettings.allowThisAppToSendNotifications":
        "Autoriser cette application à envoyer des notifications",
    "notificationSettings.requesting": "Demande en cours…",
    "notificationSettings.blocked": "Bloqué",
    "notificationSettings.unavailable": "Indisponible",
    "notificationSettings.enable": "Activer",
    "notificationSettings.pushService": "Service push",
    "notificationSettings.test": "Notification de test",
    "notificationSettings.testHint":
        "En affiche une maintenant pour vérifier que votre système autorise celles de Zam.",
    "notificationSettings.testPopUpsOff":
        "Les notifications contextuelles sont réglées sur « Aucune », les messages n’en afficheront donc pas.",
    "notificationSettings.testSend": "Envoyer",
    "notificationSettings.testBody": "Les notifications de Zam fonctionnent.",
    "notificationSettings.testFailed":
        "Votre système n'a pas affiché la notification ({reason}).",
    "notificationSettings.desktopPush": "Me notifier quand Zam est fermé",
    "notificationSettings.desktopPushHint":
        "Un push démarre Zam en arrière-plan pour l’afficher, puis Zam se referme. Les messages passent par un service UnifiedPush.",
    "notificationSettings.desktopPushNoDistributor":
        "Aucun service UnifiedPush trouvé. Sous KDE, installez KUnifiedPush, puis choisissez un serveur push dans la Configuration du système.",
    "notificationSettings.desktopPushActionRequired":
        "Votre service UnifiedPush n’a pas encore de serveur push. Sous KDE, choisissez-en un dans la Configuration du système, puis réactivez ceci.",
    "notificationSettings.desktopPushFailed":
        "Le service UnifiedPush a refusé l’inscription. Désactivez puis réactivez ceci pour réessayer.",
    "notificationSettings.desktopPushWaiting":
        "En attente du service UnifiedPush…",
    "notificationSettings.desktopPushHintWindows":
        "Un push démarre Zam en arrière-plan pour l’afficher, puis Zam se referme. Les pushs passent par Microsoft et ne contiennent jamais le texte des messages.",
    "notificationSettings.desktopPushActiveWindows":
        "Activé. Windows démarre Zam quand un message arrive.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows n’a pas accepté l’inscription. Vérifiez votre connexion, puis désactivez et réactivez ceci pour réessayer.",
    "notificationSettings.pushServiceLabel": "Distribuées via",
    "notificationSettings.pushServiceDescription":
        "Quand l’app est fermée. UnifiedPush marche sans Google.",
    "notificationSettings.pushServiceAutomatic": "Automatique",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), indisponible ici",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush : {label}",
    "notificationSettings.pushServiceNoDistributor":
        "Aucun distributeur UnifiedPush n'est installé. Installez-en un (par exemple ntfy) pour recevoir des notifications sans les services Google.",
    "notificationSettings.pushServiceActiveFcm":
        "Utilise actuellement Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Utilise actuellement UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "Aucun service push actif : les notifications n'arrivent que lorsque l'app est ouverte.",
    "notificationSettings.pushServiceSwitchFailed":
        "Impossible de changer de service push",
    "notificationSettings.sound": "Son",
    "notificationSettings.notificationSound": "Son des notifications",
    "notificationSettings.playASoundForLoudNotifications":
        "Jouer un son pour les notifications sonores",
    "notificationSettings.desktopAlerts": "Alertes du bureau",
    "notificationSettings.taskbarFlash": "Clignotement de la barre des tâches",
    "notificationSettings.popUps": "Fenêtres contextuelles",
    "notificationSettings.popUpNotifications": "Notifications contextuelles",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Quand Zam est en arrière-plan",
    "notificationSettings.multipleDevices": "Plusieurs appareils",
    "notificationSettings.quietOnMyOtherDevices":
        "Silence sur mes autres appareils",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Jusqu’à ce que l’appareil utilisé soit inactif ce temps-là",
    "notificationSettings.custom": "Personnalisé…",
    "notificationSettings.customQuietDurationInMinutes":
        "Durée de silence personnalisée, en minutes",
    "notificationSettings.minutesMax":
        "minutes (max. {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Impossible d'enregistrer sur votre compte - vos autres appareils peuvent garder l'ancien réglage. Vérifiez votre connexion et réessayez.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Réessayer d'enregistrer le réglage de silence des autres appareils",
    "notificationSettings.retrying": "Nouvelle tentative…",
    "notificationSettings.notificationRules": "Règles de notification",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Sonore = notifier avec un son · Silencieux = notifier sans son · Désactivé = aucune notification",
    "notificationSettings.ruleLevelLoud": "Sonore",
    "notificationSettings.ruleLevelSilent": "Silencieux",
    "notificationSettings.ruleLevelOff": "Désactivé",
    "notificationSettings.keywordHighlights": "Mots-clés surlignés",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Soyez notifié quand un message contient un mot ou une expression. La correspondance ignore la casse ;",
    "notificationSettings.and": "et",
    "notificationSettings.areWildcards": "sont des jokers.",
    "notificationSettings.addAKeyword": "Ajouter un mot-clé…",
    "notificationSettings.newKeyword": "Nouveau mot-clé",
    "notificationSettings.noKeywordRulesYet":
        "Aucune règle de mot-clé pour l'instant.",
    "notificationSettings.behaviorFor": "Comportement pour {pattern}",
    "notificationSettings.enable2": "Activer {pattern}",
    "notificationSettings.loudOnly": "Sonores uniquement",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Uniquement les notifications qui émettent un son",
    "notificationSettings.silentAndLoud": "Silencieuses et sonores",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Toutes les notifications, sonores ou silencieuses",
    "notificationSettings.none": "Aucune",
    "notificationSettings.neverAlertOnThisDevice":
        "Ne jamais alerter sur cet appareil",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Impossible d'enregistrer le réglage de notification",
    "notificationSettings.highlightSound": "Surlignage + son",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Notifier avec surlignage et son",
    "notificationSettings.highlight": "Surlignage",
    "notificationSettings.notifyWithAHighlight": "Notifier avec surlignage",
    "notificationSettings.notify": "Notifier",
    "notificationSettings.notifyWithoutAHighlight": "Notifier sans surlignage",
    "notificationSettings.failedToAddKeyword":
        "Impossible d'ajouter le mot-clé",
    "notificationSettings.failedToUpdateKeyword":
        "Impossible de mettre à jour le mot-clé",
    "notificationSettings.failedToDeleteKeyword":
        "Impossible de supprimer le mot-clé",
    "notificationSettings.accountNotificationsOff":
        "Les notifications sont désactivées pour ce compte",
    "notificationSettings.accountNotificationsOffDetail":
        "Désactivées sur le serveur : aucun appareil ne notifie",
    "notificationSettings.accountNotifications": "Notifications de ce compte",
    "notificationSettings.accountNotificationsDetail": "Sur tous vos appareils",
    "notificationSettings.thisDeviceNotifications":
        "Notifications sur cet appareil",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Pop-ups, sons et push. Vos autres appareils continuent.",
    "notificationSettings.couldNotUpdateNotifications":
        "Impossible de mettre à jour les paramètres de notification",
    "notificationSettings.turnOn": "Activer",
    "notificationSettings.couldNotTurnOnNotifications":
        "Impossible d’activer les notifications",
    "notificationSettings.iosPushTitle": "Notifications push iOS",
    "notificationSettings.iosPushModeLabel": "Relais push",
    "notificationSettings.iosPushModeDescription":
        "Les builds iOS sideloadés reçoivent les notifications via une application de relais externe ou l'application web compagnon.",
    "notificationSettings.iosPushModeOff": "Désactivé",
    "notificationSettings.iosPushModeBark":
        "Bark (Recommandé pour les sonneries d'appel)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "PWA push compagnon (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "URL push Bark",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Installez Bark depuis l'App Store, puis collez l'URL de votre serveur Bark et votre clé d'appareil ici.",
    "notificationSettings.iosPushNtfyUrlLabel": "URL de sujet ntfy",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Installez ntfy depuis l'App Store, abonnez-vous à un sujet difficile à deviner et collez son URL complète ici.",
    "notificationSettings.iosPushNtfyTokenLabel": "Jeton d'accès (optionnel)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Enregistrer et inscrire",
    "notificationSettings.iosPushSaving": "Enregistrement...",
    "notificationSettings.iosPushSaved": "Relais push inscrit.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Entrez une URL Bark https:// valide incluant votre clé d'appareil.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Entrez une URL de sujet ntfy https:// valide.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "Le jeton d'accès ne peut pas contenir de sauts de ligne.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Envoyer les détails des messages non chiffrés via le relais push",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Les noms et le texte non chiffré passent par la passerelle",
    "notificationSettings.iosPushSendUnencryptedWarning":
        "Avertissement de confidentialité : Activer cette option envoie les noms d'expéditeurs, les noms de salons et le texte des messages des salons non chiffrés via la passerelle push Sygnal, Bark, ntfy et Apple APNs. Les salons chiffrés n'exposent toujours que les métadonnées d'expéditeur et de salon et affichent \"Message chiffré\". Laissez ceci désactivé pour que les notifications push restent limitées à l'ID d'événement.",
    "notificationSettings.iosPushPwaDescription":
        "Recevez des notifications complètes chiffrées de bout en bout avec aperçu de l'expéditeur et du message via Web Push. Ouvrez ce lien dans Safari, touchez Partager puis Sur l'écran d'accueil, puis ouvrez Zam Push depuis votre écran d'accueil pour vous connecter, vérifier le chiffrement et activer les notifications push.",
    "notificationSettings.iosPushPwaOpenSafari":
        "Ouvrir le lien de configuration",
    "notificationSettings.iosPushPwaCopyLink": "Copier le lien",
    "notificationSettings.iosPushPwaCopied": "Lien copié",
    "notificationSettings.iosPushActiveBark": "Actif : Relais Bark inscrit.",
    "notificationSettings.iosPushActiveNtfy": "Actif : Relais ntfy inscrit.",
    "notificationSettings.iosPushActivePwa":
        "Actif : Géré par la PWA push compagnon.",
    "notificationSettings.iosPushActiveOff":
        "Les notifications push sont désactivées sur cet appareil iOS.",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Tout effacer",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Impossible d'actualiser les notifications du serveur. Touchez pour réessayer.",
    "notificationsPanel.noNotifications": "Aucune notification.",
    "notificationsPanel.jumpToMessage": "Aller au message :",
    "notificationsPanel.message": "(message)",
    "notificationsPanel.invitedYouTo": "Vous a invité dans {roomName}",
    "notificationsPanel.unread": "Non lue",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "En file d'attente",
    "outboxStrip.sending": "Envoi…",
    "outboxStrip.failed": "Échec",
    "outboxStrip.sendNow": "Envoyer maintenant",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Choisir un émoji de statut",
    "ownStatusEditor.whatSHappening": "Quoi de neuf ?",
    "ownStatusEditor.statusText": "Texte du statut",
    "ownStatusEditor.clearStatus": "Effacer le statut",
    "ownStatusEditor.couldNotSaveStatus": "Impossible d'enregistrer le statut",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Messages épinglés",
    "pinnedMessagesPanel.noPinnedMessages": "Aucun message épinglé.",
    "pinnedMessagesPanel.jump": "Aller",
    "pinnedMessagesPanel.unpin": "Désépingler",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Plugin",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Retour aux plugins",
    "pluginSettingsForm.settings": "Paramètres de {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "Ce plugin n'a aucun paramètre.",
    "pluginSettingsForm.moveUp": "Monter",
    "pluginSettingsForm.moveDown": "Descendre",
    "pluginSettingsForm.removeRow": "Retirer la ligne",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Retour",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Synchronisez vos plugins activés et leurs paramètres avec votre compte Matrix (sinon, par appareil). La récupération montre ce qui va changer avant toute exécution.",
    "pluginsSettings.pushToAccount": "Envoyer vers le compte",
    "pluginsSettings.pullFromAccount": "Récupérer depuis le compte",
    "pluginsSettings.thisPullWill": "Cette récupération va :",
    "pluginsSettings.addRepos": "Ajouter les dépôts : {join}",
    "pluginsSettings.installFromRepos":
        "Installer depuis leurs dépôts : {join}",
    "pluginsSettings.couldNotInstall":
        "Appliqué, mais ces plugins n'ont pas pu être installés : {join}",
    "pluginsSettings.enable": "Activer : {join}",
    "pluginsSettings.disable": "Désactiver : {join}",
    "pluginsSettings.updateSettingsFor":
        "Mettre à jour les paramètres de : {join}",
    "pluginsSettings.setAutoUpdate": "Mise à jour automatique : {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Mise à jour automatique par plugin : {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Non installés sur cet appareil (installez-les depuis Parcourir, puis récupérez à nouveau) : {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Rien à changer ; déjà synchronisé.",
    "pluginsSettings.apply": "Appliquer",
    "pluginsSettings.installed": "Installés",
    "pluginsSettings.noPluginsInstalled": "Aucun plugin installé.",
    "pluginsSettings.needsUpdate": "Mise à jour nécessaire",
    "pluginsSettings.updateToV": "Mettre à jour vers v{value}",
    "pluginsSettings.updating": "Mise à jour...",
    "pluginsSettings.update": "Mettre à jour",
    "pluginsSettings.pluginSettings": "Paramètres du plugin",
    "pluginsSettings.enable2": "Activer {name}",
    "pluginsSettings.working": "En cours...",
    "pluginsSettings.autoUpdateThisPlugin":
        "Mettre à jour ce plugin automatiquement",
    "pluginsSettings.autoDefault": "Par défaut ({value})",
    "pluginsSettings.autoOn": "Activé",
    "pluginsSettings.autoOff": "Désactivé",
    "pluginsSettings.confirmRemove": "Confirmer la suppression de {name}",
    "pluginsSettings.removePlugin": "Supprimer le plugin",
    "pluginsSettings.remove": "Supprimer {name}",
    "pluginsSettings.browse": "Parcourir",
    "pluginsSettings.noPluginsInThisRepoYet":
        "Aucun plugin dans ce dépôt pour l'instant.",
    "pluginsSettings.install": "Installer",
    "pluginsSettings.repos": "Dépôts",
    "pluginsSettings.official": "Officiel",
    "pluginsSettings.fromServer": "Installé par ce serveur",
    "pluginsSettings.localFolder": "Dossier local",
    "pluginsSettings.loadFromFolder": "Charger un plugin depuis un dossier",
    "pluginsSettings.loadFromFolderHint":
        "Pour développer un plugin : choisissez le dossier contenant son manifest.json et son bundle, ou un dossier de dépôt contenant plusieurs dossiers de plugin de ce type. Zam en garde une copie et l’exécute comme n’importe quel plugin ; utilisez Recharger après chaque build. Il exécute du code en pleine confiance, ne chargez donc que des dossiers que vous avez écrits ou auxquels vous faites confiance.",
    "pluginsSettings.chooseFolder": "Choisir un dossier",
    "pluginsSettings.reload": "Recharger",
    "pluginsSettings.reloading": "Rechargement…",
    "pluginsSettings.reloadFromFolder": "Recharger depuis le dossier",
    "pluginsSettings.removeRepo": "Retirer le dépôt",
    "pluginsSettings.addARepo": "Ajouter un dépôt",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Les dépôts tiers exécutent du code en toute confiance, avec un accès complet à votre compte et à vos messages. N'ajoutez que des dépôts de confiance.",
    "pluginsSettings.ownerRepoOrGithubUrl": "propriétaire/dépôt ou URL GitHub",
    "pluginsSettings.repoHost": "Hébergeur du dépôt",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Autre",
    "pluginsSettings.customRepoUrl":
        "https://git.example.com/proprietaire/depot",
    "pluginsSettings.customRepoHint":
        "Un dépôt sur un serveur Forgejo ou Gitea. Le serveur doit autoriser les requêtes cross-origin (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "Impossible de joindre {host}. Vérifiez qu'il est en ligne et autorise les requêtes cross-origin (CORS).",
    "pluginsSettings.addRepo": "Ajouter le dépôt",
    "pluginsSettings.syncPlugins": "Synchroniser les plugins",
    "pluginsSettings.disableAllPlugins": "Désactiver tous les plugins",
    "pluginsSettings.autoUpdatePlugins": "Mise à jour automatique des plugins",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Récupérer automatiquement les nouvelles versions des plugins des dépôts.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Votre ensemble de plugins a été envoyé vers votre compte.",
    "pluginsSettings.pushFailed": "Échec de l'envoi.",
    "pluginsSettings.pullFailed": "Échec de la récupération.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Ensemble de plugins synchronisé appliqué.",
    "pluginsSettings.updateFailed": "Échec de la mise à jour.",
    "pluginsSettings.couldnTRemovePlugin":
        "Impossible de supprimer le plugin : {message}",
    "pluginsSettings.couldnTRemovePlugin2":
        "Impossible de supprimer le plugin.",
    "pluginsSettings.cannotAddThisRepo": "Impossible d'ajouter ce dépôt.",
    "pluginsSettings.noIndexJson": "Pas de index.json ({status})",
    "pluginsSettings.installFailed": "Échec de l'installation.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Résultats finaux",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Les résultats seront révélés à la fin du sondage",
    "pollBody.chooseUpTo": "· choisissez jusqu'à {maxSelections}",
    "pollBody.selected": "sélectionné",
    "pollBody.submitting": "Envoi…",
    "pollBody.submitVote": "Voter",
    "pollBody.closeThisPoll": "Clôturer ce sondage ?",
    "pollBody.closing": "Clôture…",
    "pollBody.closePoll": "Clôturer le sondage",
    "pollBody.pollUnsupportedFormat": "[Sondage - format non pris en charge]",
    "pollBody.failedToSubmitVote": "Impossible d'envoyer le vote",
    "pollBody.failedToClosePoll": "Impossible de clôturer le sondage",
    "pollBody.voteCount": "{count, plural, one {# vote} other {# votes}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "bonjour",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Confidentialité",
    "privacySafetySettings.privateReadReceipts": "Accusés de lecture privés",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Personne ne voit où vous en êtes. Modifiable par salon.",
    "privacySafetySettings.streamerMode": "Mode streamer",
    "privacySafetySettings.streamerModeHint":
        "Floute noms, photos et infos du compte sur cet appareil",
    "privacySafetySettings.hideFromCapture": "Masquer Zam des captures d'écran",
    "privacySafetySettings.hideFromCaptureHint":
        "Des captures et partages, y compris les vôtres. Pas de toutes les apps macOS.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Masquer le texte des messages dans les notifications",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Montre seulement l’expéditeur et le salon, sur cet appareil",
    "privacySafetySettings.gifPickerMedia": "Médias du sélecteur de GIF",
    "privacySafetySettings.gifPickerMediaHint":
        "« Direct » charge depuis les sites de GIF, qui voient votre IP",
    "privacySafetySettings.gifPickerDirect": "Direct",
    "privacySafetySettings.gifPickerDirectTitle":
        "Charger les GIF favoris directement depuis Tenor, GIPHY et KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Serveur d'accueil",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Charger uniquement la copie enregistrée avec chaque favori",
    "privacySafetySettings.linkPreviewMedia": "Médias des aperçus de liens",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "« Tout » charge aussi d’autres sites, qui voient votre IP",
    "privacySafetySettings.blockedUsers": "Utilisateurs bloqués",
    "privacySafetySettings.hiddenStickerSenders":
        "Expéditeurs d'autocollants masqués",
    "privacySafetySettings.all": "Tous",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Charger aussi les intégrations YouTube, X/Twitter, Bluesky, Instagram, TikTok et GIF directement depuis ces sites",
    "privacySafetySettings.homeserverOnly": "Serveur d'accueil uniquement",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Ne charger que les médias servis par votre propre serveur d'accueil",
    "privacySafetySettings.off": "Désactivé",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Ne jamais charger automatiquement les médias des aperçus",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "En savoir plus sur vous",
    "profileFieldsEditor.cardPreview": "Aperçu de la carte",
    "profileFieldsEditor.banner": "Bannière",
    "profileFieldsEditor.yourBanner": "Votre bannière",
    "profileFieldsEditor.changeBanner": "Changer la bannière",
    "profileFieldsEditor.showWhenIAmInA": "Indiquer quand je suis en appel",
    "profileFieldsEditor.addsInACallToYour":
        "Ajoute « En appel » à votre profil pendant les appels",
    "profileFieldsEditor.pronouns": "Pronoms",
    "profileFieldsEditor.pronounsPlaceholder": "il, elle, iel",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Séparez par des virgules, le préféré en premier.",
    "profileFieldsEditor.status": "Statut",
    "profileFieldsEditor.statusEmoji": "Émoji de statut",
    "profileFieldsEditor.pickAStatusEmoji": "Choisir un émoji de statut",
    "profileFieldsEditor.onHolidayUntilThe23rd": "En vacances jusqu'au 23",
    "profileFieldsEditor.statusText": "Texte du statut",
    "profileFieldsEditor.bio": "Bio",
    "profileFieldsEditor.tellPeopleAboutYourself": "Parlez un peu de vous",
    "profileFieldsEditor.timezone": "Fuseau horaire",
    "profileFieldsEditor.timezoneRegion": "Région du fuseau horaire",
    "profileFieldsEditor.notSet": "Non défini",
    "profileFieldsEditor.timezoneCity": "Ville du fuseau horaire",
    "profileFieldsEditor.chooseACity": "Choisir une ville",
    "profileFieldsEditor.europeLondon": "Europe/Paris",
    "profileFieldsEditor.useMine": "Utiliser le mien",
    "profileFieldsEditor.usernameColour": "Couleur du nom d'utilisateur",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Couleur du nom sur les thèmes sombres",
    "profileFieldsEditor.darkThemes": "thèmes sombres",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Couleur du nom sur les thèmes clairs",
    "profileFieldsEditor.lightThemes": "thèmes clairs",
    "profileFieldsEditor.resetToDefault": "Rétablir par défaut",
    "profileFieldsEditor.chooseAColour": "Choisir une couleur",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Une couleur pour les thèmes sombres et une pour les clairs, pour que votre nom reste lisible dans les deux cas.",
    "profileFieldsEditor.links": "Liens",
    "profileFieldsEditor.label": "Libellé",
    "profileFieldsEditor.linkLabel": "Libellé du lien",
    "profileFieldsEditor.httpsExampleOrg": "https://exemple.org",
    "profileFieldsEditor.linkAddress": "Adresse du lien",
    "profileFieldsEditor.removeLink": "Retirer le lien",
    "profileFieldsEditor.addLink": "Ajouter un lien",
    "profileFieldsEditor.saved": "Enregistré",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Utilisez un nom de fuseau horaire comme Europe/Paris.",
    "profileFieldsEditor.chooseACity2": "Choisissez une ville.",
    "profileFieldsEditor.bannerUploadFailed": "Échec de l'envoi de la bannière",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Impossible d'enregistrer les champs du profil",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Ignorer",
    "profileFooter.switchAccounts": "Changer de compte",
    "profileFooter.unknown": "Inconnu",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Passerelle push",
    "pushDiagnostics.notificationRelay": "Relais des notifications",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Les notifications push passent par cette passerelle. Elle peut voir quels salons et expéditeurs vous notifient, mais jamais le texte de vos messages.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Attention : votre serveur d'accueil envoie les notifications push de cet appareil vers une autre passerelle ({join}). C'est cette passerelle, et non celle ci-dessus, qui voit les métadonnées de vos notifications.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Vérifié : votre serveur d'accueil envoie les notifications à cette passerelle.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Aucune notification push n'est encore enregistrée sur ce compte.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Impossible d'afficher le code de vérification.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "Code QR pour la vérification de l'appareil",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Nouveau message direct",
    "quickActions.createRoomInSpace": "Créer un salon dans l'espace",
    "quickActions.createNewRoom": "Créer un salon",
    "quickActions.createNewSpace": "Créer un espace",
    "quickActions.joinRoomByAddress": "Rejoindre un salon par adresse",
    "quickActions.createARoom": "Créer un salon",
    "quickActions.createASpace": "Créer un espace",
    "quickActions.newDirectMessage": "Nouveau message direct",
    "quickActions.joinARoom": "Rejoindre un salon",
    "quickActions.spaceName": "Nom de l'espace",
    "quickActions.roomName": "Nom du salon",
    "quickActions.mySpace": "Mon espace",
    "quickActions.starterRooms": "Ajouter un salon textuel et un salon vocal",
    "quickActions.starterRoomsHint":
        "Toute personne invitée dans l'espace peut les rejoindre.",
    "quickActions.starterTextName": "général",
    "quickActions.starterVoiceName": "Vocal",
    "quickActions.optional": "(facultatif)",
    "quickActions.additionalCreators": "Créateurs supplémentaires (salon v12)",
    "quickActions.additionalCreatorsHint":
        "Autres utilisateurs qui deviendront créateurs du nouveau salon avec vous. En version 12, le pouvoir de créateur ne peut pas être retiré.",
    "quickActions.whatSThisSpaceAbout": "De quoi parle cet espace ?",
    "quickActions.whatSThisRoomAbout": "De quoi parle ce salon ?",
    "quickActions.opensStraightIntoACallMessages":
        "S'ouvre directement sur un appel. Les messages fonctionnent toujours.",
    "quickActions.enableEncryption": "Activer le chiffrement",
    "quickActions.canTBeTurnedOffLater":
        "Ne pourra pas être désactivé ensuite.",
    "quickActions.findSomeoneToMessage": "Trouver quelqu'un à qui écrire…",
    "quickActions.encryptThisDm": "Chiffrer ce message direct",
    "quickActions.openTheDm": "Ouvrir le message direct",
    "quickActions.roomAddressOrId": "Adresse ou identifiant du salon",
    "quickActions.roomServerCom": "#salon:serveur.fr",
    "quickActions.requestSentYouLlBeAble":
        "Demande envoyée - vous pourrez rejoindre dès que quelqu'un vous acceptera.",
    "quickActions.youCanTJoinThisRoom":
        "Vous ne pouvez pas rejoindre ce salon directement, mais vous pouvez demander à le rejoindre.",
    "quickActions.requestToJoin": "Demander à rejoindre",
    "quickActions.create": "Créer",
    "quickActions.somethingWentWrong": "Une erreur s'est produite",
    "quickActions.enterARoomAddressRoomServer":
        "Saisissez une adresse de salon (#salon:serveur.fr) ou un identifiant (!id:serveur.fr)",
    "quickActions.couldNotSendTheJoinRequest":
        "Impossible d'envoyer la demande d'accès",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Recherche de l'adresse…",
    "joins.notFound": "Aucun salon trouvé à cette adresse",
    "joins.space": "Espace",
    "joins.memberCount":
        "{count, plural, one {{formatted} membre} other {{formatted} membres}}",
    "joins.alreadyJoined": "Vous êtes déjà dans ce salon",
    "joins.open": "Ouvrir",
    "joins.hintSlow":
        "{name} compte {count} membres et votre serveur n'y est pas encore. Rejoindre peut prendre plusieurs minutes.",
    "joins.hintMaybe":
        "Salon volumineux. Si votre serveur n'y est pas encore, rejoindre peut prendre plusieurs minutes.",
    "joins.phaseJoining": "Connexion…",
    "joins.phaseLoading": "Chargement du salon…",
    "joins.closeHint":
        "Vous pouvez fermer cette fenêtre. L'adhésion se poursuit et apparaît dans votre liste de salons.",
    "joins.continueInBackground": "Continuer en arrière-plan",
    "joins.tryAgain": "Réessayer",
    "joins.joined": "Vous avez rejoint {name}",
    "joins.timedOut":
        "Votre serveur a interrompu l'adhésion après {elapsed}. Les grands salons peuvent prendre plus de temps que ne l'autorise votre serveur. Réessayez.",
    "joins.timedOutShort": "Interrompu par votre serveur après {elapsed}",
    "joins.failed": "Impossible de rejoindre ce salon",
    "joins.section": "Adhésions",
    "joins.dismiss": "Ignorer",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Réactions",
    "reactionsViewer.count":
        "{count, plural, one {# réaction} other {# réactions}}",
    "reactionsViewer.empty": "Aucune réaction sur ce message.",
    "reactionsViewer.removeYours": "Retirer votre réaction",
    "reactionsViewer.sending": "envoi…",
    "reactionsViewer.couldNotRemove": "Impossible de retirer votre réaction.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "+{overflow} autres",
    "reactorPopover.reactedWith": "A réagi avec {label}",
    "reactorPopover.userList": "Liste des utilisateurs",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Modifier la pièce jointe",
    "renameAttachmentDialog.filename": "Nom du fichier",
    "renameAttachmentDialog.playAsGif": "Lire comme GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Se lit en boucle et sans son, comme un GIF.",
    "renameAttachmentDialog.markSpoiler": "Marquer comme spoiler",
    "renameAttachmentDialog.markSpoilerHint":
        "Masque l’image sous un cache jusqu’à ce qu’on clique dessus.",
    "renameThreadDialog.nameThread": "Nommer le fil",
    "renameThreadDialog.renameThread": "Renommer le fil",
    "renameThreadDialog.threadName": "Nom du fil",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Tous les membres du salon voient ce nom dans Zam. Les autres applis Matrix ne l'affichent pas.",
    "renameThreadDialog.removeName": "Supprimer le nom",
    "renameThreadDialog.couldNotSaveTheName": "Impossible d'enregistrer le nom",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Explorer les salons",
    "roomDirectory.onYourHomeserver": "sur votre serveur d'accueil",
    "roomDirectory.publicRooms": "Salons publics {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} salons",
    "roomDirectory.searchRooms": "Rechercher des salons…",
    "roomDirectory.serverOptional": "Serveur (facultatif)",
    "roomDirectory.search": "Rechercher",
    "roomDirectory.changeServer": "Changer de serveur",
    "roomDirectory.joined": "Rejoint",
    "roomDirectory.noRoomsFound": "Aucun salon trouvé.",
    "roomDirectory.space": "Espace",
    "roomDirectory.open": "Ouvrir",
    "roomDirectory.knockOnly": "Sur demande uniquement",
    "roomDirectory.requestToJoin": "Demander à rejoindre",
    "roomDirectory.requested": "Demandé",
    "roomDirectory.somethingWentWrong": "Une erreur s'est produite",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Plus d'options du salon",
    "roomHeaderOverflowMenu.unread": "non lu",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} mention non lue} other {{badge} mentions non lues}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} message épinglé} other {{badge} messages épinglés}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} notification non lue} other {{badge} notifications non lues}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} élément} other {{badge} éléments}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} membre} other {{badge} membres}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Réorganisation terminée",
    "roomList.reorderRooms": "Réorganiser les salons",
    "roomList.spaceSettings": "Paramètres de l'espace",
    "roomList.sortDmsBy": "Trier les MP par",
    "roomList.dmSortRecent": "Dernier message",
    "roomList.dmSortUnread": "Non lus d'abord",
    "roomList.dmSortOnline": "En ligne d'abord",
    "roomList.dmSortName": "Nom (A–Z)",
    "roomList.sortRoomsBy": "Trier les salons par",
    "roomList.sortRooms": "Trier les salons",
    "roomList.sortDms": "Trier les messages privés",
    "roomList.roomSortManual": "Ordre par défaut",
    "roomList.roomSortRecent": "Dernier message",
    "roomList.roomSortUnread": "Non lus d'abord",
    "roomList.roomSortMentions": "Mentions d'abord",
    "roomList.roomSortName": "Nom (A–Z)",
    "roomList.roomSortCreatedOldest": "Date de création (plus anciens d'abord)",
    "roomList.roomSortCreatedNewest": "Date de création (plus récents d'abord)",
    "roomList.searchMessages": "Rechercher des messages",
    "roomList.pendingInvites": "Invitations en attente",
    "roomList.wantsToMessageYou": "Souhaite vous écrire",
    "roomList.showAllInvites": "Afficher les {count} invitations",
    "roomList.inVoice": "{name} - en vocal",
    "roomList.orderValue": "Valeur d'ordre",
    "roomList.roomSettings": "Paramètres du salon",
    "roomList.favourites": "Favoris",
    "roomList.channels": "Salons",
    "roomList.rooms": "Salons",
    "roomList.lowPriority": "Priorité basse",
    "roomList.browseRooms": "Parcourir les salons",
    "roomList.members": "{numMembers} membres",
    "roomList.requested": "Demandé",
    "roomList.cancelRequest": "Annuler la demande",
    "roomList.youCanTJoinThisRoom":
        "Vous ne pouvez pas rejoindre ce salon directement - demander à le rejoindre ?",
    "roomList.notNow": "Pas maintenant",
    "roomList.requestToJoin": "Demander à rejoindre",
    "roomList.muted": "Silencieux",
    "roomList.directMessages": "Messages directs",
    "roomList.previewYou": "Vous : {text}",
    "roomList.search": "Rechercher des salons",
    "roomList.oldRooms": "Anciens salons",
    "roomList.filterPlaceholder": "Trouver un salon",
    "roomList.filterNoMatches": "Aucun salon ne correspond",
    "roomList.filterClear": "Effacer",
    "roomList.previewSender": "{name} : {text}",
    "roomList.conversations": "Conversations",
    "roomList.noRoomsYet": "Aucun salon pour l'instant",
    "roomList.emptyCategory": "Aucun salon",
    "roomList.copyRoomLink": "Copier le lien du salon",
    "roomList.markAsRead": "Marquer comme lu",
    "roomList.markAsUnread": "Marquer comme non lu",
    "roomList.addToSpace": "Ajouter à un espace",
    "roomList.clickAgainToLeave": "Cliquez à nouveau pour quitter",
    "roomList.leaveRoom": "Quitter le salon",
    "roomList.couldNotSendTheJoinRequest":
        "Impossible d'envoyer la demande d'accès",
    "roomList.orderMustBeBetween0And":
        "L'ordre doit être compris entre 0 et 1 - {value} utilisé à la place.",
    "roomList.failedToSetOrder": "Impossible de définir l'ordre",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Aller au message",
    "roomMediaPanel.media": "Médias",
    "roomMediaPanel.closeMediaPanel": "Fermer le panneau des médias",
    "roomMediaPanel.hideWidgetInvites": "Masquer les invitations de widgets",
    "roomMediaPanel.showWidgetInvites": "Afficher les invitations de widgets",
    "roomMediaPanel.media2": "Médias ({length}{value})",
    "roomMediaPanel.files": "Fichiers ({length}{value})",
    "roomMediaPanel.tryAgain": "Réessayer",
    "roomMediaPanel.play": "{name} - lire",
    "roomMediaPanel.video": "Vidéo",
    "roomMediaPanel.audio": "Audio",
    "roomMediaPanel.file": "Fichier",
    "roomMediaPanel.decryptingMedia": "Déchiffrement du média",
    "roomMediaPanel.decryptingMedia2": "Déchiffrement du média...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "Le média n'a pas pu être chargé",
    "roomMediaPanel.couldNotLoadThisMedia": "Impossible de charger ce média.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "Aucun média dans les quelques centaines de derniers messages.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "Aucun fichier dans les quelques centaines de derniers messages.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "Aucune image ni vidéo dans ce salon pour l'instant.",
    "roomMediaPanel.noFilesInThisRoomYet":
        "Aucun fichier dans ce salon pour l'instant.",
    "roomMediaPanel.couldNotLoadMedia": "Impossible de charger les médias.",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "Impossible de charger plus de médias.",
    "roomMediaPanel.failedToDownloadAttachment":
        "Impossible de télécharger la pièce jointe",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Fermer les paramètres",
    "roomSettings.settings": "{name} - Paramètres",
    "roomSettings.roomAvatar": "Avatar du salon",
    "roomSettings.roomName": "Nom du salon",
    "roomSettings.saved": "Enregistré !",
    "roomSettings.saveChanges": "Enregistrer les modifications",
    "roomSettings.advanced": "Avancé",
    "roomSettings.spaceId": "Identifiant de l'espace",
    "roomSettings.publicAddress": "Adresse publique",
    "roomSettings.roomId": "Identifiant du salon",
    "roomSettings.copied": "Copié !",
    "roomSettings.roomVersionV": "Version du salon : v{getVersion}",
    "roomSettings.upgradeRoom": "Mettre à niveau le salon…",
    "roomSettings.thisCreatesANewRoomOn":
        "Cela crée un nouveau salon en v{recommendedVersion} et marque celui-ci comme remplacé. Les membres seront redirigés vers le nouveau salon.",
    "roomSettings.upgrading": "Mise à niveau…",
    "roomSettings.upgradeRoom2": "Mettre à niveau le salon",
    "roomSettings.additionalCreators": "Créateurs supplémentaires (salon v12)",
    "roomSettings.additionalCreatorsHint":
        "Autres utilisateurs qui deviendront créateurs du salon mis à niveau avec vous. En version 12, le pouvoir de créateur ne peut pas être retiré.",
    "roomSettings.whoCanJoin": "Qui peut rejoindre ?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Membres de l'espace - toute personne dans {parentSpaceNames} peut rejoindre",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Membres de l'espace - toute personne dans l'espace parent peut rejoindre",
    "roomSettings.joinRuleInvite":
        "Sur invitation - les membres doivent être invités",
    "roomSettings.joinRuleKnock":
        "Sur demande - les utilisateurs peuvent demander à rejoindre",
    "roomSettings.joinRulePublic": "Public - tout le monde peut rejoindre",
    "roomSettings.messageHistory": "Historique des messages",
    "roomSettings.historyWorldReadable": "Tout le monde (invités compris)",
    "roomSettings.historyShared": "Toute personne, une fois qu'elle a rejoint",
    "roomSettings.historyInvited": "Les membres, depuis leur invitation",
    "roomSettings.historyJoined": "Les membres, depuis leur arrivée",
    "roomSettings.guestAccess": "Accès invité",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Autoriser les invités à rejoindre sans compte",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Les invités sont des comptes anonymes que le serveur d'accueil crée à la demande. Beaucoup de serveurs désactivent entièrement l'inscription des invités, auquel cas ce réglage n'a aucun effet.",
    "roomSettings.discoverability": "Visibilité",
    "roomSettings.addresses": "Adresses",
    "roomSettings.loadingAddresses": "Chargement des adresses…",
    "roomSettings.noAddressesYet": "Aucune adresse pour l'instant.",
    "roomSettings.main": "Principale",
    "roomSettings.remove": "Retirer {alias}",
    "roomSettings.mainAddress": "Adresse principale",
    "roomSettings.joinPublic": "Public",
    "roomSettings.joinInvite": "Sur invitation",
    "roomSettings.joinKnock": "Sur demande",
    "roomSettings.joinSpace": "Membres de l’espace",
    "roomSettings.noMainAddress": "Aucune adresse principale",
    "roomSettings.set": "Définir",
    "roomSettings.myRoom": "mon-salon",
    "roomSettings.serverAccessControl": "Contrôle d'accès des serveurs",
    "roomSettings.policyServer": "Serveur de politiques",
    "roomSettings.policyServerNone": "Aucun",
    "roomSettings.policyServerHint":
        "Les serveurs d'accueil demandent à ce serveur d'approuver chaque message de ce salon. Ses règles sont définies par son exploitant.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Choisissez quels serveurs d'accueil peuvent participer à ce salon. Jokers :",
    "roomSettings.matchesAnyCharacters":
        "correspond à n'importe quels caractères,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "correspond à un seul. Les serveurs refusés sont retirés de la fédération pour ce salon.",
    "roomSettings.noServerAclIsSetAll":
        "Aucune ACL de serveurs n'est définie. Tous les serveurs peuvent participer.",
    "roomSettings.allowedServersOnePerLine":
        "Serveurs autorisés (un par ligne)",
    "roomSettings.deniedServersOnePerLine": "Serveurs refusés (un par ligne)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Autoriser les serveurs identifiés par une adresse IP brute",
    "roomSettings.saveServerAcl": "Enregistrer l'ACL des serveurs",
    "roomSettings.youDoNotHavePermissionTo":
        "Vous n'avez pas l'autorisation de modifier l'ACL des serveurs de ce salon.",
    "roomSettings.appliesToTheSpaceAndAll":
        "S'applique à l'espace et à tous ses salons.",
    "roomSettings.notificationLevel": "Niveau de notification",
    "roomSettings.encryption": "Chiffrement",
    "roomSettings.encrypted": "Chiffré",
    "roomSettings.notEncrypted": "Non chiffré",
    "roomSettings.messagesInThisRoomAreEnd":
        "Les messages de ce salon sont chiffrés de bout en bout. Cela ne peut pas être désactivé.",
    "roomSettings.roomKey": "Clé du salon",
    "roomSettings.resetRoomKey": "Réinitialiser la clé du salon",
    "roomSettings.resetRoomKeyHint":
        "Si on ne peut pas lire vos messages ici, votre prochain message utilisera une nouvelle clé, partagée à nouveau avec toutes les sessions du salon.",
    "roomSettings.couldNotResetRoomKey":
        "Impossible de réinitialiser la clé du salon",
    "roomSettings.enableEncryption": "Activer le chiffrement",
    "roomSettings.typeToConfirm":
        "Tapez {ENABLE_ENCRYPTION_CONFIRM_PHRASE} pour confirmer",
    "roomSettings.enabling": "Activation…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Niveau de pouvoir requis pour chaque action (0–100).",
    "roomSettings.nameAnyThread": "Nommer n'importe quel fil",
    "roomSettings.joinCallsVoiceVideo": "Rejoindre les appels (voix/vidéo)",
    "roomSettings.perm.groupMessages": "Messages",
    "roomSettings.perm.groupCalls": "Appels et localisation",
    "roomSettings.perm.groupRoom": "Paramètres du salon",
    "roomSettings.perm.groupModeration": "Membres et modération",
    "roomSettings.perm.groupDefaults": "Valeurs par défaut globales",
    "roomSettings.perm.groupCustom": "Types d'événements personnalisés",
    "roomSettings.perm.sendMessages": "Envoyer des messages",
    "roomSettings.perm.sendStickers": "Envoyer des autocollants",
    "roomSettings.perm.react": "Ajouter des réactions",
    "roomSettings.perm.redactOwn":
        "Supprimer ses propres messages et réactions",
    "roomSettings.perm.createPolls": "Créer des sondages",
    "roomSettings.perm.votePolls": "Voter aux sondages",
    "roomSettings.perm.endPolls": "Clôturer des sondages",
    "roomSettings.perm.nameThreads": "Nommer ses propres fils",
    "roomSettings.perm.offerFiles":
        "Proposer des transferts de fichiers directs",
    "roomSettings.perm.ringCalls":
        "Faire sonner les membres au lancement d'un appel",
    "roomSettings.perm.disconnectFromCall":
        "Déconnecter d'autres personnes des appels",
    "roomSettings.perm.liveLocation": "Partager sa position en direct",
    "roomSettings.perm.roomName": "Modifier le nom",
    "roomSettings.perm.roomTopic": "Modifier le sujet",
    "roomSettings.perm.roomAvatar": "Modifier l'avatar",
    "roomSettings.perm.roomAddresses": "Modifier les adresses",
    "roomSettings.perm.joinRules": "Modifier qui peut rejoindre",
    "roomSettings.perm.historyVisibility":
        "Modifier la visibilité de l'historique",
    "roomSettings.perm.guestAccess": "Modifier l'accès invité",
    "roomSettings.perm.encryption": "Activer le chiffrement",
    "roomSettings.perm.powerLevels": "Modifier les autorisations et les rôles",
    "roomSettings.perm.serverAcl": "Modifier la liste d'accès des serveurs",
    "roomSettings.perm.pins": "Épingler des messages",
    "roomSettings.perm.spaceChildren": "Gérer les salons de cet espace",
    "roomSettings.perm.roleTags": "Modifier les étiquettes de rôle",
    "roomSettings.perm.widgets": "Gérer les widgets",
    "roomSettings.perm.emotes": "Gérer les émoticônes et autocollants",
    "roomSettings.perm.soundboard": "Gérer la soundboard",
    "roomSettings.perm.upgrade": "Mettre à niveau le salon",
    "roomSettings.perm.invite": "Inviter des membres",
    "roomSettings.perm.kick": "Expulser des membres",
    "roomSettings.perm.ban": "Bannir des membres",
    "roomSettings.perm.redactOthers": "Supprimer les messages des autres",
    "roomSettings.perm.usersDefault": "Niveau par défaut des membres",
    "roomSettings.perm.eventsDefault": "Autres événements",
    "roomSettings.perm.eventsDefaultHint":
        "Tout type d'événement hors état qui n'a pas de niveau propre ci-dessus.",
    "roomSettings.perm.stateDefault": "Autres modifications des paramètres",
    "roomSettings.perm.stateDefaultHint":
        "Tout type d'événement d'état qui n'a pas de niveau propre ci-dessus.",
    "roomSettings.perm.inherited": "par défaut",
    "roomSettings.perm.mixed": "mixte",
    "roomSettings.perm.mixedValue": "Mixte",
    "roomSettings.perm.customLevel": "Niveau personnalisé",
    "roomSettings.perm.mixedHint":
        "Ces types d'événements ont des niveaux différents. Modifier ceci les définit tous.",
    "roomSettings.perm.useDefault": "Utiliser la valeur par défaut",
    "roomSettings.perm.encryptedLocked":
        "Chiffré ici, donc cela suit Envoyer des messages.",
    "roomSettings.perm.encryptedNote":
        "Ce salon est chiffré. Le serveur ne voit la plupart des messages que sous forme d'événements chiffrés, donc les autocollants, sondages, noms de fils et propositions de fichiers suivent Envoyer des messages. Les réactions et suppressions ne sont pas chiffrées et gardent leurs propres niveaux.",
    "roomSettings.perm.customHint":
        "Définissez un niveau pour tout autre type d'événement, par exemple un envoyé par un bot ou un autre client.",
    "roomSettings.perm.customTypePlaceholder":
        "Type d'événement, par ex. com.example.event",
    "roomSettings.perm.addCustom": "Ajouter",
    "roomSettings.perm.removeCustom": "Supprimer",
    "roomSettings.perm.customTypeEmpty": "Saisissez un type d'événement",
    "roomSettings.perm.customTypeInvalid":
        "Les types d'événements ne peuvent pas contenir d'espaces",
    "roomSettings.perm.customTypeTooLong": "Ce type d'événement est trop long",
    "roomSettings.perm.customTypeExists":
        "Ce type d'événement a déjà un niveau",
    "roomSettings.invite": "Inviter",
    "roomSettings.searchMembers": "Rechercher des membres…",
    "roomSettings.banned": "Bannis ({length})",
    "roomSettings.pendingJoinRequests":
        "Demandes d'accès en attente ({length})",
    "roomSettings.deny": "Refuser",
    "roomSettings.approve": "Approuver",
    "roomSettings.unban": "Débannir",
    "roomSettings.noBannedMembers": "Aucun membre banni",
    "roomSettings.you": " (vous)",
    "roomSettings.setRole": "Définir le rôle…",
    "roomSettings.admin100": "Administrateur (100)",
    "roomSettings.moderator50": "Modérateur (50)",
    "roomSettings.member0": "Membre (0)",
    "roomSettings.roleTags": "Étiquettes de rôle",
    "roomSettings.roleTagsHint":
        "Nom, couleur et icône affichés pour chaque niveau de pouvoir (MSC3949). Les niveaux sans étiquette utilisent le plus proche inférieur.",
    "roomSettings.roleTagLevel": "Niveau de pouvoir",
    "roomSettings.roleTagName": "Nom",
    "roomSettings.roleTagColor": "Couleur",
    "roomSettings.roleTagIcon": "Icône (emoji)",
    "roomSettings.roleTagPickEmoji": "Choisir un emoji",
    "roomSettings.roleTagUploadIcon": "Importer une image",
    "roomSettings.roleTagRemoveIcon": "Supprimer l'icône",
    "roomSettings.addRoleTag": "Ajouter une étiquette",
    "roomSettings.removeRoleTag": "Supprimer l'étiquette",
    "roomSettings.saveRoleTags": "Enregistrer les étiquettes",
    "roomSettings.roleTagsSaved": "Étiquettes de rôle enregistrées",
    "roomSettings.roleTagsSaveFailed":
        "Impossible d'enregistrer les étiquettes de rôle : {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Deux étiquettes utilisent le niveau de pouvoir {level}",
    "roomSettings.roleTagNameRequired": "Chaque étiquette a besoin d'un nom",
    "roomSettings.roleTagLevelInvalid":
        "Le niveau de pouvoir doit être un nombre entier",
    "roomSettings.roleTagClearColor": "Effacer la couleur",
    "roomSettings.customLevel": "Personnalisé ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "Ce salon n'a pas encore d'étiquettes ; les étiquettes par défaut sont affichées.",
    "roomSettings.muted1": "Muet (-1)",
    "roomSettings.kick": "Expulser",
    "roomSettings.ban": "Bannir",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Masquer les messages de cet utilisateur partout (stocké sur votre compte)",
    "roomSettings.setThe": "Définissez le champ",
    "roomSettings.fieldOnEachChildRoomTo":
        "de chaque salon enfant pour contrôler l'ordre de tri (lexicographique). Laissez vide pour trier par date de création.",
    "roomSettings.suggested": "Suggéré",
    "roomSettings.removeSuggestedHint": "Retirer la suggestion",
    "roomSettings.markAsSuggested": "Marquer comme suggéré",
    "roomSettings.unsuggest": "Ne plus suggérer",
    "roomSettings.suggest": "Suggérer",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "Retirer de l'espace",
    "roomSettings.noChildRooms": "Aucun salon enfant",
    "roomSettings.useYourGlobalNotificationSettings":
        "Utiliser vos paramètres de notification globaux.",
    "notificationLevel.all": "Tous",
    "notificationLevel.mentions": "Mentions",
    "notificationLevel.mute": "Muet",
    "roomSettings.allMessages": "Tous les messages",
    "roomSettings.notifyForEveryMessage": "Notifier pour chaque message.",
    "roomSettings.mentionsOnly": "Mentions uniquement",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Notifier uniquement pour les @mentions et mots-clés.",
    "roomSettings.neverNotify": "Ne jamais notifier.",
    "roomSettings.failedToUpdateNotifications":
        "Impossible de mettre à jour les notifications.",
    "roomSettings.failedToEnableEncryption":
        "Impossible d'activer le chiffrement",
    "roomSettings.failedToSave": "Échec de l'enregistrement",
    "roomSettings.uploadFailed": "Échec de l'envoi",
    "roomSettings.failedToUpgradeRoom":
        "Impossible de mettre à niveau le salon",
    "roomSettings.failedToSaveServerAcl":
        "Impossible d'enregistrer l'ACL des serveurs",
    "roomSettings.couldNotChangeVisibility":
        "Impossible de modifier la visibilité",
    "roomSettings.couldNotLoadThisRoomS":
        "Impossible de charger les adresses de ce salon",
    "roomSettings.couldNotAddThatAddress": "Impossible d'ajouter cette adresse",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Cette adresse est publiée comme adresse du salon et vous n'avez pas l'autorisation de la dépublier, elle ne peut donc pas être retirée. Demandez à un administrateur du salon.",
    "roomSettings.couldNotRemoveThatAddress":
        "Impossible de retirer cette adresse",
    "roomSettings.couldNotSetTheMainAddress":
        "Impossible de définir l'adresse principale",
    "roomSettings.failed": "Échec",
    "roomSettings.muted": "Muet",
    "roomSettings.admin": "Administrateur",
    "roomSettings.moderator": "Modérateur",
    "roomSettings.member": "Membre",
    "roomSettings.creatorLabel": "Créateur",
    "roomSettings.failedToUpdateSuggestion":
        "Impossible de mettre à jour la suggestion",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Référencer ce salon dans l'annuaire du serveur",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Référencer cet espace dans l'annuaire du serveur",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Référence le salon par son identifiant. Pour être trouvé par son nom, il faut aussi une adresse publiée - ajoutez-en une ci-dessous.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Référence l'espace par son identifiant. Pour être trouvé par son nom, il faut aussi une adresse publiée - ajoutez-en une ci-dessous.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Une adresse publiée permet de trouver et rejoindre ce salon par son nom plutôt que par son identifiant.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Une adresse publiée permet de trouver et rejoindre cet espace par son nom plutôt que par son identifiant.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Choisissez comment ce salon vous notifie.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Choisissez comment cet espace vous notifie.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare":
        "Choisissez ce que vous voulez partager",
    "screenSharePicker.noPreview": "Aucun aperçu",
    "screenSharePicker.screens": "Écrans",
    "screenSharePicker.windows": "Fenêtres",
    "screenSharePicker.quality": "Qualité : {quality}",
    "screenSharePicker.audio": "Audio",
    "screenSharePicker.audioAuto":
        "L'appli de la fenêtre, ou tout le son pour un écran",
    "screenSharePicker.audioSystemExceptZam": "Tout le son sauf Zam",
    "screenSharePicker.audioSystem": "Tout le son du système",
    "screenSharePicker.audioApps": "Applications",
    "screenSharePicker.audioNone": "Pas de son",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Résolution",
    "screenShareQualityChips.frameRate": "Fréquence d'images",
    "screenShareQualityChips.fps": "{f} i/s",
    "screenShareQualityChips.videoCodec": "Codec vidéo",
    "screenShareQualityChips.hw": "GPU",
    "screenShareQualityChips.codecHardware": "Encodé par votre carte graphique",
    "screenShareQualityChips.codecSoftware": "Encodé par votre processeur",
    "screenShareQualityChips.codecHint":
        "Pour votre caméra et votre partage d'écran. Seuls les codecs que tout le monde dans l'appel peut lire sont proposés.",
    "screenShareQualityChips.codecBackupHint":
        "Quelqu'un dans l'appel ne peut pas lire le {codec} et reçoit une copie en H.264, qui demande plus de débit montant.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Quelqu'un dans cet appel chiffré ne peut pas lire le {picked}, vous envoyez donc du {current} jusqu'à son départ.",
    "screenShareQualityChips.bitrate": "Débit",
    "screenShareQualityChips.kbps": "{n} kbit/s",
    "screenShareQualityChips.mbps": "{n} Mbit/s",
    "screenShareQualityChips.nativeCapture": "Assistant de capture Windows",
    "screenShareQualityChips.nativeCaptureHint":
        "Capture et encode le partage dans un processus séparé, pour qu'un jeu exigeant ne le fasse pas saccader. S'applique au prochain partage.",
    "screenShareQualityChips.obsCapture": "Capture de jeu OBS",
    "screenShareQualityChips.obsCaptureBusy":
        "Téléchargement des fichiers de capture de jeu OBS...",
    "screenShareQualityChips.obsCaptureSource":
        "Utilise les fichiers de capture de jeu d'OBS Studio 33.0.3 (GPL-2.0-or-later), téléchargés depuis la version GitHub d'OBS.",
    "screenShareQualityChips.obsCaptureLicense": "Licence",
    "screenShareQualityChips.obsCaptureSourceCode": "Code source",
    "screenShareQualityChips.obsCaptureSourceArchive": "Archive du code source",
    "screenShareQualityChips.borderlessCapture":
        "Capture de fenêtre sans bordure",
    "screenShareQualityChips.borderlessCaptureHint":
        "Masque la bordure jaune autour des fenêtres partagées sous Windows 10. Utilise plus de processeur et ajoute un léger délai.",
    "screenShareQualityChips.obsCaptureHelp":
        "Utilise les fichiers de capture de jeu d'OBS Studio. L'anti-triche devrait le traiter comme la capture de jeu d'OBS, mais Zam ne peut pas garantir qu'il ne sera pas bloqué ou signalé. Utilisation à vos risques et périls.",
    "screenShareQualityChips.obsCaptureFailed":
        "Impossible de configurer la capture de jeu OBS. Vérifiez votre connexion et réessayez.",
    "screenShareQualityChips.shareSystemAudio": "Partager le son du système",
    "screenShareQualityChips.appliesToNextShare":
        "S'applique au prochain partage",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Partager le son du système (s'applique au prochain partage)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality":
        "Qualité du partage d'écran",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Affichage de la dernière lecture chargée - elle peut être obsolète.",
    "securitySettings.securityEncryption": "Sécurité et chiffrement",
    "securitySettings.setUpRecoverySoYourCross":
        "Configurez la récupération pour que votre identité de signature croisée et l'historique de vos messages chiffrés survivent à une déconnexion sur tous vos appareils.",
    "securitySettings.verification": "Vérification",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "État du chiffrement inconnu dans cette session.",
    "securitySettings.endToEndEncryption": "Chiffrement de bout en bout",
    "securitySettings.crossSigning": "Signature croisée",
    "securitySettings.recoverySecureBackup":
        "Récupération (sauvegarde sécurisée)",
    "securitySettings.keysInSecretStorage": "Clés dans le stockage sécurisé",
    "securitySettings.passphraseUnlock": "Déverrouillage par phrase secrète",
    "securitySettings.thisSession": "Cette session",
    "securitySettings.backupKeyOnThisSession":
        "Clé de sauvegarde sur cette session",
    "securitySettings.statusUnknown": "Inconnu",
    "securitySettings.statusReady": "Prête",
    "securitySettings.statusSetUp": "Configurée",
    "securitySettings.statusStored": "Enregistrées",
    "securitySettings.statusNotStored": "Non enregistrées",
    "securitySettings.statusAvailable": "Disponible",
    "securitySettings.statusKeyOnly": "Clé uniquement",
    "securitySettings.statusMatches": "Correspond",
    "securitySettings.statusNotLoaded": "Non chargée",
    "securitySettings.recoveryKeyId": "ID de la clé de récupération :",
    "securitySettings.setUpRecovery": "Configurer la récupération",
    "securitySettings.approveOnAccountPageHint":
        "Votre serveur peut vous demander d'approuver cette action sur la page de votre compte.",
    "securitySettings.approveOnAccountPage":
        "Approuver sur la page de votre compte",
    "securitySettings.approveOnAccountPageBody":
        "Votre serveur doit autoriser ce changement. Ouvrez la page de votre compte, approuvez la réinitialisation de votre identité cryptographique, puis revenez continuer.",
    "securitySettings.approveOnAccountPageRetry":
        "Le serveur n'a pas encore reçu l'approbation. Approuvez-la sur la page de votre compte, puis continuez.",
    "securitySettings.openAccountPage": "Ouvrir la page du compte",
    "securitySettings.iVeApprovedIt": "J'ai approuvé",
    "securitySettings.weLlCreateA": "Nous allons créer une",
    "securitySettings.recoveryKey": "clé de récupération",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- un code unique qui déverrouille votre historique chiffré et vérifie les nouvelles sessions. Conservez-le en lieu sûr, par exemple dans un gestionnaire de mots de passe ; il n'est affiché qu'une fois et nous ne pouvons pas le récupérer pour vous.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Confirmez le mot de passe de votre compte pour créer vos clés de chiffrement.",
    "securitySettings.accountPassword": "Mot de passe du compte",
    "securitySettings.alsoLetMeUnlockWithA":
        "Me permettre aussi de déverrouiller avec une phrase secrète de mon choix (facultatif - votre clé de récupération fonctionne toujours et reste affichée).",
    "securitySettings.recoveryPassphrase": "Phrase secrète de récupération",
    "securitySettings.atLeastCharactersWeCanT":
        "Au moins {MIN_PASSPHRASE_LENGTH} caractères. Nous ne pouvons pas la réinitialiser pour vous.",
    "securitySettings.settingUp": "Configuration…",
    "securitySettings.continue": "Continuer",
    "securitySettings.saveYourRecoveryKey":
        "Enregistrez votre clé de récupération",
    "securitySettings.thisIsShown": "Elle est affichée",
    "securitySettings.onlyOnce": "une seule fois",
    "securitySettings.storeItNowWithoutItYou":
        ". Conservez-la maintenant - sans elle, vous ne pourrez pas récupérer votre historique chiffré si vous perdez l'accès à vos sessions.",
    "securitySettings.copied": "Copié",
    "securitySettings.copyKey": "Copier la clé",
    "securitySettings.youCanAlsoUnlockWithThe":
        "Vous pouvez aussi déverrouiller avec la phrase secrète choisie. Gardez quand même la clé - c'est le seul moyen d'accès si vous oubliez la phrase secrète.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "J'ai conservé ma clé de récupération en lieu sûr.",
    "securitySettings.done": "Terminé",
    "securitySettings.keysNotOnServer":
        "Vos clés de signature croisée ne sont jamais arrivées sur le serveur",
    "securitySettings.keysNotOnServerHint":
        "Cette session les a créées lors de la configuration de la récupération, mais l'envoi n'a pas abouti : vos sessions ne peuvent donc pas se vérifier entre elles. Envoyez-les maintenant pour corriger cela.",
    "securitySettings.uploadKeys": "Envoyer les clés",
    "securitySettings.couldNotUploadKeys": "Impossible d'envoyer vos clés",
    "securitySettings.recoveryIsSetUp": "La récupération est configurée",
    "securitySettings.yourCrossSigningKeysAndA":
        "Vos clés de signature croisée et une sauvegarde des clés sont stockées en sécurité sur le serveur, protégées par votre clé de récupération.",
    "securitySettings.recoveryIsNotSetUp":
        "La récupération n'est pas configurée",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "Ce compte n'a ni clé de récupération ni sauvegarde des clés tant que vous n'avez pas terminé l'étape ci-dessous.",
    "securitySettings.turnOn": "Activer",
    "securitySettings.resetRecovery": "Réinitialiser la récupération",
    "securitySettings.lostYourRecoveryKey":
        "Vous avez perdu votre clé de récupération ?",
    "securitySettings.resettingCreatesA": "La réinitialisation crée une",
    "securitySettings.new": "nouvelle",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "clé de récupération et remplace votre sauvegarde actuelle. Votre ancienne clé cesse de fonctionner et les autres sessions devront peut-être être revérifiées. Ne le faites que si vous avez perdu votre clé actuelle.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Votre ancienne clé de récupération et votre sauvegarde ont été réinitialisées, mais la nouvelle récupération n'a pas été créée. Terminez la configuration maintenant - vos messages ne pourront pas être récupérés sur une nouvelle session tant que ce ne sera pas fait.",
    "securitySettings.working": "En cours…",
    "securitySettings.finishSettingUpRecovery":
        "Terminer la configuration de la récupération",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Confirmez le mot de passe de votre compte pour réinitialiser la récupération.",
    "securitySettings.resetting": "Réinitialisation…",
    "securitySettings.resetCreateNewKey":
        "Réinitialiser et créer une nouvelle clé",
    "securitySettings.messageHistoryBackup":
        "Sauvegarde de l'historique des messages",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Vérifier cette session et restaurer l'historique",
    "securitySettings.recoveryKey2": "Clé de récupération",
    "securitySettings.passphrase": "Phrase secrète",
    "securitySettings.enterYour": "Saisissez votre",
    "securitySettings.recoveryPassphrase2": "phrase secrète de récupération",
    "securitySettings.toVerifyThisSessionAndRestore":
        "pour vérifier cette session et restaurer l'historique de vos messages chiffrés.",
    "securitySettings.offlineMessages": "Messages hors ligne",
    "securitySettings.offlineMessagesOn": "Activé",
    "securitySettings.offlineMessagesOff": "Désactivé",
    "securitySettings.offlineMessagesHelp":
        "Garde une session de remplacement sur votre serveur, pour qu'une nouvelle connexion puisse lire les messages envoyés pendant que toutes vos sessions étaient hors ligne.",
    "securitySettings.turnOnOfflineMessages": "Activer les messages hors ligne",
    "securitySettings.enterYourToTurnOnOffline": "Saisissez votre",
    "securitySettings.toTurnOnOfflineMessages":
        "pour activer les messages hors ligne.",
    "securitySettings.offlineMessagesTurnedOn":
        "Les messages hors ligne sont activés.",
    "securitySettings.offlineMessagesFailed":
        "Impossible d'activer les messages hors ligne. Réessayez plus tard.",
    "securitySettings.thisSessionIsNowVerified":
        "Cette session est maintenant vérifiée",
    "securitySettings.encryptedHistoryRestored": "Historique chiffré restauré",
    "securitySettings.couldNotSetUpRecovery":
        "Impossible de configurer la récupération",
    "securitySettings.couldNotResetRecovery":
        "Impossible de réinitialiser la récupération",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Impossible de terminer la configuration de la récupération",
    "securitySettings.couldNotVerifyThisSession":
        "Impossible de vérifier cette session",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Analyse du serveur…",
    "serverSettings.what": "Ce que",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "annonce. Les éléments marqués « Inconnu » ne sont pas annoncés par le serveur et ne sont détectés qu'à l'usage.",
    "serverSettings.accountMessaging": "Compte et messagerie",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Appels vocaux / vidéo (MatrixRTC)",
    "serverSettings.server": "Serveur",
    "serverSettings.latestSpecVersion": "Dernière version de la spécification",
    "serverSettings.defaultRoomVersion": "Version de salon par défaut",
    "serverSettings.advertisedFeatures": "Fonctionnalités annoncées ({length})",
    "serverSettings.supported": "Pris en charge",
    "serverSettings.notSupported": "Non pris en charge",
    "serverSettings.unknown": "Inconnu",
    "serverSettings.changePassword": "Changer le mot de passe",
    "serverSettings.changeDisplayName": "Changer le nom d'affichage",
    "serverSettings.changeAvatar": "Changer d'avatar",
    "serverSettings.manageEmailsPhoneNumbers":
        "Gérer e-mails / numéros de téléphone",
    "serverSettings.threads": "Fils de discussion",
    "serverSettings.privateReadReceipts": "Accusés de lecture privés",
    "serverSettings.sfuDiscoveryRtcFoci": "Découverte SFU (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Événements différés (nettoyage des appels)",
    "serverSettings.failedToReadServerCapabilities":
        "Impossible de lire les capacités du serveur",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Nom de la session",
    "sessionSettings.current": "Actuelle",
    "sessionSettings.rename": "Renommer",
    "sessionSettings.signOut": "Déconnecter ?",
    "sessionSettings.signOut2": "Déconnecter",
    "sessionSettings.manageAtProvider": "Gérer",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Confirmez le mot de passe de votre compte pour déconnecter cette session.",
    "sessionSettings.accountPassword": "Mot de passe du compte",
    "sessionSettings.signingOut": "Déconnexion…",
    "sessionSettings.encryption": "Chiffrement",
    "sessionSettings.lastSeen": "Dernière activité : {time}",
    "sessionSettings.active": "Active",
    "sessionSettings.unavailable": "Indisponible",
    "sessionSettings.thisDeviceSKey": "Clé de cet appareil",
    "sessionSettings.loadingDeviceKey": "Chargement de la clé de l'appareil…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "Le chiffrement de bout en bout n'a pas pu démarrer dans cette session. Les salons chiffrés afficheront des espaces réservés.",
    "sessionSettings.encryptNewDirectMessages":
        "Chiffrer les nouveaux messages directs",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "À désactiver si l’app de l’autre ne peut pas déchiffrer",
    "identityChange.own":
        "Vos clés de signature croisée ont changé. Vérifiez à nouveau cette session, ou réinitialisez et signez à nouveau vos appareils, avant de faire confiance aux messages chiffrés.",
    "identityChange.other":
        "L'identité de signature croisée de {user} a changé. Les messages chiffrés qui lui sont destinés sont retenus jusqu'à ce que vous acceptiez la nouvelle identité.",
    "identityChange.accept": "Accepter la nouvelle identité",
    "identityChange.withdraw": "Retirer la vérification",
    "identityChange.dismiss": "Ignorer l'avertissement d'identité",
    "sessionSettings.excludeInsecureDevices":
        "Exclure les appareils sans signature croisée",
    "sessionSettings.excludeInsecureDevicesHelp":
        "Vous ne lirez pas leurs messages, ni eux les vôtres",
    "sessionSettings.onlySendToVerifiedDevices":
        "N'envoyer qu'aux appareils vérifiés",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Les appareils non vérifiés, même les vôtres, ne reçoivent rien",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Appareils actuellement connectés à ce compte.",
    "sessionSettings.refreshing": "Actualisation…",
    "sessionSettings.refresh": "Actualiser",
    "qrLogin.failed": "La connexion par QR a échoué. Veuillez réessayer.",
    "qrLogin.cancelled": "La connexion par QR a été annulée.",
    "qrLogin.cancelledOther": "L'autre appareil a annulé la connexion.",
    "qrLogin.insecure":
        "Le lien avec l'autre appareil n'a pas pu être considéré comme fiable, la connexion a donc été interrompue.",
    "qrLogin.wrongServer":
        "L'autre appareil est connecté sur {server}, qui n'est pas le serveur que vous avez choisi ici.",
    "qrLogin.codeMismatch":
        "Le nombre ne correspondait pas, la connexion a donc été interrompue. Ne continuez que si le nombre affiché sur l'autre appareil est celui que vous avez saisi.",
    "qrLogin.untrustedApproval":
        "Le nouvel appareil vous a demandé d'approuver sur une adresse qui n'appartient pas au fournisseur de connexion de votre compte, la demande a donc été refusée.",
    "qrLogin.enterNumber":
        "Saisissez le nombre affiché sur votre autre appareil. Cela vérifie que seuls vos deux appareils sont connectés.",
    "qrLogin.numberLabel": "Nombre",
    "qrLogin.confirm": "Continuer",
    "qrLogin.waitingApproval":
        "Approuvez la connexion sur votre autre appareil pour terminer.",
    "qrLogin.approvalCode":
        "Si votre autre appareil demande un code, saisissez celui-ci :",
    "qrLogin.waitingSecrets":
        "Approuvé. Revenez sur l'autre appareil pour qu'il puisse partager vos clés de chiffrement.",
    "qrLogin.notVerified":
        "Vous êtes connecté, mais cette session n'a pas pu recevoir vos clés de chiffrement. Vérifiez-la depuis les Paramètres pour lire les anciens messages chiffrés.",
    "qrLogin.linkConnecting": "Connexion au nouvel appareil...",
    "qrLogin.linkShowNumber": "Saisissez ce nombre sur le nouvel appareil",
    "qrLogin.linkDoneVerified": "Le nouvel appareil est connecté et vérifié.",
    "qrLogin.denied": "La connexion a été refusée sur l'autre appareil.",
    "qrLogin.expired": "Le code QR a expiré. Veuillez réessayer.",
    "qrLogin.notALoginCode":
        "Ce n'est pas un code de connexion provenant d'un nouvel appareil de ce compte. Ouvrez « Se connecter avec un code QR » sur l'appareil que vous voulez connecter.",
    "qrLogin.notSupportedHere":
        "Le fournisseur de connexion de ce compte ne prend pas en charge la connexion par code QR.",
    "qrLogin.signInButton": "Se connecter avec un code QR",
    "qrLogin.signInTitle": "Se connecter avec un code QR",
    "qrLogin.signInSteps":
        "Sur un appareil déjà connecté à Zam, ouvrez Paramètres, puis Compte, puis « Scanner un code QR pour connecter un nouvel appareil », et scannez ce code.",
    "qrLogin.codeAlt": "Code QR à scanner depuis un appareil connecté",
    "qrLogin.preparing": "Préparation du code...",
    "qrLogin.matchCode":
        "La page d'approbation affichera ce code. N'approuvez que s'il correspond.",
    "qrLogin.signingIn": "Connexion...",
    "qrLogin.cancel": "Annuler",
    "qrLogin.linkButton":
        "Scanner un code QR pour connecter un nouvel appareil",
    "qrLogin.linkTitle": "Associer un nouvel appareil",
    "qrLogin.linkIntro":
        "Sur le nouvel appareil, choisissez « Se connecter avec un code QR », puis scannez le code qu'il affiche. Vous approuvez la connexion sur la page de connexion de votre compte, puis les deux appareils sont vérifiés l'un par rapport à l'autre.",
    "qrLogin.linkWarning":
        "Ne continuez que pour un appareil que vous avez en main en ce moment.",
    "qrLogin.linkApprove":
        "Approuvez la connexion sur {host}. Vérifiez que le code affiché correspond à celui du nouvel appareil, et n'approuvez que si l'appareil vous appartient.",
    "qrLogin.linkApproveButton": "Approuver sur {host}",
    "qrLogin.linkWaiting": "En attente de la connexion du nouvel appareil...",
    "qrLogin.linkDone":
        "Le nouvel appareil est connecté. Terminez sa vérification dans la fenêtre qui vient de s'ouvrir sur les deux appareils.",
    "qrLogin.linkDoneUnverified":
        "Le nouvel appareil est connecté. La vérification n'a pas pu démarrer automatiquement ; vérifiez-le depuis Paramètres, puis Sessions.",
    "qrLogin.notADeviceCode":
        "Ce code n'est pas valide. Saisissez le code affiché sur le nouvel appareil.",
    "qrLogin.loginSectionTitle": "Connexion",
    "qrLogin.loginSectionIntro":
        "Connectez un autre appareil depuis celui-ci, sans saisir votre nom d'utilisateur ni votre mot de passe.",
    "qrLogin.codeButton": "Saisir un code du nouvel appareil",
    "qrLogin.codeTitle": "Se connecter avec un code",
    "qrLogin.codeIntro":
        "Sur le nouvel appareil, choisissez « Se connecter avec un code QR ». Un code court s'affiche sous le code QR ; saisissez-le ici.",
    "qrLogin.codeLabel": "Code affiché sur le nouvel appareil",
    "qrLogin.codeContinue": "Continuer",
    "qrLogin.orEnterCode":
        "Pas de caméra ? Sur un appareil connecté, ouvrez Paramètres, puis Compte, puis Connexion, choisissez « Saisir un code du nouvel appareil », et saisissez le code ci-dessous.",
    "qrLogin.notAShownCode":
        "Ce n'est pas un code provenant d'un appareil connecté. Sur l'appareil connecté, ouvrez Paramètres, puis Compte, puis Connexion, et choisissez « Afficher un code QR à scanner par le nouvel appareil ».",
    "qrLogin.showButton":
        "Afficher un code QR à scanner par le nouvel appareil",
    "qrLogin.showTitle": "Afficher un code pour le nouvel appareil",
    "qrLogin.showIntro":
        "Sur le nouvel appareil, choisissez « Se connecter avec un code QR », puis « Scanner un code depuis un appareil connecté », et scannez ce code.",
    "qrLogin.showCodeAlt": "Code QR à scanner depuis le nouvel appareil",
    "qrLogin.showEnterNumber":
        "Saisissez le nombre affiché par le nouvel appareil",
    "qrLogin.showRetry": "Afficher un nouveau code",
    "qrLogin.scanInstead": "Scanner plutôt un code depuis un appareil connecté",
    "qrLogin.scanTitle": "Scanner un code depuis un appareil connecté",
    "qrLogin.scanIntro":
        "Sur un appareil connecté, ouvrez Paramètres, puis Compte, puis Connexion, choisissez « Afficher un code QR à scanner par le nouvel appareil », et scannez-le ici.",
    "qrLogin.scanShowNumber":
        "Saisissez ce nombre sur l'appareil connecté, puis approuvez-y la connexion.",
    "qrLogin.showInstead": "Afficher plutôt mon propre code",
    "qrLogin.chooseIntro":
        "Plusieurs nouvelles sessions se sont connectées au même moment. Choisissez celle que vous configurez.",
    "qrLogin.linkClose": "Fermer",
    "qrLogin.tokenNoRoom":
        "Rejoignez d'abord au moins un salon. Le relais de connexion en a besoin d'un.",
    "qrLogin.tokenNoRelay":
        "Votre serveur n'a pas de serveur d'appels pour relayer la connexion.",
    "qrLogin.tokenNotOffered":
        "Votre serveur ne délivre pas de code de connexion pour ce compte.",
    "qrLogin.tokenPasswordWrong":
        "Ce mot de passe n'a pas fonctionné. Réessayez.",
    "qrLogin.tokenScanShowNumber":
        "Saisissez ce numéro sur l'appareil connecté. Il vous demandera ensuite votre mot de passe.",
    "qrLogin.tokenSectionIntro":
        "Affichez ici un code à scanner par un nouvel appareil. Saisissez ensuite le numéro affiché par cet appareil, puis votre mot de passe.",
    "qrLogin.copyCode": "Copier le code",
    "qrLogin.copied": "Copié",
    "qrLogin.passwordIntro":
        "Saisissez votre mot de passe pour permettre au nouvel appareil de se connecter.",
    "qrLogin.passwordLabel": "Mot de passe",
    "qrLogin.pasteToggle": "Impossible de scanner ? Collez le code",
    "qrLogin.pasteLabel": "Code de votre autre appareil",
    "qrLogin.showTextHint":
        "Ou copiez ce code et collez-le sur le nouvel appareil.",
    "sessionSettings.loadingSessions": "Chargement des sessions…",
    "sessionSettings.otherSessions": "Autres sessions {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "Aucune autre session - vous n'êtes connecté qu'ici.",
    "sessionSettings.failedToLoadSessions":
        "Impossible de charger les sessions",
    "sessionSettings.failedToRenameSession":
        "Impossible de renommer la session",
    "sessionSettings.failedToSignOutSession":
        "Impossible de déconnecter la session",
    "sessionSettings.couldNotStartVerification":
        "Impossible de démarrer la vérification",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Partager la position",
    "shareLocationDialog.sendOnce": "Envoyer une fois",
    "shareLocationDialog.shareLive": "Partager en direct",
    "shareLocationDialog.locating": "Localisation…",
    "shareLocationDialog.useMyCurrentLocation": "Utiliser ma position actuelle",
    "shareLocationDialog.descriptionOptional": "Description (facultatif)",
    "shareLocationDialog.eGHomeTheCafOn": "ex. Maison, le café de la rue…",
    "shareLocationDialog.duration": "Durée",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Votre position en direct est partagée avec ce salon jusqu'à ce que vous arrêtiez ou que le minuteur expire.",
    "shareLocationDialog.sharing": "Partage…",
    "shareLocationDialog.share": "Partager",
    "shareLocationDialog.failedToStartLiveLocation":
        "Impossible de démarrer la position en direct",
    "shareLocationDialog.failedToShareLocation":
        "Impossible de partager la position",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "{droppedFiles} fichier(s) n'ont pas été ajoutés. Les partages sont limités à {SHARE_MAX_FILES} fichiers, {value} Mo chacun et {value2} Mo au total.",
    "shareTargetSheet.addAMessage": "Ajouter un message…",
    "shareTargetSheet.searchRooms": "Rechercher des salons",
    "shareTargetSheet.noJoinedRoomsFound": "Aucun salon rejoint trouvé",
    "shareTargetSheet.send": "Envoyer",
    "shareTargetSheet.shareToARoom": "Partager dans un salon",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Accueil",
    "homeLanding.swipeHint":
        "Balayez vers la droite ou appuyez sur le menu pour voir vos salons.",
    "homeLanding.links": "Liens",
    "homeLanding.homeserver.heading": "Votre serveur d'accueil",
    "homeLanding.homeserver.url": "Adresse",
    "homeLanding.homeserver.software": "Logiciel du serveur",
    "homeLanding.homeserver.liveKitCalling": "Appels LiveKit",
    "homeLanding.homeserver.delayedEvents":
        "Départ d'appel fiable (événements différés)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Médias authentifiés",
    "homeLanding.homeserver.signIn": "Connexion",
    "homeLanding.homeserver.signInOAuth":
        "OAuth (authentification nouvelle génération)",
    "homeLanding.homeserver.signInPassword": "Mot de passe",
    "homeLanding.homeserver.moreDetails": "Plus de détails",
    "spaceLandingPanel.subspaces": "Sous-espaces",
    "spaceLandingPanel.yourRooms": "Vos salons",
    "spaceLandingPanel.loadingRooms": "Chargement des salons…",
    "spaceLandingPanel.browseRooms": "Parcourir les salons",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Vous n'avez encore rejoint aucun salon dans {spaceName}. Choisissez-en un pour commencer.",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "Il n'y a encore aucun salon dans {spaceName}.",
    "spaceLandingPanel.thisSpace": "cet espace",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Impossible de rejoindre {value}. Essayez depuis Parcourir les salons dans la liste des salons.",
    "spaceLandingPanel.thatRoom": "ce salon",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Messages privés",
    "spaceSidebar.outsideSpaces": "Salons hors des espaces",
    "spaceSidebar.home": "Accueil",
    "spaceSidebar.addASpace": "Ajouter un espace",
    "spaceSidebar.exploreRooms": "Explorer les salons",
    "spaceSidebar.folderColor": "Couleur du dossier",
    "spaceSidebar.addExistingRoomToSpace":
        "Ajouter un salon existant à l'espace",
    "spaceSidebar.noRoomsAvailableToAdd": "Aucun salon disponible à ajouter.",
    "spaceSidebar.spaceSettings": "Paramètres de l'espace",
    "spaceSidebar.copySpaceLink": "Copier le lien de l'espace",
    "spaceSidebar.markAsRead": "Marquer comme lu",
    "spaceSidebar.createRoom": "Créer un salon",
    "spaceSidebar.addExistingRoom": "Ajouter un salon existant",
    "spaceSidebar.removeFromFolder": "Retirer du dossier",
    "spaceSidebar.newFolder": "Nouveau dossier",
    "spaceSidebar.clickAgainToLeave": "Cliquez à nouveau pour quitter",
    "spaceSidebar.leaveSpace": "Quitter l'espace",
    "spaceSidebar.setColor": "Définir la couleur",
    "spaceSidebar.dissolveFolder": "Dissoudre le dossier",
    "spaceSidebar.folder": "Dossier",
    "pinnedRooms.pinToSidebar": "Épingler à la barre latérale",
    "pinnedRooms.unpinFromSidebar": "Retirer de la barre latérale",
    "pinnedRooms.saveFailed":
        "Impossible de mettre à jour les salons épinglés. Réessayez.",
    "spaceSidebar.liveBadge": "EN DIRECT",
    "spaceSidebar.inVoiceCount": "{count} en vocal",
    "spaceSidebar.moreParticipants": "+{count} de plus",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Restauration de la session…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Rechercher des stickers…",
    "stickerPicker.searchStickers2": "Rechercher des stickers",
    "stickerPicker.noStickerPacksAvailable":
        "Aucun pack de stickers disponible",
    "stickerPicker.myStickers": "Mes stickers",
    "stickerPicker.myStickers2": "Mes stickers",
    "stickerPicker.openEmoteSettings": "Ajouter ou créer des packs de stickers",
    "telegramImport.title": "Importer un pack de stickers Telegram",
    "telegramImport.linkLabel": "Lien ou nom du pack de stickers",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Jeton du bot",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Facultatif. Nécessaire seulement si le service de stickers intégré est indisponible. Vous en obtenez un gratuitement auprès de @BotFather. Il n'est conservé que tant que cette page est ouverte.",
    "telegramImport.useOwnToken": "Utiliser mon propre jeton de bot",
    "telegramImport.proxyUnavailable":
        "Le service de stickers intégré est indisponible pour le moment. Vous pouvez importer avec votre propre jeton de bot.",
    "telegramImport.import": "Importer",
    "telegramImport.importing": "Importation…",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Ce n'est ni un lien de stickers Telegram ni le nom d'un pack.",
    "telegramImport.tokenRequired": "Saisissez un jeton de bot pour importer.",
    "telegramImport.empty": "Ce pack de stickers ne contient aucun sticker.",
    "telegramImport.cancelled":
        "Importation annulée. {imported} stickers sur {total} ont été importés.",
    "telegramImport.doneWithFailures":
        "{imported} stickers sur {total} importés depuis {title}. {failed} n'ont pas pu être importés.",
    "telegramImport.done":
        "{imported} stickers sur {total} importés depuis {title}.",
    "telegramImport.failed": "Telegram a renvoyé une erreur : {message}",
    "telegramImport.failedGeneric":
        "Le pack de stickers n'a pas pu être importé.",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "themeColorEditor.themeColors": "Couleurs du thème",
    "themeColorEditor.presetName": "Nom du préréglage",
    "themeColorEditor.savePreset": "Enregistrer le préréglage",
    "themeColorEditor.import": "Importer",
    "themeColorEditor.pasteThemeCode": "Coller le code du thème",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Copier le préréglage actuel dans le presse-papiers",
    "themeColorEditor.copied": "Copié !",
    "themeColorEditor.presets": "Préréglages",
    "themeColorEditor.delete": "Supprimer ?",
    "themeColorEditor.confirmDelete": "Confirmer la suppression de {name}",
    "themeColorEditor.rename": "Renommer",
    "themeColorEditor.delete2": "Supprimer {name}",
    "themeColorEditor.readOnlyPreset": "Préréglage en lecture seule",
    "themeColorEditor.duplicateToCustomize": "Dupliquer pour personnaliser",
    "themeColorEditor.colors": "Couleurs",
    "themeColorEditor.backgrounds": "Arrière-plans",
    "themeColorEditor.resetToDefault": "Rétablir par défaut",
    "themeColorEditor.text": "Texte",
    "themeColorEditor.accentsSemantics": "Accents et sémantique",
    "themeColorEditor.presence": "Présence",
    "themeColorEditor.details": "Détails",
    "themeColorEditor.contrastWarnings": "Avertissements de contraste",
    "themeColorEditor.messageDisplay": "Affichage des messages",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Enregistré sur cet appareil uniquement. Non synchronisé avec votre compte.",
    "themeColorEditor.interfaceScale": "Échelle de l'interface : {percent} %",
    "themeColorEditor.messageTextScale":
        "Taille du texte des messages : {percent} %",
    "themeColorEditor.messageTextScaleHint":
        "Ne modifie que les messages du chat et la zone de saisie.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Ajuste la taille de tout le texte et des espacements de l'application.",
    "themeColorEditor.font": "Police",
    "themeColorEditor.custom": "Personnalisée - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Remplacer la police personnalisée…",
    "themeColorEditor.uploadCustomFont": "Importer une police personnalisée…",
    "themeColorEditor.themeFont": "Police du thème",
    "themeColorEditor.themeCss": "CSS du thème",
    "themeColorEditor.themeCssHint":
        "Transmis avec les liens de thèmes partagés et les thèmes synchronisés. Les liens, imports et polices ou images externes sont supprimés.",
    "themeColorEditor.themeCssRemoved":
        "Certaines règles seront ignorées : elles chargent des ressources externes, ou le CSS est incomplet.",
    "themeCss.migrated":
        "Votre CSS personnalisé a été déplacé dans le thème “{name}” (Paramètres > Apparence > éditeur de thème).",
    "themeCss.migratedPartly":
        "Votre CSS personnalisé a été déplacé dans le thème “{name}” (Paramètres > Apparence > éditeur de thème). Les règles qui chargent des ressources externes ont été supprimées.",
    "themeCss.migrateDropped":
        "Votre ancien CSS personnalisé n'a pas pu être déplacé dans un thème, car il ne charge que des ressources externes ou n'a pas pu être lu. Il reste conservé sur cet appareil.",
    "themeCss.migrateTooLarge":
        "Votre ancien CSS personnalisé est trop volumineux pour être déplacé dans un thème ; il reste sur cet appareil.",
    "themeCss.migratedName": "Mon thème",
    "themeColorEditor.themeCssRecovery":
        "Si une règle rend Zam inutilisable, ouvrez-le en ajoutant ?nocustomcss à l'adresse pour désactiver le CSS du thème et y revenir.",
    "themeColorEditor.themeFontHint":
        "Transmise avec le code du thème. Enregistrée sur votre propre serveur à l'enregistrement du thème.",
    "themeColorEditor.chooseFont": "Choisir une police",
    "themeColorEditor.saveFont": "Enregistrer la police",
    "themeColorEditor.removeFont": "Retirer la police",
    "themeColorEditor.fontReadyToSave":
        "{name} est prête. Elle sera envoyée à l'enregistrement.",
    "themeColorEditor.fontInUse": "Police actuelle : {name}",
    "themeColorEditor.fontTooLarge":
        "Les fichiers de police doivent faire 2 Mo maximum.",
    "themeColorEditor.fontUnavailable":
        "Cette police n'a pas pu être chargée sur cet appareil : {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "Le navigateur n'a jamais fini de charger cette police. Le mode Isolement sur iPhone et iPad bloque les polices personnalisées.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Cette police n'a jamais fini de se charger. Le mode Isolement sur iPhone et iPad bloque les polices personnalisées.",
    "themeColorEditor.fontNotAFont":
        "Ce fichier n'est pas une police utilisable.",
    "themeColorEditor.fontUnsupportedType":
        "Choisissez une police .woff2, .woff, .ttf ou .otf.",
    "themeColorEditor.fontUploadFailed":
        "La police n'a pas pu être envoyée. Réessayez.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf ou .otf jusqu'à 10 Mo. Stockée sur cet appareil uniquement.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "Portez ce vieux whisky au juge blond qui fume.",
    "themeColorEditor.cannotSavePreset":
        "Impossible d'enregistrer le préréglage",
    "themeColorEditor.notAValidThemeCode": "Code de thème invalide",
    "themeColorEditor.imported": "Importé",
    "themeColorEditor.fromRepo": "Depuis {repo} (v{version})",
    "themeCode.applyTheme": "Appliquer le thème",
    "themeCode.applied": "Thème {name} appliqué",
    "themeCode.undo": "Annuler",
    "themeCode.placeholder": "[Thème Zam : {name}]",
    "themeCode.placeholderUnnamed": "[Thème Zam]",
    "themeRepo.apply": "Appliquer",
    "themeRepo.fetchFailed":
        "Impossible de télécharger le thème (HTTP {status}).",
    "themeRepo.invalidTheme": "Ce fichier de thème n'est pas valide.",
    "themeRepo.notInstalled": "Ce thème n'est plus installé.",
    "themeRepo.updateHint":
        "Remplace ce thème par la v{version} du dépôt. Les modifications locales sont perdues.",
    "themeRepo.updated": "{name} mis à jour en v{version}.",
    "themeColorEditor.cannotImportPreset":
        "Impossible d'importer le préréglage",
    "themeColorEditor.copy": "{activePresetName} (copie)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Fil",
    "threadPanel.collapseThread": "Réduire le fil",
    "threadPanel.expandThread": "Développer le fil",
    "threadPanel.closeThread": "Fermer le fil",
    "threadPanel.noRepliesYetStartTheThread":
        "Aucune réponse pour l'instant. Lancez le fil ci-dessous.",
    "threadPanel.loadOlderReplies": "Charger les réponses plus anciennes",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Salon vocal",
    "bridgedChannels.stage": "Salon de conférence",
    "bridgedChannels.announcement": "Salon d'annonces",
    "bridgedChannels.forum": "Forum",
    "bridgedChannels.media": "Salon multimédia",
    "bridgedChannels.privateThread": "Fil privé",
    "bridgedThreads.joinFailed": "Impossible de rejoindre le fil.",
    "bridgedThreads.joinThread": "Rejoindre le fil",
    "bridgedThreads.threadRooms": "Salons de fils",
    "bridgedThreads.thread": "Fil",
    "bridgedThreads.goToParent": "Aller à {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# membre} other {# membres}}",
    "threadsListPanel.threads": "Fils",
    "threadsListPanel.closeThreadsPanel": "Fermer le panneau des fils",
    "threadsListPanel.noThreadsInThisRoomYet":
        "Aucun fil dans ce salon pour l'instant.",
    "threadsListPanel.youParticipated": "Vous avez participé",
    "threadsListPanel.unreadMentions": "Mentions non lues",
    "threadsListPanel.unreadReplies": "Réponses non lues",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Impossible de charger les fils de ce salon.",
    "threadsListPanel.unknownSender": "Inconnu",
    "threadsListPanel.allThreads": "Tous les fils",
    "threadsListPanel.myThreads": "Mes fils",
    "threadsListPanel.filterThreads": "Filtrer les fils",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "Vous n'avez lancé ni répondu à aucun fil ici.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "Votre appareil n'a plus d'espace de stockage. Zam ne peut pas enregistrer les messages ni les clés de chiffrement tant que vous n'avez pas libéré de l'espace.",
    "storageBanner.lowStorage":
        "Votre appareil n'a presque plus d'espace de stockage ({free} restants). Libérez de l'espace rapidement, sinon Zam ne pourra plus enregistrer les messages ni les clés de chiffrement.",
    "storageBanner.checkAgain": "Vérifier à nouveau",
    "storageBanner.dismissLowStorageWarning":
        "Fermer l'avertissement de stockage",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Ajoutez Zam à l'écran d'accueil (Partager, puis Sur l'écran d'accueil). Safari efface après une semaine les données des sites non installés, dont votre session et vos clés de chiffrement.",
    "installBanner.dismiss": "Fermer l'avis d'installation",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Ton serveur a atteint sa limite d'utilisateurs actifs mensuels, ton compte ne peut donc pas envoyer de messages ni se synchroniser pour le moment.",
    "usageLimits.bannerDisabled":
        "Ton serveur a été désactivé par son administrateur, ton compte ne peut donc pas envoyer de messages ni se synchroniser pour le moment.",
    "usageLimits.bannerResource":
        "Ton compte a atteint une limite d'utilisation sur ton serveur, certaines actions sont donc bloquées pour le moment.",
    "usageLimits.bannerMediaQuota":
        "Tu as épuisé ton quota d'envoi de médias sur ton serveur. Les envois fonctionneront à nouveau quand il sera réinitialisé.",
    "usageLimits.canUpgrade":
        "Passer à une offre supérieure augmente cette limite.",
    "usageLimits.learnMore": "En savoir plus",
    "usageLimits.contactAdmin": "Contacter l'administrateur du serveur",
    "usageLimits.dismiss": "Fermer l'avertissement de limite d'utilisation",
    "usageLimits.toastResource":
        "Ton serveur bloque ce compte car une limite d'utilisation a été atteinte.",
    "usageLimits.toastMediaQuota":
        "Échec de l'envoi : tu as atteint ta limite d'envoi de médias.",
    "usageLimits.toastRateLimited":
        "Le serveur limite les transferts de médias. Réessaie dans un instant.",
    "usageLimits.toastRateLimitedFor":
        "Le serveur limite les transferts de médias. Réessaie dans {seconds} s.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification":
        "Ignorer la notification de mise à jour",
    "updateBanner.installFailed": "Échec de l'installation",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Retirer {userId}",
    "userPicker.searching": "Recherche…",
    "userPicker.noMatchingUsers": "Aucun utilisateur correspondant",
    "userPicker.available":
        "{optionCount, plural, one {# résultat disponible} other {# résultats disponibles}}",
    "userPicker.invite": "Inviter {candidateShown}",
    "userPicker.alreadyAdded": "Déjà ajouté",
    "userPicker.alreadyInThisRoom": "Déjà dans ce salon",
    "userPicker.sendAnInviteToThisExact":
        "Envoyer une invitation à cet identifiant exact",
    "userPicker.noMatchesTypeAFullUser":
        "Aucune correspondance. Saisissez un identifiant complet comme",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "pour inviter quelqu'un que l'annuaire ne liste pas.",
    "userPicker.searchForPeople": "Rechercher des personnes…",
    "userPicker.userSearchFailedYouCanStill":
        "Échec de la recherche d'utilisateurs - vous pouvez quand même saisir un identifiant complet.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Copier l'identifiant",
    "userProfileCard.copied": "Copié",
    "userProfileCard.localTime": "{localTime} heure locale ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "N'est pas membre de ce salon",
    "userProfileCard.powerLevel": "Niveau de pouvoir : {level}",
    "userProfileCard.powerLevelCreator": "Niveau de pouvoir : Créateur",
    "userProfileCard.mutualRooms": "Salons en commun : {total}",
    "userProfileCard.more": "+{moreCount} autres",
    "userProfileCard.mentionGroups": "Groupes de mentions",
    "userProfileCard.sessions": "Sessions",
    "userProfileCard.sessionsCount": "Sessions : {total}",
    "userProfileCard.refreshSessions":
        "Demander au serveur ses sessions actuelles",
    "userProfileCard.noKnownSessions":
        "Cette session ne connaît aucune de ses sessions, donc vos messages chiffrés lui sont illisibles.",
    "userProfileCard.couldNotLoadSessions":
        "Impossible de charger ses sessions",
    "userProfileCard.keysChanged": "Clés modifiées",
    "userProfileCard.keysChangedHint":
        "Une session marquée Clés modifiées a de nouvelles clés que cette session n'a pas pu adopter. Elle devra peut-être se déconnecter puis se reconnecter.",
    "userProfileCard.opening": "Ouverture…",
    "userProfileCard.message": "Message",
    "userProfileCard.verifyUser": "Vérifier l'utilisateur",
    "userProfileCard.kicking": "Expulsion…",
    "userProfileCard.confirmKick": "Confirmer l'expulsion ?",
    "userProfileCard.kick": "Expulser",
    "userProfileCard.banning": "Bannissement…",
    "userProfileCard.confirmBan": "Confirmer le bannissement ?",
    "userProfileCard.ban": "Bannir",
    "userProfileCard.couldNotStartVerification":
        "Impossible de démarrer la vérification",
    "userProfileCard.couldNotCopyToClipboard":
        "Impossible de copier dans le presse-papiers",
    "userProfileCard.couldNotOpenDm": "Impossible d'ouvrir le message direct",
    "userProfileCard.couldNotKick": "Impossible d'expulser",
    "userProfileCard.couldNotBan": "Impossible de bannir",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted":
        "Cette session est maintenant de confiance.",
    "verificationModal.theirIdentityIsNowVerified":
        "Son identité est maintenant vérifiée.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "Aucune confiance n'a été établie. Vous pouvez recommencer à tout moment.",
    "verificationModal.didYourOtherSessionJustScan":
        "Votre autre session vient-elle de scanner ce code ?",
    "verificationModal.didJustScanThisCode":
        "{otherUserId} vient-il de scanner ce code ?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Ne confirmez que si vous l'avez scanné vous-même, à l'instant.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Ne confirmez que si vous l'avez vu le scanner, à l'instant.",
    "verificationModal.no": "Non",
    "verificationModal.yesIScannedIt": "Oui, je l'ai scanné",
    "verificationModal.deviceWithThisUser": "l'appareil de cet utilisateur",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Confirmez que les mêmes émojis apparaissent, dans le même ordre, sur {value}.",
    "verificationModal.theyDonTMatch": "Ils ne correspondent pas",
    "verificationModal.confirming": "Confirmation…",
    "verificationModal.theyMatch": "Ils correspondent",
    "verificationModal.verificationCodeForYourOtherSession":
        "Code de vérification pour votre autre session",
    "verificationModal.verificationCodeFor":
        "Code de vérification pour {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Scannez-le avec votre autre session.",
    "verificationModal.askThemToScanThisCode":
        "Demandez-lui de scanner ce code.",
    "verificationModal.noCodeToShowRightNow":
        "Aucun code à afficher pour l'instant.",
    "verificationModal.couldNotLoadTheScanner":
        "Impossible de charger le scanner.",
    "verificationModal.scanAgain": "Scanner à nouveau",
    "verificationModal.compareAShortListOfEmoji":
        "Comparez une courte liste d'émojis pour vérifier, ou utilisez un code QR.",
    "verificationModal.compareEmoji": "Comparer les émojis",
    "verificationModal.showACodeForTheOther":
        "Afficher un code à scanner par l'autre partie",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Scanner son code avec la caméra",
    "verificationModal.chooseADifferentMethod": "Choisir une autre méthode",
    "verificationModal.waitingForTheOtherSideTo":
        "En attente de la confirmation de l'autre partie…",
    "verificationModal.verifyYourOtherSession": "Vérifier votre autre session",
    "verificationModal.verify": "Vérifier {value}",
    "verificationModal.couldNotConfirmTheMatch":
        "Impossible de confirmer la correspondance",
    "verificationModal.couldNotReportTheMismatch":
        "Impossible de signaler la non-correspondance",
    "verificationModal.session": "votre autre session",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "{count} regardent",
    "videoTile.watchers": "Regardent",
    "videoTile.noWatchers": "Personne ne regarde",
    "videoTile.maybeWatching": "{name} (regarde peut-être)",
    "videoTile.muteShareAudio": "Couper le son du partage d'écran",
    "videoTile.unmuteShareAudio": "Réactiver le son du partage d'écran",
    "videoTile.shareVocalCut":
        "Garder les voix claires par-dessus le son du partage",
    "videoTile.fullscreen": "Plein écran",
    "videoTile.exitFullscreen": "Quitter le plein écran",
    "videoTile.pictureInPicture": "Image dans l'image",
    "videoTile.exitPictureInPicture": "Quitter l'image dans l'image",
    "videoTile.watchStream": "Regarder le stream",
    "videoTile.stopWatching": "Arrêter de regarder",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Périphérique",
    "voiceAudioSettings.inputDevice": "Périphérique d'entrée",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "Micro enregistré introuvable - utilisation du micro par défaut jusqu'à son retour.",
    "voiceAudioSettings.microphoneLevel": "Niveau du micro",
    "voiceAudioSettings.stopTest": "Arrêter le test",
    "voiceAudioSettings.testMic": "Tester le micro",
    "voiceAudioSettings.outputDevice": "Périphérique de sortie",
    "voiceAudioSettings.chooseOutputDevice":
        "Choisir le périphérique de sortie…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "Sur cette plateforme, la sortie audio est gérée par le système d'exploitation.",
    "voiceAudioSettings.testSpeaker": "Tester le haut-parleur",
    "voiceAudioSettings.callVolume": "Volume des appels",
    "voiceAudioSettings.incomingCallAudio": "Audio des appels entrants",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Audio des appels entrants - si cela bouge mais que vous n'entendez rien, vérifiez le périphérique de sortie choisi et le volume du système.",
    "voiceAudioSettings.voiceProcessing": "Traitement de la voix",
    "voiceAudioSettings.noiseSuppression": "Suppression du bruit",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "Par défaut. Garde votre voix à un niveau régulier.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer ne marche pas ici. RNNoise est utilisé.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Un tiers du processeur, nettoie un peu moins",
    "voiceAudioSettings.noiseSuppressionGpu": "Accélération GPU",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Libère le processeur, ajoute environ 11 ms de délai",
    "voiceAudioSettings.noiseSuppressionNpu": "Accélération NPU (expérimental)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Libère le processeur et le GPU en utilisant la puce d'IA de l'ordinateur",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "Aucun NPU compatible trouvé. Nécessite une puce d'IA et Windows 11 24H2 ou macOS 14.4 ou version ultérieure.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint": "Léger et stable, sur votre appareil",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise ne marche pas ici. Suppression simple utilisée.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint":
        "Fourni par un plugin, sur votre appareil",
    "voiceAudioSettings.nsPluginUnavailable":
        "Le plugin est désactivé. FastEnhancer est utilisé.",
    "voiceAudioSettings.nsPluginCantRun":
        "Impossible sur cet appareil. FastEnhancer est utilisé.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Les plugins ne marchent pas ici. Suppression simple utilisée.",
    "voiceAudioSettings.nsPluginMissing": "Filtre de plugin (non activé)",
    "voiceAudioSettings.nsBrowser": "Navigateur",
    "voiceAudioSettings.nsBrowser.app": "Intégrée",
    "voiceAudioSettings.nsOff": "Désactivé",
    "voiceAudioSettings.nsDeepFilterHint":
        "IA sur votre appareil. Télécharge 11 Mo la première fois.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 ne marche pas ici. Suppression simple utilisée.",
    "voiceAudioSettings.nsBrowserHint":
        "N’enlève que le bourdonnement constant",
    "voiceAudioSettings.nsOffHint":
        "Votre micro est envoyé sans suppression du bruit.",
    "voiceAudioSettings.echoCancellation": "Annulation de l'écho",
    "voiceAudioSettings.autoGainControl": "Contrôle automatique du gain",
    "voiceAudioSettings.agcNormalize": "Normaliser",
    "voiceAudioSettings.agcNormalizeHint":
        "Égalise votre volume après la réduction du bruit",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Navigateur",
    "voiceAudioSettings.agcBrowser.app": "Intégré",
    "voiceAudioSettings.agcOff": "Désactivé",
    "voiceAudioSettings.agcZamHint":
        "AGC2 de WebRTC, après la réduction du bruit",
    "voiceAudioSettings.agcBrowserHint":
        "Peut changer le volume du micro du système",
    "voiceAudioSettings.agcOffHint":
        "Envoyé au niveau fourni par votre système",
    "voiceAudioSettings.normalizeVoices": "Égaliser le volume des voix",
    "voiceAudioSettings.normalizeVoicesHint":
        "Augmente les voix faibles, baisse les fortes",
    "voiceAudioSettings.normalizeSoundboard":
        "Égaliser le volume de la table de sons",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Joue tous les sons à un volume proche",
    "voiceAudioSettings.shareVocalCut":
        "Garder les voix claires par-dessus le son partagé",
    "voiceAudioSettings.shareVocalCutHint":
        "Baisse les fréquences vocales du son partagé",
    "voiceAudioSettings.shareVocalCutOnlyTalking":
        "Seulement quand quelqu'un parle",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Quand personne ne parle, le son partagé est joué en entier.",
    "voiceAudioSettings.pushToTalk": "Appuyer pour parler",
    "voiceAudioSettings.pushToTalkHint":
        "Le micro n’émet que lorsque vous maintenez la touche",
    "voiceAudioSettings.pushToTalkNoKey":
        "L'appui pour parler a besoin d'une touche pour fonctionner.",
    "voiceAudioSettings.pushToTalkSetKey":
        "Définir une touche d'appui pour parler",
    "voiceAudioSettings.camera": "Caméra",
    "voiceAudioSettings.cameraDisabled": "Désactivée",
    "voiceAudioSettings.mirrorMyCamera": "Afficher ma caméra en miroir",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Seulement votre aperçu. Les autres vous voient normalement.",
    "voiceAudioSettings.videoCodecAuto": "Automatique",
    "voiceAudioSettings.videoCodec": "Codec vidéo",
    "voiceAudioSettings.videoCodecHint":
        "Automatique choisit le meilleur lisible par tous",
    "voiceAudioSettings.adaptiveStream": "Qualité vidéo adaptative",
    "voiceAudioSettings.adaptiveStreamHint":
        "Économise les données. Dès votre prochain appel.",
    "voiceAudioSettings.shareSmoothing": "Lisser les partages d'écran reçus",
    "voiceAudioSettings.shareSmoothingHint":
        "Moins de saccades, mais l’image est retardée d’autant",
    "voiceAudioSettings.shareSmoothingOff": "Désactivé",
    "voiceAudioSettings.stopPreview": "Arrêter l'aperçu",
    "voiceAudioSettings.preview": "Aperçu",
    "voiceAudioSettings.callSounds": "Sons des appels",
    "voiceAudioSettings.playCallSounds": "Jouer les sons des appels",
    "voiceAudioSettings.customJoinSounds":
        "Jouer les sons d'arrivée des autres",
    "voiceAudioSettings.customJoinSoundsHint":
        "Le son choisi par chacun à son arrivée",
    "voiceAudioSettings.yourJoinSound": "Ton son d'arrivée",
    "voiceAudioSettings.yourJoinSoundHint":
        "Ce que les autres entendent quand tu rejoins un appel.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Ajoute des sons à ta soundboard pour en choisir un.",
    "voiceAudioSettings.soundVolume": "Volume des sons",
    "voiceAudioSettings.ringing": "Sonnerie",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Sonner pour les appels entrants en message direct",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Les appels dans les salons ne sonnent jamais",
    "voiceAudioSettings.ringtoneVolume": "Volume de la sonnerie",
    "voiceAudioSettings.ringtone": "Sonnerie",
    "voiceAudioSettings.ringtoneDefault": "Par défaut",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Sonnerie du module (module non chargé)",
    "voiceAudioSettings.fullScreenCalls":
        "Afficher les appels sur l'écran de verrouillage",
    "voiceAudioSettings.fullScreenCallsHint":
        "Allume l’écran. Android le demande séparément.",
    "voiceAudioSettings.fullScreenCallsAllow": "Autoriser",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Micro indisponible - vérifiez les autorisations du navigateur",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam ne peut pas utiliser le micro.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Caméra indisponible - vérifiez les autorisations du navigateur",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam ne peut pas utiliser la caméra.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Activer l'audio",
    "voiceCallPanel.openCallView": "Ouvrir la vue de l'appel",
    "voiceCallPanel.connectionStats": "Statistiques de connexion",
    "voiceCallPanel.openCall": "Ouvrir l'appel",
    "voiceCallPanel.openCallWithVideo":
        "Ouvrir l'appel ({n, plural, one {# vidéo} other {# vidéos}})",
    "voiceCallPanel.sharingYourScreen": "Partage de votre écran",
    "voiceCallPanel.shareQuality": "Qualité du partage d'écran",
    "callStats.title": "Connexion de l'appel",
    "callStats.copyJson": "Copier en JSON",
    "callStats.copied": "Statistiques de l'appel copiées",
    "callStats.copyFailed": "Copie impossible",
    "callStats.loading": "Mesure en cours...",
    "callStats.notInCall": "Pas d'appel en cours",
    "callStats.tcpWarning":
        "Le son passe par TCP. Un paquet perdu bloque tout ce qui suit jusqu'à son renvoi, ce qui donne un son en retard ou désynchronisé. C'est généralement un pare-feu ou un réseau qui bloque l'UDP.",
    "callStats.serverSwitchedTcp":
        "Le serveur d'appel vous a basculé en TCP : il ne propose plus UDP à cet appareil. Il le fait quand une connexion UDP échoue ou se coupe alors que la signalisation fonctionne toujours, et s'en souvient pour cet appel, donc en rejoignant depuis cet appareil vous restez en TCP un moment. Votre réseau transmet peut-être très bien UDP ; ce n'est pas la même chose qu'un pare-feu qui le bloque.",
    "callStats.serverCandidates": "Candidats du serveur",
    "callStats.serverCandidatesNoUdp":
        "TCP uniquement (basculé par le serveur)",
    "callStats.publishing": "émission",
    "callStats.listening": "écoute",
    "callStats.signalRtt": "Ping de signalisation",
    "callStats.yourQuality": "Votre connexion",
    "callStats.sending": "Envoi",
    "callStats.receiving": "Réception",
    "callStats.participant": "Participant",
    "callStats.theirQuality": "Sa connexion",
    "callStats.loss": "Perte",
    "callStats.jitter": "Gigue",
    "callStats.buffer": "Tampon",
    "callStats.legend":
        "Sa connexion est la note donnée par le serveur au lien de cette personne : une mauvaise note pointe vers son réseau, pas le vôtre. La perte et la gigue concernent son son tel qu'il vous parvient, sur la dernière seconde.",
    "callStats.noTransport": "Non connecté",
    "callStats.video": "Vidéo",
    "callStats.videoChecking": "Vérification…",
    "callStats.videoSending": "Envoi en cours",
    "callStats.videoNotSending": "Pas encore envoyé",
    "callStats.videoCaptureEnded": "Capture arrêtée : relancez-la",
    "callStats.videoCaptureStalled":
        "Aucune nouvelle image : la fenêtre partagée est peut-être réduite ou masquée, ou la caméra est occupée",
    "callStats.videoPlaying": "Lecture en cours",
    "callStats.videoNotSubscribed": "Pas encore reçu",
    "callStats.videoHiddenByYou": "Masqué par vous",
    "callStats.videoTurnedOff": "Désactivé par cette personne",
    "callStats.videoPausedByServer":
        "Mis en pause par le serveur d'appel : votre connexion ne suit pas pour le moment",
    "callStats.videoNoPackets":
        "Rien n'arrive : vérifiez du côté de l'expéditeur, ou votre connexion",
    "callStats.videoCantDecrypt":
        "Arrive mais ne peut pas être déchiffré : l'un de vous utilise peut-être une ancienne version de Zam, ou la clé n'est pas arrivée",
    "callStats.videoCantDecode":
        "Arrive mais cet appareil ne peut pas le décoder : essayez un autre codec vidéo dans le menu de qualité du partage d'écran",
    "callStats.videoNotShown":
        "Reçu, mais pas à l'écran : ouvrez la vue de l'appel pour regarder",
    "callStats.videoNotPainting":
        "Décodé mais pas affiché : fermez puis rouvrez la vue de l'appel",
    "callStats.capture": "Capture",
    "callStats.framesArrivedDecoded": "Images reçues / décodées",
    "callStats.framesEncoded": "Images encodées",
    "callStats.onScreen": "À l'écran",
    "callStats.onScreenNo": "Non",
    "callStats.onScreenNoPicture": "Pas encore d'image",
    "callStats.decryptErrors": "Erreurs de déchiffrement",
    "callStats.trackState": "Piste",
    "callStats.trackNoFrames": "Aucune image pour le moment",
    "callStats.proxyRoute": "Proxy",
    "callStats.routeSignalling": "Connexion au serveur d'appel",
    "callStats.routeSending": "Médias envoyés",
    "callStats.routeReceiving": "Médias reçus",
    "callStats.routeDirect": "Direct",
    "callStats.routeProxy": "Via {proxy}",
    "callStats.path": "Chemin",
    "callStats.iceRtt": "Ping ICE",
    "callStats.mediaRtt": "Ping média",
    "callStats.upload": "Envoi",
    "callStats.download": "Réception",
    "callStats.availableUpload": "Envoi disponible",
    "callStats.outgoingLoss": "Perte sortante",
    "callStats.remoteAddress": "Adresse du serveur",
    "callStats.candidates": "Candidats",
    "callStats.pathUdp": "UDP (direct)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "Relais TURN (UDP)",
    "callStats.pathRelayTcp": "Relais TURN (TCP)",
    "callStats.pathRelayTls": "Relais TURN (TLS)",
    "callStats.pathUnknown": "Inconnu",
    "callStats.qualityExcellent": "Excellente",
    "callStats.qualityGood": "Bonne",
    "callStats.qualityPoor": "Mauvaise",
    "callStats.qualityLost": "Perdue",
    "callStats.qualityUnknown": "Inconnue",
    "callStats.streams": "Flux média",
    "callStats.you": "Vous",
    "callStats.sourceMicrophone": "Micro",
    "callStats.sourceCamera": "Caméra",
    "callStats.sourceScreenShare": "Partage d'écran",
    "callStats.sourceScreenShareAudio": "Son du partage d'écran",
    "callStats.sourceUnknown": "Autre piste",
    "callStats.sent": "envoyé",
    "callStats.received": "reçu",
    "callStats.layer": "couche {rid}",
    "callStats.codec": "Codec",
    "callStats.codecOptions": "Options du codec",
    "callStats.bitrate": "Débit",
    "callStats.bitrateTarget": "{rate} sur {target}",
    "callStats.packetDuration": "Audio par paquet",
    "callStats.resolution": "Résolution",
    "callStats.encoder": "Encodeur",
    "callStats.decoder": "Décodeur",
    "callStats.hardware": "matériel",
    "callStats.software": "logiciel",
    "callStats.limitedBy": "Freiné par",
    "callStats.limitCpu": "le processeur",
    "callStats.limitBandwidth": "la bande passante",
    "callStats.limitNone": "rien",
    "callStats.shareHeldByViewers":
        "Un spectateur ne suit pas : votre partage est limité à {rate} Mbit/s",
    "callStats.limitOther": "autre",
    "callStats.frameTime": "Temps par image",
    "callStats.resent": "Renvoyé",
    "callStats.droppedFrames": "Images perdues",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Votre vidéo est encodée par logiciel, ce qui coûte du processeur et peut perdre des images sous charge. Paramètres > Débogage indique si l'encodage vidéo matériel est disponible (video_encode dans État des fonctionnalités).",
    "callStats.cpuLimitHint":
        "L'encodeur vidéo baisse la qualité car le processeur ne suit pas.",
    "callStats.micTitle": "Votre micro",
    "callStats.micFilter": "Suppression du bruit",
    "callStats.micSpeed": "Vitesse de traitement",
    "callStats.micSteppedDown":
        "Cet appareil était trop lent pour la suppression du bruit choisie. Une version plus légère est utilisée.",
    "callStats.incomingFilterOff":
        "Cet appareil était trop lent pour filtrer la voix des autres. Vous les entendez sans filtre.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Réactiver le micro",
    "voiceCallPanel.undeafen": "Réactiver le son",
    "voiceCallPanel.deafen": "Couper le son",
    "voiceCallPanel.disconnect": "Se déconnecter",
    "voiceCallPanel.moreControls": "Plus de commandes d'appel",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Avancer",
    "voiceMessagePlayer.speed": "Vitesse de lecture",
    "voiceMessagePlayer.voiceMessage": "Message vocal",
    "midiPlayer.play": "Lire",
    "midiPlayer.pause": "Pause",
    "midiPlayer.seek": "Position",
    "midiPlayer.volume": "Volume",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Annuler l'enregistrement",
    "voiceRecorder.stop": "Arrêter",
    "voiceRecorder.discard": "Supprimer",
    "voiceRecorder.discardRecording": "Supprimer l'enregistrement",
    "voiceRecorder.voiceMessage": "Message vocal",
    "voiceRecorder.sending": "Envoi…",
    "voiceRecorder.send": "Envoyer",
    "voiceRecorder.microphoneAccessWasDenied": "L'accès au micro a été refusé.",
    "voiceRecorder.recordingFailed": "Échec de l'enregistrement.",
    "voiceRecorder.nothingWasRecorded": "Rien n'a été enregistré.",
    "voiceRecorder.failedToSendVoiceMessage":
        "Impossible d'envoyer le message vocal",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Nouveautés",
    "whatsNew.loadingReleaseNotes": "Chargement des notes de version…",
    "whatsNew.releaseNotesUnavailable": "Notes de version indisponibles.",
    "whatsNew.viewOnGithub": "Voir sur GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Nouveautés",
    "whatsNewModal.whatSNewSince": "Nouveautés depuis la v{from}",
    "whatsNewModal.whatSNewInV": "Nouveautés de la v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable": "Notes de version indisponibles.",
    "whatsNewModal.viewOnGithub": "Voir sur GitHub",
    "whatsNewModal.gotIt": "Compris",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Vérifier votre autre session",
    "verificationRequestCard.verificationRequest": "Demande de vérification",
    "verificationRequestCard.anotherOfYourSessions":
        "Une autre de vos sessions",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Appel manqué",
    "callEventCard.ongoingCall": "Appel en cours",
    "callEventCard.callEnded": "Appel terminé",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Envoyer un fichier",
    "composerActionsMenu.sendFileDirectly": "Envoyer un fichier directement",
    "messageInput.directFile": "Direct",
    "messageInput.directFileHint":
        "Envoyé directement à l'envoi, sans être téléversé.",
    "messageInput.sendDirectly": "Envoyer directement",
    "messageItem.replyPreviewFileOffer": "Offre de fichier",
    "fileOffer.unavailable":
        "Cette version de Zam ne peut pas lire cette offre de fichier.",
    "fileOffer.details": "{size}, envoyé directement",
    "fileOffer.waiting": "En attente d'une acceptation. Gardez Zam ouvert.",
    "fileOffer.fromElsewhere": "Proposé depuis une autre de vos sessions.",
    "fileOffer.gone": "N'est plus disponible depuis cette session.",
    "fileOffer.expired": "Cette offre a expiré.",
    "fileOffer.accept": "Accepter",
    "fileOffer.retry": "Réessayer",
    "fileOffer.cancel": "Annuler",
    "fileOffer.withdraw": "Retirer",
    "fileOffer.connecting": "Connexion à l'expéditeur...",
    "fileOffer.preparingReceive":
        "En attente que l'expéditeur prépare le fichier",
    "fileOffer.preparingSend": "Préparation du fichier",
    "fileOffer.acceptedElsewhere":
        "Accepté sur un autre de vos appareils ({device})",
    "fileOffer.untrusted":
        "Cette offre n'est pas fiable : elle ne vient pas de l'appareil qu'elle désigne.",
    "fileOffer.progress": "{done} sur {total}, {rate}/s",
    "fileOffer.verifying": "Vérification du fichier...",
    "fileOffer.savedDone": "Fichier enregistré et vérifié.",
    "fileOffer.sentDone": "Remis à {peer}.",
    "fileOffer.sendingTo": "À {peer}",
    "fileOffer.cancelled": "Transfert annulé.",
    "fileOffer.failedOffline":
        "L'expéditeur n'est pas disponible. Zam doit être ouvert de son côté.",
    "fileOffer.failedRefused":
        "La session de l'expéditeur a refusé ce transfert.",
    "fileOffer.failedNoRelay":
        "Un serveur relais est exigé pour les connexions pair à pair, mais il n'y en a aucun (TURN) : le fichier ne peut pas être envoyé sans montrer une adresse IP.",
    "fileOffer.failedConnection": "La connexion a été perdue.",
    "fileOffer.failedStalled": "Le transfert ne progresse plus.",
    "fileOffer.failedCorrupt":
        "Le fichier a été modifié en chemin, il a donc été supprimé.",
    "fileOffer.failedWrite":
        "Le fichier n'a pas pu être écrit. Le disque est-il plein ?",
    "fileOffer.failedStorageFull":
        "Il n'y a pas assez d'espace de stockage pour ce fichier.",
    "fileOffer.failedHash":
        "Le fichier terminé ne correspondait pas, il a donc été supprimé.",
    "fileOffer.failedUnsupported":
        "Cet appareil ne peut pas encore enregistrer les transferts directs.",
    "composerActionsMenu.createPoll": "Créer un sondage",
    "composerActionsMenu.recordVoiceMessage": "Enregistrer un message vocal",
    "composerActionsMenu.shareLocation": "Partager la position",
    "composerActionsMenu.createThread": "Créer un fil",
    "composerActionsMenu.insertTimestamp": "Insérer un horodatage",
    "timestampPicker.title": "Insérer un horodatage",
    "timestampPicker.dateAndTime": "Date et heure",
    "timestampPicker.format": "Format",
    "timestampPicker.insert": "Insérer",
    "timestampPicker.cancel": "Annuler",
    "timestampPicker.styleShortTime": "Heure courte",
    "timestampPicker.styleLongTime": "Heure longue",
    "timestampPicker.styleShortDate": "Date courte",
    "timestampPicker.styleLongDate": "Date longue",
    "timestampPicker.styleShortDateTime": "Date et heure courtes",
    "timestampPicker.styleLongDateTime": "Date et heure longues",
    "timestampPicker.styleRelative": "Relative",
    "composerActionsMenu.inviteToGame": "Inviter à jouer",
    "gameInvite.title": "Inviter à jouer",
    "gameInvite.game": "Jeu",
    "gameInvite.note": "Note (facultatif)",
    "gameInvite.notePlaceholder": "Écrivez quelque chose…",
    "gameInvite.send": "Envoyer l'invitation",
    "gameInvite.noGames":
        "Aucun jeu Steam en cours ne peut être invité pour le moment.",
    "gameInvite.failedToSend": "Impossible d'envoyer l'invitation.",
    "gameInvite.cardTitle": "Invitation à jouer",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} sur {max} dans le groupe",
    "gameInvite.confirmSteam": "Lancer {game} avec les arguments : {connect}",
    "gameInvite.confirmLobby": "Rejoindre le salon de {game}",
    "gameInvite.joinGame": "Rejoindre la partie",
    "gameInvite.joinSent": "Demande envoyée au jeu.",
    "gameInvite.openInDesktop":
        "Ouvrez-le dans l'application de bureau Zam pour rejoindre.",
    "gameInvite.joinUnsupported":
        "Rejoindre ce jeu n'est pas pris en charge sur cet ordinateur.",
    "gameInvite.joinInvalid": "Cette invitation n'est pas valide.",
    "gameInvite.joinFailed": "Impossible de rejoindre le jeu.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Impossible d'ajouter la réaction",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Démarrage de la caméra…",
    "qrScanner.cameraAccessWasDenied": "L'accès à la caméra a été refusé.",
    "qrScanner.noCameraWasFoundOnThis":
        "Aucune caméra n'a été trouvée sur cet appareil.",
    "qrScanner.theCameraIsAlreadyInUse":
        "La caméra est déjà utilisée par une autre application.",
    "qrScanner.couldNotOpenTheCameraA":
        "Impossible d'ouvrir la caméra. Une connexion sécurisée (https) est nécessaire.",
    "qrScanner.codeFoundCheckingIt": "Code trouvé - vérification…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Impossible de démarrer la vérification avec ce code.",
    "qrScanner.thatIsnTAVerificationCode":
        "Ce n'est pas un code de vérification.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "Cet appareil n'a pas de caméra disponible.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Impossible de démarrer l'aperçu de la caméra.",
    "qrScanner.pointTheCameraAtTheirCode": "Pointez la caméra vers son code.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "Impossible d'enregistrer l'image",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Échec de la découverte automatique du serveur - utilisation de l'adresse saisie",
    "client.discoveredHomeserverFailedValidation":
        "Le serveur d'accueil découvert n'a pas passé la validation",
    "client.thisHomeserverDoesnTSupportSliding":
        "Ce serveur d'accueil ne prend pas en charge la synchronisation glissante ; la synchronisation classique est utilisée.",
    "client.notLoggedIn": "Non connecté",
    "client.creatorsNotInvited":
        "Le salon a été créé, mais ces personnes n'ont pas pu être invitées : {users}",
    "client.creatorsNeedRoomV12":
        "Les créateurs supplémentaires nécessitent la version 12 de salon ou une version ultérieure, que ce serveur ne propose pas.",
    "client.oauthProviderChanged":
        "Le fournisseur de connexion du serveur a changé. Veuillez réessayer.",
    "client.thisEventTypeCannotBeForwarded":
        "Ce type d'événement ne peut pas être transféré",
    "client.notConnected": "Non connecté",
    "client.thisServerDoesNotAllowSigning":
        "Ce serveur ne permet pas de déconnecter des sessions avec un mot de passe - utilisez plutôt sa page de compte.",
    "client.incorrectPassword": "Mot de passe incorrect",
    "client.thisServerDoesNotAllowConfirming":
        "Ce serveur ne permet pas de confirmer cette action avec un mot de passe - utilisez plutôt sa page de compte.",
    "client.directMessages": "Messages directs",
    "client.messagesInDirectMessageRooms":
        "Messages dans les conversations privées",
    "client.rooms": "Salons",
    "client.messagesInAllOtherRooms": "Messages dans tous les autres salons",
    "client.fullMatrixIdMentions": "Mentions de l'identifiant Matrix complet",
    "client.messagesUsingYourFullUserHomeserver":
        "Messages utilisant votre identifiant complet @user:homeserver",
    "client.displayNameMentions": "Mentions du nom d'affichage",
    "client.messagesContainingYourDisplayName":
        "Messages contenant votre nom d'affichage",
    "client.usernameMentions": "Mentions du nom d'utilisateur",
    "client.messagesContainingYourUsernameWithoutServer":
        "Messages contenant votre nom d'utilisateur (sans le serveur)",
    "client.roomMentions": "Mentions @room",
    "client.messagesUsingRoomToNotifyEveryone":
        "Messages utilisant @room pour notifier tout le monde",
    "client.invitations": "Invitations",
    "client.whenYouAreInvitedToA": "Quand vous êtes invité dans un salon",
    "client.polls": "Sondages",
    "client.pollsStartedOrEndedInRooms":
        "Sondages lancés ou terminés dans les salons et les messages privés",
    "client.thisRoom": "ce salon",
    "client.keywordCannotStartWith":
        "Un mot-clé ne peut pas commencer par « . »",
    "client.room": "Salon",
    "client.enterAShortcode": "Saisissez un code court.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Utilisez uniquement des lettres, chiffres, tirets bas et tirets, 100 caractères au plus.",
    "client.chooseAtLeastOneUsage": "Choisissez au moins un usage.",
    "client.imageNotFound": "Image introuvable.",
    "client.noPermissionToEditPack":
        "Vous n'avez pas l'autorisation de modifier ce pack.",
    "client.invalidPowerLevels": "Niveaux de pouvoir invalides : {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "Le niveau de pouvoir des créateurs du salon ne peut pas être défini dans les salons v12",
    "client.restrictedJoinRequiresAtLeastOne":
        "L'accès restreint nécessite au moins un espace parent",
    "client.orderMustBeAtMost50":
        "L'ordre doit comporter au plus 50 caractères ASCII imprimables (de l'espace à ~)",
    "client.cannotSetSuggestedOnASpace":
        "Impossible de suggérer un enfant d'espace sans « via »",
    "client.pollHasNoEventId": "Le sondage n'a pas d'identifiant d'événement",
    "client.unsupportedPoll": "Sondage non pris en charge",
    "client.youCanTCloseThisPoll": "Vous ne pouvez pas clôturer ce sondage",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Micro déconnecté - passage au périphérique par défaut",
    "client.cameraDisconnected": "Caméra déconnectée",
    "client.cameraIsDisabledInSettings":
        "Votre caméra est désactivée dans les réglages Voix et vidéo",
    "client.unknownRoom": "Salon inconnu",
    "client.theServerRejectedItYouMay":
        "le serveur a refusé - vous n'avez peut-être pas l'autorisation de rejoindre les appels de ce salon",
    "client.callMembershipFailed":
        "Échec de la participation à l'appel : {detail}",
    "client.voiceServerRejectedTheJoin":
        "Le serveur vocal a refusé la connexion ({status})",
    "client.voiceCallDisconnected": "Appel vocal déconnecté",
    "client.couldNotReachCallServer":
        "Impossible de se connecter à {server}, certaines personnes de cet appel risquent de ne pas être entendues.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Votre micro semble muet - vérifiez votre périphérique d'entrée",
    "client.micLostAfterBackground":
        "Votre micro a été pris par une autre application. Appuyez deux fois sur Muet pour le récupérer.",
    "client.audioDeviceError": "Erreur du périphérique audio : {message}",
    "client.couldnTSwitchToThatKept":
        "Impossible de changer de {what} - le précédent est conservé",
    "client.couldnTSwitchToThatUsing":
        "Impossible de changer de {what} - utilisation du périphérique par défaut",
    "client.couldnTSwitchToThatPick":
        "Impossible de changer de {what} - choisissez un autre périphérique",
    "client.encryptedCallsUnsupported":
        "Cet appel est chiffré de bout en bout, et ce navigateur ne peut pas chiffrer les médias d'appel. Essayez une version récente de Chrome, Firefox ou Safari, ou l'application de bureau.",
    "client.encryptedCallsUnsupported.app":
        "Cet appel est chiffré de bout en bout, et Zam ne peut pas chiffrer les médias d'appel sur cet appareil. Mettez à jour Zam et votre système, ou rejoignez depuis un autre appareil.",
    "client.couldNotSwitchVideoCodec": "Impossible de changer le codec vidéo",
    "client.androidShareNeedsWebView":
        "Le partage d'écran dans ce salon nécessite une version plus récente d'Android System WebView.",
    "client.screenShareStopped": "Le partage d'écran s'est arrêté.",
    "client.couldNotStartScreenShare":
        "Impossible de démarrer le partage d'écran",
    "client.couldNotShareScreenAudio": "Partage d'écran lancé sans le son",
    "client.couldnTChangeScreenShareQuality":
        "Impossible de changer la qualité du partage d'écran",
    "client.couldNotStartTheCameraCheck":
        "Impossible de démarrer la caméra - vérifiez les autorisations",
    "client.couldnTApplyAudioProcessingChange":
        "Impossible d'appliquer la modification du traitement audio ({error})",
    "client.deviceNounMicrophone": "micro",
    "client.deviceNounCamera": "caméra",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck":
        "Impossible de démarrer la vérification par émojis",
    "crypto.couldNotCancelTheVerification":
        "Impossible d'annuler la vérification",
    "crypto.noCodeAvailableTheOtherSide":
        "Aucun code disponible - l'autre partie ne peut pas en scanner.",
    "crypto.couldNotGenerateAQrCode": "Impossible de générer un code QR",
    "crypto.thatCodeDoesnTMatchThis":
        "Ce code ne correspond pas à cette vérification",
    "crypto.couldNotConfirmTheQrMatch":
        "Impossible de confirmer la correspondance QR",
    "crypto.couldNotCancelTheQrMatch":
        "Impossible d'annuler la correspondance QR",
    "crypto.encryptionIsNotReadyOnThis":
        "Le chiffrement n'est pas prêt dans cette session",
    "crypto.roomIsNotEncrypted": "Ce salon n'est pas chiffré.",
    "crypto.roomKeyDiscarded":
        "Votre prochain message ici utilisera une nouvelle clé de salon, partagée à nouveau avec toutes les sessions du salon.",
    "crypto.encryptionKeysUnchecked":
        "Impossible de vérifier les clés de chiffrement de cette session auprès du serveur. Vérifiez votre connexion et rechargez.",
    "crypto.encryptionKeysUnchecked.app":
        "Impossible de vérifier les clés de chiffrement de cette session auprès du serveur. Vérifiez votre connexion et redémarrez Zam.",
    "crypto.encryptionDataLost":
        "Les données de chiffrement de cette session ont été perdues (données du navigateur effacées ou réinstallation) ; elle a donc été déconnectée pour qu'on ne chiffre plus pour des clés qu'elle n'a plus. Reconnectez-vous.",
    "crypto.encryptionDataLost.app":
        "Les données de chiffrement de cette session ont été perdues (données de l'application effacées ou réinstallation) ; elle a donc été déconnectée pour qu'on ne chiffre plus pour des clés qu'elle n'a plus. Reconnectez-vous.",
    "crypto.restoredFromVault":
        "Les données de chiffrement ont été perdues du stockage et restaurées depuis la sauvegarde de cet appareil.",
    "crypto.accountApprovalCancelled":
        "L'approbation sur la page de votre compte a été annulée.",
    "crypto.accountPasswordRequired":
        "Ce serveur a besoin du mot de passe de votre compte pour confirmer cette action.",
    "crypto.thisServerCanTConfirmEncryption":
        "Ce serveur ne peut pas confirmer la configuration du chiffrement avec un mot de passe - utilisez plutôt sa page de compte.",
    "crypto.incorrectPassword": "Mot de passe incorrect",
    "crypto.failedToGenerateARecoveryKey":
        "Impossible de générer une clé de récupération",
    "crypto.yourOldRecoveryWasResetBut":
        "Votre ancienne récupération a été réinitialisée, mais la configuration de la nouvelle a échoué.",
    "crypto.thatKeyDoesnTMatchThis":
        "Cette clé ne correspond pas à la sauvegarde de ce compte sur le serveur.",
    "crypto.thatDoesnTLookLikeA":
        "Cela ne ressemble pas à une clé de récupération valide. Vérifiez les fautes de frappe et réessayez.",
    "crypto.thisAccountHasNoRecoverySet":
        "Ce compte n'a pas encore de récupération configurée. Configurez-la d'abord sur une session qui possède vos clés.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Cette clé de récupération ne correspond pas à ce compte. Vérifiez les fautes de frappe et réessayez.",
    "crypto.thisAccountSRecoveryWasnT":
        "La récupération de ce compte n'a pas été configurée avec une phrase secrète. Utilisez plutôt votre clé de récupération.",
    "crypto.couldnTUseYourPassphraseOn":
        "Impossible d'utiliser votre phrase secrète sur cet appareil. Essayez plutôt votre clé de récupération.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Cette phrase secrète ne correspond pas à ce compte. Vérifiez les fautes de frappe et réessayez.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Non connecté",
    "media.failedToFetchAttachment":
        "Impossible de récupérer la pièce jointe : {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "La pièce jointe chiffrée a une URL invalide",
    "media.failedToFetchEncryptedAttachment":
        "Impossible de récupérer la pièce jointe chiffrée : {status}",
    "media.uploadInterrupted":
        "L'envoi a été interrompu. Vérifiez votre connexion et réessayez.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "Le média a été envoyé par un autre compte",
    "pluginHost.notLoggedIn": "Non connecté",
    "pluginHost.notConnected": "Non connecté",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Non connecté",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions":
        "Actions par double touche et balayage",
    "doubleTapReply.doubleTapAMessageToReply":
        "Touchez deux fois un message pour répondre, réagir ou le modifier, ou balayez-le vers la gauche pour répondre / modifier.",
    "doubleTapReply.doubleTapYourMessages": "Double touche sur vos messages",
    "doubleTapReply.nothing": "Rien",
    "doubleTapReply.reaction": "Réaction",
    "doubleTapReply.reply": "Répondre",
    "doubleTapReply.edit": "Modifier",
    "doubleTapReply.doubleTapOtherMessages":
        "Double touche sur les autres messages",
    "doubleTapReply.reactionEmoji": "Émoji de réaction",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Envoyé quand une action de double touche est réglée sur Réaction.",
    "doubleTapReply.swipeToReplyEdit": "Balayer pour répondre / modifier",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Balayez un message vers la gauche pour répondre ; balayez plus loin les vôtres pour les modifier.",
    "doubleTapReply.swipeDistanceToEdit": "Distance de balayage pour modifier",
    "doubleTapReply.swipeEditDistanceDesc":
        "Jusqu'où balayer votre propre message vers la gauche pour le modifier, en part de la largeur de l'écran. Les balayages plus courts répondent.",
    "doubleTapReply.failedToReact": "Impossible de réagir",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Envoyer un message d'action",
    "slashFun.appendToYourMessage": "Ajouter ¯\\_(ツ)_/¯ à votre message",
    "slashFun.appendToYourMessage2": "Ajouter (╯°□°)╯︵ ┻━┻ à votre message",
    "slashFun.appendToYourMessage3": "Ajouter ┬─┬ ノ( ゜-゜ノ) à votre message",
    "slashFun.appendToYourMessage4": "Ajouter ( ͡° ͜ʖ ͡°) à votre message",
    "slashFun.sendYourMessageAsASpoiler": "Envoyer votre message comme spoiler",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Envoyer votre message sans mise en forme Markdown",
    "slashFun.funSlashCommands": "Commandes slash amusantes",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Commandes slash fantaisie : /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Remplacement de texte",
    "textReplacer.applyYourOwnStringOrRegex":
        "Appliquez vos propres substitutions de texte ou d'expressions régulières au texte des messages envoyés.",
    "textReplacer.replacementRules": "Règles de remplacement",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Appliquées dans l'ordre au texte de vos messages envoyés. Les destinataires voient du texte standard.",
    "textReplacer.find": "Rechercher",
    "textReplacer.textOrPattern": "texte ou motif",
    "textReplacer.replaceWith": "Remplacer par",
    "textReplacer.regex": "Regex",
    "textReplacer.ignoreCase": "Ignorer la casse",
    "previewRewriter.name": "Réécriture des aperçus de liens",
    "previewRewriter.description":
        "Charger les aperçus de liens depuis une autre adresse, par ex. un miroir d’un site que votre serveur d’accueil ne peut pas joindre.",
    "previewRewriter.rules": "Règles de réécriture",
    "previewRewriter.rulesDescription":
        "Appliquées dans l’ordre à l’adresse depuis laquelle un aperçu est chargé. Le lien lui-même n’est pas modifié.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Pastilles de liens de message",
    "messageLinkPill.description":
        "Affiche les liens de message collés sous forme de pastille compacte indiquant le salon ou le message direct visé, et met en surbrillance l’aperçu correspondant lorsque vous survolez une pastille.",
    "messageLinkPill.viewMessage": "Voir le message",
    "messageLinkPill.viewMessageIn": "Voir le message cité dans {room}",
    "messageLinkPill.viewQuotedMessage": "Voir le message cité",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "Aucune donnée de synchronisation des plugins sur votre compte pour l'instant.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Les données de synchronisation de votre compte sont mal formées.",
    "pluginBoot.autoUpdateFailed":
        "Échec de la mise à jour automatique : {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "Identifiant de plugin incohérent : l'index indique « {entryId} », le manifeste déclare « {manifestId} »",
    "pluginPin.cannotInstallPluginWithIdIt":
        "Impossible d'installer le plugin « {manifestId} » : c'est un plugin intégré",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "Le plugin « {manifestId} » est déjà installé depuis un autre dépôt",

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "La référence du dépôt doit être une chaîne",
    "repo.repoReferenceCannotBeEmpty":
        "La référence du dépôt ne peut pas être vide",
    "repo.branchCannotBeEmpty": "La branche ne peut pas être vide",
    "repo.branchCannotContain": "La branche ne peut pas contenir « .. »",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Référence de dépôt invalide : segments de chemin en trop (pas /tree/<branche>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Référence de dépôt invalide : doit être propriétaire/dépôt",
    "repo.ownerCannotBeEmpty": "Le propriétaire ne peut pas être vide",
    "repo.invalidOwnerMustMatchAZa":
        "Propriétaire invalide : doit correspondre à [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "Le dépôt ne peut pas être vide",
    "repo.invalidRepoMustMatchAZa":
        "Dépôt invalide : doit correspondre à [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps":
        "Les dépôts hors de GitHub doivent utiliser https://",
    "repo.invalidRepoHost": "Adresse de serveur invalide",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Saisissez un dépôt (propriétaire/dépôt ou URL GitHub).",
    "repoList.thatIsTheOfficialRepoAlready":
        "C'est le dépôt officiel (déjà inclus).",
    "repoList.thatRepoIsAlreadyAdded": "Ce dépôt est déjà ajouté.",
    "repoList.enterACustomRepoUrl":
        "Saisissez l'adresse du dépôt, par exemple https://git.example.com/proprietaire/depot.",
    "repoList.notAGithubRepo":
        "Ce n'est pas un dépôt GitHub. Choisissez Autre pour les autres serveurs.",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "Impossible de charger les GIF – réessayez.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "Impossible de joindre KLIPY - réessayez.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "Vous ne pouvez pas partager votre position en direct dans ce salon.",
    "liveLocation.couldnTStartLiveLocation":
        "Impossible de démarrer la position en direct",
    "liveLocation.expired": "Expiré",
    "liveLocation.lessThanAMinuteLeft": "moins d'une minute restante",
    "liveLocation.minLeft": "{totalMin} min restantes",
    "liveLocation.hLeft": "{h} h restantes",
    "liveLocation.hMinLeft": "{h} h {m} min restantes",
    "liveLocation.justNow": "à l'instant",
    "liveLocation.sAgo": "il y a {floor} s",
    "liveLocation.minAgo": "il y a {floor} min",
    "liveLocation.hAgo": "il y a {floor} h",
    "liveLocation.n15Minutes": "15 minutes",
    "liveLocation.n1Hour": "1 heure",
    "liveLocation.n8Hours": "8 heures",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Échec de l'envoi",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Impossible de lire ce fichier.",
    "settings.thatFileIsnTAValid": "Ce fichier n'est pas une police valide.",
    "settings.fontCouldnTBeSavedOn":
        "La police n'a pas pu être enregistrée sur cet appareil.",
    "settings.themePresetRemovedRemotely":
        "Le thème personnalisé « {name} » a été supprimé sur un autre appareil.",
    "settings.cannotSaveAPresetWithBuilt":
        "Impossible d'enregistrer un préréglage avec un nom intégré : {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "Vous êtes hors ligne : le partage a été ajouté à la zone de saisie",
    "shareInbox.sendingTheShare": "Envoi du partage…",
    "shareInbox.couldnTSendTheShare": "Impossible d'envoyer le partage",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Une autre vérification doit d'abord se terminer. Réessayez.",
    "verification.waitingForTheOtherSideTo":
        "En attente de l'acceptation de l'autre partie…",
    "verification.acceptedSettingUpTheCheck":
        "Accepté - préparation de la vérification…",
    "verification.verifying": "Vérification…",
    "verification.sessionVerified": "Session vérifiée",
    "verification.userVerified": "Utilisateur vérifié",
    "verification.verificationCancelled": "Vérification annulée",
    "verification.verified": "Vérifié",
    "verification.unverified": "Non vérifié",
    "verification.signedByYou": "Signé par vous",
    "verification.notSignedByOwner": "Non signée par son propriétaire",
    "verification.verifyWithAnotherDevice": "Vérifier avec un autre appareil",
    "verification.useAnotherDevice": "Utiliser un autre appareil",
    "verification.couldNotSendVerificationRequest":
        "Impossible d'envoyer la demande de vérification",
    "verification.sessionNotKnownYet":
        "Cette session ne connaît pas encore l'autre. Patientez quelques secondes et réessayez, ou lancez la vérification depuis la nouvelle session.",
    "verification.accountHasNoIdentity":
        "Les clés de signature croisée de votre compte ne sont pas sur le serveur : vos autres sessions ne peuvent donc pas vérifier celle-ci. Ouvrez Paramètres > Sécurité et chiffrement sur la session où vous avez configuré la récupération : si elle propose d'envoyer vos clés, faites-le. Si vous n'avez jamais configuré la récupération, configurez-la sur n'importe quelle session.",
    "verification.sessionHasNoKeys":
        "Cette session n'a pas publié ses clés de chiffrement : elle ne peut donc ni être vérifiée ni recevoir de messages chiffrés. Déconnectez-la puis reconnectez-vous.",
    "verification.sessionKeysRejected":
        "Les clés de chiffrement de cette session ont été rejetées par celle-ci. Déconnectez-la puis reconnectez-vous.",
    "verification.identityChanged": "Identité modifiée",
    "verification.couldnTAcceptThisRequestTry":
        "Impossible d'accepter cette demande. Réessayez.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Impossible de charger le composant d'appel. Vérifiez votre connexion, puis rechargez la page pour réessayer.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Impossible de charger le composant d'appel. Vérifiez votre connexion, puis redémarrez Zam pour réessayer.",
    "voiceCall.rejoin": "Rejoindre",
    "voiceCall.rejoinVoicePrompt":
        "Vous étiez en appel vocal dans {room}. Rejoindre ?",
    "voiceCall.rejoinVideoPrompt":
        "Vous étiez en appel vidéo dans {room}. Rejoindre ?",
    "voiceCall.couldNotJoinTheVoiceCall":
        "Impossible de rejoindre l'appel vocal",
    "voiceCall.joinedWithoutAMicrophone":
        "Votre micro n'est pas disponible - vous pouvez quand même écouter et partager votre écran",
    "voiceCall.couldNotMuteYourMicrophone": "Impossible de couper votre micro",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Impossible de réactiver votre micro - vérifiez votre périphérique d'entrée",
    "voiceCall.connecting": "Connexion…",
    "voiceCall.startedSharing": "{name} partage son écran",
    "voiceCall.watch": "Regarder",
    "voiceCall.voiceConnected": "Vocal connecté",
    "voiceCall.reconnecting": "Reconnexion…",
    "voiceCall.gpuGivenUp":
        "Les graphismes ont planté à répétition, le GPU est donc désactivé jusqu’au redémarrage de Zam et la vidéo est encodée en logiciel.",
    "voiceCall.gpuRecovered":
        "Les graphismes ont redémarré, l’appel s’est donc reconnecté pour continuer à encoder la vidéo sur le GPU.",
    "voiceCall.gpuEncodeCrashed":
        "Le pilote graphique a planté pendant l'encodage de votre vidéo, Zam l'encode donc désormais en logiciel. Si votre partage d'écran s'est arrêté, relancez-le.",
    "voiceCall.restartZam": "Redémarrer Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "Vous avez été banni de ce salon - appel terminé",
    "voiceCall.youLeftThisRoomCallEnded":
        "Vous avez quitté ce salon - appel terminé",
    "voiceCall.youWereRemovedFromThisRoom":
        "Vous avez été retiré de ce salon - appel terminé",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Aucune version trouvée pour l'instant.",
    "update.githubApiError": "Erreur de l'API GitHub ({status}).",
    "update.staleBuild":
        "Cette version web ({current}) est plus ancienne que la dernière version ({latest}). Le serveur est peut-être encore en retard ; réessayez dans quelques minutes.",
    "update.couldNotReadTheLatestVersion":
        "Impossible de lire la dernière version.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword":
        "Saisissez votre mot de passe actuel.",
    "accountSecurity.enterANewPassword": "Saisissez un nouveau mot de passe.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "Le nouveau mot de passe doit comporter au moins 8 caractères.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "Le nouveau mot de passe doit être différent de l'actuel.",
    "accountSecurity.passwordsDoNotMatch":
        "Les mots de passe ne correspondent pas.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Désactivé - toujours notifier",
    "activeSession.n15Seconds": "15 secondes",
    "activeSession.n30Seconds": "30 secondes",
    "activeSession.n1Minute": "1 minute",
    "activeSession.n2Minutes": "2 minutes",
    "activeSession.n5Minutes": "5 minutes",
    "activeSession.n10Minutes": "10 minutes",
    "activeSession.n30Minutes": "30 minutes",
    "activeSession.enterANumberOfMinutes": "Saisissez un nombre de minutes.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Choisissez au moins 1 minute - utilisez la liste ci-dessus pour des durées plus courtes.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Choisissez {MAX_CUSTOM_GRACE_MINUTES} minutes (2 heures) ou moins.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Micro",
    "audioDevices.speaker": "Haut-parleur",
    "audioDevices.camera": "Caméra",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "Échec du chargement · Réessayer",
    "audioPlayback.clickToPlay": "Cliquez pour lire",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "La session a changé avant la fin de l'opération",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Utilisez un fichier de police .woff2, .ttf ou .otf.",
    "customFont.thatFontFileIsEmpty": "Ce fichier de police est vide.",
    "customFont.fontFileIsTooLargeMax":
        "Le fichier de police est trop volumineux (10 Mo max.).",
    "customFont.customFont": "Police personnalisée",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Inconnu",
    "deviceSessions.justNow": "À l'instant",
    "deviceSessions.desktopApp": "Application de bureau",
    "deviceSessions.on": "{client} sur {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {il y a # minute} other {il y a # minutes}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {il y a # heure} other {il y a # heures}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {il y a # jour} other {il y a # jours}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Écran",
    "displaySources.untitledWindow": "Fenêtre sans titre",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Impossible de déchiffrer - vous n'avez peut-être pas les clés de ce message.",
    "encryptionState.theSenderChoseNotToShare":
        "L'expéditeur a choisi de ne pas partager les clés de ce message.",
    "encryptionState.theSenderDidNotShareThe":
        "L'expéditeur n'a pas partagé les clés car cet appareil n'est pas vérifié. Vérifiez cet appareil pour lire ce type de messages.",
    "encryptionState.senderDeviceNotCrossSigned":
        "L'appareil de l'expéditeur n'est pas signé de manière croisée par son propriétaire, ce message est donc masqué. Demandez-lui de vérifier cette session.",
    "encryptionState.senderDeviceUnknown":
        "Ce message ne peut être associé à aucun appareil connu de l'expéditeur, il est donc masqué.",
    "encryptionState.senderIdentityChanged":
        "L'identité de l'expéditeur a changé depuis que vous l'avez vérifié, ce message est donc masqué. Vérifiez-le à nouveau pour le lire.",
    "encryptionState.historicalNoBackup":
        "Ce message a été envoyé avant la connexion de cet appareil, et il n'existe aucune sauvegarde des clés pour le restaurer.",
    "encryptionState.historicalBackupUnconfigured":
        "Ce message a été envoyé avant la connexion de cet appareil. Saisissez votre clé de récupération pour le restaurer depuis la sauvegarde des clés.",
    "encryptionState.historicalWorkingBackup":
        "Ce message a été envoyé avant la connexion de cet appareil et n'a pas été trouvé dans votre sauvegarde des clés.",
    "encryptionState.historicalNotJoined":
        "Ce message a été envoyé alors que vous n'étiez pas dans le salon.",
    "encryptionState.encryptedMessage": "🔒 Message chiffré",
    "encryptionState.decryptingMessage": "Déchiffrement du message...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "Le chiffrement de ce message n'a pas pu être entièrement vérifié.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Chiffré par un utilisateur non vérifié.",
    "eventShield.encryptedByADeviceNotVerified":
        "Chiffré par un appareil non vérifié par son propriétaire.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Chiffré par un appareil inconnu ou supprimé.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "L'authenticité de ce message chiffré ne peut pas être garantie sur cet appareil.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "L'expéditeur était vérifié, mais a changé d'identité.",
    "eventShield.keySharedBy":
        "{user} a partagé avec vous la clé de ce message, son expéditeur ne peut donc pas être confirmé.",
    "eventShield.theSenderDoesnTMatchThe":
        "L'expéditeur ne correspond pas au propriétaire de l'appareil qui a envoyé ce message.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Un statut nécessite à la fois un émoji et du texte.",
    "extendedProfile.inACall": "En appel",
    "extendedProfile.inACallForMin": "En appel depuis {minutes} min",
    "extendedProfile.inACallForH": "En appel depuis {hours} h",
    "extendedProfile.other": "Autre",
    "extendedProfile.atMostLinks": "{MAX_CONNECTIONS} liens au maximum.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Les liens doivent être des adresses http, https, mailto ou matrix.",
    "extendedProfile.inACallForHMin": "En appel depuis {hours} h {minutes} min",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "La localisation nécessite une connexion sécurisée (HTTPS) - ouvrez l'application en https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "L'autorisation de localisation a été refusée - vérifiez les autorisations du site.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Votre position est indisponible (localisation désactivée ou pas de signal GPS).",
    "geoErrors.timedOutGettingYourLocation":
        "Délai dépassé pour obtenir votre position.",
    "geoErrors.couldnTGetYourLocation": "Impossible d'obtenir votre position.",
    "geoErrors.locationIsnTAvailableInThis":
        "La localisation n'est pas disponible dans ce navigateur.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "La localisation n'est pas disponible sur cet appareil.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Disponible uniquement pour les salons d'un espace",
    "joinRules.thisRoomSVersionDoesnT":
        "La version de ce salon ne prend pas en charge l'accès restreint à un espace",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Préparation…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Récupération de votre historique chiffré…",
    "keyBackup.restoringYourEncryptedHistory":
        "Restauration de votre historique chiffré…",
    "keyBackup.restoringOfKeys":
        "Restauration de {successes} clés sur {total}…",
    "keyBackup.restoringInBackground":
        "Chaque clé déverrouille un lot de vos anciens messages. Vous pouvez continuer à utiliser Zam : tout message ouvert récupère sa clé immédiatement, le reste se termine en arrière-plan.",
    "keyBackup.restoreFailed":
        "Impossible de restaurer toutes les clés de votre sauvegarde. Les messages que vous ouvrez récupéreront quand même leurs clés.",
    "keyBackup.noEncryptedHistoryToRestore":
        "Aucun historique chiffré à restaurer",
    "keyBackup.restored":
        "{count, plural, one {# clé restaurée} other {# clés restaurées}}",
    "keyBackup.ofKeysRestored": "{imported} clés sur {total} restaurées",
    "keyBackup.notSetUp": "Non configurée",
    "keyBackup.notTrusted": "Non approuvée",
    "keyBackup.notConnected": "Non connectée",
    "keyBackup.on": "Activée",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "L'historique des messages chiffrés n'est pas sauvegardé. Configurez la récupération pour le protéger.",
    "keyBackup.aBackupExistsOnTheServer":
        "Une sauvegarde existe sur le serveur, mais cette session ne lui fait pas encore confiance.",
    "keyBackup.aBackupExistsButThisSession":
        "Une sauvegarde existe, mais cette session n'y est pas connectée. Saisissez votre clé de récupération pour restaurer votre historique.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "L'historique des messages est sauvegardé (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "L'historique des messages est sauvegardé.",
    "keyBackup.noKeysBackedUpYet": "Aucune clé sauvegardée pour l'instant",
    "keyBackup.backedUp":
        "{count, plural, one {# clé sauvegardée} other {# clés sauvegardées}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# clé restant à envoyer} other {# clés restant à envoyer}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Tout ce qui se trouve dans cette session est sauvegardé",
    "keyBackup.notSet": "Non défini",
    "keyExportSettings.exportOrImportRoomKeys":
        "Exporter ou importer les clés de salon",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Un fichier de clés permet à une autre appli Matrix, ou à une nouvelle session, de lire votre historique de messages chiffré. Conservez le fichier et sa phrase secrète en lieu sûr : quiconque possède les deux peut lire vos messages.",
    "keyExportSettings.export": "Exporter",
    "keyExportSettings.import": "Importer",
    "keyExportSettings.passphrase": "Phrase secrète",
    "keyExportSettings.confirmPassphrase": "Confirmer la phrase secrète",
    "keyExportSettings.passphrasesDontMatch":
        "Les phrases secrètes ne correspondent pas",
    "keyExportSettings.exportKeys": "Exporter les clés",
    "keyExportSettings.exporting": "Exportation…",
    "keyExportSettings.exported":
        "{count, plural, one {# clé exportée} other {# clés exportées}}",
    "keyExportSettings.couldNotExportYourKeys":
        "Impossible d'exporter vos clés",
    "keyExportSettings.keyFile": "Fichier de clés",
    "keyExportSettings.importKeys": "Importer les clés",
    "keyExportSettings.wrongPassphrase":
        "Phrase secrète incorrecte, ou le fichier a été modifié",
    "keyExportSettings.notAKeyFile":
        "Ce n'est pas un fichier de clés, ou il est endommagé",
    "keyExportSettings.newerFormat":
        "Ce fichier de clés a été créé par une appli plus récente et ne peut pas être lu ici",
    "keyExportSettings.couldNotImportTheKeys": "Impossible d'importer les clés",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty": "Le mot-clé ne peut pas être vide",
    "keywordRules.keywordCannotStartWith":
        "Un mot-clé ne peut pas commencer par « . »",
    "keywordRules.youAlreadyHaveARuleFor":
        "Vous avez déjà une règle pour ce mot-clé",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Message de {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# nouveau message de {sender}} other {# nouveaux messages de {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# nouveau message} other {# nouveaux messages}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Impossible d'arrêter le partage de votre position en direct - elle reste visible dans ce salon. Utilisez « Réessayer l'arrêt » pour réessayer.",
    "liveShareStop.stopping": "Arrêt…",
    "liveShareStop.stillSharingCouldnTStop":
        "Toujours en partage - arrêt impossible",
    "liveShareStop.youReAlreadySharingYourLive":
        "Vous partagez déjà votre position en direct dans ce salon.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Votre dernier partage de position en direct ici n'est pas encore arrêté - arrêtez-le depuis la bannière du salon avant d'en commencer un nouveau.",
    "liveShareStop.stop": "Arrêter",
    "liveShareStop.retryStop": "Réessayer l'arrêt",

    // src/lib/utils/location.ts
    "location.location": "Position",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} sur {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Sélectionner des messages",
    "messageActionsMenu.edit": "Modifier",
    "messageActionsMenu.unpin": "Désépingler",
    "messageActionsMenu.pin": "Épingler",
    "messageActionsMenu.copyLink": "Copier le lien du message",
    "messageActionsMenu.copyLinkAddress": "Copier l'adresse du lien",
    "messageActionsMenu.openLink": "Ouvrir le lien",
    "messageActionsMenu.copyImage": "Copier l'image",
    "messageActionsMenu.saveImage": "Enregistrer l'image",
    "messageActionsMenu.couldnTCopyImage": "Impossible de copier l'image",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Impossible de copier l'adresse du lien",
    "messageActionsMenu.viewReactions": "Voir les réactions",
    "messageActionsMenu.markUnread": "Marquer comme non lu",
    "messageActionsMenu.couldNotMarkUnread":
        "Impossible de marquer comme non lu",
    "messageActionsMenu.report": "Signaler",
    "messageSelection.count": "{count} sélectionné(s)",
    "messageSelection.exit": "Annuler la sélection",
    "messageSelection.toolbar": "Sélection de messages",
    "messageSelection.copied":
        "{count, plural, one {# message copié} other {# messages copiés}}",
    "messageSelection.copyFailed":
        "Impossible de copier les messages sélectionnés",
    "messageSelection.confirmDelete":
        "{count, plural, one {Supprimer # message ? Cette action est irréversible.} other {Supprimer # messages ? Cette action est irréversible.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# d'entre eux ne peut pas être supprimé par vous et sera ignoré.} other {# d'entre eux ne peuvent pas être supprimés par vous et seront ignorés.}}",
    "messageSelection.deleted":
        "{count, plural, one {# message supprimé} other {# messages supprimés}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {Impossible de supprimer # message} other {Impossible de supprimer # messages}}",
    "messageSelection.skipped":
        "{count, plural, one {# message que vous ne pouvez pas supprimer a été ignoré} other {# messages que vous ne pouvez pas supprimer ont été ignorés}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Police du système",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "L'accès au micro est bloqué - autorisez-le dans votre navigateur ou les réglages système pour parler",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam ne peut pas utiliser le micro.",
    "micErrorMessage.allowInSettings": "Autoriser dans les réglages",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "Aucun micro trouvé - branchez-en un ou choisissez un autre périphérique d'entrée pour parler",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Impossible d'ouvrir votre micro - une autre application l'utilise peut-être",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Saisissez un niveau de pouvoir",
    "mutePowerLevel.mustBeAWholeNumber": "Doit être un nombre entier",
    "mutePowerLevel.useToMute": "Utilisez {MUTE_POWER_LEVEL} pour rendre muet",
    "mutePowerLevel.youCanTSetALevel":
        "Vous ne pouvez pas définir un niveau supérieur au vôtre ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Répondre",
    "notifActions.reply2": "Répondre…",
    "notifActions.markAsRead": "Marquer comme lu",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "a envoyé un message",
    "notificationPrivacy.sentAnUpdate": "a envoyé une mise à jour",
    "notificationPrivacy.newMessage": "Nouveau message",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Les notifications sont bloquées : les appels entrants ne vous alerteront pas quand cette fenêtre est masquée. Débloquez les notifications dans les paramètres système.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Ce navigateur ne peut pas afficher d'alertes d'appel quand la fenêtre est masquée.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Cet appareil ne peut pas afficher les alertes d'appel lorsque Zam est masqué.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Ajoutez une question.",
    "pollContent.addAtLeastTwoOptions": "Ajoutez au moins deux options.",
    "pollContent.atMostOptions": "{MAX_ANSWERS} options au maximum.",
    "pollContent.invalidNumberOfSelections": "Nombre de choix invalide.",
    "pollContent.thePollHasEnded": "Le sondage est terminé.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Saisissez un niveau de pouvoir",
    "powerLevels.mustBeAWholeNumber": "Doit être un nombre entier",
    "powerLevels.mustBe0OrHigher": "Doit être supérieur ou égal à 0",
    "powerLevels.youCanTSetALevel":
        "Vous ne pouvez pas définir un niveau supérieur au vôtre ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "En ligne",
    "presence.away": "Absent",
    "presence.offline": "Hors ligne",
    "presence.seenAsOnlineWhileTheApp":
        "Affiché en ligne pendant que l'application se synchronise",
    "presence.shownAsIdleToOtherUsers":
        "Affiché comme absent aux autres utilisateurs",
    "presence.doNotDisturb": "Ne pas déranger",
    "presence.doNotDisturbDescription":
        "Coupe les notifications et les appels sur tous vos appareils",
    "presence.invisible": "Invisible",
    "presence.invisibleHidesActivity":
        "Invisible masque aussi vos accusés de lecture et votre saisie aux autres.",
    "presence.unsupportedByServer":
        "Ce serveur ne prend pas en charge la présence, il n'y a donc aucun statut à définir.",
    "presence.shareViaProfile": "Partager mon statut via mon profil",
    "presence.shareViaProfileDescription":
        "La présence est désactivée sur ce serveur. Zam peut publier votre statut dans un champ du profil. Les autres utilisateurs de Zam le verront, comme toute personne pouvant lire votre profil.",
    "presence.appearOfflineToOtherUsers":
        "Apparaître hors ligne aux autres utilisateurs",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "Votre serveur d'accueil n'a pas de règle de notification « {label} » ; elle n'a donc pas pu être modifiée.",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "Votre serveur d'accueil a refusé la modification des notifications « {label} ».",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "Les notifications « {label} » n'ont pas changé sur votre serveur d'accueil.",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "Impossible d'enregistrer les notifications « {label} ». Vérifiez votre connexion et réessayez.",

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(aucune URL de passerelle)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Saisissez une phrase secrète.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Utilisez au moins {MIN_PASSPHRASE_LENGTH} caractères.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Impossible d'envoyer le signalement",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Saisissez une adresse.",
    "roomAliases.addressesCannotContainSpaces":
        "Les adresses ne peuvent pas contenir d'espaces.",
    "roomAliases.addressesCannotContain":
        "Les adresses ne peuvent pas contenir « : ».",
    "roomAliases.addressesCannotContain2":
        "Les adresses ne peuvent pas contenir « # ».",
    "roomAliases.addressesCannotContainControlCharacters":
        "Les adresses ne peuvent pas contenir de caractères de contrôle.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "L'adresse est trop longue ({MAX_ALIAS_LENGTH} caractères max.).",
    "roomAliases.thatAddressAlreadyExists": "Cette adresse existe déjà.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "le serveur a refusé la modification",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "Le salon a été créé, mais son ajout à l'espace a échoué : {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "Le message direct a été créé, mais son enregistrement dans votre liste de messages directs a échoué : {detailSentence} Il peut apparaître comme un salon normal jusqu'à une nouvelle tentative.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "Le salon a été créé, mais son ajout à l'espace n'est pas encore confirmé - il est peut-être encore en cours d'enregistrement. Réessayez si le salon n'apparaît pas dans l'espace.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "Le message direct a été créé, mais son enregistrement dans votre liste de messages directs n'est pas encore confirmé - il est peut-être encore en cours. Réessayez s'il n'apparaît pas dans votre liste.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted": "Ce salon est déjà chiffré.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Il faut le niveau de pouvoir {required} pour activer le chiffrement.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "Vous avez déjà un message direct non chiffré avec cet utilisateur. Le chiffrement ne peut pas être ajouté automatiquement - ouvrez-le et activez-le depuis les paramètres de sécurité du salon.",
    "roomEncryption.enableEncryptionWarning":
        "Une fois activé, le chiffrement ne peut plus être désactivé. Tout le monde aura besoin d'un client compatible pour lire les nouveaux messages.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Fils",
    "roomHeaderMenu.pinnedMessages": "Messages épinglés",
    "roomHeaderMenu.notificationsInbox": "Boîte des notifications",
    "roomHeaderMenu.mediaAndFiles": "Médias et fichiers",
    "roomHeaderMenu.memberList": "Liste des membres",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Image",
    "roomMedia.video": "Vidéo",
    "roomMedia.file": "Fichier",
    "roomMedia.audio": "Audio",
    "roomMedia.kb": "{toFixed} Ko",
    "roomMedia.mb": "{toFixed} Mo",
    "roomMedia.gb": "{toFixed} Go",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "Général",
    "roomSettingsNav.access": "Accès",
    "roomSettingsNav.security": "Sécurité",
    "roomSettingsNav.permissions": "Autorisations",
    "roomSettingsNav.members": "Membres",
    "roomSettingsNav.emotes": "Émotes",
    "roomSettingsNav.rooms": "Salons",
    "roomSettingsNav.mentionGroups": "Groupes de mentions",
    "roomSettings.perm.mentionGroups": "Gérer les groupes de mentions",
    "mentionGroups.description":
        "Écrire @nom dans un message notifie tous les membres du groupe. Les groupes créés dans un espace fonctionnent dans chaque salon de cet espace.",
    "mentionGroups.create": "Nouveau groupe",
    "mentionGroups.name": "Nom",
    "mentionGroups.namePlaceholder": "p. ex. modérateurs",
    "mentionGroups.handle": "Mentionner avec @{handle}",
    "mentionGroups.members": "Membres",
    "mentionGroups.addMember": "Ajouter",
    "mentionGroups.searchMembers":
        "Rechercher des membres ou saisir un identifiant Matrix",
    "mentionGroups.memberCount":
        "{count, plural, one {# membre} other {# membres}}",
    "mentionGroups.empty": "Aucun groupe de mentions pour l'instant.",
    "mentionGroups.inheritedHeading": "Depuis les espaces parents",
    "mentionGroups.inheritedFrom": "Depuis {space}",
    "mentionGroups.overridden": "Remplacé par le groupe de ce salon",
    "mentionGroups.save": "Enregistrer",
    "mentionGroups.delete": "Supprimer",
    "mentionGroups.cancel": "Annuler",
    "mentionGroups.edit": "Modifier",
    "mentionGroups.removeMember": "Retirer {name}",
    "mentionGroups.deleteConfirm": "Supprimer le groupe @{handle} ?",
    "mentionGroups.saveFailed":
        "Impossible d'enregistrer le groupe de mentions",
    "mentionGroups.deleteFailed":
        "Impossible de supprimer le groupe de mentions",
    "mentionGroups.invalidName": "Utilisez des lettres, des chiffres, - ou _",
    "mentionGroups.reservedName": "Ce nom est réservé",
    "mentionGroups.duplicate": "Un groupe portant ce nom existe déjà ici",
    "mentionGroups.noPermission":
        "Vous n'avez pas la permission de modifier les groupes de mentions ici.",
    "mentionGroups.suggestion":
        "Groupe, {count, plural, one {# membre} other {# membres}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "État du salon non vérifié",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Certaines informations de ce salon (rôles, membres et autorisations) ont été récupérées directement depuis le serveur et n'ont pas été confirmées par la synchronisation ; elles peuvent donc être inexactes. Les actions restent appliquées par le serveur, quoi qu'il soit affiché ici.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "La version de salon recommandée par le serveur n'est pas disponible.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Ce salon est déjà à la dernière version (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "Vous n'avez pas l'autorisation de mettre à niveau ce salon.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Enregistré dans Téléchargements",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Impossible de lire l'état du chiffrement de ce compte. Rien ici n'est fiable tant qu'il n'est pas chargé - ne configurez ni ne réinitialisez la récupération pour l'instant.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "Le chiffrement n'est pas encore prêt dans cette session. Rechargez si cela persiste.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "Le chiffrement n'est pas encore prêt sur cette session. Redémarrez Zam si cela persiste.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "La liste d'autorisation est vide, ce qui empêche tous les serveurs de fédérer.",
    "serverAcl.denyListContainsWhichBansAll":
        "La liste de refus contient *, ce qui bannit tous les serveurs.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Cette configuration bannit votre propre serveur ({ownServerName}), ce qui cassera la fédération.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Signature croisée (E2EE)",
    "serverCapabilities.privateReadReceipts": "Accusés de lecture privés",
    "serverCapabilities.threadedRelations": "Relations en fils",
    "serverCapabilities.spaceSummaries": "Résumés d'espaces",
    "serverCapabilities.busyPresence": "Présence « occupé »",
    "serverCapabilities.dehydratedDevices": "Appareils déshydratés",
    "serverCapabilities.filterPublicRoomsByType":
        "Filtrer les salons publics par type",
    "serverCapabilities.authenticatedMedia": "Médias authentifiés",
    "serverCapabilities.intentionalMentions": "Mentions intentionnelles",
    "serverCapabilities.slidingSyncSimplified":
        "Synchronisation glissante (simplifiée)",
    "serverCapabilities.sharedRoomsWithAUser":
        "Salons partagés avec un utilisateur",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Compte",
    "settingsNav.securitySessions": "Sécurité et sessions",
    "settingsNav.privacySafety": "Confidentialité et sécurité",
    "settingsNav.app": "Application",
    "settingsNav.appearance": "Apparence",
    "settingsNav.messagesMedia": "Messages et médias",
    "settingsNav.voiceVideo": "Voix et vidéo",
    "settingsNav.emotes": "Émotes",
    "settingsNav.advanced": "Avancé",
    "settingsNav.general": "Général",
    "settingsNav.plugins": "Plugins",
    "settingsNav.server": "Serveur",
    "settingsNav.about": "À propos",
    "settingsNav.debug": "Débogage",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Nom d'affichage",
    "settingsSearch.avatar": "Avatar",
    "settingsSearch.presence": "Présence",
    "settingsSearch.changePassword": "Changer le mot de passe",
    "settingsSearch.logOut": "Se déconnecter",
    "settingsSearch.deactivateAccount": "Désactiver le compte",
    "settingsSearch.sessions": "Sessions",
    "settingsSearch.encryptNewDirectMessages":
        "Chiffrer les nouveaux messages directs",
    "settingsSearch.onlySendToVerifiedDevices":
        "N'envoyer qu'aux appareils vérifiés",
    "settingsSearch.setUpRecovery": "Configurer la récupération",
    "settingsSearch.restoreMessageHistory":
        "Restaurer l'historique des messages",
    "settingsSearch.verifyThisSession": "Vérifier cette session",
    "settingsSearch.rightAlignMyMessages": "Aligner mes messages à droite",
    "settingsSearch.showWhenIAmInA": "Indiquer quand je suis en appel",
    "settingsSearch.showNameColours": "Afficher les couleurs des noms",
    "settingsSearch.floatingComposer": "Zone de saisie flottante",
    "settingsSearch.highlightMentions": "Surligner les mentions",
    "settingsSearch.textSize": "Taille du texte",
    "settingsSearch.font": "Police",
    "settingsSearch.themePresets": "Préréglages de thème",
    "settingsSearch.importExportTheme": "Importer / exporter un thème",
    "settingsSearch.timeFormat": "Format de l'heure",
    "settingsSearch.dateFormat": "Format de la date",
    "settingsSearch.showMatrixIds": "Afficher les identifiants Matrix",
    "settingsSearch.showJoinEvents": "Afficher les arrivées",
    "settingsSearch.hideReadOnlyJoins":
        "Masquer les arrivées des personnes qui ne peuvent pas écrire",
    "settingsSearch.showLeaveEvents": "Afficher les départs",
    "settingsSearch.readReceiptAvatars": "Avatars des accusés de lecture",
    "settingsSearch.linkPreviews": "Aperçus des liens",
    "settingsSearch.gifPickerMedia": "Médias du sélecteur de GIF",
    "settingsSearch.linkPreviewMedia": "Médias des aperçus de liens",
    "settingsSearch.autoplayGifVideos": "Lecture automatique des vidéos GIF",
    "settingsSearch.pauseVideosOffScreen":
        "Mettre en pause les vidéos hors écran",
    "settingsSearch.sendVideosThatStreamFaster":
        "Envoyer des vidéos qui démarrent plus vite",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Envoyer des photos qui s'affichent plus vite",
    "settingsSearch.removeLocationAndMetadata":
        "Supprimer la position et les autres métadonnées des envois",
    "settingsSearch.sendGifsAsGifv": "Envoyer les GIF sous forme de vidéos GIF",
    "settingsSearch.hideRecentEmoji":
        "Masquer la section des émojis récemment utilisés",
    "settingsSearch.recentEmojiCount": "Nombre d'emoji récents",
    "settingsSearch.quickReactions": "Réactions rapides",
    "settingsSearch.midiSoundBank": "Banque de sons MIDI",
    "settingsSearch.holdToOpenMessageMenu":
        "Maintenir pour ouvrir le menu du message",
    "settingsSearch.checkSpelling": "Vérifier l'orthographe",
    "settingsSearch.gifDefaultTab": "Onglet GIF par défaut",
    "settingsSearch.minimiseToTrayOnClose":
        "Réduire dans la zone de notification à la fermeture",
    "settingsSearch.runAtStartup": "Lancer au démarrage",
    "settingsSearch.startMinimized":
        "Démarrer réduit dans la zone de notification",
    "settingsSearch.proxy": "Proxy",
    "settingsSearch.reduceMotion": "Réduire les animations",
    "settingsSearch.hideMutedUnread":
        "Masquer les points de non-lus des salons en sourdine",
    "settingsSearch.splitHomeDms": "Séparer les messages privés de l'accueil",
    "settingsSearch.homeAllRooms":
        "Afficher toutes les discussions dans l'accueil",
    "settingsSearch.keepRoomListOpen": "Garder la liste des salons ouverte",
    "settingsSearch.roomListStyle": "Style de la liste des salons",
    "settingsSearch.customEmotes": "Émotes personnalisées",
    "settingsSearch.pushNotificationsPermission":
        "Autorisation des notifications push",
    "settingsSearch.notificationSound": "Son des notifications",
    "settingsSearch.taskbarFlash": "Clignotement de la barre des tâches",
    "settingsSearch.popUpNotifications": "Notifications contextuelles",
    "settingsSearch.quietOnMyOtherDevices": "Silence sur mes autres appareils",
    "settingsSearch.privateReadReceipts": "Accusés de lecture privés",
    "settingsSearch.hideMessageTextInNotifications":
        "Masquer le texte des messages dans les notifications",
    "settingsSearch.notificationRules": "Règles de notification",
    "settingsSearch.keywordHighlights": "Mots-clés surlignés",
    "settingsSearch.inputDevice": "Périphérique d'entrée",
    "settingsSearch.outputDevice": "Périphérique de sortie",
    "settingsSearch.camera": "Caméra",
    "settingsSearch.noiseSuppression": "Suppression du bruit",
    "settingsSearch.echoCancellation": "Annulation de l'écho",
    "settingsSearch.autoGainControl": "Contrôle automatique du gain",
    "settingsSearch.normalizeVoices": "Égaliser le volume des voix",
    "settingsSearch.normalizeSoundboard":
        "Égaliser le volume de la table de sons",
    "settingsSearch.shareVocalCut":
        "Garder les voix claires par-dessus le son partagé",
    "settingsSearch.mirrorMyCamera": "Afficher ma caméra en miroir",
    "settingsSearch.videoCodec": "Codec vidéo",
    "settingsSearch.noiseSuppressionGpu": "Accélération GPU",
    "settingsSearch.adaptiveStream": "Qualité vidéo adaptative",
    "settingsSearch.callVolume": "Volume des appels",
    "settingsSearch.customJoinSounds": "Jouer les sons d'arrivée des autres",
    "settingsSearch.yourJoinSound": "Ton son d'arrivée",
    "settingsSearch.playCallSounds": "Jouer les sons des appels",
    "settingsSearch.ringForIncomingDmCalls":
        "Sonner pour les appels en message direct",
    "settingsSearch.blockedUsers": "Utilisateurs bloqués",
    "settingsSearch.hiddenStickerSenders": "Expéditeurs d'autocollants masqués",
    "settingsSearch.serverCapabilities": "Capacités du serveur",
    "settingsSearch.plugins": "Plugins",
    "settingsSearch.pluginRepositories": "Dépôts de plugins",
    "settingsSearch.syncPlugins": "Synchroniser les plugins",
    "settingsSearch.checkForUpdates": "Rechercher des mises à jour",
    "settingsSearch.clearCache": "Vider le cache",
    "settingsSearch.showAllEvents": "Afficher tous les événements",
    "settingsSearch.orderHints": "Indications d'ordre des messages",
    "settingsSearch.disableGallerySend": "Ne pas envoyer de galeries",
    "settingsSearch.preUploadAttachments":
        "Téléverser les pièces jointes avant l'envoi",
    "settingsSearch.lowMemoryDecoding":
        "Décodage des photos économe en mémoire",
    "settingsSearch.stickyCallMembership": "Appartenance aux appels en sticky",
    "settingsSearch.pushDiagnostics": "Diagnostic des notifications push",
    "settingsSearch.desktopPush": "Notifications quand Zam est fermé",
    "settingsSearch.pushRoute": "Trajet des pushs (qui peut les voir)",
    "settingsSearch.pushService": "Service push (UnifiedPush / Firebase)",
    "settingsSearch.language": "Langue",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Créer un sondage",
    "slashCommands.shareYourLocation": "Partager votre position",
    "slashCommands.joinARoomByAddress": "Rejoindre un salon par adresse",
    "slashCommands.leaveTheCurrentRoom": "Quitter le salon actuel",
    "slashCommands.inviteAUserToThisRoom":
        "Inviter un utilisateur dans ce salon",
    "slashCommands.setTheRoomTopic": "Définir le sujet du salon",
    "slashCommands.removeAUserFromThisRoom":
        "Retirer un utilisateur de ce salon",
    "slashCommands.userServerReason": "<@user:server> [motif]",
    "slashCommands.banAUserFromThisRoom": "Bannir un utilisateur de ce salon",
    "slashCommands.setYourDisplayName": "Définir votre nom d'affichage",
    "slashCommands.displayName": "<nom d'affichage>",
    "slashCommands.setAUserSPowerLevel":
        "Définir le niveau de pouvoir d'un utilisateur",
    "slashCommands.userServerLevel": "<@user:server> [niveau]",
    "slashCommands.resetAUserSPowerLevel":
        "Rétablir le niveau de pouvoir par défaut d'un utilisateur",
    "slashCommands.discardSession":
        "Utiliser une nouvelle clé de salon pour votre prochain message, si on ne peut pas lire les vôtres",
    "slashCommands.usage": "Utilisation : /{name} {argHint}",
    "slashCommands.usage2": "Utilisation : /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Connecté",
    "syncStatus.reconnecting": "Reconnexion…",
    "syncStatus.connectionError": "Erreur de connexion",
    "syncStatus.offline": "Hors ligne",
    "syncStatus.connecting": "Connexion…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Accent",
    "themePalette.background": "Arrière-plan",
    "themePalette.secondaryBackground": "Arrière-plan secondaire",
    "themePalette.tertiaryBackground": "Arrière-plan tertiaire",
    "themePalette.hoverBackground": "Arrière-plan au survol",
    "themePalette.selectedBackground": "Arrière-plan sélectionné",
    "themePalette.primaryText": "Texte principal",
    "themePalette.secondaryText": "Texte secondaire",
    "themePalette.mutedText": "Texte atténué",
    "themePalette.danger": "Danger",
    "themePalette.positive": "Positif",
    "themePalette.mentionHighlight": "Surlignage des mentions",
    "themePalette.link": "Lien",
    "themePalette.warning": "Avertissement",
    "themePalette.onlineStatus": "Statut en ligne",
    "themePalette.idleStatus": "Statut absent",
    "themePalette.doNotDisturbStatus": "Statut ne pas déranger",
    "themePalette.offlineStatus": "Statut hors ligne",
    "themePalette.divider": "Séparateur",
    "themePalette.spoilerBackground": "Arrière-plan des spoilers",
    "themePalette.ownMessageBubble": "Bulle de mes messages",
    "themePalette.primaryTextOnBackground":
        "Texte principal sur l'arrière-plan",
    "themePalette.secondaryTextOnBackground":
        "Texte secondaire sur l'arrière-plan",
    "themePalette.mutedTextOnTertiaryBackground":
        "Texte atténué sur l'arrière-plan tertiaire",
    "themePalette.whiteTextOnAccentButtons":
        "Texte blanc sur les boutons d'accent",
    "themePalette.whiteTextOnDangerButtons":
        "Texte blanc sur les boutons de danger",
    "themePalette.whiteTextOnOwnBubble": "Texte blanc sur ma bulle",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (copie)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(aucun aperçu)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "Vous n'avez pas l'autorisation d'inviter des personnes dans ce salon.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Votre serveur d'accueil n'a pas de serveur d'identité : les invitations par e-mail sont indisponibles.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Hier à {time}",
    "timeFormat.today": "Aujourd'hui",
    "timeFormat.yesterday": "Hier",
    "timeFormat.separatorDatePattern": "EEEE d MMMM yyyy",
    "timeFormat.monthDayPattern": "d MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Recherche de mises à jour…",
    "updateStatus.youReOnTheLatestVersion":
        "Vous utilisez la dernière version{versionSuffix}",
    "updateStatus.checkForUpdates": "Rechercher des mises à jour",
    "updateStatus.updateAvailable": "Mise à jour disponible{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "La mise à jour{versionSuffix} ne s'est pas installée la dernière fois",
    "updateStatus.downloadInstall": "Télécharger et installer",
    "updateStatus.downloadingV": "Téléchargement de la v{version}",
    "updateStatus.downloadingUpdate": "Téléchargement de la mise à jour",
    "updateStatus.updateReadyInstall":
        "Mise à jour prête{versionSuffix} - Installer",
    "updateStatus.install": "Installer",
    "updateStatus.updateReadyRestartToApply":
        "Mise à jour prête{versionSuffix} - redémarrez pour l'appliquer",
    "updateStatus.restartToApply": "Redémarrer pour appliquer",
    "updateStatus.reopenToApply":
        "Mise à jour installée{versionSuffix}. Quittez Zam et rouvrez-le pour terminer",
    "updateStatus.updateReadyReloadToApply":
        "Mise à jour prête{versionSuffix} - recharger pour appliquer",
    "updateStatus.reloadToApply": "Recharger pour appliquer",
    "updateStatus.aNewVersionIsAvailable":
        "Une nouvelle version est disponible{versionSuffix}",
    "updateStatus.openReleasePage": "Ouvrir la page de la version",
    "updateStatus.flatpakManualUpdate":
        "Mise à jour disponible{versionSuffix}. Installez-la depuis votre logithèque ou avec flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Mise à jour disponible{versionSuffix}. Elle demande de nouvelles autorisations, que Flatpak n'accorde que via votre logithèque ou flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Mise à jour disponible{versionSuffix}. Les mises à jour automatiques Flatpak ont été refusées ; installez-la depuis votre logithèque ou avec flatpak update",
    "updateStatus.flatpakNoPortal":
        "Mise à jour disponible{versionSuffix}. Cette version de Flatpak ne peut pas mettre à jour les applis elle-même ; installez-la depuis votre logithèque ou avec flatpak update",
    "updateStatus.packageManagerUpdate":
        "Mise à jour disponible{versionSuffix}. Mettez-la à jour avec {manager}",
    "updateStatus.updateCheckFailed": "Échec de la recherche de mises à jour",
    "updateStatus.checkForUpdatesToInstallThe":
        "Recherchez des mises à jour pour installer la dernière version.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} Mo",
    "uploadLimits.kb": "{round} Ko",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "« {fileName} » dépasse la limite d'envoi du serveur ({formatByteLimit})",

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Demande de vérification envoyée",
    "verificationMessage.waitingForThemToAccept":
        "En attente de son acceptation…",
    "verificationMessage.noLongerPending": "N'est plus en attente",
    "verificationMessage.wantsToVerify":
        "{senderName} souhaite effectuer une vérification",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Comparez les émojis pour confirmer qu'il s'agit bien de cette personne",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} a envoyé une demande de vérification",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Vérification du chiffrement…",
    "verificationStatus.encryptionUnavailable": "Chiffrement indisponible",
    "verificationStatus.statusUnavailable": "État indisponible",
    "verificationStatus.verified": "Vérifiée",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Cette session est vérifiée et le chiffrement est entièrement configuré.",
    "verificationStatus.notSetUp": "Non configuré",
    "verificationStatus.recoveryNotSetUp": "Récupération non configurée",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Configurez le chiffrement pour sécuriser vos messages sur tous vos appareils.",
    "verificationStatus.setUp": "Configurer",
    "verificationStatus.encryptionSetupIncomplete":
        "Configuration du chiffrement incomplète",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Cette session est vérifiée, mais la configuration du chiffrement est incomplète.",
    "verificationStatus.finishSetup": "Terminer la configuration",
    "verificationStatus.unverified": "Non vérifiée",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Cette session n'est pas encore vérifiée.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Lien copié",

    // src/routes/+page.svelte
    "rootPage.storageWipedSessionRecovered":
        "Votre navigateur a réinitialisé le stockage de Zam, probablement parce que le disque était plein. Votre connexion a été récupérée, mais certains réglages ont pu revenir à leurs valeurs par défaut.",
    "rootPage.storageWipedSessionRecovered.app":
        "Le stockage de Zam a été réinitialisé, probablement parce que le disque était plein. Votre connexion a été récupérée, mais certains réglages sont peut-être revenus à leurs valeurs par défaut.",
    "rootPage.sessionOpenInAnotherTab":
        "Cette session est ouverte dans un autre onglet. Cet onglet continuera une fois l'autre fermé.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Cette session est ouverte dans une autre fenêtre de Zam. Celle-ci continuera une fois l'autre fermée.",
    "rootPage.failedToReconnectPleaseLogIn":
        "Échec de la reconnexion. Veuillez vous reconnecter.",
    "rootPage.signedInButSyncingCouldNot":
        "Connecté, mais la synchronisation n'a pas pu démarrer. Veuillez réessayer.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Votre session a expiré. Veuillez vous reconnecter.",

    // ownStatus
    "ownStatus.profileField": "champ de profil {key}",
    "ownStatus.theServerStillHas": "Le serveur contient encore : {leftovers}",
    "ownStatus.statusClearedButPresenceRemains":
        "Statut effacé, mais le serveur affiche encore le message de présence « {presenceLeft} ». Il est probablement défini par une autre session de ce compte (autre application ou client) - effacez-le là-bas, ou déconnectez cette session.",

    // MSC2545 sharing, typing indicators, layout heading
    "appearanceSettings.layout": "Mise en page",
    "privacySafetySettings.editHistory": "Historique des modifications",
    "privacySafetySettings.editHistoryFull": "Garder l'historique complet",
    "privacySafetySettings.editHistoryLatest":
        "Ne garder que la dernière modification",
    "privacySafetySettings.editHistoryHidden": "Masquer aussi l'original",
    "privacySafetySettings.editHistoryFullHint":
        "Les versions précédentes d'un message modifié restent visibles.",
    "privacySafetySettings.editHistoryLatestHint":
        "Les versions précédentes sont supprimées après chaque modification.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Envoie d\'abord un substitut "_", puis modifie avec le vrai texte. Les autres applications affichent chaque message comme modifié, et leurs notifications peuvent afficher "_".',
    "hiddenHistory.editFailed":
        "Le texte d'un message n'a pas pu être envoyé, le message a donc été supprimé.",
    "hiddenHistory.copyText": "Copier le texte",
    "privacySafetySettings.sendTypingIndicators":
        "Envoyer les indicateurs de saisie",
    "privacySafetySettings.indexEncryptedRooms":
        "Indexer les salons chiffrés sur cet appareil",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Les rend consultables. Désactiver supprime la copie.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Suspendre l'indexation en arrière-plan sur les connexions limitées",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Attend le Wi-Fi en données mobiles ou économiseur",
    "privacySafetySettings.letOthersInARoomSee":
        "Les autres membres du salon voient quand vous écrivez",
    "imagePackEditor.failedToUpdatePack": "Impossible de mettre à jour le pack",
    "imagePackEditor.addToMine": "Ajouter aux miens",
    "imagePackEditor.addAllToMyPack":
        "Copier toutes les images de ce pack dans votre propre pack",
    "imagePackEditor.addImageToMyPack":
        "Copier cette image dans votre propre pack",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {# image ajoutée à votre pack.} other {# images ajoutées à votre pack.}}",
    "imagePackEditor.alreadyInYourPack": "Déjà dans votre pack.",
    "imagePackEditor.editDetails": "Modifier les détails",
    "imagePackEditor.deletePack": "Supprimer le pack",
    "imagePackEditor.removeImageDetail":
        "Elle disparaîtra pour toutes les personnes qui utilisent ce pack. Les messages déjà envoyés continueront de l'afficher.",
    "imagePackEditor.deletePackDetail":
        "Le pack et toutes ses images seront supprimés.",
    "imagePackEditor.useInAllRooms": "Utiliser dans tous mes salons",
    "imagePackEditor.useInAllRoomsHint":
        "Ses émojis et autocollants apparaissent partout où vous discutez.",
    "imagePackEditor.attribution": "Crédit : {value}",
    "imagePackEditor.attributionPlaceholder":
        "Crédit / attribution (facultatif)",
    "imagePackEditor.uploadPackAvatar": "Téléverser l'icône du pack",
    "imagePackEditor.removePackAvatar": "Retirer l'icône",
    "imagePackEditor.avatarReady":
        "Icône téléversée, enregistrez pour l'appliquer.",
    "sharedPackSettings.yourPackDetails": "Détails de votre pack",
    "sharedPackSettings.enabledEverywhere":
        "Packs activés dans tous les salons",
    "sharedPackSettings.enabledEverywhereHint":
        "Les packs des salons où vous êtes peuvent être utilisés dans tous les salons, pas seulement dans celui qui les possède. Envoyer un émoji en tapant son :nom: active son pack.",
    "sharedPackSettings.autoEnabled":
        "Pack activé dans tous vos salons : {name}",
    "sharedPackSettings.undo": "Annuler",
    "sharedPackSettings.availableInYourRooms": "Packs de vos salons",
    "sharedPackSettings.searchPacks": "Rechercher des packs",
    "sharedPackSettings.noPacksFound": "Aucun pack trouvé",
    "sharedPackSettings.noneEnabled": "Aucun pack activé dans tous les salons",
    "sharedPackSettings.enable": "Utiliser partout",
    "sharedPackSettings.disable": "Ne plus utiliser partout",
    "sharedPackSettings.remove": "Retirer",
    "sharedPackSettings.unavailable":
        "Indisponible : vous n'êtes plus dans {room} ou le pack a été supprimé",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# image} other {# images}}",
    "sharedPackSettings.failedToSave": "Échec de l'enregistrement",
    // Not translated yet; shown in English.
    "callParticipantMenu.shareVolume": "Volume du partage",
    "screenShareQualityChips.bitrateUpTo": "Jusqu'à",
    "callParticipantMenu.muteShare": "Couper le son du partage d'écran",
    "screenShareQualityChips.bitrateCapHint":
        "Une limite, pas un objectif : le partage n'utilise que ce dont l'image a besoin et ce que votre connexion peut supporter, jusqu'à cette valeur.",
    "screenShareQualityChips.bitrateAuto": "Automatique",
    "screenShareQualityChips.bitrateAutoHint":
        "Sans limite : le partage envoie ce que votre connexion permet à l'instant et ralentit quand elle se sature ou qu'un spectateur prend du retard.",
    "screenShareQualityChips.bitrateAutoNow":
        "Votre vitesse d'envoi permet environ {upload} en ce moment.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Votre vitesse d'envoi est suivie en direct pendant l'envoi de la vidéo.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Limité à la vitesse d'envoi que vous avez saisie, {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Facultatif. Saisissez votre vitesse d'envoi pour garder le partage en dessous ; laissez vide pour suivre la connexion.",
    "screenShareQualityChips.uploadOverride": "Vitesse d'envoi (Mbit/s)",
    "screenShareQualityChips.uploadOverrideAuto": "Automatique",
    "voiceAudioSettings.cannotWatch": "Vidéos que je ne peux pas voir",
    "voiceAudioSettings.cannotWatchHint":
        "Choisissez les codecs qui n'affichent rien (ou une image noire) sur cet appareil. Les autres participants de l'appel vous envoient alors du H.264 à la place. Zam les ajoute aussi lui-même quand un flux arrive et n'est jamais décodé.",
    "client.codecCouldNotBeDecoded":
        "Cet appareil ne peut pas décoder la vidéo {codec}. Demande de H.264 à la place.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Message supprimé",
    "messageEmbed.inRoom": "dans {room}",
    "messageEmbed.jumpToMessage": "Aller au message lié :",

    // Rich presence: Discord restart and stand-in process
    "richPresence.hostNeedsPermission":
        "Le bac à sable Flatpak ne peut pas contrôler d’autres programmes. Pour que Zam puisse le faire, exécutez cette commande, puis redémarrez Zam :",
    "richPresence.viaScan": "Analyse des processus",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Lecteur multimédia",
    "richPresence.viaPlugin": "Plugin",
    "richPresence.viaWidget": "Widget Matrix",
    "richPresence.widgetsTitle": "Widgets Matrix",
    "richPresence.widgetsToggle": "Partager le widget ouvert",
    "richPresence.widgetsHint": "Affiche le nom du widget, jamais le salon",
    "richPresence.widget.details": "Utilise un widget",
    "richPresence.media": "Signaler la lecture multimédia",
    "richPresence.mediaHint":
        "Musique et vidéos. Lecteurs désactivables un à un ci-dessous.",
    "richPresence.mediaFailed":
        "Impossible de lire la lecture multimédia : {error}",
    "richPresence.fake": "Simuler l’exécution de Discord",
    "richPresence.fakeHint":
        "Certaines apps ne partagent que si Discord semble ouvert",
    "richPresence.fakeFailed": "Impossible de le démarrer : {error}",
    "richPresence.discordFirst":
        "Discord a démarré avant Zam, donc les applications s’adressent à Discord et Zam ne les voit pas.",
    "richPresence.restartDiscord": "Redémarrer Discord",
    "richPresence.restartDiscordTitle": "Redémarrer Discord ?",
    "richPresence.restartDiscordBody":
        "Discord va se fermer puis se rouvrir, ce qui met fin à tout appel ou partage d’écran en cours. Zam prend la première place pour que les applications lui parlent, puis transmet à Discord ce qu’elles signalent.",
    "richPresence.restartDiscordFailed":
        "Impossible de redémarrer Discord : {error}",
    "richPresence.autoRestart": "Redémarrer Discord automatiquement",
    "richPresence.autoRestartHint":
        "Une fois par lancement de Zam. Coupe tout appel ou stream Discord.",
    "gpuDebug.memoryReport": "Rapport mémoire",
    "gpuDebug.memoryReportHint":
        "Détaille la mémoire utilisée par les processus de Zam, y compris la mémoire vidéo du processus GPU, selon ce qui la retient. Mesurez pendant que l'écran montre le problème, puis copiez le rapport dans un rapport de bug.",
    "gpuDebug.repaint": "Redessiner",
    "gpuDebug.repaintHint":
        "Redessine la fenêtre si elle s’affiche mal. Les appels continuent.",
    "gpuDebug.memoryMeasure": "Mesurer",
    "gpuDebug.memoryMeasuring": "Mesure en cours…",
    "gpuDebug.memoryRecord": "Enregistrer la mémoire dans le temps",
    "gpuDebug.memoryRecordHint":
        "Continue même réglages fermés. Enregistre un CSV.",
    "gpuDebug.memoryRecordInterval": "Intervalle",
    "gpuDebug.memoryRecordEvery": "Toutes les {seconds} s",
    "gpuDebug.memoryRecordStart": "Enregistrer",
    "gpuDebug.memoryRecordStop": "Arrêter",
    "gpuDebug.memoryRecordStatus": "{count} mesures sur {elapsed}",
    "gpuDebug.memoryRecordCsv": "Enregistrer le CSV",
    "richPresence.heading": "Rich Presence",
    "richPresence.share": "Partager ce que vous faites",
    "richPresence.shareHint":
        "Depuis les apps de cet ordinateur. Désactivables une à une ci-dessous.",
    "richPresence.arrpc": "Applications qui utilisent Discord Rich Presence",
    "richPresence.arrpcHint": "Fonctionne mieux quand Discord est fermé",
    "richPresence.scan": "Détecter les jeux",
    "richPresence.scanHint":
        "Vérifie les programmes ouverts toutes les quelques secondes",
    "richPresence.scanNeedsPermission":
        "Le bac à sable Flatpak ne peut pas voir les autres programmes. Pour que Zam puisse rechercher des jeux, exécutez cette commande, puis redémarrez Zam :",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Impossible de rechercher des jeux : {error}",
    "richPresence.socket": "Écoute aussi sur {path}.",
    "richPresence.arrpcNeedsShare": "Activez d'abord le partage.",
    "richPresence.listening": "À l'écoute des applications sur le port {port}.",
    "richPresence.listenFailed": "Impossible de démarrer l'écoute : {error}",
    "richPresence.arrpcFailed": "Impossible de démarrer arRPC : {error}",
    "richPresence.publishFailed": "Impossible de mettre à jour votre profil.",
    "richPresence.gameList":
        "Liste des jeux : {count} jeux, mise à jour {when}",
    "richPresence.gameListDownloading":
        "Téléchargement de la liste des jeux depuis Discord…",
    "richPresence.gameListFailed":
        "Impossible de télécharger la liste des jeux : {error}",
    "richPresence.addedGames": "Jeux enregistrés",
    "richPresence.addedGamesHint":
        "Les jeux, applications et lecteurs multimédias détectés en cours d'exécution, et les programmes que vous ajoutez vous-même. Chacun est autorisé sur votre profil par défaut ; désactivez ceux que vous ne voulez pas. Les jeux ne sont détectés que lorsque « Détecter les jeux » est activé, et les lecteurs multimédias seulement lorsque « Signaler la lecture multimédia » est activé.",
    "richPresence.addGame": "Ajouter un jeu",
    "richPresence.pickProgram": "Choisir un programme en cours d'exécution",
    "richPresence.searchPrograms":
        "Rechercher parmi les programmes en cours d'exécution",
    "richPresence.noPrograms": "Aucun programme en cours d'exécution trouvé.",
    "richPresence.gameName": "Nom affiché sur votre profil",
    "richPresence.refreshPrograms": "Actualiser",
    "richPresence.lastPlayed": "Joué pour la dernière fois {when}",
    "richPresence.neverPlayed": "Pas encore joué",
    "richPresence.apps": "Applications",
    "richPresence.noApps":
        "Aucune application n'a encore rien signalé. Celles qui le font apparaîtront ici, autorisées sauf si vous les désactivez.",
    "richPresence.allowApp": "Autoriser {name}",
    "richPresence.forgetApp": "Oublier {name}",
    "richPresence.forget": "Oublier",
    "richPresence.viaDiscord": "Jeu ou Discord Rich Presence",
    "richPresence.viaMatrix": "Application Matrix",
    "richPresence.blocked": "Bloquée",
    "richPresence.allowed": "Autorisée",
    "richPresenceCard.playing": "Joue à {name}",
    "richPresence.sharingTitle": "Affiché sur votre profil",
    "richPresenceCard.listening": "Écoute {name}",
    "richPresenceCard.elapsed": "{time} écoulé",
    "richPresenceCard.remaining": "{time} restant",
    "richPresenceCard.openLinkTitle": "Ouvrir ce lien ?",
    "richPresenceCard.openLinkBody":
        "{name} demande à ouvrir cette adresse dans votre navigateur :",
    "richPresenceCard.openidWarning":
        "Ce lien contient aussi un jeton OpenID pour votre compte Matrix. Le site peut s'en servir pour connaître votre identifiant Matrix et votre serveur d'accueil, et il verra votre adresse IP.",
    "richPresenceCard.open": "Ouvrir",
    "richPresenceCard.openFailed": "Impossible d'obtenir un jeton OpenID.",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Politiques du salon",
    "roomInfo.policyServer": "Serveur de politiques: {server}",
    "roomInfo.aclBlocked": "Serveurs bloqués: {servers}",
    "roomInfo.aclOnly": "Seuls ces serveurs: {servers}",
    "roomInfo.aclNoneAllowed": "Aucun serveur n'est autorisé",
    "roomInfo.aclIpBlocked": "Serveurs à adresse IP bloqués",
    "roomList.clickAgainToLeaveLastMember":
        "Vous êtes le seul membre, donc personne ne pourra rejoindre après votre départ. Cliquez à nouveau pour partir",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Vous êtes le seul membre, donc personne ne pourra rejoindre cet espace après votre départ. Cliquez à nouveau pour partir",
    "userProfileCard.editProfile": "Modifier le profil",
    "composerActionsMenu.camera": "Appareil photo",
    "composerActionsMenu.recordVideo": "Enregistrer une vidéo",
    "composerActionsMenu.photosAndVideos": "Photos et vidéos",
    "composerActionsMenu.files": "Fichiers",
    "composerActionsMenu.more": "Plus d'actions",
    "gallery.allowTitle": "Vos photos, ici même",
    "gallery.allowBody":
        "Autorisez l'accès à vos photos et vidéos pour les joindre sans quitter la discussion.",
    "gallery.allow": "Autoriser l'accès",
    "gallery.openSettings": "Ouvrir les paramètres",
    "gallery.limited":
        "Seules les photos que vous avez choisies sont affichées.",
    "gallery.change": "Modifier",
    "gallery.empty": "Aucune photo ni vidéo",
    "gallery.loadFailed": "Impossible de charger vos photos",
    "gallery.readFailed": "Impossible de joindre {name}",
    "settingsSearch.richPresence": "Rich Presence",
    "messageActionsMenu.copyText": "Copier le texte du message",
    "messageActionsMenu.textCopied": "Texte du message copié",
    "messageActionsMenu.couldnTCopyText":
        "Impossible de copier le texte du message",
    "roomSettings.readReceipts": "Accusés de lecture",
    "roomSettings.readReceiptsRoomHelp":
        "Choisissez si les autres membres peuvent voir quels messages vous avez lus dans ce salon.",
    "roomSettings.readReceiptsSpaceHelp":
        "Choisissez si les autres membres peuvent voir quels messages vous avez lus dans cet espace et ses salons. Le choix propre à un salon est prioritaire.",
    "roomSettings.readReceiptsDefaultShare":
        "Suit vos paramètres de confidentialité, actuellement partagés avec les autres",
    "roomSettings.readReceiptsDefaultHide":
        "Suit vos paramètres de confidentialité, actuellement masqués aux autres",
    "roomSettings.readReceiptsShare": "Partager mes accusés de lecture",
    "roomSettings.readReceiptsShareDesc":
        "Les autres peuvent voir quels messages vous avez lus.",
    "roomSettings.readReceiptsHide": "Masquer mes accusés de lecture",
    "roomSettings.readReceiptsHideDesc":
        "Votre état non lu reste synchronisé, mais les autres ne peuvent pas voir ce que vous avez lu.",
    "richPresence.steam": "Rich Presence Steam",
    "richPresence.steamHint":
        "Affiche le jeu Steam auquel vous jouez avec son statut Rich Presence, comme la carte ou le mode. Cela active le port de débogage local de Steam, qui n’écoute que sur cet ordinateur. Steam doit être redémarré une fois pour que cela prenne effet.",
    "richPresence.steamConnected": "Connecté à Steam.",
    "richPresence.steamNeedsRestart":
        "Le port de débogage de Steam n’est pas encore ouvert. Redémarrez Steam pour l’ouvrir.",
    "richPresence.steamNotRunning":
        "Steam n’est pas lancé. Démarrez-le et Zam se connectera automatiquement.",
    "richPresence.restartSteam": "Redémarrer Steam",
    "richPresence.restartSteamTitle": "Redémarrer Steam ?",
    "richPresence.restartSteamBody":
        "Steam va se fermer puis se rouvrir. Les jeux lancés depuis Steam peuvent être fermés avec lui.",
    "richPresence.restartSteamFailed":
        "Impossible de redémarrer Steam : {error}",
    "richPresence.steamEnableFailed":
        "Impossible d’activer le port de débogage de Steam : {error}",
    "richPresence.steamDisableFailed":
        "Impossible de désactiver le port de débogage de Steam : {error}",
    "richPresence.steamUacCancelled":
        "Windows a demandé les droits d’administrateur, mais ils n’ont pas été accordés. Rien n’a donc été modifié.",
    "richPresence.steamFailed": "Échec de la Rich Presence Steam : {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining":
        "Cet appel vous connecte directement aux autres",
    "meshConsent.titleNewcomer":
        "Une personne de cet appel ne peut être jointe que directement",
    "meshConsent.noCallServer":
        "Votre serveur d'accueil n'a pas de serveur d'appels : votre audio, votre vidéo et votre partage d'écran vont directement de votre appareil à chaque personne de l'appel.",
    "meshConsent.someoneWithoutCallServer":
        "Une personne de cet appel se trouve sur un serveur d'accueil sans serveur d'appels. Pour l'entendre et la voir, votre appareil se connecte directement au sien.",
    "meshConsent.ipVisible":
        "Votre serveur d'accueil n'a pas de serveur relais (TURN) : toutes les personnes auxquelles vous vous connectez directement peuvent voir votre adresse IP, qui peut révéler approximativement où vous êtes.",
    "meshConsent.relayed":
        "La connexion passe par le serveur relais de votre serveur d'accueil : les autres voient son adresse, et non votre adresse IP. Si le relais ne parvient pas à joindre quelqu'un, vous vous connectez directement à cette personne, qui voit alors votre adresse IP. Pour l'éviter, activez « Exiger un serveur relais pour les appels pair à pair » dans les paramètres Voix et vidéo.",
    "meshConsent.relayRequired":
        "« Exiger un serveur relais pour les appels pair à pair » est activé, mais votre serveur d'accueil n'a pas de serveur relais (TURN), la connexion est donc impossible. Désactivez-le dans les paramètres Voix et vidéo pour vous connecter directement.",
    "meshConsent.titleFileTransfer":
        "Ce transfert de fichier vous connecte directement à l'autre personne",
    "meshConsent.fileTransferDirect":
        "Votre serveur d'accueil ou le sien n'a pas de serveur d'appels : le fichier passe directement d'un appareil à l'autre.",
    "meshConsent.join": "Rejoindre",
    "meshConsent.connectDirectly": "Se connecter directement",
    "meshConsent.joinWithoutThem": "Rejoindre sans elles",
    "meshConsent.notNow": "Pas maintenant",
    "meshConsent.titlePluginPublish": "Rejoindre cet appel via {label} ?",
    "meshConsent.titlePluginReceive":
        "Quelqu'un dans cet appel utilise {label}",
    "meshConsent.pluginPublish":
        "Ton audio, ta vidéo et ton partage d'écran passent par {label}, un moyen de transporter les appels ajouté par un plugin. Seules les personnes dont Zam a le même plugin peuvent t'entendre et te voir.",
    "meshConsent.pluginReceive":
        "Quelqu'un dans cet appel envoie son audio et sa vidéo via {label}, ajouté par un plugin. Pour l'entendre et le voir, Zam l'utilise aussi.",
    "meshConsent.pluginIpVisible":
        "Les personnes que tu joins via {label} peuvent voir ton adresse IP, qui peut révéler à peu près où tu te trouves.",
    "meshConsent.pluginIpHidden":
        "{label} ne montre pas ton adresse IP aux personnes à l'autre bout.",
    "meshConsent.pluginThirdParty":
        "Les médias de ton appel passent aussi par {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Rejoindre sans",
    "meshConsent.usePlugin": "Utiliser {label}",
    "voiceCall.pluginTransportGone":
        "{label} s'est arrêté, donc personne dans cet appel ne t'entend ni ne te voit jusqu'à ce que tu le rejoignes à nouveau.",
    "voiceCall.pluginTransportFailed":
        "{label} n'a pas pu démarrer pour cet appel.",
    "voiceCall.meshNeedsTurn":
        "« Exiger un serveur relais pour les appels pair à pair » est activé, mais votre serveur d'accueil n'a pas de serveur relais (TURN). Désactivez-le dans les paramètres Voix et vidéo pour rejoindre l'appel.",
    "voiceAudioSettings.meshRelayOnly":
        "Exiger un serveur relais pour les appels pair à pair",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Cache votre IP aux autres. Sans relais, pas de connexion.",
    "voiceCall.meshPeerUnreachable":
        "Quelqu'un dans cet appel n'est joignable que directement, mais un serveur relais est exigé et votre serveur d'accueil n'en a pas (TURN) : vous ne l'entendrez pas.",
    "meshConsent.usePublicStun": "Utiliser un serveur STUN public.",
    "meshConsent.usePublicStunHint":
        "Votre serveur d'accueil ne dispose d'aucun serveur qui aide les connexions à traverser les routeurs domestiques, si bien que la plupart des connexions directes échouent sans lui. Le serveur STUN de Cloudflare connaîtrait votre adresse IP, mais rien de l'appel.",
    "voiceAudioSettings.meshPublicStun": "Utiliser un serveur STUN public",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare voit votre IP, jamais l’appel. Seulement si votre serveur n’en a pas.",
    "settingsSearch.meshPublicStun": "Utiliser un serveur STUN public",
    "voiceCall.meshFailed":
        "Impossible de se connecter directement à {name}. Son réseau peut bloquer la connexion, ou son serveur d'accueil n'offre aucun moyen de traverser les routeurs domestiques.",
    "voiceCall.meshFailedNoServers":
        "Impossible de se connecter directement à {name}. Votre serveur d'accueil n'offre aucun serveur relais ni STUN, si bien que les connexions à travers les routeurs domestiques échouent généralement. Activer « Utiliser un serveur STUN public » dans les paramètres Voix et vidéo peut aider.",
    "settingsSearch.meshRelayOnly":
        "Exiger un serveur relais pour les appels pair à pair",
    "messageActionsMenu.viewEditHistory": "Voir l'historique des modifications",
    "roomSettingsNav.audit": "Journal d'audit",
    "editHistory.title": "Historique des modifications",
    "editHistory.open": "Voir l'historique des modifications",
    "editHistory.current": "Actuelle",
    "editHistory.original": "Original",
    "editHistory.loading": "Chargement de l'historique des modifications…",
    "editHistory.loadFailed":
        "Impossible de charger l'historique des modifications",
    "editHistory.empty":
        "Aucun historique de modifications n'est disponible pour ce message.",
    "editHistory.undecryptable": "Cette version n'a pas pu être déchiffrée.",
    "editHistory.noText": "Aucun texte dans cette version.",
    "editHistory.originalNotLoaded": "Le message original n'est pas chargé.",
    "nicknameSection.title": "Pseudonyme",
    "nicknameSection.label": "Votre pseudonyme",
    "nicknameSection.hint":
        "Affiché à la place de votre nom d'affichage dans ce salon uniquement. Laissez vide pour utiliser votre nom global.",
    "nicknameSection.spaceHint":
        "S'applique à cet espace, ainsi qu'à tous les salons et sous-espaces rejoints qu'il contient. Laissez vide pour utiliser votre nom global.",
    "nicknameSection.save": "Enregistrer",
    "nicknameSection.reset": "Réinitialiser",
    "nicknameSection.saving": "Enregistrement…",
    "nicknameSection.saved": "Enregistré",
    "nicknameSection.saveFailed": "Impossible d'enregistrer votre pseudonyme.",
    "nicknameSection.notJoined": "Vous n'êtes pas dans ce salon.",
    "nicknameSection.partialFailure":
        "Impossible de mettre à jour {failed} salon(s) sur {total}.",
    "auditLog.intro":
        "Modifications de l'appartenance, de la modération et des paramètres de ce salon, les plus récentes en premier.",
    "auditLog.introSpace":
        "Modifications de l'appartenance, de la modération et des paramètres de cet espace, les plus récentes en premier.",
    "auditLog.filtersLabel": "Filtrer le journal d'audit",
    "auditLog.filter.all": "Tout",
    "auditLog.filter.moderation": "Modération",
    "auditLog.filter.members": "Membres",
    "auditLog.filter.settings": "Paramètres",
    "auditLog.loading": "Chargement de l'historique…",
    "auditLog.loadingMore": "Chargement…",
    "auditLog.loadMore": "Charger plus",
    "auditLog.loadFailed": "Impossible de charger le journal d'audit.",
    "auditLog.retry": "Réessayer",
    "auditLog.empty": "Rien à afficher pour ce filtre.",
    "auditLog.reason": "Motif : {reason}",
    "auditLog.member.join": "{actor} a rejoint le salon",
    "auditLog.member.leave": "{actor} a quitté le salon",
    "auditLog.member.kick": "{actor} a expulsé {target}",
    "auditLog.member.ban": "{actor} a banni {target}",
    "auditLog.member.unban": "{actor} a levé le bannissement de {target}",
    "auditLog.member.invite": "{actor} a invité {target}",
    "auditLog.member.inviteRejected": "{actor} a refusé une invitation",
    "auditLog.member.inviteRetracted":
        "{actor} a retiré l'invitation de {target}",
    "auditLog.member.knock": "{actor} a demandé à rejoindre le salon",
    "auditLog.member.displayname":
        "{actor} a changé son nom d'affichage en {value}",
    "auditLog.member.displaynameChanged":
        "{actor} a changé son nom d'affichage de {detail} en {value}",
    "auditLog.member.displaynameRemoved":
        "{actor} a supprimé son nom d'affichage",
    "auditLog.member.avatar": "{actor} a changé son avatar",
    "auditLog.power.user":
        "{actor} a changé le niveau de droits de {target} de {detail} à {value}",
    "auditLog.power.defaults":
        "{actor} a modifié les niveaux de droits par défaut ou par action",
    "auditLog.acl": "{actor} a modifié la liste d'accès du serveur",
    "auditLog.redaction": "{actor} a supprimé un message",
    "auditLog.settings.name": "{actor} a changé le nom du salon en {value}",
    "auditLog.settings.nameChanged":
        "{actor} a changé le nom du salon de {detail} en {value}",
    "auditLog.settings.nameRemoved": "{actor} a supprimé le nom du salon",
    "auditLog.settings.topic": "{actor} a changé le sujet",
    "auditLog.settings.avatar": "{actor} a changé l'image du salon",
    "auditLog.settings.avatarRemoved": "{actor} a supprimé l'image du salon",
    "auditLog.settings.joinRules":
        "{actor} a changé la règle d'accès à {value}",
    "auditLog.settings.historyVisibility":
        "{actor} a changé la visibilité de l'historique en {value}",
    "auditLog.settings.guestAccess":
        "{actor} a changé l'accès des invités en {value}",
    "auditLog.settings.encryption":
        "{actor} a activé le chiffrement de bout en bout",
    "auditLog.settings.pinned": "{actor} a modifié les messages épinglés",
    "auditLog.settings.canonicalAlias":
        "{actor} a changé l'adresse principale en {value}",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} a supprimé l'adresse principale",
    "auditLog.settings.tombstone":
        "{actor} a mis le salon à niveau vers {value}",
    "auditLog.settings.spaceChildAdded":
        "{actor} a ajouté {target} à cet espace",
    "auditLog.settings.spaceChildRemoved":
        "{actor} a retiré {target} de cet espace",
    "auditLog.settings.spaceParentAdded":
        "{actor} a ajouté cet espace à {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} a retiré cet espace de {target}",
    "inviteBlocking.blockAllInvites": "Bloquer toutes les invitations",
    "inviteBlocking.blockAllInvitesHintServer": "Votre serveur les refuse",
    "inviteBlocking.blockAllInvitesHintClient":
        "Cette app les masque. Elles arrivent toujours au serveur.",
    "inviteBlocking.hiddenNote":
        "Les invitations sont bloquées. {count} masquée(s).",
    "inviteBlocking.showingAnyway":
        "Les invitations sont bloquées. Affichage malgré tout.",
    "inviteBlocking.showAnyway": "Afficher quand même",
    "inviteBlocking.hide": "Masquer",
    "inviteBlocking.couldNotSave":
        "Impossible de modifier le paramètre d'invitation. Réessayez.",
    "inviteBlocking.userNotAccepting": "{user} n'accepte pas les invitations",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Widgets",
    "roomHeaderMenu.widgets": "Widgets",
    "slashCommands.addAWidgetToThisRoom": "Ajouter un widget à ce salon",
    "widgets.panelTitle": "Widgets",
    "widgets.add": "Ajouter un widget",
    "widgets.empty": "Aucun widget dans ce salon.",
    "widgets.liveGames": "Parties en cours",
    "widgets.liveGamesCount":
        "{count, plural, one {# partie en cours} other {# parties en cours}}",
    "widgets.watchGame": "Regarder",
    "widgets.openGame": "Ouvrir",
    "widgets.gameActive": "Active {time}",
    "widgets.gameStarted": "Commencée {time}",
    "widgets.back": "Retour aux widgets",
    "widgets.resizePanel": "Redimensionner le panneau des widgets",
    "widgets.close": "Fermer les widgets",
    "widgets.openInBrowser": "Ouvrir dans le navigateur",
    "widgets.remove": "Retirer",
    "widgets.confirmRemove": "Retirer {name} de ce salon ?",
    "widgets.confirmRemoveButton": "Oui, retirer",
    "widgets.removeFailed": "Impossible de retirer le widget",
    "widgets.fullscreen": "Plein écran",
    "widgets.exitFullscreen": "Quitter le plein écran",
    "widgets.popOut": "Ouvrir dans une fenêtre",
    "widgets.pictureInPicture": "Image dans l'image",
    "widgets.inOtherWindow": "Ce widget est ouvert dans une autre fenêtre.",
    "widgets.bringBack": "Ramener",
    "widgets.focusWindow": "Afficher la fenêtre",
    "widgets.returnToPanel": "Retour au panneau",
    "widgets.windowBlocked":
        "Impossible d'ouvrir une fenêtre pour ce widget. Autorisez les fenêtres pop-up et réessayez.",
    "widgets.unsafeUrl":
        "L'adresse de ce widget n'est pas autorisée, il n'a donc pas été chargé.",
    "widgets.unavailable": "Reconnectez-vous pour ouvrir ce widget.",
    "widgets.modal.fallbackTitle": "Widget",
    "widgets.capabilities.title": "{widget} demande des autorisations",
    "widgets.capabilities.remember": "Mémoriser mon choix",
    "widgets.capabilities.approve": "Autoriser",
    "widgets.capabilities.deny": "Refuser",
    "widgets.perm.sendMessages.title": "Envoyer des messages en votre nom",
    "widgets.perm.sendMessages.description":
        "Publier dans ce salon sous votre nom.",
    "widgets.perm.changeRoom.title": "Modifier les données du salon",
    "widgets.perm.changeRoom.description":
        "Écrire l'état du salon, comme les paramètres ou les données enregistrées du widget. Tous les membres du salon peuvent le voir.",
    "widgets.perm.otherRooms.title": "Voir vos autres salons",
    "widgets.perm.otherRooms.description":
        "Lire les messages des salons autres que celui-ci.",
    "widgets.perm.deviceMessages.title":
        "Envoyer des messages privés aux appareils",
    "widgets.perm.deviceMessages.description":
        "Échanger directement des messages avec les appareils des personnes, hors du salon.",
    "widgets.perm.readRoom.title": "Voir ce salon",
    "widgets.perm.readRoom.description":
        "Lire les messages, les détails et les mises à jour en direct de ce salon.",
    "widgets.perm.liveSessions.title": "Lancer des sessions en direct",
    "widgets.perm.liveSessions.description":
        "Maintenir une session en direct avec d'autres, comme un appel ou un tableau partagé.",
    "widgets.perm.liveConnection.title":
        "Rejoindre des appels et des sessions en direct",
    "widgets.perm.liveConnection.description":
        "Obtenir l'accès au serveur d'appels de votre serveur d'accueil en tant que vous, pour rejoindre des appels ou échanger des données en direct dans les salons où vous êtes.",
    "widgets.perm.stayOpen.title": "Rester à l'écran",
    "widgets.perm.stayOpen.description":
        "Continuer à fonctionner pendant que vous utilisez d'autres salons, ou vous conduire vers un autre salon.",
    "widgets.perm.files.title": "Importer et télécharger des fichiers",
    "widgets.perm.files.description":
        "Utiliser le stockage de fichiers de votre serveur d'accueil.",
    "widgets.perm.people.title": "Rechercher des personnes",
    "widgets.perm.people.description":
        "Rechercher des utilisateurs dans l'annuaire de votre serveur d'accueil.",
    "widgets.perm.other.title": "Autres autorisations",
    "widgets.perm.other.description":
        "Autorisations qui ne correspondent à aucune autre catégorie.",
    "widgets.perm.details": "Détails",
    "widgets.perm.sensitive": "Sensible",
    "widgets.capabilities.wantsTo": "{host} souhaite :",
    "widgets.capabilities.approveSelected": "Autoriser la sélection",
    "widgets.consent.title": "Ouvrir {widget} ?",
    "widgets.consent.addedBy": "Ajouté par {user}",
    "widgets.consent.shares":
        "L'ouverture partage votre ID utilisateur, votre nom affiché, votre avatar et l'ID de ce salon avec {host}. Il ne peut rien lire ni modifier d'autre tant que vous ne l'autorisez pas.",
    "widgets.consent.open": "Ouvrir le widget",
    "widgets.consent.once": "Juste cette fois",
    "widgets.consent.media":
        "Autoriser la caméra, le micro et le partage d'écran",
    "widgets.origin.title": "Charger {widget} ?",
    "widgets.origin.from": "Ce widget se charge depuis :",
    "widgets.origin.warning":
        "Le charger connecte votre navigateur directement à {host}. Ce site peut voir votre adresse IP et votre navigateur, peut afficher n'importe quoi, et Zam ne le vérifie pas.",
    "widgets.origin.warning.app":
        "Le charger connecte votre appareil directement à {host}. Ce site peut voir votre adresse IP et votre type d'appareil, peut afficher n'importe quoi, et Zam ne le vérifie pas.",
    "widgets.origin.sendsUserId":
        "Cette adresse contient aussi votre identifiant Matrix, envoyé à {host}.",
    "widgets.origin.load": "Charger le widget",
    "widgets.origin.cancel": "Annuler",
    "widgets.origin.declined": "Ce widget n'est pas chargé.",
    "widgets.origin.review": "Revoir",
    "widgets.permissions.button": "Autorisations",
    "widgets.permissions.title": "Autorisations de {widget}",
    "widgets.permissions.allowed": "Autorisées",
    "widgets.permissions.denied": "Refusées",
    "widgets.permissions.none": "On ne vous a encore rien demandé.",
    "widgets.permissions.identity": "Confirmer votre ID Matrix",
    "widgets.permissions.reset": "Réinitialiser les autorisations",
    "widgets.permissions.resetDone":
        "Autorisations réinitialisées. Le widget vous demandera à nouveau.",
    "widgets.permissions.resetHint":
        "Recharge le widget et redemande la prochaine fois qu'il en a besoin.",
    "widgets.permissions.media": "Caméra, micro et partage d'écran",
    "widgets.permissions.mediaHint":
        "Le widget se recharge lorsque vous modifiez ce réglage.",
    "widgets.openId.title": "{widget} veut vous vérifier",
    "widgets.openId.description":
        "{host} veut confirmer votre identifiant utilisateur Matrix. Il reçoit un jeton de courte durée qu'il peut vérifier auprès de votre serveur.",
    "widgets.addDialog.title": "Ajouter un widget",
    "widgets.addDialog.name": "Nom",
    "widgets.addDialog.url": "URL du widget",
    "widgets.addDialog.urlInvalid":
        "Saisissez une adresse http:// ou https://.",
    "widgets.addDialog.add": "Ajouter",
    "widgets.addDialog.added": "Widget ajouté",
    "widgets.addDialog.failed": "Impossible d'ajouter le widget",
    "widgets.bundle.loadFailed": "Impossible de charger ce widget.",
    "widgets.jitsi.loginFailed":
        "Impossible de se connecter au serveur Jitsi. Il a besoin de votre identité Matrix pour vous laisser rejoindre.",
    "widgets.bundle.storedInRoom": "Fichier de widget stocké dans ce salon.",
    "widgets.bundle.added": "Widget ajouté à ce salon",
    "widgets.bundle.addFailed": "Impossible d'ajouter ce fichier comme widget.",
    "widgets.bundle.addAsWidget": "Ajouter comme widget",
    "widgets.bundle.upload": "Importer un fichier HTML",
    "widgets.bundle.helper":
        "Un seul fichier HTML, stocké chiffré dans ce salon et exécuté isolé de Zam.",
    "widgets.bundle.updateTo": "Mettre à jour vers {version}",
    "widgets.bundle.updating": "Mise à jour…",
    "widgets.bundle.updated": "Widget mis à jour",
    "widgets.bundle.updateFailed": "Impossible de mettre à jour ce widget.",
    "widgets.bundle.upToDate": "Ce widget est déjà à jour.",
    "widgets.bundle.notHtml": "Choisissez un fichier HTML (.html ou .htm).",
    "widgets.slash.noPermission":
        "Vous n'avez pas la permission d'ajouter des widgets à ce salon.",
    "widgets.slash.invalidUrl":
        "Saisissez une adresse de widget http:// ou https://.",
    "widgets.cap.alwaysOnScreen":
        "Rester ouvert pendant que vous utilisez d'autres salons",
    "widgets.cap.screenshot": "Prendre des captures d'écran du widget",
    "widgets.cap.navigate": "Déplacer Zam vers d'autres salons",
    "widgets.cap.requiresClient": "Exiger un client Matrix",
    "widgets.cap.userDirectory": "Rechercher dans l'annuaire des utilisateurs",
    "widgets.cap.uploadFile": "Envoyer des fichiers",
    "widgets.cap.downloadFile": "Télécharger des fichiers",
    "widgets.cap.timelineAll": "Lire les messages de tous les salons",
    "widgets.cap.timelineRoom": "Lire les messages du salon {roomName}",
    "widgets.cap.sendState":
        "Envoyer l'état du salon de type {eventType} avec la clé {stateKey}",
    "widgets.cap.sendStateAny":
        "Envoyer n'importe quel état du salon de type {eventType}",
    "widgets.cap.receiveState":
        "Recevoir l'état du salon de type {eventType} avec la clé {stateKey}",
    "widgets.cap.receiveStateAny":
        "Recevoir n'importe quel état du salon de type {eventType}",
    "widgets.cap.sendStateEmpty":
        "Envoyer l'état du salon {eventType} avec une clé d'état vide",
    "widgets.cap.receiveStateEmpty":
        "Recevoir l'état du salon {eventType} avec une clé d'état vide",
    "widgets.cap.sendEvent": "Envoyer des événements {eventType}",
    "widgets.cap.sendMessage": "Envoyer des messages {msgtype}",
    "widgets.cap.receiveEvent": "Recevoir des événements {eventType}",
    "widgets.cap.receiveMessage": "Recevoir des messages {msgtype}",
    "widgets.cap.sendEmptyMessage": "Envoyer des messages avec un msgtype vide",
    "widgets.cap.receiveEmptyMessage":
        "Recevoir des messages avec un msgtype vide",
    "widgets.cap.sendToDevice": "Envoyer des messages d'appareil {eventType}",
    "widgets.cap.receiveToDevice":
        "Recevoir des messages d'appareil {eventType}",
    "widgets.cap.unknown": "Autorisation inconnue : {capability}",
    "widgets.cap.sendDelayed":
        "Envoyer des événements remis plus tard ou à votre départ",
    "widgets.cap.updateDelayed":
        "Annuler, retarder ou envoyer ses événements programmés",
    "widgets.cap.sendSticky":
        "Envoyer des événements qui restent actuels un moment",
    "widgets.cap.receiveSticky":
        "Recevoir des événements qui restent actuels un moment",
    "widgets.cap.rtcTransports":
        "Consulter le serveur d'appels de votre serveur d'accueil",
    "widgets.cap.rtcLivekitGetToken":
        "Obtenir des jetons d'accès au serveur d'appels en tant que vous",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Laisser votre serveur d'accueil gérer la sortie d'un appel si vous vous déconnectez",
    "widgets.cap.sticker": "Envoyer des autocollants dans ce salon",
    "widgets.cap.receiveAccountData":
        "Lire les données de compte du salon de type {eventType}",
    "widgets.unsupportedCapabilities":
        "{widget} a besoin de fonctionnalités que Zam ne prend pas encore en charge, il risque de ne pas fonctionner : {features}",
    "scheduledMessages.cannotEncrypt":
        "Impossible de chiffrer ce message pour la programmation.",
    "scheduledMessages.tooFarAheadDays":
        "C'est plus loin que ce que ce serveur permet. La limite est de {days} jours.",
    "scheduledMessages.tooFarAhead":
        "C'est plus loin que ce que ce serveur permet.",
    "composerActionsMenu.scheduleMessage": "Programmer le message",
    "schedulePicker.title": "Programmer le message",
    "schedulePicker.inOneHour": "Dans une heure",
    "schedulePicker.thisEvening": "Ce soir",
    "schedulePicker.tomorrowMorning": "Demain matin",
    "schedulePicker.mondayMorning": "Lundi matin",
    "schedulePicker.customTime": "Choisir la date et l'heure",
    "schedulePicker.setTime": "Définir l'heure",
    "messageInput.scheduledFor": "Programmé pour {when}",
    "messageInput.cancelSchedule": "Annuler la programmation",
    "messageInput.scheduleSend": "Programmer le message",
    "messageInput.cannotScheduleAttachments":
        "Les messages programmés ne peuvent pas contenir de pièces jointes. Envoyez-les maintenant ou retirez-les pour programmer le texte seul.",
    "messageInput.roomNotLoadedYet":
        "Ce salon n'a pas fini de se charger. D'ici là, seul du texte brut peut être envoyé.",
    "messageInput.messageScheduled": "Message programmé pour {when}",
    "messageInput.failedToSchedule": "Impossible de programmer le message",
    "scheduledMessages.count":
        "{count, plural, one {# message programmé} other {# messages programmés}}",
    "scheduledMessages.encryptedPreview": "Message chiffré",
    "scheduledMessages.sendNow": "Envoyer maintenant",
    "scheduledMessages.cancel": "Annuler",
    "scheduledMessages.confirmCancel": "Confirmer l'annulation",
    "scheduledMessages.actionFailed":
        "Impossible de modifier le message programmé",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Plugins",
    "pluginsSettings.tabThemes": "Thèmes",
    "pluginsSettings.tabWidgets": "Widgets",
    "pluginsSettings.noThemesInThisRepoYet":
        "Ce dépôt ne contient pas encore de thèmes.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "Ce dépôt ne contient pas encore de widgets.",
    "pluginsSettings.noRoomsToAddWidget":
        "Vous ne pouvez ajouter des widgets à aucun salon que vous avez rejoint.",
    "pluginsSettings.addWidgetToRoom": "Salon pour {name}",
    "pluginsSettings.chooseRoom": "Choisir un salon",
    "pluginsSettings.addToRoom": "Ajouter au salon",
    "pluginsSettings.widgetAdded": "{name} ajouté au salon.",
    "pluginsSettings.widgetAddFailed": "Impossible d'ajouter le widget.",
    "widgets.repos.title": "Depuis des dépôts",
    "widgets.repos.loading": "Chargement des widgets...",
    "widgets.repos.empty": "Aucun widget dans vos dépôts de plugins.",
    "widgets.repos.addFailed": "Impossible d'ajouter le widget.",
    "widgetRepo.indexFetchFailed":
        "Impossible de lire l'index du dépôt (HTTP {status}).",
    "widgetRepo.notFound": "Ce widget n'est plus dans le dépôt.",
    "widgetRepo.fetchFailed":
        "Impossible de télécharger le widget (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "Le fichier téléchargé ne correspond pas à l'index du dépôt.",
    "widgetRepo.checksumMismatch":
        "Le fichier téléchargé ne correspond pas à sa somme de contrôle publiée.",
    "widgetLaunch.open": "Ouvrir le widget",
    "widgetLaunch.notInRoom": "Ce salon n'a pas le widget qu'ouvre ce message.",
    "widgetLaunch.notInRepos":
        "Ce salon n'a pas le widget qu'ouvre ce message, et il n'est dans aucun de vos dépôts de plugins.",
    "widgetLaunch.addTitle": "Ajouter {name} ?",
    "widgetLaunch.addBody":
        "Ce message ouvre le widget {name}, que ce salon n'a pas. L'ajouter depuis {repo} ? Tout le monde dans le salon le verra.",
    "widgetLaunch.add": "Ajouter et ouvrir",
    "widgetLaunch.adding": "Ajout...",
    "widgetLaunch.addFailed": "Impossible d'ajouter le widget.",
    "stickerAttachment.dropHintDesktop":
        "Déposer sur un message pour coller · Molette pour pivoter · Maj+Molette pour redimensionner · Échap pour annuler",
    "stickerAttachment.dropHintTouch": "Déposer sur un message pour coller",
    "stickerAttachment.pickerDragTip":
        "Cliquer pour envoyer ou glisser sur un message",
    "stickerAttachment.pickerDragTipTouch":
        "Appuyer pour envoyer ou maintenir et glisser sur un message",
    "stickerAttachment.stuckBy": "Collé par {name}",
    "stickerAttachment.remove": "Retirer l'autocollant",
    "stickerAttachment.hideOnMessage": "Masquer les autocollants",
    "stickerAttachment.hideSender": "Masquer tous les autocollants de {name}",
    "stickerAttachment.senderHidden": "Les autocollants de {name} sont masqués",
    "stickerAttachment.undo": "Annuler",
    "stickerAttachment.showCount":
        "{count, plural, one {Afficher # autocollant} other {Afficher # autocollants}}",
    "stickerAttachment.couldNotStick": "Impossible de coller l'autocollant",
    "stickerAttachment.couldNotRemove": "Impossible de retirer l'autocollant",
    "stickerAttachment.stickerAlt": "Autocollant : {name}",
    "stickerAttachment.attachedStickers": "Autocollants collés",
    "stickerAttachment.move": "Déplacer",
    "stickerAttachment.moveHintDesktop":
        "Cliquez sur un message pour placer · Molette pour pivoter · Maj+Molette pour redimensionner · Échap pour annuler",
    "stickerAttachment.moveHintTouch":
        "Appuyez ou faites glisser sur un message pour placer",
    "stickerAttachment.couldNotMove": "Impossible de déplacer l'autocollant",
    "common.sounds": "Sons",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Aucun son pour l'instant. Ajoutez-en dans les paramètres pour les envoyer ici.",
    "soundPicker.preview": "Écouter {name}",
    "soundPicker.send": "Envoyer {name}",
    "soundPicker.sendFailed": "Impossible d'envoyer ce son.",
    "soundMessage.label": "Son",
    "soundMessage.play": "Lire {name}",
    "soundMessage.stop": "Arrêter {name}",
    "soundMessage.addToMine": "Ajouter {name} à mes sons",
    "soundMessage.alreadyMine": "Déjà dans vos sons",
    "soundMessage.added": "{name} a été ajouté à vos sons.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Télécharger l'historique des salons en arrière-plan",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "La recherche finit plus tôt. Sur Android, seulement en charge.",
    "messageSearchPanel.searchingOtherDevice":
        "Recherche sur un autre appareil...",
    "messageSearchPanel.searchedOtherDevice": "Recherché sur un autre appareil",
    "messageSearchPanel.includesOtherDevice":
        "Inclut des résultats d'un autre appareil",
    "messageSearchPanel.noOtherDevice":
        "L'indexation locale est désactivée et aucun autre appareil vérifié n'a répondu, les messages chiffrés n'ont donc pas pu être recherchés.",
    "quickActions.createSubspace": "Créer un sous-espace",
    "quickActions.createSubspaceInNamedSpace":
        "Créer un sous-espace dans {name}",
    "quickActions.createRoomInNamedSpace": "Créer un salon dans {name}",
    "quickActions.subspaceHint":
        "Regroupe les salons sous forme de catégorie pliable dans cet espace.",
    "quickActions.subspaceName": "Nom du sous-espace",
    "quickActions.mySubspace": "Mon sous-espace",
    "spaceSidebar.createSubspace": "Créer un sous-espace",
    "roomList.createRoomInSubspace": "Créer un salon dans le sous-espace",
    "notificationSettings.iosPushCustomHostWarning":
        "Le relais Zam par défaut transfère uniquement vers bark.crafty.moe, api.day.app et ntfy.sh. Les hôtes personnalisés nécessitent un relais auto-hébergé avec allow_arbitrary_hosts activé, sinon la livraison échouera silencieusement.",
    "notificationSettings.iosPushPwaRefresh": "Actualiser le statut",
    "notificationSettings.iosPushPwaChecking": "Vérification...",
    "notificationSettings.iosPushPwaStep1":
        "Ouvrez le lien de configuration dans Safari, touchez Partager puis Sur l'écran d'accueil.",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push connecté ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "En attente de votre connexion à Zam Push depuis l'écran d'accueil.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Vérifiez Zam Push après connexion pour qu'il puisse déchiffrer les aperçus.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Appareil Zam Push vérifié pour les messages chiffrés.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Vérifiez cet appareil Zam Push pour déchiffrer les aperçus de messages.",
    "notificationSettings.iosPushPwaVerifyButton": "Vérifier l'appareil",
    // Image editor and pack image creator
    "imageEditor.title": "Modifier la photo",
    "imageEditor.cropArea": "Zone de recadrage",
    "imageEditor.rotateLeft": "Pivoter à gauche",
    "imageEditor.rotateRight": "Pivoter à droite",
    "imageEditor.flip": "Retourner",
    "imageEditor.free": "Libre",
    "imageEditor.original": "Original",
    "imageEditor.square": "Carré",
    "imageEditor.reset": "Réinitialiser",
    "imageEditor.openFailed": "Impossible d'ouvrir cette image.",
    "imageEditor.saveFailed": "Impossible d'enregistrer l'image modifiée.",
    "imageEditor.edit": "Recadrer et pivoter",
    "packImageCreator.createEmoji": "Créer un emoji",
    "packImageCreator.createSticker": "Créer un autocollant",
    "packImageCreator.changeImage": "Changer l'image",
    "packImageCreator.addTo": "Ajouter à",
    "packImageCreator.myEmojis": "Mes emojis",
    "packImageCreator.myStickers": "Mes autocollants",
    "packImageCreator.name": "Nom",
    "packImageCreator.animatedHint":
        "Les images animées sont ajoutées telles quelles, sans recadrage.",
    "packImageCreator.created": ":{name} : a été ajouté.",
    "packImageCreator.create": "Créer",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: fr };

export default catalogue;
