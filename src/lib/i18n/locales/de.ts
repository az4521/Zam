// German (de). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { de } from "date-fns/locale/de";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Medienvorschau anzeigen",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Bilder, Videos und Linkvorschauen in Nachrichten anzeigen.",
    "messagesMediaSettings.mediaPreviewsAlways": "Immer",
    "messagesMediaSettings.mediaPreviewsPrivate": "Nur in privaten Räumen",
    "messagesMediaSettings.mediaPreviewsNever": "Nie",
    "messagesMediaSettings.inviteAvatars": "Avatare bei Einladungen anzeigen",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Den Avatar eines Raums anzeigen, zu dem du eingeladen wurdest.",
    "settingsSearch.mediaPreviews": "Medienvorschau anzeigen",
    "settingsSearch.inviteAvatars": "Avatare bei Einladungen anzeigen",
    "roomSettings.mediaPreviews": "Medienvorschau",
    "roomSettings.mediaPreviewsDefault": "Standard verwenden ({label})",
    "mediaPreview.saveFailed":
        "Die Einstellung für die Medienvorschau konnte nicht gespeichert werden",
    "mediaPreview.hidden": "Medien ausgeblendet",
    "mediaPreview.show": "Medien anzeigen",
    "mediaPreview.hiddenInvite": "Einladungsavatar ausgeblendet",

    // Shared
    "common.turnOffCamera": "Kamera ausschalten",
    "common.turnOnCamera": "Kamera einschalten",
    "common.stopSharing": "Teilen beenden",
    "common.changeShareSource": "Geteilten Inhalt ändern",
    "common.screenShareOptions": "Optionen für die Bildschirmfreigabe",
    "common.shareYourScreen": "Bildschirm teilen",
    "fileShare.shareAFile": "Datei teilen",
    "fileShare.controls": "Steuerung für geteilte Datei",
    "fileShare.play": "Abspielen",
    "fileShare.pause": "Pause",
    "fileShare.seek": "Position",
    "fileShare.localVolume":
        "Deine Lautstärke (wird nicht an den Anruf gesendet)",
    "fileShare.cannotPlay":
        "Diese Datei konnte nicht abgespielt werden und wurde daher nicht geteilt.",
    "common.joining": "Beitreten…",
    "common.join": "Beitreten",
    "common.back": "Zurück",
    "common.deleteNamed": "„{name}“ löschen?",
    "common.closeDialog": "Dialog schließen",
    "common.settings": "Einstellungen",
    "common.searchResults": "Suchergebnisse",
    "common.default": "Standard",
    "common.mute": "Stummschalten",
    "common.saving": "Speichern…",
    "common.unblock": "Entsperren",
    "common.block": "Blockieren",
    "common.ignore": "Ignorieren",
    "common.stopIgnoring": "Nicht mehr ignorieren",
    "common.closeMenu": "Menü schließen",
    "common.openRoomList": "Raumliste öffnen",
    "common.uploading": "Hochladen…",
    "common.uploadImage": "Bild hochladen",
    "common.emoji": "Emoji",
    "common.decline": "Ablehnen",
    "common.invitePeople": "Personen einladen",
    "common.close": "Schließen",
    "common.cancel": "Abbrechen",
    "common.loading": "Lädt…",
    "common.loadMore": "Mehr laden",
    "common.notifications": "Benachrichtigungen",
    "common.save": "Speichern",
    "common.rename": "Umbenennen",
    "common.nameTaken": "Dieser Name wird in diesem Pack bereits verwendet.",
    "common.renameFailed": "Umbenennen fehlgeschlagen.",
    "common.topic": "Thema",
    "common.videoRoom": "Videoraum",
    "common.reasonOptional": "Grund (optional)",
    "common.actions": "Aktionen",
    "common.copy": "Kopieren",
    "common.remove": "Entfernen",
    "common.add": "Hinzufügen",
    "common.starting": "Wird gestartet…",
    "common.verify": "Verifizieren",
    "common.removeFromFavourites": "Aus Favoriten entfernen",
    "common.addToFavourites": "Zu Favoriten hinzufügen",
    "common.stickers": "Sticker",
    "common.retry": "Erneut versuchen",
    "common.delete": "Löschen",
    "common.checking": "Wird geprüft…",
    "common.gifs": "GIFs",
    "common.dragOrUseArrowKeysTo":
        "Ziehen oder Pfeiltasten verwenden, um die Größe zu ändern",
    "common.resizePicker": "Größe der Auswahl ändern",
    "common.noResults": "Keine Ergebnisse",
    "common.memberCount":
        "{count, plural, one {# Mitglied} other {# Mitglieder}}",
    "common.replyCount": "{count, plural, one {# Antwort} other {# Antworten}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Automatische Updates",
    "aboutSettings.updateOnMetered": "Updates bei getakteten Verbindungen",
    "aboutSettings.updateOnMeteredHint":
        "Automatische Downloads auch über mobile Daten",
    "aboutSettings.version": "Version",
    "aboutSettings.currentVersionV": "Aktuelle Version v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Nach Updates suchen",
    "aboutSettings.autoUpdateHint":
        "Updates automatisch herunterladen und installieren.",
    "aboutSettings.autoUpdateOneTapHint":
        "Updates automatisch herunterladen. Zum Installieren ist noch ein Tippen nötig.",
    "aboutSettings.updateAvailable": "Update verfügbar",
    "aboutSettings.reloading": "Wird neu geladen…",
    "aboutSettings.update": "Aktualisieren",
    "aboutSettings.reloadToUpdate": "Zum Aktualisieren neu laden",
    "aboutSettings.youReOnTheLatestVersion":
        "Du verwendest die neueste Version.",
    "aboutSettings.credits": "Credits",
    "aboutSettings.creditsMidiInstruments": "MIDI-Instrumente",
    "aboutSettings.creditsSoundFont":
        "von {author}, basierend auf Phoenix von {original}. Lizenziert unter CC BY; für General MIDI umbelegt und für Zam komprimiert.",
    "aboutSettings.creditsSoundFontGaps":
        "Instrumente, die dem MT-32 fehlen: {microgm} von {microgmAuthor} (WTFPL) und {generalUser} von {generalUserAuthor}.",
    "aboutSettings.installApp": "App installieren",
    "aboutSettings.installAppDesc":
        "Zam zum Startbildschirm oder Dock hinzufügen",
    "aboutSettings.installIosHint":
        "Tippe auf Teilen und dann auf „Zum Home-Bildschirm“.",
    "aboutSettings.install": "Installieren",
    "aboutSettings.troubleshooting": "Fehlerbehebung",
    "aboutSettings.clearCacheAndResync": "Cache leeren und neu synchronisieren",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Behebt fehlende oder hängende Räume. Du bleibst angemeldet.",
    "aboutSettings.resyncing": "Wird neu synchronisiert…",
    "aboutSettings.clearCache": "Cache leeren",
    "aboutSettings.updateCheckFailed": "Updateprüfung fehlgeschlagen",
    "aboutSettings.downloadFailed": "Download fehlgeschlagen",
    "aboutSettings.installFailed": "Installation fehlgeschlagen",
    "aboutSettings.failedToCheckForUpdates":
        "Suche nach Updates fehlgeschlagen.",
    "aboutSettings.sourceCodeOnGitHub": "Quellcode auf GitHub",
    "aboutSettings.pushGatewaySource": "Quellcode des Push-Gateways (Zygnal)",
    "links.website": "Website",
    "links.github": "GitHub",
    "links.downloadApps": "Apps herunterladen",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Profil",
    "accountSettings.yourAvatar": "Dein Avatar",
    "accountSettings.changeAvatar": "Avatar ändern",
    "accountSettings.yourDisplayName": "Dein Anzeigename",
    "accountSettings.saved": "Gespeichert",
    "accountSettings.account": "Konto",
    "accountSettings.userId": "Benutzer-ID",
    "accountSettings.homeserver": "Heimserver",
    "accountSettings.connection": "Verbindung",
    "accountSettings.presence": "Anwesenheit",
    "accountSettings.password": "Passwort",
    "accountSettings.currentPassword": "Aktuelles Passwort",
    "accountSettings.newPassword": "Neues Passwort",
    "accountSettings.confirmNewPassword": "Neues Passwort bestätigen",
    "accountSettings.signOutAllOtherSessions":
        "Alle anderen Sitzungen abmelden",
    "accountSettings.changing": "Wird geändert…",
    "accountSettings.changePassword": "Passwort ändern",
    "accountSettings.passwordChanged": "Passwort geändert.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Dieser Server erlaubt es nicht, dein Passwort in dieser App zu ändern.",
    "accountSettings.managedByProvider":
        "Dein Passwort, deine Sitzungen und dein Konto werden auf der Kontoseite deines Anmeldeanbieters verwaltet.",
    "accountSettings.manageAccount": "Konto verwalten",
    "accountSettings.emailPhoneNumbers": "E-Mail und Telefonnummern",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "Mit diesem Konto sind keine E-Mail-Adressen oder Telefonnummern verknüpft.",
    "accountSettings.email": "E-Mail",
    "accountSettings.phone": "Telefon",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Dieser Server erlaubt es nicht, sie in dieser App zu verwalten.",
    "accountSettings.threePidsManagedByProvider":
        "Diese werden auf der Kontoseite deines Anmeldeanbieters verwaltet.",
    "accountSettings.logOut": "Abmelden",
    "accountSettings.lastDeviceTitle":
        "Dies ist dein einziges angemeldetes Gerät",
    "accountSettings.lastDeviceBackedUp":
        "Dein verschlüsselter Verlauf ist gesichert, aber nach der erneuten Anmeldung brauchst du deinen Wiederherstellungsschlüssel, um ihn zu lesen.",
    "accountSettings.lastDeviceNoBackup":
        "Beim Abmelden gehen die auf diesem Gerät gespeicherten Verschlüsselungsschlüssel dauerhaft verloren. Ohne Schlüssel-Backup oder ein anderes verifiziertes Gerät lässt sich dein verschlüsselter Nachrichtenverlauf nicht wiederherstellen.",
    "accountSettings.logOutAnyway": "Trotzdem abmelden",
    "accountSettings.dangerZone": "Gefahrenzone",
    "accountSettings.deactivateAccount": "Konto deaktivieren…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "Die Deaktivierung ist endgültig und kann nicht rückgängig gemacht werden.",
    "accountSettings.eraseMessagesWherePossible":
        "Nachrichten nach Möglichkeit löschen",
    "accountSettings.deactivating": "Wird deaktiviert…",
    "accountSettings.deactivateAccount2": "Konto deaktivieren",
    "accountSettings.avatarUploadFailed":
        "Hochladen des Avatars fehlgeschlagen",
    "accountSettings.failedToRemoveAvatar":
        "Avatar konnte nicht entfernt werden",
    "accountSettings.failedToSaveName": "Name konnte nicht gespeichert werden",
    "accountSettings.couldNotSetPresence":
        "Anwesenheit konnte nicht gesetzt werden",
    "accountSettings.failedToChangePassword":
        "Passwort konnte nicht geändert werden",
    "accountSettings.failedToDeactivateAccount":
        "Konto konnte nicht deaktiviert werden",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "{userId} abmelden",
    "accountSwitcher.confirm": "Bestätigen",
    "accountSwitcher.signOut2": "Abmelden",
    "accountSwitcher.addAccount": "Konto hinzufügen",
    "accountSwitcher.accountMenu": "Kontomenü",
    "accountSwitcher.closeAccountMenu": "Kontomenü schließen",
    "accountSwitcher.back": "Zurück",
    "accountSwitcher.setYourStatus": "Deinen Status festlegen",
    "accountSwitcher.setAStatus": "Status festlegen",
    "accountSwitcher.editProfile": "Profil bearbeiten",
    "accountSwitcher.switchAccounts": "Konto wechseln",
    "accountSwitcher.couldNotSetPresence":
        "Anwesenheit konnte nicht gesetzt werden",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Anruf öffnen",
    "activeCallBanner.open": "Öffnen",
    "activeCallBanner.ringing": "Klingelt…",
    "activeCallBanner.voiceCallInCall": "Sprachanruf · {length} im Anruf",
    "activeCallBanner.leave": "Verlassen",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Meine Nachrichten rechtsbündig (Blasen-Layout)",
    "appearanceSettings.bubbleAllMessages": "Blasen für alle Nachrichten",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Nachrichten von allen, nicht nur deine",
    "appearanceSettings.floatingComposer": "Schwebendes Eingabefeld",
    "appearanceSettings.floatingComposerDesc":
        "Nachrichten sind dahinter und daneben zu sehen",
    "appearanceSettings.highlightMentions": "Erwähnungen hervorheben",
    "appearanceSettings.highlightMentionsDesc":
        "Erwähnungen, Antworten und Hervorhebungsregeln in Gelb",
    "appearanceSettings.showNameColours": "Namensfarben anzeigen",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Namen in der selbst gewählten Farbe",
    "appearanceSettings.spaceClickOverview": "Space-Übersicht anzeigen",
    "appearanceSettings.spaceClickOverviewDesc":
        "Statt den letzten Raum zu öffnen",
    "appearanceSettings.hideMutedUnread":
        "Ungelesen-Punkte bei stummgeschalteten Räumen ausblenden",
    "appearanceSettings.hideMutedUnreadDesc":
        "Erwähnungen und als ungelesen markierte Räume bleiben sichtbar",
    "appearanceSettings.splitHomeDms": "Direktnachrichten von Start trennen",
    "appearanceSettings.splitHomeDmsDesc":
        "Eigene Schaltfläche in der Space-Leiste",
    "appearanceSettings.hideEmptyHome": "Start ausblenden, wenn leer",
    "appearanceSettings.hideEmptyHomeDesc":
        "Solange alle deine Räume in Spaces sind",
    "appearanceSettings.homeAllRooms": "Alle Chats unter Start anzeigen",
    "appearanceSettings.homeAllRoomsDesc":
        "Fügt eine #-Schaltfläche für Räume hinzu, die in keinem Space sind",
    "appearanceSettings.keepRoomListOpen": "Raumliste geöffnet lassen",
    "appearanceSettings.roomListStyle": "Stil der Raumliste",
    "appearanceSettings.roomListStyleHint":
        "Mit Symbolen oder den Bildern der Räume. Die Reihenfolge stellst du im Menü der Raumliste ein.",
    "appearanceSettings.roomListChannels": "Kanäle",
    "appearanceSettings.roomListClassic": "Klassisch",
    "appearanceSettings.roomListClassicNames": "Klassisch, ohne Nachrichten",
    "appearanceSettings.roomPictureSize": "Bildgröße",
    "appearanceSettings.roomPictureLarge": "Groß",
    "appearanceSettings.roomPictureMedium": "Mittel",
    "appearanceSettings.roomPictureSmall": "Klein",
    "appearanceSettings.donTAutoCloseTheRoom":
        "Beim Wechsel von Spaces. Öffnen eines Raums schließt sie.",
    "appearanceSettings.timestamps": "Zeitstempel",
    "appearanceSettings.timeFormat": "Zeitformat",
    "appearanceSettings.dateFormat": "Datumsformat",
    "appearanceSettings.customDatePattern": "Eigenes Datumsformat",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Vorschau:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· date-fns-Platzhalter, z. B. yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Ungültiges Format - verwende kleingeschriebene date-fns-Platzhalter wie yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Immer vollständige Daten anzeigen",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "Statt „Heute“ und „Gestern“",
    "appearanceSettings.reduceMotion": "Bewegung reduzieren",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "Die Einstellung deines Geräts gilt immer zusätzlich",
    "appearanceSettings.custom": "Benutzerdefiniert",
    "appearanceSettings.12Hour": "12 Stunden",
    "appearanceSettings.24Hour": "24 Stunden",
    "appearanceSettings.language": "Sprache",
    "appearanceSettings.displayLanguage": "Anzeigesprache",
    "appearanceSettings.displayLanguageHint": "Eine Änderung lädt die App neu.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Weiterleitung…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Einstellungen schließen",
    "appSettings.searchSettings": "Einstellungen durchsuchen…",
    "appSettings.clearSearch": "Suche leeren",
    "appSettings.searchSettings2": "Einstellungen durchsuchen",
    "appSettings.noSettingsMatch": "Keine passenden Einstellungen",
    "appSettings.noSettingsMatch2":
        "Keine Einstellungen passen zu „{searchQuery}“.",
    "appSettings.resultCount":
        "{count, plural, one {# Ergebnis} other {# Ergebnisse}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Weiterleitung…",
    "appShell.notificationAccountNotSignedIn":
        "Diese Benachrichtigung ist für {userId}, das auf diesem Gerät nicht angemeldet ist.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Thread",
    "appShell.noRoomsYet": "Noch keine Räume",
    "appShell.resizeRoomList": "Größe der Raumliste ändern",
    "appShell.createARoomOrStartA":
        "Erstelle einen Raum oder beginne eine Direktnachricht, um loszulegen.",
    "appShell.nothingInHome": "Nichts auf der Startseite",
    "appShell.allOfYourRoomsLiveIn":
        "Alle deine Räume befinden sich in Spaces - öffne einen, um sie zu sehen. Räume und Direktnachrichten außerhalb eines Space erscheinen hier.",
    "appShell.noDmOpen": "Keine Unterhaltung geöffnet",
    "appShell.noDmOpenDesc":
        "Wähle eine Direktnachricht aus der Liste oder beginne eine neue.",
    "appShell.openRoomList": "Raumliste öffnen",
    "appShell.someone": "Jemand",
    "appShell.isCalling": "{name} ruft an",
    "appShell.incomingCall": "Eingehender Anruf",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "Der Offline-Nachrichtenspeicher ist in dieser Sitzung nicht verfügbar, der Verlauf wird also nicht für das nächste Mal gespeichert.",
    "appShell.couldnTSendYourReplyIt":
        "Deine Antwort konnte nicht gesendet werden. Sie wurde als Entwurf gespeichert.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Deine Antwort aus der Benachrichtigung wurde als Entwurf gespeichert",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Dein Homeserver sendet dir keine Nachrichten blockierter Benutzer mehr, neue können also nicht angezeigt werden. Wenn du Nachrichten einer Person ausblenden, aber weiterhin lesen können möchtest, ignoriere sie stattdessen. Die Liste wird in deinem Konto gespeichert und gilt für alle deine Sitzungen.",
    "blockedUsersSettings.youHavenTBlockedAnyone":
        "Du hast niemanden blockiert.",
    "blockedUsersSettings.failed": "Fehlgeschlagen",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Ignorierte Benutzer",
    "ignoredUsers.description":
        "Nachrichten ignorierter Benutzer werden eingeklappt und lassen sich einzeln anzeigen. Du wirst nicht über sie benachrichtigt, und Direktnachrichten und Einladungen dieser Benutzer sind ausgeblendet. Die Liste gilt für alle deine Sitzungen, andere Apps blenden aber möglicherweise nichts aus.",
    "ignoredUsers.enabled": "Ignorierte Benutzer ausblenden",
    "ignoredUsers.none": "Du ignorierst niemanden.",
    "ignoredUsers.failed":
        "Deine Ignorierliste konnte nicht geändert werden. Versuche es erneut.",
    "ignoredUsers.ignoreFor": "Ignorieren für",
    "ignoredUsers.oneDay": "1 Tag",
    "ignoredUsers.oneWeek": "1 Woche",
    "ignoredUsers.untilTurnedOff": "Bis ich es wieder aufhebe",
    "ignoredUsers.until": "Ignoriert bis {time}",
    "ignoredUsers.messageFrom": "Nachricht von einem ignorierten Benutzer",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# ignorierte Nachricht} other {# ignorierte Nachrichten}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# blockierte Nachricht} other {# blockierte Nachrichten}}",
    "ignoredUsers.show": "Anzeigen",
    "ignoredUsers.hide": "Ausblenden",
    "ignoredUsers.invitesHidden":
        "Einladungen ignorierter Benutzer: {count} ausgeblendet.",
    "ignoredUsers.invitesShown":
        "Einladungen ignorierter Benutzer werden angezeigt.",
    "ignoredUsers.ignoreHint":
        "Klappt die Nachrichten dieser Person ein. Du kannst sie weiterhin anzeigen.",
    "ignoredUsers.blockHint":
        "Dein Homeserver sendet dir keine Nachrichten dieser Person mehr.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Sticker von diesen Personen sind auf diesem Gerät ausgeblendet. Ihre Nachrichten bleiben sichtbar.",
    "hiddenStickerSendersSettings.noneHidden":
        "Du hast von niemandem Sticker ausgeblendet.",
    "hiddenStickerSendersSettings.unhide": "Einblenden",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Profil",
    "callParticipantMenu.input": "Eingabe",
    "callParticipantMenu.output": "Ausgabe",
    "callParticipantMenu.opening": "Wird geöffnet…",
    "callParticipantMenu.message": "Nachricht",
    "callParticipantMenu.mention": "Erwähnen",
    "callParticipantMenu.userVolume": "Benutzerlautstärke",
    "callParticipantMenu.soundboardVolume": "Soundboard-Lautstärke",
    "callParticipantMenu.suppressNoise": "Hintergrundgeräusche unterdrücken",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Nicht nötig: Die App der Person macht das bereits",
    "callParticipantMenu.hideVideo": "Video ausblenden",
    "callParticipantMenu.kicking": "Wird entfernt…",
    "callParticipantMenu.confirmKick": "{name} wirklich entfernen?",
    "callParticipantMenu.kickFromRoom": "{name} aus dem Raum entfernen",
    "callParticipantMenu.banning": "Wird gebannt…",
    "callParticipantMenu.confirmBan": "{name} wirklich bannen?",
    "callParticipantMenu.ban": "{name} bannen",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Direktnachricht konnte nicht geöffnet werden",
    "callParticipantMenu.couldNotKick": "{name} konnte nicht entfernt werden",
    "callParticipantMenu.couldNotBan": "{name} konnte nicht gebannt werden",
    "callParticipantMenu.disconnectFromVoice": "Aus dem Sprachkanal trennen",
    "callParticipantMenu.disconnecting": "Wird getrennt…",
    "callParticipantMenu.confirmDisconnect":
        "Trennen von {name} aus dem Sprachkanal bestätigen?",
    "callParticipantMenu.couldNotDisconnect":
        "{name} konnte nicht getrennt werden",
    "callKick.notPermitted":
        "Du kannst dieses Mitglied nicht aus dem Sprachkanal trennen",
    "callKick.removedFromVoice": "{name} hat dich aus dem Sprachkanal entfernt",
    "callKick.removedByServer": "Du wurdest aus dem Anruf entfernt",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Ende-zu-Ende-verschlüsselt: Nur die Personen in diesem Anruf können ihn sehen und hören.",
    "callEncryption.encryptedShort": "Verschlüsselt",
    "callEncryption.partial":
        "Ende-zu-Ende-verschlüsselt, außer {names}: deren App sendet Ton und Video unverschlüsselt. Du kannst sie hören und sehen, sie dich aber nicht, bis ihre App verschlüsselte Anrufe unterstützt.",
    "callEncryption.partialShort": "Teilweise verschlüsselt",
    "callEncryption.notEncrypted":
        "Nicht Ende-zu-Ende-verschlüsselt: Der Anrufserver kann diesen Anruf sehen und hören. Anrufe in verschlüsselten Räumen sind verschlüsselt.",
    "callPopout.blocked":
        "Das Pop-out-Fenster konnte nicht geöffnet werden. Erlaube Pop-ups für diese Seite und versuche es erneut.",
    "callPopout.bringBack": "Zurückholen",
    "callPopout.focusWindow": "Fenster anzeigen",
    "callPopout.inOtherWindow": "Dieser Anruf läuft in einem Pop-out-Fenster.",
    "callPopout.popOut": "Anruf in Fenster öffnen",
    "callPopout.returnToMain": "Zum Hauptfenster zurückkehren",
    "callPopout.windowTitle": "{room} (Anruf)",
    "callView.ringing": "Klingelt…",
    "callView.openChat": "Chat öffnen",
    "callView.noOneIsInThisCall": "Niemand ist in diesem Anruf",
    "callView.backToGrid": "Zurück zum Raster",
    "callView.widgets": "Widgets",
    "callView.noWidgets": "Keine Widgets in diesem Raum.",
    "callView.openWidgetInCall": "{widget} im Anruf öffnen",
    "callView.closeWidgetInCall": "{widget} im Anruf schließen",
    "callView.focusWidget": "{widget} anzeigen",
    "callView.closeWidget": "Widget schließen",
    "callView.widgetInMainWindow": "Im Hauptfenster öffnen",
    "callView.widgetInCall": "Im Anruf geöffnet",
    "callView.openInCall": "Im Anruf öffnen",
    "callView.showWidgetHere": "Stattdessen hier anzeigen",
    "callView.screenShareQuality": "Qualität der Bildschirmfreigabe",
    "callView.optionsFor": "Optionen für {name}",
    "callView.muted": "Stummgeschaltet",
    "callView.deafened": "Ton aus",
    "callView.mutedForYou": "Für dich stummgeschaltet",
    "callView.deviceCountPill": "{count} Geräte",
    "callView.thisDevice": "Dieses Gerät",
    "callView.enableAudio": "Audio aktivieren",
    "callView.onHold": "Gehalten, während ein anderer Anruf aktiv ist",
    "callView.resume": "Fortsetzen",
    "callView.speakerOn": "Lautsprecher verwenden",
    "callView.speakerOff": "Lautsprecher ausschalten",
    "callView.unmute": "Stummschaltung aufheben",
    "callView.undeafen": "Ton einschalten",
    "callView.deafen": "Ton ausschalten",
    "callView.disconnect": "Trennen",
    "callView.joinCall": "Anruf beitreten",
    "callView.muteShareAudio": "Freigabe-Ton stummschalten",
    "callView.unmuteShareAudio": "Freigabe-Ton aktivieren",
    "callView.you": "Du",
    "callView.sScreen": "Bildschirm von {name}",
    "callView.yourScreen": "Dein Bildschirm",
    "callView.exitSpotlightFor": "Hervorhebung von {label} beenden",
    "callView.spotlight": "{label} hervorheben",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Umfrage erstellen",
    "createPollDialog.create": "Erstellen",
    "createPollDialog.hideResultsUntilClosed":
        "Ergebnisse bis zum Ende verbergen",
    "createPollDialog.question": "Frage",
    "createPollDialog.askSomething": "Stell eine Frage…",
    "createPollDialog.options": "Optionen",
    "createPollDialog.option": "Option {value}",
    "createPollDialog.removeOption": "Option entfernen",
    "createPollDialog.addOption": "+ Option hinzufügen",
    "createPollDialog.allowSelectingMultipleOptions":
        "Mehrfachauswahl erlauben",
    "createPollDialog.creating": "Wird erstellt…",
    "createPollDialog.failedToCreatePoll":
        "Umfrage konnte nicht erstellt werden",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "Die Verschlüsselung ist auf diesem Gerät aus, weil der Speicher voll ist: Verschlüsselte Nachrichten können weder gelesen noch gesendet werden. Gib Speicherplatz frei und versuche es dann erneut.",
    "cryptoUnavailableBanner.offLocked":
        "Die Verschlüsselung ist auf diesem Gerät aus, weil eine Benachrichtigung ihre Schlüssel noch verwendet hat: Verschlüsselte Nachrichten können weder gelesen noch gesendet werden.",
    "cryptoUnavailableBanner.offOther":
        "Die Verschlüsselung ist auf diesem Gerät aus: Verschlüsselte Nachrichten können weder gelesen noch gesendet werden, und die Schlüssel dieses Geräts wurden nicht veröffentlicht.",
    "cryptoUnavailableBanner.tryAgain": "Erneut versuchen",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Gib zuerst Speicherplatz frei",
    "cryptoUnavailableBanner.syncPaused":
        "Die Verschlüsselung konnte nicht starten, daher synchronisiert diese Sitzung nicht mehr, damit die Schlüssel, die andere dir senden, erhalten bleiben. Neu laden, um es erneut zu versuchen.",
    "cryptoUnavailableBanner.syncPaused.app":
        "Die Verschlüsselung konnte nicht starten, daher synchronisiert diese Sitzung nicht mehr, damit die Schlüssel, die andere dir senden, erhalten bleiben. Starte Zam neu, um es erneut zu versuchen.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Verschlüsselungswarnung schließen",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Soundboard",
    "soundboard.yourVolume": "Lautstärke deiner Sounds",
    "soundboard.empty":
        "Noch keine Sounds. Füge welche unter Einstellungen, Emotes oder in den Einstellungen eines Raums hinzu.",
    "soundboard.sendFailed":
        "Der Sound konnte nicht an den Anruf gesendet werden.",
    "soundboard.add": "Sound hinzufügen",
    "soundboard.limits": "Audiodateien bis {seconds} Sekunden und {kb} KB.",
    "soundboard.pack": "Paket",
    "soundboard.newPack": "Neues Paket",
    "soundboard.packName": "Paketname",
    "soundboard.enterAPackName": "Gib einen Paketnamen ein.",
    "soundboard.name": "Sound-Name",
    "soundboard.uploadFailed": "Der Sound konnte nicht hochgeladen werden.",
    "soundboard.removeFailed": "Das konnte nicht entfernt werden.",
    "soundboard.previewFailed": "Der Sound konnte nicht abgespielt werden.",
    "soundboard.preview": "Vorhören",
    "soundboard.remove": "Sound entfernen",
    "soundboard.notFound": "Dieser Sound ist nicht mehr im Pack.",
    "soundboard.noSounds": "Keine Sounds in diesem Paket",
    "soundboard.deletePack": "Paket löschen",
    "soundboard.deletePackDetail":
        "Das Paket und alle seine Sounds werden gelöscht.",
    "soundboard.normalizeTitle": "„{name}“ normalisieren?",
    "soundboard.normalizeDetail":
        "Jeder Sound, der mindestens 1 dB von der Ziellautheit abweicht, wird neu kodiert. Das kann die Qualität leicht verringern.",
    "soundboard.inheritedFrom": "Aus {sourceName}",
    "soundboard.addToMine": "Zu meinen hinzufügen",
    "soundboard.useEverywhere": "In jedem Anruf verwenden",
    "soundboard.usedEverywhere": "In jedem Anruf",
    "soundboard.useEverywhereHint":
        "Biete dieses Paket in deinen Anrufen in jedem Raum an, nicht nur in diesem.",
    "soundboard.globalFailed":
        "Konnte nicht ändern, wo dieses Paket angeboten wird.",
    "soundboard.addedToYours":
        "{count, plural, one {# Sound zu deinem Paket hinzugefügt.} other {# Sounds zu deinem Paket hinzugefügt.}}",
    "soundboard.heardInCall": "In diesem Anruf abgespielt",
    "soundboard.addToMySoundboard": "Zu meinem Soundboard hinzufügen",
    "soundboard.addToMineNamed": "{name} zu meinem Soundboard hinzufügen",
    "soundboard.copyFailed": "Der Sound konnte nicht hinzugefügt werden.",
    "soundboard.joinSoundFailed":
        "Dein Beitrittssound konnte nicht gespeichert werden.",
    "soundboard.alreadyYours": "Bereits in deinem Paket.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Verwende 1 bis 100 Buchstaben, Ziffern, Bindestriche oder Unterstriche (A-Z, 0-9). Leerzeichen werden zu Unterstrichen.",
    "soundboard.noPermission":
        "Du kannst in diesem Raum keine Sounds bearbeiten.",
    "soundboard.notAudio": "Das ist keine Audiodatei.",
    "soundboard.tooBig": "Diese Datei ist zu groß.",
    "soundboard.tooLong":
        "Sounds dürfen höchstens {seconds} Sekunden lang sein.",
    "soundboard.unreadable": "Diese Audiodatei konnte nicht gelesen werden.",
    "soundboard.emoji": "Emoji",
    "soundboard.noEmoji": "Kein Emoji",
    "soundboard.clearEmoji": "Emoji entfernen",
    "soundboard.editEmoji": "Emoji bearbeiten",
    "soundboard.emojiFailed": "Das Emoji konnte nicht gespeichert werden.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Bild auswählen",
    "packUpload.chooseSound": "Sound auswählen",
    "packUpload.stop": "Stopp",
    "packUpload.notAnImage":
        "Diese Datei ist kein Bild. Verwende ein Bild oder ein Video mit höchstens 20 Sekunden und 8 MB.",
    "packUpload.imageHint":
        "Für ein scharfes Bild nimm mindestens 128×128 Pixel für Emojis und 512×512 für Sticker. Emojis und Sticker sind auch in verschlüsselten Räumen nicht verschlüsselt, dein Homeserver kann sie also sehen.",
    "packUpload.failed": "Die Datei konnte nicht hinzugefügt werden.",
    "packUpload.volume": "Lautstärke",
    "packUpload.normalize": "Angleichen",
    "packUpload.clipping":
        "Bei dieser Lautstärke wird der Ton übersteuert. Senke sie, um Verzerrungen zu vermeiden.",
    "soundboard.normalize": "Lautstärke angleichen",
    "soundboard.normalizeProgress": "{done} von {total} angeglichen",
    "soundboard.normalizeStop": "Stoppen",
    "soundboard.normalizeDone":
        "Angeglichen: {changed}, übersprungen: {skipped}, fehlgeschlagen: {failed}.",
    "soundboard.normalizeStopped":
        "Abgebrochen. Angeglichen: {changed}, übersprungen: {skipped}, fehlgeschlagen: {failed}.",
    "soundboard.normalizeFailed":
        "Die angeglichenen Sounds konnten nicht gespeichert werden.",
    "customPackSettings.add": "Hinzufügen: {singular}",
    "customPackSettings.shortcode": "Kürzel",
    "customPackSettings.sticker": "Sticker",
    "customPackSettings.remove": "Entfernen: {toLowerCase}",
    "customPackSettings.removeDetail":
        "In bereits gesendeten Nachrichten wird es weiterhin angezeigt.",
    "customPackSettings.image": "Bild",
    "customPackSettings.chooseAtLeastOneUsage":
        "Wähle mindestens eine Verwendung.",
    "customPackSettings.failedToRemove": "Entfernen fehlgeschlagen: {singular}",
    "customPackSettings.failedToUpdateUsage":
        "Verwendung konnte nicht aktualisiert werden",
    "customPackSettings.noCustomImages": "Keine eigenen Bilder",
    "customPackSettings.noCustomEmojis": "Keine eigenen Emojis",
    "customPackSettings.noCustomStickers": "Keine eigenen Sticker",
    "customPackSettings.stagedPreview": "Vorschau des ausgewählten Bildes",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(leer)",
    "debugEventItem.redacted": "ENTFERNT",
    "debugEventItem.id": "ID: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "DEBUG-PANEL",
    "debugPanel.sync": "Sync:",
    "debugPanel.refresh": "↻ aktualisieren",
    "debugPanel.copied": "kopiert",
    "debugPanel.copy": "⧉ kopieren",
    "debugPanel.unreadState": "UNGELESEN-STATUS",
    "debugPanel.unread": "ungelesen:",
    "debugPanel.highlight": "hervorgehoben:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx im Verlauf:",
    "debugPanel.noReceipt": "keine Bestätigung",
    "debugPanel.n1NotInWindow": "-1 (nicht im Fenster!)",
    "debugPanel.events": "/ {totalEvents} Ereignisse",
    "debugPanel.lastEventSender": "Absender des letzten Ereignisses:",
    "debugPanel.me": "(ich:",
    "debugPanel.notificationEventsAfterReadMarker":
        "Benachrichtigende Ereignisse nach der Lesemarkierung:",
    "debugPanel.from": "[{formatTs}] {getType} von {value} - {msgPreview}",
    "debugPanel.pushRules": "PUSH-REGELN",
    "debugPanel.default": "(Standard)",
    "debugPanel.actions": "Aktionen: {stringify}",
    "debugPanel.conditions": "Bedingungen: {stringify}",
    "debugPanel.noPushRulesFound": "keine Push-Regeln gefunden",
    "debugPanel.readReceiptsEventsWithReceipts":
        "LESEBESTÄTIGUNGEN ({length} Ereignisse mit Bestätigungen)",
    "debugPanel.noReceipts": "keine Bestätigungen",
    "debugPanel.urlPreviewInspector": "URL-VORSCHAU-INSPEKTOR",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "STORE-NACHRICHTEN ({length}) - was die Oberfläche anzeigt",
    "debugPanel.redacted": "ENTFERNT",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "leer",
    "debugPanel.pendingEvents": "AUSSTEHENDE EREIGNISSE ({length})",
    "debugPanel.rawTimelineEvents": "ROHER VERLAUF ({length} Ereignisse)",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Hardwarebeschleunigung",
    "gpuDebug.hardwareAccelerationHint":
        "Bei schwarzen Videos ausschalten. Neustart nötig.",
    "gpuDebug.gameAuto":
        "Ohne GPU neu starten, wenn ein Spiel sie abstürzen lässt",
    "gpuDebug.gameAutoHint":
        "Belegt ein Spiel den GPU-Speicher und stürzt Zams Grafik immer wieder ab, startet Zam ohne Hardwarebeschleunigung neu, bis das Spiel beendet ist. Beim nächsten Mal startet es neu, sobald dieses Spiel beginnt. Benötigt die Spielerkennung unter Einstellungen > Allgemein. Wartet das Ende eines Anrufs ab.",
    "gpuDebug.gameAutoBlind":
        "Zam kann deine Spiele nicht sehen: Aktiviere die Spielerkennung unter Einstellungen > Allgemein und erlaube den angeforderten Zugriff.",
    "gpuDebug.gameAutoActive": "Läuft ohne GPU, bis das Spiel beendet ist.",
    "gpuDebug.restartToApply": "Starte Zam neu, um diese Änderung anzuwenden.",
    "gpuDebug.restart": "Neu starten",
    "gpuDebug.videoDecoding": "Videodekodierung",
    "gpuDebug.decodeHardware": "Hardware",
    "gpuDebug.decodeSoftware": "Software",
    "gpuDebug.decodeUnsupported": "Nicht unterstützt",
    "gpuDebug.videoEncode": "Hardware-Videokodierung",
    "gpuDebug.videoEncodeHint":
        "Ausschalten, wenn andere ein fehlerhaftes Bild sehen. Neustart nötig.",
    "gpuDebug.videoEncodeCrashed":
        "Automatisch ausgeschaltet, weil der Grafiktreiber beim Kodieren abgestürzt ist. Nach einem Treiberupdate wieder an, oder schalte es ein, um es erneut zu versuchen.",
    "gpuDebug.videoEncoding": "Videokodierung",
    "gpuDebug.videoEncodingHint":
        "Anrufe senden den unter Sprache und Video gewählten Codec (standardmäßig H.264). Das Anrufstatistik-Fenster zeigt, welchen Encoder ein Anruf verwendet.",
    "gpuDebug.encodeTest": "H.264-Encoder-Test ausführen",
    "gpuDebug.encodeTestHint":
        "Kodiert pro Größe 60 Bilder wie ein Anruf. Hardware sollte pro Bild deutlich schneller sein als Software.",
    "gpuDebug.encodeTestRejected": "Vom Encoder abgelehnt",
    "gpuDebug.encodeTestResult": "{chunks} Chunks, {ms} ms pro Bild",
    "gpuDebug.skiaGraphite": "Skia-Graphite-Renderer (experimentell)",
    "gpuDebug.skiaGraphiteHint":
        "Bei flackerndem Fenster ausschalten. Neustart nötig.",
    "gpuDebug.skiaGraphiteFailed":
        "Automatisch deaktiviert, weil der Start fehlschlug oder der GPU-Prozess abstürzte. Zum erneuten Versuch wieder aktivieren.",
    "gpuDebug.nvidiaEncode": "NVIDIA-Videokodierung (experimentell)",
    "gpuDebug.nvidiaEncodeHint":
        "H.264-Anrufe und Bildschirmfreigaben mit NVENC. Neustart nötig.",
    "gpuDebug.featureStatus": "Funktionsstatus",
    "gpuDebug.details": "Details",
    "gpuExperiments.title": "GPU-Experimente",
    "gpuExperiments.intro":
        "Zum Testen von Videoproblemen. Änderungen gelten nach einem Neustart. Bleibt Zam keine 15 Sekunden offen, lässt der nächste Start sie weg.",
    "gpuExperiments.paused":
        "Der letzte Start mit diesen Optionen ist fehlgeschlagen, daher sind sie aus. Ändere eine, um es erneut zu versuchen.",
    "gpuExperiments.driver": "Videotreiber und Vulkan-Layer",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Protokolle",
    "gpuExperiments.on": "An",
    "gpuExperiments.test": "Videowiedergabe testen",
    "gpuExperiments.testHint":
        "Spielt fünf kurze Clips ab und prüft das Bild. Jeder Clip sollte rote, grüne und blaue Balken zeigen.",
    "gpuExperiments.run": "Starten",
    "gpuExperiments.testing": "Test läuft…",
    "gpuExperiments.report": "Bericht",
    "gpuExperiments.reportHint":
        "Testergebnisse, GPU-Details, Optionen und das Protokoll in einem Text. Er kann Servernamen enthalten.",
    "gpuExperiments.tenBitHint":
        "nv12: 8-Bit-Bilder (Standard bei NVIDIA). p010: volle 10 Bit. relabel: 8-Bit-Bilder, als 10 Bit ausgegeben. off: kein 10-Bit-Video auf der GPU.",
    "gpuExperiments.sandboxHint": "Weniger sicher. Nur für einen kurzen Test.",
    "gpuExperiments.keepAfterCrash": "Vulkan nach Abstürzen behalten",
    "gpuExperiments.keepAfterCrashHint":
        "Sonst wechselt Zam nach zwei GPU-Abstürzen während eines Videos zurück zum GL-Pfad.",
    "gpuExperiments.log": "Ausgabe in ein Protokoll schreiben",
    "gpuExperiments.logHint":
        "Zusammen mit den Protokollen darunter einschalten.",
    "gpuExperiments.allLogs": "Alle Protokolle einschalten",
    "gpuExperiments.showLog": "Protokoll anzeigen",
    "gpuExperiments.clearLog": "Protokoll leeren",
    "gpuExperiments.logEmpty": "Das Protokoll ist leer.",
    "gpuExperiments.extraEnv": "Zusätzliche Umgebungsvariablen",
    "gpuExperiments.extraEnvHint":
        "NAME=Wert, durch Leerzeichen getrennt. Nur NVD_, ZAM_VK_, __GL_ und einige andere werden angenommen.",
    "gpuExperiments.extraFeatures": "Zusätzliche Chromium-Funktionen",
    "gpuExperiments.extraDisabledFeatures":
        "Abzuschaltende Chromium-Funktionen",
    "gpuExperiments.extraSwitches": "Zusätzliche Chromium-Schalter",
    "gpuExperiments.extraSwitchesHint":
        "Durch Leerzeichen getrennt. Nur Grafik- und Videoschalter werden angenommen.",
    "gpuExperiments.reset": "Alles zurücksetzen",
    "gpuDebug.nvidiaVideo": "NVIDIA-Videodekodierung",
    "gpuDebug.nvidiaVideoHint":
        "Automatisch nutzt Vulkan, außer unter Wayland (dort aus)",
    "gpuDebug.nvidiaVideoActive": "Gerade aktiv.",
    "gpuDebug.nvidiaVideoInactive": "Gerade nicht aktiv.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam ist nach einem Absturz des GPU-Prozesses zum GL-Pfad zurückgekehrt. Wähle Vulkan, um es erneut zu versuchen.",
    "gpuDebug.nvidiaVideoAuto": "Automatisch",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Aus",
    "settingsNav.keybinds": "Tastenkürzel",
    "settingsSearch.spaceClickOverview": "Space-Übersicht statt Raum öffnen",
    "settingsSearch.keyboardShortcuts": "Tastenkürzel",
    "keybinds.intro":
        "Klicke auf ein Tastenkürzel, um es zu ändern, und drücke dann die neuen Tasten. Tastenkürzel funktionieren, solange Zam im Vordergrund ist. Push-to-Talk und Push-to-Mute können auch eine Maus-Seitentaste oder eine einzelne Modifikatortaste nutzen.",
    "keybinds.resetAll": "Alle zurücksetzen",
    "keybinds.removedFrom": "Diese Tasten wurden entfernt von: {actions}",
    "keybinds.changeFor": "Tastenkürzel für {action} ändern",
    "keybinds.pressKey": "Tasten drücken… (Esc bricht ab)",
    "keybinds.pressKeyOrButton":
        "Taste oder Maustaste drücken… (Esc bricht ab)",
    "keybinds.notSet": "Nicht festgelegt",
    "keybinds.clear": "Tastenkürzel entfernen",
    "keybinds.clearFor": "Tastenkürzel für {action} entfernen",
    "keybinds.reset": "Auf Standard zurücksetzen",
    "keybinds.resetFor": "{action} auf Standard zurücksetzen",
    "keybinds.pushToTalkHint":
        "Mit einer Taste ist Push-to-Talk an: In Anrufen sendet dein Mikrofon nur, solange sie gedrückt ist.",
    "keybinds.pushToMuteHint":
        "Dein Mikrofon ist stumm, solange diese Taste gedrückt ist.",
    "keybinds.navigateBackHint": "Die Zurück-Taste deiner Maus macht das auch.",
    "keybinds.navigateForwardHint":
        "Die Vorwärts-Taste deiner Maus macht das auch.",
    "keybinds.globalVoice":
        "Auch funktionieren, wenn Zam nicht im Vordergrund ist",
    "keybinds.globalVoiceHint":
        "Tasten für Sprache und Streamer-Modus gehen auch in anderen Apps",
    "keybinds.globalWayland":
        "Hier nicht verfügbar: Dieser Wayland-Desktop bietet Apps keine globalen Tastenkürzel an (das GlobalShortcuts-Portal), daher funktionieren Sprach-Tastenkürzel nur, solange Zam im Vordergrund ist.",
    "keybinds.globalPermission":
        "macOS muss das zuerst erlauben: Aktiviere Zam unter Systemeinstellungen > Datenschutz & Sicherheit > Bedienungshilfen und kehre dann zu Zam zurück.",
    "keybinds.globalOpenSettings": "Systemeinstellungen öffnen",
    "keybinds.globalError":
        "Zam konnte nicht auf Tasten in anderen Apps achten ({error}). Sprach-Tastenkürzel funktionieren, solange Zam im Vordergrund ist.",
    "keybinds.globalPortalHint":
        "Funktioniert in anderen Apps. Dein Desktop fragt eventuell nach.",
    "keybinds.globalPortalAssigned": "Von deinem Desktop zugewiesene Tasten:",
    "keybinds.globalPortalMouse":
        "Maustasten können keine Desktop-Tastenkürzel sein: Wähle dafür in den Einstellungen deines Desktops eine Taste.",
    "keybinds.globalPortalConfigure": "In den Systemeinstellungen ändern",
    "keybinds.globalPortalError":
        "Dein Desktop hat die Tastenkürzel nicht eingerichtet ({error}). Schalte dies aus und wieder ein, um es erneut zu versuchen.",
    "keybinds.helpTitle": "Tastenkürzel",
    "keybinds.customize": "Anpassen",
    "keybinds.category.navigation": "Navigation",
    "keybinds.category.chat": "Chat",
    "keybinds.category.voice": "Sprache und Anrufe",
    "keybinds.category.app": "App",
    "keybinds.category.plugins": "Plugins",
    "keybinds.action.quickSwitcher": "Schnellwechsler",
    "keybinds.action.prevChannel": "Vorheriger Kanal",
    "keybinds.action.nextChannel": "Nächster Kanal",
    "keybinds.action.prevUnreadChannel": "Vorheriger ungelesener Kanal",
    "keybinds.action.nextUnreadChannel": "Nächster ungelesener Kanal",
    "keybinds.action.prevMentionChannel": "Vorheriger Kanal mit Erwähnungen",
    "keybinds.action.nextMentionChannel": "Nächster Kanal mit Erwähnungen",
    "keybinds.action.prevServer": "Vorheriger Space",
    "keybinds.action.nextServer": "Nächster Space",
    "keybinds.action.goToHome": "Zur Startseite",
    "keybinds.action.goToSpace": "Zu Space {n}",
    "keybinds.action.navigateBack": "Zurück",
    "keybinds.action.navigateForward": "Vorwärts",
    "keybinds.action.previousTextChannel": "Zum vorherigen Kanal zurück",
    "keybinds.action.returnToCall": "Zum Anruf zurück",
    "keybinds.action.markChannelRead": "Kanal als gelesen markieren",
    "keybinds.action.markServerRead": "Space als gelesen markieren",
    "keybinds.action.jumpToOldestUnread":
        "Zur ältesten ungelesenen Nachricht springen",
    "keybinds.action.emojiPicker": "Emoji-Auswahl",
    "keybinds.action.gifPicker": "GIF-Auswahl",
    "keybinds.action.stickerPicker": "Sticker-Auswahl",
    "keybinds.action.uploadFile": "Datei hochladen",
    "keybinds.action.search": "Suchen",
    "keybinds.action.togglePins": "Angeheftete Nachrichten",
    "keybinds.action.toggleInbox": "Benachrichtigungseingang",
    "keybinds.action.toggleMembers": "Mitgliederliste",
    "keybinds.action.toggleMute": "Stummschalten umschalten",
    "keybinds.action.toggleDeafen": "Taubschalten umschalten",
    "keybinds.action.pushToTalk": "Push-to-Talk",
    "keybinds.action.pushToMute": "Push-to-Mute",
    "keybinds.action.answerCall": "Eingehenden Anruf annehmen",
    "keybinds.action.declineCall": "Eingehenden Anruf ablehnen",
    "keybinds.action.startCall": "Anruf in diesem Raum starten oder beitreten",
    "keybinds.action.toggleCamera": "Kamera umschalten",
    "keybinds.action.toggleScreenShare": "Bildschirmfreigabe umschalten",
    "keybinds.action.leaveCall": "Anruf verlassen",
    "keybinds.action.openSettings": "Einstellungen öffnen",
    "keybinds.action.createDm": "Neue Direktnachricht",
    "draftDm.intro": "Das ist der Anfang deiner Direktnachrichten mit {name}.",
    "draftDm.lazyNote":
        "Erst mit deiner ersten Nachricht wird etwas erstellt. Dann wird {name} eingeladen.",
    "draftDm.placeholder": "Nachricht an {name}",
    "draftDm.send": "Senden",
    "draftDm.starting": "Unterhaltung wird gestartet...",
    "draftDm.encrypted": "Wird Ende-zu-Ende-verschlüsselt",
    "draftDm.discard": "Entwurf verwerfen",
    "draftDm.couldNotStart": "Die Unterhaltung konnte nicht gestartet werden",
    "keybinds.action.createOrJoinSpace": "Space erstellen oder beitreten",
    "keybinds.action.shortcutsHelp": "Tastenkürzel anzeigen",
    "keybinds.action.toggleDebug": "Debug-Panel umschalten",
    "keybinds.action.toggleStreamerMode": "Streamer-Modus umschalten",
    "quickSwitcher.title": "Wohin möchtest du?",
    "quickSwitcher.placeholder": "Räume, Direktnachrichten und Spaces suchen",
    "quickSwitcher.recentAndUnread": "Zuletzt besucht und ungelesen",
    "quickSwitcher.noResults": "Keine Treffer",
    "quickSwitcher.mentioned": "Erwähnt",
    "quickSwitcher.space": "Space",
    "quickSwitcher.home": "Startseite",
    "quickSwitcher.hint": "↑↓ zum Bewegen, Enter zum Öffnen, Esc zum Schließen",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Entwickler",
    "debugSettings.showAllEvents": "Alle Ereignisse anzeigen",
    "debugSettings.orderHints": "Hinweise zur Nachrichtenreihenfolge",
    "debugSettings.orderHintsHint":
        "Nach dem zuletzt Gesehenen sortieren statt nach Serverreihenfolge",
    "debugSettings.disableGallerySend": "Keine Galerien senden",
    "debugSettings.disableGallerySendHint":
        "Jede Datei einzeln senden, nicht als Galerie (MSC4274)",
    "debugSettings.preUploadAttachments": "Anhänge vor dem Senden hochladen",
    "debugSettings.preUploadAttachmentsHint":
        "Schnelleres Senden. Entfernte Dateien zählen zum Upload-Limit.",
    "debugSettings.lowMemoryDecoding": "Fotos speichersparend dekodieren",
    "debugSettings.lowMemoryDecodingHint":
        "Dekodiert verschlüsselte Fotos einzeln. Weniger RAM, aber langsamer.",
    "debugSettings.matrixUriRoomLinks": "Raumlinks als matrix:-URIs",
    "debugSettings.matrixUriRoomLinksHint":
        "Statt matrix.to. Manche Clients können sie nicht öffnen.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Systemmenü für Nachrichten auf dem Desktop",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "Rechtsklick öffnet das Systemmenü statt dem von Zam",
    "debugSettings.imageMaxMegabytes": "Maximale Bildgröße (MB)",
    "debugSettings.imageMaxMegabytesHint":
        "Größere Bilder werden nicht geladen, sondern als Download-Karte angezeigt. 0 = keine Grenze.",
    "debugSettings.imageMaxMegapixels": "Maximale Bildauflösung (Megapixel)",
    "debugSettings.imageMaxMegapixelsHint":
        "Bilder mit mehr Pixeln werden nicht geladen, sondern als Download-Karte angezeigt. 0 = keine Grenze.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Dein Homeserver unterstützt keine Sticky-Events.",
    "debugSettings.stickyCallMembership": "Sticky-Anrufmitgliedschaft",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Clients, die nur Raumstatus lesen, sehen dich nicht.",
    "debugSettings.indexSync": "Nachrichtenindex-Sync",
    "debugSettings.indexSyncHint":
        "Suchindex-Einträge werden mit deinen anderen verifizierten Sitzungen ausgetauscht. Beide Sitzungen müssen diese Version nutzen. Sitzungen: berechtigt / verifiziert / alle. Chunks: gesendet / empfangen.",
    "debugSettings.indexSyncOff":
        "Index-Sync läuft nicht: Die Indizierung verschlüsselter Räume muss aktiviert sein.",
    "debugSettings.indexSyncNow": "Jetzt synchronisieren",
    "debugSettings.indexSyncNever": "nie",
    "debugSettings.searchIndex": "Suchindex",
    "debugSettings.searchIndexHint":
        "Indiziert jetzt den gesamten Verlauf aller verschlüsselten Räume auf diesem Gerät, statt langsam im Hintergrund. Das nutzt während des Laufs Netzwerk und Speicher.",
    "debugSettings.searchIndexBuild": "Vollständigen Index jetzt erstellen",
    "debugSettings.searchIndexCancel": "Abbrechen",
    "debugSettings.searchIndexBar": "Fortschritt des vollständigen Index",
    "debugSettings.searchIndexProgress":
        "{done} von {total} Räumen fertig, {messages} Nachrichten hinzugefügt",
    "debugSettings.searchIndexPages": "{pages} Seiten geladen",
    "debugSettings.searchIndexCurrentRoom": "Indexiere: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Neue Nachrichten in {room} werden nachgeholt",
    "debugSettings.searchIndexHistoryRoom":
        "{room} wird indexiert, zurück bis {date}",
    "debugSettings.searchIndexStartRoom":
        "{room} wird indexiert, erste Nachricht erreicht",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# Raum hatte einen Fehler und wird später erneut versucht} other {# Räume hatten einen Fehler und werden später erneut versucht}}",
    "debugSettings.searchIndexWaitingSync":
        "Warten, bis die Synchronisierung aufgeholt hat",
    "debugSettings.searchIndexComplete":
        "Fertig: Alle verschlüsselten Räume sind indiziert.",
    "debugSettings.searchIndexPartial":
        "Fertig, aber {failed} Räume sind noch nicht fertig. Der Hintergrunddienst versucht es erneut.",
    "debugSettings.searchIndexStorage":
        "Angehalten: Der Speicher ist fast voll.",
    "debugSettings.prefetchTitle": "Hintergrund-Download (Android)",
    "debugSettings.prefetchHint":
        "Lädt verschlüsselte Verlaufsseiten im Hintergrund, solange die App nicht im Vordergrund ist. Sie bleiben verschlüsselt, bis der Index sie liest.",
    "debugSettings.prefetchPages": "Wartende Seiten",
    "debugSettings.prefetchSize": "Größe",
    "debugSettings.prefetchRooms": "Räume",
    "debugSettings.prefetchLastRun": "Letzter Lauf",
    "debugSettings.prefetchLastResult": "Letztes Ergebnis",
    "debugSettings.prefetchLastError": "Letzter Fehler",
    "debugSettings.prefetchRefresh": "Aktualisieren",
    "debugSettings.searchIndexAborted": "Abgebrochen.",
    "debugSettings.searchIndexUnavailable":
        "Angehalten: Der Index läuft auf diesem Gerät nicht.",
    "debugSettings.searchIndexDisabled":
        "Aktiviere zuerst die Indizierung verschlüsselter Räume in den Datenschutzeinstellungen.",
    "debugSettings.searchIndexNotRunning":
        "Der Index läuft gerade nicht. Er startet, sobald die App vollständig geladen ist.",
    "debugSettings.indexSyncSessions": "Sitzungen",
    "debugSettings.indexSyncAsked": "Angefragt",
    "debugSettings.indexSyncRoomsMissing": "Räume mit Lücken",
    "debugSettings.indexSyncRequestsReceived": "Empfangene Anfragen",
    "debugSettings.indexSyncChunks": "Chunks",
    "debugSettings.indexSyncMerged": "Zusammengeführte Einträge",
    "debugSettings.indexSyncRedactions": "Synchronisierte Löschungen",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Jedes Matrix-Ereignis des Verlaufs im Chat anzeigen.",
    "debugSettings.ignoreCodecSupport":
        "Gemeldete Codec-Unterstützung ignorieren",
    "debugSettings.ignoreCodecSupportHint":
        "Gewählten Codec senden, auch wenn andere ihn nicht abspielen können",
    "debugSettings.h264ProfileFix": "GPU-H.264-Profilkorrektur",
    "debugSettings.h264ProfileFixHint":
        "GPU-H.264 behalten, wenn der Server Constrained Baseline verlangt",
    "debugSettings.voiceProcessing": "Sprachverarbeitung",
    "debugSettings.pauseGate": "Pausen-Gate",
    "debugSettings.pauseGateHint":
        "Pausen 20 dB leiser. Kann leise Wortanfänge abschneiden.",
    "debugSettings.noiseAttenuationLimit":
        "Grenze der Rauschunterdrückung: {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "Für DeepFilterNet3 und DPDFNet. 100 ist unbegrenzt (Standard {value}).",
    "debugSettings.soundboardInterval": "Soundboard-Abstand: {value} ms",
    "debugSettings.soundboardIntervalHint":
        "Schnellere Sounds einer Person werden ignoriert (Standard 250)",
    "debugSettings.syncStatus": "Sync-Status",
    "debugSettings.clientLogs": "Client-Protokolle",
    "debugSettings.clientLogsHint":
        "Alles, was die App seit dem Start protokolliert hat, ohne Tokens, Passwörter und Schlüssel. Schick das mit, wenn du einen Fehler meldest.",
    "debugSettings.copyLogs": "Protokolle kopieren",
    "debugSettings.saveLogs": "Protokolle speichern",
    "debugSettings.clientLogsCopyFailed":
        "Protokolle konnten nicht kopiert werden",
    "debugSettings.clientLogsSaveFailed":
        "Protokolle konnten nicht gespeichert werden",
    "debugSettings.webViewDebugging": "WebView-Debugging",
    "debugSettings.webViewDebuggingHint":
        "Über USB mit chrome://inspect untersuchen. Bleibt nach Neustarts an.",
    "debugSettings.syncLog": "Sync-Protokoll",
    "debugSettings.syncLogEmpty":
        "Noch nichts protokolliert. Neustarts, fehlgeschlagene Anfragen und Zeitleisten-Resets erscheinen hier.",
    "debugSettings.refresh": "Aktualisieren",
    "debugSettings.copied": "Kopiert",
    "debugSettings.startupTiming": "Startzeit",
    "debugSettings.startupTimingHint":
        "Zeit von Seitenaufruf bis zu jedem Startschritt. Zum Teilen kopieren.",
    "debugSettings.startupTimingEmpty": "Noch keine Startschritte erfasst.",
    "debugSettings.startupTimingRow": "+{dt} ms (bei {at} ms)",
    "debugSettings.copyTiming": "Zeiten kopieren",
    "debugSettings.useSlidingSync": "Sliding Sync verwenden",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Experimentell. Eine Änderung lädt die App neu.",
    "debugSettings.pushStatus": "Push-Status",
    "debugSettings.lastError": "Letzter Fehler: {lastError}",
    "debugSettings.runDiagnostics": "Diagnose starten",
    "debugSettings.homeserverPushers": "Pusher des Heimservers",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "Der Heimserver hat für dieses Konto keine Pusher registriert.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Ein Pusher passt zur konfigurierten Gateway-URL.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Kein Pusher passt zur konfigurierten Gateway-URL.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(keine)",
    "debugSettings.url": "URL: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web-Push (PWA)",
    "debugSettings.missing": "(fehlt)",
    "debugSettings.vapidKey": "VAPID-Schlüssel: {value}",
    "debugSettings.permission": "Berechtigung: {permission}",
    "debugSettings.subscription": "Abonnement: {value}",
    "debugSettings.notFound": "nicht gefunden",
    "debugSettings.homeserverPusher": "Heimserver-Pusher: {value}",
    "debugSettings.error": "Fehler: {error}",
    "debugSettings.gatewaySygnalFirebase": "Gateway (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Gateway erreichbar",
    "debugSettings.gatewayNotReachable": "Gateway nicht erreichbar",
    "debugSettings.nativeSessionPushEnrichment":
        "Native Sitzung (Push-Anreicherung)",
    "debugSettings.homeserver": "Heimserver: {value}",
    "debugSettings.user": "Benutzer: {value}",
    "debugSettings.device": "Gerät: {value}",
    "debugSettings.accessToken": "Zugriffstoken: {value}",
    "debugSettings.hideMessageText": "Nachrichtentext ausblenden: {value}",
    "debugSettings.notificationRulesServer": "Benachrichtigungsregeln (Server)",
    "debugSettings.syncMode": "Sync-Modus",
    "debugSettings.slidingSyncMsc4186": "Sliding Sync (MSC4186)",
    "debugSettings.classicSyncV2": "Klassisches /sync (v2)",
    "debugSettings.syncState": "Sync-Zustand",
    "debugSettings.fallback": "Fallback",
    "debugSettings.slidingSyncEndpoint": "Sliding-Sync-Endpunkt",
    "debugSettings.joinedRoomsLoaded": "Geladene beigetretene Räume",
    "debugSettings.roomListWindow": "Raumlisten-Fenster",
    "debugSettings.of": "{requested} von {total}",
    "debugSettings.platform": "Plattform",
    "debugSettings.webOrDesktop": "Web/Desktop",
    "debugSettings.nativeCapacitor": "Nativ (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push im Build aktiviert",
    "debugSettings.yes": "Ja",
    "debugSettings.no": "Nein",
    "debugSettings.hideUpdatePrompts": "Update-Hinweise ausblenden",
    "debugSettings.hideUpdatePromptsHint":
        "Kein Banner oder Hinweis. Automatische Updates laufen weiter.",
    "debugSettings.gatewayUrl": "Gateway-URL",
    "debugSettings.appId2": "App-ID",
    "debugSettings.notificationPermission": "Benachrichtigungsberechtigung",
    "debugSettings.fcmToken": "FCM-Token",
    "debugSettings.pushProvider": "Push-Anbieter",
    "debugSettings.unifiedPushDistributor": "UnifiedPush-Verteiler",
    "debugSettings.unifiedPushEndpoint": "UnifiedPush-Endpunkt",
    "debugSettings.unifiedPushGateway": "UnifiedPush-Gateway",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher in dieser Sitzung registriert",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Pusher konnten nicht vom Heimserver abgerufen werden.",
    "debugSettings.set": "gesetzt",
    "debugSettings.active": "aktiv",
    "debugSettings.allNotificationsMasterRule":
        "Alle Benachrichtigungen (Master-Regel)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Emoji suchen…",
    "emojiPicker.searchEmoji2": "Emoji suchen",
    "emojiPicker.myEmojis": "Meine Emojis",
    "emojiPicker.custom": "Eigene",
    "emojiPicker.standard": "Standard",
    "emojiPicker.myEmojis2": "Meine Emojis",
    "emojiPicker.recentlyUsed": "Zuletzt verwendet",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Schließen",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Erweitertes Profil",
    "extendedProfileDebug.fetchFromServer": "Vom Server abrufen",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Dieser Server unterstützt keine erweiterten Profile.",
    "extendedProfileDebug.noneOrTheServerRefused":
        "keine, oder der Server hat abgelehnt",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Anwesenheit (GET /presence, direkt vom Server): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "nicht angekündigt (keine Einschränkungen)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Serverregeln für Felder (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "Profil konnte nicht abgerufen werden",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Kopieren in die Zwischenablage fehlgeschlagen",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Anhalten",
    "flashEmbed.resize": "Player-Größe ändern",
    "flashEmbed.resizeHint":
        "Ziehen oder Pfeiltasten zum Ändern der Größe. Doppelklick zum Zurücksetzen.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Nachricht weiterleiten",
    "forwardMessageDialog.directMessage": "Direktnachricht",
    "forwardMessageDialog.searchRooms": "Räume suchen",
    "forwardMessageDialog.noJoinedRoomsFound":
        "Keine beigetretenen Räume gefunden",
    "forwardMessageDialog.forwarding": "Wird weitergeleitet…",
    "forwardMessageDialog.forward": "Weiterleiten",
    "forwardMessageDialog.failedToForwardMessage":
        "Nachricht konnte nicht weitergeleitet werden",
    "forwardMessageDialog.all": "Alle",
    "forwardMessageDialog.forwardedTo": "Weitergeleitet an {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {An # Chat weitergeleitet} other {An # Chats weitergeleitet}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Desktop",
    "proxySettings.network": "Netzwerk",
    "proxySettings.proxy": "Proxy",
    "proxySettings.modeSystem": "Systemeinstellungen verwenden",
    "proxySettings.modeDirect": "Kein Proxy",
    "proxySettings.modeManual": "Manuell",
    "proxySettings.modePac": "Automatische Konfiguration (PAC)",
    "proxySettings.launchFlagsInUse": "Aktive Startparameter:",
    "proxySettings.server": "Proxy-Server",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// oder https:// mit Host und Port. Tor ist meist socks5://127.0.0.1:9050.",
    "proxySettings.username": "Benutzername (optional)",
    "proxySettings.password": "Passwort (optional)",
    "proxySettings.isolate": "Getrennte Tor-Kanäle pro Konto",
    "proxySettings.isolateHint":
        "Meldet sich beim SOCKS5-Proxy für jedes Konto und jeden Server mit zufälligen Zugangsdaten an, damit Tor jeweils einen anderen Kanal nutzt. Ersetzt Benutzername und Passwort.",
    "proxySettings.isolateUpdate":
        "Aktualisiere die App, damit das vollständig gilt: Bis dahin können sich Hintergrundanfragen deiner anderen Konten auf demselben Homeserver weiterhin einen Kanal teilen.",
    "proxySettings.bypass": "Proxy nicht verwenden für",
    "proxySettings.pacUrl": "URL der PAC-Datei",
    "proxySettings.calls": "Anrufe",
    "proxySettings.callsDefault": "Standard (UDP direkt, TCP über den Proxy)",
    "proxySettings.callsDirect": "Direkt mit Anrufservern verbinden",
    "proxySettings.callsProxy": "Nur über den Proxy",
    "proxySettings.callsDefaultHint":
        "UDP geht nicht über einen Proxy, daher läuft Anrufaudio normalerweise direkt und nur über den Proxy, wenn ein Anruf auf TCP ausweichen muss.",
    "proxySettings.callsDirectHint":
        "Der ganze Anruf umgeht den Proxy: der Beitritt, die Verbindung zum Anrufserver sowie Audio und Video über UDP oder TCP. Alles andere läuft weiter über den Proxy. Anrufserver sehen deine IP-Adresse.",
    "proxySettings.callsProxyHint":
        "Keine direkten Verbindungen, und Anrufserver sehen deine IP-Adresse nie: Anrufe laufen über den Proxy zum TURN-Relay des Anrufservers per TCP oder TLS. Bietet der Server kein TURN-Relay an, kommen Anrufe nicht zustande. Rechne mit mehr Verzögerung.",
    "proxySettings.callsDirectUnavailable":
        "Anrufe können die System-Proxy-Einstellungen nicht umgehen. Stelle den Proxy hier ein (Manuell oder PAC), damit das funktioniert.",
    "proxySettings.callsDirectUnavailableManual":
        "Anrufe können die System-Proxy-Einstellungen nicht umgehen. Stelle den Proxy hier ein (Manuell), damit das funktioniert.",
    "proxySettings.androidBackgroundHint":
        "Benachrichtigungen und Schnellantworten werden außerhalb der WebView abgerufen und funktionieren nur über socks5://- oder http://-Proxys.",
    "proxySettings.unsupported":
        "Diese Version von Android System WebView kann keinen Proxy setzen. Aktualisiere sie im Play Store.",
    "proxySettings.callsDirectAddresses": "Direkt gesendet:",
    "proxySettings.save": "Speichern",
    "proxySettings.saved": "Gespeichert",
    "proxySettings.applyFailed": "Konnte nicht angewendet werden: {error}",
    "generalSettings.minimiseToTrayOnClose":
        "Beim Schließen in den Infobereich minimieren",
    "generalSettings.keepZamRunningInTheSystem":
        "Zam im Infobereich behalten statt zu beenden",
    "generalSettings.runAtStartup": "Beim Systemstart ausführen",
    "generalSettings.startZamWhenYouLogIn":
        "Zam starten, wenn du dich an deinem Computer anmeldest.",
    "generalSettings.runAtStartupFailed":
        "Dein System hat dies nicht zugelassen.",
    "generalSettings.startMinimized": "Minimiert im Infobereich starten",
    "generalSettings.startMinimizedDesc":
        "Beim Start mit der Anmeldung öffnet sich Zam im Infobereich.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "Auf dieser Plattform sind keine allgemeinen Einstellungen verfügbar.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Favoriten sind auf diesem Gerät gesperrt. Entsperre sie, bevor du sie änderst.",
    "favourites.saveFailed":
        "Deine Favoriten konnten nicht gespeichert werden. Die Änderung wurde rückgängig gemacht.",
    "favourites.lockedHint":
        "Favoriten sind auf diesem Gerät gesperrt. Gib deinen Wiederherstellungsschlüssel ein oder verifiziere dieses Gerät, um sie zu sehen und zu ändern.",
    "favourites.unlock": "Entsperren",
    "privateData.locked":
        "Private Daten sind auf diesem Gerät gesperrt. Entsperre zuerst die Verschlüsselung.",
    "privateData.keySaveFailed":
        "Der Schlüssel für private Daten konnte nicht im Secret Storage deines Kontos gespeichert werden. Er wird beim nächsten Entsperren erneut versucht.",
    "privateData.unlockToEncrypt":
        "Um deine Lieblings-GIFs zu verschlüsseln, muss dieses Gerät zuerst bestätigt sein, damit deine anderen Geräte sie lesen können. Nutze deinen Wiederherstellungsschlüssel oder bestätige dieses Gerät von einem anderen aus.",
    "privateData.unlockToDecrypt":
        "Deine Lieblings-GIFs sind verschlüsselt. Um sie auf diesem Gerät zu lesen, hol dir den Schlüssel von einem anderen deiner Geräte oder gib deinen Wiederherstellungsschlüssel ein.",
    "settingsSearch.encryptFavouriteGifs": "Favoriten-GIFs verschlüsseln",
    "privateData.toggleLabel": "Favoriten-GIFs verschlüsseln",
    "privateData.toggleHelp":
        "Andere Geräte brauchen deinen Wiederherstellungsschlüssel",
    "privateData.offWarning":
        "Wenn du das ausschaltest, sind deine Favoriten-GIFs für den Heimserver wieder lesbar.",
    "privateData.turnOff": "Verschlüsselung ausschalten",
    "privateData.enableFailed":
        "Die Favoriten-GIFs konnten nicht verschlüsselt werden. Es wurde nichts geändert.",
    "privateData.disableFailed":
        "Die Verschlüsselung der Favoriten-GIFs konnte nicht ausgeschaltet werden. Es wurde nichts geändert.",
    "gifPicker.searchFavourites": "Favoriten durchsuchen…",
    "gifPicker.searchKlipy": "KLIPY durchsuchen…",
    "gifPicker.searchTenor": "Tenor durchsuchen…",
    "gifPicker.searchFavourites2": "Favoriten durchsuchen",
    "gifPicker.searchGifs": "GIFs suchen",
    "gifPicker.gifResults": "GIF-Ergebnisse",
    "gifPicker.noFavouriteGifsYetStarA":
        "Noch keine Lieblings-GIFs. Markiere ein GIF mit einem Stern, um es hier zu speichern.",
    "gifPicker.favourites": "Favoriten",
    "gifPicker.gifTagged": "GIF mit Tags {join}",
    "gifPicker.favouriteGif": "Lieblings-GIF {value}",
    "gifPicker.editTags": "Tags bearbeiten",
    "gifPicker.catFunny": "Katze, lustig",
    "gifPicker.commaSeparatedEnterToSave":
        "Kommagetrennt · Enter zum Speichern",
    "gifPicker.trending": "Angesagt",
    "gifPicker.gifResult": "GIF-Ergebnis {value}",
    "gifPicker.favourite": "Favorit",
    "gifPicker.poweredByKlipy": "Bereitgestellt von KLIPY",
    "gifPicker.searchGifsOn": "GIFs suchen auf",
    "gifPicker.poweredByTenor": "Bereitgestellt von Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Bild hinzufügen",
    "imagePackEditor.newPack": "Neues Paket",
    "imagePackEditor.packName": "Paketname",
    "imagePackEditor.shortcode": "Kürzel",
    "imagePackEditor.useAsEmoji": "Als Emoji verwenden",
    "imagePackEditor.useAsSticker": "Als Sticker verwenden",
    "imagePackEditor.inheritedFrom": "Geerbt von {sourceName}",
    "imagePackEditor.sticker": "Sticker",
    "imagePackEditor.removeImage": "Bild entfernen",
    "imagePackEditor.noCustomImages": "Keine eigenen Bilder",
    "imagePackEditor.emotes": "Emotes von {value}",
    "imagePackEditor.room": "Raum",
    "imagePackEditor.chooseAtLeastOneUsage":
        "Wähle mindestens eine Verwendung.",
    "imagePackEditor.enterAPackName": "Gib einen Paketnamen ein.",
    "imagePackEditor.uploadFailed": "Hochladen fehlgeschlagen",
    "imagePackEditor.failedToUpdateUsage":
        "Verwendung konnte nicht aktualisiert werden",
    "imagePackEditor.failedToRemoveImage": "Bild konnte nicht entfernt werden",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Posteingang",
    "inboxPanel.noPendingInvites": "Keine ausstehenden Einladungen",
    "inboxPanel.roomInvitesWillAppearHere": "Raumeinladungen erscheinen hier.",
    "inboxPanel.pendingInvites": "Ausstehende Einladungen: {length}",
    "inboxPanel.invitedBy": "Eingeladen von {sender}",
    "inboxPanel.invitedYou": "{sender} hat dich eingeladen",
    "inboxPanel.ignore": "Ignorieren",
    "inboxPanel.accept": "Annehmen",
    "inboxPanel.pendingJoinRequests": "Ausstehende Beitrittsanfragen: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Du hast den Beitritt angefragt - warte, bis dich jemand hereinlässt.",
    "inboxPanel.cancelRequest": "Anfrage zurückziehen",
    "inboxPanel.failedToAcceptInvite":
        "Einladung konnte nicht angenommen werden",
    "inboxPanel.failedToRejectInvite":
        "Einladung konnte nicht abgelehnt werden",
    "inboxPanel.failedToCancelJoinRequest":
        "Beitrittsanfrage konnte nicht zurückgezogen werden",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Eingehender Anruf",
    "incomingCallCard.declineCallFrom": "Anruf von {name} ablehnen",
    "incomingCallCard.accept": "Annehmen",
    "incomingCallCard.acceptCallFrom": "Anruf von {name} annehmen",
    "incomingCallCard.unknown": "Unbekannt",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Personen einladen in",
    "invitePanel.invited": "Eingeladen",
    "invitePanel.failed": "Fehlgeschlagen",
    "invitePanel.inviteByEmail": "Per E-Mail einladen",
    "invitePanel.nameExampleCom": "name@beispiel.de",
    "invitePanel.inviting": "Wird eingeladen…",
    "invitePanel.invite": "Einladen",
    "invitePanel.invite2": "{length} einladen",
    "invitePanel.enterAValidEmailAddress":
        "Gib eine gültige E-Mail-Adresse ein.",
    "invitePanel.couldNotSendTheEmailInvite":
        "E-Mail-Einladung konnte nicht gesendet werden",
    "invitePanel.couldNotSendTheInvite":
        "Einladung konnte nicht gesendet werden",
    "invitePanel.sharesHistory":
        "Personen, die du einlädst, können möglicherweise frühere Nachrichten lesen, auch verschlüsselte.",
    "invitePanel.thisRoom": "diesen Raum",
    "invitePanel.thisSpace": "diesen Space",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Diesem Raum beitreten?",
    "joinConsentDialog.youClickedALinkTo": "Du hast auf einen Link zu",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        "geklickt. Beim Beitreten wird deine Matrix-ID mit allen im Raum geteilt und der Raum zu deiner Raumliste hinzugefügt.",
    "joinConsentDialog.thisOpensRoom": "Dies öffnet den Raum",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Warnung: Dieser Link zeigt auf einen anderen Server als den des Raums, zu dem er führt. Fahre nur fort, wenn du dem Absender vertraust.",
    "joinConsentDialog.joinRoom": "Raum beitreten",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Betrachter schließen ({mediaNoun})",
    "lightbox.viewer": "Betrachter ({MediaNoun}){value}",
    "lightbox.jumpToMessage": "Zur Nachricht springen",
    "lightbox.download": "Herunterladen",
    "lightbox.previous": "Zurück",
    "lightbox.previous2": "Vorheriges ({mediaNoun})",
    "lightbox.next": "Weiter",
    "lightbox.next2": "Nächstes ({mediaNoun})",
    "lightbox.couldNotLoadThisVideoUse":
        "Dieses Video konnte nicht geladen werden. Verwende stattdessen „Herunterladen“, um es zu speichern.",
    "lightbox.video": "Video",
    "lightbox.image": "Bild",
    "lightbox.videoNoun": "Video",
    "lightbox.imageNoun": "Bild",
    "lightbox.zoomIn": "Vergrößern",
    "lightbox.zoomOut": "Verkleinern",
    "lightbox.zoomReset": "Zoom zurücksetzen",
    "lightbox.fitToScreen": "An Bildschirm anpassen",
    "lightbox.actualSize": "Originalgröße",
    "messagesMediaSettings.fitImagesToScreen":
        "Bilder an den Bildschirm anpassen",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Kleine Bilder in der Bildansicht vergrößern",
    "messagesMediaSettings.blurredPreviews": "Unscharfe Vorschaubilder",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Ein Bild unscharf anzeigen, während es lädt, wenn die App des Absenders eine solche Vorschau mitgeschickt hat.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "YouTube-Video",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Beim Laden wird die hostende Website kontaktiert, die dadurch deine IP-Adresse erfährt",
    "linkPreview.loadPreviewMedia": "Vorschaumedien laden",
    "linkPreview.playVideo": "Video abspielen",
    "linkPreview.showPostFrom": "Beitrag von {site} anzeigen",
    "linkPreview.replyingTo": "Antwort an",
    "linkPreview.showMore": "Mehr anzeigen",
    "linkPreview.showLess": "Weniger anzeigen",
    "linkPreview.translatedFrom": "Übersetzt aus: {language}",
    "linkPreview.showOriginal": "Original anzeigen",
    "linkPreview.showTranslation": "Übersetzung anzeigen",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} Stimme} other {{votes} Stimmen}}",
    "linkPreview.pollFinal": "Endergebnis",
    "linkPreview.pollEnds": "Endet {date}",
    "linkPreview.quoteUnavailable": "Dieser Beitrag ist nicht verfügbar.",
    "linkPreview.communityNote": "Leser haben Kontext hinzugefügt",
    "linkPreview.repostCount":
        "{count, plural, one {# Repost} other {# Reposts}}",
    "linkPreview.likeCount": "{count, plural, one {# Like} other {# Likes}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Karte öffnen",
    "liveLocationBanner.sharingLiveLocation": "Live-Standort wird geteilt",
    "liveLocationBanner.lastUpdatedAt":
        " · zuletzt aktualisiert um {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Karte",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} teilt den Live-Standort",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length} Personen teilen ihren Live-Standort",
    "liveLocationBanner.viewMap": "Karte anzeigen",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Zurück",
    "liveLocationMapView.liveLocation": "Live-Standort",
    "liveLocationMapView.recenter": "Zentrieren",
    "liveLocationMapView.waitingForALocationFix":
        "Warte auf Standortbestimmung…",
    "liveLocationMapView.sharingLiveLocation": "Live-Standort wird geteilt",
    "liveLocationMapView.lastUpdatedAt":
        "zuletzt aktualisiert um {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "Keine aktiven Live-Standorte in diesem Raum.",
    "liveLocationMapView.you": "Du",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Anmelden",
    "loginView.register": "Registrieren",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Konto hinzufügen",
    "loginView.welcomeBack": "Willkommen zurück!",
    "loginView.signInWithAnotherMatrixAccount":
        "Mit einem anderen Matrix-Konto anmelden",
    "loginView.signInToYourMatrixAccount":
        "Melde dich bei deinem Matrix-Konto an",
    "loginView.createAnAccount": "Konto erstellen",
    "loginView.registerOnAMatrixHomeserver":
        "Auf einem Matrix-Heimserver registrieren",
    "loginView.homeserver": "Heimserver",
    "loginView.username": "Benutzername",
    "loginView.password": "Passwort",
    "loginView.showPassword": "Passwort anzeigen",
    "loginView.registrationToken": "Registrierungstoken",
    "loginView.ifRequired": "(falls erforderlich)",
    "loginView.leaveBlankIfNotRequired":
        "Leer lassen, falls nicht erforderlich",
    "loginView.useSlidingSync": "Sliding Sync verwenden",
    "loginView.fasterStartupOnServersThatSupport":
        "Schnellerer Start auf Servern, die es unterstützen.",
    "loginView.pleaseWait": "Bitte warten…",
    "loginView.logIn": "Anmelden",
    "loginView.createAccount": "Konto erstellen",
    "loginView.donTHaveAnAccount": "Noch kein Konto?",
    "loginView.alreadyHaveAnAccount": "Schon ein Konto?",
    "loginView.signIn2": "Anmelden",
    "loginView.backTo": "← Zurück zu {activeUserId}",
    "loginView.orContinueAs": "Oder weiter als",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Deine Zugangsdaten werden direkt an deinen Heimserver gesendet und von dieser App nur auf deinem Gerät gespeichert.",
    "loginView.loggingIn": "Anmeldung läuft…",
    "loginView.loginFailedCheckYourCredentials":
        "Anmeldung fehlgeschlagen. Überprüfe deine Zugangsdaten.",
    "loginView.creatingAccount": "Konto wird erstellt…",
    "loginView.registrationFailed": "Registrierung fehlgeschlagen.",
    "loginView.or": "oder",
    "loginView.continueWithSso": "Weiter mit SSO",
    "loginView.continueWith": "Weiter mit {name}",
    "loginView.redirectingToSso": "Weiterleitung zu deinem Anmeldeanbieter…",
    "loginView.finishSsoInBrowser":
        "Schließe die Anmeldung im Browser ab und kehre dann hierher zurück.",
    "loginView.ssoCouldNotBeVerified":
        "Single Sign-On konnte nicht überprüft werden. Bitte versuche es erneut.",
    "loginView.ssoFailed": "Single Sign-On fehlgeschlagen.",
    "loginView.continue": "Weiter",
    "loginView.signInOnProviderPage":
        "Du meldest dich auf der eigenen Seite deines Homeservers an und kehrst danach hierher zurück.",
    "loginView.oauthCancelled": "Die Anmeldung wurde abgebrochen.",
    "loginView.oauthDenied":
        "Der Anmeldeanbieter hat die Anfrage abgelehnt: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "Die Anmeldung konnte nicht überprüft werden. Bitte versuche es erneut.",
    "loginView.oauthFailed":
        "Anmeldung fehlgeschlagen. Bitte versuche es erneut.",
    "loginView.oauthRegistrationRefused":
        "Dieser Server erlaubt es Zam nicht, sich für die Anmeldung zu registrieren.",
    "loginView.oauthRegistrationRefusedFallback":
        "Dieser Server erlaubt es Zam nicht, sich für die Anmeldung zu registrieren. Nutze eine der anderen Optionen unten.",
    "loginView.oauthRegistrationRefusedReason": "Der Server sagte: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam konnte den Server für die Anmeldung nicht erreichen. Prüfe deine Verbindung und versuche es erneut.",
    "loginView.checkingServer": "Server wird geprüft…",
    "loginView.homeserverHint": "Der Teil nach dem Doppelpunkt in @du:server.",
    "loginView.homeserverHintRegister":
        "Dein Konto liegt auf diesem Server. Unsicher? matrix.org ist kostenlos und für alle offen.",
    "loginView.oauthLoginExplainer":
        "{server} meldet dich auf seiner eigenen Kontoseite an. Zam öffnet sie, und danach bist du direkt wieder hier und angemeldet.",
    "loginView.oauthRegisterExplainer":
        "{server} erstellt neue Konten auf seiner eigenen Kontoseite. Zam öffnet sie; wähle dort Benutzername und Passwort, danach bist du direkt wieder hier und angemeldet.",
    "loginView.continueTo": "Weiter zu {host}",
    "loginView.createAccountOn": "Konto auf {server} erstellen",
    "loginView.advancedOptions": "Erweiterte Optionen",
    "encryptionSetup.setupTitle": "Sichere deine Nachrichten",
    "encryptionSetup.setupBody":
        "Deine privaten Chats sind Ende-zu-Ende-verschlüsselt. Richte die Wiederherstellung ein, damit du sie auf jedem Gerät lesen kannst, auf dem du dich später anmeldest, auch wenn dieses verloren geht. Das dauert nur ein paar Sekunden.",
    "encryptionSetup.passwordBody":
        "Gib dein Kontopasswort ein, um zu bestätigen, dass du es bist.",
    "encryptionSetup.setUp": "Wiederherstellung einrichten",
    "encryptionSetup.later": "Nicht jetzt",
    "encryptionSetup.saveKeyTitle":
        "Speichere deinen Wiederherstellungsschlüssel",
    "encryptionSetup.saveKeyBody":
        "Dieser Schlüssel entsperrt deine verschlüsselten Nachrichten auf einem neuen Gerät. Er wird nur einmal angezeigt: Speichere ihn in einem Passwortmanager oder lade ihn herunter. Ohne ihn kann ein verlorenes Gerät verlorene Nachrichten bedeuten.",
    "encryptionSetup.downloadKey": "Herunterladen",
    "encryptionSetup.keyFileHeader":
        "Zam-Wiederherstellungsschlüssel für {userId}",
    "encryptionSetup.doneTitle": "Alles erledigt",
    "encryptionSetup.doneBody":
        "Die Verschlüsselung ist auf diesem Gerät eingerichtet. Deine Nachrichten und dein Verlauf von anderen Geräten sind hier verfügbar.",
    "encryptionSetup.confirmTitle": "Bestätige, dass du es bist",
    "encryptionSetup.confirmBody":
        "Dieses Konto nutzt bereits Verschlüsselung. Bestätige dieses neue Gerät, damit es deine verschlüsselten Nachrichten und deinen Verlauf lesen kann.",
    "encryptionSetup.useAnotherDevice": "Anderes Gerät verwenden",
    "encryptionSetup.useRecoveryKey": "Wiederherstellungsschlüssel verwenden",
    "encryptionSetup.verifyInsteadHint":
        "Dieses Gerät von einem Gerät aus zu bestätigen, auf dem du schon angemeldet bist, geht ohne Wiederherstellungsschlüssel.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Kein Gerät hat geantwortet. Öffne Zam auf einem Gerät, auf dem das schon funktioniert, und versuche es erneut.",
    "encryptionSetup.fromOtherDeviceNone":
        "Es gibt kein anderes verifiziertes Gerät, das gefragt werden kann. Nutze stattdessen deinen Wiederherstellungsschlüssel.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Lass Zam auf einem Gerät geöffnet, auf dem das schon funktioniert. Es sendet den Schlüssel von selbst; du musst nichts bestätigen.",
    "encryptionSetup.fromOtherDeviceTitle": "Frage deine anderen Geräte",
    "encryptionSetup.fromOtherDevice": "Von einem anderen Gerät holen",
    "encryptionSetup.anotherDeviceHint":
        "Ein anderes Gerät ist eines, auf dem du bereits angemeldet bist, etwa die Zam- oder Element-App auf deinem Handy. Dort erscheint eine Anfrage zum Bestätigen.",
    "encryptionSetup.recoveryKeyHint":
        'Dein Wiederherstellungsschlüssel beginnt mit "EsT". Du hast ihn beim ersten Einrichten der Verschlüsselung gespeichert.',
    "encryptionSetup.cantConfirm":
        "Wiederherstellungsschlüssel und andere Geräte verloren?",
    "encryptionSetup.enterKeyTitle": "Wiederherstellungsschlüssel eingeben",
    "encryptionSetup.enterKeyBody":
        "Füge den Wiederherstellungsschlüssel ein, den du beim Einrichten der Verschlüsselung gespeichert hast. Leerzeichen spielen keine Rolle.",
    "encryptionSetup.enterPassphraseBody":
        "Gib die Wiederherstellungspassphrase ein, die du beim Einrichten der Verschlüsselung gewählt hast.",
    "encryptionSetup.back": "Zurück",
    "encryptionSetup.connectBackupTitle": "Nachrichtenverlauf wiederherstellen",
    "encryptionSetup.connectBackupBody":
        "Dieses Gerät ist verifiziert, aber noch nicht mit deiner verschlüsselten Nachrichtensicherung verbunden. Gib deinen Wiederherstellungsschlüssel ein, um deinen Verlauf wiederherzustellen.",
    "encryptionSetup.checking": "Verschlüsselung wird geprüft…",
    "encryptionSetup.tryAgain": "Erneut versuchen",
    "encryptionSetup.openSecuritySettings": "Sicherheitseinstellungen öffnen",
    "registration.cancelled": "Die Kontoerstellung wurde abgebrochen.",
    "registration.noSupportedFlow":
        "Dieser Server verlangt einen Registrierungsschritt, den Zam nicht ausführen kann. Erstelle das Konto auf der Website des Servers.",
    "registration.stageKeptFailing":
        "Der Server hat einen Registrierungsschritt wiederholt abgelehnt. Bitte versuche es erneut.",
    "registration.userInUse":
        "Dieser Benutzername ist vergeben. Versuche einen anderen.",
    "registration.invalidUsername":
        "Dieser Benutzername ist nicht erlaubt. Verwende Kleinbuchstaben, Ziffern und . _ = - /",
    "registration.exclusiveUsername":
        "Dieser Benutzername ist auf diesem Server reserviert. Versuche einen anderen.",
    "registration.weakPassword":
        "Dieses Passwort ist zu schwach. Versuche ein längeres.",
    "registration.weakPasswordReason":
        "Dieses Passwort ist zu schwach: {reason}",
    "registration.emailInUse":
        "Diese E-Mail-Adresse wird bereits von einem anderen Konto verwendet.",
    "registration.emailNotAllowed":
        "Dieser Server akzeptiert diese E-Mail-Adresse nicht.",
    "registration.rateLimited":
        "Zu viele Versuche. Warte eine Minute und versuche es dann erneut.",
    "registration.stepNotAccepted":
        "Der Server hat diesen Schritt nicht akzeptiert. Bitte versuche es erneut.",
    "registration.closed": "Dieser Server nimmt keine neuen Konten an.",
    "registration.invalidToken":
        "Dieses Registrierungstoken ist ungültig. Prüfe es und versuche es erneut.",
    "registration.refused": "Der Server hat die Kontoerstellung abgelehnt.",
    "registration.refusedReason":
        "Der Server hat die Kontoerstellung abgelehnt: {reason}",
    "registration.serverUnreachable":
        "Der Server ist nicht erreichbar. Prüfe die Adresse und deine Verbindung.",
    "registration.usernameLowercase":
        "Benutzernamen müssen kleingeschrieben sein.",
    "registration.usernameCharacters":
        "Verwende nur Kleinbuchstaben, Ziffern und . _ = - /",
    "registration.usernameHint":
        "Wähle einen Benutzernamen. Andere finden dich darüber.",
    "registration.usernameAvailable": "{userId} ist verfügbar",
    "registration.yourAddressWillBe": "Deine Adresse wird {userId}",
    "registration.confirmPassword": "Passwort bestätigen",
    "registration.passwordsDontMatch": "Die Passwörter stimmen nicht überein.",
    "registration.closedOnServer":
        "{server} nimmt gerade keine neuen Konten an. Wähle einen anderen Server, um eines zu erstellen.",
    "registration.useOtherServer":
        "Stattdessen ein Konto auf {server} erstellen",

    "registration.tokenTitle": "Registrierungstoken",
    "registration.tokenBody":
        "{server} ist nur auf Einladung. Gib das Registrierungstoken ein, das du von der Serveradministration bekommen hast.",
    "registration.termsTitle": "Bedingungen des Servers akzeptieren",
    "registration.termsBody":
        "{server} bittet dich, Folgendes vor der Kontoerstellung zu akzeptieren:",
    "registration.termsAccept":
        "Ich habe diese Bedingungen gelesen und akzeptiere sie",
    "registration.emailTitle": "E-Mail bestätigen",
    "registration.emailBody":
        "{server} benötigt eine E-Mail-Adresse, um dein Konto zu erstellen. Wir schicken dir einen Link zur Bestätigung.",
    "registration.emailPlaceholder": "du@example.com",
    "registration.sendEmail": "E-Mail senden",
    "registration.emailSent":
        "Wir haben einen Link an {email} geschickt. Öffne ihn, komm dann zurück und tippe auf Weiter.",
    "registration.emailNotConfirmed":
        "Die E-Mail ist noch nicht bestätigt. Öffne den Link darin und tippe dann auf Weiter.",
    "registration.emailConfirmed": "Weiter",
    "registration.captchaTitle": "Beweise, dass du kein Roboter bist",
    "registration.captchaBody":
        "{server} möchte, dass du ein Captcha löst. Es öffnet sich auf der Seite des Servers; komm danach hierher zurück.",
    "registration.fallbackTitle": "Noch ein Schritt",
    "registration.fallbackBody":
        "{server} möchte, dass du einen Schritt auf seiner eigenen Seite abschließt. Komm danach hierher zurück.",
    "registration.openStepPage": "Seite öffnen",
    "registration.stepDone": "Fertig",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Mitglieder: {length}",
    "memberList.activeOnly": "Es werden nur aktive Mitglieder angezeigt",
    "memberList.creators": "Ersteller: {length}",
    "memberList.admins": "Administratoren: {length}",
    "memberList.admin": "Administrator",
    "memberList.moderators": "Moderatoren: {length}",
    "memberList.defaultRoleMember": "Mitglied",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label}: diese Nachricht?",
    "messageActionsSheet.messageActions": "Nachrichtenaktionen",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Zum Anhängen ablegen",
    "messageArea.unreadNotifications": "Ungelesene Benachrichtigungen",
    "messageArea.encryptionEnabled": "Verschlüsselung aktiviert",
    "messageArea.joiningVoiceCall": "Sprachanruf wird beigetreten…",
    "messageArea.startVoiceCall": "Sprachanruf starten",
    "messageArea.showCall": "Anrufansicht öffnen",
    "messageArea.searchMessages": "Nachrichten durchsuchen",
    "messageArea.threads": "Threads",
    "messageArea.toggleThreadsList": "Threadliste ein-/ausblenden",
    "messageArea.unreadThreadMentions": "Ungelesene Erwähnungen in Threads",
    "messageArea.unreadThreads": "Ungelesene Threads",
    "messageArea.pinnedMessages": "Angeheftete Nachrichten",
    "messageArea.notificationsInbox": "Benachrichtigungseingang",
    "messageArea.mediaAndFiles": "Medien und Dateien",
    "messageArea.toggleMemberList": "Mitgliederliste ein-/ausblenden",
    "messageArea.more": "Mehr",
    "messageArea.moreRoomOptions": "Weitere Raumoptionen",
    "messageArea.messageTimeline": "Nachrichtenverlauf",
    "messageArea.welcomeTo": "Willkommen in #",
    "messageArea.thisIsTheBeginningOfThe": "Dies ist der Anfang des Raums #",
    "messageArea.loadingHistory": "Ältere Nachrichten werden geladen",
    "messageArea.room": ".",
    "messageArea.dmStart":
        "Dies ist der Anfang deines Direktnachrichtenverlaufs mit {name}.",
    "messageArea.newMessages": "Neue Nachrichten",
    "messageArea.unreadSince":
        "{count, plural, one {# neue Nachricht seit {since}} other {# neue Nachrichten seit {since}}}",
    "messageArea.markAsRead": "Als gelesen markieren",
    "messageArea.unreadSinceMany": "{count}+ neue Nachrichten seit {since}",
    "messageArea.unreadMany": "{count}+ neue Nachrichten",
    "messageArea.messageFromABlockedUser":
        "Nachricht von einem blockierten Benutzer",
    "messageArea.thisRoomHasBeenUpgraded": "Dieser Raum wurde aktualisiert",
    "messageArea.goToNewRoom": "Zum neuen Raum",
    "messageArea.joinNewRoom": "Neuem Raum beitreten",
    "messageArea.jumpToPresent": "Zur Gegenwart springen",
    "messageArea.searchingForMessage": "Nachricht wird gesucht…",
    "messageArea.viewingMessageContext": "Nachrichtenkontext wird angezeigt",
    "messageArea.returnToLive": "Zurück zu live",
    "messageArea.closePanel": "Bereich schließen",
    "messageArea.someone": "Jemand",
    "messageArea.pinnedMessagesCount": "Angeheftete Nachrichten ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Beitritte anzeigen",
    "messagesMediaSettings.showJoinEventsDesc":
        "Eine Zeile im Verlauf, wenn jemand dem Raum beitritt.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Beitritte von Personen ohne Schreibrecht ausblenden",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "In Räumen, in denen nur manche schreiben dürfen, bekommen nur deren Beitritte eine Zeile.",
    "messagesMediaSettings.showLeaveEvents": "Austritte anzeigen",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Eine Zeile, wenn jemand den Raum verlässt, entfernt oder gesperrt wird.",
    "membershipLine.joined": "ist dem Raum beigetreten",
    "membershipLine.left": "hat den Raum verlassen",
    "membershipLine.kicked": "wurde von {actor} entfernt",
    "membershipLine.banned": "wurde von {actor} gesperrt",
    "membershipLine.reason": "Grund: {reason}",
    "messagesMediaSettings.pingOnReply": "Beim Antworten benachrichtigen",
    "messagesMediaSettings.pingOnReplyDescription":
        "Antworten pingen den Autor an. Pro Antwort änderbar.",
    "messageInput.pingOn": "@ AN",
    "messageInput.pingOff": "@ AUS",
    "messageInput.pingOnTitle": "Autor benachrichtigen",
    "messageInput.pingOffTitle": "Autor nicht benachrichtigen",
    "messageInput.replyingTo": "Antwort an {replyTargetName}",
    "messageInput.cancelReplyEsc": "Antwort abbrechen (Esc)",
    "messageInput.editingMessage": "Nachricht wird bearbeitet",
    "messageInput.cancelEditEsc": "Bearbeitung abbrechen (Esc)",
    "messageInput.editFailed":
        "Die Bearbeitung konnte nicht gespeichert werden",
    "messageInput.editAttachment": "Anhang bearbeiten",
    "messageInput.editAttachment2": "Anhang {name} bearbeiten",
    "messageInput.custom": "eigene",
    "messageInput.yourEmotes": "Deine Emotes",
    "messageInput.yourNextMessageWillStartA":
        "Deine nächste Nachricht startet einen",
    "messageInput.thread": "Thread",
    "messageInput.cancelThreadCreation": "Thread-Erstellung abbrechen",
    "messageInput.favouriteGifs": "Lieblings-GIFs",
    "messageInput.sendMessage": "Nachricht senden",
    "messageInput.isTyping": "{value} schreibt…",
    "messageInput.andAreTyping": "{value} und {value2} schreiben…",
    "messageInput.andAreTyping2": "{value}, {value2} und {value3} schreiben…",
    "messageInput.severalPeopleAreTyping": "Mehrere Personen schreiben…",
    "messageInput.noPermissionToSend":
        "Du hast keine Berechtigung, hier Nachrichten zu senden",
    "messageInput.selectARoomToStartChatting":
        "Wähle einen Raum, um zu chatten",
    "messageInput.replyInThread": "Im Thread antworten...",
    "messageInput.replyTo": "{replyTargetName} antworten...",
    "messageInput.message": "Nachricht an {roomName}",
    "messageInput.isNotAValidUser": "„{token}“ ist kein gültiger Benutzer",
    "messageInput.noRoomSelected": "Kein Raum ausgewählt",
    "messageInput.isNotInThisRoom": "{userId} ist nicht in diesem Raum",
    "messageInput.youDonTHavePermissionTo":
        "Du hast keine Berechtigung, Berechtigungsstufen in diesem Raum zu ändern",
    "messageInput.unhandledCommand": "Nicht behandelter Befehl: /{name}",
    "messageInput.commandFailed": "Befehl fehlgeschlagen",
    "messageInput.failedToSend": "Senden fehlgeschlagen",
    "messageInput.unknownCommandEnterAgain":
        "Unbekannter Befehl: /{unknown}. Drücke erneut Enter, um ihn als Nachricht zu senden.",
    "messageInput.unknownCommandTapAgain":
        "Unbekannter Befehl: /{unknown}. Tippe erneut auf Senden, um ihn als Nachricht zu senden.",
    "messageInput.sedNoMessage": "Du hast hier keine Nachricht zum Bearbeiten",
    "messageInput.sedNoMatch":
        "„{pattern}“ kommt in deiner letzten Nachricht nicht vor",
    "messageInput.sedEmpty": "Deine letzte Nachricht wäre dann leer",
    "messageInput.sedFailed":
        "Deine letzte Nachricht konnte nicht bearbeitet werden",
    "messageInput.sendingAttachments":
        "{count, plural, one {# Anhang wird gesendet…} other {# Anhänge werden gesendet…}}",
    "messageInput.cancelSendingAttachments": "Senden abbrechen",
    "attachmentSend.failedIn":
        "Anhänge an {room} wurden nicht gesendet. Sie sind wieder im Eingabefeld dieses Chats.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Profil anzeigen",
    "messageItem.jumpToTheRepliedToMessage":
        "Zur beantworteten Nachricht springen:",
    "messageItem.originalMessageNotLoaded":
        "Ursprüngliche Nachricht nicht geladen",
    "messageItem.originalMessageDeleted": "Ursprüngliche Nachricht gelöscht",
    "messageItem.originalMessageUnavailable":
        "Ursprüngliche Nachricht nicht verfügbar",
    "messageItem.replyPreviewSticker": "Sticker",
    "messageItem.forwarded": "Weitergeleitet",
    "messageItem.forwardedFrom": "Weitergeleitet von {name}",
    "messageItem.forwardedEmoteActor": "Absender",
    "messageItem.requestKeys": "Schlüssel anfordern",
    "messageItem.keysRequested": "Schlüssel angefordert",
    "messageItem.requestKeysHelp":
        "Erneut versuchen, die Schlüsselsicherung prüfen und die Sitzungen des Absenders um den Schlüssel dieser Nachricht bitten",
    "messageItem.replyPreviewPoll": "Umfrage",
    "messageItem.replyPreviewImage": "Bild",
    "messageItem.replyPreviewVideo": "Video",
    "messageItem.replyPreviewAudio": "Audio",
    "messageItem.replyPreviewFile": "Datei",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# Anhang} other {# Anhänge}}",
    "messageItem.galleryLabel":
        "Galerie, {n, plural, one {# Element} other {# Elemente}}",
    "messageItem.galleryOpenItem": "{name} öffnen",
    "messageItem.galleryDownload": "{name} herunterladen",
    "messageItem.galleryEmpty": "Leere Galerie",
    "messageItem.edited": "(bearbeitet)",
    "messageItem.messageLoading": "Nachricht wird geladen",
    "codeBlock.showMore": "Mehr anzeigen",
    "codeBlock.showLess": "Weniger anzeigen",
    "messageItem.decryptingImage": "Bild wird entschlüsselt...",
    "messageItem.couldnTDecryptImage": "Bild konnte nicht entschlüsselt werden",
    "messageItem.imageUnavailable": "[Bild nicht verfügbar]",
    "messageItem.imageLoadFailed": "Bild konnte nicht geladen werden",
    "messageItem.largeImage": "Zu groß für eine Vorschau.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Trotzdem öffnen",
    "messageItem.spoiler": "Spoiler",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "GIF öffnen",
    "messageItem.revealSpoiler": "Spoiler anzeigen",
    "messageItem.decryptingVideo": "Video wird entschlüsselt...",
    "messageItem.couldnTDecryptVideo":
        "Video konnte nicht entschlüsselt werden",
    "messageItem.couldnTDownloadVideo":
        "Video konnte nicht heruntergeladen werden",
    "messageItem.couldnTDownloadImage":
        "Bild konnte nicht heruntergeladen werden",
    "messageItem.mediaTooLargeForServer":
        "Zu groß für deinen Server ({size}, Limit {limit})",
    "messageItem.video": "Video",
    "messageItem.canTBePlayedHere": "Kann hier nicht abgespielt werden",
    "messageItem.playbackFailedClickToRetry":
        "Wiedergabe fehlgeschlagen · Klicken zum Wiederholen",
    "messageItem.clickToPlay": "{videoDuration} · Klicken zum Abspielen",
    "messageItem.clickToPlay2": "Klicken zum Abspielen",
    "messageItem.audio": "Audio",
    "messageItem.kb": "{toFixed} KB",
    "messageItem.mb": "{toFixed} MB",
    "mediaProgress.ofTotal": "{loaded} von {total}",
    "messageItem.fileAttachment": "Dateianhang",
    "messageItem.download": "Herunterladen",
    "messageItem.openThread": "Thread öffnen",
    "messageItem.failedToSend": "Senden fehlgeschlagen.",
    "sendError.blockedByEarlier":
        "Nicht gesendet: Eine frühere Nachricht in diesem Raum ist fehlgeschlagen, und Nachrichten gehen der Reihe nach raus. Wiederhole oder lösche zuerst die fehlgeschlagene.",
    "sendError.retryAll": "Alle wiederholen",
    "sendError.retryAllFailed":
        "Das erneute Senden der fehlgeschlagenen Nachrichten hat nicht geklappt. Prüfe deine Verbindung und versuche es erneut.",
    "messageItem.waitingOnEarlier":
        "Nicht gesendet: wartet auf eine frühere fehlgeschlagene Nachricht.",
    "sendError.blockedByPolicyServer":
        "Vom Richtlinienserver dieses Raums blockiert",
    "sendError.blockedByPolicyServerReason":
        "Vom Richtlinienserver dieses Raums blockiert: {reason}",
    "messageItem.retrying": "Neuer Versuch…",
    "messageItem.showWhoReadThisMessage":
        "Anzeigen, wer diese Nachricht gelesen hat",
    "messageItem.readThis":
        "{count, plural, one {# Person hat dies gelesen} other {# Personen haben dies gelesen}}",
    "messageItem.readBy": "Gelesen von",
    "messageItem.messageActions": "Nachrichtenaktionen",
    "messageItem.editMessage": "Nachricht bearbeiten",
    "messageItem.delete": "Löschen?",
    "messageItem.yesDeleteMessage": "Ja, Nachricht löschen",
    "messageItem.yes": "Ja",
    "messageItem.noKeepMessage": "Nein, Nachricht behalten",
    "messageItem.no": "Nein",
    "messageItem.deleteMessage": "Nachricht löschen",
    "messageItem.unpinMessage": "Nachricht lösen",
    "messageItem.pinMessage": "Nachricht anheften",
    "messageItem.addReaction": "Reaktion hinzufügen",
    "messageItem.quickReact": "Schnellreaktion",
    "messageItem.reactWith": "Mit {emoji} reagieren",
    "messageItem.couldnTAddReaction":
        "Die Reaktion konnte nicht hinzugefügt werden.",
    "messageItem.reply": "Antworten",
    "messageItem.replyInThread": "Im Thread antworten",
    "messageItem.forwardMessage": "Nachricht weiterleiten",
    "messageItem.moreActions": "Weitere Aktionen",
    "messageItem.linkCopied": "Link kopiert!",
    "messageItem.copyMessageLink": "Nachrichtenlink kopieren",
    "messageItem.linkCopied2": "Link kopiert",
    "messageItem.couldnTDeleteTheMessage":
        "Nachricht konnte nicht gelöscht werden",
    "messageItem.couldnTCopyTheMessageLink":
        "Nachrichtenlink konnte nicht kopiert werden",
    "messageItem.failedToUnpinMessage": "Nachricht konnte nicht gelöst werden",
    "messageItem.failedToPinMessage":
        "Nachricht konnte nicht angeheftet werden",
    "messageItem.couldNotOpenTheMatrixLink":
        "Matrix-Link konnte nicht geöffnet werden",
    "messageItem.viewSource": "Quelltext anzeigen",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Nachrichtenquelle",
    "viewSource.decrypted": "Entschlüsseltes Ereignis",
    "viewSource.encrypted": "Originales (verschlüsseltes) Ereignis",
    "viewSource.copied": "Kopiert",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Nachricht entfernen",
    "messageRedactAction.removeThisMessage": "Diese Nachricht entfernen?",
    "messageRedactAction.removing": "Wird entfernt…",
    "messageRedactAction.failedToRemoveMessage":
        "Nachricht konnte nicht entfernt werden",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Nachricht melden",
    "messageReportAction.reportSent": "Meldung gesendet",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Warum meldest du diese Nachricht?",
    "messageReportAction.markAsExtremelyOffensive":
        "Als äußerst anstößig markieren",
    "messageReportAction.reporting": "Wird gemeldet…",
    "messageReportAction.report": "Melden",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Nachrichten durchsuchen",
    "messageSearchPanel.thisRoom": "Dieser Raum",
    "messageSearchPanel.allRooms": "Alle Räume",
    "messageSearchPanel.searchSpace": "{name} durchsuchen",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Suche (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Nachrichten in diesem Raum suchen.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Nachrichten in allen Räumen suchen.",
    "messageSearchPanel.thisSpace": "Dieser Space",
    "messageSearchPanel.thisSpaceTitle": "Space: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Nachrichten in allen Räumen von {name} durchsuchen.",
    "messageSearchPanel.dateToday": "Heute",
    "messageSearchPanel.dateYesterday": "Gestern",
    "messageSearchPanel.dateWeekAgo": "Vor 7 Tagen",
    "messageSearchPanel.dateMonthAgo": "Vor 30 Tagen",
    "messageSearchPanel.dateThisMonth": "Dieser Monat",
    "messageSearchPanel.dateThisYear": "Dieses Jahr",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "Keine Treffer in den bisher geladenen Ergebnissen.",
    "messageSearchPanel.noResultsFor": "Keine Ergebnisse für „{searched}“.",
    "messageSearchPanel.searchFailed": "Suche fehlgeschlagen",
    "messageSearchPanel.jumpFailed":
        "Diese Nachricht konnte auf dem Server nicht gefunden werden.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# Ergebnis} other {# Ergebnisse}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Nachrichten",
    "messagesMediaSettings.writing": "Schreiben",
    "messagesMediaSettings.previews": "Vorschauen",
    "messagesMediaSettings.viewingMedia": "Medien ansehen",
    "messagesMediaSettings.sendingMedia": "Medien senden",
    "messagesMediaSettings.emojiReactions": "Emojis & Reaktionen",
    "messagesMediaSettings.showMatrixIds": "Matrix-IDs anzeigen",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server statt Anzeigenamen",
    "messagesMediaSettings.readReceiptAvatars": "Avatare für Lesebestätigungen",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Wer eine Nachricht gelesen hat. Andere sehen deine weiterhin.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Gedrückt halten für Nachrichtenmenü",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "Auf Touchscreens. Wenn aus, öffnet Tippen das Menü.",
    "messagesMediaSettings.checkSpelling": "Rechtschreibung prüfen",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Steuert auf diesem Gerät auch die Autokorrektur",
    "messagesMediaSettings.linkPreviews": "Linkvorschauen",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Wenn aus, ruft dein Homeserver nie verlinkte Seiten ab",
    "messagesMediaSettings.sendLinkPreviews":
        "Link-Vorschauen an gesendete Nachrichten anhängen",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "In den Desktop- und Android-Apps sehen Websites deine IP",
    "messagesMediaSettings.autoplayGifVideos":
        "GIF-Videos automatisch abspielen",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Wenn aus, zum Abspielen antippen",
    "messagesMediaSettings.pauseVideosOffScreen":
        "Videos außerhalb des Bildschirms pausieren",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Spart Akku. Du startest es selbst wieder.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Videos senden, die schneller starten",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "MP4-Videos spielen schon beim Laden. Gleiche Qualität.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Fotos senden, die schneller erscheinen",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "JPEG-Fotos werden beim Laden schärfer. Gleiche Qualität.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Standort und andere Metadaten aus Uploads entfernen",
    "messagesMediaSettings.stripMetadataDescription":
        "GPS-Standort, Kameradaten und andere versteckte Daten",
    "messagesMediaSettings.stripMetadataWarning":
        "Warnung: Wenn dies deaktiviert ist, können gesendete Dateien persönliche Informationen preisgeben, einschließlich des Aufnahmeorts.",
    "messagesMediaSettings.hideEmojiCodes": "Emoji-Kürzel ausblenden",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "Das Eingabefeld zeigt von eigenen Emojis nur das Bild, nicht das :kürzel:",
    "messagesMediaSettings.hideRecentEmoji":
        "Zuletzt verwendete Emoji ausblenden",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "Oben in der Emoji-Auswahl",
    "messagesMediaSettings.recentEmojiCount":
        "Angezeigte zuletzt verwendete Emoji",
    "messagesMediaSettings.recentEmojiCountDescription":
        "Oben in der Emoji-Auswahl",
    "messagesMediaSettings.quickReactions": "Schnellreaktionen",
    "messagesMediaSettings.quickReactionsDescription":
        "Letzte Emojis als Schnellreaktionen in Nachrichtenmenüs",
    "messagesMediaSettings.quickReactionsOff": "Aus",
    "messagesMediaSettings.randomizeFileNames": "Zufällige Dateinamen",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Zufällige Buchstaben und Zahlen. Die Endung bleibt.",
    "messagesMediaSettings.sendGifsAsGifv": "GIFs als GIF-Videos senden",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Viel kleiner. Manche Apps zeigen ein normales Video.",
    "messagesMediaSettings.discordImportTitle":
        "Favoriten aus Discord importieren",
    "messagesMediaSettings.discordImportDescription":
        "Aus der Discord-App. Hochgeladene GIFs brauchen einen Refresh-Dienst.",
    "messagesMediaSettings.discordImportButton": "Importieren",
    "messagesMediaSettings.discordImportBusy": "Links werden geprüft...",
    "messagesMediaSettings.discordImportChecking":
        "Links werden geprüft... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {# GIF importiert.} other {# GIFs importiert.}}",
    "messagesMediaSettings.discordImportSkipped":
        "{discord} in Discord hochgeladene und {broken} defekte Links übersprungen.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {Das GIF war bereits in deinen Favoriten.} other {Alle # GIFs waren bereits in deinen Favoriten.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Die Daten der Discord-Desktop-App wurden auf diesem Computer nicht gefunden.",
    "messagesMediaSettings.discordImportNoneImportable":
        "Es konnten keine GIFs importiert werden.",
    "messagesMediaSettings.discordImportFailed":
        "Favoriten konnten nicht aus Discord importiert werden.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {# in Discord hochgeladenes GIF konnte nicht kopiert werden.} other {# in Discord hochgeladene GIFs konnten nicht kopiert werden.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Discord-Aktualisierungsdienst",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Links zu in Discord hochgeladenen GIFs laufen ab. Um auch diese zu importieren, eine https://-Adresse eines Aktualisierungsdienstes eingeben, den du selbst betreibst (services/discord-refresh-proxy im Quellcode von Zam). Die GIFs werden dann auf deinen Homeserver hochgeladen.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Links zu in Discord hochgeladenen GIFs laufen ab. Zam aktualisiert sie über einen Aktualisierungsdienst und lädt die GIFs auf deinen Homeserver hoch. Leer lassen, um den eingebauten Dienst zu nutzen, oder die Adresse eines Dienstes eingeben, den du selbst betreibst (services/discord-refresh-proxy im Quellcode von Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Eigenen Aktualisierungsdienst verwenden",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "https://-Adresse eingeben (http:// funktioniert nur für diesen Computer).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Der Discord-Aktualisierungsdienst ist nicht erreichbar.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "Der Discord-Aktualisierungsdienst ist ratenbegrenzt. Versuche es später erneut.",
    "messagesMediaSettings.discordRefreshHttpError":
        "Der Discord-Aktualisierungsdienst hat einen Fehler zurückgegeben ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "Der Discord-Aktualisierungsdienst hat den Schlüssel dieser App abgelehnt.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "Der Discord-Aktualisierungsdienst hat eine Antwort gesendet, die Zam nicht lesen konnte.",
    "messagesMediaSettings.defaultTab": "Standard-Tab",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "Welcher Tab in der GIF-Auswahl zuerst geöffnet wird.",
    "messagesMediaSettings.defaultGifTab": "Standard-GIF-Tab",
    "messagesMediaSettings.favourites": "Favoriten",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Soundbank",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Die Instrumentenklänge, mit denen MIDI-Anhänge abgespielt werden.",
    "midiSoundBank.system": "System",
    "midiSoundBank.included": "Mitgeliefert",
    "midiSoundBank.custom": "Eigene",
    "midiSoundBank.noSystemSoundBankFound":
        "Auf diesem Gerät wurde keine System-Soundbank gefunden, daher wird die mitgelieferte verwendet.",
    "midiSoundBank.chooseFile": "Datei auswählen",
    "midiSoundBank.chooseAnotherFile": "Andere Datei auswählen",
    "midiSoundBank.saving": "Wird gespeichert…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Eigene: eine SF2-, SF3- oder DLS-Datei bis 256 MB, auf diesem Gerät gespeichert.",
    "midiSoundBank.useAnSf2Sf3OrDls":
        "Verwende eine SF2-, SF3- oder DLS-Datei.",
    "midiSoundBank.thatFileIsEmpty": "Diese Datei ist leer.",
    "midiSoundBank.fileIsTooLarge": "Diese Datei ist zu groß (max. 256 MB).",
    "midiSoundBank.notASoundBank": "Diese Datei ist keine Soundbank.",
    "midiSoundBank.couldNotSave":
        "Die Soundbank konnte auf diesem Gerät nicht gespeichert werden (der Speicher ist eventuell voll).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Testdialog",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Push-Weg",
    "pushRoute.intro":
        "Pushes enthalten nie Nachrichtentext. Sie enthalten die IDs von Raum und Nachricht, die Zahl der ungelesenen Nachrichten und eine zufällige Kennung für dein Konto. Die Nachricht holt Zam dann von deinem Homeserver. Der Weg entscheidet, wer das sonst noch lesen kann.",
    "pushRoute.auto": "Automatisch",
    "pushRoute.autoHint":
        "Direkt, wenn dein Homeserver es anbietet und es funktioniert. Sonst über das eigene Matrix-Gateway des Push-Servers, falls er eines hat, oder über das Relay.",
    "pushRoute.autoHintBrowser":
        "Direkt, wenn dein Homeserver es anbietet und es funktioniert. Sonst über das Relay.",
    "pushRoute.direct": "Direkt, verschlüsselt",
    "pushRoute.directHint":
        "Dein Homeserver → Push-Server → dieses Gerät. Niemand dazwischen kann sie lesen. Der Push-Server sieht nur, wann ein Push gesendet wird und wie groß er ist.",
    "pushRoute.directUnsupported":
        "Dein Homeserver bietet das nicht an (MSC4174).",
    "pushRoute.directMixed":
        "Hier nicht möglich: Deine Konten sind auf verschiedenen Homeservern, und ein Browser nimmt Pushes nur von einem Absender an.",
    "pushRoute.relay": "Relay, verschlüsselt",
    "pushRoute.relayHint":
        "Dein Homeserver → Relay → Push-Server → dieses Gerät. Das Relay ({host}) kann sie lesen. Der Push-Server sieht nur, wann ein Push gesendet wird und wie groß er ist.",
    "pushRoute.gateway": "Matrix-Gateway, nicht verschlüsselt",
    "pushRoute.gatewayHint":
        "Dein Homeserver → Gateway → Push-Server → dieses Gerät. Gateway und Push-Server können sie beide lesen. Manche Push-Server sind ihr eigenes Gateway, für die anderen ist es das öffentliche {host}.",
    "pushRoute.inUse": "Verwendeter Weg",
    "pushRoute.encryptedFull":
        "Verschlüsselt. Kein Server dazwischen kann deine Pushes lesen.",
    "pushRoute.encryptedPartial":
        "Verschlüsselt, aber das Relay kann deine Pushes lesen.",
    "pushRoute.encryptedNone":
        "Nicht verschlüsselt. Jeder Server dazwischen kann deine Pushes lesen.",
    "pushRoute.hopEncrypted": "Kann deine Pushes nicht lesen",
    "pushRoute.hopNotEncrypted": "Kann deine Pushes lesen",
    "pushRoute.hopServer": "Dein Homeserver",
    "pushRoute.hopRelay": "Relay",
    "pushRoute.hopGateway": "Matrix-Gateway",
    "pushRoute.hopPush": "Push-Server",
    "pushRoute.hopDevice": "Dieses Gerät",
    "pushRoute.seesServer": "Sendet den Push und kennt seinen Inhalt",
    "pushRoute.seesDevice": "Öffnet den Push",
    "pushRoute.seesIds": "Sieht die IDs, die Anzahl und die Kennung",
    "pushRoute.seesSealed":
        "Sieht nur, wann er gesendet wird und wie groß er ist",
    "pushRoute.confirming":
        "Warten auf einen Test-Push deines Homeservers. Das dauert bis zu einer Minute.",
    "pushRoute.unconfirmed":
        "Der Test-Push deines Homeservers ist nicht angekommen. Auf diesem Weg bekommst du vielleicht keine Benachrichtigungen. Wähle einen anderen Weg.",
    "pushRoute.unconfirmedAuto":
        "Dein Homeserver bietet direkte Pushes an, aber sein Test-Push ist nicht angekommen. Zam nutzt einen anderen Weg und versucht es in einem Tag erneut.",
    "pushRoute.unsupported":
        "Dieses Gerät bekommt keine Pushes: Auf diesem Weg können sie nicht gesendet werden. Wähle einen anderen Weg.",
    "pushRoute.shell":
        "Dieses Gerät bekommt keine Pushes: Die installierte App ist zu alt, um sie zu entschlüsseln. Aktualisiere sie oder wähle einen anderen Weg.",
    "pushRoute.autoHintFcm":
        "Direkt, wenn dein Homeserver es anbietet und es funktioniert. Sonst über das Relay. Kommen verschlüsselte Pushes auf diesem Gerät nicht rechtzeitig an, die von Google.",
    "pushRoute.fcm": "Google (Firebase), nicht verschlüsselt",
    "pushRoute.fcmHint":
        "Dein Homeserver → Relay → Google → dieses Gerät. Das Relay ({host}) und Google können sie beide lesen.",
    "pushRoute.slow":
        "Das Relay kennzeichnet seine verschlüsselten Pushes nicht als dringend. Sie können daher verspätet ankommen, während dieses Gerät schläft. Wähle in dem Fall einen anderen Weg.",
    "pushRoute.slowDirect":
        "Dein Homeserver kennzeichnet direkte Pushes nicht als dringend, daher können sie verspätet ankommen, während dieses Gerät schläft. „Automatisch“ nutzt stattdessen das Relay.",
    "pushRoute.lost":
        "Der verschlüsselte Test-Push des Relays ist nicht angekommen. Auf diesem Weg bekommst du womöglich keine Benachrichtigungen. Wähle einen anderen Weg.",
    "pushRoute.noAddress":
        "Google hat diesem Gerät keine Adresse für verschlüsselte Pushes gegeben, auf diesem Weg kommen also keine an. Wähle einen anderen Weg.",
    "pushRoute.plain":
        "Verschlüsselte Pushes kommen auf diesem Gerät nicht rechtzeitig an. Zam nutzt daher die von Google, die nicht verschlüsselt sind, und versucht es später erneut.",
    "pushRoute.switchFailed": "Der Push-Weg konnte nicht geändert werden",
    "notificationSettings.thisDevice": "Dieses Gerät",
    "notificationSettings.systemPermission": "Systemberechtigung",
    "notificationSettings.pushNotifications": "Push-Benachrichtigungen",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "Die Berechtigung ist in den Systemeinstellungen blockiert",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Benachrichtigungen werden hier nicht unterstützt",
    "notificationSettings.allowThisAppToSendNotifications":
        "Dieser App erlauben, Benachrichtigungen zu senden",
    "notificationSettings.requesting": "Wird angefragt…",
    "notificationSettings.blocked": "Blockiert",
    "notificationSettings.unavailable": "Nicht verfügbar",
    "notificationSettings.enable": "Aktivieren",
    "notificationSettings.pushService": "Push-Dienst",
    "notificationSettings.test": "Testbenachrichtigung",
    "notificationSettings.testHint":
        "Zeigt jetzt eine an, um zu prüfen, ob dein System Benachrichtigungen von Zam zulässt.",
    "notificationSettings.testPopUpsOff":
        "Pop-up-Benachrichtigungen stehen auf „Keine“, daher zeigen Nachrichten keine an.",
    "notificationSettings.testSend": "Senden",
    "notificationSettings.testBody":
        "Benachrichtigungen von Zam funktionieren.",
    "notificationSettings.testFailed":
        "Dein System hat die Benachrichtigung nicht angezeigt ({reason}).",
    "notificationSettings.desktopPush":
        "Benachrichtigen, wenn Zam geschlossen ist",
    "notificationSettings.desktopPushHint":
        "Ein Push startet Zam im Hintergrund, um ihn anzuzeigen, danach schließt sich Zam wieder. Die Nachrichten laufen über einen UnifiedPush-Dienst.",
    "notificationSettings.desktopPushNoDistributor":
        "Es wurde kein UnifiedPush-Dienst gefunden. Installiere unter KDE KUnifiedPush und wähle dann in den Systemeinstellungen einen Push-Server.",
    "notificationSettings.desktopPushActionRequired":
        "Dein UnifiedPush-Dienst hat noch keinen Push-Server. Wähle unter KDE einen in den Systemeinstellungen und schalte dies dann erneut ein.",
    "notificationSettings.desktopPushFailed":
        "Der UnifiedPush-Dienst hat die Registrierung abgelehnt. Schalte dies aus und wieder ein, um es erneut zu versuchen.",
    "notificationSettings.desktopPushWaiting":
        "Warten auf den UnifiedPush-Dienst…",
    "notificationSettings.desktopPushHintWindows":
        "Ein Push startet Zam im Hintergrund, um ihn anzuzeigen, danach schließt sich Zam wieder. Pushes laufen über Microsoft und enthalten nie Nachrichtentext.",
    "notificationSettings.desktopPushActiveWindows":
        "Aktiv. Windows startet Zam, wenn eine Nachricht eintrifft.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows hat die Registrierung nicht angenommen. Prüfe deine Verbindung und schalte dies dann aus und wieder ein.",
    "notificationSettings.pushServiceLabel": "Zugestellt über",
    "notificationSettings.pushServiceDescription":
        "Wenn die App geschlossen ist. UnifiedPush geht ohne Google.",
    "notificationSettings.pushServiceAutomatic": "Automatisch",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), hier nicht verfügbar",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "Es ist kein UnifiedPush-Verteiler installiert. Installiere einen (zum Beispiel ntfy), um Benachrichtigungen ohne Google-Dienste zu erhalten.",
    "notificationSettings.pushServiceActiveFcm":
        "Aktuell wird Google (Firebase) verwendet.",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Aktuell wird UnifiedPush ({label}) verwendet.",
    "notificationSettings.pushServiceActiveNone":
        "Kein Push-Dienst aktiv, Benachrichtigungen kommen nur an, während die App geöffnet ist.",
    "notificationSettings.pushServiceSwitchFailed":
        "Push-Dienst konnte nicht gewechselt werden",
    "notificationSettings.sound": "Ton",
    "notificationSettings.notificationSound": "Benachrichtigungston",
    "notificationSettings.playASoundForLoudNotifications":
        "Bei lauten Benachrichtigungen einen Ton abspielen",
    "notificationSettings.desktopAlerts": "Desktop-Hinweise",
    "notificationSettings.taskbarFlash": "Blinken der Taskleiste",
    "notificationSettings.popUps": "Pop-ups",
    "notificationSettings.popUpNotifications": "Pop-up-Benachrichtigungen",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Während Zam im Hintergrund ist",
    "notificationSettings.multipleDevices": "Mehrere Geräte",
    "notificationSettings.quietOnMyOtherDevices":
        "Auf meinen anderen Geräten leise",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Bis das genutzte Gerät so lange inaktiv war",
    "notificationSettings.custom": "Benutzerdefiniert…",
    "notificationSettings.customQuietDurationInMinutes":
        "Eigene Ruhedauer in Minuten",
    "notificationSettings.minutesMax":
        "Minuten (max. {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Konnte nicht in deinem Konto gespeichert werden - deine anderen Geräte behalten eventuell die alte Einstellung. Prüfe deine Verbindung und versuche es erneut.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Speichern der Ruheeinstellung für andere Geräte erneut versuchen",
    "notificationSettings.retrying": "Neuer Versuch…",
    "notificationSettings.notificationRules": "Benachrichtigungsregeln",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Laut = mit Ton benachrichtigen · Leise = ohne Ton benachrichtigen · Aus = keine Benachrichtigung",
    "notificationSettings.ruleLevelLoud": "Laut",
    "notificationSettings.ruleLevelSilent": "Leise",
    "notificationSettings.ruleLevelOff": "Aus",
    "notificationSettings.keywordHighlights": "Schlüsselwort-Hervorhebungen",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Werde benachrichtigt, wenn eine Nachricht ein Wort oder eine Phrase enthält. Groß-/Kleinschreibung wird ignoriert;",
    "notificationSettings.and": "und",
    "notificationSettings.areWildcards": "sind Platzhalter.",
    "notificationSettings.addAKeyword": "Schlüsselwort hinzufügen…",
    "notificationSettings.newKeyword": "Neues Schlüsselwort",
    "notificationSettings.noKeywordRulesYet": "Noch keine Schlüsselwortregeln.",
    "notificationSettings.behaviorFor": "Verhalten für {pattern}",
    "notificationSettings.enable2": "{pattern} aktivieren",
    "notificationSettings.loudOnly": "Nur laut",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Nur Benachrichtigungen mit Ton",
    "notificationSettings.silentAndLoud": "Leise und laut",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Jede Benachrichtigung, laut oder leise",
    "notificationSettings.none": "Keine",
    "notificationSettings.neverAlertOnThisDevice":
        "Auf diesem Gerät nie benachrichtigen",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Benachrichtigungseinstellung konnte nicht gespeichert werden",
    "notificationSettings.highlightSound": "Hervorhebung + Ton",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Mit Hervorhebung und Ton benachrichtigen",
    "notificationSettings.highlight": "Hervorhebung",
    "notificationSettings.notifyWithAHighlight":
        "Mit Hervorhebung benachrichtigen",
    "notificationSettings.notify": "Benachrichtigen",
    "notificationSettings.notifyWithoutAHighlight":
        "Ohne Hervorhebung benachrichtigen",
    "notificationSettings.failedToAddKeyword":
        "Schlüsselwort konnte nicht hinzugefügt werden",
    "notificationSettings.failedToUpdateKeyword":
        "Schlüsselwort konnte nicht aktualisiert werden",
    "notificationSettings.accountNotificationsOff":
        "Benachrichtigungen sind für dieses Konto ausgeschaltet",
    "notificationSettings.accountNotificationsOffDetail":
        "Auf dem Server aus, daher meldet sich kein Gerät",
    "notificationSettings.accountNotifications":
        "Benachrichtigungen für dieses Konto",
    "notificationSettings.accountNotificationsDetail": "Auf all deinen Geräten",
    "notificationSettings.thisDeviceNotifications":
        "Benachrichtigungen auf diesem Gerät",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Pop-ups, Töne und Push. Andere Geräte melden sich weiter.",
    "notificationSettings.couldNotUpdateNotifications":
        "Benachrichtigungseinstellungen konnten nicht aktualisiert werden",
    "notificationSettings.turnOn": "Einschalten",
    "notificationSettings.couldNotTurnOnNotifications":
        "Benachrichtigungen konnten nicht eingeschaltet werden",
    "notificationSettings.iosPushTitle": "iOS-Push-Benachrichtigungen",
    "notificationSettings.iosPushModeLabel": "Push-Relay",
    "notificationSettings.iosPushModeDescription":
        "Sideloaded-iOS-Builds erhalten Benachrichtigungen über eine externe Relay-App oder die Begleit-Web-App.",
    "notificationSettings.iosPushModeOff": "Aus",
    "notificationSettings.iosPushModeBark":
        "Bark (Empfohlen für Anrufklingeln)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "Begleit-Push-PWA (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "Bark-Push-URL",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Installiere Bark aus dem App Store und füge hier deine Bark-Server-URL und deinen Geräteschlüssel ein.",
    "notificationSettings.iosPushNtfyUrlLabel": "ntfy-Themen-URL",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Installiere ntfy aus dem App Store, abonniere ein schwer zu erratendes Thema und füge hier seine vollständige URL ein.",
    "notificationSettings.iosPushNtfyTokenLabel": "Zugriffstoken (optional)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Speichern und registrieren",
    "notificationSettings.iosPushSaving": "Wird gespeichert...",
    "notificationSettings.iosPushSaved": "Push-Relay registriert.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Gib eine gültige https://-Bark-URL einschließlich deines Geräteschlüssels ein.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Gib eine gültige https://-ntfy-Themen-URL ein.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "Das Zugriffstoken darf keine Zeilenumbrüche enthalten.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Unverschlüsselte Nachrichtendetails über Push-Relay senden",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Namen und unverschlüsselter Text laufen über das Gateway",
    "notificationSettings.iosPushSendUnencryptedWarning":
        "Datenschutzwarnung: Wenn du dies aktivierst, werden Absendernamen, Raumamen und Nachrichtentexte aus unverschlüsselten Räumen über das Sygnal-Push-Gateway, Bark, ntfy und Apple APNs gesendet. Verschlüsselte Räume geben weiterhin nur Absender- und Raummetadaten preis und zeigen „Verschlüsselte Nachricht“ an. Lass dies deaktiviert, um Pushes auf Event-IDs zu beschränken.",
    "notificationSettings.iosPushPwaDescription":
        "Vollständige Ende-zu-Ende-verschlüsselte Benachrichtigungen mit Absender- und Nachrichtenvorschau über Web Push empfangen. Öffne diesen Link in Safari, tippe auf Teilen und dann auf Zum Home-Bildschirm, öffne Zam Push vom Home-Bildschirm, melde dich an, verifiziere die Verschlüsselung und aktiviere Push.",
    "notificationSettings.iosPushPwaOpenSafari": "Einrichtungslink öffnen",
    "notificationSettings.iosPushPwaCopyLink": "Link kopieren",
    "notificationSettings.iosPushPwaCopied": "Link kopiert",
    "notificationSettings.iosPushActiveBark": "Aktiv: Bark-Relay registriert.",
    "notificationSettings.iosPushActiveNtfy": "Aktiv: ntfy-Relay registriert.",
    "notificationSettings.iosPushActivePwa":
        "Aktiv: Verwaltet durch die Begleit-Push-PWA.",
    "notificationSettings.iosPushActiveOff":
        "Push-Benachrichtigungen sind auf diesem iOS-Gerät ausgeschaltet.",
    "notificationSettings.failedToDeleteKeyword":
        "Schlüsselwort konnte nicht gelöscht werden",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Alle löschen",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Serverbenachrichtigungen konnten nicht aktualisiert werden. Tippe, um es erneut zu versuchen.",
    "notificationsPanel.noNotifications": "Keine Benachrichtigungen.",
    "notificationsPanel.jumpToMessage": "Zur Nachricht springen:",
    "notificationsPanel.message": "(Nachricht)",
    "notificationsPanel.invitedYouTo": "Hat dich zu {roomName} eingeladen",
    "notificationsPanel.unread": "Ungelesen",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "In Warteschlange",
    "outboxStrip.sending": "Wird gesendet…",
    "outboxStrip.failed": "Fehlgeschlagen",
    "outboxStrip.sendNow": "Jetzt senden",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Status-Emoji wählen",
    "ownStatusEditor.whatSHappening": "Was gibt's Neues?",
    "ownStatusEditor.statusText": "Statustext",
    "ownStatusEditor.clearStatus": "Status löschen",
    "ownStatusEditor.couldNotSaveStatus":
        "Status konnte nicht gespeichert werden",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Angeheftete Nachrichten",
    "pinnedMessagesPanel.noPinnedMessages": "Keine angehefteten Nachrichten.",
    "pinnedMessagesPanel.jump": "Springen",
    "pinnedMessagesPanel.unpin": "Lösen",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Plugin",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Zurück zu den Plugins",
    "pluginSettingsForm.settings": "Einstellungen für {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "Dieses Plugin hat keine Einstellungen.",
    "pluginSettingsForm.moveUp": "Nach oben",
    "pluginSettingsForm.moveDown": "Nach unten",
    "pluginSettingsForm.removeRow": "Zeile entfernen",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Zurück",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Synchronisiere deine aktivierten Plugins und Einstellungen mit deinem Matrix-Konto (sonst pro Gerät). Beim Abrufen wird angezeigt, was sich ändert, bevor etwas ausgeführt wird.",
    "pluginsSettings.pushToAccount": "An Konto senden",
    "pluginsSettings.pullFromAccount": "Vom Konto abrufen",
    "pluginsSettings.thisPullWill": "Dieser Abruf wird:",
    "pluginsSettings.addRepos": "Repos hinzufügen: {join}",
    "pluginsSettings.installFromRepos": "Aus ihren Repos installieren: {join}",
    "pluginsSettings.couldNotInstall":
        "Angewendet, aber diese Plugins konnten nicht installiert werden: {join}",
    "pluginsSettings.enable": "Aktivieren: {join}",
    "pluginsSettings.disable": "Deaktivieren: {join}",
    "pluginsSettings.updateSettingsFor":
        "Einstellungen aktualisieren für: {join}",
    "pluginsSettings.setAutoUpdate": "Automatische Updates: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Automatische Updates pro Plugin: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Auf diesem Gerät nicht installiert (über „Durchsuchen“ installieren, dann erneut abrufen): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Nichts zu ändern; bereits synchron.",
    "pluginsSettings.apply": "Anwenden",
    "pluginsSettings.installed": "Installiert",
    "pluginsSettings.noPluginsInstalled": "Keine Plugins installiert.",
    "pluginsSettings.needsUpdate": "Update erforderlich",
    "pluginsSettings.updateToV": "Auf v{value} aktualisieren",
    "pluginsSettings.updating": "Wird aktualisiert...",
    "pluginsSettings.update": "Aktualisieren",
    "pluginsSettings.pluginSettings": "Plugin-Einstellungen",
    "pluginsSettings.enable2": "{name} aktivieren",
    "pluginsSettings.working": "In Arbeit...",
    "pluginsSettings.autoUpdateThisPlugin":
        "Dieses Plugin automatisch aktualisieren",
    "pluginsSettings.autoDefault": "Standard ({value})",
    "pluginsSettings.autoOn": "An",
    "pluginsSettings.autoOff": "Aus",
    "pluginsSettings.confirmRemove": "Entfernen von {name} bestätigen",
    "pluginsSettings.removePlugin": "Plugin entfernen",
    "pluginsSettings.remove": "{name} entfernen",
    "pluginsSettings.browse": "Durchsuchen",
    "pluginsSettings.noPluginsInThisRepoYet":
        "Noch keine Plugins in diesem Repo.",
    "pluginsSettings.install": "Installieren",
    "pluginsSettings.repos": "Repos",
    "pluginsSettings.official": "Offiziell",
    "pluginsSettings.fromServer": "Von diesem Server installiert",
    "pluginsSettings.localFolder": "Lokaler Ordner",
    "pluginsSettings.loadFromFolder": "Plugin aus einem Ordner laden",
    "pluginsSettings.loadFromFolderHint":
        "Zum Entwickeln eines Plugins: Wähle den Ordner mit manifest.json und Bundle oder einen Repo-Ordner mit mehreren solchen Plugin-Ordnern. Zam behält eine Kopie und führt es wie jedes Plugin aus; nutze nach dem Neubauen „Neu laden“. Es führt Code mit vollem Vertrauen aus, lade also nur Ordner, die du selbst geschrieben hast oder denen du vertraust.",
    "pluginsSettings.chooseFolder": "Ordner wählen",
    "pluginsSettings.reload": "Neu laden",
    "pluginsSettings.reloading": "Wird neu geladen…",
    "pluginsSettings.reloadFromFolder": "Aus Ordner neu laden",
    "pluginsSettings.removeRepo": "Repo entfernen",
    "pluginsSettings.addARepo": "Repo hinzufügen",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Repos von Drittanbietern führen Code mit vollem Vertrauen und vollem Zugriff auf dein Konto und deine Nachrichten aus. Füge nur Repos hinzu, denen du vertraust.",
    "pluginsSettings.ownerRepoOrGithubUrl": "besitzer/repo oder GitHub-URL",
    "pluginsSettings.repoHost": "Repo-Server",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Eigener",
    "pluginsSettings.customRepoUrl": "https://git.example.com/besitzer/repo",
    "pluginsSettings.customRepoHint":
        "Ein Repo auf einem Forgejo- oder Gitea-Server. Der Server muss ursprungsübergreifende Anfragen (CORS) erlauben.",
    "pluginsSettings.customRepoUnreachable":
        "{host} ist nicht erreichbar. Prüfe, ob der Server online ist und ursprungsübergreifende Anfragen (CORS) erlaubt.",
    "pluginsSettings.addRepo": "Repo hinzufügen",
    "pluginsSettings.syncPlugins": "Plugins synchronisieren",
    "pluginsSettings.disableAllPlugins": "Alle Plugins deaktivieren",
    "pluginsSettings.autoUpdatePlugins": "Plugins automatisch aktualisieren",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Neuere Versionen von Repo-Plugins automatisch abrufen.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Deine Plugin-Auswahl wurde an dein Konto gesendet.",
    "pluginsSettings.pushFailed": "Senden fehlgeschlagen.",
    "pluginsSettings.pullFailed": "Abruf fehlgeschlagen.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Synchronisierte Plugin-Auswahl angewendet.",
    "pluginsSettings.updateFailed": "Update fehlgeschlagen.",
    "pluginsSettings.couldnTRemovePlugin":
        "Plugin konnte nicht entfernt werden: {message}",
    "pluginsSettings.couldnTRemovePlugin2":
        "Plugin konnte nicht entfernt werden.",
    "pluginsSettings.cannotAddThisRepo":
        "Dieses Repo kann nicht hinzugefügt werden.",
    "pluginsSettings.noIndexJson": "Keine index.json ({status})",
    "pluginsSettings.installFailed": "Installation fehlgeschlagen.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Endergebnis",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Die Ergebnisse werden am Ende der Umfrage angezeigt",
    "pollBody.chooseUpTo": "· bis zu {maxSelections} auswählen",
    "pollBody.selected": "ausgewählt",
    "pollBody.submitting": "Wird gesendet…",
    "pollBody.submitVote": "Abstimmen",
    "pollBody.closeThisPoll": "Diese Umfrage beenden?",
    "pollBody.closing": "Wird beendet…",
    "pollBody.closePoll": "Umfrage beenden",
    "pollBody.pollUnsupportedFormat": "[Umfrage - nicht unterstütztes Format]",
    "pollBody.failedToSubmitVote": "Stimme konnte nicht abgegeben werden",
    "pollBody.failedToClosePoll": "Umfrage konnte nicht beendet werden",
    "pollBody.voteCount": "{count, plural, one {# Stimme} other {# Stimmen}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "hallo",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Privatsphäre",
    "privacySafetySettings.privateReadReceipts": "Private Lesebestätigungen",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Andere sehen nicht, wie weit du gelesen hast. Pro Raum änderbar.",
    "privacySafetySettings.streamerMode": "Streamer-Modus",
    "privacySafetySettings.streamerModeHint":
        "Verwischt Namen, Bilder und Kontodaten auf diesem Gerät",
    "privacySafetySettings.hideFromCapture":
        "Zam bei Bildschirmaufnahmen ausblenden",
    "privacySafetySettings.hideFromCaptureHint":
        "Vor Screenshots und Freigaben, auch deinen. Nicht vor allen macOS-Apps.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Nachrichtentext in Benachrichtigungen ausblenden",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Zeigt nur Absender und Raum, auf diesem Gerät",
    "privacySafetySettings.gifPickerMedia": "Medien in der GIF-Auswahl",
    "privacySafetySettings.gifPickerMediaHint":
        "„Direkt“ lädt von den GIF-Seiten, die deine IP sehen",
    "privacySafetySettings.gifPickerDirect": "Direkt",
    "privacySafetySettings.gifPickerDirectTitle":
        "Favorisierte GIFs direkt von Tenor, GIPHY und KLIPY laden",
    "privacySafetySettings.gifPickerHomeserver": "Heimserver",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Nur die mit jedem Favoriten gespeicherte Kopie laden",
    "privacySafetySettings.linkPreviewMedia": "Medien in Linkvorschauen",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "„Alle“ lädt auch von anderen Seiten, die deine IP sehen",
    "privacySafetySettings.blockedUsers": "Blockierte Benutzer",
    "privacySafetySettings.hiddenStickerSenders":
        "Ausgeblendete Sticker-Absender",
    "privacySafetySettings.all": "Alle",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "YouTube-, X/Twitter-, Bluesky-, Instagram-, TikTok- und GIF-Einbettungen zusätzlich direkt von diesen Seiten laden",
    "privacySafetySettings.homeserverOnly": "Nur Heimserver",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Nur Vorschaumedien laden, die dein eigener Heimserver bereitstellt",
    "privacySafetySettings.off": "Aus",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Vorschaumedien nie automatisch laden",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "Mehr über dich",
    "profileFieldsEditor.cardPreview": "Kartenvorschau",
    "profileFieldsEditor.banner": "Banner",
    "profileFieldsEditor.yourBanner": "Dein Banner",
    "profileFieldsEditor.changeBanner": "Banner ändern",
    "profileFieldsEditor.showWhenIAmInA":
        "Anzeigen, wenn ich in einem Anruf bin",
    "profileFieldsEditor.addsInACallToYour":
        "Zeigt „In einem Anruf“ während Anrufen im Profil",
    "profileFieldsEditor.pronouns": "Pronomen",
    "profileFieldsEditor.pronounsPlaceholder": "er/ihm, sie/ihr, they/them",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Mit Kommas trennen, bevorzugtes zuerst.",
    "profileFieldsEditor.status": "Status",
    "profileFieldsEditor.statusEmoji": "Status-Emoji",
    "profileFieldsEditor.pickAStatusEmoji": "Status-Emoji wählen",
    "profileFieldsEditor.onHolidayUntilThe23rd": "Im Urlaub bis zum 23.",
    "profileFieldsEditor.statusText": "Statustext",
    "profileFieldsEditor.bio": "Über mich",
    "profileFieldsEditor.tellPeopleAboutYourself": "Erzähl etwas über dich",
    "profileFieldsEditor.timezone": "Zeitzone",
    "profileFieldsEditor.timezoneRegion": "Zeitzonen-Region",
    "profileFieldsEditor.notSet": "Nicht festgelegt",
    "profileFieldsEditor.timezoneCity": "Zeitzonen-Stadt",
    "profileFieldsEditor.chooseACity": "Stadt wählen",
    "profileFieldsEditor.europeLondon": "Europe/Berlin",
    "profileFieldsEditor.useMine": "Meine verwenden",
    "profileFieldsEditor.usernameColour": "Farbe des Benutzernamens",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Namensfarbe in dunklen Designs",
    "profileFieldsEditor.darkThemes": "dunkle Designs",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Namensfarbe in hellen Designs",
    "profileFieldsEditor.lightThemes": "helle Designs",
    "profileFieldsEditor.resetToDefault": "Auf Standard zurücksetzen",
    "profileFieldsEditor.chooseAColour": "Farbe wählen",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Eine Farbe für dunkle und eine für helle Designs, damit dein Name in beiden gut lesbar bleibt.",
    "profileFieldsEditor.links": "Links",
    "profileFieldsEditor.label": "Bezeichnung",
    "profileFieldsEditor.linkLabel": "Linkbezeichnung",
    "profileFieldsEditor.httpsExampleOrg": "https://beispiel.de",
    "profileFieldsEditor.linkAddress": "Linkadresse",
    "profileFieldsEditor.removeLink": "Link entfernen",
    "profileFieldsEditor.addLink": "Link hinzufügen",
    "profileFieldsEditor.saved": "Gespeichert",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Verwende einen Zeitzonennamen wie Europe/Berlin.",
    "profileFieldsEditor.chooseACity2": "Wähle eine Stadt.",
    "profileFieldsEditor.bannerUploadFailed":
        "Hochladen des Banners fehlgeschlagen",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Profilfelder konnten nicht gespeichert werden",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Schließen",
    "profileFooter.switchAccounts": "Konto wechseln",
    "profileFooter.unknown": "Unbekannt",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Push-Gateway",
    "pushDiagnostics.notificationRelay": "Benachrichtigungs-Relay",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Push-Benachrichtigungen laufen über dieses Gateway. Es sieht, welche Räume und Absender dich benachrichtigen, aber nie deinen Nachrichtentext.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Warnung: Dein Heimserver leitet die Push-Benachrichtigungen dieses Geräts an ein anderes Gateway ({join}). Dieses Gateway, nicht das obige, sieht die Metadaten deiner Benachrichtigungen.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Verifiziert: Dein Heimserver leitet Benachrichtigungen an dieses Gateway.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Für dieses Konto sind noch keine Push-Benachrichtigungen registriert.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Der Verifizierungscode konnte nicht angezeigt werden.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "QR-Code zur Geräteverifizierung",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Neue Direktnachricht",
    "quickActions.createRoomInSpace": "Raum im Space erstellen",
    "quickActions.createNewRoom": "Neuen Raum erstellen",
    "quickActions.createNewSpace": "Neuen Space erstellen",
    "quickActions.joinRoomByAddress": "Raum per Adresse beitreten",
    "quickActions.createARoom": "Raum erstellen",
    "quickActions.createASpace": "Space erstellen",
    "quickActions.newDirectMessage": "Neue Direktnachricht",
    "quickActions.joinARoom": "Raum beitreten",
    "quickActions.spaceName": "Name des Space",
    "quickActions.roomName": "Raumname",
    "quickActions.mySpace": "Mein Space",
    "quickActions.starterRooms": "Einen Text- und einen Sprachraum hinzufügen",
    "quickActions.starterRoomsHint":
        "Alle, die du in den Space einlädst, können beitreten.",
    "quickActions.starterTextName": "allgemein",
    "quickActions.starterVoiceName": "Sprache",
    "quickActions.optional": "(optional)",
    "quickActions.additionalCreators": "Zusätzliche Ersteller (Raumversion 12)",
    "quickActions.additionalCreatorsHint":
        "Weitere Nutzer, die zusammen mit dir Ersteller des neuen Raums werden. In Raumversion 12 kann die Erstellerrolle nicht entzogen werden.",
    "quickActions.whatSThisSpaceAbout": "Worum geht es in diesem Space?",
    "quickActions.whatSThisRoomAbout": "Worum geht es in diesem Raum?",
    "quickActions.opensStraightIntoACallMessages":
        "Öffnet direkt einen Anruf. Nachrichten funktionieren weiterhin.",
    "quickActions.enableEncryption": "Verschlüsselung aktivieren",
    "quickActions.canTBeTurnedOffLater":
        "Kann später nicht deaktiviert werden.",
    "quickActions.findSomeoneToMessage": "Jemanden zum Schreiben finden…",
    "quickActions.encryptThisDm": "Diese Direktnachricht verschlüsseln",
    "quickActions.openTheDm": "Direktnachricht öffnen",
    "quickActions.roomAddressOrId": "Raumadresse oder -ID",
    "quickActions.roomServerCom": "#raum:server.de",
    "quickActions.requestSentYouLlBeAble":
        "Anfrage gesendet - du kannst beitreten, sobald dich jemand hereinlässt.",
    "quickActions.youCanTJoinThisRoom":
        "Du kannst diesem Raum nicht direkt beitreten, aber den Beitritt anfragen.",
    "quickActions.requestToJoin": "Beitritt anfragen",
    "quickActions.create": "Erstellen",
    "quickActions.somethingWentWrong": "Etwas ist schiefgelaufen",
    "quickActions.enterARoomAddressRoomServer":
        "Gib eine Raumadresse (#raum:server.de) oder Raum-ID (!id:server.de) ein",
    "quickActions.couldNotSendTheJoinRequest":
        "Beitrittsanfrage konnte nicht gesendet werden",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Adresse wird gesucht…",
    "joins.notFound": "Unter dieser Adresse wurde kein Raum gefunden",
    "joins.space": "Space",
    "joins.memberCount":
        "{count, plural, one {{formatted} Mitglied} other {{formatted} Mitglieder}}",
    "joins.alreadyJoined": "Du bist bereits in diesem Raum",
    "joins.open": "Öffnen",
    "joins.hintSlow":
        "{name} hat {count} Mitglieder und dein Server ist noch nicht darin. Der Beitritt kann mehrere Minuten dauern.",
    "joins.hintMaybe":
        "Großer Raum. Falls dein Server noch nicht darin ist, kann der Beitritt mehrere Minuten dauern.",
    "joins.phaseJoining": "Beitreten…",
    "joins.phaseLoading": "Raum wird geladen…",
    "joins.closeHint":
        "Du kannst dies schließen. Der Beitritt läuft weiter und wird in deiner Raumliste angezeigt.",
    "joins.continueInBackground": "Im Hintergrund fortsetzen",
    "joins.tryAgain": "Erneut versuchen",
    "joins.joined": "{name} beigetreten",
    "joins.timedOut":
        "Dein Server hat den Beitritt nach {elapsed} abgebrochen. Große Räume können länger dauern, als dein Server erlaubt. Versuche es erneut.",
    "joins.timedOutShort": "Von deinem Server nach {elapsed} abgebrochen",
    "joins.failed": "Dieser Raum konnte nicht betreten werden",
    "joins.section": "Beitritt",
    "joins.dismiss": "Schließen",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Reaktionen",
    "reactionsViewer.count":
        "{count, plural, one {# Reaktion} other {# Reaktionen}}",
    "reactionsViewer.empty": "Keine Reaktionen auf diese Nachricht.",
    "reactionsViewer.removeYours": "Deine Reaktion entfernen",
    "reactionsViewer.sending": "wird gesendet…",
    "reactionsViewer.couldNotRemove":
        "Deine Reaktion konnte nicht entfernt werden.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "+{overflow} weitere",
    "reactorPopover.reactedWith": "Reagiert mit {label}",
    "reactorPopover.userList": "Benutzerliste",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Anhang bearbeiten",
    "renameAttachmentDialog.filename": "Dateiname",
    "renameAttachmentDialog.playAsGif": "Als GIF abspielen",
    "renameAttachmentDialog.playAsGifHint":
        "Läuft in einer Schleife ohne Ton, wie ein GIF.",
    "renameAttachmentDialog.markSpoiler": "Als Spoiler markieren",
    "renameAttachmentDialog.markSpoilerHint":
        "Verdeckt das Bild, bis jemand darauf klickt.",
    "renameThreadDialog.nameThread": "Thread benennen",
    "renameThreadDialog.renameThread": "Thread umbenennen",
    "renameThreadDialog.threadName": "Thread-Name",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Alle im Raum sehen diesen Namen in Zam. Andere Matrix-Apps zeigen ihn nicht an.",
    "renameThreadDialog.removeName": "Namen entfernen",
    "renameThreadDialog.couldNotSaveTheName":
        "Name konnte nicht gespeichert werden",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Räume entdecken",
    "roomDirectory.onYourHomeserver": "auf deinem Heimserver",
    "roomDirectory.publicRooms": "Öffentliche Räume {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} Räume",
    "roomDirectory.searchRooms": "Räume suchen…",
    "roomDirectory.serverOptional": "Server (optional)",
    "roomDirectory.search": "Suchen",
    "roomDirectory.changeServer": "Server ändern",
    "roomDirectory.joined": "Beigetreten",
    "roomDirectory.noRoomsFound": "Keine Räume gefunden.",
    "roomDirectory.space": "Space",
    "roomDirectory.open": "Öffnen",
    "roomDirectory.knockOnly": "Nur auf Anfrage",
    "roomDirectory.requestToJoin": "Beitritt anfragen",
    "roomDirectory.requested": "Angefragt",
    "roomDirectory.somethingWentWrong": "Etwas ist schiefgelaufen",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Weitere Raumoptionen",
    "roomHeaderOverflowMenu.unread": "ungelesen",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} ungelesene Erwähnung} other {{badge} ungelesene Erwähnungen}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} angeheftete Nachricht} other {{badge} angeheftete Nachrichten}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} ungelesene Benachrichtigung} other {{badge} ungelesene Benachrichtigungen}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} Element} other {{badge} Elemente}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} Mitglied} other {{badge} Mitglieder}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Sortieren beenden",
    "roomList.reorderRooms": "Räume anordnen",
    "roomList.spaceSettings": "Space-Einstellungen",
    "roomList.sortDmsBy": "DMs sortieren nach",
    "roomList.dmSortRecent": "Neueste Nachricht",
    "roomList.dmSortUnread": "Ungelesene zuerst",
    "roomList.dmSortOnline": "Online zuerst",
    "roomList.dmSortName": "Name (A–Z)",
    "roomList.sortRoomsBy": "Räume sortieren nach",
    "roomList.sortRooms": "Räume sortieren",
    "roomList.sortDms": "Direktnachrichten sortieren",
    "roomList.roomSortManual": "Standardreihenfolge",
    "roomList.roomSortRecent": "Letzte Nachricht",
    "roomList.roomSortUnread": "Ungelesene zuerst",
    "roomList.roomSortMentions": "Erwähnungen zuerst",
    "roomList.roomSortName": "Name (A–Z)",
    "roomList.roomSortCreatedOldest": "Erstellungsdatum (älteste zuerst)",
    "roomList.roomSortCreatedNewest": "Erstellungsdatum (neueste zuerst)",
    "roomList.searchMessages": "Nachrichten durchsuchen",
    "roomList.pendingInvites": "Ausstehende Einladungen",
    "roomList.wantsToMessageYou": "Möchte dir schreiben",
    "roomList.showAllInvites": "Alle {count} Einladungen anzeigen",
    "roomList.inVoice": "{name} - im Sprachkanal",
    "roomList.orderValue": "Sortierwert",
    "roomList.roomSettings": "Raumeinstellungen",
    "roomList.favourites": "Favoriten",
    "roomList.channels": "Räume",
    "roomList.rooms": "Räume",
    "roomList.lowPriority": "Niedrige Priorität",
    "roomList.browseRooms": "Räume durchsuchen",
    "roomList.members": "{numMembers} Mitglieder",
    "roomList.requested": "Angefragt",
    "roomList.cancelRequest": "Anfrage zurückziehen",
    "roomList.youCanTJoinThisRoom":
        "Du kannst diesem Raum nicht direkt beitreten - stattdessen den Beitritt anfragen?",
    "roomList.notNow": "Nicht jetzt",
    "roomList.requestToJoin": "Beitritt anfragen",
    "roomList.muted": "Stummgeschaltet",
    "roomList.directMessages": "Direktnachrichten",
    "roomList.previewYou": "Du: {text}",
    "roomList.search": "Räume durchsuchen",
    "roomList.oldRooms": "Alte Räume",
    "roomList.filterPlaceholder": "Raum finden",
    "roomList.filterNoMatches": "Keine passenden Räume",
    "roomList.filterClear": "Leeren",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Unterhaltungen",
    "roomList.noRoomsYet": "Noch keine Räume",
    "roomList.emptyCategory": "Keine Räume",
    "roomList.copyRoomLink": "Raumlink kopieren",
    "roomList.markAsRead": "Als gelesen markieren",
    "roomList.markAsUnread": "Als ungelesen markieren",
    "roomList.addToSpace": "Zu Space hinzufügen",
    "roomList.clickAgainToLeave": "Zum Verlassen erneut klicken",
    "roomList.leaveRoom": "Raum verlassen",
    "roomList.couldNotSendTheJoinRequest":
        "Beitrittsanfrage konnte nicht gesendet werden",
    "roomList.orderMustBeBetween0And":
        "Die Reihenfolge muss zwischen 0 und 1 liegen - stattdessen wurde {value} verwendet.",
    "roomList.failedToSetOrder": "Reihenfolge konnte nicht gesetzt werden",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Zur Nachricht springen",
    "roomMediaPanel.media": "Medien",
    "roomMediaPanel.closeMediaPanel": "Medienbereich schließen",
    "roomMediaPanel.hideWidgetInvites": "Widget-Einladungen ausblenden",
    "roomMediaPanel.showWidgetInvites": "Widget-Einladungen anzeigen",
    "roomMediaPanel.media2": "Medien ({length}{value})",
    "roomMediaPanel.files": "Dateien ({length}{value})",
    "roomMediaPanel.tryAgain": "Erneut versuchen",
    "roomMediaPanel.play": "{name} - abspielen",
    "roomMediaPanel.video": "Video",
    "roomMediaPanel.audio": "Audio",
    "roomMediaPanel.file": "Datei",
    "roomMediaPanel.decryptingMedia": "Medien werden entschlüsselt",
    "roomMediaPanel.decryptingMedia2": "Medien werden entschlüsselt...",
    "roomMediaPanel.mediaCouldNotBeLoaded":
        "Medien konnten nicht geladen werden",
    "roomMediaPanel.couldNotLoadThisMedia":
        "Dieses Medium konnte nicht geladen werden.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "Keine Medien in den letzten paar hundert Nachrichten gefunden.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "Keine Dateien in den letzten paar hundert Nachrichten gefunden.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "Noch keine Bilder oder Videos in diesem Raum.",
    "roomMediaPanel.noFilesInThisRoomYet": "Noch keine Dateien in diesem Raum.",
    "roomMediaPanel.couldNotLoadMedia": "Medien konnten nicht geladen werden.",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "Weitere Medien konnten nicht geladen werden.",
    "roomMediaPanel.failedToDownloadAttachment":
        "Anhang konnte nicht heruntergeladen werden",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Einstellungen schließen",
    "roomSettings.settings": "{name} - Einstellungen",
    "roomSettings.roomAvatar": "Raumavatar",
    "roomSettings.roomName": "Raumname",
    "roomSettings.saved": "Gespeichert!",
    "roomSettings.saveChanges": "Änderungen speichern",
    "roomSettings.advanced": "Erweitert",
    "roomSettings.spaceId": "Space-ID",
    "roomSettings.publicAddress": "Öffentliche Adresse",
    "roomSettings.roomId": "Raum-ID",
    "roomSettings.copied": "Kopiert!",
    "roomSettings.roomVersionV": "Raumversion: v{getVersion}",
    "roomSettings.upgradeRoom": "Raum aktualisieren…",
    "roomSettings.thisCreatesANewRoomOn":
        "Dadurch wird ein neuer Raum mit v{recommendedVersion} erstellt und dieser als ersetzt markiert. Mitglieder werden zum neuen Raum verwiesen.",
    "roomSettings.upgrading": "Wird aktualisiert…",
    "roomSettings.upgradeRoom2": "Raum aktualisieren",
    "roomSettings.additionalCreators": "Zusätzliche Ersteller (Raumversion 12)",
    "roomSettings.additionalCreatorsHint":
        "Weitere Nutzer, die zusammen mit dir Ersteller des aktualisierten Raums werden. In Raumversion 12 kann die Erstellerrolle nicht entzogen werden.",
    "roomSettings.whoCanJoin": "Wer darf beitreten?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Space-Mitglieder - alle in {parentSpaceNames} dürfen beitreten",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Space-Mitglieder - alle im übergeordneten Space dürfen beitreten",
    "roomSettings.joinRuleInvite":
        "Nur mit Einladung - Mitglieder müssen eingeladen werden",
    "roomSettings.joinRuleKnock":
        "Anklopfen - Nutzer können den Beitritt anfragen",
    "roomSettings.joinRulePublic": "Öffentlich - alle können beitreten",
    "roomSettings.messageHistory": "Nachrichtenverlauf",
    "roomSettings.historyWorldReadable": "Alle (auch Gäste)",
    "roomSettings.historyShared": "Alle, sobald sie beigetreten sind",
    "roomSettings.historyInvited": "Mitglieder ab dem Zeitpunkt der Einladung",
    "roomSettings.historyJoined": "Mitglieder ab dem Zeitpunkt des Beitritts",
    "roomSettings.guestAccess": "Gastzugang",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Gästen den Beitritt ohne Konto erlauben",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Gäste sind anonyme Konten, die der Heimserver bei Bedarf erstellt. Viele Server deaktivieren die Gastregistrierung vollständig; dann hat diese Einstellung keine Wirkung.",
    "roomSettings.discoverability": "Auffindbarkeit",
    "roomSettings.addresses": "Adressen",
    "roomSettings.loadingAddresses": "Adressen werden geladen…",
    "roomSettings.noAddressesYet": "Noch keine Adressen.",
    "roomSettings.main": "Haupt",
    "roomSettings.remove": "{alias} entfernen",
    "roomSettings.mainAddress": "Hauptadresse",
    "roomSettings.joinPublic": "Öffentlich",
    "roomSettings.joinInvite": "Nur mit Einladung",
    "roomSettings.joinKnock": "Beitritt anfragen",
    "roomSettings.joinSpace": "Space-Mitglieder",
    "roomSettings.noMainAddress": "Keine Hauptadresse",
    "roomSettings.set": "Festlegen",
    "roomSettings.myRoom": "mein-raum",
    "roomSettings.serverAccessControl": "Serverzugriffskontrolle",
    "roomSettings.policyServer": "Richtlinienserver",
    "roomSettings.policyServerNone": "Keiner",
    "roomSettings.policyServerHint":
        "Homeserver bitten diesen Server, jede Nachricht in diesem Raum zu genehmigen. Seine Regeln legt der Betreiber fest.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Lege fest, welche Heimserver an diesem Raum teilnehmen dürfen. Platzhalter:",
    "roomSettings.matchesAnyCharacters": "steht für beliebige Zeichen,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "für genau eines. Abgelehnte Server werden für diesen Raum aus der Föderation entfernt.",
    "roomSettings.noServerAclIsSetAll":
        "Keine Server-ACL festgelegt. Alle Server dürfen teilnehmen.",
    "roomSettings.allowedServersOnePerLine":
        "Erlaubte Server (einer pro Zeile)",
    "roomSettings.deniedServersOnePerLine":
        "Abgelehnte Server (einer pro Zeile)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Server erlauben, die über eine reine IP-Adresse identifiziert werden",
    "roomSettings.saveServerAcl": "Server-ACL speichern",
    "roomSettings.youDoNotHavePermissionTo":
        "Du hast keine Berechtigung, die Server-ACL dieses Raums zu bearbeiten.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Gilt für den Space und alle seine Räume.",
    "roomSettings.notificationLevel": "Benachrichtigungsstufe",
    "roomSettings.encryption": "Verschlüsselung",
    "roomSettings.encrypted": "Verschlüsselt",
    "roomSettings.notEncrypted": "Nicht verschlüsselt",
    "roomSettings.messagesInThisRoomAreEnd":
        "Nachrichten in diesem Raum sind Ende-zu-Ende-verschlüsselt. Das kann nicht deaktiviert werden.",
    "roomSettings.roomKey": "Raumschlüssel",
    "roomSettings.resetRoomKey": "Raumschlüssel zurücksetzen",
    "roomSettings.resetRoomKeyHint":
        "Wenn andere deine Nachrichten hier nicht lesen können, nutzt deine nächste Nachricht damit einen neuen Schlüssel und teilt ihn erneut mit allen Sitzungen im Raum.",
    "roomSettings.couldNotResetRoomKey":
        "Raumschlüssel konnte nicht zurückgesetzt werden",
    "roomSettings.enableEncryption": "Verschlüsselung aktivieren",
    "roomSettings.typeToConfirm":
        "Zum Bestätigen {ENABLE_ENCRYPTION_CONFIRM_PHRASE} eingeben",
    "roomSettings.enabling": "Wird aktiviert…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Erforderliche Berechtigungsstufe für jede Aktion (0–100).",
    "roomSettings.nameAnyThread": "Beliebige Threads benennen",
    "roomSettings.joinCallsVoiceVideo": "Anrufen beitreten (Sprache/Video)",
    "roomSettings.perm.groupMessages": "Nachrichten",
    "roomSettings.perm.groupCalls": "Anrufe und Standort",
    "roomSettings.perm.groupRoom": "Raumeinstellungen",
    "roomSettings.perm.groupModeration": "Mitglieder und Moderation",
    "roomSettings.perm.groupDefaults": "Standardwerte für alles Übrige",
    "roomSettings.perm.groupCustom": "Eigene Ereignistypen",
    "roomSettings.perm.sendMessages": "Nachrichten senden",
    "roomSettings.perm.sendStickers": "Sticker senden",
    "roomSettings.perm.react": "Reaktionen hinzufügen",
    "roomSettings.perm.redactOwn": "Eigene Nachrichten und Reaktionen löschen",
    "roomSettings.perm.createPolls": "Umfragen erstellen",
    "roomSettings.perm.votePolls": "An Umfragen teilnehmen",
    "roomSettings.perm.endPolls": "Umfragen beenden",
    "roomSettings.perm.nameThreads": "Eigene Threads benennen",
    "roomSettings.perm.offerFiles": "Direkte Dateiübertragungen anbieten",
    "roomSettings.perm.ringCalls":
        "Mitglieder beim Start eines Anrufs klingeln lassen",
    "roomSettings.perm.disconnectFromCall": "Andere aus Anrufen trennen",
    "roomSettings.perm.liveLocation": "Live-Standort teilen",
    "roomSettings.perm.roomName": "Namen ändern",
    "roomSettings.perm.roomTopic": "Thema ändern",
    "roomSettings.perm.roomAvatar": "Avatar ändern",
    "roomSettings.perm.roomAddresses": "Adressen ändern",
    "roomSettings.perm.joinRules": "Ändern, wer beitreten kann",
    "roomSettings.perm.historyVisibility": "Sichtbarkeit des Verlaufs ändern",
    "roomSettings.perm.guestAccess": "Gastzugang ändern",
    "roomSettings.perm.encryption": "Verschlüsselung aktivieren",
    "roomSettings.perm.powerLevels": "Berechtigungen und Rollen ändern",
    "roomSettings.perm.serverAcl": "Serverzugriffsliste ändern",
    "roomSettings.perm.pins": "Nachrichten anheften",
    "roomSettings.perm.spaceChildren": "Räume in diesem Space verwalten",
    "roomSettings.perm.roleTags": "Rollen-Tags bearbeiten",
    "roomSettings.perm.widgets": "Widgets verwalten",
    "roomSettings.perm.emotes": "Emotes und Sticker verwalten",
    "roomSettings.perm.soundboard": "Soundboard verwalten",
    "roomSettings.perm.upgrade": "Raum aktualisieren",
    "roomSettings.perm.invite": "Mitglieder einladen",
    "roomSettings.perm.kick": "Mitglieder entfernen",
    "roomSettings.perm.ban": "Mitglieder sperren",
    "roomSettings.perm.redactOthers": "Nachrichten anderer löschen",
    "roomSettings.perm.usersDefault": "Standardstufe für Mitglieder",
    "roomSettings.perm.eventsDefault": "Andere Ereignisse",
    "roomSettings.perm.eventsDefaultHint":
        "Jeder Nicht-Zustandsereignistyp ohne eigene Stufe oben.",
    "roomSettings.perm.stateDefault": "Andere Änderungen an Einstellungen",
    "roomSettings.perm.stateDefaultHint":
        "Jeder Zustandsereignistyp ohne eigene Stufe oben.",
    "roomSettings.perm.inherited": "Standard",
    "roomSettings.perm.mixed": "gemischt",
    "roomSettings.perm.mixedValue": "Gemischt",
    "roomSettings.perm.customLevel": "Eigene Stufe",
    "roomSettings.perm.mixedHint":
        "Diese Ereignistypen haben unterschiedliche Stufen. Eine Änderung hier setzt sie alle.",
    "roomSettings.perm.useDefault": "Standard verwenden",
    "roomSettings.perm.encryptedLocked":
        "Hier verschlüsselt, daher folgt dies Nachrichten senden.",
    "roomSettings.perm.encryptedNote":
        "Dieser Raum ist verschlüsselt. Der Server sieht die meisten Nachrichten nur als verschlüsselte Ereignisse, daher folgen Sticker, Umfragen, Thread-Namen und Dateiangebote der Stufe für Nachrichten senden. Reaktionen und Löschungen sind nicht verschlüsselt und behalten ihre eigenen Stufen.",
    "roomSettings.perm.customHint":
        "Lege eine Stufe für beliebige andere Ereignistypen fest, zum Beispiel für einen, den ein Bot oder ein anderer Client sendet.",
    "roomSettings.perm.customTypePlaceholder":
        "Ereignistyp, z. B. com.example.event",
    "roomSettings.perm.addCustom": "Hinzufügen",
    "roomSettings.perm.removeCustom": "Entfernen",
    "roomSettings.perm.customTypeEmpty": "Gib einen Ereignistyp ein",
    "roomSettings.perm.customTypeInvalid":
        "Ereignistypen dürfen keine Leerzeichen enthalten",
    "roomSettings.perm.customTypeTooLong": "Dieser Ereignistyp ist zu lang",
    "roomSettings.perm.customTypeExists":
        "Für diesen Ereignistyp ist bereits eine Stufe festgelegt",
    "roomSettings.invite": "Einladen",
    "roomSettings.searchMembers": "Mitglieder suchen…",
    "roomSettings.banned": "Gebannt ({length})",
    "roomSettings.pendingJoinRequests":
        "Ausstehende Beitrittsanfragen ({length})",
    "roomSettings.deny": "Ablehnen",
    "roomSettings.approve": "Genehmigen",
    "roomSettings.unban": "Bann aufheben",
    "roomSettings.noBannedMembers": "Keine gebannten Mitglieder",
    "roomSettings.you": " (du)",
    "roomSettings.setRole": "Rolle festlegen…",
    "roomSettings.admin100": "Administrator (100)",
    "roomSettings.moderator50": "Moderator (50)",
    "roomSettings.member0": "Mitglied (0)",
    "roomSettings.roleTags": "Rollen-Tags",
    "roomSettings.roleTagsHint":
        "Name, Farbe und Symbol für jede Berechtigungsstufe (MSC3949). Stufen ohne Tag nutzen das nächsttiefere.",
    "roomSettings.roleTagLevel": "Berechtigungsstufe",
    "roomSettings.roleTagName": "Name",
    "roomSettings.roleTagColor": "Farbe",
    "roomSettings.roleTagIcon": "Symbol (Emoji)",
    "roomSettings.roleTagPickEmoji": "Emoji auswählen",
    "roomSettings.roleTagUploadIcon": "Bild hochladen",
    "roomSettings.roleTagRemoveIcon": "Symbol entfernen",
    "roomSettings.addRoleTag": "Tag hinzufügen",
    "roomSettings.removeRoleTag": "Tag entfernen",
    "roomSettings.saveRoleTags": "Tags speichern",
    "roomSettings.roleTagsSaved": "Rollen-Tags gespeichert",
    "roomSettings.roleTagsSaveFailed":
        "Rollen-Tags konnten nicht gespeichert werden: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Zwei Tags verwenden die Berechtigungsstufe {level}",
    "roomSettings.roleTagNameRequired": "Jeder Tag braucht einen Namen",
    "roomSettings.roleTagLevelInvalid":
        "Die Berechtigungsstufe muss eine ganze Zahl sein",
    "roomSettings.roleTagClearColor": "Farbe entfernen",
    "roomSettings.customLevel": "Benutzerdefiniert ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "Dieser Raum hat noch keine Tags; es werden die Standardtags angezeigt.",
    "roomSettings.muted1": "Stummgeschaltet (-1)",
    "roomSettings.kick": "Entfernen",
    "roomSettings.ban": "Bannen",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Nachrichten dieses Benutzers überall ausblenden (in deinem Konto gespeichert)",
    "roomSettings.setThe": "Setze das Feld",
    "roomSettings.fieldOnEachChildRoomTo":
        "in jedem untergeordneten Raum, um die Sortierung zu steuern (lexikografisch). Leer lassen, um nach Erstellungszeit zu sortieren.",
    "roomSettings.suggested": "Empfohlen",
    "roomSettings.removeSuggestedHint": "Empfehlung entfernen",
    "roomSettings.markAsSuggested": "Als empfohlen markieren",
    "roomSettings.unsuggest": "Nicht mehr empfehlen",
    "roomSettings.suggest": "Empfehlen",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "Aus Space entfernen",
    "roomSettings.noChildRooms": "Keine untergeordneten Räume",
    "roomSettings.useYourGlobalNotificationSettings":
        "Deine globalen Benachrichtigungseinstellungen verwenden.",
    "notificationLevel.all": "Alle",
    "notificationLevel.mentions": "Erwähnungen",
    "notificationLevel.mute": "Stumm",
    "roomSettings.allMessages": "Alle Nachrichten",
    "roomSettings.notifyForEveryMessage":
        "Bei jeder Nachricht benachrichtigen.",
    "roomSettings.mentionsOnly": "Nur Erwähnungen",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Nur bei @Erwähnungen und Schlüsselwörtern benachrichtigen.",
    "roomSettings.neverNotify": "Nie benachrichtigen.",
    "roomSettings.failedToUpdateNotifications":
        "Benachrichtigungen konnten nicht aktualisiert werden.",
    "roomSettings.failedToEnableEncryption":
        "Verschlüsselung konnte nicht aktiviert werden",
    "roomSettings.failedToSave": "Speichern fehlgeschlagen",
    "roomSettings.uploadFailed": "Hochladen fehlgeschlagen",
    "roomSettings.failedToUpgradeRoom": "Raum konnte nicht aktualisiert werden",
    "roomSettings.failedToSaveServerAcl":
        "Server-ACL konnte nicht gespeichert werden",
    "roomSettings.couldNotChangeVisibility":
        "Sichtbarkeit konnte nicht geändert werden",
    "roomSettings.couldNotLoadThisRoomS":
        "Adressen dieses Raums konnten nicht geladen werden",
    "roomSettings.couldNotAddThatAddress":
        "Diese Adresse konnte nicht hinzugefügt werden",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Diese Adresse ist als eine der Raumadressen veröffentlicht und du hast keine Berechtigung, die Veröffentlichung zurückzunehmen, daher kann sie nicht entfernt werden. Frage einen Raum-Administrator.",
    "roomSettings.couldNotRemoveThatAddress":
        "Diese Adresse konnte nicht entfernt werden",
    "roomSettings.couldNotSetTheMainAddress":
        "Hauptadresse konnte nicht festgelegt werden",
    "roomSettings.failed": "Fehlgeschlagen",
    "roomSettings.muted": "Stummgeschaltet",
    "roomSettings.admin": "Administrator",
    "roomSettings.moderator": "Moderator",
    "roomSettings.member": "Mitglied",
    "roomSettings.creatorLabel": "Ersteller",
    "roomSettings.failedToUpdateSuggestion":
        "Empfehlung konnte nicht aktualisiert werden",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Diesen Raum im Serververzeichnis auflisten",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Diesen Space im Serververzeichnis auflisten",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Listet den Raum mit seiner ID. Um über den Namen gefunden zu werden, braucht es außerdem eine veröffentlichte Adresse - füge unten eine hinzu.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Listet den Space mit seiner ID. Um über den Namen gefunden zu werden, braucht es außerdem eine veröffentlichte Adresse - füge unten eine hinzu.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Über eine veröffentlichte Adresse können andere diesen Raum per Name statt per ID finden und ihm beitreten.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Über eine veröffentlichte Adresse können andere diesen Space per Name statt per ID finden und ihm beitreten.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Lege fest, wie dieser Raum dich benachrichtigt.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Lege fest, wie dieser Space dich benachrichtigt.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Wähle aus, was du teilen möchtest",
    "screenSharePicker.noPreview": "Keine Vorschau",
    "screenSharePicker.screens": "Bildschirme",
    "screenSharePicker.windows": "Fenster",
    "screenSharePicker.quality": "Qualität: {quality}",
    "screenSharePicker.audio": "Audio",
    "screenSharePicker.audioAuto":
        "Die App des Fensters, bei einem Bildschirm alles",
    "screenSharePicker.audioSystemExceptZam": "Alles außer Zam",
    "screenSharePicker.audioSystem": "Gesamter Systemton",
    "screenSharePicker.audioApps": "Anwendungen",
    "screenSharePicker.audioNone": "Kein Ton",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Auflösung",
    "screenShareQualityChips.frameRate": "Bildrate",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "Videocodec",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware":
        "Wird von deiner Grafikkarte kodiert",
    "screenShareQualityChips.codecSoftware":
        "Wird von deinem Prozessor kodiert",
    "screenShareQualityChips.codecHint":
        "Für Kamera und Bildschirmfreigabe. Es stehen nur Codecs zur Wahl, die alle im Anruf abspielen können.",
    "screenShareQualityChips.codecBackupHint":
        "Jemand im Anruf kann {codec} nicht abspielen und bekommt eine H.264-Kopie, die mehr Upload braucht.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Jemand in diesem verschlüsselten Anruf kann {picked} nicht abspielen, daher sendest du {current}, bis die Person den Anruf verlässt.",
    "screenShareQualityChips.bitrate": "Bitrate",
    "screenShareQualityChips.kbps": "{n} kbit/s",
    "screenShareQualityChips.mbps": "{n} Mbit/s",
    "screenShareQualityChips.nativeCapture": "Windows-Aufnahmehilfe",
    "screenShareQualityChips.nativeCaptureHint":
        "Nimmt die Übertragung in einem eigenen Prozess auf und kodiert sie, damit ein forderndes Spiel sie nicht ruckeln lässt. Gilt ab der nächsten Übertragung.",
    "screenShareQualityChips.obsCapture": "OBS-Spielaufnahme",
    "screenShareQualityChips.obsCaptureBusy":
        "OBS-Spielaufnahmedateien werden heruntergeladen...",
    "screenShareQualityChips.obsCaptureSource":
        "Verwendet die Spielaufnahmedateien von OBS Studio 33.0.3 (GPL-2.0-or-later), heruntergeladen aus OBS' GitHub-Release.",
    "screenShareQualityChips.obsCaptureLicense": "Lizenz",
    "screenShareQualityChips.obsCaptureSourceCode": "Quellcode",
    "screenShareQualityChips.obsCaptureSourceArchive": "Quellcode-Archiv",
    "screenShareQualityChips.borderlessCapture": "Randlose Fensteraufnahme",
    "screenShareQualityChips.borderlessCaptureHint":
        "Blendet den gelben Rahmen um geteilte Fenster unter Windows 10 aus. Benötigt mehr Prozessorleistung und verursacht eine kleine Verzögerung.",
    "screenShareQualityChips.obsCaptureHelp":
        "Verwendet die Spielaufnahmedateien von OBS Studio. Anti-Cheat sollte dies wie die Spielaufnahme von OBS behandeln, Zam kann aber nicht garantieren, dass sie nicht blockiert oder markiert wird. Nutzung auf eigene Gefahr.",
    "screenShareQualityChips.obsCaptureFailed":
        "OBS-Spielaufnahme konnte nicht eingerichtet werden. Prüfe deine Verbindung und versuche es erneut.",
    "screenShareQualityChips.shareSystemAudio": "Systemaudio teilen",
    "screenShareQualityChips.appliesToNextShare":
        "Gilt für die nächste Freigabe",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Systemaudio teilen (gilt für die nächste Freigabe)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality":
        "Qualität der Bildschirmfreigabe",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Zeigt den zuletzt geladenen Stand - er ist möglicherweise veraltet.",
    "securitySettings.securityEncryption": "Sicherheit und Verschlüsselung",
    "securitySettings.setUpRecoverySoYourCross":
        "Richte die Wiederherstellung ein, damit deine Cross-Signing-Identität und dein verschlüsselter Nachrichtenverlauf ein Abmelden auf allen Geräten überstehen.",
    "securitySettings.verification": "Verifizierung",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Verschlüsselungsstatus in dieser Sitzung unbekannt.",
    "securitySettings.endToEndEncryption": "Ende-zu-Ende-Verschlüsselung",
    "securitySettings.crossSigning": "Cross-Signing",
    "securitySettings.recoverySecureBackup":
        "Wiederherstellung (sicheres Backup)",
    "securitySettings.keysInSecretStorage": "Schlüssel im sicheren Speicher",
    "securitySettings.passphraseUnlock": "Entsperren mit Passphrase",
    "securitySettings.thisSession": "Diese Sitzung",
    "securitySettings.backupKeyOnThisSession":
        "Backup-Schlüssel in dieser Sitzung",
    "securitySettings.statusUnknown": "Unbekannt",
    "securitySettings.statusReady": "Bereit",
    "securitySettings.statusSetUp": "Eingerichtet",
    "securitySettings.statusStored": "Gespeichert",
    "securitySettings.statusNotStored": "Nicht gespeichert",
    "securitySettings.statusAvailable": "Verfügbar",
    "securitySettings.statusKeyOnly": "Nur Schlüssel",
    "securitySettings.statusMatches": "Stimmt überein",
    "securitySettings.statusNotLoaded": "Nicht geladen",
    "securitySettings.recoveryKeyId": "ID des Wiederherstellungsschlüssels:",
    "securitySettings.setUpRecovery": "Wiederherstellung einrichten",
    "securitySettings.approveOnAccountPageHint":
        "Dein Server bittet dich eventuell, dies auf seiner Kontoseite zu bestätigen.",
    "securitySettings.approveOnAccountPage": "Auf deiner Kontoseite bestätigen",
    "securitySettings.approveOnAccountPageBody":
        "Dein Server muss diese Änderung erlauben. Öffne deine Kontoseite, bestätige das Zurücksetzen deiner kryptografischen Identität und fahre dann hier fort.",
    "securitySettings.approveOnAccountPageRetry":
        "Der Server hat die Bestätigung noch nicht erhalten. Bestätige sie auf deiner Kontoseite und fahre dann fort.",
    "securitySettings.openAccountPage": "Kontoseite öffnen",
    "securitySettings.iVeApprovedIt": "Ich habe bestätigt",
    "securitySettings.weLlCreateA": "Wir erstellen einen",
    "securitySettings.recoveryKey": "Wiederherstellungsschlüssel",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- einen einmaligen Code, der deinen verschlüsselten Verlauf entsperrt und neue Sitzungen verifiziert. Bewahre ihn sicher auf, etwa in einem Passwortmanager; er wird nur einmal angezeigt und wir können ihn nicht für dich wiederherstellen.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Bestätige dein Kontopasswort, um deine Verschlüsselungsschlüssel zu erstellen.",
    "securitySettings.accountPassword": "Kontopasswort",
    "securitySettings.alsoLetMeUnlockWithA":
        "Auch mit einer selbst gewählten Passphrase entsperren (optional - dein Wiederherstellungsschlüssel funktioniert weiterhin und wird trotzdem angezeigt).",
    "securitySettings.recoveryPassphrase": "Wiederherstellungs-Passphrase",
    "securitySettings.atLeastCharactersWeCanT":
        "Mindestens {MIN_PASSPHRASE_LENGTH} Zeichen. Wir können sie nicht für dich zurücksetzen.",
    "securitySettings.settingUp": "Wird eingerichtet…",
    "securitySettings.continue": "Weiter",
    "securitySettings.saveYourRecoveryKey":
        "Speichere deinen Wiederherstellungsschlüssel",
    "securitySettings.thisIsShown": "Er wird",
    "securitySettings.onlyOnce": "nur einmal",
    "securitySettings.storeItNowWithoutItYou":
        " angezeigt. Speichere ihn jetzt - ohne ihn kannst du deinen verschlüsselten Verlauf nicht wiederherstellen, wenn du den Zugriff auf deine Sitzungen verlierst.",
    "securitySettings.copied": "Kopiert",
    "securitySettings.copyKey": "Schlüssel kopieren",
    "securitySettings.youCanAlsoUnlockWithThe":
        "Du kannst auch mit der gewählten Passphrase entsperren. Behalte den Schlüssel trotzdem - er ist der einzige Weg hinein, falls du die Passphrase vergisst.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "Ich habe meinen Wiederherstellungsschlüssel sicher aufbewahrt.",
    "securitySettings.done": "Fertig",
    "securitySettings.keysNotOnServer":
        "Deine Cross-Signing-Schlüssel sind nie auf dem Server angekommen",
    "securitySettings.keysNotOnServerHint":
        "Diese Sitzung hat sie beim Einrichten der Wiederherstellung erstellt, aber das Hochladen wurde nicht abgeschlossen, daher können sich deine Sitzungen nicht gegenseitig verifizieren. Lade sie jetzt hoch, um das zu beheben.",
    "securitySettings.uploadKeys": "Schlüssel hochladen",
    "securitySettings.couldNotUploadKeys":
        "Deine Schlüssel konnten nicht hochgeladen werden",
    "securitySettings.recoveryIsSetUp": "Wiederherstellung ist eingerichtet",
    "securitySettings.yourCrossSigningKeysAndA":
        "Deine Cross-Signing-Schlüssel und ein Schlüssel-Backup sind sicher auf dem Server gespeichert, geschützt durch deinen Wiederherstellungsschlüssel.",
    "securitySettings.recoveryIsNotSetUp":
        "Wiederherstellung ist nicht eingerichtet",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "Dieses Konto hat keinen Wiederherstellungsschlüssel und kein Schlüssel-Backup, bis du den Schritt unten abschließt.",
    "securitySettings.turnOn": "Einschalten",
    "securitySettings.resetRecovery": "Wiederherstellung zurücksetzen",
    "securitySettings.lostYourRecoveryKey":
        "Wiederherstellungsschlüssel verloren?",
    "securitySettings.resettingCreatesA": "Das Zurücksetzen erstellt einen",
    "securitySettings.new": "neuen",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "Wiederherstellungsschlüssel und ersetzt dein aktuelles Backup. Dein alter Schlüssel funktioniert dann nicht mehr und andere Sitzungen müssen eventuell neu verifiziert werden. Tu das nur, wenn du deinen aktuellen Schlüssel verloren hast.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Dein alter Wiederherstellungsschlüssel und dein Backup wurden zurückgesetzt, aber die neue Wiederherstellung wurde nicht erstellt. Schließe die Einrichtung jetzt ab - bis dahin können deine Nachrichten auf einer neuen Sitzung nicht wiederhergestellt werden.",
    "securitySettings.working": "In Arbeit…",
    "securitySettings.finishSettingUpRecovery":
        "Einrichtung der Wiederherstellung abschließen",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Bestätige dein Kontopasswort, um die Wiederherstellung zurückzusetzen.",
    "securitySettings.resetting": "Wird zurückgesetzt…",
    "securitySettings.resetCreateNewKey":
        "Zurücksetzen und neuen Schlüssel erstellen",
    "securitySettings.messageHistoryBackup": "Backup des Nachrichtenverlaufs",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Diese Sitzung verifizieren und Verlauf wiederherstellen",
    "securitySettings.recoveryKey2": "Wiederherstellungsschlüssel",
    "securitySettings.passphrase": "Passphrase",
    "securitySettings.enterYour": "Gib Folgendes ein:",
    "securitySettings.recoveryPassphrase2": "Wiederherstellungs-Passphrase",
    "securitySettings.toVerifyThisSessionAndRestore":
        "- damit wird diese Sitzung verifiziert und dein verschlüsselter Nachrichtenverlauf wiederhergestellt.",
    "securitySettings.offlineMessages": "Offline-Nachrichten",
    "securitySettings.offlineMessagesOn": "An",
    "securitySettings.offlineMessagesOff": "Aus",
    "securitySettings.offlineMessagesHelp":
        "Hält eine Stellvertreter-Sitzung auf deinem Server bereit, damit eine neue Anmeldung Nachrichten lesen kann, die gesendet wurden, während alle deine Sitzungen offline waren.",
    "securitySettings.turnOnOfflineMessages": "Offline-Nachrichten einschalten",
    "securitySettings.enterYourToTurnOnOffline": "Gib Folgendes ein:",
    "securitySettings.toTurnOnOfflineMessages":
        "- damit werden Offline-Nachrichten eingeschaltet.",
    "securitySettings.offlineMessagesTurnedOn":
        "Offline-Nachrichten sind eingeschaltet.",
    "securitySettings.offlineMessagesFailed":
        "Offline-Nachrichten konnten nicht eingeschaltet werden. Versuche es später erneut.",
    "securitySettings.thisSessionIsNowVerified":
        "Diese Sitzung ist jetzt verifiziert",
    "securitySettings.encryptedHistoryRestored":
        "Verschlüsselter Verlauf wiederhergestellt",
    "securitySettings.couldNotSetUpRecovery":
        "Wiederherstellung konnte nicht eingerichtet werden",
    "securitySettings.couldNotResetRecovery":
        "Wiederherstellung konnte nicht zurückgesetzt werden",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Einrichtung der Wiederherstellung konnte nicht abgeschlossen werden",
    "securitySettings.couldNotVerifyThisSession":
        "Diese Sitzung konnte nicht verifiziert werden",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Server wird untersucht…",
    "serverSettings.what": "Was",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "ankündigt. Mit „Unbekannt“ markierte Einträge kündigt der Server nicht an; sie werden erst bei Verwendung erkannt.",
    "serverSettings.accountMessaging": "Konto und Nachrichten",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Sprach-/Videoanrufe (MatrixRTC)",
    "serverSettings.server": "Server",
    "serverSettings.latestSpecVersion": "Neueste Spezifikationsversion",
    "serverSettings.defaultRoomVersion": "Standard-Raumversion",
    "serverSettings.advertisedFeatures": "Angekündigte Funktionen ({length})",
    "serverSettings.supported": "Unterstützt",
    "serverSettings.notSupported": "Nicht unterstützt",
    "serverSettings.unknown": "Unbekannt",
    "serverSettings.changePassword": "Passwort ändern",
    "serverSettings.changeDisplayName": "Anzeigenamen ändern",
    "serverSettings.changeAvatar": "Avatar ändern",
    "serverSettings.manageEmailsPhoneNumbers":
        "E-Mails / Telefonnummern verwalten",
    "serverSettings.threads": "Threads",
    "serverSettings.privateReadReceipts": "Private Lesebestätigungen",
    "serverSettings.sfuDiscoveryRtcFoci": "SFU-Erkennung (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Verzögerte Ereignisse (Anruf-Bereinigung)",
    "serverSettings.failedToReadServerCapabilities":
        "Serverfähigkeiten konnten nicht gelesen werden",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Sitzungsname",
    "sessionSettings.current": "Aktuell",
    "sessionSettings.rename": "Umbenennen",
    "sessionSettings.signOut": "Abmelden?",
    "sessionSettings.signOut2": "Abmelden",
    "sessionSettings.manageAtProvider": "Verwalten",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Bestätige dein Kontopasswort, um diese Sitzung abzumelden.",
    "sessionSettings.accountPassword": "Kontopasswort",
    "sessionSettings.signingOut": "Wird abgemeldet…",
    "sessionSettings.encryption": "Verschlüsselung",
    "sessionSettings.lastSeen": "Zuletzt gesehen: {time}",
    "sessionSettings.active": "Aktiv",
    "sessionSettings.unavailable": "Nicht verfügbar",
    "sessionSettings.thisDeviceSKey": "Schlüssel dieses Geräts",
    "sessionSettings.loadingDeviceKey": "Geräteschlüssel wird geladen…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "Die Ende-zu-Ende-Verschlüsselung konnte in dieser Sitzung nicht starten. Verschlüsselte Räume zeigen Platzhalter.",
    "sessionSettings.encryptNewDirectMessages":
        "Neue Direktnachrichten verschlüsseln",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Ausschalten, wenn die App der anderen Person nicht entschlüsseln kann",
    "identityChange.own":
        "Deine Cross-Signing-Schlüssel haben sich geändert. Verifiziere diese Sitzung erneut oder setze zurück und signiere deine Geräte neu, bevor du verschlüsselten Nachrichten vertraust.",
    "identityChange.other":
        "Die Cross-Signing-Identität von {user} hat sich geändert. Verschlüsselte Nachrichten an diese Person werden zurückgehalten, bis du die neue Identität akzeptierst.",
    "identityChange.accept": "Neue Identität akzeptieren",
    "identityChange.withdraw": "Verifizierung zurückziehen",
    "identityChange.dismiss": "Identitätswarnung schließen",
    "sessionSettings.excludeInsecureDevices":
        "Nicht cross-signierte Geräte ausschließen",
    "sessionSettings.excludeInsecureDevicesHelp":
        "Du kannst ihre Nachrichten nicht lesen und sie deine nicht",
    "sessionSettings.onlySendToVerifiedDevices":
        "Nur an verifizierte Geräte senden",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Nicht verifizierte Geräte, auch deine, erhalten nichts",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Geräte, die derzeit bei diesem Konto angemeldet sind.",
    "sessionSettings.refreshing": "Wird aktualisiert…",
    "sessionSettings.refresh": "Aktualisieren",
    "qrLogin.failed": "QR-Anmeldung fehlgeschlagen. Bitte versuche es erneut.",
    "qrLogin.cancelled": "Die QR-Anmeldung wurde abgebrochen.",
    "qrLogin.cancelledOther": "Das andere Gerät hat die Anmeldung abgebrochen.",
    "qrLogin.insecure":
        "Der Verbindung zum anderen Gerät konnte nicht vertraut werden, daher wurde die Anmeldung gestoppt.",
    "qrLogin.wrongServer":
        "Das andere Gerät ist auf {server} angemeldet, nicht auf dem Server, den du hier gewählt hast.",
    "qrLogin.codeMismatch":
        "Die Zahl stimmte nicht überein, daher wurde die Anmeldung gestoppt. Fahre nur fort, wenn die auf dem anderen Gerät angezeigte Zahl die ist, die du eingegeben hast.",
    "qrLogin.untrustedApproval":
        "Das neue Gerät hat dich gebeten, auf einer Adresse zu bestätigen, die nicht zum Anmeldeanbieter deines Kontos gehört, daher wurde es abgelehnt.",
    "qrLogin.enterNumber":
        "Gib die Zahl ein, die auf deinem anderen Gerät angezeigt wird. So wird geprüft, dass nur diese beiden Geräte verbunden sind.",
    "qrLogin.numberLabel": "Zahl",
    "qrLogin.confirm": "Weiter",
    "qrLogin.waitingApproval":
        "Bestätige die Anmeldung auf deinem anderen Gerät, um abzuschließen.",
    "qrLogin.approvalCode":
        "Wenn dein anderes Gerät nach einem Code fragt, gib diesen ein:",
    "qrLogin.waitingSecrets":
        "Bestätigt. Kehre zum anderen Gerät zurück, damit es deine Verschlüsselungsschlüssel teilen kann.",
    "qrLogin.notVerified":
        "Du bist angemeldet, aber diese Sitzung konnte deine Verschlüsselungsschlüssel nicht empfangen. Verifiziere sie in den Einstellungen, um ältere verschlüsselte Nachrichten zu lesen.",
    "qrLogin.linkConnecting": "Verbindung zum neuen Gerät wird hergestellt...",
    "qrLogin.linkShowNumber": "Gib diese Zahl auf dem neuen Gerät ein",
    "qrLogin.linkDoneVerified":
        "Das neue Gerät ist angemeldet und verifiziert.",
    "qrLogin.denied": "Die Anmeldung wurde auf dem anderen Gerät abgelehnt.",
    "qrLogin.expired": "Der QR-Code ist abgelaufen. Bitte versuche es erneut.",
    "qrLogin.notALoginCode":
        "Das ist kein Anmeldecode von einem neuen Gerät dieses Kontos. Öffne „Mit QR-Code anmelden“ auf dem Gerät, das du anmelden möchtest.",
    "qrLogin.notSupportedHere":
        "Der Anmeldeanbieter dieses Kontos unterstützt keine Anmeldung per QR-Code.",
    "qrLogin.signInButton": "Mit QR-Code anmelden",
    "qrLogin.signInTitle": "Mit QR-Code anmelden",
    "qrLogin.signInSteps":
        "Öffne auf einem Gerät, das bereits bei Zam angemeldet ist, Einstellungen, dann Konto, dann „QR-Code scannen, um ein neues Gerät anzumelden“, und scanne diesen Code.",
    "qrLogin.codeAlt": "QR-Code zum Scannen von einem angemeldeten Gerät",
    "qrLogin.preparing": "Code wird vorbereitet...",
    "qrLogin.matchCode":
        "Die Bestätigungsseite zeigt diesen Code. Bestätige nur, wenn er übereinstimmt.",
    "qrLogin.signingIn": "Anmeldung läuft...",
    "qrLogin.cancel": "Abbrechen",
    "qrLogin.linkButton": "QR-Code scannen, um ein neues Gerät anzumelden",
    "qrLogin.linkTitle": "Neues Gerät verknüpfen",
    "qrLogin.linkIntro":
        "Wähle auf dem neuen Gerät „Mit QR-Code anmelden“ und scanne dann den angezeigten Code. Du bestätigst die Anmeldung auf der Anmeldeseite deines Kontos, danach werden die beiden Geräte gegenseitig verifiziert.",
    "qrLogin.linkWarning":
        "Fahre nur für ein Gerät fort, das du gerade in der Hand hast.",
    "qrLogin.linkApprove":
        "Bestätige die Anmeldung auf {host}. Prüfe, dass der Code dort mit dem auf dem neuen Gerät übereinstimmt, und bestätige nur, wenn das Gerät dir gehört.",
    "qrLogin.linkApproveButton": "Auf {host} bestätigen",
    "qrLogin.linkWaiting": "Warte darauf, dass sich das neue Gerät anmeldet...",
    "qrLogin.linkDone":
        "Das neue Gerät ist angemeldet. Schließe die Verifizierung in dem Fenster ab, das sich gerade auf beiden Geräten geöffnet hat.",
    "qrLogin.linkDoneUnverified":
        "Das neue Gerät ist angemeldet. Die Verifizierung konnte nicht automatisch gestartet werden; verifiziere es unter Einstellungen, dann Sitzungen.",
    "qrLogin.notADeviceCode":
        "Das ist kein gültiger Code. Gib den Code ein, der auf dem neuen Gerät angezeigt wird.",
    "qrLogin.loginSectionTitle": "Anmeldung",
    "qrLogin.loginSectionIntro":
        "Melde ein anderes Gerät von diesem aus an, ohne Benutzernamen und Passwort einzugeben.",
    "qrLogin.codeButton": "Code vom neuen Gerät eingeben",
    "qrLogin.codeTitle": "Mit einem Code anmelden",
    "qrLogin.codeIntro":
        "Wähle auf dem neuen Gerät „Mit QR-Code anmelden“. Unter dem QR-Code wird ein kurzer Code angezeigt; gib diesen Code hier ein.",
    "qrLogin.codeLabel": "Auf dem neuen Gerät angezeigter Code",
    "qrLogin.codeContinue": "Weiter",
    "qrLogin.orEnterCode":
        "Keine Kamera? Öffne auf einem angemeldeten Gerät Einstellungen, dann Konto, dann Anmeldung, wähle „Code vom neuen Gerät eingeben“ und gib den Code unten ein.",
    "qrLogin.notAShownCode":
        "Das ist kein Code von einem angemeldeten Gerät. Öffne auf dem angemeldeten Gerät Einstellungen, dann Konto, dann Anmeldung, und wähle „QR-Code zum Scannen für das neue Gerät anzeigen“.",
    "qrLogin.showButton": "QR-Code zum Scannen für das neue Gerät anzeigen",
    "qrLogin.showTitle": "Code für das neue Gerät anzeigen",
    "qrLogin.showIntro":
        "Wähle auf dem neuen Gerät „Mit QR-Code anmelden“, dann „Code von einem angemeldeten Gerät scannen“, und scanne diesen Code.",
    "qrLogin.showCodeAlt": "QR-Code zum Scannen vom neuen Gerät",
    "qrLogin.showEnterNumber": "Gib die Zahl ein, die das neue Gerät anzeigt",
    "qrLogin.showRetry": "Neuen Code anzeigen",
    "qrLogin.scanInstead":
        "Stattdessen einen Code von einem angemeldeten Gerät scannen",
    "qrLogin.scanTitle": "Code von einem angemeldeten Gerät scannen",
    "qrLogin.scanIntro":
        "Öffne auf einem angemeldeten Gerät Einstellungen, dann Konto, dann Anmeldung, wähle „QR-Code zum Scannen für das neue Gerät anzeigen“ und scanne ihn hier.",
    "qrLogin.scanShowNumber":
        "Gib diese Zahl auf dem angemeldeten Gerät ein und bestätige dort dann die Anmeldung.",
    "qrLogin.showInstead": "Stattdessen meinen eigenen Code anzeigen",
    "qrLogin.chooseIntro":
        "Mehrere neue Sitzungen haben sich im selben Moment angemeldet. Wähle die aus, die du gerade einrichtest.",
    "qrLogin.linkClose": "Schließen",
    "qrLogin.tokenNoRoom":
        "Tritt zuerst mindestens einem Raum bei. Das Anmelde-Relais braucht einen.",
    "qrLogin.tokenNoRelay":
        "Dein Server hat keinen Anrufserver, über den die Anmeldung weitergeleitet werden kann.",
    "qrLogin.tokenNotOffered":
        "Dein Server stellt für dieses Konto keinen Anmeldecode aus.",
    "qrLogin.tokenPasswordWrong":
        "Das Passwort war falsch. Versuche es erneut.",
    "qrLogin.tokenScanShowNumber":
        "Gib diese Zahl auf dem angemeldeten Gerät ein. Dort wirst du dann nach deinem Passwort gefragt.",
    "qrLogin.tokenSectionIntro":
        "Zeige hier einen Code, den ein neues Gerät scannen kann. Gib dann die Zahl ein, die dieses Gerät anzeigt, und bestätige mit deinem Passwort.",
    "qrLogin.copyCode": "Code kopieren",
    "qrLogin.copied": "Kopiert",
    "qrLogin.passwordIntro":
        "Gib dein Passwort ein, damit sich das neue Gerät anmelden kann.",
    "qrLogin.passwordLabel": "Passwort",
    "qrLogin.pasteToggle": "Scannen nicht möglich? Code einfügen",
    "qrLogin.pasteLabel": "Code von deinem anderen Gerät",
    "qrLogin.showTextHint":
        "Oder kopiere diesen Code und füge ihn auf dem neuen Gerät ein.",
    "sessionSettings.loadingSessions": "Sitzungen werden geladen…",
    "sessionSettings.otherSessions": "Andere Sitzungen {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "Keine anderen Sitzungen - du bist nur hier angemeldet.",
    "sessionSettings.failedToLoadSessions":
        "Sitzungen konnten nicht geladen werden",
    "sessionSettings.failedToRenameSession":
        "Sitzung konnte nicht umbenannt werden",
    "sessionSettings.failedToSignOutSession":
        "Sitzung konnte nicht abgemeldet werden",
    "sessionSettings.couldNotStartVerification":
        "Verifizierung konnte nicht gestartet werden",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Standort teilen",
    "shareLocationDialog.sendOnce": "Einmal senden",
    "shareLocationDialog.shareLive": "Live teilen",
    "shareLocationDialog.locating": "Standort wird ermittelt…",
    "shareLocationDialog.useMyCurrentLocation":
        "Meinen aktuellen Standort verwenden",
    "shareLocationDialog.descriptionOptional": "Beschreibung (optional)",
    "shareLocationDialog.eGHomeTheCafOn":
        "z. B. Zuhause, das Café an der Ecke…",
    "shareLocationDialog.duration": "Dauer",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Dein Live-Standort wird mit diesem Raum geteilt, bis du ihn beendest oder die Zeit abläuft.",
    "shareLocationDialog.sharing": "Wird geteilt…",
    "shareLocationDialog.share": "Teilen",
    "shareLocationDialog.failedToStartLiveLocation":
        "Live-Standort konnte nicht gestartet werden",
    "shareLocationDialog.failedToShareLocation":
        "Standort konnte nicht geteilt werden",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "{droppedFiles} Datei(en) wurden nicht hinzugefügt. Freigaben sind auf {SHARE_MAX_FILES} Dateien begrenzt, je {value} MB und insgesamt {value2} MB.",
    "shareTargetSheet.addAMessage": "Nachricht hinzufügen…",
    "shareTargetSheet.searchRooms": "Räume suchen",
    "shareTargetSheet.noJoinedRoomsFound": "Keine beigetretenen Räume gefunden",
    "shareTargetSheet.send": "Senden",
    "shareTargetSheet.shareToARoom": "In einem Raum teilen",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Start",
    "homeLanding.swipeHint":
        "Wische nach rechts oder tippe auf das Menü, um deine Räume zu sehen.",
    "homeLanding.links": "Links",
    "homeLanding.homeserver.heading": "Dein Homeserver",
    "homeLanding.homeserver.url": "Adresse",
    "homeLanding.homeserver.software": "Server-Software",
    "homeLanding.homeserver.liveKitCalling": "LiveKit-Anrufe",
    "homeLanding.homeserver.delayedEvents":
        "Zuverlässiges Verlassen von Anrufen (verzögerte Events)",
    "homeLanding.homeserver.slidingSync": "Sliding Sync",
    "homeLanding.homeserver.authenticatedMedia": "Authentifizierte Medien",
    "homeLanding.homeserver.signIn": "Anmeldung",
    "homeLanding.homeserver.signInOAuth": "OAuth (Next-Gen-Auth)",
    "homeLanding.homeserver.signInPassword": "Passwort",
    "homeLanding.homeserver.moreDetails": "Mehr Details",
    "spaceLandingPanel.subspaces": "Unter-Spaces",
    "spaceLandingPanel.yourRooms": "Deine Räume",
    "spaceLandingPanel.loadingRooms": "Räume werden geladen…",
    "spaceLandingPanel.browseRooms": "Räume durchsuchen",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Du bist noch keinem Raum in {spaceName} beigetreten. Wähle einen, um loszulegen.",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "In {spaceName} gibt es noch keine Räume.",
    "spaceLandingPanel.thisSpace": "diesem Space",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Beitritt zu {value} fehlgeschlagen. Versuche es über „Räume durchsuchen“ in der Raumliste.",
    "spaceLandingPanel.thatRoom": "diesem Raum",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Direktnachrichten",
    "spaceSidebar.outsideSpaces": "Räume außerhalb von Spaces",
    "spaceSidebar.home": "Startseite",
    "spaceSidebar.addASpace": "Space hinzufügen",
    "spaceSidebar.exploreRooms": "Räume entdecken",
    "spaceSidebar.folderColor": "Ordnerfarbe",
    "spaceSidebar.addExistingRoomToSpace":
        "Bestehenden Raum zum Space hinzufügen",
    "spaceSidebar.noRoomsAvailableToAdd":
        "Keine Räume zum Hinzufügen verfügbar.",
    "spaceSidebar.spaceSettings": "Space-Einstellungen",
    "spaceSidebar.copySpaceLink": "Space-Link kopieren",
    "spaceSidebar.markAsRead": "Als gelesen markieren",
    "spaceSidebar.createRoom": "Raum erstellen",
    "spaceSidebar.addExistingRoom": "Bestehenden Raum hinzufügen",
    "spaceSidebar.removeFromFolder": "Aus Ordner entfernen",
    "spaceSidebar.newFolder": "Neuer Ordner",
    "spaceSidebar.clickAgainToLeave": "Zum Verlassen erneut klicken",
    "spaceSidebar.leaveSpace": "Space verlassen",
    "spaceSidebar.setColor": "Farbe festlegen",
    "spaceSidebar.dissolveFolder": "Ordner auflösen",
    "spaceSidebar.folder": "Ordner",
    "pinnedRooms.pinToSidebar": "An Seitenleiste anheften",
    "pinnedRooms.unpinFromSidebar": "Von der Seitenleiste lösen",
    "pinnedRooms.saveFailed":
        "Angeheftete Räume konnten nicht aktualisiert werden. Bitte erneut versuchen.",
    "spaceSidebar.liveBadge": "LIVE",
    "spaceSidebar.inVoiceCount": "{count} im Sprachkanal",
    "spaceSidebar.moreParticipants": "+{count} weitere",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Sitzung wird wiederhergestellt…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Sticker suchen…",
    "stickerPicker.searchStickers2": "Sticker suchen",
    "stickerPicker.noStickerPacksAvailable": "Keine Stickerpakete verfügbar",
    "stickerPicker.myStickers": "Meine Sticker",
    "stickerPicker.myStickers2": "Meine Sticker",
    "stickerPicker.openEmoteSettings":
        "Sticker-Pakete hinzufügen oder erstellen",
    "telegramImport.title": "Telegram-Sticker-Paket importieren",
    "telegramImport.linkLabel": "Link oder Name des Sticker-Pakets",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Bot-Token",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Optional. Nur nötig, wenn der integrierte Sticker-Dienst nicht verfügbar ist. Ein kostenloses Token erhältst du von @BotFather. Es wird nur gespeichert, solange diese Seite geöffnet ist.",
    "telegramImport.useOwnToken": "Eigenes Bot-Token verwenden",
    "telegramImport.proxyUnavailable":
        "Der integrierte Sticker-Dienst ist gerade nicht verfügbar. Du kannst stattdessen mit deinem eigenen Bot-Token importieren.",
    "telegramImport.import": "Importieren",
    "telegramImport.importing": "Wird importiert…",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Das ist weder ein Telegram-Sticker-Link noch ein Paketname.",
    "telegramImport.tokenRequired": "Gib ein Bot-Token ein, um zu importieren.",
    "telegramImport.empty": "Dieses Sticker-Paket enthält keine Sticker.",
    "telegramImport.cancelled":
        "Import abgebrochen. {imported} von {total} Stickern wurden importiert.",
    "telegramImport.doneWithFailures":
        "{imported} von {total} Stickern aus {title} importiert. {failed} konnten nicht importiert werden.",
    "telegramImport.done":
        "{imported} von {total} Stickern aus {title} importiert.",
    "telegramImport.failed":
        "Telegram hat einen Fehler zurückgegeben: {message}",
    "telegramImport.failedGeneric":
        "Das Sticker-Paket konnte nicht importiert werden.",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "themeColorEditor.themeColors": "Designfarben",
    "themeColorEditor.presetName": "Name der Vorlage",
    "themeColorEditor.savePreset": "Vorlage speichern",
    "themeColorEditor.import": "Importieren",
    "themeColorEditor.pasteThemeCode": "Designcode einfügen",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Aktuelle Vorlage in die Zwischenablage kopieren",
    "themeColorEditor.copied": "Kopiert!",
    "themeColorEditor.presets": "Vorlagen",
    "themeColorEditor.delete": "Löschen?",
    "themeColorEditor.confirmDelete": "Löschen von {name} bestätigen",
    "themeColorEditor.rename": "Umbenennen",
    "themeColorEditor.delete2": "{name} löschen",
    "themeColorEditor.readOnlyPreset": "Schreibgeschützte Vorlage",
    "themeColorEditor.duplicateToCustomize": "Zum Anpassen duplizieren",
    "themeColorEditor.colors": "Farben",
    "themeColorEditor.backgrounds": "Hintergründe",
    "themeColorEditor.resetToDefault": "Auf Standard zurücksetzen",
    "themeColorEditor.text": "Text",
    "themeColorEditor.accentsSemantics": "Akzente und Semantik",
    "themeColorEditor.presence": "Anwesenheit",
    "themeColorEditor.details": "Details",
    "themeColorEditor.contrastWarnings": "Kontrastwarnungen",
    "themeColorEditor.messageDisplay": "Nachrichtenanzeige",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Nur auf diesem Gerät gespeichert. Nicht mit deinem Konto synchronisiert.",
    "themeColorEditor.interfaceScale": "Oberflächenskalierung: {percent} %",
    "themeColorEditor.messageTextScale": "Nachrichtentextgröße: {percent} %",
    "themeColorEditor.messageTextScaleHint":
        "Skaliert nur Chatnachrichten und das Eingabefeld.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Skaliert sämtlichen Text und alle Abstände in der App.",
    "themeColorEditor.font": "Schriftart",
    "themeColorEditor.custom": "Eigene - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Eigene Schriftart ersetzen…",
    "themeColorEditor.uploadCustomFont": "Eigene Schriftart hochladen…",
    "themeColorEditor.themeFont": "Design-Schriftart",
    "themeColorEditor.themeCss": "Design-CSS",
    "themeColorEditor.themeCssHint":
        "Wird mit geteilten Design-Links und synchronisierten Designs mitgeschickt. Links, Importe sowie externe Schriften oder Bilder werden entfernt.",
    "themeColorEditor.themeCssRemoved":
        "Einige Regeln werden verworfen: Sie laden externe Ressourcen, oder das CSS ist unvollständig.",
    "themeCss.migrated":
        "Dein eigenes CSS wurde in das Design „{name}“ übernommen (Einstellungen > Erscheinungsbild > Design-Editor).",
    "themeCss.migratedPartly":
        "Dein eigenes CSS wurde in das Design „{name}“ übernommen (Einstellungen > Erscheinungsbild > Design-Editor). Regeln, die externe Ressourcen laden, wurden entfernt.",
    "themeCss.migrateDropped":
        "Dein altes eigenes CSS konnte nicht in ein Design übernommen werden, weil es nur externe Ressourcen lädt oder nicht gelesen werden kann. Es bleibt auf diesem Gerät erhalten.",
    "themeCss.migrateTooLarge":
        "Dein altes eigenes CSS ist zu groß, um in ein Design übernommen zu werden, und bleibt deshalb auf diesem Gerät.",
    "themeCss.migratedName": "Mein Design",
    "themeColorEditor.themeCssRecovery":
        "Wenn eine Regel Zam unbenutzbar macht, öffne es mit ?nocustomcss an der Adresse, um das Design-CSS auszuschalten und wieder hineinzukommen.",
    "themeColorEditor.themeFontHint":
        "Wird im Design-Code mitgeschickt. Wird beim Speichern des Designs auf deinem Server abgelegt.",
    "themeColorEditor.chooseFont": "Schriftart wählen",
    "themeColorEditor.saveFont": "Schriftart speichern",
    "themeColorEditor.removeFont": "Schriftart entfernen",
    "themeColorEditor.fontReadyToSave":
        "{name} ist bereit. Sie wird beim Speichern hochgeladen.",
    "themeColorEditor.fontInUse": "Aktuelle Schriftart: {name}",
    "themeColorEditor.fontTooLarge":
        "Schriftdateien dürfen höchstens 2 MB groß sein.",
    "themeColorEditor.fontUnavailable":
        "Diese Schriftart konnte auf diesem Gerät nicht geladen werden: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "Der Browser hat das Laden dieser Schriftart nie abgeschlossen. Der Lockdown-Modus auf iPhone und iPad blockiert eigene Schriftarten.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Diese Schriftart wurde nie fertig geladen. Der Blockierungsmodus auf iPhone und iPad blockiert eigene Schriftarten.",
    "themeColorEditor.fontNotAFont":
        "Diese Datei ist keine verwendbare Schriftart.",
    "themeColorEditor.fontUnsupportedType":
        "Wähle eine Schriftart im Format .woff2, .woff, .ttf oder .otf.",
    "themeColorEditor.fontUploadFailed":
        "Die Schriftart konnte nicht hochgeladen werden. Versuche es erneut.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf oder .otf bis 10 MB. Nur auf diesem Gerät gespeichert.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "Victor jagt zwölf Boxkämpfer quer über den großen Sylter Deich.",
    "themeColorEditor.cannotSavePreset":
        "Vorlage kann nicht gespeichert werden",
    "themeColorEditor.notAValidThemeCode": "Kein gültiger Designcode",
    "themeColorEditor.imported": "Importiert",
    "themeColorEditor.fromRepo": "Aus {repo} (v{version})",
    "themeCode.applyTheme": "Design anwenden",
    "themeCode.applied": "Design {name} angewendet",
    "themeCode.undo": "Rückgängig",
    "themeCode.placeholder": "[Zam-Design: {name}]",
    "themeCode.placeholderUnnamed": "[Zam-Design]",
    "themeRepo.apply": "Anwenden",
    "themeRepo.fetchFailed":
        "Das Design konnte nicht heruntergeladen werden (HTTP {status}).",
    "themeRepo.invalidTheme": "Diese Designdatei ist ungültig.",
    "themeRepo.notInstalled": "Dieses Design ist nicht mehr installiert.",
    "themeRepo.updateHint":
        "Ersetzt dieses Design durch v{version} aus dem Repo. Lokale Änderungen gehen verloren.",
    "themeRepo.updated": "{name} auf v{version} aktualisiert.",
    "themeColorEditor.cannotImportPreset":
        "Vorlage kann nicht importiert werden",
    "themeColorEditor.copy": "{activePresetName} (Kopie)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Thread",
    "threadPanel.collapseThread": "Thread einklappen",
    "threadPanel.expandThread": "Thread ausklappen",
    "threadPanel.closeThread": "Thread schließen",
    "threadPanel.noRepliesYetStartTheThread":
        "Noch keine Antworten. Beginne den Thread unten.",
    "threadPanel.loadOlderReplies": "Ältere Antworten laden",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Sprachkanal",
    "bridgedChannels.stage": "Bühnenkanal",
    "bridgedChannels.announcement": "Ankündigungskanal",
    "bridgedChannels.forum": "Forum",
    "bridgedChannels.media": "Medienkanal",
    "bridgedChannels.privateThread": "Privater Thread",
    "bridgedThreads.joinFailed": "Dem Thread konnte nicht beigetreten werden.",
    "bridgedThreads.joinThread": "Thread beitreten",
    "bridgedThreads.threadRooms": "Thread-Räume",
    "bridgedThreads.thread": "Thread",
    "bridgedThreads.goToParent": "Zu {name} wechseln",
    "bridgedThreads.memberCount":
        "{count, plural, one {# Mitglied} other {# Mitglieder}}",
    "threadsListPanel.threads": "Threads",
    "threadsListPanel.closeThreadsPanel": "Threadbereich schließen",
    "threadsListPanel.noThreadsInThisRoomYet":
        "Noch keine Threads in diesem Raum.",
    "threadsListPanel.youParticipated": "Du hast teilgenommen",
    "threadsListPanel.unreadMentions": "Ungelesene Erwähnungen",
    "threadsListPanel.unreadReplies": "Ungelesene Antworten",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Threads für diesen Raum konnten nicht geladen werden.",
    "threadsListPanel.unknownSender": "Unbekannt",
    "threadsListPanel.allThreads": "Alle Threads",
    "threadsListPanel.myThreads": "Meine Threads",
    "threadsListPanel.filterThreads": "Threads filtern",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "Du hast hier noch keinen Thread gestartet oder beantwortet.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "Dein Gerät hat keinen freien Speicher mehr. Zam kann keine Nachrichten oder Schlüssel speichern, bis du Speicherplatz freigibst.",
    "storageBanner.lowStorage":
        "Dein Gerät hat kaum noch freien Speicher ({free} übrig). Gib bald Speicherplatz frei, sonst kann Zam keine Nachrichten oder Schlüssel mehr speichern.",
    "storageBanner.checkAgain": "Erneut prüfen",
    "storageBanner.dismissLowStorageWarning": "Speicherwarnung schließen",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Füge Zam zum Home-Bildschirm hinzu (Teilen, dann Zum Home-Bildschirm). Safari löscht die Daten nicht installierter Seiten nach einer Woche, einschließlich Anmeldung und Verschlüsselungsschlüssel.",
    "installBanner.dismiss": "Installationshinweis schließen",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Dein Homeserver hat sein Limit an monatlich aktiven Nutzern erreicht, daher kann dein Konto gerade keine Nachrichten senden oder synchronisieren.",
    "usageLimits.bannerDisabled":
        "Dein Homeserver wurde von seiner Administration deaktiviert, daher kann dein Konto gerade keine Nachrichten senden oder synchronisieren.",
    "usageLimits.bannerResource":
        "Dein Konto hat ein Nutzungslimit auf deinem Homeserver erreicht, daher sind einige Aktionen gerade gesperrt.",
    "usageLimits.bannerMediaQuota":
        "Du hast dein Upload-Kontingent für Medien auf deinem Homeserver aufgebraucht. Uploads funktionieren wieder, sobald es zurückgesetzt wird.",
    "usageLimits.canUpgrade":
        "Mit einem Upgrade deines Tarifs wird dieses Limit erhöht.",
    "usageLimits.learnMore": "Mehr erfahren",
    "usageLimits.contactAdmin": "Server-Administration kontaktieren",
    "usageLimits.dismiss": "Warnung zum Nutzungslimit schließen",
    "usageLimits.toastResource":
        "Dein Homeserver sperrt dieses Konto, weil ein Nutzungslimit erreicht wurde.",
    "usageLimits.toastMediaQuota":
        "Upload fehlgeschlagen: Du hast dein Medien-Upload-Limit erreicht.",
    "usageLimits.toastRateLimited":
        "Der Server begrenzt Medienübertragungen. Versuche es gleich noch einmal.",
    "usageLimits.toastRateLimitedFor":
        "Der Server begrenzt Medienübertragungen. Versuche es in {seconds} s erneut.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification": "Update-Hinweis schließen",
    "updateBanner.installFailed": "Installation fehlgeschlagen",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "{userId} entfernen",
    "userPicker.searching": "Suche läuft…",
    "userPicker.noMatchingUsers": "Keine passenden Benutzer",
    "userPicker.available":
        "{optionCount, plural, one {# Ergebnis verfügbar} other {# Ergebnisse verfügbar}}",
    "userPicker.invite": "{candidateShown} einladen",
    "userPicker.alreadyAdded": "Bereits hinzugefügt",
    "userPicker.alreadyInThisRoom": "Bereits in diesem Raum",
    "userPicker.sendAnInviteToThisExact":
        "Einladung an genau diese Benutzer-ID senden",
    "userPicker.noMatchesTypeAFullUser":
        "Keine Treffer. Gib eine vollständige Benutzer-ID ein, z. B.",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "um jemanden einzuladen, der nicht im Verzeichnis steht.",
    "userPicker.searchForPeople": "Personen suchen…",
    "userPicker.userSearchFailedYouCanStill":
        "Benutzersuche fehlgeschlagen - du kannst trotzdem eine vollständige Benutzer-ID eingeben.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Benutzer-ID kopieren",
    "userProfileCard.copied": "Kopiert",
    "userProfileCard.localTime": "{localTime} Ortszeit ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "Kein Mitglied dieses Raums",
    "userProfileCard.powerLevel": "Berechtigungsstufe: {level}",
    "userProfileCard.powerLevelCreator": "Berechtigungsstufe: Ersteller",
    "userProfileCard.mutualRooms": "Gemeinsame Räume: {total}",
    "userProfileCard.more": "+{moreCount} weitere",
    "userProfileCard.mentionGroups": "Erwähnungsgruppen",
    "userProfileCard.sessions": "Sitzungen",
    "userProfileCard.sessionsCount": "Sitzungen: {total}",
    "userProfileCard.refreshSessions": "Aktuelle Sitzungen vom Server abfragen",
    "userProfileCard.noKnownSessions":
        "Diese Sitzung kennt keine ihrer Sitzungen, daher können sie deine verschlüsselten Nachrichten nicht lesen.",
    "userProfileCard.couldNotLoadSessions":
        "Sitzungen konnten nicht geladen werden",
    "userProfileCard.keysChanged": "Schlüssel geändert",
    "userProfileCard.keysChangedHint":
        "Eine Sitzung mit „Schlüssel geändert“ hat neue Schlüssel, die diese Sitzung nicht übernehmen konnte. Sie muss sich eventuell ab- und wieder anmelden.",
    "userProfileCard.opening": "Wird geöffnet…",
    "userProfileCard.message": "Nachricht",
    "userProfileCard.verifyUser": "Benutzer verifizieren",
    "userProfileCard.kicking": "Wird entfernt…",
    "userProfileCard.confirmKick": "Entfernen bestätigen?",
    "userProfileCard.kick": "Entfernen",
    "userProfileCard.banning": "Wird gebannt…",
    "userProfileCard.confirmBan": "Bann bestätigen?",
    "userProfileCard.ban": "Bannen",
    "userProfileCard.couldNotStartVerification":
        "Verifizierung konnte nicht gestartet werden",
    "userProfileCard.couldNotCopyToClipboard":
        "Kopieren in die Zwischenablage fehlgeschlagen",
    "userProfileCard.couldNotOpenDm":
        "Direktnachricht konnte nicht geöffnet werden",
    "userProfileCard.couldNotKick": "Entfernen fehlgeschlagen",
    "userProfileCard.couldNotBan": "Bannen fehlgeschlagen",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted":
        "Diese Sitzung ist jetzt vertrauenswürdig.",
    "verificationModal.theirIdentityIsNowVerified":
        "Die Identität ist jetzt verifiziert.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "Es wurde kein Vertrauen hergestellt. Du kannst jederzeit neu beginnen.",
    "verificationModal.didYourOtherSessionJustScan":
        "Hat deine andere Sitzung gerade diesen Code gescannt?",
    "verificationModal.didJustScanThisCode":
        "Hat {otherUserId} gerade diesen Code gescannt?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Bestätige nur, wenn du ihn gerade selbst gescannt hast.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Bestätige nur, wenn du gerade gesehen hast, wie er gescannt wurde.",
    "verificationModal.no": "Nein",
    "verificationModal.yesIScannedIt": "Ja, ich habe ihn gescannt",
    "verificationModal.deviceWithThisUser": "dem Gerät dieses Benutzers",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Bestätige, dass dieselben Emojis in derselben Reihenfolge auf {value} erscheinen.",
    "verificationModal.theyDonTMatch": "Sie stimmen nicht überein",
    "verificationModal.confirming": "Wird bestätigt…",
    "verificationModal.theyMatch": "Sie stimmen überein",
    "verificationModal.verificationCodeForYourOtherSession":
        "Verifizierungscode für deine andere Sitzung",
    "verificationModal.verificationCodeFor":
        "Verifizierungscode für {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Scanne dies mit deiner anderen Sitzung.",
    "verificationModal.askThemToScanThisCode":
        "Bitte die andere Person, diesen Code zu scannen.",
    "verificationModal.noCodeToShowRightNow": "Derzeit kein Code zum Anzeigen.",
    "verificationModal.couldNotLoadTheScanner":
        "Der Scanner konnte nicht geladen werden.",
    "verificationModal.scanAgain": "Erneut scannen",
    "verificationModal.compareAShortListOfEmoji":
        "Vergleiche zur Verifizierung eine kurze Emoji-Liste oder verwende einen QR-Code.",
    "verificationModal.compareEmoji": "Emojis vergleichen",
    "verificationModal.showACodeForTheOther":
        "Code zum Scannen für die Gegenseite anzeigen",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Code der Gegenseite mit der Kamera scannen",
    "verificationModal.chooseADifferentMethod": "Andere Methode wählen",
    "verificationModal.waitingForTheOtherSideTo":
        "Warte auf Bestätigung der Gegenseite…",
    "verificationModal.verifyYourOtherSession":
        "Deine andere Sitzung verifizieren",
    "verificationModal.verify": "{value} verifizieren",
    "verificationModal.couldNotConfirmTheMatch":
        "Übereinstimmung konnte nicht bestätigt werden",
    "verificationModal.couldNotReportTheMismatch":
        "Nichtübereinstimmung konnte nicht gemeldet werden",
    "verificationModal.session": "deiner anderen Sitzung",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "{count} schauen zu",
    "videoTile.watchers": "Schauen zu",
    "videoTile.noWatchers": "Niemand schaut zu",
    "videoTile.maybeWatching": "{name} (schaut vielleicht zu)",
    "videoTile.muteShareAudio": "Bildschirmfreigabe-Ton stummschalten",
    "videoTile.unmuteShareAudio": "Bildschirmfreigabe-Ton aktivieren",
    "videoTile.shareVocalCut":
        "Stimmen über dem Freigabe-Ton verständlich halten",
    "videoTile.fullscreen": "Vollbild",
    "videoTile.exitFullscreen": "Vollbild beenden",
    "videoTile.pictureInPicture": "Bild im Bild",
    "videoTile.exitPictureInPicture": "Bild im Bild beenden",
    "videoTile.watchStream": "Stream ansehen",
    "videoTile.stopWatching": "Nicht mehr zuschauen",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Gerät",
    "voiceAudioSettings.inputDevice": "Eingabegerät",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "Gespeichertes Mikrofon nicht gefunden - das Standardgerät wird verwendet, bis es wieder verfügbar ist.",
    "voiceAudioSettings.microphoneLevel": "Mikrofonpegel",
    "voiceAudioSettings.stopTest": "Test beenden",
    "voiceAudioSettings.testMic": "Mikrofon testen",
    "voiceAudioSettings.outputDevice": "Ausgabegerät",
    "voiceAudioSettings.chooseOutputDevice": "Ausgabegerät wählen…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "Die Audioausgabe wird auf dieser Plattform vom Betriebssystem gesteuert.",
    "voiceAudioSettings.testSpeaker": "Lautsprecher testen",
    "voiceAudioSettings.callVolume": "Anruflautstärke",
    "voiceAudioSettings.incomingCallAudio": "Audio eingehender Anrufe",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Audio eingehender Anrufe - wenn sich das bewegt, du aber nichts hörst, prüfe das gewählte Ausgabegerät und die Systemlautstärke.",
    "voiceAudioSettings.voiceProcessing": "Sprachverarbeitung",
    "voiceAudioSettings.noiseSuppression": "Rauschunterdrückung",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "Der Standard. Hält deine Stimme gleichmäßig laut.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer läuft hier nicht. RNNoise wird genutzt.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Ein Drittel der CPU-Last, filtert etwas weniger",
    "voiceAudioSettings.noiseSuppressionGpu": "GPU-Beschleunigung",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Entlastet die CPU, etwa 11 ms mehr Verzögerung",
    "voiceAudioSettings.noiseSuppressionNpu":
        "NPU-Beschleunigung (experimentell)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Entlastet CPU und GPU, indem der KI-Chip des Computers genutzt wird",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "Keine unterstützte NPU gefunden. Erfordert einen KI-Chip sowie Windows 11 24H2 oder macOS 14.4 oder neuer.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint":
        "Klein und stabil, läuft auf deinem Gerät",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise läuft hier nicht. Einfache Unterdrückung aktiv.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint":
        "Von einem Plugin, läuft auf deinem Gerät",
    "voiceAudioSettings.nsPluginUnavailable":
        "Das Plugin ist aus. FastEnhancer wird genutzt.",
    "voiceAudioSettings.nsPluginCantRun":
        "Läuft auf diesem Gerät nicht. FastEnhancer wird genutzt.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Plugins laufen hier nicht. Einfache Unterdrückung aktiv.",
    "voiceAudioSettings.nsPluginMissing": "Plugin-Filter (nicht aktiviert)",
    "voiceAudioSettings.nsBrowser": "Browser",
    "voiceAudioSettings.nsBrowser.app": "Integriert",
    "voiceAudioSettings.nsOff": "Aus",
    "voiceAudioSettings.nsDeepFilterHint":
        "KI auf deinem Gerät. Lädt beim ersten Mal 11 MB.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 läuft hier nicht. Einfache Unterdrückung aktiv.",
    "voiceAudioSettings.nsBrowserHint": "Entfernt nur gleichmäßiges Brummen",
    "voiceAudioSettings.nsOffHint":
        "Dein Mikrofon wird ohne Rauschunterdrückung gesendet.",
    "voiceAudioSettings.echoCancellation": "Echounterdrückung",
    "voiceAudioSettings.autoGainControl": "Automatische Pegelanpassung",
    "voiceAudioSettings.agcNormalize": "Normalisieren",
    "voiceAudioSettings.agcNormalizeHint":
        "Gleicht deine Lautstärke nach der Rauschfilterung aus",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Browser",
    "voiceAudioSettings.agcBrowser.app": "Integriert",
    "voiceAudioSettings.agcOff": "Aus",
    "voiceAudioSettings.agcZamHint":
        "AGC2 von WebRTC, nach der Rauschfilterung",
    "voiceAudioSettings.agcBrowserHint":
        "Kann die Mikrofonlautstärke des Systems ändern",
    "voiceAudioSettings.agcOffHint": "Gesendet mit dem Pegel deines Systems",
    "voiceAudioSettings.normalizeVoices": "Stimmlautstärke angleichen",
    "voiceAudioSettings.normalizeVoicesHint":
        "Leise Personen lauter, laute leiser",
    "voiceAudioSettings.normalizeSoundboard":
        "Soundboard-Lautstärke angleichen",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Spielt alle Sounds ähnlich laut ab",
    "voiceAudioSettings.shareVocalCut":
        "Stimmen über geteiltem Ton verständlich halten",
    "voiceAudioSettings.shareVocalCutHint":
        "Senkt Sprachfrequenzen in geteiltem Ton und Soundboard",
    "voiceAudioSettings.shareVocalCutOnlyTalking": "Nur während jemand spricht",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Spricht niemand, ist der Freigabe-Ton unverändert.",
    "voiceAudioSettings.pushToTalk": "Push-to-Talk",
    "voiceAudioSettings.pushToTalkHint":
        "Dein Mikrofon sendet nur, solange du die Taste hältst",
    "voiceAudioSettings.pushToTalkNoKey":
        "Push-to-Talk braucht eine Taste, damit es funktioniert.",
    "voiceAudioSettings.pushToTalkSetKey": "Push-to-Talk-Taste festlegen",
    "voiceAudioSettings.camera": "Kamera",
    "voiceAudioSettings.cameraDisabled": "Deaktiviert",
    "voiceAudioSettings.mirrorMyCamera": "Meine Kamera spiegeln",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Nur deine Vorschau. Andere sehen dich normal.",
    "voiceAudioSettings.videoCodecAuto": "Automatisch",
    "voiceAudioSettings.videoCodec": "Videocodec",
    "voiceAudioSettings.videoCodecHint":
        "Automatisch wählt den besten, den alle abspielen können",
    "voiceAudioSettings.adaptiveStream": "Adaptive Videoqualität",
    "voiceAudioSettings.adaptiveStreamHint":
        "Spart Daten. Gilt ab dem nächsten Anruf.",
    "voiceAudioSettings.shareSmoothing":
        "Eingehende Bildschirmfreigaben glätten",
    "voiceAudioSettings.shareSmoothingHint":
        "Weniger Ruckeln, aber das Bild kommt so viel später",
    "voiceAudioSettings.shareSmoothingOff": "Aus",
    "voiceAudioSettings.stopPreview": "Vorschau beenden",
    "voiceAudioSettings.preview": "Vorschau",
    "voiceAudioSettings.callSounds": "Anruftöne",
    "voiceAudioSettings.playCallSounds": "Anruftöne abspielen",
    "voiceAudioSettings.customJoinSounds": "Beitrittssounds anderer abspielen",
    "voiceAudioSettings.customJoinSoundsHint":
        "Der Sound, den jede Person beim Beitritt gewählt hat",
    "voiceAudioSettings.yourJoinSound": "Dein Beitrittssound",
    "voiceAudioSettings.yourJoinSoundHint":
        "Was andere hören, wenn du einem Anruf beitrittst.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Füge deinem Soundboard Sounds hinzu, um einen auszuwählen.",
    "voiceAudioSettings.soundVolume": "Tonlautstärke",
    "voiceAudioSettings.ringing": "Klingeln",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Bei eingehenden Anrufen in Direktnachrichten klingeln",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Anrufe in Räumen klingeln nie",
    "voiceAudioSettings.ringtoneVolume": "Klingeltonlautstärke",
    "voiceAudioSettings.ringtone": "Klingelton",
    "voiceAudioSettings.ringtoneDefault": "Standard",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Klingelton des Plugins (Plugin nicht geladen)",
    "voiceAudioSettings.fullScreenCalls":
        "Anrufe auf dem Sperrbildschirm anzeigen",
    "voiceAudioSettings.fullScreenCallsHint":
        "Weckt den Bildschirm. Android fragt separat danach.",
    "voiceAudioSettings.fullScreenCallsAllow": "Erlauben",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Mikrofon nicht verfügbar - prüfe die Browserberechtigungen",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam kann das Mikrofon nicht verwenden.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Kamera nicht verfügbar - prüfe die Browserberechtigungen",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam kann die Kamera nicht verwenden.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Audio aktivieren",
    "voiceCallPanel.openCallView": "Anrufansicht öffnen",
    "voiceCallPanel.connectionStats": "Verbindungsstatistik",
    "voiceCallPanel.openCall": "Anruf öffnen",
    "voiceCallPanel.openCallWithVideo":
        "Anruf öffnen ({n, plural, one {# Video} other {# Videos}})",
    "voiceCallPanel.sharingYourScreen": "Du teilst deinen Bildschirm",
    "voiceCallPanel.shareQuality": "Qualität der Bildschirmfreigabe",
    "callStats.title": "Anrufverbindung",
    "callStats.copyJson": "Als JSON kopieren",
    "callStats.copied": "Anrufstatistik kopiert",
    "callStats.copyFailed": "Kopieren fehlgeschlagen",
    "callStats.loading": "Wird gemessen...",
    "callStats.notInCall": "Kein Anruf aktiv",
    "callStats.tcpWarning":
        "Medien laufen über TCP. Ein verlorenes Paket hält alles dahinter auf, bis es erneut gesendet wurde. Das zeigt sich als verzögerter oder nicht mehr synchroner Ton. Meist blockiert eine Firewall oder das Netzwerk UDP.",
    "callStats.serverSwitchedTcp":
        "Der Anrufserver hat dich auf TCP umgestellt: Er bietet diesem Gerät kein UDP mehr an. Das tut er, wenn eine UDP-Verbindung fehlschlägt oder abbricht, während die Signalisierung weiterläuft, und merkt es sich für diesen Anruf, sodass ein erneuter Beitritt von diesem Gerät eine Weile bei TCP bleibt. Dein Netzwerk kann UDP durchaus übertragen; das ist nicht dasselbe wie eine Firewall, die es blockiert.",
    "callStats.serverCandidates": "Server-Kandidaten",
    "callStats.serverCandidatesNoUdp": "Nur TCP (vom Server umgestellt)",
    "callStats.publishing": "sendet",
    "callStats.listening": "hört zu",
    "callStats.signalRtt": "Signalisierungs-Ping",
    "callStats.yourQuality": "Deine Verbindung",
    "callStats.sending": "Senden",
    "callStats.receiving": "Empfangen",
    "callStats.participant": "Teilnehmer",
    "callStats.theirQuality": "Deren Verbindung",
    "callStats.loss": "Verlust",
    "callStats.jitter": "Jitter",
    "callStats.buffer": "Puffer",
    "callStats.legend":
        "Deren Verbindung ist die Bewertung des Servers für die Leitung dieser Person. Eine schlechte Bewertung dort deutet auf deren Netzwerk hin, nicht auf deins. Verlust und Jitter gelten für deren Ton, wie er bei dir ankommt, in der letzten Sekunde.",
    "callStats.noTransport": "Nicht verbunden",
    "callStats.video": "Video",
    "callStats.videoChecking": "Wird geprüft…",
    "callStats.videoSending": "Wird gesendet",
    "callStats.videoNotSending": "Wird noch nicht gesendet",
    "callStats.videoCaptureEnded": "Aufnahme beendet: starte sie neu",
    "callStats.videoCaptureStalled":
        "Keine neuen Bilder: Das geteilte Fenster ist vielleicht minimiert oder verdeckt, oder die Kamera ist belegt",
    "callStats.videoPlaying": "Wird abgespielt",
    "callStats.videoNotSubscribed": "Noch nicht empfangen",
    "callStats.videoHiddenByYou": "Von dir ausgeblendet",
    "callStats.videoTurnedOff": "Von der Person ausgeschaltet",
    "callStats.videoPausedByServer":
        "Vom Anrufserver pausiert: Deine Verbindung schafft es gerade nicht",
    "callStats.videoNoPackets":
        "Es kommt nichts an: Prüfe die Senderseite oder deine Verbindung",
    "callStats.videoCantDecrypt":
        "Kommt an, lässt sich aber nicht entschlüsseln: Einer von euch nutzt vielleicht ein älteres Zam, oder der Schlüssel ist nicht angekommen",
    "callStats.videoCantDecode":
        "Kommt an, aber dieses Gerät kann es nicht dekodieren: Probiere im Qualitätsmenü der Bildschirmfreigabe einen anderen Videocodec",
    "callStats.videoNotShown":
        "Empfangen, aber nicht auf dem Bildschirm: Öffne die Anrufansicht",
    "callStats.videoNotPainting":
        "Dekodiert, wird aber nicht angezeigt: Schließe die Anrufansicht und öffne sie erneut",
    "callStats.capture": "Aufnahme",
    "callStats.framesArrivedDecoded": "Bilder angekommen / dekodiert",
    "callStats.framesEncoded": "Kodierte Bilder",
    "callStats.onScreen": "Auf dem Bildschirm",
    "callStats.onScreenNo": "Nein",
    "callStats.onScreenNoPicture": "Noch kein Bild",
    "callStats.decryptErrors": "Entschlüsselungsfehler",
    "callStats.trackState": "Spur",
    "callStats.trackNoFrames": "Gerade keine Bilder",
    "callStats.proxyRoute": "Proxy",
    "callStats.routeSignalling": "Verbindung zum Anrufserver",
    "callStats.routeSending": "Gesendete Medien",
    "callStats.routeReceiving": "Empfangene Medien",
    "callStats.routeDirect": "Direkt",
    "callStats.routeProxy": "Über {proxy}",
    "callStats.path": "Pfad",
    "callStats.iceRtt": "ICE-Ping",
    "callStats.mediaRtt": "Medien-Ping",
    "callStats.upload": "Upload",
    "callStats.download": "Download",
    "callStats.availableUpload": "Verfügbarer Upload",
    "callStats.outgoingLoss": "Ausgehender Verlust",
    "callStats.remoteAddress": "Serveradresse",
    "callStats.candidates": "Kandidaten",
    "callStats.pathUdp": "UDP (direkt)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "TURN-Relay (UDP)",
    "callStats.pathRelayTcp": "TURN-Relay (TCP)",
    "callStats.pathRelayTls": "TURN-Relay (TLS)",
    "callStats.pathUnknown": "Unbekannt",
    "callStats.qualityExcellent": "Ausgezeichnet",
    "callStats.qualityGood": "Gut",
    "callStats.qualityPoor": "Schlecht",
    "callStats.qualityLost": "Verloren",
    "callStats.qualityUnknown": "Unbekannt",
    "callStats.streams": "Medienströme",
    "callStats.you": "Du",
    "callStats.sourceMicrophone": "Mikrofon",
    "callStats.sourceCamera": "Kamera",
    "callStats.sourceScreenShare": "Bildschirmfreigabe",
    "callStats.sourceScreenShareAudio": "Ton der Bildschirmfreigabe",
    "callStats.sourceUnknown": "Andere Spur",
    "callStats.sent": "gesendet",
    "callStats.received": "empfangen",
    "callStats.layer": "Ebene {rid}",
    "callStats.codec": "Codec",
    "callStats.codecOptions": "Codec-Optionen",
    "callStats.bitrate": "Bitrate",
    "callStats.bitrateTarget": "{rate} von {target}",
    "callStats.packetDuration": "Audio pro Paket",
    "callStats.resolution": "Auflösung",
    "callStats.encoder": "Encoder",
    "callStats.decoder": "Decoder",
    "callStats.hardware": "Hardware",
    "callStats.software": "Software",
    "callStats.limitedBy": "Gebremst durch",
    "callStats.limitCpu": "CPU",
    "callStats.limitBandwidth": "Bandbreite",
    "callStats.limitNone": "nichts",
    "callStats.shareHeldByViewers":
        "Ein Zuschauer kommt nicht mit: deine Übertragung ist auf {rate} Mbit/s begrenzt",
    "callStats.limitOther": "anderes",
    "callStats.frameTime": "Zeit pro Bild",
    "callStats.resent": "Erneut gesendet",
    "callStats.droppedFrames": "Verworfene Bilder",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Dein Video wird in Software kodiert. Das kostet CPU und kann unter Last Bilder verlieren. Einstellungen > Debug zeigt, ob Hardware-Videokodierung verfügbar ist (video_encode unter Funktionsstatus).",
    "callStats.cpuLimitHint":
        "Der Video-Encoder senkt die Qualität, weil die CPU nicht hinterherkommt.",
    "callStats.micTitle": "Dein Mikrofon",
    "callStats.micFilter": "Rauschunterdrückung",
    "callStats.micSpeed": "Verarbeitungstempo",
    "callStats.micSteppedDown":
        "Dieses Gerät war zu langsam für die gewählte Rauschunterdrückung. Jetzt läuft eine leichtere.",
    "callStats.incomingFilterOff":
        "Dieses Gerät war zu langsam, um die Stimmen der anderen zu filtern. Du hörst sie ungefiltert.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Stummschaltung aufheben",
    "voiceCallPanel.undeafen": "Ton einschalten",
    "voiceCallPanel.deafen": "Ton ausschalten",
    "voiceCallPanel.disconnect": "Trennen",
    "voiceCallPanel.moreControls": "Weitere Anrufsteuerung",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Spulen",
    "voiceMessagePlayer.speed": "Wiedergabegeschwindigkeit",
    "voiceMessagePlayer.voiceMessage": "Sprachnachricht",
    "midiPlayer.play": "Abspielen",
    "midiPlayer.pause": "Pausieren",
    "midiPlayer.seek": "Position",
    "midiPlayer.volume": "Lautstärke",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Aufnahme abbrechen",
    "voiceRecorder.stop": "Stopp",
    "voiceRecorder.discard": "Verwerfen",
    "voiceRecorder.discardRecording": "Aufnahme verwerfen",
    "voiceRecorder.voiceMessage": "Sprachnachricht",
    "voiceRecorder.sending": "Wird gesendet…",
    "voiceRecorder.send": "Senden",
    "voiceRecorder.microphoneAccessWasDenied":
        "Zugriff auf das Mikrofon wurde verweigert.",
    "voiceRecorder.recordingFailed": "Aufnahme fehlgeschlagen.",
    "voiceRecorder.nothingWasRecorded": "Es wurde nichts aufgenommen.",
    "voiceRecorder.failedToSendVoiceMessage":
        "Sprachnachricht konnte nicht gesendet werden",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Neuigkeiten",
    "whatsNew.loadingReleaseNotes": "Versionshinweise werden geladen…",
    "whatsNew.releaseNotesUnavailable": "Versionshinweise nicht verfügbar.",
    "whatsNew.viewOnGithub": "Auf GitHub ansehen",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Neuigkeiten",
    "whatsNewModal.whatSNewSince": "Neuigkeiten seit v{from}",
    "whatsNewModal.whatSNewInV": "Neu in v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable":
        "Versionshinweise nicht verfügbar.",
    "whatsNewModal.viewOnGithub": "Auf GitHub ansehen",
    "whatsNewModal.gotIt": "Verstanden",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Deine andere Sitzung verifizieren",
    "verificationRequestCard.verificationRequest": "Verifizierungsanfrage",
    "verificationRequestCard.anotherOfYourSessions":
        "Eine deiner anderen Sitzungen",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Verpasster Anruf",
    "callEventCard.ongoingCall": "Laufender Anruf",
    "callEventCard.callEnded": "Anruf beendet",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Datei hochladen",
    "composerActionsMenu.sendFileDirectly": "Datei direkt senden",
    "messageInput.directFile": "Direkt",
    "messageInput.directFileHint":
        "Wird beim Senden direkt übertragen, nicht hochgeladen.",
    "messageInput.sendDirectly": "Direkt senden",
    "messageItem.replyPreviewFileOffer": "Dateiangebot",
    "fileOffer.unavailable":
        "Dieses Dateiangebot kann von dieser Zam-Version nicht gelesen werden.",
    "fileOffer.details": "{size}, direkt gesendet",
    "fileOffer.waiting": "Warten, bis jemand annimmt. Lass Zam geöffnet.",
    "fileOffer.fromElsewhere": "Von einer anderen deiner Sitzungen angeboten.",
    "fileOffer.gone": "In dieser Sitzung nicht mehr verfügbar.",
    "fileOffer.expired": "Dieses Angebot ist abgelaufen.",
    "fileOffer.accept": "Annehmen",
    "fileOffer.retry": "Erneut versuchen",
    "fileOffer.cancel": "Abbrechen",
    "fileOffer.withdraw": "Zurückziehen",
    "fileOffer.connecting": "Verbindung zum Absender wird hergestellt...",
    "fileOffer.preparingReceive":
        "Warten, bis der Absender die Datei vorbereitet",
    "fileOffer.preparingSend": "Datei wird vorbereitet",
    "fileOffer.acceptedElsewhere":
        "Auf einem deiner anderen Geräte angenommen ({device})",
    "fileOffer.untrusted":
        "Dieses Angebot kann nicht vertraut werden: Es kam nicht von dem Gerät, das es angibt.",
    "fileOffer.progress": "{done} von {total}, {rate}/s",
    "fileOffer.verifying": "Datei wird überprüft...",
    "fileOffer.savedDone": "Datei gespeichert und überprüft.",
    "fileOffer.sentDone": "An {peer} zugestellt.",
    "fileOffer.sendingTo": "An {peer}",
    "fileOffer.cancelled": "Übertragung abgebrochen.",
    "fileOffer.failedOffline":
        "Der Absender ist nicht erreichbar. Zam muss bei ihm geöffnet sein.",
    "fileOffer.failedRefused":
        "Die Sitzung des Absenders hat diese Übertragung abgelehnt.",
    "fileOffer.failedNoRelay":
        "Für Peer-to-Peer-Verbindungen wird ein Relay-Server verlangt, aber es gibt keinen Relay-Server (TURN), daher kann die Datei nicht gesendet werden, ohne eine IP-Adresse zu zeigen.",
    "fileOffer.failedConnection": "Die Verbindung wurde unterbrochen.",
    "fileOffer.failedStalled": "Die Übertragung kommt nicht mehr voran.",
    "fileOffer.failedCorrupt":
        "Die Datei wurde unterwegs verändert und daher verworfen.",
    "fileOffer.failedWrite":
        "Die Datei konnte nicht geschrieben werden. Ist der Speicher voll?",
    "fileOffer.failedStorageFull":
        "Für diese Datei ist nicht genug Speicherplatz vorhanden.",
    "fileOffer.failedHash":
        "Die fertige Datei stimmte nicht überein und wurde verworfen.",
    "fileOffer.failedUnsupported":
        "Dieses Gerät kann direkte Übertragungen noch nicht speichern.",
    "composerActionsMenu.createPoll": "Umfrage erstellen",
    "composerActionsMenu.recordVoiceMessage": "Sprachnachricht aufnehmen",
    "composerActionsMenu.shareLocation": "Standort teilen",
    "composerActionsMenu.createThread": "Thread erstellen",
    "composerActionsMenu.insertTimestamp": "Zeitstempel einfügen",
    "timestampPicker.title": "Zeitstempel einfügen",
    "timestampPicker.dateAndTime": "Datum und Uhrzeit",
    "timestampPicker.format": "Format",
    "timestampPicker.insert": "Einfügen",
    "timestampPicker.cancel": "Abbrechen",
    "timestampPicker.styleShortTime": "Kurze Uhrzeit",
    "timestampPicker.styleLongTime": "Lange Uhrzeit",
    "timestampPicker.styleShortDate": "Kurzes Datum",
    "timestampPicker.styleLongDate": "Langes Datum",
    "timestampPicker.styleShortDateTime": "Kurzes Datum und Uhrzeit",
    "timestampPicker.styleLongDateTime": "Langes Datum und Uhrzeit",
    "timestampPicker.styleRelative": "Relativ",
    "composerActionsMenu.inviteToGame": "Zum Spiel einladen",
    "gameInvite.title": "Zum Spiel einladen",
    "gameInvite.game": "Spiel",
    "gameInvite.note": "Notiz (optional)",
    "gameInvite.notePlaceholder": "Schreib etwas…",
    "gameInvite.send": "Einladung senden",
    "gameInvite.noGames":
        "Gerade kann kein laufendes Steam-Spiel eingeladen werden.",
    "gameInvite.failedToSend": "Die Einladung konnte nicht gesendet werden.",
    "gameInvite.cardTitle": "Spieleinladung",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} von {max} in der Gruppe",
    "gameInvite.confirmSteam":
        "{game} mit diesen Argumenten starten: {connect}",
    "gameInvite.confirmLobby": "Der Lobby von {game} beitreten",
    "gameInvite.joinGame": "Spiel beitreten",
    "gameInvite.joinSent": "Beitritt an das Spiel gesendet.",
    "gameInvite.openInDesktop": "Zum Beitreten in der Zam-Desktop-App öffnen.",
    "gameInvite.joinUnsupported":
        "Dem Spiel beizutreten wird auf diesem Computer nicht unterstützt.",
    "gameInvite.joinInvalid": "Diese Einladung ist ungültig.",
    "gameInvite.joinFailed": "Dem Spiel konnte nicht beigetreten werden.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Reaktion konnte nicht hinzugefügt werden",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Kamera wird gestartet…",
    "qrScanner.cameraAccessWasDenied":
        "Zugriff auf die Kamera wurde verweigert.",
    "qrScanner.noCameraWasFoundOnThis":
        "Auf diesem Gerät wurde keine Kamera gefunden.",
    "qrScanner.theCameraIsAlreadyInUse":
        "Die Kamera wird bereits von einer anderen App verwendet.",
    "qrScanner.couldNotOpenTheCameraA":
        "Die Kamera konnte nicht geöffnet werden. Eine sichere Verbindung (https) ist erforderlich.",
    "qrScanner.codeFoundCheckingIt": "Code gefunden - wird geprüft…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Mit diesem Code konnte keine Verifizierung gestartet werden.",
    "qrScanner.thatIsnTAVerificationCode": "Das ist kein Verifizierungscode.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "Auf diesem Gerät ist keine Kamera verfügbar.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Die Kameravorschau konnte nicht gestartet werden.",
    "qrScanner.pointTheCameraAtTheirCode":
        "Richte die Kamera auf den Code der Gegenseite.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage":
        "Bild konnte nicht gespeichert werden",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Automatische Servererkennung fehlgeschlagen - die eingegebene Adresse wird verwendet",
    "client.discoveredHomeserverFailedValidation":
        "Der erkannte Heimserver hat die Prüfung nicht bestanden",
    "client.thisHomeserverDoesnTSupportSliding":
        "Dieser Heimserver unterstützt kein Sliding Sync, daher wird stattdessen die klassische Synchronisierung verwendet.",
    "client.notLoggedIn": "Nicht angemeldet",
    "client.creatorsNotInvited":
        "Der Raum wurde erstellt, aber diese Personen konnten nicht eingeladen werden: {users}",
    "client.creatorsNeedRoomV12":
        "Zusätzliche Ersteller erfordern Raumversion 12 oder neuer, und dieser Server bietet sie nicht an.",
    "client.oauthProviderChanged":
        "Der Anmeldeanbieter des Servers hat sich geändert. Bitte versuche es erneut.",
    "client.thisEventTypeCannotBeForwarded":
        "Dieser Ereignistyp kann nicht weitergeleitet werden",
    "client.notConnected": "Nicht verbunden",
    "client.thisServerDoesNotAllowSigning":
        "Dieser Server erlaubt das Abmelden von Sitzungen per Passwort nicht - verwende stattdessen seine Kontoseite.",
    "client.incorrectPassword": "Falsches Passwort",
    "client.thisServerDoesNotAllowConfirming":
        "Dieser Server erlaubt das Bestätigen dieser Aktion per Passwort nicht - verwende stattdessen seine Kontoseite.",
    "client.directMessages": "Direktnachrichten",
    "client.messagesInDirectMessageRooms":
        "Nachrichten in Direktnachrichten-Räumen",
    "client.rooms": "Räume",
    "client.messagesInAllOtherRooms": "Nachrichten in allen anderen Räumen",
    "client.fullMatrixIdMentions": "Erwähnungen der vollständigen Matrix-ID",
    "client.messagesUsingYourFullUserHomeserver":
        "Nachrichten mit deiner vollständigen ID @user:homeserver",
    "client.displayNameMentions": "Erwähnungen des Anzeigenamens",
    "client.messagesContainingYourDisplayName":
        "Nachrichten, die deinen Anzeigenamen enthalten",
    "client.usernameMentions": "Erwähnungen des Benutzernamens",
    "client.messagesContainingYourUsernameWithoutServer":
        "Nachrichten, die deinen Benutzernamen enthalten (ohne Server)",
    "client.roomMentions": "@room-Erwähnungen",
    "client.messagesUsingRoomToNotifyEveryone":
        "Nachrichten, die mit @room alle benachrichtigen",
    "client.invitations": "Einladungen",
    "client.whenYouAreInvitedToA": "Wenn du in einen Raum eingeladen wirst",
    "client.polls": "Umfragen",
    "client.pollsStartedOrEndedInRooms":
        "Umfragen, die in Räumen und Direktnachrichten gestartet oder beendet werden",
    "client.thisRoom": "diesen Raum",
    "client.keywordCannotStartWith":
        "Ein Schlüsselwort darf nicht mit „.“ beginnen",
    "client.room": "Raum",
    "client.enterAShortcode": "Gib ein Kürzel ein.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Verwende nur Buchstaben, Ziffern, Unterstriche und Bindestriche, höchstens 100 Zeichen.",
    "client.chooseAtLeastOneUsage": "Wähle mindestens eine Verwendung.",
    "client.imageNotFound": "Bild nicht gefunden.",
    "client.noPermissionToEditPack":
        "Du hast keine Berechtigung, dieses Paket zu bearbeiten.",
    "client.invalidPowerLevels": "Ungültige Berechtigungsstufen: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "Die Berechtigungsstufe der Raumersteller kann in v12-Räumen nicht festgelegt werden",
    "client.restrictedJoinRequiresAtLeastOne":
        "Eingeschränkter Beitritt erfordert mindestens einen übergeordneten Space",
    "client.orderMustBeAtMost50":
        "Die Reihenfolge darf höchstens 50 druckbare ASCII-Zeichen enthalten (Leerzeichen bis ~)",
    "client.cannotSetSuggestedOnASpace":
        "„Empfohlen“ kann für einen Space-Eintrag ohne „via“ nicht gesetzt werden",
    "client.pollHasNoEventId": "Umfrage hat keine Ereignis-ID",
    "client.unsupportedPoll": "Nicht unterstützte Umfrage",
    "client.youCanTCloseThisPoll": "Du kannst diese Umfrage nicht beenden",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Mikrofon getrennt - zum Standardgerät gewechselt",
    "client.cameraDisconnected": "Kamera getrennt",
    "client.cameraIsDisabledInSettings":
        "Deine Kamera ist in den Einstellungen unter Sprache und Video deaktiviert",
    "client.unknownRoom": "Unbekannter Raum",
    "client.theServerRejectedItYouMay":
        "der Server hat abgelehnt - dir fehlt möglicherweise die Berechtigung, Anrufen in diesem Raum beizutreten",
    "client.callMembershipFailed":
        "Teilnahme am Anruf fehlgeschlagen: {detail}",
    "client.voiceServerRejectedTheJoin":
        "Der Sprachserver hat den Beitritt abgelehnt ({status})",
    "client.voiceCallDisconnected": "Sprachanruf getrennt",
    "client.couldNotReachCallServer":
        "Keine Verbindung zu {server}. Manche Personen in diesem Anruf sind eventuell nicht zu hören.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Dein Mikrofon scheint stumm zu sein - prüfe dein Eingabegerät",
    "client.micLostAfterBackground":
        "Dein Mikrofon wurde von einer anderen App belegt. Tippe zweimal auf Stummschalten, um es zurückzuholen.",
    "client.audioDeviceError": "Fehler des Audiogeräts: {message}",
    "client.couldnTSwitchToThatKept":
        "{what}-Wechsel fehlgeschlagen - das vorherige Gerät wird beibehalten",
    "client.couldnTSwitchToThatUsing":
        "{what}-Wechsel fehlgeschlagen - das Standardgerät wird verwendet",
    "client.couldnTSwitchToThatPick":
        "{what}-Wechsel fehlgeschlagen - wähle ein anderes Gerät",
    "client.encryptedCallsUnsupported":
        "Dieser Anruf ist Ende-zu-Ende-verschlüsselt, und dieser Browser kann Anrufmedien nicht verschlüsseln. Versuche ein aktuelles Chrome, Firefox oder Safari oder die Desktop-App.",
    "client.encryptedCallsUnsupported.app":
        "Dieser Anruf ist Ende-zu-Ende-verschlüsselt, und Zam kann Anrufmedien auf diesem Gerät nicht verschlüsseln. Aktualisiere Zam und dein System oder nimm mit einem anderen Gerät teil.",
    "client.couldNotSwitchVideoCodec":
        "Der Videocodec konnte nicht gewechselt werden",
    "client.androidShareNeedsWebView":
        "Bildschirmfreigabe in diesem Raum benötigt eine neuere Android System WebView.",
    "client.screenShareStopped": "Bildschirmfreigabe beendet.",
    "client.couldNotStartScreenShare":
        "Bildschirmfreigabe konnte nicht gestartet werden",
    "client.couldNotShareScreenAudio": "Bildschirmfreigabe läuft ohne Ton",
    "client.couldnTChangeScreenShareQuality":
        "Qualität der Bildschirmfreigabe konnte nicht geändert werden",
    "client.couldNotStartTheCameraCheck":
        "Kamera konnte nicht gestartet werden - prüfe die Berechtigungen",
    "client.couldnTApplyAudioProcessingChange":
        "Änderung der Audioverarbeitung konnte nicht angewendet werden ({error})",
    "client.deviceNounMicrophone": "Mikrofon",
    "client.deviceNounCamera": "Kamera",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck":
        "Emoji-Vergleich konnte nicht gestartet werden",
    "crypto.couldNotCancelTheVerification":
        "Verifizierung konnte nicht abgebrochen werden",
    "crypto.noCodeAvailableTheOtherSide":
        "Kein Code verfügbar - die Gegenseite kann keinen scannen.",
    "crypto.couldNotGenerateAQrCode": "QR-Code konnte nicht erzeugt werden",
    "crypto.thatCodeDoesnTMatchThis":
        "Dieser Code passt nicht zu dieser Verifizierung",
    "crypto.couldNotConfirmTheQrMatch":
        "QR-Übereinstimmung konnte nicht bestätigt werden",
    "crypto.couldNotCancelTheQrMatch":
        "QR-Übereinstimmung konnte nicht abgebrochen werden",
    "crypto.encryptionIsNotReadyOnThis":
        "Die Verschlüsselung ist in dieser Sitzung nicht bereit",
    "crypto.roomIsNotEncrypted": "Dieser Raum ist nicht verschlüsselt.",
    "crypto.roomKeyDiscarded":
        "Deine nächste Nachricht hier nutzt einen neuen Raumschlüssel, der wieder an alle Sitzungen im Raum geht.",
    "crypto.encryptionKeysUnchecked":
        "Die Verschlüsselungsschlüssel dieser Sitzung konnten nicht mit dem Server abgeglichen werden. Prüfe deine Verbindung und lade neu.",
    "crypto.encryptionKeysUnchecked.app":
        "Die Verschlüsselungsschlüssel dieser Sitzung konnten nicht mit dem Server abgeglichen werden. Prüfe deine Verbindung und starte Zam neu.",
    "crypto.encryptionDataLost":
        "Die Verschlüsselungsdaten dieser Sitzung sind verloren (Browserdaten gelöscht oder neu installiert), daher wurde sie abgemeldet, damit niemand mehr an Schlüssel verschlüsselt, die sie nicht mehr hat. Bitte melde dich erneut an.",
    "crypto.encryptionDataLost.app":
        "Die Verschlüsselungsdaten dieser Sitzung sind verloren (App-Daten gelöscht oder neu installiert), daher wurde sie abgemeldet, damit niemand mehr an Schlüssel verschlüsselt, die sie nicht mehr hat. Bitte melde dich erneut an.",
    "crypto.restoredFromVault":
        "Die Verschlüsselungsdaten wurden aus dem Speicher verloren und aus der Gerätesicherung dieses Geräts wiederhergestellt.",
    "crypto.accountApprovalCancelled":
        "Die Bestätigung auf deiner Kontoseite wurde abgebrochen.",
    "crypto.accountPasswordRequired":
        "Dieser Server benötigt dein Kontopasswort, um dies zu bestätigen.",
    "crypto.thisServerCanTConfirmEncryption":
        "Dieser Server kann die Einrichtung der Verschlüsselung nicht per Passwort bestätigen - verwende stattdessen seine Kontoseite.",
    "crypto.incorrectPassword": "Falsches Passwort",
    "crypto.failedToGenerateARecoveryKey":
        "Wiederherstellungsschlüssel konnte nicht erzeugt werden",
    "crypto.yourOldRecoveryWasResetBut":
        "Deine alte Wiederherstellung wurde zurückgesetzt, aber die Einrichtung der neuen ist fehlgeschlagen.",
    "crypto.thatKeyDoesnTMatchThis":
        "Dieser Schlüssel passt nicht zum Backup dieses Kontos auf dem Server.",
    "crypto.thatDoesnTLookLikeA":
        "Das sieht nicht nach einem gültigen Wiederherstellungsschlüssel aus. Prüfe auf Tippfehler und versuche es erneut.",
    "crypto.thisAccountHasNoRecoverySet":
        "Für dieses Konto ist noch keine Wiederherstellung eingerichtet. Richte sie zuerst in einer Sitzung ein, die deine Schlüssel hat.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Dieser Wiederherstellungsschlüssel passt nicht zu diesem Konto. Prüfe auf Tippfehler und versuche es erneut.",
    "crypto.thisAccountSRecoveryWasnT":
        "Die Wiederherstellung dieses Kontos wurde nicht mit einer Passphrase eingerichtet. Verwende stattdessen deinen Wiederherstellungsschlüssel.",
    "crypto.couldnTUseYourPassphraseOn":
        "Deine Passphrase konnte auf diesem Gerät nicht verwendet werden. Versuche stattdessen deinen Wiederherstellungsschlüssel.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Diese Passphrase passt nicht zu diesem Konto. Prüfe auf Tippfehler und versuche es erneut.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Nicht angemeldet",
    "media.failedToFetchAttachment":
        "Anhang konnte nicht abgerufen werden: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "Verschlüsselter Anhang hat eine ungültige URL",
    "media.failedToFetchEncryptedAttachment":
        "Verschlüsselter Anhang konnte nicht abgerufen werden: {status}",
    "media.uploadInterrupted":
        "Das Hochladen wurde unterbrochen. Prüfe deine Verbindung und versuche es erneut.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "Das Medium wurde von einem anderen Konto hochgeladen",
    "pluginHost.notLoggedIn": "Nicht angemeldet",
    "pluginHost.notConnected": "Nicht verbunden",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Nicht angemeldet",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions": "Doppeltipp- und Wischaktionen",
    "doubleTapReply.doubleTapAMessageToReply":
        "Tippe doppelt auf eine Nachricht, um zu antworten, zu reagieren oder zu bearbeiten, oder wische sie nach links, um zu antworten / zu bearbeiten.",
    "doubleTapReply.doubleTapYourMessages": "Doppeltipp auf eigene Nachrichten",
    "doubleTapReply.nothing": "Nichts",
    "doubleTapReply.reaction": "Reaktion",
    "doubleTapReply.reply": "Antworten",
    "doubleTapReply.edit": "Bearbeiten",
    "doubleTapReply.doubleTapOtherMessages":
        "Doppeltipp auf andere Nachrichten",
    "doubleTapReply.reactionEmoji": "Reaktions-Emoji",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Wird gesendet, wenn eine Doppeltipp-Aktion auf „Reaktion“ gesetzt ist.",
    "doubleTapReply.swipeToReplyEdit": "Wischen zum Antworten / Bearbeiten",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Wische eine Nachricht nach links, um zu antworten; wische eigene weiter, um sie zu bearbeiten.",
    "doubleTapReply.swipeDistanceToEdit": "Wischweite zum Bearbeiten",
    "doubleTapReply.swipeEditDistanceDesc":
        "Wie weit du deine eigene Nachricht nach links wischst, um sie zu bearbeiten, als Anteil der Bildschirmbreite. Kürzere Wischbewegungen antworten.",
    "doubleTapReply.failedToReact": "Reaktion fehlgeschlagen",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Aktionsnachricht senden",
    "slashFun.appendToYourMessage": "¯\\_(ツ)_/¯ an deine Nachricht anhängen",
    "slashFun.appendToYourMessage2":
        "(╯°□°)╯︵ ┻━┻ an deine Nachricht anhängen",
    "slashFun.appendToYourMessage3":
        "┬─┬ ノ( ゜-゜ノ) an deine Nachricht anhängen",
    "slashFun.appendToYourMessage4": "( ͡° ͜ʖ ͡°) an deine Nachricht anhängen",
    "slashFun.sendYourMessageAsASpoiler": "Nachricht als Spoiler senden",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Nachricht ohne Markdown-Formatierung senden",
    "slashFun.funSlashCommands": "Lustige Slash-Befehle",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Spaß-Slash-Befehle: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Textersetzung",
    "textReplacer.applyYourOwnStringOrRegex":
        "Eigene Text- oder Regex-Ersetzungen auf den Text ausgehender Nachrichten anwenden.",
    "textReplacer.replacementRules": "Ersetzungsregeln",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Werden der Reihe nach auf den Text deiner ausgehenden Nachrichten angewendet. Empfänger sehen normalen Text.",
    "textReplacer.find": "Suchen",
    "textReplacer.textOrPattern": "Text oder Muster",
    "textReplacer.replaceWith": "Ersetzen durch",
    "textReplacer.regex": "Regex",
    "textReplacer.ignoreCase": "Groß-/Kleinschreibung ignorieren",
    "previewRewriter.name": "Linkvorschau-Umleitung",
    "previewRewriter.description":
        "Linkvorschauen von einer anderen Adresse laden, z. B. von einem Spiegel einer Seite, die dein Homeserver nicht erreicht.",
    "previewRewriter.rules": "Umleitungsregeln",
    "previewRewriter.rulesDescription":
        "Der Reihe nach auf die Adresse angewendet, von der eine Vorschau geladen wird. Der Link selbst bleibt unverändert.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Nachrichtenlink-Pillen",
    "messageLinkPill.description":
        "Zeigt eingefügte Nachrichtenlinks als kompakte Pille mit dem Namen des Raums oder der Direktnachricht, auf die sie verweisen. Wenn du eine davon mit der Maus überfährst, wird die passende Vorschau hervorgehoben.",
    "messageLinkPill.viewMessage": "Nachricht anzeigen",
    "messageLinkPill.viewMessageIn": "Zitierte Nachricht in {room} anzeigen",
    "messageLinkPill.viewQuotedMessage": "Zitierte Nachricht anzeigen",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "Noch keine Plugin-Synchronisierungsdaten in deinem Konto.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Die Synchronisierungsdaten in deinem Konto sind fehlerhaft.",
    "pluginBoot.autoUpdateFailed":
        "Automatisches Update fehlgeschlagen: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "Plugin-ID stimmt nicht überein: Index nennt „{entryId}“, Manifest deklariert „{manifestId}“",
    "pluginPin.cannotInstallPluginWithIdIt":
        "Plugin „{manifestId}“ kann nicht installiert werden: Es ist ein integriertes Plugin",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "Plugin „{manifestId}“ ist bereits aus einem anderen Repository installiert",

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "Die Repo-Referenz muss eine Zeichenkette sein",
    "repo.repoReferenceCannotBeEmpty": "Die Repo-Referenz darf nicht leer sein",
    "repo.branchCannotBeEmpty": "Der Branch darf nicht leer sein",
    "repo.branchCannotContain": "Der Branch darf „..“ nicht enthalten",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Ungültige Repo-Referenz: zusätzliche Pfadsegmente (nicht /tree/<branch>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Ungültige Repo-Referenz: muss besitzer/repo sein",
    "repo.ownerCannotBeEmpty": "Der Besitzer darf nicht leer sein",
    "repo.invalidOwnerMustMatchAZa":
        "Ungültiger Besitzer: muss [A-Za-z0-9][A-Za-z0-9._-]* entsprechen",
    "repo.repoCannotBeEmpty": "Das Repo darf nicht leer sein",
    "repo.invalidRepoMustMatchAZa":
        "Ungültiges Repo: muss [A-Za-z0-9][A-Za-z0-9._-]* entsprechen",
    "repo.customRepoNeedsHttps":
        "Repos außerhalb von GitHub müssen https:// verwenden",
    "repo.invalidRepoHost": "Ungültige Serveradresse",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Gib ein Repo ein (besitzer/repo oder eine GitHub-URL).",
    "repoList.thatIsTheOfficialRepoAlready":
        "Das ist das offizielle Repo (bereits enthalten).",
    "repoList.thatRepoIsAlreadyAdded": "Dieses Repo ist bereits hinzugefügt.",
    "repoList.enterACustomRepoUrl":
        "Gib die Adresse des Repos ein, z. B. https://git.example.com/besitzer/repo.",
    "repoList.notAGithubRepo":
        "Das ist kein GitHub-Repo. Wähle „Eigener“ für andere Server.",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "GIFs konnten nicht geladen werden – versuche es erneut.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "KLIPY nicht erreichbar - versuche es erneut.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "Du kannst in diesem Raum keinen Live-Standort teilen.",
    "liveLocation.couldnTStartLiveLocation":
        "Live-Standort konnte nicht gestartet werden",
    "liveLocation.expired": "Abgelaufen",
    "liveLocation.lessThanAMinuteLeft": "weniger als eine Minute übrig",
    "liveLocation.minLeft": "noch {totalMin} Min.",
    "liveLocation.hLeft": "noch {h} Std.",
    "liveLocation.hMinLeft": "noch {h} Std. {m} Min.",
    "liveLocation.justNow": "gerade eben",
    "liveLocation.sAgo": "vor {floor} Sek.",
    "liveLocation.minAgo": "vor {floor} Min.",
    "liveLocation.hAgo": "vor {floor} Std.",
    "liveLocation.n15Minutes": "15 Minuten",
    "liveLocation.n1Hour": "1 Stunde",
    "liveLocation.n8Hours": "8 Stunden",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Senden fehlgeschlagen",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Diese Datei konnte nicht gelesen werden.",
    "settings.thatFileIsnTAValid": "Diese Datei ist keine gültige Schriftart.",
    "settings.fontCouldnTBeSavedOn":
        "Die Schriftart konnte auf diesem Gerät nicht gespeichert werden.",
    "settings.themePresetRemovedRemotely":
        'Die Designvorlage "{name}" wurde auf einem anderen Gerät gelöscht.',
    "settings.cannotSaveAPresetWithBuilt":
        "Eine Vorlage mit integriertem Namen kann nicht gespeichert werden: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "Du bist offline: Die Freigabe wurde zum Eingabefeld hinzugefügt",
    "shareInbox.sendingTheShare": "Geteilter Inhalt wird gesendet…",
    "shareInbox.couldnTSendTheShare": "Freigabe konnte nicht gesendet werden",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Zuerst wird eine andere Verifizierung abgeschlossen. Versuche es erneut.",
    "verification.waitingForTheOtherSideTo":
        "Warte auf Annahme durch die Gegenseite…",
    "verification.acceptedSettingUpTheCheck":
        "Angenommen - Prüfung wird eingerichtet…",
    "verification.verifying": "Wird verifiziert…",
    "verification.sessionVerified": "Sitzung verifiziert",
    "verification.userVerified": "Benutzer verifiziert",
    "verification.verificationCancelled": "Verifizierung abgebrochen",
    "verification.verified": "Verifiziert",
    "verification.unverified": "Nicht verifiziert",
    "verification.signedByYou": "Von dir signiert",
    "verification.notSignedByOwner": "Nicht vom Besitzer signiert",
    "verification.verifyWithAnotherDevice": "Mit anderem Gerät verifizieren",
    "verification.useAnotherDevice": "Anderes Gerät verwenden",
    "verification.couldNotSendVerificationRequest":
        "Verifizierungsanfrage konnte nicht gesendet werden",
    "verification.sessionNotKnownYet":
        "Diese Sitzung ist hier noch nicht bekannt. Warte ein paar Sekunden und versuche es erneut, oder starte die Verifizierung von der neuen Sitzung aus.",
    "verification.accountHasNoIdentity":
        "Die Cross-Signing-Schlüssel deines Kontos sind nicht auf dem Server, daher können deine anderen Sitzungen diese nicht verifizieren. Öffne Einstellungen > Sicherheit und Verschlüsselung in der Sitzung, in der du die Wiederherstellung eingerichtet hast: Wenn sie anbietet, deine Schlüssel hochzuladen, tu das. Hast du die Wiederherstellung nie eingerichtet, richte sie in einer beliebigen Sitzung ein.",
    "verification.sessionHasNoKeys":
        "Diese Sitzung hat ihre Verschlüsselungsschlüssel nicht veröffentlicht, daher kann sie weder verifiziert werden noch verschlüsselte Nachrichten empfangen. Melde sie ab und wieder an.",
    "verification.sessionKeysRejected":
        "Die Verschlüsselungsschlüssel dieser Sitzung wurden von dieser Sitzung abgelehnt. Melde sie ab und wieder an.",
    "verification.identityChanged": "Identität geändert",
    "verification.couldnTAcceptThisRequestTry":
        "Diese Anfrage konnte nicht angenommen werden. Versuche es erneut.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Die Anrufkomponente konnte nicht geladen werden. Prüfe deine Verbindung und lade die Seite dann neu.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Die Anrufkomponente konnte nicht geladen werden. Prüfe deine Verbindung und starte Zam neu, um es erneut zu versuchen.",
    "voiceCall.rejoin": "Wieder beitreten",
    "voiceCall.rejoinVoicePrompt":
        "Du warst in einem Sprachanruf in {room}. Wieder beitreten?",
    "voiceCall.rejoinVideoPrompt":
        "Du warst in einem Videoanruf in {room}. Wieder beitreten?",
    "voiceCall.couldNotJoinTheVoiceCall":
        "Dem Sprachanruf konnte nicht beigetreten werden",
    "voiceCall.joinedWithoutAMicrophone":
        "Dein Mikrofon ist nicht verfügbar - du kannst trotzdem zuhören und deinen Bildschirm teilen",
    "voiceCall.couldNotMuteYourMicrophone":
        "Dein Mikrofon konnte nicht stummgeschaltet werden",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Die Stummschaltung deines Mikrofons konnte nicht aufgehoben werden - prüfe dein Eingabegerät",
    "voiceCall.connecting": "Verbinde…",
    "voiceCall.startedSharing": "{name} teilt den Bildschirm",
    "voiceCall.watch": "Ansehen",
    "voiceCall.voiceConnected": "Sprache verbunden",
    "voiceCall.reconnecting": "Verbindung wird wiederhergestellt…",
    "voiceCall.gpuGivenUp":
        "Die Grafik ist wiederholt abgestürzt, daher ist die GPU bis zum Neustart von Zam aus und Video wird per Software kodiert.",
    "voiceCall.gpuRecovered":
        "Die Grafik wurde neu gestartet, daher hat sich der Anruf neu verbunden, damit Video weiter auf der GPU kodiert wird.",
    "voiceCall.gpuEncodeCrashed":
        "Der Grafiktreiber ist beim Kodieren deines Videos abgestürzt, daher kodiert Zam es ab jetzt in Software. Falls deine Bildschirmfreigabe beendet wurde, starte sie erneut.",
    "voiceCall.restartZam": "Zam neu starten",
    "voiceCall.youWereBannedFromThisRoom":
        "Du wurdest aus diesem Raum gebannt - Anruf beendet",
    "voiceCall.youLeftThisRoomCallEnded":
        "Du hast diesen Raum verlassen - Anruf beendet",
    "voiceCall.youWereRemovedFromThisRoom":
        "Du wurdest aus diesem Raum entfernt - Anruf beendet",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Noch keine Versionen gefunden.",
    "update.githubApiError": "GitHub-API-Fehler ({status}).",
    "update.staleBuild":
        "Diese Webversion ({current}) ist älter als die neueste Version ({latest}). Der Server holt vielleicht noch auf; bitte in ein paar Minuten erneut versuchen.",
    "update.couldNotReadTheLatestVersion":
        "Die neueste Version konnte nicht gelesen werden.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword":
        "Gib dein aktuelles Passwort ein.",
    "accountSecurity.enterANewPassword": "Gib ein neues Passwort ein.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "Das neue Passwort muss mindestens 8 Zeichen lang sein.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "Das neue Passwort muss sich vom aktuellen unterscheiden.",
    "accountSecurity.passwordsDoNotMatch":
        "Die Passwörter stimmen nicht überein.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Aus - immer benachrichtigen",
    "activeSession.n15Seconds": "15 Sekunden",
    "activeSession.n30Seconds": "30 Sekunden",
    "activeSession.n1Minute": "1 Minute",
    "activeSession.n2Minutes": "2 Minuten",
    "activeSession.n5Minutes": "5 Minuten",
    "activeSession.n10Minutes": "10 Minuten",
    "activeSession.n30Minutes": "30 Minuten",
    "activeSession.enterANumberOfMinutes": "Gib eine Anzahl von Minuten ein.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Wähle mindestens 1 Minute - für kürzere Zeiten nutze die Liste oben.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Wähle {MAX_CUSTOM_GRACE_MINUTES} Minuten (2 Stunden) oder weniger.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Mikrofon",
    "audioDevices.speaker": "Lautsprecher",
    "audioDevices.camera": "Kamera",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry":
        "Laden fehlgeschlagen · Erneut versuchen",
    "audioPlayback.clickToPlay": "Klicken zum Abspielen",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "Die Sitzung hat sich geändert, bevor der Vorgang abgeschlossen war",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Verwende eine Schriftdatei im Format .woff2, .ttf oder .otf.",
    "customFont.thatFontFileIsEmpty": "Diese Schriftdatei ist leer.",
    "customFont.fontFileIsTooLargeMax":
        "Die Schriftdatei ist zu groß (max. 10 MB).",
    "customFont.customFont": "Eigene Schriftart",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Unbekannt",
    "deviceSessions.justNow": "Gerade eben",
    "deviceSessions.desktopApp": "Desktop-App",
    "deviceSessions.on": "{client} auf {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {vor # Minute} other {vor # Minuten}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {vor # Stunde} other {vor # Stunden}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {vor # Tag} other {vor # Tagen}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Bildschirm",
    "displaySources.untitledWindow": "Unbenanntes Fenster",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Entschlüsselung nicht möglich - dir fehlen möglicherweise die Schlüssel für diese Nachricht.",
    "encryptionState.theSenderChoseNotToShare":
        "Der Absender hat entschieden, die Schlüssel für diese Nachricht nicht zu teilen.",
    "encryptionState.theSenderDidNotShareThe":
        "Der Absender hat die Schlüssel nicht geteilt, weil dieses Gerät nicht verifiziert ist. Verifiziere dieses Gerät, um solche Nachrichten zu lesen.",
    "encryptionState.senderDeviceNotCrossSigned":
        "Das Gerät des Absenders ist von seinem Besitzer nicht quersigniert, daher wird diese Nachricht ausgeblendet. Bitte ihn, diese Sitzung zu verifizieren.",
    "encryptionState.senderDeviceUnknown":
        "Diese Nachricht lässt sich keinem bekannten Gerät des Absenders zuordnen und wird daher ausgeblendet.",
    "encryptionState.senderIdentityChanged":
        "Die Identität des Absenders hat sich geändert, seit du ihn verifiziert hast, daher wird diese Nachricht ausgeblendet. Verifiziere ihn erneut, um sie zu lesen.",
    "encryptionState.historicalNoBackup":
        "Diese Nachricht wurde gesendet, bevor sich dieses Gerät angemeldet hat, und es gibt kein Schlüssel-Backup, aus dem sie wiederhergestellt werden kann.",
    "encryptionState.historicalBackupUnconfigured":
        "Diese Nachricht wurde gesendet, bevor sich dieses Gerät angemeldet hat. Gib deinen Wiederherstellungsschlüssel ein, um sie aus dem Schlüssel-Backup wiederherzustellen.",
    "encryptionState.historicalWorkingBackup":
        "Diese Nachricht wurde gesendet, bevor sich dieses Gerät angemeldet hat, und wurde in deinem Schlüssel-Backup nicht gefunden.",
    "encryptionState.historicalNotJoined":
        "Diese Nachricht wurde gesendet, als du nicht im Raum warst.",
    "encryptionState.encryptedMessage": "🔒 Verschlüsselte Nachricht",
    "encryptionState.decryptingMessage": "Nachricht wird entschlüsselt...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "Die Verschlüsselung dieser Nachricht konnte nicht vollständig verifiziert werden.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Von einem nicht verifizierten Benutzer verschlüsselt.",
    "eventShield.encryptedByADeviceNotVerified":
        "Von einem Gerät verschlüsselt, das sein Besitzer nicht verifiziert hat.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Von einem unbekannten oder gelöschten Gerät verschlüsselt.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "Die Echtheit dieser verschlüsselten Nachricht kann auf diesem Gerät nicht garantiert werden.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "Der Absender war zuvor verifiziert, hat aber seine Identität geändert.",
    "eventShield.keySharedBy":
        "{user} hat den Schlüssel zu dieser Nachricht mit dir geteilt, daher lässt sich der Absender nicht bestätigen.",
    "eventShield.theSenderDoesnTMatchThe":
        "Der Absender stimmt nicht mit dem Besitzer des Geräts überein, das diese Nachricht gesendet hat.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Ein Status braucht sowohl ein Emoji als auch Text.",
    "extendedProfile.inACall": "Im Anruf",
    "extendedProfile.inACallForMin": "Seit {minutes} Min. im Anruf",
    "extendedProfile.inACallForH": "Seit {hours} Std. im Anruf",
    "extendedProfile.other": "Sonstige",
    "extendedProfile.atMostLinks": "Höchstens {MAX_CONNECTIONS} Links.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Links müssen http-, https-, mailto- oder matrix-Adressen sein.",
    "extendedProfile.inACallForHMin":
        "Seit {hours} Std. {minutes} Min. im Anruf",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "Der Standort benötigt eine sichere Verbindung (HTTPS) - öffne die App über https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "Die Standortberechtigung wurde verweigert - prüfe die Website-Berechtigungen.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Deine Position ist nicht verfügbar (Standort aus oder kein GPS-Signal).",
    "geoErrors.timedOutGettingYourLocation":
        "Zeitüberschreitung beim Ermitteln deines Standorts.",
    "geoErrors.couldnTGetYourLocation":
        "Dein Standort konnte nicht ermittelt werden.",
    "geoErrors.locationIsnTAvailableInThis":
        "Der Standort ist in diesem Browser nicht verfügbar.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "Der Standort ist auf diesem Gerät nicht verfügbar.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Nur für Räume innerhalb eines Space verfügbar",
    "joinRules.thisRoomSVersionDoesnT":
        "Die Version dieses Raums unterstützt keinen auf einen Space beschränkten Beitritt",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Wird vorbereitet…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Dein verschlüsselter Verlauf wird abgerufen…",
    "keyBackup.restoringYourEncryptedHistory":
        "Dein verschlüsselter Verlauf wird wiederhergestellt…",
    "keyBackup.restoringOfKeys":
        "{successes} von {total} Schlüsseln werden wiederhergestellt…",
    "keyBackup.restoringInBackground":
        "Jeder Schlüssel entsperrt einen Teil deiner älteren Nachrichten. Du kannst Zam weiter nutzen: Jede geöffnete Nachricht holt ihren Schlüssel sofort, der Rest wird im Hintergrund fertig.",
    "keyBackup.restoreFailed":
        "Nicht alle Schlüssel konnten aus deinem Backup wiederhergestellt werden. Geöffnete Nachrichten holen ihre Schlüssel trotzdem.",
    "keyBackup.noEncryptedHistoryToRestore":
        "Kein verschlüsselter Verlauf zum Wiederherstellen",
    "keyBackup.restored":
        "{count, plural, one {# Schlüssel wiederhergestellt} other {# Schlüssel wiederhergestellt}}",
    "keyBackup.ofKeysRestored":
        "{imported} von {total} Schlüsseln wiederhergestellt",
    "keyBackup.notSetUp": "Nicht eingerichtet",
    "keyBackup.notTrusted": "Nicht vertrauenswürdig",
    "keyBackup.notConnected": "Nicht verbunden",
    "keyBackup.on": "An",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "Der verschlüsselte Nachrichtenverlauf wird nicht gesichert. Richte die Wiederherstellung ein, um ihn zu schützen.",
    "keyBackup.aBackupExistsOnTheServer":
        "Auf dem Server existiert ein Backup, dem diese Sitzung noch nicht vertraut.",
    "keyBackup.aBackupExistsButThisSession":
        "Es existiert ein Backup, aber diese Sitzung ist nicht damit verbunden. Gib deinen Wiederherstellungsschlüssel ein, um deinen Verlauf wiederherzustellen.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "Der Nachrichtenverlauf wird gesichert (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "Der Nachrichtenverlauf wird gesichert.",
    "keyBackup.noKeysBackedUpYet": "Noch keine Schlüssel gesichert",
    "keyBackup.backedUp":
        "{count, plural, one {# Schlüssel gesichert} other {# Schlüssel gesichert}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# Schlüssel noch hochzuladen} other {# Schlüssel noch hochzuladen}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Alles in dieser Sitzung ist gesichert",
    "keyBackup.notSet": "Nicht festgelegt",
    "keyExportSettings.exportOrImportRoomKeys":
        "Raumschlüssel exportieren oder importieren",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Mit einer Schlüsseldatei kann eine andere Matrix-App oder eine neue Sitzung deinen verschlüsselten Nachrichtenverlauf lesen. Bewahre die Datei und ihre Passphrase sicher auf: Wer beides hat, kann deine Nachrichten lesen.",
    "keyExportSettings.export": "Exportieren",
    "keyExportSettings.import": "Importieren",
    "keyExportSettings.passphrase": "Passphrase",
    "keyExportSettings.confirmPassphrase": "Passphrase bestätigen",
    "keyExportSettings.passphrasesDontMatch":
        "Die Passphrasen stimmen nicht überein",
    "keyExportSettings.exportKeys": "Schlüssel exportieren",
    "keyExportSettings.exporting": "Wird exportiert…",
    "keyExportSettings.exported":
        "{count, plural, one {# Schlüssel exportiert} other {# Schlüssel exportiert}}",
    "keyExportSettings.couldNotExportYourKeys":
        "Deine Schlüssel konnten nicht exportiert werden",
    "keyExportSettings.keyFile": "Schlüsseldatei",
    "keyExportSettings.importKeys": "Schlüssel importieren",
    "keyExportSettings.wrongPassphrase":
        "Falsche Passphrase, oder die Datei wurde verändert",
    "keyExportSettings.notAKeyFile":
        "Das ist keine Schlüsseldatei, oder sie ist beschädigt",
    "keyExportSettings.newerFormat":
        "Diese Schlüsseldatei stammt von einer neueren App und kann hier nicht gelesen werden",
    "keyExportSettings.couldNotImportTheKeys":
        "Die Schlüssel konnten nicht importiert werden",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty":
        "Das Schlüsselwort darf nicht leer sein",
    "keywordRules.keywordCannotStartWith":
        "Ein Schlüsselwort darf nicht mit „.“ beginnen",
    "keywordRules.youAlreadyHaveARuleFor":
        "Du hast bereits eine Regel für dieses Schlüsselwort",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Nachricht von {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# neue Nachricht von {sender}} other {# neue Nachrichten von {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# neue Nachricht} other {# neue Nachrichten}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Das Teilen deines Live-Standorts konnte nicht beendet werden - er ist für diesen Raum weiterhin sichtbar. Nutze „Beenden wiederholen“, um es erneut zu versuchen.",
    "liveShareStop.stopping": "Wird beendet…",
    "liveShareStop.stillSharingCouldnTStop":
        "Wird weiterhin geteilt - Beenden fehlgeschlagen",
    "liveShareStop.youReAlreadySharingYourLive":
        "Du teilst in diesem Raum bereits deinen Live-Standort.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Dein letztes Teilen des Live-Standorts hier ist noch nicht beendet - beende es über das Banner des Raums, bevor du ein neues startest.",
    "liveShareStop.stop": "Beenden",
    "liveShareStop.retryStop": "Beenden wiederholen",

    // src/lib/utils/location.ts
    "location.location": "Standort",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} von {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Nachrichten auswählen",
    "messageActionsMenu.edit": "Bearbeiten",
    "messageActionsMenu.unpin": "Lösen",
    "messageActionsMenu.pin": "Anheften",
    "messageActionsMenu.copyLink": "Nachrichtenlink kopieren",
    "messageActionsMenu.copyLinkAddress": "Linkadresse kopieren",
    "messageActionsMenu.openLink": "Link öffnen",
    "messageActionsMenu.copyImage": "Bild kopieren",
    "messageActionsMenu.saveImage": "Bild speichern",
    "messageActionsMenu.couldnTCopyImage":
        "Das Bild konnte nicht kopiert werden",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Linkadresse konnte nicht kopiert werden",
    "messageActionsMenu.viewReactions": "Reaktionen ansehen",
    "messageActionsMenu.markUnread": "Als ungelesen markieren",
    "messageActionsMenu.couldNotMarkUnread":
        "Konnte nicht als ungelesen markiert werden",
    "messageActionsMenu.report": "Melden",
    "messageSelection.count": "{count} ausgewählt",
    "messageSelection.exit": "Auswahl abbrechen",
    "messageSelection.toolbar": "Nachrichtenauswahl",
    "messageSelection.copied":
        "{count, plural, one {# Nachricht kopiert} other {# Nachrichten kopiert}}",
    "messageSelection.copyFailed":
        "Die ausgewählten Nachrichten konnten nicht kopiert werden",
    "messageSelection.confirmDelete":
        "{count, plural, one {# Nachricht löschen? Dies kann nicht rückgängig gemacht werden.} other {# Nachrichten löschen? Dies kann nicht rückgängig gemacht werden.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# davon kannst du nicht löschen, sie wird übersprungen.} other {# davon kannst du nicht löschen, sie werden übersprungen.}}",
    "messageSelection.deleted":
        "{count, plural, one {# Nachricht gelöscht} other {# Nachrichten gelöscht}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {# Nachricht konnte nicht gelöscht werden} other {# Nachrichten konnten nicht gelöscht werden}}",
    "messageSelection.skipped":
        "{count, plural, one {# Nachricht übersprungen, die du nicht löschen kannst} other {# Nachrichten übersprungen, die du nicht löschen kannst}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Systemstandard",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "Der Mikrofonzugriff ist blockiert - erlaube ihn im Browser oder in den Systemeinstellungen, um zu sprechen",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam kann das Mikrofon nicht verwenden.",
    "micErrorMessage.allowInSettings": "In den Einstellungen erlauben",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "Kein Mikrofon gefunden - schließe eines an oder wähle ein anderes Eingabegerät, um zu sprechen",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Dein Mikrofon konnte nicht geöffnet werden - möglicherweise verwendet es eine andere App",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Gib eine Berechtigungsstufe ein",
    "mutePowerLevel.mustBeAWholeNumber": "Muss eine ganze Zahl sein",
    "mutePowerLevel.useToMute": "Verwende {MUTE_POWER_LEVEL} zum Stummschalten",
    "mutePowerLevel.youCanTSetALevel":
        "Du kannst keine Stufe über deiner eigenen festlegen ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Antworten",
    "notifActions.reply2": "Antworten…",
    "notifActions.markAsRead": "Als gelesen markieren",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "hat eine Nachricht gesendet",
    "notificationPrivacy.sentAnUpdate": "hat ein Update gesendet",
    "notificationPrivacy.newMessage": "Neue Nachricht",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Benachrichtigungen sind blockiert, daher wirst du bei eingehenden Anrufen nicht benachrichtigt, wenn dieses Fenster verborgen ist. Hebe die Blockierung in deinen Systemeinstellungen auf.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Dieser Browser kann keine Anrufhinweise anzeigen, während das Fenster verborgen ist.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Dieses Gerät kann keine Anrufhinweise zeigen, wenn Zam ausgeblendet ist.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Füge eine Frage hinzu.",
    "pollContent.addAtLeastTwoOptions": "Füge mindestens zwei Optionen hinzu.",
    "pollContent.atMostOptions": "Höchstens {MAX_ANSWERS} Optionen.",
    "pollContent.invalidNumberOfSelections": "Ungültige Anzahl an Auswahlen.",
    "pollContent.thePollHasEnded": "Die Umfrage ist beendet.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Gib eine Berechtigungsstufe ein",
    "powerLevels.mustBeAWholeNumber": "Muss eine ganze Zahl sein",
    "powerLevels.mustBe0OrHigher": "Muss 0 oder höher sein",
    "powerLevels.youCanTSetALevel":
        "Du kannst keine Stufe über deiner eigenen festlegen ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "Online",
    "presence.away": "Abwesend",
    "presence.offline": "Offline",
    "presence.seenAsOnlineWhileTheApp":
        "Als online angezeigt, solange die App synchronisiert",
    "presence.shownAsIdleToOtherUsers":
        "Anderen Benutzern als abwesend angezeigt",
    "presence.doNotDisturb": "Nicht stören",
    "presence.doNotDisturbDescription":
        "Schaltet Benachrichtigungen und Anrufe auf allen deinen Geräten stumm",
    "presence.invisible": "Unsichtbar",
    "presence.invisibleHidesActivity":
        "Unsichtbar verbirgt auch deine Lesebestätigungen und dein Tippen vor anderen.",
    "presence.unsupportedByServer":
        "Dieser Homeserver unterstützt keine Anwesenheit, daher gibt es keinen Status zum Einstellen.",
    "presence.shareViaProfile": "Meinen Status über mein Profil teilen",
    "presence.shareViaProfileDescription":
        "Auf diesem Homeserver ist Anwesenheit deaktiviert. Zam kann deinen Status stattdessen in einem Profilfeld veröffentlichen. Andere Zam-Nutzer sehen ihn, ebenso jeder, der dein Profil lesen kann.",
    "presence.appearOfflineToOtherUsers":
        "Für andere Benutzer offline erscheinen",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "Dein Heimserver hat keine Benachrichtigungsregel „{label}“, daher konnte sie nicht geändert werden.",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "Dein Heimserver hat die Änderung der Benachrichtigungen „{label}“ abgelehnt.",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "Die Benachrichtigungen „{label}“ wurden auf deinem Heimserver nicht geändert.",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "Die Benachrichtigungen „{label}“ konnten nicht gespeichert werden. Prüfe deine Verbindung und versuche es erneut.",

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(keine Gateway-URL)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Gib eine Passphrase ein.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Verwende mindestens {MIN_PASSPHRASE_LENGTH} Zeichen.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Meldung konnte nicht gesendet werden",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Gib eine Adresse ein.",
    "roomAliases.addressesCannotContainSpaces":
        "Adressen dürfen keine Leerzeichen enthalten.",
    "roomAliases.addressesCannotContain":
        "Adressen dürfen „:“ nicht enthalten.",
    "roomAliases.addressesCannotContain2":
        "Adressen dürfen „#“ nicht enthalten.",
    "roomAliases.addressesCannotContainControlCharacters":
        "Adressen dürfen keine Steuerzeichen enthalten.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "Die Adresse ist zu lang (max. {MAX_ALIAS_LENGTH} Zeichen).",
    "roomAliases.thatAddressAlreadyExists": "Diese Adresse existiert bereits.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "der Server hat die Änderung abgelehnt",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "Der Raum wurde erstellt, aber das Hinzufügen zum Space ist fehlgeschlagen: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "Die Direktnachricht wurde erstellt, aber das Speichern in deiner Direktnachrichtenliste ist fehlgeschlagen: {detailSentence} Sie erscheint möglicherweise als normaler Raum, bis dies erneut versucht wird.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "Der Raum wurde erstellt, aber das Hinzufügen zum Space ist noch nicht bestätigt - es wird möglicherweise noch gespeichert. Versuche es erneut, falls der Raum nicht im Space erscheint.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "Die Direktnachricht wurde erstellt, aber das Speichern in deiner Direktnachrichtenliste ist noch nicht bestätigt - es wird möglicherweise noch gespeichert. Versuche es erneut, falls sie nicht in deiner Liste erscheint.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted":
        "Dieser Raum ist bereits verschlüsselt.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Du brauchst Berechtigungsstufe {required}, um die Verschlüsselung zu aktivieren.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "Du hast bereits eine unverschlüsselte Direktnachricht mit diesem Benutzer. Die Verschlüsselung kann nicht automatisch hinzugefügt werden - öffne sie und aktiviere sie in den Sicherheitseinstellungen des Raums.",
    "roomEncryption.enableEncryptionWarning":
        "Einmal aktiviert, kann die Verschlüsselung nicht mehr deaktiviert werden. Alle brauchen einen Client, der Verschlüsselung unterstützt, um neue Nachrichten zu lesen.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Threads",
    "roomHeaderMenu.pinnedMessages": "Angeheftete Nachrichten",
    "roomHeaderMenu.notificationsInbox": "Benachrichtigungseingang",
    "roomHeaderMenu.mediaAndFiles": "Medien und Dateien",
    "roomHeaderMenu.memberList": "Mitgliederliste",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Bild",
    "roomMedia.video": "Video",
    "roomMedia.file": "Datei",
    "roomMedia.audio": "Audio",
    "roomMedia.kb": "{toFixed} KB",
    "roomMedia.mb": "{toFixed} MB",
    "roomMedia.gb": "{toFixed} GB",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "Allgemein",
    "roomSettingsNav.access": "Zugang",
    "roomSettingsNav.security": "Sicherheit",
    "roomSettingsNav.permissions": "Berechtigungen",
    "roomSettingsNav.members": "Mitglieder",
    "roomSettingsNav.emotes": "Emotes",
    "roomSettingsNav.rooms": "Räume",
    "roomSettingsNav.mentionGroups": "Erwähnungsgruppen",
    "roomSettings.perm.mentionGroups": "Erwähnungsgruppen verwalten",
    "mentionGroups.description":
        "Wenn du @name in einer Nachricht schreibst, werden alle Mitglieder der Gruppe benachrichtigt. Gruppen, die in einem Space erstellt werden, funktionieren in jedem Raum dieses Space.",
    "mentionGroups.create": "Neue Gruppe",
    "mentionGroups.name": "Name",
    "mentionGroups.namePlaceholder": "z. B. Moderatoren",
    "mentionGroups.handle": "Erwähnen mit @{handle}",
    "mentionGroups.members": "Mitglieder",
    "mentionGroups.addMember": "Hinzufügen",
    "mentionGroups.searchMembers":
        "Mitglieder suchen oder eine Matrix-ID eingeben",
    "mentionGroups.memberCount":
        "{count, plural, one {# Mitglied} other {# Mitglieder}}",
    "mentionGroups.empty": "Noch keine Erwähnungsgruppen.",
    "mentionGroups.inheritedHeading": "Aus übergeordneten Spaces",
    "mentionGroups.inheritedFrom": "Aus {space}",
    "mentionGroups.overridden": "Von der Gruppe dieses Raums überschrieben",
    "mentionGroups.save": "Speichern",
    "mentionGroups.delete": "Löschen",
    "mentionGroups.cancel": "Abbrechen",
    "mentionGroups.edit": "Bearbeiten",
    "mentionGroups.removeMember": "{name} entfernen",
    "mentionGroups.deleteConfirm": "Die Gruppe @{handle} löschen?",
    "mentionGroups.saveFailed":
        "Die Erwähnungsgruppe konnte nicht gespeichert werden",
    "mentionGroups.deleteFailed":
        "Die Erwähnungsgruppe konnte nicht gelöscht werden",
    "mentionGroups.invalidName": "Verwende Buchstaben, Zahlen, - oder _",
    "mentionGroups.reservedName": "Dieser Name ist reserviert",
    "mentionGroups.duplicate":
        "Hier gibt es bereits eine Gruppe mit diesem Namen",
    "mentionGroups.noPermission":
        "Du darfst hier keine Erwähnungsgruppen bearbeiten.",
    "mentionGroups.suggestion":
        "Gruppe, {count, plural, one {# Mitglied} other {# Mitglieder}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Unverifizierter Raumzustand",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Einige Details dieses Raums (Rollen, Mitgliedschaften und Berechtigungen) wurden direkt vom Server abgerufen und noch nicht über die Synchronisierung bestätigt, daher können sie ungenau sein. Aktionen werden unabhängig von der Anzeige hier vom Server durchgesetzt.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "Die vom Server empfohlene Raumversion ist nicht verfügbar.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Dieser Raum hat bereits die neueste Version (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "Du hast keine Berechtigung, diesen Raum zu aktualisieren.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "In Downloads gespeichert",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Der Verschlüsselungsstatus dieses Kontos konnte nicht gelesen werden. Nichts hier ist verlässlich, bis er geladen ist - richte die Wiederherstellung noch nicht ein und setze sie nicht zurück.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "Die Verschlüsselung ist in dieser Sitzung noch nicht bereit. Lade neu, falls das anhält.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "Die Verschlüsselung ist in dieser Sitzung noch nicht bereit. Starte Zam neu, falls das so bleibt.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "Die Erlaubnisliste ist leer, wodurch allen Servern die Föderation verweigert wird.",
    "serverAcl.denyListContainsWhichBansAll":
        "Die Sperrliste enthält *, wodurch alle Server gebannt werden.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Diese Konfiguration bannt deinen eigenen Server ({ownServerName}), was die Föderation unterbricht.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Cross-Signing (E2EE)",
    "serverCapabilities.privateReadReceipts": "Private Lesebestätigungen",
    "serverCapabilities.threadedRelations": "Thread-Beziehungen",
    "serverCapabilities.spaceSummaries": "Space-Zusammenfassungen",
    "serverCapabilities.busyPresence": "Status „beschäftigt“",
    "serverCapabilities.dehydratedDevices": "Dehydrierte Geräte",
    "serverCapabilities.filterPublicRoomsByType":
        "Öffentliche Räume nach Typ filtern",
    "serverCapabilities.authenticatedMedia": "Authentifizierte Medien",
    "serverCapabilities.intentionalMentions": "Beabsichtigte Erwähnungen",
    "serverCapabilities.slidingSyncSimplified": "Sliding Sync (vereinfacht)",
    "serverCapabilities.sharedRoomsWithAUser":
        "Gemeinsame Räume mit einem Benutzer",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Konto",
    "settingsNav.securitySessions": "Sicherheit und Sitzungen",
    "settingsNav.privacySafety": "Privatsphäre und Sicherheit",
    "settingsNav.app": "App",
    "settingsNav.appearance": "Darstellung",
    "settingsNav.messagesMedia": "Nachrichten und Medien",
    "settingsNav.voiceVideo": "Sprache und Video",
    "settingsNav.emotes": "Emotes",
    "settingsNav.advanced": "Erweitert",
    "settingsNav.general": "Allgemein",
    "settingsNav.plugins": "Plugins",
    "settingsNav.server": "Server",
    "settingsNav.about": "Über",
    "settingsNav.debug": "Debug",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Anzeigename",
    "settingsSearch.avatar": "Avatar",
    "settingsSearch.presence": "Anwesenheit",
    "settingsSearch.changePassword": "Passwort ändern",
    "settingsSearch.logOut": "Abmelden",
    "settingsSearch.deactivateAccount": "Konto deaktivieren",
    "settingsSearch.sessions": "Sitzungen",
    "settingsSearch.encryptNewDirectMessages":
        "Neue Direktnachrichten verschlüsseln",
    "settingsSearch.onlySendToVerifiedDevices":
        "Nur an verifizierte Geräte senden",
    "settingsSearch.setUpRecovery": "Wiederherstellung einrichten",
    "settingsSearch.restoreMessageHistory":
        "Nachrichtenverlauf wiederherstellen",
    "settingsSearch.verifyThisSession": "Diese Sitzung verifizieren",
    "settingsSearch.rightAlignMyMessages": "Meine Nachrichten rechtsbündig",
    "settingsSearch.showWhenIAmInA": "Anzeigen, wenn ich in einem Anruf bin",
    "settingsSearch.showNameColours": "Namensfarben anzeigen",
    "settingsSearch.floatingComposer": "Schwebendes Eingabefeld",
    "settingsSearch.highlightMentions": "Erwähnungen hervorheben",
    "settingsSearch.textSize": "Textgröße",
    "settingsSearch.font": "Schriftart",
    "settingsSearch.themePresets": "Designvorlagen",
    "settingsSearch.importExportTheme": "Design importieren / exportieren",
    "settingsSearch.timeFormat": "Zeitformat",
    "settingsSearch.dateFormat": "Datumsformat",
    "settingsSearch.showMatrixIds": "Matrix-IDs anzeigen",
    "settingsSearch.showJoinEvents": "Beitritte anzeigen",
    "settingsSearch.hideReadOnlyJoins":
        "Beitritte von Personen ohne Schreibrecht ausblenden",
    "settingsSearch.showLeaveEvents": "Austritte anzeigen",
    "settingsSearch.readReceiptAvatars": "Avatare für Lesebestätigungen",
    "settingsSearch.linkPreviews": "Linkvorschauen",
    "settingsSearch.gifPickerMedia": "Medien in der GIF-Auswahl",
    "settingsSearch.linkPreviewMedia": "Medien in Linkvorschauen",
    "settingsSearch.autoplayGifVideos": "GIF-Videos automatisch abspielen",
    "settingsSearch.pauseVideosOffScreen":
        "Videos außerhalb des Bildschirms pausieren",
    "settingsSearch.sendVideosThatStreamFaster":
        "Videos senden, die schneller starten",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Fotos senden, die schneller erscheinen",
    "settingsSearch.removeLocationAndMetadata":
        "Standort und andere Metadaten aus Uploads entfernen",
    "settingsSearch.sendGifsAsGifv": "GIFs als GIF-Videos senden",
    "settingsSearch.hideRecentEmoji": "Zuletzt verwendete Emoji ausblenden",
    "settingsSearch.recentEmojiCount": "Anzahl zuletzt verwendeter Emoji",
    "settingsSearch.quickReactions": "Schnellreaktionen",
    "settingsSearch.midiSoundBank": "MIDI-Soundbank",
    "settingsSearch.holdToOpenMessageMenu":
        "Gedrückt halten für Nachrichtenmenü",
    "settingsSearch.checkSpelling": "Rechtschreibung prüfen",
    "settingsSearch.gifDefaultTab": "Standard-GIF-Tab",
    "settingsSearch.minimiseToTrayOnClose":
        "Beim Schließen in den Infobereich minimieren",
    "settingsSearch.runAtStartup": "Beim Systemstart ausführen",
    "settingsSearch.startMinimized": "Minimiert im Infobereich starten",
    "settingsSearch.proxy": "Proxy",
    "settingsSearch.reduceMotion": "Bewegung reduzieren",
    "settingsSearch.hideMutedUnread":
        "Ungelesen-Punkte bei stummgeschalteten Räumen ausblenden",
    "settingsSearch.splitHomeDms": "Direktnachrichten von Start trennen",
    "settingsSearch.homeAllRooms": "Alle Chats unter Start anzeigen",
    "settingsSearch.keepRoomListOpen": "Raumliste geöffnet lassen",
    "settingsSearch.roomListStyle": "Stil der Raumliste",
    "settingsSearch.customEmotes": "Eigene Emotes",
    "settingsSearch.pushNotificationsPermission":
        "Berechtigung für Push-Benachrichtigungen",
    "settingsSearch.notificationSound": "Benachrichtigungston",
    "settingsSearch.taskbarFlash": "Blinken der Taskleiste",
    "settingsSearch.popUpNotifications": "Pop-up-Benachrichtigungen",
    "settingsSearch.quietOnMyOtherDevices": "Auf meinen anderen Geräten leise",
    "settingsSearch.privateReadReceipts": "Private Lesebestätigungen",
    "settingsSearch.hideMessageTextInNotifications":
        "Nachrichtentext in Benachrichtigungen ausblenden",
    "settingsSearch.notificationRules": "Benachrichtigungsregeln",
    "settingsSearch.keywordHighlights": "Schlüsselwort-Hervorhebungen",
    "settingsSearch.inputDevice": "Eingabegerät",
    "settingsSearch.outputDevice": "Ausgabegerät",
    "settingsSearch.camera": "Kamera",
    "settingsSearch.noiseSuppression": "Rauschunterdrückung",
    "settingsSearch.echoCancellation": "Echounterdrückung",
    "settingsSearch.autoGainControl": "Automatische Pegelanpassung",
    "settingsSearch.normalizeVoices": "Stimmlautstärke angleichen",
    "settingsSearch.normalizeSoundboard": "Soundboard-Lautstärke angleichen",
    "settingsSearch.shareVocalCut":
        "Stimmen über geteiltem Ton verständlich halten",
    "settingsSearch.mirrorMyCamera": "Meine Kamera spiegeln",
    "settingsSearch.videoCodec": "Videocodec",
    "settingsSearch.noiseSuppressionGpu": "GPU-Beschleunigung",
    "settingsSearch.adaptiveStream": "Adaptive Videoqualität",
    "settingsSearch.callVolume": "Anruflautstärke",
    "settingsSearch.customJoinSounds": "Beitrittssounds anderer abspielen",
    "settingsSearch.yourJoinSound": "Dein Beitrittssound",
    "settingsSearch.playCallSounds": "Anruftöne abspielen",
    "settingsSearch.ringForIncomingDmCalls":
        "Bei Anrufen in Direktnachrichten klingeln",
    "settingsSearch.blockedUsers": "Blockierte Benutzer",
    "settingsSearch.hiddenStickerSenders": "Ausgeblendete Sticker-Absender",
    "settingsSearch.serverCapabilities": "Serverfähigkeiten",
    "settingsSearch.plugins": "Plugins",
    "settingsSearch.pluginRepositories": "Plugin-Repositories",
    "settingsSearch.syncPlugins": "Plugins synchronisieren",
    "settingsSearch.checkForUpdates": "Nach Updates suchen",
    "settingsSearch.clearCache": "Cache leeren",
    "settingsSearch.showAllEvents": "Alle Ereignisse anzeigen",
    "settingsSearch.orderHints": "Hinweise zur Nachrichtenreihenfolge",
    "settingsSearch.disableGallerySend": "Keine Galerien senden",
    "settingsSearch.preUploadAttachments": "Anhänge vor dem Senden hochladen",
    "settingsSearch.lowMemoryDecoding": "Fotos speichersparend dekodieren",
    "settingsSearch.stickyCallMembership": "Sticky-Anrufmitgliedschaft",
    "settingsSearch.pushDiagnostics": "Push-Diagnose",
    "settingsSearch.desktopPush": "Benachrichtigungen bei geschlossenem Zam",
    "settingsSearch.pushRoute": "Push-Weg (wer deine Pushes sehen kann)",
    "settingsSearch.pushService": "Push-Dienst (UnifiedPush / Firebase)",
    "settingsSearch.language": "Sprache",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Umfrage erstellen",
    "slashCommands.shareYourLocation": "Deinen Standort teilen",
    "slashCommands.joinARoomByAddress": "Raum per Adresse beitreten",
    "slashCommands.leaveTheCurrentRoom": "Aktuellen Raum verlassen",
    "slashCommands.inviteAUserToThisRoom": "Benutzer in diesen Raum einladen",
    "slashCommands.setTheRoomTopic": "Thema des Raums festlegen",
    "slashCommands.removeAUserFromThisRoom":
        "Benutzer aus diesem Raum entfernen",
    "slashCommands.userServerReason": "<@user:server> [Grund]",
    "slashCommands.banAUserFromThisRoom": "Benutzer aus diesem Raum bannen",
    "slashCommands.setYourDisplayName": "Deinen Anzeigenamen festlegen",
    "slashCommands.displayName": "<Anzeigename>",
    "slashCommands.setAUserSPowerLevel":
        "Berechtigungsstufe eines Benutzers festlegen",
    "slashCommands.userServerLevel": "<@user:server> [Stufe]",
    "slashCommands.resetAUserSPowerLevel":
        "Berechtigungsstufe eines Benutzers auf Standard zurücksetzen",
    "slashCommands.discardSession":
        "Für die nächste Nachricht einen neuen Raumschlüssel nutzen, falls andere deine nicht lesen können",
    "slashCommands.usage": "Verwendung: /{name} {argHint}",
    "slashCommands.usage2": "Verwendung: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Verbunden",
    "syncStatus.reconnecting": "Verbindung wird wiederhergestellt…",
    "syncStatus.connectionError": "Verbindungsfehler",
    "syncStatus.offline": "Offline",
    "syncStatus.connecting": "Verbinde…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Akzent",
    "themePalette.background": "Hintergrund",
    "themePalette.secondaryBackground": "Sekundärer Hintergrund",
    "themePalette.tertiaryBackground": "Tertiärer Hintergrund",
    "themePalette.hoverBackground": "Hover-Hintergrund",
    "themePalette.selectedBackground": "Auswahl-Hintergrund",
    "themePalette.primaryText": "Primärer Text",
    "themePalette.secondaryText": "Sekundärer Text",
    "themePalette.mutedText": "Gedämpfter Text",
    "themePalette.danger": "Gefahr",
    "themePalette.positive": "Positiv",
    "themePalette.mentionHighlight": "Hervorhebung von Erwähnungen",
    "themePalette.link": "Link",
    "themePalette.warning": "Warnung",
    "themePalette.onlineStatus": "Status online",
    "themePalette.idleStatus": "Status abwesend",
    "themePalette.doNotDisturbStatus": "Status nicht stören",
    "themePalette.offlineStatus": "Status offline",
    "themePalette.divider": "Trennlinie",
    "themePalette.spoilerBackground": "Spoiler-Hintergrund",
    "themePalette.ownMessageBubble": "Blase eigener Nachrichten",
    "themePalette.primaryTextOnBackground": "Primärer Text auf Hintergrund",
    "themePalette.secondaryTextOnBackground": "Sekundärer Text auf Hintergrund",
    "themePalette.mutedTextOnTertiaryBackground":
        "Gedämpfter Text auf tertiärem Hintergrund",
    "themePalette.whiteTextOnAccentButtons":
        "Weißer Text auf Akzent-Schaltflächen",
    "themePalette.whiteTextOnDangerButtons":
        "Weißer Text auf Gefahr-Schaltflächen",
    "themePalette.whiteTextOnOwnBubble": "Weißer Text auf eigener Blase",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (Kopie)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(keine Vorschau)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "Du hast keine Berechtigung, Personen in diesen Raum einzuladen.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Dein Heimserver hat keinen Identitätsserver, daher sind E-Mail-Einladungen nicht verfügbar.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Gestern um {time}",
    "timeFormat.today": "Heute",
    "timeFormat.yesterday": "Gestern",
    "timeFormat.separatorDatePattern": "EEEE, d. MMMM yyyy",
    "timeFormat.monthDayPattern": "d. MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Suche nach Updates…",
    "updateStatus.youReOnTheLatestVersion":
        "Du verwendest die neueste Version{versionSuffix}",
    "updateStatus.checkForUpdates": "Nach Updates suchen",
    "updateStatus.updateAvailable": "Update verfügbar{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "Update{versionSuffix} wurde beim letzten Mal nicht installiert",
    "updateStatus.downloadInstall": "Herunterladen und installieren",
    "updateStatus.downloadingV": "v{version} wird heruntergeladen",
    "updateStatus.downloadingUpdate": "Update wird heruntergeladen",
    "updateStatus.updateReadyInstall":
        "Update bereit{versionSuffix} - Installieren",
    "updateStatus.install": "Installieren",
    "updateStatus.updateReadyRestartToApply":
        "Update bereit{versionSuffix} - zum Anwenden neu starten",
    "updateStatus.restartToApply": "Zum Anwenden neu starten",
    "updateStatus.reopenToApply":
        "Update installiert{versionSuffix}. Beende Zam und öffne es erneut, um es abzuschließen",
    "updateStatus.updateReadyReloadToApply":
        "Update bereit{versionSuffix} - zum Anwenden neu laden",
    "updateStatus.reloadToApply": "Zum Anwenden neu laden",
    "updateStatus.aNewVersionIsAvailable":
        "Eine neue Version ist verfügbar{versionSuffix}",
    "updateStatus.openReleasePage": "Versionsseite öffnen",
    "updateStatus.flatpakManualUpdate":
        "Update verfügbar{versionSuffix}. Installiere es über deine Softwareverwaltung oder mit flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Update verfügbar{versionSuffix}. Es braucht neue Berechtigungen, die Flatpak nur über deine Softwareverwaltung oder flatpak update vergibt",
    "updateStatus.flatpakUpdateDeclined":
        "Update verfügbar{versionSuffix}. Automatische Flatpak-Updates wurden abgelehnt, installiere es über deine Softwareverwaltung oder mit flatpak update",
    "updateStatus.flatpakNoPortal":
        "Update verfügbar{versionSuffix}. Diese Flatpak-Version kann Apps nicht selbst aktualisieren; installiere es über deine Softwareverwaltung oder mit flatpak update",
    "updateStatus.packageManagerUpdate":
        "Update verfügbar{versionSuffix}. Aktualisiere es mit {manager}",
    "updateStatus.updateCheckFailed": "Updateprüfung fehlgeschlagen",
    "updateStatus.checkForUpdatesToInstallThe":
        "Suche nach Updates, um die neueste Version zu installieren.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} MB",
    "uploadLimits.kb": "{round} KB",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "„{fileName}“ überschreitet das Upload-Limit des Servers ({formatByteLimit})",

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Verifizierungsanfrage gesendet",
    "verificationMessage.waitingForThemToAccept": "Warte auf Annahme…",
    "verificationMessage.noLongerPending": "Nicht mehr ausstehend",
    "verificationMessage.wantsToVerify": "{senderName} möchte verifizieren",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Vergleiche Emojis, um zu bestätigen, dass es wirklich diese Person ist",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} hat eine Verifizierungsanfrage gesendet",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Verschlüsselung wird geprüft…",
    "verificationStatus.encryptionUnavailable":
        "Verschlüsselung nicht verfügbar",
    "verificationStatus.statusUnavailable": "Status nicht verfügbar",
    "verificationStatus.verified": "Verifiziert",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Diese Sitzung ist verifiziert und die Verschlüsselung ist vollständig eingerichtet.",
    "verificationStatus.notSetUp": "Nicht eingerichtet",
    "verificationStatus.recoveryNotSetUp": "Wiederherstellung fehlt",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Richte die Verschlüsselung ein, um deine Nachrichten auf allen Geräten zu schützen.",
    "verificationStatus.setUp": "Einrichten",
    "verificationStatus.encryptionSetupIncomplete":
        "Einrichtung der Verschlüsselung unvollständig",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Diese Sitzung ist verifiziert, aber die Einrichtung der Verschlüsselung ist unvollständig.",
    "verificationStatus.finishSetup": "Einrichtung abschließen",
    "verificationStatus.unverified": "Nicht verifiziert",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Diese Sitzung ist noch nicht verifiziert.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Link kopiert",

    // src/routes/+page.svelte
    "rootPage.storageWipedSessionRecovered":
        "Dein Browser hat den Speicher von Zam zurückgesetzt, vermutlich weil der Datenträger voll war. Deine Anmeldung wurde wiederhergestellt, aber einige Einstellungen sind eventuell wieder auf den Standardwerten.",
    "rootPage.storageWipedSessionRecovered.app":
        "Der Speicher von Zam wurde zurückgesetzt, wahrscheinlich weil der Datenträger voll war. Deine Anmeldung wurde wiederhergestellt, aber einige Einstellungen stehen eventuell wieder auf Standard.",
    "rootPage.sessionOpenInAnotherTab":
        "Diese Sitzung ist in einem anderen Tab geöffnet. Dieser Tab macht weiter, sobald der andere geschlossen wird.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Diese Sitzung ist in einem anderen Zam-Fenster geöffnet. Dieses hier macht weiter, sobald das andere geschlossen wird.",
    "rootPage.failedToReconnectPleaseLogIn":
        "Erneute Verbindung fehlgeschlagen. Bitte melde dich erneut an.",
    "rootPage.signedInButSyncingCouldNot":
        "Angemeldet, aber die Synchronisierung konnte nicht starten. Bitte versuche es erneut.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.",

    // ownStatus
    "ownStatus.profileField": "Profilfeld {key}",
    "ownStatus.theServerStillHas": "Der Server hat noch: {leftovers}",
    "ownStatus.statusClearedButPresenceRemains":
        "Status gelöscht, aber der Server zeigt noch die Anwesenheitsnachricht „{presenceLeft}“. Sie wird wahrscheinlich von einer anderen Sitzung dieses Kontos gesetzt (andere App oder anderer Client) - lösche sie dort oder melde diese Sitzung ab.",

    // MSC2545 sharing, typing indicators, layout heading
    "appearanceSettings.layout": "Layout",
    "privacySafetySettings.editHistory": "Bearbeitungsverlauf",
    "privacySafetySettings.editHistoryFull": "Vollständigen Verlauf behalten",
    "privacySafetySettings.editHistoryLatest":
        "Nur die neueste Bearbeitung behalten",
    "privacySafetySettings.editHistoryHidden": "Auch das Original verbergen",
    "privacySafetySettings.editHistoryFullHint":
        "Frühere Versionen einer bearbeiteten Nachricht bleiben sichtbar.",
    "privacySafetySettings.editHistoryLatestHint":
        "Frühere Versionen werden nach jeder Bearbeitung gelöscht.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Sendet zuerst einen Platzhalter "_" und bearbeitet dann den echten Text. Andere Apps zeigen jede Nachricht als bearbeitet an, und ihre Benachrichtigungen können "_" anzeigen.',
    "hiddenHistory.editFailed":
        "Der Text einer Nachricht konnte nicht gesendet werden, daher wurde die Nachricht entfernt.",
    "hiddenHistory.copyText": "Text kopieren",
    "privacySafetySettings.sendTypingIndicators": "Schreibanzeige senden",
    "privacySafetySettings.indexEncryptedRooms":
        "Verschlüsselte Räume auf diesem Gerät indexieren",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Macht sie durchsuchbar. Ausschalten löscht die Kopie.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Hintergrund-Indizierung bei getakteten Verbindungen pausieren",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Wartet bei mobilen Daten oder Datensparmodus auf WLAN",
    "privacySafetySettings.letOthersInARoomSee":
        "Andere im Raum sehen, wenn du tippst",
    "imagePackEditor.failedToUpdatePack":
        "Paket konnte nicht aktualisiert werden",
    "imagePackEditor.addToMine": "Zu meinen hinzufügen",
    "imagePackEditor.addAllToMyPack":
        "Alle Bilder dieses Pakets in dein eigenes Paket kopieren",
    "imagePackEditor.addImageToMyPack":
        "Dieses Bild in dein eigenes Paket kopieren",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {# Bild zu deinem Paket hinzugefügt.} other {# Bilder zu deinem Paket hinzugefügt.}}",
    "imagePackEditor.alreadyInYourPack": "Bereits in deinem Paket.",
    "imagePackEditor.editDetails": "Details bearbeiten",
    "imagePackEditor.deletePack": "Paket löschen",
    "imagePackEditor.removeImageDetail":
        "Es verschwindet für alle, die dieses Paket verwenden. In bereits gesendeten Nachrichten wird es weiterhin angezeigt.",
    "imagePackEditor.deletePackDetail":
        "Das Paket und alle seine Bilder werden gelöscht.",
    "imagePackEditor.useInAllRooms": "In allen meinen Räumen verwenden",
    "imagePackEditor.useInAllRoomsHint":
        "Die Emojis und Sticker erscheinen überall, wo du chattest.",
    "imagePackEditor.attribution": "Quelle: {value}",
    "imagePackEditor.attributionPlaceholder": "Quelle / Urheber (optional)",
    "imagePackEditor.uploadPackAvatar": "Paketsymbol hochladen",
    "imagePackEditor.removePackAvatar": "Symbol entfernen",
    "imagePackEditor.avatarReady":
        "Symbol hochgeladen, zum Übernehmen speichern.",
    "sharedPackSettings.yourPackDetails": "Details deines Pakets",
    "sharedPackSettings.enabledEverywhere": "In allen Räumen aktivierte Pakete",
    "sharedPackSettings.enabledEverywhereHint":
        "Pakete aus Räumen, in denen du bist, können in jedem Raum verwendet werden, nicht nur im Raum, dem sie gehören. Wenn du den :Namen: eines Emojis eingibst und sendest, wird sein Paket aktiviert.",
    "sharedPackSettings.autoEnabled":
        "Paket in allen deinen Räumen aktiviert: {name}",
    "sharedPackSettings.undo": "Rückgängig",
    "sharedPackSettings.availableInYourRooms": "Pakete in deinen Räumen",
    "sharedPackSettings.searchPacks": "Pakete suchen",
    "sharedPackSettings.noPacksFound": "Keine Pakete gefunden",
    "sharedPackSettings.noneEnabled": "Keine Pakete in allen Räumen aktiviert",
    "sharedPackSettings.enable": "Überall verwenden",
    "sharedPackSettings.disable": "Nicht mehr überall verwenden",
    "sharedPackSettings.remove": "Entfernen",
    "sharedPackSettings.unavailable":
        "Nicht verfügbar: du bist nicht mehr in {room} oder das Paket wurde entfernt",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# Bild} other {# Bilder}}",
    "sharedPackSettings.failedToSave": "Speichern fehlgeschlagen",
    // Not translated yet; shown in English.
    "callParticipantMenu.shareVolume": "Freigabe-Lautstärke",
    "screenShareQualityChips.bitrateUpTo": "Bis zu",
    "callParticipantMenu.muteShare": "Bildschirmübertragung stummschalten",
    "screenShareQualityChips.bitrateCapHint":
        "Eine Obergrenze, kein Ziel: Die Freigabe nutzt nur, was das Bild braucht und deine Verbindung schafft, bis zu diesem Wert.",
    "screenShareQualityChips.bitrateAuto": "Automatisch",
    "screenShareQualityChips.bitrateAutoHint":
        "Ohne Grenze: Die Freigabe sendet, was Ihre Verbindung gerade trägt, und drosselt, wenn sie voll wird oder ein Zuschauer zurückfällt.",
    "screenShareQualityChips.bitrateAutoNow":
        "Ihr Upload schafft gerade etwa {upload}.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Ihr Upload wird live verfolgt, während Sie Video senden.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Auf die von Ihnen eingegebene Upload-Geschwindigkeit begrenzt, {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Optional. Geben Sie Ihre Upload-Geschwindigkeit ein, um die Freigabe darunter zu halten; leer lassen, um der Verbindung zu folgen.",
    "screenShareQualityChips.uploadOverride": "Upload-Geschwindigkeit (Mbit/s)",
    "screenShareQualityChips.uploadOverrideAuto": "Automatisch",
    "voiceAudioSettings.cannotWatch": "Video, das ich nicht sehen kann",
    "voiceAudioSettings.cannotWatchHint":
        "Wähle die Codecs, die auf diesem Gerät nichts (oder ein schwarzes Bild) zeigen. Andere im Anruf senden dir dann stattdessen H.264. Zam trägt sie auch selbst ein, wenn ein Stream ankommt und nie decodiert wird.",
    "client.codecCouldNotBeDecoded":
        "Dieses Gerät kann {codec}-Video nicht decodieren. Stattdessen wird H.264 angefordert.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Nachricht gelöscht",
    "messageEmbed.inRoom": "in {room}",
    "messageEmbed.jumpToMessage": "Zur verlinkten Nachricht springen:",

    // Rich presence: Discord restart and stand-in process
    "richPresence.hostNeedsPermission":
        "Die Flatpak-Sandbox kann andere Programme nicht steuern. Damit Zam das tun kann, führe diesen Befehl aus und starte Zam danach neu:",
    "richPresence.viaScan": "Prozess-Scan",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Medienplayer",
    "richPresence.viaPlugin": "Plugin",
    "richPresence.viaWidget": "Matrix-Widget",
    "richPresence.widgetsTitle": "Matrix-Widgets",
    "richPresence.widgetsToggle": "Das geöffnete Widget teilen",
    "richPresence.widgetsHint": "Zeigt den Namen des Widgets, nie den Raum",
    "richPresence.widget.details": "Verwendet ein Widget",
    "richPresence.media": "Medienwiedergabe melden",
    "richPresence.mediaHint":
        "Musik und Videos. Player unten einzeln abschaltbar.",
    "richPresence.mediaFailed":
        "Medienwiedergabe konnte nicht gelesen werden: {error}",
    "richPresence.fake": "Discord als laufend vortäuschen",
    "richPresence.fakeHint":
        "Manche Apps teilen nur, wenn Discord zu laufen scheint",
    "richPresence.fakeFailed": "Konnte nicht gestartet werden: {error}",
    "richPresence.discordFirst":
        "Discord wurde vor Zam gestartet, daher melden Apps an Discord und Zam sieht sie nicht.",
    "richPresence.restartDiscord": "Discord neu starten",
    "richPresence.restartDiscordTitle": "Discord neu starten?",
    "richPresence.restartDiscordBody":
        "Discord wird geschlossen und wieder geöffnet, wodurch ein laufender Anruf oder Stream beendet wird. Zam übernimmt den ersten Platz, damit Apps an Zam melden, und leitet deren Meldungen an Discord weiter.",
    "richPresence.restartDiscordFailed":
        "Discord konnte nicht neu gestartet werden: {error}",
    "richPresence.autoRestart": "Discord automatisch neu starten",
    "richPresence.autoRestartHint":
        "Einmal pro Zam-Start. Beendet Discord-Anrufe und Streams.",
    "gpuDebug.memoryReport": "Speicherbericht",
    "gpuDebug.memoryReportHint":
        "Schlüsselt den Speicher auf, den die Prozesse von Zam belegen, einschließlich des Videospeichers im GPU-Prozess, und zeigt, was ihn hält. Miss, während der Bildschirm das Problem zeigt, und kopiere den Bericht dann in einen Fehlerbericht.",
    "gpuDebug.repaint": "Neu zeichnen",
    "gpuDebug.repaintHint":
        "Zeichnet das Fenster neu, wenn etwas falsch aussieht. Anrufe laufen weiter.",
    "gpuDebug.memoryMeasure": "Messen",
    "gpuDebug.memoryMeasuring": "Wird gemessen…",
    "gpuDebug.memoryRecord": "Speicher über die Zeit aufzeichnen",
    "gpuDebug.memoryRecordHint":
        "Läuft auch bei geschlossenen Einstellungen. Speichert eine CSV.",
    "gpuDebug.memoryRecordInterval": "Intervall",
    "gpuDebug.memoryRecordEvery": "Alle {seconds} s",
    "gpuDebug.memoryRecordStart": "Aufzeichnen",
    "gpuDebug.memoryRecordStop": "Stopp",
    "gpuDebug.memoryRecordStatus": "{count} Messungen über {elapsed}",
    "gpuDebug.memoryRecordCsv": "CSV speichern",
    "richPresence.heading": "Rich Presence",
    "richPresence.share": "Teilen, was du gerade tust",
    "richPresence.shareHint":
        "Von Apps auf diesem Computer. Unten einzeln abschaltbar.",
    "richPresence.arrpc": "Apps, die Discord Rich Presence verwenden",
    "richPresence.arrpcHint":
        "Funktioniert am besten, wenn Discord geschlossen ist",
    "richPresence.scan": "Spiele erkennen",
    "richPresence.scanHint": "Prüft alle paar Sekunden die laufenden Programme",
    "richPresence.scanNeedsPermission":
        "Die Flatpak-Sandbox kann andere Programme nicht sehen. Damit Zam nach Spielen suchen kann, führe diesen Befehl aus und starte Zam danach neu:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Konnte nicht nach Spielen suchen: {error}",
    "richPresence.socket": "Lauscht auch auf {path}.",
    "richPresence.arrpcNeedsShare": "Schalte zuerst das Teilen ein.",
    "richPresence.listening": "Lauscht auf Apps an Port {port}.",
    "richPresence.listenFailed":
        "Lauschen konnte nicht gestartet werden: {error}",
    "richPresence.arrpcFailed": "arRPC konnte nicht gestartet werden: {error}",
    "richPresence.publishFailed":
        "Dein Profil konnte nicht aktualisiert werden.",
    "richPresence.gameList": "Spieleliste: {count} Spiele, aktualisiert {when}",
    "richPresence.gameListDownloading":
        "Spieleliste wird von Discord heruntergeladen…",
    "richPresence.gameListFailed":
        "Spieleliste konnte nicht heruntergeladen werden: {error}",
    "richPresence.addedGames": "Registrierte Spiele",
    "richPresence.addedGamesHint":
        "Laufend gefundene Spiele, Apps und Medienplayer sowie Programme, die du selbst hinzufügst. Jedes ist standardmäßig auf deinem Profil erlaubt; schalte die aus, die du nicht möchtest. Spiele werden nur gefunden, solange „Spiele erkennen“ an ist, und Medienplayer nur, solange „Medienwiedergabe melden“ an ist.",
    "richPresence.addGame": "Spiel hinzufügen",
    "richPresence.pickProgram": "Laufendes Programm auswählen",
    "richPresence.searchPrograms": "Laufende Programme durchsuchen",
    "richPresence.noPrograms": "Keine laufenden Programme gefunden.",
    "richPresence.gameName": "Auf deinem Profil angezeigter Name",
    "richPresence.refreshPrograms": "Aktualisieren",
    "richPresence.lastPlayed": "Zuletzt gespielt {when}",
    "richPresence.neverPlayed": "Noch nicht gespielt",
    "richPresence.apps": "Apps",
    "richPresence.noApps":
        "Noch keine App hat etwas gemeldet. Apps, die es tun, erscheinen hier und sind erlaubt, bis du sie ausschaltest.",
    "richPresence.allowApp": "{name} erlauben",
    "richPresence.forgetApp": "{name} vergessen",
    "richPresence.forget": "Vergessen",
    "richPresence.viaDiscord": "Spiel oder Discord Rich Presence",
    "richPresence.viaMatrix": "Matrix-App",
    "richPresence.blocked": "Blockiert",
    "richPresence.allowed": "Erlaubt",
    "richPresenceCard.playing": "Spielt {name}",
    "richPresence.sharingTitle": "Auf deinem Profil sichtbar",
    "richPresenceCard.listening": "Hört {name}",
    "richPresenceCard.elapsed": "{time} vergangen",
    "richPresenceCard.remaining": "noch {time}",
    "richPresenceCard.openLinkTitle": "Diesen Link öffnen?",
    "richPresenceCard.openLinkBody":
        "{name} möchte diese Adresse in deinem Browser öffnen:",
    "richPresenceCard.openidWarning":
        "Dieser Link enthält außerdem ein OpenID-Token für dein Matrix-Konto. Die Seite kann damit deine Matrix-ID und deinen Homeserver erfahren und sieht deine IP-Adresse.",
    "richPresenceCard.open": "Öffnen",
    "richPresenceCard.openFailed":
        "Es konnte kein OpenID-Token abgerufen werden.",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Raumrichtlinien",
    "roomInfo.policyServer": "Richtlinienserver: {server}",
    "roomInfo.aclBlocked": "Gesperrte Server: {servers}",
    "roomInfo.aclOnly": "Nur diese Server: {servers}",
    "roomInfo.aclNoneAllowed": "Keine Server sind erlaubt",
    "roomInfo.aclIpBlocked": "Server mit IP-Adresse gesperrt",
    "roomList.clickAgainToLeaveLastMember":
        "Du bist das einzige Mitglied, daher kann niemand mehr beitreten, nachdem du gehst. Klicke erneut, um zu gehen",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Du bist das einzige Mitglied, daher kann niemand mehr diesem Space beitreten, nachdem du gehst. Klicke erneut, um zu gehen",
    "userProfileCard.editProfile": "Profil bearbeiten",
    "composerActionsMenu.camera": "Kamera",
    "composerActionsMenu.recordVideo": "Video aufnehmen",
    "composerActionsMenu.photosAndVideos": "Fotos & Videos",
    "composerActionsMenu.files": "Dateien",
    "composerActionsMenu.more": "Weitere Aktionen",
    "gallery.allowTitle": "Deine Fotos direkt hier",
    "gallery.allowBody":
        "Erlaube den Zugriff auf deine Fotos und Videos, um sie anzuhängen, ohne den Chat zu verlassen.",
    "gallery.allow": "Zugriff erlauben",
    "gallery.openSettings": "Einstellungen öffnen",
    "gallery.limited": "Nur die von dir ausgewählten Fotos werden angezeigt.",
    "gallery.change": "Ändern",
    "gallery.empty": "Keine Fotos oder Videos",
    "gallery.loadFailed": "Deine Fotos konnten nicht geladen werden",
    "gallery.readFailed": "{name} konnte nicht angehängt werden",
    "settingsSearch.richPresence": "Rich Presence",
    "messageActionsMenu.copyText": "Nachrichtentext kopieren",
    "messageActionsMenu.textCopied": "Nachrichtentext kopiert",
    "messageActionsMenu.couldnTCopyText":
        "Nachrichtentext konnte nicht kopiert werden",
    "roomSettings.readReceipts": "Lesebestätigungen",
    "roomSettings.readReceiptsRoomHelp":
        "Lege fest, ob andere Mitglieder sehen können, welche Nachrichten du in diesem Raum gelesen hast.",
    "roomSettings.readReceiptsSpaceHelp":
        "Lege fest, ob andere Mitglieder sehen können, welche Nachrichten du in diesem Space und seinen Räumen gelesen hast. Die Einstellung eines Raums hat Vorrang.",
    "roomSettings.readReceiptsDefaultShare":
        "Richtet sich nach deinen Datenschutzeinstellungen, derzeit für andere sichtbar",
    "roomSettings.readReceiptsDefaultHide":
        "Richtet sich nach deinen Datenschutzeinstellungen, derzeit für andere verborgen",
    "roomSettings.readReceiptsShare": "Meine Lesebestätigungen teilen",
    "roomSettings.readReceiptsShareDesc":
        "Andere können sehen, welche Nachrichten du gelesen hast.",
    "roomSettings.readReceiptsHide": "Meine Lesebestätigungen verbergen",
    "roomSettings.readReceiptsHideDesc":
        "Dein Ungelesen-Status wird weiterhin synchronisiert, aber andere können nicht sehen, was du gelesen hast.",
    "richPresence.steam": "Steam Rich Presence",
    "richPresence.steamHint":
        "Zeige das Steam-Spiel, das du spielst, zusammen mit seinem Rich-Presence-Status, etwa Karte oder Modus. Dafür wird Steams lokaler Debugging-Port aktiviert, der nur auf diesem Computer lauscht. Steam muss einmal neu gestartet werden, damit es wirksam wird.",
    "richPresence.steamConnected": "Mit Steam verbunden.",
    "richPresence.steamNeedsRestart":
        "Steams Debugging-Port ist noch nicht geöffnet. Starte Steam neu, um ihn zu öffnen.",
    "richPresence.steamNotRunning":
        "Steam läuft nicht. Starte es, dann verbindet sich Zam automatisch.",
    "richPresence.restartSteam": "Steam neu starten",
    "richPresence.restartSteamTitle": "Steam neu starten?",
    "richPresence.restartSteamBody":
        "Steam wird geschlossen und wieder gestartet. Spiele, die über Steam gestartet wurden, können dabei ebenfalls beendet werden.",
    "richPresence.restartSteamFailed":
        "Steam konnte nicht neu gestartet werden: {error}",
    "richPresence.steamEnableFailed":
        "Steams Debugging-Port konnte nicht aktiviert werden: {error}",
    "richPresence.steamDisableFailed":
        "Steams Debugging-Port konnte nicht deaktiviert werden: {error}",
    "richPresence.steamUacCancelled":
        "Windows hat nach Administratorrechten gefragt, und sie wurden nicht erteilt, daher wurde nichts geändert.",
    "richPresence.steamFailed": "Steam Rich Presence fehlgeschlagen: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining":
        "Dieser Anruf verbindet dich direkt mit anderen",
    "meshConsent.titleNewcomer":
        "Jemand in diesem Anruf ist nur direkt erreichbar",
    "meshConsent.noCallServer":
        "Dein Homeserver hat keinen Anrufserver, daher gehen Audio, Video und Bildschirmfreigabe direkt von deinem Gerät zu jeder Person im Anruf.",
    "meshConsent.someoneWithoutCallServer":
        "Jemand in diesem Anruf ist auf einem Homeserver ohne Anrufserver. Um diese Person zu hören und zu sehen, verbindet sich dein Gerät direkt mit ihrem.",
    "meshConsent.ipVisible":
        "Dein Homeserver hat keinen Relay-Server (TURN), daher können alle, mit denen du direkt verbunden wirst, deine IP-Adresse sehen, die ungefähr deinen Standort verraten kann.",
    "meshConsent.relayed":
        "Die Verbindung läuft über den Relay-Server deines Homeservers: Die anderen sehen dessen Adresse, nicht deine IP-Adresse. Kann das Relay jemanden nicht erreichen, verbindest du dich direkt mit dieser Person, die dann deine IP-Adresse sieht. Um das zu verhindern, aktiviere „Relay-Server für Peer-to-Peer-Anrufe verlangen“ in den Einstellungen unter Sprache und Video.",
    "meshConsent.relayRequired":
        "„Relay-Server für Peer-to-Peer-Anrufe verlangen“ ist aktiviert, aber dein Homeserver hat keinen Relay-Server (TURN), daher kann keine Verbindung hergestellt werden. Schalte es in den Einstellungen unter Sprache und Video aus, um dich direkt zu verbinden.",
    "meshConsent.titleFileTransfer":
        "Diese Dateiübertragung verbindet dich direkt mit der anderen Person",
    "meshConsent.fileTransferDirect":
        "Dein Homeserver oder der der anderen Person hat keinen Anrufserver, daher geht die Datei direkt von einem Gerät zum anderen.",
    "meshConsent.join": "Beitreten",
    "meshConsent.connectDirectly": "Direkt verbinden",
    "meshConsent.joinWithoutThem": "Ohne sie beitreten",
    "meshConsent.notNow": "Nicht jetzt",
    "meshConsent.titlePluginPublish": "Diesem Anruf über {label} beitreten?",
    "meshConsent.titlePluginReceive": "Jemand in diesem Anruf nutzt {label}",
    "meshConsent.pluginPublish":
        "Dein Audio, Video und deine Bildschirmübertragung laufen über {label}, eine Übertragungsart, die ein Plugin hinzufügt. Nur Personen, deren Zam dasselbe Plugin hat, können dich hören und sehen.",
    "meshConsent.pluginReceive":
        "Jemand in diesem Anruf sendet Audio und Video über {label}, das ein Plugin hinzufügt. Um diese Person zu hören und zu sehen, nutzt Zam es ebenfalls.",
    "meshConsent.pluginIpVisible":
        "Personen, die du über {label} erreichst, können deine IP-Adresse sehen, die ungefähr verraten kann, wo du bist.",
    "meshConsent.pluginIpHidden":
        "{label} zeigt den Personen am anderen Ende deine IP-Adresse nicht.",
    "meshConsent.pluginThirdParty":
        "Deine Anrufmedien laufen außerdem über {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Ohne beitreten",
    "meshConsent.usePlugin": "{label} verwenden",
    "voiceCall.pluginTransportGone":
        "{label} wurde beendet, daher hört und sieht dich in diesem Anruf niemand, bis du erneut beitrittst.",
    "voiceCall.pluginTransportFailed":
        "{label} konnte für diesen Anruf nicht starten.",
    "voiceCall.meshNeedsTurn":
        "„Relay-Server für Peer-to-Peer-Anrufe verlangen“ ist aktiviert, aber dein Homeserver hat keinen Relay-Server (TURN). Schalte es in den Einstellungen unter Sprache und Video aus, um beizutreten.",
    "voiceAudioSettings.meshRelayOnly":
        "Relay-Server für Peer-to-Peer-Anrufe verlangen",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Verbirgt deine IP vor anderen. Ohne Relay keine Verbindung.",
    "voiceCall.meshPeerUnreachable":
        "Jemand in diesem Anruf ist nur direkt erreichbar, aber ein Relay-Server wird verlangt und dein Homeserver hat keinen (TURN). Du wirst diese Person daher nicht hören.",
    "meshConsent.usePublicStun": "Einen öffentlichen STUN-Server verwenden.",
    "meshConsent.usePublicStunHint":
        "Dein Homeserver hat keinen Server, der Verbindungen durch Heimrouter unterstützt, daher scheitern die meisten direkten Verbindungen ohne einen solchen. Cloudflares STUN-Server würde deine IP-Adresse erfahren, aber nichts über den Anruf.",
    "voiceAudioSettings.meshPublicStun":
        "Einen öffentlichen STUN-Server verwenden",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare sieht deine IP, nie den Anruf. Nur ohne eigenen Server.",
    "settingsSearch.meshPublicStun": "Einen öffentlichen STUN-Server verwenden",
    "voiceCall.meshFailed":
        "Direkte Verbindung zu {name} nicht möglich. Das Netzwerk der Gegenseite blockiert sie möglicherweise, oder der Homeserver der Gegenseite bietet keinen Weg durch Heimrouter.",
    "voiceCall.meshFailedNoServers":
        "Direkte Verbindung zu {name} nicht möglich. Dein Homeserver bietet keinen Relay- oder STUN-Server, daher scheitern Verbindungen durch Heimrouter meist. Das Aktivieren von „Einen öffentlichen STUN-Server verwenden“ in den Einstellungen unter Sprache und Video kann helfen.",
    "settingsSearch.meshRelayOnly":
        "Relay-Server für Peer-to-Peer-Anrufe verlangen",
    "messageActionsMenu.viewEditHistory": "Bearbeitungsverlauf anzeigen",
    "roomSettingsNav.audit": "Aktivitätsprotokoll",
    "editHistory.title": "Bearbeitungsverlauf",
    "editHistory.open": "Bearbeitungsverlauf anzeigen",
    "editHistory.current": "Aktuell",
    "editHistory.original": "Original",
    "editHistory.loading": "Bearbeitungsverlauf wird geladen…",
    "editHistory.loadFailed":
        "Der Bearbeitungsverlauf konnte nicht geladen werden",
    "editHistory.empty":
        "Für diese Nachricht ist kein Bearbeitungsverlauf verfügbar.",
    "editHistory.undecryptable":
        "Diese Version konnte nicht entschlüsselt werden.",
    "editHistory.noText": "Kein Text in dieser Version.",
    "editHistory.originalNotLoaded": "Die Originalnachricht ist nicht geladen.",
    "nicknameSection.title": "Spitzname",
    "nicknameSection.label": "Dein Spitzname",
    "nicknameSection.hint":
        "Wird nur in diesem Raum anstelle deines Anzeigenamens angezeigt. Leer lassen, um deinen globalen Namen zu verwenden.",
    "nicknameSection.spaceHint":
        "Gilt für diesen Space sowie alle beigetretenen Räume und Unter-Spaces darin. Leer lassen, um deinen globalen Namen zu verwenden.",
    "nicknameSection.save": "Speichern",
    "nicknameSection.reset": "Zurücksetzen",
    "nicknameSection.saving": "Wird gespeichert…",
    "nicknameSection.saved": "Gespeichert",
    "nicknameSection.saveFailed":
        "Dein Spitzname konnte nicht gespeichert werden.",
    "nicknameSection.notJoined": "Du bist nicht in diesem Raum.",
    "nicknameSection.partialFailure":
        "{failed} von {total} Räumen konnten nicht aktualisiert werden.",
    "auditLog.intro":
        "Änderungen an Mitgliedschaft, Moderation und Einstellungen dieses Raums, neueste zuerst.",
    "auditLog.introSpace":
        "Änderungen an Mitgliedschaft, Moderation und Einstellungen dieses Space, neueste zuerst.",
    "auditLog.filtersLabel": "Aktivitätsprotokoll filtern",
    "auditLog.filter.all": "Alle",
    "auditLog.filter.moderation": "Moderation",
    "auditLog.filter.members": "Mitglieder",
    "auditLog.filter.settings": "Einstellungen",
    "auditLog.loading": "Verlauf wird geladen…",
    "auditLog.loadingMore": "Wird geladen…",
    "auditLog.loadMore": "Mehr laden",
    "auditLog.loadFailed":
        "Das Aktivitätsprotokoll konnte nicht geladen werden.",
    "auditLog.retry": "Erneut versuchen",
    "auditLog.empty": "Für diesen Filter gibt es nichts anzuzeigen.",
    "auditLog.reason": "Grund: {reason}",
    "auditLog.member.join": "{actor} ist dem Raum beigetreten",
    "auditLog.member.leave": "{actor} hat den Raum verlassen",
    "auditLog.member.kick": "{actor} hat {target} entfernt",
    "auditLog.member.ban": "{actor} hat {target} gesperrt",
    "auditLog.member.unban": "{actor} hat die Sperre für {target} aufgehoben",
    "auditLog.member.invite": "{actor} hat {target} eingeladen",
    "auditLog.member.inviteRejected": "{actor} hat eine Einladung abgelehnt",
    "auditLog.member.inviteRetracted":
        "{actor} hat die Einladung an {target} zurückgezogen",
    "auditLog.member.knock": "{actor} hat um Beitritt gebeten",
    "auditLog.member.displayname":
        "{actor} hat den Anzeigenamen zu {value} geändert",
    "auditLog.member.displaynameChanged":
        "{actor} hat den Anzeigenamen von {detail} zu {value} geändert",
    "auditLog.member.displaynameRemoved":
        "{actor} hat den Anzeigenamen entfernt",
    "auditLog.member.avatar": "{actor} hat das Profilbild geändert",
    "auditLog.power.user":
        "{actor} hat die Berechtigungsstufe von {target} von {detail} auf {value} geändert",
    "auditLog.power.defaults":
        "{actor} hat die Standard- oder aktionsspezifischen Berechtigungsstufen geändert",
    "auditLog.acl": "{actor} hat die Serverzugriffsliste geändert",
    "auditLog.redaction": "{actor} hat eine Nachricht entfernt",
    "auditLog.settings.name": "{actor} hat den Raumnamen zu {value} geändert",
    "auditLog.settings.nameChanged":
        "{actor} hat den Raumnamen von {detail} zu {value} geändert",
    "auditLog.settings.nameRemoved": "{actor} hat den Raumnamen entfernt",
    "auditLog.settings.topic": "{actor} hat das Thema geändert",
    "auditLog.settings.avatar": "{actor} hat das Raumbild geändert",
    "auditLog.settings.avatarRemoved": "{actor} hat das Raumbild entfernt",
    "auditLog.settings.joinRules":
        "{actor} hat die Beitrittsregel auf {value} geändert",
    "auditLog.settings.historyVisibility":
        "{actor} hat die Sichtbarkeit des Verlaufs auf {value} geändert",
    "auditLog.settings.guestAccess":
        "{actor} hat den Gastzugang auf {value} geändert",
    "auditLog.settings.encryption":
        "{actor} hat die Ende-zu-Ende-Verschlüsselung aktiviert",
    "auditLog.settings.pinned":
        "{actor} hat die angehefteten Nachrichten geändert",
    "auditLog.settings.canonicalAlias":
        "{actor} hat die Hauptadresse auf {value} geändert",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} hat die Hauptadresse entfernt",
    "auditLog.settings.tombstone":
        "{actor} hat den Raum auf {value} aktualisiert",
    "auditLog.settings.spaceChildAdded":
        "{actor} hat {target} diesem Space hinzugefügt",
    "auditLog.settings.spaceChildRemoved":
        "{actor} hat {target} aus diesem Space entfernt",
    "auditLog.settings.spaceParentAdded":
        "{actor} hat diesen Space zu {target} hinzugefügt",
    "auditLog.settings.spaceParentRemoved":
        "{actor} hat diesen Space aus {target} entfernt",
    "inviteBlocking.blockAllInvites": "Alle Einladungen blockieren",
    "inviteBlocking.blockAllInvitesHintServer": "Dein Homeserver lehnt sie ab",
    "inviteBlocking.blockAllInvitesHintClient":
        "Diese App blendet sie aus. Den Server erreichen sie trotzdem.",
    "inviteBlocking.hiddenNote":
        "Einladungen sind blockiert. {count} ausgeblendet.",
    "inviteBlocking.showingAnyway":
        "Einladungen sind blockiert. Sie werden trotzdem angezeigt.",
    "inviteBlocking.showAnyway": "Trotzdem anzeigen",
    "inviteBlocking.hide": "Ausblenden",
    "inviteBlocking.couldNotSave":
        "Die Einladungseinstellung konnte nicht geändert werden. Versuche es erneut.",
    "inviteBlocking.userNotAccepting": "{user} nimmt keine Einladungen an",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Widgets",
    "roomHeaderMenu.widgets": "Widgets",
    "slashCommands.addAWidgetToThisRoom":
        "Ein Widget zu diesem Raum hinzufügen",
    "widgets.panelTitle": "Widgets",
    "widgets.add": "Widget hinzufügen",
    "widgets.empty": "Keine Widgets in diesem Raum.",
    "widgets.liveGames": "Laufende Spiele",
    "widgets.liveGamesCount":
        "{count, plural, one {# laufendes Spiel} other {# laufende Spiele}}",
    "widgets.watchGame": "Zusehen",
    "widgets.openGame": "Öffnen",
    "widgets.gameActive": "Aktiv {time}",
    "widgets.gameStarted": "Gestartet {time}",
    "widgets.back": "Zurück zu den Widgets",
    "widgets.resizePanel": "Größe des Widget-Bereichs ändern",
    "widgets.close": "Widgets schließen",
    "widgets.openInBrowser": "Im Browser öffnen",
    "widgets.remove": "Entfernen",
    "widgets.confirmRemove": "{name} aus diesem Raum entfernen?",
    "widgets.confirmRemoveButton": "Ja, entfernen",
    "widgets.removeFailed": "Das Widget konnte nicht entfernt werden",
    "widgets.fullscreen": "Vollbild",
    "widgets.exitFullscreen": "Vollbild beenden",
    "widgets.popOut": "In eigenem Fenster öffnen",
    "widgets.pictureInPicture": "Bild-in-Bild",
    "widgets.inOtherWindow":
        "Dieses Widget ist in einem anderen Fenster geöffnet.",
    "widgets.bringBack": "Zurückholen",
    "widgets.focusWindow": "Fenster anzeigen",
    "widgets.returnToPanel": "Zurück zum Bereich",
    "widgets.windowBlocked":
        "Das Fenster für dieses Widget konnte nicht geöffnet werden. Erlaube Pop-ups und versuche es erneut.",
    "widgets.unsafeUrl":
        "Die Adresse dieses Widgets ist nicht erlaubt, daher wurde es nicht geladen.",
    "widgets.unavailable": "Melde dich erneut an, um dieses Widget zu öffnen.",
    "widgets.modal.fallbackTitle": "Widget",
    "widgets.capabilities.title": "{widget} fordert Berechtigungen an",
    "widgets.capabilities.remember": "Meine Auswahl merken",
    "widgets.capabilities.approve": "Erlauben",
    "widgets.capabilities.deny": "Ablehnen",
    "widgets.perm.sendMessages.title": "Nachrichten in deinem Namen senden",
    "widgets.perm.sendMessages.description":
        "In diesem Raum unter deinem Namen posten.",
    "widgets.perm.changeRoom.title": "Raumdaten ändern",
    "widgets.perm.changeRoom.description":
        "Raumstatus schreiben, etwa Einstellungen oder die gespeicherten Daten des Widgets. Alle im Raum können ihn sehen.",
    "widgets.perm.otherRooms.title": "Deine anderen Räume sehen",
    "widgets.perm.otherRooms.description":
        "Nachrichten aus anderen Räumen als diesem lesen.",
    "widgets.perm.deviceMessages.title": "Private Gerätenachrichten senden",
    "widgets.perm.deviceMessages.description":
        "Nachrichten direkt mit den Geräten von Personen austauschen, außerhalb des Raums.",
    "widgets.perm.readRoom.title": "Diesen Raum sehen",
    "widgets.perm.readRoom.description":
        "Nachrichten, Raumdetails und Live-Updates in diesem Raum lesen.",
    "widgets.perm.liveSessions.title": "Live-Sitzungen durchführen",
    "widgets.perm.liveSessions.description":
        "Eine Live-Sitzung mit anderen am Laufen halten, etwa einen Anruf oder ein gemeinsames Board.",
    "widgets.perm.liveConnection.title": "Anrufe und Live-Sitzungen beitreten",
    "widgets.perm.liveConnection.description":
        "Zugang zum Anrufserver deines Homeservers als du selbst erhalten, um Anrufen beizutreten oder Live-Daten in Räumen auszutauschen, in denen du bist.",
    "widgets.perm.stayOpen.title": "Auf dem Bildschirm bleiben",
    "widgets.perm.stayOpen.description":
        "Weiterlaufen, während du andere Räume nutzt, oder dich in einen anderen Raum führen.",
    "widgets.perm.files.title": "Dateien hochladen und herunterladen",
    "widgets.perm.files.description":
        "Den Dateispeicher deines Homeservers nutzen.",
    "widgets.perm.people.title": "Personen suchen",
    "widgets.perm.people.description":
        "Nutzer im Verzeichnis deines Homeservers nachschlagen.",
    "widgets.perm.other.title": "Weitere Berechtigungen",
    "widgets.perm.other.description":
        "Berechtigungen, die in keine andere Gruppe passen.",
    "widgets.perm.details": "Details",
    "widgets.perm.sensitive": "Sensibel",
    "widgets.capabilities.wantsTo": "{host} möchte:",
    "widgets.capabilities.approveSelected": "Ausgewählte erlauben",
    "widgets.consent.title": "{widget} öffnen?",
    "widgets.consent.addedBy": "Hinzugefügt von {user}",
    "widgets.consent.shares":
        "Beim Öffnen werden deine Nutzer-ID, dein Anzeigename, dein Avatar und die ID dieses Raums an {host} übermittelt. Es kann nichts anderes lesen oder ändern, bis du es erlaubst.",
    "widgets.consent.open": "Widget öffnen",
    "widgets.consent.once": "Nur dieses Mal",
    "widgets.consent.media": "Kamera, Mikrofon und Bildschirmfreigabe erlauben",
    "widgets.origin.title": "{widget} laden?",
    "widgets.origin.from": "Dieses Widget wird geladen von:",
    "widgets.origin.warning":
        "Beim Laden verbindet sich dein Browser direkt mit {host}. Diese Seite kann deine IP-Adresse und deinen Browser sehen, kann beliebige Inhalte zeigen, und Zam prüft sie nicht.",
    "widgets.origin.warning.app":
        "Beim Laden verbindet sich dein Gerät direkt mit {host}. Diese Seite kann deine IP-Adresse und deinen Gerätetyp sehen, kann beliebige Inhalte zeigen, und Zam prüft sie nicht.",
    "widgets.origin.sendsUserId":
        "Diese Adresse enthält außerdem deine Matrix-ID, die an {host} gesendet wird.",
    "widgets.origin.load": "Widget laden",
    "widgets.origin.cancel": "Abbrechen",
    "widgets.origin.declined": "Dieses Widget wird nicht geladen.",
    "widgets.origin.review": "Erneut prüfen",
    "widgets.permissions.button": "Berechtigungen",
    "widgets.permissions.title": "Berechtigungen für {widget}",
    "widgets.permissions.allowed": "Erlaubt",
    "widgets.permissions.denied": "Abgelehnt",
    "widgets.permissions.none": "Du wurdest noch nach nichts gefragt.",
    "widgets.permissions.identity": "Deine Matrix-ID bestätigen",
    "widgets.permissions.reset": "Berechtigungen zurücksetzen",
    "widgets.permissions.resetDone":
        "Berechtigungen zurückgesetzt. Das Widget fragt erneut.",
    "widgets.permissions.resetHint":
        "Lädt das Widget neu und fragt beim nächsten Bedarf erneut.",
    "widgets.permissions.media": "Kamera, Mikrofon und Bildschirmfreigabe",
    "widgets.permissions.mediaHint":
        "Das Widget wird neu geladen, wenn du diese Einstellung änderst.",
    "widgets.openId.title": "{widget} möchte dich verifizieren",
    "widgets.openId.description":
        "{host} möchte deine Matrix-Nutzer-ID bestätigen. Es erhält ein kurzlebiges Token, das es bei deinem Homeserver prüfen kann.",
    "widgets.addDialog.title": "Widget hinzufügen",
    "widgets.addDialog.name": "Name",
    "widgets.addDialog.url": "Widget-URL",
    "widgets.addDialog.urlInvalid":
        "Gib eine http://- oder https://-Adresse ein.",
    "widgets.addDialog.add": "Hinzufügen",
    "widgets.addDialog.added": "Widget hinzugefügt",
    "widgets.addDialog.failed": "Das Widget konnte nicht hinzugefügt werden",
    "widgets.bundle.loadFailed": "Dieses Widget konnte nicht geladen werden.",
    "widgets.jitsi.loginFailed":
        "Anmeldung am Jitsi-Server fehlgeschlagen. Er braucht deine Matrix-Identität, damit du beitreten kannst.",
    "widgets.bundle.storedInRoom":
        "Eine Widget-Datei, die in diesem Raum gespeichert ist.",
    "widgets.bundle.added": "Widget zu diesem Raum hinzugefügt",
    "widgets.bundle.addFailed":
        "Diese Datei konnte nicht als Widget hinzugefügt werden.",
    "widgets.bundle.addAsWidget": "Als Widget hinzufügen",
    "widgets.bundle.upload": "HTML-Datei hochladen",
    "widgets.bundle.helper":
        "Eine einzelne HTML-Datei, verschlüsselt in diesem Raum gespeichert und getrennt von Zam ausgeführt.",
    "widgets.bundle.updateTo": "Auf {version} aktualisieren",
    "widgets.bundle.updating": "Wird aktualisiert…",
    "widgets.bundle.updated": "Widget aktualisiert",
    "widgets.bundle.updateFailed":
        "Dieses Widget konnte nicht aktualisiert werden.",
    "widgets.bundle.upToDate":
        "Dieses Widget ist bereits auf dem neuesten Stand.",
    "widgets.bundle.notHtml":
        "Bitte eine HTML-Datei auswählen (.html oder .htm).",
    "widgets.slash.noPermission":
        "Du hast keine Berechtigung, Widgets zu diesem Raum hinzuzufügen.",
    "widgets.slash.invalidUrl":
        "Gib eine http://- oder https://-Widget-Adresse ein.",
    "widgets.cap.alwaysOnScreen":
        "Geöffnet bleiben, während du andere Räume nutzt",
    "widgets.cap.screenshot": "Screenshots des Widgets machen",
    "widgets.cap.navigate": "Zam zu anderen Räumen wechseln lassen",
    "widgets.cap.requiresClient": "Einen Matrix-Client voraussetzen",
    "widgets.cap.userDirectory": "Das Nutzerverzeichnis durchsuchen",
    "widgets.cap.uploadFile": "Dateien hochladen",
    "widgets.cap.downloadFile": "Dateien herunterladen",
    "widgets.cap.timelineAll": "Die Nachrichten aller Räume lesen",
    "widgets.cap.timelineRoom": "Die Nachrichten von Raum {roomName} lesen",
    "widgets.cap.sendState":
        "Raumstatus vom Typ {eventType} mit dem Schlüssel {stateKey} senden",
    "widgets.cap.sendStateAny":
        "Beliebigen Raumstatus vom Typ {eventType} senden",
    "widgets.cap.receiveState":
        "Raumstatus vom Typ {eventType} mit dem Schlüssel {stateKey} empfangen",
    "widgets.cap.receiveStateAny":
        "Beliebigen Raumstatus vom Typ {eventType} empfangen",
    "widgets.cap.sendStateEmpty":
        "Raumstatus {eventType} mit leerem Statusschlüssel senden",
    "widgets.cap.receiveStateEmpty":
        "Raumstatus {eventType} mit leerem Statusschlüssel empfangen",
    "widgets.cap.sendEvent": "{eventType}-Ereignisse senden",
    "widgets.cap.sendMessage": "{msgtype}-Nachrichten senden",
    "widgets.cap.receiveEvent": "{eventType}-Ereignisse empfangen",
    "widgets.cap.receiveMessage": "{msgtype}-Nachrichten empfangen",
    "widgets.cap.sendEmptyMessage": "Nachrichten mit leerem msgtype senden",
    "widgets.cap.receiveEmptyMessage":
        "Nachrichten mit leerem msgtype empfangen",
    "widgets.cap.sendToDevice": "Geräte-Nachrichten vom Typ {eventType} senden",
    "widgets.cap.receiveToDevice":
        "Geräte-Nachrichten vom Typ {eventType} empfangen",
    "widgets.cap.unknown": "Unbekannte Berechtigung: {capability}",
    "widgets.cap.sendDelayed":
        "Ereignisse senden, die später oder beim Verlassen zugestellt werden",
    "widgets.cap.updateDelayed":
        "Seine geplanten Ereignisse abbrechen, verschieben oder senden",
    "widgets.cap.sendSticky":
        "Ereignisse senden, die eine Weile aktuell bleiben",
    "widgets.cap.receiveSticky":
        "Ereignisse empfangen, die eine Weile aktuell bleiben",
    "widgets.cap.rtcTransports": "Den Anrufserver deines Homeservers abfragen",
    "widgets.cap.rtcLivekitGetToken":
        "Zugangstoken für den Anrufserver als du selbst abrufen",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Deinen Homeserver das Verlassen eines Anrufs übernehmen lassen, wenn du die Verbindung trennst",
    "widgets.cap.sticker": "Sticker in diesem Raum senden",
    "widgets.cap.receiveAccountData":
        "Die Raum-Kontodaten vom Typ {eventType} lesen",
    "widgets.unsupportedCapabilities":
        "{widget} benötigt Funktionen, die Zam noch nicht unterstützt, und funktioniert daher eventuell nicht: {features}",
    "scheduledMessages.cannotEncrypt":
        "Diese Nachricht konnte für die Planung nicht verschlüsselt werden.",
    "scheduledMessages.tooFarAheadDays":
        "Das liegt weiter in der Zukunft, als dieser Server erlaubt. Das Limit beträgt {days} Tage.",
    "scheduledMessages.tooFarAhead":
        "Das liegt weiter in der Zukunft, als dieser Server erlaubt.",
    "composerActionsMenu.scheduleMessage": "Nachricht planen",
    "schedulePicker.title": "Nachricht planen",
    "schedulePicker.inOneHour": "In einer Stunde",
    "schedulePicker.thisEvening": "Heute Abend",
    "schedulePicker.tomorrowMorning": "Morgen früh",
    "schedulePicker.mondayMorning": "Montagmorgen",
    "schedulePicker.customTime": "Datum und Uhrzeit wählen",
    "schedulePicker.setTime": "Zeit festlegen",
    "messageInput.scheduledFor": "Geplant für {when}",
    "messageInput.cancelSchedule": "Planung abbrechen",
    "messageInput.scheduleSend": "Nachricht planen",
    "messageInput.cannotScheduleAttachments":
        "Geplante Nachrichten können keine Anhänge enthalten. Sende sie jetzt oder entferne sie, um nur den Text zu planen.",
    "messageInput.roomNotLoadedYet":
        "Dieser Raum ist noch nicht fertig geladen. Bis dahin kann nur reiner Text gesendet werden.",
    "messageInput.messageScheduled": "Nachricht geplant für {when}",
    "messageInput.failedToSchedule": "Nachricht konnte nicht geplant werden",
    "scheduledMessages.count":
        "{count, plural, one {# geplante Nachricht} other {# geplante Nachrichten}}",
    "scheduledMessages.encryptedPreview": "Verschlüsselte Nachricht",
    "scheduledMessages.sendNow": "Jetzt senden",
    "scheduledMessages.cancel": "Abbrechen",
    "scheduledMessages.confirmCancel": "Abbruch bestätigen",
    "scheduledMessages.actionFailed":
        "Geplante Nachricht konnte nicht geändert werden",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Plugins",
    "pluginsSettings.tabThemes": "Themes",
    "pluginsSettings.tabWidgets": "Widgets",
    "pluginsSettings.noThemesInThisRepoYet":
        "Dieses Repo hat noch keine Themes.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "Dieses Repo hat noch keine Widgets.",
    "pluginsSettings.noRoomsToAddWidget":
        "Du kannst in keinem deiner Räume Widgets hinzufügen.",
    "pluginsSettings.addWidgetToRoom": "Raum für {name}",
    "pluginsSettings.chooseRoom": "Raum wählen",
    "pluginsSettings.addToRoom": "Zum Raum hinzufügen",
    "pluginsSettings.widgetAdded": "{name} zum Raum hinzugefügt.",
    "pluginsSettings.widgetAddFailed":
        "Widget konnte nicht hinzugefügt werden.",
    "widgets.repos.title": "Aus Repositories",
    "widgets.repos.loading": "Widgets werden geladen ...",
    "widgets.repos.empty": "Keine Widgets in deinen Plugin-Repositories.",
    "widgets.repos.addFailed": "Widget konnte nicht hinzugefügt werden.",
    "widgetRepo.indexFetchFailed":
        "Repository-Index konnte nicht gelesen werden (HTTP {status}).",
    "widgetRepo.notFound": "Dieses Widget ist nicht mehr im Repository.",
    "widgetRepo.fetchFailed":
        "Widget konnte nicht geladen werden (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "Die heruntergeladene Datei passt nicht zum Repository-Index.",
    "widgetRepo.checksumMismatch":
        "Die heruntergeladene Datei passt nicht zur veröffentlichten Prüfsumme.",
    "widgetLaunch.open": "Widget öffnen",
    "widgetLaunch.notInRoom":
        "Dieser Raum hat das Widget nicht, das diese Nachricht öffnet.",
    "widgetLaunch.notInRepos":
        "Dieser Raum hat das Widget nicht, das diese Nachricht öffnet, und es ist in keinem deiner Plugin-Repositorys.",
    "widgetLaunch.addTitle": "{name} hinzufügen?",
    "widgetLaunch.addBody":
        "Diese Nachricht öffnet das Widget {name}, das dieser Raum nicht hat. Aus {repo} hinzufügen? Alle im Raum sehen es.",
    "widgetLaunch.add": "Hinzufügen und öffnen",
    "widgetLaunch.adding": "Wird hinzugefügt...",
    "widgetLaunch.addFailed": "Das Widget konnte nicht hinzugefügt werden.",
    "stickerAttachment.dropHintDesktop":
        "Auf eine Nachricht ziehen zum Aufkleben · Scrollen zum Drehen · Umschalt+Scrollen für Größe · Esc zum Abbrechen",
    "stickerAttachment.dropHintTouch":
        "Auf eine Nachricht ziehen zum Aufkleben",
    "stickerAttachment.pickerDragTip":
        "Klicken zum Senden oder auf eine Nachricht ziehen",
    "stickerAttachment.pickerDragTipTouch":
        "Tippen zum Senden oder halten und auf eine Nachricht ziehen",
    "stickerAttachment.stuckBy": "Aufgeklebt von {name}",
    "stickerAttachment.remove": "Sticker entfernen",
    "stickerAttachment.hideOnMessage": "Sticker ausblenden",
    "stickerAttachment.hideSender": "Alle Sticker von {name} ausblenden",
    "stickerAttachment.senderHidden": "Sticker von {name} sind ausgeblendet",
    "stickerAttachment.undo": "Rückgängig",
    "stickerAttachment.showCount":
        "{count, plural, one {# Sticker anzeigen} other {# Sticker anzeigen}}",
    "stickerAttachment.couldNotStick":
        "Der Sticker konnte nicht angeheftet werden",
    "stickerAttachment.couldNotRemove":
        "Der Sticker konnte nicht entfernt werden",
    "stickerAttachment.stickerAlt": "Sticker: {name}",
    "stickerAttachment.attachedStickers": "Angeheftete Sticker",
    "stickerAttachment.move": "Verschieben",
    "stickerAttachment.moveHintDesktop":
        "Zum Platzieren auf eine Nachricht klicken · Scrollen zum Drehen · Umschalt+Scrollen für Größe · Esc zum Abbrechen",
    "stickerAttachment.moveHintTouch":
        "Tippen oder auf eine Nachricht ziehen, um ihn zu platzieren",
    "stickerAttachment.couldNotMove":
        "Der Sticker konnte nicht verschoben werden",
    "common.sounds": "Sounds",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Noch keine Sounds. Füge in den Einstellungen welche hinzu, um sie hier zu senden.",
    "soundPicker.preview": "{name} anhören",
    "soundPicker.send": "{name} senden",
    "soundPicker.sendFailed": "Der Sound konnte nicht gesendet werden.",
    "soundMessage.label": "Sound",
    "soundMessage.play": "{name} abspielen",
    "soundMessage.stop": "{name} stoppen",
    "soundMessage.addToMine": "{name} zu meinen Sounds hinzufügen",
    "soundMessage.alreadyMine": "Bereits in deinen Sounds",
    "soundMessage.added": "{name} wurde zu deinen Sounds hinzugefügt.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Raumverlauf im Hintergrund herunterladen",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "Die Suche ist schneller fertig. Unter Android nur beim Laden.",
    "messageSearchPanel.searchingOtherDevice":
        "Durchsuche ein anderes Gerät...",
    "messageSearchPanel.searchedOtherDevice": "Auf einem anderen Gerät gesucht",
    "messageSearchPanel.includesOtherDevice":
        "Enthält Ergebnisse von einem anderen Gerät",
    "messageSearchPanel.noOtherDevice":
        "Die lokale Indizierung ist ausgeschaltet und kein anderes verifiziertes Gerät hat geantwortet, daher konnten verschlüsselte Nachrichten nicht durchsucht werden.",
    "quickActions.createSubspace": "Unterraum erstellen",
    "quickActions.createSubspaceInNamedSpace": "Unterraum in {name} erstellen",
    "quickActions.createRoomInNamedSpace": "Raum in {name} erstellen",
    "quickActions.subspaceHint":
        "Gruppiert Räume als einklappbare Kategorie innerhalb dieses Raums.",
    "quickActions.subspaceName": "Unterraum-Name",
    "quickActions.mySubspace": "Mein Unterraum",
    "spaceSidebar.createSubspace": "Unterraum erstellen",
    "roomList.createRoomInSubspace": "Raum im Unterraum erstellen",
    "notificationSettings.iosPushCustomHostWarning":
        "Das Standard-Zam-Relay leitet nur an bark.crafty.moe, api.day.app und ntfy.sh weiter. Eigene Hosts erfordern ein selbst gehostetes Relay mit aktiviertem allow_arbitrary_hosts, sonst schlägt die Zustellung still fehl.",
    "notificationSettings.iosPushPwaRefresh": "Status aktualisieren",
    "notificationSettings.iosPushPwaChecking": "Wird geprüft...",
    "notificationSettings.iosPushPwaStep1":
        "Öffne den Einrichtungslink in Safari, tippe auf Teilen und wähle Zum Home-Bildschirm.",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push verbunden ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Wartet darauf, dass du dich in Zam Push auf deinem Home-Bildschirm anmeldest.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Verifiziere Zam Push nach der Anmeldung, damit Nachrichtenvorschauen entschlüsselt werden können.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Zam-Push-Gerät für verschlüsselte Nachrichten verifiziert.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Verifiziere dieses Zam-Push-Gerät, um Nachrichtenvorschauen zu entschlüsseln.",
    "notificationSettings.iosPushPwaVerifyButton": "Gerät verifizieren",
    // Image editor and pack image creator
    "imageEditor.title": "Foto bearbeiten",
    "imageEditor.cropArea": "Zuschneidebereich",
    "imageEditor.rotateLeft": "Nach links drehen",
    "imageEditor.rotateRight": "Nach rechts drehen",
    "imageEditor.flip": "Spiegeln",
    "imageEditor.free": "Frei",
    "imageEditor.original": "Original",
    "imageEditor.square": "Quadrat",
    "imageEditor.reset": "Zurücksetzen",
    "imageEditor.openFailed": "Dieses Bild konnte nicht geöffnet werden.",
    "imageEditor.saveFailed":
        "Das bearbeitete Bild konnte nicht gespeichert werden.",
    "imageEditor.edit": "Zuschneiden und drehen",
    "packImageCreator.createEmoji": "Emoji erstellen",
    "packImageCreator.createSticker": "Sticker erstellen",
    "packImageCreator.changeImage": "Bild ändern",
    "packImageCreator.addTo": "Hinzufügen zu",
    "packImageCreator.myEmojis": "Meine Emojis",
    "packImageCreator.myStickers": "Meine Sticker",
    "packImageCreator.name": "Name",
    "packImageCreator.animatedHint":
        "Animierte Bilder werden unverändert hinzugefügt, ohne Zuschnitt.",
    "packImageCreator.created": ":{name}: wurde hinzugefügt.",
    "packImageCreator.create": "Erstellen",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: de };

export default catalogue;
