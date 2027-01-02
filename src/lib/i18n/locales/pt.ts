// Portuguese (Brazil) (pt). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { ptBR } from "date-fns/locale/pt-BR";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Mostrar pré-visualizações de mídia",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Mostra imagens, vídeos e pré-visualizações de links nas mensagens.",
    "messagesMediaSettings.mediaPreviewsAlways": "Sempre",
    "messagesMediaSettings.mediaPreviewsPrivate": "Somente em salas privadas",
    "messagesMediaSettings.mediaPreviewsNever": "Nunca",
    "messagesMediaSettings.inviteAvatars": "Mostrar avatares em convites",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Mostra o avatar de uma sala para a qual você foi convidado.",
    "settingsSearch.mediaPreviews": "Mostrar pré-visualizações de mídia",
    "settingsSearch.inviteAvatars": "Mostrar avatares em convites",
    "roomSettings.mediaPreviews": "Pré-visualizações de mídia",
    "roomSettings.mediaPreviewsDefault": "Usar o padrão ({label})",
    "mediaPreview.saveFailed":
        "Não foi possível salvar a configuração de pré-visualização de mídia",
    "mediaPreview.hidden": "Mídia oculta",
    "mediaPreview.show": "Mostrar mídia",
    "mediaPreview.hiddenInvite": "Avatar do convite oculto",

    // Shared
    "common.turnOffCamera": "Desativar câmera",
    "common.turnOnCamera": "Ativar câmera",
    "common.stopSharing": "Parar de compartilhar",
    "common.changeShareSource": "Alterar o que você está compartilhando",
    "common.screenShareOptions": "Opções de compartilhamento de tela",
    "common.shareYourScreen": "Compartilhar sua tela",
    "fileShare.shareAFile": "Compartilhar um arquivo",
    "fileShare.controls": "Controles do arquivo compartilhado",
    "fileShare.play": "Reproduzir",
    "fileShare.pause": "Pausar",
    "fileShare.seek": "Posição",
    "fileShare.localVolume": "Seu volume (não é enviado para a chamada)",
    "fileShare.cannotPlay":
        "Não foi possível reproduzir este arquivo, então ele não foi compartilhado.",
    "common.joining": "Entrando…",
    "common.join": "Entrar",
    "common.back": "Voltar",
    "common.deleteNamed": 'Excluir "{name}"?',
    "common.closeDialog": "Fechar caixa de diálogo",
    "common.settings": "Configurações",
    "common.searchResults": "Resultados da pesquisa",
    "common.default": "Padrão",
    "common.mute": "Silenciar",
    "common.saving": "Salvando…",
    "common.unblock": "Desbloquear",
    "common.block": "Bloquear",
    "common.ignore": "Ignorar",
    "common.stopIgnoring": "Deixar de ignorar",
    "common.closeMenu": "Fechar menu",
    "common.openRoomList": "Abrir lista de salas",
    "common.uploading": "Enviando…",
    "common.uploadImage": "Enviar imagem",
    "common.emoji": "Emoji",
    "common.decline": "Recusar",
    "common.invitePeople": "Convidar pessoas",
    "common.close": "Fechar",
    "common.cancel": "Cancelar",
    "common.loading": "Carregando…",
    "common.loadMore": "Carregar mais",
    "common.notifications": "Notificações",
    "common.save": "Salvar",
    "common.rename": "Renomear",
    "common.nameTaken": "Esse nome já é usado neste pacote.",
    "common.renameFailed": "Não foi possível renomear.",
    "common.topic": "Tópico",
    "common.videoRoom": "Sala de vídeo",
    "common.reasonOptional": "Motivo (opcional)",
    "common.actions": "Ações",
    "common.copy": "Copiar",
    "common.remove": "Remover",
    "common.add": "Adicionar",
    "common.starting": "Iniciando…",
    "common.verify": "Verificar",
    "common.removeFromFavourites": "Remover dos favoritos",
    "common.addToFavourites": "Adicionar aos favoritos",
    "common.stickers": "Figurinhas",
    "common.retry": "Tentar novamente",
    "common.delete": "Excluir",
    "common.checking": "Verificando…",
    "common.gifs": "GIFs",
    "common.dragOrUseArrowKeysTo": "Arraste ou use as setas para redimensionar",
    "common.resizePicker": "Redimensionar seletor",
    "common.noResults": "Nenhum resultado",
    "common.memberCount": "{count, plural, one {# membro} other {# membros}}",
    "common.replyCount":
        "{count, plural, one {# resposta} other {# respostas}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Atualizações automáticas",
    "aboutSettings.updateOnMetered": "Atualizar em conexões limitadas",
    "aboutSettings.updateOnMeteredHint":
        "Downloads automáticos também em dados móveis",
    "aboutSettings.version": "Versão",
    "aboutSettings.currentVersionV": "Versão atual v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Verificar atualizações",
    "aboutSettings.autoUpdateHint":
        "Baixar e instalar atualizações automaticamente.",
    "aboutSettings.autoUpdateOneTapHint":
        "Baixar atualizações automaticamente. A instalação ainda precisa de um toque.",
    "aboutSettings.updateAvailable": "Atualização disponível",
    "aboutSettings.reloading": "Recarregando…",
    "aboutSettings.update": "Atualizar",
    "aboutSettings.reloadToUpdate": "Recarregar para atualizar",
    "aboutSettings.youReOnTheLatestVersion":
        "Você está na versão mais recente.",
    "aboutSettings.credits": "Créditos",
    "aboutSettings.creditsMidiInstruments": "Instrumentos MIDI",
    "aboutSettings.creditsSoundFont":
        "por {author}, baseado em Phoenix, de {original}. Licenciado sob CC BY; remapeado para General MIDI e comprimido para o Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Instrumentos que o MT-32 não tem: {microgm}, de {microgmAuthor} (WTFPL), e {generalUser}, de {generalUserAuthor}.",
    "aboutSettings.installApp": "Instalar aplicativo",
    "aboutSettings.installAppDesc": "Adicione o Zam à tela inicial ou ao dock",
    "aboutSettings.installIosHint":
        "Toque em Compartilhar e depois em Adicionar à Tela de Início.",
    "aboutSettings.install": "Instalar",
    "aboutSettings.troubleshooting": "Solução de problemas",
    "aboutSettings.clearCacheAndResync": "Limpar cache e ressincronizar",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Corrige salas ausentes ou travadas. Você continua conectado.",
    "aboutSettings.resyncing": "Ressincronizando…",
    "aboutSettings.clearCache": "Limpar cache",
    "aboutSettings.updateCheckFailed": "Falha ao verificar atualizações",
    "aboutSettings.downloadFailed": "Falha no download",
    "aboutSettings.installFailed": "Falha na instalação",
    "aboutSettings.failedToCheckForUpdates": "Falha ao verificar atualizações.",
    "aboutSettings.sourceCodeOnGitHub": "Código-fonte no GitHub",
    "aboutSettings.pushGatewaySource":
        "Código-fonte do gateway de push (Zygnal)",
    "links.website": "Site",
    "links.github": "GitHub",
    "links.downloadApps": "Baixar os aplicativos",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Perfil",
    "accountSettings.yourAvatar": "Seu avatar",
    "accountSettings.changeAvatar": "Alterar avatar",
    "accountSettings.yourDisplayName": "Seu nome de exibição",
    "accountSettings.saved": "Salvo",
    "accountSettings.account": "Conta",
    "accountSettings.userId": "ID de usuário",
    "accountSettings.homeserver": "Servidor doméstico",
    "accountSettings.connection": "Conexão",
    "accountSettings.presence": "Presença",
    "accountSettings.password": "Senha",
    "accountSettings.currentPassword": "Senha atual",
    "accountSettings.newPassword": "Nova senha",
    "accountSettings.confirmNewPassword": "Confirmar nova senha",
    "accountSettings.signOutAllOtherSessions":
        "Sair de todas as outras sessões",
    "accountSettings.changing": "Alterando…",
    "accountSettings.changePassword": "Alterar senha",
    "accountSettings.passwordChanged": "Senha alterada.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Este servidor não permite alterar sua senha por este aplicativo.",
    "accountSettings.managedByProvider":
        "Sua senha, suas sessões e sua conta são gerenciadas na página de conta do seu provedor de login.",
    "accountSettings.manageAccount": "Gerenciar conta",
    "accountSettings.emailPhoneNumbers": "E-mail e números de telefone",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "Nenhum endereço de e-mail ou número de telefone está vinculado a esta conta.",
    "accountSettings.email": "E-mail",
    "accountSettings.phone": "Telefone",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Este servidor não permite gerenciá-los por este aplicativo.",
    "accountSettings.threePidsManagedByProvider":
        "Eles são gerenciados na página de conta do seu provedor de login.",
    "accountSettings.logOut": "Sair",
    "accountSettings.lastDeviceTitle": "Este é seu único dispositivo conectado",
    "accountSettings.lastDeviceBackedUp":
        "Seu histórico criptografado tem backup, mas você precisará da sua chave de recuperação para lê-lo depois de entrar novamente.",
    "accountSettings.lastDeviceNoBackup":
        "Ao sair, você perderá permanentemente as chaves de criptografia armazenadas neste dispositivo. Sem um backup de chaves ou outro dispositivo verificado, seu histórico de mensagens criptografadas não poderá ser recuperado.",
    "accountSettings.logOutAnyway": "Sair mesmo assim",
    "accountSettings.dangerZone": "Zona de perigo",
    "accountSettings.deactivateAccount": "Desativar conta…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "A desativação é permanente e não pode ser desfeita.",
    "accountSettings.eraseMessagesWherePossible":
        "Apagar mensagens sempre que possível",
    "accountSettings.deactivating": "Desativando…",
    "accountSettings.deactivateAccount2": "Desativar conta",
    "accountSettings.avatarUploadFailed": "Falha ao enviar o avatar",
    "accountSettings.failedToRemoveAvatar": "Falha ao remover o avatar",
    "accountSettings.failedToSaveName": "Falha ao salvar o nome",
    "accountSettings.couldNotSetPresence":
        "Não foi possível definir a presença",
    "accountSettings.failedToChangePassword": "Falha ao alterar a senha",
    "accountSettings.failedToDeactivateAccount": "Falha ao desativar a conta",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Sair de {userId}",
    "accountSwitcher.confirm": "Confirmar",
    "accountSwitcher.signOut2": "Sair",
    "accountSwitcher.addAccount": "Adicionar conta",
    "accountSwitcher.accountMenu": "Menu da conta",
    "accountSwitcher.closeAccountMenu": "Fechar menu da conta",
    "accountSwitcher.back": "Voltar",
    "accountSwitcher.setYourStatus": "Definir seu status",
    "accountSwitcher.setAStatus": "Definir um status",
    "accountSwitcher.editProfile": "Editar perfil",
    "accountSwitcher.switchAccounts": "Trocar de conta",
    "accountSwitcher.couldNotSetPresence":
        "Não foi possível definir a presença",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Abrir chamada",
    "activeCallBanner.open": "Abrir",
    "activeCallBanner.ringing": "Chamando…",
    "activeCallBanner.voiceCallInCall": "Chamada de voz · {length} na chamada",
    "activeCallBanner.leave": "Sair",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Alinhar minhas mensagens à direita (layout de balões)",
    "appearanceSettings.bubbleAllMessages": "Balões para todas as mensagens",
    "appearanceSettings.bubbleAllMessagesDesc":
        "As mensagens de todos, não só as suas",
    "appearanceSettings.floatingComposer": "Caixa de mensagem flutuante",
    "appearanceSettings.floatingComposerDesc":
        "As mensagens aparecem atrás e ao redor dela",
    "appearanceSettings.highlightMentions": "Destacar menções",
    "appearanceSettings.highlightMentionsDesc":
        "Menções, respostas e regras de destaque em amarelo",
    "appearanceSettings.showNameColours": "Mostrar cores dos nomes",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Nomes na cor que cada pessoa escolheu",
    "appearanceSettings.spaceClickOverview": "Mostrar visão geral do espaço",
    "appearanceSettings.spaceClickOverviewDesc":
        "Em vez de abrir a última sala",
    "appearanceSettings.hideMutedUnread":
        "Ocultar os pontos de não lido das salas silenciadas",
    "appearanceSettings.hideMutedUnreadDesc":
        "Menções e salas marcadas como não lidas ainda aparecem",
    "appearanceSettings.splitHomeDms": "Separar as mensagens diretas do Início",
    "appearanceSettings.splitHomeDmsDesc":
        "Um botão próprio na barra de espaços",
    "appearanceSettings.hideEmptyHome": "Ocultar o Início quando estiver vazio",
    "appearanceSettings.hideEmptyHomeDesc":
        "Enquanto todas as suas salas estiverem em espaços",
    "appearanceSettings.homeAllRooms": "Mostrar todas as conversas no Início",
    "appearanceSettings.homeAllRoomsDesc":
        "Adiciona um botão # para as salas que não estão em nenhum espaço",
    "appearanceSettings.keepRoomListOpen": "Manter a lista de salas aberta",
    "appearanceSettings.roomListStyle": "Estilo da lista de salas",
    "appearanceSettings.roomListStyleHint":
        "Com ícones ou com as imagens das salas. A ordem é definida no menu da lista de salas.",
    "appearanceSettings.roomListChannels": "Canais",
    "appearanceSettings.roomListClassic": "Clássico",
    "appearanceSettings.roomListClassicNames": "Clássico, sem mensagens",
    "appearanceSettings.roomPictureSize": "Tamanho das imagens",
    "appearanceSettings.roomPictureLarge": "Grande",
    "appearanceSettings.roomPictureMedium": "Médio",
    "appearanceSettings.roomPictureSmall": "Pequeno",
    "appearanceSettings.donTAutoCloseTheRoom":
        "Ao trocar de espaço. Abrir uma sala a fecha.",
    "appearanceSettings.timestamps": "Data e hora",
    "appearanceSettings.timeFormat": "Formato de hora",
    "appearanceSettings.dateFormat": "Formato de data",
    "appearanceSettings.customDatePattern": "Padrão de data personalizado",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Pré-visualização:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· tokens do date-fns, p. ex. yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Formato inválido - use tokens do date-fns em minúsculas, como yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Sempre mostrar datas absolutas",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "Em vez de “Hoje” e “Ontem”",
    "appearanceSettings.reduceMotion": "Reduzir movimento",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "O ajuste do dispositivo também sempre vale",
    "appearanceSettings.custom": "Personalizado",
    "appearanceSettings.12Hour": "12 horas",
    "appearanceSettings.24Hour": "24 horas",
    "appearanceSettings.language": "Idioma",
    "appearanceSettings.layout": "Layout",
    "appearanceSettings.displayLanguage": "Idioma de exibição",
    "appearanceSettings.displayLanguageHint": "Mudar recarrega o app.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Redirecionando…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Fechar configurações",
    "appSettings.searchSettings": "Pesquisar configurações…",
    "appSettings.clearSearch": "Limpar pesquisa",
    "appSettings.searchSettings2": "Pesquisar configurações",
    "appSettings.noSettingsMatch": "Nenhuma configuração encontrada",
    "appSettings.noSettingsMatch2":
        "Nenhuma configuração corresponde a “{searchQuery}”.",
    "appSettings.resultCount":
        "{count, plural, one {# resultado} other {# resultados}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Redirecionando…",
    "appShell.notificationAccountNotSignedIn":
        "Essa notificação é para {userId}, que não está conectado neste dispositivo.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Tópico",
    "appShell.noRoomsYet": "Nenhuma sala ainda",
    "appShell.resizeRoomList": "Redimensionar lista de salas",
    "appShell.createARoomOrStartA":
        "Crie uma sala ou inicie uma mensagem direta para começar.",
    "appShell.nothingInHome": "Nada no Início",
    "appShell.allOfYourRoomsLiveIn":
        "Todas as suas salas ficam em espaços - abra um para vê-las. Salas e mensagens diretas fora de um espaço aparecem aqui.",
    "appShell.noDmOpen": "Nenhuma conversa aberta",
    "appShell.noDmOpenDesc":
        "Escolha uma mensagem direta na lista ou inicie uma nova.",
    "appShell.openRoomList": "Abrir lista de salas",
    "appShell.someone": "Alguém",
    "appShell.isCalling": "{name} está ligando",
    "appShell.incomingCall": "Chamada recebida",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "O armazenamento offline de mensagens não está disponível nesta sessão, então o histórico não será salvo para a próxima vez.",
    "appShell.couldnTSendYourReplyIt":
        "Não foi possível enviar sua resposta. Ela foi salva como rascunho.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Sua resposta da notificação foi salva como rascunho",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Seu servidor deixa de enviar a você as mensagens de usuários bloqueados, então as novas não podem ser mostradas. Para ocultar as mensagens de alguém e ainda poder lê-las, ignore a pessoa. A lista é armazenada na sua conta e vale para todas as suas sessões.",
    "blockedUsersSettings.youHavenTBlockedAnyone": "Você não bloqueou ninguém.",
    "blockedUsersSettings.failed": "Falhou",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Usuários ignorados",
    "ignoredUsers.description":
        "As mensagens de usuários ignorados ficam recolhidas, e você pode mostrar qualquer uma delas. Você não recebe notificações deles, e as mensagens diretas e os convites deles ficam ocultos. A lista vale para todas as suas sessões, mas outros aplicativos podem não ocultar nada.",
    "ignoredUsers.enabled": "Ocultar usuários ignorados",
    "ignoredUsers.none": "Você não está ignorando ninguém.",
    "ignoredUsers.failed":
        "Não foi possível alterar sua lista de ignorados. Tente novamente.",
    "ignoredUsers.ignoreFor": "Ignorar por",
    "ignoredUsers.oneDay": "1 dia",
    "ignoredUsers.oneWeek": "1 semana",
    "ignoredUsers.untilTurnedOff": "Até eu desativar",
    "ignoredUsers.until": "Ignorado até {time}",
    "ignoredUsers.messageFrom": "Mensagem de um usuário ignorado",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# mensagem ignorada} other {# mensagens ignoradas}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# mensagem bloqueada} other {# mensagens bloqueadas}}",
    "ignoredUsers.show": "Mostrar",
    "ignoredUsers.hide": "Ocultar",
    "ignoredUsers.invitesHidden":
        "Convites de usuários ignorados: {count} oculto(s).",
    "ignoredUsers.invitesShown": "Mostrando convites de usuários ignorados.",
    "ignoredUsers.ignoreHint":
        "Recolhe as mensagens da pessoa. Você ainda pode mostrá-las.",
    "ignoredUsers.blockHint":
        "Seu servidor deixa de enviar a você as mensagens dessa pessoa.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "As figurinhas dessas pessoas estão ocultas neste dispositivo. As mensagens continuam visíveis.",
    "hiddenStickerSendersSettings.noneHidden":
        "Você não ocultou as figurinhas de ninguém.",
    "hiddenStickerSendersSettings.unhide": "Mostrar",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Perfil",
    "callParticipantMenu.input": "Entrada",
    "callParticipantMenu.output": "Saída",
    "callParticipantMenu.opening": "Abrindo…",
    "callParticipantMenu.message": "Mensagem",
    "callParticipantMenu.mention": "Mencionar",
    "callParticipantMenu.userVolume": "Volume do usuário",
    "callParticipantMenu.soundboardVolume": "Volume da mesa de sons",
    "callParticipantMenu.shareVolume": "Volume do compartilhamento",
    "callParticipantMenu.suppressNoise": "Suprimir o ruído de fundo da pessoa",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Não é necessário: o aplicativo da pessoa já faz isso",
    "callParticipantMenu.hideVideo": "Ocultar vídeo",
    "callParticipantMenu.muteShare": "Silenciar compartilhamento de tela",
    "callParticipantMenu.kicking": "Expulsando…",
    "callParticipantMenu.confirmKick": "Confirmar expulsão de {name}?",
    "callParticipantMenu.kickFromRoom": "Expulsar {name} da sala",
    "callParticipantMenu.banning": "Banindo…",
    "callParticipantMenu.confirmBan": "Confirmar banimento de {name}?",
    "callParticipantMenu.ban": "Banir {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Não foi possível abrir uma mensagem direta",
    "callParticipantMenu.couldNotKick": "Não foi possível expulsar {name}",
    "callParticipantMenu.couldNotBan": "Não foi possível banir {name}",
    "callParticipantMenu.disconnectFromVoice": "Desconectar da voz",
    "callParticipantMenu.disconnecting": "Desconectando…",
    "callParticipantMenu.confirmDisconnect":
        "Confirmar a desconexão de {name} da voz?",
    "callParticipantMenu.couldNotDisconnect":
        "Não foi possível desconectar {name}",
    "callKick.notPermitted": "Você não pode desconectar este membro da voz",
    "callKick.removedFromVoice": "{name} removeu você do canal de voz",
    "callKick.removedByServer": "Você foi removido da chamada",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Criptografada de ponta a ponta: somente as pessoas nesta chamada podem vê-la e ouvi-la.",
    "callEncryption.encryptedShort": "Criptografada",
    "callEncryption.partial":
        "Criptografada de ponta a ponta, exceto {names}: o aplicativo dessa pessoa envia áudio e vídeo sem criptografia. Você pode ouvi-la e vê-la, mas ela não pode ouvir nem ver você até que o aplicativo dela ofereça suporte a chamadas criptografadas.",
    "callEncryption.partialShort": "Parcialmente criptografada",
    "callEncryption.notEncrypted":
        "Não criptografada de ponta a ponta: o servidor de chamadas pode ver e ouvir esta chamada. Chamadas em salas criptografadas são criptografadas.",
    "callPopout.blocked":
        "Não foi possível abrir a janela destacada. Permita pop-ups para este site e tente novamente.",
    "callPopout.bringBack": "Trazer de volta",
    "callPopout.focusWindow": "Mostrar janela",
    "callPopout.inOtherWindow":
        "Esta chamada está aberta em uma janela destacada.",
    "callPopout.popOut": "Destacar chamada",
    "callPopout.returnToMain": "Voltar à janela principal",
    "callPopout.windowTitle": "{room} (chamada)",
    "callView.ringing": "Chamando…",
    "callView.openChat": "Abrir chat",
    "callView.noOneIsInThisCall": "Ninguém está nesta chamada",
    "callView.backToGrid": "Voltar à grade",
    "callView.widgets": "Widgets",
    "callView.noWidgets": "Nenhum widget nesta sala.",
    "callView.openWidgetInCall": "Abrir {widget} na chamada",
    "callView.closeWidgetInCall": "Fechar {widget} na chamada",
    "callView.focusWidget": "Mostrar {widget}",
    "callView.closeWidget": "Fechar widget",
    "callView.widgetInMainWindow": "Abrir na janela principal",
    "callView.widgetInCall": "Aberto na chamada",
    "callView.openInCall": "Abrir na chamada",
    "callView.showWidgetHere": "Mostrar aqui em vez disso",
    "callView.screenShareQuality": "Qualidade do compartilhamento de tela",
    "callView.optionsFor": "Opções para {name}",
    "callView.muted": "Silenciado",
    "callView.deafened": "Ensurdecido",
    "callView.mutedForYou": "Silenciado para você",
    "callView.deviceCountPill": "{count} dispositivos",
    "callView.thisDevice": "Este dispositivo",
    "callView.enableAudio": "Ativar áudio",
    "callView.onHold": "Em espera enquanto outra chamada está ativa",
    "callView.resume": "Retomar",
    "callView.speakerOn": "Usar alto-falante",
    "callView.speakerOff": "Parar de usar alto-falante",
    "callView.unmute": "Reativar microfone",
    "callView.undeafen": "Desensurdecer",
    "callView.deafen": "Ensurdecer",
    "callView.disconnect": "Desconectar",
    "callView.joinCall": "Entrar na chamada",
    "callView.muteShareAudio": "Silenciar áudio compartilhado",
    "callView.unmuteShareAudio": "Reativar áudio compartilhado",
    "callView.you": "Você",
    "callView.sScreen": "Tela de {name}",
    "callView.yourScreen": "Sua tela",
    "callView.exitSpotlightFor": "Sair do destaque de {label}",
    "callView.spotlight": "Destacar {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Criar enquete",
    "createPollDialog.create": "Criar",
    "createPollDialog.hideResultsUntilClosed":
        "Ocultar resultados até encerrar a enquete",
    "createPollDialog.question": "Pergunta",
    "createPollDialog.askSomething": "Pergunte algo…",
    "createPollDialog.options": "Opções",
    "createPollDialog.option": "Opção {value}",
    "createPollDialog.removeOption": "Remover opção",
    "createPollDialog.addOption": "+ Adicionar opção",
    "createPollDialog.allowSelectingMultipleOptions":
        "Permitir selecionar várias opções",
    "createPollDialog.creating": "Criando…",
    "createPollDialog.failedToCreatePoll": "Falha ao criar a enquete",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "A criptografia está desativada neste dispositivo porque o armazenamento acabou: mensagens criptografadas não podem ser lidas nem enviadas. Libere espaço e tente novamente.",
    "cryptoUnavailableBanner.offLocked":
        "A criptografia está desativada neste dispositivo porque uma notificação ainda estava usando as chaves dele: mensagens criptografadas não podem ser lidas nem enviadas.",
    "cryptoUnavailableBanner.offOther":
        "A criptografia está desativada neste dispositivo: mensagens criptografadas não podem ser lidas nem enviadas, e as chaves de criptografia dele não foram publicadas.",
    "cryptoUnavailableBanner.tryAgain": "Tentar novamente",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Libere espaço primeiro",
    "cryptoUnavailableBanner.syncPaused":
        "A criptografia não pôde iniciar, então esta sessão parou de sincronizar para preservar as chaves de criptografia que outras pessoas enviam a você. Recarregue para tentar novamente.",
    "cryptoUnavailableBanner.syncPaused.app":
        "A criptografia não pôde iniciar, então esta sessão parou de sincronizar para preservar as chaves de criptografia que outras pessoas enviam a você. Reinicie o Zam para tentar novamente.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Dispensar aviso de criptografia",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Mesa de sons",
    "soundboard.yourVolume": "Volume dos seus sons",
    "soundboard.empty":
        "Nenhum som ainda. Adicione alguns em Configurações, Emotes, ou nas configurações de uma sala.",
    "soundboard.sendFailed": "Não foi possível enviar esse som para a chamada.",
    "soundboard.add": "Adicionar um som",
    "soundboard.emoji": "Emoji",
    "soundboard.noEmoji": "Sem emoji",
    "soundboard.clearEmoji": "Limpar emoji",
    "soundboard.editEmoji": "Editar emoji",
    "soundboard.emojiFailed": "Não foi possível salvar esse emoji.",
    "soundboard.limits":
        "Arquivos de áudio de até {seconds} segundos e {kb} KB.",
    "soundboard.pack": "Pacote",
    "soundboard.newPack": "Novo pacote",
    "soundboard.packName": "Nome do pacote",
    "soundboard.enterAPackName": "Digite um nome para o pacote.",
    "soundboard.name": "Nome do som",
    "soundboard.uploadFailed": "Não foi possível enviar o som.",
    "soundboard.removeFailed": "Não foi possível remover isso.",
    "soundboard.previewFailed": "Não foi possível reproduzir esse som.",
    "soundboard.preview": "Ouvir prévia",
    "soundboard.remove": "Remover som",
    "soundboard.notFound": "Esse som não está mais no pacote.",
    "soundboard.noSounds": "Nenhum som neste pacote",
    "soundboard.deletePack": "Excluir pacote",
    "soundboard.deletePackDetail":
        "O pacote e todos os seus sons serão excluídos.",
    "soundboard.normalizeTitle": 'Normalizar "{name}"?',
    "soundboard.normalizeDetail":
        "Cada som com 1 dB ou mais de diferença do volume alvo é recodificado, o que pode reduzir um pouco a qualidade.",
    "soundboard.inheritedFrom": "De {sourceName}",
    "soundboard.addToMine": "Adicionar aos meus",
    "soundboard.useEverywhere": "Usar em todas as chamadas",
    "soundboard.usedEverywhere": "Em todas as chamadas",
    "soundboard.useEverywhereHint":
        "Oferece este pacote nas suas chamadas em todas as salas, não só nesta.",
    "soundboard.globalFailed":
        "Não foi possível alterar onde este pacote é oferecido.",
    "soundboard.addedToYours":
        "{count, plural, one {# som adicionado ao seu pacote.} other {# sons adicionados ao seu pacote.}}",
    "soundboard.heardInCall": "Tocados nesta chamada",
    "soundboard.addToMySoundboard": "Adicionar à minha soundboard",
    "soundboard.addToMineNamed": "Adicionar {name} à minha soundboard",
    "soundboard.copyFailed": "Não foi possível adicionar o som.",
    "soundboard.joinSoundFailed": "Não foi possível salvar seu som de entrada.",
    "soundboard.alreadyYours": "Já está no seu pacote.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Use de 1 a 100 letras, números, hifens ou sublinhados (A-Z, 0-9). Espaços viram sublinhados.",
    "soundboard.noPermission": "Você não pode editar sons nesta sala.",
    "soundboard.notAudio": "Isso não é um arquivo de áudio.",
    "soundboard.tooBig": "Esse arquivo é grande demais.",
    "soundboard.tooLong": "Os sons podem ter no máximo {seconds} segundos.",
    "soundboard.unreadable": "Não foi possível ler esse arquivo de áudio.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Escolher imagem",
    "packUpload.chooseSound": "Escolher som",
    "packUpload.stop": "Parar",
    "packUpload.notAnImage":
        "Esse arquivo não é uma imagem. Use uma imagem ou um vídeo de até 20 segundos e 8 MB.",
    "packUpload.imageHint":
        "Para uma imagem nítida, use pelo menos 128×128 pixels para emojis e 512×512 para figurinhas. Emojis e figurinhas não são criptografados, nem em salas criptografadas, então seu servidor pode vê-los.",
    "packUpload.failed": "Não foi possível adicionar esse arquivo.",
    "packUpload.volume": "Volume",
    "packUpload.normalize": "Normalizar",
    "packUpload.clipping":
        "Nesse volume o som vai distorcer. Diminua para evitar distorção.",
    "soundboard.normalize": "Normalizar volume",
    "soundboard.normalizeProgress": "{done} de {total} normalizados",
    "soundboard.normalizeStop": "Parar",
    "soundboard.normalizeDone":
        "Normalizados: {changed}, ignorados: {skipped}, com falha: {failed}.",
    "soundboard.normalizeStopped":
        "Parado. Normalizados: {changed}, ignorados: {skipped}, com falha: {failed}.",
    "soundboard.normalizeFailed":
        "Não foi possível salvar os sons normalizados.",
    "customPackSettings.add": "Adicionar {singular}",
    "customPackSettings.shortcode": "código curto",
    "customPackSettings.sticker": "Figurinha",
    "customPackSettings.remove": "Remover {toLowerCase}",
    "customPackSettings.removeDetail":
        "As mensagens já enviadas continuarão a exibi-la.",
    "customPackSettings.image": "Imagem",
    "customPackSettings.chooseAtLeastOneUsage": "Escolha pelo menos um uso.",
    "customPackSettings.failedToRemove": "Falha ao remover {singular}",
    "customPackSettings.failedToUpdateUsage": "Falha ao atualizar o uso",
    "customPackSettings.noCustomImages": "Nenhuma imagem personalizada",
    "customPackSettings.noCustomEmojis": "Nenhum emoji personalizado",
    "customPackSettings.noCustomStickers": "Nenhuma figurinha personalizada",
    "customPackSettings.stagedPreview": "Prévia da imagem selecionada",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(vazio)",
    "debugEventItem.redacted": "REMOVIDO",
    "debugEventItem.id": "id: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "PAINEL DE DEPURAÇÃO",
    "debugPanel.sync": "Sincronização:",
    "debugPanel.refresh": "↻ atualizar",
    "debugPanel.copied": "copiado",
    "debugPanel.copy": "⧉ copiar",
    "debugPanel.unreadState": "ESTADO DE NÃO LIDAS",
    "debugPanel.unread": "não lidas:",
    "debugPanel.highlight": "destaque:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx na linha do tempo:",
    "debugPanel.noReceipt": "sem confirmação",
    "debugPanel.n1NotInWindow": "-1 (fora da janela!)",
    "debugPanel.events": "/ {totalEvents} eventos",
    "debugPanel.lastEventSender": "remetente do último evento:",
    "debugPanel.me": "(eu:",
    "debugPanel.notificationEventsAfterReadMarker":
        "eventos de notificação após o marcador de leitura:",
    "debugPanel.from": "[{formatTs}] {getType} de {value} - {msgPreview}",
    "debugPanel.pushRules": "REGRAS DE PUSH",
    "debugPanel.default": "(padrão)",
    "debugPanel.actions": "ações: {stringify}",
    "debugPanel.conditions": "condições: {stringify}",
    "debugPanel.noPushRulesFound": "nenhuma regra de push encontrada",
    "debugPanel.readReceiptsEventsWithReceipts":
        "CONFIRMAÇÕES DE LEITURA ({length} eventos com confirmações)",
    "debugPanel.noReceipts": "sem confirmações",
    "debugPanel.urlPreviewInspector": "INSPETOR DE PRÉVIA DE URL",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "MENSAGENS DO STORE ({length}) - o que a interface exibe",
    "debugPanel.redacted": "REMOVIDO",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "vazio",
    "debugPanel.pendingEvents": "EVENTOS PENDENTES ({length})",
    "debugPanel.rawTimelineEvents": "LINHA DO TEMPO BRUTA ({length} eventos)",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Aceleração de hardware",
    "gpuDebug.hardwareAccelerationHint":
        "Desative se os vídeos ficarem pretos. Requer reiniciar.",
    "gpuDebug.gameAuto": "Reiniciar sem a GPU se um jogo a fizer falhar",
    "gpuDebug.gameAutoHint":
        "Se um jogo ocupar a memória da GPU e os gráficos do Zam falharem repetidamente, o Zam reinicia sem aceleração de hardware até o jogo fechar. Na próxima vez, reinicia assim que esse jogo começar. Requer a detecção de jogos em Configurações > Geral. Espera o fim de uma chamada.",
    "gpuDebug.gameAutoBlind":
        "O Zam não consegue ver seus jogos: ative a detecção de jogos em Configurações > Geral e permita o acesso solicitado.",
    "gpuDebug.gameAutoActive": "Rodando sem GPU até o jogo fechar.",
    "gpuDebug.nvidiaVideo": "Decodificação de vídeo NVIDIA",
    "gpuDebug.nvidiaVideoHint":
        "Automático usa Vulkan, exceto no Wayland, onde fica desligado",
    "gpuDebug.nvidiaVideoActive": "Em uso agora.",
    "gpuDebug.nvidiaVideoInactive": "Não está em uso agora.",
    "gpuDebug.nvidiaVideoFailed":
        "O Zam voltou ao caminho GL depois que o processo da GPU travou. Escolha Vulkan para tentar novamente.",
    "gpuDebug.nvidiaVideoAuto": "Automático",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Desativado",
    "gpuDebug.restartToApply": "Reinicie o Zam para aplicar esta alteração.",
    "gpuDebug.restart": "Reiniciar",
    "gpuDebug.videoDecoding": "Decodificação de vídeo",
    "gpuDebug.decodeHardware": "Hardware",
    "gpuDebug.decodeSoftware": "Software",
    "gpuDebug.decodeUnsupported": "Sem suporte",
    "gpuDebug.videoEncode": "Codificação de vídeo por hardware",
    "gpuDebug.videoEncodeHint":
        "Desative se outros virem a imagem com defeito. Requer reiniciar.",
    "gpuDebug.videoEncodeCrashed":
        "Desativado automaticamente porque o driver gráfico travou durante a codificação. Volta a ser ativado após uma atualização do driver, ou ative novamente para tentar de novo.",
    "gpuDebug.videoEncoding": "Codificação de vídeo",
    "gpuDebug.videoEncodingHint":
        "As chamadas enviam o codec escolhido em Voz e vídeo (H.264 por padrão). O painel de estatísticas da chamada mostra qual codificador uma chamada está usando.",
    "gpuDebug.memoryReport": "Relatório de memória",
    "gpuDebug.memoryReportHint":
        "Detalha a memória usada pelos processos do Zam, incluindo a memória de vídeo no processo da GPU, por quem a mantém. Meça com a tela exibindo o problema e depois copie o relatório para um relatório de bug.",
    "gpuDebug.repaint": "Redesenhar",
    "gpuDebug.repaintHint":
        "Redesenha a janela se algo estiver errado. Chamadas continuam.",
    "gpuDebug.memoryMeasure": "Medir",
    "gpuDebug.memoryMeasuring": "Medindo…",
    "gpuDebug.memoryRecord": "Registrar memória ao longo do tempo",
    "gpuDebug.memoryRecordHint":
        "Continua com as configurações fechadas. Salva um CSV.",
    "gpuDebug.memoryRecordInterval": "Intervalo",
    "gpuDebug.memoryRecordEvery": "A cada {seconds} s",
    "gpuDebug.memoryRecordStart": "Gravar",
    "gpuDebug.memoryRecordStop": "Parar",
    "gpuDebug.memoryRecordStatus": "{count} amostras em {elapsed}",
    "gpuDebug.memoryRecordCsv": "Salvar CSV",
    "gpuDebug.encodeTest": "Executar teste de codificação H.264",
    "gpuDebug.encodeTestHint":
        "Codifica 60 quadros por tamanho do jeito que uma chamada faz. O hardware deve ser bem mais rápido por quadro do que o software.",
    "gpuDebug.encodeTestRejected": "Rejeitado pelo codificador",
    "gpuDebug.encodeTestResult": "{chunks} blocos, {ms} ms por quadro",
    "gpuDebug.skiaGraphite": "Renderizador Skia Graphite (experimental)",
    "gpuDebug.skiaGraphiteHint":
        "Desative se a janela piscar. Requer reiniciar.",
    "gpuDebug.skiaGraphiteFailed":
        "Desativado automaticamente porque falhou ao iniciar ou travou o processo da GPU. Ative novamente para tentar de novo.",
    "gpuDebug.nvidiaEncode": "Codificação de vídeo NVIDIA (experimental)",
    "gpuDebug.nvidiaEncodeHint":
        "Chamadas e tela em H.264 com NVENC. Requer reiniciar.",
    "gpuDebug.featureStatus": "Status dos recursos",
    "gpuDebug.details": "Detalhes",
    "gpuExperiments.title": "Experimentos de GPU",
    "gpuExperiments.intro":
        "Para testar problemas de vídeo. As alterações valem após reiniciar. Se o Zam não ficar aberto por 15 segundos, o próximo início as ignora.",
    "gpuExperiments.paused":
        "O último início com estas opções falhou, por isso estão desativadas. Altere uma para tentar de novo.",
    "gpuExperiments.driver": "Driver de vídeo e camada Vulkan",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Registros",
    "gpuExperiments.on": "Ativado",
    "gpuExperiments.test": "Testar reprodução de vídeo",
    "gpuExperiments.testHint":
        "Reproduz cinco clipes curtos e verifica a imagem. Todos devem mostrar barras vermelha, verde e azul.",
    "gpuExperiments.run": "Executar",
    "gpuExperiments.testing": "Testando…",
    "gpuExperiments.report": "Relatório",
    "gpuExperiments.reportHint":
        "Resultados, detalhes da GPU, opções e registro em um só texto. Pode conter nomes de servidores.",
    "gpuExperiments.tenBitHint":
        "nv12: quadros de 8 bits (padrão na NVIDIA). p010: 10 bits completos. relabel: quadros de 8 bits apresentados como 10 bits. off: sem vídeo de 10 bits na GPU.",
    "gpuExperiments.sandboxHint": "Menos seguro. Só para um teste rápido.",
    "gpuExperiments.keepAfterCrash": "Manter o Vulkan após falhas",
    "gpuExperiments.keepAfterCrashHint":
        "Caso contrário, o Zam volta ao caminho GL após duas falhas da GPU durante um vídeo.",
    "gpuExperiments.log": "Salvar a saída em um registro",
    "gpuExperiments.logHint":
        "Ative junto com qualquer um dos registros abaixo.",
    "gpuExperiments.allLogs": "Ativar todos os registros",
    "gpuExperiments.showLog": "Mostrar registro",
    "gpuExperiments.clearLog": "Limpar registro",
    "gpuExperiments.logEmpty": "O registro está vazio.",
    "gpuExperiments.extraEnv": "Variáveis de ambiente extras",
    "gpuExperiments.extraEnvHint":
        "NOME=valor, separadas por espaços. Só NVD_, ZAM_VK_, __GL_ e algumas outras são aceitas.",
    "gpuExperiments.extraFeatures": "Recursos extras do Chromium",
    "gpuExperiments.extraDisabledFeatures": "Recursos do Chromium a desativar",
    "gpuExperiments.extraSwitches": "Opções extras do Chromium",
    "gpuExperiments.extraSwitchesHint":
        "Separadas por espaços. Só opções de gráficos e vídeo são aceitas.",
    "gpuExperiments.reset": "Redefinir tudo",
    "settingsNav.keybinds": "Atalhos",
    "settingsSearch.spaceClickOverview":
        "Mostrar a visão geral do espaço em vez de abrir uma sala",
    "settingsSearch.keyboardShortcuts": "Atalhos de teclado",
    "keybinds.intro":
        "Clique em um atalho para alterá-lo e depois pressione as novas teclas. Os atalhos funcionam enquanto o Zam está em foco. Pressionar para falar e pressionar para silenciar também podem usar um botão lateral do mouse ou uma única tecla modificadora.",
    "keybinds.resetAll": "Redefinir tudo",
    "keybinds.removedFrom": "Essas teclas foram removidas de: {actions}",
    "keybinds.changeFor": "Alterar atalho de {action}",
    "keybinds.pressKey": "Pressione as teclas… (Esc cancela)",
    "keybinds.pressKeyOrButton":
        "Pressione uma tecla ou botão do mouse… (Esc cancela)",
    "keybinds.notSet": "Não definido",
    "keybinds.clear": "Remover atalho",
    "keybinds.clearFor": "Remover atalho de {action}",
    "keybinds.reset": "Redefinir para o padrão",
    "keybinds.resetFor": "Redefinir {action} para o padrão",
    "keybinds.pushToTalkHint":
        "Definir uma tecla ativa o pressionar para falar: nas chamadas, seu microfone só envia áudio enquanto ela estiver pressionada.",
    "keybinds.pushToMuteHint":
        "Seu microfone fica silenciado enquanto isto estiver pressionado.",
    "keybinds.navigateBackHint":
        "O botão de voltar do seu mouse também faz isso.",
    "keybinds.navigateForwardHint":
        "O botão de avançar do seu mouse também faz isso.",
    "keybinds.globalVoice": "Funcionar quando o Zam não está em foco",
    "keybinds.globalVoiceHint":
        "Teclas de voz e modo streamer funcionam em outros apps",
    "keybinds.globalWayland":
        "Indisponível aqui: este desktop Wayland não oferece atalhos globais aos aplicativos (o portal GlobalShortcuts), então os atalhos de voz só funcionam enquanto o Zam está em foco.",
    "keybinds.globalPermission":
        "O macOS precisa permitir isso primeiro: ative o Zam em Ajustes do Sistema > Privacidade e Segurança > Acessibilidade e depois volte ao Zam.",
    "keybinds.globalOpenSettings": "Abrir Ajustes do Sistema",
    "keybinds.globalError":
        "O Zam não conseguiu começar a escutar teclas em outros aplicativos ({error}). Os atalhos de voz funcionam enquanto o Zam está em foco.",
    "keybinds.globalPortalHint":
        "Funciona em outros apps. Seu desktop pode pedir confirmação.",
    "keybinds.globalPortalAssigned": "Teclas atribuídas pelo seu desktop:",
    "keybinds.globalPortalMouse":
        "Botões do mouse não podem ser atalhos do desktop: escolha uma tecla para eles nas configurações do seu desktop.",
    "keybinds.globalPortalConfigure": "Alterar nas configurações do sistema",
    "keybinds.globalPortalError":
        "Seu desktop não configurou os atalhos ({error}). Desative e ative novamente para tentar de novo.",
    "keybinds.helpTitle": "Atalhos de teclado",
    "keybinds.customize": "Personalizar",
    "keybinds.category.navigation": "Navegação",
    "keybinds.category.chat": "Chat",
    "keybinds.category.voice": "Voz e chamadas",
    "keybinds.category.app": "Aplicativo",
    "keybinds.category.plugins": "Plugins",
    "keybinds.action.quickSwitcher": "Alternador rápido",
    "keybinds.action.prevChannel": "Canal anterior",
    "keybinds.action.nextChannel": "Próximo canal",
    "keybinds.action.prevUnreadChannel": "Canal não lido anterior",
    "keybinds.action.nextUnreadChannel": "Próximo canal não lido",
    "keybinds.action.prevMentionChannel": "Canal anterior com menções",
    "keybinds.action.nextMentionChannel": "Próximo canal com menções",
    "keybinds.action.prevServer": "Espaço anterior",
    "keybinds.action.nextServer": "Próximo espaço",
    "keybinds.action.goToHome": "Ir para o Início",
    "keybinds.action.goToSpace": "Ir para o espaço {n}",
    "keybinds.action.navigateBack": "Voltar",
    "keybinds.action.navigateForward": "Avançar",
    "keybinds.action.previousTextChannel": "Voltar ao canal anterior",
    "keybinds.action.returnToCall": "Voltar à chamada",
    "keybinds.action.markChannelRead": "Marcar canal como lido",
    "keybinds.action.markServerRead": "Marcar espaço como lido",
    "keybinds.action.jumpToOldestUnread":
        "Ir para a mensagem não lida mais antiga",
    "keybinds.action.emojiPicker": "Seletor de emojis",
    "keybinds.action.gifPicker": "Seletor de GIFs",
    "keybinds.action.stickerPicker": "Seletor de figurinhas",
    "keybinds.action.uploadFile": "Enviar um arquivo",
    "keybinds.action.search": "Pesquisar",
    "keybinds.action.togglePins": "Mensagens fixadas",
    "keybinds.action.toggleInbox": "Caixa de notificações",
    "keybinds.action.toggleMembers": "Lista de membros",
    "keybinds.action.toggleMute": "Alternar silêncio",
    "keybinds.action.toggleDeafen": "Alternar ensurdecimento",
    "keybinds.action.pushToTalk": "Pressionar para falar",
    "keybinds.action.pushToMute": "Pressionar para silenciar",
    "keybinds.action.answerCall": "Atender chamada recebida",
    "keybinds.action.declineCall": "Recusar chamada recebida",
    "keybinds.action.startCall": "Iniciar ou entrar em uma chamada nesta sala",
    "keybinds.action.toggleCamera": "Alternar câmera",
    "keybinds.action.toggleScreenShare": "Alternar compartilhamento de tela",
    "keybinds.action.leaveCall": "Sair da chamada",
    "keybinds.action.openSettings": "Abrir configurações",
    "keybinds.action.createDm": "Nova mensagem direta",
    "draftDm.intro": "Este é o início das suas mensagens diretas com {name}.",
    "draftDm.lazyNote":
        "Nada é criado até você enviar a primeira mensagem. {name} é convidado(a) nesse momento.",
    "draftDm.placeholder": "Mensagem para {name}",
    "draftDm.send": "Enviar",
    "draftDm.starting": "Iniciando conversa...",
    "draftDm.encrypted": "Será criptografada de ponta a ponta",
    "draftDm.discard": "Descartar rascunho",
    "draftDm.couldNotStart": "Não foi possível iniciar a conversa",
    "keybinds.action.createOrJoinSpace": "Criar ou entrar em um espaço",
    "keybinds.action.shortcutsHelp": "Mostrar atalhos de teclado",
    "keybinds.action.toggleDebug": "Alternar painel de depuração",
    "keybinds.action.toggleStreamerMode": "Alternar modo streamer",
    "quickSwitcher.title": "Para onde você quer ir?",
    "quickSwitcher.placeholder": "Pesquisar salas, mensagens diretas e espaços",
    "quickSwitcher.recentAndUnread": "Recentes e não lidas",
    "quickSwitcher.noResults": "Nenhuma correspondência",
    "quickSwitcher.mentioned": "Mencionado",
    "quickSwitcher.space": "Espaço",
    "quickSwitcher.home": "Início",
    "quickSwitcher.hint": "↑↓ para mover, Enter para abrir, Esc para fechar",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Desenvolvedor",
    "debugSettings.showAllEvents": "Mostrar todos os eventos",
    "debugSettings.orderHints": "Dicas de ordem das mensagens",
    "debugSettings.orderHintsHint":
        "Ordena pelo que cada pessoa viu por último, não pelo servidor",
    "debugSettings.disableGallerySend": "Não enviar galerias",
    "debugSettings.disableGallerySendHint":
        "Envia cada arquivo separado, não como galeria (MSC4274)",
    "debugSettings.preUploadAttachments": "Carregar anexos antes de enviar",
    "debugSettings.preUploadAttachmentsHint":
        "Envio mais rápido. Arquivos removidos contam no seu limite.",
    "debugSettings.lowMemoryDecoding": "Decodificar fotos com pouca memória",
    "debugSettings.lowMemoryDecodingHint":
        "Decodifica fotos criptografadas uma por vez. Menos memória, mais lento.",
    "debugSettings.matrixUriRoomLinks": "Links de sala como URIs matrix:",
    "debugSettings.matrixUriRoomLinksHint":
        "Em vez de matrix.to. Alguns clientes não os abrem.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Menu de mensagens do sistema no desktop",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "O clique direito abre o menu do sistema, não o do Zam",
    "debugSettings.imageMaxMegabytes": "Tamanho máximo de imagem (MB)",
    "debugSettings.imageMaxMegabytesHint":
        "Imagens maiores mostram um cartão de download em vez de carregar. 0 = sem limite.",
    "debugSettings.imageMaxMegapixels":
        "Resolução máxima de imagem (megapixels)",
    "debugSettings.imageMaxMegapixelsHint":
        "Imagens com mais pixels mostram um cartão de download em vez de carregar. 0 = sem limite.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Seu servidor doméstico não oferece suporte a eventos sticky.",
    "debugSettings.stickyCallMembership": "Participação em chamadas sticky",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Clientes que só leem o estado da sala não verão você.",
    "debugSettings.indexSync": "Sincronização do índice de mensagens",
    "debugSettings.indexSyncHint":
        "As entradas do índice de pesquisa são trocadas com as suas outras sessões verificadas. Ambas as sessões precisam usar esta versão. Sessões: elegíveis / verificadas / todas. Blocos: enviados / recebidos.",
    "debugSettings.indexSyncOff":
        "A sincronização do índice não está ativa: é preciso ativar a indexação de salas criptografadas.",
    "debugSettings.indexSyncNow": "Sincronizar agora",
    "debugSettings.indexSyncNever": "nunca",
    "debugSettings.searchIndex": "Índice de pesquisa",
    "debugSettings.searchIndexHint":
        "Indexa agora todo o histórico de cada sala criptografada deste dispositivo, em vez de fazer isso devagar em segundo plano. Usa rede e armazenamento enquanto roda.",
    "debugSettings.searchIndexBuild": "Criar índice completo agora",
    "debugSettings.searchIndexCancel": "Cancelar",
    "debugSettings.searchIndexBar": "Progresso do índice completo",
    "debugSettings.searchIndexProgress":
        "{done} de {total} salas concluídas, {messages} mensagens adicionadas",
    "debugSettings.searchIndexPages": "{pages} páginas carregadas",
    "debugSettings.searchIndexCurrentRoom": "Indexando: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Atualizando as mensagens recentes de {room}",
    "debugSettings.searchIndexHistoryRoom": "Indexando {room}, até {date}",
    "debugSettings.searchIndexStartRoom":
        "Indexando {room}, chegou à primeira mensagem",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# sala teve um erro e será tentada novamente depois} other {# salas tiveram um erro e serão tentadas novamente depois}}",
    "debugSettings.searchIndexWaitingSync":
        "Aguardando a sincronização alcançar",
    "debugSettings.searchIndexComplete":
        "Concluído: todas as salas criptografadas estão indexadas.",
    "debugSettings.searchIndexPartial":
        "Concluído, mas {failed} salas ainda não foram concluídas. O rastreador em segundo plano vai tentar de novo.",
    "debugSettings.searchIndexStorage":
        "Interrompido: o armazenamento está quase cheio.",
    "debugSettings.prefetchTitle": "Download em segundo plano (Android)",
    "debugSettings.prefetchHint":
        "Baixa páginas criptografadas do histórico em segundo plano quando o app não está em primeiro plano. Continuam criptografadas até o índice lê-las.",
    "debugSettings.prefetchPages": "Páginas aguardando",
    "debugSettings.prefetchSize": "Tamanho",
    "debugSettings.prefetchRooms": "Salas",
    "debugSettings.prefetchLastRun": "Última execução",
    "debugSettings.prefetchLastResult": "Último resultado",
    "debugSettings.prefetchLastError": "Último erro",
    "debugSettings.prefetchRefresh": "Atualizar",
    "debugSettings.searchIndexAborted": "Cancelado.",
    "debugSettings.searchIndexUnavailable":
        "Interrompido: o índice não está em execução neste dispositivo.",
    "debugSettings.searchIndexDisabled":
        "Ative primeiro a indexação de salas criptografadas nas configurações de privacidade.",
    "debugSettings.searchIndexNotRunning":
        "O índice não está em execução agora. Ele começa quando o app terminar de carregar.",
    "debugSettings.indexSyncSessions": "Sessões",
    "debugSettings.indexSyncAsked": "Consultado",
    "debugSettings.indexSyncRoomsMissing": "Salas com lacunas",
    "debugSettings.indexSyncRequestsReceived": "Pedidos recebidos",
    "debugSettings.indexSyncChunks": "Blocos",
    "debugSettings.indexSyncMerged": "Entradas mescladas",
    "debugSettings.indexSyncRedactions": "Remoções sincronizadas",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Exibir todos os eventos da linha do tempo do Matrix no histórico do chat.",
    "debugSettings.ignoreCodecSupport": "Ignorar suporte a codecs informado",
    "debugSettings.ignoreCodecSupportHint":
        "Envia o codec escolhido mesmo que outros não o reproduzam",
    "debugSettings.h264ProfileFix": "Correção de perfil H.264 da GPU",
    "debugSettings.h264ProfileFixHint":
        "Mantém H.264 na GPU se o servidor pedir Constrained Baseline",
    "debugSettings.voiceProcessing": "Processamento de voz",
    "debugSettings.pauseGate": "Gate de pausas",
    "debugSettings.pauseGateHint":
        "Pausas 20 dB mais baixas. Pode cortar inícios suaves.",
    "debugSettings.noiseAttenuationLimit":
        "Limite de remoção de ruído: {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "Para DeepFilterNet3 e DPDFNet. 100 é sem limite (padrão {value}).",
    "debugSettings.soundboardInterval": "Intervalo da mesa de sons: {value} ms",
    "debugSettings.soundboardIntervalHint":
        "Sons mais rápidos da mesma pessoa são ignorados (padrão 250)",
    "debugSettings.syncStatus": "Status da sincronização",
    "debugSettings.clientLogs": "Logs do cliente",
    "debugSettings.clientLogsHint":
        "Tudo o que o aplicativo registrou desde que iniciou, sem tokens, senhas e chaves. Envie isto ao relatar um bug.",
    "debugSettings.copyLogs": "Copiar logs",
    "debugSettings.saveLogs": "Salvar logs",
    "debugSettings.clientLogsCopyFailed": "Não foi possível copiar os logs",
    "debugSettings.clientLogsSaveFailed": "Não foi possível salvar os logs",
    "debugSettings.webViewDebugging": "Depuração do WebView",
    "debugSettings.webViewDebuggingHint":
        "Inspecione por USB em chrome://inspect. Continua ativo ao reiniciar.",
    "debugSettings.syncLog": "Log de sincronização",
    "debugSettings.syncLogEmpty":
        "Nada registrado ainda. Reinícios, requisições com falha e redefinições da linha do tempo aparecem aqui.",
    "debugSettings.refresh": "Atualizar",
    "debugSettings.copied": "Copiado",
    "debugSettings.startupTiming": "Tempo de inicialização",
    "debugSettings.startupTimingHint":
        "Tempo desde o carregamento da página até cada etapa de inicialização. Copie para compartilhar.",
    "debugSettings.startupTimingEmpty":
        "Nenhuma etapa de inicialização registrada ainda.",
    "debugSettings.startupTimingRow": "+{dt} ms (em {at} ms)",
    "debugSettings.copyTiming": "Copiar tempos",
    "debugSettings.useSlidingSync": "Usar sliding sync",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Experimental. Mudar recarrega o app.",
    "debugSettings.pushStatus": "Status do push",
    "debugSettings.lastError": "Último erro: {lastError}",
    "debugSettings.runDiagnostics": "Executar diagnóstico",
    "debugSettings.homeserverPushers": "Pushers do servidor doméstico",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "O servidor doméstico não tem pushers registrados para esta conta.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Um pusher corresponde à URL do gateway configurada.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Nenhum pusher corresponde à URL do gateway configurada.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(nenhum)",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(ausente)",
    "debugSettings.vapidKey": "Chave VAPID: {value}",
    "debugSettings.permission": "permissão: {permission}",
    "debugSettings.subscription": "assinatura: {value}",
    "debugSettings.notFound": "não encontrado",
    "debugSettings.homeserverPusher": "pusher do servidor doméstico: {value}",
    "debugSettings.error": "erro: {error}",
    "debugSettings.gatewaySygnalFirebase": "Gateway (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Gateway acessível",
    "debugSettings.gatewayNotReachable": "Gateway inacessível",
    "debugSettings.nativeSessionPushEnrichment":
        "Sessão nativa (enriquecimento de push)",
    "debugSettings.homeserver": "servidor doméstico: {value}",
    "debugSettings.user": "usuário: {value}",
    "debugSettings.device": "dispositivo: {value}",
    "debugSettings.accessToken": "token de acesso: {value}",
    "debugSettings.hideMessageText": "ocultar texto da mensagem: {value}",
    "debugSettings.notificationRulesServer": "Regras de notificação (servidor)",
    "debugSettings.syncMode": "Modo de sincronização",
    "debugSettings.slidingSyncMsc4186": "Sliding sync (MSC4186)",
    "debugSettings.classicSyncV2": "/sync clássico (v2)",
    "debugSettings.syncState": "Estado da sincronização",
    "debugSettings.fallback": "Alternativa",
    "debugSettings.slidingSyncEndpoint": "Endpoint do sliding sync",
    "debugSettings.joinedRoomsLoaded": "Salas ingressadas carregadas",
    "debugSettings.roomListWindow": "Janela da lista de salas",
    "debugSettings.of": "{requested} de {total}",
    "debugSettings.platform": "Plataforma",
    "debugSettings.webOrDesktop": "Web/Desktop",
    "debugSettings.nativeCapacitor": "Nativo (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push ativado no build",
    "debugSettings.yes": "Sim",
    "debugSettings.no": "Não",
    "debugSettings.hideUpdatePrompts": "Ocultar avisos de atualização",
    "debugSettings.hideUpdatePromptsHint":
        "Sem banner nem aviso. Atualizações automáticas continuam.",
    "debugSettings.gatewayUrl": "URL do gateway",
    "debugSettings.appId2": "ID do app",
    "debugSettings.notificationPermission": "Permissão de notificação",
    "debugSettings.fcmToken": "Token FCM",
    "debugSettings.pushProvider": "Provedor de push",
    "debugSettings.unifiedPushDistributor": "Distribuidor UnifiedPush",
    "debugSettings.unifiedPushEndpoint": "Endpoint UnifiedPush",
    "debugSettings.unifiedPushGateway": "Gateway UnifiedPush",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher registrado nesta sessão",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Falha ao obter os pushers do servidor doméstico.",
    "debugSettings.set": "definido",
    "debugSettings.active": "ativo",
    "debugSettings.allNotificationsMasterRule":
        "Todas as notificações (regra mestre)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Pesquisar emoji…",
    "emojiPicker.searchEmoji2": "Pesquisar emoji",
    "emojiPicker.myEmojis": "Meus emojis",
    "emojiPicker.custom": "Personalizados",
    "emojiPicker.standard": "Padrão",
    "emojiPicker.myEmojis2": "Meus emojis",
    "emojiPicker.recentlyUsed": "Usados recentemente",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Dispensar",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Perfil estendido",
    "extendedProfileDebug.fetchFromServer": "Buscar do servidor",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Este servidor não oferece suporte a perfis estendidos.",
    "extendedProfileDebug.noneOrTheServerRefused":
        "nenhum, ou o servidor recusou",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Presença (GET /presence, direto do servidor): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "não divulgado (sem restrições)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Regras do servidor para campos (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile": "Falha ao buscar o perfil",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Não foi possível copiar para a área de transferência",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Suspender",
    "flashEmbed.resize": "Redimensionar player",
    "flashEmbed.resizeHint":
        "Arraste ou use as setas para redimensionar. Clique duas vezes para redefinir.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Encaminhar mensagem",
    "forwardMessageDialog.directMessage": "Mensagem direta",
    "forwardMessageDialog.searchRooms": "Pesquisar salas",
    "forwardMessageDialog.noJoinedRoomsFound":
        "Nenhuma sala em que você está foi encontrada",
    "forwardMessageDialog.forwarding": "Encaminhando…",
    "forwardMessageDialog.forward": "Encaminhar",
    "forwardMessageDialog.failedToForwardMessage":
        "Falha ao encaminhar a mensagem",
    "forwardMessageDialog.all": "Tudo",
    "forwardMessageDialog.forwardedTo": "Encaminhada para {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Encaminhada para # conversa} other {Encaminhada para # conversas}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Desktop",
    "proxySettings.network": "Rede",
    "proxySettings.proxy": "Proxy",
    "proxySettings.modeSystem": "Usar configurações do sistema",
    "proxySettings.modeDirect": "Sem proxy",
    "proxySettings.modeManual": "Manual",
    "proxySettings.modePac": "Configuração automática (PAC)",
    "proxySettings.launchFlagsInUse": "Flags de inicialização em uso:",
    "proxySettings.server": "Servidor proxy",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// ou https:// com host e porta. O Tor geralmente é socks5://127.0.0.1:9050.",
    "proxySettings.username": "Nome de usuário (opcional)",
    "proxySettings.password": "Senha (opcional)",
    "proxySettings.isolate": "Circuitos Tor separados por conta",
    "proxySettings.isolateHint":
        "Entra no proxy SOCKS5 com credenciais aleatórias para cada conta e servidor, para que o Tor use um circuito diferente para cada um. Substitui o nome de usuário e a senha.",
    "proxySettings.isolateUpdate":
        "Atualize o aplicativo para concluir a separação: até lá, solicitações em segundo plano das suas outras contas no mesmo homeserver ainda podem compartilhar um circuito.",
    "proxySettings.bypass": "Não usar o proxy para",
    "proxySettings.pacUrl": "URL do arquivo PAC",
    "proxySettings.calls": "Chamadas",
    "proxySettings.callsDefault": "Padrão (UDP direto, TCP pelo proxy)",
    "proxySettings.callsDirect":
        "Conectar diretamente aos servidores de chamada",
    "proxySettings.callsProxy": "Somente pelo proxy",
    "proxySettings.callsDefaultHint":
        "Não existe UDP por proxy, então o áudio da chamada normalmente vai direto e só passa pelo proxy quando a chamada precisa recorrer ao TCP.",
    "proxySettings.callsDirectHint":
        "A chamada inteira ignora o proxy: entrada, conexão com o servidor de chamada e áudio e vídeo por UDP ou TCP. Todo o resto continua usando o proxy. Os servidores de chamada veem seu endereço IP.",
    "proxySettings.callsProxyHint":
        "Sem conexões diretas, e os servidores de chamada nunca veem seu endereço IP: as chamadas passam pelo proxy até o relay TURN do servidor de chamada por TCP ou TLS. Se o servidor não oferecer relay TURN, as chamadas não conectam. Espere mais atraso.",
    "proxySettings.callsDirectUnavailable":
        "As chamadas não podem ignorar as configurações de proxy do sistema. Defina o proxy aqui (Manual ou PAC) para isso funcionar.",
    "proxySettings.callsDirectUnavailableManual":
        "As chamadas não podem ignorar as configurações de proxy do sistema. Defina o proxy aqui (Manual) para isso funcionar.",
    "proxySettings.androidBackgroundHint":
        "Notificações e respostas rápidas são buscadas fora do WebView e só funcionam por proxies socks5:// ou http://.",
    "proxySettings.unsupported":
        "Esta versão do Android System WebView não consegue definir um proxy. Atualize-a pela Play Store.",
    "proxySettings.callsDirectAddresses": "Enviado diretamente:",
    "proxySettings.save": "Salvar",
    "proxySettings.saved": "Salvo",
    "proxySettings.applyFailed": "Não foi possível aplicar: {error}",
    "generalSettings.minimiseToTrayOnClose":
        "Minimizar para a bandeja ao fechar",
    "generalSettings.keepZamRunningInTheSystem":
        "Mantém o Zam na bandeja em vez de sair",
    "generalSettings.runAtStartup": "Executar na inicialização",
    "generalSettings.startZamWhenYouLogIn":
        "Inicia o Zam quando você entra no computador.",
    "generalSettings.runAtStartupFailed": "Seu sistema não permitiu isso.",
    "generalSettings.startMinimized": "Iniciar minimizado na bandeja",
    "generalSettings.startMinimizedDesc":
        "Ao iniciar com o login, o Zam abre na bandeja do sistema.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "Não há configurações gerais disponíveis nesta plataforma.",

    // src/lib/components/settings/RichPresenceSettings.svelte
    "richPresence.heading": "Presença detalhada",
    "richPresence.share": "Compartilhar o que você está fazendo",
    "richPresence.shareHint":
        "De apps neste computador. Desative um a um abaixo.",
    "richPresence.arrpc": "Aplicativos que usam o Discord Rich Presence",
    "richPresence.arrpcHint": "Funciona melhor com o Discord fechado",
    "richPresence.scan": "Detectar jogos",
    "richPresence.scanHint":
        "Verifica os programas abertos a cada poucos segundos",
    "richPresence.scanNeedsPermission":
        "O sandbox do Flatpak não consegue ver outros programas. Para o Zam poder procurar jogos, execute este comando e depois reinicie o Zam:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Não foi possível procurar jogos: {error}",
    "richPresence.media": "Informar reprodução de mídia",
    "richPresence.mediaHint":
        "Músicas e vídeos. Desative players um a um abaixo.",
    "richPresence.mediaFailed":
        "Não foi possível ler a reprodução de mídia: {error}",
    "richPresence.socket": "Também escutando em {path}.",
    "richPresence.arrpcNeedsShare": "Ative o compartilhamento primeiro.",
    "richPresence.listening": "Escutando aplicativos na porta {port}.",
    "richPresence.listenFailed": "Não foi possível começar a escutar: {error}",
    "richPresence.arrpcFailed": "Não foi possível iniciar o arRPC: {error}",
    "richPresence.hostNeedsPermission":
        "O sandbox do Flatpak não consegue controlar outros programas. Para o Zam poder fazer isso, execute este comando e depois reinicie o Zam:",
    "richPresence.fake": "Fingir que o Discord está em execução",
    "richPresence.fakeHint":
        "Alguns apps só compartilham se o Discord parecer aberto",
    "richPresence.fakeFailed": "Não foi possível iniciá-lo: {error}",
    "richPresence.discordFirst":
        "O Discord iniciou antes do Zam, então os aplicativos informam ao Discord e o Zam não os vê.",
    "richPresence.restartDiscord": "Reiniciar o Discord",
    "richPresence.restartDiscordTitle": "Reiniciar o Discord?",
    "richPresence.restartDiscordBody":
        "O Discord vai fechar e abrir novamente, o que encerra qualquer chamada ou transmissão em que você estiver. O Zam assume o primeiro lugar para que os aplicativos informem a ele, e o Zam repassa ao Discord o que eles informam.",
    "richPresence.restartDiscordFailed":
        "Não foi possível reiniciar o Discord: {error}",
    "richPresence.autoRestart": "Reiniciar o Discord automaticamente",
    "richPresence.autoRestartHint":
        "Uma vez ao abrir o Zam. Encerra chamadas e transmissões do Discord.",
    "richPresence.publishFailed": "Não foi possível atualizar seu perfil.",
    "richPresence.gameList": "Lista de jogos: {count} jogos, atualizada {when}",
    "richPresence.gameListDownloading": "Baixando a lista de jogos do Discord…",
    "richPresence.gameListFailed":
        "Não foi possível baixar a lista de jogos: {error}",
    "richPresence.addedGames": "Jogos registrados",
    "richPresence.addedGamesHint":
        "Jogos, aplicativos e players de mídia encontrados em execução, e programas que você mesmo adiciona. Cada um é permitido no seu perfil por padrão; desative os que você não quiser. Os jogos só são encontrados enquanto “Detectar jogos” estiver ativado, e os players de mídia só enquanto “Informar reprodução de mídia” estiver ativado.",
    "richPresence.addGame": "Adicionar um jogo",
    "richPresence.pickProgram": "Escolha um programa em execução",
    "richPresence.searchPrograms": "Pesquisar programas em execução",
    "richPresence.noPrograms": "Nenhum programa em execução encontrado.",
    "richPresence.gameName": "Nome exibido no seu perfil",
    "richPresence.refreshPrograms": "Atualizar",
    "richPresence.lastPlayed": "Jogado pela última vez {when}",
    "richPresence.neverPlayed": "Ainda não jogado",
    "richPresence.apps": "Aplicativos",
    "richPresence.noApps":
        "Nenhum aplicativo informou algo ainda. Os que informarem aparecerão aqui, permitidos a menos que você os desative.",
    "richPresence.allowApp": "Permitir {name}",
    "richPresence.forgetApp": "Esquecer {name}",
    "richPresence.forget": "Esquecer",
    "richPresence.viaDiscord": "Jogo ou Discord Rich Presence",
    "richPresence.viaMatrix": "Aplicativo Matrix",
    "richPresence.viaScan": "Varredura de processos",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Player de mídia",
    "richPresence.viaPlugin": "Plugin",
    "richPresence.viaWidget": "Widget do Matrix",
    "richPresence.widgetsTitle": "Widgets do Matrix",
    "richPresence.widgetsToggle": "Compartilhar o widget que você tem aberto",
    "richPresence.widgetsHint": "Mostra o nome do widget, nunca a sala",
    "richPresence.widget.details": "Usando um widget",
    "richPresence.blocked": "Bloqueado",
    "richPresence.allowed": "Permitido",

    // src/lib/components/ui/RichPresenceCard.svelte
    "richPresenceCard.playing": "Jogando {name}",
    "richPresence.sharingTitle": "Exibido no seu perfil",
    "richPresenceCard.listening": "Ouvindo {name}",
    "richPresenceCard.elapsed": "{time} decorridos",
    "richPresenceCard.remaining": "{time} restantes",
    "richPresenceCard.openLinkTitle": "Abrir este link?",
    "richPresenceCard.openLinkBody":
        "{name} está pedindo para abrir este endereço no seu navegador:",
    "richPresenceCard.openidWarning":
        "Este link também leva um token OpenID da sua conta Matrix. O site pode usá-lo para descobrir seu ID Matrix e seu servidor doméstico, e verá seu endereço IP.",
    "richPresenceCard.open": "Abrir",
    "richPresenceCard.openFailed": "Não foi possível obter um token OpenID.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Os favoritos estão bloqueados neste dispositivo. Desbloqueie-os antes de alterá-los.",
    "favourites.saveFailed":
        "Não foi possível guardar os seus favoritos. A alteração foi desfeita.",
    "favourites.lockedHint":
        "Os favoritos estão bloqueados neste dispositivo. Introduza a sua chave de recuperação ou verifique este dispositivo para os ver e alterar.",
    "favourites.unlock": "Desbloquear",
    "privateData.locked":
        "Os dados privados estão bloqueados neste dispositivo. Desbloqueie primeiro a encriptação.",
    "privateData.keySaveFailed":
        "Não foi possível guardar a chave de dados privados no armazenamento secreto da sua conta. Será tentado de novo na próxima vez que desbloquear.",
    "privateData.unlockToEncrypt":
        "Para criptografar seus GIFs favoritos, este dispositivo precisa ser confirmado primeiro, para que seus outros dispositivos possam lê-los. Use sua chave de recuperação ou aprove este dispositivo a partir de outro.",
    "privateData.unlockToDecrypt":
        "Seus GIFs favoritos estão criptografados. Para lê-los neste dispositivo, obtenha a chave de outro dos seus dispositivos ou digite sua chave de recuperação.",
    "settingsSearch.encryptFavouriteGifs": "Encriptar GIFs favoritos",
    "privateData.toggleLabel": "Encriptar GIFs favoritos",
    "privateData.toggleHelp":
        "Outros dispositivos precisam da sua chave de recuperação",
    "privateData.offWarning":
        "Ao desativar, os seus GIFs favoritos voltam a ficar legíveis pelo servidor doméstico.",
    "privateData.turnOff": "Desativar encriptação",
    "privateData.enableFailed":
        "Não foi possível encriptar os seus GIFs favoritos. Nada foi alterado.",
    "privateData.disableFailed":
        "Não foi possível desativar a encriptação dos seus GIFs favoritos. Nada foi alterado.",
    "gifPicker.searchFavourites": "Pesquisar favoritos…",
    "gifPicker.searchKlipy": "Pesquisar no KLIPY…",
    "gifPicker.searchTenor": "Pesquisar no Tenor…",
    "gifPicker.searchFavourites2": "Pesquisar favoritos",
    "gifPicker.searchGifs": "Pesquisar GIFs",
    "gifPicker.gifResults": "Resultados de GIFs",
    "gifPicker.noFavouriteGifsYetStarA":
        "Nenhum GIF favorito ainda. Marque um GIF com estrela para salvá-lo aqui.",
    "gifPicker.favourites": "Favoritos",
    "gifPicker.gifTagged": "GIF com as tags {join}",
    "gifPicker.favouriteGif": "GIF favorito {value}",
    "gifPicker.editTags": "Editar tags",
    "gifPicker.catFunny": "gato, engraçado",
    "gifPicker.commaSeparatedEnterToSave":
        "Separadas por vírgula · Enter para salvar",
    "gifPicker.trending": "Em alta",
    "gifPicker.gifResult": "Resultado de GIF {value}",
    "gifPicker.favourite": "Favorito",
    "gifPicker.poweredByKlipy": "Com tecnologia KLIPY",
    "gifPicker.searchGifsOn": "Buscar GIFs em",
    "gifPicker.poweredByTenor": "Com tecnologia Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Adicionar imagem",
    "imagePackEditor.newPack": "Novo pacote",
    "imagePackEditor.packName": "Nome do pacote",
    "imagePackEditor.shortcode": "código curto",
    "imagePackEditor.useAsEmoji": "Usar como emoji",
    "imagePackEditor.useAsSticker": "Usar como figurinha",
    "imagePackEditor.inheritedFrom": "Herdado de {sourceName}",
    "imagePackEditor.sticker": "Figurinha",
    "imagePackEditor.removeImage": "Remover imagem",
    "imagePackEditor.noCustomImages": "Nenhuma imagem personalizada",
    "imagePackEditor.emotes": "Emotes de {value}",
    "imagePackEditor.room": "Sala",
    "imagePackEditor.chooseAtLeastOneUsage": "Escolha pelo menos um uso.",
    "imagePackEditor.enterAPackName": "Digite um nome para o pacote.",
    "imagePackEditor.uploadFailed": "Falha no envio",
    "imagePackEditor.failedToUpdateUsage": "Falha ao atualizar o uso",
    "imagePackEditor.failedToRemoveImage": "Falha ao remover a imagem",
    "imagePackEditor.failedToUpdatePack": "Falha ao atualizar o pacote",
    "imagePackEditor.addToMine": "Adicionar aos meus",
    "imagePackEditor.addAllToMyPack":
        "Copiar todas as imagens deste pacote para o seu próprio pacote",
    "imagePackEditor.addImageToMyPack":
        "Copiar esta imagem para o seu próprio pacote",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {# imagem adicionada ao seu pacote.} other {# imagens adicionadas ao seu pacote.}}",
    "imagePackEditor.alreadyInYourPack": "Já está no seu pacote.",
    "imagePackEditor.editDetails": "Editar detalhes",
    "imagePackEditor.deletePack": "Excluir pacote",
    "imagePackEditor.removeImageDetail":
        "A imagem deixará de estar disponível para todos que usam este pacote. As mensagens já enviadas continuarão a exibi-la.",
    "imagePackEditor.deletePackDetail":
        "O pacote e todas as suas imagens serão excluídos.",
    "imagePackEditor.useInAllRooms": "Usar em todas as minhas salas",
    "imagePackEditor.useInAllRoomsHint":
        "Os emojis e figurinhas dele aparecem em todo lugar em que você conversa.",
    "imagePackEditor.attribution": "Crédito: {value}",
    "imagePackEditor.attributionPlaceholder": "Crédito / atribuição (opcional)",
    "imagePackEditor.uploadPackAvatar": "Enviar ícone do pacote",
    "imagePackEditor.removePackAvatar": "Remover ícone",
    "imagePackEditor.avatarReady": "Ícone enviado, salve para aplicar.",
    "sharedPackSettings.yourPackDetails": "Detalhes do seu pacote",
    "sharedPackSettings.enabledEverywhere":
        "Pacotes ativados em todas as salas",
    "sharedPackSettings.enabledEverywhereHint":
        "Pacotes das salas em que você está podem ser usados em qualquer sala, não só na sala a que pertencem. Enviar um emoji digitando o :nome: dele ativa o pacote.",
    "sharedPackSettings.autoEnabled":
        "Pacote ativado em todas as suas salas: {name}",
    "sharedPackSettings.undo": "Desfazer",
    "sharedPackSettings.availableInYourRooms": "Pacotes nas suas salas",
    "sharedPackSettings.searchPacks": "Pesquisar pacotes",
    "sharedPackSettings.noPacksFound": "Nenhum pacote encontrado",
    "sharedPackSettings.noneEnabled": "Nenhum pacote ativado em todas as salas",
    "sharedPackSettings.enable": "Usar em todo lugar",
    "sharedPackSettings.disable": "Parar de usar em todo lugar",
    "sharedPackSettings.remove": "Remover",
    "sharedPackSettings.unavailable":
        "Indisponível: você não está mais em {room} ou o pacote foi removido",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# imagem} other {# imagens}}",
    "sharedPackSettings.failedToSave": "Falha ao salvar",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Caixa de entrada",
    "inboxPanel.noPendingInvites": "Nenhum convite pendente",
    "inboxPanel.roomInvitesWillAppearHere":
        "Os convites para salas aparecerão aqui.",
    "inboxPanel.pendingInvites": "Convites pendentes: {length}",
    "inboxPanel.invitedBy": "Convidado por {sender}",
    "inboxPanel.invitedYou": "{sender} convidou você",
    "inboxPanel.ignore": "Ignorar",
    "inboxPanel.accept": "Aceitar",
    "inboxPanel.pendingJoinRequests": "Pedidos de entrada pendentes: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Você pediu para entrar - aguardando alguém deixar você entrar.",
    "inboxPanel.cancelRequest": "Cancelar pedido",
    "inboxPanel.failedToAcceptInvite": "Falha ao aceitar o convite",
    "inboxPanel.failedToRejectInvite": "Falha ao recusar o convite",
    "inboxPanel.failedToCancelJoinRequest":
        "Falha ao cancelar o pedido de entrada",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Chamada recebida",
    "incomingCallCard.declineCallFrom": "Recusar chamada de {name}",
    "incomingCallCard.accept": "Atender",
    "incomingCallCard.acceptCallFrom": "Atender chamada de {name}",
    "incomingCallCard.unknown": "Desconhecido",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Convidar pessoas para",
    "invitePanel.invited": "Convidado",
    "invitePanel.failed": "Falhou",
    "invitePanel.inviteByEmail": "Convidar por e-mail",
    "invitePanel.nameExampleCom": "nome@exemplo.com",
    "invitePanel.inviting": "Convidando…",
    "invitePanel.invite": "Convidar",
    "invitePanel.invite2": "Convidar {length}",
    "invitePanel.enterAValidEmailAddress":
        "Digite um endereço de e-mail válido.",
    "invitePanel.couldNotSendTheEmailInvite":
        "Não foi possível enviar o convite por e-mail",
    "invitePanel.couldNotSendTheInvite": "Não foi possível enviar o convite",
    "invitePanel.sharesHistory":
        "As pessoas que você convidar talvez possam ler mensagens anteriores, inclusive as criptografadas.",
    "invitePanel.thisRoom": "esta sala",
    "invitePanel.thisSpace": "este espaço",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Entrar nesta sala?",
    "joinConsentDialog.youClickedALinkTo": "Você clicou em um link para",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". Entrar compartilha seu ID Matrix com todos na sala e a adiciona à sua lista de salas.",
    "joinConsentDialog.thisOpensRoom": "Isto abre a sala",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Aviso: este link aponta para um servidor diferente do da sala para a qual ele resolve. Continue somente se você confiar em quem o enviou.",
    "joinConsentDialog.joinRoom": "Entrar na sala",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Fechar visualizador de {mediaNoun}",
    "lightbox.viewer": "Visualizador de {MediaNoun}{value}",
    "lightbox.jumpToMessage": "Ir para a mensagem",
    "lightbox.download": "Baixar",
    "lightbox.previous": "Anterior",
    "lightbox.previous2": "{mediaNoun} anterior",
    "lightbox.next": "Próximo",
    "lightbox.next2": "{mediaNoun} seguinte",
    "lightbox.couldNotLoadThisVideoUse":
        "Não foi possível carregar este vídeo. Use Baixar para salvá-lo.",
    "lightbox.video": "Vídeo",
    "lightbox.image": "Imagem",
    "lightbox.videoNoun": "vídeo",
    "lightbox.imageNoun": "imagem",
    "lightbox.zoomIn": "Aumentar zoom",
    "lightbox.zoomOut": "Diminuir zoom",
    "lightbox.zoomReset": "Redefinir zoom",
    "lightbox.fitToScreen": "Ajustar à tela",
    "lightbox.actualSize": "Tamanho real",
    "messagesMediaSettings.fitImagesToScreen": "Ajustar imagens à tela",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Amplia imagens pequenas no visualizador",
    "messagesMediaSettings.blurredPreviews": "Pré-visualizações desfocadas",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Mostra uma versão desfocada da imagem enquanto ela carrega, quando o aplicativo do remetente a incluiu.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "Vídeo do YouTube",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Carregar isso contata o site que o hospeda, o que revela seu endereço IP",
    "linkPreview.loadPreviewMedia": "Carregar mídia da prévia",
    "linkPreview.playVideo": "Reproduzir vídeo",
    "linkPreview.showPostFrom": "Mostrar a publicação do {site}",
    "linkPreview.replyingTo": "Em resposta a",
    "linkPreview.showMore": "Mostrar mais",
    "linkPreview.showLess": "Mostrar menos",
    "linkPreview.translatedFrom": "Traduzido do {language}",
    "linkPreview.showOriginal": "Mostrar original",
    "linkPreview.showTranslation": "Mostrar tradução",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} voto} other {{votes} votos}}",
    "linkPreview.pollFinal": "Resultados finais",
    "linkPreview.pollEnds": "Termina {date}",
    "linkPreview.quoteUnavailable": "Esta publicação não está disponível.",
    "linkPreview.communityNote": "Os leitores adicionaram contexto",
    "linkPreview.repostCount":
        "{count, plural, one {# repost} other {# reposts}}",
    "linkPreview.likeCount":
        "{count, plural, one {# curtida} other {# curtidas}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Abrir mapa",
    "liveLocationBanner.sharingLiveLocation":
        "Compartilhando localização em tempo real",
    "liveLocationBanner.lastUpdatedAt":
        " · última atualização às {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Mapa",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} está compartilhando localização em tempo real",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length} pessoas compartilhando localização em tempo real",
    "liveLocationBanner.viewMap": "Ver mapa",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Voltar",
    "liveLocationMapView.liveLocation": "Localização em tempo real",
    "liveLocationMapView.recenter": "Recentralizar",
    "liveLocationMapView.waitingForALocationFix": "Aguardando a localização…",
    "liveLocationMapView.sharingLiveLocation":
        "Compartilhando localização em tempo real",
    "liveLocationMapView.lastUpdatedAt":
        "última atualização às {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "Nenhum compartilhamento em tempo real ativo nesta sala.",
    "liveLocationMapView.you": "Você",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Entrar",
    "loginView.register": "Registrar",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Adicionar uma conta",
    "loginView.welcomeBack": "Bem-vindo de volta!",
    "loginView.signInWithAnotherMatrixAccount": "Entrar com outra conta Matrix",
    "loginView.signInToYourMatrixAccount": "Entre na sua conta Matrix",
    "loginView.createAnAccount": "Criar uma conta",
    "loginView.registerOnAMatrixHomeserver":
        "Registrar-se em um servidor doméstico Matrix",
    "loginView.homeserver": "Servidor doméstico",
    "loginView.username": "Nome de usuário",
    "loginView.password": "Senha",
    "loginView.showPassword": "Mostrar senha",
    "loginView.registrationToken": "Token de registro",
    "loginView.ifRequired": "(se necessário)",
    "loginView.leaveBlankIfNotRequired":
        "Deixe em branco se não for necessário",
    "loginView.useSlidingSync": "Usar sliding sync",
    "loginView.fasterStartupOnServersThatSupport":
        "Inicialização mais rápida em servidores que oferecem suporte.",
    "loginView.pleaseWait": "Aguarde…",
    "loginView.logIn": "Entrar",
    "loginView.createAccount": "Criar conta",
    "loginView.donTHaveAnAccount": "Não tem uma conta?",
    "loginView.alreadyHaveAnAccount": "Já tem uma conta?",
    "loginView.signIn2": "Entrar",
    "loginView.backTo": "← Voltar para {activeUserId}",
    "loginView.orContinueAs": "Ou continue como",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Suas credenciais são enviadas diretamente ao seu servidor doméstico e nunca são armazenadas por este aplicativo além do seu dispositivo.",
    "loginView.loggingIn": "Entrando…",
    "loginView.loginFailedCheckYourCredentials":
        "Falha ao entrar. Verifique suas credenciais.",
    "loginView.creatingAccount": "Criando conta…",
    "loginView.registrationFailed": "Falha no registro.",
    "loginView.or": "ou",
    "loginView.continueWithSso": "Continuar com SSO",
    "loginView.continueWith": "Continuar com {name}",
    "loginView.redirectingToSso":
        "Redirecionando para o seu provedor de login…",
    "loginView.finishSsoInBrowser":
        "Conclua o login no navegador e depois volte aqui.",
    "loginView.ssoCouldNotBeVerified":
        "Não foi possível verificar o login único. Tente novamente.",
    "loginView.ssoFailed": "Falha no login único.",
    "loginView.continue": "Continuar",
    "loginView.signInOnProviderPage":
        "Você vai entrar na página do seu próprio servidor doméstico e depois voltar aqui.",
    "loginView.oauthCancelled": "O login foi cancelado.",
    "loginView.oauthDenied":
        "O provedor de login recusou a solicitação: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "Não foi possível verificar o login. Tente novamente.",
    "loginView.oauthFailed": "Falha no login. Tente novamente.",
    "loginView.oauthRegistrationRefused":
        "Este servidor não permitiu que o Zam se registrasse para o login.",
    "loginView.oauthRegistrationRefusedFallback":
        "Este servidor não permitiu que o Zam se registrasse para o login. Use uma das outras opções abaixo.",
    "loginView.oauthRegistrationRefusedReason": "O servidor disse: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "O Zam não conseguiu contactar o servidor para se registar no início de sessão. Verifique a ligação e tente novamente.",
    "loginView.checkingServer": "Verificando servidor…",
    "loginView.homeserverHint":
        "A parte depois dos dois-pontos em @voce:servidor.",
    "loginView.homeserverHintRegister":
        "Sua conta ficará neste servidor. Não tem certeza? O matrix.org é gratuito e aberto a todos.",
    "loginView.oauthLoginExplainer":
        "{server} faz seu login na própria página de conta. O Zam a abre, e você volta direto para cá já conectado.",
    "loginView.oauthRegisterExplainer":
        "{server} cria novas contas na própria página de conta. O Zam a abre; escolha ali um nome de usuário e uma senha, e você volta direto para cá já conectado.",
    "loginView.continueTo": "Continuar para {host}",
    "loginView.createAccountOn": "Criar conta em {server}",
    "loginView.advancedOptions": "Opções avançadas",

    // src/lib/components/layout/EncryptionSetupDialog.svelte
    "encryptionSetup.setupTitle": "Proteja suas mensagens",
    "encryptionSetup.setupBody":
        "Suas conversas privadas são criptografadas de ponta a ponta. Configure a recuperação para poder lê-las em qualquer dispositivo em que você entrar depois, mesmo que perca este. Leva alguns segundos.",
    "encryptionSetup.passwordBody":
        "Digite a senha da sua conta para confirmar que é você.",
    "encryptionSetup.setUp": "Configurar recuperação",
    "encryptionSetup.later": "Agora não",
    "encryptionSetup.saveKeyTitle": "Salve sua chave de recuperação",
    "encryptionSetup.saveKeyBody":
        "Esta chave desbloqueia suas mensagens criptografadas em um novo dispositivo. Ela é mostrada apenas uma vez: salve-a em um gerenciador de senhas ou baixe-a. Sem ela, perder um dispositivo pode significar perder mensagens.",
    "encryptionSetup.downloadKey": "Baixar",
    "encryptionSetup.keyFileHeader":
        "Chave de recuperação do Zam para {userId}",
    "encryptionSetup.doneTitle": "Tudo pronto",
    "encryptionSetup.doneBody":
        "A criptografia está configurada neste dispositivo. Suas mensagens e seu histórico de outros dispositivos estão disponíveis aqui.",
    "encryptionSetup.confirmTitle": "Confirme que é você",
    "encryptionSetup.confirmBody":
        "Esta conta já usa criptografia. Confirme este novo dispositivo para que ele possa ler suas mensagens e seu histórico criptografados.",
    "encryptionSetup.useAnotherDevice": "Usar outro dispositivo",
    "encryptionSetup.useRecoveryKey": "Usar chave de recuperação",
    "encryptionSetup.verifyInsteadHint":
        "Aprovar este dispositivo a partir de um em que você já está conectado funciona sem a chave de recuperação.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Nenhum dispositivo respondeu. Abra o Zam em um dispositivo onde isso já funciona e tente novamente.",
    "encryptionSetup.fromOtherDeviceNone":
        "Não há outro dispositivo verificado para perguntar. Use sua chave de recuperação.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Mantenha o Zam aberto em um dispositivo onde isso já funciona. Ele envia a chave sozinho; não é preciso aprovar nada.",
    "encryptionSetup.fromOtherDeviceTitle":
        "Perguntando aos seus outros dispositivos",
    "encryptionSetup.fromOtherDevice": "Obter de outro dispositivo",
    "encryptionSetup.anotherDeviceHint":
        "Outro dispositivo é aquele em que você já está conectado, como o aplicativo Zam ou Element no seu celular. Ele mostrará uma solicitação para aprovar.",
    "encryptionSetup.recoveryKeyHint":
        "Sua chave de recuperação começa com “EsT”. Você a salvou quando configurou a criptografia pela primeira vez.",
    "encryptionSetup.cantConfirm":
        "Perdeu sua chave de recuperação e os outros dispositivos?",
    "encryptionSetup.enterKeyTitle": "Digite sua chave de recuperação",
    "encryptionSetup.enterKeyBody":
        "Cole a chave de recuperação que você salvou ao configurar a criptografia. Os espaços não importam.",
    "encryptionSetup.enterPassphraseBody":
        "Digite a frase secreta de recuperação que você escolheu ao configurar a criptografia.",
    "encryptionSetup.back": "Voltar",
    "encryptionSetup.connectBackupTitle": "Restaure seu histórico de mensagens",
    "encryptionSetup.connectBackupBody":
        "Este dispositivo está verificado, mas ainda não está conectado ao backup das suas mensagens criptografadas. Digite sua chave de recuperação para restaurar seu histórico.",
    "encryptionSetup.checking": "Verificando sua criptografia…",
    "encryptionSetup.tryAgain": "Tentar novamente",
    "encryptionSetup.openSecuritySettings": "Abrir configurações de segurança",

    // src/lib/matrix/registration.ts
    "registration.cancelled": "A criação da conta foi cancelada.",
    "registration.noSupportedFlow":
        "Este servidor pede uma etapa de cadastro que o Zam não consegue concluir. Tente criar a conta no site do próprio servidor.",
    "registration.stageKeptFailing":
        "O servidor continuou rejeitando uma etapa do cadastro. Tente novamente.",
    "registration.userInUse":
        "Esse nome de usuário já está em uso. Tente outro.",
    "registration.invalidUsername":
        "Esse nome de usuário não é permitido. Use letras minúsculas, números e . _ = - /",
    "registration.exclusiveUsername":
        "Esse nome de usuário é reservado neste servidor. Tente outro.",
    "registration.weakPassword":
        "Essa senha é fraca demais. Tente uma mais longa.",
    "registration.weakPasswordReason": "Essa senha é fraca demais: {reason}",
    "registration.emailInUse":
        "Esse endereço de e-mail já é usado por outra conta.",
    "registration.emailNotAllowed":
        "Este servidor não aceita esse endereço de e-mail.",
    "registration.rateLimited":
        "Muitas tentativas. Aguarde um minuto e tente novamente.",
    "registration.stepNotAccepted":
        "O servidor não aceitou essa etapa. Tente novamente.",
    "registration.closed": "Este servidor não está aceitando novas contas.",
    "registration.invalidToken":
        "Esse token de registro não é válido. Verifique-o e tente novamente.",
    "registration.refused": "O servidor se recusou a criar a conta.",
    "registration.refusedReason":
        "O servidor se recusou a criar a conta: {reason}",
    "registration.serverUnreachable":
        "Não foi possível alcançar o servidor. Verifique o endereço e sua conexão.",
    "registration.usernameLowercase":
        "Os nomes de usuário devem estar em letras minúsculas.",
    "registration.usernameCharacters":
        "Use apenas letras minúsculas, números e . _ = - /",
    "registration.usernameHint":
        "Escolha um nome de usuário. As pessoas vão encontrar você por ele.",
    "registration.usernameAvailable": "{userId} está disponível",
    "registration.yourAddressWillBe": "Seu endereço será {userId}",
    "registration.confirmPassword": "Confirmar senha",
    "registration.passwordsDontMatch": "As senhas não coincidem.",
    "registration.closedOnServer":
        "{server} não está aceitando novas contas no momento. Escolha outro servidor para criar uma.",
    "registration.useOtherServer": "Criar uma conta em {server} em vez disso",
    "registration.tokenTitle": "Token de registro",
    "registration.tokenBody":
        "{server} é somente por convite. Digite o token de registro que o administrador do servidor passou a você.",
    "registration.termsTitle": "Aceite os termos do servidor",
    "registration.termsBody":
        "{server} pede que você aceite estes termos antes de criar sua conta:",
    "registration.termsAccept": "Li e aceito estes termos",
    "registration.emailTitle": "Confirme seu e-mail",
    "registration.emailBody":
        "{server} precisa de um endereço de e-mail para criar sua conta. Enviaremos um link para confirmá-lo.",
    "registration.emailPlaceholder": "voce@exemplo.com",
    "registration.sendEmail": "Enviar e-mail",
    "registration.emailSent":
        "Enviamos um link para {email}. Abra-o, volte aqui e pressione Continuar.",
    "registration.emailNotConfirmed":
        "O e-mail ainda não foi confirmado. Abra o link nele e pressione Continuar.",
    "registration.emailConfirmed": "Continuar",
    "registration.captchaTitle": "Prove que você não é um robô",
    "registration.captchaBody":
        "{server} quer que você resolva um captcha. Ele abre na página do servidor; volte aqui quando terminar.",
    "registration.fallbackTitle": "Mais uma etapa",
    "registration.fallbackBody":
        "{server} precisa que você conclua uma etapa na própria página dele. Volte aqui quando terminar.",
    "registration.openStepPage": "Abrir página",
    "registration.stepDone": "Terminei",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Membros: {length}",
    "memberList.activeOnly": "Mostrando apenas os membros ativos",
    "memberList.creators": "Criadores: {length}",
    "memberList.admins": "Administradores: {length}",
    "memberList.admin": "Administrador",
    "memberList.moderators": "Moderadores: {length}",
    "memberList.defaultRoleMember": "Membro",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label} esta mensagem?",
    "messageActionsSheet.messageActions": "Ações da mensagem",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Solte para anexar",
    "messageArea.unreadNotifications": "Notificações não lidas",
    "messageArea.encryptionEnabled": "Criptografia ativada",
    "messageArea.joiningVoiceCall": "Entrando na chamada de voz…",
    "messageArea.startVoiceCall": "Iniciar chamada de voz",
    "messageArea.showCall": "Abrir visualização da chamada",
    "messageArea.searchMessages": "Pesquisar mensagens",
    "messageArea.threads": "Tópicos",
    "messageArea.toggleThreadsList": "Mostrar/ocultar lista de tópicos",
    "messageArea.unreadThreadMentions": "Menções não lidas em tópicos",
    "messageArea.unreadThreads": "Tópicos não lidos",
    "messageArea.pinnedMessages": "Mensagens fixadas",
    "messageArea.notificationsInbox": "Caixa de notificações",
    "messageArea.mediaAndFiles": "Mídia e arquivos",
    "messageArea.toggleMemberList": "Mostrar/ocultar lista de membros",
    "messageArea.more": "Mais",
    "messageArea.moreRoomOptions": "Mais opções da sala",
    "messageArea.messageTimeline": "Linha do tempo de mensagens",
    "messageArea.welcomeTo": "Bem-vindo a #",
    "messageArea.thisIsTheBeginningOfThe": "Este é o início da sala #",
    "messageArea.loadingHistory": "Carregando mensagens mais antigas",
    "messageArea.room": ".",
    "messageArea.dmStart":
        "Este é o início do seu histórico de mensagens diretas com {name}.",
    "messageArea.newMessages": "Novas mensagens",
    "messageArea.unreadSince":
        "{count, plural, one {# nova mensagem desde {since}} other {# novas mensagens desde {since}}}",
    "messageArea.markAsRead": "Marcar como lida",
    "messageArea.unreadSinceMany": "{count}+ novas mensagens desde {since}",
    "messageArea.unreadMany": "{count}+ novas mensagens",
    "messageArea.messageFromABlockedUser": "Mensagem de um usuário bloqueado",
    "messageArea.thisRoomHasBeenUpgraded": "Esta sala foi atualizada",
    "messageArea.goToNewRoom": "Ir para a nova sala",
    "messageArea.joinNewRoom": "Entrar na nova sala",
    "messageArea.jumpToPresent": "Ir para o presente",
    "messageArea.searchingForMessage": "Procurando a mensagem…",
    "messageArea.viewingMessageContext": "Vendo o contexto da mensagem",
    "messageArea.returnToLive": "Voltar ao vivo",
    "messageArea.closePanel": "Fechar painel",
    "messageArea.someone": "Alguém",
    "messageArea.pinnedMessagesCount": "Mensagens fixadas ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Mostrar entradas",
    "messagesMediaSettings.showJoinEventsDesc":
        "Uma linha na linha do tempo quando alguém entra na sala.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Ocultar entradas de quem não pode enviar mensagens",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "Em salas onde só algumas pessoas podem escrever, só as entradas delas ganham uma linha.",
    "messagesMediaSettings.showLeaveEvents": "Mostrar saídas",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Uma linha quando alguém sai, é removido ou banido.",
    "membershipLine.joined": "entrou na sala",
    "membershipLine.left": "saiu da sala",
    "membershipLine.kicked": "foi removido por {actor}",
    "membershipLine.banned": "foi banido por {actor}",
    "membershipLine.reason": "Motivo: {reason}",
    "messagesMediaSettings.pingOnReply": "Avisar ao responder",
    "messagesMediaSettings.pingOnReplyDescription":
        "Respostas notificam o autor. Dá para mudar em cada uma.",
    "messageInput.pingOn": "@ LIGADO",
    "messageInput.pingOff": "@ DESLIGADO",
    "messageInput.pingOnTitle": "Avisar o autor",
    "messageInput.pingOffTitle": "Não avisar o autor",
    "messageInput.replyingTo": "Respondendo a {replyTargetName}",
    "messageInput.cancelReplyEsc": "Cancelar resposta (Esc)",
    "messageInput.editingMessage": "Editando mensagem",
    "messageInput.cancelEditEsc": "Cancelar edição (Esc)",
    "messageInput.editFailed": "Não foi possível salvar a edição",
    "messageInput.editAttachment": "Editar anexo",
    "messageInput.editAttachment2": "Editar anexo {name}",
    "messageInput.custom": "personalizado",
    "messageInput.yourEmotes": "Seus emotes",
    "messageInput.yourNextMessageWillStartA":
        "Sua próxima mensagem iniciará um",
    "messageInput.thread": "tópico",
    "messageInput.cancelThreadCreation": "Cancelar criação do tópico",
    "messageInput.favouriteGifs": "GIFs favoritos",
    "messageInput.sendMessage": "Enviar mensagem",
    "messageInput.isTyping": "{value} está digitando…",
    "messageInput.andAreTyping": "{value} e {value2} estão digitando…",
    "messageInput.andAreTyping2":
        "{value}, {value2} e {value3} estão digitando…",
    "messageInput.severalPeopleAreTyping": "Várias pessoas estão digitando…",
    "messageInput.noPermissionToSend":
        "Você não tem permissão para enviar mensagens aqui",
    "messageInput.selectARoomToStartChatting":
        "Selecione uma sala para começar a conversar",
    "messageInput.replyInThread": "Responder no tópico...",
    "messageInput.replyTo": "Responder a {replyTargetName}...",
    "messageInput.message": "Mensagem em {roomName}",
    "messageInput.isNotAValidUser": "“{token}” não é um usuário válido",
    "messageInput.noRoomSelected": "Nenhuma sala selecionada",
    "messageInput.isNotInThisRoom": "{userId} não está nesta sala",
    "messageInput.youDonTHavePermissionTo":
        "Você não tem permissão para alterar os níveis de poder nesta sala",
    "messageInput.unhandledCommand": "Comando não tratado: /{name}",
    "messageInput.commandFailed": "Falha no comando",
    "messageInput.failedToSend": "Falha ao enviar",
    "messageInput.unknownCommandEnterAgain":
        "Comando desconhecido: /{unknown}. Pressione Enter novamente para enviá-lo como mensagem.",
    "messageInput.unknownCommandTapAgain":
        "Comando desconhecido: /{unknown}. Toque em enviar novamente para enviá-lo como mensagem.",
    "messageInput.sedNoMessage":
        "Você não tem nenhuma mensagem aqui para editar",
    "messageInput.sedNoMatch": "“{pattern}” não está na sua última mensagem",
    "messageInput.sedEmpty": "Isso deixaria sua última mensagem vazia",
    "messageInput.sedFailed": "Não foi possível editar sua última mensagem",
    "messageInput.sendingAttachments":
        "{count, plural, one {Enviando # anexo…} other {Enviando # anexos…}}",
    "messageInput.cancelSendingAttachments": "Cancelar envio",
    "attachmentSend.failedIn":
        "Os anexos para {room} não foram enviados. Eles voltaram para a caixa de mensagem dessa conversa.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Ver perfil",
    "messageItem.jumpToTheRepliedToMessage": "Ir para a mensagem respondida:",
    "messageItem.originalMessageNotLoaded": "Mensagem original não carregada",
    "messageItem.originalMessageDeleted": "Mensagem original excluída",
    "messageItem.originalMessageUnavailable": "Mensagem original indisponível",
    "messageItem.replyPreviewSticker": "Figurinha",
    "messageItem.forwarded": "Encaminhada",
    "messageItem.forwardedFrom": "Encaminhada de {name}",
    "messageItem.forwardedEmoteActor": "Remetente",
    "messageItem.requestKeys": "Solicitar chaves",
    "messageItem.keysRequested": "Chaves solicitadas",
    "messageItem.requestKeysHelp":
        "Tente novamente, verifique o backup das suas chaves e peça às sessões do remetente a chave desta mensagem",
    "messageItem.replyPreviewPoll": "Enquete",
    "messageItem.replyPreviewImage": "Imagem",
    "messageItem.replyPreviewVideo": "Vídeo",
    "messageItem.replyPreviewAudio": "Áudio",
    "messageItem.replyPreviewFile": "Arquivo",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# anexo} other {# anexos}}",
    "messageItem.galleryLabel":
        "Galeria, {n, plural, one {# item} other {# itens}}",
    "messageItem.galleryOpenItem": "Abrir {name}",
    "messageItem.galleryDownload": "Baixar {name}",
    "messageItem.galleryEmpty": "Galeria vazia",
    "messageItem.edited": "(editada)",
    "messageItem.messageLoading": "Carregando mensagem",
    "codeBlock.showMore": "Mostrar mais",
    "codeBlock.showLess": "Mostrar menos",
    "messageItem.decryptingImage": "Descriptografando imagem...",
    "messageItem.couldnTDecryptImage":
        "Não foi possível descriptografar a imagem",
    "messageItem.imageUnavailable": "[Imagem indisponível]",
    "messageItem.imageLoadFailed": "Não foi possível carregar a imagem",
    "messageItem.largeImage": "Grande demais para pré-visualizar.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Abrir mesmo assim",
    "messageItem.spoiler": "Spoiler",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Abrir GIF",
    "messageItem.revealSpoiler": "Mostrar spoiler",
    "messageItem.decryptingVideo": "Descriptografando vídeo...",
    "messageItem.couldnTDecryptVideo":
        "Não foi possível descriptografar o vídeo",
    "messageItem.couldnTDownloadVideo": "Não foi possível baixar o vídeo",
    "messageItem.couldnTDownloadImage": "Não foi possível baixar a imagem",
    "messageItem.mediaTooLargeForServer":
        "Grande demais para o seu servidor ({size}, limite {limit})",
    "messageItem.video": "Vídeo",
    "messageItem.canTBePlayedHere": "Não pode ser reproduzido aqui",
    "messageItem.playbackFailedClickToRetry":
        "Falha na reprodução · Clique para tentar novamente",
    "messageItem.clickToPlay": "{videoDuration} · Clique para reproduzir",
    "messageItem.clickToPlay2": "Clique para reproduzir",
    "messageItem.audio": "Áudio",
    "messageItem.kb": "{toFixed} KB",
    "messageItem.mb": "{toFixed} MB",
    "mediaProgress.ofTotal": "{loaded} de {total}",
    "messageItem.fileAttachment": "Anexo de arquivo",
    "messageItem.download": "Baixar",
    "messageItem.openThread": "Abrir tópico",
    "messageItem.failedToSend": "Falha ao enviar.",
    "sendError.blockedByEarlier":
        "Não enviada: uma mensagem anterior nesta sala falhou, e as mensagens são enviadas em ordem. Tente novamente ou exclua a que falhou primeiro.",
    "sendError.retryAll": "Tentar tudo de novo",
    "sendError.retryAllFailed":
        "Não foi possível reenviar as mensagens que falharam. Verifique sua conexão e tente novamente.",
    "messageItem.waitingOnEarlier":
        "Não enviada: aguardando uma mensagem anterior que falhou.",
    "sendError.blockedByPolicyServer":
        "Bloqueado pelo servidor de políticas desta sala",
    "sendError.blockedByPolicyServerReason":
        "Bloqueado pelo servidor de políticas desta sala: {reason}",
    "messageItem.retrying": "Tentando novamente…",
    "messageItem.showWhoReadThisMessage": "Mostrar quem leu esta mensagem",
    "messageItem.readThis":
        "{count, plural, one {# pessoa leu isto} other {# pessoas leram isto}}",
    "messageItem.readBy": "Lida por",
    "messageItem.messageActions": "Ações da mensagem",
    "messageItem.editMessage": "Editar mensagem",
    "messageItem.delete": "Excluir?",
    "messageItem.yesDeleteMessage": "Sim, excluir mensagem",
    "messageItem.yes": "Sim",
    "messageItem.noKeepMessage": "Não, manter mensagem",
    "messageItem.no": "Não",
    "messageItem.deleteMessage": "Excluir mensagem",
    "messageItem.unpinMessage": "Desafixar mensagem",
    "messageItem.pinMessage": "Fixar mensagem",
    "messageItem.addReaction": "Adicionar reação",
    "messageItem.quickReact": "Reação rápida",
    "messageItem.reactWith": "Reagir com {emoji}",
    "messageItem.couldnTAddReaction": "Não foi possível adicionar a reação.",
    "messageItem.reply": "Responder",
    "messageItem.replyInThread": "Responder no tópico",
    "messageItem.forwardMessage": "Encaminhar mensagem",
    "messageItem.moreActions": "Mais ações",
    "messageItem.linkCopied": "Link copiado!",
    "messageItem.copyMessageLink": "Copiar link da mensagem",
    "messageItem.linkCopied2": "Link copiado",
    "messageItem.couldnTDeleteTheMessage":
        "Não foi possível excluir a mensagem",
    "messageItem.couldnTCopyTheMessageLink":
        "Não foi possível copiar o link da mensagem",
    "messageItem.failedToUnpinMessage": "Falha ao desafixar a mensagem",
    "messageItem.failedToPinMessage": "Falha ao fixar a mensagem",
    "messageItem.couldNotOpenTheMatrixLink":
        "Não foi possível abrir o link do Matrix",
    "messageItem.viewSource": "Ver código-fonte",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Código-fonte da mensagem",
    "viewSource.decrypted": "Evento descriptografado",
    "viewSource.encrypted": "Evento original (criptografado)",
    "viewSource.copied": "Copiado",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Remover mensagem",
    "messageRedactAction.removeThisMessage": "Remover esta mensagem?",
    "messageRedactAction.removing": "Removendo…",
    "messageRedactAction.failedToRemoveMessage": "Falha ao remover a mensagem",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Denunciar mensagem",
    "messageReportAction.reportSent": "Denúncia enviada",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Por que você está denunciando esta mensagem?",
    "messageReportAction.markAsExtremelyOffensive":
        "Marcar como extremamente ofensiva",
    "messageReportAction.reporting": "Denunciando…",
    "messageReportAction.report": "Denunciar",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Pesquisar mensagens",
    "messageSearchPanel.thisRoom": "Esta sala",
    "messageSearchPanel.allRooms": "Todas as salas",
    "messageSearchPanel.searchSpace": "Pesquisar em {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Pesquisar (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Pesquise mensagens nesta sala.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Pesquise mensagens em todas as salas.",
    "messageSearchPanel.thisSpace": "Este espaço",
    "messageSearchPanel.thisSpaceTitle": "Espaço: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Pesquisar mensagens em todas as salas de {name}.",
    "messageSearchPanel.dateToday": "Hoje",
    "messageSearchPanel.dateYesterday": "Ontem",
    "messageSearchPanel.dateWeekAgo": "Há 7 dias",
    "messageSearchPanel.dateMonthAgo": "Há 30 dias",
    "messageSearchPanel.dateThisMonth": "Este mês",
    "messageSearchPanel.dateThisYear": "Este ano",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "Nenhuma correspondência nos resultados carregados até agora.",
    "messageSearchPanel.noResultsFor": "Nenhum resultado para “{searched}”.",
    "messageSearchPanel.searchFailed": "Falha na pesquisa",
    "messageSearchPanel.jumpFailed":
        "Não foi possível encontrar essa mensagem no servidor.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# resultado} other {# resultados}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Mensagens",
    "messagesMediaSettings.writing": "Escrita",
    "messagesMediaSettings.previews": "Prévias",
    "messagesMediaSettings.viewingMedia": "Ver mídias",
    "messagesMediaSettings.sendingMedia": "Enviar mídias",
    "messagesMediaSettings.emojiReactions": "Emojis e reações",
    "messagesMediaSettings.showMatrixIds": "Mostrar IDs Matrix",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server em vez de nomes de exibição",
    "messagesMediaSettings.readReceiptAvatars":
        "Avatares de confirmação de leitura",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Quem leu cada mensagem. Os outros ainda veem as suas.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Pressionar e segurar para abrir o menu da mensagem",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "Em telas sensíveis ao toque. Desligado, um toque abre o menu.",
    "messagesMediaSettings.checkSpelling": "Verificar ortografia",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Também controla a correção automática neste dispositivo",
    "messagesMediaSettings.linkPreviews": "Prévias de links",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Desligado, seu servidor nunca carrega as páginas dos links",
    "messagesMediaSettings.sendLinkPreviews":
        "Anexar prévias de links às mensagens que eu envio",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "Nos apps de desktop e Android, os sites veem seu IP",
    "messagesMediaSettings.autoplayGifVideos":
        "Reproduzir vídeos GIF automaticamente",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Desligado, toque para reproduzir",
    "messagesMediaSettings.pauseVideosOffScreen": "Pausar vídeos fora da tela",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Economiza bateria. Você retoma manualmente.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Enviar vídeos que carregam mais rápido",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "Vídeos MP4 tocam enquanto baixam. Mesma qualidade.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Enviar fotos que aparecem mais cedo",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "Fotos JPEG ficam nítidas ao carregar. Mesma qualidade.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Remover localização e outros metadados dos envios",
    "messagesMediaSettings.stripMetadataDescription":
        "Localização GPS, dados da câmera e outros dados ocultos",
    "messagesMediaSettings.stripMetadataWarning":
        "Aviso: com isto desativado, os arquivos que você envia podem vazar suas informações pessoais, inclusive o local onde foram feitos.",
    "messagesMediaSettings.hideEmojiCodes": "Ocultar códigos de emojis",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "A caixa de mensagem mostra só a imagem de um emoji personalizado, sem o :código:",
    "messagesMediaSettings.hideRecentEmoji":
        "Ocultar a seção de emojis usados recentemente",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "No topo do seletor de emojis",
    "messagesMediaSettings.recentEmojiCount": "Emojis recentes exibidos",
    "messagesMediaSettings.recentEmojiCountDescription":
        "No topo do seletor de emojis",
    "messagesMediaSettings.quickReactions": "Reações rápidas",
    "messagesMediaSettings.quickReactionsDescription":
        "Emojis recentes como reações rápidas nos menus",
    "messagesMediaSettings.quickReactionsOff": "Desativado",
    "messagesMediaSettings.randomizeFileNames": "Aleatorizar nomes de arquivo",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Letras e números aleatórios. Mantém a extensão.",
    "messagesMediaSettings.sendGifsAsGifv": "Enviar GIFs como vídeos GIF",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Bem menores. Alguns apps mostram um vídeo comum.",
    "messagesMediaSettings.discordImportTitle": "Importar favoritos do Discord",
    "messagesMediaSettings.discordImportDescription":
        "Do app do Discord. GIFs enviados precisam de um serviço de renovação.",
    "messagesMediaSettings.discordImportButton": "Importar",
    "messagesMediaSettings.discordImportBusy": "Verificando links...",
    "messagesMediaSettings.discordImportChecking":
        "Verificando links... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {# GIF importado.} other {# GIFs importados.}}",
    "messagesMediaSettings.discordImportSkipped":
        "{discord} enviados ao Discord e {broken} links quebrados foram ignorados.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {Esse GIF já estava nos seus favoritos.} other {Todos os # GIFs já estavam nos seus favoritos.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Não foram encontrados os dados do aplicativo de desktop do Discord neste computador.",
    "messagesMediaSettings.discordImportNoneImportable":
        "Nenhum GIF pôde ser importado.",
    "messagesMediaSettings.discordImportFailed":
        "Não foi possível importar os favoritos do Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {Não foi possível copiar # GIF enviado ao Discord.} other {Não foi possível copiar # GIFs enviados ao Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Serviço de atualização do Discord",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Os links para GIFs enviados ao Discord expiram. Para importar também esses, informe o endereço de um serviço de atualização que você mesmo executa (services/discord-refresh-proxy no código-fonte do Zam). Os GIFs são então enviados ao seu homeserver.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Os links para GIFs enviados ao Discord expiram. O Zam os atualiza por meio de um serviço de atualização e envia os GIFs ao seu homeserver. Deixe em branco para usar o serviço integrado ou informe o endereço de um que você mesmo executa (services/discord-refresh-proxy no código-fonte do Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Usar meu próprio serviço de atualização",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Informe um endereço https:// (http:// só funciona neste computador).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Não foi possível acessar o serviço de atualização do Discord.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "O serviço de atualização do Discord está com limite de requisições. Tente novamente mais tarde.",
    "messagesMediaSettings.discordRefreshHttpError":
        "O serviço de atualização do Discord retornou um erro ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "O serviço de atualização do Discord recusou a chave deste aplicativo.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "O serviço de atualização do Discord enviou uma resposta que o Zam não conseguiu ler.",
    "messagesMediaSettings.defaultTab": "Aba padrão",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "Em qual aba o seletor de GIFs abre.",
    "messagesMediaSettings.defaultGifTab": "Aba padrão de GIFs",
    "messagesMediaSettings.favourites": "Favoritos",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Banco de sons",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Os sons de instrumentos usados para reproduzir anexos MIDI.",
    "midiSoundBank.system": "Sistema",
    "midiSoundBank.included": "Incluído",
    "midiSoundBank.custom": "Personalizado",
    "midiSoundBank.noSystemSoundBankFound":
        "Nenhum banco de sons do sistema foi encontrado neste dispositivo, então o incluído é usado.",
    "midiSoundBank.chooseFile": "Escolher arquivo",
    "midiSoundBank.chooseAnotherFile": "Escolher outro arquivo",
    "midiSoundBank.saving": "Salvando…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Personalizado: um arquivo SF2, SF3 ou DLS de até 256 MB, mantido neste dispositivo.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Use um arquivo SF2, SF3 ou DLS.",
    "midiSoundBank.thatFileIsEmpty": "Esse arquivo está vazio.",
    "midiSoundBank.fileIsTooLarge":
        "Esse arquivo é grande demais (máx. 256 MB).",
    "midiSoundBank.notASoundBank": "Esse arquivo não é um banco de sons.",
    "midiSoundBank.couldNotSave":
        "Não foi possível salvar o banco de sons neste dispositivo (o armazenamento pode estar cheio).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Caixa de diálogo de teste",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Rota dos pushes",
    "pushRoute.intro":
        "Os pushes nunca levam o texto das mensagens. Eles levam os IDs da sala e da mensagem, o número de não lidas e uma etiqueta aleatória da sua conta. Depois, o Zam busca a mensagem no seu servidor. A rota decide quem mais pode lê-los.",
    "pushRoute.auto": "Automática",
    "pushRoute.autoHint":
        "Direta se o seu servidor oferecer e funcionar. Caso contrário, o gateway Matrix do próprio servidor de push, se houver, ou a retransmissão.",
    "pushRoute.autoHintBrowser":
        "Direta se o seu servidor oferecer e funcionar. Caso contrário, a retransmissão.",
    "pushRoute.direct": "Direta, criptografada",
    "pushRoute.directHint":
        "Seu servidor → servidor de push → este dispositivo. Ninguém no caminho pode lê-los. O servidor de push só vê quando um push é enviado e o tamanho dele.",
    "pushRoute.directUnsupported": "Seu servidor não oferece isso (MSC4174).",
    "pushRoute.directMixed":
        "Não é possível aqui: suas contas estão em servidores diferentes, e um navegador só aceita pushes de um remetente.",
    "pushRoute.relay": "Retransmissão, criptografada",
    "pushRoute.relayHint":
        "Seu servidor → retransmissão → servidor de push → este dispositivo. A retransmissão ({host}) pode lê-los. O servidor de push só vê quando um push é enviado e o tamanho dele.",
    "pushRoute.gateway": "Gateway Matrix, sem criptografia",
    "pushRoute.gatewayHint":
        "Seu servidor → gateway → servidor de push → este dispositivo. O gateway e o servidor de push podem lê-los. Alguns servidores de push são o próprio gateway; para os outros, é o público {host}.",
    "pushRoute.inUse": "Rota em uso",
    "pushRoute.encryptedFull":
        "Criptografada. Nenhum servidor no caminho pode ler seus pushes.",
    "pushRoute.encryptedPartial":
        "Criptografada, mas a retransmissão pode ler seus pushes.",
    "pushRoute.encryptedNone":
        "Sem criptografia. Todos os servidores no caminho podem ler seus pushes.",
    "pushRoute.hopEncrypted": "Não pode ler seus pushes",
    "pushRoute.hopNotEncrypted": "Pode ler seus pushes",
    "pushRoute.hopServer": "Seu servidor",
    "pushRoute.hopRelay": "Retransmissão",
    "pushRoute.hopGateway": "Gateway Matrix",
    "pushRoute.hopPush": "Servidor de push",
    "pushRoute.hopDevice": "Este dispositivo",
    "pushRoute.seesServer": "Envia o push e sabe o que há nele",
    "pushRoute.seesDevice": "Abre o push",
    "pushRoute.seesIds": "Vê os IDs, o número e a etiqueta",
    "pushRoute.seesSealed": "Só vê quando é enviado e o tamanho",
    "pushRoute.confirming":
        "Aguardando um push de teste do seu servidor. Isso leva até um minuto.",
    "pushRoute.unconfirmed":
        "O push de teste do seu servidor não chegou, então talvez você não receba notificações por esta rota. Escolha outra.",
    "pushRoute.unconfirmedAuto":
        "Seu servidor oferece pushes diretos, mas o push de teste não chegou. O Zam usa outra rota e tenta de novo em um dia.",
    "pushRoute.unsupported":
        "Este dispositivo não recebe pushes: eles não podem ser enviados por esta rota. Escolha outra.",
    "pushRoute.shell":
        "Este dispositivo não recebe pushes: o app instalado é antigo demais para descriptografá-los. Atualize-o ou escolha outra rota.",
    "pushRoute.autoHintFcm":
        "Direta se o seu servidor oferecer e funcionar. Caso contrário, a retransmissão. Se os pushes criptografados não chegarem a tempo neste dispositivo, os do Google.",
    "pushRoute.fcm": "Google (Firebase), sem criptografia",
    "pushRoute.fcmHint":
        "Seu servidor → retransmissão → Google → este dispositivo. A retransmissão ({host}) e o Google podem lê-los.",
    "pushRoute.slow":
        "A retransmissão não marca os pushes criptografados como urgentes, então eles podem atrasar enquanto este dispositivo está em repouso. Se isso acontecer, escolha outra rota.",
    "pushRoute.slowDirect":
        "Seu servidor não marca os pushes diretos como urgentes, então eles podem chegar atrasados enquanto este dispositivo está em repouso. O modo automático usa a retransmissão no lugar.",
    "pushRoute.lost":
        "O push de teste criptografado da retransmissão não chegou, então talvez você não receba notificações por esta rota. Escolha outra.",
    "pushRoute.noAddress":
        "O Google não deu a este dispositivo um endereço para pushes criptografados, então ele não recebe nenhum por esta rota. Escolha outra.",
    "pushRoute.plain":
        "Os pushes criptografados não chegam a tempo neste dispositivo, então o Zam usa os do Google, que não são criptografados. Ele tentará de novo mais tarde.",
    "pushRoute.switchFailed": "Não foi possível mudar a rota dos pushes",
    "notificationSettings.thisDevice": "Este dispositivo",
    "notificationSettings.systemPermission": "Permissão do sistema",
    "notificationSettings.pushNotifications": "Notificações push",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "A permissão está bloqueada nas configurações do sistema",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Não há suporte a notificações aqui",
    "notificationSettings.allowThisAppToSendNotifications":
        "Permitir que este aplicativo envie notificações",
    "notificationSettings.requesting": "Solicitando…",
    "notificationSettings.blocked": "Bloqueado",
    "notificationSettings.unavailable": "Indisponível",
    "notificationSettings.enable": "Ativar",
    "notificationSettings.pushService": "Serviço de push",
    "notificationSettings.iosPushTitle": "Notificações push do iOS",
    "notificationSettings.iosPushModeLabel": "Retransmissão de push",
    "notificationSettings.iosPushModeDescription":
        "Versões do iOS instaladas à parte recebem notificações por meio de um aplicativo de retransmissão externo ou do aplicativo Web complementar.",
    "notificationSettings.iosPushModeOff": "Desativado",
    "notificationSettings.iosPushModeBark": "Bark (Recomendado para chamadas)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "PWA de push complementar (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "URL de push do Bark",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Instale o Bark na App Store, depois cole a URL do seu servidor Bark e a chave do dispositivo aqui.",
    "notificationSettings.iosPushNtfyUrlLabel": "URL do tópico ntfy",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Instale o ntfy na App Store, assine um tópico difícil de adivinhar e cole a URL completa dele aqui.",
    "notificationSettings.iosPushNtfyTokenLabel": "Token de acesso (opcional)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Salvar e registrar",
    "notificationSettings.iosPushSaving": "Salvando...",
    "notificationSettings.iosPushSaved": "Retransmissão de push registrada.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Digite uma URL do Bark https:// válida, incluindo a chave do dispositivo.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Digite uma URL de tópico ntfy https:// válida.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "O token de acesso não pode conter quebras de linha.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Enviar detalhes de mensagens não criptografadas pela retransmissão de push",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Nomes e texto não criptografado passam pelo gateway",
    "notificationSettings.iosPushSendUnencryptedWarning":
        'Aviso de privacidade: ativar isto envia nomes de remetentes, nomes de salas e texto de mensagens de salas não criptografadas pelo gateway de push Sygnal, Bark/ntfy e Apple APNs. Salas criptografadas ainda expõem apenas metadados de remetente e sala e exibem "Mensagem criptografada". Deixe isto desativado para manter as notificações apenas com o ID do evento.',
    "notificationSettings.iosPushPwaDescription":
        "Receba notificações completas criptografadas de ponta a ponta com visualizações de remetente e mensagem via Web Push. Abra este link no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início, e abra o Zam Push na Tela de Início para entrar, verificar a criptografia e ativar as notificações push.",
    "notificationSettings.iosPushPwaOpenSafari": "Abrir link de configuração",
    "notificationSettings.iosPushPwaCopyLink": "Copiar link",
    "notificationSettings.iosPushPwaCopied": "Link copiado",
    "notificationSettings.iosPushActiveBark":
        "Ativo: retransmissão do Bark registrada.",
    "notificationSettings.iosPushActiveNtfy":
        "Ativo: retransmissão do ntfy registrada.",
    "notificationSettings.iosPushActivePwa":
        "Ativo: gerenciado pelo PWA de push complementar.",
    "notificationSettings.iosPushActiveOff":
        "As notificações push estão desativadas neste dispositivo iOS.",
    "notificationSettings.test": "Notificação de teste",
    "notificationSettings.testHint":
        "Mostra uma agora para verificar se o seu sistema permite as notificações do Zam.",
    "notificationSettings.testPopUpsOff":
        "As notificações em pop-up estão em “Nenhuma”, então as mensagens não mostrarão nenhuma.",
    "notificationSettings.testSend": "Enviar",
    "notificationSettings.testBody":
        "As notificações do Zam estão funcionando.",
    "notificationSettings.testFailed":
        "O seu sistema não mostrou a notificação ({reason}).",
    "notificationSettings.desktopPush": "Notificar-me com o Zam fechado",
    "notificationSettings.desktopPushHint":
        "Um push inicia o Zam em segundo plano para mostrá-lo e depois o Zam se fecha. As mensagens passam por um serviço UnifiedPush.",
    "notificationSettings.desktopPushNoDistributor":
        "Nenhum serviço UnifiedPush foi encontrado. No KDE, instale o KUnifiedPush e escolha um servidor push nas Configurações do Sistema.",
    "notificationSettings.desktopPushActionRequired":
        "Seu serviço UnifiedPush ainda não tem servidor push. No KDE, escolha um nas Configurações do Sistema e ative isto novamente.",
    "notificationSettings.desktopPushFailed":
        "O serviço UnifiedPush recusou o registro. Desative e ative isto para tentar de novo.",
    "notificationSettings.desktopPushWaiting":
        "Aguardando o serviço UnifiedPush…",
    "notificationSettings.desktopPushHintWindows":
        "Um push inicia o Zam em segundo plano para mostrá-lo e depois o Zam se fecha. Os pushes passam pela Microsoft e nunca levam o texto das mensagens.",
    "notificationSettings.desktopPushActiveWindows":
        "Ativado. O Windows inicia o Zam quando chega uma mensagem.",
    "notificationSettings.desktopPushFailedWindows":
        "O Windows não aceitou o registro. Verifique sua conexão e depois desative e ative isto para tentar de novo.",
    "notificationSettings.pushServiceLabel": "Entregue por",
    "notificationSettings.pushServiceDescription":
        "Com o app fechado. UnifiedPush funciona sem o Google.",
    "notificationSettings.pushServiceAutomatic": "Automático",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), indisponível aqui",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "Nenhum distribuidor UnifiedPush está instalado. Instale um (por exemplo, o ntfy) para receber notificações sem os serviços do Google.",
    "notificationSettings.pushServiceActiveFcm":
        "Usando atualmente o Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Usando atualmente o UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "Nenhum serviço de push está ativo, então as notificações só chegam enquanto o aplicativo está aberto.",
    "notificationSettings.pushServiceSwitchFailed":
        "Não foi possível trocar o serviço de push",
    "notificationSettings.sound": "Som",
    "notificationSettings.notificationSound": "Som de notificação",
    "notificationSettings.playASoundForLoudNotifications":
        "Tocar um som para notificações com som",
    "notificationSettings.desktopAlerts": "Alertas do desktop",
    "notificationSettings.taskbarFlash": "Piscar da barra de tarefas",
    "notificationSettings.popUps": "Pop-ups",
    "notificationSettings.popUpNotifications": "Notificações em pop-up",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Enquanto o Zam está em segundo plano",
    "notificationSettings.multipleDevices": "Vários dispositivos",
    "notificationSettings.quietOnMyOtherDevices":
        "Silêncio nos meus outros dispositivos",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Até o dispositivo em uso ficar esse tempo inativo",
    "notificationSettings.custom": "Personalizado…",
    "notificationSettings.customQuietDurationInMinutes":
        "Duração de silêncio personalizada, em minutos",
    "notificationSettings.minutesMax":
        "minutos (máx. {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Não foi possível salvar na sua conta - seus outros dispositivos podem manter a configuração antiga. Verifique sua conexão e tente novamente.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Tentar salvar novamente a configuração de silêncio dos outros dispositivos",
    "notificationSettings.retrying": "Tentando novamente…",
    "notificationSettings.notificationRules": "Regras de notificação",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Com som = notifica com som · Silenciosa = notifica sem som · Desativada = nenhuma notificação",
    "notificationSettings.ruleLevelLoud": "Com som",
    "notificationSettings.ruleLevelSilent": "Silenciosa",
    "notificationSettings.ruleLevelOff": "Desativada",
    "notificationSettings.keywordHighlights": "Destaques de palavras-chave",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Seja notificado quando uma mensagem contiver uma palavra ou frase. A correspondência não diferencia maiúsculas de minúsculas;",
    "notificationSettings.and": "e",
    "notificationSettings.areWildcards": "são curingas.",
    "notificationSettings.addAKeyword": "Adicionar uma palavra-chave…",
    "notificationSettings.newKeyword": "Nova palavra-chave",
    "notificationSettings.noKeywordRulesYet":
        "Nenhuma regra de palavra-chave ainda.",
    "notificationSettings.behaviorFor": "Comportamento para {pattern}",
    "notificationSettings.enable2": "Ativar {pattern}",
    "notificationSettings.loudOnly": "Somente com som",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Somente notificações que fazem som",
    "notificationSettings.silentAndLoud": "Silenciosas e com som",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Todas as notificações, com som ou silenciosas",
    "notificationSettings.none": "Nenhuma",
    "notificationSettings.neverAlertOnThisDevice":
        "Nunca alertar neste dispositivo",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Não foi possível salvar a configuração de notificação",
    "notificationSettings.highlightSound": "Destaque + som",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Notifica com destaque e som",
    "notificationSettings.highlight": "Destaque",
    "notificationSettings.notifyWithAHighlight": "Notifica com destaque",
    "notificationSettings.notify": "Notificar",
    "notificationSettings.notifyWithoutAHighlight": "Notifica sem destaque",
    "notificationSettings.failedToAddKeyword":
        "Falha ao adicionar a palavra-chave",
    "notificationSettings.failedToUpdateKeyword":
        "Falha ao atualizar a palavra-chave",
    "notificationSettings.failedToDeleteKeyword":
        "Falha ao excluir a palavra-chave",
    "notificationSettings.accountNotificationsOff":
        "As notificações estão desativadas para esta conta",
    "notificationSettings.accountNotificationsOffDetail":
        "Desativadas no servidor: nenhum dispositivo notifica",
    "notificationSettings.accountNotifications": "Notificações desta conta",
    "notificationSettings.accountNotificationsDetail":
        "Em todos os seus dispositivos",
    "notificationSettings.thisDeviceNotifications":
        "Notificações neste dispositivo",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Pop-ups, sons e push. Os outros dispositivos continuam.",
    "notificationSettings.couldNotUpdateNotifications":
        "Não foi possível atualizar as configurações de notificação",
    "notificationSettings.turnOn": "Ativar",
    "notificationSettings.couldNotTurnOnNotifications":
        "Não foi possível ativar as notificações",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Limpar tudo",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Não foi possível atualizar as notificações do servidor. Toque para tentar novamente.",
    "notificationsPanel.noNotifications": "Nenhuma notificação.",
    "notificationsPanel.jumpToMessage": "Ir para a mensagem:",
    "notificationsPanel.message": "(mensagem)",
    "notificationsPanel.invitedYouTo": "Convidou você para {roomName}",
    "notificationsPanel.unread": "Não lida",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "Na fila",
    "outboxStrip.sending": "Enviando…",
    "outboxStrip.failed": "Falhou",
    "outboxStrip.sendNow": "Enviar agora",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Escolha um emoji de status",
    "ownStatusEditor.whatSHappening": "O que está acontecendo?",
    "ownStatusEditor.statusText": "Texto do status",
    "ownStatusEditor.clearStatus": "Limpar status",
    "ownStatusEditor.couldNotSaveStatus": "Não foi possível salvar o status",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Mensagens fixadas",
    "pinnedMessagesPanel.noPinnedMessages": "Nenhuma mensagem fixada.",
    "pinnedMessagesPanel.jump": "Ir",
    "pinnedMessagesPanel.unpin": "Desafixar",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Plugin",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Voltar aos plugins",
    "pluginSettingsForm.settings": "Configurações de {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "Este plugin não tem configurações.",
    "pluginSettingsForm.moveUp": "Mover para cima",
    "pluginSettingsForm.moveDown": "Mover para baixo",
    "pluginSettingsForm.removeRow": "Remover linha",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Voltar",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Sincronize seus plugins ativados + configurações com a sua conta Matrix (por dispositivo, caso contrário). Ao puxar, você vê o que vai mudar antes de qualquer coisa ser executada.",
    "pluginsSettings.pushToAccount": "Enviar para a conta",
    "pluginsSettings.pullFromAccount": "Puxar da conta",
    "pluginsSettings.thisPullWill": "Esta importação vai:",
    "pluginsSettings.addRepos": "Adicionar repositórios: {join}",
    "pluginsSettings.installFromRepos":
        "Instalar a partir dos repositórios deles: {join}",
    "pluginsSettings.couldNotInstall":
        "Aplicado, mas estes plugins não puderam ser instalados: {join}",
    "pluginsSettings.enable": "Ativar: {join}",
    "pluginsSettings.disable": "Desativar: {join}",
    "pluginsSettings.updateSettingsFor": "Atualizar configurações de: {join}",
    "pluginsSettings.setAutoUpdate": "Definir atualização automática: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Definir atualização automática por plugin: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Não instalados neste dispositivo (instale em Explorar e puxe novamente): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Nada a alterar; já está sincronizado.",
    "pluginsSettings.apply": "Aplicar",
    "pluginsSettings.installed": "Instalados",
    "pluginsSettings.noPluginsInstalled": "Nenhum plugin instalado.",
    "pluginsSettings.needsUpdate": "Precisa de atualização",
    "pluginsSettings.updateToV": "Atualizar para v{value}",
    "pluginsSettings.updating": "Atualizando...",
    "pluginsSettings.update": "Atualizar",
    "pluginsSettings.pluginSettings": "Configurações do plugin",
    "pluginsSettings.enable2": "Ativar {name}",
    "pluginsSettings.working": "Processando...",
    "pluginsSettings.autoUpdateThisPlugin":
        "Atualizar este plugin automaticamente",
    "pluginsSettings.autoDefault": "Padrão ({value})",
    "pluginsSettings.autoOn": "Ativado",
    "pluginsSettings.autoOff": "Desativado",
    "pluginsSettings.confirmRemove": "Confirmar remoção de {name}",
    "pluginsSettings.removePlugin": "Remover plugin",
    "pluginsSettings.remove": "Remover {name}",
    "pluginsSettings.browse": "Explorar",
    "pluginsSettings.noPluginsInThisRepoYet":
        "Nenhum plugin neste repositório ainda.",
    "pluginsSettings.install": "Instalar",
    "pluginsSettings.repos": "Repositórios",
    "pluginsSettings.official": "Oficial",
    "pluginsSettings.fromServer": "Instalado por este servidor",
    "pluginsSettings.localFolder": "Pasta local",
    "pluginsSettings.loadFromFolder": "Carregar um plugin de uma pasta",
    "pluginsSettings.loadFromFolderHint":
        "Para desenvolver um plugin: escolha a pasta com o manifest.json e o bundle, ou uma pasta de repositório que contenha várias dessas pastas de plugin. O Zam guarda uma cópia e a executa como qualquer plugin; use Recarregar depois de recompilar. Ele executa código com confiança total, então só carregue pastas que você escreveu ou em que confia.",
    "pluginsSettings.chooseFolder": "Escolher pasta",
    "pluginsSettings.reload": "Recarregar",
    "pluginsSettings.reloading": "Recarregando…",
    "pluginsSettings.reloadFromFolder": "Recarregar da pasta",
    "pluginsSettings.removeRepo": "Remover repositório",
    "pluginsSettings.addARepo": "Adicionar um repositório",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Repositórios de terceiros executam código com confiança total e acesso total à sua conta e às suas mensagens. Adicione apenas repositórios em que você confia.",
    "pluginsSettings.ownerRepoOrGithubUrl": "dono/repositório ou URL do GitHub",
    "pluginsSettings.repoHost": "Servidor do repositório",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Outro",
    "pluginsSettings.customRepoUrl": "https://git.example.com/dono/repositorio",
    "pluginsSettings.customRepoHint":
        "Um repositório em um servidor Forgejo ou Gitea. O servidor precisa permitir requisições de origem cruzada (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "Não foi possível acessar {host}. Verifique se ele está online e permite requisições de origem cruzada (CORS).",
    "pluginsSettings.addRepo": "Adicionar repositório",
    "pluginsSettings.syncPlugins": "Sincronizar plugins",
    "pluginsSettings.disableAllPlugins": "Desativar todos os plugins",
    "pluginsSettings.autoUpdatePlugins": "Atualizar plugins automaticamente",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Baixa automaticamente versões mais novas dos plugins dos repositórios.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Seu conjunto de plugins foi enviado para a sua conta.",
    "pluginsSettings.pushFailed": "Falha ao enviar.",
    "pluginsSettings.pullFailed": "Falha ao puxar.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Conjunto de plugins sincronizado aplicado.",
    "pluginsSettings.updateFailed": "Falha na atualização.",
    "pluginsSettings.couldnTRemovePlugin":
        "Não foi possível remover o plugin: {message}",
    "pluginsSettings.couldnTRemovePlugin2":
        "Não foi possível remover o plugin.",
    "pluginsSettings.cannotAddThisRepo":
        "Não é possível adicionar este repositório.",
    "pluginsSettings.noIndexJson": "Sem index.json ({status})",
    "pluginsSettings.installFailed": "Falha na instalação.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Resultados finais",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Os resultados são revelados quando a enquete termina",
    "pollBody.chooseUpTo": "· escolha até {maxSelections}",
    "pollBody.selected": "selecionado",
    "pollBody.submitting": "Enviando…",
    "pollBody.submitVote": "Enviar voto",
    "pollBody.closeThisPoll": "Encerrar esta enquete?",
    "pollBody.closing": "Encerrando…",
    "pollBody.closePoll": "Encerrar enquete",
    "pollBody.pollUnsupportedFormat": "[Enquete - formato sem suporte]",
    "pollBody.failedToSubmitVote": "Falha ao enviar o voto",
    "pollBody.failedToClosePoll": "Falha ao encerrar a enquete",
    "pollBody.voteCount": "{count, plural, one {# voto} other {# votos}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "olá",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Privacidade",
    "privacySafetySettings.privateReadReceipts":
        "Confirmações de leitura privadas",
    "privacySafetySettings.editHistory": "Histórico de edições",
    "privacySafetySettings.editHistoryFull": "Manter o histórico completo",
    "privacySafetySettings.editHistoryLatest": "Manter só a última edição",
    "privacySafetySettings.editHistoryHidden": "Ocultar também o original",
    "privacySafetySettings.editHistoryFullHint":
        "As versões anteriores de uma mensagem editada continuam visíveis.",
    "privacySafetySettings.editHistoryLatestHint":
        "As versões anteriores são apagadas após cada edição.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Envia primeiro um espaço reservado "_" e depois edita para o texto real. Outros apps mostram cada mensagem como editada, e as notificações deles podem mostrar "_".',
    "hiddenHistory.editFailed":
        "Não foi possível enviar o texto de uma mensagem, então a mensagem foi removida.",
    "hiddenHistory.copyText": "Copiar texto",
    "privacySafetySettings.sendTypingIndicators":
        "Enviar indicadores de digitação",
    "privacySafetySettings.indexEncryptedRooms":
        "Indexar salas criptografadas neste dispositivo",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Permite pesquisar nelas. Desativar apaga a cópia.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Pausar a indexação em segundo plano em conexões limitadas",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Espera o Wi-Fi em dados móveis ou economia de dados",
    "privacySafetySettings.letOthersInARoomSee":
        "Os outros na sala veem quando você digita",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Ninguém vê até onde você leu. Pode mudar por sala.",
    "privacySafetySettings.streamerMode": "Modo streamer",
    "privacySafetySettings.streamerModeHint":
        "Desfoca nomes, fotos e dados da conta neste dispositivo",
    "privacySafetySettings.hideFromCapture":
        "Ocultar o Zam das capturas de tela",
    "privacySafetySettings.hideFromCaptureHint":
        "De capturas e telas compartilhadas, inclusive as suas. Não de todo app no macOS.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Ocultar o texto das mensagens nas notificações",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Mostra só quem enviou e a sala, neste dispositivo",
    "privacySafetySettings.gifPickerMedia": "Mídia do seletor de GIF",
    "privacySafetySettings.gifPickerMediaHint":
        "“Direto” carrega dos sites de GIF, que veem seu IP",
    "privacySafetySettings.gifPickerDirect": "Direto",
    "privacySafetySettings.gifPickerDirectTitle":
        "Carregar GIFs favoritos diretamente do Tenor, GIPHY e KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Servidor doméstico",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Carregar apenas a cópia salva com cada favorito",
    "privacySafetySettings.linkPreviewMedia": "Mídia da prévia de links",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "“Tudo” também carrega de outros sites, que veem seu IP",
    "privacySafetySettings.blockedUsers": "Usuários bloqueados",
    "privacySafetySettings.hiddenStickerSenders":
        "Remetentes com figurinhas ocultas",
    "privacySafetySettings.all": "Tudo",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Também carregar incorporações do YouTube, X/Twitter, Bluesky, Instagram, TikTok e GIFs diretamente desses sites",
    "privacySafetySettings.homeserverOnly": "Somente servidor doméstico",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Carregar somente a mídia de prévia fornecida pelo seu próprio servidor doméstico",
    "privacySafetySettings.off": "Desativado",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Nunca carregar a mídia de prévia automaticamente",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "Mais sobre você",
    "profileFieldsEditor.cardPreview": "Prévia do cartão",
    "profileFieldsEditor.banner": "Banner",
    "profileFieldsEditor.yourBanner": "Seu banner",
    "profileFieldsEditor.changeBanner": "Alterar banner",
    "profileFieldsEditor.showWhenIAmInA": "Mostrar quando estou em uma chamada",
    "profileFieldsEditor.addsInACallToYour":
        "Mostra “Em uma chamada” no seu perfil durante chamadas",
    "profileFieldsEditor.pronouns": "Pronomes",
    "profileFieldsEditor.pronounsPlaceholder": "ele/dele, ela/dela, elu/delu",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Separe com vírgulas, o preferido primeiro.",
    "profileFieldsEditor.status": "Status",
    "profileFieldsEditor.statusEmoji": "Emoji de status",
    "profileFieldsEditor.pickAStatusEmoji": "Escolha um emoji de status",
    "profileFieldsEditor.onHolidayUntilThe23rd": "De férias até o dia 23",
    "profileFieldsEditor.statusText": "Texto do status",
    "profileFieldsEditor.bio": "Bio",
    "profileFieldsEditor.tellPeopleAboutYourself":
        "Conte às pessoas sobre você",
    "profileFieldsEditor.timezone": "Fuso horário",
    "profileFieldsEditor.timezoneRegion": "Região do fuso horário",
    "profileFieldsEditor.notSet": "Não definido",
    "profileFieldsEditor.timezoneCity": "Cidade do fuso horário",
    "profileFieldsEditor.chooseACity": "Escolha uma cidade",
    "profileFieldsEditor.europeLondon": "Europe/London",
    "profileFieldsEditor.useMine": "Usar o meu",
    "profileFieldsEditor.usernameColour": "Cor do nome de usuário",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Cor do nome de usuário em temas escuros",
    "profileFieldsEditor.darkThemes": "temas escuros",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Cor do nome de usuário em temas claros",
    "profileFieldsEditor.lightThemes": "temas claros",
    "profileFieldsEditor.resetToDefault": "Redefinir para o padrão",
    "profileFieldsEditor.chooseAColour": "Escolha uma cor",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Uma cor para temas escuros e outra para claros, para que seu nome continue legível nos dois.",
    "profileFieldsEditor.links": "Links",
    "profileFieldsEditor.label": "Rótulo",
    "profileFieldsEditor.linkLabel": "Rótulo do link",
    "profileFieldsEditor.httpsExampleOrg": "https://example.org",
    "profileFieldsEditor.linkAddress": "Endereço do link",
    "profileFieldsEditor.removeLink": "Remover link",
    "profileFieldsEditor.addLink": "Adicionar link",
    "profileFieldsEditor.saved": "Salvo",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Use um nome de fuso horário como Europe/London.",
    "profileFieldsEditor.chooseACity2": "Escolha uma cidade.",
    "profileFieldsEditor.bannerUploadFailed": "Falha ao enviar o banner",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Falha ao salvar os campos do perfil",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Dispensar",
    "profileFooter.switchAccounts": "Trocar de conta",
    "profileFooter.unknown": "Desconhecido",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Gateway de push",
    "pushDiagnostics.notificationRelay": "Relay de notificações",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "As notificações push são retransmitidas por este gateway. Ele pode ver quais salas e remetentes notificam você, mas nunca o texto das suas mensagens.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Aviso: seu servidor doméstico está encaminhando as notificações push deste dispositivo para um gateway diferente ({join}). Esse gateway, e não o acima, vê os metadados das suas notificações.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Verificado: seu servidor doméstico encaminha as notificações para este gateway.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Nenhuma notificação push está registrada nesta conta ainda.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Não foi possível exibir o código de verificação.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "Código QR para verificação do dispositivo",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Nova mensagem direta",
    "quickActions.createRoomInSpace": "Criar sala no espaço",
    "quickActions.createNewRoom": "Criar nova sala",
    "quickActions.createNewSpace": "Criar novo espaço",
    "quickActions.joinRoomByAddress": "Entrar em uma sala pelo endereço",
    "quickActions.createARoom": "Criar uma sala",
    "quickActions.createASpace": "Criar um espaço",
    "quickActions.newDirectMessage": "Nova mensagem direta",
    "quickActions.joinARoom": "Entrar em uma sala",
    "quickActions.spaceName": "Nome do espaço",
    "quickActions.roomName": "Nome da sala",
    "quickActions.mySpace": "Meu espaço",
    "quickActions.optional": "(opcional)",
    "quickActions.additionalCreators": "Criadores adicionais (sala v12)",
    "quickActions.additionalCreatorsHint":
        "Outros usuários que se tornam criadores da nova sala junto com você. Na sala v12, o poder de criador não pode ser retirado.",
    "quickActions.starterRooms":
        "Adicionar uma sala de texto e uma sala de voz",
    "quickActions.starterRoomsHint":
        "Qualquer pessoa que você convidar para o espaço pode entrar nelas.",
    "quickActions.starterTextName": "geral",
    "quickActions.starterVoiceName": "Voz",
    "quickActions.whatSThisSpaceAbout": "Sobre o que é este espaço?",
    "quickActions.whatSThisRoomAbout": "Sobre o que é esta sala?",
    "quickActions.opensStraightIntoACallMessages":
        "Abre direto em uma chamada. As mensagens continuam funcionando.",
    "quickActions.enableEncryption": "Ativar criptografia",
    "quickActions.canTBeTurnedOffLater": "Não pode ser desativada depois.",
    "quickActions.findSomeoneToMessage":
        "Encontre alguém para enviar mensagem…",
    "quickActions.encryptThisDm": "Criptografar esta mensagem direta",
    "quickActions.openTheDm": "Abrir a mensagem direta",
    "quickActions.roomAddressOrId": "Endereço ou ID da sala",
    "quickActions.roomServerCom": "#sala:servidor.com",
    "quickActions.requestSentYouLlBeAble":
        "Pedido enviado - você poderá entrar quando alguém deixar você entrar.",
    "quickActions.youCanTJoinThisRoom":
        "Você não pode entrar nesta sala diretamente, mas pode pedir para entrar.",
    "quickActions.requestToJoin": "Pedir para entrar",
    "quickActions.create": "Criar",
    "quickActions.somethingWentWrong": "Algo deu errado",
    "quickActions.enterARoomAddressRoomServer":
        "Digite um endereço de sala (#sala:servidor.com) ou ID de sala (!id:servidor.com)",
    "quickActions.couldNotSendTheJoinRequest":
        "Não foi possível enviar o pedido de entrada",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Procurando o endereço…",
    "joins.notFound": "Nenhuma sala encontrada neste endereço",
    "joins.space": "Espaço",
    "joins.memberCount":
        "{count, plural, one {{formatted} membro} other {{formatted} membros}}",
    "joins.alreadyJoined": "Você já está nesta sala",
    "joins.open": "Abrir",
    "joins.hintSlow":
        "{name} tem {count} membros e seu servidor ainda não está nela. Entrar pode levar vários minutos.",
    "joins.hintMaybe":
        "Sala grande. Se seu servidor ainda não estiver nela, entrar pode levar vários minutos.",
    "joins.phaseJoining": "Entrando…",
    "joins.phaseLoading": "Carregando sala…",
    "joins.closeHint":
        "Você pode fechar isto. A entrada continua e aparece na sua lista de salas.",
    "joins.continueInBackground": "Continuar em segundo plano",
    "joins.tryAgain": "Tentar novamente",
    "joins.joined": "Você entrou em {name}",
    "joins.timedOut":
        "Seu servidor interrompeu a entrada após {elapsed}. Salas grandes podem levar mais tempo do que o seu servidor permite. Tente novamente.",
    "joins.timedOutShort": "Interrompido pelo seu servidor após {elapsed}",
    "joins.failed": "Não foi possível entrar nesta sala",
    "joins.section": "Entrando",
    "joins.dismiss": "Dispensar",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Reações",
    "reactionsViewer.count":
        "{count, plural, one {# reação} other {# reações}}",
    "reactionsViewer.empty": "Nenhuma reação nesta mensagem.",
    "reactionsViewer.removeYours": "Remover sua reação",
    "reactionsViewer.sending": "enviando…",
    "reactionsViewer.couldNotRemove": "Não foi possível remover sua reação.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "+{overflow} mais",
    "reactorPopover.reactedWith": "Reagiu com {label}",
    "reactorPopover.userList": "Lista de usuários",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Editar anexo",
    "renameAttachmentDialog.filename": "Nome do arquivo",
    "renameAttachmentDialog.playAsGif": "Reproduzir como GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Reproduz em loop e sem som, como um GIF.",
    "renameAttachmentDialog.markSpoiler": "Marcar como spoiler",
    "renameAttachmentDialog.markSpoilerHint":
        "Esconde a imagem sob uma capa até alguém clicar nela.",
    "renameThreadDialog.nameThread": "Nomear tópico",
    "renameThreadDialog.renameThread": "Renomear tópico",
    "renameThreadDialog.threadName": "Nome do tópico",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Todos na sala veem este nome no Zam. Outros aplicativos Matrix não o mostram.",
    "renameThreadDialog.removeName": "Remover nome",
    "renameThreadDialog.couldNotSaveTheName": "Não foi possível salvar o nome",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Explorar salas",
    "roomDirectory.onYourHomeserver": "no seu servidor doméstico",
    "roomDirectory.publicRooms": "Salas públicas {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} salas",
    "roomDirectory.searchRooms": "Pesquisar salas…",
    "roomDirectory.serverOptional": "Servidor (opcional)",
    "roomDirectory.search": "Pesquisar",
    "roomDirectory.changeServer": "Mudar servidor",
    "roomDirectory.joined": "Você entrou",
    "roomDirectory.noRoomsFound": "Nenhuma sala encontrada.",
    "roomDirectory.space": "Espaço",
    "roomDirectory.open": "Abrir",
    "roomDirectory.knockOnly": "Somente por pedido",
    "roomDirectory.requestToJoin": "Pedir para entrar",
    "roomDirectory.requested": "Pedido enviado",
    "roomDirectory.somethingWentWrong": "Algo deu errado",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Políticas da sala",
    "roomInfo.policyServer": "Servidor de políticas: {server}",
    "roomInfo.aclBlocked": "Servidores bloqueados: {servers}",
    "roomInfo.aclOnly": "Apenas estes servidores: {servers}",
    "roomInfo.aclNoneAllowed": "Nenhum servidor é permitido",
    "roomInfo.aclIpBlocked": "Servidores com endereço IP bloqueados",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Mais opções da sala",
    "roomHeaderOverflowMenu.unread": "não lidas",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} menção não lida} other {{badge} menções não lidas}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} mensagem fixada} other {{badge} mensagens fixadas}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} notificação não lida} other {{badge} notificações não lidas}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} item} other {{badge} itens}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} membro} other {{badge} membros}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Concluir reordenação",
    "roomList.reorderRooms": "Reordenar salas",
    "roomList.spaceSettings": "Configurações do espaço",
    "roomList.sortDmsBy": "Ordenar DMs por",
    "roomList.dmSortRecent": "Mensagem mais recente",
    "roomList.dmSortUnread": "Não lidas primeiro",
    "roomList.dmSortOnline": "Online primeiro",
    "roomList.dmSortName": "Nome (A–Z)",
    "roomList.sortRoomsBy": "Ordenar salas por",
    "roomList.sortRooms": "Ordenar salas",
    "roomList.sortDms": "Ordenar mensagens diretas",
    "roomList.roomSortManual": "Ordem padrão",
    "roomList.roomSortRecent": "Última mensagem",
    "roomList.roomSortUnread": "Não lidas primeiro",
    "roomList.roomSortMentions": "Menções primeiro",
    "roomList.roomSortName": "Nome (A–Z)",
    "roomList.roomSortCreatedOldest": "Data de criação (mais antigas primeiro)",
    "roomList.roomSortCreatedNewest":
        "Data de criação (mais recentes primeiro)",
    "roomList.searchMessages": "Pesquisar mensagens",
    "roomList.pendingInvites": "Convites pendentes",
    "roomList.wantsToMessageYou": "Quer falar com você",
    "roomList.showAllInvites": "Ver todos os {count} convites",
    "roomList.inVoice": "{name} - em voz",
    "roomList.orderValue": "Valor de ordem",
    "roomList.roomSettings": "Configurações da sala",
    "roomList.favourites": "Favoritos",
    "roomList.channels": "Salas",
    "roomList.rooms": "Salas",
    "roomList.lowPriority": "Baixa prioridade",
    "roomList.browseRooms": "Explorar salas",
    "roomList.members": "{numMembers} membros",
    "roomList.requested": "Pedido enviado",
    "roomList.cancelRequest": "Cancelar pedido",
    "roomList.youCanTJoinThisRoom":
        "Você não pode entrar nesta sala diretamente - pedir para entrar?",
    "roomList.notNow": "Agora não",
    "roomList.requestToJoin": "Pedir para entrar",
    "roomList.muted": "Silenciado",
    "roomList.directMessages": "Mensagens diretas",
    "roomList.previewYou": "Você: {text}",
    "roomList.search": "Pesquisar salas",
    "roomList.oldRooms": "Salas antigas",
    "roomList.filterPlaceholder": "Encontrar uma sala",
    "roomList.filterNoMatches": "Nenhuma sala corresponde",
    "roomList.filterClear": "Limpar",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Conversas",
    "roomList.noRoomsYet": "Nenhuma sala ainda",
    "roomList.emptyCategory": "Nenhuma sala",
    "roomList.copyRoomLink": "Copiar link da sala",
    "roomList.markAsRead": "Marcar como lida",
    "roomList.markAsUnread": "Marcar como não lida",
    "roomList.addToSpace": "Adicionar ao espaço",
    "roomList.clickAgainToLeave": "Clique novamente para sair",
    "roomList.clickAgainToLeaveLastMember":
        "Você é o único membro, então ninguém poderá entrar depois que você sair. Clique novamente para sair",
    "roomList.leaveRoom": "Sair da sala",
    "roomList.couldNotSendTheJoinRequest":
        "Não foi possível enviar o pedido de entrada",
    "roomList.orderMustBeBetween0And":
        "A ordem deve estar entre 0 e 1 - usado {value} no lugar.",
    "roomList.failedToSetOrder": "Falha ao definir a ordem",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Ir para a mensagem",
    "roomMediaPanel.media": "Mídia",
    "roomMediaPanel.closeMediaPanel": "Fechar painel de mídia",
    "roomMediaPanel.hideWidgetInvites": "Ocultar convites de widgets",
    "roomMediaPanel.showWidgetInvites": "Mostrar convites de widgets",
    "roomMediaPanel.media2": "Mídia ({length}{value})",
    "roomMediaPanel.files": "Arquivos ({length}{value})",
    "roomMediaPanel.tryAgain": "Tentar novamente",
    "roomMediaPanel.play": "{name} - reproduzir",
    "roomMediaPanel.video": "Vídeo",
    "roomMediaPanel.audio": "Áudio",
    "roomMediaPanel.file": "Arquivo",
    "roomMediaPanel.decryptingMedia": "Descriptografando mídia",
    "roomMediaPanel.decryptingMedia2": "Descriptografando mídia...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "Não foi possível carregar a mídia",
    "roomMediaPanel.couldNotLoadThisMedia":
        "Não foi possível carregar esta mídia.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "Nenhuma mídia encontrada nas últimas centenas de mensagens.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "Nenhum arquivo encontrado nas últimas centenas de mensagens.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "Ainda não há imagens ou vídeos nesta sala.",
    "roomMediaPanel.noFilesInThisRoomYet": "Ainda não há arquivos nesta sala.",
    "roomMediaPanel.couldNotLoadMedia": "Não foi possível carregar a mídia.",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "Não foi possível carregar mais mídia.",
    "roomMediaPanel.failedToDownloadAttachment": "Falha ao baixar o anexo",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Fechar configurações",
    "roomSettings.settings": "{name} - Configurações",
    "roomSettings.roomAvatar": "Avatar da sala",
    "roomSettings.roomName": "Nome da sala",
    "roomSettings.saved": "Salvo!",
    "roomSettings.saveChanges": "Salvar alterações",
    "roomSettings.advanced": "Avançado",
    "roomSettings.spaceId": "ID do espaço",
    "roomSettings.publicAddress": "Endereço público",
    "roomSettings.roomId": "ID da sala",
    "roomSettings.copied": "Copiado!",
    "roomSettings.roomVersionV": "Versão da sala: v{getVersion}",
    "roomSettings.upgradeRoom": "Atualizar sala…",
    "roomSettings.thisCreatesANewRoomOn":
        "Isto cria uma nova sala na v{recommendedVersion} e marca esta como substituída. Os membros serão direcionados para a nova sala.",
    "roomSettings.upgrading": "Atualizando…",
    "roomSettings.upgradeRoom2": "Atualizar sala",
    "roomSettings.additionalCreators": "Criadores adicionais (sala v12)",
    "roomSettings.additionalCreatorsHint":
        "Outros usuários que se tornam criadores da sala atualizada junto com você. Na sala v12, o poder de criador não pode ser retirado.",
    "roomSettings.whoCanJoin": "Quem pode entrar?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Membros do espaço - qualquer pessoa em {parentSpaceNames} pode entrar",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Membros do espaço - qualquer pessoa no espaço pai pode entrar",
    "roomSettings.joinRuleInvite":
        "Só por convite - os membros precisam ser convidados",
    "roomSettings.joinRuleKnock":
        "Com pedido - os usuários podem pedir para entrar",
    "roomSettings.joinRulePublic": "Pública - qualquer pessoa pode entrar",
    "roomSettings.messageHistory": "Histórico de mensagens",
    "roomSettings.historyWorldReadable":
        "Qualquer pessoa (incluindo convidados)",
    "roomSettings.historyShared": "Qualquer pessoa, depois de entrar",
    "roomSettings.historyInvited": "Membros, desde o convite",
    "roomSettings.historyJoined": "Membros, desde que entraram",
    "roomSettings.guestAccess": "Acesso de convidados",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Permitir que convidados entrem sem uma conta",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Convidados são contas anônimas que o servidor doméstico cria sob demanda. Muitos servidores desativam totalmente o registro de convidados e, nesse caso, isto não tem efeito.",
    "roomSettings.discoverability": "Visibilidade",
    "roomSettings.addresses": "Endereços",
    "roomSettings.loadingAddresses": "Carregando endereços…",
    "roomSettings.noAddressesYet": "Nenhum endereço ainda.",
    "roomSettings.main": "Principal",
    "roomSettings.remove": "Remover {alias}",
    "roomSettings.mainAddress": "Endereço principal",
    "roomSettings.joinPublic": "Pública",
    "roomSettings.joinInvite": "Só por convite",
    "roomSettings.joinKnock": "Pedir para entrar",
    "roomSettings.joinSpace": "Membros do espaço",
    "roomSettings.noMainAddress": "Sem endereço principal",
    "roomSettings.set": "Definir",
    "roomSettings.myRoom": "minha-sala",
    "roomSettings.serverAccessControl": "Controle de acesso por servidor",
    "roomSettings.policyServer": "Servidor de políticas",
    "roomSettings.policyServerNone": "Nenhum",
    "roomSettings.policyServerHint":
        "Os servidores domésticos pedem a este servidor que aprove cada mensagem desta sala. As regras são definidas por quem o administra.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Controle quais servidores domésticos podem participar desta sala. Curingas:",
    "roomSettings.matchesAnyCharacters": "corresponde a quaisquer caracteres,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "corresponde a um. Servidores negados são removidos da federação para esta sala.",
    "roomSettings.noServerAclIsSetAll":
        "Nenhuma ACL de servidor definida. Todos os servidores podem participar.",
    "roomSettings.allowedServersOnePerLine":
        "Servidores permitidos (um por linha)",
    "roomSettings.deniedServersOnePerLine": "Servidores negados (um por linha)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Permitir servidores identificados por um endereço IP bruto",
    "roomSettings.saveServerAcl": "Salvar ACL do servidor",
    "roomSettings.youDoNotHavePermissionTo":
        "Você não tem permissão para editar a ACL de servidor desta sala.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Vale para o espaço e todas as suas salas.",
    "roomSettings.notificationLevel": "Nível de notificação",
    "roomSettings.encryption": "Criptografia",
    "roomSettings.encrypted": "Criptografada",
    "roomSettings.notEncrypted": "Não criptografada",
    "roomSettings.messagesInThisRoomAreEnd":
        "As mensagens desta sala são criptografadas de ponta a ponta. Isso não pode ser desativado.",
    "roomSettings.roomKey": "Chave da sala",
    "roomSettings.resetRoomKey": "Redefinir chave da sala",
    "roomSettings.resetRoomKeyHint":
        "Se as pessoas não conseguem ler suas mensagens aqui, isto faz sua próxima mensagem usar uma nova chave e compartilhá-la novamente com todas as sessões da sala.",
    "roomSettings.couldNotResetRoomKey":
        "Não foi possível redefinir a chave da sala",
    "roomSettings.enableEncryption": "Ativar criptografia",
    "roomSettings.typeToConfirm":
        "Digite {ENABLE_ENCRYPTION_CONFIRM_PHRASE} para confirmar",
    "roomSettings.enabling": "Ativando…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Nível de poder necessário para cada ação (0–100).",
    "roomSettings.nameAnyThread": "Nomear qualquer tópico",
    "roomSettings.joinCallsVoiceVideo": "Entrar em chamadas (voz/vídeo)",
    "roomSettings.perm.groupMessages": "Mensagens",
    "roomSettings.perm.groupCalls": "Chamadas e localização",
    "roomSettings.perm.groupRoom": "Configurações da sala",
    "roomSettings.perm.groupModeration": "Membros e moderação",
    "roomSettings.perm.groupDefaults": "Padrões gerais",
    "roomSettings.perm.groupCustom": "Tipos de evento personalizados",
    "roomSettings.perm.sendMessages": "Enviar mensagens",
    "roomSettings.perm.sendStickers": "Enviar figurinhas",
    "roomSettings.perm.react": "Adicionar reações",
    "roomSettings.perm.redactOwn": "Excluir as próprias mensagens e reações",
    "roomSettings.perm.createPolls": "Criar enquetes",
    "roomSettings.perm.votePolls": "Votar em enquetes",
    "roomSettings.perm.endPolls": "Encerrar enquetes",
    "roomSettings.perm.nameThreads": "Nomear as próprias threads",
    "roomSettings.perm.offerFiles":
        "Oferecer transferências diretas de arquivos",
    "roomSettings.perm.ringCalls":
        "Tocar para os membros ao iniciar uma chamada",
    "roomSettings.perm.disconnectFromCall": "Desconectar outros de chamadas",
    "roomSettings.perm.liveLocation": "Compartilhar localização em tempo real",
    "roomSettings.perm.roomName": "Alterar nome",
    "roomSettings.perm.roomTopic": "Alterar tópico",
    "roomSettings.perm.roomAvatar": "Alterar avatar",
    "roomSettings.perm.roomAddresses": "Alterar endereços",
    "roomSettings.perm.joinRules": "Alterar quem pode entrar",
    "roomSettings.perm.historyVisibility": "Alterar visibilidade do histórico",
    "roomSettings.perm.guestAccess": "Alterar acesso de convidados",
    "roomSettings.perm.encryption": "Ativar criptografia",
    "roomSettings.perm.powerLevels": "Alterar permissões e cargos",
    "roomSettings.perm.serverAcl": "Alterar lista de acesso de servidores",
    "roomSettings.perm.pins": "Fixar mensagens",
    "roomSettings.perm.spaceChildren": "Gerenciar salas deste espaço",
    "roomSettings.perm.roleTags": "Editar tags de cargo",
    "roomSettings.perm.widgets": "Gerenciar widgets",
    "roomSettings.perm.emotes": "Gerenciar emojis e figurinhas",
    "roomSettings.perm.soundboard": "Gerenciar soundboard",
    "roomSettings.perm.upgrade": "Atualizar a sala",
    "roomSettings.perm.invite": "Convidar membros",
    "roomSettings.perm.kick": "Expulsar membros",
    "roomSettings.perm.ban": "Banir membros",
    "roomSettings.perm.redactOthers": "Excluir mensagens de outros",
    "roomSettings.perm.usersDefault": "Nível padrão de membro",
    "roomSettings.perm.eventsDefault": "Outros eventos",
    "roomSettings.perm.eventsDefaultHint":
        "Qualquer tipo de evento que não seja de estado e não tenha nível próprio acima.",
    "roomSettings.perm.stateDefault": "Outras alterações de configurações",
    "roomSettings.perm.stateDefaultHint":
        "Qualquer tipo de evento de estado que não tenha nível próprio acima.",
    "roomSettings.perm.inherited": "padrão",
    "roomSettings.perm.mixed": "misto",
    "roomSettings.perm.mixedValue": "Misto",
    "roomSettings.perm.customLevel": "Nível personalizado",
    "roomSettings.perm.mixedHint":
        "Esses tipos de evento têm níveis diferentes. Alterar isto define todos.",
    "roomSettings.perm.useDefault": "Usar padrão",
    "roomSettings.perm.encryptedLocked":
        "Criptografado aqui, então segue Enviar mensagens.",
    "roomSettings.perm.encryptedNote":
        "Esta sala é criptografada. O servidor vê a maioria das mensagens apenas como eventos criptografados, então figurinhas, enquetes, nomes de threads e ofertas de arquivos seguem Enviar mensagens. Reações e exclusões não são criptografadas e mantêm seus próprios níveis.",
    "roomSettings.perm.customHint":
        "Defina um nível para qualquer outro tipo de evento, por exemplo um enviado por um bot ou outro cliente.",
    "roomSettings.perm.customTypePlaceholder":
        "Tipo de evento, ex. com.example.event",
    "roomSettings.perm.addCustom": "Adicionar",
    "roomSettings.perm.removeCustom": "Remover",
    "roomSettings.perm.customTypeEmpty": "Digite um tipo de evento",
    "roomSettings.perm.customTypeInvalid":
        "Tipos de evento não podem conter espaços",
    "roomSettings.perm.customTypeTooLong": "Esse tipo de evento é longo demais",
    "roomSettings.perm.customTypeExists": "Esse tipo de evento já tem um nível",
    "roomSettings.invite": "Convidar",
    "roomSettings.searchMembers": "Pesquisar membros…",
    "roomSettings.banned": "Banidos ({length})",
    "roomSettings.pendingJoinRequests":
        "Pedidos de entrada pendentes ({length})",
    "roomSettings.deny": "Negar",
    "roomSettings.approve": "Aprovar",
    "roomSettings.unban": "Desbanir",
    "roomSettings.noBannedMembers": "Nenhum membro banido",
    "roomSettings.you": " (você)",
    "roomSettings.setRole": "Definir cargo…",
    "roomSettings.admin100": "Administrador (100)",
    "roomSettings.moderator50": "Moderador (50)",
    "roomSettings.member0": "Membro (0)",
    "roomSettings.roleTags": "Tags de função",
    "roomSettings.roleTagsHint":
        "Nome, cor e ícone exibidos para cada nível de permissão (MSC3949). Níveis sem tag usam o inferior mais próximo.",
    "roomSettings.roleTagLevel": "Nível de permissão",
    "roomSettings.roleTagName": "Nome",
    "roomSettings.roleTagColor": "Cor",
    "roomSettings.roleTagIcon": "Ícone (emoji)",
    "roomSettings.roleTagPickEmoji": "Escolher emoji",
    "roomSettings.roleTagUploadIcon": "Enviar imagem",
    "roomSettings.roleTagRemoveIcon": "Remover ícone",
    "roomSettings.addRoleTag": "Adicionar tag",
    "roomSettings.removeRoleTag": "Remover tag",
    "roomSettings.saveRoleTags": "Salvar tags",
    "roomSettings.roleTagsSaved": "Tags de função salvas",
    "roomSettings.roleTagsSaveFailed":
        "Não foi possível salvar as tags de função: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Duas tags usam o nível de permissão {level}",
    "roomSettings.roleTagNameRequired": "Cada tag precisa de um nome",
    "roomSettings.roleTagLevelInvalid":
        "O nível de permissão deve ser um número inteiro",
    "roomSettings.roleTagClearColor": "Limpar cor",
    "roomSettings.customLevel": "Personalizado ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "Esta sala ainda não tem tags; mostrando as padrão.",
    "roomSettings.muted1": "Silenciado (-1)",
    "roomSettings.kick": "Expulsar",
    "roomSettings.ban": "Banir",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Ocultar as mensagens deste usuário em todo lugar (armazenado na sua conta)",
    "roomSettings.setThe": "Defina o campo",
    "roomSettings.fieldOnEachChildRoomTo":
        "em cada sala filha para controlar a ordem de classificação (lexicográfica). Deixe em branco para ordenar pela hora de criação.",
    "roomSettings.suggested": "Sugerida",
    "roomSettings.removeSuggestedHint": "Remover indicação de sugerida",
    "roomSettings.markAsSuggested": "Marcar como sugerida",
    "roomSettings.unsuggest": "Deixar de sugerir",
    "roomSettings.suggest": "Sugerir",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "Remover do espaço",
    "roomSettings.noChildRooms": "Nenhuma sala filha",
    "roomSettings.useYourGlobalNotificationSettings":
        "Usar suas configurações globais de notificação.",
    "notificationLevel.all": "Todas",
    "notificationLevel.mentions": "Menções",
    "notificationLevel.mute": "Silenciar",
    "roomSettings.allMessages": "Todas as mensagens",
    "roomSettings.notifyForEveryMessage": "Notificar a cada mensagem.",
    "roomSettings.mentionsOnly": "Somente menções",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Notificar somente por @menções e palavras-chave.",
    "roomSettings.neverNotify": "Nunca notificar.",
    "roomSettings.failedToUpdateNotifications":
        "Falha ao atualizar as notificações.",
    "roomSettings.failedToEnableEncryption": "Falha ao ativar a criptografia",
    "roomSettings.failedToSave": "Falha ao salvar",
    "roomSettings.uploadFailed": "Falha no envio",
    "roomSettings.failedToUpgradeRoom": "Falha ao atualizar a sala",
    "roomSettings.failedToSaveServerAcl": "Falha ao salvar a ACL do servidor",
    "roomSettings.couldNotChangeVisibility":
        "Não foi possível alterar a visibilidade",
    "roomSettings.couldNotLoadThisRoomS":
        "Não foi possível carregar os endereços desta sala",
    "roomSettings.couldNotAddThatAddress":
        "Não foi possível adicionar esse endereço",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Este endereço está publicado como um dos endereços da sala e você não tem permissão para despublicá-lo, então ele não pode ser removido. Peça a um administrador da sala.",
    "roomSettings.couldNotRemoveThatAddress":
        "Não foi possível remover esse endereço",
    "roomSettings.couldNotSetTheMainAddress":
        "Não foi possível definir o endereço principal",
    "roomSettings.failed": "Falhou",
    "roomSettings.muted": "Silenciado",
    "roomSettings.admin": "Administrador",
    "roomSettings.moderator": "Moderador",
    "roomSettings.member": "Membro",
    "roomSettings.creatorLabel": "Criador",
    "roomSettings.failedToUpdateSuggestion": "Falha ao atualizar a sugestão",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Listar esta sala no diretório do servidor",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Listar este espaço no diretório do servidor",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Lista a sala por ID. Ser encontrada pelo nome também exige um endereço publicado - adicione um abaixo.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Lista o espaço por ID. Ser encontrado pelo nome também exige um endereço publicado - adicione um abaixo.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Um endereço publicado permite que as pessoas encontrem e entrem nesta sala pelo nome, em vez de pelo ID.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Um endereço publicado permite que as pessoas encontrem e entrem neste espaço pelo nome, em vez de pelo ID.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Escolha como esta sala notifica você.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Escolha como este espaço notifica você.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Escolha o que compartilhar",
    "screenSharePicker.noPreview": "Sem prévia",
    "screenSharePicker.screens": "Telas",
    "screenSharePicker.windows": "Janelas",
    "screenSharePicker.quality": "Qualidade: {quality}",
    "screenSharePicker.audio": "Áudio",
    "screenSharePicker.audioAuto":
        "O aplicativo da janela, ou todo o áudio de uma tela",
    "screenSharePicker.audioSystemExceptZam": "Todo o áudio, exceto o do Zam",
    "screenSharePicker.audioSystem": "Todo o áudio do sistema",
    "screenSharePicker.audioApps": "Aplicativos",
    "screenSharePicker.audioNone": "Sem áudio",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Resolução",
    "screenShareQualityChips.frameRate": "Taxa de quadros",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "Codec de vídeo",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "Codificado na sua placa de vídeo",
    "screenShareQualityChips.codecSoftware": "Codificado no seu processador",
    "screenShareQualityChips.codecHint":
        "Para sua câmera e compartilhamento de tela. Somente os codecs que todos na chamada conseguem reproduzir são listados.",
    "screenShareQualityChips.codecBackupHint":
        "Alguém na chamada não consegue reproduzir {codec}, então essa pessoa recebe uma cópia em H.264, que usa mais upload.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Alguém nesta chamada criptografada não consegue reproduzir {picked}, então você está enviando {current} até essa pessoa sair.",
    "screenShareQualityChips.bitrate": "Taxa de bits máxima",
    "screenShareQualityChips.bitrateUpTo": "Até",
    "screenShareQualityChips.bitrateCapHint":
        "Um limite, não uma meta: o compartilhamento usa apenas o que a imagem precisa e sua conexão suporta, até este valor.",
    "screenShareQualityChips.bitrateAuto": "Automática",
    "screenShareQualityChips.bitrateAutoHint":
        "Sem limite: o compartilhamento envia o que sua conexão suporta agora e reduz quando ela lota ou um espectador fica para trás.",
    "screenShareQualityChips.bitrateAutoNow":
        "Seu envio está em cerca de {upload} agora.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Seu envio é acompanhado ao vivo enquanto você envia vídeo.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Limitado à velocidade de envio que você informou, {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Opcional. Informe sua velocidade de envio para manter o compartilhamento abaixo dela; deixe vazio para acompanhar a conexão.",
    "screenShareQualityChips.uploadOverride": "Velocidade de envio (Mbps)",
    "screenShareQualityChips.uploadOverrideAuto": "Automática",
    "screenShareQualityChips.kbps": "{n} kbps",
    "screenShareQualityChips.mbps": "{n} Mbps",
    "screenShareQualityChips.nativeCapture": "Auxiliar de captura do Windows",
    "screenShareQualityChips.nativeCaptureHint":
        "Captura e codifica o compartilhamento em um processo separado, para que um jogo pesado não o trave. Vale para o próximo compartilhamento.",
    "screenShareQualityChips.obsCapture": "Captura de jogo do OBS",
    "screenShareQualityChips.obsCaptureBusy":
        "Baixando os arquivos de captura de jogo do OBS...",
    "screenShareQualityChips.obsCaptureSource":
        "Usa os arquivos de captura de jogo do OBS Studio 33.0.3 (GPL-2.0-or-later), baixados da versão no GitHub do OBS.",
    "screenShareQualityChips.obsCaptureLicense": "Licença",
    "screenShareQualityChips.obsCaptureSourceCode": "Código-fonte",
    "screenShareQualityChips.obsCaptureSourceArchive":
        "Arquivo do código-fonte",
    "screenShareQualityChips.borderlessCapture": "Captura de janela sem borda",
    "screenShareQualityChips.borderlessCaptureHint":
        "Oculta a borda amarela em volta das janelas compartilhadas no Windows 10. Usa mais CPU e adiciona um pequeno atraso.",
    "screenShareQualityChips.obsCaptureHelp":
        "Usa os arquivos de captura de jogo do OBS Studio. O anticheat deve tratar isso como a captura de jogo do OBS, mas o Zam não pode garantir que não será bloqueado ou sinalizado. Use por sua conta e risco.",
    "screenShareQualityChips.obsCaptureFailed":
        "Não foi possível configurar a captura de jogo do OBS. Verifique sua conexão e tente novamente.",
    "screenShareQualityChips.shareSystemAudio": "Compartilhar áudio do sistema",
    "screenShareQualityChips.appliesToNextShare":
        "Vale para o próximo compartilhamento",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Compartilhar áudio do sistema (vale para o próximo compartilhamento)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality":
        "Qualidade do compartilhamento de tela",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Mostrando a última leitura carregada - ela pode estar desatualizada.",
    "securitySettings.securityEncryption": "Segurança e criptografia",
    "securitySettings.setUpRecoverySoYourCross":
        "Configure a recuperação para que sua identidade de assinatura cruzada e seu histórico de mensagens criptografadas sobrevivam a sair da conta em todos os dispositivos.",
    "securitySettings.verification": "Verificação",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Status da criptografia desconhecido nesta sessão.",
    "securitySettings.endToEndEncryption": "Criptografia de ponta a ponta",
    "securitySettings.crossSigning": "Assinatura cruzada",
    "securitySettings.recoverySecureBackup": "Recuperação (backup seguro)",
    "securitySettings.keysInSecretStorage": "Chaves no armazenamento seguro",
    "securitySettings.passphraseUnlock": "Desbloquear com frase secreta",
    "securitySettings.thisSession": "Esta sessão",
    "securitySettings.backupKeyOnThisSession": "Chave de backup nesta sessão",
    "securitySettings.statusUnknown": "Desconhecido",
    "securitySettings.statusReady": "Pronta",
    "securitySettings.statusSetUp": "Configurada",
    "securitySettings.statusStored": "Armazenadas",
    "securitySettings.statusNotStored": "Não armazenadas",
    "securitySettings.statusAvailable": "Disponível",
    "securitySettings.statusKeyOnly": "Somente chave",
    "securitySettings.statusMatches": "Corresponde",
    "securitySettings.statusNotLoaded": "Não carregada",
    "securitySettings.recoveryKeyId": "ID da chave de recuperação:",
    "securitySettings.setUpRecovery": "Configurar recuperação",
    "securitySettings.approveOnAccountPageHint":
        "Seu servidor pode pedir que você aprove isto na página da conta dele.",
    "securitySettings.approveOnAccountPage": "Aprove na página da sua conta",
    "securitySettings.approveOnAccountPageBody":
        "Seu servidor precisa que você permita esta alteração. Abra a página da sua conta, aprove a redefinição da sua identidade criptográfica e depois volte e continue.",
    "securitySettings.approveOnAccountPageRetry":
        "O servidor ainda não viu a aprovação. Aprove-a na página da sua conta e depois continue.",
    "securitySettings.openAccountPage": "Abrir página da conta",
    "securitySettings.iVeApprovedIt": "Já aprovei",
    "securitySettings.weLlCreateA": "Vamos criar uma",
    "securitySettings.recoveryKey": "chave de recuperação",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- um código de uso único que desbloqueia seu histórico criptografado e verifica novas sessões. Guarde-o em um lugar seguro, como um gerenciador de senhas; ele é mostrado apenas uma vez e não podemos recuperá-lo para você.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Confirme a senha da sua conta para criar suas chaves de criptografia.",
    "securitySettings.accountPassword": "Senha da conta",
    "securitySettings.alsoLetMeUnlockWithA":
        "Permitir também desbloquear com uma frase secreta que eu escolher (opcional - sua chave de recuperação continua funcionando e continua sendo mostrada).",
    "securitySettings.recoveryPassphrase": "Frase secreta de recuperação",
    "securitySettings.atLeastCharactersWeCanT":
        "Pelo menos {MIN_PASSPHRASE_LENGTH} caracteres. Não podemos redefini-la para você.",
    "securitySettings.settingUp": "Configurando…",
    "securitySettings.continue": "Continuar",
    "securitySettings.saveYourRecoveryKey": "Salve sua chave de recuperação",
    "securitySettings.thisIsShown": "Isto é mostrado",
    "securitySettings.onlyOnce": "apenas uma vez",
    "securitySettings.storeItNowWithoutItYou":
        ". Guarde-a agora - sem ela, você não consegue recuperar seu histórico criptografado se perder o acesso às suas sessões.",
    "securitySettings.copied": "Copiada",
    "securitySettings.copyKey": "Copiar chave",
    "securitySettings.youCanAlsoUnlockWithThe":
        "Você também pode desbloquear com a frase secreta que escolheu. Guarde a chave mesmo assim - é a única forma de entrar se você esquecer a frase secreta.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "Salvei minha chave de recuperação em um lugar seguro.",
    "securitySettings.done": "Concluir",
    "securitySettings.keysNotOnServer":
        "Suas chaves de assinatura cruzada nunca chegaram ao servidor",
    "securitySettings.keysNotOnServerHint":
        "Esta sessão as criou ao configurar a recuperação, mas o envio não terminou, então nenhuma das suas sessões consegue verificar as outras. Envie-as agora para corrigir isso.",
    "securitySettings.uploadKeys": "Enviar chaves",
    "securitySettings.couldNotUploadKeys":
        "Não foi possível enviar suas chaves",
    "securitySettings.recoveryIsSetUp": "A recuperação está configurada",
    "securitySettings.yourCrossSigningKeysAndA":
        "Suas chaves de assinatura cruzada e um backup de chaves estão armazenados com segurança no servidor, protegidos pela sua chave de recuperação.",
    "securitySettings.recoveryIsNotSetUp": "A recuperação não está configurada",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "Esta conta não tem chave de recuperação nem backup de chaves até você concluir a etapa abaixo.",
    "securitySettings.turnOn": "Ativar",
    "securitySettings.resetRecovery": "Redefinir recuperação",
    "securitySettings.lostYourRecoveryKey": "Perdeu sua chave de recuperação?",
    "securitySettings.resettingCreatesA": "Redefinir cria uma",
    "securitySettings.new": "nova",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "chave de recuperação e substitui seu backup atual. Sua chave de recuperação antiga para de funcionar e outras sessões podem precisar ser verificadas novamente. Só faça isso se você perdeu sua chave atual.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Sua chave de recuperação e seu backup antigos foram redefinidos, mas a nova recuperação não foi criada. Conclua a configuração agora - suas mensagens não podem ser recuperadas em uma nova sessão até você fazer isso.",
    "securitySettings.working": "Processando…",
    "securitySettings.finishSettingUpRecovery":
        "Concluir configuração da recuperação",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Confirme a senha da sua conta para redefinir a recuperação.",
    "securitySettings.resetting": "Redefinindo…",
    "securitySettings.resetCreateNewKey": "Redefinir e criar nova chave",
    "securitySettings.messageHistoryBackup": "Backup do histórico de mensagens",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Verificar esta sessão e restaurar o histórico",
    "securitySettings.recoveryKey2": "Chave de recuperação",
    "securitySettings.passphrase": "Frase secreta",
    "securitySettings.enterYour": "Digite sua",
    "securitySettings.recoveryPassphrase2": "frase secreta de recuperação",
    "securitySettings.toVerifyThisSessionAndRestore":
        "para verificar esta sessão e restaurar seu histórico de mensagens criptografadas.",
    "securitySettings.offlineMessages": "Mensagens offline",
    "securitySettings.offlineMessagesOn": "Ativado",
    "securitySettings.offlineMessagesOff": "Desativado",
    "securitySettings.offlineMessagesHelp":
        "Mantém uma sessão substituta no seu servidor, para que um novo login possa ler mensagens enviadas enquanto todas as suas sessões estavam offline.",
    "securitySettings.turnOnOfflineMessages": "Ativar mensagens offline",
    "securitySettings.enterYourToTurnOnOffline": "Digite sua",
    "securitySettings.toTurnOnOfflineMessages":
        "para ativar as mensagens offline.",
    "securitySettings.offlineMessagesTurnedOn":
        "As mensagens offline estão ativadas.",
    "securitySettings.offlineMessagesFailed":
        "Não foi possível ativar as mensagens offline. Tente novamente mais tarde.",
    "securitySettings.thisSessionIsNowVerified":
        "Esta sessão agora está verificada",
    "securitySettings.encryptedHistoryRestored":
        "Histórico criptografado restaurado",
    "securitySettings.couldNotSetUpRecovery":
        "Não foi possível configurar a recuperação",
    "securitySettings.couldNotResetRecovery":
        "Não foi possível redefinir a recuperação",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Não foi possível concluir a configuração da recuperação",
    "securitySettings.couldNotVerifyThisSession":
        "Não foi possível verificar esta sessão",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Examinando servidor…",
    "serverSettings.what": "Recursos que",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "anuncia. Os itens marcados como “Desconhecido” não são anunciados pelo servidor e só são detectados quando usados.",
    "serverSettings.accountMessaging": "Conta e mensagens",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Chamadas de voz / vídeo (MatrixRTC)",
    "serverSettings.server": "Servidor",
    "serverSettings.latestSpecVersion": "Versão mais recente da especificação",
    "serverSettings.defaultRoomVersion": "Versão padrão da sala",
    "serverSettings.advertisedFeatures": "Recursos anunciados ({length})",
    "serverSettings.supported": "Com suporte",
    "serverSettings.notSupported": "Sem suporte",
    "serverSettings.unknown": "Desconhecido",
    "serverSettings.changePassword": "Alterar senha",
    "serverSettings.changeDisplayName": "Alterar nome de exibição",
    "serverSettings.changeAvatar": "Alterar avatar",
    "serverSettings.manageEmailsPhoneNumbers":
        "Gerenciar e-mails / números de telefone",
    "serverSettings.threads": "Tópicos",
    "serverSettings.privateReadReceipts": "Confirmações de leitura privadas",
    "serverSettings.sfuDiscoveryRtcFoci": "Descoberta de SFU (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Eventos atrasados (limpeza de chamadas)",
    "serverSettings.failedToReadServerCapabilities":
        "Falha ao ler os recursos do servidor",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Nome da sessão",
    "sessionSettings.current": "Atual",
    "sessionSettings.rename": "Renomear",
    "sessionSettings.signOut": "Sair?",
    "sessionSettings.signOut2": "Sair",
    "sessionSettings.manageAtProvider": "Gerenciar",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Confirme a senha da sua conta para encerrar esta sessão.",
    "sessionSettings.accountPassword": "Senha da conta",
    "sessionSettings.signingOut": "Saindo…",
    "sessionSettings.encryption": "Criptografia",
    "sessionSettings.lastSeen": "Visto por último: {time}",
    "sessionSettings.active": "Ativa",
    "sessionSettings.unavailable": "Indisponível",
    "sessionSettings.thisDeviceSKey": "Chave deste dispositivo",
    "sessionSettings.loadingDeviceKey": "Carregando chave do dispositivo…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "A criptografia de ponta a ponta não pôde iniciar nesta sessão. As salas criptografadas mostrarão marcadores.",
    "sessionSettings.encryptNewDirectMessages":
        "Criptografar novas mensagens diretas",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Desative se o app da outra pessoa não descriptografa",
    "identityChange.own":
        "Suas chaves de assinatura cruzada mudaram. Verifique esta sessão novamente, ou redefina e assine seus dispositivos de novo, antes de confiar em mensagens criptografadas.",
    "identityChange.other":
        "A identidade de assinatura cruzada de {user} mudou. As mensagens criptografadas para essa pessoa ficam retidas até você aceitar a nova identidade.",
    "identityChange.accept": "Aceitar nova identidade",
    "identityChange.withdraw": "Retirar verificação",
    "identityChange.dismiss": "Dispensar aviso de identidade",
    "sessionSettings.excludeInsecureDevices":
        "Excluir dispositivos sem assinatura cruzada",
    "sessionSettings.excludeInsecureDevicesHelp":
        "Você não lerá as mensagens deles, nem eles as suas",
    "sessionSettings.onlySendToVerifiedDevices":
        "Enviar somente para dispositivos verificados",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Dispositivos não verificados, até os seus, não recebem",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Dispositivos atualmente conectados a esta conta.",
    "sessionSettings.refreshing": "Atualizando…",
    "sessionSettings.refresh": "Atualizar",
    "sessionSettings.loadingSessions": "Carregando sessões…",
    "sessionSettings.otherSessions": "Outras sessões {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "Nenhuma outra sessão - você só está conectado aqui.",
    "sessionSettings.failedToLoadSessions": "Falha ao carregar as sessões",
    "sessionSettings.failedToRenameSession": "Falha ao renomear a sessão",
    "sessionSettings.failedToSignOutSession": "Falha ao encerrar a sessão",
    "sessionSettings.couldNotStartVerification":
        "Não foi possível iniciar a verificação",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Compartilhar localização",
    "shareLocationDialog.sendOnce": "Enviar uma vez",
    "shareLocationDialog.shareLive": "Compartilhar em tempo real",
    "shareLocationDialog.locating": "Localizando…",
    "shareLocationDialog.useMyCurrentLocation": "Usar minha localização atual",
    "shareLocationDialog.descriptionOptional": "Descrição (opcional)",
    "shareLocationDialog.eGHomeTheCafOn": "p. ex. Casa, o café da rua 5…",
    "shareLocationDialog.duration": "Duração",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Sua localização em tempo real é compartilhada com esta sala até você parar ou o cronômetro terminar.",
    "shareLocationDialog.sharing": "Compartilhando…",
    "shareLocationDialog.share": "Compartilhar",
    "shareLocationDialog.failedToStartLiveLocation":
        "Falha ao iniciar a localização em tempo real",
    "shareLocationDialog.failedToShareLocation":
        "Falha ao compartilhar a localização",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "{droppedFiles} arquivo(s) não foram adicionados. Os compartilhamentos são limitados a {SHARE_MAX_FILES} arquivos, {value} MB cada e {value2} MB no total.",
    "shareTargetSheet.addAMessage": "Adicione uma mensagem…",
    "shareTargetSheet.searchRooms": "Pesquisar salas",
    "shareTargetSheet.noJoinedRoomsFound":
        "Nenhuma sala em que você está foi encontrada",
    "shareTargetSheet.send": "Enviar",
    "shareTargetSheet.shareToARoom": "Compartilhar em uma sala",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Início",
    "homeLanding.swipeHint":
        "Deslize para a direita ou toque no menu para ver suas salas.",
    "homeLanding.links": "Links",
    "homeLanding.homeserver.heading": "Seu servidor",
    "homeLanding.homeserver.url": "Endereço",
    "homeLanding.homeserver.software": "Software do servidor",
    "homeLanding.homeserver.liveKitCalling": "Chamadas com LiveKit",
    "homeLanding.homeserver.delayedEvents":
        "Saída confiável de chamadas (eventos atrasados)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Mídia autenticada",
    "homeLanding.homeserver.signIn": "Login",
    "homeLanding.homeserver.signInOAuth":
        "OAuth (autenticação de nova geração)",
    "homeLanding.homeserver.signInPassword": "Senha",
    "homeLanding.homeserver.moreDetails": "Mais detalhes",
    "spaceLandingPanel.subspaces": "Subespaços",
    "spaceLandingPanel.yourRooms": "Suas salas",
    "spaceLandingPanel.loadingRooms": "Carregando salas…",
    "spaceLandingPanel.browseRooms": "Explorar salas",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Você ainda não entrou em nenhuma sala de {spaceName}. Escolha uma para começar.",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "Ainda não há salas em {spaceName}.",
    "spaceLandingPanel.thisSpace": "este espaço",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Não foi possível entrar em {value}. Tente por Explorar salas, na lista de salas.",
    "spaceLandingPanel.thatRoom": "essa sala",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Mensagens diretas",
    "spaceSidebar.outsideSpaces": "Salas fora de espaços",
    "spaceSidebar.home": "Início",
    "spaceSidebar.addASpace": "Adicionar um espaço",
    "spaceSidebar.exploreRooms": "Explorar salas",
    "spaceSidebar.folderColor": "Cor da pasta",
    "spaceSidebar.addExistingRoomToSpace": "Adicionar sala existente ao espaço",
    "spaceSidebar.noRoomsAvailableToAdd":
        "Nenhuma sala disponível para adicionar.",
    "spaceSidebar.spaceSettings": "Configurações do espaço",
    "spaceSidebar.copySpaceLink": "Copiar link do espaço",
    "spaceSidebar.markAsRead": "Marcar como lido",
    "spaceSidebar.createRoom": "Criar sala",
    "spaceSidebar.addExistingRoom": "Adicionar sala existente",
    "spaceSidebar.removeFromFolder": "Remover da pasta",
    "spaceSidebar.newFolder": "Nova pasta",
    "spaceSidebar.clickAgainToLeave": "Clique novamente para sair",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Você é o único membro, então ninguém poderá entrar neste espaço depois que você sair. Clique novamente para sair",
    "spaceSidebar.leaveSpace": "Sair do espaço",
    "spaceSidebar.setColor": "Definir cor",
    "spaceSidebar.dissolveFolder": "Desfazer pasta",
    "spaceSidebar.folder": "Pasta",
    "pinnedRooms.pinToSidebar": "Fixar na barra lateral",
    "pinnedRooms.unpinFromSidebar": "Desafixar da barra lateral",
    "pinnedRooms.saveFailed":
        "Não foi possível atualizar as salas fixadas. Tente novamente.",
    "spaceSidebar.liveBadge": "AO VIVO",
    "spaceSidebar.inVoiceCount": "{count} em voz",
    "spaceSidebar.moreParticipants": "+{count} mais",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Restaurando sessão…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Pesquisar figurinhas…",
    "stickerPicker.searchStickers2": "Pesquisar figurinhas",
    "stickerPicker.noStickerPacksAvailable":
        "Nenhum pacote de figurinhas disponível",
    "stickerPicker.myStickers": "Minhas figurinhas",
    "stickerPicker.myStickers2": "Minhas figurinhas",
    "stickerPicker.openEmoteSettings":
        "Adicionar ou criar pacotes de figurinhas",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "telegramImport.title": "Importar pacote de figurinhas do Telegram",
    "telegramImport.linkLabel": "Link ou nome do pacote de figurinhas",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Token do bot",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Opcional. Só é necessário se o serviço de figurinhas integrado estiver indisponível. Obtenha um token gratuito com @BotFather. Ele é mantido apenas enquanto esta página estiver aberta.",
    "telegramImport.useOwnToken": "Usar meu próprio token de bot",
    "telegramImport.proxyUnavailable":
        "O serviço de figurinhas integrado está indisponível no momento. Você pode importar usando seu próprio token de bot.",
    "telegramImport.import": "Importar",
    "telegramImport.importing": "Importando...",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Isso não é um link de figurinha do Telegram nem o nome de um pacote.",
    "telegramImport.tokenRequired": "Digite um token de bot para importar.",
    "telegramImport.empty": "Este pacote de figurinhas não tem figurinhas.",
    "telegramImport.cancelled":
        "Importação cancelada. {imported} de {total} figurinhas foram importadas.",
    "telegramImport.doneWithFailures":
        "Importadas {imported} de {total} figurinhas de {title}. {failed} não puderam ser importadas.",
    "telegramImport.done":
        "Importadas {imported} de {total} figurinhas de {title}.",
    "telegramImport.failed": "O Telegram retornou um erro: {message}",
    "telegramImport.failedGeneric":
        "Não foi possível importar o pacote de figurinhas.",
    "themeColorEditor.themeColors": "Cores do tema",
    "themeColorEditor.presetName": "Nome da predefinição",
    "themeColorEditor.savePreset": "Salvar predefinição",
    "themeColorEditor.import": "Importar",
    "themeColorEditor.pasteThemeCode": "Cole o código do tema",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Copiar a predefinição atual para a área de transferência",
    "themeColorEditor.copied": "Copiado!",
    "themeColorEditor.presets": "Predefinições",
    "themeColorEditor.delete": "Excluir?",
    "themeColorEditor.confirmDelete": "Confirmar exclusão de {name}",
    "themeColorEditor.rename": "Renomear",
    "themeColorEditor.delete2": "Excluir {name}",
    "themeColorEditor.readOnlyPreset": "Predefinição somente leitura",
    "themeColorEditor.duplicateToCustomize": "Duplicar para personalizar",
    "themeColorEditor.colors": "Cores",
    "themeColorEditor.backgrounds": "Fundos",
    "themeColorEditor.resetToDefault": "Redefinir para o padrão",
    "themeColorEditor.text": "Texto",
    "themeColorEditor.accentsSemantics": "Destaques e semântica",
    "themeColorEditor.presence": "Presença",
    "themeColorEditor.details": "Detalhes",
    "themeColorEditor.contrastWarnings": "Avisos de contraste",
    "themeColorEditor.messageDisplay": "Exibição de mensagens",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Salvo somente neste dispositivo. Não é sincronizado com a sua conta.",
    "themeColorEditor.interfaceScale": "Escala da interface: {percent}%",
    "themeColorEditor.messageTextScale":
        "Tamanho do texto das mensagens: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "Altera apenas as mensagens do chat e o campo de escrita.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Dimensiona todo o texto e o espaçamento do aplicativo.",
    "themeColorEditor.font": "Fonte",
    "themeColorEditor.custom": "Personalizada - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Substituir fonte personalizada…",
    "themeColorEditor.uploadCustomFont": "Enviar fonte personalizada…",
    "themeColorEditor.themeFont": "Fonte do tema",
    "themeColorEditor.themeCss": "CSS do tema",
    "themeColorEditor.themeCssHint":
        "Vai junto com os links de temas compartilhados e os temas sincronizados. Links, importações e fontes ou imagens externas são removidos.",
    "themeColorEditor.themeCssRemoved":
        "Algumas regras serão descartadas: carregam recursos externos ou o CSS está incompleto.",
    "themeCss.migrated":
        "Seu CSS personalizado foi movido para o tema “{name}” (Configurações > Aparência > editor de tema).",
    "themeCss.migratedPartly":
        "Seu CSS personalizado foi movido para o tema “{name}” (Configurações > Aparência > editor de tema). Regras que carregam recursos externos foram removidas.",
    "themeCss.migrateDropped":
        "Seu CSS personalizado antigo não pôde ser movido para um tema, porque só carrega recursos externos ou não pôde ser lido. Ele continua guardado neste dispositivo.",
    "themeCss.migrateTooLarge":
        "Seu CSS personalizado antigo é grande demais para ser movido para um tema, então ficou neste dispositivo.",
    "themeCss.migratedName": "Meu tema",
    "themeColorEditor.themeCssRecovery":
        "Se uma regra tornar o Zam inutilizável, abra-o com ?nocustomcss adicionado ao endereço para desativar o CSS do tema e voltar.",
    "themeColorEditor.themeFontHint":
        "Vai junto com o código do tema. É salva no seu próprio servidor ao salvar o tema.",
    "themeColorEditor.chooseFont": "Escolher fonte",
    "themeColorEditor.saveFont": "Salvar fonte",
    "themeColorEditor.removeFont": "Remover fonte",
    "themeColorEditor.fontReadyToSave":
        "{name} está pronta. Ela é enviada ao salvar.",
    "themeColorEditor.fontInUse": "Fonte atual: {name}",
    "themeColorEditor.fontTooLarge":
        "Os arquivos de fonte devem ter no máximo 2 MB.",
    "themeColorEditor.fontUnavailable":
        "Não foi possível carregar esta fonte neste dispositivo: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "O navegador nunca terminou de carregar esta fonte. O Modo Bloqueio no iPhone e no iPad bloqueia fontes personalizadas.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Esta fonte nunca terminou de carregar. O Modo de Isolamento no iPhone e iPad bloqueia fontes personalizadas.",
    "themeColorEditor.fontNotAFont": "Esse arquivo não é uma fonte utilizável.",
    "themeColorEditor.fontUnsupportedType":
        "Escolha uma fonte .woff2, .woff, .ttf ou .otf.",
    "themeColorEditor.fontUploadFailed":
        "Não foi possível enviar a fonte. Tente novamente.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf ou .otf de até 10 MB. Armazenada somente neste dispositivo.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "Um pequeno jabuti xereta viu dez cegonhas felizes.",
    "themeColorEditor.cannotSavePreset": "Não é possível salvar a predefinição",
    "themeColorEditor.notAValidThemeCode": "Código de tema inválido",
    "themeColorEditor.imported": "Importado",
    "themeColorEditor.fromRepo": "De {repo} (v{version})",
    "themeCode.applyTheme": "Aplicar tema",
    "themeCode.applied": "Tema {name} aplicado",
    "themeCode.undo": "Desfazer",
    "themeCode.placeholder": "[Tema do Zam: {name}]",
    "themeCode.placeholderUnnamed": "[Tema do Zam]",
    "themeRepo.apply": "Aplicar",
    "themeRepo.fetchFailed": "Não foi possível baixar o tema (HTTP {status}).",
    "themeRepo.invalidTheme": "Esse arquivo de tema não é válido.",
    "themeRepo.notInstalled": "Esse tema não está mais instalado.",
    "themeRepo.updateHint":
        "Substitui este tema pela v{version} do repositório. As edições locais serão perdidas.",
    "themeRepo.updated": "{name} atualizado para v{version}.",
    "themeColorEditor.cannotImportPreset":
        "Não é possível importar a predefinição",
    "themeColorEditor.copy": "{activePresetName} (cópia)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Tópico",
    "threadPanel.collapseThread": "Recolher tópico",
    "threadPanel.expandThread": "Expandir tópico",
    "threadPanel.closeThread": "Fechar tópico",
    "threadPanel.noRepliesYetStartTheThread":
        "Nenhuma resposta ainda. Inicie o tópico abaixo.",
    "threadPanel.loadOlderReplies": "Carregar respostas mais antigas",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Canal de voz",
    "bridgedChannels.stage": "Canal de palco",
    "bridgedChannels.announcement": "Canal de anúncios",
    "bridgedChannels.forum": "Fórum",
    "bridgedChannels.media": "Canal de mídia",
    "bridgedChannels.privateThread": "Tópico privado",
    "bridgedThreads.joinFailed": "Não foi possível entrar no tópico.",
    "bridgedThreads.joinThread": "Entrar no tópico",
    "bridgedThreads.threadRooms": "Salas de tópicos",
    "bridgedThreads.thread": "Tópico",
    "bridgedThreads.goToParent": "Ir para {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# membro} other {# membros}}",
    "threadsListPanel.threads": "Tópicos",
    "threadsListPanel.closeThreadsPanel": "Fechar painel de tópicos",
    "threadsListPanel.noThreadsInThisRoomYet":
        "Ainda não há tópicos nesta sala.",
    "threadsListPanel.youParticipated": "Você participou",
    "threadsListPanel.unreadMentions": "Menções não lidas",
    "threadsListPanel.unreadReplies": "Respostas não lidas",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Não foi possível carregar os tópicos desta sala.",
    "threadsListPanel.unknownSender": "Desconhecido",
    "threadsListPanel.allThreads": "Todos os tópicos",
    "threadsListPanel.myThreads": "Meus tópicos",
    "threadsListPanel.filterThreads": "Filtrar tópicos",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "Você não iniciou nem respondeu a nenhum tópico aqui.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "O armazenamento do seu dispositivo acabou. O Zam não consegue salvar mensagens nem chaves de criptografia até você liberar espaço.",
    "storageBanner.lowStorage":
        "O armazenamento do seu dispositivo está quase acabando ({free} restantes). Libere espaço logo, ou o Zam não conseguirá salvar mensagens nem chaves de criptografia.",
    "storageBanner.checkAgain": "Verificar novamente",
    "storageBanner.dismissLowStorageWarning":
        "Dispensar aviso de armazenamento",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Adicione o Zam à tela de início (Compartilhar, depois Adicionar à Tela de Início). O Safari apaga após uma semana os dados de sites não instalados, incluindo seu login e suas chaves de criptografia.",
    "installBanner.dismiss": "Dispensar aviso de instalação",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Seu servidor atingiu o limite de usuários ativos mensais, então sua conta não pode enviar mensagens nem sincronizar agora.",
    "usageLimits.bannerDisabled":
        "Seu servidor foi desativado pelo administrador, então sua conta não pode enviar mensagens nem sincronizar agora.",
    "usageLimits.bannerResource":
        "Sua conta atingiu um limite de uso no seu servidor, então algumas ações estão bloqueadas agora.",
    "usageLimits.bannerMediaQuota":
        "Você esgotou sua cota de envio de mídia no seu servidor. Os envios voltarão a funcionar quando ela for renovada.",
    "usageLimits.canUpgrade": "Fazer upgrade do seu plano aumenta este limite.",
    "usageLimits.learnMore": "Saiba mais",
    "usageLimits.contactAdmin": "Contatar o administrador do servidor",
    "usageLimits.dismiss": "Fechar aviso de limite de uso",
    "usageLimits.toastResource":
        "Seu servidor está bloqueando esta conta porque um limite de uso foi atingido.",
    "usageLimits.toastMediaQuota":
        "Falha no envio: você atingiu seu limite de envio de mídia.",
    "usageLimits.toastRateLimited":
        "O servidor está limitando transferências de mídia. Tente novamente em instantes.",
    "usageLimits.toastRateLimitedFor":
        "O servidor está limitando transferências de mídia. Tente novamente em {seconds} s.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification":
        "Dispensar notificação de atualização",
    "updateBanner.installFailed": "Falha na instalação",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Remover {userId}",
    "userPicker.searching": "Pesquisando…",
    "userPicker.noMatchingUsers": "Nenhum usuário correspondente",
    "userPicker.available":
        "{optionCount, plural, one {# resultado disponível} other {# resultados disponíveis}}",
    "userPicker.invite": "Convidar {candidateShown}",
    "userPicker.alreadyAdded": "Já adicionado",
    "userPicker.alreadyInThisRoom": "Já está nesta sala",
    "userPicker.sendAnInviteToThisExact":
        "Enviar um convite para este ID de usuário exato",
    "userPicker.noMatchesTypeAFullUser":
        "Nenhuma correspondência. Digite um ID de usuário completo como",
    "userPicker.userServer": "@usuario:servidor",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "para convidar alguém que o diretório não lista.",
    "userPicker.searchForPeople": "Pesquisar pessoas…",
    "userPicker.userSearchFailedYouCanStill":
        "A pesquisa de usuários falhou - você ainda pode digitar um ID de usuário completo.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Copiar ID de usuário",
    "userProfileCard.copied": "Copiado",
    "userProfileCard.localTime": "{localTime} no horário local ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "Não é membro desta sala",
    "userProfileCard.powerLevel": "Nível de poder: {level}",
    "userProfileCard.powerLevelCreator": "Nível de poder: Criador",
    "userProfileCard.mutualRooms": "Salas em comum: {total}",
    "userProfileCard.more": "+{moreCount} mais",
    "userProfileCard.mentionGroups": "Grupos de menção",
    "userProfileCard.sessions": "Sessões",
    "userProfileCard.sessionsCount": "Sessões: {total}",
    "userProfileCard.refreshSessions":
        "Pedir ao servidor as sessões atuais dessa pessoa",
    "userProfileCard.noKnownSessions":
        "Esta sessão não conhece nenhuma das sessões dessa pessoa, então ela não consegue ler suas mensagens criptografadas.",
    "userProfileCard.couldNotLoadSessions":
        "Não foi possível carregar as sessões dessa pessoa",
    "userProfileCard.keysChanged": "Chaves alteradas",
    "userProfileCard.keysChangedHint":
        "Uma sessão marcada como Chaves alteradas tem novas chaves que esta sessão não conseguiu adotar. Ela pode precisar sair e entrar novamente.",
    "userProfileCard.opening": "Abrindo…",
    "userProfileCard.message": "Mensagem",
    "userProfileCard.verifyUser": "Verificar usuário",
    "userProfileCard.editProfile": "Editar perfil",
    "userProfileCard.kicking": "Expulsando…",
    "userProfileCard.confirmKick": "Confirmar expulsão?",
    "userProfileCard.kick": "Expulsar",
    "userProfileCard.banning": "Banindo…",
    "userProfileCard.confirmBan": "Confirmar banimento?",
    "userProfileCard.ban": "Banir",
    "userProfileCard.couldNotStartVerification":
        "Não foi possível iniciar a verificação",
    "userProfileCard.couldNotCopyToClipboard":
        "Não foi possível copiar para a área de transferência",
    "userProfileCard.couldNotOpenDm":
        "Não foi possível abrir a mensagem direta",
    "userProfileCard.couldNotKick": "Não foi possível expulsar",
    "userProfileCard.couldNotBan": "Não foi possível banir",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted":
        "Esta sessão agora é confiável.",
    "verificationModal.theirIdentityIsNowVerified":
        "A identidade dessa pessoa agora está verificada.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "Nenhuma confiança foi estabelecida. Você pode começar de novo a qualquer momento.",
    "verificationModal.didYourOtherSessionJustScan":
        "Sua outra sessão acabou de escanear este código?",
    "verificationModal.didJustScanThisCode":
        "{otherUserId} acabou de escanear este código?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Só confirme se você mesmo o escaneou, agora há pouco.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Só confirme se você viu a pessoa escaneá-lo, agora há pouco.",
    "verificationModal.no": "Não",
    "verificationModal.yesIScannedIt": "Sim, eu escaneei",
    "verificationModal.deviceWithThisUser": "dispositivo com este usuário",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Confirme que os mesmos emojis aparecem, na mesma ordem, no seu outro {value}.",
    "verificationModal.theyDonTMatch": "Não correspondem",
    "verificationModal.confirming": "Confirmando…",
    "verificationModal.theyMatch": "Correspondem",
    "verificationModal.verificationCodeForYourOtherSession":
        "Código de verificação para a sua outra sessão",
    "verificationModal.verificationCodeFor":
        "Código de verificação para {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Escaneie isto com a sua outra sessão.",
    "verificationModal.askThemToScanThisCode":
        "Peça para a pessoa escanear este código.",
    "verificationModal.noCodeToShowRightNow":
        "Nenhum código para mostrar no momento.",
    "verificationModal.couldNotLoadTheScanner":
        "Não foi possível carregar o leitor.",
    "verificationModal.scanAgain": "Escanear novamente",
    "verificationModal.compareAShortListOfEmoji":
        "Compare uma pequena lista de emojis para verificar, ou use um código QR.",
    "verificationModal.compareEmoji": "Comparar emojis",
    "verificationModal.showACodeForTheOther":
        "Mostrar um código para o outro lado escanear",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Escanear o código deles com a câmera",
    "verificationModal.chooseADifferentMethod": "Escolher outro método",
    "verificationModal.waitingForTheOtherSideTo":
        "Aguardando o outro lado confirmar…",
    "verificationModal.verifyYourOtherSession": "Verificar sua outra sessão",
    "verificationModal.verify": "Verificar {value}",
    "verificationModal.couldNotConfirmTheMatch":
        "Não foi possível confirmar a correspondência",
    "verificationModal.couldNotReportTheMismatch":
        "Não foi possível informar a divergência",
    "verificationModal.session": "sessão",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "{count} assistindo",
    "videoTile.watchers": "Assistindo",
    "videoTile.noWatchers": "Ninguém está assistindo",
    "videoTile.maybeWatching": "{name} (pode estar assistindo)",
    "videoTile.muteShareAudio": "Silenciar áudio do compartilhamento de tela",
    "videoTile.unmuteShareAudio": "Reativar áudio do compartilhamento de tela",
    "videoTile.shareVocalCut":
        "Manter as vozes nítidas sobre o áudio da partilha",
    "videoTile.fullscreen": "Tela cheia",
    "videoTile.exitFullscreen": "Sair da tela cheia",
    "videoTile.pictureInPicture": "Picture-in-picture (janela flutuante)",
    "videoTile.exitPictureInPicture": "Sair do picture in picture",
    "videoTile.watchStream": "Assistir transmissão",
    "videoTile.stopWatching": "Parar de assistir",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Dispositivo",
    "voiceAudioSettings.inputDevice": "Dispositivo de entrada",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "O microfone salvo não foi encontrado - usando o padrão até ele voltar.",
    "voiceAudioSettings.microphoneLevel": "Nível do microfone",
    "voiceAudioSettings.stopTest": "Parar teste",
    "voiceAudioSettings.testMic": "Testar microfone",
    "voiceAudioSettings.outputDevice": "Dispositivo de saída",
    "voiceAudioSettings.chooseOutputDevice": "Escolher dispositivo de saída…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "A saída de áudio é roteada pelo sistema operacional nesta plataforma.",
    "voiceAudioSettings.testSpeaker": "Testar alto-falante",
    "voiceAudioSettings.callVolume": "Volume da chamada",
    "voiceAudioSettings.incomingCallAudio": "Áudio recebido da chamada",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Áudio recebido da chamada - se isto se mexe mas você não ouve nada, verifique o dispositivo de saída selecionado e o volume do sistema.",
    "voiceAudioSettings.voiceProcessing": "Processamento de voz",
    "voiceAudioSettings.noiseSuppression": "Supressão de ruído",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "O padrão. Mantém sua voz em nível constante.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer não roda aqui. Usa o RNNoise.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Um terço da CPU, limpa um pouco menos",
    "voiceAudioSettings.noiseSuppressionGpu": "Aceleração por GPU",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Alivia a CPU, adiciona uns 11 ms de atraso",
    "voiceAudioSettings.noiseSuppressionNpu":
        "Aceleração por NPU (experimental)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Alivia a CPU e a GPU usando o chip de IA do computador",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "Nenhuma NPU compatível encontrada. Requer um chip de IA e Windows 11 24H2 ou macOS 14.4 ou posterior.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint":
        "Leve e estável, roda no seu dispositivo",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise não roda aqui. Usa a supressão básica.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint": "De um plugin, roda no seu dispositivo",
    "voiceAudioSettings.nsPluginUnavailable":
        "O plugin está desligado. Usa o FastEnhancer.",
    "voiceAudioSettings.nsPluginCantRun":
        "Não funciona neste dispositivo. Usa o FastEnhancer.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Plugins não funcionam aqui. Usa a supressão básica.",
    "voiceAudioSettings.nsPluginMissing": "Filtro de plugin (não ativado)",
    "voiceAudioSettings.nsBrowser": "Navegador",
    "voiceAudioSettings.nsBrowser.app": "Integrada",
    "voiceAudioSettings.nsOff": "Desativado",
    "voiceAudioSettings.nsDeepFilterHint":
        "IA no seu dispositivo. Baixa 11 MB na primeira vez.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 não roda aqui. Usa a supressão básica.",
    "voiceAudioSettings.nsBrowserHint":
        "Remove só o zumbido constante de fundo",
    "voiceAudioSettings.nsOffHint":
        "Seu microfone é enviado sem remoção de ruído.",
    "voiceAudioSettings.echoCancellation": "Cancelamento de eco",
    "voiceAudioSettings.autoGainControl": "Controle automático de ganho",
    "voiceAudioSettings.agcNormalize": "Normalizar",
    "voiceAudioSettings.agcNormalizeHint":
        "Nivela seu volume depois de remover o ruído",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Navegador",
    "voiceAudioSettings.agcBrowser.app": "Integrado",
    "voiceAudioSettings.agcOff": "Desativado",
    "voiceAudioSettings.agcZamHint":
        "AGC2 do WebRTC, depois de remover o ruído",
    "voiceAudioSettings.agcBrowserHint":
        "Pode mudar o volume do microfone do sistema",
    "voiceAudioSettings.agcOffHint": "Enviado no nível que o sistema fornece",
    "voiceAudioSettings.normalizeVoices": "Uniformizar o volume das vozes",
    "voiceAudioSettings.normalizeVoicesHint":
        "Aumenta quem fala baixo e abaixa quem fala alto",
    "voiceAudioSettings.normalizeSoundboard":
        "Uniformizar o volume da mesa de sons",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Toca todos os sons em volume parecido",
    "voiceAudioSettings.shareVocalCut":
        "Manter as vozes nítidas sobre o áudio partilhado",
    "voiceAudioSettings.shareVocalCutHint":
        "Reduz as frequências de voz do áudio compartilhado",
    "voiceAudioSettings.shareVocalCutOnlyTalking": "Só enquanto alguém fala",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Quando ninguém fala, o som partilhado toca por inteiro.",
    "voiceAudioSettings.pushToTalk": "Pressionar para falar",
    "voiceAudioSettings.pushToTalkHint":
        "O microfone só transmite enquanto você segura a tecla",
    "voiceAudioSettings.pushToTalkNoKey":
        "Pressionar para falar precisa de uma tecla para funcionar.",
    "voiceAudioSettings.pushToTalkSetKey":
        "Definir uma tecla de pressionar para falar",
    "voiceAudioSettings.camera": "Câmera",
    "voiceAudioSettings.cameraDisabled": "Desativada",
    "voiceAudioSettings.mirrorMyCamera": "Espelhar minha câmera",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Só a sua prévia. Os outros veem você normalmente.",
    "voiceAudioSettings.cannotWatch": "Vídeo que não consigo assistir",
    "voiceAudioSettings.cannotWatchHint":
        "Escolha os codecs que não mostram nada (ou mostram uma imagem preta) neste dispositivo. Os outros na chamada passam então a enviar H.264 para você. O Zam também preenche isto quando uma transmissão chega e nunca é decodificada.",
    "voiceAudioSettings.videoCodec": "Codec de vídeo",
    "voiceAudioSettings.videoCodecHint":
        "Automático escolhe o melhor que todos reproduzem",
    "voiceAudioSettings.videoCodecAuto": "Automático",
    "voiceAudioSettings.adaptiveStream": "Qualidade de vídeo adaptativa",
    "voiceAudioSettings.adaptiveStreamHint":
        "Economiza dados. Vale a partir da próxima chamada.",
    "voiceAudioSettings.shareSmoothing":
        "Suavizar compartilhamentos de tela recebidos",
    "voiceAudioSettings.shareSmoothingHint":
        "Menos travamentos, mas atrasa a imagem esse tanto",
    "voiceAudioSettings.shareSmoothingOff": "Desativado",
    "voiceAudioSettings.stopPreview": "Parar prévia",
    "voiceAudioSettings.preview": "Prévia",
    "voiceAudioSettings.callSounds": "Sons de chamada",
    "voiceAudioSettings.playCallSounds": "Tocar sons de chamada",
    "voiceAudioSettings.customJoinSounds":
        "Tocar os sons de entrada dos outros",
    "voiceAudioSettings.customJoinSoundsHint":
        "O som que cada pessoa escolheu ao entrar",
    "voiceAudioSettings.yourJoinSound": "Seu som de entrada",
    "voiceAudioSettings.yourJoinSoundHint":
        "O que os outros ouvem quando você entra em uma chamada.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Adicione sons à sua soundboard para escolher um.",
    "voiceAudioSettings.soundVolume": "Volume dos sons",
    "voiceAudioSettings.ringing": "Toque",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Tocar para chamadas recebidas em mensagens diretas",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Chamadas em salas nunca tocam",
    "voiceAudioSettings.ringtoneVolume": "Volume do toque",
    "voiceAudioSettings.ringtone": "Toque",
    "voiceAudioSettings.ringtoneDefault": "Padrão",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Toque do plugin (plugin não carregado)",
    "voiceAudioSettings.fullScreenCalls":
        "Mostrar chamadas na tela de bloqueio",
    "voiceAudioSettings.fullScreenCallsHint":
        "Acende a tela. O Android pede isso à parte.",
    "voiceAudioSettings.fullScreenCallsAllow": "Permitir",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Microfone indisponível - verifique as permissões do navegador",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "O Zam não pode usar o microfone.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Câmera indisponível - verifique as permissões do navegador",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "O Zam não pode usar a câmera.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Ativar áudio",
    "voiceCallPanel.openCallView": "Abrir visualização da chamada",
    "voiceCallPanel.connectionStats": "Estatísticas da conexão",
    "voiceCallPanel.openCall": "Abrir chamada",
    "voiceCallPanel.openCallWithVideo":
        "Abrir chamada ({n, plural, one {# vídeo} other {# vídeos}})",
    "voiceCallPanel.sharingYourScreen": "Compartilhando sua tela",
    "voiceCallPanel.shareQuality": "Qualidade do compartilhamento de tela",
    "callStats.title": "Conexão da chamada",
    "callStats.copyJson": "Copiar como JSON",
    "callStats.copied": "Estatísticas da chamada copiadas",
    "callStats.copyFailed": "Não foi possível copiar",
    "callStats.loading": "Medindo...",
    "callStats.notInCall": "Não está em uma chamada",
    "callStats.tcpWarning":
        "A mídia está passando por TCP. Um pacote perdido segura tudo o que vem depois dele até ser reenviado, o que aparece como áudio atrasando ou saindo de sincronia. Um firewall ou uma rede que bloqueia UDP costuma causar isso.",
    "callStats.serverSwitchedTcp":
        "O servidor de chamadas mudou você para TCP: ele não oferece mais UDP a este dispositivo. Ele faz isso quando uma conexão UDP falha ou cai enquanto a sinalização continua funcionando, e se lembra disso durante esta chamada, então entrar de novo por este dispositivo continua em TCP por um tempo. Sua rede pode muito bem suportar UDP; isto não é o mesmo que um firewall bloqueando.",
    "callStats.serverCandidates": "Candidatos do servidor",
    "callStats.serverCandidatesNoUdp": "Somente TCP (alterado pelo servidor)",
    "callStats.publishing": "publicando",
    "callStats.listening": "escutando",
    "callStats.signalRtt": "Ping de sinalização",
    "callStats.yourQuality": "Sua conexão",
    "callStats.sending": "Enviando",
    "callStats.receiving": "Recebendo",
    "callStats.participant": "Participante",
    "callStats.theirQuality": "Conexão do participante",
    "callStats.loss": "Perda",
    "callStats.jitter": "Jitter",
    "callStats.buffer": "Buffer",
    "callStats.legend":
        "A conexão do participante é a nota que o servidor dá ao link dessa pessoa, então uma nota ruim ali aponta para a rede dela, não para a sua. Perda e jitter se referem ao áudio dela ao chegar até você, no último segundo.",
    "callStats.noTransport": "Não conectado",
    "callStats.video": "Vídeo",
    "callStats.videoChecking": "Verificando…",
    "callStats.videoSending": "Enviando",
    "callStats.videoNotSending": "Ainda não está sendo enviado",
    "callStats.videoCaptureEnded": "Captura interrompida: inicie-a novamente",
    "callStats.videoCaptureStalled":
        "Sem novos quadros: a janela compartilhada pode estar minimizada ou coberta, ou a câmera está ocupada",
    "callStats.videoPlaying": "Reproduzindo",
    "callStats.videoNotSubscribed": "Ainda não recebido",
    "callStats.videoHiddenByYou": "Oculto por você",
    "callStats.videoTurnedOff": "Desativado pelo participante",
    "callStats.videoPausedByServer":
        "Pausado pelo servidor de chamadas: sua conexão não suporta isso agora",
    "callStats.videoNoPackets":
        "Nada está chegando: verifique o lado de quem envia, ou a sua conexão",
    "callStats.videoCantDecrypt":
        "Chegando, mas não pode ser descriptografado: um de vocês pode estar em um Zam mais antigo, ou a chave não chegou",
    "callStats.videoCantDecode":
        "Chegando, mas este dispositivo não consegue decodificar: tente outro codec de vídeo no menu de qualidade do compartilhamento de tela",
    "callStats.videoNotShown":
        "Recebido, mas não está na tela: abra a visualização da chamada para assistir",
    "callStats.videoNotPainting":
        "Decodificado, mas não está sendo desenhado: tente fechar e reabrir a visualização da chamada",
    "callStats.capture": "Captura",
    "callStats.framesArrivedDecoded": "Quadros recebidos / decodificados",
    "callStats.framesEncoded": "Quadros codificados",
    "callStats.onScreen": "Na tela",
    "callStats.onScreenNo": "Não",
    "callStats.onScreenNoPicture": "Ainda sem imagem",
    "callStats.decryptErrors": "Erros de descriptografia",
    "callStats.trackState": "Faixa",
    "callStats.trackNoFrames": "Sem quadros no momento",
    "callStats.proxyRoute": "Proxy",
    "callStats.routeSignalling": "Conexão com o servidor de chamadas",
    "callStats.routeSending": "Mídia que você envia",
    "callStats.routeReceiving": "Mídia que você recebe",
    "callStats.routeDirect": "Direta",
    "callStats.routeProxy": "Por {proxy}",
    "callStats.path": "Caminho",
    "callStats.iceRtt": "Ping ICE",
    "callStats.mediaRtt": "Ping de mídia",
    "callStats.upload": "Envio",
    "callStats.download": "Download",
    "callStats.availableUpload": "Envio disponível",
    "callStats.outgoingLoss": "Perda no envio",
    "callStats.remoteAddress": "Endereço do servidor",
    "callStats.candidates": "Candidatos",
    "callStats.pathUdp": "UDP (direto)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "Relay TURN (UDP)",
    "callStats.pathRelayTcp": "Relay TURN (TCP)",
    "callStats.pathRelayTls": "Relay TURN (TLS)",
    "callStats.pathUnknown": "Desconhecido",
    "callStats.qualityExcellent": "Excelente",
    "callStats.qualityGood": "Boa",
    "callStats.qualityPoor": "Ruim",
    "callStats.qualityLost": "Perdida",
    "callStats.qualityUnknown": "Desconhecida",
    "callStats.streams": "Fluxos de mídia",
    "callStats.you": "Você",
    "callStats.sourceMicrophone": "Microfone",
    "callStats.sourceCamera": "Câmera",
    "callStats.sourceScreenShare": "Compartilhamento de tela",
    "callStats.sourceScreenShareAudio": "Áudio do compartilhamento de tela",
    "callStats.sourceUnknown": "Outra faixa",
    "callStats.sent": "enviado",
    "callStats.received": "recebido",
    "callStats.layer": "camada {rid}",
    "callStats.codec": "Codec",
    "callStats.codecOptions": "Opções do codec",
    "callStats.bitrate": "Taxa de bits",
    "callStats.bitrateTarget": "{rate} de no máx. {target}",
    "callStats.packetDuration": "Áudio por pacote",
    "callStats.resolution": "Resolução",
    "callStats.encoder": "Codificador",
    "callStats.decoder": "Decodificador",
    "callStats.hardware": "hardware",
    "callStats.software": "software",
    "callStats.limitedBy": "Limitado por",
    "callStats.limitCpu": "CPU",
    "callStats.limitBandwidth": "largura de banda",
    "callStats.limitNone": "nada",
    "callStats.shareHeldByViewers":
        "Um espectador não está acompanhando: sua tela está limitada a {rate} Mbps",
    "callStats.limitOther": "outro",
    "callStats.frameTime": "Tempo por quadro",
    "callStats.resent": "Reenviados",
    "callStats.droppedFrames": "Quadros descartados",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Seu vídeo é codificado por software, o que consome CPU e pode descartar quadros sob carga. Configurações > Depuração mostra se a codificação de vídeo por hardware está disponível (video_encode em Status dos recursos).",
    "callStats.cpuLimitHint":
        "O codificador de vídeo está reduzindo a qualidade porque a CPU não dá conta.",
    "callStats.micTitle": "Seu microfone",
    "callStats.micFilter": "Supressão de ruído",
    "callStats.micSpeed": "Velocidade de processamento",
    "callStats.micSteppedDown":
        "Este dispositivo era lento demais para a supressão de ruído escolhida. Uma mais leve está em uso.",
    "callStats.incomingFilterOff":
        "Este dispositivo era lento demais para filtrar as vozes dos outros. Você as ouve sem filtro.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Reativar microfone",
    "voiceCallPanel.undeafen": "Desensurdecer",
    "voiceCallPanel.deafen": "Ensurdecer",
    "voiceCallPanel.disconnect": "Desconectar",
    "voiceCallPanel.moreControls": "Mais controles da chamada",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Posição",
    "voiceMessagePlayer.speed": "Velocidade de reprodução",
    "voiceMessagePlayer.voiceMessage": "Mensagem de voz",
    "midiPlayer.play": "Reproduzir",
    "midiPlayer.pause": "Pausar",
    "midiPlayer.seek": "Posição",
    "midiPlayer.volume": "Volume",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Cancelar gravação",
    "voiceRecorder.stop": "Parar",
    "voiceRecorder.discard": "Descartar",
    "voiceRecorder.discardRecording": "Descartar gravação",
    "voiceRecorder.voiceMessage": "Mensagem de voz",
    "voiceRecorder.sending": "Enviando…",
    "voiceRecorder.send": "Enviar",
    "voiceRecorder.microphoneAccessWasDenied":
        "O acesso ao microfone foi negado.",
    "voiceRecorder.recordingFailed": "Falha na gravação.",
    "voiceRecorder.nothingWasRecorded": "Nada foi gravado.",
    "voiceRecorder.failedToSendVoiceMessage":
        "Falha ao enviar a mensagem de voz",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Novidades",
    "whatsNew.loadingReleaseNotes": "Carregando notas da versão…",
    "whatsNew.releaseNotesUnavailable": "Notas da versão indisponíveis.",
    "whatsNew.viewOnGithub": "Ver no GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Novidades",
    "whatsNewModal.whatSNewSince": "Novidades desde a v{from}",
    "whatsNewModal.whatSNewInV": "Novidades na v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable": "Notas da versão indisponíveis.",
    "whatsNewModal.viewOnGithub": "Ver no GitHub",
    "whatsNewModal.gotIt": "Entendi",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Verifique sua outra sessão",
    "verificationRequestCard.verificationRequest": "Solicitação de verificação",
    "verificationRequestCard.anotherOfYourSessions": "Outra das suas sessões",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Chamada perdida",
    "callEventCard.ongoingCall": "Chamada em andamento",
    "callEventCard.callEnded": "Chamada encerrada",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Enviar um arquivo",
    "composerActionsMenu.camera": "Câmera",
    "composerActionsMenu.recordVideo": "Gravar vídeo",
    "composerActionsMenu.photosAndVideos": "Fotos e vídeos",
    "composerActionsMenu.files": "Arquivos",
    "composerActionsMenu.more": "Mais ações",
    "gallery.allowTitle": "Suas fotos aqui mesmo",
    "gallery.allowBody":
        "Permita o acesso às suas fotos e vídeos para anexá-los sem sair da conversa.",
    "gallery.allow": "Permitir acesso",
    "gallery.openSettings": "Abrir configurações",
    "gallery.limited": "Só as fotos que você escolheu são mostradas.",
    "gallery.change": "Alterar",
    "gallery.empty": "Nenhuma foto ou vídeo",
    "gallery.loadFailed": "Não foi possível carregar suas fotos",
    "gallery.readFailed": "Não foi possível anexar {name}",
    "composerActionsMenu.sendFileDirectly": "Enviar um arquivo diretamente",
    "composerActionsMenu.createPoll": "Criar enquete",
    "composerActionsMenu.recordVoiceMessage": "Gravar mensagem de voz",
    "composerActionsMenu.shareLocation": "Compartilhar localização",
    "composerActionsMenu.createThread": "Criar tópico",
    "composerActionsMenu.insertTimestamp": "Inserir data e hora",
    "timestampPicker.title": "Inserir data e hora",
    "timestampPicker.dateAndTime": "Data e hora",
    "timestampPicker.format": "Formato",
    "timestampPicker.insert": "Inserir",
    "timestampPicker.cancel": "Cancelar",
    "timestampPicker.styleShortTime": "Hora curta",
    "timestampPicker.styleLongTime": "Hora longa",
    "timestampPicker.styleShortDate": "Data curta",
    "timestampPicker.styleLongDate": "Data longa",
    "timestampPicker.styleShortDateTime": "Data e hora curtas",
    "timestampPicker.styleLongDateTime": "Data e hora longas",
    "timestampPicker.styleRelative": "Relativa",
    "composerActionsMenu.inviteToGame": "Convidar para o jogo",
    "gameInvite.title": "Convidar para o jogo",
    "gameInvite.game": "Jogo",
    "gameInvite.note": "Nota (opcional)",
    "gameInvite.notePlaceholder": "Escreva algo…",
    "gameInvite.send": "Enviar convite",
    "gameInvite.noGames":
        "Nenhum jogo do Steam em execução pode ser convidado agora.",
    "gameInvite.failedToSend": "Não foi possível enviar o convite.",
    "gameInvite.cardTitle": "Convite para jogar",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} de {max} no grupo",
    "gameInvite.confirmSteam": "Iniciar {game} com os argumentos: {connect}",
    "gameInvite.confirmLobby": "Entrar no lobby de {game}",
    "gameInvite.joinGame": "Entrar no jogo",
    "gameInvite.joinSent": "Pedido de entrada enviado ao jogo.",
    "gameInvite.openInDesktop":
        "Abra no aplicativo de desktop do Zam para entrar.",
    "gameInvite.joinUnsupported":
        "Não é possível entrar neste jogo neste computador.",
    "gameInvite.joinInvalid": "Este convite não é válido.",
    "gameInvite.joinFailed": "Não foi possível entrar no jogo.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Não foi possível adicionar a reação",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Iniciando a câmera…",
    "qrScanner.cameraAccessWasDenied": "O acesso à câmera foi negado.",
    "qrScanner.noCameraWasFoundOnThis":
        "Nenhuma câmera foi encontrada neste dispositivo.",
    "qrScanner.theCameraIsAlreadyInUse":
        "A câmera já está sendo usada por outro aplicativo.",
    "qrScanner.couldNotOpenTheCameraA":
        "Não foi possível abrir a câmera. É necessária uma conexão segura (https).",
    "qrScanner.codeFoundCheckingIt": "Código encontrado - verificando…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Não foi possível iniciar a verificação com esse código.",
    "qrScanner.thatIsnTAVerificationCode":
        "Isso não é um código de verificação.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "Este dispositivo não tem câmera disponível.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Não foi possível iniciar a prévia da câmera.",
    "qrScanner.pointTheCameraAtTheirCode":
        "Aponte a câmera para o código deles.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "Falha ao salvar a imagem",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "A descoberta automática do servidor falhou - usando o endereço como digitado",
    "client.discoveredHomeserverFailedValidation":
        "O servidor doméstico descoberto falhou na validação",
    "client.thisHomeserverDoesnTSupportSliding":
        "Este servidor doméstico não oferece suporte a sliding sync, então o sync clássico está sendo usado no lugar.",
    "client.notLoggedIn": "Não conectado",
    "client.creatorsNotInvited":
        "A sala foi criada, mas não foi possível convidar estas pessoas: {users}",
    "client.creatorsNeedRoomV12":
        "Criadores adicionais exigem a versão 12 de sala ou mais nova, e este servidor não a oferece.",
    "client.oauthProviderChanged":
        "O provedor de login do servidor mudou. Tente novamente.",
    "client.thisEventTypeCannotBeForwarded":
        "Este tipo de evento não pode ser encaminhado",
    "client.notConnected": "Sem conexão",
    "client.thisServerDoesNotAllowSigning":
        "Este servidor não permite encerrar sessões com uma senha - use a página da conta dele.",
    "client.incorrectPassword": "Senha incorreta",
    "client.thisServerDoesNotAllowConfirming":
        "Este servidor não permite confirmar esta ação com uma senha - use a página da conta dele.",
    "client.directMessages": "Mensagens diretas",
    "client.messagesInDirectMessageRooms":
        "Mensagens em salas de mensagem direta",
    "client.rooms": "Salas",
    "client.messagesInAllOtherRooms": "Mensagens em todas as outras salas",
    "client.fullMatrixIdMentions": "Menções com o ID Matrix completo",
    "client.messagesUsingYourFullUserHomeserver":
        "Mensagens que usam seu ID completo @usuario:servidor",
    "client.displayNameMentions": "Menções ao nome de exibição",
    "client.messagesContainingYourDisplayName":
        "Mensagens que contêm seu nome de exibição",
    "client.usernameMentions": "Menções ao nome de usuário",
    "client.messagesContainingYourUsernameWithoutServer":
        "Mensagens que contêm seu nome de usuário (sem o servidor)",
    "client.roomMentions": "Menções a @room",
    "client.messagesUsingRoomToNotifyEveryone":
        "Mensagens que usam @room para notificar todos",
    "client.invitations": "Convites",
    "client.whenYouAreInvitedToA": "Quando você é convidado para uma sala",
    "client.polls": "Enquetes",
    "client.pollsStartedOrEndedInRooms":
        "Enquetes iniciadas ou encerradas em salas e mensagens diretas",
    "client.thisRoom": "esta sala",
    "client.keywordCannotStartWith": "A palavra-chave não pode começar com '.'",
    "client.room": "Sala",
    "client.enterAShortcode": "Digite um código curto.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Use apenas letras, números, sublinhados e hifens, até 100 caracteres.",
    "client.chooseAtLeastOneUsage": "Escolha pelo menos um uso.",
    "client.imageNotFound": "Imagem não encontrada.",
    "client.noPermissionToEditPack":
        "Você não tem permissão para editar este pacote.",
    "client.invalidPowerLevels": "Níveis de poder inválidos: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "O nível de poder dos criadores da sala não pode ser definido em salas v12",
    "client.restrictedJoinRequiresAtLeastOne":
        "A entrada restrita exige pelo menos um espaço pai",
    "client.orderMustBeAtMost50":
        "A ordem deve ter no máximo 50 caracteres ASCII imprimíveis (espaço até ~)",
    "client.cannotSetSuggestedOnASpace":
        "Não é possível definir como sugerida em uma sala filha de espaço sem via",
    "client.pollHasNoEventId": "A enquete não tem ID de evento",
    "client.unsupportedPoll": "Enquete sem suporte",
    "client.youCanTCloseThisPoll": "Você não pode encerrar esta enquete",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Microfone desconectado - trocado para o dispositivo padrão",
    "client.cameraDisconnected": "Câmera desconectada",
    "client.cameraIsDisabledInSettings":
        "Sua câmera está desativada nas configurações de Voz e vídeo",
    "client.unknownRoom": "Sala desconhecida",
    "client.theServerRejectedItYouMay":
        "o servidor rejeitou - você pode não ter permissão para entrar em chamadas nesta sala",
    "client.callMembershipFailed": "Falha na participação na chamada: {detail}",
    "client.voiceServerRejectedTheJoin":
        "O servidor de voz rejeitou a entrada ({status})",
    "client.voiceCallDisconnected": "Chamada de voz desconectada",
    "client.couldNotReachCallServer":
        "Não foi possível conectar a {server}, então talvez você não ouça algumas pessoas nesta chamada.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Seu microfone parece estar mudo - verifique seu dispositivo de entrada",
    "client.micLostAfterBackground":
        "Outro aplicativo assumiu seu microfone. Toque em silenciar duas vezes para recuperá-lo.",
    "client.audioDeviceError": "Erro no dispositivo de áudio: {message}",
    "client.couldnTSwitchToThatKept":
        "Não foi possível trocar de {what} - o anterior foi mantido",
    "client.couldnTSwitchToThatUsing":
        "Não foi possível trocar de {what} - usando o dispositivo padrão",
    "client.couldnTSwitchToThatPick":
        "Não foi possível trocar de {what} - escolha outro dispositivo",
    "client.encryptedCallsUnsupported":
        "Esta chamada é criptografada de ponta a ponta, e este navegador não consegue criptografar a mídia da chamada. Tente um Chrome, Firefox ou Safari recente, ou o aplicativo para desktop.",
    "client.encryptedCallsUnsupported.app":
        "Esta chamada é criptografada de ponta a ponta, e o Zam não consegue criptografar a mídia da chamada neste dispositivo. Atualize o Zam e o sistema, ou entre por outro dispositivo.",
    "client.codecCouldNotBeDecoded":
        "Este dispositivo não consegue decodificar vídeo {codec}. Pedindo H.264 no lugar.",
    "client.couldNotSwitchVideoCodec":
        "Não foi possível trocar o codec de vídeo",
    "client.androidShareNeedsWebView":
        "Compartilhar a tela nesta sala exige um Android System WebView mais recente.",
    "client.screenShareStopped": "O compartilhamento de tela foi interrompido.",
    "client.couldNotStartScreenShare":
        "Não foi possível iniciar o compartilhamento de tela",
    "client.couldNotShareScreenAudio":
        "O compartilhamento de tela começou sem o áudio",
    "client.couldnTChangeScreenShareQuality":
        "Não foi possível alterar a qualidade do compartilhamento de tela",
    "client.couldNotStartTheCameraCheck":
        "Não foi possível iniciar a câmera - verifique as permissões",
    "client.couldnTApplyAudioProcessingChange":
        "Não foi possível aplicar a alteração do processamento de áudio ({error})",
    "client.deviceNounMicrophone": "microfone",
    "client.deviceNounCamera": "câmera",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck":
        "Não foi possível iniciar a verificação por emojis",
    "crypto.couldNotCancelTheVerification":
        "Não foi possível cancelar a verificação",
    "crypto.noCodeAvailableTheOtherSide":
        "Nenhum código disponível - o outro lado não pode escanear um.",
    "crypto.couldNotGenerateAQrCode": "Não foi possível gerar um código QR",
    "crypto.thatCodeDoesnTMatchThis":
        "Esse código não corresponde a esta verificação",
    "crypto.couldNotConfirmTheQrMatch":
        "Não foi possível confirmar a correspondência do QR",
    "crypto.couldNotCancelTheQrMatch":
        "Não foi possível cancelar a correspondência do QR",
    "crypto.encryptionIsNotReadyOnThis":
        "A criptografia não está pronta nesta sessão",
    "crypto.roomIsNotEncrypted": "Esta sala não é criptografada.",
    "crypto.roomKeyDiscarded":
        "Sua próxima mensagem aqui usará uma nova chave de sala, compartilhada novamente com todas as sessões da sala.",
    "crypto.encryptionKeysUnchecked":
        "Não foi possível verificar com o servidor as chaves de criptografia desta sessão. Verifique sua conexão e recarregue.",
    "crypto.encryptionKeysUnchecked.app":
        "Não foi possível verificar as chaves de criptografia desta sessão com o servidor. Verifique sua conexão e reinicie o Zam.",
    "crypto.encryptionDataLost":
        "Os dados de criptografia desta sessão foram perdidos (dados do navegador apagados ou reinstalação), então ela foi desconectada para evitar que outras pessoas criptografem para chaves que ela não tem mais. Entre novamente.",
    "crypto.encryptionDataLost.app":
        "Os dados de criptografia desta sessão foram perdidos (dados do aplicativo apagados ou reinstalação), então ela foi desconectada para evitar que outras pessoas criptografem para chaves que ela não tem mais. Entre novamente.",
    "crypto.restoredFromVault":
        "Os dados de criptografia foram perdidos do armazenamento e restaurados a partir do backup deste dispositivo.",
    "crypto.accountApprovalCancelled":
        "A aprovação na página da sua conta foi cancelada.",
    "crypto.accountPasswordRequired":
        "Este servidor precisa da senha da sua conta para confirmar isto.",
    "crypto.thisServerCanTConfirmEncryption":
        "Este servidor não consegue confirmar a configuração da criptografia com uma senha - use a página da conta dele.",
    "crypto.incorrectPassword": "Senha incorreta",
    "crypto.failedToGenerateARecoveryKey":
        "Falha ao gerar uma chave de recuperação",
    "crypto.yourOldRecoveryWasResetBut":
        "Sua recuperação antiga foi redefinida, mas a configuração da nova falhou.",
    "crypto.thatKeyDoesnTMatchThis":
        "Essa chave não corresponde ao backup desta conta no servidor.",
    "crypto.thatDoesnTLookLikeA":
        "Isso não parece uma chave de recuperação válida. Verifique se há erros de digitação e tente novamente.",
    "crypto.thisAccountHasNoRecoverySet":
        "Esta conta ainda não tem recuperação configurada. Configure a recuperação primeiro em uma sessão que tenha suas chaves.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Essa chave de recuperação não corresponde a esta conta. Verifique se há erros de digitação e tente novamente.",
    "crypto.thisAccountSRecoveryWasnT":
        "A recuperação desta conta não foi configurada com uma frase secreta. Use sua chave de recuperação.",
    "crypto.couldnTUseYourPassphraseOn":
        "Não foi possível usar sua frase secreta neste dispositivo. Tente sua chave de recuperação.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Essa frase secreta não corresponde a esta conta. Verifique se há erros de digitação e tente novamente.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Não conectado",
    "media.failedToFetchAttachment": "Falha ao buscar o anexo: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "O anexo criptografado tem uma URL inválida",
    "media.failedToFetchEncryptedAttachment":
        "Falha ao buscar o anexo criptografado: {status}",
    "media.uploadInterrupted":
        "O envio foi interrompido. Verifique sua conexão e tente novamente.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "A mídia foi enviada por outra conta",
    "pluginHost.notLoggedIn": "Não conectado",
    "pluginHost.notConnected": "Sem conexão",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Não conectado",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions": "Ações de toque duplo e deslize",
    "doubleTapReply.doubleTapAMessageToReply":
        "Toque duas vezes em uma mensagem para responder, reagir ou editar, ou deslize-a para a esquerda para responder / editar.",
    "doubleTapReply.doubleTapYourMessages":
        "Tocar duas vezes nas suas mensagens",
    "doubleTapReply.nothing": "Nada",
    "doubleTapReply.reaction": "Reação",
    "doubleTapReply.reply": "Responder",
    "doubleTapReply.edit": "Editar",
    "doubleTapReply.doubleTapOtherMessages":
        "Tocar duas vezes nas outras mensagens",
    "doubleTapReply.reactionEmoji": "Emoji de reação",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Enviado quando uma ação de toque duplo está definida como Reação.",
    "doubleTapReply.swipeToReplyEdit": "Deslizar para responder / editar",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Deslize uma mensagem para a esquerda para responder; deslize a sua mais um pouco para editar.",
    "doubleTapReply.swipeDistanceToEdit": "Distância de deslize para editar",
    "doubleTapReply.swipeEditDistanceDesc":
        "Até onde você desliza sua própria mensagem para a esquerda para editá-la, como fração da largura da tela. Deslizes mais curtos respondem.",
    "doubleTapReply.failedToReact": "Falha ao reagir",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Enviar uma mensagem de ação",
    "slashFun.appendToYourMessage": "Acrescentar ¯\\_(ツ)_/¯ à sua mensagem",
    "slashFun.appendToYourMessage2": "Acrescentar (╯°□°)╯︵ ┻━┻ à sua mensagem",
    "slashFun.appendToYourMessage3":
        "Acrescentar ┬─┬ ノ( ゜-゜ノ) à sua mensagem",
    "slashFun.appendToYourMessage4": "Acrescentar ( ͡° ͜ʖ ͡°) à sua mensagem",
    "slashFun.sendYourMessageAsASpoiler": "Enviar sua mensagem como spoiler",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Enviar sua mensagem sem formatação markdown",
    "slashFun.funSlashCommands": "Comandos de barra divertidos",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Comandos de barra de novidade: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Substituidor de texto",
    "textReplacer.applyYourOwnStringOrRegex":
        "Aplique suas próprias substituições de texto ou regex ao texto das mensagens enviadas.",
    "textReplacer.replacementRules": "Regras de substituição",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Aplicadas em ordem ao texto das suas mensagens enviadas. Quem recebe vê o texto normal.",
    "textReplacer.find": "Localizar",
    "textReplacer.textOrPattern": "texto ou padrão",
    "textReplacer.replaceWith": "Substituir por",
    "textReplacer.regex": "Regex",
    "textReplacer.ignoreCase": "Ignorar maiúsculas/minúsculas",
    "previewRewriter.name": "Reescritor de prévia de links",
    "previewRewriter.description":
        "Busca prévias de links em outro endereço, p. ex. um espelho de um site que seu servidor doméstico não consegue acessar.",
    "previewRewriter.rules": "Regras de reescrita",
    "previewRewriter.rulesDescription":
        "Aplicadas em ordem ao endereço de onde uma prévia é buscada. O link em si não é alterado.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Pílulas de link de mensagem",
    "messageLinkPill.description":
        "Mostra links de mensagens colados como uma pílula compacta com o nome da sala ou da mensagem direta para onde apontam, e destaca a prévia correspondente quando você passa o cursor sobre uma delas.",
    "messageLinkPill.viewMessage": "Ver mensagem",
    "messageLinkPill.viewMessageIn": "Ver mensagem citada em {room}",
    "messageLinkPill.viewQuotedMessage": "Ver mensagem citada",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "Ainda não há dados de sincronização de plugins na sua conta.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Os dados de sincronização na sua conta estão malformados.",
    "pluginBoot.autoUpdateFailed": "Falha na atualização automática: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "ID do plugin divergente: o índice lista “{entryId}”, o manifesto declara “{manifestId}”",
    "pluginPin.cannotInstallPluginWithIdIt":
        "Não é possível instalar o plugin com ID “{manifestId}”: ele é um plugin integrado",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "O plugin “{manifestId}” já está instalado a partir de outro repositório",

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "A referência do repositório deve ser uma string",
    "repo.repoReferenceCannotBeEmpty":
        "A referência do repositório não pode ficar vazia",
    "repo.branchCannotBeEmpty": "A branch não pode ficar vazia",
    "repo.branchCannotContain": "A branch não pode conter '..'",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Referência de repositório inválida: segmentos de caminho extras (não /tree/<branch>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Referência de repositório inválida: deve ser dono/repositório",
    "repo.ownerCannotBeEmpty": "O dono não pode ficar vazio",
    "repo.invalidOwnerMustMatchAZa":
        "Dono inválido: deve corresponder a [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "O repositório não pode ficar vazio",
    "repo.invalidRepoMustMatchAZa":
        "Repositório inválido: deve corresponder a [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps":
        "Repositórios fora do GitHub precisam usar https://",
    "repo.invalidRepoHost": "Endereço de servidor inválido",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Digite um repositório (dono/repositório ou uma URL do GitHub).",
    "repoList.thatIsTheOfficialRepoAlready":
        "Esse é o repositório oficial (já incluído).",
    "repoList.thatRepoIsAlreadyAdded": "Esse repositório já foi adicionado.",
    "repoList.enterACustomRepoUrl":
        "Digite o endereço do repositório, como https://git.example.com/dono/repositorio.",
    "repoList.notAGithubRepo":
        "Esse não é um repositório do GitHub. Escolha Outro para outros servidores.",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "Não foi possível carregar os GIFs. Tente novamente.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "Não foi possível acessar o KLIPY - tente novamente.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "Você não pode compartilhar localização em tempo real nesta sala.",
    "liveLocation.couldnTStartLiveLocation":
        "Não foi possível iniciar a localização em tempo real",
    "liveLocation.expired": "Expirado",
    "liveLocation.lessThanAMinuteLeft": "menos de um minuto restante",
    "liveLocation.minLeft": "{totalMin} min restantes",
    "liveLocation.hLeft": "{h} h restantes",
    "liveLocation.hMinLeft": "{h} h {m} min restantes",
    "liveLocation.justNow": "agora mesmo",
    "liveLocation.sAgo": "há {floor} s",
    "liveLocation.minAgo": "há {floor} min",
    "liveLocation.hAgo": "há {floor} h",
    "liveLocation.n15Minutes": "15 minutos",
    "liveLocation.n1Hour": "1 hora",
    "liveLocation.n8Hours": "8 horas",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Falha ao enviar",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Não foi possível ler esse arquivo.",
    "settings.thatFileIsnTAValid": "Esse arquivo não é uma fonte válida.",
    "settings.fontCouldnTBeSavedOn":
        "Não foi possível salvar a fonte neste dispositivo.",
    "settings.themePresetRemovedRemotely":
        'O predefinido de tema "{name}" foi excluído em outro dispositivo.',
    "settings.cannotSaveAPresetWithBuilt":
        "Não é possível salvar uma predefinição com o nome de uma integrada: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "Você está offline: o compartilhamento foi adicionado ao campo de mensagem",
    "shareInbox.sendingTheShare": "Enviando o compartilhamento…",
    "shareInbox.couldnTSendTheShare":
        "Não foi possível enviar o compartilhamento",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Concluindo outra verificação primeiro. Tente novamente.",
    "verification.waitingForTheOtherSideTo": "Aguardando o outro lado aceitar…",
    "verification.acceptedSettingUpTheCheck":
        "Aceito - preparando a verificação…",
    "verification.verifying": "Verificando…",
    "verification.sessionVerified": "Sessão verificada",
    "verification.userVerified": "Usuário verificado",
    "verification.verificationCancelled": "Verificação cancelada",
    "verification.verified": "Verificado",
    "verification.unverified": "Não verificado",
    "verification.signedByYou": "Assinado por você",
    "verification.notSignedByOwner": "Não assinado pelo dono",
    "verification.verifyWithAnotherDevice": "Verificar com outro dispositivo",
    "verification.useAnotherDevice": "Usar outro dispositivo",
    "verification.couldNotSendVerificationRequest":
        "Não foi possível enviar a solicitação de verificação",
    "verification.sessionNotKnownYet":
        "Esta sessão ainda não conhece aquela. Aguarde alguns segundos e tente novamente, ou inicie a verificação pela nova sessão.",
    "verification.accountHasNoIdentity":
        "As chaves de assinatura cruzada da sua conta não estão no servidor, então suas outras sessões não conseguem verificar esta. Abra Configurações > Segurança e criptografia na sessão onde você configurou a recuperação: se ela oferecer enviar suas chaves, faça isso. Se você nunca configurou a recuperação, configure-a em qualquer sessão.",
    "verification.sessionHasNoKeys":
        "Aquela sessão não publicou suas chaves de criptografia, então não pode ser verificada nem receber mensagens criptografadas. Faça-a sair e entrar novamente.",
    "verification.sessionKeysRejected":
        "As chaves de criptografia daquela sessão foram rejeitadas por esta sessão. Faça-a sair e entrar novamente.",
    "verification.identityChanged": "Identidade alterada",
    "verification.couldnTAcceptThisRequestTry":
        "Não foi possível aceitar esta solicitação. Tente novamente.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Não foi possível carregar o componente de chamada. Verifique sua conexão e recarregue a página para tentar novamente.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Não foi possível carregar o componente de chamada. Verifique sua conexão e reinicie o Zam para tentar novamente.",
    "voiceCall.rejoin": "Entrar novamente",
    "voiceCall.rejoinVoicePrompt":
        "Você estava numa chamada de voz em {room}. Entrar novamente?",
    "voiceCall.rejoinVideoPrompt":
        "Você estava numa videochamada em {room}. Entrar novamente?",
    "voiceCall.couldNotJoinTheVoiceCall":
        "Não foi possível entrar na chamada de voz",
    "voiceCall.joinedWithoutAMicrophone":
        "Seu microfone não está disponível - você ainda pode ouvir e compartilhar sua tela",
    "voiceCall.couldNotMuteYourMicrophone":
        "Não foi possível silenciar seu microfone",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Não foi possível reativar seu microfone - verifique seu dispositivo de entrada",
    "voiceCall.connecting": "Conectando…",
    "voiceCall.startedSharing": "{name} está compartilhando a tela",
    "voiceCall.watch": "Assistir",
    "voiceCall.voiceConnected": "Voz conectada",
    "voiceCall.reconnecting": "Reconectando…",
    "voiceCall.gpuGivenUp":
        "Os gráficos continuaram travando, então a GPU fica desativada até o Zam reiniciar e o vídeo é codificado por software.",
    "voiceCall.gpuRecovered":
        "Os gráficos reiniciaram, então a chamada se reconectou para manter a codificação de vídeo na GPU.",
    "voiceCall.gpuEncodeCrashed":
        "O driver gráfico travou ao codificar seu vídeo, então o Zam passa a codificá-lo por software. Se seu compartilhamento de tela parou, inicie-o novamente.",
    "voiceCall.restartZam": "Reiniciar o Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "Você foi banido desta sala - chamada encerrada",
    "voiceCall.youLeftThisRoomCallEnded":
        "Você saiu desta sala - chamada encerrada",
    "voiceCall.youWereRemovedFromThisRoom":
        "Você foi removido desta sala - chamada encerrada",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Nenhuma versão encontrada ainda.",
    "update.githubApiError": "Erro da API do GitHub ({status}).",
    "update.staleBuild":
        "Esta versão web ({current}) é mais antiga que a última versão ({latest}). O servidor pode ainda estar se atualizando; tente novamente em alguns minutos.",
    "update.couldNotReadTheLatestVersion":
        "Não foi possível ler a versão mais recente.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword": "Digite sua senha atual.",
    "accountSecurity.enterANewPassword": "Digite uma nova senha.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "A nova senha deve ter pelo menos 8 caracteres.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "A nova senha deve ser diferente da sua senha atual.",
    "accountSecurity.passwordsDoNotMatch": "As senhas não coincidem.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Desativado - sempre notificar",
    "activeSession.n15Seconds": "15 segundos",
    "activeSession.n30Seconds": "30 segundos",
    "activeSession.n1Minute": "1 minuto",
    "activeSession.n2Minutes": "2 minutos",
    "activeSession.n5Minutes": "5 minutos",
    "activeSession.n10Minutes": "10 minutos",
    "activeSession.n30Minutes": "30 minutos",
    "activeSession.enterANumberOfMinutes": "Digite um número de minutos.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Escolha pelo menos 1 minuto - use a lista acima para tempos menores.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Escolha {MAX_CUSTOM_GRACE_MINUTES} minutos (2 horas) ou menos.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Microfone",
    "audioDevices.speaker": "Alto-falante",
    "audioDevices.camera": "Câmera",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "Falha ao carregar · Tentar novamente",
    "audioPlayback.clickToPlay": "Clique para reproduzir",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "A sessão mudou antes de a operação terminar",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Use um arquivo de fonte .woff2, .ttf ou .otf.",
    "customFont.thatFontFileIsEmpty": "Esse arquivo de fonte está vazio.",
    "customFont.fontFileIsTooLargeMax":
        "O arquivo de fonte é grande demais (máx. 10 MB).",
    "customFont.customFont": "Fonte personalizada",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Desconhecido",
    "deviceSessions.justNow": "Agora mesmo",
    "deviceSessions.desktopApp": "Aplicativo para desktop",
    "deviceSessions.on": "{client} em {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {há # minuto} other {há # minutos}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {há # hora} other {há # horas}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {há # dia} other {há # dias}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Tela",
    "displaySources.untitledWindow": "Janela sem título",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Não foi possível descriptografar - você pode não ter as chaves desta mensagem.",
    "encryptionState.theSenderChoseNotToShare":
        "O remetente optou por não compartilhar as chaves desta mensagem.",
    "encryptionState.theSenderDidNotShareThe":
        "O remetente não compartilhou as chaves porque este dispositivo não está verificado. Verifique este dispositivo para ler mensagens como esta.",
    "encryptionState.senderDeviceNotCrossSigned":
        "O dispositivo do remetente não tem assinatura cruzada do dono, então esta mensagem está oculta. Peça que a pessoa verifique aquela sessão.",
    "encryptionState.senderDeviceUnknown":
        "Esta mensagem não pode ser ligada a nenhum dispositivo conhecido do remetente, então está oculta.",
    "encryptionState.senderIdentityChanged":
        "A identidade do remetente mudou desde que você o verificou, então esta mensagem está oculta. Verifique-o novamente para lê-la.",
    "encryptionState.historicalNoBackup":
        "Esta mensagem foi enviada antes de este dispositivo entrar na conta, e não há backup de chaves para restaurá-la.",
    "encryptionState.historicalBackupUnconfigured":
        "Esta mensagem foi enviada antes de este dispositivo entrar na conta. Digite sua chave de recuperação para restaurá-la do backup de chaves.",
    "encryptionState.historicalWorkingBackup":
        "Esta mensagem foi enviada antes de este dispositivo entrar na conta e não foi encontrada no seu backup de chaves.",
    "encryptionState.historicalNotJoined":
        "Esta mensagem foi enviada enquanto você não estava na sala.",
    "encryptionState.encryptedMessage": "🔒 Mensagem criptografada",
    "encryptionState.decryptingMessage": "Descriptografando mensagem...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "A criptografia desta mensagem não pôde ser totalmente verificada.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Criptografada por um usuário não verificado.",
    "eventShield.encryptedByADeviceNotVerified":
        "Criptografada por um dispositivo não verificado pelo dono.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Criptografada por um dispositivo desconhecido ou excluído.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "A autenticidade desta mensagem criptografada não pode ser garantida neste dispositivo.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "O remetente foi verificado anteriormente, mas mudou de identidade.",
    "eventShield.keySharedBy":
        "{user} compartilhou com você a chave desta mensagem, então não é possível confirmar quem a enviou.",
    "eventShield.theSenderDoesnTMatchThe":
        "O remetente não corresponde ao dono do dispositivo que enviou esta mensagem.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Um status precisa de um emoji e de um texto.",
    "extendedProfile.inACall": "Em uma chamada",
    "extendedProfile.inACallForMin": "Em uma chamada há {minutes} min",
    "extendedProfile.inACallForH": "Em uma chamada há {hours} h",
    "extendedProfile.other": "Outro",
    "extendedProfile.atMostLinks": "No máximo {MAX_CONNECTIONS} links.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Os links devem ser endereços http, https, mailto ou matrix.",
    "extendedProfile.inACallForHMin":
        "Em uma chamada há {hours} h {minutes} min",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "A localização precisa de uma conexão segura (HTTPS) - abra o aplicativo por https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "A permissão de localização foi negada - verifique as permissões do site.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Sua posição está indisponível (localização desativada ou sem sinal de GPS).",
    "geoErrors.timedOutGettingYourLocation":
        "Tempo esgotado ao obter sua localização.",
    "geoErrors.couldnTGetYourLocation":
        "Não foi possível obter sua localização.",
    "geoErrors.locationIsnTAvailableInThis":
        "A localização não está disponível neste navegador.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "A localização não está disponível neste dispositivo.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Disponível somente para salas dentro de um espaço",
    "joinRules.thisRoomSVersionDoesnT":
        "A versão desta sala não oferece suporte a entrada restrita a um espaço",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Preparando…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Buscando seu histórico criptografado…",
    "keyBackup.restoringYourEncryptedHistory":
        "Restaurando seu histórico criptografado…",
    "keyBackup.restoringOfKeys": "Restaurando {successes} de {total} chaves…",
    "keyBackup.restoringInBackground":
        "Cada chave desbloqueia um lote das suas mensagens antigas. Você pode continuar usando o Zam: qualquer mensagem aberta busca a chave na hora, e o resto termina em segundo plano.",
    "keyBackup.restoreFailed":
        "Não foi possível restaurar todas as chaves do seu backup. As mensagens que você abrir ainda buscarão suas chaves.",
    "keyBackup.noEncryptedHistoryToRestore":
        "Nenhum histórico criptografado para restaurar",
    "keyBackup.restored":
        "{count, plural, one {# chave restaurada} other {# chaves restauradas}}",
    "keyBackup.ofKeysRestored": "{imported} de {total} chaves restauradas",
    "keyBackup.notSetUp": "Não configurado",
    "keyBackup.notTrusted": "Não confiável",
    "keyBackup.notConnected": "Não conectado",
    "keyBackup.on": "Ativado",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "O histórico de mensagens criptografadas não está sendo copiado em backup. Configure a recuperação para protegê-lo.",
    "keyBackup.aBackupExistsOnTheServer":
        "Existe um backup no servidor, mas esta sessão ainda não confia nele.",
    "keyBackup.aBackupExistsButThisSession":
        "Existe um backup, mas esta sessão não está conectada a ele. Digite sua chave de recuperação para restaurar seu histórico.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "O histórico de mensagens está sendo copiado em backup (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "O histórico de mensagens está sendo copiado em backup.",
    "keyBackup.noKeysBackedUpYet": "Nenhuma chave com backup ainda",
    "keyBackup.backedUp":
        "{count, plural, one {# chave com backup} other {# chaves com backup}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# chave ainda a enviar} other {# chaves ainda a enviar}}",
    "keyBackup.everythingOnThisSessionIsBacked": "Tudo nesta sessão tem backup",
    "keyBackup.notSet": "Não definido",
    "keyExportSettings.exportOrImportRoomKeys":
        "Exportar ou importar chaves de sala",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Um arquivo de chaves permite que outro aplicativo Matrix, ou uma nova sessão, leia seu histórico de mensagens criptografadas. Guarde o arquivo e sua frase secreta em um lugar seguro: quem tiver os dois pode ler suas mensagens.",
    "keyExportSettings.export": "Exportar",
    "keyExportSettings.import": "Importar",
    "keyExportSettings.passphrase": "Frase secreta",
    "keyExportSettings.confirmPassphrase": "Confirmar frase secreta",
    "keyExportSettings.passphrasesDontMatch":
        "As frases secretas não coincidem",
    "keyExportSettings.exportKeys": "Exportar chaves",
    "keyExportSettings.exporting": "Exportando…",
    "keyExportSettings.exported":
        "{count, plural, one {# chave exportada} other {# chaves exportadas}}",
    "keyExportSettings.couldNotExportYourKeys":
        "Não foi possível exportar suas chaves",
    "keyExportSettings.keyFile": "Arquivo de chaves",
    "keyExportSettings.importKeys": "Importar chaves",
    "keyExportSettings.wrongPassphrase":
        "Frase secreta incorreta, ou o arquivo foi alterado",
    "keyExportSettings.notAKeyFile":
        "Isso não é um arquivo de chaves, ou ele está danificado",
    "keyExportSettings.newerFormat":
        "Este arquivo de chaves foi criado por um aplicativo mais novo e não pode ser lido aqui",
    "keyExportSettings.couldNotImportTheKeys":
        "Não foi possível importar as chaves",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty": "A palavra-chave não pode ficar vazia",
    "keywordRules.keywordCannotStartWith":
        "A palavra-chave não pode começar com '.'",
    "keywordRules.youAlreadyHaveARuleFor":
        "Você já tem uma regra para esta palavra-chave",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Mensagem de {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# nova mensagem de {sender}} other {# novas mensagens de {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# nova mensagem} other {# novas mensagens}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Não foi possível parar de compartilhar sua localização em tempo real - ela ainda está visível para esta sala. Use Tentar parar de novo.",
    "liveShareStop.stopping": "Parando…",
    "liveShareStop.stillSharingCouldnTStop":
        "Ainda compartilhando - não foi possível parar",
    "liveShareStop.youReAlreadySharingYourLive":
        "Você já está compartilhando sua localização em tempo real nesta sala.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Seu último compartilhamento de localização em tempo real aqui ainda não parou - pare-o pelo banner da sala antes de iniciar um novo.",
    "liveShareStop.stop": "Parar",
    "liveShareStop.retryStop": "Tentar parar de novo",

    // src/lib/utils/location.ts
    "location.location": "Localização",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} de {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Selecionar mensagens",
    "messageActionsMenu.edit": "Editar",
    "messageActionsMenu.unpin": "Desafixar",
    "messageActionsMenu.pin": "Fixar",
    "messageActionsMenu.copyLink": "Copiar link da mensagem",
    "messageActionsMenu.copyLinkAddress": "Copiar endereço do link",
    "messageActionsMenu.openLink": "Abrir link",
    "messageActionsMenu.copyImage": "Copiar imagem",
    "messageActionsMenu.saveImage": "Salvar imagem",
    "messageActionsMenu.couldnTCopyImage": "Não foi possível copiar a imagem",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Não foi possível copiar o endereço do link",
    "messageActionsMenu.viewReactions": "Ver reações",
    "messageActionsMenu.markUnread": "Marcar como não lida",
    "messageActionsMenu.couldNotMarkUnread":
        "Não foi possível marcar como não lida",
    "messageActionsMenu.report": "Denunciar",
    "messageSelection.count": "{count} selecionado(s)",
    "messageSelection.exit": "Cancelar seleção",
    "messageSelection.toolbar": "Seleção de mensagens",
    "messageSelection.copied":
        "{count, plural, one {# mensagem copiada} other {# mensagens copiadas}}",
    "messageSelection.copyFailed":
        "Não foi possível copiar as mensagens selecionadas",
    "messageSelection.confirmDelete":
        "{count, plural, one {Excluir # mensagem? Isso não pode ser desfeito.} other {Excluir # mensagens? Isso não pode ser desfeito.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# delas não pode ser excluída por você e será ignorada.} other {# delas não podem ser excluídas por você e serão ignoradas.}}",
    "messageSelection.deleted":
        "{count, plural, one {# mensagem excluída} other {# mensagens excluídas}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {Não foi possível excluir # mensagem} other {Não foi possível excluir # mensagens}}",
    "messageSelection.skipped":
        "{count, plural, one {# mensagem que você não pode excluir foi ignorada} other {# mensagens que você não pode excluir foram ignoradas}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Padrão do sistema",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "O acesso ao microfone está bloqueado - permita-o no navegador ou nas configurações do sistema para falar",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "O Zam não pode usar o microfone.",
    "micErrorMessage.allowInSettings": "Permitir nas configurações",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "Nenhum microfone encontrado - conecte um ou escolha outro dispositivo de entrada para falar",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Não foi possível abrir seu microfone - outro aplicativo pode estar usando-o",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Digite um nível de poder",
    "mutePowerLevel.mustBeAWholeNumber": "Deve ser um número inteiro",
    "mutePowerLevel.useToMute": "Use {MUTE_POWER_LEVEL} para silenciar",
    "mutePowerLevel.youCanTSetALevel":
        "Você não pode definir um nível acima do seu ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Responder",
    "notifActions.reply2": "Responder…",
    "notifActions.markAsRead": "Marcar como lida",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "enviou uma mensagem",
    "notificationPrivacy.sentAnUpdate": "enviou uma atualização",
    "notificationPrivacy.newMessage": "Nova mensagem",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "As notificações estão bloqueadas, então as chamadas recebidas não vão alertar você quando esta janela estiver oculta. Desbloqueie as notificações nas configurações do sistema.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Este navegador não consegue mostrar alertas de chamada quando a janela está oculta.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Este dispositivo não pode mostrar alertas de chamada quando o Zam está oculto.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Adicione uma pergunta.",
    "pollContent.addAtLeastTwoOptions": "Adicione pelo menos duas opções.",
    "pollContent.atMostOptions": "No máximo {MAX_ANSWERS} opções.",
    "pollContent.invalidNumberOfSelections": "Número de seleções inválido.",
    "pollContent.thePollHasEnded": "A enquete terminou.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Digite um nível de poder",
    "powerLevels.mustBeAWholeNumber": "Deve ser um número inteiro",
    "powerLevels.mustBe0OrHigher": "Deve ser 0 ou maior",
    "powerLevels.youCanTSetALevel":
        "Você não pode definir um nível acima do seu ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "Online",
    "presence.away": "Ausente",
    "presence.offline": "Offline",
    "presence.seenAsOnlineWhileTheApp":
        "Aparece como online enquanto o aplicativo está sincronizando",
    "presence.shownAsIdleToOtherUsers":
        "Aparece como inativo para os outros usuários",
    "presence.doNotDisturb": "Não incomodar",
    "presence.doNotDisturbDescription":
        "Silencia notificações e chamadas em todos os seus dispositivos",
    "presence.invisible": "Invisível",
    "presence.invisibleHidesActivity":
        "Invisível também oculta suas confirmações de leitura e quando você está digitando.",
    "presence.unsupportedByServer":
        "Este servidor não suporta presença, então não há status para definir.",
    "presence.shareViaProfile": "Compartilhar meu status pelo perfil",
    "presence.shareViaProfileDescription":
        "Este servidor está com a presença desativada. O Zam pode publicar seu status em um campo do perfil. Outros usuários do Zam o verão, assim como qualquer pessoa que consiga ler seu perfil.",
    "presence.appearOfflineToOtherUsers":
        "Aparece como offline para os outros usuários",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "Seu servidor doméstico não tem a regra de notificação “{label}”, então ela não pôde ser alterada.",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "Seu servidor doméstico rejeitou a alteração das notificações de “{label}”.",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "As notificações de “{label}” não mudaram no seu servidor doméstico.",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "Não foi possível salvar as notificações de “{label}”. Verifique sua conexão e tente novamente.",

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(sem URL de gateway)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Digite uma frase secreta.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Use pelo menos {MIN_PASSPHRASE_LENGTH} caracteres.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Falha ao enviar a denúncia",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Digite um endereço.",
    "roomAliases.addressesCannotContainSpaces":
        "Os endereços não podem conter espaços.",
    "roomAliases.addressesCannotContain": "Os endereços não podem conter ':'.",
    "roomAliases.addressesCannotContain2": "Os endereços não podem conter '#'.",
    "roomAliases.addressesCannotContainControlCharacters":
        "Os endereços não podem conter caracteres de controle.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "O endereço é longo demais (máx. {MAX_ALIAS_LENGTH} caracteres).",
    "roomAliases.thatAddressAlreadyExists": "Esse endereço já existe.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "o servidor rejeitou a alteração",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "A sala foi criada, mas adicioná-la ao espaço falhou: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "A mensagem direta foi criada, mas salvá-la na sua lista de mensagens diretas falhou: {detailSentence} Ela pode aparecer como uma sala normal até que isso seja tentado de novo.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "A sala foi criada, mas adicioná-la ao espaço ainda não foi confirmado - pode ainda estar sendo salvo. Tente novamente se a sala não aparecer no espaço.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "A mensagem direta foi criada, mas salvá-la na sua lista de mensagens diretas ainda não foi confirmado - pode ainda estar sendo salvo. Tente novamente se ela não aparecer na sua lista de mensagens diretas.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted":
        "Esta sala já é criptografada.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Você precisa do nível de poder {required} para ativar a criptografia.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "Você já tem uma mensagem direta com este usuário, e ela não é criptografada. A criptografia não pode ser adicionada automaticamente - abra-a e ative-a nas configurações de Segurança da sala.",
    "roomEncryption.enableEncryptionWarning":
        "A criptografia não pode ser desativada depois de ativada. Todos precisarão de um cliente que ofereça suporte a criptografia para ler as novas mensagens.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Tópicos",
    "roomHeaderMenu.pinnedMessages": "Mensagens fixadas",
    "roomHeaderMenu.notificationsInbox": "Caixa de notificações",
    "roomHeaderMenu.mediaAndFiles": "Mídia e arquivos",
    "roomHeaderMenu.memberList": "Lista de membros",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Imagem",
    "roomMedia.video": "Vídeo",
    "roomMedia.file": "Arquivo",
    "roomMedia.audio": "Áudio",
    "roomMedia.kb": "{toFixed} KB",
    "roomMedia.mb": "{toFixed} MB",
    "roomMedia.gb": "{toFixed} GB",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "Geral",
    "roomSettingsNav.access": "Acesso",
    "roomSettingsNav.security": "Segurança",
    "roomSettingsNav.permissions": "Permissões",
    "roomSettingsNav.members": "Membros",
    "roomSettingsNav.emotes": "Emotes",
    "roomSettingsNav.rooms": "Salas",
    "roomSettingsNav.mentionGroups": "Grupos de menção",
    "roomSettings.perm.mentionGroups": "Gerenciar grupos de menção",
    "mentionGroups.description":
        "Digitar @nome em uma mensagem marca todos do grupo. Grupos criados em um espaço funcionam em todas as salas desse espaço.",
    "mentionGroups.create": "Novo grupo",
    "mentionGroups.name": "Nome",
    "mentionGroups.namePlaceholder": "ex.: moderadores",
    "mentionGroups.handle": "Mencionar com @{handle}",
    "mentionGroups.members": "Membros",
    "mentionGroups.addMember": "Adicionar",
    "mentionGroups.searchMembers": "Pesquisar membros ou digitar um ID Matrix",
    "mentionGroups.memberCount":
        "{count, plural, one {# membro} other {# membros}}",
    "mentionGroups.empty": "Ainda não há grupos de menção.",
    "mentionGroups.inheritedHeading": "De espaços pais",
    "mentionGroups.inheritedFrom": "De {space}",
    "mentionGroups.overridden": "Substituído pelo grupo desta sala",
    "mentionGroups.save": "Salvar",
    "mentionGroups.delete": "Excluir",
    "mentionGroups.cancel": "Cancelar",
    "mentionGroups.edit": "Editar",
    "mentionGroups.removeMember": "Remover {name}",
    "mentionGroups.deleteConfirm": "Excluir o grupo @{handle}?",
    "mentionGroups.saveFailed": "Não foi possível salvar o grupo de menção",
    "mentionGroups.deleteFailed": "Não foi possível excluir o grupo de menção",
    "mentionGroups.invalidName": "Use letras, números, - ou _",
    "mentionGroups.reservedName": "Esse nome é reservado",
    "mentionGroups.duplicate": "Já existe um grupo com esse nome aqui",
    "mentionGroups.noPermission":
        "Você não tem permissão para editar grupos de menção aqui.",
    "mentionGroups.suggestion":
        "Grupo, {count, plural, one {# membro} other {# membros}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Estado da sala não verificado",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Alguns detalhes desta sala (cargos, participação e permissões) foram obtidos diretamente do servidor e não foram confirmados pela sincronização, então podem estar imprecisos. As ações continuam sendo aplicadas pelo servidor, independentemente do que é mostrado aqui.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "A versão de sala recomendada pelo servidor não está disponível.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Esta sala está na versão mais recente (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "Você não tem permissão para atualizar esta sala.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Salvo em Downloads",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Não foi possível ler o status de criptografia desta conta. Nada aqui é confiável até carregar - não configure nem redefina a recuperação ainda.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "A criptografia ainda não está pronta nesta sessão. Recarregue se isso persistir.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "A criptografia ainda não está pronta nesta sessão. Reinicie o Zam se isso persistir.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "A lista de permitidos está vazia, o que impede todos os servidores de federar.",
    "serverAcl.denyListContainsWhichBansAll":
        "A lista de negados contém *, que bane todos os servidores.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Esta configuração bane o seu próprio servidor ({ownServerName}), o que vai quebrar a federação.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Assinatura cruzada (E2EE)",
    "serverCapabilities.privateReadReceipts":
        "Confirmações de leitura privadas",
    "serverCapabilities.threadedRelations": "Relações de tópicos",
    "serverCapabilities.spaceSummaries": "Resumos de espaços",
    "serverCapabilities.busyPresence": "Presença ocupado",
    "serverCapabilities.dehydratedDevices": "Dispositivos desidratados",
    "serverCapabilities.filterPublicRoomsByType":
        "Filtrar salas públicas por tipo",
    "serverCapabilities.authenticatedMedia": "Mídia autenticada",
    "serverCapabilities.intentionalMentions": "Menções intencionais",
    "serverCapabilities.slidingSyncSimplified": "Sliding sync (simplificado)",
    "serverCapabilities.sharedRoomsWithAUser":
        "Salas compartilhadas com um usuário",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Conta",
    "settingsNav.securitySessions": "Segurança e sessões",
    "settingsNav.privacySafety": "Privacidade e segurança",
    "settingsNav.app": "Aplicativo",
    "settingsNav.appearance": "Aparência",
    "settingsNav.messagesMedia": "Mensagens e mídia",
    "settingsNav.voiceVideo": "Voz e vídeo",
    "settingsNav.emotes": "Emotes",
    "settingsNav.advanced": "Avançado",
    "settingsNav.general": "Geral",
    "settingsNav.plugins": "Plugins",
    "settingsNav.server": "Servidor",
    "settingsNav.about": "Sobre",
    "settingsNav.debug": "Depuração",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Nome de exibição",
    "settingsSearch.avatar": "Avatar",
    "settingsSearch.presence": "Presença",
    "settingsSearch.changePassword": "Alterar senha",
    "settingsSearch.logOut": "Sair",
    "settingsSearch.deactivateAccount": "Desativar conta",
    "settingsSearch.sessions": "Sessões",
    "settingsSearch.encryptNewDirectMessages":
        "Criptografar novas mensagens diretas",
    "settingsSearch.onlySendToVerifiedDevices":
        "Enviar somente para dispositivos verificados",
    "settingsSearch.setUpRecovery": "Configurar recuperação",
    "settingsSearch.restoreMessageHistory": "Restaurar histórico de mensagens",
    "settingsSearch.verifyThisSession": "Verificar esta sessão",
    "settingsSearch.rightAlignMyMessages": "Alinhar minhas mensagens à direita",
    "settingsSearch.showWhenIAmInA": "Mostrar quando estou em uma chamada",
    "settingsSearch.showNameColours": "Mostrar cores dos nomes",
    "settingsSearch.floatingComposer": "Caixa de mensagem flutuante",
    "settingsSearch.highlightMentions": "Destacar menções",
    "settingsSearch.textSize": "Tamanho do texto",
    "settingsSearch.font": "Fonte",
    "settingsSearch.themePresets": "Predefinições de tema",
    "settingsSearch.importExportTheme": "Importar / exportar tema",
    "settingsSearch.timeFormat": "Formato de hora",
    "settingsSearch.dateFormat": "Formato de data",
    "settingsSearch.showMatrixIds": "Mostrar IDs Matrix",
    "settingsSearch.showJoinEvents": "Mostrar entradas",
    "settingsSearch.hideReadOnlyJoins":
        "Ocultar entradas de quem não pode enviar mensagens",
    "settingsSearch.showLeaveEvents": "Mostrar saídas",
    "settingsSearch.readReceiptAvatars": "Avatares de confirmação de leitura",
    "settingsSearch.linkPreviews": "Prévias de links",
    "settingsSearch.gifPickerMedia": "Mídia do seletor de GIF",
    "settingsSearch.linkPreviewMedia": "Mídia da prévia de links",
    "settingsSearch.autoplayGifVideos": "Reproduzir vídeos GIF automaticamente",
    "settingsSearch.pauseVideosOffScreen": "Pausar vídeos fora da tela",
    "settingsSearch.sendVideosThatStreamFaster":
        "Enviar vídeos que carregam mais rápido",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Enviar fotos que aparecem mais cedo",
    "settingsSearch.removeLocationAndMetadata":
        "Remover localização e outros metadados dos envios",
    "settingsSearch.sendGifsAsGifv": "Enviar GIFs como vídeos GIF",
    "settingsSearch.hideRecentEmoji":
        "Ocultar a seção de emojis usados recentemente",
    "settingsSearch.recentEmojiCount": "Quantidade de emojis recentes",
    "settingsSearch.quickReactions": "Reações rápidas",
    "settingsSearch.midiSoundBank": "Banco de sons MIDI",
    "settingsSearch.holdToOpenMessageMenu":
        "Pressionar e segurar para abrir o menu da mensagem",
    "settingsSearch.checkSpelling": "Verificar ortografia",
    "settingsSearch.gifDefaultTab": "Aba padrão de GIFs",
    "settingsSearch.minimiseToTrayOnClose":
        "Minimizar para a bandeja ao fechar",
    "settingsSearch.richPresence": "Presença detalhada",
    "settingsSearch.runAtStartup": "Executar na inicialização",
    "settingsSearch.startMinimized": "Iniciar minimizado na bandeja",
    "settingsSearch.proxy": "Proxy",
    "settingsSearch.reduceMotion": "Reduzir movimento",
    "settingsSearch.hideMutedUnread":
        "Ocultar os pontos de não lido das salas silenciadas",
    "settingsSearch.splitHomeDms": "Separar as mensagens diretas do Início",
    "settingsSearch.homeAllRooms": "Mostrar todas as conversas no Início",
    "settingsSearch.keepRoomListOpen": "Manter a lista de salas aberta",
    "settingsSearch.roomListStyle": "Estilo da lista de salas",
    "settingsSearch.customEmotes": "Emotes personalizados",
    "settingsSearch.pushNotificationsPermission":
        "Permissão de notificações push",
    "settingsSearch.notificationSound": "Som de notificação",
    "settingsSearch.taskbarFlash": "Piscar da barra de tarefas",
    "settingsSearch.popUpNotifications": "Notificações em pop-up",
    "settingsSearch.quietOnMyOtherDevices":
        "Silêncio nos meus outros dispositivos",
    "settingsSearch.privateReadReceipts": "Confirmações de leitura privadas",
    "settingsSearch.hideMessageTextInNotifications":
        "Ocultar o texto das mensagens nas notificações",
    "settingsSearch.notificationRules": "Regras de notificação",
    "settingsSearch.keywordHighlights": "Destaques de palavras-chave",
    "settingsSearch.inputDevice": "Dispositivo de entrada",
    "settingsSearch.outputDevice": "Dispositivo de saída",
    "settingsSearch.camera": "Câmera",
    "settingsSearch.noiseSuppression": "Supressão de ruído",
    "settingsSearch.echoCancellation": "Cancelamento de eco",
    "settingsSearch.autoGainControl": "Controle automático de ganho",
    "settingsSearch.normalizeVoices": "Uniformizar o volume das vozes",
    "settingsSearch.normalizeSoundboard":
        "Uniformizar o volume da mesa de sons",
    "settingsSearch.shareVocalCut":
        "Manter as vozes nítidas sobre o áudio partilhado",
    "settingsSearch.mirrorMyCamera": "Espelhar minha câmera",
    "settingsSearch.videoCodec": "Codec de vídeo",
    "settingsSearch.noiseSuppressionGpu": "Aceleração por GPU",
    "settingsSearch.adaptiveStream": "Qualidade de vídeo adaptativa",
    "settingsSearch.callVolume": "Volume da chamada",
    "settingsSearch.customJoinSounds": "Tocar os sons de entrada dos outros",
    "settingsSearch.yourJoinSound": "Seu som de entrada",
    "settingsSearch.playCallSounds": "Tocar sons de chamada",
    "settingsSearch.ringForIncomingDmCalls":
        "Tocar para chamadas recebidas em mensagens diretas",
    "settingsSearch.blockedUsers": "Usuários bloqueados",
    "settingsSearch.hiddenStickerSenders": "Remetentes com figurinhas ocultas",
    "settingsSearch.serverCapabilities": "Recursos do servidor",
    "settingsSearch.plugins": "Plugins",
    "settingsSearch.pluginRepositories": "Repositórios de plugins",
    "settingsSearch.syncPlugins": "Sincronizar plugins",
    "settingsSearch.checkForUpdates": "Verificar atualizações",
    "settingsSearch.clearCache": "Limpar cache",
    "settingsSearch.showAllEvents": "Mostrar todos os eventos",
    "settingsSearch.orderHints": "Dicas de ordem das mensagens",
    "settingsSearch.disableGallerySend": "Não enviar galerias",
    "settingsSearch.preUploadAttachments": "Carregar anexos antes de enviar",
    "settingsSearch.lowMemoryDecoding": "Decodificar fotos com pouca memória",
    "settingsSearch.stickyCallMembership": "Participação em chamadas sticky",
    "settingsSearch.pushDiagnostics": "Diagnóstico de push",
    "settingsSearch.desktopPush": "Notificações com o Zam fechado",
    "settingsSearch.pushRoute": "Rota dos pushes (quem pode vê-los)",
    "settingsSearch.pushService": "Serviço de push (UnifiedPush / Firebase)",
    "settingsSearch.language": "Idioma",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Criar uma enquete",
    "slashCommands.shareYourLocation": "Compartilhar sua localização",
    "slashCommands.joinARoomByAddress": "Entrar em uma sala pelo endereço",
    "slashCommands.leaveTheCurrentRoom": "Sair da sala atual",
    "slashCommands.inviteAUserToThisRoom": "Convidar um usuário para esta sala",
    "slashCommands.setTheRoomTopic": "Definir o tópico da sala",
    "slashCommands.removeAUserFromThisRoom": "Remover um usuário desta sala",
    "slashCommands.userServerReason": "<@user:server> [motivo]",
    "slashCommands.banAUserFromThisRoom": "Banir um usuário desta sala",
    "slashCommands.setYourDisplayName": "Definir seu nome de exibição",
    "slashCommands.displayName": "<nome de exibição>",
    "slashCommands.setAUserSPowerLevel":
        "Definir o nível de poder de um usuário",
    "slashCommands.userServerLevel": "<@user:server> [nível]",
    "slashCommands.resetAUserSPowerLevel":
        "Redefinir o nível de poder de um usuário para o padrão",
    "slashCommands.discardSession":
        "Usar uma nova chave de sala na sua próxima mensagem, se as pessoas não conseguem ler a sua",
    "slashCommands.usage": "Uso: /{name} {argHint}",
    "slashCommands.usage2": "Uso: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Conectado",
    "syncStatus.reconnecting": "Reconectando…",
    "syncStatus.connectionError": "Erro de conexão",
    "syncStatus.offline": "Offline",
    "syncStatus.connecting": "Conectando…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Cor de destaque",
    "themePalette.background": "Fundo",
    "themePalette.secondaryBackground": "Fundo secundário",
    "themePalette.tertiaryBackground": "Fundo terciário",
    "themePalette.hoverBackground": "Fundo ao passar o cursor",
    "themePalette.selectedBackground": "Fundo selecionado",
    "themePalette.primaryText": "Texto principal",
    "themePalette.secondaryText": "Texto secundário",
    "themePalette.mutedText": "Texto esmaecido",
    "themePalette.danger": "Perigo",
    "themePalette.positive": "Positivo",
    "themePalette.mentionHighlight": "Destaque de menção",
    "themePalette.link": "Link",
    "themePalette.warning": "Aviso",
    "themePalette.onlineStatus": "Status online",
    "themePalette.idleStatus": "Status inativo",
    "themePalette.doNotDisturbStatus": "Status não incomodar",
    "themePalette.offlineStatus": "Status offline",
    "themePalette.divider": "Divisor",
    "themePalette.spoilerBackground": "Fundo de spoiler",
    "themePalette.ownMessageBubble": "Balão da própria mensagem",
    "themePalette.primaryTextOnBackground": "Texto principal sobre o fundo",
    "themePalette.secondaryTextOnBackground": "Texto secundário sobre o fundo",
    "themePalette.mutedTextOnTertiaryBackground":
        "Texto esmaecido sobre o fundo terciário",
    "themePalette.whiteTextOnAccentButtons":
        "Texto branco em botões de destaque",
    "themePalette.whiteTextOnDangerButtons": "Texto branco em botões de perigo",
    "themePalette.whiteTextOnOwnBubble": "Texto branco no balão próprio",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (cópia)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(sem prévia)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "Você não tem permissão para convidar pessoas para esta sala.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Seu servidor doméstico não tem servidor de identidade, então os convites por e-mail não estão disponíveis.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Ontem às {time}",
    "timeFormat.today": "Hoje",
    "timeFormat.yesterday": "Ontem",
    "timeFormat.separatorDatePattern": "EEEE, d 'de' MMMM 'de' yyyy",
    "timeFormat.monthDayPattern": "d 'de' MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Verificando atualizações…",
    "updateStatus.youReOnTheLatestVersion":
        "Você está na versão mais recente{versionSuffix}",
    "updateStatus.checkForUpdates": "Verificar atualizações",
    "updateStatus.updateAvailable": "Atualização disponível{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "A atualização{versionSuffix} não foi instalada da última vez",
    "updateStatus.downloadInstall": "Baixar e instalar",
    "updateStatus.downloadingV": "Baixando v{version}",
    "updateStatus.downloadingUpdate": "Baixando atualização",
    "updateStatus.updateReadyInstall":
        "Atualização pronta{versionSuffix} - Instalar",
    "updateStatus.install": "Instalar",
    "updateStatus.updateReadyRestartToApply":
        "Atualização pronta{versionSuffix} - reinicie para aplicar",
    "updateStatus.restartToApply": "Reiniciar para aplicar",
    "updateStatus.reopenToApply":
        "Atualização instalada{versionSuffix}. Feche o Zam e abra-o novamente para concluir",
    "updateStatus.updateReadyReloadToApply":
        "Atualização pronta{versionSuffix} - recarregue para aplicar",
    "updateStatus.reloadToApply": "Recarregar para aplicar",
    "updateStatus.aNewVersionIsAvailable":
        "Uma nova versão está disponível{versionSuffix}",
    "updateStatus.openReleasePage": "Abrir página da versão",
    "updateStatus.flatpakManualUpdate":
        "Atualização disponível{versionSuffix}. Instale-a pela sua central de programas ou com flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Atualização disponível{versionSuffix}. Ela precisa de novas permissões, que o Flatpak só concede pela sua central de programas ou com flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Atualização disponível{versionSuffix}. As atualizações automáticas do Flatpak foram recusadas; instale-a pela sua central de programas ou com flatpak update",
    "updateStatus.flatpakNoPortal":
        "Atualização disponível{versionSuffix}. Esta versão do Flatpak não consegue atualizar apps sozinha; instale-a pela sua central de programas ou com flatpak update",
    "updateStatus.packageManagerUpdate":
        "Atualização disponível{versionSuffix}. Atualize com {manager}",
    "updateStatus.updateCheckFailed": "Falha ao verificar atualizações",
    "updateStatus.checkForUpdatesToInstallThe":
        "Verifique as atualizações para instalar a versão mais recente.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} MB",
    "uploadLimits.kb": "{round} KB",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "“{fileName}” excede o limite de envio de {formatByteLimit} do servidor",

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Solicitação de verificação enviada",
    "verificationMessage.waitingForThemToAccept":
        "Aguardando a pessoa aceitar…",
    "verificationMessage.noLongerPending": "Não está mais pendente",
    "verificationMessage.wantsToVerify": "{senderName} quer verificar",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Compare os emojis para confirmar que é realmente a pessoa",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} enviou uma solicitação de verificação",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Verificando criptografia…",
    "verificationStatus.encryptionUnavailable": "Criptografia indisponível",
    "verificationStatus.statusUnavailable": "Status indisponível",
    "verificationStatus.verified": "Verificado",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Esta sessão está verificada e a criptografia está totalmente configurada.",
    "verificationStatus.notSetUp": "Não configurado",
    "verificationStatus.recoveryNotSetUp": "Recuperação não configurada",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Configure a criptografia para proteger suas mensagens em todos os dispositivos.",
    "verificationStatus.setUp": "Configurar",
    "verificationStatus.encryptionSetupIncomplete":
        "Configuração da criptografia incompleta",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Esta sessão está verificada, mas a configuração da criptografia está incompleta.",
    "verificationStatus.finishSetup": "Concluir configuração",
    "verificationStatus.unverified": "Não verificado",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Esta sessão ainda não está verificada.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Link copiado",

    // src/routes/+page.svelte
    "rootPage.failedToReconnectPleaseLogIn":
        "Falha ao reconectar. Entre novamente.",
    "rootPage.storageWipedSessionRecovered":
        "O navegador redefiniu o armazenamento do Zam, provavelmente porque o disco estava cheio. Sua sessão foi recuperada, mas algumas configurações podem ter voltado ao padrão.",
    "rootPage.storageWipedSessionRecovered.app":
        "O armazenamento do Zam foi redefinido, provavelmente porque o disco estava cheio. Seu login foi recuperado, mas algumas configurações podem ter voltado ao padrão.",
    "rootPage.sessionOpenInAnotherTab":
        "Esta sessão está aberta em outra aba. Esta aba continuará quando aquela for fechada.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Esta sessão está aberta em outra janela do Zam. Esta continuará quando a outra for fechada.",
    "rootPage.signedInButSyncingCouldNot":
        "Você entrou, mas a sincronização não pôde iniciar. Tente novamente.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Sua sessão expirou. Entre novamente.",

    // ownStatus
    "ownStatus.profileField": "campo de perfil {key}",
    "ownStatus.theServerStillHas": "O servidor ainda tem: {leftovers}",
    "messageInput.directFile": "Direto",
    "messageInput.directFileHint":
        "Enviado diretamente quando você pressiona enviar, sem upload.",
    "messageInput.sendDirectly": "Enviar diretamente",
    "messageItem.replyPreviewFileOffer": "Oferta de arquivo",
    "fileOffer.unavailable":
        "Esta oferta de arquivo não pode ser lida por esta versão do Zam.",
    "fileOffer.details": "{size}, enviado diretamente",
    "fileOffer.waiting": "Aguardando alguém aceitar. Mantenha o Zam aberto.",
    "fileOffer.fromElsewhere": "Oferecido a partir de outra das suas sessões.",
    "fileOffer.gone": "Não está mais disponível nesta sessão.",
    "fileOffer.expired": "Esta oferta expirou.",
    "fileOffer.accept": "Aceitar",
    "fileOffer.retry": "Tentar novamente",
    "fileOffer.cancel": "Cancelar",
    "fileOffer.withdraw": "Retirar",
    "fileOffer.connecting": "Conectando ao remetente...",
    "fileOffer.preparingReceive": "Aguardando o remetente preparar o arquivo",
    "fileOffer.preparingSend": "Preparando o arquivo",
    "fileOffer.acceptedElsewhere":
        "Aceito em outro dos seus dispositivos ({device})",
    "fileOffer.untrusted":
        "Esta oferta não é confiável: ela não veio do dispositivo que ela indica.",
    "fileOffer.progress": "{done} de {total}, {rate}/s",
    "fileOffer.verifying": "Verificando o arquivo...",
    "fileOffer.savedDone": "Arquivo salvo e verificado.",
    "fileOffer.sentDone": "Entregue a {peer}.",
    "fileOffer.sendingTo": "Para {peer}",
    "fileOffer.cancelled": "Transferência cancelada.",
    "fileOffer.failedOffline":
        "O remetente não está disponível. Ele precisa estar com o Zam aberto.",
    "fileOffer.failedRefused":
        "A sessão do remetente recusou esta transferência.",
    "fileOffer.failedNoRelay":
        "Um servidor de retransmissão é exigido para conexões ponto a ponto, mas não há nenhum (TURN), então o arquivo não pode ser enviado sem mostrar um endereço IP.",
    "fileOffer.failedConnection": "A conexão foi perdida.",
    "fileOffer.failedStalled": "A transferência parou de progredir.",
    "fileOffer.failedCorrupt":
        "O arquivo foi alterado no caminho, então foi descartado.",
    "fileOffer.failedWrite":
        "Não foi possível gravar o arquivo. O disco está cheio?",
    "fileOffer.failedStorageFull":
        "Não há armazenamento suficiente para este arquivo.",
    "fileOffer.failedHash":
        "O arquivo finalizado não correspondia, então foi descartado.",
    "fileOffer.failedUnsupported":
        "Este dispositivo ainda não consegue salvar transferências diretas.",
    "ownStatus.statusClearedButPresenceRemains":
        "Status limpo, mas o servidor ainda mostra a mensagem de presença “{presenceLeft}”. Provavelmente ela foi definida por outra sessão desta conta (outro aplicativo ou cliente) - limpe-a lá, ou encerre essa sessão.",
    "qrLogin.failed": "Falha ao entrar com código QR. Tente novamente.",
    "qrLogin.cancelled": "A entrada com código QR foi cancelada.",
    "qrLogin.cancelledOther": "O outro dispositivo cancelou a entrada.",
    "qrLogin.insecure":
        "Não foi possível confiar na conexão com o outro dispositivo, então a entrada foi interrompida.",
    "qrLogin.wrongServer":
        "O outro dispositivo está conectado em {server}, que não é o servidor que você escolheu aqui.",
    "qrLogin.codeMismatch":
        "O número não coincidiu, então a entrada foi interrompida. Só continue se o número mostrado no outro dispositivo for o que você digitou.",
    "qrLogin.untrustedApproval":
        "O novo dispositivo pediu que você aprovasse em um endereço que não pertence ao provedor de login da sua conta, então foi recusado.",
    "qrLogin.enterNumber":
        "Digite o número mostrado no seu outro dispositivo. Isso confirma que somente vocês dois estão conectados.",
    "qrLogin.numberLabel": "Número",
    "qrLogin.confirm": "Continuar",
    "qrLogin.waitingApproval":
        "Aprove a entrada no seu outro dispositivo para concluir.",
    "qrLogin.approvalCode":
        "Se o seu outro dispositivo pedir um código, digite este:",
    "qrLogin.waitingSecrets":
        "Aprovado. Volte para o outro dispositivo para que ele possa compartilhar suas chaves de criptografia.",
    "qrLogin.notVerified":
        "Você entrou, mas esta sessão não conseguiu receber suas chaves de criptografia. Verifique-a em Configurações para ler mensagens criptografadas mais antigas.",
    "qrLogin.linkConnecting": "Conectando ao novo dispositivo...",
    "qrLogin.linkShowNumber": "Digite este número no novo dispositivo",
    "qrLogin.linkDoneVerified":
        "O novo dispositivo está conectado e verificado.",
    "qrLogin.denied": "A entrada foi recusada no outro dispositivo.",
    "qrLogin.expired": "O código QR expirou. Tente novamente.",
    "qrLogin.notALoginCode":
        "Esse não é um código de entrada de um novo dispositivo desta conta. Abra Entrar com código QR no dispositivo em que você quer entrar.",
    "qrLogin.notSupportedHere":
        "O provedor de login desta conta não oferece suporte à entrada por código QR.",
    "qrLogin.signInButton": "Entrar com código QR",
    "qrLogin.signInTitle": "Entrar com código QR",
    "qrLogin.signInSteps":
        "Em um dispositivo que já está conectado ao Zam, abra Configurações, depois Conta, depois Escanear código QR para fazer login em um novo dispositivo, e escaneie este código.",
    "qrLogin.codeAlt": "Código QR para escanear de um dispositivo conectado",
    "qrLogin.preparing": "Preparando o código...",
    "qrLogin.matchCode":
        "A página de aprovação mostrará este código. Só aprove se ele for igual.",
    "qrLogin.signingIn": "Entrando...",
    "qrLogin.cancel": "Cancelar",
    "qrLogin.linkButton":
        "Escanear código QR para fazer login em um novo dispositivo",
    "qrLogin.linkTitle": "Vincular um novo dispositivo",
    "qrLogin.linkIntro":
        "No novo dispositivo, escolha Entrar com código QR e escaneie o código que ele mostra. Você aprova a entrada na página de login da sua conta, e os dois dispositivos são então verificados um contra o outro.",
    "qrLogin.linkWarning":
        "Só continue para um dispositivo que esteja nas suas mãos agora.",
    "qrLogin.linkApprove":
        "Aprove a entrada em {host}. Confira se o código ali é igual ao do novo dispositivo e só aprove se o dispositivo for seu.",
    "qrLogin.linkApproveButton": "Aprovar em {host}",
    "qrLogin.linkWaiting": "Aguardando o novo dispositivo entrar...",
    "qrLogin.linkDone":
        "O novo dispositivo está conectado. Termine de verificá-lo na janela que acabou de abrir nos dois dispositivos.",
    "qrLogin.linkDoneUnverified":
        "O novo dispositivo está conectado. Não foi possível iniciar a verificação automaticamente; verifique-o em Configurações, depois Sessões.",
    "qrLogin.notADeviceCode":
        "Esse não é um código válido. Digite o código mostrado no novo dispositivo.",
    "qrLogin.loginSectionTitle": "Login",
    "qrLogin.loginSectionIntro":
        "Conecte outro dispositivo a partir deste, sem digitar seu nome de usuário e senha.",
    "qrLogin.codeButton": "Digitar um código do novo dispositivo",
    "qrLogin.codeTitle": "Entrar com um código",
    "qrLogin.codeIntro":
        "No novo dispositivo, escolha Entrar com código QR. Ele mostra um código curto abaixo do código QR; digite esse código aqui.",
    "qrLogin.codeLabel": "Código mostrado no novo dispositivo",
    "qrLogin.codeContinue": "Continuar",
    "qrLogin.orEnterCode":
        "Sem câmera? Em um dispositivo conectado, abra Configurações, depois Conta, depois Login, escolha Digitar um código do novo dispositivo e digite o código abaixo.",
    "qrLogin.notAShownCode":
        "Esse não é um código de um dispositivo conectado. No dispositivo conectado, abra Configurações, depois Conta, depois Login, e escolha Mostrar um código QR para o novo dispositivo escanear.",
    "qrLogin.showButton":
        "Mostrar um código QR para o novo dispositivo escanear",
    "qrLogin.showTitle": "Mostrar um código para o novo dispositivo",
    "qrLogin.showIntro":
        "No novo dispositivo, escolha Entrar com código QR, depois Escanear um código de um dispositivo conectado, e escaneie este código.",
    "qrLogin.showCodeAlt": "Código QR para escanear do novo dispositivo",
    "qrLogin.showEnterNumber": "Digite o número que o novo dispositivo mostra",
    "qrLogin.showRetry": "Mostrar um novo código",
    "qrLogin.scanInstead": "Escanear um código de um dispositivo conectado",
    "qrLogin.scanTitle": "Escanear um código de um dispositivo conectado",
    "qrLogin.scanIntro":
        "Em um dispositivo conectado, abra Configurações, depois Conta, depois Login, escolha Mostrar um código QR para o novo dispositivo escanear, e escaneie-o aqui.",
    "qrLogin.scanShowNumber":
        "Digite este número no dispositivo conectado e aprove a entrada lá.",
    "qrLogin.showInstead": "Mostrar meu próprio código",
    "qrLogin.chooseIntro":
        "Mais de uma nova sessão entrou ao mesmo tempo. Escolha a que você está configurando.",
    "qrLogin.linkClose": "Fechar",
    "qrLogin.tokenNoRoom":
        "Entre primeiro em pelo menos uma sala. O relé de login precisa de uma.",
    "qrLogin.tokenNoRelay":
        "Seu servidor não tem um servidor de chamadas para retransmitir o login.",
    "qrLogin.tokenNotOffered":
        "Seu servidor não emite um código de login para esta conta.",
    "qrLogin.tokenPasswordWrong": "Essa senha não funcionou. Tente novamente.",
    "qrLogin.tokenScanShowNumber":
        "Digite este número no dispositivo conectado. Depois ele pedirá sua senha.",
    "qrLogin.tokenSectionIntro":
        "Mostre aqui um código para um novo dispositivo escanear. Depois digite o número que ele mostra e informe sua senha.",
    "qrLogin.copyCode": "Copiar código",
    "qrLogin.copied": "Copiado",
    "qrLogin.passwordIntro":
        "Digite sua senha para que o novo dispositivo possa entrar.",
    "qrLogin.passwordLabel": "Senha",
    "qrLogin.pasteToggle": "Não consegue escanear? Cole o código",
    "qrLogin.pasteLabel": "Código do seu outro dispositivo",
    "qrLogin.showTextHint":
        "Ou copie este código e cole-o no novo dispositivo.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Mensagem excluída",
    "messageEmbed.inRoom": "em {room}",
    "messageEmbed.jumpToMessage": "Ir para a mensagem vinculada:",
    "messageActionsMenu.copyText": "Copiar texto da mensagem",
    "messageActionsMenu.textCopied": "Texto da mensagem copiado",
    "messageActionsMenu.couldnTCopyText":
        "Não foi possível copiar o texto da mensagem",
    "roomSettings.readReceipts": "Confirmações de leitura",
    "roomSettings.readReceiptsRoomHelp":
        "Escolha se outros membros podem ver quais mensagens você leu nesta sala.",
    "roomSettings.readReceiptsSpaceHelp":
        "Escolha se outros membros podem ver quais mensagens você leu neste espaço e nas suas salas. A escolha própria de uma sala tem prioridade.",
    "roomSettings.readReceiptsDefaultShare":
        "Segue suas configurações de privacidade, atualmente compartilhadas com outros",
    "roomSettings.readReceiptsDefaultHide":
        "Segue suas configurações de privacidade, atualmente ocultas de outros",
    "roomSettings.readReceiptsShare":
        "Compartilhar minhas confirmações de leitura",
    "roomSettings.readReceiptsShareDesc":
        "Outros podem ver quais mensagens você leu.",
    "roomSettings.readReceiptsHide": "Ocultar minhas confirmações de leitura",
    "roomSettings.readReceiptsHideDesc":
        "Seu status de não lidas continua sincronizando, mas outros não conseguem ver o que você leu.",
    "richPresence.steam": "Presença detalhada do Steam",
    "richPresence.steamHint":
        "Mostra o jogo do Steam que você está jogando junto com o status de presença detalhada, como o mapa ou o modo. Isto ativa a porta de depuração local do Steam, que só escuta neste computador. O Steam precisa ser reiniciado uma vez para que tenha efeito.",
    "richPresence.steamConnected": "Conectado ao Steam.",
    "richPresence.steamNeedsRestart":
        "A porta de depuração do Steam ainda não está aberta. Reinicie o Steam para abri-la.",
    "richPresence.steamNotRunning":
        "O Steam não está em execução. Inicie-o e o Zam se conectará automaticamente.",
    "richPresence.restartSteam": "Reiniciar o Steam",
    "richPresence.restartSteamTitle": "Reiniciar o Steam?",
    "richPresence.restartSteamBody":
        "O Steam vai fechar e abrir novamente. Jogos iniciados pelo Steam podem ser fechados junto com ele.",
    "richPresence.restartSteamFailed":
        "Não foi possível reiniciar o Steam: {error}",
    "richPresence.steamEnableFailed":
        "Não foi possível ativar a porta de depuração do Steam: {error}",
    "richPresence.steamDisableFailed":
        "Não foi possível desativar a porta de depuração do Steam: {error}",
    "richPresence.steamUacCancelled":
        "O Windows pediu permissão de administrador e ela não foi concedida, então nada foi alterado.",
    "richPresence.steamFailed": "A presença detalhada do Steam falhou: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining":
        "Esta chamada conecta você diretamente com outras pessoas",
    "meshConsent.titleNewcomer":
        "Alguém nesta chamada só pode ser alcançado diretamente",
    "meshConsent.noCallServer":
        "Seu servidor doméstico não tem servidor de chamadas, então seu áudio, vídeo e compartilhamento de tela vão diretamente do seu dispositivo para cada pessoa na chamada.",
    "meshConsent.someoneWithoutCallServer":
        "Alguém nesta chamada está em um servidor doméstico sem servidor de chamadas. Para ouvir e ver essa pessoa, seu dispositivo se conecta diretamente ao dela.",
    "meshConsent.ipVisible":
        "Seu servidor doméstico não tem servidor de retransmissão (TURN), então todos com quem você se conectar diretamente podem ver seu endereço IP, que pode revelar aproximadamente onde você está.",
    "meshConsent.relayed":
        "A conexão passa pelo servidor de retransmissão do seu servidor doméstico: os outros veem o endereço dele, não seu endereço IP. Se a retransmissão não alcançar alguém, você se conecta diretamente a essa pessoa, que vê seu endereço IP. Para evitar isso, ative “Exigir servidor de retransmissão para chamadas ponto a ponto” nas configurações de Voz e vídeo.",
    "meshConsent.relayRequired":
        "“Exigir servidor de retransmissão para chamadas ponto a ponto” está ativado, mas seu servidor doméstico não tem servidor de retransmissão (TURN), então não é possível conectar. Desative isso nas configurações de Voz e vídeo para conectar diretamente.",
    "meshConsent.titleFileTransfer":
        "Esta transferência de arquivo conecta você diretamente à outra pessoa",
    "meshConsent.fileTransferDirect":
        "Seu homeserver ou o dela não tem servidor de chamadas, então o arquivo vai direto de um dispositivo para o outro.",
    "meshConsent.join": "Entrar",
    "meshConsent.connectDirectly": "Conectar diretamente",
    "meshConsent.joinWithoutThem": "Entrar sem eles",
    "meshConsent.notNow": "Agora não",
    "meshConsent.titlePluginPublish":
        "Entrar nesta chamada através de {label}?",
    "meshConsent.titlePluginReceive": "Alguém nesta chamada usa {label}",
    "meshConsent.pluginPublish":
        "Seu áudio, vídeo e compartilhamento de tela passam por {label}, uma forma de transportar chamadas adicionada por um plugin. Só pessoas cujo Zam tem o mesmo plugin podem ouvir e ver você.",
    "meshConsent.pluginReceive":
        "Alguém nesta chamada envia áudio e vídeo por {label}, adicionado por um plugin. Para ouvir e ver essa pessoa, o Zam também o usa.",
    "meshConsent.pluginIpVisible":
        "As pessoas que você alcança por {label} podem ver seu endereço IP, que pode revelar aproximadamente onde você está.",
    "meshConsent.pluginIpHidden":
        "{label} não mostra seu endereço IP às pessoas do outro lado.",
    "meshConsent.pluginThirdParty":
        "A mídia da sua chamada também passa por {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Entrar sem ele",
    "meshConsent.usePlugin": "Usar {label}",
    "voiceCall.pluginTransportGone":
        "{label} parou, então ninguém nesta chamada ouve ou vê você até você entrar de novo.",
    "voiceCall.pluginTransportFailed":
        "{label} não conseguiu iniciar para esta chamada.",
    "voiceCall.meshNeedsTurn":
        "“Exigir servidor de retransmissão para chamadas ponto a ponto” está ativado, mas seu servidor doméstico não tem servidor de retransmissão (TURN). Desative isso nas configurações de Voz e vídeo para entrar.",
    "voiceAudioSettings.meshRelayOnly":
        "Exigir servidor de retransmissão para chamadas ponto a ponto",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Esconde seu IP dos outros. Sem relay, não conecta.",
    "voiceCall.meshPeerUnreachable":
        "Alguém nesta chamada só pode ser alcançado diretamente, mas um servidor de retransmissão é exigido e seu servidor doméstico não tem um (TURN), então você não vai ouvi-lo.",
    "meshConsent.usePublicStun": "Usar um servidor STUN público.",
    "meshConsent.usePublicStunHint":
        "Seu servidor doméstico não tem um servidor que ajude as conexões a atravessar roteadores domésticos, então a maioria das conexões diretas falha sem um. O servidor STUN da Cloudflare saberia seu endereço IP, mas nada sobre a chamada.",
    "voiceAudioSettings.meshPublicStun": "Usar um servidor STUN público",
    "voiceAudioSettings.meshPublicStunHint":
        "A Cloudflare vê seu IP, nunca a chamada. Só se o seu servidor não tiver.",
    "settingsSearch.meshPublicStun": "Usar um servidor STUN público",
    "voiceCall.meshFailed":
        "Não foi possível conectar diretamente a {name}. A rede da pessoa pode estar bloqueando, ou o servidor doméstico da pessoa não oferece nenhuma forma de atravessar roteadores domésticos.",
    "voiceCall.meshFailedNoServers":
        "Não foi possível conectar diretamente a {name}. Seu servidor doméstico não oferece servidor de retransmissão nem STUN, então conexões por roteadores domésticos geralmente falham. Ativar “Usar um servidor STUN público” nas configurações de Voz e vídeo pode ajudar.",
    "settingsSearch.meshRelayOnly":
        "Exigir servidor de retransmissão para chamadas ponto a ponto",
    "messageActionsMenu.viewEditHistory": "Ver histórico de edições",
    "roomSettingsNav.audit": "Registro de auditoria",
    "editHistory.title": "Histórico de edições",
    "editHistory.open": "Ver histórico de edições",
    "editHistory.current": "Atual",
    "editHistory.original": "Original",
    "editHistory.loading": "Carregando histórico de edições…",
    "editHistory.loadFailed":
        "Não foi possível carregar o histórico de edições",
    "editHistory.empty":
        "Não há histórico de edições disponível para esta mensagem.",
    "editHistory.undecryptable":
        "Não foi possível descriptografar esta versão.",
    "editHistory.noText": "Nenhum texto nesta versão.",
    "editHistory.originalNotLoaded": "A mensagem original não está carregada.",
    "nicknameSection.title": "Apelido",
    "nicknameSection.label": "Seu apelido",
    "nicknameSection.hint":
        "Exibido no lugar do seu nome de exibição apenas nesta sala. Deixe em branco para usar seu nome global.",
    "nicknameSection.spaceHint":
        "Vale para este espaço e para todas as salas e subespaços dos quais você participa. Deixe em branco para usar seu nome global.",
    "nicknameSection.save": "Salvar",
    "nicknameSection.reset": "Redefinir",
    "nicknameSection.saving": "Salvando…",
    "nicknameSection.saved": "Salvo",
    "nicknameSection.saveFailed": "Não foi possível salvar seu apelido.",
    "nicknameSection.notJoined": "Você não está nesta sala.",
    "nicknameSection.partialFailure":
        "Não foi possível atualizar {failed} de {total} salas.",
    "auditLog.intro":
        "Alterações de membros, moderação e configurações desta sala, da mais recente para a mais antiga.",
    "auditLog.introSpace":
        "Alterações de membros, moderação e configurações deste espaço, da mais recente para a mais antiga.",
    "auditLog.filtersLabel": "Filtrar o registro de auditoria",
    "auditLog.filter.all": "Todos",
    "auditLog.filter.moderation": "Moderação",
    "auditLog.filter.members": "Membros",
    "auditLog.filter.settings": "Configurações",
    "auditLog.loading": "Carregando histórico…",
    "auditLog.loadingMore": "Carregando…",
    "auditLog.loadMore": "Carregar mais",
    "auditLog.loadFailed": "Não foi possível carregar o registro de auditoria.",
    "auditLog.retry": "Tentar novamente",
    "auditLog.empty": "Nada para mostrar com este filtro.",
    "auditLog.reason": "Motivo: {reason}",
    "auditLog.member.join": "{actor} entrou na sala",
    "auditLog.member.leave": "{actor} saiu da sala",
    "auditLog.member.kick": "{actor} removeu {target}",
    "auditLog.member.ban": "{actor} baniu {target}",
    "auditLog.member.unban": "{actor} desbaniu {target}",
    "auditLog.member.invite": "{actor} convidou {target}",
    "auditLog.member.inviteRejected": "{actor} recusou um convite",
    "auditLog.member.inviteRetracted":
        "{actor} cancelou o convite para {target}",
    "auditLog.member.knock": "{actor} pediu para entrar",
    "auditLog.member.displayname":
        "{actor} alterou o nome de exibição para {value}",
    "auditLog.member.displaynameChanged":
        "{actor} alterou o nome de exibição de {detail} para {value}",
    "auditLog.member.displaynameRemoved": "{actor} removeu o nome de exibição",
    "auditLog.member.avatar": "{actor} alterou o avatar",
    "auditLog.power.user":
        "{actor} alterou o nível de permissão de {target} de {detail} para {value}",
    "auditLog.power.defaults":
        "{actor} alterou os níveis de permissão padrão ou por ação",
    "auditLog.acl": "{actor} alterou a lista de acesso do servidor",
    "auditLog.redaction": "{actor} removeu uma mensagem",
    "auditLog.settings.name": "{actor} alterou o nome da sala para {value}",
    "auditLog.settings.nameChanged":
        "{actor} alterou o nome da sala de {detail} para {value}",
    "auditLog.settings.nameRemoved": "{actor} removeu o nome da sala",
    "auditLog.settings.topic": "{actor} alterou o tópico",
    "auditLog.settings.avatar": "{actor} alterou o avatar da sala",
    "auditLog.settings.avatarRemoved": "{actor} removeu o avatar da sala",
    "auditLog.settings.joinRules":
        "{actor} alterou a regra de entrada para {value}",
    "auditLog.settings.historyVisibility":
        "{actor} alterou a visibilidade do histórico para {value}",
    "auditLog.settings.guestAccess":
        "{actor} alterou o acesso de convidados para {value}",
    "auditLog.settings.encryption":
        "{actor} ativou a criptografia de ponta a ponta",
    "auditLog.settings.pinned": "{actor} alterou as mensagens fixadas",
    "auditLog.settings.canonicalAlias":
        "{actor} alterou o endereço principal para {value}",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} removeu o endereço principal",
    "auditLog.settings.tombstone": "{actor} atualizou a sala para {value}",
    "auditLog.settings.spaceChildAdded":
        "{actor} adicionou {target} a este espaço",
    "auditLog.settings.spaceChildRemoved":
        "{actor} removeu {target} deste espaço",
    "auditLog.settings.spaceParentAdded":
        "{actor} adicionou este espaço a {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} removeu este espaço de {target}",
    "inviteBlocking.blockAllInvites": "Bloquear todos os convites",
    "inviteBlocking.blockAllInvitesHintServer": "Seu servidor os rejeita",
    "inviteBlocking.blockAllInvitesHintClient":
        "Este app os oculta. Eles ainda chegam ao servidor.",
    "inviteBlocking.hiddenNote":
        "Os convites estão bloqueados. {count} oculto(s).",
    "inviteBlocking.showingAnyway":
        "Os convites estão bloqueados. Mostrando mesmo assim.",
    "inviteBlocking.showAnyway": "Mostrar mesmo assim",
    "inviteBlocking.hide": "Ocultar",
    "inviteBlocking.couldNotSave":
        "Não foi possível alterar a configuração de convites. Tente novamente.",
    "inviteBlocking.userNotAccepting": "{user} não está aceitando convites",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Widgets",
    "roomHeaderMenu.widgets": "Widgets",
    "slashCommands.addAWidgetToThisRoom": "Adicionar um widget a esta sala",
    "widgets.panelTitle": "Widgets",
    "widgets.add": "Adicionar widget",
    "widgets.empty": "Não há widgets nesta sala.",
    "widgets.liveGames": "Jogos em andamento",
    "widgets.liveGamesCount":
        "{count, plural, one {# jogo em andamento} other {# jogos em andamento}}",
    "widgets.watchGame": "Assistir",
    "widgets.openGame": "Abrir",
    "widgets.gameActive": "Ativo {time}",
    "widgets.gameStarted": "Iniciado {time}",
    "widgets.back": "Voltar aos widgets",
    "widgets.resizePanel": "Redimensionar painel de widgets",
    "widgets.close": "Fechar widgets",
    "widgets.openInBrowser": "Abrir no navegador",
    "widgets.remove": "Remover",
    "widgets.confirmRemove": "Remover {name} desta sala?",
    "widgets.confirmRemoveButton": "Sim, remover",
    "widgets.removeFailed": "Não foi possível remover o widget",
    "widgets.fullscreen": "Tela cheia",
    "widgets.exitFullscreen": "Sair da tela cheia",
    "widgets.popOut": "Abrir em uma janela",
    "widgets.pictureInPicture": "Picture-in-picture",
    "widgets.inOtherWindow": "Este widget está aberto em outra janela.",
    "widgets.bringBack": "Trazer de volta",
    "widgets.focusWindow": "Focar janela",
    "widgets.returnToPanel": "Voltar ao painel",
    "widgets.windowBlocked":
        "Não foi possível abrir uma janela para este widget. Permita pop-ups e tente novamente.",
    "widgets.unsafeUrl":
        "O endereço deste widget não é permitido, por isso ele não foi carregado.",
    "widgets.unavailable": "Entre novamente para abrir este widget.",
    "widgets.modal.fallbackTitle": "Widget",
    "widgets.capabilities.title": "{widget} solicita permissões",
    "widgets.capabilities.remember": "Lembrar minha escolha",
    "widgets.capabilities.approve": "Permitir",
    "widgets.capabilities.deny": "Negar",
    "widgets.perm.sendMessages.title": "Enviar mensagens em seu nome",
    "widgets.perm.sendMessages.description":
        "Publicar nesta sala com o seu nome.",
    "widgets.perm.changeRoom.title": "Alterar dados da sala",
    "widgets.perm.changeRoom.description":
        "Gravar o estado da sala, como configurações ou os dados salvos do widget. Todos na sala podem ver.",
    "widgets.perm.otherRooms.title": "Ver suas outras salas",
    "widgets.perm.otherRooms.description":
        "Ler mensagens de salas diferentes desta.",
    "widgets.perm.deviceMessages.title":
        "Enviar mensagens privadas a dispositivos",
    "widgets.perm.deviceMessages.description":
        "Trocar mensagens diretamente com os dispositivos das pessoas, fora da sala.",
    "widgets.perm.readRoom.title": "Ver esta sala",
    "widgets.perm.readRoom.description":
        "Ler mensagens, detalhes da sala e atualizações ao vivo desta sala.",
    "widgets.perm.liveSessions.title": "Executar sessões ao vivo",
    "widgets.perm.liveSessions.description":
        "Manter uma sessão ao vivo com outras pessoas, como uma chamada ou um quadro compartilhado.",
    "widgets.perm.liveConnection.title": "Entrar em chamadas e sessões ao vivo",
    "widgets.perm.liveConnection.description":
        "Obter acesso ao servidor de chamadas do seu servidor doméstico como você, para entrar em chamadas ou trocar dados ao vivo nas salas em que você está.",
    "widgets.perm.stayOpen.title": "Permanecer na tela",
    "widgets.perm.stayOpen.description":
        "Continuar funcionando enquanto você usa outras salas, ou levar você para outra sala.",
    "widgets.perm.files.title": "Enviar e baixar arquivos",
    "widgets.perm.files.description":
        "Usar o armazenamento de arquivos do seu servidor.",
    "widgets.perm.people.title": "Pesquisar pessoas",
    "widgets.perm.people.description":
        "Procurar usuários no diretório do seu servidor.",
    "widgets.perm.other.title": "Outras permissões",
    "widgets.perm.other.description":
        "Permissões que não se encaixam em nenhuma outra categoria.",
    "widgets.perm.details": "Detalhes",
    "widgets.perm.sensitive": "Sensível",
    "widgets.capabilities.wantsTo": "{host} quer:",
    "widgets.capabilities.approveSelected": "Permitir selecionados",
    "widgets.consent.title": "Abrir {widget}?",
    "widgets.consent.addedBy": "Adicionado por {user}",
    "widgets.consent.shares":
        "Ao abrir, seu ID de usuário, nome de exibição, avatar e o ID desta sala são compartilhados com {host}. Ele não pode ler nem alterar mais nada até que você permita.",
    "widgets.consent.open": "Abrir widget",
    "widgets.consent.once": "Só desta vez",
    "widgets.consent.media":
        "Permitir câmera, microfone e compartilhamento de tela",
    "widgets.origin.title": "Carregar {widget}?",
    "widgets.origin.from": "Este widget carrega de:",
    "widgets.origin.warning":
        "Carregá-lo conecta o seu navegador diretamente a {host}. Esse site pode ver o seu endereço IP e navegador, pode mostrar qualquer coisa, e o Zam não o verifica.",
    "widgets.origin.warning.app":
        "Carregá-lo conecta o seu dispositivo diretamente a {host}. Esse site pode ver o seu endereço IP e tipo de dispositivo, pode mostrar qualquer coisa, e o Zam não o verifica.",
    "widgets.origin.sendsUserId":
        "Este endereço também inclui o seu ID Matrix, que é enviado a {host}.",
    "widgets.origin.load": "Carregar widget",
    "widgets.origin.cancel": "Cancelar",
    "widgets.origin.declined": "Este widget não está carregado.",
    "widgets.origin.review": "Revisar novamente",
    "widgets.permissions.button": "Permissões",
    "widgets.permissions.title": "Permissões de {widget}",
    "widgets.permissions.allowed": "Permitidas",
    "widgets.permissions.denied": "Negadas",
    "widgets.permissions.none": "Você ainda não foi consultado sobre nada.",
    "widgets.permissions.identity": "Confirmar seu ID Matrix",
    "widgets.permissions.reset": "Redefinir permissões",
    "widgets.permissions.resetDone":
        "Permissões redefinidas. O widget vai perguntar novamente.",
    "widgets.permissions.resetHint":
        "Recarrega o widget e pergunta de novo na próxima vez que ele precisar de algo.",
    "widgets.permissions.media": "Câmera, microfone e compartilhamento de tela",
    "widgets.permissions.mediaHint":
        "O widget é recarregado quando você altera esta opção.",
    "widgets.openId.title": "{widget} quer verificar você",
    "widgets.openId.description":
        "{host} quer confirmar seu ID de usuário do Matrix. Ele recebe um token de curta duração que pode ser verificado no seu servidor.",
    "widgets.addDialog.title": "Adicionar widget",
    "widgets.addDialog.name": "Nome",
    "widgets.addDialog.url": "URL do widget",
    "widgets.addDialog.urlInvalid": "Digite um endereço http:// ou https://.",
    "widgets.addDialog.add": "Adicionar",
    "widgets.addDialog.added": "Widget adicionado",
    "widgets.addDialog.failed": "Não foi possível adicionar o widget",
    "widgets.bundle.loadFailed": "Não foi possível carregar este widget.",
    "widgets.jitsi.loginFailed":
        "Não foi possível entrar no servidor Jitsi. Ele precisa da sua identidade Matrix para permitir a entrada.",
    "widgets.bundle.storedInRoom":
        "Um arquivo de widget armazenado nesta sala.",
    "widgets.bundle.added": "Widget adicionado a esta sala",
    "widgets.bundle.addFailed":
        "Não foi possível adicionar este arquivo como widget.",
    "widgets.bundle.addAsWidget": "Adicionar como widget",
    "widgets.bundle.upload": "Enviar arquivo HTML",
    "widgets.bundle.helper":
        "Um único arquivo HTML, armazenado criptografado nesta sala e executado isolado do Zam.",
    "widgets.bundle.updateTo": "Atualizar para {version}",
    "widgets.bundle.updating": "Atualizando…",
    "widgets.bundle.updated": "Widget atualizado",
    "widgets.bundle.updateFailed": "Não foi possível atualizar este widget.",
    "widgets.bundle.upToDate": "Este widget já está atualizado.",
    "widgets.bundle.notHtml": "Escolha um arquivo HTML (.html ou .htm).",
    "widgets.slash.noPermission":
        "Você não tem permissão para adicionar widgets a esta sala.",
    "widgets.slash.invalidUrl":
        "Digite um endereço de widget http:// ou https://.",
    "widgets.cap.alwaysOnScreen":
        "Permanecer aberto enquanto você usa outras salas",
    "widgets.cap.screenshot": "Tirar capturas de tela do widget",
    "widgets.cap.navigate": "Mover o Zam para outras salas",
    "widgets.cap.requiresClient": "Exigir um cliente Matrix",
    "widgets.cap.userDirectory": "Pesquisar no diretório de usuários",
    "widgets.cap.uploadFile": "Enviar arquivos",
    "widgets.cap.downloadFile": "Baixar arquivos",
    "widgets.cap.timelineAll": "Ler as mensagens de todas as salas",
    "widgets.cap.timelineRoom": "Ler as mensagens da sala {roomName}",
    "widgets.cap.sendState":
        "Enviar estado da sala do tipo {eventType} com a chave {stateKey}",
    "widgets.cap.sendStateAny":
        "Enviar qualquer estado da sala do tipo {eventType}",
    "widgets.cap.receiveState":
        "Receber estado da sala do tipo {eventType} com a chave {stateKey}",
    "widgets.cap.receiveStateAny":
        "Receber qualquer estado da sala do tipo {eventType}",
    "widgets.cap.sendStateEmpty":
        "Enviar o estado da sala {eventType} com uma chave de estado vazia",
    "widgets.cap.receiveStateEmpty":
        "Receber o estado da sala {eventType} com uma chave de estado vazia",
    "widgets.cap.sendEvent": "Enviar eventos do tipo {eventType}",
    "widgets.cap.sendMessage": "Enviar mensagens do tipo {msgtype}",
    "widgets.cap.receiveEvent": "Receber eventos do tipo {eventType}",
    "widgets.cap.receiveMessage": "Receber mensagens do tipo {msgtype}",
    "widgets.cap.sendEmptyMessage": "Enviar mensagens com msgtype vazio",
    "widgets.cap.receiveEmptyMessage": "Receber mensagens com msgtype vazio",
    "widgets.cap.sendToDevice":
        "Enviar mensagens de dispositivo do tipo {eventType}",
    "widgets.cap.receiveToDevice":
        "Receber mensagens de dispositivo do tipo {eventType}",
    "widgets.cap.unknown": "Permissão desconhecida: {capability}",
    "widgets.cap.sendDelayed":
        "Enviar eventos entregues mais tarde ou quando você sair",
    "widgets.cap.updateDelayed":
        "Cancelar, adiar ou enviar seus eventos agendados",
    "widgets.cap.sendSticky":
        "Enviar eventos que continuam valendo por um tempo",
    "widgets.cap.receiveSticky":
        "Receber eventos que continuam valendo por um tempo",
    "widgets.cap.rtcTransports":
        "Consultar o servidor de chamadas do seu servidor",
    "widgets.cap.rtcLivekitGetToken":
        "Obter tokens de acesso ao servidor de chamadas como você",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Permitir que seu servidor doméstico cuide da saída de uma chamada se você se desconectar",
    "widgets.cap.sticker": "Enviar figurinhas nesta sala",
    "widgets.cap.receiveAccountData":
        "Ler os dados de conta da sala do tipo {eventType}",
    "widgets.unsupportedCapabilities":
        "{widget} precisa de recursos que o Zam ainda não suporta, então pode não funcionar: {features}",
    "scheduledMessages.cannotEncrypt":
        "Não foi possível criptografar esta mensagem para agendamento.",
    "scheduledMessages.tooFarAheadDays":
        "Isso está mais distante do que este servidor permite. O limite é de {days} dias.",
    "scheduledMessages.tooFarAhead":
        "Isso está mais distante do que este servidor permite.",
    "composerActionsMenu.scheduleMessage": "Agendar mensagem",
    "schedulePicker.title": "Agendar mensagem",
    "schedulePicker.inOneHour": "Daqui a uma hora",
    "schedulePicker.thisEvening": "Hoje à noite",
    "schedulePicker.tomorrowMorning": "Amanhã de manhã",
    "schedulePicker.mondayMorning": "Segunda-feira de manhã",
    "schedulePicker.customTime": "Escolha a data e a hora",
    "schedulePicker.setTime": "Definir hora",
    "messageInput.scheduledFor": "Agendada para {when}",
    "messageInput.cancelSchedule": "Cancelar agendamento",
    "messageInput.scheduleSend": "Agendar mensagem",
    "messageInput.cannotScheduleAttachments":
        "Mensagens agendadas não podem incluir anexos. Envie-os agora ou remova-os para agendar só o texto.",
    "messageInput.roomNotLoadedYet":
        "Esta sala ainda não terminou de carregar. Até lá, só é possível enviar texto simples.",
    "messageInput.messageScheduled": "Mensagem agendada para {when}",
    "messageInput.failedToSchedule": "Não foi possível agendar a mensagem",
    "scheduledMessages.count":
        "{count, plural, one {# mensagem agendada} other {# mensagens agendadas}}",
    "scheduledMessages.encryptedPreview": "Mensagem criptografada",
    "scheduledMessages.sendNow": "Enviar agora",
    "scheduledMessages.cancel": "Cancelar",
    "scheduledMessages.confirmCancel": "Confirmar cancelamento",
    "scheduledMessages.actionFailed":
        "Não foi possível atualizar a mensagem agendada",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Plugins",
    "pluginsSettings.tabThemes": "Temas",
    "pluginsSettings.tabWidgets": "Widgets",
    "pluginsSettings.noThemesInThisRepoYet":
        "Este repositório ainda não tem temas.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "Este repositório ainda não tem widgets.",
    "pluginsSettings.noRoomsToAddWidget":
        "Não é possível adicionar widgets a nenhuma sala em que você esteja.",
    "pluginsSettings.addWidgetToRoom": "Sala para {name}",
    "pluginsSettings.chooseRoom": "Escolha uma sala",
    "pluginsSettings.addToRoom": "Adicionar à sala",
    "pluginsSettings.widgetAdded": "{name} adicionado à sala.",
    "pluginsSettings.widgetAddFailed": "Não foi possível adicionar o widget.",
    "widgets.repos.title": "De repositórios",
    "widgets.repos.loading": "Carregando widgets...",
    "widgets.repos.empty": "Nenhum widget nos seus repositórios de plugins.",
    "widgets.repos.addFailed": "Não foi possível adicionar o widget.",
    "widgetRepo.indexFetchFailed":
        "Não foi possível ler o índice do repositório (HTTP {status}).",
    "widgetRepo.notFound": "Esse widget não está mais no repositório.",
    "widgetRepo.fetchFailed":
        "Não foi possível baixar o widget (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "O arquivo baixado não corresponde ao índice do repositório.",
    "widgetRepo.checksumMismatch":
        "O arquivo baixado não corresponde à sua soma de verificação publicada.",
    "widgetLaunch.open": "Abrir widget",
    "widgetLaunch.notInRoom":
        "Esta sala não tem o widget que esta mensagem abre.",
    "widgetLaunch.notInRepos":
        "Esta sala não tem o widget que esta mensagem abre, e ele não está nos seus repositórios de plugins.",
    "widgetLaunch.addTitle": "Adicionar {name}?",
    "widgetLaunch.addBody":
        "Esta mensagem abre o widget {name}, que esta sala não tem. Adicioná-lo de {repo}? Todos na sala o verão.",
    "widgetLaunch.add": "Adicionar e abrir",
    "widgetLaunch.adding": "Adicionando...",
    "widgetLaunch.addFailed": "Não foi possível adicionar o widget.",
    "stickerAttachment.dropHintDesktop":
        "Solte sobre uma mensagem para colar · Rolar para girar · Shift+Rolar para redimensionar · Esc para cancelar",
    "stickerAttachment.dropHintTouch": "Solte sobre uma mensagem para colar",
    "stickerAttachment.pickerDragTip":
        "Clique para enviar ou arraste para uma mensagem",
    "stickerAttachment.pickerDragTipTouch":
        "Toque para enviar ou segure e arraste para uma mensagem",
    "stickerAttachment.stuckBy": "Colado por {name}",
    "stickerAttachment.remove": "Remover figurinha",
    "stickerAttachment.hideOnMessage": "Ocultar figurinhas",
    "stickerAttachment.hideSender": "Ocultar todas as figurinhas de {name}",
    "stickerAttachment.senderHidden": "As figurinhas de {name} estão ocultas",
    "stickerAttachment.undo": "Desfazer",
    "stickerAttachment.showCount":
        "{count, plural, one {Mostrar # figurinha} other {Mostrar # figurinhas}}",
    "stickerAttachment.couldNotStick": "Não foi possível colar a figurinha",
    "stickerAttachment.couldNotRemove": "Não foi possível remover a figurinha",
    "stickerAttachment.stickerAlt": "Figurinha: {name}",
    "stickerAttachment.attachedStickers": "Figurinhas coladas",
    "stickerAttachment.move": "Mover",
    "stickerAttachment.moveHintDesktop":
        "Clique em uma mensagem para posicionar · Role para girar · Shift+Roda para redimensionar · Esc para cancelar",
    "stickerAttachment.moveHintTouch":
        "Toque ou arraste para uma mensagem para posicionar",
    "stickerAttachment.couldNotMove": "Não foi possível mover a figurinha",
    "common.sounds": "Sons",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Ainda não há sons. Adicione alguns nas Configurações para enviá-los aqui.",
    "soundPicker.preview": "Ouvir {name}",
    "soundPicker.send": "Enviar {name}",
    "soundPicker.sendFailed": "Não foi possível enviar esse som.",
    "soundMessage.label": "Som",
    "soundMessage.play": "Reproduzir {name}",
    "soundMessage.stop": "Parar {name}",
    "soundMessage.addToMine": "Adicionar {name} aos meus sons",
    "soundMessage.alreadyMine": "Já está nos seus sons",
    "soundMessage.added": "{name} foi adicionado aos seus sons.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Baixar histórico das salas em segundo plano",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "A busca termina antes. No Android, só ao carregar.",
    "messageSearchPanel.searchingOtherDevice":
        "Buscando em outro dispositivo...",
    "messageSearchPanel.searchedOtherDevice": "Buscado em outro dispositivo",
    "messageSearchPanel.includesOtherDevice":
        "Inclui resultados de outro dispositivo",
    "messageSearchPanel.noOtherDevice":
        "A indexação local está desativada e nenhum outro dispositivo verificado respondeu, portanto não foi possível buscar mensagens criptografadas.",
    "quickActions.createSubspace": "Criar subespaço",
    "quickActions.createSubspaceInNamedSpace": "Criar subespaço em {name}",
    "quickActions.createRoomInNamedSpace": "Criar sala em {name}",
    "quickActions.subspaceHint":
        "Agrupa salas como uma categoria recolhível dentro deste espaço.",
    "quickActions.subspaceName": "Nome do subespaço",
    "quickActions.mySubspace": "Meu subespaço",
    "spaceSidebar.createSubspace": "Criar subespaço",
    "roomList.createRoomInSubspace": "Criar sala no subespaço",
    "notificationSettings.iosPushCustomHostWarning":
        "O relay padrão do Zam encaminha apenas para bark.crafty.moe, api.day.app e ntfy.sh. Hosts personalizados exigem um relay próprio com allow_arbitrary_hosts ativado, ou a entrega falhará silenciosamente.",
    "notificationSettings.iosPushPwaRefresh": "Atualizar status",
    "notificationSettings.iosPushPwaChecking": "Verificando...",
    "notificationSettings.iosPushPwaStep1":
        "Abra o link de configuração no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início.",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push conectado ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Aguardando você entrar no Zam Push pela Tela de Início.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Verifique o Zam Push após entrar para que ele possa descriptografar as prévias.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Dispositivo Zam Push verificado para mensagens criptografadas.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Verifique este dispositivo Zam Push para descriptografar prévias de mensagens.",
    "notificationSettings.iosPushPwaVerifyButton": "Verificar dispositivo",
    // Image editor and pack image creator
    "imageEditor.title": "Editar foto",
    "imageEditor.cropArea": "Área de corte",
    "imageEditor.rotateLeft": "Girar para a esquerda",
    "imageEditor.rotateRight": "Girar para a direita",
    "imageEditor.flip": "Espelhar",
    "imageEditor.free": "Livre",
    "imageEditor.original": "Original",
    "imageEditor.square": "Quadrado",
    "imageEditor.reset": "Redefinir",
    "imageEditor.openFailed": "Não foi possível abrir esta imagem.",
    "imageEditor.saveFailed": "Não foi possível salvar a imagem editada.",
    "imageEditor.edit": "Cortar e girar",
    "packImageCreator.createEmoji": "Criar emoji",
    "packImageCreator.createSticker": "Criar figurinha",
    "packImageCreator.changeImage": "Trocar imagem",
    "packImageCreator.addTo": "Adicionar a",
    "packImageCreator.myEmojis": "Meus emojis",
    "packImageCreator.myStickers": "Minhas figurinhas",
    "packImageCreator.name": "Nome",
    "packImageCreator.animatedHint":
        "Imagens animadas são adicionadas como estão, sem corte.",
    "packImageCreator.created": ":{name}: foi adicionado.",
    "packImageCreator.create": "Criar",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: ptBR };

export default catalogue;
