// Spanish (es). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { es } from "date-fns/locale/es";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Mostrar vistas previas de medios",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Muestra imágenes, vídeos y vistas previas de enlaces en los mensajes.",
    "messagesMediaSettings.mediaPreviewsAlways": "Siempre",
    "messagesMediaSettings.mediaPreviewsPrivate": "Solo en salas privadas",
    "messagesMediaSettings.mediaPreviewsNever": "Nunca",
    "messagesMediaSettings.inviteAvatars":
        "Mostrar avatares en las invitaciones",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Muestra el avatar de una sala a la que te han invitado.",
    "settingsSearch.mediaPreviews": "Mostrar vistas previas de medios",
    "settingsSearch.inviteAvatars": "Mostrar avatares en las invitaciones",
    "roomSettings.mediaPreviews": "Vistas previas de medios",
    "roomSettings.mediaPreviewsDefault": "Usar el predeterminado ({label})",
    "mediaPreview.saveFailed":
        "No se pudo guardar la configuración de vistas previas de medios",
    "mediaPreview.hidden": "Medios ocultos",
    "mediaPreview.show": "Mostrar medios",
    "mediaPreview.hiddenInvite": "Avatar de invitación oculto",

    // Shared
    "common.turnOffCamera": "Apagar la cámara",
    "common.turnOnCamera": "Encender la cámara",
    "common.stopSharing": "Dejar de compartir",
    "common.changeShareSource": "Cambiar lo que compartes",
    "common.screenShareOptions": "Opciones de compartir pantalla",
    "common.shareYourScreen": "Compartir tu pantalla",
    "fileShare.shareAFile": "Compartir un archivo",
    "fileShare.controls": "Controles de archivo compartido",
    "fileShare.play": "Reproducir",
    "fileShare.pause": "Pausar",
    "fileShare.seek": "Buscar posición",
    "fileShare.localVolume": "Tu volumen (no se envía a la llamada)",
    "fileShare.cannotPlay":
        "No se pudo reproducir este archivo, así que no se compartió.",
    "common.joining": "Uniéndose…",
    "common.join": "Unirse",
    "common.back": "Atrás",
    "common.deleteNamed": "¿Eliminar «{name}»?",
    "common.closeDialog": "Cerrar el cuadro de diálogo",
    "common.settings": "Ajustes",
    "common.searchResults": "Resultados de búsqueda",
    "common.default": "Predeterminado",
    "common.mute": "Silenciar",
    "common.saving": "Guardando…",
    "common.unblock": "Desbloquear",
    "common.block": "Bloquear",
    "common.ignore": "Ignorar",
    "common.stopIgnoring": "Dejar de ignorar",
    "common.closeMenu": "Cerrar el menú",
    "common.openRoomList": "Abrir la lista de salas",
    "common.uploading": "Subiendo…",
    "common.uploadImage": "Subir imagen",
    "common.emoji": "Emoji",
    "common.decline": "Rechazar",
    "common.invitePeople": "Invitar a personas",
    "common.close": "Cerrar",
    "common.cancel": "Cancelar",
    "common.loading": "Cargando…",
    "common.loadMore": "Cargar más",
    "common.notifications": "Notificaciones",
    "common.save": "Guardar",
    "common.rename": "Renombrar",
    "common.nameTaken": "Ese nombre ya se usa en este paquete.",
    "common.renameFailed": "No se pudo renombrar.",
    "common.topic": "Tema",
    "common.videoRoom": "Sala de vídeo",
    "common.reasonOptional": "Motivo (opcional)",
    "common.actions": "Acciones",
    "common.copy": "Copiar",
    "common.remove": "Quitar",
    "common.add": "Añadir",
    "common.starting": "Iniciando…",
    "common.verify": "Verificar",
    "common.removeFromFavourites": "Quitar de favoritos",
    "common.addToFavourites": "Añadir a favoritos",
    "common.stickers": "Stickers",
    "common.retry": "Reintentar",
    "common.delete": "Eliminar",
    "common.checking": "Comprobando…",
    "common.gifs": "GIF",
    "common.dragOrUseArrowKeysTo":
        "Arrastra o usa las flechas para cambiar el tamaño",
    "common.resizePicker": "Cambiar el tamaño del selector",
    "common.noResults": "Sin resultados",
    "common.memberCount": "{count, plural, one {# miembro} other {# miembros}}",
    "common.replyCount":
        "{count, plural, one {# respuesta} other {# respuestas}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Actualizaciones automáticas",
    "aboutSettings.updateOnMetered": "Actualizar en conexiones medidas",
    "aboutSettings.updateOnMeteredHint":
        "Descargas automáticas también con datos móviles",
    "aboutSettings.version": "Versión",
    "aboutSettings.currentVersionV": "Versión actual v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Buscar actualizaciones",
    "aboutSettings.autoUpdateHint":
        "Descargar e instalar las actualizaciones automáticamente.",
    "aboutSettings.autoUpdateOneTapHint":
        "Descargar las actualizaciones automáticamente. Para instalarlas aún hace falta un toque.",
    "aboutSettings.updateAvailable": "Actualización disponible",
    "aboutSettings.reloading": "Recargando…",
    "aboutSettings.update": "Actualizar",
    "aboutSettings.reloadToUpdate": "Recargar para actualizar",
    "aboutSettings.youReOnTheLatestVersion": "Tienes la última versión.",
    "aboutSettings.credits": "Créditos",
    "aboutSettings.creditsMidiInstruments": "Instrumentos MIDI",
    "aboutSettings.creditsSoundFont":
        "por {author}, basado en Phoenix de {original}. Con licencia CC BY; reasignado a General MIDI y comprimido para Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Instrumentos que le faltan al MT-32: {microgm} de {microgmAuthor} (WTFPL) y {generalUser} de {generalUserAuthor}.",
    "aboutSettings.installApp": "Instalar aplicación",
    "aboutSettings.installAppDesc":
        "Añade Zam a la pantalla de inicio o al dock",
    "aboutSettings.installIosHint":
        "Toca Compartir y luego Añadir a pantalla de inicio.",
    "aboutSettings.install": "Instalar",
    "aboutSettings.troubleshooting": "Solución de problemas",
    "aboutSettings.clearCacheAndResync": "Borrar la caché y resincronizar",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Arregla salas perdidas o bloqueadas. La sesión sigue abierta.",
    "aboutSettings.resyncing": "Resincronizando…",
    "aboutSettings.clearCache": "Borrar la caché",
    "aboutSettings.updateCheckFailed": "No se pudieron buscar actualizaciones",
    "aboutSettings.downloadFailed": "Error en la descarga",
    "aboutSettings.installFailed": "Error en la instalación",
    "aboutSettings.failedToCheckForUpdates":
        "No se pudieron buscar actualizaciones.",
    "aboutSettings.sourceCodeOnGitHub": "Código fuente en GitHub",
    "aboutSettings.pushGatewaySource":
        "Código fuente de la pasarela push (Zygnal)",
    "links.website": "Sitio web",
    "links.github": "GitHub",
    "links.downloadApps": "Descargar las aplicaciones",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Perfil",
    "accountSettings.yourAvatar": "Tu avatar",
    "accountSettings.changeAvatar": "Cambiar avatar",
    "accountSettings.yourDisplayName": "Tu nombre visible",
    "accountSettings.saved": "Guardado",
    "accountSettings.account": "Cuenta",
    "accountSettings.userId": "ID de usuario",
    "accountSettings.homeserver": "Servidor base",
    "accountSettings.connection": "Conexión",
    "accountSettings.presence": "Presencia",
    "accountSettings.password": "Contraseña",
    "accountSettings.currentPassword": "Contraseña actual",
    "accountSettings.newPassword": "Nueva contraseña",
    "accountSettings.confirmNewPassword": "Confirmar la nueva contraseña",
    "accountSettings.signOutAllOtherSessions":
        "Cerrar todas las demás sesiones",
    "accountSettings.changing": "Cambiando…",
    "accountSettings.changePassword": "Cambiar contraseña",
    "accountSettings.passwordChanged": "Contraseña cambiada.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Este servidor no permite cambiar tu contraseña desde esta aplicación.",
    "accountSettings.managedByProvider":
        "Tu contraseña, tus sesiones y tu cuenta se gestionan en la página de cuenta de tu proveedor de inicio de sesión.",
    "accountSettings.manageAccount": "Gestionar cuenta",
    "accountSettings.emailPhoneNumbers": "Correo y números de teléfono",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "No hay direcciones de correo ni números de teléfono vinculados a esta cuenta.",
    "accountSettings.email": "Correo electrónico",
    "accountSettings.phone": "Teléfono",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Este servidor no permite gestionarlos desde esta aplicación.",
    "accountSettings.threePidsManagedByProvider":
        "Se gestionan en la página de cuenta de tu proveedor de inicio de sesión.",
    "accountSettings.logOut": "Cerrar sesión",
    "accountSettings.lastDeviceTitle":
        "Este es tu único dispositivo con sesión iniciada",
    "accountSettings.lastDeviceBackedUp":
        "Tu historial cifrado tiene copia de seguridad, pero necesitarás tu clave de recuperación para leerlo al volver a iniciar sesión.",
    "accountSettings.lastDeviceNoBackup":
        "Al cerrar sesión se perderán para siempre las claves de cifrado guardadas en este dispositivo. Sin una copia de seguridad de claves u otro dispositivo verificado, tu historial de mensajes cifrados no se podrá recuperar.",
    "accountSettings.logOutAnyway": "Cerrar sesión de todos modos",
    "accountSettings.dangerZone": "Zona de peligro",
    "accountSettings.deactivateAccount": "Desactivar la cuenta…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "La desactivación es permanente y no se puede deshacer.",
    "accountSettings.eraseMessagesWherePossible":
        "Borrar los mensajes cuando sea posible",
    "accountSettings.deactivating": "Desactivando…",
    "accountSettings.deactivateAccount2": "Desactivar la cuenta",
    "accountSettings.avatarUploadFailed": "No se pudo subir el avatar",
    "accountSettings.failedToRemoveAvatar": "No se pudo quitar el avatar",
    "accountSettings.failedToSaveName": "No se pudo guardar el nombre",
    "accountSettings.couldNotSetPresence": "No se pudo establecer la presencia",
    "accountSettings.failedToChangePassword":
        "No se pudo cambiar la contraseña",
    "accountSettings.failedToDeactivateAccount":
        "No se pudo desactivar la cuenta",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Cerrar la sesión de {userId}",
    "accountSwitcher.confirm": "Confirmar",
    "accountSwitcher.signOut2": "Cerrar sesión",
    "accountSwitcher.addAccount": "Añadir cuenta",
    "accountSwitcher.accountMenu": "Menú de la cuenta",
    "accountSwitcher.closeAccountMenu": "Cerrar el menú de la cuenta",
    "accountSwitcher.back": "Atrás",
    "accountSwitcher.setYourStatus": "Establecer tu estado",
    "accountSwitcher.setAStatus": "Establecer un estado",
    "accountSwitcher.editProfile": "Editar perfil",
    "accountSwitcher.switchAccounts": "Cambiar de cuenta",
    "accountSwitcher.couldNotSetPresence": "No se pudo establecer la presencia",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Abrir la llamada",
    "activeCallBanner.open": "Abrir",
    "activeCallBanner.ringing": "Llamando…",
    "activeCallBanner.voiceCallInCall":
        "Llamada de voz · {length} en la llamada",
    "activeCallBanner.leave": "Salir",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Alinear mis mensajes a la derecha (diseño de burbujas)",
    "appearanceSettings.bubbleAllMessages": "Burbujas para todos los mensajes",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Los mensajes de todos, no solo los tuyos",
    "appearanceSettings.floatingComposer": "Cuadro de mensaje flotante",
    "appearanceSettings.floatingComposerDesc":
        "Los mensajes se ven detrás y alrededor",
    "appearanceSettings.highlightMentions": "Resaltar menciones",
    "appearanceSettings.highlightMentionsDesc":
        "Menciones, respuestas y reglas de resaltado en amarillo",
    "appearanceSettings.showNameColours": "Mostrar los colores de los nombres",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Nombres en el color que eligió cada persona",
    "appearanceSettings.spaceClickOverview": "Mostrar resumen del espacio",
    "appearanceSettings.spaceClickOverviewDesc":
        "En lugar de abrir la última sala",
    "appearanceSettings.hideMutedUnread":
        "Ocultar los puntos de no leído en las salas silenciadas",
    "appearanceSettings.hideMutedUnreadDesc":
        "Las menciones y lo marcado como no leído se siguen viendo",
    "appearanceSettings.splitHomeDms":
        "Separar los mensajes directos de Inicio",
    "appearanceSettings.splitHomeDmsDesc":
        "Con su propio botón en la barra de espacios",
    "appearanceSettings.hideEmptyHome": "Ocultar Inicio cuando esté vacío",
    "appearanceSettings.hideEmptyHomeDesc":
        "Mientras todas tus salas estén en espacios",
    "appearanceSettings.homeAllRooms": "Mostrar todos los chats en Inicio",
    "appearanceSettings.homeAllRoomsDesc":
        "Añade un botón # para las salas que no están en ningún espacio",
    "appearanceSettings.keepRoomListOpen": "Mantener abierta la lista de salas",
    "appearanceSettings.roomListStyle": "Estilo de la lista de salas",
    "appearanceSettings.roomListStyleHint":
        "Con iconos o con las imágenes de las salas. El orden se elige en el menú de la lista de salas.",
    "appearanceSettings.roomListChannels": "Canales",
    "appearanceSettings.roomListClassic": "Clásico",
    "appearanceSettings.roomListClassicNames": "Clásico, sin mensajes",
    "appearanceSettings.roomPictureSize": "Tamaño de las imágenes",
    "appearanceSettings.roomPictureLarge": "Grande",
    "appearanceSettings.roomPictureMedium": "Mediano",
    "appearanceSettings.roomPictureSmall": "Pequeño",
    "appearanceSettings.donTAutoCloseTheRoom":
        "Al cambiar de espacio. Abrir una sala la cierra.",
    "appearanceSettings.timestamps": "Marcas de tiempo",
    "appearanceSettings.timeFormat": "Formato de hora",
    "appearanceSettings.dateFormat": "Formato de fecha",
    "appearanceSettings.customDatePattern": "Patrón de fecha personalizado",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Vista previa:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· tokens de date-fns, p. ej. yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Formato no válido: usa tokens de date-fns en minúscula como yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Mostrar siempre fechas absolutas",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "En lugar de «Hoy» y «Ayer»",
    "appearanceSettings.reduceMotion": "Reducir el movimiento",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "El ajuste del dispositivo también se aplica siempre",
    "appearanceSettings.custom": "Personalizado",
    "appearanceSettings.12Hour": "12 horas",
    "appearanceSettings.24Hour": "24 horas",
    "appearanceSettings.language": "Idioma",
    "appearanceSettings.layout": "Diseño",
    "appearanceSettings.displayLanguage": "Idioma de la interfaz",
    "appearanceSettings.displayLanguageHint": "Al cambiarlo se recarga la app.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Redirigiendo…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Cerrar los ajustes",
    "appSettings.searchSettings": "Buscar en los ajustes…",
    "appSettings.clearSearch": "Borrar búsqueda",
    "appSettings.searchSettings2": "Buscar en los ajustes",
    "appSettings.noSettingsMatch": "Ningún ajuste coincide",
    "appSettings.noSettingsMatch2":
        'Ningún ajuste coincide con "{searchQuery}".',
    "appSettings.resultCount":
        "{count, plural, one {# resultado} other {# resultados}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Redirigiendo…",
    "appShell.notificationAccountNotSignedIn":
        "Esa notificación es para {userId}, que no tiene la sesión iniciada en este dispositivo.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Hilo",
    "appShell.noRoomsYet": "Todavía no hay salas",
    "appShell.resizeRoomList": "Cambiar el tamaño de la lista de salas",
    "appShell.createARoomOrStartA":
        "Crea una sala o inicia un mensaje directo para empezar.",
    "appShell.nothingInHome": "No hay nada en Inicio",
    "appShell.allOfYourRoomsLiveIn":
        "Todas tus salas están en espacios: abre uno para verlas. Aquí aparecen las salas y los mensajes directos que no pertenecen a ningún espacio.",
    "appShell.noDmOpen": "No hay ninguna conversación abierta",
    "appShell.noDmOpenDesc":
        "Elige un mensaje directo de la lista o inicia uno nuevo.",
    "appShell.openRoomList": "Abrir la lista de salas",
    "appShell.someone": "Alguien",
    "appShell.isCalling": "{name} te está llamando",
    "appShell.incomingCall": "Llamada entrante",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "El almacenamiento de mensajes sin conexión no está disponible en esta sesión, así que el historial no se guardará para la próxima vez.",
    "appShell.couldnTSendYourReplyIt":
        "No se pudo enviar tu respuesta. Se ha guardado como borrador.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Tu respuesta desde la notificación se guardó como borrador",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Tu servidor deja de enviarte los mensajes de los usuarios bloqueados, así que los nuevos no se pueden mostrar. Para ocultar los mensajes de alguien y poder seguir leyéndolos, ignóralo. La lista se guarda en tu cuenta y se aplica a todas tus sesiones.",
    "blockedUsersSettings.youHavenTBlockedAnyone": "No has bloqueado a nadie.",
    "blockedUsersSettings.failed": "Error",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Usuarios ignorados",
    "ignoredUsers.description":
        "Los mensajes de los usuarios ignorados se contraen y puedes mostrar cualquiera de ellos. No recibes notificaciones suyas, y sus mensajes directos e invitaciones se ocultan. La lista se aplica a todas tus sesiones, pero es posible que otras aplicaciones no oculten nada.",
    "ignoredUsers.enabled": "Ocultar a los usuarios ignorados",
    "ignoredUsers.none": "No estás ignorando a nadie.",
    "ignoredUsers.failed":
        "No se pudo cambiar tu lista de ignorados. Inténtalo de nuevo.",
    "ignoredUsers.ignoreFor": "Ignorar durante",
    "ignoredUsers.oneDay": "1 día",
    "ignoredUsers.oneWeek": "1 semana",
    "ignoredUsers.untilTurnedOff": "Hasta que lo desactive",
    "ignoredUsers.until": "Ignorado hasta {time}",
    "ignoredUsers.messageFrom": "Mensaje de un usuario ignorado",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# mensaje ignorado} other {# mensajes ignorados}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# mensaje bloqueado} other {# mensajes bloqueados}}",
    "ignoredUsers.show": "Mostrar",
    "ignoredUsers.hide": "Ocultar",
    "ignoredUsers.invitesHidden":
        "Invitaciones de usuarios ignorados: {count} ocultas.",
    "ignoredUsers.invitesShown":
        "Mostrando invitaciones de usuarios ignorados.",
    "ignoredUsers.ignoreHint":
        "Contrae sus mensajes. Puedes seguir mostrándolos.",
    "ignoredUsers.blockHint": "Tu servidor deja de enviarte sus mensajes.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Los stickers de estas personas están ocultos en este dispositivo. Sus mensajes siguen visibles.",
    "hiddenStickerSendersSettings.noneHidden":
        "No has ocultado los stickers de nadie.",
    "hiddenStickerSendersSettings.unhide": "Mostrar",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Perfil",
    "callParticipantMenu.input": "Entrada",
    "callParticipantMenu.output": "Salida",
    "callParticipantMenu.opening": "Abriendo…",
    "callParticipantMenu.message": "Mensaje",
    "callParticipantMenu.mention": "Mencionar",
    "callParticipantMenu.userVolume": "Volumen del usuario",
    "callParticipantMenu.soundboardVolume": "Volumen del panel de sonidos",
    "callParticipantMenu.suppressNoise": "Suprimir su ruido de fondo",
    "callParticipantMenu.noiseAlreadyFiltered":
        "No hace falta: su aplicación ya lo hace",
    "callParticipantMenu.hideVideo": "Ocultar vídeo",
    "callParticipantMenu.kicking": "Expulsando…",
    "callParticipantMenu.confirmKick": "¿Confirmar la expulsión de {name}?",
    "callParticipantMenu.kickFromRoom": "Expulsar a {name} de la sala",
    "callParticipantMenu.banning": "Vetando…",
    "callParticipantMenu.confirmBan": "¿Confirmar el veto a {name}?",
    "callParticipantMenu.ban": "Vetar a {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "No se pudo abrir un mensaje directo",
    "callParticipantMenu.couldNotKick": "No se pudo expulsar a {name}",
    "callParticipantMenu.couldNotBan": "No se pudo vetar a {name}",
    "callParticipantMenu.disconnectFromVoice": "Desconectar de la voz",
    "callParticipantMenu.disconnecting": "Desconectando…",
    "callParticipantMenu.confirmDisconnect":
        "¿Confirmar la desconexión de {name} de la voz?",
    "callParticipantMenu.couldNotDisconnect": "No se pudo desconectar a {name}",
    "callKick.notPermitted": "No puedes desconectar a este miembro de la voz",
    "callKick.removedFromVoice": "{name} te ha sacado del canal de voz",
    "callKick.removedByServer": "Te han sacado de la llamada",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Cifrada de extremo a extremo: solo las personas de esta llamada pueden verla y oírla.",
    "callEncryption.encryptedShort": "Cifrada",
    "callEncryption.partial":
        "Cifrada de extremo a extremo, salvo {names}: su aplicación envía audio y vídeo sin cifrar. Tú puedes oírles y verles, pero ellos no a ti hasta que su aplicación admita llamadas cifradas.",
    "callEncryption.partialShort": "Cifrada en parte",
    "callEncryption.notEncrypted":
        "No está cifrada de extremo a extremo: el servidor de llamadas puede ver y oír esta llamada. Las llamadas en salas cifradas sí lo están.",
    "callPopout.blocked":
        "No se pudo abrir la ventana emergente. Permite las ventanas emergentes para este sitio e inténtalo de nuevo.",
    "callPopout.bringBack": "Traer de vuelta",
    "callPopout.focusWindow": "Mostrar ventana",
    "callPopout.inOtherWindow":
        "Esta llamada está abierta en una ventana emergente.",
    "callPopout.popOut": "Sacar la llamada a una ventana",
    "callPopout.returnToMain": "Volver a la ventana principal",
    "callPopout.windowTitle": "{room} (llamada)",
    "callView.ringing": "Llamando…",
    "callView.openChat": "Abrir chat",
    "callView.noOneIsInThisCall": "No hay nadie en esta llamada",
    "callView.backToGrid": "Volver a la cuadrícula",
    "callView.widgets": "Widgets",
    "callView.noWidgets": "No hay widgets en esta sala.",
    "callView.openWidgetInCall": "Abrir {widget} en la llamada",
    "callView.closeWidgetInCall": "Cerrar {widget} en la llamada",
    "callView.focusWidget": "Mostrar {widget}",
    "callView.closeWidget": "Cerrar widget",
    "callView.widgetInMainWindow": "Abrir en la ventana principal",
    "callView.widgetInCall": "Abierto en la llamada",
    "callView.openInCall": "Abrir en la llamada",
    "callView.showWidgetHere": "Mostrar aquí en su lugar",
    "callView.screenShareQuality": "Calidad de la pantalla compartida",
    "callView.optionsFor": "Opciones para {name}",
    "callView.muted": "Silenciado",
    "callView.deafened": "Ensordecido",
    "callView.mutedForYou": "Silenciado para ti",
    "callView.deviceCountPill": "{count} dispositivos",
    "callView.thisDevice": "Este dispositivo",
    "callView.enableAudio": "Activar el audio",
    "callView.onHold": "En espera mientras hay otra llamada activa",
    "callView.resume": "Reanudar",
    "callView.speakerOn": "Usar el altavoz",
    "callView.speakerOff": "Dejar de usar el altavoz",
    "callView.unmute": "Activar el micrófono",
    "callView.undeafen": "Activar el sonido",
    "callView.deafen": "Ensordecer",
    "callView.disconnect": "Desconectar",
    "callView.joinCall": "Unirse a la llamada",
    "callView.muteShareAudio": "Silenciar audio compartido",
    "callView.unmuteShareAudio": "Reactivar audio compartido",
    "callView.you": "Tú",
    "callView.sScreen": "Pantalla de {name}",
    "callView.yourScreen": "Tu pantalla",
    "callView.exitSpotlightFor": "Quitar el foco de {label}",
    "callView.spotlight": "Poner el foco en {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Crear encuesta",
    "createPollDialog.create": "Crear",
    "createPollDialog.hideResultsUntilClosed":
        "Ocultar resultados hasta cerrar la encuesta",
    "createPollDialog.question": "Pregunta",
    "createPollDialog.askSomething": "Pregunta algo…",
    "createPollDialog.options": "Opciones",
    "createPollDialog.option": "Opción {value}",
    "createPollDialog.removeOption": "Quitar opción",
    "createPollDialog.addOption": "+ Añadir opción",
    "createPollDialog.allowSelectingMultipleOptions":
        "Permitir seleccionar varias opciones",
    "createPollDialog.creating": "Creando…",
    "createPollDialog.failedToCreatePoll": "No se pudo crear la encuesta",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "El cifrado está desactivado en este dispositivo porque se quedó sin almacenamiento: no se pueden leer ni enviar mensajes cifrados. Libera espacio y vuelve a intentarlo.",
    "cryptoUnavailableBanner.offLocked":
        "El cifrado está desactivado en este dispositivo porque una notificación aún estaba usando sus claves: no se pueden leer ni enviar mensajes cifrados.",
    "cryptoUnavailableBanner.offOther":
        "El cifrado está desactivado en este dispositivo: no se pueden leer ni enviar mensajes cifrados y sus claves de cifrado no se publicaron.",
    "cryptoUnavailableBanner.tryAgain": "Reintentar",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Libera espacio primero",
    "cryptoUnavailableBanner.syncPaused":
        "El cifrado no pudo iniciarse, así que esta sesión dejó de sincronizar para conservar las claves que otros te envían. Recarga para intentarlo de nuevo.",
    "cryptoUnavailableBanner.syncPaused.app":
        "El cifrado no pudo iniciarse, así que esta sesión dejó de sincronizar para conservar las claves que otros te envían. Reinicia Zam para intentarlo de nuevo.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Descartar el aviso de cifrado",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Panel de sonidos",
    "soundboard.yourVolume": "Volumen de tus sonidos",
    "soundboard.empty":
        "Aún no hay sonidos. Añade algunos en Ajustes, Emotes, o en los ajustes de una sala.",
    "soundboard.sendFailed": "No se pudo enviar ese sonido a la llamada.",
    "soundboard.add": "Añadir un sonido",
    "soundboard.limits":
        "Archivos de audio de hasta {seconds} segundos y {kb} KB.",
    "soundboard.pack": "Paquete",
    "soundboard.newPack": "Nuevo paquete",
    "soundboard.packName": "Nombre del paquete",
    "soundboard.enterAPackName": "Introduce un nombre para el paquete.",
    "soundboard.name": "Nombre del sonido",
    "soundboard.uploadFailed": "No se pudo subir el sonido.",
    "soundboard.removeFailed": "No se pudo quitar.",
    "soundboard.previewFailed": "No se pudo reproducir ese sonido.",
    "soundboard.preview": "Escuchar",
    "soundboard.remove": "Quitar sonido",
    "soundboard.notFound": "Ese sonido ya no está en el paquete.",
    "soundboard.noSounds": "No hay sonidos en este paquete",
    "soundboard.deletePack": "Eliminar paquete",
    "soundboard.deletePackDetail":
        "Se eliminarán el paquete y todos sus sonidos.",
    "soundboard.normalizeTitle": "¿Normalizar «{name}»?",
    "soundboard.normalizeDetail":
        "Los sonidos que se desvíen 1 dB o más del volumen objetivo se vuelven a codificar, lo que puede reducir un poco su calidad.",
    "soundboard.inheritedFrom": "De {sourceName}",
    "soundboard.addToMine": "Añadir a los míos",
    "soundboard.useEverywhere": "Usar en todas las llamadas",
    "soundboard.usedEverywhere": "En todas las llamadas",
    "soundboard.useEverywhereHint":
        "Ofrece este paquete en tus llamadas de todas las salas, no solo de esta.",
    "soundboard.globalFailed":
        "No se pudo cambiar dónde se ofrece este paquete.",
    "soundboard.addedToYours":
        "{count, plural, one {Se añadió # sonido a tu paquete.} other {Se añadieron # sonidos a tu paquete.}}",
    "soundboard.heardInCall": "Reproducidos en esta llamada",
    "soundboard.addToMySoundboard": "Añadir a mi soundboard",
    "soundboard.addToMineNamed": "Añadir {name} a mi soundboard",
    "soundboard.copyFailed": "No se pudo añadir el sonido.",
    "soundboard.joinSoundFailed": "No se pudo guardar tu sonido de entrada.",
    "soundboard.alreadyYours": "Ya está en tu paquete.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Usa de 1 a 100 letras, números, guiones o guiones bajos (A-Z, 0-9). Los espacios se convierten en guiones bajos.",
    "soundboard.noPermission": "No puedes editar sonidos en esta sala.",
    "soundboard.notAudio": "Eso no es un archivo de audio.",
    "soundboard.tooBig": "Ese archivo es demasiado grande.",
    "soundboard.tooLong":
        "Los sonidos pueden durar como máximo {seconds} segundos.",
    "soundboard.unreadable": "No se pudo leer ese archivo de audio.",
    "soundboard.emoji": "Emoji",
    "soundboard.noEmoji": "Sin emoji",
    "soundboard.clearEmoji": "Quitar emoji",
    "soundboard.editEmoji": "Editar emoji",
    "soundboard.emojiFailed": "No se pudo guardar ese emoji.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Elegir imagen",
    "packUpload.chooseSound": "Elegir sonido",
    "packUpload.stop": "Detener",
    "packUpload.notAnImage":
        "Ese archivo no es una imagen. Usa una imagen o un vídeo de hasta 20 segundos y 8 MB.",
    "packUpload.imageHint":
        "Para que se vea nítido, usa al menos 128×128 píxeles para emojis y 512×512 para stickers. Los emojis y stickers no se cifran, ni siquiera en salas cifradas, así que tu servidor puede verlos.",
    "packUpload.failed": "No se pudo añadir ese archivo.",
    "packUpload.volume": "Volumen",
    "packUpload.normalize": "Normalizar",
    "packUpload.clipping":
        "A este volumen el sonido se saturará. Bájalo para evitar distorsión.",
    "soundboard.normalize": "Normalizar volumen",
    "soundboard.normalizeProgress": "{done} de {total} normalizados",
    "soundboard.normalizeStop": "Detener",
    "soundboard.normalizeDone":
        "Normalizados: {changed}, omitidos: {skipped}, con error: {failed}.",
    "soundboard.normalizeStopped":
        "Detenido. Normalizados: {changed}, omitidos: {skipped}, con error: {failed}.",
    "soundboard.normalizeFailed":
        "No se pudieron guardar los sonidos normalizados.",
    "customPackSettings.add": "Añadir {singular}",
    "customPackSettings.shortcode": "código corto",
    "customPackSettings.sticker": "Sticker",
    "customPackSettings.remove": "Quitar {toLowerCase}",
    "customPackSettings.removeDetail":
        "Los mensajes en los que ya se envió seguirán mostrándolo.",
    "customPackSettings.image": "Imagen",
    "customPackSettings.chooseAtLeastOneUsage": "Elige al menos un uso.",
    "customPackSettings.failedToRemove": "No se pudo quitar {singular}",
    "customPackSettings.failedToUpdateUsage": "No se pudo actualizar el uso",
    "customPackSettings.noCustomImages": "No hay imágenes personalizadas",
    "customPackSettings.noCustomEmojis": "No hay emojis personalizados",
    "customPackSettings.noCustomStickers": "No hay stickers personalizados",
    "customPackSettings.stagedPreview":
        "Vista previa de la imagen seleccionada",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(vacío)",
    "debugEventItem.redacted": "CENSURADO",
    "debugEventItem.id": "id: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "PANEL DE DEPURACIÓN",
    "debugPanel.sync": "Sincronización:",
    "debugPanel.refresh": "↻ actualizar",
    "debugPanel.copied": "copiado",
    "debugPanel.copy": "⧉ copiar",
    "debugPanel.unreadState": "ESTADO DE NO LEÍDOS",
    "debugPanel.unread": "no leídos:",
    "debugPanel.highlight": "destacados:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx en la cronología:",
    "debugPanel.noReceipt": "sin confirmación",
    "debugPanel.n1NotInWindow": "-1 (¡fuera de la ventana!)",
    "debugPanel.events": "/ {totalEvents} eventos",
    "debugPanel.lastEventSender": "remitente del último evento:",
    "debugPanel.me": "(yo:",
    "debugPanel.notificationEventsAfterReadMarker":
        "eventos de notificación tras el marcador de lectura:",
    "debugPanel.from": "[{formatTs}] {getType} de {value} - {msgPreview}",
    "debugPanel.pushRules": "REGLAS DE NOTIFICACIÓN",
    "debugPanel.default": "(predeterminada)",
    "debugPanel.actions": "acciones: {stringify}",
    "debugPanel.conditions": "condiciones: {stringify}",
    "debugPanel.noPushRulesFound": "no se encontraron reglas de notificación",
    "debugPanel.readReceiptsEventsWithReceipts":
        "CONFIRMACIONES DE LECTURA ({length} eventos con confirmaciones)",
    "debugPanel.noReceipts": "sin confirmaciones",
    "debugPanel.urlPreviewInspector": "INSPECTOR DE VISTAS PREVIAS DE URL",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "MENSAJES DEL ALMACÉN ({length}) - lo que muestra la interfaz",
    "debugPanel.redacted": "CENSURADO",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "vacío",
    "debugPanel.pendingEvents": "EVENTOS PENDIENTES ({length})",
    "debugPanel.rawTimelineEvents": "CRONOLOGÍA EN BRUTO ({length} eventos)",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Aceleración por hardware",
    "gpuDebug.hardwareAccelerationHint":
        "Desactívalo si los vídeos salen negros. Requiere reiniciar.",
    "gpuDebug.gameAuto": "Reiniciar sin la GPU si un juego hace que falle",
    "gpuDebug.gameAutoHint":
        "Si un juego ocupa la memoria de la GPU y los gráficos de Zam fallan una y otra vez, Zam se reinicia sin aceleración por hardware hasta que se cierre el juego. La próxima vez se reiniciará en cuanto empiece ese juego. Requiere la detección de juegos en Ajustes > General. Espera a que termine una llamada.",
    "gpuDebug.gameAutoBlind":
        "Zam no puede ver tus juegos: activa la detección de juegos en Ajustes > General y permite el acceso que pida.",
    "gpuDebug.gameAutoActive":
        "Funcionando sin GPU hasta que se cierre el juego.",
    "gpuDebug.restartToApply": "Reinicia Zam para aplicar este cambio.",
    "gpuDebug.restart": "Reiniciar",
    "gpuDebug.videoDecoding": "Decodificación de vídeo",
    "gpuDebug.decodeHardware": "Hardware",
    "gpuDebug.decodeSoftware": "Software",
    "gpuDebug.decodeUnsupported": "No compatible",
    "gpuDebug.videoEncode": "Codificación de vídeo por hardware",
    "gpuDebug.videoEncodeHint":
        "Desactívalo si otros ven mal la imagen. Requiere reiniciar.",
    "gpuDebug.videoEncodeCrashed":
        "Se desactivó automáticamente porque el controlador gráfico falló al codificar. Vuelve a activarse tras actualizar el controlador, o actívalo de nuevo para reintentarlo.",
    "gpuDebug.videoEncoding": "Codificación de vídeo",
    "gpuDebug.videoEncodingHint":
        "Las llamadas envían el códec elegido en Voz y vídeo (H.264 por defecto). El panel de estadísticas de la llamada muestra qué codificador usa.",
    "gpuDebug.encodeTest": "Ejecutar prueba de codificación H.264",
    "gpuDebug.encodeTestHint":
        "Codifica 60 fotogramas por tamaño como lo hace una llamada. El hardware debería ser mucho más rápido por fotograma que el software.",
    "gpuDebug.encodeTestRejected": "Rechazado por el codificador",
    "gpuDebug.encodeTestResult": "{chunks} fragmentos, {ms} ms por fotograma",
    "gpuDebug.skiaGraphite": "Renderizador Skia Graphite (experimental)",
    "gpuDebug.skiaGraphiteHint":
        "Desactívalo si la ventana parpadea. Requiere reiniciar.",
    "gpuDebug.skiaGraphiteFailed":
        "Desactivado automáticamente porque falló al iniciar o bloqueó el proceso de GPU. Actívalo de nuevo para reintentar.",
    "gpuDebug.nvidiaEncode": "Codificación de vídeo NVIDIA (experimental)",
    "gpuDebug.nvidiaEncodeHint":
        "Llamadas y pantalla en H.264 con NVENC. Requiere reiniciar.",
    "gpuDebug.featureStatus": "Estado de las funciones",
    "gpuDebug.details": "Detalles",
    "gpuExperiments.title": "Experimentos de GPU",
    "gpuExperiments.intro":
        "Para probar problemas de vídeo. Los cambios se aplican tras reiniciar. Si Zam no sigue abierto 15 segundos, el siguiente inicio los omite.",
    "gpuExperiments.paused":
        "El último inicio con estas opciones falló, así que están desactivadas. Cambia una para volver a intentarlo.",
    "gpuExperiments.driver": "Controlador de vídeo y capa de Vulkan",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Registros",
    "gpuExperiments.on": "Activado",
    "gpuExperiments.test": "Probar la reproducción de vídeo",
    "gpuExperiments.testHint":
        "Reproduce cinco clips cortos y comprueba la imagen. Todos deberían mostrar barras roja, verde y azul.",
    "gpuExperiments.run": "Iniciar",
    "gpuExperiments.testing": "Probando…",
    "gpuExperiments.report": "Informe",
    "gpuExperiments.reportHint":
        "Resultados, detalles de la GPU, opciones y registro en un solo texto. Puede contener nombres de servidores.",
    "gpuExperiments.tenBitHint":
        "nv12: fotogramas de 8 bits (predeterminado en NVIDIA). p010: 10 bits completos. relabel: fotogramas de 8 bits presentados como 10 bits. off: sin vídeo de 10 bits en la GPU.",
    "gpuExperiments.sandboxHint": "Menos seguro. Solo para una prueba rápida.",
    "gpuExperiments.keepAfterCrash": "Mantener Vulkan tras los fallos",
    "gpuExperiments.keepAfterCrashHint":
        "Si no, Zam vuelve a la ruta GL tras dos fallos de la GPU durante un vídeo.",
    "gpuExperiments.log": "Guardar la salida en un registro",
    "gpuExperiments.logHint":
        "Actívalo junto con cualquiera de los registros de abajo.",
    "gpuExperiments.allLogs": "Activar todos los registros",
    "gpuExperiments.showLog": "Mostrar registro",
    "gpuExperiments.clearLog": "Vaciar registro",
    "gpuExperiments.logEmpty": "El registro está vacío.",
    "gpuExperiments.extraEnv": "Variables de entorno adicionales",
    "gpuExperiments.extraEnvHint":
        "NOMBRE=valor, separadas por espacios. Solo se aceptan NVD_, ZAM_VK_, __GL_ y algunas más.",
    "gpuExperiments.extraFeatures": "Funciones adicionales de Chromium",
    "gpuExperiments.extraDisabledFeatures":
        "Funciones de Chromium que desactivar",
    "gpuExperiments.extraSwitches": "Parámetros adicionales de Chromium",
    "gpuExperiments.extraSwitchesHint":
        "Separados por espacios. Solo se aceptan los de gráficos y vídeo.",
    "gpuExperiments.reset": "Restablecer todo",
    "gpuDebug.nvidiaVideo": "Decodificación de vídeo NVIDIA",
    "gpuDebug.nvidiaVideoHint":
        "Automático usa Vulkan, salvo en Wayland, donde está apagado",
    "gpuDebug.nvidiaVideoActive": "En uso ahora.",
    "gpuDebug.nvidiaVideoInactive": "Sin usar ahora.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam volvió a la ruta GL después de que fallara el proceso de la GPU. Elige Vulkan para intentarlo de nuevo.",
    "gpuDebug.nvidiaVideoAuto": "Automático",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Desactivado",
    "settingsNav.keybinds": "Atajos de teclado",
    "settingsSearch.spaceClickOverview":
        "Mostrar la vista general del espacio en lugar de abrir una sala",
    "settingsSearch.keyboardShortcuts": "Atajos de teclado",
    "keybinds.intro":
        "Haz clic en un atajo para cambiarlo y pulsa las teclas nuevas. Los atajos funcionan mientras Zam está en primer plano. Pulsar para hablar y pulsar para silenciar también pueden usar un botón lateral del ratón o una sola tecla modificadora.",
    "keybinds.resetAll": "Restablecer todo",
    "keybinds.removedFrom": "Esas teclas se quitaron de: {actions}",
    "keybinds.changeFor": "Cambiar el atajo de {action}",
    "keybinds.pressKey": "Pulsa las teclas… (Esc cancela)",
    "keybinds.pressKeyOrButton":
        "Pulsa una tecla o un botón del ratón… (Esc cancela)",
    "keybinds.notSet": "Sin asignar",
    "keybinds.clear": "Quitar atajo",
    "keybinds.clearFor": "Quitar el atajo de {action}",
    "keybinds.reset": "Restablecer valor predeterminado",
    "keybinds.resetFor": "Restablecer {action} a su valor predeterminado",
    "keybinds.pushToTalkHint":
        "Asignar una tecla activa pulsar para hablar: en las llamadas tu micrófono solo transmite mientras la mantienes pulsada.",
    "keybinds.pushToMuteHint":
        "Tu micrófono se silencia mientras la mantienes pulsada.",
    "keybinds.navigateBackHint":
        "El botón de retroceso de tu ratón también lo hace.",
    "keybinds.navigateForwardHint":
        "El botón de avance de tu ratón también lo hace.",
    "keybinds.globalVoice": "Funcionar cuando Zam no está en primer plano",
    "keybinds.globalVoiceHint":
        "Las teclas de voz y modo streamer funcionan en otras apps",
    "keybinds.globalWayland":
        "No disponible aquí: este escritorio Wayland no ofrece atajos globales a las aplicaciones (el portal GlobalShortcuts), así que los atajos de voz solo funcionan mientras Zam está en primer plano.",
    "keybinds.globalPermission":
        "macOS tiene que permitirlo primero: activa Zam en Ajustes del Sistema > Privacidad y seguridad > Accesibilidad y vuelve a Zam.",
    "keybinds.globalOpenSettings": "Abrir Ajustes del Sistema",
    "keybinds.globalError":
        "Zam no pudo empezar a escuchar teclas en otras aplicaciones ({error}). Los atajos de voz funcionan mientras Zam está en primer plano.",
    "keybinds.globalPortalHint":
        "Funciona en otras apps. Tu escritorio puede pedir confirmación.",
    "keybinds.globalPortalAssigned": "Teclas que asignó tu escritorio:",
    "keybinds.globalPortalMouse":
        "Los botones del ratón no pueden ser atajos del escritorio: elige una tecla para ellos en los ajustes de tu escritorio.",
    "keybinds.globalPortalConfigure": "Cambiar en los ajustes del sistema",
    "keybinds.globalPortalError":
        "Tu escritorio no configuró los atajos ({error}). Desactiva y vuelve a activar esta opción para reintentarlo.",
    "keybinds.helpTitle": "Atajos de teclado",
    "keybinds.customize": "Personalizar",
    "keybinds.category.navigation": "Navegación",
    "keybinds.category.chat": "Chat",
    "keybinds.category.voice": "Voz y llamadas",
    "keybinds.category.app": "Aplicación",
    "keybinds.category.plugins": "Plugins",
    "keybinds.action.quickSwitcher": "Selector rápido",
    "keybinds.action.prevChannel": "Canal anterior",
    "keybinds.action.nextChannel": "Canal siguiente",
    "keybinds.action.prevUnreadChannel": "Canal sin leer anterior",
    "keybinds.action.nextUnreadChannel": "Canal sin leer siguiente",
    "keybinds.action.prevMentionChannel": "Canal anterior con menciones",
    "keybinds.action.nextMentionChannel": "Canal siguiente con menciones",
    "keybinds.action.prevServer": "Espacio anterior",
    "keybinds.action.nextServer": "Espacio siguiente",
    "keybinds.action.goToHome": "Ir a Inicio",
    "keybinds.action.goToSpace": "Ir al espacio {n}",
    "keybinds.action.navigateBack": "Atrás",
    "keybinds.action.navigateForward": "Adelante",
    "keybinds.action.previousTextChannel": "Volver al canal anterior",
    "keybinds.action.returnToCall": "Volver a la llamada",
    "keybinds.action.markChannelRead": "Marcar canal como leído",
    "keybinds.action.markServerRead": "Marcar espacio como leído",
    "keybinds.action.jumpToOldestUnread": "Ir al mensaje sin leer más antiguo",
    "keybinds.action.emojiPicker": "Selector de emojis",
    "keybinds.action.gifPicker": "Selector de GIF",
    "keybinds.action.stickerPicker": "Selector de stickers",
    "keybinds.action.uploadFile": "Subir un archivo",
    "keybinds.action.search": "Buscar",
    "keybinds.action.togglePins": "Mensajes fijados",
    "keybinds.action.toggleInbox": "Bandeja de notificaciones",
    "keybinds.action.toggleMembers": "Lista de miembros",
    "keybinds.action.toggleMute": "Silenciar/activar micrófono",
    "keybinds.action.toggleDeafen": "Ensordecer/activar audio",
    "keybinds.action.pushToTalk": "Pulsar para hablar",
    "keybinds.action.pushToMute": "Pulsar para silenciar",
    "keybinds.action.answerCall": "Responder llamada entrante",
    "keybinds.action.declineCall": "Rechazar llamada entrante",
    "keybinds.action.startCall": "Iniciar o unirse a una llamada en esta sala",
    "keybinds.action.toggleCamera": "Activar/desactivar cámara",
    "keybinds.action.toggleScreenShare": "Iniciar/detener pantalla compartida",
    "keybinds.action.leaveCall": "Salir de la llamada",
    "keybinds.action.openSettings": "Abrir ajustes",
    "keybinds.action.createDm": "Nuevo mensaje directo",
    "draftDm.intro": "Este es el comienzo de tus mensajes directos con {name}.",
    "draftDm.lazyNote":
        "No se crea nada hasta que envíes tu primer mensaje. Entonces se invitará a {name}.",
    "draftDm.placeholder": "Mensaje para {name}",
    "draftDm.send": "Enviar",
    "draftDm.starting": "Iniciando conversación...",
    "draftDm.encrypted": "Tendrá cifrado de extremo a extremo",
    "draftDm.discard": "Descartar borrador",
    "draftDm.couldNotStart": "No se pudo iniciar la conversación",
    "keybinds.action.createOrJoinSpace": "Crear o unirse a un espacio",
    "keybinds.action.shortcutsHelp": "Mostrar atajos de teclado",
    "keybinds.action.toggleDebug": "Mostrar/ocultar panel de depuración",
    "keybinds.action.toggleStreamerMode":
        "Activar o desactivar el modo streamer",
    "quickSwitcher.title": "¿Adónde quieres ir?",
    "quickSwitcher.placeholder": "Buscar salas, mensajes directos y espacios",
    "quickSwitcher.recentAndUnread": "Recientes y sin leer",
    "quickSwitcher.noResults": "Sin coincidencias",
    "quickSwitcher.mentioned": "Mencionado",
    "quickSwitcher.space": "Espacio",
    "quickSwitcher.home": "Inicio",
    "quickSwitcher.hint": "↑↓ para moverte, Intro para abrir, Esc para cerrar",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Desarrollador",
    "debugSettings.showAllEvents": "Mostrar todos los eventos",
    "debugSettings.orderHints": "Pistas de orden de mensajes",
    "debugSettings.orderHintsHint":
        "Ordena según lo último que vio cada persona, no según el servidor",
    "debugSettings.disableGallerySend": "No enviar galerías",
    "debugSettings.disableGallerySendHint":
        "Envía cada archivo por separado, no como galería (MSC4274)",
    "debugSettings.preUploadAttachments": "Subir adjuntos antes de enviar",
    "debugSettings.preUploadAttachmentsHint":
        "Envío más rápido. Lo que quites también cuenta en tu límite.",
    "debugSettings.lowMemoryDecoding": "Decodificar fotos con poca memoria",
    "debugSettings.lowMemoryDecodingHint":
        "Decodifica las fotos cifradas de una en una. Menos memoria, más lento.",
    "debugSettings.matrixUriRoomLinks": "Enlaces a salas como URI matrix:",
    "debugSettings.matrixUriRoomLinksHint":
        "En vez de matrix.to. Algunos clientes no los abren.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Menú de mensajes del sistema en escritorio",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "El clic derecho abre el menú del sistema, no el de Zam",
    "debugSettings.imageMaxMegabytes": "Tamaño máximo de imagen (MB)",
    "debugSettings.imageMaxMegabytesHint":
        "Las imágenes más grandes muestran una tarjeta de descarga en lugar de cargarse. 0 = sin límite.",
    "debugSettings.imageMaxMegapixels":
        "Resolución máxima de imagen (megapíxeles)",
    "debugSettings.imageMaxMegapixelsHint":
        "Las imágenes con más píxeles muestran una tarjeta de descarga en lugar de cargarse. 0 = sin límite.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Tu servidor no admite eventos sticky.",
    "debugSettings.stickyCallMembership": "Membresía de llamada sticky",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Los clientes que solo leen el estado no te verán.",
    "debugSettings.indexSync": "Sincronización del índice de mensajes",
    "debugSettings.indexSyncHint":
        "Las entradas del índice de búsqueda se intercambian con tus otras sesiones verificadas. Ambas sesiones deben usar esta versión. Sesiones: elegibles / verificadas / todas. Fragmentos: enviados / recibidos.",
    "debugSettings.indexSyncOff":
        "La sincronización del índice no está activa: requiere activar la indexación de salas cifradas.",
    "debugSettings.indexSyncNow": "Sincronizar ahora",
    "debugSettings.indexSyncNever": "nunca",
    "debugSettings.searchIndex": "Índice de búsqueda",
    "debugSettings.searchIndexHint":
        "Indexa ahora todo el historial de cada sala cifrada de este dispositivo, en lugar de hacerlo lentamente en segundo plano. Usa red y almacenamiento mientras se ejecuta.",
    "debugSettings.searchIndexBuild": "Crear índice completo ahora",
    "debugSettings.searchIndexCancel": "Cancelar",
    "debugSettings.searchIndexBar": "Progreso del índice completo",
    "debugSettings.searchIndexProgress":
        "{done} de {total} salas terminadas, {messages} mensajes añadidos",
    "debugSettings.searchIndexPages": "{pages} páginas cargadas",
    "debugSettings.searchIndexCurrentRoom": "Indexando: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Poniéndose al día con los mensajes recientes de {room}",
    "debugSettings.searchIndexHistoryRoom": "Indexando {room}, hasta {date}",
    "debugSettings.searchIndexStartRoom":
        "Indexando {room}, se llegó a su primer mensaje",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# sala tuvo un error y se reintentará más tarde} other {# salas tuvieron un error y se reintentarán más tarde}}",
    "debugSettings.searchIndexWaitingSync":
        "Esperando a que la sincronización se actualice",
    "debugSettings.searchIndexComplete":
        "Terminado: todas las salas cifradas están indexadas.",
    "debugSettings.searchIndexPartial":
        "Terminado, pero {failed} salas aún no están listas. El rastreador en segundo plano las reintentará.",
    "debugSettings.searchIndexStorage":
        "Detenido: el almacenamiento está casi lleno.",
    "debugSettings.prefetchTitle": "Descarga en segundo plano (Android)",
    "debugSettings.prefetchHint":
        "Descarga páginas cifradas del historial en segundo plano mientras la app no está en primer plano. Siguen cifradas hasta que el índice las lee.",
    "debugSettings.prefetchPages": "Páginas en espera",
    "debugSettings.prefetchSize": "Tamaño",
    "debugSettings.prefetchRooms": "Salas",
    "debugSettings.prefetchLastRun": "Última ejecución",
    "debugSettings.prefetchLastResult": "Último resultado",
    "debugSettings.prefetchLastError": "Último error",
    "debugSettings.prefetchRefresh": "Actualizar",
    "debugSettings.searchIndexAborted": "Cancelado.",
    "debugSettings.searchIndexUnavailable":
        "Detenido: el índice no se ejecuta en este dispositivo.",
    "debugSettings.searchIndexDisabled":
        "Activa primero la indexación de salas cifradas en los ajustes de privacidad.",
    "debugSettings.searchIndexNotRunning":
        "El índice no se está ejecutando ahora. Empieza cuando la app termine de cargar.",
    "debugSettings.indexSyncSessions": "Sesiones",
    "debugSettings.indexSyncAsked": "Consultado",
    "debugSettings.indexSyncRoomsMissing": "Salas con huecos",
    "debugSettings.indexSyncRequestsReceived": "Solicitudes recibidas",
    "debugSettings.indexSyncChunks": "Fragmentos",
    "debugSettings.indexSyncMerged": "Entradas combinadas",
    "debugSettings.indexSyncRedactions": "Eliminaciones sincronizadas",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Muestra cada evento de la cronología de Matrix en el historial del chat.",
    "debugSettings.ignoreCodecSupport":
        "Ignorar la compatibilidad de códecs informada",
    "debugSettings.ignoreCodecSupportHint":
        "Envía el códec elegido aunque otros no puedan verlo",
    "debugSettings.h264ProfileFix": "Corrección del perfil H.264 de la GPU",
    "debugSettings.h264ProfileFixHint":
        "Mantiene H.264 en GPU si el servidor pide Constrained Baseline",
    "debugSettings.voiceProcessing": "Procesamiento de voz",
    "debugSettings.pauseGate": "Puerta de pausas",
    "debugSettings.pauseGateHint":
        "Pausas 20 dB más bajas. Puede cortar inicios suaves.",
    "debugSettings.noiseAttenuationLimit":
        "Límite de supresión de ruido: {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "Para DeepFilterNet3 y DPDFNet. 100 es sin límite (por defecto {value}).",
    "debugSettings.soundboardInterval": "Intervalo del soundboard: {value} ms",
    "debugSettings.soundboardIntervalHint":
        "Se ignoran los sonidos más seguidos de una persona (250 por defecto)",
    "debugSettings.syncStatus": "Estado de la sincronización",
    "debugSettings.clientLogs": "Registros del cliente",
    "debugSettings.clientLogsHint":
        "Todo lo que la aplicación ha registrado desde que se inició, sin tokens, contraseñas ni claves. Envíalo al informar de un error.",
    "debugSettings.copyLogs": "Copiar registros",
    "debugSettings.saveLogs": "Guardar registros",
    "debugSettings.clientLogsCopyFailed": "No se pudieron copiar los registros",
    "debugSettings.clientLogsSaveFailed":
        "No se pudieron guardar los registros",
    "debugSettings.webViewDebugging": "Depuración de WebView",
    "debugSettings.webViewDebuggingHint":
        "Inspecciona por USB en chrome://inspect. Sigue activo al reiniciar.",
    "debugSettings.syncLog": "Registro de sincronización",
    "debugSettings.syncLogEmpty":
        "Todavía no hay nada registrado. Aquí aparecen los reinicios, las solicitudes fallidas y los reinicios de la cronología.",
    "debugSettings.refresh": "Actualizar",
    "debugSettings.copied": "Copiado",
    "debugSettings.startupTiming": "Tiempo de inicio",
    "debugSettings.startupTimingHint":
        "Tiempo desde la carga de la página hasta cada paso de inicio. Copia para compartir.",
    "debugSettings.startupTimingEmpty":
        "Aún no se han registrado pasos de inicio.",
    "debugSettings.startupTimingRow": "+{dt} ms (en {at} ms)",
    "debugSettings.copyTiming": "Copiar tiempos",
    "debugSettings.useSlidingSync": "Usar sincronización deslizante",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Experimental. Al cambiarlo se recarga la app.",
    "debugSettings.pushStatus": "Estado de las notificaciones push",
    "debugSettings.lastError": "Último error: {lastError}",
    "debugSettings.runDiagnostics": "Ejecutar diagnóstico",
    "debugSettings.homeserverPushers": "Pushers del servidor base",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "El servidor base no tiene pushers registrados para esta cuenta.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Un pusher coincide con la URL de la pasarela configurada.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Ningún pusher coincide con la URL de la pasarela configurada.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(ninguno)",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(falta)",
    "debugSettings.vapidKey": "Clave VAPID: {value}",
    "debugSettings.permission": "permiso: {permission}",
    "debugSettings.subscription": "suscripción: {value}",
    "debugSettings.notFound": "no encontrado",
    "debugSettings.homeserverPusher": "pusher del servidor base: {value}",
    "debugSettings.error": "error: {error}",
    "debugSettings.gatewaySygnalFirebase": "Pasarela (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Pasarela accesible",
    "debugSettings.gatewayNotReachable": "Pasarela no accesible",
    "debugSettings.nativeSessionPushEnrichment":
        "Sesión nativa (enriquecimiento de notificaciones push)",
    "debugSettings.homeserver": "servidor base: {value}",
    "debugSettings.user": "usuario: {value}",
    "debugSettings.device": "dispositivo: {value}",
    "debugSettings.accessToken": "token de acceso: {value}",
    "debugSettings.hideMessageText": "ocultar el texto del mensaje: {value}",
    "debugSettings.notificationRulesServer":
        "Reglas de notificación (servidor)",
    "debugSettings.syncMode": "Modo de sincronización",
    "debugSettings.slidingSyncMsc4186": "Sincronización deslizante (MSC4186)",
    "debugSettings.classicSyncV2": "/sync clásico (v2)",
    "debugSettings.syncState": "Estado de la sincronización",
    "debugSettings.fallback": "Alternativa",
    "debugSettings.slidingSyncEndpoint":
        "Endpoint de sincronización deslizante",
    "debugSettings.joinedRoomsLoaded": "Salas unidas cargadas",
    "debugSettings.roomListWindow": "Ventana de la lista de salas",
    "debugSettings.of": "{requested} de {total}",
    "debugSettings.platform": "Plataforma",
    "debugSettings.webOrDesktop": "Web/Escritorio",
    "debugSettings.nativeCapacitor": "Nativa (Capacitor)",
    "debugSettings.pushEnabledInBuild":
        "Notificaciones push activadas en la compilación",
    "debugSettings.yes": "Sí",
    "debugSettings.no": "No",
    "debugSettings.hideUpdatePrompts": "Ocultar avisos de actualización",
    "debugSettings.hideUpdatePromptsHint":
        "Sin avisos. Las actualizaciones automáticas siguen instalándose.",
    "debugSettings.gatewayUrl": "URL de la pasarela",
    "debugSettings.appId2": "ID de la aplicación",
    "debugSettings.notificationPermission": "Permiso de notificaciones",
    "debugSettings.fcmToken": "Token de FCM",
    "debugSettings.pushProvider": "Proveedor de notificaciones push",
    "debugSettings.unifiedPushDistributor": "Distribuidor de UnifiedPush",
    "debugSettings.unifiedPushEndpoint": "Endpoint de UnifiedPush",
    "debugSettings.unifiedPushGateway": "Pasarela de UnifiedPush",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher registrado en esta sesión",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "No se pudieron obtener los pushers del servidor base.",
    "debugSettings.set": "establecido",
    "debugSettings.active": "activo",
    "debugSettings.allNotificationsMasterRule":
        "Todas las notificaciones (regla maestra)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Buscar emoji…",
    "emojiPicker.searchEmoji2": "Buscar emoji",
    "emojiPicker.myEmojis": "Mis emojis",
    "emojiPicker.custom": "Personalizados",
    "emojiPicker.standard": "Estándar",
    "emojiPicker.myEmojis2": "Mis emojis",
    "emojiPicker.recentlyUsed": "Usados recientemente",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Descartar",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Perfil ampliado",
    "extendedProfileDebug.fetchFromServer": "Obtener del servidor",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Este servidor no admite perfiles ampliados.",
    "extendedProfileDebug.noneOrTheServerRefused":
        "ninguno, o el servidor lo rechazó",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Presencia (GET /presence, directamente del servidor): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "no anunciado (sin restricciones)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Reglas del servidor para los campos (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "No se pudo obtener el perfil",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "No se pudo copiar al portapapeles",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Suspender",
    "flashEmbed.resize": "Cambiar el tamaño del reproductor",
    "flashEmbed.resizeHint":
        "Arrastra o usa las flechas para cambiar el tamaño. Doble clic para restablecer.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Reenviar mensaje",
    "forwardMessageDialog.directMessage": "Mensaje directo",
    "forwardMessageDialog.searchRooms": "Buscar salas",
    "forwardMessageDialog.noJoinedRoomsFound":
        "No se encontraron salas a las que te hayas unido",
    "forwardMessageDialog.forwarding": "Reenviando…",
    "forwardMessageDialog.forward": "Reenviar",
    "forwardMessageDialog.failedToForwardMessage":
        "No se pudo reenviar el mensaje",
    "forwardMessageDialog.all": "Todos",
    "forwardMessageDialog.forwardedTo": "Reenviado a {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Reenviado a # chat} other {Reenviado a # chats}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Escritorio",
    "proxySettings.network": "Red",
    "proxySettings.proxy": "Proxy",
    "proxySettings.modeSystem": "Usar la configuración del sistema",
    "proxySettings.modeDirect": "Sin proxy",
    "proxySettings.modeManual": "Manual",
    "proxySettings.modePac": "Configuración automática (PAC)",
    "proxySettings.launchFlagsInUse": "Parámetros de inicio en uso:",
    "proxySettings.server": "Servidor proxy",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// o https:// con host y puerto. Tor suele ser socks5://127.0.0.1:9050.",
    "proxySettings.username": "Nombre de usuario (opcional)",
    "proxySettings.password": "Contraseña (opcional)",
    "proxySettings.isolate": "Circuitos de Tor separados por cuenta",
    "proxySettings.isolateHint":
        "Inicia sesión en el proxy SOCKS5 con credenciales aleatorias para cada cuenta y servidor, de modo que Tor use un circuito distinto para cada uno. Sustituye al nombre de usuario y la contraseña.",
    "proxySettings.isolateUpdate":
        "Actualiza la aplicación para completarlo: hasta entonces, las solicitudes en segundo plano de tus otras cuentas en el mismo servidor base aún pueden compartir circuito.",
    "proxySettings.bypass": "No usar el proxy para",
    "proxySettings.pacUrl": "URL del archivo PAC",
    "proxySettings.calls": "Llamadas",
    "proxySettings.callsDefault":
        "Predeterminado (UDP directo, TCP por el proxy)",
    "proxySettings.callsDirect":
        "Conectar directamente a los servidores de llamadas",
    "proxySettings.callsProxy": "Solo a través del proxy",
    "proxySettings.callsDefaultHint":
        "UDP no pasa por un proxy, así que el audio de las llamadas normalmente va directo y solo pasa por el proxy cuando una llamada tiene que usar TCP.",
    "proxySettings.callsDirectHint":
        "Toda la llamada evita el proxy: la conexión a la llamada, al servidor de llamadas, y el audio y el vídeo por UDP o TCP. Todo lo demás sigue usando el proxy. Los servidores de llamadas ven tu dirección IP.",
    "proxySettings.callsProxyHint":
        "Sin conexiones directas, y los servidores de llamadas nunca ven tu dirección IP: las llamadas van por el proxy al relé TURN del servidor de llamadas por TCP o TLS. Si el servidor no ofrece relé TURN, las llamadas no se conectarán. Habrá más retraso.",
    "proxySettings.callsDirectUnavailable":
        "Las llamadas no pueden evitar la configuración de proxy del sistema. Configura el proxy aquí (Manual o PAC) para que funcione.",
    "proxySettings.callsDirectUnavailableManual":
        "Las llamadas no pueden evitar la configuración de proxy del sistema. Configura el proxy aquí (Manual) para que funcione.",
    "proxySettings.androidBackgroundHint":
        "Las notificaciones y respuestas rápidas se obtienen fuera del WebView y solo funcionan a través de proxies socks5:// o http://.",
    "proxySettings.unsupported":
        "Esta versión de Android System WebView no puede configurar un proxy. Actualízala desde Play Store.",
    "proxySettings.callsDirectAddresses": "Enviado directo:",
    "proxySettings.save": "Guardar",
    "proxySettings.saved": "Guardado",
    "proxySettings.applyFailed": "No se pudo aplicar: {error}",
    "generalSettings.minimiseToTrayOnClose": "Minimizar a la bandeja al cerrar",
    "generalSettings.keepZamRunningInTheSystem":
        "Deja Zam en la bandeja del sistema en vez de salir",
    "generalSettings.runAtStartup": "Ejecutar al iniciar",
    "generalSettings.startZamWhenYouLogIn":
        "Inicia Zam cuando inicias sesión en tu ordenador.",
    "generalSettings.runAtStartupFailed": "Tu sistema no lo ha permitido.",
    "generalSettings.startMinimized": "Iniciar minimizado en la bandeja",
    "generalSettings.startMinimizedDesc":
        "Al iniciarse con la sesión, Zam se abre en la bandeja del sistema.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "No hay ajustes generales disponibles en esta plataforma.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Los favoritos están bloqueados en este dispositivo. Desbloquéalos antes de cambiarlos.",
    "favourites.saveFailed":
        "No se pudieron guardar tus favoritos. Se deshizo el cambio.",
    "favourites.lockedHint":
        "Los favoritos están bloqueados en este dispositivo. Introduce tu clave de recuperación o verifica este dispositivo para verlos y cambiarlos.",
    "favourites.unlock": "Desbloquear",
    "privateData.locked":
        "Los datos privados están bloqueados en este dispositivo. Desbloquea primero el cifrado.",
    "privateData.keySaveFailed":
        "No se pudo guardar la clave de datos privados en el almacenamiento secreto de tu cuenta. Se volverá a intentar la próxima vez que desbloquees.",
    "privateData.unlockToEncrypt":
        "Para cifrar tus GIF favoritos, primero hay que confirmar este dispositivo, para que tus otros dispositivos puedan leerlos. Usa tu clave de recuperación o aprueba este dispositivo desde otro.",
    "privateData.unlockToDecrypt":
        "Tus GIF favoritos están cifrados. Para leerlos en este dispositivo, obtén la clave desde otro de tus dispositivos o introduce tu clave de recuperación.",
    "settingsSearch.encryptFavouriteGifs": "Cifrar GIF favoritos",
    "privateData.toggleLabel": "Cifrar GIF favoritos",
    "privateData.toggleHelp":
        "Otros dispositivos necesitan tu clave de recuperación",
    "privateData.offWarning":
        "Si lo desactivas, tus GIF favoritos volverán a ser legibles por el servidor doméstico.",
    "privateData.turnOff": "Desactivar el cifrado",
    "privateData.enableFailed":
        "No se pudieron cifrar tus GIF favoritos. No se cambió nada.",
    "privateData.disableFailed":
        "No se pudo desactivar el cifrado de tus GIF favoritos. No se cambió nada.",
    "gifPicker.searchFavourites": "Buscar en favoritos…",
    "gifPicker.searchKlipy": "Buscar en KLIPY…",
    "gifPicker.searchTenor": "Buscar en Tenor…",
    "gifPicker.searchFavourites2": "Buscar en favoritos",
    "gifPicker.searchGifs": "Buscar GIF",
    "gifPicker.gifResults": "Resultados de GIF",
    "gifPicker.noFavouriteGifsYetStarA":
        "Todavía no tienes GIF favoritos. Marca un GIF con una estrella para guardarlo aquí.",
    "gifPicker.favourites": "Favoritos",
    "gifPicker.gifTagged": "GIF etiquetado {join}",
    "gifPicker.favouriteGif": "GIF favorito {value}",
    "gifPicker.editTags": "Editar etiquetas",
    "gifPicker.catFunny": "gato, gracioso",
    "gifPicker.commaSeparatedEnterToSave":
        "Separadas por comas · Intro para guardar",
    "gifPicker.trending": "Tendencias",
    "gifPicker.gifResult": "Resultado de GIF {value}",
    "gifPicker.favourite": "Favorito",
    "gifPicker.poweredByKlipy": "Con la tecnología de KLIPY",
    "gifPicker.searchGifsOn": "Buscar GIF en",
    "gifPicker.poweredByTenor": "Con la tecnología de Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Añadir imagen",
    "imagePackEditor.newPack": "Nuevo paquete",
    "imagePackEditor.packName": "Nombre del paquete",
    "imagePackEditor.shortcode": "código corto",
    "imagePackEditor.useAsEmoji": "Usar como emoji",
    "imagePackEditor.useAsSticker": "Usar como sticker",
    "imagePackEditor.inheritedFrom": "Heredado de {sourceName}",
    "imagePackEditor.sticker": "Sticker",
    "imagePackEditor.removeImage": "Quitar imagen",
    "imagePackEditor.noCustomImages": "No hay imágenes personalizadas",
    "imagePackEditor.emotes": "Emotes de {value}",
    "imagePackEditor.room": "Sala",
    "imagePackEditor.chooseAtLeastOneUsage": "Elige al menos un uso.",
    "imagePackEditor.enterAPackName": "Escribe un nombre para el paquete.",
    "imagePackEditor.uploadFailed": "Error al subir",
    "imagePackEditor.failedToUpdateUsage": "No se pudo actualizar el uso",
    "imagePackEditor.failedToRemoveImage": "No se pudo quitar la imagen",
    "imagePackEditor.failedToUpdatePack": "No se pudo actualizar el paquete",
    "imagePackEditor.addToMine": "Añadir a los míos",
    "imagePackEditor.addAllToMyPack":
        "Copia todas las imágenes de este paquete a tu propio paquete",
    "imagePackEditor.addImageToMyPack": "Copia esta imagen a tu propio paquete",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {Se añadió # imagen a tu paquete.} other {Se añadieron # imágenes a tu paquete.}}",
    "imagePackEditor.alreadyInYourPack": "Ya está en tu paquete.",
    "imagePackEditor.editDetails": "Editar detalles",
    "imagePackEditor.deletePack": "Eliminar paquete",
    "imagePackEditor.removeImageDetail":
        "Desaparecerá para todos los que usan este paquete. Los mensajes en los que ya se envió seguirán mostrándolo.",
    "imagePackEditor.deletePackDetail":
        "Se eliminarán el paquete y todas sus imágenes.",
    "imagePackEditor.useInAllRooms": "Usar en todas mis salas",
    "imagePackEditor.useInAllRoomsHint":
        "Sus emojis y stickers aparecerán en todos los sitios donde chatees.",
    "imagePackEditor.attribution": "Créditos: {value}",
    "imagePackEditor.attributionPlaceholder":
        "Créditos / atribución (opcional)",
    "imagePackEditor.uploadPackAvatar": "Subir el icono del paquete",
    "imagePackEditor.removePackAvatar": "Quitar el icono",
    "imagePackEditor.avatarReady": "Icono subido; guarda para aplicarlo.",
    "sharedPackSettings.yourPackDetails": "Detalles de tu paquete",
    "sharedPackSettings.enabledEverywhere":
        "Paquetes activados en todas las salas",
    "sharedPackSettings.enabledEverywhereHint":
        "Los paquetes de las salas en las que estás se pueden usar en todas las salas, no solo en la sala a la que pertenecen. Al enviar un emoji escribiendo su :nombre:, se activa su paquete.",
    "sharedPackSettings.autoEnabled":
        "Paquete activado en todas tus salas: {name}",
    "sharedPackSettings.undo": "Deshacer",
    "sharedPackSettings.availableInYourRooms": "Paquetes en tus salas",
    "sharedPackSettings.searchPacks": "Buscar paquetes",
    "sharedPackSettings.noPacksFound": "No se encontraron paquetes",
    "sharedPackSettings.noneEnabled":
        "No hay paquetes activados en todas las salas",
    "sharedPackSettings.enable": "Usar en todas partes",
    "sharedPackSettings.disable": "Dejar de usar en todas partes",
    "sharedPackSettings.remove": "Quitar",
    "sharedPackSettings.unavailable":
        "No disponible: ya no estás en {room} o el paquete se ha eliminado",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# imagen} other {# imágenes}}",
    "sharedPackSettings.failedToSave": "No se pudo guardar",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Bandeja de entrada",
    "inboxPanel.noPendingInvites": "No hay invitaciones pendientes",
    "inboxPanel.roomInvitesWillAppearHere":
        "Las invitaciones a salas aparecerán aquí.",
    "inboxPanel.pendingInvites": "Invitaciones pendientes: {length}",
    "inboxPanel.invitedBy": "Invitación de {sender}",
    "inboxPanel.invitedYou": "{sender} te ha invitado",
    "inboxPanel.ignore": "Ignorar",
    "inboxPanel.accept": "Aceptar",
    "inboxPanel.pendingJoinRequests":
        "Solicitudes de acceso pendientes: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Has pedido unirte; esperando a que alguien te deje entrar.",
    "inboxPanel.cancelRequest": "Cancelar la solicitud",
    "inboxPanel.failedToAcceptInvite": "No se pudo aceptar la invitación",
    "inboxPanel.failedToRejectInvite": "No se pudo rechazar la invitación",
    "inboxPanel.failedToCancelJoinRequest":
        "No se pudo cancelar la solicitud de acceso",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Llamada entrante",
    "incomingCallCard.declineCallFrom": "Rechazar la llamada de {name}",
    "incomingCallCard.accept": "Aceptar",
    "incomingCallCard.acceptCallFrom": "Aceptar la llamada de {name}",
    "incomingCallCard.unknown": "Desconocido",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Invitar a personas a",
    "invitePanel.invited": "Invitado",
    "invitePanel.failed": "Error",
    "invitePanel.inviteByEmail": "Invitar por correo electrónico",
    "invitePanel.nameExampleCom": "nombre@ejemplo.com",
    "invitePanel.inviting": "Invitando…",
    "invitePanel.invite": "Invitar",
    "invitePanel.invite2": "Invitar a {length}",
    "invitePanel.enterAValidEmailAddress":
        "Escribe una dirección de correo válida.",
    "invitePanel.couldNotSendTheEmailInvite":
        "No se pudo enviar la invitación por correo",
    "invitePanel.couldNotSendTheInvite": "No se pudo enviar la invitación",
    "invitePanel.sharesHistory":
        "Es posible que las personas a las que invites puedan leer mensajes anteriores, incluso los cifrados.",
    "invitePanel.thisRoom": "esta sala",
    "invitePanel.thisSpace": "este espacio",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "¿Unirte a esta sala?",
    "joinConsentDialog.youClickedALinkTo": "Has hecho clic en un enlace a",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". Al unirte, tu ID de Matrix se comparte con todos los de la sala y la sala se añade a tu lista.",
    "joinConsentDialog.thisOpensRoom": "Esto abre la sala",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Aviso: este enlace apunta a un servidor distinto del de la sala a la que lleva. Continúa solo si confías en quien lo envió.",
    "joinConsentDialog.joinRoom": "Unirse a la sala",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Cerrar el visor de {mediaNoun}",
    "lightbox.viewer": "Visor de {MediaNoun}{value}",
    "lightbox.jumpToMessage": "Ir al mensaje",
    "lightbox.download": "Descargar",
    "lightbox.previous": "Anterior",
    "lightbox.previous2": "{mediaNoun} anterior",
    "lightbox.next": "Siguiente",
    "lightbox.next2": "{mediaNoun} siguiente",
    "lightbox.couldNotLoadThisVideoUse":
        "No se pudo cargar este vídeo. Usa Descargar para guardarlo.",
    "lightbox.video": "Vídeo",
    "lightbox.image": "Imagen",
    "lightbox.videoNoun": "vídeo",
    "lightbox.imageNoun": "imagen",
    "lightbox.zoomIn": "Acercar",
    "lightbox.zoomOut": "Alejar",
    "lightbox.zoomReset": "Restablecer el zoom",
    "lightbox.fitToScreen": "Ajustar a la pantalla",
    "lightbox.actualSize": "Tamaño real",
    "messagesMediaSettings.fitImagesToScreen": "Ajustar imágenes a la pantalla",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Amplía las imágenes pequeñas en el visor",
    "messagesMediaSettings.blurredPreviews": "Vistas previas borrosas",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Muestra una versión borrosa de la imagen mientras se carga, si la aplicación del remitente la incluyó.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "Vídeo de YouTube",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Al cargarlo se contacta con el sitio que lo aloja, lo que revela tu dirección IP",
    "linkPreview.loadPreviewMedia": "Cargar el contenido de la vista previa",
    "linkPreview.playVideo": "Reproducir vídeo",
    "linkPreview.showPostFrom": "Mostrar la publicación de {site}",
    "linkPreview.replyingTo": "En respuesta a",
    "linkPreview.showMore": "Mostrar más",
    "linkPreview.showLess": "Mostrar menos",
    "linkPreview.translatedFrom": "Traducido del {language}",
    "linkPreview.showOriginal": "Ver original",
    "linkPreview.showTranslation": "Ver traducción",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} voto} other {{votes} votos}}",
    "linkPreview.pollFinal": "Resultados finales",
    "linkPreview.pollEnds": "Termina {date}",
    "linkPreview.quoteUnavailable": "Esta publicación no está disponible.",
    "linkPreview.communityNote": "Los lectores añadieron contexto",
    "linkPreview.repostCount":
        "{count, plural, one {# repost} other {# reposts}}",
    "linkPreview.likeCount":
        "{count, plural, one {# me gusta} other {# me gusta}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Abrir el mapa",
    "liveLocationBanner.sharingLiveLocation":
        "Compartiendo ubicación en tiempo real",
    "liveLocationBanner.lastUpdatedAt":
        " · última actualización a las {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Mapa",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} está compartiendo su ubicación en tiempo real",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length} personas comparten su ubicación en tiempo real",
    "liveLocationBanner.viewMap": "Ver el mapa",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Atrás",
    "liveLocationMapView.liveLocation": "Ubicación en tiempo real",
    "liveLocationMapView.recenter": "Volver a centrar",
    "liveLocationMapView.waitingForALocationFix":
        "Esperando a obtener la ubicación…",
    "liveLocationMapView.sharingLiveLocation":
        "Compartiendo ubicación en tiempo real",
    "liveLocationMapView.lastUpdatedAt":
        "última actualización a las {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "No hay ubicaciones en tiempo real activas en esta sala.",
    "liveLocationMapView.you": "Tú",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Iniciar sesión",
    "loginView.register": "Registrarse",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Añadir una cuenta",
    "loginView.welcomeBack": "¡Hola de nuevo!",
    "loginView.signInWithAnotherMatrixAccount":
        "Inicia sesión con otra cuenta de Matrix",
    "loginView.signInToYourMatrixAccount":
        "Inicia sesión en tu cuenta de Matrix",
    "loginView.createAnAccount": "Crear una cuenta",
    "loginView.registerOnAMatrixHomeserver":
        "Regístrate en un servidor base de Matrix",
    "loginView.homeserver": "Servidor base",
    "loginView.username": "Nombre de usuario",
    "loginView.password": "Contraseña",
    "loginView.showPassword": "Mostrar contraseña",
    "loginView.registrationToken": "Token de registro",
    "loginView.ifRequired": "(si se requiere)",
    "loginView.leaveBlankIfNotRequired": "Déjalo en blanco si no se requiere",
    "loginView.useSlidingSync": "Usar sincronización deslizante",
    "loginView.fasterStartupOnServersThatSupport":
        "Inicio más rápido en los servidores que lo admiten.",
    "loginView.pleaseWait": "Espera, por favor…",
    "loginView.logIn": "Iniciar sesión",
    "loginView.createAccount": "Crear cuenta",
    "loginView.donTHaveAnAccount": "¿No tienes una cuenta?",
    "loginView.alreadyHaveAnAccount": "¿Ya tienes una cuenta?",
    "loginView.signIn2": "Inicia sesión",
    "loginView.backTo": "← Volver a {activeUserId}",
    "loginView.orContinueAs": "O continuar como",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Tus credenciales se envían directamente a tu servidor base y esta aplicación nunca las guarda fuera de tu dispositivo.",
    "loginView.loggingIn": "Iniciando sesión…",
    "loginView.loginFailedCheckYourCredentials":
        "No se pudo iniciar sesión. Comprueba tus credenciales.",
    "loginView.creatingAccount": "Creando la cuenta…",
    "loginView.registrationFailed": "No se pudo completar el registro.",
    "loginView.or": "o",
    "loginView.continueWithSso": "Continuar con SSO",
    "loginView.continueWith": "Continuar con {name}",
    "loginView.redirectingToSso":
        "Redirigiendo a tu proveedor de inicio de sesión…",
    "loginView.finishSsoInBrowser":
        "Termina de iniciar sesión en tu navegador y luego vuelve aquí.",
    "loginView.ssoCouldNotBeVerified":
        "No se pudo verificar el inicio de sesión único. Inténtalo de nuevo.",
    "loginView.ssoFailed": "Error en el inicio de sesión único.",
    "loginView.continue": "Continuar",
    "loginView.signInOnProviderPage":
        "Iniciarás sesión en la propia página de tu servidor base y luego volverás aquí.",
    "loginView.oauthCancelled": "Se canceló el inicio de sesión.",
    "loginView.oauthDenied":
        "El proveedor de inicio de sesión rechazó la solicitud: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "No se pudo verificar el inicio de sesión. Inténtalo de nuevo.",
    "loginView.oauthFailed": "No se pudo iniciar sesión. Inténtalo de nuevo.",
    "loginView.oauthRegistrationRefused":
        "Este servidor no permitió que Zam se registrara para iniciar sesión.",
    "loginView.oauthRegistrationRefusedFallback":
        "Este servidor no permitió que Zam se registrara para iniciar sesión. Usa una de las otras opciones de abajo.",
    "loginView.oauthRegistrationRefusedReason": "El servidor dijo: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam no pudo conectar con el servidor para registrarse en el inicio de sesión. Comprueba tu conexión e inténtalo de nuevo.",
    "loginView.checkingServer": "Comprobando el servidor…",
    "loginView.homeserverHint":
        "La parte después de los dos puntos en @tú:servidor.",
    "loginView.homeserverHintRegister":
        "Tu cuenta vivirá en este servidor. ¿No sabes cuál? matrix.org es gratuito y abierto a todos.",
    "loginView.oauthLoginExplainer":
        "{server} inicia sesión en su propia página de cuenta. Zam la abre y vuelves aquí con la sesión iniciada.",
    "loginView.oauthRegisterExplainer":
        "{server} crea cuentas nuevas en su propia página de cuenta. Zam la abre; elige allí tu nombre de usuario y contraseña, y vuelves aquí con la sesión iniciada.",
    "loginView.continueTo": "Continuar a {host}",
    "loginView.createAccountOn": "Crear cuenta en {server}",
    "loginView.advancedOptions": "Opciones avanzadas",
    "encryptionSetup.setupTitle": "Protege tus mensajes",
    "encryptionSetup.setupBody":
        "Tus chats privados están cifrados de extremo a extremo. Configura la recuperación para poder leerlos en cualquier dispositivo en el que inicies sesión más adelante, incluso si pierdes este. Solo tarda unos segundos.",
    "encryptionSetup.passwordBody":
        "Introduce la contraseña de tu cuenta para confirmar que eres tú.",
    "encryptionSetup.setUp": "Configurar recuperación",
    "encryptionSetup.later": "Ahora no",
    "encryptionSetup.saveKeyTitle": "Guarda tu clave de recuperación",
    "encryptionSetup.saveKeyBody":
        "Esta clave desbloquea tus mensajes cifrados en un dispositivo nuevo. Solo se muestra una vez: guárdala en un gestor de contraseñas o descárgala. Sin ella, perder un dispositivo puede significar perder mensajes.",
    "encryptionSetup.downloadKey": "Descargar",
    "encryptionSetup.keyFileHeader":
        "Clave de recuperación de Zam para {userId}",
    "encryptionSetup.doneTitle": "Todo listo",
    "encryptionSetup.doneBody":
        "El cifrado está configurado en este dispositivo. Tus mensajes, y tu historial de otros dispositivos, están disponibles aquí.",
    "encryptionSetup.confirmTitle": "Confirma que eres tú",
    "encryptionSetup.confirmBody":
        "Esta cuenta ya usa cifrado. Confirma este dispositivo nuevo para que pueda leer tus mensajes cifrados y tu historial.",
    "encryptionSetup.useAnotherDevice": "Usar otro dispositivo",
    "encryptionSetup.useRecoveryKey": "Usar clave de recuperación",
    "encryptionSetup.verifyInsteadHint":
        "Aprobar este dispositivo desde uno en el que ya tengas la sesión iniciada funciona sin la clave de recuperación.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Ningún dispositivo respondió. Abre Zam en un dispositivo donde esto ya funcione y vuelve a intentarlo.",
    "encryptionSetup.fromOtherDeviceNone":
        "No hay otro dispositivo verificado al que preguntar. Usa tu clave de recuperación.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Mantén Zam abierto en un dispositivo donde esto ya funcione. Enviará la clave solo; no hay nada que aprobar.",
    "encryptionSetup.fromOtherDeviceTitle":
        "Preguntando a tus otros dispositivos",
    "encryptionSetup.fromOtherDevice": "Obtenerla desde otro dispositivo",
    "encryptionSetup.anotherDeviceHint":
        "Otro dispositivo es uno en el que ya has iniciado sesión, como la app de Zam o Element en tu móvil. Mostrará una solicitud para aprobar.",
    "encryptionSetup.recoveryKeyHint":
        'Tu clave de recuperación empieza por "EsT". La guardaste al configurar el cifrado por primera vez.',
    "encryptionSetup.cantConfirm":
        "¿Has perdido tu clave de recuperación y tus otros dispositivos?",
    "encryptionSetup.enterKeyTitle": "Introduce tu clave de recuperación",
    "encryptionSetup.enterKeyBody":
        "Pega la clave de recuperación que guardaste al configurar el cifrado. Los espacios no importan.",
    "encryptionSetup.enterPassphraseBody":
        "Introduce la frase de recuperación que elegiste al configurar el cifrado.",
    "encryptionSetup.back": "Atrás",
    "encryptionSetup.connectBackupTitle": "Restaura tu historial de mensajes",
    "encryptionSetup.connectBackupBody":
        "Este dispositivo está verificado, pero aún no está conectado a tu copia de seguridad cifrada de mensajes. Introduce tu clave de recuperación para restaurar tu historial.",
    "encryptionSetup.checking": "Comprobando tu cifrado…",
    "encryptionSetup.tryAgain": "Reintentar",
    "encryptionSetup.openSecuritySettings": "Abrir ajustes de seguridad",
    "registration.cancelled": "Se canceló la creación de la cuenta.",
    "registration.noSupportedFlow":
        "Este servidor pide un paso de registro que Zam no puede completar. Prueba a crear la cuenta en la web del servidor.",
    "registration.stageKeptFailing":
        "El servidor rechazó un paso de registro varias veces. Inténtalo de nuevo.",
    "registration.userInUse":
        "Ese nombre de usuario está ocupado. Prueba otro.",
    "registration.invalidUsername":
        "Ese nombre de usuario no está permitido. Usa minúsculas, números y . _ = - /",
    "registration.exclusiveUsername":
        "Ese nombre de usuario está reservado en este servidor. Prueba otro.",
    "registration.weakPassword":
        "Esa contraseña es demasiado débil. Prueba una más larga.",
    "registration.weakPasswordReason":
        "Esa contraseña es demasiado débil: {reason}",
    "registration.emailInUse": "Ese correo ya lo usa otra cuenta.",
    "registration.emailNotAllowed": "Este servidor no acepta ese correo.",
    "registration.rateLimited":
        "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
    "registration.stepNotAccepted":
        "El servidor no aceptó ese paso. Inténtalo de nuevo.",
    "registration.closed": "Este servidor no acepta cuentas nuevas.",
    "registration.invalidToken":
        "Ese token de registro no es válido. Revísalo e inténtalo de nuevo.",
    "registration.refused": "El servidor se negó a crear la cuenta.",
    "registration.refusedReason":
        "El servidor se negó a crear la cuenta: {reason}",
    "registration.serverUnreachable":
        "No se pudo contactar con el servidor. Revisa la dirección y tu conexión.",
    "registration.usernameLowercase":
        "Los nombres de usuario deben ir en minúsculas.",
    "registration.usernameCharacters":
        "Usa solo minúsculas, números y . _ = - /",
    "registration.usernameHint":
        "Elige un nombre de usuario. La gente te encontrará por él.",
    "registration.usernameAvailable": "{userId} está disponible",
    "registration.yourAddressWillBe": "Tu dirección será {userId}",
    "registration.confirmPassword": "Confirmar contraseña",
    "registration.passwordsDontMatch": "Las contraseñas no coinciden.",
    "registration.closedOnServer":
        "{server} no acepta cuentas nuevas ahora mismo. Elige otro servidor para crear una.",
    "registration.useOtherServer": "Crear una cuenta en {server}",

    "registration.tokenTitle": "Token de registro",
    "registration.tokenBody":
        "{server} es solo por invitación. Introduce el token de registro que te dio la administración del servidor.",
    "registration.termsTitle": "Acepta las condiciones del servidor",
    "registration.termsBody":
        "{server} te pide aceptar esto antes de crear tu cuenta:",
    "registration.termsAccept": "He leído y acepto estas condiciones",
    "registration.emailTitle": "Confirma tu correo",
    "registration.emailBody":
        "{server} necesita un correo para crear tu cuenta. Te enviaremos un enlace para confirmarlo.",
    "registration.emailPlaceholder": "tu@example.com",
    "registration.sendEmail": "Enviar correo",
    "registration.emailSent":
        "Enviamos un enlace a {email}. Ábrelo, vuelve aquí y pulsa Continuar.",
    "registration.emailNotConfirmed":
        "El correo aún no está confirmado. Abre el enlace que contiene y pulsa Continuar.",
    "registration.emailConfirmed": "Continuar",
    "registration.captchaTitle": "Demuestra que no eres un robot",
    "registration.captchaBody":
        "{server} quiere que resuelvas un captcha. Se abre en la página del servidor; vuelve aquí cuando termines.",
    "registration.fallbackTitle": "Un paso más",
    "registration.fallbackBody":
        "{server} necesita que completes un paso en su propia página. Vuelve aquí cuando termines.",
    "registration.openStepPage": "Abrir página",
    "registration.stepDone": "Ya está",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Miembros: {length}",
    "memberList.activeOnly": "Solo se muestran los miembros activos",
    "memberList.creators": "Creadores: {length}",
    "memberList.admins": "Administradores: {length}",
    "memberList.admin": "Administrador",
    "memberList.moderators": "Moderadores: {length}",
    "memberList.defaultRoleMember": "Miembro",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "¿{label} este mensaje?",
    "messageActionsSheet.messageActions": "Acciones del mensaje",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Suelta para adjuntar",
    "messageArea.unreadNotifications": "Notificaciones sin leer",
    "messageArea.encryptionEnabled": "Cifrado activado",
    "messageArea.joiningVoiceCall": "Uniéndose a la llamada de voz…",
    "messageArea.startVoiceCall": "Iniciar llamada de voz",
    "messageArea.showCall": "Abrir vista de la llamada",
    "messageArea.searchMessages": "Buscar mensajes",
    "messageArea.threads": "Hilos",
    "messageArea.toggleThreadsList": "Mostrar u ocultar la lista de hilos",
    "messageArea.unreadThreadMentions": "Menciones sin leer en hilos",
    "messageArea.unreadThreads": "Hilos sin leer",
    "messageArea.pinnedMessages": "Mensajes fijados",
    "messageArea.notificationsInbox": "Bandeja de notificaciones",
    "messageArea.mediaAndFiles": "Multimedia y archivos",
    "messageArea.toggleMemberList": "Mostrar u ocultar la lista de miembros",
    "messageArea.more": "Más",
    "messageArea.moreRoomOptions": "Más opciones de la sala",
    "messageArea.messageTimeline": "Cronología de mensajes",
    "messageArea.welcomeTo": "Te damos la bienvenida a #",
    "messageArea.thisIsTheBeginningOfThe": "Este es el comienzo de la sala #",
    "messageArea.loadingHistory": "Cargando mensajes anteriores",
    "messageArea.room": ".",
    "messageArea.dmStart":
        "Este es el comienzo de tu historial de mensajes directos con {name}.",
    "messageArea.newMessages": "Mensajes nuevos",
    "messageArea.unreadSince":
        "{count, plural, one {# mensaje nuevo desde {since}} other {# mensajes nuevos desde {since}}}",
    "messageArea.markAsRead": "Marcar como leído",
    "messageArea.unreadSinceMany": "{count}+ mensajes nuevos desde {since}",
    "messageArea.unreadMany": "{count}+ mensajes nuevos",
    "messageArea.messageFromABlockedUser": "Mensaje de un usuario bloqueado",
    "messageArea.thisRoomHasBeenUpgraded": "Esta sala se ha actualizado",
    "messageArea.goToNewRoom": "Ir a la nueva sala",
    "messageArea.joinNewRoom": "Unirse a la nueva sala",
    "messageArea.jumpToPresent": "Saltar al presente",
    "messageArea.searchingForMessage": "Buscando el mensaje…",
    "messageArea.viewingMessageContext": "Viendo el contexto del mensaje",
    "messageArea.returnToLive": "Volver al presente",
    "messageArea.closePanel": "Cerrar el panel",
    "messageArea.someone": "Alguien",
    "messageArea.pinnedMessagesCount": "Mensajes fijados ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Mostrar uniones",
    "messagesMediaSettings.showJoinEventsDesc":
        "Una línea en la conversación cuando alguien se une a la sala.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Ocultar uniones de quienes no pueden enviar mensajes",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "En las salas donde solo algunas personas pueden escribir, solo sus uniones muestran una línea.",
    "messagesMediaSettings.showLeaveEvents": "Mostrar salidas",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Una línea cuando alguien sale, es expulsado o baneado.",
    "membershipLine.joined": "se unió a la sala",
    "membershipLine.left": "salió de la sala",
    "membershipLine.kicked": "fue expulsado por {actor}",
    "membershipLine.banned": "fue baneado por {actor}",
    "membershipLine.reason": "Motivo: {reason}",
    "messagesMediaSettings.pingOnReply": "Avisar al responder",
    "messagesMediaSettings.pingOnReplyDescription":
        "Las respuestas avisan al autor. Se puede cambiar en cada una.",
    "messageInput.pingOn": "@ SÍ",
    "messageInput.pingOff": "@ NO",
    "messageInput.pingOnTitle": "Avisar al autor",
    "messageInput.pingOffTitle": "No avisar al autor",
    "messageInput.replyingTo": "Respondiendo a {replyTargetName}",
    "messageInput.cancelReplyEsc": "Cancelar la respuesta (Esc)",
    "messageInput.editingMessage": "Editando mensaje",
    "messageInput.cancelEditEsc": "Cancelar la edición (Esc)",
    "messageInput.editFailed": "No se pudo guardar la edición",
    "messageInput.editAttachment": "Editar el adjunto",
    "messageInput.editAttachment2": "Editar el adjunto {name}",
    "messageInput.custom": "personalizado",
    "messageInput.yourEmotes": "Tus emotes",
    "messageInput.yourNextMessageWillStartA": "Tu próximo mensaje iniciará un",
    "messageInput.thread": "hilo",
    "messageInput.cancelThreadCreation": "Cancelar la creación del hilo",
    "messageInput.favouriteGifs": "GIF favoritos",
    "messageInput.sendMessage": "Enviar mensaje",
    "messageInput.isTyping": "{value} está escribiendo…",
    "messageInput.andAreTyping": "{value} y {value2} están escribiendo…",
    "messageInput.andAreTyping2":
        "{value}, {value2} y {value3} están escribiendo…",
    "messageInput.severalPeopleAreTyping": "Varias personas están escribiendo…",
    "messageInput.noPermissionToSend":
        "No tienes permiso para enviar mensajes aquí",
    "messageInput.selectARoomToStartChatting":
        "Selecciona una sala para empezar a chatear",
    "messageInput.replyInThread": "Responder en el hilo...",
    "messageInput.replyTo": "Responder a {replyTargetName}...",
    "messageInput.message": "Mensaje para {roomName}",
    "messageInput.isNotAValidUser": '"{token}" no es un usuario válido',
    "messageInput.noRoomSelected": "No hay ninguna sala seleccionada",
    "messageInput.isNotInThisRoom": "{userId} no está en esta sala",
    "messageInput.youDonTHavePermissionTo":
        "No tienes permiso para cambiar los niveles de poder en esta sala",
    "messageInput.unhandledCommand": "Comando no gestionado: /{name}",
    "messageInput.commandFailed": "Error en el comando",
    "messageInput.failedToSend": "No se pudo enviar",
    "messageInput.unknownCommandEnterAgain":
        "Comando desconocido: /{unknown}. Pulsa Intro otra vez para enviarlo como mensaje.",
    "messageInput.unknownCommandTapAgain":
        "Comando desconocido: /{unknown}. Toca enviar otra vez para enviarlo como mensaje.",
    "messageInput.sedNoMessage": "No tienes ningún mensaje aquí para editar",
    "messageInput.sedNoMatch": '"{pattern}" no está en tu último mensaje',
    "messageInput.sedEmpty": "Eso dejaría vacío tu último mensaje",
    "messageInput.sedFailed": "No se pudo editar tu último mensaje",
    "messageInput.sendingAttachments":
        "{count, plural, one {Enviando # adjunto…} other {Enviando # adjuntos…}}",
    "messageInput.cancelSendingAttachments": "Cancelar envío",
    "attachmentSend.failedIn":
        "Los adjuntos para {room} no se enviaron. Están de nuevo en el cuadro de mensaje de ese chat.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Ver perfil",
    "messageItem.jumpToTheRepliedToMessage": "Saltar al mensaje respondido:",
    "messageItem.originalMessageNotLoaded": "Mensaje original no cargado",
    "messageItem.originalMessageDeleted": "Mensaje original eliminado",
    "messageItem.originalMessageUnavailable": "Mensaje original no disponible",
    "messageItem.replyPreviewSticker": "Sticker",
    "messageItem.forwarded": "Reenviado",
    "messageItem.forwardedFrom": "Reenviado de {name}",
    "messageItem.forwardedEmoteActor": "Remitente",
    "messageItem.requestKeys": "Solicitar claves",
    "messageItem.keysRequested": "Claves solicitadas",
    "messageItem.requestKeysHelp":
        "Reintentar, revisar tu copia de seguridad de claves y pedir la clave de este mensaje a las sesiones del remitente",
    "messageItem.replyPreviewPoll": "Encuesta",
    "messageItem.replyPreviewImage": "Imagen",
    "messageItem.replyPreviewVideo": "Vídeo",
    "messageItem.replyPreviewAudio": "Audio",
    "messageItem.replyPreviewFile": "Archivo",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# adjunto} other {# adjuntos}}",
    "messageItem.galleryLabel":
        "Galería, {n, plural, one {# elemento} other {# elementos}}",
    "messageItem.galleryOpenItem": "Abrir {name}",
    "messageItem.galleryDownload": "Descargar {name}",
    "messageItem.galleryEmpty": "Galería vacía",
    "messageItem.edited": "(editado)",
    "messageItem.messageLoading": "Cargando mensaje",
    "codeBlock.showMore": "Mostrar más",
    "codeBlock.showLess": "Mostrar menos",
    "messageItem.decryptingImage": "Descifrando la imagen...",
    "messageItem.couldnTDecryptImage": "No se pudo descifrar la imagen",
    "messageItem.imageUnavailable": "[Imagen no disponible]",
    "messageItem.imageLoadFailed": "No se pudo cargar la imagen",
    "messageItem.largeImage": "Demasiado grande para la vista previa.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Abrir de todos modos",
    "messageItem.spoiler": "Spoiler",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Abrir GIF",
    "messageItem.revealSpoiler": "Mostrar spoiler",
    "messageItem.decryptingVideo": "Descifrando el vídeo...",
    "messageItem.couldnTDecryptVideo": "No se pudo descifrar el vídeo",
    "messageItem.couldnTDownloadVideo": "No se pudo descargar el vídeo",
    "messageItem.couldnTDownloadImage": "No se pudo descargar la imagen",
    "messageItem.mediaTooLargeForServer":
        "Demasiado grande para tu servidor ({size}, límite {limit})",
    "messageItem.video": "Vídeo",
    "messageItem.canTBePlayedHere": "No se puede reproducir aquí",
    "messageItem.playbackFailedClickToRetry":
        "Error de reproducción · Haz clic para reintentar",
    "messageItem.clickToPlay": "{videoDuration} · Haz clic para reproducir",
    "messageItem.clickToPlay2": "Haz clic para reproducir",
    "messageItem.audio": "Audio",
    "messageItem.kb": "{toFixed} KB",
    "messageItem.mb": "{toFixed} MB",
    "mediaProgress.ofTotal": "{loaded} de {total}",
    "messageItem.fileAttachment": "Archivo adjunto",
    "messageItem.download": "Descargar",
    "messageItem.openThread": "Abrir el hilo",
    "messageItem.failedToSend": "No se pudo enviar.",
    "sendError.blockedByEarlier":
        "No enviado: un mensaje anterior en esta sala falló y los mensajes se envían en orden. Reintenta o elimina primero el que falló.",
    "sendError.retryAll": "Reintentar todo",
    "sendError.retryAllFailed":
        "No se pudieron reenviar los mensajes fallidos. Comprueba tu conexión e inténtalo de nuevo.",
    "messageItem.waitingOnEarlier":
        "No enviado: esperando a un mensaje anterior que falló.",
    "sendError.blockedByPolicyServer":
        "Bloqueado por el servidor de políticas de esta sala",
    "sendError.blockedByPolicyServerReason":
        "Bloqueado por el servidor de políticas de esta sala: {reason}",
    "messageItem.retrying": "Reintentando…",
    "messageItem.showWhoReadThisMessage": "Mostrar quién ha leído este mensaje",
    "messageItem.readThis":
        "{count, plural, one {# persona ha leído esto} other {# personas han leído esto}}",
    "messageItem.readBy": "Leído por",
    "messageItem.messageActions": "Acciones del mensaje",
    "messageItem.editMessage": "Editar mensaje",
    "messageItem.delete": "¿Eliminar?",
    "messageItem.yesDeleteMessage": "Sí, eliminar el mensaje",
    "messageItem.yes": "Sí",
    "messageItem.noKeepMessage": "No, conservar el mensaje",
    "messageItem.no": "No",
    "messageItem.deleteMessage": "Eliminar mensaje",
    "messageItem.unpinMessage": "Desfijar mensaje",
    "messageItem.pinMessage": "Fijar mensaje",
    "messageItem.addReaction": "Añadir reacción",
    "messageItem.quickReact": "Reacción rápida",
    "messageItem.reactWith": "Reaccionar con {emoji}",
    "messageItem.couldnTAddReaction": "No se pudo añadir la reacción.",
    "messageItem.reply": "Responder",
    "messageItem.replyInThread": "Responder en un hilo",
    "messageItem.forwardMessage": "Reenviar mensaje",
    "messageItem.moreActions": "Más acciones",
    "messageItem.linkCopied": "¡Enlace copiado!",
    "messageItem.copyMessageLink": "Copiar el enlace del mensaje",
    "messageItem.linkCopied2": "Enlace copiado",
    "messageItem.couldnTDeleteTheMessage": "No se pudo eliminar el mensaje",
    "messageItem.couldnTCopyTheMessageLink":
        "No se pudo copiar el enlace del mensaje",
    "messageItem.failedToUnpinMessage": "No se pudo desfijar el mensaje",
    "messageItem.failedToPinMessage": "No se pudo fijar el mensaje",
    "messageItem.couldNotOpenTheMatrixLink":
        "No se pudo abrir el enlace de Matrix",
    "messageItem.viewSource": "Ver código fuente",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Código fuente del mensaje",
    "viewSource.decrypted": "Evento descifrado",
    "viewSource.encrypted": "Evento original (cifrado)",
    "viewSource.copied": "Copiado",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Quitar mensaje",
    "messageRedactAction.removeThisMessage": "¿Quitar este mensaje?",
    "messageRedactAction.removing": "Quitando…",
    "messageRedactAction.failedToRemoveMessage": "No se pudo quitar el mensaje",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Denunciar mensaje",
    "messageReportAction.reportSent": "Denuncia enviada",
    "messageReportAction.whyAreYouReportingThisMessage":
        "¿Por qué denuncias este mensaje?",
    "messageReportAction.markAsExtremelyOffensive":
        "Marcar como extremadamente ofensivo",
    "messageReportAction.reporting": "Denunciando…",
    "messageReportAction.report": "Denunciar",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Buscar mensajes",
    "messageSearchPanel.thisRoom": "Esta sala",
    "messageSearchPanel.allRooms": "Todas las salas",
    "messageSearchPanel.searchSpace": "Buscar en {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Buscar (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Busca mensajes en esta sala.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Busca mensajes en todas las salas.",
    "messageSearchPanel.thisSpace": "Este espacio",
    "messageSearchPanel.thisSpaceTitle": "Espacio: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Buscar mensajes en todas las salas de {name}.",
    "messageSearchPanel.dateToday": "Hoy",
    "messageSearchPanel.dateYesterday": "Ayer",
    "messageSearchPanel.dateWeekAgo": "Hace 7 días",
    "messageSearchPanel.dateMonthAgo": "Hace 30 días",
    "messageSearchPanel.dateThisMonth": "Este mes",
    "messageSearchPanel.dateThisYear": "Este año",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "No hay coincidencias en los resultados cargados hasta ahora.",
    "messageSearchPanel.noResultsFor": 'No hay resultados para "{searched}".',
    "messageSearchPanel.searchFailed": "Error en la búsqueda",
    "messageSearchPanel.jumpFailed":
        "No se pudo encontrar ese mensaje en el servidor.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# resultado} other {# resultados}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Mensajes",
    "messagesMediaSettings.writing": "Escritura",
    "messagesMediaSettings.previews": "Vistas previas",
    "messagesMediaSettings.viewingMedia": "Ver multimedia",
    "messagesMediaSettings.sendingMedia": "Enviar multimedia",
    "messagesMediaSettings.emojiReactions": "Emojis y reacciones",
    "messagesMediaSettings.showMatrixIds": "Mostrar los ID de Matrix",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server en vez de nombres visibles",
    "messagesMediaSettings.readReceiptAvatars":
        "Avatares de confirmación de lectura",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Quién leyó cada mensaje. Los demás siguen viendo los tuyos.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Mantener pulsado para abrir el menú del mensaje",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "En pantallas táctiles. Si no, se abre al tocar.",
    "messagesMediaSettings.checkSpelling": "Comprobar ortografía",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "También controla la autocorrección en este dispositivo",
    "messagesMediaSettings.linkPreviews": "Vistas previas de enlaces",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Si no, tu servidor nunca carga las páginas enlazadas",
    "messagesMediaSettings.sendLinkPreviews":
        "Adjuntar vistas previas de enlaces a los mensajes que envío",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "En las apps de escritorio y Android, los sitios ven tu IP",
    "messagesMediaSettings.autoplayGifVideos":
        "Reproducir automáticamente los vídeos GIF",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Si no, toca uno para reproducirlo",
    "messagesMediaSettings.pauseVideosOffScreen":
        "Pausar los vídeos fuera de la pantalla",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Ahorra batería. Tú lo reanudas.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Enviar vídeos que se reproducen antes",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "Los MP4 se ven mientras se descargan. Misma calidad.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Enviar fotos que aparecen antes",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "Las fotos JPEG se afinan al cargar. Misma calidad.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Quitar la ubicación y otros metadatos de los archivos subidos",
    "messagesMediaSettings.stripMetadataDescription":
        "Ubicación GPS, datos de la cámara y otros datos ocultos",
    "messagesMediaSettings.stripMetadataWarning":
        "Advertencia: si esto está desactivado, los archivos que envíes pueden revelar tu información personal, incluida la ubicación donde se tomaron.",
    "messagesMediaSettings.hideEmojiCodes": "Ocultar códigos de emojis",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "El cuadro de mensaje muestra solo la imagen de un emoji personalizado, sin su :código:",
    "messagesMediaSettings.hideRecentEmoji":
        "Ocultar la sección de emojis usados recientemente",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "En la parte superior del selector de emojis",
    "messagesMediaSettings.recentEmojiCount": "Emojis recientes mostrados",
    "messagesMediaSettings.recentEmojiCountDescription":
        "En la parte superior del selector de emojis",
    "messagesMediaSettings.quickReactions": "Reacciones rápidas",
    "messagesMediaSettings.quickReactionsDescription":
        "Emojis recientes como reacciones rápidas en los menús",
    "messagesMediaSettings.quickReactionsOff": "Desactivado",
    "messagesMediaSettings.randomizeFileNames": "Nombres de archivo aleatorios",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Letras y números al azar. Conserva la extensión.",
    "messagesMediaSettings.sendGifsAsGifv": "Enviar GIF como vídeos GIF",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Mucho más ligeros. Algunas apps muestran un vídeo normal.",
    "messagesMediaSettings.discordImportTitle": "Importar favoritos de Discord",
    "messagesMediaSettings.discordImportDescription":
        "De la app de Discord. Los GIF subidos necesitan un servicio de renovación.",
    "messagesMediaSettings.discordImportButton": "Importar",
    "messagesMediaSettings.discordImportBusy": "Comprobando enlaces...",
    "messagesMediaSettings.discordImportChecking":
        "Comprobando enlaces... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {Se importó # GIF.} other {Se importaron # GIF.}}",
    "messagesMediaSettings.discordImportSkipped":
        "Se omitieron {discord} subidos a Discord y {broken} enlaces rotos.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {El GIF ya estaba en tus favoritos.} other {Los # GIF ya estaban en tus favoritos.}}",
    "messagesMediaSettings.discordImportNotFound":
        "No se encontraron los datos de la aplicación de escritorio de Discord en este equipo.",
    "messagesMediaSettings.discordImportNoneImportable":
        "No se pudo importar ningún GIF.",
    "messagesMediaSettings.discordImportFailed":
        "No se pudieron importar los favoritos de Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {No se pudo copiar # GIF subido a Discord.} other {No se pudieron copiar # GIF subidos a Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Servicio de actualización de Discord",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Los enlaces a los GIF subidos a Discord caducan. Para importar también esos, introduce la dirección de un servicio de actualización que ejecutes tú mismo (services/discord-refresh-proxy en el código fuente de Zam). Los GIF se subirán entonces a tu servidor doméstico.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Los enlaces a los GIF subidos a Discord caducan. Zam los actualiza mediante un servicio de actualización y sube los GIF a tu servidor doméstico. Déjalo vacío para usar el servicio integrado, o introduce la dirección de uno que ejecutes tú mismo (services/discord-refresh-proxy en el código fuente de Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Usar mi propio servicio de actualización",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Introduce una dirección https:// (http:// solo funciona en este equipo).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "No se pudo conectar con el servicio de actualización de Discord.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "El servicio de actualización de Discord tiene limitación de peticiones. Inténtalo más tarde.",
    "messagesMediaSettings.discordRefreshHttpError":
        "El servicio de actualización de Discord devolvió un error ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "El servicio de actualización de Discord rechazó la clave de esta aplicación.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "El servicio de actualización de Discord envió una respuesta que Zam no pudo leer.",
    "messagesMediaSettings.defaultTab": "Pestaña predeterminada",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "La pestaña en la que se abre el selector de GIF.",
    "messagesMediaSettings.defaultGifTab": "Pestaña de GIF predeterminada",
    "messagesMediaSettings.favourites": "Favoritos",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Banco de sonidos",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Los sonidos de instrumentos que se usan para reproducir adjuntos MIDI.",
    "midiSoundBank.system": "Sistema",
    "midiSoundBank.included": "Incluido",
    "midiSoundBank.custom": "Personalizado",
    "midiSoundBank.noSystemSoundBankFound":
        "No se encontró ningún banco de sonidos del sistema en este dispositivo, así que se usa el incluido.",
    "midiSoundBank.chooseFile": "Elegir archivo",
    "midiSoundBank.chooseAnotherFile": "Elegir otro archivo",
    "midiSoundBank.saving": "Guardando…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Personalizado: un archivo SF2, SF3 o DLS de hasta 256 MB, guardado en este dispositivo.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Usa un archivo SF2, SF3 o DLS.",
    "midiSoundBank.thatFileIsEmpty": "Ese archivo está vacío.",
    "midiSoundBank.fileIsTooLarge":
        "Ese archivo es demasiado grande (máx. 256 MB).",
    "midiSoundBank.notASoundBank": "Ese archivo no es un banco de sonidos.",
    "midiSoundBank.couldNotSave":
        "No se pudo guardar el banco de sonidos en este dispositivo (puede que el almacenamiento esté lleno).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Diálogo de prueba",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Ruta de los avisos push",
    "pushRoute.intro":
        "Los avisos push nunca llevan el texto de los mensajes. Llevan los identificadores de la sala y del mensaje, el número de no leídos y una etiqueta aleatoria de tu cuenta. Después, Zam pide el mensaje a tu servidor. La ruta decide quién más puede leerlos.",
    "pushRoute.auto": "Automática",
    "pushRoute.autoHint":
        "Directa si tu servidor la ofrece y funciona. Si no, la pasarela Matrix propia del servidor push, si tiene una, o el relay.",
    "pushRoute.autoHintBrowser":
        "Directa si tu servidor la ofrece y funciona. Si no, el relay.",
    "pushRoute.direct": "Directa, cifrada",
    "pushRoute.directHint":
        "Tu servidor → servidor push → este dispositivo. Nadie por el camino puede leerlos. El servidor push solo ve cuándo se envía un aviso y su tamaño.",
    "pushRoute.directUnsupported": "Tu servidor no lo ofrece (MSC4174).",
    "pushRoute.directMixed":
        "No es posible aquí: tus cuentas están en servidores distintos y un navegador solo acepta avisos de un remitente.",
    "pushRoute.relay": "Relay, cifrada",
    "pushRoute.relayHint":
        "Tu servidor → relay → servidor push → este dispositivo. El relay ({host}) puede leerlos. El servidor push solo ve cuándo se envía un aviso y su tamaño.",
    "pushRoute.gateway": "Pasarela Matrix, sin cifrar",
    "pushRoute.gatewayHint":
        "Tu servidor → pasarela → servidor push → este dispositivo. Tanto la pasarela como el servidor push pueden leerlos. Algunos servidores push son su propia pasarela; para los demás es la pública {host}.",
    "pushRoute.inUse": "Ruta en uso",
    "pushRoute.encryptedFull":
        "Cifrada. Ningún servidor intermedio puede leer tus avisos.",
    "pushRoute.encryptedPartial":
        "Cifrada, pero el relay puede leer tus avisos.",
    "pushRoute.encryptedNone":
        "Sin cifrar. Todos los servidores intermedios pueden leer tus avisos.",
    "pushRoute.hopEncrypted": "No puede leer tus avisos",
    "pushRoute.hopNotEncrypted": "Puede leer tus avisos",
    "pushRoute.hopServer": "Tu servidor",
    "pushRoute.hopRelay": "Relay",
    "pushRoute.hopGateway": "Pasarela Matrix",
    "pushRoute.hopPush": "Servidor push",
    "pushRoute.hopDevice": "Este dispositivo",
    "pushRoute.seesServer": "Envía el aviso y sabe qué contiene",
    "pushRoute.seesDevice": "Abre el aviso",
    "pushRoute.seesIds": "Ve los identificadores, el número y la etiqueta",
    "pushRoute.seesSealed": "Solo ve cuándo se envía y su tamaño",
    "pushRoute.confirming":
        "Esperando un aviso de prueba de tu servidor. Tarda hasta un minuto.",
    "pushRoute.unconfirmed":
        "El aviso de prueba de tu servidor no llegó, así que quizá no recibas notificaciones por esta ruta. Elige otra.",
    "pushRoute.unconfirmedAuto":
        "Tu servidor ofrece avisos directos, pero el de prueba no llegó. Zam usa otra ruta y lo intentará de nuevo en un día.",
    "pushRoute.unsupported":
        "Este dispositivo no recibe avisos push: no se pueden enviar por esta ruta. Elige otra.",
    "pushRoute.shell":
        "Este dispositivo no recibe avisos push: la app instalada es demasiado antigua para descifrarlos. Actualízala o elige otra ruta.",
    "pushRoute.autoHintFcm":
        "Directa si tu servidor la ofrece y funciona. Si no, el relay. Si los avisos cifrados no llegan a tiempo a este dispositivo, los de Google.",
    "pushRoute.fcm": "Google (Firebase), sin cifrar",
    "pushRoute.fcmHint":
        "Tu servidor → relay → Google → este dispositivo. Tanto el relay ({host}) como Google pueden leerlos.",
    "pushRoute.slow":
        "El relay no marca sus avisos cifrados como urgentes, así que pueden llegar tarde mientras este dispositivo está en reposo. Si ocurre, elige otra ruta.",
    "pushRoute.slowDirect":
        "Tu servidor no marca los push directos como urgentes, así que pueden llegar tarde mientras este dispositivo está en reposo. La ruta automática usa el relay en su lugar.",
    "pushRoute.lost":
        "El aviso de prueba cifrado del relay no llegó, así que puede que no recibas notificaciones por esta ruta. Elige otra.",
    "pushRoute.noAddress":
        "Google no dio a este dispositivo una dirección para avisos cifrados, así que no recibe ninguno por esta ruta. Elige otra.",
    "pushRoute.plain":
        "Los avisos cifrados no llegan a tiempo a este dispositivo, así que Zam usa los de Google, que no están cifrados. Lo intentará de nuevo más tarde.",
    "pushRoute.switchFailed": "No se pudo cambiar la ruta de los avisos push",
    "notificationSettings.thisDevice": "Este dispositivo",
    "notificationSettings.systemPermission": "Permiso del sistema",
    "notificationSettings.pushNotifications": "Notificaciones push",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "El permiso está bloqueado en los ajustes del sistema",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Las notificaciones no son compatibles aquí",
    "notificationSettings.allowThisAppToSendNotifications":
        "Permitir que esta aplicación envíe notificaciones",
    "notificationSettings.requesting": "Solicitando…",
    "notificationSettings.blocked": "Bloqueado",
    "notificationSettings.unavailable": "No disponible",
    "notificationSettings.enable": "Activar",
    "notificationSettings.pushService": "Servicio push",
    "notificationSettings.test": "Notificación de prueba",
    "notificationSettings.testHint":
        "Muestra una ahora para comprobar que tu sistema permite las notificaciones de Zam.",
    "notificationSettings.testPopUpsOff":
        "Las notificaciones emergentes están en «Ninguna», así que los mensajes no mostrarán ninguna.",
    "notificationSettings.testSend": "Enviar",
    "notificationSettings.testBody": "Las notificaciones de Zam funcionan.",
    "notificationSettings.testFailed":
        "Tu sistema no mostró la notificación ({reason}).",
    "notificationSettings.desktopPush": "Notificarme con Zam cerrado",
    "notificationSettings.desktopPushHint":
        "Un aviso push inicia Zam en segundo plano para mostrarlo y después Zam se cierra. Los mensajes pasan por un servicio UnifiedPush.",
    "notificationSettings.desktopPushNoDistributor":
        "No se encontró ningún servicio UnifiedPush. En KDE, instala KUnifiedPush y elige un servidor push en Preferencias del sistema.",
    "notificationSettings.desktopPushActionRequired":
        "Tu servicio UnifiedPush aún no tiene servidor push. En KDE, elige uno en Preferencias del sistema y vuelve a activar esto.",
    "notificationSettings.desktopPushFailed":
        "El servicio UnifiedPush rechazó el registro. Desactiva y activa esto para volver a intentarlo.",
    "notificationSettings.desktopPushWaiting":
        "Esperando al servicio UnifiedPush…",
    "notificationSettings.desktopPushHintWindows":
        "Un aviso push inicia Zam en segundo plano para mostrarlo y después Zam se cierra. Los avisos pasan por Microsoft y nunca llevan el texto de los mensajes.",
    "notificationSettings.desktopPushActiveWindows":
        "Activado. Windows inicia Zam cuando llega un mensaje.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows no aceptó el registro. Comprueba tu conexión y luego desactiva y activa esto para volver a intentarlo.",
    "notificationSettings.pushServiceLabel": "Entregadas a través de",
    "notificationSettings.pushServiceDescription":
        "Con la app cerrada. UnifiedPush funciona sin Google.",
    "notificationSettings.pushServiceAutomatic": "Automático",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), no disponible aquí",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "No hay ningún distribuidor de UnifiedPush instalado. Instala uno (por ejemplo ntfy) para recibir notificaciones sin los servicios de Google.",
    "notificationSettings.pushServiceActiveFcm":
        "Ahora se usa Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Ahora se usa UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "No hay ningún servicio push activo, así que las notificaciones solo llegan mientras la aplicación está abierta.",
    "notificationSettings.pushServiceSwitchFailed":
        "No se pudo cambiar el servicio push",
    "notificationSettings.sound": "Sonido",
    "notificationSettings.notificationSound": "Sonido de notificación",
    "notificationSettings.playASoundForLoudNotifications":
        "Reproducir un sonido para las notificaciones sonoras",
    "notificationSettings.desktopAlerts": "Alertas de escritorio",
    "notificationSettings.taskbarFlash": "Parpadeo de la barra de tareas",
    "notificationSettings.popUps": "Ventanas emergentes",
    "notificationSettings.popUpNotifications": "Notificaciones emergentes",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Mientras Zam está en segundo plano",
    "notificationSettings.multipleDevices": "Varios dispositivos",
    "notificationSettings.quietOnMyOtherDevices":
        "Silencio en mis otros dispositivos",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Hasta que el dispositivo en uso lleve este tiempo inactivo",
    "notificationSettings.custom": "Personalizado…",
    "notificationSettings.customQuietDurationInMinutes":
        "Duración del silencio personalizada, en minutos",
    "notificationSettings.minutesMax":
        "minutos (máx. {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "No se pudo guardar en tu cuenta; puede que tus otros dispositivos mantengan el ajuste anterior. Comprueba tu conexión y vuelve a intentarlo.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Reintentar guardar el ajuste de silencio en otros dispositivos",
    "notificationSettings.retrying": "Reintentando…",
    "notificationSettings.notificationRules": "Reglas de notificación",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Sonora = notificar con sonido · Silenciosa = notificar sin sonido · Desactivada = sin notificación",
    "notificationSettings.ruleLevelLoud": "Sonora",
    "notificationSettings.ruleLevelSilent": "Silenciosa",
    "notificationSettings.ruleLevelOff": "Desactivada",
    "notificationSettings.keywordHighlights": "Palabras clave destacadas",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Recibe una notificación cuando un mensaje contenga una palabra o frase. No distingue mayúsculas de minúsculas;",
    "notificationSettings.and": "y",
    "notificationSettings.areWildcards": "son comodines.",
    "notificationSettings.addAKeyword": "Añadir una palabra clave…",
    "notificationSettings.newKeyword": "Nueva palabra clave",
    "notificationSettings.noKeywordRulesYet":
        "Todavía no hay reglas de palabras clave.",
    "notificationSettings.behaviorFor": "Comportamiento para {pattern}",
    "notificationSettings.enable2": "Activar {pattern}",
    "notificationSettings.loudOnly": "Solo sonoras",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Solo las notificaciones que suenan",
    "notificationSettings.silentAndLoud": "Silenciosas y sonoras",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Todas las notificaciones, sonoras o silenciosas",
    "notificationSettings.none": "Ninguna",
    "notificationSettings.neverAlertOnThisDevice":
        "No avisar nunca en este dispositivo",
    "notificationSettings.couldNotSaveNotificationSetting":
        "No se pudo guardar el ajuste de notificación",
    "notificationSettings.highlightSound": "Destacar + sonido",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Notificar con un resaltado y un sonido",
    "notificationSettings.highlight": "Destacar",
    "notificationSettings.notifyWithAHighlight": "Notificar con un resaltado",
    "notificationSettings.notify": "Notificar",
    "notificationSettings.notifyWithoutAHighlight": "Notificar sin resaltado",
    "notificationSettings.failedToAddKeyword":
        "No se pudo añadir la palabra clave",
    "notificationSettings.failedToUpdateKeyword":
        "No se pudo actualizar la palabra clave",
    "notificationSettings.failedToDeleteKeyword":
        "No se pudo eliminar la palabra clave",
    "notificationSettings.accountNotificationsOff":
        "Las notificaciones están desactivadas para esta cuenta",
    "notificationSettings.accountNotificationsOffDetail":
        "Desactivadas en el servidor: ningún dispositivo avisa",
    "notificationSettings.accountNotifications":
        "Notificaciones de esta cuenta",
    "notificationSettings.accountNotificationsDetail":
        "En todos tus dispositivos",
    "notificationSettings.thisDeviceNotifications":
        "Notificaciones en este dispositivo",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Avisos, sonidos y push. Los demás dispositivos siguen avisando.",
    "notificationSettings.couldNotUpdateNotifications":
        "No se pudo actualizar la configuración de notificaciones",
    "notificationSettings.turnOn": "Activar",
    "notificationSettings.couldNotTurnOnNotifications":
        "No se pudieron activar las notificaciones",
    "notificationSettings.iosPushTitle": "Notificaciones push de iOS",
    "notificationSettings.iosPushModeLabel": "Relay de push",
    "notificationSettings.iosPushModeDescription":
        "Las compilaciones de iOS cargadas mediante sideload reciben notificaciones a través de una aplicación de relay externa o de la aplicación web complementaria.",
    "notificationSettings.iosPushModeOff": "Desactivado",
    "notificationSettings.iosPushModeBark": "Bark (Recomendado para llamadas)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "PWA de push complementaria (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "URL de push de Bark",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Instala Bark desde la App Store, luego pega la URL de tu servidor Bark y la clave de dispositivo aquí.",
    "notificationSettings.iosPushNtfyUrlLabel": "URL de tópico de ntfy",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Instala ntfy desde la App Store, suscríbete a un tópico difícil de adivinar y pega su URL completa aquí.",
    "notificationSettings.iosPushNtfyTokenLabel": "Token de acceso (opcional)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Guardar y registrar",
    "notificationSettings.iosPushSaving": "Guardando...",
    "notificationSettings.iosPushSaved": "Relay de push registrado.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Introduce una URL de Bark https:// válida que incluya la clave de tu dispositivo.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Introduce una URL de tópico de ntfy https:// válida.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "El token de acceso no puede contener saltos de línea.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Enviar detalles de mensajes sin cifrar a través del relay de push",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Los nombres y el texto sin cifrar pasan por la pasarela",
    "notificationSettings.iosPushSendUnencryptedWarning":
        'Advertencia de privacidad: Activar esto envía los nombres de remitentes, nombres de salas y el texto de los mensajes de salas sin cifrar a través de la pasarela de push de Sygnal, Bark, ntfy y Apple APNs. Las salas cifradas siguen exponiendo únicamente metadatos de remitente y sala y muestran "Mensaje cifrado". Deja esto desactivado para mantener las push limitadas solo al ID del evento.',
    "notificationSettings.iosPushPwaDescription":
        "Recibe notificaciones completas cifradas de extremo a extremo con vistas previas de remitente y mensaje mediante Web Push. Abre este enlace en Safari, toca Compartir y luego Añadir a la pantalla de inicio, y abre Zam Push desde tu pantalla de inicio para iniciar sesión, verificar el cifrado y activar las notificaciones push.",
    "notificationSettings.iosPushPwaOpenSafari":
        "Abrir enlace de configuración",
    "notificationSettings.iosPushPwaCopyLink": "Copiar enlace",
    "notificationSettings.iosPushPwaCopied": "Enlace copiado",
    "notificationSettings.iosPushActiveBark":
        "Activo: Relay de Bark registrado.",
    "notificationSettings.iosPushActiveNtfy":
        "Activo: Relay de ntfy registrado.",
    "notificationSettings.iosPushActivePwa":
        "Activo: Gestionado por la PWA de push complementaria.",
    "notificationSettings.iosPushActiveOff":
        "Las notificaciones push están desactivadas en este dispositivo iOS.",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Borrar todo",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "No se pudieron actualizar las notificaciones del servidor. Toca para reintentar.",
    "notificationsPanel.noNotifications": "No hay notificaciones.",
    "notificationsPanel.jumpToMessage": "Saltar al mensaje:",
    "notificationsPanel.message": "(mensaje)",
    "notificationsPanel.invitedYouTo": "Te ha invitado a {roomName}",
    "notificationsPanel.unread": "No leída",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "En cola",
    "outboxStrip.sending": "Enviando…",
    "outboxStrip.failed": "Error",
    "outboxStrip.sendNow": "Enviar ahora",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Elige un emoji de estado",
    "ownStatusEditor.whatSHappening": "¿Qué está pasando?",
    "ownStatusEditor.statusText": "Texto del estado",
    "ownStatusEditor.clearStatus": "Borrar el estado",
    "ownStatusEditor.couldNotSaveStatus": "No se pudo guardar el estado",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Mensajes fijados",
    "pinnedMessagesPanel.noPinnedMessages": "No hay mensajes fijados.",
    "pinnedMessagesPanel.jump": "Ir",
    "pinnedMessagesPanel.unpin": "Desfijar",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Plugin",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Volver a los plugins",
    "pluginSettingsForm.settings": "Ajustes de {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "Este plugin no tiene ajustes.",
    "pluginSettingsForm.moveUp": "Subir",
    "pluginSettingsForm.moveDown": "Bajar",
    "pluginSettingsForm.removeRow": "Quitar la fila",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Atrás",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Sincroniza tus plugins activados y sus ajustes con tu cuenta de Matrix (si no, son por dispositivo). Al traerlos se muestra qué cambiará antes de ejecutar nada.",
    "pluginsSettings.pushToAccount": "Enviar a la cuenta",
    "pluginsSettings.pullFromAccount": "Traer de la cuenta",
    "pluginsSettings.thisPullWill": "Esto hará lo siguiente:",
    "pluginsSettings.addRepos": "Añadir repositorios: {join}",
    "pluginsSettings.installFromRepos":
        "Instalar desde sus repositorios: {join}",
    "pluginsSettings.couldNotInstall":
        "Aplicado, pero no se pudieron instalar estos plugins: {join}",
    "pluginsSettings.enable": "Activar: {join}",
    "pluginsSettings.disable": "Desactivar: {join}",
    "pluginsSettings.updateSettingsFor": "Actualizar los ajustes de: {join}",
    "pluginsSettings.setAutoUpdate":
        "Establecer la actualización automática: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Establecer la actualización automática por plugin: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "No instalados en este dispositivo (instálalos desde Explorar y vuelve a traerlos): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "No hay nada que cambiar; ya está sincronizado.",
    "pluginsSettings.apply": "Aplicar",
    "pluginsSettings.installed": "Instalados",
    "pluginsSettings.noPluginsInstalled": "No hay plugins instalados.",
    "pluginsSettings.needsUpdate": "Necesita actualizarse",
    "pluginsSettings.updateToV": "Actualizar a v{value}",
    "pluginsSettings.updating": "Actualizando...",
    "pluginsSettings.update": "Actualizar",
    "pluginsSettings.pluginSettings": "Ajustes del plugin",
    "pluginsSettings.enable2": "Activar {name}",
    "pluginsSettings.working": "Trabajando...",
    "pluginsSettings.autoUpdateThisPlugin":
        "Actualizar este plugin automáticamente",
    "pluginsSettings.autoDefault": "Predeterminado ({value})",
    "pluginsSettings.autoOn": "Sí",
    "pluginsSettings.autoOff": "No",
    "pluginsSettings.confirmRemove": "Confirmar quitar {name}",
    "pluginsSettings.removePlugin": "Quitar plugin",
    "pluginsSettings.remove": "Quitar {name}",
    "pluginsSettings.browse": "Explorar",
    "pluginsSettings.noPluginsInThisRepoYet":
        "Todavía no hay plugins en este repositorio.",
    "pluginsSettings.install": "Instalar",
    "pluginsSettings.repos": "Repositorios",
    "pluginsSettings.official": "Oficial",
    "pluginsSettings.fromServer": "Instalado por este servidor",
    "pluginsSettings.localFolder": "Carpeta local",
    "pluginsSettings.loadFromFolder": "Cargar un plugin desde una carpeta",
    "pluginsSettings.loadFromFolderHint":
        "Para desarrollar un plugin: elige la carpeta con su manifest.json y el bundle, o una carpeta de repositorio con varias carpetas de plugin así. Zam guarda una copia y lo ejecuta como cualquier plugin; usa Recargar tras recompilar. Ejecuta código con confianza total, así que carga solo carpetas que hayas escrito o en las que confíes.",
    "pluginsSettings.chooseFolder": "Elegir carpeta",
    "pluginsSettings.reload": "Recargar",
    "pluginsSettings.reloading": "Recargando…",
    "pluginsSettings.reloadFromFolder": "Recargar desde la carpeta",
    "pluginsSettings.removeRepo": "Quitar repositorio",
    "pluginsSettings.addARepo": "Añadir un repositorio",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Los repositorios de terceros ejecutan código de plena confianza con acceso total a tu cuenta y tus mensajes. Añade solo repositorios en los que confíes.",
    "pluginsSettings.ownerRepoOrGithubUrl":
        "propietario/repositorio o URL de GitHub",
    "pluginsSettings.repoHost": "Servidor del repositorio",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Otro",
    "pluginsSettings.customRepoUrl":
        "https://git.example.com/propietario/repositorio",
    "pluginsSettings.customRepoHint":
        "Un repositorio en un servidor Forgejo o Gitea. El servidor debe permitir solicitudes de origen cruzado (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "No se pudo conectar con {host}. Comprueba que esté en línea y permita solicitudes de origen cruzado (CORS).",
    "pluginsSettings.addRepo": "Añadir repositorio",
    "pluginsSettings.syncPlugins": "Sincronizar plugins",
    "pluginsSettings.disableAllPlugins": "Desactivar todos los plugins",
    "pluginsSettings.autoUpdatePlugins": "Actualizar plugins automáticamente",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Descarga automáticamente las versiones más recientes de los plugins de repositorios.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Se ha enviado tu conjunto de plugins a tu cuenta.",
    "pluginsSettings.pushFailed": "No se pudo enviar.",
    "pluginsSettings.pullFailed": "No se pudo traer.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Se ha aplicado el conjunto de plugins sincronizado.",
    "pluginsSettings.updateFailed": "No se pudo actualizar.",
    "pluginsSettings.couldnTRemovePlugin":
        "No se pudo quitar el plugin: {message}",
    "pluginsSettings.couldnTRemovePlugin2": "No se pudo quitar el plugin.",
    "pluginsSettings.cannotAddThisRepo": "No se puede añadir este repositorio.",
    "pluginsSettings.noIndexJson": "No hay index.json ({status})",
    "pluginsSettings.installFailed": "No se pudo instalar.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Resultados finales",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Los resultados se muestran cuando termina la encuesta",
    "pollBody.chooseUpTo": "· elige hasta {maxSelections}",
    "pollBody.selected": "seleccionada",
    "pollBody.submitting": "Enviando…",
    "pollBody.submitVote": "Enviar voto",
    "pollBody.closeThisPoll": "¿Cerrar esta encuesta?",
    "pollBody.closing": "Cerrando…",
    "pollBody.closePoll": "Cerrar la encuesta",
    "pollBody.pollUnsupportedFormat": "[Encuesta - formato no compatible]",
    "pollBody.failedToSubmitVote": "No se pudo enviar el voto",
    "pollBody.failedToClosePoll": "No se pudo cerrar la encuesta",
    "pollBody.voteCount": "{count, plural, one {# voto} other {# votos}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "hola",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Privacidad",
    "privacySafetySettings.privateReadReceipts":
        "Confirmaciones de lectura privadas",
    "privacySafetySettings.editHistory": "Historial de ediciones",
    "privacySafetySettings.editHistoryFull": "Mantener el historial completo",
    "privacySafetySettings.editHistoryLatest":
        "Mantener solo la última edición",
    "privacySafetySettings.editHistoryHidden": "Ocultar también el original",
    "privacySafetySettings.editHistoryFullHint":
        "Las versiones anteriores de un mensaje editado siguen visibles.",
    "privacySafetySettings.editHistoryLatestHint":
        "Las versiones anteriores se borran después de cada edición.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Envía primero un marcador "_" y luego edita el texto real. Otras apps muestran cada mensaje como editado, y sus notificaciones pueden mostrar "_".',
    "hiddenHistory.editFailed":
        "No se pudo enviar el texto de un mensaje, así que el mensaje se eliminó.",
    "hiddenHistory.copyText": "Copiar texto",
    "privacySafetySettings.sendTypingIndicators":
        "Enviar indicadores de escritura",
    "privacySafetySettings.indexEncryptedRooms":
        "Indexar las salas cifradas en este dispositivo",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Permite buscar en ellas. Al desactivarlo se borra la copia.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Pausar la indexación en segundo plano en conexiones medidas",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Espera al wifi con datos móviles o ahorro de datos",
    "privacySafetySettings.letOthersInARoomSee":
        "Los demás en la sala ven cuándo escribes",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Nadie ve hasta dónde leíste. Se puede cambiar por sala.",
    "privacySafetySettings.streamerMode": "Modo streamer",
    "privacySafetySettings.streamerModeHint":
        "Difumina nombres, fotos y datos de la cuenta en este dispositivo",
    "privacySafetySettings.hideFromCapture":
        "Ocultar Zam en capturas de pantalla",
    "privacySafetySettings.hideFromCaptureHint":
        "De capturas y pantallas compartidas, también tuyas. No de toda app en macOS.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Ocultar el texto de los mensajes en las notificaciones",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Muestra solo quién escribe y la sala, en este dispositivo",
    "privacySafetySettings.gifPickerMedia": "Multimedia del selector de GIF",
    "privacySafetySettings.gifPickerMediaHint":
        "«Directo» carga de los sitios de GIF, que ven tu IP",
    "privacySafetySettings.gifPickerDirect": "Directo",
    "privacySafetySettings.gifPickerDirectTitle":
        "Cargar los GIF favoritos directamente desde Tenor, GIPHY y KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Servidor doméstico",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Cargar solo la copia guardada con cada favorito",
    "privacySafetySettings.linkPreviewMedia":
        "Contenido de las vistas previas de enlaces",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "«Todo» también carga de otros sitios, que ven tu IP",
    "privacySafetySettings.blockedUsers": "Usuarios bloqueados",
    "privacySafetySettings.hiddenStickerSenders":
        "Remitentes de stickers ocultos",
    "privacySafetySettings.all": "Todo",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Cargar también los contenidos insertados de YouTube, X/Twitter, Bluesky, Instagram, TikTok y GIF directamente desde esos sitios",
    "privacySafetySettings.homeserverOnly": "Solo el servidor base",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Cargar solo el contenido de las vistas previas que sirve tu propio servidor base",
    "privacySafetySettings.off": "Desactivado",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "No cargar nunca automáticamente el contenido de las vistas previas",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "Más sobre ti",
    "profileFieldsEditor.cardPreview": "Vista previa de la tarjeta",
    "profileFieldsEditor.banner": "Banner",
    "profileFieldsEditor.yourBanner": "Tu banner",
    "profileFieldsEditor.changeBanner": "Cambiar el banner",
    "profileFieldsEditor.showWhenIAmInA": "Mostrar cuando estoy en una llamada",
    "profileFieldsEditor.addsInACallToYour":
        "Añade «En una llamada» a tu perfil durante las llamadas",
    "profileFieldsEditor.pronouns": "Pronombres",
    "profileFieldsEditor.pronounsPlaceholder": "él, ella, elle",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Sepáralos con comas, empezando por el que prefieras.",
    "profileFieldsEditor.status": "Estado",
    "profileFieldsEditor.statusEmoji": "Emoji de estado",
    "profileFieldsEditor.pickAStatusEmoji": "Elige un emoji de estado",
    "profileFieldsEditor.onHolidayUntilThe23rd":
        "De vacaciones hasta el día 23",
    "profileFieldsEditor.statusText": "Texto del estado",
    "profileFieldsEditor.bio": "Biografía",
    "profileFieldsEditor.tellPeopleAboutYourself":
        "Cuéntales a los demás algo sobre ti",
    "profileFieldsEditor.timezone": "Zona horaria",
    "profileFieldsEditor.timezoneRegion": "Región de la zona horaria",
    "profileFieldsEditor.notSet": "Sin establecer",
    "profileFieldsEditor.timezoneCity": "Ciudad de la zona horaria",
    "profileFieldsEditor.chooseACity": "Elige una ciudad",
    "profileFieldsEditor.europeLondon": "Europe/Madrid",
    "profileFieldsEditor.useMine": "Usar la mía",
    "profileFieldsEditor.usernameColour": "Color del nombre de usuario",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Color del nombre de usuario en temas oscuros",
    "profileFieldsEditor.darkThemes": "temas oscuros",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Color del nombre de usuario en temas claros",
    "profileFieldsEditor.lightThemes": "temas claros",
    "profileFieldsEditor.resetToDefault": "Restablecer el predeterminado",
    "profileFieldsEditor.chooseAColour": "Elige un color",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Un color para los temas oscuros y otro para los claros, para que tu nombre se lea bien en ambos.",
    "profileFieldsEditor.links": "Enlaces",
    "profileFieldsEditor.label": "Etiqueta",
    "profileFieldsEditor.linkLabel": "Etiqueta del enlace",
    "profileFieldsEditor.httpsExampleOrg": "https://ejemplo.org",
    "profileFieldsEditor.linkAddress": "Dirección del enlace",
    "profileFieldsEditor.removeLink": "Quitar el enlace",
    "profileFieldsEditor.addLink": "Añadir enlace",
    "profileFieldsEditor.saved": "Guardado",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Usa un nombre de zona horaria como Europe/Madrid.",
    "profileFieldsEditor.chooseACity2": "Elige una ciudad.",
    "profileFieldsEditor.bannerUploadFailed": "No se pudo subir el banner",
    "profileFieldsEditor.failedToSaveProfileFields":
        "No se pudieron guardar los campos del perfil",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Descartar",
    "profileFooter.switchAccounts": "Cambiar de cuenta",
    "profileFooter.unknown": "Desconocido",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Pasarela push",
    "pushDiagnostics.notificationRelay": "Retransmisión de notificaciones",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Las notificaciones push se retransmiten a través de esta pasarela. Puede ver qué salas y remitentes te notifican, pero nunca el texto de tus mensajes.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Aviso: tu servidor base está enviando las notificaciones push de este dispositivo a otra pasarela ({join}). Es esa pasarela, y no la de arriba, la que ve los metadatos de tus notificaciones.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Verificado: tu servidor base envía las notificaciones a esta pasarela.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Todavía no hay notificaciones push registradas en esta cuenta.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "No se pudo mostrar el código de verificación.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "Código QR para verificar el dispositivo",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Nuevo MD",
    "quickActions.createRoomInSpace": "Crear una sala en el espacio",
    "quickActions.createNewRoom": "Crear una sala nueva",
    "quickActions.createNewSpace": "Crear un espacio nuevo",
    "quickActions.joinRoomByAddress": "Unirse a una sala por dirección",
    "quickActions.createARoom": "Crear una sala",
    "quickActions.createASpace": "Crear un espacio",
    "quickActions.newDirectMessage": "Nuevo mensaje directo",
    "quickActions.joinARoom": "Unirse a una sala",
    "quickActions.spaceName": "Nombre del espacio",
    "quickActions.roomName": "Nombre de la sala",
    "quickActions.mySpace": "Mi espacio",
    "quickActions.starterRooms": "Añadir una sala de texto y una de voz",
    "quickActions.starterRoomsHint":
        "Quien invites al espacio podrá unirse a ellas.",
    "quickActions.starterTextName": "general",
    "quickActions.starterVoiceName": "Voz",
    "quickActions.optional": "(opcional)",
    "quickActions.additionalCreators": "Creadores adicionales (sala v12)",
    "quickActions.additionalCreatorsHint":
        "Otros usuarios que serán creadores de la nueva sala junto a ti. En la versión 12 de sala, el poder de creador no se puede quitar.",
    "quickActions.whatSThisSpaceAbout": "¿De qué trata este espacio?",
    "quickActions.whatSThisRoomAbout": "¿De qué trata esta sala?",
    "quickActions.opensStraightIntoACallMessages":
        "Se abre directamente en una llamada. Los mensajes siguen funcionando.",
    "quickActions.enableEncryption": "Activar el cifrado",
    "quickActions.canTBeTurnedOffLater": "No se puede desactivar más tarde.",
    "quickActions.findSomeoneToMessage": "Busca a alguien a quien escribir…",
    "quickActions.encryptThisDm": "Cifrar este MD",
    "quickActions.openTheDm": "Abrir el MD",
    "quickActions.roomAddressOrId": "Dirección o ID de la sala",
    "quickActions.roomServerCom": "#sala:servidor.com",
    "quickActions.requestSentYouLlBeAble":
        "Solicitud enviada: podrás unirte en cuanto alguien te deje entrar.",
    "quickActions.youCanTJoinThisRoom":
        "No puedes unirte directamente a esta sala, pero puedes solicitar acceso.",
    "quickActions.requestToJoin": "Solicitar acceso",
    "quickActions.create": "Crear",
    "quickActions.somethingWentWrong": "Algo ha salido mal",
    "quickActions.enterARoomAddressRoomServer":
        "Escribe una dirección de sala (#sala:servidor.com) o un ID de sala (!id:servidor.com)",
    "quickActions.couldNotSendTheJoinRequest":
        "No se pudo enviar la solicitud de acceso",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Buscando la dirección…",
    "joins.notFound": "No se encontró ninguna sala en esta dirección",
    "joins.space": "Espacio",
    "joins.memberCount":
        "{count, plural, one {{formatted} miembro} other {{formatted} miembros}}",
    "joins.alreadyJoined": "Ya estás en esta sala",
    "joins.open": "Abrir",
    "joins.hintSlow":
        "{name} tiene {count} miembros y tu servidor todavía no está en la sala. Unirse puede tardar varios minutos.",
    "joins.hintMaybe":
        "Sala grande. Si tu servidor todavía no está en ella, unirse puede tardar varios minutos.",
    "joins.phaseJoining": "Uniéndose…",
    "joins.phaseLoading": "Cargando sala…",
    "joins.closeHint":
        "Puedes cerrar esto. La unión sigue en curso y aparece en tu lista de salas.",
    "joins.continueInBackground": "Continuar en segundo plano",
    "joins.tryAgain": "Reintentar",
    "joins.joined": "Te uniste a {name}",
    "joins.timedOut":
        "Tu servidor detuvo la unión después de {elapsed}. Las salas grandes pueden tardar más de lo que permite tu servidor. Inténtalo de nuevo.",
    "joins.timedOutShort": "Detenido por tu servidor después de {elapsed}",
    "joins.failed": "No se pudo unir a esta sala",
    "joins.section": "Uniéndose",
    "joins.dismiss": "Descartar",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Reacciones",
    "reactionsViewer.count":
        "{count, plural, one {# reacción} other {# reacciones}}",
    "reactionsViewer.empty": "Este mensaje no tiene reacciones.",
    "reactionsViewer.removeYours": "Quitar tu reacción",
    "reactionsViewer.sending": "enviando…",
    "reactionsViewer.couldNotRemove": "No se pudo quitar tu reacción.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "+{overflow} más",
    "reactorPopover.reactedWith": "Reaccionaron con {label}",
    "reactorPopover.userList": "Lista de usuarios",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Editar el adjunto",
    "renameAttachmentDialog.filename": "Nombre del archivo",
    "renameAttachmentDialog.playAsGif": "Reproducir como GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Se reproduce en bucle y sin sonido, como un GIF.",
    "renameAttachmentDialog.markSpoiler": "Marcar como spoiler",
    "renameAttachmentDialog.markSpoilerHint":
        "Oculta la imagen tras una cubierta hasta que alguien haga clic.",
    "renameThreadDialog.nameThread": "Poner nombre al hilo",
    "renameThreadDialog.renameThread": "Cambiar el nombre del hilo",
    "renameThreadDialog.threadName": "Nombre del hilo",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Todos los de la sala ven este nombre en Zam. Otras aplicaciones de Matrix no lo muestran.",
    "renameThreadDialog.removeName": "Quitar el nombre",
    "renameThreadDialog.couldNotSaveTheName": "No se pudo guardar el nombre",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Explorar salas",
    "roomDirectory.onYourHomeserver": "en tu servidor base",
    "roomDirectory.publicRooms": "Salas públicas {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} salas",
    "roomDirectory.searchRooms": "Buscar salas…",
    "roomDirectory.serverOptional": "Servidor (opcional)",
    "roomDirectory.search": "Buscar",
    "roomDirectory.changeServer": "Cambiar servidor",
    "roomDirectory.joined": "Te uniste",
    "roomDirectory.noRoomsFound": "No se encontraron salas.",
    "roomDirectory.space": "Espacio",
    "roomDirectory.open": "Abrir",
    "roomDirectory.knockOnly": "Solo con solicitud",
    "roomDirectory.requestToJoin": "Solicitar acceso",
    "roomDirectory.requested": "Solicitado",
    "roomDirectory.somethingWentWrong": "Algo ha salido mal",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Más opciones de la sala",
    "roomHeaderOverflowMenu.unread": "sin leer",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} mención sin leer} other {{badge} menciones sin leer}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} mensaje fijado} other {{badge} mensajes fijados}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} notificación sin leer} other {{badge} notificaciones sin leer}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} elemento} other {{badge} elementos}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} miembro} other {{badge} miembros}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Terminar de reordenar",
    "roomList.reorderRooms": "Reordenar salas",
    "roomList.spaceSettings": "Ajustes del espacio",
    "roomList.sortDmsBy": "Ordenar MD por",
    "roomList.dmSortRecent": "Último mensaje",
    "roomList.dmSortUnread": "No leídos primero",
    "roomList.dmSortOnline": "En línea primero",
    "roomList.dmSortName": "Nombre (A–Z)",
    "roomList.sortRoomsBy": "Ordenar salas por",
    "roomList.sortRooms": "Ordenar salas",
    "roomList.sortDms": "Ordenar mensajes directos",
    "roomList.roomSortManual": "Orden predeterminado",
    "roomList.roomSortRecent": "Último mensaje",
    "roomList.roomSortUnread": "No leídos primero",
    "roomList.roomSortMentions": "Menciones primero",
    "roomList.roomSortName": "Nombre (A–Z)",
    "roomList.roomSortCreatedOldest":
        "Fecha de creación (más antiguas primero)",
    "roomList.roomSortCreatedNewest":
        "Fecha de creación (más recientes primero)",
    "roomList.searchMessages": "Buscar mensajes",
    "roomList.pendingInvites": "Invitaciones pendientes",
    "roomList.wantsToMessageYou": "Quiere enviarte un mensaje",
    "roomList.showAllInvites": "Ver las {count} invitaciones",
    "roomList.inVoice": "{name} - en voz",
    "roomList.orderValue": "Valor de orden",
    "roomList.roomSettings": "Ajustes de la sala",
    "roomList.favourites": "Favoritos",
    "roomList.channels": "Salas",
    "roomList.rooms": "Salas",
    "roomList.lowPriority": "Prioridad baja",
    "roomList.browseRooms": "Explorar salas",
    "roomList.members": "{numMembers} miembros",
    "roomList.requested": "Solicitado",
    "roomList.cancelRequest": "Cancelar la solicitud",
    "roomList.youCanTJoinThisRoom":
        "No puedes unirte directamente a esta sala. ¿Quieres solicitar acceso?",
    "roomList.notNow": "Ahora no",
    "roomList.requestToJoin": "Solicitar acceso",
    "roomList.muted": "Silenciado",
    "roomList.directMessages": "Mensajes directos",
    "roomList.previewYou": "Tú: {text}",
    "roomList.search": "Buscar salas",
    "roomList.oldRooms": "Salas antiguas",
    "roomList.filterPlaceholder": "Buscar una sala",
    "roomList.filterNoMatches": "Ninguna sala coincide",
    "roomList.filterClear": "Borrar",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Conversaciones",
    "roomList.noRoomsYet": "Todavía no hay salas",
    "roomList.emptyCategory": "No hay salas",
    "roomList.copyRoomLink": "Copiar el enlace de la sala",
    "roomList.markAsRead": "Marcar como leído",
    "roomList.markAsUnread": "Marcar como no leído",
    "roomList.addToSpace": "Añadir a un espacio",
    "roomList.clickAgainToLeave": "Haz clic otra vez para salir",
    "roomList.leaveRoom": "Salir de la sala",
    "roomList.couldNotSendTheJoinRequest":
        "No se pudo enviar la solicitud de acceso",
    "roomList.orderMustBeBetween0And":
        "El orden debe estar entre 0 y 1; se ha usado {value} en su lugar.",
    "roomList.failedToSetOrder": "No se pudo establecer el orden",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Ir al mensaje",
    "roomMediaPanel.media": "Multimedia",
    "roomMediaPanel.closeMediaPanel": "Cerrar el panel de multimedia",
    "roomMediaPanel.hideWidgetInvites": "Ocultar invitaciones de widgets",
    "roomMediaPanel.showWidgetInvites": "Mostrar invitaciones de widgets",
    "roomMediaPanel.media2": "Multimedia ({length}{value})",
    "roomMediaPanel.files": "Archivos ({length}{value})",
    "roomMediaPanel.tryAgain": "Volver a intentarlo",
    "roomMediaPanel.play": "{name} - reproducir",
    "roomMediaPanel.video": "Vídeo",
    "roomMediaPanel.audio": "Audio",
    "roomMediaPanel.file": "Archivo",
    "roomMediaPanel.decryptingMedia": "Descifrando el contenido",
    "roomMediaPanel.decryptingMedia2": "Descifrando el contenido...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "No se pudo cargar el contenido",
    "roomMediaPanel.couldNotLoadThisMedia": "No se pudo cargar este contenido.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "No se encontró contenido multimedia en los últimos cientos de mensajes.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "No se encontraron archivos en los últimos cientos de mensajes.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "Todavía no hay imágenes ni vídeos en esta sala.",
    "roomMediaPanel.noFilesInThisRoomYet":
        "Todavía no hay archivos en esta sala.",
    "roomMediaPanel.couldNotLoadMedia": "No se pudo cargar el contenido.",
    "roomMediaPanel.couldNotLoadMoreMedia": "No se pudo cargar más contenido.",
    "roomMediaPanel.failedToDownloadAttachment":
        "No se pudo descargar el adjunto",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Cerrar los ajustes",
    "roomSettings.settings": "{name} - Ajustes",
    "roomSettings.roomAvatar": "Avatar de la sala",
    "roomSettings.roomName": "Nombre de la sala",
    "roomSettings.saved": "¡Guardado!",
    "roomSettings.saveChanges": "Guardar cambios",
    "roomSettings.advanced": "Avanzado",
    "roomSettings.spaceId": "ID del espacio",
    "roomSettings.publicAddress": "Dirección pública",
    "roomSettings.roomId": "ID de la sala",
    "roomSettings.copied": "¡Copiado!",
    "roomSettings.roomVersionV": "Versión de la sala: v{getVersion}",
    "roomSettings.upgradeRoom": "Actualizar la sala…",
    "roomSettings.thisCreatesANewRoomOn":
        "Esto crea una sala nueva en la v{recommendedVersion} y marca esta como sustituida. Se dirigirá a los miembros a la nueva sala.",
    "roomSettings.upgrading": "Actualizando…",
    "roomSettings.upgradeRoom2": "Actualizar la sala",
    "roomSettings.additionalCreators": "Creadores adicionales (sala v12)",
    "roomSettings.additionalCreatorsHint":
        "Otros usuarios que serán creadores de la sala actualizada junto a ti. En la versión 12 de sala, el poder de creador no se puede quitar.",
    "roomSettings.whoCanJoin": "¿Quién puede unirse?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Miembros del espacio: cualquiera en {parentSpaceNames} puede unirse",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Miembros del espacio: cualquiera en el espacio superior puede unirse",
    "roomSettings.joinRuleInvite":
        "Solo con invitación: hay que invitar a los miembros",
    "roomSettings.joinRuleKnock":
        "Con solicitud: los usuarios pueden pedir entrar",
    "roomSettings.joinRulePublic": "Pública: cualquiera puede unirse",
    "roomSettings.messageHistory": "Historial de mensajes",
    "roomSettings.historyWorldReadable": "Cualquiera (incluidos los invitados)",
    "roomSettings.historyShared": "Cualquiera, una vez que se haya unido",
    "roomSettings.historyInvited": "Miembros, desde que se les invitó",
    "roomSettings.historyJoined": "Miembros, desde que se unieron",
    "roomSettings.guestAccess": "Acceso de invitados",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Permitir que los invitados se unan sin una cuenta",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Los invitados son cuentas anónimas que el servidor base crea bajo demanda. Muchos servidores desactivan por completo el registro de invitados, en cuyo caso esto no tiene efecto.",
    "roomSettings.discoverability": "Visibilidad",
    "roomSettings.addresses": "Direcciones",
    "roomSettings.loadingAddresses": "Cargando direcciones…",
    "roomSettings.noAddressesYet": "Todavía no hay direcciones.",
    "roomSettings.main": "Principal",
    "roomSettings.remove": "Quitar {alias}",
    "roomSettings.mainAddress": "Dirección principal",
    "roomSettings.joinPublic": "Pública",
    "roomSettings.joinInvite": "Solo con invitación",
    "roomSettings.joinKnock": "Pedir entrar",
    "roomSettings.joinSpace": "Miembros del espacio",
    "roomSettings.noMainAddress": "Sin dirección principal",
    "roomSettings.set": "Establecer",
    "roomSettings.myRoom": "mi-sala",
    "roomSettings.serverAccessControl": "Control de acceso de servidores",
    "roomSettings.policyServer": "Servidor de políticas",
    "roomSettings.policyServerNone": "Ninguno",
    "roomSettings.policyServerHint":
        "Los servidores domésticos piden a este servidor que apruebe cada mensaje de esta sala. Sus reglas las define quien lo administra.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Controla qué servidores base pueden participar en esta sala. Comodines:",
    "roomSettings.matchesAnyCharacters":
        "coincide con cualquier secuencia de caracteres,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "coincide con uno. Los servidores denegados se eliminan de la federación de esta sala.",
    "roomSettings.noServerAclIsSetAll":
        "No hay ninguna ACL de servidores. Todos los servidores pueden participar.",
    "roomSettings.allowedServersOnePerLine":
        "Servidores permitidos (uno por línea)",
    "roomSettings.deniedServersOnePerLine":
        "Servidores denegados (uno por línea)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Permitir servidores identificados por una dirección IP sin más",
    "roomSettings.saveServerAcl": "Guardar la ACL de servidores",
    "roomSettings.youDoNotHavePermissionTo":
        "No tienes permiso para editar la ACL de servidores de esta sala.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Se aplica al espacio y a todas sus salas.",
    "roomSettings.notificationLevel": "Nivel de notificación",
    "roomSettings.encryption": "Cifrado",
    "roomSettings.encrypted": "Cifrada",
    "roomSettings.notEncrypted": "Sin cifrar",
    "roomSettings.messagesInThisRoomAreEnd":
        "Los mensajes de esta sala están cifrados de extremo a extremo. Esto no se puede desactivar.",
    "roomSettings.roomKey": "Clave de la sala",
    "roomSettings.resetRoomKey": "Restablecer la clave de la sala",
    "roomSettings.resetRoomKeyHint":
        "Si no pueden leer tus mensajes aquí, esto hace que tu próximo mensaje use una clave nueva y la comparta otra vez con todas las sesiones de la sala.",
    "roomSettings.couldNotResetRoomKey":
        "No se pudo restablecer la clave de la sala",
    "roomSettings.enableEncryption": "Activar el cifrado",
    "roomSettings.typeToConfirm":
        "Escribe {ENABLE_ENCRYPTION_CONFIRM_PHRASE} para confirmar",
    "roomSettings.enabling": "Activando…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Nivel de poder necesario para cada acción (0–100).",
    "roomSettings.nameAnyThread": "Nombrar cualquier hilo",
    "roomSettings.joinCallsVoiceVideo": "Unirse a llamadas (voz/vídeo)",
    "roomSettings.perm.groupMessages": "Mensajes",
    "roomSettings.perm.groupCalls": "Llamadas y ubicación",
    "roomSettings.perm.groupRoom": "Ajustes de la sala",
    "roomSettings.perm.groupModeration": "Miembros y moderación",
    "roomSettings.perm.groupDefaults": "Valores predeterminados generales",
    "roomSettings.perm.groupCustom": "Tipos de evento personalizados",
    "roomSettings.perm.sendMessages": "Enviar mensajes",
    "roomSettings.perm.sendStickers": "Enviar stickers",
    "roomSettings.perm.react": "Añadir reacciones",
    "roomSettings.perm.redactOwn": "Eliminar mensajes y reacciones propios",
    "roomSettings.perm.createPolls": "Crear encuestas",
    "roomSettings.perm.votePolls": "Votar en encuestas",
    "roomSettings.perm.endPolls": "Cerrar encuestas",
    "roomSettings.perm.nameThreads": "Nombrar hilos propios",
    "roomSettings.perm.offerFiles":
        "Ofrecer transferencias directas de archivos",
    "roomSettings.perm.ringCalls":
        "Avisar a los miembros al iniciar una llamada",
    "roomSettings.perm.disconnectFromCall":
        "Desconectar a otros de las llamadas",
    "roomSettings.perm.liveLocation": "Compartir ubicación en vivo",
    "roomSettings.perm.roomName": "Cambiar el nombre",
    "roomSettings.perm.roomTopic": "Cambiar el tema",
    "roomSettings.perm.roomAvatar": "Cambiar el avatar",
    "roomSettings.perm.roomAddresses": "Cambiar las direcciones",
    "roomSettings.perm.joinRules": "Cambiar quién puede unirse",
    "roomSettings.perm.historyVisibility":
        "Cambiar la visibilidad del historial",
    "roomSettings.perm.guestAccess": "Cambiar el acceso de invitados",
    "roomSettings.perm.encryption": "Activar el cifrado",
    "roomSettings.perm.powerLevels": "Cambiar permisos y roles",
    "roomSettings.perm.serverAcl": "Cambiar la lista de acceso de servidores",
    "roomSettings.perm.pins": "Fijar mensajes",
    "roomSettings.perm.spaceChildren": "Gestionar las salas de este espacio",
    "roomSettings.perm.roleTags": "Editar etiquetas de rol",
    "roomSettings.perm.widgets": "Gestionar widgets",
    "roomSettings.perm.emotes": "Gestionar emojis y stickers",
    "roomSettings.perm.soundboard": "Gestionar soundboard",
    "roomSettings.perm.upgrade": "Actualizar la sala",
    "roomSettings.perm.invite": "Invitar miembros",
    "roomSettings.perm.kick": "Expulsar miembros",
    "roomSettings.perm.ban": "Vetar miembros",
    "roomSettings.perm.redactOthers": "Eliminar mensajes de otros",
    "roomSettings.perm.usersDefault": "Nivel predeterminado de miembro",
    "roomSettings.perm.eventsDefault": "Otros eventos",
    "roomSettings.perm.eventsDefaultHint":
        "Cualquier tipo de evento que no sea de estado y no tenga nivel propio arriba.",
    "roomSettings.perm.stateDefault": "Otros cambios de ajustes",
    "roomSettings.perm.stateDefaultHint":
        "Cualquier tipo de evento de estado que no tenga nivel propio arriba.",
    "roomSettings.perm.inherited": "predeterminado",
    "roomSettings.perm.mixed": "mixto",
    "roomSettings.perm.mixedValue": "Mixto",
    "roomSettings.perm.customLevel": "Nivel personalizado",
    "roomSettings.perm.mixedHint":
        "Estos tipos de evento tienen niveles distintos. Cambiar esto los establece todos.",
    "roomSettings.perm.useDefault": "Usar predeterminado",
    "roomSettings.perm.encryptedLocked":
        "Cifrado aquí, así que sigue a Enviar mensajes.",
    "roomSettings.perm.encryptedNote":
        "Esta sala está cifrada. El servidor ve la mayoría de los mensajes solo como eventos cifrados, así que los stickers, las encuestas, los nombres de hilos y las ofertas de archivos siguen a Enviar mensajes. Las reacciones y las eliminaciones no están cifradas y mantienen sus propios niveles.",
    "roomSettings.perm.customHint":
        "Asigna un nivel a cualquier otro tipo de evento, por ejemplo uno que envíe un bot u otro cliente.",
    "roomSettings.perm.customTypePlaceholder":
        "Tipo de evento, p. ej. com.example.event",
    "roomSettings.perm.addCustom": "Añadir",
    "roomSettings.perm.removeCustom": "Quitar",
    "roomSettings.perm.customTypeEmpty": "Introduce un tipo de evento",
    "roomSettings.perm.customTypeInvalid":
        "Los tipos de evento no pueden contener espacios",
    "roomSettings.perm.customTypeTooLong":
        "Ese tipo de evento es demasiado largo",
    "roomSettings.perm.customTypeExists":
        "Ese tipo de evento ya tiene un nivel",
    "roomSettings.invite": "Invitar",
    "roomSettings.searchMembers": "Buscar miembros…",
    "roomSettings.banned": "Vetados ({length})",
    "roomSettings.pendingJoinRequests":
        "Solicitudes de acceso pendientes ({length})",
    "roomSettings.deny": "Denegar",
    "roomSettings.approve": "Aprobar",
    "roomSettings.unban": "Levantar el veto",
    "roomSettings.noBannedMembers": "No hay miembros vetados",
    "roomSettings.you": " (tú)",
    "roomSettings.setRole": "Establecer rol…",
    "roomSettings.admin100": "Administrador (100)",
    "roomSettings.moderator50": "Moderador (50)",
    "roomSettings.member0": "Miembro (0)",
    "roomSettings.roleTags": "Etiquetas de rol",
    "roomSettings.roleTagsHint":
        "Nombre, color e icono mostrados para cada nivel de poder (MSC3949). Los niveles sin etiqueta usan el inferior más cercano.",
    "roomSettings.roleTagLevel": "Nivel de poder",
    "roomSettings.roleTagName": "Nombre",
    "roomSettings.roleTagColor": "Color",
    "roomSettings.roleTagIcon": "Icono (emoji)",
    "roomSettings.roleTagPickEmoji": "Elegir emoji",
    "roomSettings.roleTagUploadIcon": "Subir imagen",
    "roomSettings.roleTagRemoveIcon": "Quitar icono",
    "roomSettings.addRoleTag": "Añadir etiqueta",
    "roomSettings.removeRoleTag": "Quitar etiqueta",
    "roomSettings.saveRoleTags": "Guardar etiquetas",
    "roomSettings.roleTagsSaved": "Etiquetas de rol guardadas",
    "roomSettings.roleTagsSaveFailed":
        "No se pudieron guardar las etiquetas de rol: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Dos etiquetas usan el nivel de poder {level}",
    "roomSettings.roleTagNameRequired": "Cada etiqueta necesita un nombre",
    "roomSettings.roleTagLevelInvalid":
        "El nivel de poder debe ser un número entero",
    "roomSettings.roleTagClearColor": "Quitar color",
    "roomSettings.customLevel": "Personalizado ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "Esta sala aún no tiene etiquetas; se muestran las predeterminadas.",
    "roomSettings.muted1": "Silenciado (-1)",
    "roomSettings.kick": "Expulsar",
    "roomSettings.ban": "Vetar",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Ocultar los mensajes de este usuario en todas partes (se guarda en tu cuenta)",
    "roomSettings.setThe": "Establece el campo",
    "roomSettings.fieldOnEachChildRoomTo":
        "de cada sala hija para controlar el orden (lexicográfico). Déjalo en blanco para ordenar por fecha de creación.",
    "roomSettings.suggested": "Sugerida",
    "roomSettings.removeSuggestedHint": "Quitar la sugerencia",
    "roomSettings.markAsSuggested": "Marcar como sugerida",
    "roomSettings.unsuggest": "Dejar de sugerir",
    "roomSettings.suggest": "Sugerir",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "Quitar del espacio",
    "roomSettings.noChildRooms": "No hay salas hijas",
    "roomSettings.useYourGlobalNotificationSettings":
        "Usa tus ajustes de notificación globales.",
    "notificationLevel.all": "Todos",
    "notificationLevel.mentions": "Menciones",
    "notificationLevel.mute": "Silenciar",
    "roomSettings.allMessages": "Todos los mensajes",
    "roomSettings.notifyForEveryMessage": "Notificar cada mensaje.",
    "roomSettings.mentionsOnly": "Solo menciones",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Notificar solo las @menciones y las palabras clave.",
    "roomSettings.neverNotify": "No notificar nunca.",
    "roomSettings.failedToUpdateNotifications":
        "No se pudieron actualizar las notificaciones.",
    "roomSettings.failedToEnableEncryption": "No se pudo activar el cifrado",
    "roomSettings.failedToSave": "No se pudo guardar",
    "roomSettings.uploadFailed": "Error al subir",
    "roomSettings.failedToUpgradeRoom": "No se pudo actualizar la sala",
    "roomSettings.failedToSaveServerAcl":
        "No se pudo guardar la ACL de servidores",
    "roomSettings.couldNotChangeVisibility":
        "No se pudo cambiar la visibilidad",
    "roomSettings.couldNotLoadThisRoomS":
        "No se pudieron cargar las direcciones de esta sala",
    "roomSettings.couldNotAddThatAddress": "No se pudo añadir esa dirección",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Esta dirección está publicada como una de las direcciones de la sala y no tienes permiso para retirarla, así que no se puede quitar. Pídeselo a un administrador de la sala.",
    "roomSettings.couldNotRemoveThatAddress": "No se pudo quitar esa dirección",
    "roomSettings.couldNotSetTheMainAddress":
        "No se pudo establecer la dirección principal",
    "roomSettings.failed": "Error",
    "roomSettings.muted": "Silenciado",
    "roomSettings.admin": "Administrador",
    "roomSettings.moderator": "Moderador",
    "roomSettings.member": "Miembro",
    "roomSettings.creatorLabel": "Creador",
    "roomSettings.failedToUpdateSuggestion":
        "No se pudo actualizar la sugerencia",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Mostrar esta sala en el directorio del servidor",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Mostrar este espacio en el directorio del servidor",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Muestra la sala por su ID. Para que se encuentre por nombre también hace falta una dirección publicada; añade una abajo.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Muestra el espacio por su ID. Para que se encuentre por nombre también hace falta una dirección publicada; añade una abajo.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Una dirección publicada permite que la gente encuentre esta sala y se una a ella por su nombre en lugar de por su ID.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Una dirección publicada permite que la gente encuentre este espacio y se una a él por su nombre en lugar de por su ID.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Elige cómo te notifica esta sala.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Elige cómo te notifica este espacio.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Elige qué compartir",
    "screenSharePicker.noPreview": "Sin vista previa",
    "screenSharePicker.screens": "Pantallas",
    "screenSharePicker.windows": "Ventanas",
    "screenSharePicker.quality": "Calidad: {quality}",
    "screenSharePicker.audio": "Audio",
    "screenSharePicker.audioAuto":
        "La app de la ventana, o todo el audio para una pantalla",
    "screenSharePicker.audioSystemExceptZam": "Todo el audio excepto Zam",
    "screenSharePicker.audioSystem": "Todo el audio del sistema",
    "screenSharePicker.audioApps": "Aplicaciones",
    "screenSharePicker.audioNone": "Sin audio",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Resolución",
    "screenShareQualityChips.frameRate": "Fotogramas por segundo",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "Códec de vídeo",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "Lo codifica tu tarjeta gráfica",
    "screenShareQualityChips.codecSoftware": "Lo codifica tu procesador",
    "screenShareQualityChips.codecHint":
        "Para tu cámara y pantalla compartida. Solo aparecen los códecs que todos en la llamada pueden reproducir.",
    "screenShareQualityChips.codecBackupHint":
        "Alguien en la llamada no puede reproducir {codec}, así que recibe una copia en H.264, que usa más subida.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Alguien en esta llamada cifrada no puede reproducir {picked}, así que envías {current} hasta que se vaya.",
    "screenShareQualityChips.bitrate": "Tasa de bits",
    "screenShareQualityChips.kbps": "{n} kbps",
    "screenShareQualityChips.mbps": "{n} Mbps",
    "screenShareQualityChips.nativeCapture": "Asistente de captura de Windows",
    "screenShareQualityChips.nativeCaptureHint":
        "Captura y codifica la transmisión en un proceso aparte, para que un juego exigente no la entrecorte. Se aplica a la próxima transmisión.",
    "screenShareQualityChips.obsCapture": "Captura de juegos de OBS",
    "screenShareQualityChips.obsCaptureBusy":
        "Descargando los archivos de captura de juegos de OBS...",
    "screenShareQualityChips.obsCaptureSource":
        "Usa los archivos de captura de juegos de OBS Studio 33.0.3 (GPL-2.0-or-later), descargados de la versión en GitHub de OBS.",
    "screenShareQualityChips.obsCaptureLicense": "Licencia",
    "screenShareQualityChips.obsCaptureSourceCode": "Código fuente",
    "screenShareQualityChips.obsCaptureSourceArchive":
        "Archivo de código fuente",
    "screenShareQualityChips.borderlessCapture": "Captura de ventana sin borde",
    "screenShareQualityChips.borderlessCaptureHint":
        "Oculta el borde amarillo alrededor de las ventanas compartidas en Windows 10. Usa más CPU y añade un pequeño retraso.",
    "screenShareQualityChips.obsCaptureHelp":
        "Usa los archivos de captura de juegos de OBS Studio. El anticheat debería tratarlo como la captura de juegos de OBS, pero Zam no puede garantizar que no lo bloqueen ni lo marquen. Úsalo bajo tu propio riesgo.",
    "screenShareQualityChips.obsCaptureFailed":
        "No se pudo configurar la captura de juegos de OBS. Comprueba tu conexión e inténtalo de nuevo.",
    "screenShareQualityChips.shareSystemAudio":
        "Compartir el audio del sistema",
    "screenShareQualityChips.appliesToNextShare":
        "Se aplica la próxima vez que compartas",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Compartir el audio del sistema (se aplica la próxima vez que compartas)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality":
        "Calidad de la pantalla compartida",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Se muestra la última lectura que se cargó; puede estar desactualizada.",
    "securitySettings.securityEncryption": "Seguridad y cifrado",
    "securitySettings.setUpRecoverySoYourCross":
        "Configura la recuperación para que tu identidad de firma cruzada y tu historial de mensajes cifrados sobrevivan aunque cierres sesión en todos los dispositivos.",
    "securitySettings.verification": "Verificación",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Se desconoce el estado del cifrado en esta sesión.",
    "securitySettings.endToEndEncryption": "Cifrado de extremo a extremo",
    "securitySettings.crossSigning": "Firma cruzada",
    "securitySettings.recoverySecureBackup":
        "Recuperación (copia de seguridad segura)",
    "securitySettings.keysInSecretStorage":
        "Claves en el almacenamiento seguro",
    "securitySettings.passphraseUnlock":
        "Desbloquear con frase de recuperación",
    "securitySettings.thisSession": "Esta sesión",
    "securitySettings.backupKeyOnThisSession":
        "Clave de la copia de seguridad en esta sesión",
    "securitySettings.statusUnknown": "Desconocido",
    "securitySettings.statusReady": "Lista",
    "securitySettings.statusSetUp": "Configurada",
    "securitySettings.statusStored": "Guardadas",
    "securitySettings.statusNotStored": "Sin guardar",
    "securitySettings.statusAvailable": "Disponible",
    "securitySettings.statusKeyOnly": "Solo clave",
    "securitySettings.statusMatches": "Coincide",
    "securitySettings.statusNotLoaded": "Sin cargar",
    "securitySettings.recoveryKeyId": "ID de la clave de recuperación:",
    "securitySettings.setUpRecovery": "Configurar la recuperación",
    "securitySettings.approveOnAccountPageHint":
        "Puede que tu servidor te pida que lo apruebes en su página de cuenta.",
    "securitySettings.approveOnAccountPage": "Aprobar en tu página de cuenta",
    "securitySettings.approveOnAccountPageBody":
        "Tu servidor necesita que permitas este cambio. Abre tu página de cuenta, aprueba el restablecimiento de tu identidad criptográfica y luego vuelve y continúa.",
    "securitySettings.approveOnAccountPageRetry":
        "El servidor todavía no ha recibido la aprobación. Apruébalo en tu página de cuenta y luego continúa.",
    "securitySettings.openAccountPage": "Abrir la página de cuenta",
    "securitySettings.iVeApprovedIt": "Ya lo he aprobado",
    "securitySettings.weLlCreateA": "Crearemos una",
    "securitySettings.recoveryKey": "clave de recuperación",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- un código único que desbloquea tu historial cifrado y verifica las sesiones nuevas. Guárdalo en un lugar seguro, como un gestor de contraseñas; solo se muestra una vez y no podemos recuperarlo por ti.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Confirma la contraseña de tu cuenta para crear tus claves de cifrado.",
    "securitySettings.accountPassword": "Contraseña de la cuenta",
    "securitySettings.alsoLetMeUnlockWithA":
        "Permitirme también desbloquear con una frase de contraseña que yo elija (opcional; tu clave de recuperación sigue funcionando y se sigue mostrando).",
    "securitySettings.recoveryPassphrase": "Frase de recuperación",
    "securitySettings.atLeastCharactersWeCanT":
        "Al menos {MIN_PASSPHRASE_LENGTH} caracteres. No podemos restablecerla por ti.",
    "securitySettings.settingUp": "Configurando…",
    "securitySettings.continue": "Continuar",
    "securitySettings.saveYourRecoveryKey": "Guarda tu clave de recuperación",
    "securitySettings.thisIsShown": "Esto se muestra",
    "securitySettings.onlyOnce": "solo una vez",
    "securitySettings.storeItNowWithoutItYou":
        ". Guárdala ahora: sin ella no podrás recuperar tu historial cifrado si pierdes el acceso a tus sesiones.",
    "securitySettings.copied": "Copiada",
    "securitySettings.copyKey": "Copiar la clave",
    "securitySettings.youCanAlsoUnlockWithThe":
        "También puedes desbloquear con la frase de contraseña que elegiste. Conserva la clave de todos modos: es la única forma de entrar si olvidas la frase.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "He guardado mi clave de recuperación en un lugar seguro.",
    "securitySettings.done": "Hecho",
    "securitySettings.keysNotOnServer":
        "Tus claves de firma cruzada nunca llegaron al servidor",
    "securitySettings.keysNotOnServerHint":
        "Esta sesión las creó al configurar la recuperación, pero la subida no terminó, así que tus sesiones no pueden verificarse entre sí. Súbelas ahora para arreglarlo.",
    "securitySettings.uploadKeys": "Subir claves",
    "securitySettings.couldNotUploadKeys": "No se pudieron subir tus claves",
    "securitySettings.recoveryIsSetUp": "La recuperación está configurada",
    "securitySettings.yourCrossSigningKeysAndA":
        "Tus claves de firma cruzada y una copia de seguridad de claves están guardadas de forma segura en el servidor, protegidas por tu clave de recuperación.",
    "securitySettings.recoveryIsNotSetUp":
        "La recuperación no está configurada",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "Esta cuenta no tiene clave de recuperación ni copia de seguridad de claves hasta que completes el paso de abajo.",
    "securitySettings.turnOn": "Activar",
    "securitySettings.resetRecovery": "Restablecer recuperación",
    "securitySettings.lostYourRecoveryKey":
        "¿Perdiste tu clave de recuperación?",
    "securitySettings.resettingCreatesA": "Al restablecer se crea una",
    "securitySettings.new": "nueva",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "clave de recuperación y se sustituye tu copia de seguridad actual. Tu clave de recuperación anterior deja de funcionar y puede que haya que volver a verificar otras sesiones. Hazlo solo si has perdido tu clave actual.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Tu clave de recuperación y tu copia de seguridad anteriores se restablecieron, pero no se creó la nueva recuperación. Termina de configurarla ahora: tus mensajes no se podrán recuperar en una sesión nueva hasta que lo hagas.",
    "securitySettings.working": "Trabajando…",
    "securitySettings.finishSettingUpRecovery":
        "Terminar de configurar la recuperación",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Confirma la contraseña de tu cuenta para restablecer la recuperación.",
    "securitySettings.resetting": "Restableciendo…",
    "securitySettings.resetCreateNewKey": "Restablecer y crear una clave nueva",
    "securitySettings.messageHistoryBackup":
        "Copia de seguridad del historial de mensajes",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Verificar esta sesión y restaurar el historial",
    "securitySettings.recoveryKey2": "Clave de recuperación",
    "securitySettings.passphrase": "Frase de contraseña",
    "securitySettings.enterYour": "Introduce tu",
    "securitySettings.recoveryPassphrase2": "frase de recuperación",
    "securitySettings.toVerifyThisSessionAndRestore":
        "para verificar esta sesión y restaurar tu historial de mensajes cifrados.",
    "securitySettings.offlineMessages": "Mensajes sin conexión",
    "securitySettings.offlineMessagesOn": "Activado",
    "securitySettings.offlineMessagesOff": "Desactivado",
    "securitySettings.offlineMessagesHelp":
        "Mantiene una sesión suplente en tu servidor para que un nuevo inicio de sesión pueda leer los mensajes enviados mientras todas tus sesiones estaban desconectadas.",
    "securitySettings.turnOnOfflineMessages": "Activar mensajes sin conexión",
    "securitySettings.enterYourToTurnOnOffline": "Introduce tu",
    "securitySettings.toTurnOnOfflineMessages":
        "para activar los mensajes sin conexión.",
    "securitySettings.offlineMessagesTurnedOn":
        "Los mensajes sin conexión están activados.",
    "securitySettings.offlineMessagesFailed":
        "No se pudieron activar los mensajes sin conexión. Inténtalo más tarde.",
    "securitySettings.thisSessionIsNowVerified":
        "Esta sesión ya está verificada",
    "securitySettings.encryptedHistoryRestored": "Historial cifrado restaurado",
    "securitySettings.couldNotSetUpRecovery":
        "No se pudo configurar la recuperación",
    "securitySettings.couldNotResetRecovery":
        "No se pudo restablecer la recuperación",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "No se pudo terminar de configurar la recuperación",
    "securitySettings.couldNotVerifyThisSession":
        "No se pudo verificar esta sesión",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Analizando el servidor…",
    "serverSettings.what": "Lo que",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "anuncia. Los elementos marcados como “Desconocido” no los anuncia el servidor y solo se detectan al usarlos.",
    "serverSettings.accountMessaging": "Cuenta y mensajería",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Llamadas de voz / vídeo (MatrixRTC)",
    "serverSettings.server": "Servidor",
    "serverSettings.latestSpecVersion":
        "Versión más reciente de la especificación",
    "serverSettings.defaultRoomVersion": "Versión de sala predeterminada",
    "serverSettings.advertisedFeatures": "Funciones anunciadas ({length})",
    "serverSettings.supported": "Compatible",
    "serverSettings.notSupported": "No compatible",
    "serverSettings.unknown": "Desconocido",
    "serverSettings.changePassword": "Cambiar la contraseña",
    "serverSettings.changeDisplayName": "Cambiar el nombre visible",
    "serverSettings.changeAvatar": "Cambiar el avatar",
    "serverSettings.manageEmailsPhoneNumbers":
        "Gestionar correos / números de teléfono",
    "serverSettings.threads": "Hilos",
    "serverSettings.privateReadReceipts": "Confirmaciones de lectura privadas",
    "serverSettings.sfuDiscoveryRtcFoci": "Descubrimiento de SFU (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Eventos diferidos (limpieza de llamadas)",
    "serverSettings.failedToReadServerCapabilities":
        "No se pudieron leer las capacidades del servidor",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Nombre de la sesión",
    "sessionSettings.current": "Actual",
    "sessionSettings.rename": "Cambiar el nombre",
    "sessionSettings.signOut": "¿Cerrar sesión?",
    "sessionSettings.signOut2": "Cerrar sesión",
    "sessionSettings.manageAtProvider": "Gestionar",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Confirma la contraseña de tu cuenta para cerrar esta sesión.",
    "sessionSettings.accountPassword": "Contraseña de la cuenta",
    "sessionSettings.signingOut": "Cerrando sesión…",
    "sessionSettings.encryption": "Cifrado",
    "sessionSettings.lastSeen": "Última actividad: {time}",
    "sessionSettings.active": "Activo",
    "sessionSettings.unavailable": "No disponible",
    "sessionSettings.thisDeviceSKey": "Clave de este dispositivo",
    "sessionSettings.loadingDeviceKey": "Cargando la clave del dispositivo…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "El cifrado de extremo a extremo no pudo iniciarse en esta sesión. Las salas cifradas mostrarán marcadores de posición.",
    "sessionSettings.encryptNewDirectMessages":
        "Cifrar los nuevos mensajes directos",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Desactívalo si la app de la otra persona no puede descifrar",
    "identityChange.own":
        "Tus claves de firma cruzada han cambiado. Vuelve a verificar esta sesión, o restablece y vuelve a firmar tus dispositivos, antes de confiar en los mensajes cifrados.",
    "identityChange.other":
        "La identidad de firma cruzada de {user} ha cambiado. Los mensajes cifrados para esa persona se retienen hasta que aceptes la nueva identidad.",
    "identityChange.accept": "Aceptar la nueva identidad",
    "identityChange.withdraw": "Retirar la verificación",
    "identityChange.dismiss": "Descartar el aviso de identidad",
    "sessionSettings.excludeInsecureDevices":
        "Excluir los dispositivos sin firma cruzada",
    "sessionSettings.excludeInsecureDevicesHelp":
        "No podrás leer sus mensajes, ni ellos los tuyos",
    "sessionSettings.onlySendToVerifiedDevices":
        "Enviar solo a dispositivos verificados",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Los dispositivos sin verificar, también tuyos, no los reciben",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Dispositivos con la sesión iniciada en esta cuenta.",
    "sessionSettings.refreshing": "Actualizando…",
    "sessionSettings.refresh": "Actualizar",
    "qrLogin.failed": "Falló el inicio de sesión con QR. Inténtalo de nuevo.",
    "qrLogin.cancelled": "Se canceló el inicio de sesión con QR.",
    "qrLogin.cancelledOther":
        "El otro dispositivo canceló el inicio de sesión.",
    "qrLogin.insecure":
        "No se pudo confiar en la conexión con el otro dispositivo, así que se detuvo el inicio de sesión.",
    "qrLogin.wrongServer":
        "El otro dispositivo tiene la sesión iniciada en {server}, que no es el servidor que elegiste aquí.",
    "qrLogin.codeMismatch":
        "El número no coincidía, así que se detuvo el inicio de sesión. Continúa solo si el número que muestra el otro dispositivo es el que escribiste.",
    "qrLogin.untrustedApproval":
        "El nuevo dispositivo te pidió aprobar en una dirección que no pertenece al proveedor de inicio de sesión de tu cuenta, así que se rechazó.",
    "qrLogin.enterNumber":
        "Introduce el número que aparece en tu otro dispositivo. Así se comprueba que solo están conectados esos dos dispositivos.",
    "qrLogin.numberLabel": "Número",
    "qrLogin.confirm": "Continuar",
    "qrLogin.waitingApproval":
        "Aprueba el inicio de sesión en tu otro dispositivo para terminar.",
    "qrLogin.approvalCode":
        "Si tu otro dispositivo pide un código, introduce este:",
    "qrLogin.waitingSecrets":
        "Aprobado. Vuelve al otro dispositivo para que pueda compartir tus claves de cifrado.",
    "qrLogin.notVerified":
        "Has iniciado sesión, pero esta sesión no pudo recibir tus claves de cifrado. Verifícala desde Ajustes para leer mensajes cifrados anteriores.",
    "qrLogin.linkConnecting": "Conectando con el nuevo dispositivo...",
    "qrLogin.linkShowNumber": "Escribe este número en el nuevo dispositivo",
    "qrLogin.linkDoneVerified":
        "El nuevo dispositivo ha iniciado sesión y está verificado.",
    "qrLogin.denied": "Se rechazó el inicio de sesión en el otro dispositivo.",
    "qrLogin.expired": "El código QR ha caducado. Inténtalo de nuevo.",
    "qrLogin.notALoginCode":
        "Eso no es un código de inicio de sesión de un nuevo dispositivo de esta cuenta. Abre “Iniciar sesión con código QR” en el dispositivo en el que quieres iniciar sesión.",
    "qrLogin.notSupportedHere":
        "El proveedor de inicio de sesión de esta cuenta no admite iniciar sesión con código QR.",
    "qrLogin.signInButton": "Iniciar sesión con código QR",
    "qrLogin.signInTitle": "Iniciar sesión con código QR",
    "qrLogin.signInSteps":
        "En un dispositivo que ya tenga la sesión iniciada en Zam, abre Ajustes, luego Cuenta, luego “Escanear código QR para iniciar sesión en un nuevo dispositivo”, y escanea este código.",
    "qrLogin.codeAlt":
        "Código QR para escanear desde un dispositivo con la sesión iniciada",
    "qrLogin.preparing": "Preparando el código...",
    "qrLogin.matchCode":
        "La página de aprobación mostrará este código. Aprueba solo si coincide.",
    "qrLogin.signingIn": "Iniciando sesión...",
    "qrLogin.cancel": "Cancelar",
    "qrLogin.linkButton":
        "Escanear código QR para iniciar sesión en un nuevo dispositivo",
    "qrLogin.linkTitle": "Vincular un nuevo dispositivo",
    "qrLogin.linkIntro":
        "En el nuevo dispositivo elige “Iniciar sesión con código QR” y escanea el código que muestra. Apruebas el inicio de sesión en la página de inicio de sesión de tu cuenta, y luego los dos dispositivos se verifican entre sí.",
    "qrLogin.linkWarning":
        "Continúa solo si el dispositivo está ahora mismo en tus manos.",
    "qrLogin.linkApprove":
        "Aprueba el inicio de sesión en {host}. Comprueba que el código allí coincide con el del nuevo dispositivo, y aprueba solo si el dispositivo es tuyo.",
    "qrLogin.linkApproveButton": "Aprobar en {host}",
    "qrLogin.linkWaiting":
        "Esperando a que el nuevo dispositivo inicie sesión...",
    "qrLogin.linkDone":
        "El nuevo dispositivo ha iniciado sesión. Termina de verificarlo en la ventana que acaba de abrirse en ambos dispositivos.",
    "qrLogin.linkDoneUnverified":
        "El nuevo dispositivo ha iniciado sesión. No se pudo iniciar la verificación automáticamente; verifícalo desde Ajustes, luego Sesiones.",
    "qrLogin.notADeviceCode":
        "Ese código no es válido. Escribe el código que aparece en el nuevo dispositivo.",
    "qrLogin.loginSectionTitle": "Inicio de sesión",
    "qrLogin.loginSectionIntro":
        "Inicia sesión en otro dispositivo desde este, sin escribir tu nombre de usuario ni tu contraseña.",
    "qrLogin.codeButton": "Introducir un código del nuevo dispositivo",
    "qrLogin.codeTitle": "Iniciar sesión con un código",
    "qrLogin.codeIntro":
        "En el nuevo dispositivo elige “Iniciar sesión con código QR”. Muestra un código corto debajo del código QR; escríbelo aquí.",
    "qrLogin.codeLabel": "Código que aparece en el nuevo dispositivo",
    "qrLogin.codeContinue": "Continuar",
    "qrLogin.orEnterCode":
        "¿No tienes cámara? En un dispositivo con la sesión iniciada abre Ajustes, luego Cuenta, luego Inicio de sesión, elige “Introducir un código del nuevo dispositivo” y escribe el código abajo.",
    "qrLogin.notAShownCode":
        "Eso no es un código de un dispositivo con la sesión iniciada. En ese dispositivo abre Ajustes, luego Cuenta, luego Inicio de sesión, y elige “Mostrar un código QR para que lo escanee el nuevo dispositivo”.",
    "qrLogin.showButton":
        "Mostrar un código QR para que lo escanee el nuevo dispositivo",
    "qrLogin.showTitle": "Mostrar un código para el nuevo dispositivo",
    "qrLogin.showIntro":
        "En el nuevo dispositivo elige “Iniciar sesión con código QR”, luego “Escanear un código de un dispositivo con la sesión iniciada”, y escanea este código.",
    "qrLogin.showCodeAlt": "Código QR para escanear desde el nuevo dispositivo",
    "qrLogin.showEnterNumber":
        "Escribe el número que muestra el nuevo dispositivo",
    "qrLogin.showRetry": "Mostrar un código nuevo",
    "qrLogin.scanInstead":
        "Escanear en su lugar un código de un dispositivo con la sesión iniciada",
    "qrLogin.scanTitle":
        "Escanear un código de un dispositivo con la sesión iniciada",
    "qrLogin.scanIntro":
        "En un dispositivo con la sesión iniciada abre Ajustes, luego Cuenta, luego Inicio de sesión, elige “Mostrar un código QR para que lo escanee el nuevo dispositivo” y escanéalo aquí.",
    "qrLogin.scanShowNumber":
        "Escribe este número en el dispositivo con la sesión iniciada y luego aprueba allí el inicio de sesión.",
    "qrLogin.showInstead": "Mostrar mi propio código en su lugar",
    "qrLogin.chooseIntro":
        "Se iniciaron varias sesiones nuevas en el mismo momento. Elige la que estás configurando.",
    "qrLogin.linkClose": "Cerrar",
    "qrLogin.tokenNoRoom":
        "Únete primero a al menos una sala. El relé de inicio de sesión necesita una.",
    "qrLogin.tokenNoRelay":
        "Tu servidor no tiene un servidor de llamadas para retransmitir el inicio de sesión.",
    "qrLogin.tokenNotOffered":
        "Tu servidor no emite un código de inicio de sesión para esta cuenta.",
    "qrLogin.tokenPasswordWrong":
        "Esa contraseña no funcionó. Inténtalo de nuevo.",
    "qrLogin.tokenScanShowNumber":
        "Escribe este número en el dispositivo con sesión iniciada. Después te pedirá tu contraseña.",
    "qrLogin.tokenSectionIntro":
        "Muestra aquí un código para que un nuevo dispositivo lo escanee. Luego escribe el número que muestra ese dispositivo e introduce tu contraseña.",
    "qrLogin.copyCode": "Copiar código",
    "qrLogin.copied": "Copiado",
    "qrLogin.passwordIntro":
        "Introduce tu contraseña para que el nuevo dispositivo pueda iniciar sesión.",
    "qrLogin.passwordLabel": "Contraseña",
    "qrLogin.pasteToggle": "¿No puedes escanear? Pega el código",
    "qrLogin.pasteLabel": "Código de tu otro dispositivo",
    "qrLogin.showTextHint":
        "O copia este código y pégalo en el nuevo dispositivo.",
    "sessionSettings.loadingSessions": "Cargando las sesiones…",
    "sessionSettings.otherSessions": "Otras sesiones {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "No hay otras sesiones: solo tienes la sesión iniciada aquí.",
    "sessionSettings.failedToLoadSessions":
        "No se pudieron cargar las sesiones",
    "sessionSettings.failedToRenameSession":
        "No se pudo cambiar el nombre de la sesión",
    "sessionSettings.failedToSignOutSession": "No se pudo cerrar la sesión",
    "sessionSettings.couldNotStartVerification":
        "No se pudo iniciar la verificación",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Compartir ubicación",
    "shareLocationDialog.sendOnce": "Enviar una vez",
    "shareLocationDialog.shareLive": "Compartir en tiempo real",
    "shareLocationDialog.locating": "Localizando…",
    "shareLocationDialog.useMyCurrentLocation": "Usar mi ubicación actual",
    "shareLocationDialog.descriptionOptional": "Descripción (opcional)",
    "shareLocationDialog.eGHomeTheCafOn":
        "p. ej. Casa, la cafetería de la esquina…",
    "shareLocationDialog.duration": "Duración",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Tu ubicación en tiempo real se comparte con esta sala hasta que la detengas o se acabe el tiempo.",
    "shareLocationDialog.sharing": "Compartiendo…",
    "shareLocationDialog.share": "Compartir",
    "shareLocationDialog.failedToStartLiveLocation":
        "No se pudo iniciar la ubicación en tiempo real",
    "shareLocationDialog.failedToShareLocation":
        "No se pudo compartir la ubicación",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "No se añadieron {droppedFiles} archivo(s). Se pueden compartir como máximo {SHARE_MAX_FILES} archivos, de {value} MB cada uno y {value2} MB en total.",
    "shareTargetSheet.addAMessage": "Añade un mensaje…",
    "shareTargetSheet.searchRooms": "Buscar salas",
    "shareTargetSheet.noJoinedRoomsFound":
        "No se encontraron salas a las que te hayas unido",
    "shareTargetSheet.send": "Enviar",
    "shareTargetSheet.shareToARoom": "Compartir en una sala",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Inicio",
    "homeLanding.swipeHint":
        "Desliza a la derecha o toca el menú para ver tus salas.",
    "homeLanding.links": "Enlaces",
    "homeLanding.homeserver.heading": "Tu servidor",
    "homeLanding.homeserver.url": "Dirección",
    "homeLanding.homeserver.software": "Software del servidor",
    "homeLanding.homeserver.liveKitCalling": "Llamadas con LiveKit",
    "homeLanding.homeserver.delayedEvents":
        "Salida fiable de llamadas (eventos diferidos)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Multimedia autenticada",
    "homeLanding.homeserver.signIn": "Inicio de sesión",
    "homeLanding.homeserver.signInOAuth":
        "OAuth (autenticación de nueva generación)",
    "homeLanding.homeserver.signInPassword": "Contraseña",
    "homeLanding.homeserver.moreDetails": "Más detalles",
    "spaceLandingPanel.subspaces": "Subespacios",
    "spaceLandingPanel.yourRooms": "Tus salas",
    "spaceLandingPanel.loadingRooms": "Cargando salas…",
    "spaceLandingPanel.browseRooms": "Explorar salas",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Todavía no te has unido a ninguna sala de {spaceName}. Elige una para empezar.",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "Todavía no hay salas en {spaceName}.",
    "spaceLandingPanel.thisSpace": "este espacio",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "No se pudo unir a {value}. Prueba desde Explorar salas en la lista de salas.",
    "spaceLandingPanel.thatRoom": "esa sala",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Mensajes directos",
    "spaceSidebar.outsideSpaces": "Salas fuera de espacios",
    "spaceSidebar.home": "Inicio",
    "spaceSidebar.addASpace": "Añadir un espacio",
    "spaceSidebar.exploreRooms": "Explorar salas",
    "spaceSidebar.folderColor": "Color de la carpeta",
    "spaceSidebar.addExistingRoomToSpace":
        "Añadir una sala existente al espacio",
    "spaceSidebar.noRoomsAvailableToAdd":
        "No hay salas disponibles para añadir.",
    "spaceSidebar.spaceSettings": "Ajustes del espacio",
    "spaceSidebar.copySpaceLink": "Copiar el enlace del espacio",
    "spaceSidebar.markAsRead": "Marcar como leído",
    "spaceSidebar.createRoom": "Crear sala",
    "spaceSidebar.addExistingRoom": "Añadir una sala existente",
    "spaceSidebar.removeFromFolder": "Quitar de la carpeta",
    "spaceSidebar.newFolder": "Nueva carpeta",
    "spaceSidebar.clickAgainToLeave": "Haz clic otra vez para salir",
    "spaceSidebar.leaveSpace": "Salir del espacio",
    "spaceSidebar.setColor": "Establecer color",
    "spaceSidebar.dissolveFolder": "Deshacer la carpeta",
    "spaceSidebar.folder": "Carpeta",
    "pinnedRooms.pinToSidebar": "Anclar a la barra lateral",
    "pinnedRooms.unpinFromSidebar": "Desanclar de la barra lateral",
    "pinnedRooms.saveFailed":
        "No se pudieron actualizar las salas ancladas. Inténtalo de nuevo.",
    "spaceSidebar.liveBadge": "EN VIVO",
    "spaceSidebar.inVoiceCount": "{count} en voz",
    "spaceSidebar.moreParticipants": "+{count} más",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Restaurando la sesión…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Buscar stickers…",
    "stickerPicker.searchStickers2": "Buscar stickers",
    "stickerPicker.noStickerPacksAvailable":
        "No hay paquetes de stickers disponibles",
    "stickerPicker.myStickers": "Mis stickers",
    "stickerPicker.myStickers2": "Mis stickers",
    "stickerPicker.openEmoteSettings": "Añadir o crear paquetes de stickers",
    "telegramImport.title": "Importar paquete de stickers de Telegram",
    "telegramImport.linkLabel": "Enlace o nombre del paquete de stickers",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Token del bot",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Opcional. Solo hace falta si el servicio de stickers integrado no está disponible. Puedes obtener un token gratis de @BotFather. Solo se guarda mientras esta página está abierta.",
    "telegramImport.useOwnToken": "Usar mi propio token de bot",
    "telegramImport.proxyUnavailable":
        "El servicio de stickers integrado no está disponible en este momento. Puedes importar con tu propio token de bot.",
    "telegramImport.import": "Importar",
    "telegramImport.importing": "Importando…",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Eso no es un enlace de stickers de Telegram ni el nombre de un paquete.",
    "telegramImport.tokenRequired": "Introduce un token de bot para importar.",
    "telegramImport.empty": "Este paquete de stickers no tiene stickers.",
    "telegramImport.cancelled":
        "Importación cancelada. Se importaron {imported} de {total} stickers.",
    "telegramImport.doneWithFailures":
        "Se importaron {imported} de {total} stickers de {title}. {failed} no se pudieron importar.",
    "telegramImport.done":
        "Se importaron {imported} de {total} stickers de {title}.",
    "telegramImport.failed": "Telegram devolvió un error: {message}",
    "telegramImport.failedGeneric":
        "No se pudo importar el paquete de stickers.",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "themeColorEditor.themeColors": "Colores del tema",
    "themeColorEditor.presetName": "Nombre del preajuste",
    "themeColorEditor.savePreset": "Guardar preajuste",
    "themeColorEditor.import": "Importar",
    "themeColorEditor.pasteThemeCode": "Pega el código del tema",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Copiar el preajuste actual al portapapeles",
    "themeColorEditor.copied": "¡Copiado!",
    "themeColorEditor.presets": "Preajustes",
    "themeColorEditor.delete": "¿Eliminar?",
    "themeColorEditor.confirmDelete": "Confirmar eliminar {name}",
    "themeColorEditor.rename": "Cambiar el nombre",
    "themeColorEditor.delete2": "Eliminar {name}",
    "themeColorEditor.readOnlyPreset": "Preajuste de solo lectura",
    "themeColorEditor.duplicateToCustomize": "Duplicar para personalizar",
    "themeColorEditor.colors": "Colores",
    "themeColorEditor.backgrounds": "Fondos",
    "themeColorEditor.resetToDefault": "Restablecer el predeterminado",
    "themeColorEditor.text": "Texto",
    "themeColorEditor.accentsSemantics": "Acentos y semántica",
    "themeColorEditor.presence": "Presencia",
    "themeColorEditor.details": "Detalles",
    "themeColorEditor.contrastWarnings": "Avisos de contraste",
    "themeColorEditor.messageDisplay": "Visualización de mensajes",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Guardado solo en este dispositivo. No se sincroniza con tu cuenta.",
    "themeColorEditor.interfaceScale": "Escala de la interfaz: {percent}%",
    "themeColorEditor.messageTextScale":
        "Tamaño del texto de los mensajes: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "Escala solo los mensajes del chat y el campo de redacción.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Escala todo el texto y los espacios de la aplicación.",
    "themeColorEditor.font": "Fuente",
    "themeColorEditor.custom": "Personalizada - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Sustituir la fuente personalizada…",
    "themeColorEditor.uploadCustomFont": "Subir una fuente personalizada…",
    "themeColorEditor.themeFont": "Fuente del tema",
    "themeColorEditor.themeCss": "CSS del tema",
    "themeColorEditor.themeCssHint":
        "Viaja con los enlaces de temas compartidos y los temas sincronizados. Se eliminan los enlaces, las importaciones y las fuentes o imágenes externas.",
    "themeColorEditor.themeCssRemoved":
        "Se descartarán algunas reglas: cargan recursos externos o el CSS está incompleto.",
    "themeCss.migrated":
        "Tu CSS personalizado se ha movido al tema “{name}” (Ajustes > Apariencia > editor de temas).",
    "themeCss.migratedPartly":
        "Tu CSS personalizado se ha movido al tema “{name}” (Ajustes > Apariencia > editor de temas). Se han eliminado las reglas que cargan recursos externos.",
    "themeCss.migrateDropped":
        "Tu CSS personalizado anterior no se pudo mover a un tema porque solo carga recursos externos o no se pudo leer. Sigue guardado en este dispositivo.",
    "themeCss.migrateTooLarge":
        "Tu CSS personalizado anterior es demasiado grande para moverlo a un tema, así que se quedó en este dispositivo.",
    "themeCss.migratedName": "Mi tema",
    "themeColorEditor.themeCssRecovery":
        "Si una regla deja Zam inutilizable, ábrelo añadiendo ?nocustomcss a la dirección para desactivar el CSS del tema y volver a entrar.",
    "themeColorEditor.themeFontHint":
        "Viaja con el código del tema. Se guarda en tu propio servidor al guardar el tema.",
    "themeColorEditor.chooseFont": "Elegir fuente",
    "themeColorEditor.saveFont": "Guardar fuente",
    "themeColorEditor.removeFont": "Quitar fuente",
    "themeColorEditor.fontReadyToSave":
        "{name} está lista. Se sube al guardar.",
    "themeColorEditor.fontInUse": "Fuente actual: {name}",
    "themeColorEditor.fontTooLarge":
        "Los archivos de fuente deben pesar 2 MB como máximo.",
    "themeColorEditor.fontUnavailable":
        "No se pudo cargar esta fuente en este dispositivo: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "El navegador nunca terminó de cargar esta fuente. El Modo Bloqueo en iPhone y iPad bloquea las fuentes personalizadas.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Esta fuente nunca terminó de cargarse. El modo de aislamiento del iPhone y el iPad bloquea las fuentes personalizadas.",
    "themeColorEditor.fontNotAFont": "Ese archivo no es una fuente utilizable.",
    "themeColorEditor.fontUnsupportedType":
        "Elige una fuente .woff2, .woff, .ttf u .otf.",
    "themeColorEditor.fontUploadFailed":
        "No se pudo subir la fuente. Inténtalo de nuevo.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf u .otf de hasta 10 MB. Se guarda solo en este dispositivo.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "El veloz murciélago hindú comía feliz cardillo y kiwi.",
    "themeColorEditor.cannotSavePreset": "No se puede guardar el preajuste",
    "themeColorEditor.notAValidThemeCode": "No es un código de tema válido",
    "themeColorEditor.imported": "Importado",
    "themeColorEditor.fromRepo": "Desde {repo} (v{version})",
    "themeCode.applyTheme": "Aplicar tema",
    "themeCode.applied": "Tema {name} aplicado",
    "themeCode.undo": "Deshacer",
    "themeCode.placeholder": "[Tema de Zam: {name}]",
    "themeCode.placeholderUnnamed": "[Tema de Zam]",
    "themeRepo.apply": "Aplicar",
    "themeRepo.fetchFailed": "No se pudo descargar el tema (HTTP {status}).",
    "themeRepo.invalidTheme": "Ese archivo de tema no es válido.",
    "themeRepo.notInstalled": "Ese tema ya no está instalado.",
    "themeRepo.updateHint":
        "Reemplaza este tema por la v{version} del repositorio. Los cambios locales se pierden.",
    "themeRepo.updated": "{name} actualizado a v{version}.",
    "themeColorEditor.cannotImportPreset": "No se puede importar el preajuste",
    "themeColorEditor.copy": "{activePresetName} (copia)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Hilo",
    "threadPanel.collapseThread": "Contraer el hilo",
    "threadPanel.expandThread": "Expandir el hilo",
    "threadPanel.closeThread": "Cerrar el hilo",
    "threadPanel.noRepliesYetStartTheThread":
        "Todavía no hay respuestas. Empieza el hilo abajo.",
    "threadPanel.loadOlderReplies": "Cargar respuestas anteriores",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Canal de voz",
    "bridgedChannels.stage": "Canal de escenario",
    "bridgedChannels.announcement": "Canal de anuncios",
    "bridgedChannels.forum": "Foro",
    "bridgedChannels.media": "Canal multimedia",
    "bridgedChannels.privateThread": "Hilo privado",
    "bridgedThreads.joinFailed": "No se pudo unir al hilo.",
    "bridgedThreads.joinThread": "Unirse al hilo",
    "bridgedThreads.threadRooms": "Salas de hilos",
    "bridgedThreads.thread": "Hilo",
    "bridgedThreads.goToParent": "Ir a {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# miembro} other {# miembros}}",
    "threadsListPanel.threads": "Hilos",
    "threadsListPanel.closeThreadsPanel": "Cerrar el panel de hilos",
    "threadsListPanel.noThreadsInThisRoomYet":
        "Todavía no hay hilos en esta sala.",
    "threadsListPanel.youParticipated": "Has participado",
    "threadsListPanel.unreadMentions": "Menciones sin leer",
    "threadsListPanel.unreadReplies": "Respuestas sin leer",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "No se pudieron cargar los hilos de esta sala.",
    "threadsListPanel.unknownSender": "Desconocido",
    "threadsListPanel.allThreads": "Todos los hilos",
    "threadsListPanel.myThreads": "Mis hilos",
    "threadsListPanel.filterThreads": "Filtrar hilos",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "No has iniciado ni respondido a ningún hilo aquí.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "Tu dispositivo se quedó sin almacenamiento. Zam no puede guardar mensajes ni claves de cifrado hasta que liberes espacio.",
    "storageBanner.lowStorage":
        "A tu dispositivo casi no le queda almacenamiento (quedan {free}). Libera espacio pronto o Zam no podrá guardar mensajes ni claves de cifrado.",
    "storageBanner.checkAgain": "Comprobar de nuevo",
    "storageBanner.dismissLowStorageWarning": "Cerrar aviso de almacenamiento",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Añade Zam a la pantalla de inicio (Compartir, luego Añadir a pantalla de inicio). Safari borra los datos de los sitios no instalados tras una semana, incluidos tu sesión y tus claves de cifrado.",
    "installBanner.dismiss": "Cerrar aviso de instalación",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Tu servidor ha alcanzado su límite de usuarios activos mensuales, así que tu cuenta no puede enviar mensajes ni sincronizar ahora mismo.",
    "usageLimits.bannerDisabled":
        "El administrador de tu servidor lo ha desactivado, así que tu cuenta no puede enviar mensajes ni sincronizar ahora mismo.",
    "usageLimits.bannerResource":
        "Tu cuenta ha alcanzado un límite de uso en tu servidor, así que algunas acciones están bloqueadas ahora mismo.",
    "usageLimits.bannerMediaQuota":
        "Has agotado tu cuota de subida de archivos en tu servidor. Las subidas volverán a funcionar cuando se restablezca.",
    "usageLimits.canUpgrade": "Mejorar tu plan aumenta este límite.",
    "usageLimits.learnMore": "Más información",
    "usageLimits.contactAdmin": "Contactar con el administrador",
    "usageLimits.dismiss": "Cerrar aviso de límite de uso",
    "usageLimits.toastResource":
        "Tu servidor está bloqueando esta cuenta porque se alcanzó un límite de uso.",
    "usageLimits.toastMediaQuota":
        "La subida falló: has alcanzado tu límite de subida de archivos.",
    "usageLimits.toastRateLimited":
        "El servidor está limitando las transferencias de archivos. Inténtalo de nuevo en un momento.",
    "usageLimits.toastRateLimitedFor":
        "El servidor está limitando las transferencias de archivos. Inténtalo de nuevo en {seconds} s.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification":
        "Descartar el aviso de actualización",
    "updateBanner.installFailed": "Error en la instalación",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Quitar a {userId}",
    "userPicker.searching": "Buscando…",
    "userPicker.noMatchingUsers": "No hay usuarios que coincidan",
    "userPicker.available":
        "{optionCount, plural, one {# resultado disponible} other {# resultados disponibles}}",
    "userPicker.invite": "Invitar a {candidateShown}",
    "userPicker.alreadyAdded": "Ya añadido",
    "userPicker.alreadyInThisRoom": "Ya está en esta sala",
    "userPicker.sendAnInviteToThisExact":
        "Enviar una invitación a este ID de usuario exacto",
    "userPicker.noMatchesTypeAFullUser":
        "No hay coincidencias. Escribe un ID de usuario completo como",
    "userPicker.userServer": "@usuario:servidor",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "para invitar a alguien que no aparece en el directorio.",
    "userPicker.searchForPeople": "Buscar personas…",
    "userPicker.userSearchFailedYouCanStill":
        "Error en la búsqueda de usuarios; aun así puedes escribir un ID de usuario completo.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Copiar el ID de usuario",
    "userProfileCard.copied": "Copiado",
    "userProfileCard.localTime": "{localTime} hora local ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "No es miembro de esta sala",
    "userProfileCard.powerLevel": "Nivel de poder: {level}",
    "userProfileCard.powerLevelCreator": "Nivel de poder: Creador",
    "userProfileCard.mutualRooms": "Salas en común: {total}",
    "userProfileCard.more": "+{moreCount} más",
    "userProfileCard.mentionGroups": "Grupos de menciones",
    "userProfileCard.sessions": "Sesiones",
    "userProfileCard.sessionsCount": "Sesiones: {total}",
    "userProfileCard.refreshSessions":
        "Pedir al servidor sus sesiones actuales",
    "userProfileCard.noKnownSessions":
        "Esta sesión no conoce ninguna de sus sesiones, así que no pueden leer tus mensajes cifrados.",
    "userProfileCard.couldNotLoadSessions":
        "No se pudieron cargar sus sesiones",
    "userProfileCard.keysChanged": "Claves cambiadas",
    "userProfileCard.keysChangedHint":
        "Una sesión marcada como Claves cambiadas tiene claves nuevas que esta sesión no pudo adoptar. Puede que tenga que cerrar sesión y volver a iniciarla.",
    "userProfileCard.opening": "Abriendo…",
    "userProfileCard.message": "Mensaje",
    "userProfileCard.verifyUser": "Verificar usuario",
    "userProfileCard.kicking": "Expulsando…",
    "userProfileCard.confirmKick": "¿Confirmar la expulsión?",
    "userProfileCard.kick": "Expulsar",
    "userProfileCard.banning": "Vetando…",
    "userProfileCard.confirmBan": "¿Confirmar el veto?",
    "userProfileCard.ban": "Vetar",
    "userProfileCard.couldNotStartVerification":
        "No se pudo iniciar la verificación",
    "userProfileCard.couldNotCopyToClipboard":
        "No se pudo copiar al portapapeles",
    "userProfileCard.couldNotOpenDm": "No se pudo abrir el MD",
    "userProfileCard.couldNotKick": "No se pudo expulsar",
    "userProfileCard.couldNotBan": "No se pudo vetar",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted":
        "Esta sesión ahora es de confianza.",
    "verificationModal.theirIdentityIsNowVerified":
        "Su identidad ya está verificada.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "No se estableció ninguna confianza. Puedes volver a empezar cuando quieras.",
    "verificationModal.didYourOtherSessionJustScan":
        "¿Tu otra sesión acaba de escanear este código?",
    "verificationModal.didJustScanThisCode":
        "¿{otherUserId} acaba de escanear este código?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Confirma solo si lo acabas de escanear tú mismo.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Confirma solo si acabas de ver cómo lo escaneaba.",
    "verificationModal.no": "No",
    "verificationModal.yesIScannedIt": "Sí, lo he escaneado",
    "verificationModal.deviceWithThisUser": "el dispositivo de este usuario",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Confirma que aparecen los mismos emojis, en el mismo orden, en {value}.",
    "verificationModal.theyDonTMatch": "No coinciden",
    "verificationModal.confirming": "Confirmando…",
    "verificationModal.theyMatch": "Coinciden",
    "verificationModal.verificationCodeForYourOtherSession":
        "Código de verificación para tu otra sesión",
    "verificationModal.verificationCodeFor":
        "Código de verificación para {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Escanéalo con tu otra sesión.",
    "verificationModal.askThemToScanThisCode":
        "Pídele que escanee este código.",
    "verificationModal.noCodeToShowRightNow":
        "No hay ningún código que mostrar ahora mismo.",
    "verificationModal.couldNotLoadTheScanner": "No se pudo cargar el escáner.",
    "verificationModal.scanAgain": "Volver a escanear",
    "verificationModal.compareAShortListOfEmoji":
        "Compara una lista corta de emojis para verificar, o usa un código QR.",
    "verificationModal.compareEmoji": "Comparar emojis",
    "verificationModal.showACodeForTheOther":
        "Mostrar un código para que lo escanee la otra parte",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Escanear su código con la cámara",
    "verificationModal.chooseADifferentMethod": "Elegir otro método",
    "verificationModal.waitingForTheOtherSideTo":
        "Esperando a que la otra parte confirme…",
    "verificationModal.verifyYourOtherSession": "Verifica tu otra sesión",
    "verificationModal.verify": "Verificar a {value}",
    "verificationModal.couldNotConfirmTheMatch":
        "No se pudo confirmar la coincidencia",
    "verificationModal.couldNotReportTheMismatch":
        "No se pudo informar de que no coinciden",
    "verificationModal.session": "tu otra sesión",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "{count} viendo",
    "videoTile.watchers": "Viendo",
    "videoTile.noWatchers": "Nadie está viendo",
    "videoTile.maybeWatching": "{name} (puede que esté viendo)",
    "videoTile.muteShareAudio": "Silenciar audio de la pantalla compartida",
    "videoTile.unmuteShareAudio": "Reactivar audio de la pantalla compartida",
    "videoTile.shareVocalCut":
        "Mantener las voces claras sobre el audio compartido",
    "videoTile.fullscreen": "Pantalla completa",
    "videoTile.exitFullscreen": "Salir de pantalla completa",
    "videoTile.pictureInPicture": "Imagen en imagen",
    "videoTile.exitPictureInPicture": "Salir de imagen en imagen",
    "videoTile.watchStream": "Ver transmisión",
    "videoTile.stopWatching": "Dejar de ver",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Dispositivo",
    "voiceAudioSettings.inputDevice": "Dispositivo de entrada",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "No se encuentra el micrófono guardado; se usa el predeterminado hasta que vuelva.",
    "voiceAudioSettings.microphoneLevel": "Nivel del micrófono",
    "voiceAudioSettings.stopTest": "Detener la prueba",
    "voiceAudioSettings.testMic": "Probar el micrófono",
    "voiceAudioSettings.outputDevice": "Dispositivo de salida",
    "voiceAudioSettings.chooseOutputDevice": "Elegir el dispositivo de salida…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "En esta plataforma, el sistema operativo decide por dónde sale el audio.",
    "voiceAudioSettings.testSpeaker": "Probar el altavoz",
    "voiceAudioSettings.callVolume": "Volumen de las llamadas",
    "voiceAudioSettings.incomingCallAudio": "Audio entrante de la llamada",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Audio entrante de la llamada: si esto se mueve pero no oyes nada, comprueba el dispositivo de salida seleccionado y el volumen del sistema.",
    "voiceAudioSettings.voiceProcessing": "Procesamiento de voz",
    "voiceAudioSettings.noiseSuppression": "Supresión de ruido",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "El predeterminado. Mantiene tu voz a un nivel constante.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer no funciona aquí. Se usa RNNoise.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Un tercio de CPU, limpia un poco menos",
    "voiceAudioSettings.noiseSuppressionGpu": "Aceleración por GPU",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Libera la CPU, añade unos 11 ms de retardo",
    "voiceAudioSettings.noiseSuppressionNpu":
        "Aceleración por NPU (experimental)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Libera la CPU y la GPU usando el chip de IA del equipo",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "No se encontró una NPU compatible. Requiere un chip de IA y Windows 11 24H2 o macOS 14.4 o posterior.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint":
        "Ligero y estable, funciona en tu dispositivo",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise no funciona aquí. Se usa la supresión básica.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint":
        "De un plugin, funciona en tu dispositivo",
    "voiceAudioSettings.nsPluginUnavailable":
        "El plugin está apagado. Se usa FastEnhancer.",
    "voiceAudioSettings.nsPluginCantRun":
        "No funciona en este dispositivo. Se usa FastEnhancer.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Los plugins no funcionan aquí. Se usa la supresión básica.",
    "voiceAudioSettings.nsPluginMissing": "Filtro de plugin (no activado)",
    "voiceAudioSettings.nsBrowser": "Navegador",
    "voiceAudioSettings.nsBrowser.app": "Integrada",
    "voiceAudioSettings.nsOff": "Desactivada",
    "voiceAudioSettings.nsDeepFilterHint":
        "IA en tu dispositivo. Descarga 11 MB la primera vez.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 no funciona aquí. Se usa la supresión básica.",
    "voiceAudioSettings.nsBrowserHint":
        "Solo quita el zumbido constante de fondo",
    "voiceAudioSettings.nsOffHint":
        "Tu micrófono se envía sin eliminación de ruido.",
    "voiceAudioSettings.echoCancellation": "Cancelación de eco",
    "voiceAudioSettings.autoGainControl": "Control automático de ganancia",
    "voiceAudioSettings.agcNormalize": "Normalizar",
    "voiceAudioSettings.agcNormalizeHint":
        "Iguala tu volumen tras quitar el ruido",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Navegador",
    "voiceAudioSettings.agcBrowser.app": "Integrado",
    "voiceAudioSettings.agcOff": "Desactivado",
    "voiceAudioSettings.agcZamHint": "AGC2 de WebRTC, tras quitar el ruido",
    "voiceAudioSettings.agcBrowserHint":
        "Puede cambiar el volumen del micrófono del sistema",
    "voiceAudioSettings.agcOffHint": "Se envía al nivel que da tu sistema",
    "voiceAudioSettings.normalizeVoices": "Igualar el volumen de las voces",
    "voiceAudioSettings.normalizeVoicesHint":
        "Sube a quien habla bajo y baja a quien habla alto",
    "voiceAudioSettings.normalizeSoundboard":
        "Igualar el volumen del panel de sonidos",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Reproduce todos los sonidos con un volumen similar",
    "voiceAudioSettings.shareVocalCut":
        "Mantener las voces claras sobre el audio compartido",
    "voiceAudioSettings.shareVocalCutHint":
        "Baja las frecuencias de voz del audio compartido",
    "voiceAudioSettings.shareVocalCutOnlyTalking":
        "Solo mientras alguien habla",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Si nadie habla, el sonido compartido suena completo.",
    "voiceAudioSettings.pushToTalk": "Pulsar para hablar",
    "voiceAudioSettings.pushToTalkHint":
        "El micrófono solo emite mientras mantienes la tecla",
    "voiceAudioSettings.pushToTalkNoKey":
        "Pulsar para hablar necesita una tecla para funcionar.",
    "voiceAudioSettings.pushToTalkSetKey":
        "Definir una tecla de pulsar para hablar",
    "voiceAudioSettings.camera": "Cámara",
    "voiceAudioSettings.cameraDisabled": "Desactivada",
    "voiceAudioSettings.mirrorMyCamera": "Reflejar mi cámara",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Solo tu vista previa. Los demás te ven normal.",
    "voiceAudioSettings.videoCodecAuto": "Automático",
    "voiceAudioSettings.videoCodec": "Códec de vídeo",
    "voiceAudioSettings.videoCodecHint":
        "Automático elige el mejor que todos pueden ver",
    "voiceAudioSettings.adaptiveStream": "Calidad de vídeo adaptativa",
    "voiceAudioSettings.adaptiveStreamHint":
        "Ahorra datos. Se aplica en la próxima llamada.",
    "voiceAudioSettings.shareSmoothing":
        "Suavizar pantallas compartidas recibidas",
    "voiceAudioSettings.shareSmoothingHint":
        "Menos saltos, pero retrasa la imagen ese tiempo",
    "voiceAudioSettings.shareSmoothingOff": "Desactivado",
    "voiceAudioSettings.stopPreview": "Detener la vista previa",
    "voiceAudioSettings.preview": "Vista previa",
    "voiceAudioSettings.callSounds": "Sonidos de llamada",
    "voiceAudioSettings.playCallSounds": "Reproducir sonidos de llamada",
    "voiceAudioSettings.customJoinSounds":
        "Reproducir los sonidos de entrada de otros",
    "voiceAudioSettings.customJoinSoundsHint":
        "El sonido que eligió cada persona al entrar",
    "voiceAudioSettings.yourJoinSound": "Tu sonido de entrada",
    "voiceAudioSettings.yourJoinSoundHint":
        "Lo que oyen los demás cuando entras en una llamada.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Añade sonidos a tu soundboard para elegir uno.",
    "voiceAudioSettings.soundVolume": "Volumen de los sonidos",
    "voiceAudioSettings.ringing": "Timbre",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Sonar con las llamadas entrantes de MD",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Las llamadas en salas nunca suenan",
    "voiceAudioSettings.ringtoneVolume": "Volumen del tono de llamada",
    "voiceAudioSettings.ringtone": "Tono de llamada",
    "voiceAudioSettings.ringtoneDefault": "Predeterminado",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Tono del complemento (complemento no cargado)",
    "voiceAudioSettings.fullScreenCalls":
        "Mostrar las llamadas en la pantalla de bloqueo",
    "voiceAudioSettings.fullScreenCallsHint":
        "Enciende la pantalla. Android lo pide por separado.",
    "voiceAudioSettings.fullScreenCallsAllow": "Permitir",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Micrófono no disponible: revisa los permisos del navegador",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam no puede usar el micrófono.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Cámara no disponible: revisa los permisos del navegador",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam no puede usar la cámara.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Activar el audio",
    "voiceCallPanel.openCallView": "Abrir la vista de llamada",
    "voiceCallPanel.connectionStats": "Estadísticas de conexión",
    "voiceCallPanel.openCall": "Abrir llamada",
    "voiceCallPanel.openCallWithVideo":
        "Abrir llamada ({n, plural, one {# vídeo} other {# vídeos}})",
    "voiceCallPanel.sharingYourScreen": "Compartiendo tu pantalla",
    "voiceCallPanel.shareQuality": "Calidad de la pantalla compartida",
    "callStats.title": "Conexión de la llamada",
    "callStats.copyJson": "Copiar como JSON",
    "callStats.copied": "Estadísticas de la llamada copiadas",
    "callStats.copyFailed": "No se pudo copiar",
    "callStats.loading": "Midiendo...",
    "callStats.notInCall": "No estás en una llamada",
    "callStats.tcpWarning":
        "El audio va por TCP. Un paquete perdido retiene todo lo que viene detrás hasta que se reenvía, y eso se nota como audio que se retrasa o se desincroniza. Suele deberse a un cortafuegos o una red que bloquea UDP.",
    "callStats.serverSwitchedTcp":
        "El servidor de llamadas te ha pasado a TCP: ya no ofrece UDP a este dispositivo. Lo hace cuando una conexión UDP falla o se corta mientras la señalización sigue funcionando, y lo recuerda para esta llamada, así que al volver a unirte desde este dispositivo seguirás en TCP un tiempo. Puede que tu red transmita UDP sin problemas; no es lo mismo que un cortafuegos que lo bloquea.",
    "callStats.serverCandidates": "Candidatos del servidor",
    "callStats.serverCandidatesNoUdp": "Solo TCP (cambiado por el servidor)",
    "callStats.publishing": "publicando",
    "callStats.listening": "escuchando",
    "callStats.signalRtt": "Ping de señalización",
    "callStats.yourQuality": "Tu conexión",
    "callStats.sending": "Enviando",
    "callStats.receiving": "Recibiendo",
    "callStats.participant": "Participante",
    "callStats.theirQuality": "Su conexión",
    "callStats.loss": "Pérdida",
    "callStats.jitter": "Jitter",
    "callStats.buffer": "Búfer",
    "callStats.legend":
        "Su conexión es la nota que el servidor da al enlace de esa persona: una nota mala apunta a su red, no a la tuya. La pérdida y el jitter son de su audio al llegarte, en el último segundo.",
    "callStats.noTransport": "Sin conexión",
    "callStats.video": "Vídeo",
    "callStats.videoChecking": "Comprobando…",
    "callStats.videoSending": "Enviando",
    "callStats.videoNotSending": "Aún no se envía",
    "callStats.videoCaptureEnded": "La captura se detuvo: vuelve a iniciarla",
    "callStats.videoCaptureStalled":
        "No hay fotogramas nuevos: la ventana compartida puede estar minimizada o tapada, o la cámara está ocupada",
    "callStats.videoPlaying": "Reproduciendo",
    "callStats.videoNotSubscribed": "Aún no se recibe",
    "callStats.videoHiddenByYou": "Ocultado por ti",
    "callStats.videoTurnedOff": "Lo apagó la otra persona",
    "callStats.videoPausedByServer":
        "En pausa por el servidor de llamadas: tu conexión no da abasto ahora mismo",
    "callStats.videoNoPackets":
        "No llega nada: revisa el lado de quien envía, o tu conexión",
    "callStats.videoCantDecrypt":
        "Llega pero no se puede descifrar: uno de los dos puede tener un Zam antiguo, o la clave no ha llegado",
    "callStats.videoCantDecode":
        "Llega pero este dispositivo no puede decodificarlo: prueba otro códec de vídeo en el menú de calidad de pantalla compartida",
    "callStats.videoNotShown":
        "Recibido, no en pantalla: abre la vista de la llamada para verlo",
    "callStats.videoNotPainting":
        "Decodificado pero no se dibuja: cierra y vuelve a abrir la vista de la llamada",
    "callStats.capture": "Captura",
    "callStats.framesArrivedDecoded": "Fotogramas recibidos / decodificados",
    "callStats.framesEncoded": "Fotogramas codificados",
    "callStats.onScreen": "En pantalla",
    "callStats.onScreenNo": "No",
    "callStats.onScreenNoPicture": "Aún sin imagen",
    "callStats.decryptErrors": "Errores de descifrado",
    "callStats.trackState": "Pista",
    "callStats.trackNoFrames": "Sin fotogramas ahora mismo",
    "callStats.proxyRoute": "Proxy",
    "callStats.routeSignalling": "Conexión al servidor de llamadas",
    "callStats.routeSending": "Medios que envías",
    "callStats.routeReceiving": "Medios que recibes",
    "callStats.routeDirect": "Directo",
    "callStats.routeProxy": "A través de {proxy}",
    "callStats.path": "Ruta",
    "callStats.iceRtt": "Ping ICE",
    "callStats.mediaRtt": "Ping de medios",
    "callStats.upload": "Subida",
    "callStats.download": "Bajada",
    "callStats.availableUpload": "Subida disponible",
    "callStats.outgoingLoss": "Pérdida saliente",
    "callStats.remoteAddress": "Dirección del servidor",
    "callStats.candidates": "Candidatos",
    "callStats.pathUdp": "UDP (directo)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "Relé TURN (UDP)",
    "callStats.pathRelayTcp": "Relé TURN (TCP)",
    "callStats.pathRelayTls": "Relé TURN (TLS)",
    "callStats.pathUnknown": "Desconocida",
    "callStats.qualityExcellent": "Excelente",
    "callStats.qualityGood": "Buena",
    "callStats.qualityPoor": "Mala",
    "callStats.qualityLost": "Perdida",
    "callStats.qualityUnknown": "Desconocida",
    "callStats.streams": "Flujos de medios",
    "callStats.you": "Tú",
    "callStats.sourceMicrophone": "Micrófono",
    "callStats.sourceCamera": "Cámara",
    "callStats.sourceScreenShare": "Pantalla compartida",
    "callStats.sourceScreenShareAudio": "Audio de pantalla compartida",
    "callStats.sourceUnknown": "Otra pista",
    "callStats.sent": "enviado",
    "callStats.received": "recibido",
    "callStats.layer": "capa {rid}",
    "callStats.codec": "Códec",
    "callStats.codecOptions": "Opciones del códec",
    "callStats.bitrate": "Tasa de bits",
    "callStats.bitrateTarget": "{rate} de {target}",
    "callStats.packetDuration": "Audio por paquete",
    "callStats.resolution": "Resolución",
    "callStats.encoder": "Codificador",
    "callStats.decoder": "Decodificador",
    "callStats.hardware": "hardware",
    "callStats.software": "software",
    "callStats.limitedBy": "Limitado por",
    "callStats.limitCpu": "CPU",
    "callStats.limitBandwidth": "ancho de banda",
    "callStats.limitNone": "nada",
    "callStats.shareHeldByViewers":
        "Un espectador no da abasto: tu pantalla se limita a {rate} Mbps",
    "callStats.limitOther": "otro",
    "callStats.frameTime": "Tiempo por fotograma",
    "callStats.resent": "Reenviado",
    "callStats.droppedFrames": "Fotogramas perdidos",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Tu vídeo se codifica por software, lo que consume CPU y puede perder fotogramas con carga. Ajustes > Depuración muestra si la codificación de vídeo por hardware está disponible (video_encode en Estado de las funciones).",
    "callStats.cpuLimitHint":
        "El codificador de vídeo está bajando la calidad porque la CPU no da abasto.",
    "callStats.micTitle": "Tu micrófono",
    "callStats.micFilter": "Supresión de ruido",
    "callStats.micSpeed": "Velocidad de procesamiento",
    "callStats.micSteppedDown":
        "Este dispositivo era demasiado lento para la supresión de ruido elegida. Ahora se usa una más ligera.",
    "callStats.incomingFilterOff":
        "Este dispositivo era demasiado lento para filtrar las voces de los demás. Las oyes sin filtrar.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Activar el micrófono",
    "voiceCallPanel.undeafen": "Activar el sonido",
    "voiceCallPanel.deafen": "Ensordecer",
    "voiceCallPanel.disconnect": "Desconectar",
    "voiceCallPanel.moreControls": "Más controles de llamada",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Buscar posición",
    "voiceMessagePlayer.speed": "Velocidad de reproducción",
    "voiceMessagePlayer.voiceMessage": "Mensaje de voz",
    "midiPlayer.play": "Reproducir",
    "midiPlayer.pause": "Pausar",
    "midiPlayer.seek": "Posición",
    "midiPlayer.volume": "Volumen",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Cancelar la grabación",
    "voiceRecorder.stop": "Detener",
    "voiceRecorder.discard": "Descartar",
    "voiceRecorder.discardRecording": "Descartar la grabación",
    "voiceRecorder.voiceMessage": "Mensaje de voz",
    "voiceRecorder.sending": "Enviando…",
    "voiceRecorder.send": "Enviar",
    "voiceRecorder.microphoneAccessWasDenied":
        "Se denegó el acceso al micrófono.",
    "voiceRecorder.recordingFailed": "Error en la grabación.",
    "voiceRecorder.nothingWasRecorded": "No se grabó nada.",
    "voiceRecorder.failedToSendVoiceMessage":
        "No se pudo enviar el mensaje de voz",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Novedades",
    "whatsNew.loadingReleaseNotes": "Cargando las notas de la versión…",
    "whatsNew.releaseNotesUnavailable":
        "Las notas de la versión no están disponibles.",
    "whatsNew.viewOnGithub": "Ver en GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Novedades",
    "whatsNewModal.whatSNewSince": "Novedades desde la v{from}",
    "whatsNewModal.whatSNewInV": "Novedades de la v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable":
        "Las notas de la versión no están disponibles.",
    "whatsNewModal.viewOnGithub": "Ver en GitHub",
    "whatsNewModal.gotIt": "Entendido",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession": "Verifica tu otra sesión",
    "verificationRequestCard.verificationRequest": "Solicitud de verificación",
    "verificationRequestCard.anotherOfYourSessions": "Otra de tus sesiones",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Llamada perdida",
    "callEventCard.ongoingCall": "Llamada en curso",
    "callEventCard.callEnded": "Llamada finalizada",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Subir un archivo",
    "composerActionsMenu.sendFileDirectly": "Enviar un archivo directamente",
    "messageInput.directFile": "Directo",
    "messageInput.directFileHint":
        "Se envía directamente al pulsar enviar, sin subirlo.",
    "messageInput.sendDirectly": "Enviar directamente",
    "messageItem.replyPreviewFileOffer": "Oferta de archivo",
    "fileOffer.unavailable":
        "Esta versión de Zam no puede leer esta oferta de archivo.",
    "fileOffer.details": "{size}, enviado directamente",
    "fileOffer.waiting": "Esperando a que alguien acepte. Mantén Zam abierto.",
    "fileOffer.fromElsewhere": "Ofrecido desde otra de tus sesiones.",
    "fileOffer.gone": "Ya no está disponible en esta sesión.",
    "fileOffer.expired": "Esta oferta ha caducado.",
    "fileOffer.accept": "Aceptar",
    "fileOffer.retry": "Reintentar",
    "fileOffer.cancel": "Cancelar",
    "fileOffer.withdraw": "Retirar",
    "fileOffer.connecting": "Conectando con el remitente...",
    "fileOffer.preparingReceive":
        "Esperando a que el remitente prepare el archivo",
    "fileOffer.preparingSend": "Preparando el archivo",
    "fileOffer.acceptedElsewhere":
        "Aceptado en otro de tus dispositivos ({device})",
    "fileOffer.untrusted":
        "No se puede confiar en esta oferta: no llegó desde el dispositivo que indica.",
    "fileOffer.progress": "{done} de {total}, {rate}/s",
    "fileOffer.verifying": "Verificando el archivo...",
    "fileOffer.savedDone": "Archivo guardado y verificado.",
    "fileOffer.sentDone": "Entregado a {peer}.",
    "fileOffer.sendingTo": "Para {peer}",
    "fileOffer.cancelled": "Transferencia cancelada.",
    "fileOffer.failedOffline":
        "El remitente no está disponible. Necesita tener Zam abierto.",
    "fileOffer.failedRefused":
        "La sesión del remitente ha rechazado esta transferencia.",
    "fileOffer.failedNoRelay":
        "Se exige un servidor de retransmisión para las conexiones entre pares, pero no hay ninguno (TURN), así que el archivo no se puede enviar sin mostrar una dirección IP.",
    "fileOffer.failedConnection": "Se ha perdido la conexión.",
    "fileOffer.failedStalled": "La transferencia ha dejado de avanzar.",
    "fileOffer.failedCorrupt":
        "El archivo se alteró por el camino, así que se ha descartado.",
    "fileOffer.failedWrite":
        "No se pudo escribir el archivo. ¿Está lleno el disco?",
    "fileOffer.failedStorageFull":
        "No hay suficiente almacenamiento para este archivo.",
    "fileOffer.failedHash":
        "El archivo terminado no coincidía, así que se ha descartado.",
    "fileOffer.failedUnsupported":
        "Este dispositivo aún no puede guardar transferencias directas.",
    "composerActionsMenu.createPoll": "Crear encuesta",
    "composerActionsMenu.recordVoiceMessage": "Grabar un mensaje de voz",
    "composerActionsMenu.shareLocation": "Compartir ubicación",
    "composerActionsMenu.createThread": "Crear hilo",
    "composerActionsMenu.insertTimestamp": "Insertar marca de tiempo",
    "timestampPicker.title": "Insertar una marca de tiempo",
    "timestampPicker.dateAndTime": "Fecha y hora",
    "timestampPicker.format": "Formato",
    "timestampPicker.insert": "Insertar",
    "timestampPicker.cancel": "Cancelar",
    "timestampPicker.styleShortTime": "Hora corta",
    "timestampPicker.styleLongTime": "Hora larga",
    "timestampPicker.styleShortDate": "Fecha corta",
    "timestampPicker.styleLongDate": "Fecha larga",
    "timestampPicker.styleShortDateTime": "Fecha y hora cortas",
    "timestampPicker.styleLongDateTime": "Fecha y hora largas",
    "timestampPicker.styleRelative": "Relativa",
    "composerActionsMenu.inviteToGame": "Invitar a jugar",
    "gameInvite.title": "Invitar a jugar",
    "gameInvite.game": "Juego",
    "gameInvite.note": "Nota (opcional)",
    "gameInvite.notePlaceholder": "Escribe algo…",
    "gameInvite.send": "Enviar invitación",
    "gameInvite.noGames":
        "Ahora mismo no hay ningún juego de Steam en marcha que se pueda invitar.",
    "gameInvite.failedToSend": "No se pudo enviar la invitación.",
    "gameInvite.cardTitle": "Invitación a jugar",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} de {max} en la party",
    "gameInvite.confirmSteam": "Iniciar {game} con los argumentos: {connect}",
    "gameInvite.confirmLobby": "Unirse al lobby de {game}",
    "gameInvite.joinGame": "Unirse al juego",
    "gameInvite.joinSent": "Unirse enviado al juego.",
    "gameInvite.openInDesktop":
        "Ábrelo en la app de escritorio de Zam para unirte.",
    "gameInvite.joinUnsupported":
        "No se admite unirse a este juego en este equipo.",
    "gameInvite.joinInvalid": "Esta invitación no es válida.",
    "gameInvite.joinFailed": "No se pudo unir al juego.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "No se pudo añadir la reacción",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Iniciando la cámara…",
    "qrScanner.cameraAccessWasDenied": "Se denegó el acceso a la cámara.",
    "qrScanner.noCameraWasFoundOnThis":
        "No se encontró ninguna cámara en este dispositivo.",
    "qrScanner.theCameraIsAlreadyInUse":
        "Otra aplicación ya está usando la cámara.",
    "qrScanner.couldNotOpenTheCameraA":
        "No se pudo abrir la cámara. Se necesita una conexión segura (https).",
    "qrScanner.codeFoundCheckingIt": "Código encontrado; comprobándolo…",
    "qrScanner.couldNotStartVerificationWithThat":
        "No se pudo iniciar la verificación con ese código.",
    "qrScanner.thatIsnTAVerificationCode":
        "Eso no es un código de verificación.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "Este dispositivo no tiene ninguna cámara disponible.",
    "qrScanner.couldNotStartTheCameraPreview":
        "No se pudo iniciar la vista previa de la cámara.",
    "qrScanner.pointTheCameraAtTheirCode": "Apunta la cámara a su código.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "No se pudo guardar la imagen",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Falló la detección automática del servidor; se usa la dirección tal como se escribió",
    "client.discoveredHomeserverFailedValidation":
        "El servidor base detectado no superó la validación",
    "client.thisHomeserverDoesnTSupportSliding":
        "Este servidor base no admite la sincronización deslizante, así que se usa la sincronización clásica.",
    "client.notLoggedIn": "No has iniciado sesión",
    "client.creatorsNotInvited":
        "La sala se creó, pero no se pudo invitar a estas personas: {users}",
    "client.creatorsNeedRoomV12":
        "Los creadores adicionales requieren la versión de sala 12 o posterior, y este servidor no la ofrece.",
    "client.oauthProviderChanged":
        "El proveedor de inicio de sesión del servidor ha cambiado. Inténtalo de nuevo.",
    "client.thisEventTypeCannotBeForwarded":
        "Este tipo de evento no se puede reenviar",
    "client.notConnected": "Sin conexión",
    "client.thisServerDoesNotAllowSigning":
        "Este servidor no permite cerrar sesiones con una contraseña; usa su página de cuenta.",
    "client.incorrectPassword": "Contraseña incorrecta",
    "client.thisServerDoesNotAllowConfirming":
        "Este servidor no permite confirmar esta acción con una contraseña; usa su página de cuenta.",
    "client.directMessages": "Mensajes directos",
    "client.messagesInDirectMessageRooms":
        "Mensajes en salas de mensajes directos",
    "client.rooms": "Salas",
    "client.messagesInAllOtherRooms": "Mensajes en todas las demás salas",
    "client.fullMatrixIdMentions": "Menciones del ID de Matrix completo",
    "client.messagesUsingYourFullUserHomeserver":
        "Mensajes que usan tu ID completo @usuario:servidor",
    "client.displayNameMentions": "Menciones del nombre visible",
    "client.messagesContainingYourDisplayName":
        "Mensajes que contienen tu nombre visible",
    "client.usernameMentions": "Menciones del nombre de usuario",
    "client.messagesContainingYourUsernameWithoutServer":
        "Mensajes que contienen tu nombre de usuario (sin servidor)",
    "client.roomMentions": "Menciones de @room",
    "client.messagesUsingRoomToNotifyEveryone":
        "Mensajes que usan @room para avisar a todos",
    "client.invitations": "Invitaciones",
    "client.whenYouAreInvitedToA": "Cuando te invitan a una sala",
    "client.polls": "Encuestas",
    "client.pollsStartedOrEndedInRooms":
        "Encuestas iniciadas o finalizadas en salas y mensajes directos",
    "client.thisRoom": "esta sala",
    "client.keywordCannotStartWith":
        "La palabra clave no puede empezar por '.'",
    "client.room": "Sala",
    "client.enterAShortcode": "Escribe un código corto.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Usa solo letras, números, guiones bajos y guiones, hasta 100 caracteres.",
    "client.chooseAtLeastOneUsage": "Elige al menos un uso.",
    "client.imageNotFound": "No se encontró la imagen.",
    "client.noPermissionToEditPack":
        "No tienes permiso para editar este paquete.",
    "client.invalidPowerLevels": "Niveles de poder no válidos: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "En las salas v12 no se puede establecer el nivel de poder de los creadores de la sala",
    "client.restrictedJoinRequiresAtLeastOne":
        "El acceso restringido requiere al menos un espacio superior",
    "client.orderMustBeAtMost50":
        "El orden debe tener como máximo 50 caracteres ASCII imprimibles (del espacio a ~)",
    "client.cannotSetSuggestedOnASpace":
        "No se puede marcar como sugerido un elemento del espacio sin via",
    "client.pollHasNoEventId": "La encuesta no tiene ID de evento",
    "client.unsupportedPoll": "Encuesta no compatible",
    "client.youCanTCloseThisPoll": "No puedes cerrar esta encuesta",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Micrófono desconectado; se ha cambiado al dispositivo predeterminado",
    "client.cameraDisconnected": "Cámara desconectada",
    "client.cameraIsDisabledInSettings":
        "Tu cámara está desactivada en los ajustes de Voz y vídeo",
    "client.unknownRoom": "Sala desconocida",
    "client.theServerRejectedItYouMay":
        "el servidor lo rechazó; puede que no tengas permiso para unirte a llamadas en esta sala",
    "client.callMembershipFailed": "Error al unirse a la llamada: {detail}",
    "client.voiceServerRejectedTheJoin":
        "El servidor de voz rechazó la conexión ({status})",
    "client.voiceCallDisconnected": "Llamada de voz desconectada",
    "client.couldNotReachCallServer":
        "No se pudo conectar con {server}, así que puede que no oigas a algunas personas en esta llamada.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Tu micrófono parece estar en silencio; revisa tu dispositivo de entrada",
    "client.micLostAfterBackground":
        "Otra aplicación tomó tu micrófono. Pulsa silenciar dos veces para recuperarlo.",
    "client.audioDeviceError": "Error del dispositivo de audio: {message}",
    "client.couldnTSwitchToThatKept":
        "No se pudo cambiar de {what}; se mantiene el anterior",
    "client.couldnTSwitchToThatUsing":
        "No se pudo cambiar de {what}; se usa el dispositivo predeterminado",
    "client.couldnTSwitchToThatPick":
        "No se pudo cambiar de {what}; elige otro dispositivo",
    "client.encryptedCallsUnsupported":
        "Esta llamada está cifrada de extremo a extremo y este navegador no puede cifrar el audio y el vídeo. Prueba con un Chrome, Firefox o Safari reciente, o con la aplicación de escritorio.",
    "client.encryptedCallsUnsupported.app":
        "Esta llamada está cifrada de extremo a extremo y Zam no puede cifrar el audio y el vídeo en este dispositivo. Actualiza Zam y el sistema, o únete desde otro dispositivo.",
    "client.couldNotSwitchVideoCodec": "No se pudo cambiar el códec de vídeo",
    "client.androidShareNeedsWebView":
        "Compartir pantalla en esta sala requiere una versión más reciente de Android System WebView.",
    "client.screenShareStopped": "Se detuvo la compartición de pantalla.",
    "client.couldNotStartScreenShare":
        "No se pudo empezar a compartir la pantalla",
    "client.couldNotShareScreenAudio": "La pantalla se comparte sin audio",
    "client.couldnTChangeScreenShareQuality":
        "No se pudo cambiar la calidad de la pantalla compartida",
    "client.couldNotStartTheCameraCheck":
        "No se pudo iniciar la cámara; revisa los permisos",
    "client.couldnTApplyAudioProcessingChange":
        "No se pudo aplicar el cambio en el procesamiento de audio ({error})",
    "client.deviceNounMicrophone": "micrófono",
    "client.deviceNounCamera": "cámara",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck":
        "No se pudo iniciar la comprobación de emojis",
    "crypto.couldNotCancelTheVerification":
        "No se pudo cancelar la verificación",
    "crypto.noCodeAvailableTheOtherSide":
        "No hay ningún código disponible: la otra parte no puede escanearlo.",
    "crypto.couldNotGenerateAQrCode": "No se pudo generar un código QR",
    "crypto.thatCodeDoesnTMatchThis":
        "Ese código no corresponde a esta verificación",
    "crypto.couldNotConfirmTheQrMatch":
        "No se pudo confirmar la coincidencia del QR",
    "crypto.couldNotCancelTheQrMatch":
        "No se pudo cancelar la coincidencia del QR",
    "crypto.encryptionIsNotReadyOnThis":
        "El cifrado no está listo en esta sesión",
    "crypto.roomIsNotEncrypted": "Esta sala no está cifrada.",
    "crypto.roomKeyDiscarded":
        "Tu próximo mensaje aquí usará una nueva clave de sala, compartida de nuevo con todas las sesiones de la sala.",
    "crypto.encryptionKeysUnchecked":
        "No se pudieron comprobar las claves de cifrado de esta sesión con el servidor. Revisa tu conexión y recarga.",
    "crypto.encryptionKeysUnchecked.app":
        "No se pudieron comprobar las claves de cifrado de esta sesión con el servidor. Comprueba tu conexión y reinicia Zam.",
    "crypto.encryptionDataLost":
        "Se perdieron los datos de cifrado de esta sesión (datos del navegador borrados o reinstalación), así que se cerró para que nadie siga cifrando para claves que ya no tiene. Vuelve a iniciar sesión.",
    "crypto.encryptionDataLost.app":
        "Se perdieron los datos de cifrado de esta sesión (datos de la aplicación borrados o reinstalación), así que se cerró para que nadie siga cifrando para claves que ya no tiene. Vuelve a iniciar sesión.",
    "crypto.restoredFromVault":
        "Los datos de cifrado se perdieron del almacenamiento y se restauraron desde la copia de seguridad de este dispositivo.",
    "crypto.accountApprovalCancelled":
        "Se canceló la aprobación en tu página de cuenta.",
    "crypto.accountPasswordRequired":
        "Este servidor necesita la contraseña de tu cuenta para confirmarlo.",
    "crypto.thisServerCanTConfirmEncryption":
        "Este servidor no puede confirmar la configuración del cifrado con una contraseña; usa su página de cuenta.",
    "crypto.incorrectPassword": "Contraseña incorrecta",
    "crypto.failedToGenerateARecoveryKey":
        "No se pudo generar una clave de recuperación",
    "crypto.yourOldRecoveryWasResetBut":
        "Tu recuperación anterior se restableció, pero no se pudo configurar la nueva.",
    "crypto.thatKeyDoesnTMatchThis":
        "Esa clave no coincide con la copia de seguridad de esta cuenta en el servidor.",
    "crypto.thatDoesnTLookLikeA":
        "Eso no parece una clave de recuperación válida. Revisa si hay errores y vuelve a intentarlo.",
    "crypto.thisAccountHasNoRecoverySet":
        "Esta cuenta todavía no tiene la recuperación configurada. Configúrala primero en una sesión que tenga tus claves.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Esa clave de recuperación no corresponde a esta cuenta. Revisa si hay errores y vuelve a intentarlo.",
    "crypto.thisAccountSRecoveryWasnT":
        "La recuperación de esta cuenta no se configuró con una frase de contraseña. Usa tu clave de recuperación.",
    "crypto.couldnTUseYourPassphraseOn":
        "No se pudo usar tu frase de contraseña en este dispositivo. Prueba con tu clave de recuperación.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Esa frase de contraseña no corresponde a esta cuenta. Revisa si hay errores y vuelve a intentarlo.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "No has iniciado sesión",
    "media.failedToFetchAttachment": "No se pudo obtener el adjunto: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "El adjunto cifrado tiene una URL no válida",
    "media.failedToFetchEncryptedAttachment":
        "No se pudo obtener el adjunto cifrado: {status}",
    "media.uploadInterrupted":
        "La subida se interrumpió. Comprueba tu conexión e inténtalo de nuevo.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "El contenido lo subió otra cuenta",
    "pluginHost.notLoggedIn": "No has iniciado sesión",
    "pluginHost.notConnected": "Sin conexión",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "No has iniciado sesión",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions":
        "Acciones con doble toque y deslizamiento",
    "doubleTapReply.doubleTapAMessageToReply":
        "Toca dos veces un mensaje para responder, reaccionar o editar, o deslízalo a la izquierda para responder / editar.",
    "doubleTapReply.doubleTapYourMessages": "Doble toque en tus mensajes",
    "doubleTapReply.nothing": "Nada",
    "doubleTapReply.reaction": "Reacción",
    "doubleTapReply.reply": "Responder",
    "doubleTapReply.edit": "Editar",
    "doubleTapReply.doubleTapOtherMessages": "Doble toque en otros mensajes",
    "doubleTapReply.reactionEmoji": "Emoji de reacción",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Se envía cuando una acción de doble toque está configurada como Reacción.",
    "doubleTapReply.swipeToReplyEdit": "Deslizar para responder / editar",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Desliza un mensaje a la izquierda para responder; desliza más los tuyos para editarlos.",
    "doubleTapReply.swipeDistanceToEdit":
        "Distancia de deslizamiento para editar",
    "doubleTapReply.swipeEditDistanceDesc":
        "Cuánto deslizas tu propio mensaje hacia la izquierda para editarlo, como parte del ancho de la pantalla. Los deslizamientos más cortos responden.",
    "doubleTapReply.failedToReact": "No se pudo reaccionar",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Enviar un mensaje de acción",
    "slashFun.appendToYourMessage": "Añadir ¯\\_(ツ)_/¯ a tu mensaje",
    "slashFun.appendToYourMessage2": "Añadir (╯°□°)╯︵ ┻━┻ a tu mensaje",
    "slashFun.appendToYourMessage3": "Añadir ┬─┬ ノ( ゜-゜ノ) a tu mensaje",
    "slashFun.appendToYourMessage4": "Añadir ( ͡° ͜ʖ ͡°) a tu mensaje",
    "slashFun.sendYourMessageAsASpoiler": "Enviar tu mensaje como spoiler",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Enviar tu mensaje sin formato markdown",
    "slashFun.funSlashCommands": "Comandos de barra divertidos",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Comandos de barra curiosos: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Sustitución de texto",
    "textReplacer.applyYourOwnStringOrRegex":
        "Aplica tus propias sustituciones de texto o de expresiones regulares al texto de los mensajes que envías.",
    "textReplacer.replacementRules": "Reglas de sustitución",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Se aplican en orden al texto de los mensajes que envías. Los destinatarios ven texto normal.",
    "textReplacer.find": "Buscar",
    "textReplacer.textOrPattern": "texto o patrón",
    "textReplacer.replaceWith": "Sustituir por",
    "textReplacer.regex": "Expresión regular",
    "textReplacer.ignoreCase": "Ignorar mayúsculas y minúsculas",
    "previewRewriter.name": "Reescritura de vistas previas de enlaces",
    "previewRewriter.description":
        "Obtiene las vistas previas de enlaces desde otra dirección, p. ej. un espejo de un sitio al que tu servidor base no llega.",
    "previewRewriter.rules": "Reglas de reescritura",
    "previewRewriter.rulesDescription":
        "Se aplican en orden a la dirección desde la que se obtiene una vista previa. El enlace en sí no cambia.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Pastillas de enlaces a mensajes",
    "messageLinkPill.description":
        "Muestra los enlaces a mensajes que pegues como una pastilla compacta con el nombre de la sala o del mensaje directo al que apuntan, y resalta la vista previa correspondiente cuando pasas el cursor sobre una.",
    "messageLinkPill.viewMessage": "Ver mensaje",
    "messageLinkPill.viewMessageIn": "Ver mensaje citado en {room}",
    "messageLinkPill.viewQuotedMessage": "Ver mensaje citado",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "Todavía no hay datos de sincronización de plugins en tu cuenta.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Los datos de sincronización de tu cuenta están mal formados.",
    "pluginBoot.autoUpdateFailed":
        "Error en la actualización automática: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        'El ID del plugin no coincide: el índice indica "{entryId}" y el manifiesto declara "{manifestId}"',
    "pluginPin.cannotInstallPluginWithIdIt":
        'No se puede instalar el plugin con ID "{manifestId}": es un plugin integrado',
    "pluginPin.pluginIsAlreadyInstalledFromA":
        'El plugin "{manifestId}" ya está instalado desde otro repositorio',

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "La referencia del repositorio debe ser una cadena",
    "repo.repoReferenceCannotBeEmpty":
        "La referencia del repositorio no puede estar vacía",
    "repo.branchCannotBeEmpty": "La rama no puede estar vacía",
    "repo.branchCannotContain": "La rama no puede contener '..'",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Referencia de repositorio no válida: segmentos de ruta adicionales (no /tree/<rama>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Referencia de repositorio no válida: debe ser propietario/repositorio",
    "repo.ownerCannotBeEmpty": "El propietario no puede estar vacío",
    "repo.invalidOwnerMustMatchAZa":
        "Propietario no válido: debe coincidir con [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "El repositorio no puede estar vacío",
    "repo.invalidRepoMustMatchAZa":
        "Repositorio no válido: debe coincidir con [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps":
        "Los repositorios fuera de GitHub deben usar https://",
    "repo.invalidRepoHost": "Dirección de servidor no válida",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Escribe un repositorio (propietario/repositorio o una URL de GitHub).",
    "repoList.thatIsTheOfficialRepoAlready":
        "Ese es el repositorio oficial (ya está incluido).",
    "repoList.thatRepoIsAlreadyAdded": "Ese repositorio ya está añadido.",
    "repoList.enterACustomRepoUrl":
        "Escribe la dirección del repositorio, como https://git.example.com/propietario/repositorio.",
    "repoList.notAGithubRepo":
        "Ese no es un repositorio de GitHub. Elige Otro para otros servidores.",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "No se pudieron cargar los GIF; inténtalo de nuevo.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "No se pudo conectar con KLIPY; inténtalo de nuevo.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "No puedes compartir tu ubicación en tiempo real en esta sala.",
    "liveLocation.couldnTStartLiveLocation":
        "No se pudo iniciar la ubicación en tiempo real",
    "liveLocation.expired": "Caducada",
    "liveLocation.lessThanAMinuteLeft": "queda menos de un minuto",
    "liveLocation.minLeft": "quedan {totalMin} min",
    "liveLocation.hLeft": "quedan {h} h",
    "liveLocation.hMinLeft": "quedan {h} h {m} min",
    "liveLocation.justNow": "ahora mismo",
    "liveLocation.sAgo": "hace {floor} s",
    "liveLocation.minAgo": "hace {floor} min",
    "liveLocation.hAgo": "hace {floor} h",
    "liveLocation.n15Minutes": "15 minutos",
    "liveLocation.n1Hour": "1 hora",
    "liveLocation.n8Hours": "8 horas",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "No se pudo enviar",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "No se pudo leer ese archivo.",
    "settings.thatFileIsnTAValid": "Ese archivo no es una fuente válida.",
    "settings.fontCouldnTBeSavedOn":
        "No se pudo guardar la fuente en este dispositivo.",
    "settings.themePresetRemovedRemotely":
        'La plantilla de tema "{name}" se eliminó en otro dispositivo.',
    "settings.cannotSaveAPresetWithBuilt":
        "No se puede guardar un preajuste con un nombre integrado: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "No tienes conexión: el contenido compartido se ha añadido al editor",
    "shareInbox.sendingTheShare": "Enviando el contenido compartido…",
    "shareInbox.couldnTSendTheShare":
        "No se pudo enviar el contenido compartido",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Primero se está terminando otra verificación. Inténtalo de nuevo.",
    "verification.waitingForTheOtherSideTo":
        "Esperando a que la otra parte acepte…",
    "verification.acceptedSettingUpTheCheck":
        "Aceptada; preparando la comprobación…",
    "verification.verifying": "Verificando…",
    "verification.sessionVerified": "Sesión verificada",
    "verification.userVerified": "Usuario verificado",
    "verification.verificationCancelled": "Verificación cancelada",
    "verification.verified": "Verificado",
    "verification.unverified": "Sin verificar",
    "verification.signedByYou": "Firmado por ti",
    "verification.notSignedByOwner": "No firmado por su dueño",
    "verification.verifyWithAnotherDevice": "Verificar con otro dispositivo",
    "verification.useAnotherDevice": "Usar otro dispositivo",
    "verification.couldNotSendVerificationRequest":
        "No se pudo enviar la solicitud de verificación",
    "verification.sessionNotKnownYet":
        "Esta sesión aún no conoce esa sesión. Espera unos segundos y vuelve a intentarlo, o inicia la verificación desde la sesión nueva.",
    "verification.accountHasNoIdentity":
        "Las claves de firma cruzada de tu cuenta no están en el servidor, así que tus otras sesiones no pueden verificar esta. Abre Ajustes > Seguridad y cifrado en la sesión donde configuraste la recuperación: si ofrece subir tus claves, hazlo. Si nunca configuraste la recuperación, configúrala en cualquier sesión.",
    "verification.sessionHasNoKeys":
        "Esa sesión no ha publicado sus claves de cifrado, así que no se puede verificar ni recibir mensajes cifrados. Cierra la sesión y vuelve a iniciarla.",
    "verification.sessionKeysRejected":
        "Esta sesión rechazó las claves de cifrado de esa sesión. Cierra la sesión y vuelve a iniciarla.",
    "verification.identityChanged": "La identidad ha cambiado",
    "verification.couldnTAcceptThisRequestTry":
        "No se pudo aceptar esta solicitud. Inténtalo de nuevo.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "No se pudo cargar el componente de llamada. Comprueba tu conexión y recarga la página para volver a intentarlo.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "No se pudo cargar el componente de llamadas. Comprueba tu conexión y reinicia Zam para intentarlo de nuevo.",
    "voiceCall.rejoin": "Volver a unirse",
    "voiceCall.rejoinVoicePrompt":
        "Estabas en una llamada de voz en {room}. ¿Volver a unirte?",
    "voiceCall.rejoinVideoPrompt":
        "Estabas en una videollamada en {room}. ¿Volver a unirte?",
    "voiceCall.couldNotJoinTheVoiceCall": "No se pudo unir a la llamada de voz",
    "voiceCall.joinedWithoutAMicrophone":
        "Tu micrófono no está disponible; aun así puedes escuchar y compartir tu pantalla",
    "voiceCall.couldNotMuteYourMicrophone": "No se pudo silenciar tu micrófono",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "No se pudo activar tu micrófono; revisa tu dispositivo de entrada",
    "voiceCall.connecting": "Conectando…",
    "voiceCall.startedSharing": "{name} está compartiendo su pantalla",
    "voiceCall.watch": "Ver",
    "voiceCall.voiceConnected": "Voz conectada",
    "voiceCall.reconnecting": "Reconectando…",
    "voiceCall.gpuGivenUp":
        "Los gráficos siguieron fallando, así que la GPU está desactivada hasta que reinicies Zam y el vídeo se codifica por software.",
    "voiceCall.gpuRecovered":
        "Los gráficos se reiniciaron, así que la llamada se volvió a conectar para seguir codificando el vídeo en la GPU.",
    "voiceCall.gpuEncodeCrashed":
        "El controlador gráfico falló al codificar tu vídeo, así que Zam lo codifica por software a partir de ahora. Si tu pantalla compartida se detuvo, vuelve a iniciarla.",
    "voiceCall.restartZam": "Reiniciar Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "Te han vetado en esta sala; la llamada ha terminado",
    "voiceCall.youLeftThisRoomCallEnded":
        "Has salido de esta sala; la llamada ha terminado",
    "voiceCall.youWereRemovedFromThisRoom":
        "Te han quitado de esta sala; la llamada ha terminado",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Todavía no se han encontrado versiones.",
    "update.githubApiError": "Error de la API de GitHub ({status}).",
    "update.staleBuild":
        "Esta versión web ({current}) es anterior a la última versión ({latest}). El servidor puede seguir actualizándose; inténtalo de nuevo en unos minutos.",
    "update.couldNotReadTheLatestVersion": "No se pudo leer la última versión.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword": "Escribe tu contraseña actual.",
    "accountSecurity.enterANewPassword": "Escribe una contraseña nueva.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "La nueva contraseña debe tener al menos 8 caracteres.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "La nueva contraseña debe ser distinta de la actual.",
    "accountSecurity.passwordsDoNotMatch": "Las contraseñas no coinciden.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Desactivado: notificar siempre",
    "activeSession.n15Seconds": "15 segundos",
    "activeSession.n30Seconds": "30 segundos",
    "activeSession.n1Minute": "1 minuto",
    "activeSession.n2Minutes": "2 minutos",
    "activeSession.n5Minutes": "5 minutos",
    "activeSession.n10Minutes": "10 minutos",
    "activeSession.n30Minutes": "30 minutos",
    "activeSession.enterANumberOfMinutes": "Escribe un número de minutos.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Elige al menos 1 minuto; usa la lista de arriba para tiempos más cortos.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Elige {MAX_CUSTOM_GRACE_MINUTES} minutos (2 horas) o menos.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Micrófono",
    "audioDevices.speaker": "Altavoz",
    "audioDevices.camera": "Cámara",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "No se pudo cargar · Reintentar",
    "audioPlayback.clickToPlay": "Haz clic para reproducir",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "La sesión cambió antes de que terminara la operación",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Usa un archivo de fuente .woff2, .ttf u .otf.",
    "customFont.thatFontFileIsEmpty": "Ese archivo de fuente está vacío.",
    "customFont.fontFileIsTooLargeMax":
        "El archivo de fuente es demasiado grande (máx. 10 MB).",
    "customFont.customFont": "Fuente personalizada",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Desconocido",
    "deviceSessions.justNow": "Ahora mismo",
    "deviceSessions.desktopApp": "Aplicación de escritorio",
    "deviceSessions.on": "{client} en {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {hace # minuto} other {hace # minutos}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {hace # hora} other {hace # horas}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {hace # día} other {hace # días}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Pantalla",
    "displaySources.untitledWindow": "Ventana sin título",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "No se puede descifrar; puede que no tengas las claves de este mensaje.",
    "encryptionState.theSenderChoseNotToShare":
        "El remitente decidió no compartir las claves de este mensaje.",
    "encryptionState.theSenderDidNotShareThe":
        "El remitente no compartió las claves porque este dispositivo no está verificado. Verifica este dispositivo para leer mensajes como este.",
    "encryptionState.senderDeviceNotCrossSigned":
        "El dispositivo del remitente no tiene la firma cruzada de su propietario, así que este mensaje está oculto. Pídele que verifique esa sesión.",
    "encryptionState.senderDeviceUnknown":
        "Este mensaje no se puede vincular a ningún dispositivo conocido del remitente, así que está oculto.",
    "encryptionState.senderIdentityChanged":
        "La identidad del remitente ha cambiado desde que lo verificaste, así que este mensaje está oculto. Vuelve a verificarlo para leerlo.",
    "encryptionState.historicalNoBackup":
        "Este mensaje se envió antes de que este dispositivo iniciara sesión y no hay ninguna copia de seguridad de claves desde la que restaurarlo.",
    "encryptionState.historicalBackupUnconfigured":
        "Este mensaje se envió antes de que este dispositivo iniciara sesión. Introduce tu clave de recuperación para restaurarlo desde la copia de seguridad de claves.",
    "encryptionState.historicalWorkingBackup":
        "Este mensaje se envió antes de que este dispositivo iniciara sesión y no se ha encontrado en tu copia de seguridad de claves.",
    "encryptionState.historicalNotJoined":
        "Este mensaje se envió mientras no estabas en la sala.",
    "encryptionState.encryptedMessage": "🔒 Mensaje cifrado",
    "encryptionState.decryptingMessage": "Descifrando mensaje...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "No se pudo verificar por completo el cifrado de este mensaje.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Cifrado por un usuario sin verificar.",
    "eventShield.encryptedByADeviceNotVerified":
        "Cifrado por un dispositivo que su propietario no ha verificado.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Cifrado por un dispositivo desconocido o eliminado.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "No se puede garantizar la autenticidad de este mensaje cifrado en este dispositivo.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "El remitente estaba verificado, pero ha cambiado su identidad.",
    "eventShield.keySharedBy":
        "{user} compartió contigo la clave de este mensaje, así que no se puede confirmar quién lo envió.",
    "eventShield.theSenderDoesnTMatchThe":
        "El remitente no coincide con el propietario del dispositivo que envió este mensaje.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Un estado necesita tanto un emoji como algo de texto.",
    "extendedProfile.inACall": "En una llamada",
    "extendedProfile.inACallForMin": "En una llamada desde hace {minutes} min",
    "extendedProfile.inACallForH": "En una llamada desde hace {hours} h",
    "extendedProfile.other": "Otro",
    "extendedProfile.atMostLinks": "Como máximo {MAX_CONNECTIONS} enlaces.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Los enlaces deben ser direcciones http, https, mailto o matrix.",
    "extendedProfile.inACallForHMin":
        "En una llamada desde hace {hours} h {minutes} min",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "La ubicación necesita una conexión segura (HTTPS): abre la aplicación por https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "Se denegó el permiso de ubicación: revisa los permisos del sitio.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Tu posición no está disponible (ubicación desactivada o sin señal GPS).",
    "geoErrors.timedOutGettingYourLocation":
        "Se agotó el tiempo al obtener tu ubicación.",
    "geoErrors.couldnTGetYourLocation": "No se pudo obtener tu ubicación.",
    "geoErrors.locationIsnTAvailableInThis":
        "La ubicación no está disponible en este navegador.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "La ubicación no está disponible en este dispositivo.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Solo disponible para salas dentro de un espacio",
    "joinRules.thisRoomSVersionDoesnT":
        "La versión de esta sala no admite el acceso restringido a un espacio",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Preparando…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Obteniendo tu historial cifrado…",
    "keyBackup.restoringYourEncryptedHistory":
        "Restaurando tu historial cifrado…",
    "keyBackup.restoringOfKeys": "Restaurando {successes} de {total} claves…",
    "keyBackup.restoringInBackground":
        "Cada clave desbloquea un grupo de tus mensajes antiguos. Puedes seguir usando Zam: cualquier mensaje que abras obtiene su clave al momento y el resto termina en segundo plano.",
    "keyBackup.restoreFailed":
        "No se pudieron restaurar todas las claves de tu copia de seguridad. Los mensajes que abras seguirán obteniendo sus claves.",
    "keyBackup.noEncryptedHistoryToRestore":
        "No hay historial cifrado que restaurar",
    "keyBackup.restored":
        "{count, plural, one {# clave restaurada} other {# claves restauradas}}",
    "keyBackup.ofKeysRestored": "{imported} de {total} claves restauradas",
    "keyBackup.notSetUp": "Sin configurar",
    "keyBackup.notTrusted": "No es de confianza",
    "keyBackup.notConnected": "Sin conexión",
    "keyBackup.on": "Activada",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "No se está haciendo copia de seguridad del historial de mensajes cifrados. Configura la recuperación para protegerlo.",
    "keyBackup.aBackupExistsOnTheServer":
        "Hay una copia de seguridad en el servidor, pero esta sesión todavía no confía en ella.",
    "keyBackup.aBackupExistsButThisSession":
        "Hay una copia de seguridad, pero esta sesión no está conectada a ella. Introduce tu clave de recuperación para restaurar tu historial.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "Se está haciendo copia de seguridad del historial de mensajes (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "Se está haciendo copia de seguridad del historial de mensajes.",
    "keyBackup.noKeysBackedUpYet":
        "Todavía no hay claves en la copia de seguridad",
    "keyBackup.backedUp":
        "{count, plural, one {# clave en la copia de seguridad} other {# claves en la copia de seguridad}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {Falta subir # clave} other {Faltan subir # claves}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Todo lo de esta sesión tiene copia de seguridad",
    "keyBackup.notSet": "Sin establecer",
    "keyExportSettings.exportOrImportRoomKeys":
        "Exportar o importar las claves de las salas",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Un archivo de claves permite que otra aplicación de Matrix, o una sesión nueva, lea tu historial de mensajes cifrados. Guarda el archivo y su frase de contraseña en un lugar seguro: quien tenga ambos puede leer tus mensajes.",
    "keyExportSettings.export": "Exportar",
    "keyExportSettings.import": "Importar",
    "keyExportSettings.passphrase": "Frase de contraseña",
    "keyExportSettings.confirmPassphrase": "Confirmar la frase de contraseña",
    "keyExportSettings.passphrasesDontMatch":
        "Las frases de contraseña no coinciden",
    "keyExportSettings.exportKeys": "Exportar claves",
    "keyExportSettings.exporting": "Exportando…",
    "keyExportSettings.exported":
        "{count, plural, one {Se exportó # clave} other {Se exportaron # claves}}",
    "keyExportSettings.couldNotExportYourKeys":
        "No se pudieron exportar tus claves",
    "keyExportSettings.keyFile": "Archivo de claves",
    "keyExportSettings.importKeys": "Importar claves",
    "keyExportSettings.wrongPassphrase":
        "Frase de contraseña incorrecta, o el archivo se ha modificado",
    "keyExportSettings.notAKeyFile":
        "Eso no es un archivo de claves, o está dañado",
    "keyExportSettings.newerFormat":
        "Este archivo de claves lo creó una aplicación más reciente y no se puede leer aquí",
    "keyExportSettings.couldNotImportTheKeys":
        "No se pudieron importar las claves",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty":
        "La palabra clave no puede estar vacía",
    "keywordRules.keywordCannotStartWith":
        "La palabra clave no puede empezar por '.'",
    "keywordRules.youAlreadyHaveARuleFor":
        "Ya tienes una regla para esta palabra clave",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Mensaje de {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# mensaje nuevo de {sender}} other {# mensajes nuevos de {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# mensaje nuevo} other {# mensajes nuevos}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "No se pudo dejar de compartir tu ubicación en tiempo real; sigue visible para esta sala. Usa Reintentar detener para volver a intentarlo.",
    "liveShareStop.stopping": "Deteniendo…",
    "liveShareStop.stillSharingCouldnTStop":
        "Se sigue compartiendo; no se pudo detener",
    "liveShareStop.youReAlreadySharingYourLive":
        "Ya estás compartiendo tu ubicación en tiempo real en esta sala.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "La última vez que compartiste tu ubicación en tiempo real aquí todavía no se ha detenido; detenla desde el banner de la sala antes de empezar otra.",
    "liveShareStop.stop": "Detener",
    "liveShareStop.retryStop": "Reintentar detener",

    // src/lib/utils/location.ts
    "location.location": "Ubicación",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} de {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Seleccionar mensajes",
    "messageActionsMenu.edit": "Editar",
    "messageActionsMenu.unpin": "Desfijar",
    "messageActionsMenu.pin": "Fijar",
    "messageActionsMenu.copyLink": "Copiar el enlace del mensaje",
    "messageActionsMenu.copyLinkAddress": "Copiar la dirección del enlace",
    "messageActionsMenu.openLink": "Abrir enlace",
    "messageActionsMenu.copyImage": "Copiar imagen",
    "messageActionsMenu.saveImage": "Guardar imagen",
    "messageActionsMenu.couldnTCopyImage": "No se pudo copiar la imagen",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "No se pudo copiar la dirección del enlace",
    "messageActionsMenu.viewReactions": "Ver reacciones",
    "messageActionsMenu.markUnread": "Marcar como no leído",
    "messageActionsMenu.couldNotMarkUnread": "No se pudo marcar como no leído",
    "messageActionsMenu.report": "Denunciar",
    "messageSelection.count": "{count} seleccionados",
    "messageSelection.exit": "Cancelar selección",
    "messageSelection.toolbar": "Selección de mensajes",
    "messageSelection.copied":
        "{count, plural, one {Se copió # mensaje} other {Se copiaron # mensajes}}",
    "messageSelection.copyFailed":
        "No se pudieron copiar los mensajes seleccionados",
    "messageSelection.confirmDelete":
        "{count, plural, one {¿Eliminar # mensaje? Esto no se puede deshacer.} other {¿Eliminar # mensajes? Esto no se puede deshacer.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# de ellos no puedes eliminarlo y se omitirá.} other {# de ellos no puedes eliminarlos y se omitirán.}}",
    "messageSelection.deleted":
        "{count, plural, one {Se eliminó # mensaje} other {Se eliminaron # mensajes}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {No se pudo eliminar # mensaje} other {No se pudieron eliminar # mensajes}}",
    "messageSelection.skipped":
        "{count, plural, one {Se omitió # mensaje que no puedes eliminar} other {Se omitieron # mensajes que no puedes eliminar}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Predeterminada del sistema",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "El acceso al micrófono está bloqueado: permítelo en el navegador o en los ajustes del sistema para hablar",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam no puede usar el micrófono.",
    "micErrorMessage.allowInSettings": "Permitirlo en los ajustes",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "No se encontró ningún micrófono: conecta uno o elige otro dispositivo de entrada para hablar",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "No se pudo abrir tu micrófono; puede que otra aplicación lo esté usando",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Escribe un nivel de poder",
    "mutePowerLevel.mustBeAWholeNumber": "Debe ser un número entero",
    "mutePowerLevel.useToMute": "Usa {MUTE_POWER_LEVEL} para silenciar",
    "mutePowerLevel.youCanTSetALevel":
        "No puedes establecer un nivel superior al tuyo ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Responder",
    "notifActions.reply2": "Responder…",
    "notifActions.markAsRead": "Marcar como leído",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "ha enviado un mensaje",
    "notificationPrivacy.sentAnUpdate": "ha enviado una actualización",
    "notificationPrivacy.newMessage": "Mensaje nuevo",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Las notificaciones están bloqueadas, así que las llamadas entrantes no te avisarán cuando esta ventana esté oculta. Desbloquea las notificaciones en los ajustes del sistema.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Este navegador no puede mostrar avisos de llamada cuando la ventana está oculta.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Este dispositivo no puede mostrar avisos de llamada cuando Zam está oculto.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Añade una pregunta.",
    "pollContent.addAtLeastTwoOptions": "Añade al menos dos opciones.",
    "pollContent.atMostOptions": "Como máximo {MAX_ANSWERS} opciones.",
    "pollContent.invalidNumberOfSelections": "Número de selecciones no válido.",
    "pollContent.thePollHasEnded": "La encuesta ha terminado.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Escribe un nivel de poder",
    "powerLevels.mustBeAWholeNumber": "Debe ser un número entero",
    "powerLevels.mustBe0OrHigher": "Debe ser 0 o más",
    "powerLevels.youCanTSetALevel":
        "No puedes establecer un nivel superior al tuyo ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "En línea",
    "presence.away": "Ausente",
    "presence.offline": "Desconectado",
    "presence.seenAsOnlineWhileTheApp":
        "Apareces en línea mientras la aplicación se sincroniza",
    "presence.shownAsIdleToOtherUsers":
        "Apareces como ausente para otros usuarios",
    "presence.doNotDisturb": "No molestar",
    "presence.doNotDisturbDescription":
        "Silencia las notificaciones y las llamadas en todos tus dispositivos",
    "presence.invisible": "Invisible",
    "presence.invisibleHidesActivity":
        "Invisible también oculta tus confirmaciones de lectura y que estás escribiendo.",
    "presence.unsupportedByServer":
        "Este servidor no admite presencia, así que no hay estado que configurar.",
    "presence.shareViaProfile": "Compartir mi estado a través de mi perfil",
    "presence.shareViaProfileDescription":
        "Este servidor tiene la presencia desactivada. Zam puede publicar tu estado en un campo del perfil. Lo verán otros usuarios de Zam y cualquiera que pueda leer tu perfil.",
    "presence.appearOfflineToOtherUsers":
        "Aparecer desconectado para otros usuarios",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        'Tu servidor base no tiene ninguna regla de notificación "{label}", así que no se pudo cambiar.',
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        'Tu servidor base rechazó el cambio en las notificaciones "{label}".',
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        'Las notificaciones "{label}" no cambiaron en tu servidor base.',
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        'No se pudieron guardar las notificaciones "{label}". Comprueba tu conexión y vuelve a intentarlo.',

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(sin URL de pasarela)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Escribe una frase de contraseña.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Usa al menos {MIN_PASSPHRASE_LENGTH} caracteres.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "No se pudo enviar la denuncia",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Escribe una dirección.",
    "roomAliases.addressesCannotContainSpaces":
        "Las direcciones no pueden contener espacios.",
    "roomAliases.addressesCannotContain":
        "Las direcciones no pueden contener ':'.",
    "roomAliases.addressesCannotContain2":
        "Las direcciones no pueden contener '#'.",
    "roomAliases.addressesCannotContainControlCharacters":
        "Las direcciones no pueden contener caracteres de control.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "La dirección es demasiado larga (máx. {MAX_ALIAS_LENGTH} caracteres).",
    "roomAliases.thatAddressAlreadyExists": "Esa dirección ya existe.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "el servidor rechazó el cambio",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "La sala se creó, pero no se pudo añadir al espacio: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "El mensaje directo se creó, pero no se pudo guardar en tu lista de MD: {detailSentence} Puede que aparezca como una sala normal hasta que se vuelva a intentar.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "La sala se creó, pero todavía no se ha confirmado que se haya añadido al espacio; puede que aún se esté guardando. Vuelve a intentarlo si la sala no aparece en el espacio.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "El mensaje directo se creó, pero todavía no se ha confirmado que se haya guardado en tu lista de MD; puede que aún se esté guardando. Vuelve a intentarlo si no aparece en tu lista de MD.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted": "Esta sala ya está cifrada.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Necesitas un nivel de poder de {required} para activar el cifrado.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "Ya tienes un mensaje directo con este usuario y no está cifrado. El cifrado no se puede añadir automáticamente: ábrelo y actívalo desde los ajustes de Seguridad de la sala.",
    "roomEncryption.enableEncryptionWarning":
        "El cifrado no se puede desactivar una vez activado. Todos necesitarán un cliente compatible con el cifrado para leer los mensajes nuevos.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Hilos",
    "roomHeaderMenu.pinnedMessages": "Mensajes fijados",
    "roomHeaderMenu.notificationsInbox": "Bandeja de notificaciones",
    "roomHeaderMenu.mediaAndFiles": "Multimedia y archivos",
    "roomHeaderMenu.memberList": "Lista de miembros",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Imagen",
    "roomMedia.video": "Vídeo",
    "roomMedia.file": "Archivo",
    "roomMedia.audio": "Audio",
    "roomMedia.kb": "{toFixed} KB",
    "roomMedia.mb": "{toFixed} MB",
    "roomMedia.gb": "{toFixed} GB",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "General",
    "roomSettingsNav.access": "Acceso",
    "roomSettingsNav.security": "Seguridad",
    "roomSettingsNav.permissions": "Permisos",
    "roomSettingsNav.members": "Miembros",
    "roomSettingsNav.emotes": "Emotes",
    "roomSettingsNav.rooms": "Salas",
    "roomSettingsNav.mentionGroups": "Grupos de menciones",
    "roomSettings.perm.mentionGroups": "Gestionar grupos de menciones",
    "mentionGroups.description":
        "Escribir @nombre en un mensaje avisa a todas las personas del grupo. Los grupos creados en un espacio funcionan en todas las salas de ese espacio.",
    "mentionGroups.create": "Nuevo grupo",
    "mentionGroups.name": "Nombre",
    "mentionGroups.namePlaceholder": "p. ej. moderadores",
    "mentionGroups.handle": "Mencionar con @{handle}",
    "mentionGroups.members": "Miembros",
    "mentionGroups.addMember": "Añadir",
    "mentionGroups.searchMembers": "Buscar miembros o escribir un ID de Matrix",
    "mentionGroups.memberCount":
        "{count, plural, one {# miembro} other {# miembros}}",
    "mentionGroups.empty": "Todavía no hay grupos de menciones.",
    "mentionGroups.inheritedHeading": "De los espacios superiores",
    "mentionGroups.inheritedFrom": "De {space}",
    "mentionGroups.overridden": "Reemplazado por el grupo de esta sala",
    "mentionGroups.save": "Guardar",
    "mentionGroups.delete": "Eliminar",
    "mentionGroups.cancel": "Cancelar",
    "mentionGroups.edit": "Editar",
    "mentionGroups.removeMember": "Quitar a {name}",
    "mentionGroups.deleteConfirm": "¿Eliminar el grupo @{handle}?",
    "mentionGroups.saveFailed": "No se pudo guardar el grupo de menciones",
    "mentionGroups.deleteFailed": "No se pudo eliminar el grupo de menciones",
    "mentionGroups.invalidName": "Usa letras, números, - o _",
    "mentionGroups.reservedName": "Ese nombre está reservado",
    "mentionGroups.duplicate": "Ya existe un grupo con ese nombre aquí",
    "mentionGroups.noPermission":
        "No tienes permiso para editar los grupos de menciones aquí.",
    "mentionGroups.suggestion":
        "Grupo, {count, plural, one {# miembro} other {# miembros}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Estado de la sala sin verificar",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Algunos datos de esta sala (roles, membresía y permisos) se obtuvieron directamente del servidor y no se han confirmado mediante la sincronización, así que pueden ser inexactos. El servidor sigue aplicando las acciones independientemente de lo que se muestre aquí.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "La versión de sala recomendada por el servidor no está disponible.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Esta sala está en la última versión (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "No tienes permiso para actualizar esta sala.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Guardado en Descargas",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "No se pudo leer el estado del cifrado de esta cuenta. Nada de lo que aparece aquí es fiable hasta que se cargue; no configures ni restablezcas la recuperación todavía.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "El cifrado todavía no está listo en esta sesión. Recarga si el problema continúa.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "El cifrado aún no está listo en esta sesión. Reinicia Zam si el problema continúa.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "La lista de permitidos está vacía, lo que impide la federación a todos los servidores.",
    "serverAcl.denyListContainsWhichBansAll":
        "La lista de denegados contiene *, lo que veta a todos los servidores.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Esta configuración veta tu propio servidor ({ownServerName}), lo que romperá la federación.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Firma cruzada (E2EE)",
    "serverCapabilities.privateReadReceipts":
        "Confirmaciones de lectura privadas",
    "serverCapabilities.threadedRelations": "Relaciones en hilos",
    "serverCapabilities.spaceSummaries": "Resúmenes de espacios",
    "serverCapabilities.busyPresence": "Presencia ocupada",
    "serverCapabilities.dehydratedDevices": "Dispositivos deshidratados",
    "serverCapabilities.filterPublicRoomsByType":
        "Filtrar salas públicas por tipo",
    "serverCapabilities.authenticatedMedia": "Multimedia autenticado",
    "serverCapabilities.intentionalMentions": "Menciones intencionales",
    "serverCapabilities.slidingSyncSimplified":
        "Sincronización deslizante (simplificada)",
    "serverCapabilities.sharedRoomsWithAUser": "Salas en común con un usuario",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Cuenta",
    "settingsNav.securitySessions": "Seguridad y sesiones",
    "settingsNav.privacySafety": "Privacidad y seguridad",
    "settingsNav.app": "Aplicación",
    "settingsNav.appearance": "Apariencia",
    "settingsNav.messagesMedia": "Mensajes y multimedia",
    "settingsNav.voiceVideo": "Voz y vídeo",
    "settingsNav.emotes": "Emotes",
    "settingsNav.advanced": "Avanzado",
    "settingsNav.general": "General",
    "settingsNav.plugins": "Plugins",
    "settingsNav.server": "Servidor",
    "settingsNav.about": "Acerca de",
    "settingsNav.debug": "Depuración",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Nombre visible",
    "settingsSearch.avatar": "Avatar",
    "settingsSearch.presence": "Presencia",
    "settingsSearch.changePassword": "Cambiar la contraseña",
    "settingsSearch.logOut": "Cerrar sesión",
    "settingsSearch.deactivateAccount": "Desactivar la cuenta",
    "settingsSearch.sessions": "Sesiones",
    "settingsSearch.encryptNewDirectMessages":
        "Cifrar los nuevos mensajes directos",
    "settingsSearch.onlySendToVerifiedDevices":
        "Enviar solo a dispositivos verificados",
    "settingsSearch.setUpRecovery": "Configurar la recuperación",
    "settingsSearch.restoreMessageHistory":
        "Restaurar el historial de mensajes",
    "settingsSearch.verifyThisSession": "Verificar esta sesión",
    "settingsSearch.rightAlignMyMessages": "Alinear mis mensajes a la derecha",
    "settingsSearch.showWhenIAmInA": "Mostrar cuando estoy en una llamada",
    "settingsSearch.showNameColours": "Mostrar los colores de los nombres",
    "settingsSearch.floatingComposer": "Cuadro de mensaje flotante",
    "settingsSearch.highlightMentions": "Resaltar menciones",
    "settingsSearch.textSize": "Tamaño del texto",
    "settingsSearch.font": "Fuente",
    "settingsSearch.themePresets": "Preajustes de tema",
    "settingsSearch.importExportTheme": "Importar / exportar tema",
    "settingsSearch.timeFormat": "Formato de hora",
    "settingsSearch.dateFormat": "Formato de fecha",
    "settingsSearch.showMatrixIds": "Mostrar los ID de Matrix",
    "settingsSearch.showJoinEvents": "Mostrar uniones",
    "settingsSearch.hideReadOnlyJoins":
        "Ocultar uniones de quienes no pueden enviar mensajes",
    "settingsSearch.showLeaveEvents": "Mostrar salidas",
    "settingsSearch.readReceiptAvatars": "Avatares de confirmación de lectura",
    "settingsSearch.linkPreviews": "Vistas previas de enlaces",
    "settingsSearch.gifPickerMedia": "Multimedia del selector de GIF",
    "settingsSearch.linkPreviewMedia":
        "Contenido de las vistas previas de enlaces",
    "settingsSearch.autoplayGifVideos":
        "Reproducir automáticamente los vídeos GIF",
    "settingsSearch.pauseVideosOffScreen":
        "Pausar los vídeos fuera de la pantalla",
    "settingsSearch.sendVideosThatStreamFaster":
        "Enviar vídeos que se reproducen antes",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Enviar fotos que aparecen antes",
    "settingsSearch.removeLocationAndMetadata":
        "Quitar la ubicación y otros metadatos de los archivos subidos",
    "settingsSearch.sendGifsAsGifv": "Enviar GIF como vídeos GIF",
    "settingsSearch.hideRecentEmoji":
        "Ocultar la sección de emojis usados recientemente",
    "settingsSearch.recentEmojiCount": "Cantidad de emojis recientes",
    "settingsSearch.quickReactions": "Reacciones rápidas",
    "settingsSearch.midiSoundBank": "Banco de sonidos MIDI",
    "settingsSearch.holdToOpenMessageMenu":
        "Mantener pulsado para abrir el menú del mensaje",
    "settingsSearch.checkSpelling": "Comprobar ortografía",
    "settingsSearch.gifDefaultTab": "Pestaña de GIF predeterminada",
    "settingsSearch.minimiseToTrayOnClose": "Minimizar a la bandeja al cerrar",
    "settingsSearch.runAtStartup": "Ejecutar al iniciar",
    "settingsSearch.startMinimized": "Iniciar minimizado en la bandeja",
    "settingsSearch.proxy": "Proxy",
    "settingsSearch.reduceMotion": "Reducir el movimiento",
    "settingsSearch.hideMutedUnread":
        "Ocultar los puntos de no leído en las salas silenciadas",
    "settingsSearch.splitHomeDms": "Separar los mensajes directos de Inicio",
    "settingsSearch.homeAllRooms": "Mostrar todos los chats en Inicio",
    "settingsSearch.keepRoomListOpen": "Mantener abierta la lista de salas",
    "settingsSearch.roomListStyle": "Estilo de la lista de salas",
    "settingsSearch.customEmotes": "Emotes personalizados",
    "settingsSearch.pushNotificationsPermission":
        "Permiso de notificaciones push",
    "settingsSearch.notificationSound": "Sonido de notificación",
    "settingsSearch.taskbarFlash": "Parpadeo de la barra de tareas",
    "settingsSearch.popUpNotifications": "Notificaciones emergentes",
    "settingsSearch.quietOnMyOtherDevices":
        "Silencio en mis otros dispositivos",
    "settingsSearch.privateReadReceipts": "Confirmaciones de lectura privadas",
    "settingsSearch.hideMessageTextInNotifications":
        "Ocultar el texto de los mensajes en las notificaciones",
    "settingsSearch.notificationRules": "Reglas de notificación",
    "settingsSearch.keywordHighlights": "Palabras clave destacadas",
    "settingsSearch.inputDevice": "Dispositivo de entrada",
    "settingsSearch.outputDevice": "Dispositivo de salida",
    "settingsSearch.camera": "Cámara",
    "settingsSearch.noiseSuppression": "Supresión de ruido",
    "settingsSearch.echoCancellation": "Cancelación de eco",
    "settingsSearch.autoGainControl": "Control automático de ganancia",
    "settingsSearch.normalizeVoices": "Igualar el volumen de las voces",
    "settingsSearch.normalizeSoundboard":
        "Igualar el volumen del panel de sonidos",
    "settingsSearch.shareVocalCut":
        "Mantener las voces claras sobre el audio compartido",
    "settingsSearch.mirrorMyCamera": "Reflejar mi cámara",
    "settingsSearch.videoCodec": "Códec de vídeo",
    "settingsSearch.noiseSuppressionGpu": "Aceleración por GPU",
    "settingsSearch.adaptiveStream": "Calidad de vídeo adaptativa",
    "settingsSearch.callVolume": "Volumen de las llamadas",
    "settingsSearch.customJoinSounds":
        "Reproducir los sonidos de entrada de otros",
    "settingsSearch.yourJoinSound": "Tu sonido de entrada",
    "settingsSearch.playCallSounds": "Reproducir sonidos de llamada",
    "settingsSearch.ringForIncomingDmCalls":
        "Sonar con las llamadas entrantes de MD",
    "settingsSearch.blockedUsers": "Usuarios bloqueados",
    "settingsSearch.hiddenStickerSenders": "Remitentes de stickers ocultos",
    "settingsSearch.serverCapabilities": "Capacidades del servidor",
    "settingsSearch.plugins": "Plugins",
    "settingsSearch.pluginRepositories": "Repositorios de plugins",
    "settingsSearch.syncPlugins": "Sincronizar plugins",
    "settingsSearch.checkForUpdates": "Buscar actualizaciones",
    "settingsSearch.clearCache": "Borrar la caché",
    "settingsSearch.showAllEvents": "Mostrar todos los eventos",
    "settingsSearch.orderHints": "Pistas de orden de mensajes",
    "settingsSearch.disableGallerySend": "No enviar galerías",
    "settingsSearch.preUploadAttachments": "Subir adjuntos antes de enviar",
    "settingsSearch.lowMemoryDecoding": "Decodificar fotos con poca memoria",
    "settingsSearch.stickyCallMembership": "Membresía de llamada sticky",
    "settingsSearch.pushDiagnostics": "Diagnóstico de notificaciones push",
    "settingsSearch.desktopPush": "Notificaciones con Zam cerrado",
    "settingsSearch.pushRoute": "Ruta de los avisos push (quién puede verlos)",
    "settingsSearch.pushService": "Servicio push (UnifiedPush / Firebase)",
    "settingsSearch.language": "Idioma",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Crear una encuesta",
    "slashCommands.shareYourLocation": "Compartir tu ubicación",
    "slashCommands.joinARoomByAddress": "Unirse a una sala por dirección",
    "slashCommands.leaveTheCurrentRoom": "Salir de la sala actual",
    "slashCommands.inviteAUserToThisRoom": "Invitar a un usuario a esta sala",
    "slashCommands.setTheRoomTopic": "Establecer el tema de la sala",
    "slashCommands.removeAUserFromThisRoom": "Quitar a un usuario de esta sala",
    "slashCommands.userServerReason": "<@usuario:servidor> [motivo]",
    "slashCommands.banAUserFromThisRoom": "Vetar a un usuario en esta sala",
    "slashCommands.setYourDisplayName": "Establecer tu nombre visible",
    "slashCommands.displayName": "<nombre visible>",
    "slashCommands.setAUserSPowerLevel":
        "Establecer el nivel de poder de un usuario",
    "slashCommands.userServerLevel": "<@usuario:servidor> [nivel]",
    "slashCommands.resetAUserSPowerLevel":
        "Restablecer el nivel de poder de un usuario al predeterminado",
    "slashCommands.discardSession":
        "Usar una nueva clave de sala en tu próximo mensaje, si no pueden leer los tuyos",
    "slashCommands.usage": "Uso: /{name} {argHint}",
    "slashCommands.usage2": "Uso: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Conectado",
    "syncStatus.reconnecting": "Reconectando…",
    "syncStatus.connectionError": "Error de conexión",
    "syncStatus.offline": "Sin conexión",
    "syncStatus.connecting": "Conectando…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Acento",
    "themePalette.background": "Fondo",
    "themePalette.secondaryBackground": "Fondo secundario",
    "themePalette.tertiaryBackground": "Fondo terciario",
    "themePalette.hoverBackground": "Fondo al pasar el cursor",
    "themePalette.selectedBackground": "Fondo seleccionado",
    "themePalette.primaryText": "Texto principal",
    "themePalette.secondaryText": "Texto secundario",
    "themePalette.mutedText": "Texto atenuado",
    "themePalette.danger": "Peligro",
    "themePalette.positive": "Positivo",
    "themePalette.mentionHighlight": "Resaltado de menciones",
    "themePalette.link": "Enlace",
    "themePalette.warning": "Aviso",
    "themePalette.onlineStatus": "Estado en línea",
    "themePalette.idleStatus": "Estado ausente",
    "themePalette.doNotDisturbStatus": "Estado No molestar",
    "themePalette.offlineStatus": "Estado desconectado",
    "themePalette.divider": "Separador",
    "themePalette.spoilerBackground": "Fondo de spoiler",
    "themePalette.ownMessageBubble": "Burbuja de mis mensajes",
    "themePalette.primaryTextOnBackground": "Texto principal sobre el fondo",
    "themePalette.secondaryTextOnBackground": "Texto secundario sobre el fondo",
    "themePalette.mutedTextOnTertiaryBackground":
        "Texto atenuado sobre el fondo terciario",
    "themePalette.whiteTextOnAccentButtons":
        "Texto blanco sobre botones de acento",
    "themePalette.whiteTextOnDangerButtons":
        "Texto blanco sobre botones de peligro",
    "themePalette.whiteTextOnOwnBubble":
        "Texto blanco sobre la burbuja de mis mensajes",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (copia)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(sin vista previa)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "No tienes permiso para invitar a personas a esta sala.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Tu servidor base no tiene servidor de identidad, así que las invitaciones por correo no están disponibles.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Ayer a las {time}",
    "timeFormat.today": "Hoy",
    "timeFormat.yesterday": "Ayer",
    "timeFormat.separatorDatePattern": "EEEE, d 'de' MMMM 'de' yyyy",
    "timeFormat.monthDayPattern": "d MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Buscando actualizaciones…",
    "updateStatus.youReOnTheLatestVersion":
        "Tienes la última versión{versionSuffix}",
    "updateStatus.checkForUpdates": "Buscar actualizaciones",
    "updateStatus.updateAvailable": "Actualización disponible{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "La actualización{versionSuffix} no se instaló la última vez",
    "updateStatus.downloadInstall": "Descargar e instalar",
    "updateStatus.downloadingV": "Descargando v{version}",
    "updateStatus.downloadingUpdate": "Descargando la actualización",
    "updateStatus.updateReadyInstall":
        "Actualización lista{versionSuffix} - Instalar",
    "updateStatus.install": "Instalar",
    "updateStatus.updateReadyRestartToApply":
        "Actualización lista{versionSuffix} - reinicia para aplicarla",
    "updateStatus.restartToApply": "Reiniciar para aplicar",
    "updateStatus.reopenToApply":
        "Actualización instalada{versionSuffix}. Cierra Zam y vuelve a abrirlo para terminar",
    "updateStatus.updateReadyReloadToApply":
        "Actualización lista{versionSuffix} - recarga para aplicar",
    "updateStatus.reloadToApply": "Recargar para aplicar",
    "updateStatus.aNewVersionIsAvailable":
        "Hay una nueva versión disponible{versionSuffix}",
    "updateStatus.openReleasePage": "Abrir la página de la versión",
    "updateStatus.flatpakManualUpdate":
        "Actualización disponible{versionSuffix}. Instálala desde tu centro de software o con flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Actualización disponible{versionSuffix}. Necesita permisos nuevos, que Flatpak solo concede desde tu centro de software o con flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Actualización disponible{versionSuffix}. Se rechazaron las actualizaciones automáticas de Flatpak; instálala desde tu centro de software o con flatpak update",
    "updateStatus.flatpakNoPortal":
        "Actualización disponible{versionSuffix}. Esta versión de Flatpak no puede actualizar apps por sí sola; instálala desde tu centro de software o con flatpak update",
    "updateStatus.packageManagerUpdate":
        "Actualización disponible{versionSuffix}. Actualízala con {manager}",
    "updateStatus.updateCheckFailed": "No se pudieron buscar actualizaciones",
    "updateStatus.checkForUpdatesToInstallThe":
        "Busca actualizaciones para instalar la última versión.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} MB",
    "uploadLimits.kb": "{round} KB",
    "uploadLimits.exceedsTheServerSUploadLimit":
        '"{fileName}" supera el límite de subida del servidor de {formatByteLimit}',

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Solicitud de verificación enviada",
    "verificationMessage.waitingForThemToAccept": "Esperando a que acepte…",
    "verificationMessage.noLongerPending": "Ya no está pendiente",
    "verificationMessage.wantsToVerify": "{senderName} quiere verificar",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Compara los emojis para confirmar que de verdad es esa persona",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} ha enviado una solicitud de verificación",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Comprobando el cifrado…",
    "verificationStatus.encryptionUnavailable": "Cifrado no disponible",
    "verificationStatus.statusUnavailable": "Estado no disponible",
    "verificationStatus.verified": "Verificada",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Esta sesión está verificada y el cifrado está completamente configurado.",
    "verificationStatus.notSetUp": "Sin configurar",
    "verificationStatus.recoveryNotSetUp": "Recuperación no configurada",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Configura el cifrado para proteger tus mensajes en todos tus dispositivos.",
    "verificationStatus.setUp": "Configurar",
    "verificationStatus.encryptionSetupIncomplete":
        "Configuración del cifrado incompleta",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Esta sesión está verificada, pero la configuración del cifrado está incompleta.",
    "verificationStatus.finishSetup": "Terminar la configuración",
    "verificationStatus.unverified": "Sin verificar",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Esta sesión todavía no está verificada.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Enlace copiado",

    // src/routes/+page.svelte
    "rootPage.storageWipedSessionRecovered":
        "Tu navegador restableció el almacenamiento de Zam, probablemente porque el disco estaba lleno. Se recuperó tu sesión, pero algunos ajustes pueden haber vuelto a sus valores predeterminados.",
    "rootPage.storageWipedSessionRecovered.app":
        "El almacenamiento de Zam se restableció, probablemente porque el disco estaba lleno. Se recuperó tu sesión, pero algunos ajustes pueden haber vuelto a sus valores predeterminados.",
    "rootPage.sessionOpenInAnotherTab":
        "Esta sesión está abierta en otra pestaña. Esta pestaña continuará cuando aquella se cierre.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Esta sesión está abierta en otra ventana de Zam. Esta continuará cuando se cierre la otra.",
    "rootPage.failedToReconnectPleaseLogIn":
        "No se pudo volver a conectar. Inicia sesión de nuevo.",
    "rootPage.signedInButSyncingCouldNot":
        "Has iniciado sesión, pero no se pudo iniciar la sincronización. Inténtalo de nuevo.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Tu sesión ha caducado. Inicia sesión de nuevo.",

    // ownStatus
    "ownStatus.profileField": "campo del perfil {key}",
    "ownStatus.theServerStillHas": "El servidor todavía tiene: {leftovers}",
    "ownStatus.statusClearedButPresenceRemains":
        'Estado borrado, pero el servidor sigue mostrando el mensaje de presencia "{presenceLeft}". Probablemente lo ha establecido otra sesión de esta cuenta (otra aplicación o cliente): bórralo allí o cierra esa sesión.',
    // Not translated yet; shown in English.
    "callParticipantMenu.shareVolume": "Volumen de la pantalla compartida",
    "screenShareQualityChips.bitrateUpTo": "Hasta",
    "callParticipantMenu.muteShare": "Silenciar pantalla compartida",
    "screenShareQualityChips.bitrateCapHint":
        "Un límite, no un objetivo: la transmisión solo usa lo que la imagen necesita y tu conexión puede soportar, hasta este valor.",
    "screenShareQualityChips.bitrateAuto": "Automática",
    "screenShareQualityChips.bitrateAutoHint":
        "Sin límite: la transmisión envía lo que tu conexión admite en ese momento y reduce la velocidad cuando se llena o un espectador se retrasa.",
    "screenShareQualityChips.bitrateAutoNow":
        "Tu subida admite unos {upload} en este momento.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Tu subida se sigue en directo mientras envías vídeo.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Limitado a la velocidad de subida que introdujiste, {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Opcional. Introduce tu velocidad de subida para mantener la transmisión por debajo; déjalo vacío para seguir la conexión.",
    "screenShareQualityChips.uploadOverride": "Velocidad de subida (Mbps)",
    "screenShareQualityChips.uploadOverrideAuto": "Automática",
    "voiceAudioSettings.cannotWatch": "Vídeo que no puedo ver",
    "voiceAudioSettings.cannotWatchHint":
        "Elige los códecs que no muestran nada (o una imagen negra) en este dispositivo. Los demás participantes de la llamada te enviarán entonces H.264. Zam también los marca cuando llega una transmisión que nunca se decodifica.",
    "client.codecCouldNotBeDecoded":
        "Este dispositivo no puede decodificar vídeo {codec}. Se pedirá H.264 en su lugar.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Mensaje eliminado",
    "messageEmbed.inRoom": "en {room}",
    "messageEmbed.jumpToMessage": "Ir al mensaje enlazado:",

    // Rich presence: Discord restart and stand-in process
    "richPresence.hostNeedsPermission":
        "El sandbox de Flatpak no puede controlar otros programas. Para que Zam pueda hacerlo, ejecuta este comando y luego reinicia Zam:",
    "richPresence.viaScan": "Análisis de procesos",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Reproductor multimedia",
    "richPresence.viaPlugin": "Plugin",
    "richPresence.viaWidget": "Widget de Matrix",
    "richPresence.widgetsTitle": "Widgets de Matrix",
    "richPresence.widgetsToggle": "Compartir el widget que tienes abierto",
    "richPresence.widgetsHint": "Muestra el nombre del widget, nunca la sala",
    "richPresence.widget.details": "Usando un widget",
    "richPresence.media": "Informar de la reproducción multimedia",
    "richPresence.mediaHint":
        "Canciones y vídeos. Desactiva reproductores uno a uno abajo.",
    "richPresence.mediaFailed":
        "No se pudo leer la reproducción multimedia: {error}",
    "richPresence.fake": "Simular que Discord está en ejecución",
    "richPresence.fakeHint":
        "Algunas apps solo comparten si Discord parece abierto",
    "richPresence.fakeFailed": "No se pudo iniciar: {error}",
    "richPresence.discordFirst":
        "Discord se inició antes que Zam, así que las aplicaciones informan a Discord y Zam no las ve.",
    "richPresence.restartDiscord": "Reiniciar Discord",
    "richPresence.restartDiscordTitle": "¿Reiniciar Discord?",
    "richPresence.restartDiscordBody":
        "Discord se cerrará y volverá a abrirse, lo que termina cualquier llamada o transmisión en curso. Zam ocupa el primer lugar para que las aplicaciones le informen a él, y Zam reenvía a Discord lo que informan.",
    "richPresence.restartDiscordFailed":
        "No se pudo reiniciar Discord: {error}",
    "richPresence.autoRestart": "Reiniciar Discord automáticamente",
    "richPresence.autoRestartHint":
        "Una vez al abrir Zam. Corta llamadas o directos de Discord.",
    "gpuDebug.memoryReport": "Informe de memoria",
    "gpuDebug.memoryReportHint":
        "Desglosa la memoria que usan los procesos de Zam, incluida la memoria de vídeo del proceso de la GPU, según lo que la ocupa. Mide con la pantalla mostrando el problema y luego copia el informe en un informe de errores.",
    "gpuDebug.repaint": "Redibujar",
    "gpuDebug.repaintHint":
        "Redibuja la ventana si algo se ve mal. Las llamadas siguen.",
    "gpuDebug.memoryMeasure": "Medir",
    "gpuDebug.memoryMeasuring": "Midiendo…",
    "gpuDebug.memoryRecord": "Registrar la memoria a lo largo del tiempo",
    "gpuDebug.memoryRecordHint":
        "Sigue midiendo con los ajustes cerrados. Guarda un CSV.",
    "gpuDebug.memoryRecordInterval": "Intervalo",
    "gpuDebug.memoryRecordEvery": "Cada {seconds} s",
    "gpuDebug.memoryRecordStart": "Registrar",
    "gpuDebug.memoryRecordStop": "Detener",
    "gpuDebug.memoryRecordStatus": "{count} muestras en {elapsed}",
    "gpuDebug.memoryRecordCsv": "Guardar CSV",
    "richPresence.heading": "Rich Presence",
    "richPresence.share": "Compartir lo que estás haciendo",
    "richPresence.shareHint":
        "De apps de este equipo. Desactívalas una a una abajo.",
    "richPresence.arrpc": "Aplicaciones que usan Discord Rich Presence",
    "richPresence.arrpcHint": "Funciona mejor con Discord cerrado",
    "richPresence.scan": "Detectar juegos",
    "richPresence.scanHint":
        "Revisa los programas abiertos cada pocos segundos",
    "richPresence.scanNeedsPermission":
        "El sandbox de Flatpak no puede ver otros programas. Para que Zam pueda buscar juegos, ejecuta este comando y luego reinicia Zam:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "No se pudieron buscar juegos: {error}",
    "richPresence.socket": "También escuchando en {path}.",
    "richPresence.arrpcNeedsShare": "Activa primero la opción de compartir.",
    "richPresence.listening": "Escuchando aplicaciones en el puerto {port}.",
    "richPresence.listenFailed": "No se pudo empezar a escuchar: {error}",
    "richPresence.arrpcFailed": "No se pudo iniciar arRPC: {error}",
    "richPresence.publishFailed": "No se pudo actualizar tu perfil.",
    "richPresence.gameList":
        "Lista de juegos: {count} juegos, actualizada {when}",
    "richPresence.gameListDownloading":
        "Descargando la lista de juegos de Discord…",
    "richPresence.gameListFailed":
        "No se pudo descargar la lista de juegos: {error}",
    "richPresence.addedGames": "Juegos registrados",
    "richPresence.addedGamesHint":
        "Juegos, aplicaciones y reproductores multimedia detectados en ejecución, y programas que añades tú. Cada uno está permitido en tu perfil por defecto; desactiva los que no quieras. Los juegos solo se detectan mientras “Detectar juegos” está activado, y los reproductores multimedia solo mientras “Informar de la reproducción multimedia” está activado.",
    "richPresence.addGame": "Añadir un juego",
    "richPresence.pickProgram": "Elegir un programa en ejecución",
    "richPresence.searchPrograms": "Buscar programas en ejecución",
    "richPresence.noPrograms": "No se encontraron programas en ejecución.",
    "richPresence.gameName": "Nombre que se muestra en tu perfil",
    "richPresence.refreshPrograms": "Actualizar",
    "richPresence.lastPlayed": "Jugado por última vez {when}",
    "richPresence.neverPlayed": "Aún no jugado",
    "richPresence.apps": "Aplicaciones",
    "richPresence.noApps":
        "Ninguna aplicación ha informado de nada todavía. Las que lo hagan aparecerán aquí, permitidas salvo que las desactives.",
    "richPresence.allowApp": "Permitir {name}",
    "richPresence.forgetApp": "Olvidar {name}",
    "richPresence.forget": "Olvidar",
    "richPresence.viaDiscord": "Juego o Discord Rich Presence",
    "richPresence.viaMatrix": "Aplicación de Matrix",
    "richPresence.blocked": "Bloqueada",
    "richPresence.allowed": "Permitida",
    "richPresenceCard.playing": "Jugando a {name}",
    "richPresence.sharingTitle": "Se muestra en tu perfil",
    "richPresenceCard.listening": "Escuchando {name}",
    "richPresenceCard.elapsed": "{time} transcurrido",
    "richPresenceCard.remaining": "Quedan {time}",
    "richPresenceCard.openLinkTitle": "¿Abrir este enlace?",
    "richPresenceCard.openLinkBody":
        "{name} quiere abrir esta dirección en tu navegador:",
    "richPresenceCard.openidWarning":
        "Este enlace también lleva un token OpenID de tu cuenta de Matrix. El sitio puede usarlo para conocer tu ID de Matrix y tu servidor base, y verá tu dirección IP.",
    "richPresenceCard.open": "Abrir",
    "richPresenceCard.openFailed": "No se pudo obtener un token OpenID.",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Políticas de la sala",
    "roomInfo.policyServer": "Servidor de políticas: {server}",
    "roomInfo.aclBlocked": "Servidores bloqueados: {servers}",
    "roomInfo.aclOnly": "Solo estos servidores: {servers}",
    "roomInfo.aclNoneAllowed": "No se permite ningún servidor",
    "roomInfo.aclIpBlocked": "Servidores con dirección IP bloqueados",
    "roomList.clickAgainToLeaveLastMember":
        "Eres el único miembro, así que nadie podrá unirse cuando te vayas. Haz clic de nuevo para salir",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Eres el único miembro, así que nadie podrá unirse a este espacio cuando te vayas. Haz clic de nuevo para salir",
    "userProfileCard.editProfile": "Editar perfil",
    "composerActionsMenu.camera": "Cámara",
    "composerActionsMenu.recordVideo": "Grabar vídeo",
    "composerActionsMenu.photosAndVideos": "Fotos y vídeos",
    "composerActionsMenu.files": "Archivos",
    "composerActionsMenu.more": "Más acciones",
    "gallery.allowTitle": "Tus fotos, aquí mismo",
    "gallery.allowBody":
        "Permite el acceso a tus fotos y vídeos para adjuntarlos sin salir del chat.",
    "gallery.allow": "Permitir acceso",
    "gallery.openSettings": "Abrir ajustes",
    "gallery.limited": "Solo se muestran las fotos que elegiste.",
    "gallery.change": "Cambiar",
    "gallery.empty": "No hay fotos ni vídeos",
    "gallery.loadFailed": "No se pudieron cargar tus fotos",
    "gallery.readFailed": "No se pudo adjuntar {name}",
    "settingsSearch.richPresence": "Rich Presence",
    "messageActionsMenu.copyText": "Copiar texto del mensaje",
    "messageActionsMenu.textCopied": "Texto del mensaje copiado",
    "messageActionsMenu.couldnTCopyText":
        "No se pudo copiar el texto del mensaje",
    "roomSettings.readReceipts": "Confirmaciones de lectura",
    "roomSettings.readReceiptsRoomHelp":
        "Elige si otros miembros pueden ver qué mensajes has leído en esta sala.",
    "roomSettings.readReceiptsSpaceHelp":
        "Elige si otros miembros pueden ver qué mensajes has leído en este espacio y sus salas. La elección propia de una sala tiene prioridad.",
    "roomSettings.readReceiptsDefaultShare":
        "Según tus ajustes de privacidad, actualmente compartidas con otros",
    "roomSettings.readReceiptsDefaultHide":
        "Según tus ajustes de privacidad, actualmente ocultas a otros",
    "roomSettings.readReceiptsShare": "Compartir mis confirmaciones de lectura",
    "roomSettings.readReceiptsShareDesc":
        "Otros pueden ver qué mensajes has leído.",
    "roomSettings.readReceiptsHide": "Ocultar mis confirmaciones de lectura",
    "roomSettings.readReceiptsHideDesc":
        "Tu estado de no leídos sigue sincronizándose, pero otros no pueden ver lo que has leído.",
    "richPresence.steam": "Rich Presence de Steam",
    "richPresence.steamHint":
        "Muestra el juego de Steam que estás jugando junto con su estado de Rich Presence, como el mapa o el modo. Esto activa el puerto de depuración local de Steam, que solo escucha en este equipo. Steam debe reiniciarse una vez para que surta efecto.",
    "richPresence.steamConnected": "Conectado a Steam.",
    "richPresence.steamNeedsRestart":
        "El puerto de depuración de Steam aún no está abierto. Reinicia Steam para abrirlo.",
    "richPresence.steamNotRunning":
        "Steam no se está ejecutando. Inícialo y Zam se conectará automáticamente.",
    "richPresence.restartSteam": "Reiniciar Steam",
    "richPresence.restartSteamTitle": "¿Reiniciar Steam?",
    "richPresence.restartSteamBody":
        "Steam se cerrará y volverá a abrirse. Los juegos iniciados desde Steam también pueden cerrarse con él.",
    "richPresence.restartSteamFailed": "No se pudo reiniciar Steam: {error}",
    "richPresence.steamEnableFailed":
        "No se pudo activar el puerto de depuración de Steam: {error}",
    "richPresence.steamDisableFailed":
        "No se pudo desactivar el puerto de depuración de Steam: {error}",
    "richPresence.steamUacCancelled":
        "Windows pidió permiso de administrador y no se concedió, así que no se cambió nada.",
    "richPresence.steamFailed": "Error en Rich Presence de Steam: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining":
        "Esta llamada te conecta directamente con otras personas",
    "meshConsent.titleNewcomer":
        "Alguien en esta llamada solo puede ser alcanzado directamente",
    "meshConsent.noCallServer":
        "Tu servidor doméstico no tiene servidor de llamadas, así que tu audio, vídeo y uso compartido de pantalla van directamente desde tu dispositivo a cada persona de la llamada.",
    "meshConsent.someoneWithoutCallServer":
        "Alguien en esta llamada está en un servidor doméstico sin servidor de llamadas. Para oírle y verle, tu dispositivo se conecta directamente al suyo.",
    "meshConsent.ipVisible":
        "Tu servidor doméstico no tiene servidor de retransmisión (TURN), así que todas las personas con las que te conectes directamente pueden ver tu dirección IP, que puede revelar aproximadamente dónde estás.",
    "meshConsent.relayed":
        "La conexión pasa por el servidor de retransmisión de tu servidor doméstico: los demás ven su dirección, no tu dirección IP. Si la retransmisión no llega a alguien, te conectas directamente con esa persona, que verá tu dirección IP. Para evitarlo, activa «Exigir un servidor de retransmisión para llamadas entre pares» en los ajustes de Voz y vídeo.",
    "meshConsent.relayRequired":
        "«Exigir un servidor de retransmisión para llamadas entre pares» está activado, pero tu servidor doméstico no tiene servidor de retransmisión (TURN), así que no se puede conectar. Desactívalo en los ajustes de Voz y vídeo para conectarte directamente.",
    "meshConsent.titleFileTransfer":
        "Esta transferencia de archivos te conecta directamente con la otra persona",
    "meshConsent.fileTransferDirect":
        "Tu servidor doméstico o el de la otra persona no tiene servidor de llamadas, así que el archivo va directamente de un dispositivo al otro.",
    "meshConsent.join": "Unirse",
    "meshConsent.connectDirectly": "Conectar directamente",
    "meshConsent.joinWithoutThem": "Unirse sin ellos",
    "meshConsent.notNow": "Ahora no",
    "meshConsent.titlePluginPublish":
        "¿Unirte a esta llamada a través de {label}?",
    "meshConsent.titlePluginReceive": "Alguien en esta llamada usa {label}",
    "meshConsent.pluginPublish":
        "Tu audio, vídeo y pantalla compartida van por {label}, una forma de transportar llamadas que añade un plugin. Solo las personas cuyo Zam tenga el mismo plugin pueden oírte y verte.",
    "meshConsent.pluginReceive":
        "Alguien en esta llamada envía su audio y vídeo por {label}, que añade un plugin. Para oírle y verle, Zam también lo usa.",
    "meshConsent.pluginIpVisible":
        "Las personas a las que llegas por {label} pueden ver tu dirección IP, que puede revelar aproximadamente dónde estás.",
    "meshConsent.pluginIpHidden":
        "{label} no muestra tu dirección IP a las personas del otro lado.",
    "meshConsent.pluginThirdParty":
        "Los medios de tu llamada también pasan por {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Unirme sin él",
    "meshConsent.usePlugin": "Usar {label}",
    "voiceCall.pluginTransportGone":
        "{label} se detuvo, así que nadie en esta llamada te oye ni te ve hasta que vuelvas a unirte.",
    "voiceCall.pluginTransportFailed":
        "{label} no pudo iniciarse para esta llamada.",
    "voiceCall.meshNeedsTurn":
        "«Exigir un servidor de retransmisión para llamadas entre pares» está activado, pero tu servidor doméstico no tiene servidor de retransmisión (TURN). Desactívalo en los ajustes de Voz y vídeo para unirte.",
    "voiceAudioSettings.meshRelayOnly":
        "Exigir un servidor de retransmisión para llamadas entre pares",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Oculta tu IP a los demás. Sin relé, no hay conexión.",
    "voiceCall.meshPeerUnreachable":
        "Alguien en esta llamada solo es accesible directamente, pero se exige un servidor de retransmisión y tu servidor doméstico no tiene ninguno (TURN), así que no lo oirás.",
    "meshConsent.usePublicStun": "Usar un servidor STUN público.",
    "meshConsent.usePublicStunHint":
        "Tu servidor doméstico no tiene ningún servidor que ayude a las conexiones a través de los routers domésticos, así que la mayoría de las conexiones directas fallan sin uno. El servidor STUN de Cloudflare conocería tu dirección IP, pero nada sobre la llamada.",
    "voiceAudioSettings.meshPublicStun": "Usar un servidor STUN público",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare ve tu IP, nunca la llamada. Solo si tu servidor no tiene.",
    "settingsSearch.meshPublicStun": "Usar un servidor STUN público",
    "voiceCall.meshFailed":
        "No se pudo conectar directamente con {name}. Su red podría bloquearlo, o su servidor doméstico no ofrece ninguna forma de atravesar los routers domésticos.",
    "voiceCall.meshFailedNoServers":
        "No se pudo conectar directamente con {name}. Tu servidor doméstico no ofrece ningún servidor de retransmisión ni STUN, así que las conexiones a través de routers domésticos suelen fallar. Activar «Usar un servidor STUN público» en los ajustes de Voz y vídeo puede ayudar.",
    "settingsSearch.meshRelayOnly":
        "Exigir un servidor de retransmisión para llamadas entre pares",
    "messageActionsMenu.viewEditHistory": "Ver historial de ediciones",
    "roomSettingsNav.audit": "Registro de auditoría",
    "editHistory.title": "Historial de ediciones",
    "editHistory.open": "Ver historial de ediciones",
    "editHistory.current": "Actual",
    "editHistory.original": "Original",
    "editHistory.loading": "Cargando historial de ediciones…",
    "editHistory.loadFailed": "No se pudo cargar el historial de ediciones",
    "editHistory.empty":
        "No hay historial de ediciones disponible para este mensaje.",
    "editHistory.undecryptable": "No se pudo descifrar esta versión.",
    "editHistory.noText": "Esta versión no tiene texto.",
    "editHistory.originalNotLoaded": "El mensaje original no está cargado.",
    "nicknameSection.title": "Apodo",
    "nicknameSection.label": "Tu apodo",
    "nicknameSection.hint":
        "Se muestra en lugar de tu nombre visible solo en esta sala. Déjalo vacío para usar tu nombre global.",
    "nicknameSection.spaceHint":
        "Se aplica a este espacio y a todas las salas y subespacios a los que te hayas unido. Déjalo vacío para usar tu nombre global.",
    "nicknameSection.save": "Guardar",
    "nicknameSection.reset": "Restablecer",
    "nicknameSection.saving": "Guardando…",
    "nicknameSection.saved": "Guardado",
    "nicknameSection.saveFailed": "No se pudo guardar tu apodo.",
    "nicknameSection.notJoined": "No estás en esta sala.",
    "nicknameSection.partialFailure":
        "No se pudieron actualizar {failed} de {total} salas.",
    "auditLog.intro":
        "Cambios en los miembros, la moderación y la configuración de esta sala, del más reciente al más antiguo.",
    "auditLog.introSpace":
        "Cambios en los miembros, la moderación y la configuración de este espacio, del más reciente al más antiguo.",
    "auditLog.filtersLabel": "Filtrar el registro de auditoría",
    "auditLog.filter.all": "Todo",
    "auditLog.filter.moderation": "Moderación",
    "auditLog.filter.members": "Miembros",
    "auditLog.filter.settings": "Configuración",
    "auditLog.loading": "Cargando historial…",
    "auditLog.loadingMore": "Cargando…",
    "auditLog.loadMore": "Cargar más",
    "auditLog.loadFailed": "No se pudo cargar el registro de auditoría.",
    "auditLog.retry": "Reintentar",
    "auditLog.empty": "No hay nada que mostrar con este filtro.",
    "auditLog.reason": "Motivo: {reason}",
    "auditLog.member.join": "{actor} se ha unido a la sala",
    "auditLog.member.leave": "{actor} ha salido de la sala",
    "auditLog.member.kick": "{actor} ha expulsado a {target}",
    "auditLog.member.ban": "{actor} ha vetado a {target}",
    "auditLog.member.unban": "{actor} ha levantado el veto a {target}",
    "auditLog.member.invite": "{actor} ha invitado a {target}",
    "auditLog.member.inviteRejected": "{actor} ha rechazado una invitación",
    "auditLog.member.inviteRetracted":
        "{actor} ha retirado la invitación a {target}",
    "auditLog.member.knock": "{actor} ha pedido unirse",
    "auditLog.member.displayname":
        "{actor} ha cambiado su nombre visible a {value}",
    "auditLog.member.displaynameChanged":
        "{actor} ha cambiado su nombre visible de {detail} a {value}",
    "auditLog.member.displaynameRemoved":
        "{actor} ha eliminado su nombre visible",
    "auditLog.member.avatar": "{actor} ha cambiado su avatar",
    "auditLog.power.user":
        "{actor} ha cambiado el nivel de permiso de {target} de {detail} a {value}",
    "auditLog.power.defaults":
        "{actor} ha cambiado los niveles de permiso predeterminados o por acción",
    "auditLog.acl": "{actor} ha cambiado la lista de acceso del servidor",
    "auditLog.redaction": "{actor} ha eliminado un mensaje",
    "auditLog.settings.name":
        "{actor} ha cambiado el nombre de la sala a {value}",
    "auditLog.settings.nameChanged":
        "{actor} ha cambiado el nombre de la sala de {detail} a {value}",
    "auditLog.settings.nameRemoved":
        "{actor} ha eliminado el nombre de la sala",
    "auditLog.settings.topic": "{actor} ha cambiado el tema",
    "auditLog.settings.avatar": "{actor} ha cambiado el avatar de la sala",
    "auditLog.settings.avatarRemoved":
        "{actor} ha eliminado el avatar de la sala",
    "auditLog.settings.joinRules":
        "{actor} ha cambiado la regla de acceso a {value}",
    "auditLog.settings.historyVisibility":
        "{actor} ha cambiado la visibilidad del historial a {value}",
    "auditLog.settings.guestAccess":
        "{actor} ha cambiado el acceso de invitados a {value}",
    "auditLog.settings.encryption":
        "{actor} ha activado el cifrado de extremo a extremo",
    "auditLog.settings.pinned": "{actor} ha cambiado los mensajes fijados",
    "auditLog.settings.canonicalAlias":
        "{actor} ha cambiado la dirección principal a {value}",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} ha eliminado la dirección principal",
    "auditLog.settings.tombstone": "{actor} ha actualizado la sala a {value}",
    "auditLog.settings.spaceChildAdded":
        "{actor} ha añadido {target} a este espacio",
    "auditLog.settings.spaceChildRemoved":
        "{actor} ha quitado {target} de este espacio",
    "auditLog.settings.spaceParentAdded":
        "{actor} ha añadido este espacio a {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} ha quitado este espacio de {target}",
    "inviteBlocking.blockAllInvites": "Bloquear todas las invitaciones",
    "inviteBlocking.blockAllInvitesHintServer": "Tu servidor las rechaza",
    "inviteBlocking.blockAllInvitesHintClient":
        "Esta app las oculta. Siguen llegando a tu servidor.",
    "inviteBlocking.hiddenNote":
        "Las invitaciones están bloqueadas. {count} ocultas.",
    "inviteBlocking.showingAnyway":
        "Las invitaciones están bloqueadas. Mostrándolas de todos modos.",
    "inviteBlocking.showAnyway": "Mostrar de todos modos",
    "inviteBlocking.hide": "Ocultar",
    "inviteBlocking.couldNotSave":
        "No se pudo cambiar la configuración de invitaciones. Inténtalo de nuevo.",
    "inviteBlocking.userNotAccepting": "{user} no acepta invitaciones",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Widgets",
    "roomHeaderMenu.widgets": "Widgets",
    "slashCommands.addAWidgetToThisRoom": "Añadir un widget a esta sala",
    "widgets.panelTitle": "Widgets",
    "widgets.add": "Añadir widget",
    "widgets.empty": "No hay widgets en esta sala.",
    "widgets.liveGames": "Partidas en curso",
    "widgets.liveGamesCount":
        "{count, plural, one {# partida en curso} other {# partidas en curso}}",
    "widgets.watchGame": "Ver",
    "widgets.openGame": "Abrir",
    "widgets.gameActive": "Activa {time}",
    "widgets.gameStarted": "Iniciada {time}",
    "widgets.back": "Volver a los widgets",
    "widgets.resizePanel": "Cambiar el tamaño del panel de widgets",
    "widgets.close": "Cerrar widgets",
    "widgets.openInBrowser": "Abrir en el navegador",
    "widgets.remove": "Quitar",
    "widgets.confirmRemove": "¿Quitar {name} de esta sala?",
    "widgets.confirmRemoveButton": "Sí, quitar",
    "widgets.removeFailed": "No se pudo quitar el widget",
    "widgets.fullscreen": "Pantalla completa",
    "widgets.exitFullscreen": "Salir de pantalla completa",
    "widgets.popOut": "Abrir en una ventana",
    "widgets.pictureInPicture": "Imagen en imagen",
    "widgets.inOtherWindow": "Este widget está abierto en otra ventana.",
    "widgets.bringBack": "Traer de vuelta",
    "widgets.focusWindow": "Enfocar ventana",
    "widgets.returnToPanel": "Volver al panel",
    "widgets.windowBlocked":
        "No se pudo abrir una ventana para este widget. Permite las ventanas emergentes e inténtalo de nuevo.",
    "widgets.unsafeUrl":
        "La dirección de este widget no está permitida, así que no se ha cargado.",
    "widgets.unavailable": "Vuelve a iniciar sesión para abrir este widget.",
    "widgets.modal.fallbackTitle": "Widget",
    "widgets.capabilities.title": "{widget} solicita permisos",
    "widgets.capabilities.remember": "Recordar mi elección",
    "widgets.capabilities.approve": "Permitir",
    "widgets.capabilities.deny": "Denegar",
    "widgets.perm.sendMessages.title": "Enviar mensajes como tú",
    "widgets.perm.sendMessages.description":
        "Publicar en esta sala con tu nombre.",
    "widgets.perm.changeRoom.title": "Cambiar datos de la sala",
    "widgets.perm.changeRoom.description":
        "Escribir el estado de la sala, como los ajustes o los datos guardados del widget. Todos en la sala pueden verlo.",
    "widgets.perm.otherRooms.title": "Ver tus otras salas",
    "widgets.perm.otherRooms.description":
        "Leer mensajes de salas distintas a esta.",
    "widgets.perm.deviceMessages.title":
        "Enviar mensajes privados a dispositivos",
    "widgets.perm.deviceMessages.description":
        "Intercambiar mensajes directamente con los dispositivos de las personas, fuera de la sala.",
    "widgets.perm.readRoom.title": "Ver esta sala",
    "widgets.perm.readRoom.description":
        "Leer mensajes, detalles de la sala y actualizaciones en directo de esta sala.",
    "widgets.perm.liveSessions.title": "Ejecutar sesiones en directo",
    "widgets.perm.liveSessions.description":
        "Mantener una sesión en directo con otros, como una llamada o un tablero compartido.",
    "widgets.perm.liveConnection.title":
        "Unirse a llamadas y sesiones en directo",
    "widgets.perm.liveConnection.description":
        "Obtener acceso al servidor de llamadas de tu servidor doméstico como tú, para unirte a llamadas o intercambiar datos en directo en las salas en las que estás.",
    "widgets.perm.stayOpen.title": "Permanecer en pantalla",
    "widgets.perm.stayOpen.description":
        "Seguir funcionando mientras usas otras salas, o llevarte a otra sala.",
    "widgets.perm.files.title": "Subir y descargar archivos",
    "widgets.perm.files.description":
        "Usar el almacenamiento de archivos de tu servidor.",
    "widgets.perm.people.title": "Buscar personas",
    "widgets.perm.people.description":
        "Buscar usuarios en el directorio de tu servidor.",
    "widgets.perm.other.title": "Otros permisos",
    "widgets.perm.other.description":
        "Permisos que no encajan en ninguna otra categoría.",
    "widgets.perm.details": "Detalles",
    "widgets.perm.sensitive": "Sensible",
    "widgets.capabilities.wantsTo": "{host} quiere:",
    "widgets.capabilities.approveSelected": "Permitir seleccionados",
    "widgets.consent.title": "¿Abrir {widget}?",
    "widgets.consent.addedBy": "Añadido por {user}",
    "widgets.consent.shares":
        "Al abrirlo se comparten tu ID de usuario, tu nombre, tu avatar y el ID de esta sala con {host}. No puede leer ni cambiar nada más hasta que lo permitas.",
    "widgets.consent.open": "Abrir widget",
    "widgets.consent.once": "Solo esta vez",
    "widgets.consent.media": "Permitir cámara, micrófono y compartir pantalla",
    "widgets.origin.title": "¿Cargar {widget}?",
    "widgets.origin.from": "Este widget se carga desde:",
    "widgets.origin.warning":
        "Al cargarlo, tu navegador se conecta directamente con {host}. Ese sitio puede ver tu dirección IP y tu navegador, puede mostrar cualquier cosa, y Zam no lo verifica.",
    "widgets.origin.warning.app":
        "Al cargarlo, tu dispositivo se conecta directamente con {host}. Ese sitio puede ver tu dirección IP y tu tipo de dispositivo, puede mostrar cualquier cosa, y Zam no lo verifica.",
    "widgets.origin.sendsUserId":
        "Esta dirección también incluye tu ID de Matrix, que se envía a {host}.",
    "widgets.origin.load": "Cargar widget",
    "widgets.origin.cancel": "Cancelar",
    "widgets.origin.declined": "Este widget no está cargado.",
    "widgets.origin.review": "Revisar de nuevo",
    "widgets.permissions.button": "Permisos",
    "widgets.permissions.title": "Permisos de {widget}",
    "widgets.permissions.allowed": "Permitidos",
    "widgets.permissions.denied": "Denegados",
    "widgets.permissions.none": "Todavía no se te ha pedido nada.",
    "widgets.permissions.identity": "Confirmar tu ID de Matrix",
    "widgets.permissions.reset": "Restablecer permisos",
    "widgets.permissions.resetDone":
        "Permisos restablecidos. El widget volverá a preguntar.",
    "widgets.permissions.resetHint":
        "Recarga el widget y vuelve a preguntar la próxima vez que lo necesite.",
    "widgets.permissions.media": "Cámara, micrófono y compartir pantalla",
    "widgets.permissions.mediaHint":
        "El widget se recarga cuando cambias esta opción.",
    "widgets.openId.title": "{widget} quiere verificarte",
    "widgets.openId.description":
        "{host} quiere confirmar tu ID de usuario de Matrix. Recibirá un token de corta duración que puede comprobar con tu servidor.",
    "widgets.addDialog.title": "Añadir widget",
    "widgets.addDialog.name": "Nombre",
    "widgets.addDialog.url": "URL del widget",
    "widgets.addDialog.urlInvalid":
        "Introduce una dirección http:// o https://.",
    "widgets.addDialog.add": "Añadir",
    "widgets.addDialog.added": "Widget añadido",
    "widgets.addDialog.failed": "No se pudo añadir el widget",
    "widgets.bundle.loadFailed": "No se pudo cargar este widget.",
    "widgets.jitsi.loginFailed":
        "No se pudo iniciar sesión en el servidor de Jitsi. Necesita tu identidad de Matrix para dejarte entrar.",
    "widgets.bundle.storedInRoom":
        "Un archivo de widget guardado en esta sala.",
    "widgets.bundle.added": "Widget añadido a esta sala",
    "widgets.bundle.addFailed": "No se pudo añadir este archivo como widget.",
    "widgets.bundle.addAsWidget": "Añadir como widget",
    "widgets.bundle.upload": "Subir archivo HTML",
    "widgets.bundle.helper":
        "Un solo archivo HTML, guardado cifrado en esta sala y ejecutado aislado de Zam.",
    "widgets.bundle.updateTo": "Actualizar a {version}",
    "widgets.bundle.updating": "Actualizando…",
    "widgets.bundle.updated": "Widget actualizado",
    "widgets.bundle.updateFailed": "No se pudo actualizar este widget.",
    "widgets.bundle.upToDate": "Este widget ya está actualizado.",
    "widgets.bundle.notHtml": "Elige un archivo HTML (.html o .htm).",
    "widgets.slash.noPermission":
        "No tienes permiso para añadir widgets a esta sala.",
    "widgets.slash.invalidUrl":
        "Introduce una dirección de widget http:// o https://.",
    "widgets.cap.alwaysOnScreen":
        "Mantenerse abierto mientras usas otras salas",
    "widgets.cap.screenshot": "Hacer capturas de pantalla del widget",
    "widgets.cap.navigate": "Mover Zam a otras salas",
    "widgets.cap.requiresClient": "Requerir un cliente de Matrix",
    "widgets.cap.userDirectory": "Buscar en el directorio de usuarios",
    "widgets.cap.uploadFile": "Subir archivos",
    "widgets.cap.downloadFile": "Descargar archivos",
    "widgets.cap.timelineAll": "Leer los mensajes de todas las salas",
    "widgets.cap.timelineRoom": "Leer los mensajes de la sala {roomName}",
    "widgets.cap.sendState":
        "Enviar estado de sala de tipo {eventType} con la clave {stateKey}",
    "widgets.cap.sendStateAny":
        "Enviar cualquier estado de sala de tipo {eventType}",
    "widgets.cap.receiveState":
        "Recibir estado de sala de tipo {eventType} con la clave {stateKey}",
    "widgets.cap.receiveStateAny":
        "Recibir cualquier estado de sala de tipo {eventType}",
    "widgets.cap.sendStateEmpty":
        "Enviar el estado de sala {eventType} con una clave de estado vacía",
    "widgets.cap.receiveStateEmpty":
        "Recibir el estado de sala {eventType} con una clave de estado vacía",
    "widgets.cap.sendEvent": "Enviar eventos de tipo {eventType}",
    "widgets.cap.sendMessage": "Enviar mensajes de tipo {msgtype}",
    "widgets.cap.receiveEvent": "Recibir eventos de tipo {eventType}",
    "widgets.cap.receiveMessage": "Recibir mensajes de tipo {msgtype}",
    "widgets.cap.sendEmptyMessage": "Enviar mensajes con un msgtype vacío",
    "widgets.cap.receiveEmptyMessage": "Recibir mensajes con un msgtype vacío",
    "widgets.cap.sendToDevice":
        "Enviar mensajes de dispositivo de tipo {eventType}",
    "widgets.cap.receiveToDevice":
        "Recibir mensajes de dispositivo de tipo {eventType}",
    "widgets.cap.unknown": "Permiso desconocido: {capability}",
    "widgets.cap.sendDelayed":
        "Enviar eventos que se entregan más tarde o cuando sales",
    "widgets.cap.updateDelayed":
        "Cancelar, retrasar o enviar sus eventos programados",
    "widgets.cap.sendSticky":
        "Enviar eventos que siguen vigentes durante un tiempo",
    "widgets.cap.receiveSticky":
        "Recibir eventos que siguen vigentes durante un tiempo",
    "widgets.cap.rtcTransports":
        "Consultar el servidor de llamadas de tu servidor",
    "widgets.cap.rtcLivekitGetToken":
        "Obtener tokens de acceso al servidor de llamadas como tú",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Dejar que tu servidor doméstico gestione la salida de una llamada si te desconectas",
    "widgets.cap.sticker": "Enviar stickers en esta sala",
    "widgets.cap.receiveAccountData":
        "Leer los datos de cuenta de la sala de tipo {eventType}",
    "widgets.unsupportedCapabilities":
        "{widget} necesita funciones que Zam aún no admite, así que puede que no funcione: {features}",
    "scheduledMessages.cannotEncrypt":
        "No se pudo cifrar este mensaje para programarlo.",
    "scheduledMessages.tooFarAheadDays":
        "Esa fecha está más lejos de lo que permite este servidor. El límite es de {days} días.",
    "scheduledMessages.tooFarAhead":
        "Esa fecha está más lejos de lo que permite este servidor.",
    "composerActionsMenu.scheduleMessage": "Programar mensaje",
    "schedulePicker.title": "Programar mensaje",
    "schedulePicker.inOneHour": "En una hora",
    "schedulePicker.thisEvening": "Esta noche",
    "schedulePicker.tomorrowMorning": "Mañana por la mañana",
    "schedulePicker.mondayMorning": "El lunes por la mañana",
    "schedulePicker.customTime": "Elige fecha y hora",
    "schedulePicker.setTime": "Establecer hora",
    "messageInput.scheduledFor": "Programado para {when}",
    "messageInput.cancelSchedule": "Cancelar programación",
    "messageInput.scheduleSend": "Programar mensaje",
    "messageInput.cannotScheduleAttachments":
        "Los mensajes programados no pueden incluir archivos adjuntos. Envíalos ahora o quítalos para programar solo el texto.",
    "messageInput.roomNotLoadedYet":
        "Esta sala aún no ha terminado de cargar. Hasta entonces solo se puede enviar texto sin formato.",
    "messageInput.messageScheduled": "Mensaje programado para {when}",
    "messageInput.failedToSchedule": "No se pudo programar el mensaje",
    "scheduledMessages.count":
        "{count, plural, one {# mensaje programado} other {# mensajes programados}}",
    "scheduledMessages.encryptedPreview": "Mensaje cifrado",
    "scheduledMessages.sendNow": "Enviar ahora",
    "scheduledMessages.cancel": "Cancelar",
    "scheduledMessages.confirmCancel": "Confirmar cancelación",
    "scheduledMessages.actionFailed":
        "No se pudo actualizar el mensaje programado",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Plugins",
    "pluginsSettings.tabThemes": "Temas",
    "pluginsSettings.tabWidgets": "Widgets",
    "pluginsSettings.noThemesInThisRepoYet":
        "Este repositorio aún no tiene temas.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "Este repositorio aún no tiene widgets.",
    "pluginsSettings.noRoomsToAddWidget":
        "No puedes añadir widgets a ninguna sala en la que estés.",
    "pluginsSettings.addWidgetToRoom": "Sala para {name}",
    "pluginsSettings.chooseRoom": "Elige una sala",
    "pluginsSettings.addToRoom": "Añadir a la sala",
    "pluginsSettings.widgetAdded": "{name} añadido a la sala.",
    "pluginsSettings.widgetAddFailed": "No se pudo añadir el widget.",
    "widgets.repos.title": "Desde repositorios",
    "widgets.repos.loading": "Cargando widgets...",
    "widgets.repos.empty": "No hay widgets en tus repositorios de plugins.",
    "widgets.repos.addFailed": "No se pudo añadir el widget.",
    "widgetRepo.indexFetchFailed":
        "No se pudo leer el índice del repositorio (HTTP {status}).",
    "widgetRepo.notFound": "Ese widget ya no está en el repositorio.",
    "widgetRepo.fetchFailed": "No se pudo descargar el widget (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "El archivo descargado no coincide con el índice del repositorio.",
    "widgetRepo.checksumMismatch":
        "El archivo descargado no coincide con su suma de comprobación publicada.",
    "widgetLaunch.open": "Abrir widget",
    "widgetLaunch.notInRoom":
        "Esta sala no tiene el widget que abre este mensaje.",
    "widgetLaunch.notInRepos":
        "Esta sala no tiene el widget que abre este mensaje, y no está en tus repositorios de plugins.",
    "widgetLaunch.addTitle": "¿Añadir {name}?",
    "widgetLaunch.addBody":
        "Este mensaje abre el widget {name}, que esta sala no tiene. ¿Añadirlo desde {repo}? Todos en la sala lo verán.",
    "widgetLaunch.add": "Añadir y abrir",
    "widgetLaunch.adding": "Añadiendo...",
    "widgetLaunch.addFailed": "No se pudo añadir el widget.",
    "stickerAttachment.dropHintDesktop":
        "Suelta sobre un mensaje para pegarlo · Rueda para girar · Mayús+Rueda para cambiar tamaño · Esc para cancelar",
    "stickerAttachment.dropHintTouch": "Suelta sobre un mensaje para pegarlo",
    "stickerAttachment.pickerDragTip":
        "Haz clic para enviar o arrastra sobre un mensaje",
    "stickerAttachment.pickerDragTipTouch":
        "Toca para enviar o mantén pulsado y arrastra sobre un mensaje",
    "stickerAttachment.stuckBy": "Pegado por {name}",
    "stickerAttachment.remove": "Quitar sticker",
    "stickerAttachment.hideOnMessage": "Ocultar stickers",
    "stickerAttachment.hideSender": "Ocultar todos los stickers de {name}",
    "stickerAttachment.senderHidden": "Los stickers de {name} están ocultos",
    "stickerAttachment.undo": "Deshacer",
    "stickerAttachment.showCount":
        "{count, plural, one {Mostrar # sticker} other {Mostrar # stickers}}",
    "stickerAttachment.couldNotStick": "No se pudo pegar el sticker",
    "stickerAttachment.couldNotRemove": "No se pudo quitar el sticker",
    "stickerAttachment.stickerAlt": "Sticker: {name}",
    "stickerAttachment.attachedStickers": "Stickers pegados",
    "stickerAttachment.move": "Mover",
    "stickerAttachment.moveHintDesktop":
        "Haz clic en un mensaje para colocar · Rueda para rotar · Mayús+Rueda para redimensionar · Esc para cancelar",
    "stickerAttachment.moveHintTouch":
        "Toca o arrastra sobre un mensaje para colocar",
    "stickerAttachment.couldNotMove": "No se pudo mover el sticker",
    "common.sounds": "Sonidos",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Aún no hay sonidos. Añade algunos en Ajustes para enviarlos aquí.",
    "soundPicker.preview": "Escuchar {name}",
    "soundPicker.send": "Enviar {name}",
    "soundPicker.sendFailed": "No se pudo enviar ese sonido.",
    "soundMessage.label": "Sonido",
    "soundMessage.play": "Reproducir {name}",
    "soundMessage.stop": "Detener {name}",
    "soundMessage.addToMine": "Añadir {name} a mis sonidos",
    "soundMessage.alreadyMine": "Ya está en tus sonidos",
    "soundMessage.added": "Se añadió {name} a tus sonidos.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Descargar historial de salas en segundo plano",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "La búsqueda acaba antes. En Android, solo al cargar.",
    "messageSearchPanel.searchingOtherDevice":
        "Buscando en otro dispositivo...",
    "messageSearchPanel.searchedOtherDevice": "Buscado en otro dispositivo",
    "messageSearchPanel.includesOtherDevice":
        "Incluye resultados de otro dispositivo",
    "messageSearchPanel.noOtherDevice":
        "La indexación local está desactivada y ningún otro dispositivo verificado respondió, así que no se pudieron buscar los mensajes cifrados.",
    "quickActions.createSubspace": "Crear subespacio",
    "quickActions.createSubspaceInNamedSpace": "Crear subespacio en {name}",
    "quickActions.createRoomInNamedSpace": "Crear sala en {name}",
    "quickActions.subspaceHint":
        "Agrupa salas como una categoría colapsable dentro de este espacio.",
    "quickActions.subspaceName": "Nombre del subespacio",
    "quickActions.mySubspace": "Mi subespacio",
    "spaceSidebar.createSubspace": "Crear subespacio",
    "roomList.createRoomInSubspace": "Crear sala en el subespacio",
    "notificationSettings.iosPushCustomHostWarning":
        "El relay predeterminado de Zam solo reenvía a bark.crafty.moe, api.day.app y ntfy.sh. Los hosts personalizados requieren un relay propio con allow_arbitrary_hosts habilitado, o la entrega fallará en silencio.",
    "notificationSettings.iosPushPwaRefresh": "Actualizar estado",
    "notificationSettings.iosPushPwaChecking": "Comprobando...",
    "notificationSettings.iosPushPwaStep1":
        "Abre el enlace de configuración en Safari, toca Compartir y elige Añadir a pantalla de inicio.",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push conectado ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Esperando a que inicies sesión en Zam Push desde tu pantalla de inicio.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Verifica Zam Push tras iniciar sesión para que pueda descifrar las vistas previas.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Dispositivo Zam Push verificado para mensajes cifrados.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Verifica este dispositivo Zam Push para descifrar las vistas previas.",
    "notificationSettings.iosPushPwaVerifyButton": "Verificar dispositivo",
    // Image editor and pack image creator
    "imageEditor.title": "Editar foto",
    "imageEditor.cropArea": "Área de recorte",
    "imageEditor.rotateLeft": "Girar a la izquierda",
    "imageEditor.rotateRight": "Girar a la derecha",
    "imageEditor.flip": "Voltear",
    "imageEditor.free": "Libre",
    "imageEditor.original": "Original",
    "imageEditor.square": "Cuadrado",
    "imageEditor.reset": "Restablecer",
    "imageEditor.openFailed": "No se pudo abrir esta imagen.",
    "imageEditor.saveFailed": "No se pudo guardar la imagen editada.",
    "imageEditor.edit": "Recortar y girar",
    "packImageCreator.createEmoji": "Crear emoji",
    "packImageCreator.createSticker": "Crear sticker",
    "packImageCreator.changeImage": "Cambiar imagen",
    "packImageCreator.addTo": "Añadir a",
    "packImageCreator.myEmojis": "Mis emojis",
    "packImageCreator.myStickers": "Mis stickers",
    "packImageCreator.name": "Nombre",
    "packImageCreator.animatedHint":
        "Las imágenes animadas se añaden tal cual, sin recortar.",
    "packImageCreator.created": ":{name}: se ha añadido.",
    "packImageCreator.create": "Crear",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: es };

export default catalogue;
