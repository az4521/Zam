// Russian (ru). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { ru } from "date-fns/locale/ru";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Показывать превью медиа",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Показывать изображения, видео и превью ссылок в сообщениях.",
    "messagesMediaSettings.mediaPreviewsAlways": "Всегда",
    "messagesMediaSettings.mediaPreviewsPrivate": "Только в приватных комнатах",
    "messagesMediaSettings.mediaPreviewsNever": "Никогда",
    "messagesMediaSettings.inviteAvatars": "Показывать аватары в приглашениях",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Показывать аватар комнаты, в которую вас пригласили.",
    "settingsSearch.mediaPreviews": "Показывать превью медиа",
    "settingsSearch.inviteAvatars": "Показывать аватары в приглашениях",
    "roomSettings.mediaPreviews": "Превью медиа",
    "roomSettings.mediaPreviewsDefault": "По умолчанию ({label})",
    "mediaPreview.saveFailed": "Не удалось сохранить настройку превью медиа",
    "mediaPreview.hidden": "Медиа скрыто",
    "mediaPreview.show": "Показать медиа",
    "mediaPreview.hiddenInvite": "Аватар приглашения скрыт",

    // Shared
    "common.turnOffCamera": "Выключить камеру",
    "common.turnOnCamera": "Включить камеру",
    "common.stopSharing": "Остановить демонстрацию",
    "common.changeShareSource": "Изменить, что вы показываете",
    "common.screenShareOptions": "Параметры демонстрации экрана",
    "common.shareYourScreen": "Показать экран",
    "fileShare.shareAFile": "Поделиться файлом",
    "fileShare.controls": "Управление общим файлом",
    "fileShare.play": "Воспроизвести",
    "fileShare.pause": "Пауза",
    "fileShare.seek": "Перемотка",
    "fileShare.localVolume": "Ваша громкость (в звонок не передаётся)",
    "fileShare.cannotPlay":
        "Не удалось воспроизвести файл, поэтому он не был отправлен.",
    "common.joining": "Подключение…",
    "common.join": "Присоединиться",
    "common.back": "Назад",
    "common.deleteNamed": "Удалить «{name}»?",
    "common.closeDialog": "Закрыть диалог",
    "common.settings": "Настройки",
    "common.searchResults": "Результаты поиска",
    "common.default": "По умолчанию",
    "common.mute": "Заглушить",
    "common.saving": "Сохранение…",
    "common.unblock": "Разблокировать",
    "common.block": "Заблокировать",
    "common.ignore": "Игнорировать",
    "common.stopIgnoring": "Не игнорировать",
    "common.closeMenu": "Закрыть меню",
    "common.openRoomList": "Открыть список комнат",
    "common.uploading": "Загрузка…",
    "common.uploadImage": "Загрузить изображение",
    "common.emoji": "Эмодзи",
    "common.decline": "Отклонить",
    "common.invitePeople": "Пригласить людей",
    "common.close": "Закрыть",
    "common.cancel": "Отмена",
    "common.loading": "Загрузка…",
    "common.loadMore": "Загрузить ещё",
    "common.notifications": "Уведомления",
    "common.save": "Сохранить",
    "common.rename": "Переименовать",
    "common.nameTaken": "Это имя уже используется в этом наборе.",
    "common.renameFailed": "Не удалось переименовать.",
    "common.topic": "Тема",
    "common.videoRoom": "Видеокомната",
    "common.reasonOptional": "Причина (необязательно)",
    "common.actions": "Действия",
    "common.copy": "Копировать",
    "common.remove": "Удалить",
    "common.add": "Добавить",
    "common.starting": "Запуск…",
    "common.verify": "Подтвердить",
    "common.removeFromFavourites": "Убрать из избранного",
    "common.addToFavourites": "Добавить в избранное",
    "common.stickers": "Стикеры",
    "common.retry": "Повторить",
    "common.delete": "Удалить",
    "common.checking": "Проверка…",
    "common.gifs": "GIF",
    "common.dragOrUseArrowKeysTo":
        "Перетащите или используйте клавиши со стрелками, чтобы изменить размер",
    "common.resizePicker": "Изменить размер панели выбора",
    "common.noResults": "Ничего не найдено",
    "common.memberCount":
        "{count, plural, one {# участник} few {# участника} many {# участников} other {# участника}}",
    "common.replyCount":
        "{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Автоматические обновления",
    "aboutSettings.updateOnMetered": "Обновлять на лимитных подключениях",
    "aboutSettings.updateOnMeteredHint":
        "Автозагрузка и через мобильный интернет",
    "aboutSettings.version": "Версия",
    "aboutSettings.currentVersionV": "Текущая версия v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Проверить обновления",
    "aboutSettings.autoUpdateHint":
        "Автоматически скачивать и устанавливать обновления.",
    "aboutSettings.autoUpdateOneTapHint":
        "Автоматически скачивать обновления. Для установки всё ещё нужно одно нажатие.",
    "aboutSettings.updateAvailable": "Доступно обновление",
    "aboutSettings.reloading": "Перезагрузка…",
    "aboutSettings.update": "Обновить",
    "aboutSettings.reloadToUpdate": "Перезагрузить для обновления",
    "aboutSettings.youReOnTheLatestVersion":
        "У вас установлена последняя версия.",
    "aboutSettings.credits": "Благодарности",
    "aboutSettings.creditsMidiInstruments": "MIDI-инструменты",
    "aboutSettings.creditsSoundFont":
        "автор {author}, на основе Phoenix авторства {original}. Лицензия CC BY; переназначено на General MIDI и сжато для Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Инструменты, которых нет в MT-32: {microgm} автора {microgmAuthor} (WTFPL) и {generalUser} автора {generalUserAuthor}.",
    "aboutSettings.installApp": "Установить приложение",
    "aboutSettings.installAppDesc": "Добавить Zam на главный экран или в док",
    "aboutSettings.installIosHint":
        "Нажмите «Поделиться», затем «На экран «Домой»».",
    "aboutSettings.install": "Установить",
    "aboutSettings.troubleshooting": "Устранение неполадок",
    "aboutSettings.clearCacheAndResync":
        "Очистить кэш и синхронизировать заново",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Исправляет пропавшие и зависшие комнаты. Вход сохранится.",
    "aboutSettings.resyncing": "Повторная синхронизация…",
    "aboutSettings.clearCache": "Очистить кэш",
    "aboutSettings.updateCheckFailed": "Не удалось проверить обновления",
    "aboutSettings.downloadFailed": "Не удалось загрузить",
    "aboutSettings.installFailed": "Не удалось установить",
    "aboutSettings.failedToCheckForUpdates": "Не удалось проверить обновления.",
    "aboutSettings.sourceCodeOnGitHub": "Исходный код на GitHub",
    "aboutSettings.pushGatewaySource": "Исходный код push-шлюза (Zygnal)",
    "links.website": "Сайт",
    "links.github": "GitHub",
    "links.downloadApps": "Скачать приложения",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Профиль",
    "accountSettings.yourAvatar": "Ваш аватар",
    "accountSettings.changeAvatar": "Сменить аватар",
    "accountSettings.yourDisplayName": "Ваше отображаемое имя",
    "accountSettings.saved": "Сохранено",
    "accountSettings.account": "Учётная запись",
    "accountSettings.userId": "ID пользователя",
    "accountSettings.homeserver": "Домашний сервер",
    "accountSettings.connection": "Подключение",
    "accountSettings.presence": "Статус присутствия",
    "accountSettings.password": "Пароль",
    "accountSettings.currentPassword": "Текущий пароль",
    "accountSettings.newPassword": "Новый пароль",
    "accountSettings.confirmNewPassword": "Подтвердите новый пароль",
    "accountSettings.signOutAllOtherSessions":
        "Выйти из всех остальных сеансов",
    "accountSettings.changing": "Смена…",
    "accountSettings.changePassword": "Сменить пароль",
    "accountSettings.passwordChanged": "Пароль изменён.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Этот сервер не позволяет менять пароль из этого приложения.",
    "accountSettings.managedByProvider":
        "Пароль, сеансы и учётная запись управляются на странице учётной записи вашего провайдера входа.",
    "accountSettings.manageAccount": "Управление учётной записью",
    "accountSettings.emailPhoneNumbers": "Электронная почта и номера телефонов",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "К этой учётной записи не привязаны адреса электронной почты или номера телефонов.",
    "accountSettings.email": "Электронная почта",
    "accountSettings.phone": "Телефон",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Этот сервер не позволяет управлять ими из этого приложения.",
    "accountSettings.threePidsManagedByProvider":
        "Они управляются на странице учётной записи вашего провайдера входа.",
    "accountSettings.logOut": "Выйти",
    "accountSettings.lastDeviceTitle":
        "Это ваше единственное устройство, на котором выполнен вход",
    "accountSettings.lastDeviceBackedUp":
        "Ваша зашифрованная история сохранена в резервной копии, но после повторного входа для её прочтения понадобится ключ восстановления.",
    "accountSettings.lastDeviceNoBackup":
        "При выходе ключи шифрования, хранящиеся на этом устройстве, будут безвозвратно утеряны. Без резервной копии ключей или другого подтверждённого устройства восстановить историю зашифрованных сообщений будет невозможно.",
    "accountSettings.logOutAnyway": "Всё равно выйти",
    "accountSettings.dangerZone": "Опасная зона",
    "accountSettings.deactivateAccount": "Деактивировать учётную запись…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "Деактивация необратима и не может быть отменена.",
    "accountSettings.eraseMessagesWherePossible":
        "Стереть сообщения, где это возможно",
    "accountSettings.deactivating": "Деактивация…",
    "accountSettings.deactivateAccount2": "Деактивировать учётную запись",
    "accountSettings.avatarUploadFailed": "Не удалось загрузить аватар",
    "accountSettings.failedToRemoveAvatar": "Не удалось удалить аватар",
    "accountSettings.failedToSaveName": "Не удалось сохранить имя",
    "accountSettings.couldNotSetPresence":
        "Не удалось установить статус присутствия",
    "accountSettings.failedToChangePassword": "Не удалось сменить пароль",
    "accountSettings.failedToDeactivateAccount":
        "Не удалось деактивировать учётную запись",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Выйти из {userId}",
    "accountSwitcher.confirm": "Подтвердить",
    "accountSwitcher.signOut2": "Выйти",
    "accountSwitcher.addAccount": "Добавить учётную запись",
    "accountSwitcher.accountMenu": "Меню учётной записи",
    "accountSwitcher.closeAccountMenu": "Закрыть меню учётной записи",
    "accountSwitcher.back": "Назад",
    "accountSwitcher.setYourStatus": "Установить статус",
    "accountSwitcher.setAStatus": "Установить статус",
    "accountSwitcher.editProfile": "Изменить профиль",
    "accountSwitcher.switchAccounts": "Сменить учётную запись",
    "accountSwitcher.couldNotSetPresence":
        "Не удалось установить статус присутствия",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Открыть звонок",
    "activeCallBanner.open": "Открыть",
    "activeCallBanner.ringing": "Вызов…",
    "activeCallBanner.voiceCallInCall": "Голосовой звонок · в звонке: {length}",
    "activeCallBanner.leave": "Выйти",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Выравнивать мои сообщения по правому краю (пузырьки)",
    "appearanceSettings.bubbleAllMessages": "Пузыри для всех сообщений",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Сообщения всех, а не только ваши",
    "appearanceSettings.floatingComposer": "Плавающее поле ввода",
    "appearanceSettings.floatingComposerDesc":
        "Сообщения видны за ним и вокруг него",
    "appearanceSettings.highlightMentions": "Выделять упоминания",
    "appearanceSettings.highlightMentionsDesc":
        "Упоминания, ответы и правила выделения жёлтым",
    "appearanceSettings.showNameColours": "Показывать цвета имён",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Имена в цвете, который выбрал сам человек",
    "appearanceSettings.spaceClickOverview": "Показывать обзор пространства",
    "appearanceSettings.spaceClickOverviewDesc":
        "Вместо открытия последней комнаты",
    "appearanceSettings.hideMutedUnread":
        "Скрывать точки непрочитанного у комнат без звука",
    "appearanceSettings.hideMutedUnreadDesc":
        "Упоминания и отмеченные вами комнаты останутся видны",
    "appearanceSettings.splitHomeDms": "Отделить личные сообщения от главной",
    "appearanceSettings.splitHomeDmsDesc":
        "Отдельная кнопка на панели пространств",
    "appearanceSettings.hideEmptyHome": "Скрывать главную, когда она пуста",
    "appearanceSettings.hideEmptyHomeDesc":
        "Пока все ваши комнаты находятся в пространствах",
    "appearanceSettings.homeAllRooms": "Показывать все чаты на главной",
    "appearanceSettings.homeAllRoomsDesc":
        "Добавляет кнопку # для комнат, не входящих в пространства",
    "appearanceSettings.keepRoomListOpen": "Не закрывать список комнат",
    "appearanceSettings.roomListStyle": "Вид списка комнат",
    "appearanceSettings.roomListStyleHint":
        "Со значками или картинками комнат. Порядок задаётся в меню списка комнат.",
    "appearanceSettings.roomListChannels": "Каналы",
    "appearanceSettings.roomListClassic": "Классический",
    "appearanceSettings.roomListClassicNames": "Классический, без сообщений",
    "appearanceSettings.roomPictureSize": "Размер картинок",
    "appearanceSettings.roomPictureLarge": "Большой",
    "appearanceSettings.roomPictureMedium": "Средний",
    "appearanceSettings.roomPictureSmall": "Маленький",
    "appearanceSettings.donTAutoCloseTheRoom":
        "При смене пространства. Открытие комнаты закроет его.",
    "appearanceSettings.timestamps": "Метки времени",
    "appearanceSettings.timeFormat": "Формат времени",
    "appearanceSettings.dateFormat": "Формат даты",
    "appearanceSettings.customDatePattern": "Свой шаблон даты",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Предпросмотр:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· токены date-fns, например yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Неверный формат - используйте токены date-fns, например yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Всегда показывать полные даты",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "Вместо «Сегодня» и «Вчера»",
    "appearanceSettings.reduceMotion": "Уменьшить анимацию",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "Настройка устройства тоже всегда действует",
    "appearanceSettings.custom": "Свой",
    "appearanceSettings.12Hour": "12-часовой",
    "appearanceSettings.24Hour": "24-часовой",
    "appearanceSettings.language": "Язык",
    "appearanceSettings.layout": "Макет",
    "appearanceSettings.displayLanguage": "Язык интерфейса",
    "appearanceSettings.displayLanguageHint":
        "После смены приложение перезагрузится.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Перенаправление…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Закрыть настройки",
    "appSettings.searchSettings": "Поиск по настройкам…",
    "appSettings.clearSearch": "Очистить поиск",
    "appSettings.searchSettings2": "Поиск по настройкам",
    "appSettings.noSettingsMatch": "Подходящих настроек нет",
    "appSettings.noSettingsMatch2":
        "Нет настроек, подходящих под «{searchQuery}».",
    "appSettings.resultCount":
        "{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Перенаправление…",
    "appShell.notificationAccountNotSignedIn":
        "Это уведомление для {userId}, но этот аккаунт не вошёл на этом устройстве.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Ветка",
    "appShell.noRoomsYet": "Комнат пока нет",
    "appShell.resizeRoomList": "Изменить ширину списка комнат",
    "appShell.createARoomOrStartA":
        "Создайте комнату или начните личный чат, чтобы приступить.",
    "appShell.nothingInHome": "В «Доме» пусто",
    "appShell.allOfYourRoomsLiveIn":
        "Все ваши комнаты находятся в пространствах - откройте одно из них, чтобы их увидеть. Комнаты и личные чаты вне пространств показываются здесь.",
    "appShell.noDmOpen": "Личный чат не открыт",
    "appShell.noDmOpenDesc":
        "Выберите личное сообщение в списке или начните новый.",
    "appShell.openRoomList": "Открыть список комнат",
    "appShell.someone": "Кто-то",
    "appShell.isCalling": "{name} звонит",
    "appShell.incomingCall": "Входящий звонок",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "Автономное хранилище сообщений недоступно в этом сеансе, поэтому история не будет сохранена до следующего раза.",
    "appShell.couldnTSendYourReplyIt":
        "Не удалось отправить ответ. Он сохранён как черновик.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Ваш ответ на уведомление сохранён как черновик",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Ваш сервер перестаёт присылать сообщения заблокированных пользователей, поэтому новые показать нельзя. Чтобы скрыть чьи-то сообщения, но иметь возможность их прочитать, игнорируйте пользователя. Список хранится в вашей учётной записи и действует во всех ваших сеансах.",
    "blockedUsersSettings.youHavenTBlockedAnyone":
        "Вы никого не заблокировали.",
    "blockedUsersSettings.failed": "Не удалось",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Игнорируемые пользователи",
    "ignoredUsers.description":
        "Сообщения игнорируемых пользователей свёрнуты, и любое из них можно показать. Уведомления о них не приходят, а личные чаты и приглашения от них скрыты. Список действует во всех ваших сеансах, но другие приложения могут ничего не скрывать.",
    "ignoredUsers.enabled": "Скрывать игнорируемых пользователей",
    "ignoredUsers.none": "Вы никого не игнорируете.",
    "ignoredUsers.failed":
        "Не удалось изменить список игнорируемых. Попробуйте ещё раз.",
    "ignoredUsers.ignoreFor": "Игнорировать на",
    "ignoredUsers.oneDay": "1 день",
    "ignoredUsers.oneWeek": "1 неделю",
    "ignoredUsers.untilTurnedOff": "Пока я не отключу",
    "ignoredUsers.until": "Игнорируется до {time}",
    "ignoredUsers.messageFrom": "Сообщение игнорируемого пользователя",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# игнорируемое сообщение} few {# игнорируемых сообщения} many {# игнорируемых сообщений} other {# игнорируемого сообщения}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# заблокированное сообщение} few {# заблокированных сообщения} many {# заблокированных сообщений} other {# заблокированного сообщения}}",
    "ignoredUsers.show": "Показать",
    "ignoredUsers.hide": "Скрыть",
    "ignoredUsers.invitesHidden":
        "Приглашения от игнорируемых пользователей. Скрыто: {count}.",
    "ignoredUsers.invitesShown":
        "Показаны приглашения от игнорируемых пользователей.",
    "ignoredUsers.ignoreHint":
        "Сворачивает сообщения этого пользователя. Их можно будет показать.",
    "ignoredUsers.blockHint":
        "Ваш сервер перестанет присылать вам сообщения этого пользователя.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Стикеры этих пользователей скрыты на этом устройстве. Их сообщения остаются видимыми.",
    "hiddenStickerSendersSettings.noneHidden":
        "Вы не скрыли стикеры ни от кого.",
    "hiddenStickerSendersSettings.unhide": "Показать",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Профиль",
    "callParticipantMenu.input": "Ввод",
    "callParticipantMenu.output": "Вывод",
    "callParticipantMenu.opening": "Открытие…",
    "callParticipantMenu.message": "Сообщение",
    "callParticipantMenu.mention": "Упомянуть",
    "callParticipantMenu.userVolume": "Громкость пользователя",
    "callParticipantMenu.soundboardVolume": "Громкость звуковой панели",
    "callParticipantMenu.shareVolume": "Громкость демонстрации",
    "callParticipantMenu.suppressNoise": "Подавлять фоновый шум собеседника",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Не требуется: приложение собеседника уже делает это",
    "callParticipantMenu.hideVideo": "Скрыть видео",
    "callParticipantMenu.muteShare": "Заглушить демонстрацию экрана",
    "callParticipantMenu.kicking": "Исключение…",
    "callParticipantMenu.confirmKick": "Подтвердите исключение: {name}?",
    "callParticipantMenu.kickFromRoom": "Исключить {name} из комнаты",
    "callParticipantMenu.banning": "Блокировка…",
    "callParticipantMenu.confirmBan": "Подтвердите блокировку: {name}?",
    "callParticipantMenu.ban": "Заблокировать {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Не удалось открыть личный чат",
    "callParticipantMenu.couldNotKick": "Не удалось исключить {name}",
    "callParticipantMenu.couldNotBan": "Не удалось заблокировать {name}",
    "callParticipantMenu.disconnectFromVoice": "Отключить от голосового канала",
    "callParticipantMenu.disconnecting": "Отключение…",
    "callParticipantMenu.confirmDisconnect":
        "Подтвердить отключение {name} от голосового канала?",
    "callParticipantMenu.couldNotDisconnect": "Не удалось отключить {name}",
    "callKick.notPermitted":
        "Вы не можете отключить этого участника от голосового канала",
    "callKick.removedFromVoice": "{name} отключил вас от голосового канала",
    "callKick.removedByServer": "Вас отключили от звонка",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Сквозное шифрование: видеть и слышать этот звонок могут только его участники.",
    "callEncryption.encryptedShort": "Зашифровано",
    "callEncryption.partial":
        "Сквозное шифрование, кроме {names}: их приложение отправляет аудио и видео без шифрования. Вы слышите и видите их, но они не слышат и не видят вас, пока их приложение не будет поддерживать зашифрованные звонки.",
    "callEncryption.partialShort": "Частично зашифровано",
    "callEncryption.notEncrypted":
        "Нет сквозного шифрования: сервер звонков может видеть и слышать этот звонок. Звонки в зашифрованных комнатах шифруются.",
    "callPopout.blocked":
        "Не удалось открыть окно вынесенного звонка. Разрешите всплывающие окна для этого сайта и попробуйте снова.",
    "callPopout.bringBack": "Вернуть",
    "callPopout.focusWindow": "Показать окно",
    "callPopout.inOtherWindow": "Этот звонок открыт в отдельном окне.",
    "callPopout.popOut": "Вынести звонок в окно",
    "callPopout.returnToMain": "Вернуть в главное окно",
    "callPopout.windowTitle": "{room} (звонок)",
    "callView.ringing": "Вызов…",
    "callView.openChat": "Открыть чат",
    "callView.noOneIsInThisCall": "В этом звонке никого нет",
    "callView.backToGrid": "Назад к сетке",
    "callView.widgets": "Виджеты",
    "callView.noWidgets": "В этой комнате нет виджетов.",
    "callView.openWidgetInCall": "Открыть {widget} в звонке",
    "callView.closeWidgetInCall": "Закрыть {widget} в звонке",
    "callView.focusWidget": "Показать {widget}",
    "callView.closeWidget": "Закрыть виджет",
    "callView.widgetInMainWindow": "Открыть в главном окне",
    "callView.widgetInCall": "Открыт в звонке",
    "callView.openInCall": "Открыть в звонке",
    "callView.showWidgetHere": "Показать здесь вместо",
    "callView.screenShareQuality": "Качество демонстрации экрана",
    "callView.optionsFor": "Параметры для {name}",
    "callView.muted": "Микрофон выключен",
    "callView.deafened": "Звук отключён",
    "callView.mutedForYou": "Заглушён для вас",
    "callView.deviceCountPill": "Устройств: {count}",
    "callView.thisDevice": "Это устройство",
    "callView.enableAudio": "Включить звук",
    "callView.onHold": "На удержании, пока идёт другой звонок",
    "callView.resume": "Продолжить",
    "callView.speakerOn": "Включить громкую связь",
    "callView.speakerOff": "Выключить громкую связь",
    "callView.unmute": "Включить микрофон",
    "callView.undeafen": "Включить звук",
    "callView.deafen": "Отключить звук",
    "callView.disconnect": "Отключиться",
    "callView.joinCall": "Присоединиться к звонку",
    "callView.muteShareAudio": "Выключить звук демонстрации",
    "callView.unmuteShareAudio": "Включить звук демонстрации",
    "callView.you": "Вы",
    "callView.sScreen": "Экран пользователя {name}",
    "callView.yourScreen": "Ваш экран",
    "callView.exitSpotlightFor": "Выйти из режима «в центре внимания»: {label}",
    "callView.spotlight": "Выделить: {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Создать опрос",
    "createPollDialog.create": "Создать",
    "createPollDialog.hideResultsUntilClosed":
        "Скрывать результаты до закрытия опроса",
    "createPollDialog.question": "Вопрос",
    "createPollDialog.askSomething": "Задайте вопрос…",
    "createPollDialog.options": "Варианты",
    "createPollDialog.option": "Вариант {value}",
    "createPollDialog.removeOption": "Удалить вариант",
    "createPollDialog.addOption": "+ Добавить вариант",
    "createPollDialog.allowSelectingMultipleOptions":
        "Разрешить выбор нескольких вариантов",
    "createPollDialog.creating": "Создание…",
    "createPollDialog.failedToCreatePoll": "Не удалось создать опрос",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "Шифрование на этом устройстве отключено из-за нехватки места: зашифрованные сообщения нельзя ни прочитать, ни отправить. Освободите место и повторите попытку.",
    "cryptoUnavailableBanner.offLocked":
        "Шифрование на этом устройстве отключено, потому что его ключи всё ещё использовались уведомлением: зашифрованные сообщения нельзя ни прочитать, ни отправить.",
    "cryptoUnavailableBanner.offOther":
        "Шифрование на этом устройстве отключено: зашифрованные сообщения нельзя ни прочитать, ни отправить, а его ключи шифрования не были опубликованы.",
    "cryptoUnavailableBanner.tryAgain": "Повторить",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Сначала освободите место",
    "cryptoUnavailableBanner.syncPaused":
        "Не удалось запустить шифрование, поэтому этот сеанс прекратил синхронизацию, чтобы сохранить ключи шифрования, которые вам присылают другие. Перезагрузите, чтобы повторить.",
    "cryptoUnavailableBanner.syncPaused.app":
        "Не удалось запустить шифрование, поэтому этот сеанс прекратил синхронизацию, чтобы сохранить ключи шифрования, которые вам присылают другие. Перезапустите Zam, чтобы повторить.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Скрыть предупреждение о шифровании",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Звуковая панель",
    "soundboard.yourVolume": "Громкость ваших звуков",
    "soundboard.empty":
        "Звуков пока нет. Добавьте их в разделе «Настройки», «Эмодзи» или в настройках комнаты.",
    "soundboard.sendFailed": "Не удалось отправить этот звук в звонок.",
    "soundboard.add": "Добавить звук",
    "soundboard.emoji": "Эмодзи",
    "soundboard.noEmoji": "Без эмодзи",
    "soundboard.clearEmoji": "Убрать эмодзи",
    "soundboard.editEmoji": "Изменить эмодзи",
    "soundboard.emojiFailed": "Не удалось сохранить это эмодзи.",
    "soundboard.limits": "Аудиофайлы до {seconds} с и {kb} КБ.",
    "soundboard.pack": "Набор",
    "soundboard.newPack": "Новый набор",
    "soundboard.packName": "Название набора",
    "soundboard.enterAPackName": "Введите название набора.",
    "soundboard.name": "Название звука",
    "soundboard.uploadFailed": "Не удалось загрузить звук.",
    "soundboard.removeFailed": "Не удалось удалить.",
    "soundboard.previewFailed": "Не удалось воспроизвести этот звук.",
    "soundboard.preview": "Прослушать",
    "soundboard.remove": "Удалить звук",
    "soundboard.notFound": "Этого звука больше нет в наборе.",
    "soundboard.noSounds": "В этом наборе нет звуков",
    "soundboard.deletePack": "Удалить набор",
    "soundboard.deletePackDetail": "Набор и все его звуки будут удалены.",
    "soundboard.normalizeTitle": "Выровнять громкость «{name}»?",
    "soundboard.normalizeDetail":
        "Звуки, которые отличаются от целевой громкости на 1 дБ и больше, будут перекодированы. Качество может немного снизиться.",
    "soundboard.inheritedFrom": "Из: {sourceName}",
    "soundboard.addToMine": "Добавить в мои",
    "soundboard.useEverywhere": "Использовать в каждом звонке",
    "soundboard.usedEverywhere": "В каждом звонке",
    "soundboard.useEverywhereHint":
        "Предлагать этот набор в ваших звонках во всех комнатах, а не только в этой.",
    "soundboard.globalFailed":
        "Не удалось изменить, где предлагается этот набор.",
    "soundboard.addedToYours":
        "{count, plural, one {Добавлен # звук в ваш набор.} few {Добавлено # звука в ваш набор.} many {Добавлено # звуков в ваш набор.} other {Добавлено # звука в ваш набор.}}",
    "soundboard.heardInCall": "Звучали в этом звонке",
    "soundboard.addToMySoundboard": "Добавить в мою звуковую панель",
    "soundboard.addToMineNamed": "Добавить {name} в мою звуковую панель",
    "soundboard.copyFailed": "Не удалось добавить звук.",
    "soundboard.joinSoundFailed": "Не удалось сохранить звук входа.",
    "soundboard.alreadyYours": "Уже в вашем наборе.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Используйте от 1 до 100 букв, цифр, дефисов или подчёркиваний (A-Z, 0-9). Пробелы заменяются подчёркиваниями.",
    "soundboard.noPermission":
        "Вы не можете редактировать звуки в этой комнате.",
    "soundboard.notAudio": "Это не аудиофайл.",
    "soundboard.tooBig": "Файл слишком большой.",
    "soundboard.tooLong": "Звуки могут быть не длиннее {seconds} с.",
    "soundboard.unreadable": "Не удалось прочитать этот аудиофайл.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Выбрать изображение",
    "packUpload.chooseSound": "Выбрать звук",
    "packUpload.stop": "Остановить",
    "packUpload.notAnImage":
        "Этот файл не изображение. Выберите изображение или видео не длиннее 20 секунд и не больше 8 МБ.",
    "packUpload.imageHint":
        "Для чёткой картинки берите не меньше 128×128 пикселей для эмодзи и 512×512 для стикеров. Эмодзи и стикеры не шифруются даже в зашифрованных комнатах, поэтому ваш сервер их видит.",
    "packUpload.failed": "Не удалось добавить файл.",
    "packUpload.volume": "Громкость",
    "packUpload.normalize": "Нормализовать",
    "packUpload.clipping":
        "На этой громкости звук будет искажаться. Уменьшите её, чтобы избежать искажений.",
    "soundboard.normalize": "Выровнять громкость",
    "soundboard.normalizeProgress": "Выровнено {done} из {total}",
    "soundboard.normalizeStop": "Остановить",
    "soundboard.normalizeDone":
        "Выровнено: {changed}, пропущено: {skipped}, с ошибкой: {failed}.",
    "soundboard.normalizeStopped":
        "Остановлено. Выровнено: {changed}, пропущено: {skipped}, с ошибкой: {failed}.",
    "soundboard.normalizeFailed": "Не удалось сохранить выровненные звуки.",
    "customPackSettings.add": "Добавить: {singular}",
    "customPackSettings.shortcode": "короткий код",
    "customPackSettings.sticker": "Стикер",
    "customPackSettings.remove": "Удалить: {toLowerCase}",
    "customPackSettings.removeDetail":
        "В уже отправленных сообщениях оно останется.",
    "customPackSettings.image": "Изображение",
    "customPackSettings.chooseAtLeastOneUsage":
        "Выберите хотя бы одно применение.",
    "customPackSettings.failedToRemove": "Не удалось удалить: {singular}",
    "customPackSettings.failedToUpdateUsage": "Не удалось обновить применение",
    "customPackSettings.noCustomImages": "Нет своих изображений",
    "customPackSettings.noCustomEmojis": "Нет своих эмодзи",
    "customPackSettings.noCustomStickers": "Нет своих стикеров",
    "customPackSettings.stagedPreview": "Превью выбранного изображения",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(пусто)",
    "debugEventItem.redacted": "УДАЛЕНО",
    "debugEventItem.id": "id: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "ПАНЕЛЬ ОТЛАДКИ",
    "debugPanel.sync": "Синхронизация:",
    "debugPanel.refresh": "↻ обновить",
    "debugPanel.copied": "скопировано",
    "debugPanel.copy": "⧉ копировать",
    "debugPanel.unreadState": "СОСТОЯНИЕ НЕПРОЧИТАННОГО",
    "debugPanel.unread": "непрочитано:",
    "debugPanel.highlight": "выделено:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx в ленте:",
    "debugPanel.noReceipt": "нет отметки",
    "debugPanel.n1NotInWindow": "-1 (не в окне!)",
    "debugPanel.events": "/ событий: {totalEvents}",
    "debugPanel.lastEventSender": "отправитель последнего события:",
    "debugPanel.me": "(я:",
    "debugPanel.notificationEventsAfterReadMarker":
        "события с уведомлением после маркера прочтения:",
    "debugPanel.from": "[{formatTs}] {getType} от {value} - {msgPreview}",
    "debugPanel.pushRules": "ПРАВИЛА УВЕДОМЛЕНИЙ",
    "debugPanel.default": "(по умолчанию)",
    "debugPanel.actions": "действия: {stringify}",
    "debugPanel.conditions": "условия: {stringify}",
    "debugPanel.noPushRulesFound": "правила уведомлений не найдены",
    "debugPanel.readReceiptsEventsWithReceipts":
        "ОТМЕТКИ О ПРОЧТЕНИИ (событий с отметками: {length})",
    "debugPanel.noReceipts": "нет отметок",
    "debugPanel.urlPreviewInspector": "ИНСПЕКТОР ПРЕДПРОСМОТРА ССЫЛОК",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "СООБЩЕНИЯ В ХРАНИЛИЩЕ ({length}) - то, что показывает интерфейс",
    "debugPanel.redacted": "УДАЛЕНО",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "пусто",
    "debugPanel.pendingEvents": "ОЖИДАЮЩИЕ СОБЫТИЯ ({length})",
    "debugPanel.rawTimelineEvents": "НЕОБРАБОТАННАЯ ЛЕНТА (событий: {length})",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Аппаратное ускорение",
    "gpuDebug.hardwareAccelerationHint":
        "Выключите, если видео чёрное. Нужен перезапуск.",
    "gpuDebug.gameAuto": "Перезапускаться без GPU, если из-за игры он падает",
    "gpuDebug.gameAutoHint":
        "Если игра занимает память GPU и графика Zam постоянно падает, Zam перезапускается без аппаратного ускорения до закрытия игры. В следующий раз он перезапустится сразу после запуска этой игры. Требуется определение игр в Настройки > Общие. Ждёт окончания звонка.",
    "gpuDebug.gameAutoBlind":
        "Zam не видит ваши игры: включите определение игр в Настройки > Общие и разрешите запрошенный доступ.",
    "gpuDebug.gameAutoActive": "Работа без GPU до закрытия игры.",
    "gpuDebug.nvidiaVideo": "Декодирование видео на NVIDIA",
    "gpuDebug.nvidiaVideoHint":
        "Авто использует Vulkan, кроме Wayland, где выключено",
    "gpuDebug.nvidiaVideoActive": "Сейчас используется.",
    "gpuDebug.nvidiaVideoInactive": "Сейчас не используется.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam вернулся к пути через GL после сбоя процесса GPU. Выберите Vulkan, чтобы попробовать снова.",
    "gpuDebug.nvidiaVideoAuto": "Автоматически",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Выключено",
    "gpuDebug.restartToApply":
        "Перезапустите Zam, чтобы применить это изменение.",
    "gpuDebug.restart": "Перезапустить",
    "gpuDebug.videoDecoding": "Декодирование видео",
    "gpuDebug.decodeHardware": "Аппаратное",
    "gpuDebug.decodeSoftware": "Программное",
    "gpuDebug.decodeUnsupported": "Не поддерживается",
    "gpuDebug.videoEncode": "Аппаратное кодирование видео",
    "gpuDebug.videoEncodeHint":
        "Выключите, если у других картинка искажена. Нужен перезапуск.",
    "gpuDebug.videoEncodeCrashed":
        "Выключено автоматически, потому что графический драйвер упал во время кодирования. Включится снова после обновления драйвера, или включите вручную, чтобы попробовать ещё раз.",
    "gpuDebug.videoEncoding": "Кодирование видео",
    "gpuDebug.videoEncodingHint":
        "В звонках отправляется кодек, выбранный в разделе «Голос и видео» (по умолчанию H.264). Панель статистики звонка показывает, какой кодировщик используется в звонке.",
    "gpuDebug.memoryReport": "Отчёт о памяти",
    "gpuDebug.memoryReportHint":
        "Показывает, сколько памяти используют процессы Zam, включая видеопамять в процессе GPU, и чем она занята. Измеряйте, когда на экране видна проблема, затем скопируйте отчёт в сообщение об ошибке.",
    "gpuDebug.repaint": "Перерисовать",
    "gpuDebug.repaintHint":
        "Перерисовывает окно, если что-то не так. Звонки продолжатся.",
    "gpuDebug.memoryMeasure": "Измерить",
    "gpuDebug.memoryMeasuring": "Измерение…",
    "gpuDebug.memoryRecord": "Записывать память во времени",
    "gpuDebug.memoryRecordHint":
        "Работает и при закрытых настройках. Сохраняет CSV.",
    "gpuDebug.memoryRecordInterval": "Интервал",
    "gpuDebug.memoryRecordEvery": "Каждые {seconds} с",
    "gpuDebug.memoryRecordStart": "Записать",
    "gpuDebug.memoryRecordStop": "Остановить",
    "gpuDebug.memoryRecordStatus": "Замеров: {count} за {elapsed}",
    "gpuDebug.memoryRecordCsv": "Сохранить CSV",
    "gpuDebug.encodeTest": "Запустить тест кодирования H.264",
    "gpuDebug.encodeTestHint":
        "Кодирует по 60 кадров каждого размера так же, как это делает звонок. Аппаратное кодирование должно быть заметно быстрее программного на кадр.",
    "gpuDebug.encodeTestRejected": "Отклонено кодировщиком",
    "gpuDebug.encodeTestResult": "Фрагментов: {chunks}, {ms} мс на кадр",
    "gpuDebug.skiaGraphite": "Рендерер Skia Graphite (экспериментально)",
    "gpuDebug.skiaGraphiteHint":
        "Выключите, если окно мерцает. Нужен перезапуск.",
    "gpuDebug.skiaGraphiteFailed":
        "Выключено автоматически, потому что не удалось запуститься или произошёл сбой процесса GPU. Включите снова, чтобы повторить.",
    "gpuDebug.nvidiaEncode": "Кодирование видео на NVIDIA (экспериментально)",
    "gpuDebug.nvidiaEncodeHint":
        "Звонки и показ экрана H.264 через NVENC. Нужен перезапуск.",
    "gpuDebug.featureStatus": "Состояние функций",
    "gpuDebug.details": "Подробности",
    "gpuExperiments.title": "Эксперименты с GPU",
    "gpuExperiments.intro":
        "Для проверки проблем с видео. Изменения вступают в силу после перезапуска. Если Zam не проработает 15 секунд, при следующем запуске они не применятся.",
    "gpuExperiments.paused":
        "Последний запуск с этими параметрами не удался, поэтому они отключены. Измените любой, чтобы попробовать снова.",
    "gpuExperiments.driver": "Видеодрайвер и слой Vulkan",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Журналы",
    "gpuExperiments.on": "Вкл.",
    "gpuExperiments.test": "Проверить воспроизведение видео",
    "gpuExperiments.testHint":
        "Воспроизводит пять коротких роликов и проверяет картинку. В каждом должны быть красная, зелёная и синяя полосы.",
    "gpuExperiments.run": "Запустить",
    "gpuExperiments.testing": "Проверка…",
    "gpuExperiments.report": "Отчёт",
    "gpuExperiments.reportHint":
        "Результаты, сведения о GPU, параметры и журнал одним текстом. В нём могут быть имена серверов.",
    "gpuExperiments.tenBitHint":
        "nv12: 8-битные кадры (по умолчанию на NVIDIA). p010: полные 10 бит. relabel: 8-битные кадры под видом 10-битных. off: без 10-битного видео на GPU.",
    "gpuExperiments.sandboxHint":
        "Менее безопасно. Только для быстрой проверки.",
    "gpuExperiments.keepAfterCrash": "Оставлять Vulkan после сбоев",
    "gpuExperiments.keepAfterCrashHint":
        "Иначе после двух сбоев GPU во время видео Zam вернётся к GL.",
    "gpuExperiments.log": "Сохранять вывод в журнал",
    "gpuExperiments.logHint": "Включайте вместе с журналами ниже.",
    "gpuExperiments.allLogs": "Включить все журналы",
    "gpuExperiments.showLog": "Показать журнал",
    "gpuExperiments.clearLog": "Очистить журнал",
    "gpuExperiments.logEmpty": "Журнал пуст.",
    "gpuExperiments.extraEnv": "Дополнительные переменные среды",
    "gpuExperiments.extraEnvHint":
        "ИМЯ=значение через пробел. Принимаются только NVD_, ZAM_VK_, __GL_ и некоторые другие.",
    "gpuExperiments.extraFeatures": "Дополнительные функции Chromium",
    "gpuExperiments.extraDisabledFeatures": "Отключаемые функции Chromium",
    "gpuExperiments.extraSwitches": "Дополнительные ключи Chromium",
    "gpuExperiments.extraSwitchesHint":
        "Через пробел. Принимаются только ключи графики и видео.",
    "gpuExperiments.reset": "Сбросить всё",
    "settingsNav.keybinds": "Горячие клавиши",
    "settingsSearch.spaceClickOverview":
        "Показывать обзор пространства вместо открытия комнаты",
    "settingsSearch.keyboardShortcuts": "Сочетания клавиш",
    "keybinds.intro":
        "Нажмите на сочетание, чтобы изменить его, затем нажмите новые клавиши. Сочетания работают, пока Zam в фокусе. Для «рации» и «выключения по нажатию» можно использовать боковую кнопку мыши или одну клавишу-модификатор.",
    "keybinds.resetAll": "Сбросить все",
    "keybinds.removedFrom": "Эти клавиши сняты с: {actions}",
    "keybinds.changeFor": "Изменить сочетание для действия «{action}»",
    "keybinds.pressKey": "Нажмите клавиши… (Esc - отмена)",
    "keybinds.pressKeyOrButton":
        "Нажмите клавишу или кнопку мыши… (Esc - отмена)",
    "keybinds.notSet": "Не задано",
    "keybinds.clear": "Удалить сочетание",
    "keybinds.clearFor": "Удалить сочетание для действия «{action}»",
    "keybinds.reset": "Сбросить по умолчанию",
    "keybinds.resetFor": "Сбросить «{action}» на значение по умолчанию",
    "keybinds.pushToTalkHint":
        "Назначение клавиши включает режим «рации»: в звонках микрофон передаёт звук, только пока клавиша зажата.",
    "keybinds.pushToMuteHint": "Микрофон выключен, пока это сочетание зажато.",
    "keybinds.navigateBackHint": "Кнопка «Назад» на мыши делает то же самое.",
    "keybinds.navigateForwardHint":
        "Кнопка «Вперёд» на мыши делает то же самое.",
    "keybinds.globalVoice": "Работать, когда Zam не в фокусе",
    "keybinds.globalVoiceHint":
        "Клавиши голоса и режима стримера работают и в других программах",
    "keybinds.globalWayland":
        "Здесь недоступно: этот рабочий стол Wayland не предоставляет приложениям глобальные сочетания клавиш (портал GlobalShortcuts), поэтому голосовые сочетания работают, только пока Zam в фокусе.",
    "keybinds.globalPermission":
        "Сначала это нужно разрешить в macOS: включите Zam в разделе «Системные настройки» > «Конфиденциальность и безопасность» > «Универсальный доступ», затем вернитесь в Zam.",
    "keybinds.globalOpenSettings": "Открыть системные настройки",
    "keybinds.globalError":
        "Zam не смог начать отслеживать клавиши в других приложениях ({error}). Голосовые сочетания работают, пока Zam в фокусе.",
    "keybinds.globalPortalHint":
        "Работает в других программах. Система может попросить подтвердить клавиши.",
    "keybinds.globalPortalAssigned":
        "Клавиши, назначенные вашим рабочим столом:",
    "keybinds.globalPortalMouse":
        "Кнопки мыши нельзя сделать сочетаниями рабочего стола: выберите для них клавишу в настройках рабочего стола.",
    "keybinds.globalPortalConfigure": "Изменить в системных настройках",
    "keybinds.globalPortalError":
        "Рабочий стол не настроил сочетания клавиш ({error}). Выключите и снова включите это, чтобы повторить.",
    "keybinds.helpTitle": "Сочетания клавиш",
    "keybinds.customize": "Настроить",
    "keybinds.category.navigation": "Навигация",
    "keybinds.category.chat": "Чат",
    "keybinds.category.voice": "Голос и звонки",
    "keybinds.category.app": "Приложение",
    "keybinds.category.plugins": "Плагины",
    "keybinds.action.quickSwitcher": "Быстрый переход",
    "keybinds.action.prevChannel": "Предыдущий канал",
    "keybinds.action.nextChannel": "Следующий канал",
    "keybinds.action.prevUnreadChannel": "Предыдущий непрочитанный канал",
    "keybinds.action.nextUnreadChannel": "Следующий непрочитанный канал",
    "keybinds.action.prevMentionChannel": "Предыдущий канал с упоминаниями",
    "keybinds.action.nextMentionChannel": "Следующий канал с упоминаниями",
    "keybinds.action.prevServer": "Предыдущее пространство",
    "keybinds.action.nextServer": "Следующее пространство",
    "keybinds.action.goToHome": "Перейти на главную",
    "keybinds.action.goToSpace": "Перейти в пространство {n}",
    "keybinds.action.navigateBack": "Назад",
    "keybinds.action.navigateForward": "Вперёд",
    "keybinds.action.previousTextChannel": "Вернуться к предыдущему каналу",
    "keybinds.action.returnToCall": "Вернуться к звонку",
    "keybinds.action.markChannelRead": "Отметить канал прочитанным",
    "keybinds.action.markServerRead": "Отметить пространство прочитанным",
    "keybinds.action.jumpToOldestUnread":
        "Перейти к самому старому непрочитанному сообщению",
    "keybinds.action.emojiPicker": "Выбор эмодзи",
    "keybinds.action.gifPicker": "Выбор GIF",
    "keybinds.action.stickerPicker": "Выбор стикеров",
    "keybinds.action.uploadFile": "Загрузить файл",
    "keybinds.action.search": "Поиск",
    "keybinds.action.togglePins": "Закреплённые сообщения",
    "keybinds.action.toggleInbox": "Входящие уведомления",
    "keybinds.action.toggleMembers": "Список участников",
    "keybinds.action.toggleMute": "Переключить микрофон",
    "keybinds.action.toggleDeafen": "Переключить звук",
    "keybinds.action.pushToTalk": "Рация",
    "keybinds.action.pushToMute": "Выключение микрофона по нажатию",
    "keybinds.action.answerCall": "Ответить на входящий звонок",
    "keybinds.action.declineCall": "Отклонить входящий звонок",
    "keybinds.action.startCall":
        "Начать звонок или присоединиться к нему в этой комнате",
    "keybinds.action.toggleCamera": "Переключить камеру",
    "keybinds.action.toggleScreenShare": "Переключить демонстрацию экрана",
    "keybinds.action.leaveCall": "Выйти из звонка",
    "keybinds.action.openSettings": "Открыть настройки",
    "keybinds.action.createDm": "Новый личный чат",
    "draftDm.intro": "Это начало вашей личной переписки с {name}.",
    "draftDm.lazyNote":
        "Ничего не создаётся, пока вы не отправите первое сообщение. Тогда {name} получит приглашение.",
    "draftDm.placeholder": "Сообщение для {name}",
    "draftDm.send": "Отправить",
    "draftDm.starting": "Начало разговора...",
    "draftDm.encrypted": "Будет использоваться сквозное шифрование",
    "draftDm.discard": "Отбросить черновик",
    "draftDm.couldNotStart": "Не удалось начать разговор",
    "keybinds.action.createOrJoinSpace":
        "Создать пространство или присоединиться к нему",
    "keybinds.action.shortcutsHelp": "Показать сочетания клавиш",
    "keybinds.action.toggleDebug": "Показать или скрыть панель отладки",
    "keybinds.action.toggleStreamerMode": "Переключить режим стримера",
    "quickSwitcher.title": "Куда хотите перейти?",
    "quickSwitcher.placeholder":
        "Поиск по комнатам, личным чатам и пространствам",
    "quickSwitcher.recentAndUnread": "Недавние и непрочитанные",
    "quickSwitcher.noResults": "Совпадений нет",
    "quickSwitcher.mentioned": "Упоминание",
    "quickSwitcher.space": "Пространство",
    "quickSwitcher.home": "Дом",
    "quickSwitcher.hint": "↑↓ - перемещение, Enter - открыть, Esc - закрыть",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Для разработчиков",
    "debugSettings.showAllEvents": "Показывать все события",
    "debugSettings.orderHints": "Подсказки порядка сообщений",
    "debugSettings.orderHintsHint":
        "Порядок по последнему увиденному отправителем, а не по серверу",
    "debugSettings.disableGallerySend": "Не отправлять галереи",
    "debugSettings.disableGallerySendHint":
        "Отправлять файлы по отдельности, а не галереей (MSC4274)",
    "debugSettings.preUploadAttachments": "Загружать вложения до отправки",
    "debugSettings.preUploadAttachmentsHint":
        "Быстрее отправка. Удалённые файлы тоже расходуют лимит.",
    "debugSettings.lowMemoryDecoding": "Экономное декодирование фото",
    "debugSettings.lowMemoryDecodingHint":
        "Зашифрованные фото декодируются по одному. Меньше памяти, но медленнее.",
    "debugSettings.matrixUriRoomLinks": "Ссылки на комнаты как URI matrix:",
    "debugSettings.matrixUriRoomLinksHint":
        "Вместо matrix.to. Некоторые клиенты их не открывают.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Системное меню сообщений на компьютере",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "Правый клик открывает системное меню вместо меню Zam",
    "debugSettings.imageMaxMegabytes": "Максимальный размер изображения (МБ)",
    "debugSettings.imageMaxMegabytesHint":
        "Более крупные изображения не загружаются, вместо них показывается карточка для скачивания. 0 = без ограничения.",
    "debugSettings.imageMaxMegapixels":
        "Максимальное разрешение изображения (мегапиксели)",
    "debugSettings.imageMaxMegapixelsHint":
        "Изображения с большим числом пикселей не загружаются, вместо них показывается карточка для скачивания. 0 = без ограничения.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Ваш домашний сервер не поддерживает sticky-события.",
    "debugSettings.stickyCallMembership": "Sticky-участие в звонках",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Клиенты, читающие только состояние комнаты, вас не увидят.",
    "debugSettings.indexSync": "Синхронизация индекса сообщений",
    "debugSettings.indexSyncHint":
        "Записи поискового индекса обмениваются с вашими другими подтверждёнными сеансами. На обоих сеансах должна быть эта версия. Сеансы: подходящие / подтверждённые / все. Фрагменты: отправлено / получено.",
    "debugSettings.indexSyncOff":
        "Синхронизация индекса не работает: нужно включить индексацию зашифрованных комнат.",
    "debugSettings.indexSyncNow": "Синхронизировать сейчас",
    "debugSettings.indexSyncNever": "никогда",
    "debugSettings.searchIndex": "Поисковый индекс",
    "debugSettings.searchIndexHint":
        "Проиндексировать сейчас всю историю каждой зашифрованной комнаты на этом устройстве, а не медленно в фоне. Во время работы использует сеть и хранилище.",
    "debugSettings.searchIndexBuild": "Построить полный индекс сейчас",
    "debugSettings.searchIndexCancel": "Отмена",
    "debugSettings.searchIndexBar": "Прогресс полного индекса",
    "debugSettings.searchIndexProgress":
        "Готово комнат: {done} из {total}, добавлено сообщений: {messages}",
    "debugSettings.searchIndexPages": "Загружено страниц: {pages}",
    "debugSettings.searchIndexCurrentRoom": "Индексируется: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Догоняем недавние сообщения в {room}",
    "debugSettings.searchIndexHistoryRoom": "Индексация {room}, до {date}",
    "debugSettings.searchIndexStartRoom":
        "Индексация {room}, достигнуто первое сообщение",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# комната завершилась с ошибкой и будет повторена позже} few {# комнаты завершились с ошибкой и будут повторены позже} many {# комнат завершились с ошибкой и будут повторены позже} other {# комнаты завершились с ошибкой и будут повторены позже}}",
    "debugSettings.searchIndexWaitingSync": "Ожидание синхронизации",
    "debugSettings.searchIndexComplete":
        "Готово: все зашифрованные комнаты проиндексированы.",
    "debugSettings.searchIndexPartial":
        "Готово, но {failed} комнат ещё не обработаны. Фоновый процесс повторит попытку.",
    "debugSettings.searchIndexStorage":
        "Остановлено: хранилище почти заполнено.",
    "debugSettings.prefetchTitle": "Фоновая загрузка (Android)",
    "debugSettings.prefetchHint":
        "Загружает зашифрованные страницы истории в фоне, пока приложение не на переднем плане. Они остаются зашифрованными, пока индекс их не прочитает.",
    "debugSettings.prefetchPages": "Страниц в очереди",
    "debugSettings.prefetchSize": "Размер",
    "debugSettings.prefetchRooms": "Комнаты",
    "debugSettings.prefetchLastRun": "Последний запуск",
    "debugSettings.prefetchLastResult": "Последний результат",
    "debugSettings.prefetchLastError": "Последняя ошибка",
    "debugSettings.prefetchRefresh": "Обновить",
    "debugSettings.searchIndexAborted": "Отменено.",
    "debugSettings.searchIndexUnavailable":
        "Остановлено: индекс не работает на этом устройстве.",
    "debugSettings.searchIndexDisabled":
        "Сначала включите индексирование зашифрованных комнат в настройках конфиденциальности.",
    "debugSettings.searchIndexNotRunning":
        "Индекс сейчас не работает. Он запустится, когда приложение загрузится.",
    "debugSettings.indexSyncSessions": "Сеансы",
    "debugSettings.indexSyncAsked": "Запрошено",
    "debugSettings.indexSyncRoomsMissing": "Комнаты с пробелами",
    "debugSettings.indexSyncRequestsReceived": "Получено запросов",
    "debugSettings.indexSyncChunks": "Фрагменты",
    "debugSettings.indexSyncMerged": "Объединено записей",
    "debugSettings.indexSyncRedactions": "Синхронизировано удалений",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Показывать в ленте чата каждое событие временной шкалы Matrix.",
    "debugSettings.ignoreCodecSupport":
        "Игнорировать заявленную поддержку кодеков",
    "debugSettings.ignoreCodecSupportHint":
        "Отправлять выбранный кодек, даже если другие его не воспроизведут",
    "debugSettings.h264ProfileFix": "Исправление профиля H.264 на GPU",
    "debugSettings.h264ProfileFixHint":
        "Оставлять H.264 на GPU, если сервер просит Constrained Baseline",
    "debugSettings.voiceProcessing": "Обработка голоса",
    "debugSettings.pauseGate": "Шумовой гейт для пауз",
    "debugSettings.pauseGateHint":
        "Паузы тише на 20 дБ. Может срезать тихое начало слов.",
    "debugSettings.noiseAttenuationLimit": "Предел шумоподавления: {value} дБ",
    "debugSettings.noiseAttenuationLimitHint":
        "Для DeepFilterNet3 и DPDFNet. 100 без ограничений (обычно {value}).",
    "debugSettings.soundboardInterval": "Интервал звуковой панели: {value} мс",
    "debugSettings.soundboardIntervalHint":
        "Более частые звуки одного человека игнорируются (обычно 250)",
    "debugSettings.syncStatus": "Состояние синхронизации",
    "debugSettings.clientLogs": "Журналы клиента",
    "debugSettings.clientLogsHint":
        "Всё, что приложение записало в журнал с момента запуска, без токенов, паролей и ключей. Приложите это, когда сообщаете об ошибке.",
    "debugSettings.copyLogs": "Копировать журналы",
    "debugSettings.saveLogs": "Сохранить журналы",
    "debugSettings.clientLogsCopyFailed": "Не удалось скопировать журналы",
    "debugSettings.clientLogsSaveFailed": "Не удалось сохранить журналы",
    "debugSettings.webViewDebugging": "Отладка WebView",
    "debugSettings.webViewDebuggingHint":
        "Отладка по USB через chrome://inspect. Сохраняется после перезапуска.",
    "debugSettings.syncLog": "Журнал синхронизации",
    "debugSettings.syncLogEmpty":
        "Пока ничего не записано. Здесь появятся перезапуски, неудавшиеся запросы и сбросы временной шкалы.",
    "debugSettings.refresh": "Обновить",
    "debugSettings.copied": "Скопировано",
    "debugSettings.startupTiming": "Время запуска",
    "debugSettings.startupTimingHint":
        "Время от загрузки страницы до каждого шага запуска. Скопируйте, чтобы поделиться.",
    "debugSettings.startupTimingEmpty": "Шаги запуска ещё не записаны.",
    "debugSettings.startupTimingRow": "+{dt} мс (в {at} мс)",
    "debugSettings.copyTiming": "Копировать время",
    "debugSettings.useSlidingSync": "Использовать sliding sync",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Экспериментально. После смены приложение перезагрузится.",
    "debugSettings.pushStatus": "Состояние push-уведомлений",
    "debugSettings.lastError": "Последняя ошибка: {lastError}",
    "debugSettings.runDiagnostics": "Запустить диагностику",
    "debugSettings.homeserverPushers": "Pusher'ы домашнего сервера",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "На домашнем сервере для этой учётной записи нет зарегистрированных pusher'ов.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Один из pusher'ов совпадает с настроенным URL шлюза.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Ни один pusher не совпадает с настроенным URL шлюза.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(нет)",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(отсутствует)",
    "debugSettings.vapidKey": "ключ VAPID: {value}",
    "debugSettings.permission": "разрешение: {permission}",
    "debugSettings.subscription": "подписка: {value}",
    "debugSettings.notFound": "не найдено",
    "debugSettings.homeserverPusher": "pusher домашнего сервера: {value}",
    "debugSettings.error": "ошибка: {error}",
    "debugSettings.gatewaySygnalFirebase": "Шлюз (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Шлюз доступен",
    "debugSettings.gatewayNotReachable": "Шлюз недоступен",
    "debugSettings.nativeSessionPushEnrichment":
        "Нативный сеанс (обогащение push-уведомлений)",
    "debugSettings.homeserver": "домашний сервер: {value}",
    "debugSettings.user": "пользователь: {value}",
    "debugSettings.device": "устройство: {value}",
    "debugSettings.accessToken": "токен доступа: {value}",
    "debugSettings.hideMessageText": "скрывать текст сообщений: {value}",
    "debugSettings.notificationRulesServer": "Правила уведомлений (сервер)",
    "debugSettings.syncMode": "Режим синхронизации",
    "debugSettings.slidingSyncMsc4186": "Sliding sync (MSC4186)",
    "debugSettings.classicSyncV2": "Классический /sync (v2)",
    "debugSettings.syncState": "Состояние синхронизации",
    "debugSettings.fallback": "Запасной вариант",
    "debugSettings.slidingSyncEndpoint": "Конечная точка sliding sync",
    "debugSettings.joinedRoomsLoaded":
        "Загружено комнат, в которых вы состоите",
    "debugSettings.roomListWindow": "Окно списка комнат",
    "debugSettings.of": "{requested} из {total}",
    "debugSettings.platform": "Платформа",
    "debugSettings.webOrDesktop": "Веб/настольная версия",
    "debugSettings.nativeCapacitor": "Нативная (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push включены в сборке",
    "debugSettings.yes": "Да",
    "debugSettings.no": "Нет",
    "debugSettings.hideUpdatePrompts": "Скрывать запросы на обновление",
    "debugSettings.hideUpdatePromptsHint":
        "Без баннеров. Автообновления по-прежнему ставятся.",
    "debugSettings.gatewayUrl": "URL шлюза",
    "debugSettings.appId2": "ID приложения",
    "debugSettings.notificationPermission": "Разрешение на уведомления",
    "debugSettings.fcmToken": "Токен FCM",
    "debugSettings.pushProvider": "Провайдер push-уведомлений",
    "debugSettings.unifiedPushDistributor": "Дистрибьютор UnifiedPush",
    "debugSettings.unifiedPushEndpoint": "Конечная точка UnifiedPush",
    "debugSettings.unifiedPushGateway": "Шлюз UnifiedPush",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher зарегистрирован в этом сеансе",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Не удалось получить pusher'ы с домашнего сервера.",
    "debugSettings.set": "задан",
    "debugSettings.active": "активен",
    "debugSettings.allNotificationsMasterRule":
        "Все уведомления (главное правило)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Поиск эмодзи…",
    "emojiPicker.searchEmoji2": "Поиск эмодзи",
    "emojiPicker.myEmojis": "Мои эмодзи",
    "emojiPicker.custom": "Свои",
    "emojiPicker.standard": "Стандартные",
    "emojiPicker.myEmojis2": "Мои эмодзи",
    "emojiPicker.recentlyUsed": "Недавно использованные",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Скрыть",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Расширенный профиль",
    "extendedProfileDebug.fetchFromServer": "Получить с сервера",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Этот сервер не поддерживает расширенные профили.",
    "extendedProfileDebug.noneOrTheServerRefused": "нет, или сервер отказал",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Присутствие (GET /presence, прямо с сервера): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "не объявлено (без ограничений)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Правила сервера для полей (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "Не удалось получить профиль",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Не удалось скопировать в буфер обмена",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Приостановить",
    "flashEmbed.resize": "Изменить размер плеера",
    "flashEmbed.resizeHint":
        "Перетащите или используйте клавиши со стрелками, чтобы изменить размер. Дважды щёлкните для сброса.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Переслать сообщение",
    "forwardMessageDialog.directMessage": "Личные сообщения",
    "forwardMessageDialog.searchRooms": "Поиск комнат",
    "forwardMessageDialog.noJoinedRoomsFound":
        "Комнаты, в которых вы состоите, не найдены",
    "forwardMessageDialog.forwarding": "Пересылка…",
    "forwardMessageDialog.forward": "Переслать",
    "forwardMessageDialog.failedToForwardMessage":
        "Не удалось переслать сообщение",
    "forwardMessageDialog.all": "Все",
    "forwardMessageDialog.forwardedTo": "Переслано: {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Переслано в # чат} few {Переслано в # чата} many {Переслано в # чатов} other {Переслано в # чата}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Рабочий стол",
    "proxySettings.network": "Сеть",
    "proxySettings.proxy": "Прокси",
    "proxySettings.modeSystem": "Использовать системные настройки",
    "proxySettings.modeDirect": "Без прокси",
    "proxySettings.modeManual": "Вручную",
    "proxySettings.modePac": "Автоматическая настройка (PAC)",
    "proxySettings.launchFlagsInUse": "Используются флаги запуска:",
    "proxySettings.server": "Прокси-сервер",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// или https:// с хостом и портом. Для Tor обычно socks5://127.0.0.1:9050.",
    "proxySettings.username": "Имя пользователя (необязательно)",
    "proxySettings.password": "Пароль (необязательно)",
    "proxySettings.isolate": "Отдельные цепочки Tor для каждой учётной записи",
    "proxySettings.isolateHint":
        "Подключается к прокси SOCKS5 со случайными учётными данными для каждой учётной записи и каждого сервера, чтобы Tor использовал для них разные цепочки. Заменяет имя пользователя и пароль.",
    "proxySettings.isolateUpdate":
        "Обновите приложение для полного разделения: до этого фоновые запросы других ваших учётных записей на том же домашнем сервере всё ещё могут идти по общей цепочке.",
    "proxySettings.bypass": "Не использовать прокси для",
    "proxySettings.pacUrl": "URL файла PAC",
    "proxySettings.calls": "Звонки",
    "proxySettings.callsDefault":
        "По умолчанию (UDP напрямую, TCP через прокси)",
    "proxySettings.callsDirect": "Подключаться к серверам звонков напрямую",
    "proxySettings.callsProxy": "Только через прокси",
    "proxySettings.callsDefaultHint":
        "UDP через прокси не передаётся, поэтому звук звонка обычно идёт напрямую и проходит через прокси, только когда звонку приходится переключиться на TCP.",
    "proxySettings.callsDirectHint":
        "Весь звонок обходит прокси: присоединение, соединение с сервером звонков, а также аудио и видео по UDP или TCP. Всё остальное по-прежнему использует прокси. Серверы звонков видят ваш IP-адрес.",
    "proxySettings.callsProxyHint":
        "Никаких прямых соединений, и серверы звонков никогда не видят ваш IP-адрес: звонки идут через прокси к TURN-ретранслятору сервера звонков по TCP или TLS. Если сервер не предоставляет TURN-ретранслятор, звонки не подключатся. Ожидайте большей задержки.",
    "proxySettings.callsDirectUnavailable":
        "Звонки не могут обходить системные настройки прокси. Чтобы это работало, задайте прокси здесь (вручную или PAC).",
    "proxySettings.callsDirectUnavailableManual":
        "Звонки не могут обходить системные настройки прокси. Чтобы это работало, задайте прокси здесь (вручную).",
    "proxySettings.androidBackgroundHint":
        "Уведомления и быстрые ответы загружаются вне WebView и работают только через прокси socks5:// или http://.",
    "proxySettings.unsupported":
        "Эта версия Android System WebView не умеет задавать прокси. Обновите её в Play Маркете.",
    "proxySettings.callsDirectAddresses": "Отправляется напрямую:",
    "proxySettings.save": "Сохранить",
    "proxySettings.saved": "Сохранено",
    "proxySettings.applyFailed": "Не удалось применить: {error}",
    "generalSettings.minimiseToTrayOnClose": "Сворачивать в трей при закрытии",
    "generalSettings.keepZamRunningInTheSystem":
        "Оставлять Zam в трее вместо выхода",
    "generalSettings.runAtStartup": "Запускать при старте системы",
    "generalSettings.startZamWhenYouLogIn":
        "Запускать Zam при входе в систему на компьютере.",
    "generalSettings.runAtStartupFailed": "Ваша система этого не разрешила.",
    "generalSettings.startMinimized": "Запускать свёрнутым в трей",
    "generalSettings.startMinimizedDesc":
        "При запуске вместе с системой Zam открывается в системном трее.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "На этой платформе нет общих настроек.",

    // src/lib/components/settings/RichPresenceSettings.svelte
    "richPresence.heading": "Расширенный статус",
    "richPresence.share": "Делиться тем, что вы делаете",
    "richPresence.shareHint":
        "Из программ на этом компьютере. Ниже их можно отключить по одной.",
    "richPresence.arrpc": "Приложения, использующие Discord Rich Presence",
    "richPresence.arrpcHint": "Лучше всего работает при закрытом Discord",
    "richPresence.scan": "Определять игры",
    "richPresence.scanHint":
        "Проверяет запущенные программы каждые несколько секунд",
    "richPresence.scanNeedsPermission":
        "Песочница Flatpak не видит другие программы. Чтобы разрешить Zam искать игры, выполните эту команду, затем перезапустите Zam:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Не удалось найти игры: {error}",
    "richPresence.media": "Сообщать о воспроизведении медиа",
    "richPresence.mediaHint":
        "Музыка и видео. Ниже плееры можно отключить по одному.",
    "richPresence.mediaFailed":
        "Не удалось считать воспроизведение медиа: {error}",
    "richPresence.socket": "Также прослушивается {path}.",
    "richPresence.arrpcNeedsShare": "Сначала включите передачу.",
    "richPresence.listening": "Ожидание приложений на порту {port}.",
    "richPresence.listenFailed": "Не удалось начать прослушивание: {error}",
    "richPresence.arrpcFailed": "Не удалось запустить arRPC: {error}",
    "richPresence.hostNeedsPermission":
        "Песочница Flatpak не может управлять другими программами. Чтобы разрешить это Zam, выполните эту команду, затем перезапустите Zam:",
    "richPresence.fake": "Притворяться, что Discord запущен",
    "richPresence.fakeHint":
        "Некоторые программы делятся, только если Discord запущен",
    "richPresence.fakeFailed": "Не удалось запустить: {error}",
    "richPresence.discordFirst":
        "Discord запустился раньше Zam, поэтому приложения сообщают в Discord, а Zam их не видит.",
    "richPresence.restartDiscord": "Перезапустить Discord",
    "richPresence.restartDiscordTitle": "Перезапустить Discord?",
    "richPresence.restartDiscordBody":
        "Discord закроется и откроется снова, что завершит любой звонок или трансляцию, в которых вы участвуете. Zam займёт первое место, чтобы приложения сообщали ему, и передаст то, что они сообщают, в Discord.",
    "richPresence.restartDiscordFailed":
        "Не удалось перезапустить Discord: {error}",
    "richPresence.autoRestart": "Перезапускать Discord автоматически",
    "richPresence.autoRestartHint":
        "Раз за запуск Zam. Прервёт звонок или стрим в Discord.",
    "richPresence.publishFailed": "Не удалось обновить ваш профиль.",
    "richPresence.gameList": "Список игр: {count}, обновлён {when}",
    "richPresence.gameListDownloading": "Загрузка списка игр из Discord…",
    "richPresence.gameListFailed": "Не удалось загрузить список игр: {error}",
    "richPresence.addedGames": "Зарегистрированные игры",
    "richPresence.addedGamesHint":
        "Найденные запущенными игры, приложения и медиаплееры, а также программы, которые вы добавили сами. Каждая по умолчанию разрешена в вашем профиле; ненужные отключите. Игры находятся, только пока включено «Определять игры», а медиаплееры - только пока включено «Сообщать о воспроизведении медиа».",
    "richPresence.addGame": "Добавить игру",
    "richPresence.pickProgram": "Выберите запущенную программу",
    "richPresence.searchPrograms": "Поиск запущенных программ",
    "richPresence.noPrograms": "Запущенные программы не найдены.",
    "richPresence.gameName": "Название в вашем профиле",
    "richPresence.refreshPrograms": "Обновить",
    "richPresence.lastPlayed": "Последний раз играли: {when}",
    "richPresence.neverPlayed": "Ещё не играли",
    "richPresence.apps": "Приложения",
    "richPresence.noApps":
        "Ни одно приложение пока ничего не сообщало. Те, что сообщат, появятся здесь и будут разрешены, пока вы их не отключите.",
    "richPresence.allowApp": "Разрешить {name}",
    "richPresence.forgetApp": "Забыть {name}",
    "richPresence.forget": "Забыть",
    "richPresence.viaDiscord": "Игра или Discord Rich Presence",
    "richPresence.viaMatrix": "Приложение Matrix",
    "richPresence.viaScan": "Сканирование процессов",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Медиаплеер",
    "richPresence.viaPlugin": "Плагин",
    "richPresence.viaWidget": "Виджет Matrix",
    "richPresence.widgetsTitle": "Виджеты Matrix",
    "richPresence.widgetsToggle": "Делиться открытым виджетом",
    "richPresence.widgetsHint": "Показывает название виджета, но не комнату",
    "richPresence.widget.details": "Использует виджет",
    "richPresence.blocked": "Заблокировано",
    "richPresence.allowed": "Разрешено",

    // src/lib/components/ui/RichPresenceCard.svelte
    "richPresenceCard.playing": "Играет в {name}",
    "richPresence.sharingTitle": "Показывается в вашем профиле",
    "richPresenceCard.listening": "Слушает {name}",
    "richPresenceCard.elapsed": "Прошло {time}",
    "richPresenceCard.remaining": "Осталось {time}",
    "richPresenceCard.openLinkTitle": "Открыть эту ссылку?",
    "richPresenceCard.openLinkBody":
        "{name} просит открыть этот адрес в вашем браузере:",
    "richPresenceCard.openidWarning":
        "Эта ссылка также содержит токен OpenID вашей учётной записи Matrix. Сайт может использовать его, чтобы узнать ваш Matrix ID и домашний сервер, а также увидит ваш IP-адрес.",
    "richPresenceCard.open": "Открыть",
    "richPresenceCard.openFailed": "Не удалось получить токен OpenID.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Избранное заблокировано на этом устройстве. Разблокируйте его, прежде чем менять.",
    "favourites.saveFailed":
        "Не удалось сохранить избранное. Изменение отменено.",
    "favourites.lockedHint":
        "Избранное заблокировано на этом устройстве. Введите ключ восстановления или подтвердите это устройство, чтобы просматривать и менять его.",
    "favourites.unlock": "Разблокировать",
    "privateData.locked":
        "Личные данные заблокированы на этом устройстве. Сначала разблокируйте шифрование.",
    "privateData.keySaveFailed":
        "Не удалось сохранить ключ личных данных в секретном хранилище аккаунта. Попытка повторится при следующей разблокировке.",
    "privateData.unlockToEncrypt":
        "Чтобы зашифровать избранные GIF, сначала нужно подтвердить это устройство, чтобы другие ваши устройства могли их читать. Используйте ключ восстановления или подтвердите это устройство с другого.",
    "privateData.unlockToDecrypt":
        "Ваши избранные GIF зашифрованы. Чтобы читать их на этом устройстве, получите ключ с другого своего устройства или введите ключ восстановления.",
    "settingsSearch.encryptFavouriteGifs": "Шифровать избранные GIF",
    "privateData.toggleLabel": "Шифровать избранные GIF",
    "privateData.toggleHelp":
        "Другим устройствам понадобится ключ восстановления",
    "privateData.offWarning":
        "После отключения избранные GIF снова станут доступны для чтения домашнему серверу.",
    "privateData.turnOff": "Отключить шифрование",
    "privateData.enableFailed":
        "Не удалось зашифровать избранные GIF. Ничего не изменено.",
    "privateData.disableFailed":
        "Не удалось отключить шифрование избранных GIF. Ничего не изменено.",
    "gifPicker.searchFavourites": "Поиск по избранному…",
    "gifPicker.searchKlipy": "Поиск в KLIPY…",
    "gifPicker.searchTenor": "Поиск в Tenor…",
    "gifPicker.searchFavourites2": "Поиск по избранному",
    "gifPicker.searchGifs": "Поиск GIF",
    "gifPicker.gifResults": "Результаты GIF",
    "gifPicker.noFavouriteGifsYetStarA":
        "Избранных GIF пока нет. Отметьте GIF звёздочкой, чтобы сохранить его здесь.",
    "gifPicker.favourites": "Избранное",
    "gifPicker.gifTagged": "GIF с тегами: {join}",
    "gifPicker.favouriteGif": "Избранный GIF {value}",
    "gifPicker.editTags": "Изменить теги",
    "gifPicker.catFunny": "кот, смешное",
    "gifPicker.commaSeparatedEnterToSave": "Через запятую · Enter - сохранить",
    "gifPicker.trending": "Популярное",
    "gifPicker.gifResult": "Результат GIF {value}",
    "gifPicker.favourite": "В избранное",
    "gifPicker.poweredByKlipy": "Работает на KLIPY",
    "gifPicker.searchGifsOn": "Искать GIF на",
    "gifPicker.poweredByTenor": "Работает на Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Добавить изображение",
    "imagePackEditor.newPack": "Новый набор",
    "imagePackEditor.packName": "Название набора",
    "imagePackEditor.shortcode": "короткий код",
    "imagePackEditor.useAsEmoji": "Использовать как эмодзи",
    "imagePackEditor.useAsSticker": "Использовать как стикер",
    "imagePackEditor.inheritedFrom": "Унаследовано от {sourceName}",
    "imagePackEditor.sticker": "Стикер",
    "imagePackEditor.removeImage": "Удалить изображение",
    "imagePackEditor.noCustomImages": "Нет своих изображений",
    "imagePackEditor.emotes": "Эмодзи ({value})",
    "imagePackEditor.room": "Комната",
    "imagePackEditor.chooseAtLeastOneUsage":
        "Выберите хотя бы одно применение.",
    "imagePackEditor.enterAPackName": "Введите название набора.",
    "imagePackEditor.uploadFailed": "Не удалось загрузить",
    "imagePackEditor.failedToUpdateUsage": "Не удалось обновить применение",
    "imagePackEditor.failedToRemoveImage": "Не удалось удалить изображение",
    "imagePackEditor.failedToUpdatePack": "Не удалось обновить набор",
    "imagePackEditor.addToMine": "Добавить в мои",
    "imagePackEditor.addAllToMyPack":
        "Скопировать все изображения этого набора в ваш набор",
    "imagePackEditor.addImageToMyPack":
        "Скопировать это изображение в ваш набор",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {Добавлено # изображение в ваш набор.} few {Добавлено # изображения в ваш набор.} many {Добавлено # изображений в ваш набор.} other {Добавлено # изображения в ваш набор.}}",
    "imagePackEditor.alreadyInYourPack": "Уже в вашем наборе.",
    "imagePackEditor.editDetails": "Изменить сведения",
    "imagePackEditor.deletePack": "Удалить набор",
    "imagePackEditor.removeImageDetail":
        "Изображение исчезнет у всех, кто использует этот набор. В уже отправленных сообщениях оно останется.",
    "imagePackEditor.deletePackDetail":
        "Набор и все его изображения будут удалены.",
    "imagePackEditor.useInAllRooms": "Использовать во всех моих комнатах",
    "imagePackEditor.useInAllRoomsHint":
        "Его эмодзи и стикеры будут доступны везде, где вы общаетесь.",
    "imagePackEditor.attribution": "Автор: {value}",
    "imagePackEditor.attributionPlaceholder":
        "Автор / указание авторства (необязательно)",
    "imagePackEditor.uploadPackAvatar": "Загрузить значок набора",
    "imagePackEditor.removePackAvatar": "Удалить значок",
    "imagePackEditor.avatarReady":
        "Значок загружен, сохраните, чтобы применить.",
    "sharedPackSettings.yourPackDetails": "Сведения о вашем наборе",
    "sharedPackSettings.enabledEverywhere":
        "Наборы, включённые во всех комнатах",
    "sharedPackSettings.enabledEverywhereHint":
        "Наборы из комнат, в которых вы состоите, можно использовать в любой комнате, а не только в той, которой они принадлежат. Если отправить эмодзи, введя его :имя:, его набор включится.",
    "sharedPackSettings.autoEnabled":
        "Набор включён во всех ваших комнатах: {name}",
    "sharedPackSettings.undo": "Отменить",
    "sharedPackSettings.availableInYourRooms": "Наборы в ваших комнатах",
    "sharedPackSettings.searchPacks": "Поиск наборов",
    "sharedPackSettings.noPacksFound": "Наборы не найдены",
    "sharedPackSettings.noneEnabled":
        "Нет наборов, включённых во всех комнатах",
    "sharedPackSettings.enable": "Использовать везде",
    "sharedPackSettings.disable": "Не использовать везде",
    "sharedPackSettings.remove": "Удалить",
    "sharedPackSettings.unavailable":
        "Недоступно: вы больше не состоите в комнате {room} или набор был удалён",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# изображение} few {# изображения} many {# изображений} other {# изображения}}",
    "sharedPackSettings.failedToSave": "Не удалось сохранить",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Входящие",
    "inboxPanel.noPendingInvites": "Нет ожидающих приглашений",
    "inboxPanel.roomInvitesWillAppearHere":
        "Приглашения в комнаты появятся здесь.",
    "inboxPanel.pendingInvites": "Ожидающих приглашений: {length}",
    "inboxPanel.invitedBy": "Пригласил(а): {sender}",
    "inboxPanel.invitedYou": "Приглашает {sender}",
    "inboxPanel.ignore": "Игнорировать",
    "inboxPanel.accept": "Принять",
    "inboxPanel.pendingJoinRequests":
        "Ожидающих запросов на вступление: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Вы запросили вступление - ждём, пока кто-нибудь вас впустит.",
    "inboxPanel.cancelRequest": "Отменить запрос",
    "inboxPanel.failedToAcceptInvite": "Не удалось принять приглашение",
    "inboxPanel.failedToRejectInvite": "Не удалось отклонить приглашение",
    "inboxPanel.failedToCancelJoinRequest":
        "Не удалось отменить запрос на вступление",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Входящий звонок",
    "incomingCallCard.declineCallFrom": "Отклонить звонок от {name}",
    "incomingCallCard.accept": "Принять",
    "incomingCallCard.acceptCallFrom": "Принять звонок от {name}",
    "incomingCallCard.unknown": "Неизвестно",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Пригласить людей в",
    "invitePanel.invited": "Приглашён",
    "invitePanel.failed": "Не удалось",
    "invitePanel.inviteByEmail": "Пригласить по электронной почте",
    "invitePanel.nameExampleCom": "name@example.com",
    "invitePanel.inviting": "Приглашение…",
    "invitePanel.invite": "Пригласить",
    "invitePanel.invite2": "Пригласить: {length}",
    "invitePanel.enterAValidEmailAddress":
        "Введите действительный адрес электронной почты.",
    "invitePanel.couldNotSendTheEmailInvite":
        "Не удалось отправить приглашение по электронной почте",
    "invitePanel.couldNotSendTheInvite": "Не удалось отправить приглашение",
    "invitePanel.sharesHistory":
        "Приглашённые вами люди, возможно, смогут читать более ранние сообщения, в том числе зашифрованные.",
    "invitePanel.thisRoom": "эту комнату",
    "invitePanel.thisSpace": "это пространство",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Присоединиться к этой комнате?",
    "joinConsentDialog.youClickedALinkTo": "Вы нажали на ссылку на",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". При вступлении ваш Matrix ID становится виден всем в комнате, а комната добавляется в ваш список комнат.",
    "joinConsentDialog.thisOpensRoom": "Откроется комната",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Внимание: эта ссылка указывает на другой сервер, а не на тот, где находится комната. Продолжайте, только если доверяете отправителю.",
    "joinConsentDialog.joinRoom": "Присоединиться к комнате",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Закрыть просмотр: {mediaNoun}",
    "lightbox.viewer": "Просмотр: {MediaNoun}{value}",
    "lightbox.jumpToMessage": "Перейти к сообщению",
    "lightbox.download": "Скачать",
    "lightbox.previous": "Назад",
    "lightbox.previous2": "Предыдущий объект: {mediaNoun}",
    "lightbox.next": "Далее",
    "lightbox.next2": "Следующий объект: {mediaNoun}",
    "lightbox.couldNotLoadThisVideoUse":
        "Не удалось загрузить это видео. Нажмите «Скачать», чтобы сохранить его.",
    "lightbox.video": "Видео",
    "lightbox.image": "Изображение",
    "lightbox.videoNoun": "видео",
    "lightbox.imageNoun": "изображение",
    "lightbox.zoomIn": "Увеличить",
    "lightbox.zoomOut": "Уменьшить",
    "lightbox.zoomReset": "Сбросить масштаб",
    "lightbox.fitToScreen": "По размеру экрана",
    "lightbox.actualSize": "Исходный размер",
    "messagesMediaSettings.fitImagesToScreen":
        "Растягивать изображения по экрану",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Увеличивать маленькие изображения при просмотре",
    "messagesMediaSettings.blurredPreviews": "Размытые превью",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Показывать размытую версию изображения, пока оно загружается, если приложение отправителя её добавило.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "Видео YouTube",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Загрузка обращается к сайту, на котором оно размещено, и раскрывает ваш IP-адрес",
    "linkPreview.loadPreviewMedia": "Загрузить медиа предпросмотра",
    "linkPreview.playVideo": "Воспроизвести видео",
    "linkPreview.showPostFrom": "Показать публикацию из {site}",
    "linkPreview.replyingTo": "В ответ",
    "linkPreview.showMore": "Показать больше",
    "linkPreview.showLess": "Свернуть",
    "linkPreview.translatedFrom": "Переведено с языка: {language}",
    "linkPreview.showOriginal": "Показать оригинал",
    "linkPreview.showTranslation": "Показать перевод",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} голос} few {{votes} голоса} many {{votes} голосов} other {{votes} голоса}}",
    "linkPreview.pollFinal": "Окончательные результаты",
    "linkPreview.pollEnds": "Завершится {date}",
    "linkPreview.quoteUnavailable": "Этот пост недоступен.",
    "linkPreview.communityNote": "Читатели добавили контекст",
    "linkPreview.repostCount":
        "{count, plural, one {# репост} few {# репоста} many {# репостов} other {# репоста}}",
    "linkPreview.likeCount":
        "{count, plural, one {# отметка «Нравится»} few {# отметки «Нравится»} many {# отметок «Нравится»} other {# отметки «Нравится»}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Открыть карту",
    "liveLocationBanner.sharingLiveLocation":
        "Вы делитесь местоположением в реальном времени",
    "liveLocationBanner.lastUpdatedAt":
        " · обновлено в {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Карта",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} делится местоположением в реальном времени",
    "liveLocationBanner.peopleSharingLiveLocation":
        "Делятся местоположением в реальном времени: {length}",
    "liveLocationBanner.viewMap": "Показать карту",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Назад",
    "liveLocationMapView.liveLocation": "Местоположение в реальном времени",
    "liveLocationMapView.recenter": "Вернуться к себе",
    "liveLocationMapView.waitingForALocationFix":
        "Ожидание определения местоположения…",
    "liveLocationMapView.sharingLiveLocation":
        "Вы делитесь местоположением в реальном времени",
    "liveLocationMapView.lastUpdatedAt":
        "обновлено в {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "В этой комнате нет активных трансляций местоположения.",
    "liveLocationMapView.you": "Вы",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Вход",
    "loginView.register": "Регистрация",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Добавить учётную запись",
    "loginView.welcomeBack": "С возвращением!",
    "loginView.signInWithAnotherMatrixAccount":
        "Войти с другой учётной записью Matrix",
    "loginView.signInToYourMatrixAccount":
        "Войдите в свою учётную запись Matrix",
    "loginView.createAnAccount": "Создать учётную запись",
    "loginView.registerOnAMatrixHomeserver":
        "Зарегистрироваться на домашнем сервере Matrix",
    "loginView.homeserver": "Домашний сервер",
    "loginView.username": "Имя пользователя",
    "loginView.password": "Пароль",
    "loginView.showPassword": "Показать пароль",
    "loginView.registrationToken": "Токен регистрации",
    "loginView.ifRequired": "(если требуется)",
    "loginView.leaveBlankIfNotRequired": "Оставьте пустым, если не требуется",
    "loginView.useSlidingSync": "Использовать sliding sync",
    "loginView.fasterStartupOnServersThatSupport":
        "Более быстрый запуск на серверах, которые это поддерживают.",
    "loginView.pleaseWait": "Подождите…",
    "loginView.logIn": "Войти",
    "loginView.createAccount": "Создать учётную запись",
    "loginView.donTHaveAnAccount": "Нет учётной записи?",
    "loginView.alreadyHaveAnAccount": "Уже есть учётная запись?",
    "loginView.signIn2": "Войти",
    "loginView.backTo": "← Назад к {activeUserId}",
    "loginView.orContinueAs": "Или продолжить как",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Ваши учётные данные отправляются напрямую на ваш домашний сервер и не хранятся этим приложением нигде, кроме вашего устройства.",
    "loginView.loggingIn": "Вход…",
    "loginView.loginFailedCheckYourCredentials":
        "Не удалось войти. Проверьте учётные данные.",
    "loginView.creatingAccount": "Создание учётной записи…",
    "loginView.registrationFailed": "Не удалось зарегистрироваться.",
    "loginView.or": "или",
    "loginView.continueWithSso": "Продолжить через SSO",
    "loginView.continueWith": "Продолжить через {name}",
    "loginView.redirectingToSso": "Перенаправление к вашему провайдеру входа…",
    "loginView.finishSsoInBrowser":
        "Завершите вход в браузере, затем вернитесь сюда.",
    "loginView.ssoCouldNotBeVerified":
        "Не удалось подтвердить единый вход. Попробуйте ещё раз.",
    "loginView.ssoFailed": "Не удалось выполнить единый вход.",
    "loginView.continue": "Продолжить",
    "loginView.signInOnProviderPage":
        "Вы войдёте на странице вашего домашнего сервера, затем вернётесь сюда.",
    "loginView.oauthCancelled": "Вход отменён.",
    "loginView.oauthDenied": "Провайдер входа отклонил запрос: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "Не удалось подтвердить вход. Попробуйте ещё раз.",
    "loginView.oauthFailed": "Не удалось войти. Попробуйте ещё раз.",
    "loginView.oauthRegistrationRefused":
        "Этот сервер не позволил Zam зарегистрироваться для входа.",
    "loginView.oauthRegistrationRefusedFallback":
        "Этот сервер не позволил Zam зарегистрироваться для входа. Воспользуйтесь одним из других вариантов ниже.",
    "loginView.oauthRegistrationRefusedReason": "Сервер ответил: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam не смог связаться с сервером для регистрации входа. Проверьте подключение и попробуйте снова.",
    "loginView.checkingServer": "Проверка сервера…",
    "loginView.homeserverHint": "Часть после двоеточия в @you:server.",
    "loginView.homeserverHintRegister":
        "Ваша учётная запись будет на этом сервере. Не уверены? matrix.org бесплатен и открыт для всех.",
    "loginView.oauthLoginExplainer":
        "{server} выполняет вход на странице своей учётной записи. Zam открывает её, и вы сразу возвращаетесь сюда уже со входом.",
    "loginView.oauthRegisterExplainer":
        "{server} создаёт новые учётные записи на странице своей учётной записи. Zam открывает её; выберите там имя пользователя и пароль, и вы сразу вернётесь сюда уже со входом.",
    "loginView.continueTo": "Перейти на {host}",
    "loginView.createAccountOn": "Создать учётную запись на {server}",
    "loginView.advancedOptions": "Дополнительные параметры",

    // src/lib/components/layout/EncryptionSetupDialog.svelte
    "encryptionSetup.setupTitle": "Защитите свои сообщения",
    "encryptionSetup.setupBody":
        "Ваши личные чаты защищены сквозным шифрованием. Настройте восстановление, чтобы читать их на любом устройстве, на которое вы войдёте позже, даже если потеряете это. Это займёт несколько секунд.",
    "encryptionSetup.passwordBody":
        "Введите пароль от учётной записи, чтобы подтвердить, что это вы.",
    "encryptionSetup.setUp": "Настроить восстановление",
    "encryptionSetup.later": "Не сейчас",
    "encryptionSetup.saveKeyTitle": "Сохраните ключ восстановления",
    "encryptionSetup.saveKeyBody":
        "Этот ключ открывает ваши зашифрованные сообщения на новом устройстве. Он показывается только один раз: сохраните его в менеджере паролей или скачайте. Без него потеря устройства может привести к потере сообщений.",
    "encryptionSetup.downloadKey": "Скачать",
    "encryptionSetup.keyFileHeader": "Ключ восстановления Zam для {userId}",
    "encryptionSetup.doneTitle": "Всё готово",
    "encryptionSetup.doneBody":
        "Шифрование на этом устройстве настроено. Здесь доступны ваши сообщения и история с других устройств.",
    "encryptionSetup.confirmTitle": "Подтвердите, что это вы",
    "encryptionSetup.confirmBody":
        "Эта учётная запись уже использует шифрование. Подтвердите это новое устройство, чтобы оно могло читать ваши зашифрованные сообщения и историю.",
    "encryptionSetup.useAnotherDevice": "Использовать другое устройство",
    "encryptionSetup.useRecoveryKey": "Использовать ключ восстановления",
    "encryptionSetup.verifyInsteadHint":
        "Подтверждение этого устройства с того, где вы уже вошли, работает без ключа восстановления.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Ни одно устройство не ответило. Откройте Zam на устройстве, где это уже работает, и попробуйте снова.",
    "encryptionSetup.fromOtherDeviceNone":
        "Нет другого подтверждённого устройства, которое можно спросить. Используйте ключ восстановления.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Держите Zam открытым на устройстве, где это уже работает. Оно отправит ключ само; ничего подтверждать не нужно.",
    "encryptionSetup.fromOtherDeviceTitle": "Запрос к другим устройствам",
    "encryptionSetup.fromOtherDevice": "Получить с другого устройства",
    "encryptionSetup.anotherDeviceHint":
        "Другое устройство - это то, на котором вы уже вошли, например приложение Zam или Element на телефоне. На нём появится запрос, который нужно одобрить.",
    "encryptionSetup.recoveryKeyHint":
        "Ваш ключ восстановления начинается с «EsT». Вы сохранили его при первой настройке шифрования.",
    "encryptionSetup.cantConfirm":
        "Потеряли ключ восстановления и другие устройства?",
    "encryptionSetup.enterKeyTitle": "Введите ключ восстановления",
    "encryptionSetup.enterKeyBody":
        "Вставьте ключ восстановления, который вы сохранили при настройке шифрования. Пробелы не важны.",
    "encryptionSetup.enterPassphraseBody":
        "Введите парольную фразу восстановления, которую вы выбрали при настройке шифрования.",
    "encryptionSetup.back": "Назад",
    "encryptionSetup.connectBackupTitle": "Восстановите историю сообщений",
    "encryptionSetup.connectBackupBody":
        "Это устройство подтверждено, но ещё не подключено к резервной копии зашифрованных сообщений. Введите ключ восстановления, чтобы восстановить историю.",
    "encryptionSetup.checking": "Проверка шифрования…",
    "encryptionSetup.tryAgain": "Повторить",
    "encryptionSetup.openSecuritySettings": "Открыть настройки безопасности",

    // src/lib/matrix/registration.ts
    "registration.cancelled": "Создание учётной записи отменено.",
    "registration.noSupportedFlow":
        "Этот сервер требует шаг регистрации, который Zam не может выполнить. Попробуйте создать учётную запись на сайте самого сервера.",
    "registration.stageKeptFailing":
        "Сервер продолжал отклонять шаг регистрации. Попробуйте ещё раз.",
    "registration.userInUse": "Это имя пользователя занято. Попробуйте другое.",
    "registration.invalidUsername":
        "Это имя пользователя недопустимо. Используйте строчные буквы, цифры и . _ = - /",
    "registration.exclusiveUsername":
        "Это имя пользователя зарезервировано на этом сервере. Попробуйте другое.",
    "registration.weakPassword":
        "Этот пароль слишком слабый. Попробуйте подлиннее.",
    "registration.weakPasswordReason": "Этот пароль слишком слабый: {reason}",
    "registration.emailInUse":
        "Этот адрес электронной почты уже используется другой учётной записью.",
    "registration.emailNotAllowed":
        "Этот сервер не принимает этот адрес электронной почты.",
    "registration.rateLimited":
        "Слишком много попыток. Подождите минуту и повторите.",
    "registration.stepNotAccepted":
        "Сервер не принял этот шаг. Попробуйте ещё раз.",
    "registration.closed": "Этот сервер не принимает новые учётные записи.",
    "registration.invalidToken":
        "Этот токен регистрации недействителен. Проверьте его и повторите.",
    "registration.refused": "Сервер отказался создавать учётную запись.",
    "registration.refusedReason":
        "Сервер отказался создавать учётную запись: {reason}",
    "registration.serverUnreachable":
        "Не удалось связаться с сервером. Проверьте адрес и подключение.",
    "registration.usernameLowercase":
        "Имена пользователей должны быть в нижнем регистре.",
    "registration.usernameCharacters":
        "Используйте только строчные буквы, цифры и . _ = - /",
    "registration.usernameHint":
        "Выберите имя пользователя. По нему вас будут находить.",
    "registration.usernameAvailable": "{userId} свободно",
    "registration.yourAddressWillBe": "Ваш адрес будет {userId}",
    "registration.confirmPassword": "Подтвердите пароль",
    "registration.passwordsDontMatch": "Пароли не совпадают.",
    "registration.closedOnServer":
        "{server} сейчас не принимает новые учётные записи. Выберите другой сервер, чтобы создать её.",
    "registration.useOtherServer":
        "Вместо этого создать учётную запись на {server}",
    "registration.tokenTitle": "Токен регистрации",
    "registration.tokenBody":
        "Регистрация на {server} только по приглашениям. Введите токен регистрации, который вам дал администратор сервера.",
    "registration.termsTitle": "Примите условия сервера",
    "registration.termsBody":
        "{server} просит вас принять следующее перед созданием учётной записи:",
    "registration.termsAccept": "Я прочитал(а) и принимаю эти условия",
    "registration.emailTitle": "Подтвердите электронную почту",
    "registration.emailBody":
        "{server} требует адрес электронной почты для создания учётной записи. Мы отправим вам ссылку для подтверждения.",
    "registration.emailPlaceholder": "you@example.com",
    "registration.sendEmail": "Отправить письмо",
    "registration.emailSent":
        "Мы отправили ссылку на {email}. Откройте её, затем вернитесь и нажмите «Продолжить».",
    "registration.emailNotConfirmed":
        "Почта ещё не подтверждена. Откройте ссылку из письма, затем нажмите «Продолжить».",
    "registration.emailConfirmed": "Продолжить",
    "registration.captchaTitle": "Подтвердите, что вы не робот",
    "registration.captchaBody":
        "{server} просит вас пройти капчу. Она откроется на странице сервера; вернитесь сюда, когда закончите.",
    "registration.fallbackTitle": "Ещё один шаг",
    "registration.fallbackBody":
        "{server} просит вас завершить один шаг на его странице. Вернитесь сюда, когда закончите.",
    "registration.openStepPage": "Открыть страницу",
    "registration.stepDone": "Готово",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Участники: {length}",
    "memberList.activeOnly": "Показаны только активные участники",
    "memberList.creators": "Создатели: {length}",
    "memberList.admins": "Администраторы: {length}",
    "memberList.admin": "Администратор",
    "memberList.moderators": "Модераторы: {length}",
    "memberList.defaultRoleMember": "Участник",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label} это сообщение?",
    "messageActionsSheet.messageActions": "Действия с сообщением",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Отпустите, чтобы прикрепить",
    "messageArea.unreadNotifications": "Непрочитанные уведомления",
    "messageArea.encryptionEnabled": "Шифрование включено",
    "messageArea.joiningVoiceCall": "Подключение к голосовому звонку…",
    "messageArea.startVoiceCall": "Начать голосовой звонок",
    "messageArea.showCall": "Открыть окно звонка",
    "messageArea.searchMessages": "Поиск сообщений",
    "messageArea.threads": "Обсуждения",
    "messageArea.toggleThreadsList": "Показать или скрыть список обсуждений",
    "messageArea.unreadThreadMentions":
        "Непрочитанные упоминания в обсуждениях",
    "messageArea.unreadThreads": "Непрочитанные обсуждения",
    "messageArea.pinnedMessages": "Закреплённые сообщения",
    "messageArea.notificationsInbox": "Входящие уведомления",
    "messageArea.mediaAndFiles": "Медиа и файлы",
    "messageArea.toggleMemberList": "Показать или скрыть список участников",
    "messageArea.more": "Ещё",
    "messageArea.moreRoomOptions": "Другие параметры комнаты",
    "messageArea.messageTimeline": "Лента сообщений",
    "messageArea.welcomeTo": "Добро пожаловать в #",
    "messageArea.thisIsTheBeginningOfThe": "Это начало комнаты #",
    "messageArea.loadingHistory": "Загрузка более старых сообщений",
    "messageArea.room": ".",
    "messageArea.dmStart": "Это начало вашей личной переписки с {name}.",
    "messageArea.newMessages": "Новые сообщения",
    "messageArea.unreadSince":
        "{count, plural, one {# новое сообщение с {since}} few {# новых сообщения с {since}} many {# новых сообщений с {since}} other {# новых сообщения с {since}}}",
    "messageArea.markAsRead": "Отметить как прочитанное",
    "messageArea.unreadSinceMany": "{count}+ новых сообщений с {since}",
    "messageArea.unreadMany": "{count}+ новых сообщений",
    "messageArea.messageFromABlockedUser":
        "Сообщение заблокированного пользователя",
    "messageArea.thisRoomHasBeenUpgraded": "Эта комната была обновлена",
    "messageArea.goToNewRoom": "Перейти в новую комнату",
    "messageArea.joinNewRoom": "Присоединиться к новой комнате",
    "messageArea.jumpToPresent": "Перейти к последним сообщениям",
    "messageArea.searchingForMessage": "Поиск сообщения…",
    "messageArea.viewingMessageContext": "Просмотр контекста сообщения",
    "messageArea.returnToLive": "Вернуться к последним",
    "messageArea.closePanel": "Закрыть панель",
    "messageArea.someone": "Кто-то",
    "messageArea.pinnedMessagesCount": "Закреплённые сообщения ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Показывать входы",
    "messagesMediaSettings.showJoinEventsDesc":
        "Строка в ленте, когда кто-то входит в комнату.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Скрывать входы тех, кто не может писать",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "В комнатах, где писать могут не все, строка появляется только при входе тех, кто может.",
    "messagesMediaSettings.showLeaveEvents": "Показывать выходы",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Строка, когда кто-то выходит, исключён или заблокирован.",
    "membershipLine.joined": "вошёл в комнату",
    "membershipLine.left": "вышел из комнаты",
    "membershipLine.kicked": "исключён пользователем {actor}",
    "membershipLine.banned": "заблокирован пользователем {actor}",
    "membershipLine.reason": "Причина: {reason}",
    "messagesMediaSettings.pingOnReply": "Уведомлять при ответе",
    "messagesMediaSettings.pingOnReplyDescription":
        "Ответы уведомляют автора. Можно менять для каждого.",
    "messageInput.pingOn": "@ ВКЛ",
    "messageInput.pingOff": "@ ВЫКЛ",
    "messageInput.pingOnTitle": "Уведомить автора",
    "messageInput.pingOffTitle": "Не уведомлять автора",
    "messageInput.replyingTo": "Ответ для {replyTargetName}",
    "messageInput.cancelReplyEsc": "Отменить ответ (Esc)",
    "messageInput.editingMessage": "Редактирование сообщения",
    "messageInput.cancelEditEsc": "Отменить редактирование (Esc)",
    "messageInput.editFailed": "Не удалось сохранить изменения",
    "messageInput.editAttachment": "Изменить вложение",
    "messageInput.editAttachment2": "Изменить вложение {name}",
    "messageInput.custom": "свои",
    "messageInput.yourEmotes": "Ваши эмодзи",
    "messageInput.yourNextMessageWillStartA": "Ваше следующее сообщение начнёт",
    "messageInput.thread": "обсуждение",
    "messageInput.cancelThreadCreation": "Отменить создание обсуждения",
    "messageInput.favouriteGifs": "Избранные GIF",
    "messageInput.sendMessage": "Отправить сообщение",
    "messageInput.isTyping": "{value} печатает…",
    "messageInput.andAreTyping": "{value} и {value2} печатают…",
    "messageInput.andAreTyping2": "{value}, {value2} и {value3} печатают…",
    "messageInput.severalPeopleAreTyping": "Несколько человек печатают…",
    "messageInput.noPermissionToSend":
        "У вас нет прав отправлять здесь сообщения",
    "messageInput.selectARoomToStartChatting":
        "Выберите комнату, чтобы начать общение",
    "messageInput.replyInThread": "Ответить в обсуждении...",
    "messageInput.replyTo": "Ответить {replyTargetName}...",
    "messageInput.message": "Сообщение в {roomName}",
    "messageInput.isNotAValidUser":
        "«{token}» не является допустимым пользователем",
    "messageInput.noRoomSelected": "Комната не выбрана",
    "messageInput.isNotInThisRoom": "{userId} нет в этой комнате",
    "messageInput.youDonTHavePermissionTo":
        "У вас нет прав менять уровни доступа в этой комнате",
    "messageInput.unhandledCommand": "Необработанная команда: /{name}",
    "messageInput.commandFailed": "Не удалось выполнить команду",
    "messageInput.failedToSend": "Не удалось отправить",
    "messageInput.unknownCommandEnterAgain":
        "Неизвестная команда: /{unknown}. Нажмите Enter ещё раз, чтобы отправить её как сообщение.",
    "messageInput.unknownCommandTapAgain":
        "Неизвестная команда: /{unknown}. Нажмите «Отправить» ещё раз, чтобы отправить её как сообщение.",
    "messageInput.sedNoMessage": "Здесь у вас нет сообщения для редактирования",
    "messageInput.sedNoMatch": "«{pattern}» нет в вашем последнем сообщении",
    "messageInput.sedEmpty": "Последнее сообщение после этого станет пустым",
    "messageInput.sedFailed": "Не удалось изменить ваше последнее сообщение",
    "messageInput.sendingAttachments":
        "{count, plural, one {Отправка # вложения…} few {Отправка # вложений…} many {Отправка # вложений…} other {Отправка # вложения…}}",
    "messageInput.cancelSendingAttachments": "Отменить отправку",
    "attachmentSend.failedIn":
        "Вложения в {room} не отправлены. Они снова в поле ввода этого чата.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Показать профиль",
    "messageItem.jumpToTheRepliedToMessage":
        "Перейти к сообщению, на которое отвечали:",
    "messageItem.originalMessageNotLoaded": "Исходное сообщение не загружено",
    "messageItem.originalMessageDeleted": "Исходное сообщение удалено",
    "messageItem.originalMessageUnavailable": "Исходное сообщение недоступно",
    "messageItem.replyPreviewSticker": "Стикер",
    "messageItem.forwarded": "Переслано",
    "messageItem.forwardedFrom": "Переслано от {name}",
    "messageItem.forwardedEmoteActor": "Отправитель",
    "messageItem.requestKeys": "Запросить ключи",
    "messageItem.keysRequested": "Ключи запрошены",
    "messageItem.requestKeysHelp":
        "Повторить попытку, проверить резервную копию ключей и запросить ключ этого сообщения у сеансов отправителя",
    "messageItem.replyPreviewPoll": "Опрос",
    "messageItem.replyPreviewImage": "Изображение",
    "messageItem.replyPreviewVideo": "Видео",
    "messageItem.replyPreviewAudio": "Аудио",
    "messageItem.replyPreviewFile": "Файл",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# вложение} few {# вложения} many {# вложений} other {# вложения}}",
    "messageItem.galleryLabel":
        "Галерея, {n, plural, one {# элемент} few {# элемента} many {# элементов} other {# элемента}}",
    "messageItem.galleryOpenItem": "Открыть {name}",
    "messageItem.galleryDownload": "Скачать {name}",
    "messageItem.galleryEmpty": "Пустая галерея",
    "messageItem.edited": "(изменено)",
    "messageItem.messageLoading": "Загрузка сообщения",
    "codeBlock.showMore": "Показать больше",
    "codeBlock.showLess": "Показать меньше",
    "messageItem.decryptingImage": "Расшифровка изображения...",
    "messageItem.couldnTDecryptImage": "Не удалось расшифровать изображение",
    "messageItem.imageUnavailable": "[Изображение недоступно]",
    "messageItem.imageLoadFailed": "Не удалось загрузить изображение",
    "messageItem.largeImage": "Слишком большое для предпросмотра.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Всё равно открыть",
    "messageItem.spoiler": "Спойлер",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Открыть GIF",
    "messageItem.revealSpoiler": "Показать спойлер",
    "messageItem.decryptingVideo": "Расшифровка видео...",
    "messageItem.couldnTDecryptVideo": "Не удалось расшифровать видео",
    "messageItem.couldnTDownloadVideo": "Не удалось загрузить видео",
    "messageItem.couldnTDownloadImage": "Не удалось загрузить изображение",
    "messageItem.mediaTooLargeForServer":
        "Слишком большой файл для вашего сервера ({size}, лимит {limit})",
    "messageItem.video": "Видео",
    "messageItem.canTBePlayedHere": "Здесь воспроизвести нельзя",
    "messageItem.playbackFailedClickToRetry":
        "Не удалось воспроизвести · Нажмите, чтобы повторить",
    "messageItem.clickToPlay": "{videoDuration} · Нажмите для воспроизведения",
    "messageItem.clickToPlay2": "Нажмите для воспроизведения",
    "messageItem.audio": "Аудио",
    "messageItem.kb": "{toFixed} КБ",
    "messageItem.mb": "{toFixed} МБ",
    "mediaProgress.ofTotal": "{loaded} из {total}",
    "messageItem.fileAttachment": "Вложенный файл",
    "messageItem.download": "Скачать",
    "messageItem.openThread": "Открыть обсуждение",
    "messageItem.failedToSend": "Не удалось отправить.",
    "sendError.blockedByEarlier":
        "Не отправлено: предыдущее сообщение в этой комнате не отправилось, а сообщения уходят по порядку. Сначала повторите или удалите его.",
    "sendError.retryAll": "Повторить все",
    "sendError.retryAllFailed":
        "Не удалось повторно отправить сообщения. Проверьте подключение и попробуйте снова.",
    "messageItem.waitingOnEarlier":
        "Не отправлено: ожидает предыдущее неотправленное сообщение.",
    "sendError.blockedByPolicyServer":
        "Заблокировано сервером политик этой комнаты",
    "sendError.blockedByPolicyServerReason":
        "Заблокировано сервером политик этой комнаты: {reason}",
    "messageItem.retrying": "Повторная попытка…",
    "messageItem.showWhoReadThisMessage":
        "Показать, кто прочитал это сообщение",
    "messageItem.readThis":
        "{count, plural, one {# человек прочитал это} few {# человека прочитали это} many {# человек прочитали это} other {# человека прочитали это}}",
    "messageItem.readBy": "Прочитали",
    "messageItem.messageActions": "Действия с сообщением",
    "messageItem.editMessage": "Изменить сообщение",
    "messageItem.delete": "Удалить?",
    "messageItem.yesDeleteMessage": "Да, удалить сообщение",
    "messageItem.yes": "Да",
    "messageItem.noKeepMessage": "Нет, оставить сообщение",
    "messageItem.no": "Нет",
    "messageItem.deleteMessage": "Удалить сообщение",
    "messageItem.unpinMessage": "Открепить сообщение",
    "messageItem.pinMessage": "Закрепить сообщение",
    "messageItem.addReaction": "Добавить реакцию",
    "messageItem.quickReact": "Быстрая реакция",
    "messageItem.reactWith": "Отреагировать {emoji}",
    "messageItem.couldnTAddReaction": "Не удалось добавить реакцию.",
    "messageItem.reply": "Ответить",
    "messageItem.replyInThread": "Ответить в обсуждении",
    "messageItem.forwardMessage": "Переслать сообщение",
    "messageItem.moreActions": "Другие действия",
    "messageItem.linkCopied": "Ссылка скопирована!",
    "messageItem.copyMessageLink": "Копировать ссылку на сообщение",
    "messageItem.linkCopied2": "Ссылка скопирована",
    "messageItem.couldnTDeleteTheMessage": "Не удалось удалить сообщение",
    "messageItem.couldnTCopyTheMessageLink":
        "Не удалось скопировать ссылку на сообщение",
    "messageItem.failedToUnpinMessage": "Не удалось открепить сообщение",
    "messageItem.failedToPinMessage": "Не удалось закрепить сообщение",
    "messageItem.couldNotOpenTheMatrixLink": "Не удалось открыть ссылку Matrix",
    "messageItem.viewSource": "Исходный код",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Исходный код сообщения",
    "viewSource.decrypted": "Расшифрованное событие",
    "viewSource.encrypted": "Исходное (зашифрованное) событие",
    "viewSource.copied": "Скопировано",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Удалить сообщение",
    "messageRedactAction.removeThisMessage": "Удалить это сообщение?",
    "messageRedactAction.removing": "Удаление…",
    "messageRedactAction.failedToRemoveMessage": "Не удалось удалить сообщение",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Пожаловаться на сообщение",
    "messageReportAction.reportSent": "Жалоба отправлена",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Почему вы жалуетесь на это сообщение?",
    "messageReportAction.markAsExtremelyOffensive":
        "Отметить как крайне оскорбительное",
    "messageReportAction.reporting": "Отправка жалобы…",
    "messageReportAction.report": "Пожаловаться",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Поиск сообщений",
    "messageSearchPanel.thisRoom": "Эта комната",
    "messageSearchPanel.allRooms": "Все комнаты",
    "messageSearchPanel.searchSpace": "Поиск в {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Поиск (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Поиск сообщений в этой комнате.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Поиск сообщений во всех комнатах.",
    "messageSearchPanel.thisSpace": "Это пространство",
    "messageSearchPanel.thisSpaceTitle": "Пространство: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Поиск сообщений во всех комнатах пространства {name}.",
    "messageSearchPanel.dateToday": "Сегодня",
    "messageSearchPanel.dateYesterday": "Вчера",
    "messageSearchPanel.dateWeekAgo": "7 дней назад",
    "messageSearchPanel.dateMonthAgo": "30 дней назад",
    "messageSearchPanel.dateThisMonth": "Этот месяц",
    "messageSearchPanel.dateThisYear": "Этот год",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "Совпадений среди загруженных пока результатов нет.",
    "messageSearchPanel.noResultsFor":
        "Нет результатов по запросу «{searched}».",
    "messageSearchPanel.searchFailed": "Не удалось выполнить поиск",
    "messageSearchPanel.jumpFailed":
        "Не удалось найти это сообщение на сервере.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Сообщения",
    "messagesMediaSettings.writing": "Набор сообщений",
    "messagesMediaSettings.previews": "Предпросмотр",
    "messagesMediaSettings.viewingMedia": "Просмотр медиа",
    "messagesMediaSettings.sendingMedia": "Отправка медиа",
    "messagesMediaSettings.emojiReactions": "Эмодзи и реакции",
    "messagesMediaSettings.showMatrixIds": "Показывать Matrix ID",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server вместо отображаемых имён",
    "messagesMediaSettings.readReceiptAvatars": "Аватары отметок о прочтении",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Кто прочитал сообщение. Ваши отметки видны другим.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Удерживать для открытия меню сообщения",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "На сенсорных экранах. Если выключено, меню открывает касание.",
    "messagesMediaSettings.checkSpelling": "Проверять орфографию",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Также управляет автозаменой на этом устройстве",
    "messagesMediaSettings.linkPreviews": "Предпросмотр ссылок",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Если выключено, сервер не загружает страницы по ссылкам",
    "messagesMediaSettings.sendLinkPreviews":
        "Прикреплять предпросмотр ссылок к отправляемым сообщениям",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "В приложениях для ПК и Android сайты видят ваш IP",
    "messagesMediaSettings.autoplayGifVideos": "Автовоспроизведение GIF-видео",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Если выключено, нажмите для воспроизведения",
    "messagesMediaSettings.pauseVideosOffScreen":
        "Приостанавливать видео вне экрана",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Экономит заряд. Продолжать нужно вручную.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Отправлять видео, которые начинают воспроизводиться быстрее",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "MP4 воспроизводится во время загрузки. Качество то же.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Отправлять фото, которые появляются быстрее",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "JPEG становится чётче по мере загрузки. Качество то же.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Удалять местоположение и другие метаданные из загружаемых файлов",
    "messagesMediaSettings.stripMetadataDescription":
        "GPS-координаты, данные камеры и другие скрытые сведения",
    "messagesMediaSettings.stripMetadataWarning":
        "Внимание: если это выключено, отправляемые файлы могут раскрыть ваши личные данные, в том числе место съёмки.",
    "messagesMediaSettings.hideEmojiCodes": "Скрывать коды эмодзи",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "В поле ввода видна только картинка своего эмодзи, без :кода:",
    "messagesMediaSettings.hideRecentEmoji":
        "Скрыть раздел недавно использованных эмодзи",
    "messagesMediaSettings.hideRecentEmojiDescription": "Вверху панели эмодзи",
    "messagesMediaSettings.recentEmojiCount":
        "Сколько недавних эмодзи показывать",
    "messagesMediaSettings.recentEmojiCountDescription": "Вверху панели эмодзи",
    "messagesMediaSettings.quickReactions": "Быстрые реакции",
    "messagesMediaSettings.quickReactionsDescription":
        "Недавние эмодзи как быстрые реакции в меню сообщений",
    "messagesMediaSettings.quickReactionsOff": "Выкл.",
    "messagesMediaSettings.randomizeFileNames": "Случайные имена файлов",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Случайные буквы и цифры. Расширение сохраняется.",
    "messagesMediaSettings.sendGifsAsGifv": "Отправлять GIF как GIF-видео",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Намного меньше. Некоторые приложения покажут обычное видео.",
    "messagesMediaSettings.discordImportTitle": "Импорт избранного из Discord",
    "messagesMediaSettings.discordImportDescription":
        "Из приложения Discord. Загруженным GIF нужен сервис обновления ссылок.",
    "messagesMediaSettings.discordImportButton": "Импортировать",
    "messagesMediaSettings.discordImportBusy": "Проверка ссылок...",
    "messagesMediaSettings.discordImportChecking":
        "Проверка ссылок... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {Импортирован # GIF.} other {Импортировано # GIF.}}",
    "messagesMediaSettings.discordImportSkipped":
        "Пропущено {discord} загруженных в Discord и {broken} неработающих ссылок.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {Этот GIF уже в избранном.} other {Все # GIF уже в избранном.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Не удалось найти данные настольного приложения Discord на этом компьютере.",
    "messagesMediaSettings.discordImportNoneImportable":
        "Не удалось импортировать ни одного GIF.",
    "messagesMediaSettings.discordImportFailed":
        "Не удалось импортировать избранное из Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {Не удалось скопировать # GIF, загруженный в Discord.} few {Не удалось скопировать # GIF, загруженных в Discord.} many {Не удалось скопировать # GIF, загруженных в Discord.} other {Не удалось скопировать # GIF, загруженных в Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Сервис обновления Discord",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Ссылки на GIF, загруженные в Discord, со временем истекают. Чтобы импортировать и их, укажите адрес сервиса обновления, который вы запускаете сами (services/discord-refresh-proxy в исходном коде Zam). GIF будут загружены на ваш домашний сервер.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Ссылки на GIF, загруженные в Discord, со временем истекают. Zam обновляет их через сервис обновления и загружает GIF на ваш домашний сервер. Оставьте поле пустым, чтобы использовать встроенный сервис, или укажите адрес сервиса, который вы запускаете сами (services/discord-refresh-proxy в исходном коде Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Использовать свой сервис обновления",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Укажите адрес https:// (http:// работает только на этом компьютере).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Не удалось подключиться к сервису обновления Discord.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "Сервис обновления Discord ограничивает количество запросов. Попробуйте позже.",
    "messagesMediaSettings.discordRefreshHttpError":
        "Сервис обновления Discord вернул ошибку ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "Сервис обновления Discord отклонил ключ этого приложения.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "Сервис обновления Discord отправил ответ, который Zam не смог прочитать.",
    "messagesMediaSettings.defaultTab": "Вкладка по умолчанию",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "На какой вкладке открывается выбор GIF.",
    "messagesMediaSettings.defaultGifTab": "Вкладка GIF по умолчанию",
    "messagesMediaSettings.favourites": "Избранное",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Банк звуков",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Звуки инструментов, используемые для воспроизведения вложений MIDI.",
    "midiSoundBank.system": "Системный",
    "midiSoundBank.included": "Встроенный",
    "midiSoundBank.custom": "Свой",
    "midiSoundBank.noSystemSoundBankFound":
        "На этом устройстве не найден системный банк звуков, поэтому используется встроенный.",
    "midiSoundBank.chooseFile": "Выбрать файл",
    "midiSoundBank.chooseAnotherFile": "Выбрать другой файл",
    "midiSoundBank.saving": "Сохранение…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Свой: файл SF2, SF3 или DLS до 256 МБ, хранится на этом устройстве.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Используйте файл SF2, SF3 или DLS.",
    "midiSoundBank.thatFileIsEmpty": "Этот файл пуст.",
    "midiSoundBank.fileIsTooLarge":
        "Этот файл слишком большой (максимум 256 МБ).",
    "midiSoundBank.notASoundBank": "Этот файл не является банком звуков.",
    "midiSoundBank.couldNotSave":
        "Не удалось сохранить банк звуков на этом устройстве (возможно, хранилище заполнено).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Тестовый диалог",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Маршрут push-уведомлений",
    "pushRoute.intro":
        "Push-уведомления никогда не содержат текст сообщений. В них есть ID комнаты и сообщения, число непрочитанных и случайная метка вашего аккаунта. Само сообщение Zam затем получает с вашего сервера. От маршрута зависит, кто ещё может это прочитать.",
    "pushRoute.auto": "Автоматически",
    "pushRoute.autoHint":
        "Напрямую, если ваш сервер это поддерживает и всё работает. Иначе через собственный шлюз Matrix push-сервера, если он есть, или через ретранслятор.",
    "pushRoute.autoHintBrowser":
        "Напрямую, если ваш сервер это поддерживает и всё работает. Иначе через ретранслятор.",
    "pushRoute.direct": "Напрямую, с шифрованием",
    "pushRoute.directHint":
        "Ваш сервер → push-сервер → это устройство. Никто по пути не может их прочитать. Push-сервер видит только время отправки и размер.",
    "pushRoute.directUnsupported": "Ваш сервер это не поддерживает (MSC4174).",
    "pushRoute.directMixed":
        "Здесь недоступно: ваши аккаунты на разных серверах, а браузер принимает push-уведомления только от одного отправителя.",
    "pushRoute.relay": "Ретранслятор, с шифрованием",
    "pushRoute.relayHint":
        "Ваш сервер → ретранслятор → push-сервер → это устройство. Ретранслятор ({host}) может их прочитать. Push-сервер видит только время отправки и размер.",
    "pushRoute.gateway": "Шлюз Matrix, без шифрования",
    "pushRoute.gatewayHint":
        "Ваш сервер → шлюз → push-сервер → это устройство. Прочитать их могут и шлюз, и push-сервер. Некоторые push-серверы сами служат шлюзом, для остальных это общедоступный {host}.",
    "pushRoute.inUse": "Используемый маршрут",
    "pushRoute.encryptedFull":
        "Зашифровано. Ни один сервер по пути не может прочитать ваши push.",
    "pushRoute.encryptedPartial":
        "Зашифровано, но ретранслятор может прочитать ваши push.",
    "pushRoute.encryptedNone":
        "Не зашифровано. Все серверы по пути могут прочитать ваши push.",
    "pushRoute.hopEncrypted": "Не может прочитать ваши push",
    "pushRoute.hopNotEncrypted": "Может прочитать ваши push",
    "pushRoute.hopServer": "Ваш сервер",
    "pushRoute.hopRelay": "Ретранслятор",
    "pushRoute.hopGateway": "Шлюз Matrix",
    "pushRoute.hopPush": "Push-сервер",
    "pushRoute.hopDevice": "Это устройство",
    "pushRoute.seesServer": "Отправляет push и знает, что в нём",
    "pushRoute.seesDevice": "Открывает push",
    "pushRoute.seesIds": "Видит ID, число и метку",
    "pushRoute.seesSealed": "Видит только время отправки и размер",
    "pushRoute.confirming":
        "Ожидание проверочного push от вашего сервера. Это занимает до минуты.",
    "pushRoute.unconfirmed":
        "Проверочный push от вашего сервера не пришёл, поэтому уведомления этим путём могут не приходить. Выберите другой маршрут.",
    "pushRoute.unconfirmedAuto":
        "Ваш сервер поддерживает прямую отправку, но проверочный push не пришёл. Zam использует другой маршрут и повторит попытку через день.",
    "pushRoute.unsupported":
        "Это устройство не получает push-уведомления: этим маршрутом их нельзя отправить. Выберите другой.",
    "pushRoute.shell":
        "Это устройство не получает push-уведомления: установленное приложение слишком старое, чтобы их расшифровать. Обновите его или выберите другой маршрут.",
    "pushRoute.autoHintFcm":
        "Напрямую, если ваш сервер это поддерживает и всё работает. Иначе через ретранслятор. Если зашифрованные push-уведомления не приходят на это устройство вовремя, используются обычные от Google.",
    "pushRoute.fcm": "Google (Firebase), без шифрования",
    "pushRoute.fcmHint":
        "Ваш сервер → ретранслятор → Google → это устройство. Прочитать их могут и ретранслятор ({host}), и Google.",
    "pushRoute.slow":
        "Ретранслятор не помечает зашифрованные push-уведомления как срочные, поэтому в спящем режиме они могут приходить с опозданием. В таком случае выберите другой маршрут.",
    "pushRoute.slowDirect":
        "Ваш сервер не помечает прямые push-уведомления как срочные, поэтому они могут приходить с опозданием, пока устройство спит. Автоматический режим использует вместо них ретранслятор.",
    "pushRoute.lost":
        "Зашифрованный проверочный push от ретранслятора не пришёл, поэтому уведомления по этому маршруту могут не приходить. Выберите другой маршрут.",
    "pushRoute.noAddress":
        "Google не выдал этому устройству адрес для зашифрованных push-уведомлений, поэтому по этому маршруту они не приходят. Выберите другой маршрут.",
    "pushRoute.plain":
        "Зашифрованные push-уведомления не приходят на это устройство вовремя, поэтому Zam использует обычные от Google, без шифрования. Позже он повторит попытку.",
    "pushRoute.switchFailed": "Не удалось изменить маршрут push-уведомлений",
    "notificationSettings.thisDevice": "Это устройство",
    "notificationSettings.systemPermission": "Системное разрешение",
    "notificationSettings.pushNotifications": "Push-уведомления",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "Разрешение заблокировано в системных настройках",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Уведомления здесь не поддерживаются",
    "notificationSettings.allowThisAppToSendNotifications":
        "Разрешить этому приложению отправлять уведомления",
    "notificationSettings.requesting": "Запрос…",
    "notificationSettings.blocked": "Заблокировано",
    "notificationSettings.unavailable": "Недоступно",
    "notificationSettings.enable": "Включить",
    "notificationSettings.pushService": "Push-служба",
    "notificationSettings.iosPushTitle": "Push-уведомления iOS",
    "notificationSettings.iosPushModeLabel": "Ретранслятор push",
    "notificationSettings.iosPushModeDescription":
        "Установленные вне магазинов сборки iOS получают уведомления через внешнее приложение-ретранслятор или сопутствующее веб-приложение.",
    "notificationSettings.iosPushModeOff": "Выключено",
    "notificationSettings.iosPushModeBark": "Bark (Рекомендуется для звонков)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "Сопутствующее Web Push приложение (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "URL push Bark",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Установите Bark из App Store, затем вставьте сюда URL вашего сервера Bark и ключ устройства.",
    "notificationSettings.iosPushNtfyUrlLabel": "URL топика ntfy",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Установите ntfy из App Store, подпишитесь на трудноугадываемый топик и вставьте сюда его полный URL.",
    "notificationSettings.iosPushNtfyTokenLabel":
        "Токен доступа (необязательно)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Сохранить и зарегистрировать",
    "notificationSettings.iosPushSaving": "Сохранение...",
    "notificationSettings.iosPushSaved": "Ретранслятор push зарегистрирован.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Введите действительный URL Bark https://, включая ключ устройства.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Введите действительный URL топика ntfy https://.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "Токен доступа не должен содержать переносов строк.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Отправлять детали незашифрованных сообщений через ретранслятор push",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Имена и незашифрованный текст проходят через шлюз",
    "notificationSettings.iosPushSendUnencryptedWarning":
        'Предупреждение о конфиденциальности: включение этой настройки отправляет имена отправителей, названия комнат и текст сообщений из незашифрованных комнат через шлюз push Sygnal, Bark/ntfy и Apple APNs. Зашифрованные комнаты по-прежнему раскрывают только метаданные отправителя и комнаты и отображают "Зашифрованное сообщение". Оставьте эту настройку выключенной, чтобы пуши содержали только ID события.',
    "notificationSettings.iosPushPwaDescription":
        'Получайте полные уведомления со сквозным шифрованием, превью отправителя и текста через Web Push. Откройте эту ссылку в Safari, нажмите "Поделиться", затем "На экран «Домой»", откройте Zam Push с домашнего экрана, чтобы войти, подтвердить шифрование и включить уведомления.',
    "notificationSettings.iosPushPwaOpenSafari": "Открыть ссылку настройки",
    "notificationSettings.iosPushPwaCopyLink": "Копировать ссылку",
    "notificationSettings.iosPushPwaCopied": "Ссылка скопирована",
    "notificationSettings.iosPushActiveBark":
        "Активно: ретранслятор Bark зарегистрирован.",
    "notificationSettings.iosPushActiveNtfy":
        "Активно: ретранслятор ntfy зарегистрирован.",
    "notificationSettings.iosPushActivePwa":
        "Активно: управляется сопутствующим Web Push приложением.",
    "notificationSettings.iosPushActiveOff":
        "Push-уведомления отключены на этом устройстве iOS.",
    "notificationSettings.test": "Тестовое уведомление",
    "notificationSettings.testHint":
        "Показывает уведомление сейчас, чтобы проверить, разрешает ли система уведомления от Zam.",
    "notificationSettings.testPopUpsOff":
        "Для всплывающих уведомлений выбрано «Нет», поэтому сообщения не будут их показывать.",
    "notificationSettings.testSend": "Отправить",
    "notificationSettings.testBody": "Уведомления от Zam работают.",
    "notificationSettings.testFailed":
        "Система не показала уведомление ({reason}).",
    "notificationSettings.desktopPush": "Уведомлять, когда Zam закрыт",
    "notificationSettings.desktopPushHint":
        "Push-уведомление запускает Zam в фоне, чтобы показать его, после чего Zam закрывается. Сообщения идут через службу UnifiedPush.",
    "notificationSettings.desktopPushNoDistributor":
        "Служба UnifiedPush не найдена. В KDE установите KUnifiedPush и выберите push-сервер в Параметрах системы.",
    "notificationSettings.desktopPushActionRequired":
        "У службы UnifiedPush ещё нет push-сервера. В KDE выберите его в Параметрах системы и включите это снова.",
    "notificationSettings.desktopPushFailed":
        "Служба UnifiedPush отклонила регистрацию. Выключите и включите это, чтобы повторить попытку.",
    "notificationSettings.desktopPushWaiting": "Ожидание службы UnifiedPush…",
    "notificationSettings.desktopPushHintWindows":
        "Push-уведомление запускает Zam в фоне, чтобы показать его, после чего Zam закрывается. Уведомления идут через Microsoft и никогда не содержат текст сообщений.",
    "notificationSettings.desktopPushActiveWindows":
        "Включено. Windows запускает Zam, когда приходит сообщение.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows не приняла регистрацию. Проверьте подключение, затем выключите и включите это, чтобы повторить попытку.",
    "notificationSettings.pushServiceLabel": "Доставка через",
    "notificationSettings.pushServiceDescription":
        "Когда приложение закрыто. UnifiedPush работает без Google.",
    "notificationSettings.pushServiceAutomatic": "Автоматически",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), недоступно здесь",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "Дистрибьютор UnifiedPush не установлен. Установите его (например, ntfy), чтобы получать уведомления без сервисов Google.",
    "notificationSettings.pushServiceActiveFcm":
        "Сейчас используется Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Сейчас используется UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "Push-служба не активна, поэтому уведомления приходят, только пока приложение открыто.",
    "notificationSettings.pushServiceSwitchFailed":
        "Не удалось переключить push-службу",
    "notificationSettings.sound": "Звук",
    "notificationSettings.notificationSound": "Звук уведомления",
    "notificationSettings.playASoundForLoudNotifications":
        "Проигрывать звук для громких уведомлений",
    "notificationSettings.desktopAlerts": "Оповещения на рабочем столе",
    "notificationSettings.taskbarFlash": "Мигание на панели задач",
    "notificationSettings.popUps": "Всплывающие окна",
    "notificationSettings.popUpNotifications": "Всплывающие уведомления",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Пока Zam в фоне",
    "notificationSettings.multipleDevices": "Несколько устройств",
    "notificationSettings.quietOnMyOtherDevices":
        "Тишина на моих других устройствах",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Пока используемое устройство не простоит столько времени",
    "notificationSettings.custom": "Своё…",
    "notificationSettings.customQuietDurationInMinutes":
        "Своя длительность тишины в минутах",
    "notificationSettings.minutesMax":
        "минут (максимум {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Не удалось сохранить в вашей учётной записи - на других устройствах может остаться прежняя настройка. Проверьте подключение и повторите.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Повторить сохранение настройки тишины на других устройствах",
    "notificationSettings.retrying": "Повторная попытка…",
    "notificationSettings.notificationRules": "Правила уведомлений",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Громко = уведомление со звуком · Тихо = уведомление без звука · Выкл. = без уведомления",
    "notificationSettings.ruleLevelLoud": "Громко",
    "notificationSettings.ruleLevelSilent": "Тихо",
    "notificationSettings.ruleLevelOff": "Выкл.",
    "notificationSettings.keywordHighlights": "Выделение ключевых слов",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Получайте уведомление, когда сообщение содержит слово или фразу. Регистр не учитывается;",
    "notificationSettings.and": "и",
    "notificationSettings.areWildcards": "- подстановочные знаки.",
    "notificationSettings.addAKeyword": "Добавить ключевое слово…",
    "notificationSettings.newKeyword": "Новое ключевое слово",
    "notificationSettings.noKeywordRulesYet":
        "Правил для ключевых слов пока нет.",
    "notificationSettings.behaviorFor": "Поведение для {pattern}",
    "notificationSettings.enable2": "Включить {pattern}",
    "notificationSettings.loudOnly": "Только громкие",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Только уведомления со звуком",
    "notificationSettings.silentAndLoud": "Тихие и громкие",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Каждое уведомление, громкое или тихое",
    "notificationSettings.none": "Нет",
    "notificationSettings.neverAlertOnThisDevice":
        "Никогда не оповещать на этом устройстве",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Не удалось сохранить настройку уведомлений",
    "notificationSettings.highlightSound": "Выделение + звук",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Уведомлять с выделением и звуком",
    "notificationSettings.highlight": "Выделение",
    "notificationSettings.notifyWithAHighlight": "Уведомлять с выделением",
    "notificationSettings.notify": "Уведомлять",
    "notificationSettings.notifyWithoutAHighlight": "Уведомлять без выделения",
    "notificationSettings.failedToAddKeyword":
        "Не удалось добавить ключевое слово",
    "notificationSettings.failedToUpdateKeyword":
        "Не удалось обновить ключевое слово",
    "notificationSettings.failedToDeleteKeyword":
        "Не удалось удалить ключевое слово",
    "notificationSettings.accountNotificationsOff":
        "Уведомления для этой учётной записи отключены",
    "notificationSettings.accountNotificationsOffDetail":
        "Выключены на сервере, ни одно устройство не уведомляет",
    "notificationSettings.accountNotifications":
        "Уведомления для этой учётной записи",
    "notificationSettings.accountNotificationsDetail":
        "На всех ваших устройствах",
    "notificationSettings.thisDeviceNotifications":
        "Уведомления на этом устройстве",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Всплывающие окна, звуки и push. Другие устройства не затронуты.",
    "notificationSettings.couldNotUpdateNotifications":
        "Не удалось обновить настройки уведомлений",
    "notificationSettings.turnOn": "Включить",
    "notificationSettings.couldNotTurnOnNotifications":
        "Не удалось включить уведомления",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Очистить все",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Не удалось обновить уведомления сервера. Нажмите, чтобы повторить.",
    "notificationsPanel.noNotifications": "Уведомлений нет.",
    "notificationsPanel.jumpToMessage": "Перейти к сообщению:",
    "notificationsPanel.message": "(сообщение)",
    "notificationsPanel.invitedYouTo": "Приглашает вас в {roomName}",
    "notificationsPanel.unread": "Не прочитано",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "В очереди",
    "outboxStrip.sending": "Отправка…",
    "outboxStrip.failed": "Не удалось",
    "outboxStrip.sendNow": "Отправить сейчас",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Выберите эмодзи статуса",
    "ownStatusEditor.whatSHappening": "Что происходит?",
    "ownStatusEditor.statusText": "Текст статуса",
    "ownStatusEditor.clearStatus": "Очистить статус",
    "ownStatusEditor.couldNotSaveStatus": "Не удалось сохранить статус",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Закреплённые сообщения",
    "pinnedMessagesPanel.noPinnedMessages": "Закреплённых сообщений нет.",
    "pinnedMessagesPanel.jump": "Перейти",
    "pinnedMessagesPanel.unpin": "Открепить",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Плагин",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Назад к плагинам",
    "pluginSettingsForm.settings": "Настройки плагина {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "У этого плагина нет настроек.",
    "pluginSettingsForm.moveUp": "Переместить вверх",
    "pluginSettingsForm.moveDown": "Переместить вниз",
    "pluginSettingsForm.removeRow": "Удалить строку",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Назад",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Синхронизируйте включённые плагины и их настройки с вашей учётной записью Matrix (иначе они хранятся отдельно на каждом устройстве). Перед получением показывается, что изменится, прежде чем что-либо запустится.",
    "pluginsSettings.pushToAccount": "Отправить в учётную запись",
    "pluginsSettings.pullFromAccount": "Получить из учётной записи",
    "pluginsSettings.thisPullWill": "При получении будет:",
    "pluginsSettings.addRepos": "Добавлены репозитории: {join}",
    "pluginsSettings.installFromRepos":
        "Установлено из их репозиториев: {join}",
    "pluginsSettings.couldNotInstall":
        "Применено, но эти плагины не удалось установить: {join}",
    "pluginsSettings.enable": "Включено: {join}",
    "pluginsSettings.disable": "Отключено: {join}",
    "pluginsSettings.updateSettingsFor": "Обновлены настройки для: {join}",
    "pluginsSettings.setAutoUpdate": "Задано автообновление: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Задано автообновление по плагинам: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Не установлено на этом устройстве (установите из раздела «Обзор», затем получите снова): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Менять нечего; уже синхронизировано.",
    "pluginsSettings.apply": "Применить",
    "pluginsSettings.installed": "Установленные",
    "pluginsSettings.noPluginsInstalled": "Плагины не установлены.",
    "pluginsSettings.needsUpdate": "Требуется обновление",
    "pluginsSettings.updateToV": "Обновить до v{value}",
    "pluginsSettings.updating": "Обновление...",
    "pluginsSettings.update": "Обновить",
    "pluginsSettings.pluginSettings": "Настройки плагина",
    "pluginsSettings.enable2": "Включить {name}",
    "pluginsSettings.working": "Выполняется...",
    "pluginsSettings.autoUpdateThisPlugin":
        "Автоматически обновлять этот плагин",
    "pluginsSettings.autoDefault": "По умолчанию ({value})",
    "pluginsSettings.autoOn": "Вкл.",
    "pluginsSettings.autoOff": "Выкл.",
    "pluginsSettings.confirmRemove": "Подтвердите удаление {name}",
    "pluginsSettings.removePlugin": "Удалить плагин",
    "pluginsSettings.remove": "Удалить {name}",
    "pluginsSettings.browse": "Обзор",
    "pluginsSettings.noPluginsInThisRepoYet":
        "В этом репозитории пока нет плагинов.",
    "pluginsSettings.install": "Установить",
    "pluginsSettings.repos": "Репозитории",
    "pluginsSettings.official": "Официальный",
    "pluginsSettings.fromServer": "Установлено этим сервером",
    "pluginsSettings.localFolder": "Локальная папка",
    "pluginsSettings.loadFromFolder": "Загрузить плагин из папки",
    "pluginsSettings.loadFromFolderHint":
        "Для разработки плагина: выберите папку с его manifest.json и сборкой или папку репозитория, содержащую несколько таких папок плагинов. Zam хранит копию и запускает её как любой плагин; после пересборки нажмите «Перезагрузить». Плагин выполняет код с полным доверием, поэтому загружайте только папки, которые вы написали сами или которым доверяете.",
    "pluginsSettings.chooseFolder": "Выбрать папку",
    "pluginsSettings.reload": "Перезагрузить",
    "pluginsSettings.reloading": "Перезагрузка…",
    "pluginsSettings.reloadFromFolder": "Перезагрузить из папки",
    "pluginsSettings.removeRepo": "Удалить репозиторий",
    "pluginsSettings.addARepo": "Добавить репозиторий",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Сторонние репозитории выполняют код с полным доверием и полным доступом к вашей учётной записи и сообщениям. Добавляйте только те, которым доверяете.",
    "pluginsSettings.ownerRepoOrGithubUrl":
        "владелец/репозиторий или URL GitHub",
    "pluginsSettings.repoHost": "Хостинг репозитория",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Другой",
    "pluginsSettings.customRepoUrl": "https://git.example.com/owner/repo",
    "pluginsSettings.customRepoHint":
        "Репозиторий на сервере Forgejo или Gitea. Сервер должен разрешать кросс-доменные запросы (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "Не удалось связаться с {host}. Проверьте, что он доступен и разрешает кросс-доменные запросы (CORS).",
    "pluginsSettings.addRepo": "Добавить репозиторий",
    "pluginsSettings.syncPlugins": "Синхронизация плагинов",
    "pluginsSettings.disableAllPlugins": "Отключить все плагины",
    "pluginsSettings.autoUpdatePlugins": "Автообновление плагинов",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Автоматически получать новые версии плагинов из репозиториев.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Набор ваших плагинов отправлен в учётную запись.",
    "pluginsSettings.pushFailed": "Не удалось отправить.",
    "pluginsSettings.pullFailed": "Не удалось получить.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Синхронизированный набор плагинов применён.",
    "pluginsSettings.updateFailed": "Не удалось обновить.",
    "pluginsSettings.couldnTRemovePlugin":
        "Не удалось удалить плагин: {message}",
    "pluginsSettings.couldnTRemovePlugin2": "Не удалось удалить плагин.",
    "pluginsSettings.cannotAddThisRepo":
        "Не удаётся добавить этот репозиторий.",
    "pluginsSettings.noIndexJson": "Нет index.json ({status})",
    "pluginsSettings.installFailed": "Не удалось установить.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Итоговые результаты",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Результаты откроются, когда опрос завершится",
    "pollBody.chooseUpTo": "· выберите до {maxSelections}",
    "pollBody.selected": "выбрано",
    "pollBody.submitting": "Отправка…",
    "pollBody.submitVote": "Отправить голос",
    "pollBody.closeThisPoll": "Завершить этот опрос?",
    "pollBody.closing": "Завершение…",
    "pollBody.closePoll": "Завершить опрос",
    "pollBody.pollUnsupportedFormat": "[Опрос - неподдерживаемый формат]",
    "pollBody.failedToSubmitVote": "Не удалось отправить голос",
    "pollBody.failedToClosePoll": "Не удалось завершить опрос",
    "pollBody.voteCount":
        "{count, plural, one {# голос} few {# голоса} many {# голосов} other {# голоса}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "привет",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Конфиденциальность",
    "privacySafetySettings.privateReadReceipts":
        "Приватные отметки о прочтении",
    "privacySafetySettings.editHistory": "История правок",
    "privacySafetySettings.editHistoryFull": "Сохранять полную историю",
    "privacySafetySettings.editHistoryLatest":
        "Сохранять только последнюю правку",
    "privacySafetySettings.editHistoryHidden": "Скрыть также исходный текст",
    "privacySafetySettings.editHistoryFullHint":
        "Предыдущие версии изменённого сообщения остаются видимыми.",
    "privacySafetySettings.editHistoryLatestHint":
        "Предыдущие версии удаляются после каждой правки.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Сначала отправляет заглушку "_", а затем редактирует до настоящего текста. Другие приложения показывают каждое сообщение как изменённое, а их уведомления могут показывать "_".',
    "hiddenHistory.editFailed":
        "Не удалось отправить текст сообщения, поэтому сообщение удалено.",
    "hiddenHistory.copyText": "Копировать текст",
    "privacySafetySettings.sendTypingIndicators":
        "Отправлять индикатор набора текста",
    "privacySafetySettings.indexEncryptedRooms":
        "Индексировать зашифрованные комнаты на этом устройстве",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Позволяет искать в них. При выключении копия удаляется.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Приостанавливать фоновую индексацию на лимитных подключениях",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Ждёт Wi-Fi при мобильном интернете или экономии трафика",
    "privacySafetySettings.letOthersInARoomSee":
        "Другие в комнате видят, что вы печатаете",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Другие не видят, докуда вы дочитали. Можно менять для комнат.",
    "privacySafetySettings.streamerMode": "Режим стримера",
    "privacySafetySettings.streamerModeHint":
        "Размывает имена, фото и данные аккаунта на этом устройстве",
    "privacySafetySettings.hideFromCapture": "Скрывать Zam при захвате экрана",
    "privacySafetySettings.hideFromCaptureHint":
        "От снимков и показа экрана, даже ваших. Не от всех программ на macOS.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Скрывать текст сообщений в уведомлениях",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Показывает только отправителя и комнату, на этом устройстве",
    "privacySafetySettings.gifPickerMedia": "Медиа в выборе GIF",
    "privacySafetySettings.gifPickerMediaHint":
        "«Напрямую» грузит с сайтов GIF, они увидят ваш IP",
    "privacySafetySettings.gifPickerDirect": "Напрямую",
    "privacySafetySettings.gifPickerDirectTitle":
        "Загружать избранные GIF прямо с Tenor, GIPHY и KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Домашний сервер",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Загружать только копию, сохранённую с каждым избранным",
    "privacySafetySettings.linkPreviewMedia": "Медиа предпросмотра ссылок",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "«Всё» грузит и с других сайтов, они увидят ваш IP",
    "privacySafetySettings.blockedUsers": "Заблокированные пользователи",
    "privacySafetySettings.hiddenStickerSenders":
        "Скрытые отправители стикеров",
    "privacySafetySettings.all": "Все",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Также загружать вставки YouTube, X/Twitter, Bluesky, Instagram, TikTok и GIF прямо с этих сайтов",
    "privacySafetySettings.homeserverOnly": "Только домашний сервер",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Загружать только то медиа предпросмотра, которое отдаёт ваш домашний сервер",
    "privacySafetySettings.off": "Выкл.",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Никогда не загружать медиа предпросмотра автоматически",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "Больше о вас",
    "profileFieldsEditor.cardPreview": "Предпросмотр карточки",
    "profileFieldsEditor.banner": "Баннер",
    "profileFieldsEditor.yourBanner": "Ваш баннер",
    "profileFieldsEditor.changeBanner": "Сменить баннер",
    "profileFieldsEditor.showWhenIAmInA": "Показывать, когда я в звонке",
    "profileFieldsEditor.addsInACallToYour":
        "Показывает «В звонке» в профиле во время звонков",
    "profileFieldsEditor.pronouns": "Местоимения",
    "profileFieldsEditor.pronounsPlaceholder": "он/его, она/её, они/их",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Разделяйте запятыми, самые предпочтительные - первыми.",
    "profileFieldsEditor.status": "Статус",
    "profileFieldsEditor.statusEmoji": "Эмодзи статуса",
    "profileFieldsEditor.pickAStatusEmoji": "Выберите эмодзи статуса",
    "profileFieldsEditor.onHolidayUntilThe23rd": "В отпуске до 23-го",
    "profileFieldsEditor.statusText": "Текст статуса",
    "profileFieldsEditor.bio": "О себе",
    "profileFieldsEditor.tellPeopleAboutYourself": "Расскажите людям о себе",
    "profileFieldsEditor.timezone": "Часовой пояс",
    "profileFieldsEditor.timezoneRegion": "Регион часового пояса",
    "profileFieldsEditor.notSet": "Не задано",
    "profileFieldsEditor.timezoneCity": "Город часового пояса",
    "profileFieldsEditor.chooseACity": "Выберите город",
    "profileFieldsEditor.europeLondon": "Europe/London",
    "profileFieldsEditor.useMine": "Мой",
    "profileFieldsEditor.usernameColour": "Цвет имени пользователя",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Цвет имени пользователя в тёмных темах",
    "profileFieldsEditor.darkThemes": "тёмные темы",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Цвет имени пользователя в светлых темах",
    "profileFieldsEditor.lightThemes": "светлые темы",
    "profileFieldsEditor.resetToDefault": "Сбросить по умолчанию",
    "profileFieldsEditor.chooseAColour": "Выберите цвет",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Один цвет для тёмных тем и один для светлых, чтобы ваше имя оставалось читаемым в любом случае.",
    "profileFieldsEditor.links": "Ссылки",
    "profileFieldsEditor.label": "Подпись",
    "profileFieldsEditor.linkLabel": "Подпись ссылки",
    "profileFieldsEditor.httpsExampleOrg": "https://example.org",
    "profileFieldsEditor.linkAddress": "Адрес ссылки",
    "profileFieldsEditor.removeLink": "Удалить ссылку",
    "profileFieldsEditor.addLink": "Добавить ссылку",
    "profileFieldsEditor.saved": "Сохранено",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Используйте название часового пояса, например Europe/London.",
    "profileFieldsEditor.chooseACity2": "Выберите город.",
    "profileFieldsEditor.bannerUploadFailed": "Не удалось загрузить баннер",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Не удалось сохранить поля профиля",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Скрыть",
    "profileFooter.switchAccounts": "Сменить учётную запись",
    "profileFooter.unknown": "Неизвестно",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Push-шлюз",
    "pushDiagnostics.notificationRelay": "Ретранслятор уведомлений",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Push-уведомления передаются через этот шлюз. Он видит, из каких комнат и от кого вам приходят уведомления, но никогда не видит текст сообщений.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Внимание: ваш домашний сервер направляет push-уведомления этого устройства на другой шлюз ({join}). Метаданные ваших уведомлений видит именно он, а не указанный выше.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Проверено: ваш домашний сервер направляет уведомления на этот шлюз.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Push-уведомления для этой учётной записи пока не зарегистрированы.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Не удалось отобразить код подтверждения.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "QR-код для подтверждения устройства",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Новый личный чат",
    "quickActions.createRoomInSpace": "Создать комнату в пространстве",
    "quickActions.createNewRoom": "Создать новую комнату",
    "quickActions.createNewSpace": "Создать новое пространство",
    "quickActions.joinRoomByAddress": "Присоединиться к комнате по адресу",
    "quickActions.createARoom": "Создать комнату",
    "quickActions.createASpace": "Создать пространство",
    "quickActions.newDirectMessage": "Новый личный чат",
    "quickActions.joinARoom": "Присоединиться к комнате",
    "quickActions.spaceName": "Название пространства",
    "quickActions.roomName": "Название комнаты",
    "quickActions.mySpace": "Моё пространство",
    "quickActions.optional": "(необязательно)",
    "quickActions.additionalCreators": "Дополнительные создатели (комната v12)",
    "quickActions.additionalCreatorsHint":
        "Другие пользователи, которые станут создателями новой комнаты наравне с вами. В комнате v12 права создателя нельзя отнять.",
    "quickActions.starterRooms": "Добавить текстовую и голосовую комнаты",
    "quickActions.starterRoomsHint":
        "Любой, кого вы пригласите в пространство, сможет в них войти.",
    "quickActions.starterTextName": "общее",
    "quickActions.starterVoiceName": "Голосовая",
    "quickActions.whatSThisSpaceAbout": "О чём это пространство?",
    "quickActions.whatSThisRoomAbout": "О чём эта комната?",
    "quickActions.opensStraightIntoACallMessages":
        "Сразу открывается звонок. Сообщения тоже работают.",
    "quickActions.enableEncryption": "Включить шифрование",
    "quickActions.canTBeTurnedOffLater": "Позже отключить нельзя.",
    "quickActions.findSomeoneToMessage": "Найдите, кому написать…",
    "quickActions.encryptThisDm": "Зашифровать этот личный чат",
    "quickActions.openTheDm": "Открыть личный чат",
    "quickActions.roomAddressOrId": "Адрес или ID комнаты",
    "quickActions.roomServerCom": "#room:server.com",
    "quickActions.requestSentYouLlBeAble":
        "Запрос отправлен - вы сможете присоединиться, как только вас впустят.",
    "quickActions.youCanTJoinThisRoom":
        "Вы не можете присоединиться к этой комнате напрямую, но можете запросить вступление.",
    "quickActions.requestToJoin": "Запросить вступление",
    "quickActions.create": "Создать",
    "quickActions.somethingWentWrong": "Что-то пошло не так",
    "quickActions.enterARoomAddressRoomServer":
        "Введите адрес комнаты (#room:server.com) или ID комнаты (!id:server.com)",
    "quickActions.couldNotSendTheJoinRequest":
        "Не удалось отправить запрос на вступление",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Поиск адреса…",
    "joins.notFound": "По этому адресу комната не найдена",
    "joins.space": "Пространство",
    "joins.memberCount":
        "{count, plural, one {{formatted} участник} few {{formatted} участника} many {{formatted} участников} other {{formatted} участника}}",
    "joins.alreadyJoined": "Вы уже в этой комнате",
    "joins.open": "Открыть",
    "joins.hintSlow":
        "В {name} {count} участников, и вашего сервера в ней пока нет. Присоединение может занять несколько минут.",
    "joins.hintMaybe":
        "Большая комната. Если вашего сервера в ней пока нет, присоединение может занять несколько минут.",
    "joins.phaseJoining": "Подключение…",
    "joins.phaseLoading": "Загрузка комнаты…",
    "joins.closeHint":
        "Это окно можно закрыть. Присоединение продолжится, и комната появится в вашем списке.",
    "joins.continueInBackground": "Продолжить в фоне",
    "joins.tryAgain": "Повторить",
    "joins.joined": "Вы присоединились к {name}",
    "joins.timedOut":
        "Ваш сервер прервал присоединение через {elapsed}. Большие комнаты могут подключаться дольше, чем позволяет сервер. Попробуйте ещё раз.",
    "joins.timedOutShort": "Прервано сервером через {elapsed}",
    "joins.failed": "Не удалось присоединиться к этой комнате",
    "joins.section": "Присоединение",
    "joins.dismiss": "Скрыть",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Реакции",
    "reactionsViewer.count":
        "{count, plural, one {# реакция} few {# реакции} many {# реакций} other {# реакции}}",
    "reactionsViewer.empty": "У этого сообщения нет реакций.",
    "reactionsViewer.removeYours": "Убрать вашу реакцию",
    "reactionsViewer.sending": "отправка…",
    "reactionsViewer.couldNotRemove": "Не удалось убрать вашу реакцию.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "ещё +{overflow}",
    "reactorPopover.reactedWith": "Отреагировали: {label}",
    "reactorPopover.userList": "Список пользователей",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Изменить вложение",
    "renameAttachmentDialog.filename": "Имя файла",
    "renameAttachmentDialog.playAsGif": "Воспроизводить как GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Воспроизводится по кругу без звука, как GIF.",
    "renameAttachmentDialog.markSpoiler": "Пометить как спойлер",
    "renameAttachmentDialog.markSpoilerHint":
        "Скрывает изображение под обложкой, пока его не нажмут.",
    "renameThreadDialog.nameThread": "Назвать обсуждение",
    "renameThreadDialog.renameThread": "Переименовать обсуждение",
    "renameThreadDialog.threadName": "Название обсуждения",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Все в комнате видят это название в Zam. Другие приложения Matrix его не показывают.",
    "renameThreadDialog.removeName": "Удалить название",
    "renameThreadDialog.couldNotSaveTheName": "Не удалось сохранить название",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Обзор комнат",
    "roomDirectory.onYourHomeserver": "на вашем домашнем сервере",
    "roomDirectory.publicRooms": "Публичные комнаты {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} комнат",
    "roomDirectory.searchRooms": "Поиск комнат…",
    "roomDirectory.serverOptional": "Сервер (необязательно)",
    "roomDirectory.search": "Поиск",
    "roomDirectory.changeServer": "Сменить сервер",
    "roomDirectory.joined": "Вы участник",
    "roomDirectory.noRoomsFound": "Комнаты не найдены.",
    "roomDirectory.space": "Пространство",
    "roomDirectory.open": "Открытая",
    "roomDirectory.knockOnly": "Только по запросу",
    "roomDirectory.requestToJoin": "Запросить вступление",
    "roomDirectory.requested": "Запрос отправлен",
    "roomDirectory.somethingWentWrong": "Что-то пошло не так",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Политики комнаты",
    "roomInfo.policyServer": "Сервер политик: {server}",
    "roomInfo.aclBlocked": "Заблокированные серверы: {servers}",
    "roomInfo.aclOnly": "Только эти серверы: {servers}",
    "roomInfo.aclNoneAllowed": "Ни один сервер не разрешён",
    "roomInfo.aclIpBlocked": "Серверы по IP-адресу заблокированы",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Другие параметры комнаты",
    "roomHeaderOverflowMenu.unread": "непрочитано",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} непрочитанное упоминание} few {{badge} непрочитанных упоминания} many {{badge} непрочитанных упоминаний} other {{badge} непрочитанных упоминания}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} закреплённое сообщение} few {{badge} закреплённых сообщения} many {{badge} закреплённых сообщений} other {{badge} закреплённых сообщения}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} непрочитанное уведомление} few {{badge} непрочитанных уведомления} many {{badge} непрочитанных уведомлений} other {{badge} непрочитанных уведомления}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} элемент} few {{badge} элемента} many {{badge} элементов} other {{badge} элемента}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} участник} few {{badge} участника} many {{badge} участников} other {{badge} участника}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Готово",
    "roomList.reorderRooms": "Изменить порядок комнат",
    "roomList.spaceSettings": "Настройки пространства",
    "roomList.sortDmsBy": "Сортировать ЛС",
    "roomList.dmSortRecent": "По последнему сообщению",
    "roomList.dmSortUnread": "Сначала непрочитанные",
    "roomList.dmSortOnline": "Сначала в сети",
    "roomList.dmSortName": "По имени (А–Я)",
    "roomList.sortRoomsBy": "Сортировать комнаты",
    "roomList.sortRooms": "Сортировка комнат",
    "roomList.sortDms": "Сортировка личных сообщений",
    "roomList.roomSortManual": "По умолчанию",
    "roomList.roomSortRecent": "Последнее сообщение",
    "roomList.roomSortUnread": "Сначала непрочитанные",
    "roomList.roomSortMentions": "Сначала упоминания",
    "roomList.roomSortName": "По имени (А–Я)",
    "roomList.roomSortCreatedOldest": "По дате создания (сначала старые)",
    "roomList.roomSortCreatedNewest": "По дате создания (сначала новые)",
    "roomList.searchMessages": "Поиск сообщений",
    "roomList.pendingInvites": "Ожидающие приглашения",
    "roomList.wantsToMessageYou": "Хочет вам написать",
    "roomList.showAllInvites": "Показать все приглашения ({count})",
    "roomList.inVoice": "{name} - в голосовой",
    "roomList.orderValue": "Значение порядка",
    "roomList.roomSettings": "Настройки комнаты",
    "roomList.favourites": "Избранное",
    "roomList.channels": "Комнаты",
    "roomList.rooms": "Комнаты",
    "roomList.lowPriority": "Низкий приоритет",
    "roomList.browseRooms": "Обзор комнат",
    "roomList.members": "Участников: {numMembers}",
    "roomList.requested": "Запрос отправлен",
    "roomList.cancelRequest": "Отменить запрос",
    "roomList.youCanTJoinThisRoom":
        "Вы не можете присоединиться к этой комнате напрямую - запросить вступление?",
    "roomList.notNow": "Не сейчас",
    "roomList.requestToJoin": "Запросить вступление",
    "roomList.muted": "Без звука",
    "roomList.directMessages": "Личные сообщения",
    "roomList.previewYou": "Вы: {text}",
    "roomList.search": "Поиск комнат",
    "roomList.oldRooms": "Старые комнаты",
    "roomList.filterPlaceholder": "Найти комнату",
    "roomList.filterNoMatches": "Нет подходящих комнат",
    "roomList.filterClear": "Очистить",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Беседы",
    "roomList.noRoomsYet": "Комнат пока нет",
    "roomList.emptyCategory": "Нет комнат",
    "roomList.copyRoomLink": "Копировать ссылку на комнату",
    "roomList.markAsRead": "Отметить прочитанным",
    "roomList.markAsUnread": "Отметить как непрочитанное",
    "roomList.addToSpace": "Добавить в пространство",
    "roomList.clickAgainToLeave": "Нажмите ещё раз, чтобы выйти",
    "roomList.clickAgainToLeaveLastMember":
        "Вы единственный участник, поэтому после вашего выхода никто не сможет присоединиться. Нажмите ещё раз, чтобы выйти",
    "roomList.leaveRoom": "Покинуть комнату",
    "roomList.couldNotSendTheJoinRequest":
        "Не удалось отправить запрос на вступление",
    "roomList.orderMustBeBetween0And":
        "Порядок должен быть от 0 до 1 - вместо этого использовано {value}.",
    "roomList.failedToSetOrder": "Не удалось задать порядок",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Перейти к сообщению",
    "roomMediaPanel.media": "Медиа",
    "roomMediaPanel.closeMediaPanel": "Закрыть панель медиа",
    "roomMediaPanel.hideWidgetInvites": "Скрыть приглашения виджетов",
    "roomMediaPanel.showWidgetInvites": "Показать приглашения виджетов",
    "roomMediaPanel.media2": "Медиа ({length}{value})",
    "roomMediaPanel.files": "Файлы ({length}{value})",
    "roomMediaPanel.tryAgain": "Повторить",
    "roomMediaPanel.play": "{name} - воспроизвести",
    "roomMediaPanel.video": "Видео",
    "roomMediaPanel.audio": "Аудио",
    "roomMediaPanel.file": "Файл",
    "roomMediaPanel.decryptingMedia": "Расшифровка медиа",
    "roomMediaPanel.decryptingMedia2": "Расшифровка медиа...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "Не удалось загрузить медиа",
    "roomMediaPanel.couldNotLoadThisMedia": "Не удалось загрузить это медиа.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "В последних нескольких сотнях сообщений медиа не найдено.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "В последних нескольких сотнях сообщений файлов не найдено.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "В этой комнате пока нет изображений и видео.",
    "roomMediaPanel.noFilesInThisRoomYet": "В этой комнате пока нет файлов.",
    "roomMediaPanel.couldNotLoadMedia": "Не удалось загрузить медиа.",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "Не удалось загрузить больше медиа.",
    "roomMediaPanel.failedToDownloadAttachment": "Не удалось скачать вложение",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Закрыть настройки",
    "roomSettings.settings": "{name} - Настройки",
    "roomSettings.roomAvatar": "Аватар комнаты",
    "roomSettings.roomName": "Название комнаты",
    "roomSettings.saved": "Сохранено!",
    "roomSettings.saveChanges": "Сохранить изменения",
    "roomSettings.advanced": "Дополнительно",
    "roomSettings.spaceId": "ID пространства",
    "roomSettings.publicAddress": "Публичный адрес",
    "roomSettings.roomId": "ID комнаты",
    "roomSettings.copied": "Скопировано!",
    "roomSettings.roomVersionV": "Версия комнаты: v{getVersion}",
    "roomSettings.upgradeRoom": "Обновить комнату…",
    "roomSettings.thisCreatesANewRoomOn":
        "Будет создана новая комната версии v{recommendedVersion}, а эта будет помечена как заменённая. Участники будут перенаправлены в новую комнату.",
    "roomSettings.upgrading": "Обновление…",
    "roomSettings.upgradeRoom2": "Обновить комнату",
    "roomSettings.additionalCreators": "Дополнительные создатели (комната v12)",
    "roomSettings.additionalCreatorsHint":
        "Другие пользователи, которые станут создателями обновлённой комнаты наравне с вами. В комнате v12 права создателя нельзя отнять.",
    "roomSettings.whoCanJoin": "Кто может присоединиться?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Участники пространства - присоединиться может любой из {parentSpaceNames}",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Участники пространства - присоединиться может любой из родительского пространства",
    "roomSettings.joinRuleInvite":
        "По приглашению - участников нужно приглашать",
    "roomSettings.joinRuleKnock":
        "По запросу - пользователи могут попросить о вступлении",
    "roomSettings.joinRulePublic": "Открытая - присоединиться может любой",
    "roomSettings.messageHistory": "История сообщений",
    "roomSettings.historyWorldReadable": "Все (включая гостей)",
    "roomSettings.historyShared": "Все, кто присоединился",
    "roomSettings.historyInvited": "Участники с момента приглашения",
    "roomSettings.historyJoined": "Участники с момента вступления",
    "roomSettings.guestAccess": "Гостевой доступ",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Разрешить гостям присоединяться без учётной записи",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Гости - это анонимные учётные записи, которые домашний сервер создаёт по требованию. Многие серверы полностью отключают гостевую регистрацию, и тогда это не действует.",
    "roomSettings.discoverability": "Обнаруживаемость",
    "roomSettings.addresses": "Адреса",
    "roomSettings.loadingAddresses": "Загрузка адресов…",
    "roomSettings.noAddressesYet": "Адресов пока нет.",
    "roomSettings.main": "Основной",
    "roomSettings.remove": "Удалить {alias}",
    "roomSettings.mainAddress": "Основной адрес",
    "roomSettings.joinPublic": "Открытая",
    "roomSettings.joinInvite": "По приглашению",
    "roomSettings.joinKnock": "По запросу",
    "roomSettings.joinSpace": "Участники пространства",
    "roomSettings.noMainAddress": "Нет основного адреса",
    "roomSettings.set": "Задать",
    "roomSettings.myRoom": "my-room",
    "roomSettings.serverAccessControl": "Управление доступом серверов",
    "roomSettings.policyServer": "Сервер политик",
    "roomSettings.policyServerNone": "Нет",
    "roomSettings.policyServerHint":
        "Домашние серверы просят этот сервер одобрять каждое сообщение в комнате. Его правила задаёт тот, кто его администрирует.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Определите, какие домашние серверы могут участвовать в этой комнате. Подстановочные знаки:",
    "roomSettings.matchesAnyCharacters": "соответствует любым символам,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "соответствует одному. Запрещённые серверы исключаются из федерации для этой комнаты.",
    "roomSettings.noServerAclIsSetAll":
        "ACL серверов не задан. Участвовать могут все серверы.",
    "roomSettings.allowedServersOnePerLine":
        "Разрешённые серверы (по одному в строке)",
    "roomSettings.deniedServersOnePerLine":
        "Запрещённые серверы (по одному в строке)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Разрешить серверы, заданные прямым IP-адресом",
    "roomSettings.saveServerAcl": "Сохранить ACL серверов",
    "roomSettings.youDoNotHavePermissionTo":
        "У вас нет прав изменять ACL серверов этой комнаты.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Действует для пространства и всех его комнат.",
    "roomSettings.notificationLevel": "Уровень уведомлений",
    "roomSettings.encryption": "Шифрование",
    "roomSettings.encrypted": "Зашифровано",
    "roomSettings.notEncrypted": "Не зашифровано",
    "roomSettings.messagesInThisRoomAreEnd":
        "Сообщения в этой комнате защищены сквозным шифрованием. Это нельзя отключить.",
    "roomSettings.roomKey": "Ключ комнаты",
    "roomSettings.resetRoomKey": "Сбросить ключ комнаты",
    "roomSettings.resetRoomKeyHint":
        "Если люди не могут прочитать ваши сообщения здесь, ваше следующее сообщение будет использовать новый ключ и снова передаст его каждому сеансу в комнате.",
    "roomSettings.couldNotResetRoomKey": "Не удалось сбросить ключ комнаты",
    "roomSettings.enableEncryption": "Включить шифрование",
    "roomSettings.typeToConfirm":
        "Введите {ENABLE_ENCRYPTION_CONFIRM_PHRASE} для подтверждения",
    "roomSettings.enabling": "Включение…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Уровень доступа, необходимый для каждого действия (0–100).",
    "roomSettings.nameAnyThread": "Называть любое обсуждение",
    "roomSettings.joinCallsVoiceVideo":
        "Присоединяться к звонкам (голос/видео)",
    "roomSettings.perm.groupMessages": "Сообщения",
    "roomSettings.perm.groupCalls": "Звонки и местоположение",
    "roomSettings.perm.groupRoom": "Настройки комнаты",
    "roomSettings.perm.groupModeration": "Участники и модерация",
    "roomSettings.perm.groupDefaults": "Общие значения по умолчанию",
    "roomSettings.perm.groupCustom": "Пользовательские типы событий",
    "roomSettings.perm.sendMessages": "Отправлять сообщения",
    "roomSettings.perm.sendStickers": "Отправлять стикеры",
    "roomSettings.perm.react": "Добавлять реакции",
    "roomSettings.perm.redactOwn": "Удалять свои сообщения и реакции",
    "roomSettings.perm.createPolls": "Создавать опросы",
    "roomSettings.perm.votePolls": "Голосовать в опросах",
    "roomSettings.perm.endPolls": "Завершать опросы",
    "roomSettings.perm.nameThreads": "Называть свои обсуждения",
    "roomSettings.perm.offerFiles": "Предлагать прямую передачу файлов",
    "roomSettings.perm.ringCalls": "Вызывать участников при начале звонка",
    "roomSettings.perm.disconnectFromCall": "Отключать других от звонков",
    "roomSettings.perm.liveLocation":
        "Делиться местоположением в реальном времени",
    "roomSettings.perm.roomName": "Менять название",
    "roomSettings.perm.roomTopic": "Менять тему",
    "roomSettings.perm.roomAvatar": "Менять аватар",
    "roomSettings.perm.roomAddresses": "Менять адреса",
    "roomSettings.perm.joinRules": "Менять, кто может присоединиться",
    "roomSettings.perm.historyVisibility": "Менять видимость истории",
    "roomSettings.perm.guestAccess": "Менять доступ для гостей",
    "roomSettings.perm.encryption": "Включать шифрование",
    "roomSettings.perm.powerLevels": "Менять права и роли",
    "roomSettings.perm.serverAcl": "Менять список доступа серверов",
    "roomSettings.perm.pins": "Закреплять сообщения",
    "roomSettings.perm.spaceChildren":
        "Управлять комнатами в этом пространстве",
    "roomSettings.perm.roleTags": "Редактировать теги ролей",
    "roomSettings.perm.widgets": "Управлять виджетами",
    "roomSettings.perm.emotes": "Управлять эмодзи и стикерами",
    "roomSettings.perm.soundboard": "Управлять саундбордом",
    "roomSettings.perm.upgrade": "Обновлять комнату",
    "roomSettings.perm.invite": "Приглашать участников",
    "roomSettings.perm.kick": "Исключать участников",
    "roomSettings.perm.ban": "Блокировать участников",
    "roomSettings.perm.redactOthers": "Удалять чужие сообщения",
    "roomSettings.perm.usersDefault": "Уровень участников по умолчанию",
    "roomSettings.perm.eventsDefault": "Прочие события",
    "roomSettings.perm.eventsDefaultHint":
        "Любой тип события, не относящийся к состоянию, без собственного уровня выше.",
    "roomSettings.perm.stateDefault": "Прочие изменения настроек",
    "roomSettings.perm.stateDefaultHint":
        "Любой тип события состояния без собственного уровня выше.",
    "roomSettings.perm.inherited": "по умолчанию",
    "roomSettings.perm.mixed": "смешанный",
    "roomSettings.perm.mixedValue": "Разные",
    "roomSettings.perm.customLevel": "Свой уровень",
    "roomSettings.perm.mixedHint":
        "У этих типов событий разные уровни. Изменение здесь задаст их все.",
    "roomSettings.perm.useDefault": "Использовать по умолчанию",
    "roomSettings.perm.encryptedLocked":
        "Здесь включено шифрование, поэтому это зависит от «Отправлять сообщения».",
    "roomSettings.perm.encryptedNote":
        "Эта комната зашифрована. Сервер видит большинство сообщений только как зашифрованные события, поэтому стикеры, опросы, названия обсуждений и предложения файлов зависят от «Отправлять сообщения». Реакции и удаления не шифруются и имеют собственные уровни.",
    "roomSettings.perm.customHint":
        "Задайте уровень для любого другого типа события, например отправляемого ботом или другим клиентом.",
    "roomSettings.perm.customTypePlaceholder":
        "Тип события, напр. com.example.event",
    "roomSettings.perm.addCustom": "Добавить",
    "roomSettings.perm.removeCustom": "Удалить",
    "roomSettings.perm.customTypeEmpty": "Введите тип события",
    "roomSettings.perm.customTypeInvalid":
        "Тип события не может содержать пробелы",
    "roomSettings.perm.customTypeTooLong": "Этот тип события слишком длинный",
    "roomSettings.perm.customTypeExists":
        "Для этого типа события уже задан уровень",
    "roomSettings.invite": "Приглашать",
    "roomSettings.searchMembers": "Поиск участников…",
    "roomSettings.banned": "Заблокированные ({length})",
    "roomSettings.pendingJoinRequests":
        "Ожидающие запросы на вступление ({length})",
    "roomSettings.deny": "Отклонить",
    "roomSettings.approve": "Одобрить",
    "roomSettings.unban": "Разблокировать",
    "roomSettings.noBannedMembers": "Заблокированных участников нет",
    "roomSettings.you": " (вы)",
    "roomSettings.setRole": "Назначить роль…",
    "roomSettings.admin100": "Администратор (100)",
    "roomSettings.moderator50": "Модератор (50)",
    "roomSettings.member0": "Участник (0)",
    "roomSettings.roleTags": "Теги ролей",
    "roomSettings.roleTagsHint":
        "Название, цвет и значок для каждого уровня прав (MSC3949). Уровни без тега используют ближайший меньший.",
    "roomSettings.roleTagLevel": "Уровень прав",
    "roomSettings.roleTagName": "Название",
    "roomSettings.roleTagColor": "Цвет",
    "roomSettings.roleTagIcon": "Значок (эмодзи)",
    "roomSettings.roleTagPickEmoji": "Выбрать эмодзи",
    "roomSettings.roleTagUploadIcon": "Загрузить изображение",
    "roomSettings.roleTagRemoveIcon": "Удалить значок",
    "roomSettings.addRoleTag": "Добавить тег",
    "roomSettings.removeRoleTag": "Удалить тег",
    "roomSettings.saveRoleTags": "Сохранить теги",
    "roomSettings.roleTagsSaved": "Теги ролей сохранены",
    "roomSettings.roleTagsSaveFailed":
        "Не удалось сохранить теги ролей: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Два тега используют уровень прав {level}",
    "roomSettings.roleTagNameRequired": "Каждому тегу нужно название",
    "roomSettings.roleTagLevelInvalid": "Уровень прав должен быть целым числом",
    "roomSettings.roleTagClearColor": "Убрать цвет",
    "roomSettings.customLevel": "Особый ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "В этой комнате пока нет тегов; показаны стандартные.",
    "roomSettings.muted1": "Без права писать (-1)",
    "roomSettings.kick": "Исключить",
    "roomSettings.ban": "Заблокировать",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Скрывать сообщения этого пользователя везде (хранится в вашей учётной записи)",
    "roomSettings.setThe": "Задайте поле",
    "roomSettings.fieldOnEachChildRoomTo":
        "в каждой дочерней комнате, чтобы управлять порядком сортировки (лексикографическим). Оставьте пустым для сортировки по времени создания.",
    "roomSettings.suggested": "Рекомендуемая",
    "roomSettings.removeSuggestedHint": "Убрать пометку «рекомендуемая»",
    "roomSettings.markAsSuggested": "Пометить как рекомендуемую",
    "roomSettings.unsuggest": "Не рекомендовать",
    "roomSettings.suggest": "Рекомендовать",
    "roomSettings.order": "порядок",
    "roomSettings.removeFromSpace": "Убрать из пространства",
    "roomSettings.noChildRooms": "Нет дочерних комнат",
    "roomSettings.useYourGlobalNotificationSettings":
        "Использовать ваши общие настройки уведомлений.",
    "notificationLevel.all": "Все",
    "notificationLevel.mentions": "Упоминания",
    "notificationLevel.mute": "Заглушить",
    "roomSettings.allMessages": "Все сообщения",
    "roomSettings.notifyForEveryMessage": "Уведомлять о каждом сообщении.",
    "roomSettings.mentionsOnly": "Только упоминания",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Уведомлять только об @упоминаниях и ключевых словах.",
    "roomSettings.neverNotify": "Никогда не уведомлять.",
    "roomSettings.failedToUpdateNotifications":
        "Не удалось обновить уведомления.",
    "roomSettings.failedToEnableEncryption": "Не удалось включить шифрование",
    "roomSettings.failedToSave": "Не удалось сохранить",
    "roomSettings.uploadFailed": "Не удалось загрузить",
    "roomSettings.failedToUpgradeRoom": "Не удалось обновить комнату",
    "roomSettings.failedToSaveServerAcl": "Не удалось сохранить ACL серверов",
    "roomSettings.couldNotChangeVisibility": "Не удалось изменить видимость",
    "roomSettings.couldNotLoadThisRoomS":
        "Не удалось загрузить адреса этой комнаты",
    "roomSettings.couldNotAddThatAddress": "Не удалось добавить этот адрес",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Этот адрес опубликован как один из адресов комнаты, а у вас нет прав отменить его публикацию, поэтому удалить его нельзя. Обратитесь к администратору комнаты.",
    "roomSettings.couldNotRemoveThatAddress": "Не удалось удалить этот адрес",
    "roomSettings.couldNotSetTheMainAddress":
        "Не удалось задать основной адрес",
    "roomSettings.failed": "Не удалось",
    "roomSettings.muted": "Без права писать",
    "roomSettings.admin": "Администратор",
    "roomSettings.moderator": "Модератор",
    "roomSettings.member": "Участник",
    "roomSettings.creatorLabel": "Создатель",
    "roomSettings.failedToUpdateSuggestion": "Не удалось обновить рекомендацию",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Показывать эту комнату в каталоге сервера",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Показывать это пространство в каталоге сервера",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Показывает комнату по ID. Чтобы её находили по названию, нужен также опубликованный адрес - добавьте его ниже.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Показывает пространство по ID. Чтобы его находили по названию, нужен также опубликованный адрес - добавьте его ниже.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Опубликованный адрес позволяет людям находить эту комнату и присоединяться к ней по названию, а не по ID.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Опубликованный адрес позволяет людям находить это пространство и присоединяться к нему по названию, а не по ID.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Выберите, как эта комната будет вас уведомлять.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Выберите, как это пространство будет вас уведомлять.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Выберите, что показать",
    "screenSharePicker.noPreview": "Нет предпросмотра",
    "screenSharePicker.screens": "Экраны",
    "screenSharePicker.windows": "Окна",
    "screenSharePicker.quality": "Качество: {quality}",
    "screenSharePicker.audio": "Звук",
    "screenSharePicker.audioAuto": "Звук приложения окна или весь звук экрана",
    "screenSharePicker.audioSystemExceptZam": "Весь звук, кроме Zam",
    "screenSharePicker.audioSystem": "Весь системный звук",
    "screenSharePicker.audioApps": "Приложения",
    "screenSharePicker.audioNone": "Без звука",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Разрешение",
    "screenShareQualityChips.frameRate": "Частота кадров",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "Видеокодек",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "Кодируется на вашей видеокарте",
    "screenShareQualityChips.codecSoftware": "Кодируется на вашем процессоре",
    "screenShareQualityChips.codecHint":
        "Для вашей камеры и демонстрации экрана. Перечислены только кодеки, которые могут воспроизвести все в звонке.",
    "screenShareQualityChips.codecBackupHint":
        "Кто-то в звонке не может воспроизвести {codec}, поэтому ему отправляется копия в H.264, что требует больше исходящего трафика.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Кто-то в этом зашифрованном звонке не может воспроизвести {picked}, поэтому вы отправляете {current}, пока он не выйдет.",
    "screenShareQualityChips.bitrate": "Максимальный битрейт",
    "screenShareQualityChips.bitrateUpTo": "До",
    "screenShareQualityChips.bitrateCapHint":
        "Это предел, а не цель: демонстрация использует только то, что нужно картинке и что способно передать ваше соединение, не выше этого значения.",
    "screenShareQualityChips.bitrateAuto": "Автоматически",
    "screenShareQualityChips.bitrateAutoHint":
        "Без ограничения: трансляция отправляет столько, сколько сейчас тянет ваше соединение, и снижает поток, когда канал переполняется или зритель отстаёт.",
    "screenShareQualityChips.bitrateAutoNow":
        "Ваша отдача сейчас около {upload}.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Скорость отдачи отслеживается в реальном времени во время отправки видео.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Ограничено скоростью отдачи, которую вы указали: {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Необязательно. Укажите скорость отдачи, чтобы трансляция не превышала её; оставьте пустым, чтобы следовать за соединением.",
    "screenShareQualityChips.uploadOverride": "Скорость отдачи (Мбит/с)",
    "screenShareQualityChips.uploadOverrideAuto": "Авто",
    "screenShareQualityChips.kbps": "{n} кбит/с",
    "screenShareQualityChips.mbps": "{n} Мбит/с",
    "screenShareQualityChips.nativeCapture": "Помощник захвата Windows",
    "screenShareQualityChips.nativeCaptureHint":
        "Захватывает и кодирует трансляцию в отдельном процессе, чтобы требовательная игра не вызывала рывков. Применится к следующей трансляции.",
    "screenShareQualityChips.obsCapture": "Захват игр OBS",
    "screenShareQualityChips.obsCaptureBusy":
        "Загрузка файлов захвата игр OBS...",
    "screenShareQualityChips.obsCaptureSource":
        "Использует файлы захвата игр OBS Studio 33.0.3 (GPL-2.0-or-later), загруженные из релиза OBS на GitHub.",
    "screenShareQualityChips.obsCaptureLicense": "Лицензия",
    "screenShareQualityChips.obsCaptureSourceCode": "Исходный код",
    "screenShareQualityChips.obsCaptureSourceArchive": "Архив исходного кода",
    "screenShareQualityChips.borderlessCapture": "Захват окна без рамки",
    "screenShareQualityChips.borderlessCaptureHint":
        "Скрывает жёлтую рамку вокруг общих окон в Windows 10. Использует больше ресурсов процессора и добавляет небольшую задержку.",
    "screenShareQualityChips.obsCaptureHelp":
        "Использует файлы захвата игр OBS Studio. Античит должен воспринимать это так же, как захват игр OBS, но Zam не может гарантировать, что это не будет заблокировано или отмечено. Используйте на свой страх и риск.",
    "screenShareQualityChips.obsCaptureFailed":
        "Не удалось настроить захват игр OBS. Проверьте подключение и попробуйте снова.",
    "screenShareQualityChips.shareSystemAudio": "Передавать системный звук",
    "screenShareQualityChips.appliesToNextShare":
        "Применится к следующей демонстрации",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Передавать системный звук (применится к следующей демонстрации)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality":
        "Качество демонстрации экрана",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Показаны последние загруженные данные - они могут быть устаревшими.",
    "securitySettings.securityEncryption": "Безопасность и шифрование",
    "securitySettings.setUpRecoverySoYourCross":
        "Настройте восстановление, чтобы ваша идентичность перекрёстной подписи и история зашифрованных сообщений сохранялись после выхода на всех устройствах.",
    "securitySettings.verification": "Подтверждение",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Состояние шифрования в этом сеансе неизвестно.",
    "securitySettings.endToEndEncryption": "Сквозное шифрование",
    "securitySettings.crossSigning": "Перекрёстная подпись",
    "securitySettings.recoverySecureBackup":
        "Восстановление (защищённая резервная копия)",
    "securitySettings.keysInSecretStorage": "Ключи в защищённом хранилище",
    "securitySettings.passphraseUnlock": "Разблокировка парольной фразой",
    "securitySettings.thisSession": "Этот сеанс",
    "securitySettings.backupKeyOnThisSession":
        "Ключ резервной копии в этом сеансе",
    "securitySettings.statusUnknown": "Неизвестно",
    "securitySettings.statusReady": "Готово",
    "securitySettings.statusSetUp": "Настроено",
    "securitySettings.statusStored": "Сохранены",
    "securitySettings.statusNotStored": "Не сохранены",
    "securitySettings.statusAvailable": "Доступно",
    "securitySettings.statusKeyOnly": "Только ключ",
    "securitySettings.statusMatches": "Совпадает",
    "securitySettings.statusNotLoaded": "Не загружен",
    "securitySettings.recoveryKeyId": "ID ключа восстановления:",
    "securitySettings.setUpRecovery": "Настроить восстановление",
    "securitySettings.approveOnAccountPageHint":
        "Ваш сервер может попросить подтвердить это на странице учётной записи.",
    "securitySettings.approveOnAccountPage":
        "Подтвердите на странице учётной записи",
    "securitySettings.approveOnAccountPageBody":
        "Вашему серверу нужно, чтобы вы разрешили это изменение. Откройте страницу учётной записи, подтвердите сброс вашей криптографической идентичности, затем вернитесь и продолжите.",
    "securitySettings.approveOnAccountPageRetry":
        "Сервер ещё не получил подтверждение. Подтвердите на странице учётной записи, затем продолжайте.",
    "securitySettings.openAccountPage": "Открыть страницу учётной записи",
    "securitySettings.iVeApprovedIt": "Я подтвердил(а)",
    "securitySettings.weLlCreateA": "Мы создадим",
    "securitySettings.recoveryKey": "ключ восстановления",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- одноразовый код, который открывает вашу зашифрованную историю и подтверждает новые сеансы. Храните его в надёжном месте, например в менеджере паролей; он показывается только один раз, и мы не сможем восстановить его за вас.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Подтвердите пароль от учётной записи, чтобы создать ключи шифрования.",
    "securitySettings.accountPassword": "Пароль от учётной записи",
    "securitySettings.alsoLetMeUnlockWithA":
        "Также разрешить мне разблокировать с помощью парольной фразы, которую я выберу (необязательно - ключ восстановления всё равно работает и всё равно будет показан).",
    "securitySettings.recoveryPassphrase": "Парольная фраза восстановления",
    "securitySettings.atLeastCharactersWeCanT":
        "Не менее {MIN_PASSPHRASE_LENGTH} символов. Мы не сможем сбросить её за вас.",
    "securitySettings.settingUp": "Настройка…",
    "securitySettings.continue": "Продолжить",
    "securitySettings.saveYourRecoveryKey": "Сохраните ключ восстановления",
    "securitySettings.thisIsShown": "Он показывается",
    "securitySettings.onlyOnce": "только один раз",
    "securitySettings.storeItNowWithoutItYou":
        ". Сохраните его сейчас - без него вы не сможете восстановить зашифрованную историю, если потеряете доступ к своим сеансам.",
    "securitySettings.copied": "Скопировано",
    "securitySettings.copyKey": "Копировать ключ",
    "securitySettings.youCanAlsoUnlockWithThe":
        "Вы также можете разблокировать с помощью выбранной парольной фразы. Всё равно сохраните ключ - это единственный способ войти, если вы забудете парольную фразу.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "Я сохранил(а) ключ восстановления в надёжном месте.",
    "securitySettings.done": "Готово",
    "securitySettings.keysNotOnServer":
        "Ваши ключи перекрёстной подписи не дошли до сервера",
    "securitySettings.keysNotOnServerHint":
        "Этот сеанс создал их при настройке восстановления, но загрузка не завершилась, поэтому ваши сеансы не могут подтверждать друг друга. Загрузите их сейчас, чтобы это исправить.",
    "securitySettings.uploadKeys": "Загрузить ключи",
    "securitySettings.couldNotUploadKeys": "Не удалось загрузить ваши ключи",
    "securitySettings.recoveryIsSetUp": "Восстановление настроено",
    "securitySettings.yourCrossSigningKeysAndA":
        "Ваши ключи перекрёстной подписи и резервная копия ключей надёжно хранятся на сервере и защищены вашим ключом восстановления.",
    "securitySettings.recoveryIsNotSetUp": "Восстановление не настроено",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "У этой учётной записи нет ключа восстановления и резервной копии ключей, пока вы не выполните шаг ниже.",
    "securitySettings.turnOn": "Включить",
    "securitySettings.resetRecovery": "Сбросить восстановление",
    "securitySettings.lostYourRecoveryKey": "Потеряли ключ восстановления?",
    "securitySettings.resettingCreatesA": "Сброс создаёт",
    "securitySettings.new": "новый",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "ключ восстановления и заменяет вашу текущую резервную копию. Ваш старый ключ восстановления перестанет работать, а другие сеансы, возможно, придётся подтверждать заново. Делайте это, только если вы потеряли текущий ключ.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Ваш старый ключ восстановления и резервная копия сброшены, но новое восстановление не создано. Завершите его настройку сейчас - пока вы этого не сделаете, ваши сообщения нельзя будет восстановить в новом сеансе.",
    "securitySettings.working": "Выполняется…",
    "securitySettings.finishSettingUpRecovery":
        "Завершить настройку восстановления",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Подтвердите пароль от учётной записи, чтобы сбросить восстановление.",
    "securitySettings.resetting": "Сброс…",
    "securitySettings.resetCreateNewKey": "Сбросить и создать новый ключ",
    "securitySettings.messageHistoryBackup":
        "Резервная копия истории сообщений",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Подтвердить этот сеанс и восстановить историю",
    "securitySettings.recoveryKey2": "Ключ восстановления",
    "securitySettings.passphrase": "Парольная фраза",
    "securitySettings.enterYour": "Введите вашу",
    "securitySettings.recoveryPassphrase2": "парольную фразу восстановления",
    "securitySettings.toVerifyThisSessionAndRestore":
        ", чтобы подтвердить этот сеанс и восстановить историю зашифрованных сообщений.",
    "securitySettings.offlineMessages": "Офлайн-сообщения",
    "securitySettings.offlineMessagesOn": "Вкл.",
    "securitySettings.offlineMessagesOff": "Выкл.",
    "securitySettings.offlineMessagesHelp":
        "Держит на сервере сеанс-заместитель, чтобы новый вход мог прочитать сообщения, отправленные, пока все ваши сеансы были не в сети.",
    "securitySettings.turnOnOfflineMessages": "Включить офлайн-сообщения",
    "securitySettings.enterYourToTurnOnOffline": "Введите вашу",
    "securitySettings.toTurnOnOfflineMessages":
        ", чтобы включить офлайн-сообщения.",
    "securitySettings.offlineMessagesTurnedOn": "Офлайн-сообщения включены.",
    "securitySettings.offlineMessagesFailed":
        "Не удалось включить офлайн-сообщения. Попробуйте позже.",
    "securitySettings.thisSessionIsNowVerified":
        "Этот сеанс теперь подтверждён",
    "securitySettings.encryptedHistoryRestored":
        "Зашифрованная история восстановлена",
    "securitySettings.couldNotSetUpRecovery":
        "Не удалось настроить восстановление",
    "securitySettings.couldNotResetRecovery":
        "Не удалось сбросить восстановление",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Не удалось завершить настройку восстановления",
    "securitySettings.couldNotVerifyThisSession":
        "Не удалось подтвердить этот сеанс",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Сканирование сервера…",
    "serverSettings.what": "Что",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "объявляет. Пункты с пометкой «Неизвестно» сервер не объявляет, и они определяются только при использовании.",
    "serverSettings.accountMessaging": "Учётная запись и сообщения",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Голосовые / видеозвонки (MatrixRTC)",
    "serverSettings.server": "Сервер",
    "serverSettings.latestSpecVersion": "Последняя версия спецификации",
    "serverSettings.defaultRoomVersion": "Версия комнаты по умолчанию",
    "serverSettings.advertisedFeatures": "Объявленные возможности ({length})",
    "serverSettings.supported": "Поддерживается",
    "serverSettings.notSupported": "Не поддерживается",
    "serverSettings.unknown": "Неизвестно",
    "serverSettings.changePassword": "Смена пароля",
    "serverSettings.changeDisplayName": "Смена отображаемого имени",
    "serverSettings.changeAvatar": "Смена аватара",
    "serverSettings.manageEmailsPhoneNumbers":
        "Управление адресами почты / номерами телефонов",
    "serverSettings.threads": "Обсуждения",
    "serverSettings.privateReadReceipts": "Приватные отметки о прочтении",
    "serverSettings.sfuDiscoveryRtcFoci": "Обнаружение SFU (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Отложенные события (очистка звонков)",
    "serverSettings.failedToReadServerCapabilities":
        "Не удалось получить возможности сервера",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Название сеанса",
    "sessionSettings.current": "Текущий",
    "sessionSettings.rename": "Переименовать",
    "sessionSettings.signOut": "Выйти?",
    "sessionSettings.signOut2": "Выйти",
    "sessionSettings.manageAtProvider": "Управление",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Подтвердите пароль от учётной записи, чтобы завершить этот сеанс.",
    "sessionSettings.accountPassword": "Пароль от учётной записи",
    "sessionSettings.signingOut": "Выход…",
    "sessionSettings.encryption": "Шифрование",
    "sessionSettings.lastSeen": "Последняя активность: {time}",
    "sessionSettings.active": "Активно",
    "sessionSettings.unavailable": "Недоступно",
    "sessionSettings.thisDeviceSKey": "Ключ этого устройства",
    "sessionSettings.loadingDeviceKey": "Загрузка ключа устройства…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "Не удалось запустить сквозное шифрование в этом сеансе. Вместо зашифрованных комнат будут показаны заглушки.",
    "sessionSettings.encryptNewDirectMessages": "Шифровать новые личные чаты",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Выключите, если приложение собеседника не умеет расшифровывать",
    "identityChange.own":
        "Ваши ключи перекрёстной подписи изменились. Подтвердите этот сеанс заново или сбросьте и заново подпишите свои устройства, прежде чем доверять зашифрованным сообщениям.",
    "identityChange.other":
        "Идентичность перекрёстной подписи пользователя {user} изменилась. Зашифрованные сообщения ему задерживаются, пока вы не примете новую идентичность.",
    "identityChange.accept": "Принять новую идентичность",
    "identityChange.withdraw": "Отозвать подтверждение",
    "identityChange.dismiss": "Скрыть предупреждение об идентичности",
    "sessionSettings.excludeInsecureDevices":
        "Исключить устройства без перекрёстной подписи",
    "sessionSettings.excludeInsecureDevicesHelp":
        "Вы не прочтёте их сообщения, а они ваши",
    "sessionSettings.onlySendToVerifiedDevices":
        "Отправлять только на подтверждённые устройства",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Неподтверждённые устройства, даже ваши, их не получат",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Устройства, на которых сейчас выполнен вход в эту учётную запись.",
    "sessionSettings.refreshing": "Обновление…",
    "sessionSettings.refresh": "Обновить",
    "sessionSettings.loadingSessions": "Загрузка сеансов…",
    "sessionSettings.otherSessions": "Другие сеансы {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "Других сеансов нет - вы вошли только здесь.",
    "sessionSettings.failedToLoadSessions": "Не удалось загрузить сеансы",
    "sessionSettings.failedToRenameSession": "Не удалось переименовать сеанс",
    "sessionSettings.failedToSignOutSession": "Не удалось завершить сеанс",
    "sessionSettings.couldNotStartVerification":
        "Не удалось начать подтверждение",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Поделиться местоположением",
    "shareLocationDialog.sendOnce": "Отправить один раз",
    "shareLocationDialog.shareLive": "Делиться в реальном времени",
    "shareLocationDialog.locating": "Определение местоположения…",
    "shareLocationDialog.useMyCurrentLocation":
        "Использовать моё текущее местоположение",
    "shareLocationDialog.descriptionOptional": "Описание (необязательно)",
    "shareLocationDialog.eGHomeTheCafOn": "например, Дом, кафе на углу…",
    "shareLocationDialog.duration": "Длительность",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Ваше местоположение в реальном времени доступно этой комнате, пока вы не остановите передачу или не истечёт таймер.",
    "shareLocationDialog.sharing": "Отправка…",
    "shareLocationDialog.share": "Поделиться",
    "shareLocationDialog.failedToStartLiveLocation":
        "Не удалось начать передачу местоположения в реальном времени",
    "shareLocationDialog.failedToShareLocation":
        "Не удалось поделиться местоположением",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "Файлов не добавлено: {droppedFiles}. Можно отправить не более {SHARE_MAX_FILES} файлов, до {value} МБ каждый и {value2} МБ в сумме.",
    "shareTargetSheet.addAMessage": "Добавьте сообщение…",
    "shareTargetSheet.searchRooms": "Поиск комнат",
    "shareTargetSheet.noJoinedRoomsFound":
        "Комнаты, в которых вы состоите, не найдены",
    "shareTargetSheet.send": "Отправить",
    "shareTargetSheet.shareToARoom": "Отправить в комнату",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Главная",
    "homeLanding.swipeHint":
        "Проведите вправо или нажмите на меню, чтобы увидеть свои комнаты.",
    "homeLanding.links": "Ссылки",
    "homeLanding.homeserver.heading": "Ваш домашний сервер",
    "homeLanding.homeserver.url": "Адрес",
    "homeLanding.homeserver.software": "ПО сервера",
    "homeLanding.homeserver.liveKitCalling": "Звонки через LiveKit",
    "homeLanding.homeserver.delayedEvents":
        "Надёжный выход из звонка (отложенные события)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Аутентифицированные медиа",
    "homeLanding.homeserver.signIn": "Вход",
    "homeLanding.homeserver.signInOAuth": "OAuth (новая аутентификация)",
    "homeLanding.homeserver.signInPassword": "Пароль",
    "homeLanding.homeserver.moreDetails": "Подробнее",
    "spaceLandingPanel.subspaces": "Подпространства",
    "spaceLandingPanel.yourRooms": "Ваши комнаты",
    "spaceLandingPanel.loadingRooms": "Загрузка комнат…",
    "spaceLandingPanel.browseRooms": "Обзор комнат",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Вы ещё не присоединились ни к одной комнате в {spaceName}. Выберите любую, чтобы начать.",
    "spaceLandingPanel.thereAreNoRoomsInYet": "В {spaceName} пока нет комнат.",
    "spaceLandingPanel.thisSpace": "этом пространстве",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Не удалось присоединиться к {value}. Попробуйте через «Обзор комнат» в списке комнат.",
    "spaceLandingPanel.thatRoom": "этой комнате",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Личные сообщения",
    "spaceSidebar.outsideSpaces": "Комнаты вне пространств",
    "spaceSidebar.home": "Дом",
    "spaceSidebar.addASpace": "Добавить пространство",
    "spaceSidebar.exploreRooms": "Обзор комнат",
    "spaceSidebar.folderColor": "Цвет папки",
    "spaceSidebar.addExistingRoomToSpace":
        "Добавить существующую комнату в пространство",
    "spaceSidebar.noRoomsAvailableToAdd": "Нет комнат, которые можно добавить.",
    "spaceSidebar.spaceSettings": "Настройки пространства",
    "spaceSidebar.copySpaceLink": "Копировать ссылку на пространство",
    "spaceSidebar.markAsRead": "Отметить прочитанным",
    "spaceSidebar.createRoom": "Создать комнату",
    "spaceSidebar.addExistingRoom": "Добавить существующую комнату",
    "spaceSidebar.removeFromFolder": "Убрать из папки",
    "spaceSidebar.newFolder": "Новая папка",
    "spaceSidebar.clickAgainToLeave": "Нажмите ещё раз, чтобы выйти",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Вы единственный участник, поэтому после вашего выхода никто не сможет присоединиться к этому пространству. Нажмите ещё раз, чтобы выйти",
    "spaceSidebar.leaveSpace": "Покинуть пространство",
    "spaceSidebar.setColor": "Задать цвет",
    "spaceSidebar.dissolveFolder": "Расформировать папку",
    "spaceSidebar.folder": "Папка",
    "pinnedRooms.pinToSidebar": "Закрепить на боковой панели",
    "pinnedRooms.unpinFromSidebar": "Открепить от боковой панели",
    "pinnedRooms.saveFailed":
        "Не удалось обновить закреплённые комнаты. Попробуйте ещё раз.",
    "spaceSidebar.liveBadge": "LIVE",
    "spaceSidebar.inVoiceCount": "{count} в голосовом канале",
    "spaceSidebar.moreParticipants": "+{count} ещё",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Восстановление сеанса…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Поиск стикеров…",
    "stickerPicker.searchStickers2": "Поиск стикеров",
    "stickerPicker.noStickerPacksAvailable": "Нет доступных наборов стикеров",
    "stickerPicker.myStickers": "Мои стикеры",
    "stickerPicker.myStickers2": "Мои стикеры",
    "stickerPicker.openEmoteSettings": "Добавить или создать наборы стикеров",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "telegramImport.title": "Импорт набора стикеров Telegram",
    "telegramImport.linkLabel": "Ссылка или название набора стикеров",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Токен бота",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Необязательно. Нужен, только если встроенный сервис стикеров недоступен. Бесплатный токен можно получить у @BotFather. Он хранится только пока открыта эта страница.",
    "telegramImport.useOwnToken": "Использовать свой токен бота",
    "telegramImport.proxyUnavailable":
        "Встроенный сервис стикеров сейчас недоступен. Можно импортировать, используя свой токен бота.",
    "telegramImport.import": "Импорт",
    "telegramImport.importing": "Импорт...",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Это не ссылка на стикер Telegram и не название набора.",
    "telegramImport.tokenRequired": "Введите токен бота для импорта.",
    "telegramImport.empty": "В этом наборе стикеров нет стикеров.",
    "telegramImport.cancelled":
        "Импорт отменён. Импортировано стикеров: {imported} из {total}.",
    "telegramImport.doneWithFailures":
        "Импортировано стикеров из набора «{title}»: {imported} из {total}. Не удалось импортировать: {failed}.",
    "telegramImport.done":
        "Импортировано стикеров из набора «{title}»: {imported} из {total}.",
    "telegramImport.failed": "Telegram вернул ошибку: {message}",
    "telegramImport.failedGeneric": "Не удалось импортировать набор стикеров.",
    "themeColorEditor.themeColors": "Цвета темы",
    "themeColorEditor.presetName": "Название пресета",
    "themeColorEditor.savePreset": "Сохранить пресет",
    "themeColorEditor.import": "Импорт",
    "themeColorEditor.pasteThemeCode": "Вставьте код темы",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Скопировать текущий пресет в буфер обмена",
    "themeColorEditor.copied": "Скопировано!",
    "themeColorEditor.presets": "Пресеты",
    "themeColorEditor.delete": "Удалить?",
    "themeColorEditor.confirmDelete": "Подтвердите удаление {name}",
    "themeColorEditor.rename": "Переименовать",
    "themeColorEditor.delete2": "Удалить {name}",
    "themeColorEditor.readOnlyPreset": "Пресет только для чтения",
    "themeColorEditor.duplicateToCustomize": "Создать копию для настройки",
    "themeColorEditor.colors": "Цвета",
    "themeColorEditor.backgrounds": "Фоны",
    "themeColorEditor.resetToDefault": "Сбросить по умолчанию",
    "themeColorEditor.text": "Текст",
    "themeColorEditor.accentsSemantics": "Акценты и смысловые цвета",
    "themeColorEditor.presence": "Присутствие",
    "themeColorEditor.details": "Детали",
    "themeColorEditor.contrastWarnings": "Предупреждения о контрасте",
    "themeColorEditor.messageDisplay": "Отображение сообщений",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Сохраняется только на этом устройстве. Не синхронизируется с вашей учётной записью.",
    "themeColorEditor.interfaceScale": "Масштаб интерфейса: {percent}%",
    "themeColorEditor.messageTextScale": "Размер текста сообщений: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "Меняет только сообщения в чате и поле ввода.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Масштабирует весь текст и отступы в приложении.",
    "themeColorEditor.font": "Шрифт",
    "themeColorEditor.custom": "Свой - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Заменить свой шрифт…",
    "themeColorEditor.uploadCustomFont": "Загрузить свой шрифт…",
    "themeColorEditor.themeFont": "Шрифт темы",
    "themeColorEditor.themeCss": "CSS темы",
    "themeColorEditor.themeCssHint":
        "Передаётся вместе со ссылками на темы и синхронизированными темами. Ссылки, импорты и внешние шрифты или изображения удаляются.",
    "themeColorEditor.themeCssRemoved":
        "Некоторые правила будут отброшены: они загружают внешние ресурсы, или CSS не завершён.",
    "themeCss.migrated":
        "Ваш пользовательский CSS перенесён в тему «{name}» (Настройки > Оформление > редактор тем).",
    "themeCss.migratedPartly":
        "Ваш пользовательский CSS перенесён в тему «{name}» (Настройки > Оформление > редактор тем). Правила, загружающие внешние ресурсы, удалены.",
    "themeCss.migrateDropped":
        "Ваш прежний пользовательский CSS не удалось перенести в тему: он загружает только внешние ресурсы или его не удалось прочитать. Он сохранён на этом устройстве.",
    "themeCss.migrateTooLarge":
        "Ваш прежний пользовательский CSS слишком большой, чтобы перенести его в тему, поэтому он остался на этом устройстве.",
    "themeCss.migratedName": "Моя тема",
    "themeColorEditor.themeCssRecovery":
        "Если какое-то правило делает Zam непригодным для использования, откройте его, добавив к адресу ?nocustomcss, чтобы отключить CSS темы и вернуться.",
    "themeColorEditor.themeFontHint":
        "Передаётся вместе с кодом темы. Сохраняется на вашем сервере при сохранении темы.",
    "themeColorEditor.chooseFont": "Выбрать шрифт",
    "themeColorEditor.saveFont": "Сохранить шрифт",
    "themeColorEditor.removeFont": "Убрать шрифт",
    "themeColorEditor.fontReadyToSave":
        "{name} готов. Он загрузится при сохранении.",
    "themeColorEditor.fontInUse": "Текущий шрифт: {name}",
    "themeColorEditor.fontTooLarge":
        "Файлы шрифтов должны быть не больше 2 МБ.",
    "themeColorEditor.fontUnavailable":
        "Не удалось загрузить этот шрифт на этом устройстве: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "Браузер так и не завершил загрузку этого шрифта. Режим блокировки на iPhone и iPad блокирует пользовательские шрифты.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Загрузка этого шрифта не завершилась. Режим блокировки на iPhone и iPad запрещает пользовательские шрифты.",
    "themeColorEditor.fontNotAFont": "Этот файл не является пригодным шрифтом.",
    "themeColorEditor.fontUnsupportedType":
        "Выберите шрифт .woff2, .woff, .ttf или .otf.",
    "themeColorEditor.fontUploadFailed":
        "Не удалось загрузить шрифт. Попробуйте снова.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf или .otf до 10 МБ. Хранится только на этом устройстве.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "Съешь ещё этих мягких французских булок, да выпей чаю.",
    "themeColorEditor.cannotSavePreset": "Не удаётся сохранить пресет",
    "themeColorEditor.notAValidThemeCode": "Недействительный код темы",
    "themeColorEditor.imported": "Импортировано",
    "themeColorEditor.fromRepo": "Из {repo} (v{version})",
    "themeCode.applyTheme": "Применить тему",
    "themeCode.applied": "Тема «{name}» применена",
    "themeCode.undo": "Отменить",
    "themeCode.placeholder": "[Тема Zam: {name}]",
    "themeCode.placeholderUnnamed": "[Тема Zam]",
    "themeRepo.apply": "Применить",
    "themeRepo.fetchFailed": "Не удалось скачать тему (HTTP {status}).",
    "themeRepo.invalidTheme": "Файл темы недействителен.",
    "themeRepo.notInstalled": "Эта тема больше не установлена.",
    "themeRepo.updateHint":
        "Заменяет эту тему версией v{version} из репозитория. Локальные изменения будут потеряны.",
    "themeRepo.updated": "{name} обновлена до v{version}.",
    "themeColorEditor.cannotImportPreset": "Не удаётся импортировать пресет",
    "themeColorEditor.copy": "{activePresetName} (копия)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Обсуждение",
    "threadPanel.collapseThread": "Свернуть обсуждение",
    "threadPanel.expandThread": "Развернуть обсуждение",
    "threadPanel.closeThread": "Закрыть обсуждение",
    "threadPanel.noRepliesYetStartTheThread":
        "Ответов пока нет. Начните обсуждение ниже.",
    "threadPanel.loadOlderReplies": "Загрузить более старые ответы",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Голосовой канал",
    "bridgedChannels.stage": "Трибуна",
    "bridgedChannels.announcement": "Канал объявлений",
    "bridgedChannels.forum": "Форум",
    "bridgedChannels.media": "Медиаканал",
    "bridgedChannels.privateThread": "Приватное обсуждение",
    "bridgedThreads.joinFailed": "Не удалось присоединиться к обсуждению.",
    "bridgedThreads.joinThread": "Присоединиться к обсуждению",
    "bridgedThreads.threadRooms": "Комнаты обсуждений",
    "bridgedThreads.thread": "Обсуждение",
    "bridgedThreads.goToParent": "Перейти в {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# участник} few {# участника} many {# участников} other {# участника}}",
    "threadsListPanel.threads": "Обсуждения",
    "threadsListPanel.closeThreadsPanel": "Закрыть панель обсуждений",
    "threadsListPanel.noThreadsInThisRoomYet":
        "В этой комнате пока нет обсуждений.",
    "threadsListPanel.youParticipated": "Вы участвовали",
    "threadsListPanel.unreadMentions": "Непрочитанные упоминания",
    "threadsListPanel.unreadReplies": "Непрочитанные ответы",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Не удалось загрузить обсуждения этой комнаты.",
    "threadsListPanel.unknownSender": "Неизвестно",
    "threadsListPanel.allThreads": "Все обсуждения",
    "threadsListPanel.myThreads": "Мои обсуждения",
    "threadsListPanel.filterThreads": "Фильтр обсуждений",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "Вы не начинали обсуждений и не отвечали ни в одном из них здесь.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "На вашем устройстве закончилось место. Zam не может сохранять сообщения и ключи шифрования, пока вы не освободите место.",
    "storageBanner.lowStorage":
        "На вашем устройстве почти закончилось место (осталось {free}). Освободите место поскорее, иначе Zam не сможет сохранять сообщения и ключи шифрования.",
    "storageBanner.checkAgain": "Проверить снова",
    "storageBanner.dismissLowStorageWarning":
        "Скрыть предупреждение о нехватке места",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Добавьте Zam на экран «Домой» (Поделиться, затем «На экран Домой»). Safari через неделю удаляет данные неустановленных сайтов, включая вход и ключи шифрования.",
    "installBanner.dismiss": "Закрыть уведомление об установке",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Ваш сервер достиг лимита ежемесячно активных пользователей, поэтому ваш аккаунт сейчас не может отправлять сообщения и синхронизироваться.",
    "usageLimits.bannerDisabled":
        "Ваш сервер отключён администратором, поэтому ваш аккаунт сейчас не может отправлять сообщения и синхронизироваться.",
    "usageLimits.bannerResource":
        "Ваш аккаунт достиг лимита использования на сервере, поэтому некоторые действия сейчас заблокированы.",
    "usageLimits.bannerMediaQuota":
        "Вы исчерпали квоту загрузки медиафайлов на сервере. Загрузка снова заработает после сброса квоты.",
    "usageLimits.canUpgrade":
        "Переход на более высокий тариф увеличит этот лимит.",
    "usageLimits.learnMore": "Подробнее",
    "usageLimits.contactAdmin": "Связаться с администратором сервера",
    "usageLimits.dismiss": "Закрыть предупреждение о лимите",
    "usageLimits.toastResource":
        "Ваш сервер блокирует этот аккаунт, потому что достигнут лимит использования.",
    "usageLimits.toastMediaQuota":
        "Не удалось загрузить: достигнут лимит загрузки медиафайлов.",
    "usageLimits.toastRateLimited":
        "Сервер ограничивает передачу медиафайлов. Повторите попытку чуть позже.",
    "usageLimits.toastRateLimitedFor":
        "Сервер ограничивает передачу медиафайлов. Повторите попытку через {seconds} с.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification":
        "Скрыть уведомление об обновлении",
    "updateBanner.installFailed": "Не удалось установить",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Удалить {userId}",
    "userPicker.searching": "Поиск…",
    "userPicker.noMatchingUsers": "Подходящих пользователей нет",
    "userPicker.available":
        "{optionCount, plural, one {Доступен # результат} few {Доступно # результата} many {Доступно # результатов} other {Доступно # результата}}",
    "userPicker.invite": "Пригласить {candidateShown}",
    "userPicker.alreadyAdded": "Уже добавлен",
    "userPicker.alreadyInThisRoom": "Уже в этой комнате",
    "userPicker.sendAnInviteToThisExact":
        "Отправить приглашение по этому точному ID пользователя",
    "userPicker.noMatchesTypeAFullUser":
        "Совпадений нет. Введите полный ID пользователя, например",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        ", чтобы пригласить того, кого нет в каталоге.",
    "userPicker.searchForPeople": "Поиск людей…",
    "userPicker.userSearchFailedYouCanStill":
        "Не удалось выполнить поиск пользователей - вы по-прежнему можете ввести полный ID пользователя.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Копировать ID пользователя",
    "userProfileCard.copied": "Скопировано",
    "userProfileCard.localTime": "Местное время {localTime} ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "Не участник этой комнаты",
    "userProfileCard.powerLevel": "Уровень доступа: {level}",
    "userProfileCard.powerLevelCreator": "Уровень доступа: Создатель",
    "userProfileCard.mutualRooms": "Общие комнаты: {total}",
    "userProfileCard.more": "ещё +{moreCount}",
    "userProfileCard.mentionGroups": "Группы упоминаний",
    "userProfileCard.sessions": "Сеансы",
    "userProfileCard.sessionsCount": "Сеансы: {total}",
    "userProfileCard.refreshSessions": "Запросить у сервера его текущие сеансы",
    "userProfileCard.noKnownSessions":
        "Этот сеанс не знает ни одного из его сеансов, поэтому он не может читать ваши зашифрованные сообщения.",
    "userProfileCard.couldNotLoadSessions": "Не удалось загрузить его сеансы",
    "userProfileCard.keysChanged": "Ключи изменились",
    "userProfileCard.keysChangedHint":
        "У сеанса с пометкой «Ключи изменились» новые ключи, которые этот сеанс не смог принять. Возможно, ему нужно выйти и войти снова.",
    "userProfileCard.opening": "Открытие…",
    "userProfileCard.message": "Написать",
    "userProfileCard.verifyUser": "Подтвердить пользователя",
    "userProfileCard.editProfile": "Изменить профиль",
    "userProfileCard.kicking": "Исключение…",
    "userProfileCard.confirmKick": "Подтвердить исключение?",
    "userProfileCard.kick": "Исключить",
    "userProfileCard.banning": "Блокировка…",
    "userProfileCard.confirmBan": "Подтвердить блокировку?",
    "userProfileCard.ban": "Заблокировать",
    "userProfileCard.couldNotStartVerification":
        "Не удалось начать подтверждение",
    "userProfileCard.couldNotCopyToClipboard":
        "Не удалось скопировать в буфер обмена",
    "userProfileCard.couldNotOpenDm": "Не удалось открыть личный чат",
    "userProfileCard.couldNotKick": "Не удалось исключить",
    "userProfileCard.couldNotBan": "Не удалось заблокировать",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted":
        "Этому сеансу теперь доверяют.",
    "verificationModal.theirIdentityIsNowVerified":
        "Идентичность собеседника теперь подтверждена.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "Доверие не установлено. Вы можете начать заново в любое время.",
    "verificationModal.didYourOtherSessionJustScan":
        "Ваш другой сеанс только что отсканировал этот код?",
    "verificationModal.didJustScanThisCode":
        "{otherUserId} только что отсканировал(а) этот код?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Подтверждайте, только если вы сами отсканировали его только что.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Подтверждайте, только если вы видели, как собеседник только что отсканировал его.",
    "verificationModal.no": "Нет",
    "verificationModal.yesIScannedIt": "Да, я отсканировал(а)",
    "verificationModal.deviceWithThisUser": "устройстве этого пользователя",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Убедитесь, что на {value} показаны те же эмодзи в том же порядке.",
    "verificationModal.theyDonTMatch": "Не совпадают",
    "verificationModal.confirming": "Подтверждение…",
    "verificationModal.theyMatch": "Совпадают",
    "verificationModal.verificationCodeForYourOtherSession":
        "Код подтверждения для вашего другого сеанса",
    "verificationModal.verificationCodeFor":
        "Код подтверждения для {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Отсканируйте его в другом сеансе.",
    "verificationModal.askThemToScanThisCode":
        "Попросите собеседника отсканировать этот код.",
    "verificationModal.noCodeToShowRightNow": "Сейчас нет кода для показа.",
    "verificationModal.couldNotLoadTheScanner": "Не удалось загрузить сканер.",
    "verificationModal.scanAgain": "Сканировать снова",
    "verificationModal.compareAShortListOfEmoji":
        "Сравните короткий список эмодзи для подтверждения или используйте QR-код.",
    "verificationModal.compareEmoji": "Сравнить эмодзи",
    "verificationModal.showACodeForTheOther":
        "Показать код, чтобы его отсканировала другая сторона",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Отсканировать их код камерой",
    "verificationModal.chooseADifferentMethod": "Выбрать другой способ",
    "verificationModal.waitingForTheOtherSideTo":
        "Ожидание подтверждения от другой стороны…",
    "verificationModal.verifyYourOtherSession": "Подтвердите ваш другой сеанс",
    "verificationModal.verify": "Подтвердить {value}",
    "verificationModal.couldNotConfirmTheMatch":
        "Не удалось подтвердить совпадение",
    "verificationModal.couldNotReportTheMismatch":
        "Не удалось сообщить о несовпадении",
    "verificationModal.session": "сеансе",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "смотрят: {count}",
    "videoTile.watchers": "Смотрят",
    "videoTile.noWatchers": "Никто не смотрит",
    "videoTile.maybeWatching": "{name} (возможно, смотрит)",
    "videoTile.muteShareAudio": "Выключить звук демонстрации экрана",
    "videoTile.unmuteShareAudio": "Включить звук демонстрации экрана",
    "videoTile.shareVocalCut":
        "Сохранять разборчивость голосов поверх звука демонстрации",
    "videoTile.fullscreen": "На весь экран",
    "videoTile.exitFullscreen": "Выйти из полноэкранного режима",
    "videoTile.pictureInPicture": "Картинка в картинке",
    "videoTile.exitPictureInPicture": "Выйти из режима «картинка в картинке»",
    "videoTile.watchStream": "Смотреть трансляцию",
    "videoTile.stopWatching": "Перестать смотреть",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Устройство",
    "voiceAudioSettings.inputDevice": "Устройство ввода",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "Сохранённый микрофон не найден - до его возвращения используется микрофон по умолчанию.",
    "voiceAudioSettings.microphoneLevel": "Уровень микрофона",
    "voiceAudioSettings.stopTest": "Остановить тест",
    "voiceAudioSettings.testMic": "Проверить микрофон",
    "voiceAudioSettings.outputDevice": "Устройство вывода",
    "voiceAudioSettings.chooseOutputDevice": "Выберите устройство вывода…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "На этой платформе вывод звука направляется операционной системой.",
    "voiceAudioSettings.testSpeaker": "Проверить динамик",
    "voiceAudioSettings.callVolume": "Громкость звонка",
    "voiceAudioSettings.incomingCallAudio": "Входящий звук звонка",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Входящий звук звонка - если индикатор движется, но вы ничего не слышите, проверьте выбранное устройство вывода и системную громкость.",
    "voiceAudioSettings.voiceProcessing": "Обработка голоса",
    "voiceAudioSettings.noiseSuppression": "Шумоподавление",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "По умолчанию. Держит голос на ровном уровне.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer здесь не работает. Используется RNNoise.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Треть нагрузки на CPU, очищает чуть слабее",
    "voiceAudioSettings.noiseSuppressionGpu": "Ускорение на GPU",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Разгружает CPU, добавляет около 11 мс задержки",
    "voiceAudioSettings.noiseSuppressionNpu":
        "Ускорение на NPU (экспериментально)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Разгружает CPU и GPU, используя ИИ-чип компьютера",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "Поддерживаемый NPU не найден. Нужен ИИ-чип и Windows 11 24H2 или macOS 14.4 либо новее.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint":
        "Лёгкий и стабильный, работает на вашем устройстве",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise здесь не работает. Используется базовое подавление.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint":
        "Из плагина, работает на вашем устройстве",
    "voiceAudioSettings.nsPluginUnavailable":
        "Плагин выключен. Используется FastEnhancer.",
    "voiceAudioSettings.nsPluginCantRun":
        "Не работает на этом устройстве. Используется FastEnhancer.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Плагины здесь не работают. Используется базовое подавление.",
    "voiceAudioSettings.nsPluginMissing": "Фильтр из плагина (не включён)",
    "voiceAudioSettings.nsBrowser": "Браузер",
    "voiceAudioSettings.nsBrowser.app": "Встроенное",
    "voiceAudioSettings.nsOff": "Выкл.",
    "voiceAudioSettings.nsDeepFilterHint":
        "ИИ на вашем устройстве. В первый раз загрузит 11 МБ.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 здесь не работает. Используется базовое подавление.",
    "voiceAudioSettings.nsBrowserHint": "Убирает только ровный фоновый гул",
    "voiceAudioSettings.nsOffHint":
        "Ваш микрофон передаётся без шумоподавления.",
    "voiceAudioSettings.echoCancellation": "Эхоподавление",
    "voiceAudioSettings.autoGainControl": "Автоматическая регулировка усиления",
    "voiceAudioSettings.agcNormalize": "Нормализация",
    "voiceAudioSettings.agcNormalizeHint":
        "Выравнивает громкость после удаления шума",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Браузер",
    "voiceAudioSettings.agcBrowser.app": "Встроенная",
    "voiceAudioSettings.agcOff": "Выкл.",
    "voiceAudioSettings.agcZamHint": "AGC2 из WebRTC, после удаления шума",
    "voiceAudioSettings.agcBrowserHint":
        "Может менять громкость микрофона в системе",
    "voiceAudioSettings.agcOffHint": "Отправляется с громкостью вашей системы",
    "voiceAudioSettings.normalizeVoices": "Выравнивать громкость голосов",
    "voiceAudioSettings.normalizeVoicesHint":
        "Тихих делает громче, громких тише",
    "voiceAudioSettings.normalizeSoundboard":
        "Выравнивать громкость звуковой панели",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Воспроизводит все звуки с похожей громкостью",
    "voiceAudioSettings.shareVocalCut":
        "Сохранять разборчивость голосов поверх общего звука",
    "voiceAudioSettings.shareVocalCutHint":
        "Приглушает речевые частоты в звуке показа и саундборде",
    "voiceAudioSettings.shareVocalCutOnlyTalking": "Только пока кто-то говорит",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Когда никто не говорит, звук демонстрации играет полностью.",
    "voiceAudioSettings.pushToTalk": "Рация",
    "voiceAudioSettings.pushToTalkHint":
        "Микрофон работает, только пока удерживается клавиша",
    "voiceAudioSettings.pushToTalkNoKey":
        "Для работы «рации» нужно назначить клавишу.",
    "voiceAudioSettings.pushToTalkSetKey": "Назначить клавишу «рации»",
    "voiceAudioSettings.camera": "Камера",
    "voiceAudioSettings.cameraDisabled": "Отключена",
    "voiceAudioSettings.mirrorMyCamera": "Зеркалить мою камеру",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Только ваш предпросмотр. Другие видят вас как обычно.",
    "voiceAudioSettings.cannotWatch": "Видео, которое я не могу смотреть",
    "voiceAudioSettings.cannotWatchHint":
        "Выберите кодеки, которые на этом устройстве ничего не показывают (или показывают чёрную картинку). Остальные в звонке будут присылать вам H.264. Zam также заполняет это сам, когда поток приходит, но никогда не декодируется.",
    "voiceAudioSettings.videoCodec": "Видеокодек",
    "voiceAudioSettings.videoCodecHint":
        "Авто выбирает лучший, который воспроизведут все",
    "voiceAudioSettings.videoCodecAuto": "Автоматически",
    "voiceAudioSettings.adaptiveStream": "Адаптивное качество видео",
    "voiceAudioSettings.adaptiveStreamHint":
        "Экономит трафик. Действует со следующего звонка.",
    "voiceAudioSettings.shareSmoothing":
        "Сглаживать входящие трансляции экрана",
    "voiceAudioSettings.shareSmoothingHint":
        "Меньше рывков, но картинка отстаёт на это время",
    "voiceAudioSettings.shareSmoothingOff": "Выкл.",
    "voiceAudioSettings.stopPreview": "Остановить предпросмотр",
    "voiceAudioSettings.preview": "Предпросмотр",
    "voiceAudioSettings.callSounds": "Звуки звонков",
    "voiceAudioSettings.playCallSounds": "Проигрывать звуки звонков",
    "voiceAudioSettings.customJoinSounds": "Проигрывать звуки входа других",
    "voiceAudioSettings.customJoinSoundsHint":
        "Звук, который каждый выбрал для входа",
    "voiceAudioSettings.yourJoinSound": "Ваш звук входа",
    "voiceAudioSettings.yourJoinSoundHint":
        "Что слышат другие, когда вы входите в звонок.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Добавьте звуки на звуковую панель, чтобы выбрать один.",
    "voiceAudioSettings.soundVolume": "Громкость звуков",
    "voiceAudioSettings.ringing": "Вызов",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Звонить при входящих звонках в личных чатах",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Звонки в комнатах не звонят",
    "voiceAudioSettings.ringtoneVolume": "Громкость рингтона",
    "voiceAudioSettings.ringtone": "Рингтон",
    "voiceAudioSettings.ringtoneDefault": "По умолчанию",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Рингтон плагина (плагин не загружен)",
    "voiceAudioSettings.fullScreenCalls":
        "Показывать звонки на экране блокировки",
    "voiceAudioSettings.fullScreenCallsHint":
        "Включает экран. Android спрашивает об этом отдельно.",
    "voiceAudioSettings.fullScreenCallsAllow": "Разрешить",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Микрофон недоступен - проверьте разрешения браузера",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam не может использовать микрофон.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Камера недоступна - проверьте разрешения браузера",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam не может использовать камеру.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Включить звук",
    "voiceCallPanel.openCallView": "Открыть окно звонка",
    "voiceCallPanel.connectionStats": "Статистика соединения",
    "voiceCallPanel.openCall": "Открыть звонок",
    "voiceCallPanel.openCallWithVideo":
        "Открыть звонок ({n, plural, one {# видео} few {# видео} many {# видео} other {# видео}})",
    "voiceCallPanel.sharingYourScreen": "Вы показываете экран",
    "voiceCallPanel.shareQuality": "Качество демонстрации экрана",
    "callStats.title": "Соединение звонка",
    "callStats.copyJson": "Копировать как JSON",
    "callStats.copied": "Статистика звонка скопирована",
    "callStats.copyFailed": "Не удалось скопировать",
    "callStats.loading": "Измерение...",
    "callStats.notInCall": "Вы не в звонке",
    "callStats.tcpWarning":
        "Медиа передаётся по TCP. Потерянный пакет задерживает всё, что идёт за ним, пока не будет отправлен повторно, из-за чего звук отстаёт или рассинхронизируется. Обычно это вызвано брандмауэром или сетью, блокирующими UDP.",
    "callStats.serverSwitchedTcp":
        "Сервер звонков переключил вас на TCP: он больше не предлагает этому устройству UDP. Он делает это, если UDP-соединение не удалось или оборвалось, пока сигнализация продолжает работать, и запоминает это для данного звонка, поэтому повторное подключение с этого устройства какое-то время остаётся на TCP. Ваша сеть вполне может нормально пропускать UDP; это не то же самое, что блокировка брандмауэром.",
    "callStats.serverCandidates": "Кандидаты сервера",
    "callStats.serverCandidatesNoUdp": "Только TCP (переключено сервером)",
    "callStats.publishing": "отправка",
    "callStats.listening": "приём",
    "callStats.signalRtt": "Задержка сигнализации",
    "callStats.yourQuality": "Ваше соединение",
    "callStats.sending": "Отправка",
    "callStats.receiving": "Приём",
    "callStats.participant": "Участник",
    "callStats.theirQuality": "Их соединение",
    "callStats.loss": "Потери",
    "callStats.jitter": "Джиттер",
    "callStats.buffer": "Буфер",
    "callStats.legend":
        "«Их соединение» - это оценка сервером канала этого человека, поэтому плохая оценка указывает на их сеть, а не на вашу. Потери и джиттер относятся к их звуку на пути к вам за последнюю секунду.",
    "callStats.noTransport": "Нет соединения",
    "callStats.video": "Видео",
    "callStats.videoChecking": "Проверка…",
    "callStats.videoSending": "Отправляется",
    "callStats.videoNotSending": "Пока не отправляется",
    "callStats.videoCaptureEnded": "Захват остановлен: запустите его снова",
    "callStats.videoCaptureStalled":
        "Нет новых кадров: окно демонстрации может быть свёрнуто или перекрыто, либо камера занята",
    "callStats.videoPlaying": "Воспроизводится",
    "callStats.videoNotSubscribed": "Пока не получено",
    "callStats.videoHiddenByYou": "Скрыто вами",
    "callStats.videoTurnedOff": "Выключено собеседником",
    "callStats.videoPausedByServer":
        "Приостановлено сервером звонков: ваше соединение сейчас не справляется",
    "callStats.videoNoPackets":
        "Ничего не приходит: проверьте отправляющую сторону или своё соединение",
    "callStats.videoCantDecrypt":
        "Приходит, но не расшифровывается: у кого-то из вас может быть старая версия Zam, либо ключ не пришёл",
    "callStats.videoCantDecode":
        "Приходит, но это устройство не может его декодировать: попробуйте другой видеокодек в меню качества демонстрации экрана",
    "callStats.videoNotShown":
        "Получено, но не на экране: откройте окно звонка, чтобы смотреть",
    "callStats.videoNotPainting":
        "Декодировано, но не рисуется: попробуйте закрыть и снова открыть окно звонка",
    "callStats.capture": "Захват",
    "callStats.framesArrivedDecoded": "Кадров получено / декодировано",
    "callStats.framesEncoded": "Кадров закодировано",
    "callStats.onScreen": "На экране",
    "callStats.onScreenNo": "Нет",
    "callStats.onScreenNoPicture": "Изображения пока нет",
    "callStats.decryptErrors": "Ошибки расшифровки",
    "callStats.trackState": "Дорожка",
    "callStats.trackNoFrames": "Сейчас нет кадров",
    "callStats.proxyRoute": "Прокси",
    "callStats.routeSignalling": "Соединение с сервером звонков",
    "callStats.routeSending": "Отправляемые вами медиа",
    "callStats.routeReceiving": "Получаемые вами медиа",
    "callStats.routeDirect": "Напрямую",
    "callStats.routeProxy": "Через {proxy}",
    "callStats.path": "Путь",
    "callStats.iceRtt": "Задержка ICE",
    "callStats.mediaRtt": "Задержка медиа",
    "callStats.upload": "Отдача",
    "callStats.download": "Загрузка",
    "callStats.availableUpload": "Доступная скорость отдачи",
    "callStats.outgoingLoss": "Исходящие потери",
    "callStats.remoteAddress": "Адрес сервера",
    "callStats.candidates": "Кандидаты",
    "callStats.pathUdp": "UDP (напрямую)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "TURN-ретранслятор (UDP)",
    "callStats.pathRelayTcp": "TURN-ретранслятор (TCP)",
    "callStats.pathRelayTls": "TURN-ретранслятор (TLS)",
    "callStats.pathUnknown": "Неизвестно",
    "callStats.qualityExcellent": "Отлично",
    "callStats.qualityGood": "Хорошо",
    "callStats.qualityPoor": "Плохо",
    "callStats.qualityLost": "Потеряно",
    "callStats.qualityUnknown": "Неизвестно",
    "callStats.streams": "Медиапотоки",
    "callStats.you": "Вы",
    "callStats.sourceMicrophone": "Микрофон",
    "callStats.sourceCamera": "Камера",
    "callStats.sourceScreenShare": "Демонстрация экрана",
    "callStats.sourceScreenShareAudio": "Звук демонстрации экрана",
    "callStats.sourceUnknown": "Другая дорожка",
    "callStats.sent": "отправлено",
    "callStats.received": "получено",
    "callStats.layer": "слой {rid}",
    "callStats.codec": "Кодек",
    "callStats.codecOptions": "Параметры кодека",
    "callStats.bitrate": "Битрейт",
    "callStats.bitrateTarget": "{rate} из максимума {target}",
    "callStats.packetDuration": "Звука в пакете",
    "callStats.resolution": "Разрешение",
    "callStats.encoder": "Кодировщик",
    "callStats.decoder": "Декодер",
    "callStats.hardware": "аппаратный",
    "callStats.software": "программный",
    "callStats.limitedBy": "Ограничивает",
    "callStats.limitCpu": "процессор",
    "callStats.limitBandwidth": "пропускная способность",
    "callStats.limitNone": "ничего",
    "callStats.shareHeldByViewers":
        "Зритель не успевает: ваша трансляция ограничена {rate} Мбит/с",
    "callStats.limitOther": "другое",
    "callStats.frameTime": "Время на кадр",
    "callStats.resent": "Повторно отправлено",
    "callStats.droppedFrames": "Пропущено кадров",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Ваше видео кодируется программно, что нагружает процессор и может приводить к пропуску кадров под нагрузкой. В разделе «Настройки» > «Отладка» показано, доступно ли аппаратное кодирование видео (video_encode в «Состоянии функций»).",
    "callStats.cpuLimitHint":
        "Видеокодировщик снижает качество, потому что процессор не справляется.",
    "callStats.micTitle": "Ваш микрофон",
    "callStats.micFilter": "Шумоподавление",
    "callStats.micSpeed": "Скорость обработки",
    "callStats.micSteppedDown":
        "Это устройство не справлялось с выбранным шумоподавлением. Сейчас работает более лёгкий вариант.",
    "callStats.incomingFilterOff":
        "Это устройство не успевало фильтровать голоса других. Вы слышите их без фильтра.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Включить микрофон",
    "voiceCallPanel.undeafen": "Включить звук",
    "voiceCallPanel.deafen": "Отключить звук",
    "voiceCallPanel.disconnect": "Отключиться",
    "voiceCallPanel.moreControls": "Ещё элементы управления звонком",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Перемотка",
    "voiceMessagePlayer.speed": "Скорость воспроизведения",
    "voiceMessagePlayer.voiceMessage": "Голосовое сообщение",
    "midiPlayer.play": "Воспроизвести",
    "midiPlayer.pause": "Пауза",
    "midiPlayer.seek": "Позиция",
    "midiPlayer.volume": "Громкость",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Отменить запись",
    "voiceRecorder.stop": "Остановить",
    "voiceRecorder.discard": "Отбросить",
    "voiceRecorder.discardRecording": "Отбросить запись",
    "voiceRecorder.voiceMessage": "Голосовое сообщение",
    "voiceRecorder.sending": "Отправка…",
    "voiceRecorder.send": "Отправить",
    "voiceRecorder.microphoneAccessWasDenied": "Доступ к микрофону запрещён.",
    "voiceRecorder.recordingFailed": "Не удалось записать.",
    "voiceRecorder.nothingWasRecorded": "Ничего не записано.",
    "voiceRecorder.failedToSendVoiceMessage":
        "Не удалось отправить голосовое сообщение",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Что нового",
    "whatsNew.loadingReleaseNotes": "Загрузка примечаний к выпуску…",
    "whatsNew.releaseNotesUnavailable": "Примечания к выпуску недоступны.",
    "whatsNew.viewOnGithub": "Открыть на GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Что нового",
    "whatsNewModal.whatSNewSince": "Что нового с v{from}",
    "whatsNewModal.whatSNewInV": "Что нового в v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable": "Примечания к выпуску недоступны.",
    "whatsNewModal.viewOnGithub": "Открыть на GitHub",
    "whatsNewModal.gotIt": "Понятно",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Подтвердите ваш другой сеанс",
    "verificationRequestCard.verificationRequest": "Запрос на подтверждение",
    "verificationRequestCard.anotherOfYourSessions": "Другой из ваших сеансов",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Пропущенный звонок",
    "callEventCard.ongoingCall": "Идущий звонок",
    "callEventCard.callEnded": "Звонок завершён",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Загрузить файл",
    "composerActionsMenu.camera": "Камера",
    "composerActionsMenu.recordVideo": "Записать видео",
    "composerActionsMenu.photosAndVideos": "Фото и видео",
    "composerActionsMenu.files": "Файлы",
    "composerActionsMenu.more": "Другие действия",
    "gallery.allowTitle": "Ваши фото прямо здесь",
    "gallery.allowBody":
        "Разрешите доступ к фото и видео, чтобы прикреплять их, не выходя из чата.",
    "gallery.allow": "Разрешить доступ",
    "gallery.openSettings": "Открыть настройки",
    "gallery.limited": "Показаны только выбранные вами фото.",
    "gallery.change": "Изменить",
    "gallery.empty": "Нет фото и видео",
    "gallery.loadFailed": "Не удалось загрузить фото",
    "gallery.readFailed": "Не удалось прикрепить {name}",
    "composerActionsMenu.sendFileDirectly": "Отправить файл напрямую",
    "composerActionsMenu.createPoll": "Создать опрос",
    "composerActionsMenu.recordVoiceMessage": "Записать голосовое сообщение",
    "composerActionsMenu.shareLocation": "Поделиться местоположением",
    "composerActionsMenu.createThread": "Создать обсуждение",
    "composerActionsMenu.insertTimestamp": "Вставить метку времени",
    "timestampPicker.title": "Вставить метку времени",
    "timestampPicker.dateAndTime": "Дата и время",
    "timestampPicker.format": "Формат",
    "timestampPicker.insert": "Вставить",
    "timestampPicker.cancel": "Отмена",
    "timestampPicker.styleShortTime": "Короткое время",
    "timestampPicker.styleLongTime": "Длинное время",
    "timestampPicker.styleShortDate": "Короткая дата",
    "timestampPicker.styleLongDate": "Длинная дата",
    "timestampPicker.styleShortDateTime": "Короткие дата и время",
    "timestampPicker.styleLongDateTime": "Длинные дата и время",
    "timestampPicker.styleRelative": "Относительное",
    "composerActionsMenu.inviteToGame": "Пригласить в игру",
    "gameInvite.title": "Пригласить в игру",
    "gameInvite.game": "Игра",
    "gameInvite.note": "Заметка (необязательно)",
    "gameInvite.notePlaceholder": "Напишите что-нибудь…",
    "gameInvite.send": "Отправить приглашение",
    "gameInvite.noGames":
        "Сейчас нельзя пригласить ни одну запущенную игру Steam.",
    "gameInvite.failedToSend": "Не удалось отправить приглашение.",
    "gameInvite.cardTitle": "Приглашение в игру",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} из {max} в группе",
    "gameInvite.confirmSteam": "Запустить {game} с аргументами: {connect}",
    "gameInvite.confirmLobby": "Присоединиться к лобби {game}",
    "gameInvite.joinGame": "Присоединиться к игре",
    "gameInvite.joinSent": "Запрос на присоединение отправлен в игру.",
    "gameInvite.openInDesktop":
        "Откройте в настольном приложении Zam, чтобы присоединиться.",
    "gameInvite.joinUnsupported":
        "Присоединение к этой игре на этом компьютере не поддерживается.",
    "gameInvite.joinInvalid": "Это приглашение недействительно.",
    "gameInvite.joinFailed": "Не удалось присоединиться к игре.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Не удалось добавить реакцию",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Запуск камеры…",
    "qrScanner.cameraAccessWasDenied": "Доступ к камере запрещён.",
    "qrScanner.noCameraWasFoundOnThis": "На этом устройстве не найдена камера.",
    "qrScanner.theCameraIsAlreadyInUse":
        "Камера уже используется другим приложением.",
    "qrScanner.couldNotOpenTheCameraA":
        "Не удалось открыть камеру. Требуется защищённое соединение (https).",
    "qrScanner.codeFoundCheckingIt": "Код найден - проверка…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Не удалось начать подтверждение с этим кодом.",
    "qrScanner.thatIsnTAVerificationCode": "Это не код подтверждения.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "На этом устройстве нет доступной камеры.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Не удалось запустить предпросмотр камеры.",
    "qrScanner.pointTheCameraAtTheirCode": "Наведите камеру на их код.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "Не удалось сохранить изображение",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Не удалось автоматически обнаружить сервер - используется адрес в том виде, как он введён",
    "client.discoveredHomeserverFailedValidation":
        "Обнаруженный домашний сервер не прошёл проверку",
    "client.thisHomeserverDoesnTSupportSliding":
        "Этот домашний сервер не поддерживает sliding sync, поэтому используется классическая синхронизация.",
    "client.notLoggedIn": "Вход не выполнен",
    "client.creatorsNotInvited":
        "Комната создана, но этих людей не удалось пригласить: {users}",
    "client.creatorsNeedRoomV12":
        "Дополнительным создателям нужна комната версии 12 или новее, а этот сервер её не предоставляет.",
    "client.oauthProviderChanged":
        "Провайдер входа на сервере изменился. Попробуйте ещё раз.",
    "client.thisEventTypeCannotBeForwarded":
        "Этот тип события нельзя переслать",
    "client.notConnected": "Нет подключения",
    "client.thisServerDoesNotAllowSigning":
        "Этот сервер не позволяет завершать сеансы с помощью пароля - используйте страницу его учётной записи.",
    "client.incorrectPassword": "Неверный пароль",
    "client.thisServerDoesNotAllowConfirming":
        "Этот сервер не позволяет подтверждать это действие паролем - используйте страницу его учётной записи.",
    "client.directMessages": "Личные сообщения",
    "client.messagesInDirectMessageRooms":
        "Сообщения в комнатах личных сообщений",
    "client.rooms": "Комнаты",
    "client.messagesInAllOtherRooms": "Сообщения во всех остальных комнатах",
    "client.fullMatrixIdMentions": "Упоминания по полному Matrix ID",
    "client.messagesUsingYourFullUserHomeserver":
        "Сообщения с вашим полным ID вида @user:homeserver",
    "client.displayNameMentions": "Упоминания по отображаемому имени",
    "client.messagesContainingYourDisplayName":
        "Сообщения, содержащие ваше отображаемое имя",
    "client.usernameMentions": "Упоминания по имени пользователя",
    "client.messagesContainingYourUsernameWithoutServer":
        "Сообщения, содержащие ваше имя пользователя (без сервера)",
    "client.roomMentions": "Упоминания @room",
    "client.messagesUsingRoomToNotifyEveryone":
        "Сообщения с @room, уведомляющие всех",
    "client.invitations": "Приглашения",
    "client.whenYouAreInvitedToA": "Когда вас приглашают в комнату",
    "client.polls": "Опросы",
    "client.pollsStartedOrEndedInRooms":
        "Опросы, начатые или завершённые в комнатах и личных сообщениях",
    "client.thisRoom": "эта комната",
    "client.keywordCannotStartWith": "Ключевое слово не может начинаться с «.»",
    "client.room": "Комната",
    "client.enterAShortcode": "Введите короткий код.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Используйте только буквы, цифры, подчёркивания и дефисы, не более 100 символов.",
    "client.chooseAtLeastOneUsage": "Выберите хотя бы одно применение.",
    "client.imageNotFound": "Изображение не найдено.",
    "client.noPermissionToEditPack": "У вас нет прав редактировать этот набор.",
    "client.invalidPowerLevels": "Недопустимые уровни доступа: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "Уровень доступа создателей комнаты нельзя задать в комнатах v12",
    "client.restrictedJoinRequiresAtLeastOne":
        "Ограниченное вступление требует хотя бы одного родительского пространства",
    "client.orderMustBeAtMost50":
        "Порядок должен содержать не более 50 печатаемых ASCII-символов (от пробела до ~)",
    "client.cannotSetSuggestedOnASpace":
        "Нельзя пометить как рекомендуемую дочернюю комнату пространства без via",
    "client.pollHasNoEventId": "У опроса нет ID события",
    "client.unsupportedPoll": "Неподдерживаемый опрос",
    "client.youCanTCloseThisPoll": "Вы не можете завершить этот опрос",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Микрофон отключён - выполнено переключение на устройство по умолчанию",
    "client.cameraDisconnected": "Камера отключена",
    "client.cameraIsDisabledInSettings":
        "Ваша камера отключена в настройках раздела «Голос и видео»",
    "client.unknownRoom": "Неизвестная комната",
    "client.theServerRejectedItYouMay":
        "сервер отклонил запрос - возможно, у вас нет прав присоединяться к звонкам в этой комнате",
    "client.callMembershipFailed":
        "Не удалось присоединиться к звонку: {detail}",
    "client.voiceServerRejectedTheJoin":
        "Голосовой сервер отклонил подключение ({status})",
    "client.voiceCallDisconnected": "Голосовой звонок отключён",
    "client.couldNotReachCallServer":
        "Не удалось подключиться к {server}, поэтому вы можете не слышать некоторых людей в этом звонке.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Ваш микрофон, похоже, молчит - проверьте устройство ввода",
    "client.micLostAfterBackground":
        "Микрофон занял другой сервис. Дважды нажмите «Выключить микрофон», чтобы вернуть его.",
    "client.audioDeviceError": "Ошибка аудиоустройства: {message}",
    "client.couldnTSwitchToThatKept":
        "Не удалось переключиться на {what} - оставлено прежнее",
    "client.couldnTSwitchToThatUsing":
        "Не удалось переключиться на {what} - используется устройство по умолчанию",
    "client.couldnTSwitchToThatPick":
        "Не удалось переключиться на {what} - выберите другое устройство",
    "client.encryptedCallsUnsupported":
        "Этот звонок защищён сквозным шифрованием, а этот браузер не может шифровать медиа звонка. Попробуйте свежую версию Chrome, Firefox или Safari либо приложение для компьютера.",
    "client.encryptedCallsUnsupported.app":
        "Этот звонок защищён сквозным шифрованием, а Zam не может шифровать медиа звонка на этом устройстве. Обновите Zam и систему или подключитесь с другого устройства.",
    "client.codecCouldNotBeDecoded":
        "Это устройство не может декодировать видео {codec}. Вместо него запрашивается H.264.",
    "client.couldNotSwitchVideoCodec": "Не удалось переключить видеокодек",
    "client.androidShareNeedsWebView":
        "Для демонстрации экрана в этой комнате нужен более новый Android System WebView.",
    "client.screenShareStopped": "Демонстрация экрана остановлена.",
    "client.couldNotStartScreenShare": "Не удалось начать демонстрацию экрана",
    "client.couldNotShareScreenAudio": "Демонстрация экрана начата без звука",
    "client.couldnTChangeScreenShareQuality":
        "Не удалось изменить качество демонстрации экрана",
    "client.couldNotStartTheCameraCheck":
        "Не удалось запустить камеру - проверьте разрешения",
    "client.couldnTApplyAudioProcessingChange":
        "Не удалось применить изменение обработки звука ({error})",
    "client.deviceNounMicrophone": "микрофон",
    "client.deviceNounCamera": "камеру",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck": "Не удалось начать сверку эмодзи",
    "crypto.couldNotCancelTheVerification": "Не удалось отменить подтверждение",
    "crypto.noCodeAvailableTheOtherSide":
        "Код недоступен - другая сторона не может его отсканировать.",
    "crypto.couldNotGenerateAQrCode": "Не удалось создать QR-код",
    "crypto.thatCodeDoesnTMatchThis":
        "Этот код не соответствует этому подтверждению",
    "crypto.couldNotConfirmTheQrMatch":
        "Не удалось подтвердить совпадение QR-кода",
    "crypto.couldNotCancelTheQrMatch": "Не удалось отменить совпадение QR-кода",
    "crypto.encryptionIsNotReadyOnThis": "Шифрование в этом сеансе не готово",
    "crypto.roomIsNotEncrypted": "Эта комната не зашифрована.",
    "crypto.roomKeyDiscarded":
        "Ваше следующее сообщение здесь будет использовать новый ключ комнаты, который снова будет передан каждому сеансу в комнате.",
    "crypto.encryptionKeysUnchecked":
        "Не удалось проверить ключи шифрования этого сеанса на сервере. Проверьте подключение и перезагрузите.",
    "crypto.encryptionKeysUnchecked.app":
        "Не удалось проверить ключи шифрования этого сеанса на сервере. Проверьте соединение и перезапустите Zam.",
    "crypto.encryptionDataLost":
        "Данные шифрования этого сеанса были потеряны (очищены данные браузера или выполнена переустановка), поэтому сеанс был завершён, чтобы другие не шифровали сообщения для ключей, которых у него больше нет. Войдите снова.",
    "crypto.encryptionDataLost.app":
        "Данные шифрования этого сеанса были потеряны (очищены данные приложения или выполнена переустановка), поэтому сеанс был завершён, чтобы другие не шифровали сообщения для ключей, которых у него больше нет. Войдите снова.",
    "crypto.restoredFromVault":
        "Данные шифрования были потеряны из хранилища и восстановлены из резервной копии этого устройства.",
    "crypto.accountApprovalCancelled":
        "Подтверждение на странице учётной записи отменено.",
    "crypto.accountPasswordRequired":
        "Для подтверждения этому серверу нужен пароль от вашей учётной записи.",
    "crypto.thisServerCanTConfirmEncryption":
        "Этот сервер не может подтвердить настройку шифрования паролем - используйте страницу его учётной записи.",
    "crypto.incorrectPassword": "Неверный пароль",
    "crypto.failedToGenerateARecoveryKey":
        "Не удалось создать ключ восстановления",
    "crypto.yourOldRecoveryWasResetBut":
        "Ваше прежнее восстановление сброшено, но настроить новое не удалось.",
    "crypto.thatKeyDoesnTMatchThis":
        "Этот ключ не соответствует резервной копии этой учётной записи на сервере.",
    "crypto.thatDoesnTLookLikeA":
        "Это не похоже на действительный ключ восстановления. Проверьте опечатки и повторите.",
    "crypto.thisAccountHasNoRecoverySet":
        "Для этой учётной записи восстановление ещё не настроено. Сначала настройте его в сеансе, у которого есть ваши ключи.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Этот ключ восстановления не соответствует этой учётной записи. Проверьте опечатки и повторите.",
    "crypto.thisAccountSRecoveryWasnT":
        "Восстановление этой учётной записи настроено без парольной фразы. Используйте ключ восстановления.",
    "crypto.couldnTUseYourPassphraseOn":
        "Не удалось использовать вашу парольную фразу на этом устройстве. Попробуйте ключ восстановления.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Эта парольная фраза не соответствует этой учётной записи. Проверьте опечатки и повторите.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Вход не выполнен",
    "media.failedToFetchAttachment": "Не удалось получить вложение: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "У зашифрованного вложения недопустимый URL",
    "media.failedToFetchEncryptedAttachment":
        "Не удалось получить зашифрованное вложение: {status}",
    "media.uploadInterrupted":
        "Загрузка прервана. Проверьте подключение и попробуйте ещё раз.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "Медиа загружено другой учётной записью",
    "pluginHost.notLoggedIn": "Вход не выполнен",
    "pluginHost.notConnected": "Нет подключения",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Вход не выполнен",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions":
        "Действия двойного касания и свайпа",
    "doubleTapReply.doubleTapAMessageToReply":
        "Дважды коснитесь сообщения, чтобы ответить, отреагировать или изменить его, либо проведите по нему влево, чтобы ответить / изменить.",
    "doubleTapReply.doubleTapYourMessages": "Двойное касание ваших сообщений",
    "doubleTapReply.nothing": "Ничего",
    "doubleTapReply.reaction": "Реакция",
    "doubleTapReply.reply": "Ответ",
    "doubleTapReply.edit": "Изменение",
    "doubleTapReply.doubleTapOtherMessages": "Двойное касание чужих сообщений",
    "doubleTapReply.reactionEmoji": "Эмодзи реакции",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Отправляется, когда действием двойного касания выбрана «Реакция».",
    "doubleTapReply.swipeToReplyEdit": "Свайп для ответа / изменения",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Проведите по сообщению влево, чтобы ответить; проведите по своему дальше, чтобы изменить.",
    "doubleTapReply.swipeDistanceToEdit":
        "Расстояние свайпа для редактирования",
    "doubleTapReply.swipeEditDistanceDesc":
        "Насколько далеко нужно провести своё сообщение влево, чтобы отредактировать его, в доле ширины экрана. Более короткий свайп отвечает.",
    "doubleTapReply.failedToReact": "Не удалось отреагировать",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Отправить сообщение о действии",
    "slashFun.appendToYourMessage": "Добавить ¯\\_(ツ)_/¯ к вашему сообщению",
    "slashFun.appendToYourMessage2":
        "Добавить (╯°□°)╯︵ ┻━┻ к вашему сообщению",
    "slashFun.appendToYourMessage3":
        "Добавить ┬─┬ ノ( ゜-゜ノ) к вашему сообщению",
    "slashFun.appendToYourMessage4": "Добавить ( ͡° ͜ʖ ͡°) к вашему сообщению",
    "slashFun.sendYourMessageAsASpoiler":
        "Отправить ваше сообщение как спойлер",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Отправить ваше сообщение без форматирования markdown",
    "slashFun.funSlashCommands": "Забавные слэш-команды",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Забавные слэш-команды: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Замена текста",
    "textReplacer.applyYourOwnStringOrRegex":
        "Применяйте собственные замены строк или регулярных выражений к тексту исходящих сообщений.",
    "textReplacer.replacementRules": "Правила замены",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Применяются к тексту ваших исходящих сообщений по порядку. Получатели видят обычный текст.",
    "textReplacer.find": "Найти",
    "textReplacer.textOrPattern": "текст или шаблон",
    "textReplacer.replaceWith": "Заменить на",
    "textReplacer.regex": "Регулярное выражение",
    "textReplacer.ignoreCase": "Без учёта регистра",
    "previewRewriter.name": "Подмена адреса предпросмотра ссылок",
    "previewRewriter.description":
        "Получать предпросмотры ссылок с другого адреса, например с зеркала сайта, недоступного вашему домашнему серверу.",
    "previewRewriter.rules": "Правила подмены",
    "previewRewriter.rulesDescription":
        "Применяются по порядку к адресу, с которого получается предпросмотр. Сама ссылка не меняется.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Плашки ссылок на сообщения",
    "messageLinkPill.description":
        "Показывает вставленные ссылки на сообщения в виде компактной плашки с названием комнаты или личного чата, на который они ведут, и подсвечивает соответствующий предпросмотр, когда вы наводите курсор на плашку.",
    "messageLinkPill.viewMessage": "Открыть сообщение",
    "messageLinkPill.viewMessageIn": "Открыть цитируемое сообщение в {room}",
    "messageLinkPill.viewQuotedMessage": "Открыть цитируемое сообщение",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "В вашей учётной записи пока нет данных синхронизации плагинов.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Данные синхронизации в вашей учётной записи повреждены.",
    "pluginBoot.autoUpdateFailed":
        "Не удалось выполнить автообновление: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "Несовпадение ID плагина: в индексе указан «{entryId}», в манифесте объявлен «{manifestId}»",
    "pluginPin.cannotInstallPluginWithIdIt":
        "Нельзя установить плагин с ID «{manifestId}»: это встроенный плагин",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "Плагин «{manifestId}» уже установлен из другого репозитория",

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "Ссылка на репозиторий должна быть строкой",
    "repo.repoReferenceCannotBeEmpty":
        "Ссылка на репозиторий не может быть пустой",
    "repo.branchCannotBeEmpty": "Ветка не может быть пустой",
    "repo.branchCannotContain": "Ветка не может содержать «..»",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Недопустимая ссылка на репозиторий: лишние сегменты пути (не /tree/<ветка>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Недопустимая ссылка на репозиторий: должна быть вида владелец/репозиторий",
    "repo.ownerCannotBeEmpty": "Владелец не может быть пустым",
    "repo.invalidOwnerMustMatchAZa":
        "Недопустимый владелец: должен соответствовать [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "Репозиторий не может быть пустым",
    "repo.invalidRepoMustMatchAZa":
        "Недопустимый репозиторий: должен соответствовать [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps":
        "Репозитории вне GitHub должны использовать https://",
    "repo.invalidRepoHost": "Неверный адрес сервера",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Введите репозиторий (владелец/репозиторий или URL GitHub).",
    "repoList.thatIsTheOfficialRepoAlready":
        "Это официальный репозиторий (уже включён).",
    "repoList.thatRepoIsAlreadyAdded": "Этот репозиторий уже добавлен.",
    "repoList.enterACustomRepoUrl":
        "Введите адрес репозитория, например https://git.example.com/owner/repo.",
    "repoList.notAGithubRepo":
        "Это не репозиторий GitHub. Для других серверов выберите «Другой».",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "Не удалось загрузить GIF, попробуйте ещё раз.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "Не удалось связаться с KLIPY - попробуйте ещё раз.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "Вы не можете делиться местоположением в реальном времени в этой комнате.",
    "liveLocation.couldnTStartLiveLocation":
        "Не удалось начать передачу местоположения в реальном времени",
    "liveLocation.expired": "Истекло",
    "liveLocation.lessThanAMinuteLeft": "осталось меньше минуты",
    "liveLocation.minLeft": "осталось {totalMin} мин",
    "liveLocation.hLeft": "осталось {h} ч",
    "liveLocation.hMinLeft": "осталось {h} ч {m} мин",
    "liveLocation.justNow": "только что",
    "liveLocation.sAgo": "{floor} с назад",
    "liveLocation.minAgo": "{floor} мин назад",
    "liveLocation.hAgo": "{floor} ч назад",
    "liveLocation.n15Minutes": "15 минут",
    "liveLocation.n1Hour": "1 час",
    "liveLocation.n8Hours": "8 часов",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Не удалось отправить",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Не удалось прочитать этот файл.",
    "settings.thatFileIsnTAValid": "Этот файл не является допустимым шрифтом.",
    "settings.fontCouldnTBeSavedOn":
        "Не удалось сохранить шрифт на этом устройстве.",
    "settings.themePresetRemovedRemotely":
        "Пресет темы «{name}» был удалён на другом устройстве.",
    "settings.cannotSaveAPresetWithBuilt":
        "Нельзя сохранить пресет со встроенным названием: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "Вы не в сети: содержимое добавлено в поле ввода",
    "shareInbox.sendingTheShare": "Отправка общего содержимого…",
    "shareInbox.couldnTSendTheShare": "Не удалось отправить содержимое",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Сначала завершается другое подтверждение. Повторите попытку.",
    "verification.waitingForTheOtherSideTo":
        "Ожидание принятия другой стороной…",
    "verification.acceptedSettingUpTheCheck": "Принято - настройка проверки…",
    "verification.verifying": "Подтверждение…",
    "verification.sessionVerified": "Сеанс подтверждён",
    "verification.userVerified": "Пользователь подтверждён",
    "verification.verificationCancelled": "Подтверждение отменено",
    "verification.verified": "Подтверждён",
    "verification.unverified": "Не подтверждён",
    "verification.signedByYou": "Подписан вами",
    "verification.notSignedByOwner": "Не подписан владельцем",
    "verification.verifyWithAnotherDevice": "Подтвердить с другого устройства",
    "verification.useAnotherDevice": "Использовать другое устройство",
    "verification.couldNotSendVerificationRequest":
        "Не удалось отправить запрос на подтверждение",
    "verification.sessionNotKnownYet":
        "Этот сеанс пока не знает о том. Подождите несколько секунд и повторите попытку или начните подтверждение из нового сеанса.",
    "verification.accountHasNoIdentity":
        "Ключей перекрёстной подписи вашей учётной записи нет на сервере, поэтому ваши другие сеансы не могут подтвердить этот. Откройте «Настройки» > «Безопасность и шифрование» в сеансе, где вы настраивали восстановление: если там предлагается загрузить ваши ключи, сделайте это. Если вы никогда не настраивали восстановление, настройте его в любом сеансе.",
    "verification.sessionHasNoKeys":
        "Этот сеанс не опубликовал свои ключи шифрования, поэтому его нельзя подтвердить, и он не может получать зашифрованные сообщения. Завершите его и войдите снова.",
    "verification.sessionKeysRejected":
        "Ключи шифрования того сеанса были отклонены этим сеансом. Завершите его и войдите снова.",
    "verification.identityChanged": "Идентичность изменилась",
    "verification.couldnTAcceptThisRequestTry":
        "Не удалось принять этот запрос. Повторите попытку.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Не удалось загрузить компонент звонка. Проверьте подключение и перезагрузите страницу, чтобы повторить.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Не удалось загрузить компонент звонков. Проверьте соединение и перезапустите Zam, чтобы повторить.",
    "voiceCall.rejoin": "Вернуться",
    "voiceCall.rejoinVoicePrompt":
        "Вы были в голосовом звонке в {room}. Вернуться?",
    "voiceCall.rejoinVideoPrompt": "Вы были в видеозвонке в {room}. Вернуться?",
    "voiceCall.couldNotJoinTheVoiceCall":
        "Не удалось присоединиться к голосовому звонку",
    "voiceCall.joinedWithoutAMicrophone":
        "Ваш микрофон недоступен - вы по-прежнему можете слушать и показывать экран",
    "voiceCall.couldNotMuteYourMicrophone": "Не удалось выключить микрофон",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Не удалось включить микрофон - проверьте устройство ввода",
    "voiceCall.connecting": "Подключение…",
    "voiceCall.startedSharing": "{name} показывает свой экран",
    "voiceCall.watch": "Смотреть",
    "voiceCall.voiceConnected": "Голос подключён",
    "voiceCall.reconnecting": "Повторное подключение…",
    "voiceCall.gpuGivenUp":
        "Графика продолжала давать сбои, поэтому GPU отключён до перезапуска Zam, а видео кодируется программно.",
    "voiceCall.gpuRecovered":
        "Графика перезапущена, поэтому звонок переподключился, чтобы видео кодировалось на GPU.",
    "voiceCall.gpuEncodeCrashed":
        "Графический драйвер упал во время кодирования вашего видео, поэтому Zam теперь кодирует его программно. Если демонстрация экрана остановилась, запустите её снова.",
    "voiceCall.restartZam": "Перезапустить Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "Вы заблокированы в этой комнате - звонок завершён",
    "voiceCall.youLeftThisRoomCallEnded":
        "Вы покинули эту комнату - звонок завершён",
    "voiceCall.youWereRemovedFromThisRoom":
        "Вас исключили из этой комнаты - звонок завершён",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Выпусков пока не найдено.",
    "update.githubApiError": "Ошибка API GitHub ({status}).",
    "update.staleBuild":
        "Эта веб-версия ({current}) старше последнего выпуска ({latest}). Возможно, сервер ещё не обновился; повторите через несколько минут.",
    "update.couldNotReadTheLatestVersion":
        "Не удалось определить последнюю версию.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword": "Введите текущий пароль.",
    "accountSecurity.enterANewPassword": "Введите новый пароль.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "Новый пароль должен содержать не менее 8 символов.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "Новый пароль должен отличаться от текущего.",
    "accountSecurity.passwordsDoNotMatch": "Пароли не совпадают.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Выкл. - всегда уведомлять",
    "activeSession.n15Seconds": "15 секунд",
    "activeSession.n30Seconds": "30 секунд",
    "activeSession.n1Minute": "1 минута",
    "activeSession.n2Minutes": "2 минуты",
    "activeSession.n5Minutes": "5 минут",
    "activeSession.n10Minutes": "10 минут",
    "activeSession.n30Minutes": "30 минут",
    "activeSession.enterANumberOfMinutes": "Введите число минут.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Выберите не менее 1 минуты - для более коротких значений используйте список выше.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Выберите не более {MAX_CUSTOM_GRACE_MINUTES} минут (2 часов).",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Микрофон",
    "audioDevices.speaker": "Динамик",
    "audioDevices.camera": "Камера",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "Не удалось загрузить · Повторить",
    "audioPlayback.clickToPlay": "Нажмите для воспроизведения",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "Сеанс изменился до завершения операции",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Используйте файл шрифта .woff2, .ttf или .otf.",
    "customFont.thatFontFileIsEmpty": "Этот файл шрифта пуст.",
    "customFont.fontFileIsTooLargeMax":
        "Файл шрифта слишком большой (максимум 10 МБ).",
    "customFont.customFont": "Свой шрифт",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Неизвестно",
    "deviceSessions.justNow": "Только что",
    "deviceSessions.desktopApp": "Приложение для компьютера",
    "deviceSessions.on": "{client} на {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {# минуту назад} few {# минуты назад} many {# минут назад} other {# минуты назад}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {# час назад} few {# часа назад} many {# часов назад} other {# часа назад}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {# день назад} few {# дня назад} many {# дней назад} other {# дня назад}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Экран",
    "displaySources.untitledWindow": "Окно без названия",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Не удалось расшифровать - возможно, у вас нет ключей для этого сообщения.",
    "encryptionState.theSenderChoseNotToShare":
        "Отправитель решил не передавать ключи для этого сообщения.",
    "encryptionState.theSenderDidNotShareThe":
        "Отправитель не передал ключи, потому что это устройство не подтверждено. Подтвердите это устройство, чтобы читать такие сообщения.",
    "encryptionState.senderDeviceNotCrossSigned":
        "Устройство отправителя не подписано его владельцем перекрёстной подписью, поэтому это сообщение скрыто. Попросите его подтвердить тот сеанс.",
    "encryptionState.senderDeviceUnknown":
        "Это сообщение не удаётся связать ни с одним известным устройством отправителя, поэтому оно скрыто.",
    "encryptionState.senderIdentityChanged":
        "Идентичность отправителя изменилась с тех пор, как вы его подтвердили, поэтому это сообщение скрыто. Подтвердите его заново, чтобы прочитать.",
    "encryptionState.historicalNoBackup":
        "Это сообщение было отправлено до входа на этом устройстве, а резервной копии ключей для его восстановления нет.",
    "encryptionState.historicalBackupUnconfigured":
        "Это сообщение было отправлено до входа на этом устройстве. Введите ключ восстановления, чтобы восстановить его из резервной копии ключей.",
    "encryptionState.historicalWorkingBackup":
        "Это сообщение было отправлено до входа на этом устройстве и не найдено в вашей резервной копии ключей.",
    "encryptionState.historicalNotJoined":
        "Это сообщение было отправлено, когда вас не было в комнате.",
    "encryptionState.encryptedMessage": "🔒 Зашифрованное сообщение",
    "encryptionState.decryptingMessage": "Расшифровка сообщения...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "Шифрование этого сообщения не удалось полностью проверить.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Зашифровано неподтверждённым пользователем.",
    "eventShield.encryptedByADeviceNotVerified":
        "Зашифровано устройством, не подтверждённым его владельцем.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Зашифровано неизвестным или удалённым устройством.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "Подлинность этого зашифрованного сообщения нельзя гарантировать на этом устройстве.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "Отправитель ранее был подтверждён, но сменил свою идентичность.",
    "eventShield.keySharedBy":
        "Ключ к этому сообщению вам передал(а) {user}, поэтому отправителя нельзя подтвердить.",
    "eventShield.theSenderDoesnTMatchThe":
        "Отправитель не совпадает с владельцем устройства, отправившего это сообщение.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Для статуса нужны и эмодзи, и текст.",
    "extendedProfile.inACall": "В звонке",
    "extendedProfile.inACallForMin": "В звонке {minutes} мин",
    "extendedProfile.inACallForH": "В звонке {hours} ч",
    "extendedProfile.other": "Другое",
    "extendedProfile.atMostLinks": "Не более {MAX_CONNECTIONS} ссылок.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Ссылки должны быть адресами http, https, mailto или matrix.",
    "extendedProfile.inACallForHMin": "В звонке {hours} ч {minutes} мин",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "Для определения местоположения нужно защищённое соединение (HTTPS) - откройте приложение по https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "Доступ к местоположению запрещён - проверьте разрешения сайта.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Ваше положение недоступно (местоположение выключено или нет сигнала GPS).",
    "geoErrors.timedOutGettingYourLocation":
        "Время ожидания определения местоположения истекло.",
    "geoErrors.couldnTGetYourLocation":
        "Не удалось определить ваше местоположение.",
    "geoErrors.locationIsnTAvailableInThis":
        "Определение местоположения недоступно в этом браузере.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "Геопозиция недоступна на этом устройстве.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Доступно только для комнат внутри пространства",
    "joinRules.thisRoomSVersionDoesnT":
        "Версия этой комнаты не поддерживает вступление, ограниченное пространством",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Подготовка…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Получение зашифрованной истории…",
    "keyBackup.restoringYourEncryptedHistory":
        "Восстановление зашифрованной истории…",
    "keyBackup.restoringOfKeys":
        "Восстановлено ключей: {successes} из {total}…",
    "keyBackup.restoringInBackground":
        "Каждый ключ открывает часть ваших старых сообщений. Можно продолжать пользоваться Zam: открытое сообщение сразу получает свой ключ, остальное завершится в фоне.",
    "keyBackup.restoreFailed":
        "Не удалось восстановить все ключи из резервной копии. Открытые сообщения всё равно получат свои ключи.",
    "keyBackup.noEncryptedHistoryToRestore":
        "Нет зашифрованной истории для восстановления",
    "keyBackup.restored":
        "{count, plural, one {Восстановлен # ключ} few {Восстановлено # ключа} many {Восстановлено # ключей} other {Восстановлено # ключа}}",
    "keyBackup.ofKeysRestored": "Восстановлено ключей: {imported} из {total}",
    "keyBackup.notSetUp": "Не настроено",
    "keyBackup.notTrusted": "Нет доверия",
    "keyBackup.notConnected": "Не подключено",
    "keyBackup.on": "Включено",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "Резервная копия истории зашифрованных сообщений не создаётся. Настройте восстановление, чтобы защитить её.",
    "keyBackup.aBackupExistsOnTheServer":
        "Резервная копия на сервере есть, но этот сеанс ей пока не доверяет.",
    "keyBackup.aBackupExistsButThisSession":
        "Резервная копия есть, но этот сеанс к ней не подключён. Введите ключ восстановления, чтобы восстановить историю.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "Резервная копия истории сообщений создаётся (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "Резервная копия истории сообщений создаётся.",
    "keyBackup.noKeysBackedUpYet": "Ключи пока не сохранены в резервной копии",
    "keyBackup.backedUp":
        "{count, plural, one {# ключ сохранён в резервной копии} few {# ключа сохранено в резервной копии} many {# ключей сохранено в резервной копии} other {# ключа сохранено в резервной копии}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# ключ ещё предстоит загрузить} few {# ключа ещё предстоит загрузить} many {# ключей ещё предстоит загрузить} other {# ключа ещё предстоит загрузить}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Всё, что есть в этом сеансе, сохранено в резервной копии",
    "keyBackup.notSet": "Не задано",
    "keyExportSettings.exportOrImportRoomKeys":
        "Экспорт или импорт ключей комнат",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Файл ключей позволяет другому приложению Matrix или новому сеансу читать историю ваших зашифрованных сообщений. Храните файл и его парольную фразу в надёжном месте: любой, у кого есть и то и другое, может читать ваши сообщения.",
    "keyExportSettings.export": "Экспорт",
    "keyExportSettings.import": "Импорт",
    "keyExportSettings.passphrase": "Парольная фраза",
    "keyExportSettings.confirmPassphrase": "Подтвердите парольную фразу",
    "keyExportSettings.passphrasesDontMatch": "Парольные фразы не совпадают",
    "keyExportSettings.exportKeys": "Экспортировать ключи",
    "keyExportSettings.exporting": "Экспорт…",
    "keyExportSettings.exported":
        "{count, plural, one {Экспортирован # ключ} few {Экспортировано # ключа} many {Экспортировано # ключей} other {Экспортировано # ключа}}",
    "keyExportSettings.couldNotExportYourKeys":
        "Не удалось экспортировать ваши ключи",
    "keyExportSettings.keyFile": "Файл ключей",
    "keyExportSettings.importKeys": "Импортировать ключи",
    "keyExportSettings.wrongPassphrase":
        "Неверная парольная фраза, либо файл был изменён",
    "keyExportSettings.notAKeyFile": "Это не файл ключей, либо он повреждён",
    "keyExportSettings.newerFormat":
        "Этот файл ключей создан более новым приложением и не может быть прочитан здесь",
    "keyExportSettings.couldNotImportTheKeys": "Не удалось импортировать ключи",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty": "Ключевое слово не может быть пустым",
    "keywordRules.keywordCannotStartWith":
        "Ключевое слово не может начинаться с «.»",
    "keywordRules.youAlreadyHaveARuleFor":
        "У вас уже есть правило для этого ключевого слова",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Сообщение от {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# новое сообщение от {sender}} few {# новых сообщения от {sender}} many {# новых сообщений от {sender}} other {# новых сообщения от {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# новое сообщение} few {# новых сообщения} many {# новых сообщений} other {# новых сообщения}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Не удалось остановить передачу вашего местоположения в реальном времени - оно по-прежнему видно этой комнате. Нажмите «Повторить остановку», чтобы попробовать снова.",
    "liveShareStop.stopping": "Остановка…",
    "liveShareStop.stillSharingCouldnTStop":
        "Передача продолжается - не удалось остановить",
    "liveShareStop.youReAlreadySharingYourLive":
        "Вы уже делитесь своим местоположением в реальном времени в этой комнате.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Ваша последняя передача местоположения в реальном времени здесь ещё не остановлена - остановите её через баннер комнаты, прежде чем начинать новую.",
    "liveShareStop.stop": "Остановить",
    "liveShareStop.retryStop": "Повторить остановку",

    // src/lib/utils/location.ts
    "location.location": "Местоположение",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} из {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Выбрать сообщения",
    "messageActionsMenu.edit": "Изменить",
    "messageActionsMenu.unpin": "Открепить",
    "messageActionsMenu.pin": "Закрепить",
    "messageActionsMenu.copyLink": "Копировать ссылку на сообщение",
    "messageActionsMenu.copyLinkAddress": "Копировать адрес ссылки",
    "messageActionsMenu.openLink": "Открыть ссылку",
    "messageActionsMenu.copyImage": "Копировать изображение",
    "messageActionsMenu.saveImage": "Сохранить изображение",
    "messageActionsMenu.couldnTCopyImage": "Не удалось скопировать изображение",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Не удалось скопировать адрес ссылки",
    "messageActionsMenu.viewReactions": "Посмотреть реакции",
    "messageActionsMenu.markUnread": "Отметить как непрочитанное",
    "messageActionsMenu.couldNotMarkUnread":
        "Не удалось отметить как непрочитанное",
    "messageActionsMenu.report": "Пожаловаться",
    "messageSelection.count": "Выбрано: {count}",
    "messageSelection.exit": "Отменить выбор",
    "messageSelection.toolbar": "Выбор сообщений",
    "messageSelection.copied":
        "{count, plural, one {Скопировано # сообщение} few {Скопировано # сообщения} many {Скопировано # сообщений} other {Скопировано # сообщения}}",
    "messageSelection.copyFailed": "Не удалось скопировать выбранные сообщения",
    "messageSelection.confirmDelete":
        "{count, plural, one {Удалить # сообщение? Это нельзя отменить.} few {Удалить # сообщения? Это нельзя отменить.} many {Удалить # сообщений? Это нельзя отменить.} other {Удалить # сообщения? Это нельзя отменить.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# из них нельзя удалить вам, он будет пропущен.} few {# из них нельзя удалить вам, они будут пропущены.} many {# из них нельзя удалить вам, они будут пропущены.} other {# из них нельзя удалить вам, они будут пропущены.}}",
    "messageSelection.deleted":
        "{count, plural, one {Удалено # сообщение} few {Удалено # сообщения} many {Удалено # сообщений} other {Удалено # сообщения}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {Не удалось удалить # сообщение} few {Не удалось удалить # сообщения} many {Не удалось удалить # сообщений} other {Не удалось удалить # сообщения}}",
    "messageSelection.skipped":
        "{count, plural, one {Пропущено # сообщение, которое нельзя удалить} few {Пропущено # сообщения, которые нельзя удалить} many {Пропущено # сообщений, которые нельзя удалить} other {Пропущено # сообщения, которые нельзя удалить}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Как в системе",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "Доступ к микрофону заблокирован - разрешите его в настройках браузера или системы, чтобы говорить",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam не может использовать микрофон.",
    "micErrorMessage.allowInSettings": "Разрешить в настройках",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "Микрофон не найден - подключите его или выберите другое устройство ввода, чтобы говорить",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Не удалось открыть микрофон - возможно, его использует другое приложение",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Введите уровень доступа",
    "mutePowerLevel.mustBeAWholeNumber": "Должно быть целое число",
    "mutePowerLevel.useToMute":
        "Используйте {MUTE_POWER_LEVEL}, чтобы запретить писать",
    "mutePowerLevel.youCanTSetALevel":
        "Вы не можете задать уровень выше своего ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Ответить",
    "notifActions.reply2": "Ответить…",
    "notifActions.markAsRead": "Отметить прочитанным",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "отправил(а) сообщение",
    "notificationPrivacy.sentAnUpdate": "отправил(а) обновление",
    "notificationPrivacy.newMessage": "Новое сообщение",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Уведомления заблокированы, поэтому входящие звонки не будут оповещать вас, когда это окно скрыто. Разрешите уведомления в системных настройках.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Этот браузер не может показывать оповещения о звонках, когда окно скрыто.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Это устройство не может показывать уведомления о звонках, когда Zam скрыт.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Добавьте вопрос.",
    "pollContent.addAtLeastTwoOptions": "Добавьте не менее двух вариантов.",
    "pollContent.atMostOptions": "Не более {MAX_ANSWERS} вариантов.",
    "pollContent.invalidNumberOfSelections":
        "Недопустимое число выбранных вариантов.",
    "pollContent.thePollHasEnded": "Опрос завершён.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Введите уровень доступа",
    "powerLevels.mustBeAWholeNumber": "Должно быть целое число",
    "powerLevels.mustBe0OrHigher": "Должно быть 0 или больше",
    "powerLevels.youCanTSetALevel":
        "Вы не можете задать уровень выше своего ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "В сети",
    "presence.away": "Нет на месте",
    "presence.offline": "Не в сети",
    "presence.seenAsOnlineWhileTheApp":
        "Отображается как «в сети», пока приложение синхронизируется",
    "presence.shownAsIdleToOtherUsers":
        "Другим пользователям отображается как «нет на месте»",
    "presence.doNotDisturb": "Не беспокоить",
    "presence.doNotDisturbDescription":
        "Отключает уведомления и звонки на всех ваших устройствах",
    "presence.invisible": "Невидимка",
    "presence.invisibleHidesActivity":
        "Невидимка также скрывает от других ваши отметки о прочтении и набор текста.",
    "presence.unsupportedByServer":
        "Этот сервер не поддерживает присутствие, поэтому статус задать нельзя.",
    "presence.shareViaProfile": "Делиться статусом через профиль",
    "presence.shareViaProfileDescription":
        "На этом сервере присутствие отключено. Zam может опубликовать ваш статус в поле профиля. Его увидят другие пользователи Zam и все, кто может читать ваш профиль.",
    "presence.appearOfflineToOtherUsers":
        "Выглядеть «не в сети» для других пользователей",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "На вашем домашнем сервере нет правила уведомлений «{label}», поэтому его нельзя изменить.",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "Ваш домашний сервер отклонил изменение уведомлений «{label}».",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "Уведомления «{label}» не изменились на вашем домашнем сервере.",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "Не удалось сохранить уведомления «{label}». Проверьте подключение и повторите.",

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(нет URL шлюза)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Введите парольную фразу.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Используйте не менее {MIN_PASSPHRASE_LENGTH} символов.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Не удалось отправить жалобу",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Введите адрес.",
    "roomAliases.addressesCannotContainSpaces":
        "Адреса не могут содержать пробелы.",
    "roomAliases.addressesCannotContain": "Адреса не могут содержать «:».",
    "roomAliases.addressesCannotContain2": "Адреса не могут содержать «#».",
    "roomAliases.addressesCannotContainControlCharacters":
        "Адреса не могут содержать управляющие символы.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "Адрес слишком длинный (максимум {MAX_ALIAS_LENGTH} символов).",
    "roomAliases.thatAddressAlreadyExists": "Такой адрес уже существует.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "сервер отклонил изменение",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "Комната создана, но добавить её в пространство не удалось: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "Личный чат создан, но сохранить его в списке личных чатов не удалось: {detailSentence} Он может отображаться как обычная комната, пока попытка не будет повторена.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "Комната создана, но добавление её в пространство ещё не подтверждено - возможно, оно ещё сохраняется. Повторите, если комната не появится в пространстве.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "Личный чат создан, но сохранение его в списке личных чатов ещё не подтверждено - возможно, оно ещё сохраняется. Повторите, если он не появится в вашем списке личных чатов.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted": "Эта комната уже зашифрована.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Для включения шифрования нужен уровень доступа {required}.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "У вас уже есть личный чат с этим пользователем, и он не зашифрован. Шифрование нельзя добавить автоматически - откройте его и включите в настройках безопасности комнаты.",
    "roomEncryption.enableEncryptionWarning":
        "Шифрование нельзя отключить после включения. Чтобы читать новые сообщения, всем понадобится клиент с поддержкой шифрования.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Обсуждения",
    "roomHeaderMenu.pinnedMessages": "Закреплённые сообщения",
    "roomHeaderMenu.notificationsInbox": "Входящие уведомления",
    "roomHeaderMenu.mediaAndFiles": "Медиа и файлы",
    "roomHeaderMenu.memberList": "Список участников",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Изображение",
    "roomMedia.video": "Видео",
    "roomMedia.file": "Файл",
    "roomMedia.audio": "Аудио",
    "roomMedia.kb": "{toFixed} КБ",
    "roomMedia.mb": "{toFixed} МБ",
    "roomMedia.gb": "{toFixed} ГБ",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "Общие",
    "roomSettingsNav.access": "Доступ",
    "roomSettingsNav.security": "Безопасность",
    "roomSettingsNav.permissions": "Права",
    "roomSettingsNav.members": "Участники",
    "roomSettingsNav.emotes": "Эмодзи",
    "roomSettingsNav.rooms": "Комнаты",
    "roomSettingsNav.mentionGroups": "Группы упоминаний",
    "roomSettings.perm.mentionGroups": "Управление группами упоминаний",
    "mentionGroups.description":
        "Если написать @имя в сообщении, уведомление получат все участники группы. Группы, созданные в пространстве, работают во всех комнатах этого пространства.",
    "mentionGroups.create": "Новая группа",
    "mentionGroups.name": "Название",
    "mentionGroups.namePlaceholder": "например, модераторы",
    "mentionGroups.handle": "Упоминание: @{handle}",
    "mentionGroups.members": "Участники",
    "mentionGroups.addMember": "Добавить",
    "mentionGroups.searchMembers": "Найдите участников или введите Matrix ID",
    "mentionGroups.memberCount":
        "{count, plural, one {# участник} few {# участника} many {# участников} other {# участника}}",
    "mentionGroups.empty": "Групп упоминаний пока нет.",
    "mentionGroups.inheritedHeading": "Из родительских пространств",
    "mentionGroups.inheritedFrom": "Из {space}",
    "mentionGroups.overridden": "Переопределено группой этой комнаты",
    "mentionGroups.save": "Сохранить",
    "mentionGroups.delete": "Удалить",
    "mentionGroups.cancel": "Отмена",
    "mentionGroups.edit": "Изменить",
    "mentionGroups.removeMember": "Удалить {name}",
    "mentionGroups.deleteConfirm": "Удалить группу @{handle}?",
    "mentionGroups.saveFailed": "Не удалось сохранить группу упоминаний",
    "mentionGroups.deleteFailed": "Не удалось удалить группу упоминаний",
    "mentionGroups.invalidName": "Используйте буквы, цифры, - или _",
    "mentionGroups.reservedName": "Это имя зарезервировано",
    "mentionGroups.duplicate": "Группа с таким именем уже есть здесь",
    "mentionGroups.noPermission":
        "У вас нет прав на изменение групп упоминаний здесь.",
    "mentionGroups.suggestion":
        "Группа, {count, plural, one {# участник} few {# участника} many {# участников} other {# участника}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Непроверенное состояние комнаты",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Некоторые сведения об этой комнате (роли, участники и права) были получены напрямую с сервера и не подтверждены синхронизацией, поэтому они могут быть неточными. Действия в любом случае проверяются сервером, что бы ни показывалось здесь.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "Рекомендуемая сервером версия комнаты недоступна.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Эта комната уже на последней версии (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "У вас нет прав обновлять эту комнату.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Сохранено в «Загрузки»",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Не удалось прочитать состояние шифрования этой учётной записи. Ничего здесь нельзя считать достоверным, пока оно не загрузится - пока не настраивайте и не сбрасывайте восстановление.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "Шифрование в этом сеансе ещё не готово. Перезагрузите, если это не проходит.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "Шифрование в этом сеансе ещё не готово. Перезапустите Zam, если это не проходит.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "Список разрешённых пуст, что запрещает федерацию всем серверам.",
    "serverAcl.denyListContainsWhichBansAll":
        "Список запрещённых содержит *, что блокирует все серверы.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Эта конфигурация блокирует ваш собственный сервер ({ownServerName}), что нарушит федерацию.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Перекрёстная подпись (E2EE)",
    "serverCapabilities.privateReadReceipts": "Приватные отметки о прочтении",
    "serverCapabilities.threadedRelations": "Связи обсуждений",
    "serverCapabilities.spaceSummaries": "Сводки пространств",
    "serverCapabilities.busyPresence": "Статус «занят»",
    "serverCapabilities.dehydratedDevices": "Обезвоженные устройства",
    "serverCapabilities.filterPublicRoomsByType":
        "Фильтр публичных комнат по типу",
    "serverCapabilities.authenticatedMedia": "Медиа с аутентификацией",
    "serverCapabilities.intentionalMentions": "Намеренные упоминания",
    "serverCapabilities.slidingSyncSimplified": "Sliding sync (упрощённый)",
    "serverCapabilities.sharedRoomsWithAUser": "Общие комнаты с пользователем",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Учётная запись",
    "settingsNav.securitySessions": "Безопасность и сеансы",
    "settingsNav.privacySafety": "Конфиденциальность и безопасность",
    "settingsNav.app": "Приложение",
    "settingsNav.appearance": "Внешний вид",
    "settingsNav.messagesMedia": "Сообщения и медиа",
    "settingsNav.voiceVideo": "Голос и видео",
    "settingsNav.emotes": "Эмодзи",
    "settingsNav.advanced": "Дополнительно",
    "settingsNav.general": "Общие",
    "settingsNav.plugins": "Плагины",
    "settingsNav.server": "Сервер",
    "settingsNav.about": "О программе",
    "settingsNav.debug": "Отладка",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Отображаемое имя",
    "settingsSearch.avatar": "Аватар",
    "settingsSearch.presence": "Статус присутствия",
    "settingsSearch.changePassword": "Сменить пароль",
    "settingsSearch.logOut": "Выйти",
    "settingsSearch.deactivateAccount": "Деактивировать учётную запись",
    "settingsSearch.sessions": "Сеансы",
    "settingsSearch.encryptNewDirectMessages": "Шифровать новые личные чаты",
    "settingsSearch.onlySendToVerifiedDevices":
        "Отправлять только на подтверждённые устройства",
    "settingsSearch.setUpRecovery": "Настроить восстановление",
    "settingsSearch.restoreMessageHistory": "Восстановить историю сообщений",
    "settingsSearch.verifyThisSession": "Подтвердить этот сеанс",
    "settingsSearch.rightAlignMyMessages":
        "Выравнивать мои сообщения по правому краю",
    "settingsSearch.showWhenIAmInA": "Показывать, когда я в звонке",
    "settingsSearch.showNameColours": "Показывать цвета имён",
    "settingsSearch.floatingComposer": "Плавающее поле ввода",
    "settingsSearch.highlightMentions": "Выделять упоминания",
    "settingsSearch.textSize": "Размер текста",
    "settingsSearch.font": "Шрифт",
    "settingsSearch.themePresets": "Пресеты тем",
    "settingsSearch.importExportTheme": "Импорт / экспорт темы",
    "settingsSearch.timeFormat": "Формат времени",
    "settingsSearch.dateFormat": "Формат даты",
    "settingsSearch.showMatrixIds": "Показывать Matrix ID",
    "settingsSearch.showJoinEvents": "Показывать входы",
    "settingsSearch.hideReadOnlyJoins":
        "Скрывать входы тех, кто не может писать",
    "settingsSearch.showLeaveEvents": "Показывать выходы",
    "settingsSearch.readReceiptAvatars": "Аватары отметок о прочтении",
    "settingsSearch.linkPreviews": "Предпросмотр ссылок",
    "settingsSearch.gifPickerMedia": "Медиа в выборе GIF",
    "settingsSearch.linkPreviewMedia": "Медиа предпросмотра ссылок",
    "settingsSearch.autoplayGifVideos": "Автовоспроизведение GIF-видео",
    "settingsSearch.pauseVideosOffScreen": "Приостанавливать видео вне экрана",
    "settingsSearch.sendVideosThatStreamFaster":
        "Отправлять видео, которые начинают воспроизводиться быстрее",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Отправлять фото, которые появляются быстрее",
    "settingsSearch.removeLocationAndMetadata":
        "Удалять местоположение и другие метаданные из загружаемых файлов",
    "settingsSearch.sendGifsAsGifv": "Отправлять GIF как GIF-видео",
    "settingsSearch.hideRecentEmoji":
        "Скрыть раздел недавно использованных эмодзи",
    "settingsSearch.recentEmojiCount": "Количество недавних эмодзи",
    "settingsSearch.quickReactions": "Быстрые реакции",
    "settingsSearch.midiSoundBank": "Банк звуков MIDI",
    "settingsSearch.holdToOpenMessageMenu":
        "Удерживать для открытия меню сообщения",
    "settingsSearch.checkSpelling": "Проверять орфографию",
    "settingsSearch.gifDefaultTab": "Вкладка GIF по умолчанию",
    "settingsSearch.minimiseToTrayOnClose": "Сворачивать в трей при закрытии",
    "settingsSearch.richPresence": "Расширенный статус",
    "settingsSearch.runAtStartup": "Запускать при старте системы",
    "settingsSearch.startMinimized": "Запускать свёрнутым в трей",
    "settingsSearch.proxy": "Прокси",
    "settingsSearch.reduceMotion": "Уменьшить анимацию",
    "settingsSearch.hideMutedUnread":
        "Скрывать точки непрочитанного у комнат без звука",
    "settingsSearch.splitHomeDms": "Отделить личные сообщения от главной",
    "settingsSearch.homeAllRooms": "Показывать все чаты на главной",
    "settingsSearch.keepRoomListOpen": "Не закрывать список комнат",
    "settingsSearch.roomListStyle": "Вид списка комнат",
    "settingsSearch.customEmotes": "Свои эмодзи",
    "settingsSearch.pushNotificationsPermission":
        "Разрешение на push-уведомления",
    "settingsSearch.notificationSound": "Звук уведомления",
    "settingsSearch.taskbarFlash": "Мигание на панели задач",
    "settingsSearch.popUpNotifications": "Всплывающие уведомления",
    "settingsSearch.quietOnMyOtherDevices": "Тишина на моих других устройствах",
    "settingsSearch.privateReadReceipts": "Приватные отметки о прочтении",
    "settingsSearch.hideMessageTextInNotifications":
        "Скрывать текст сообщений в уведомлениях",
    "settingsSearch.notificationRules": "Правила уведомлений",
    "settingsSearch.keywordHighlights": "Выделение ключевых слов",
    "settingsSearch.inputDevice": "Устройство ввода",
    "settingsSearch.outputDevice": "Устройство вывода",
    "settingsSearch.camera": "Камера",
    "settingsSearch.noiseSuppression": "Шумоподавление",
    "settingsSearch.echoCancellation": "Эхоподавление",
    "settingsSearch.autoGainControl": "Автоматическая регулировка усиления",
    "settingsSearch.normalizeVoices": "Выравнивать громкость голосов",
    "settingsSearch.normalizeSoundboard":
        "Выравнивать громкость звуковой панели",
    "settingsSearch.shareVocalCut":
        "Сохранять разборчивость голосов поверх общего звука",
    "settingsSearch.mirrorMyCamera": "Зеркалить мою камеру",
    "settingsSearch.videoCodec": "Видеокодек",
    "settingsSearch.noiseSuppressionGpu": "Ускорение на GPU",
    "settingsSearch.adaptiveStream": "Адаптивное качество видео",
    "settingsSearch.callVolume": "Громкость звонка",
    "settingsSearch.customJoinSounds": "Проигрывать звуки входа других",
    "settingsSearch.yourJoinSound": "Ваш звук входа",
    "settingsSearch.playCallSounds": "Проигрывать звуки звонков",
    "settingsSearch.ringForIncomingDmCalls":
        "Звонить при входящих звонках в личных чатах",
    "settingsSearch.blockedUsers": "Заблокированные пользователи",
    "settingsSearch.hiddenStickerSenders": "Скрытые отправители стикеров",
    "settingsSearch.serverCapabilities": "Возможности сервера",
    "settingsSearch.plugins": "Плагины",
    "settingsSearch.pluginRepositories": "Репозитории плагинов",
    "settingsSearch.syncPlugins": "Синхронизация плагинов",
    "settingsSearch.checkForUpdates": "Проверить обновления",
    "settingsSearch.clearCache": "Очистить кэш",
    "settingsSearch.showAllEvents": "Показывать все события",
    "settingsSearch.orderHints": "Подсказки порядка сообщений",
    "settingsSearch.disableGallerySend": "Не отправлять галереи",
    "settingsSearch.preUploadAttachments": "Загружать вложения до отправки",
    "settingsSearch.lowMemoryDecoding": "Экономное декодирование фото",
    "settingsSearch.stickyCallMembership": "Sticky-участие в звонках",
    "settingsSearch.pushDiagnostics": "Диагностика push-уведомлений",
    "settingsSearch.desktopPush": "Уведомления при закрытом Zam",
    "settingsSearch.pushRoute": "Маршрут push-уведомлений (кто их видит)",
    "settingsSearch.pushService": "Push-служба (UnifiedPush / Firebase)",
    "settingsSearch.language": "Язык",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Создать опрос",
    "slashCommands.shareYourLocation": "Поделиться местоположением",
    "slashCommands.joinARoomByAddress": "Присоединиться к комнате по адресу",
    "slashCommands.leaveTheCurrentRoom": "Покинуть текущую комнату",
    "slashCommands.inviteAUserToThisRoom":
        "Пригласить пользователя в эту комнату",
    "slashCommands.setTheRoomTopic": "Задать тему комнаты",
    "slashCommands.removeAUserFromThisRoom":
        "Исключить пользователя из этой комнаты",
    "slashCommands.userServerReason": "<@user:server> [причина]",
    "slashCommands.banAUserFromThisRoom":
        "Заблокировать пользователя в этой комнате",
    "slashCommands.setYourDisplayName": "Задать своё отображаемое имя",
    "slashCommands.displayName": "<отображаемое имя>",
    "slashCommands.setAUserSPowerLevel": "Задать уровень доступа пользователя",
    "slashCommands.userServerLevel": "<@user:server> [уровень]",
    "slashCommands.resetAUserSPowerLevel":
        "Сбросить уровень доступа пользователя до значения по умолчанию",
    "slashCommands.discardSession":
        "Использовать новый ключ комнаты для следующего сообщения, если люди не могут прочитать ваши",
    "slashCommands.usage": "Использование: /{name} {argHint}",
    "slashCommands.usage2": "Использование: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Подключено",
    "syncStatus.reconnecting": "Повторное подключение…",
    "syncStatus.connectionError": "Ошибка подключения",
    "syncStatus.offline": "Не в сети",
    "syncStatus.connecting": "Подключение…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Акцент",
    "themePalette.background": "Фон",
    "themePalette.secondaryBackground": "Вторичный фон",
    "themePalette.tertiaryBackground": "Третичный фон",
    "themePalette.hoverBackground": "Фон при наведении",
    "themePalette.selectedBackground": "Фон выбранного",
    "themePalette.primaryText": "Основной текст",
    "themePalette.secondaryText": "Вторичный текст",
    "themePalette.mutedText": "Приглушённый текст",
    "themePalette.danger": "Опасность",
    "themePalette.positive": "Успех",
    "themePalette.mentionHighlight": "Выделение упоминания",
    "themePalette.link": "Ссылка",
    "themePalette.warning": "Предупреждение",
    "themePalette.onlineStatus": "Статус «в сети»",
    "themePalette.idleStatus": "Статус «нет на месте»",
    "themePalette.doNotDisturbStatus": "Статус «не беспокоить»",
    "themePalette.offlineStatus": "Статус «не в сети»",
    "themePalette.divider": "Разделитель",
    "themePalette.spoilerBackground": "Фон спойлера",
    "themePalette.ownMessageBubble": "Пузырёк своего сообщения",
    "themePalette.primaryTextOnBackground": "Основной текст на фоне",
    "themePalette.secondaryTextOnBackground": "Вторичный текст на фоне",
    "themePalette.mutedTextOnTertiaryBackground":
        "Приглушённый текст на третичном фоне",
    "themePalette.whiteTextOnAccentButtons": "Белый текст на акцентных кнопках",
    "themePalette.whiteTextOnDangerButtons":
        "Белый текст на кнопках опасных действий",
    "themePalette.whiteTextOnOwnBubble": "Белый текст на своём пузырьке",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (копия)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(нет предпросмотра)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "У вас нет прав приглашать людей в эту комнату.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "У вашего домашнего сервера нет сервера идентификации, поэтому приглашения по электронной почте недоступны.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Вчера в {time}",
    "timeFormat.today": "Сегодня",
    "timeFormat.yesterday": "Вчера",
    "timeFormat.separatorDatePattern": "EEEE, d MMMM yyyy",
    "timeFormat.monthDayPattern": "d MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Проверка обновлений…",
    "updateStatus.youReOnTheLatestVersion":
        "У вас последняя версия{versionSuffix}",
    "updateStatus.checkForUpdates": "Проверить обновления",
    "updateStatus.updateAvailable": "Доступно обновление{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "Обновление{versionSuffix} не удалось установить в прошлый раз",
    "updateStatus.downloadInstall": "Скачать и установить",
    "updateStatus.downloadingV": "Загрузка v{version}",
    "updateStatus.downloadingUpdate": "Загрузка обновления",
    "updateStatus.updateReadyInstall":
        "Обновление готово{versionSuffix} - Установить",
    "updateStatus.install": "Установить",
    "updateStatus.updateReadyRestartToApply":
        "Обновление готово{versionSuffix} - перезапустите для применения",
    "updateStatus.restartToApply": "Перезапустить для применения",
    "updateStatus.reopenToApply":
        "Обновление установлено{versionSuffix}. Закройте Zam и откройте его снова, чтобы завершить",
    "updateStatus.updateReadyReloadToApply":
        "Обновление готово{versionSuffix} - перезагрузите для применения",
    "updateStatus.reloadToApply": "Перезагрузить для применения",
    "updateStatus.aNewVersionIsAvailable":
        "Доступна новая версия{versionSuffix}",
    "updateStatus.openReleasePage": "Открыть страницу выпуска",
    "updateStatus.flatpakManualUpdate":
        "Доступно обновление{versionSuffix}. Установите его через центр приложений или командой flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Доступно обновление{versionSuffix}. Ему нужны новые разрешения, которые Flatpak выдаёт только через центр приложений или flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Доступно обновление{versionSuffix}. Автообновления Flatpak были отклонены; установите его через центр приложений или командой flatpak update",
    "updateStatus.flatpakNoPortal":
        "Доступно обновление{versionSuffix}. Эта версия Flatpak не умеет обновлять приложения сама; установите его через центр приложений или командой flatpak update",
    "updateStatus.packageManagerUpdate":
        "Доступно обновление{versionSuffix}. Обновите через {manager}",
    "updateStatus.updateCheckFailed": "Не удалось проверить обновления",
    "updateStatus.checkForUpdatesToInstallThe":
        "Проверьте обновления, чтобы установить последнюю версию.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} МБ",
    "uploadLimits.kb": "{round} КБ",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "«{fileName}» превышает ограничение сервера на загрузку: {formatByteLimit}",

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Запрос на подтверждение отправлен",
    "verificationMessage.waitingForThemToAccept":
        "Ожидание принятия собеседником…",
    "verificationMessage.noLongerPending": "Больше не ожидает",
    "verificationMessage.wantsToVerify": "{senderName} хочет подтвердить вас",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Сравните эмодзи, чтобы убедиться, что это действительно он",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} отправил(а) запрос на подтверждение",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Проверка шифрования…",
    "verificationStatus.encryptionUnavailable": "Шифрование недоступно",
    "verificationStatus.statusUnavailable": "Состояние недоступно",
    "verificationStatus.verified": "Подтверждён",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Этот сеанс подтверждён, шифрование полностью настроено.",
    "verificationStatus.notSetUp": "Не настроено",
    "verificationStatus.recoveryNotSetUp": "Восстановление не настроено",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Настройте шифрование, чтобы защитить сообщения на всех устройствах.",
    "verificationStatus.setUp": "Настроить",
    "verificationStatus.encryptionSetupIncomplete":
        "Настройка шифрования не завершена",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Этот сеанс подтверждён, но настройка шифрования не завершена.",
    "verificationStatus.finishSetup": "Завершить настройку",
    "verificationStatus.unverified": "Не подтверждён",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Этот сеанс ещё не подтверждён.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Ссылка скопирована",

    // src/routes/+page.svelte
    "rootPage.failedToReconnectPleaseLogIn":
        "Не удалось переподключиться. Войдите снова.",
    "rootPage.storageWipedSessionRecovered":
        "Браузер сбросил хранилище Zam, вероятно, из-за заполненного диска. Вход восстановлен, но некоторые настройки могли вернуться к значениям по умолчанию.",
    "rootPage.storageWipedSessionRecovered.app":
        "Хранилище Zam было сброшено, вероятно, из-за нехватки места на диске. Вход восстановлен, но некоторые настройки могли вернуться к значениям по умолчанию.",
    "rootPage.sessionOpenInAnotherTab":
        "Этот сеанс открыт в другой вкладке. Эта вкладка продолжит работу, когда та закроется.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Этот сеанс открыт в другом окне Zam. Это окно продолжит работу, когда то закроется.",
    "rootPage.signedInButSyncingCouldNot":
        "Вход выполнен, но не удалось запустить синхронизацию. Попробуйте ещё раз.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Ваш сеанс истёк. Войдите снова.",

    // ownStatus
    "ownStatus.profileField": "поле профиля {key}",
    "ownStatus.theServerStillHas": "На сервере всё ещё есть: {leftovers}",
    "messageInput.directFile": "Напрямую",
    "messageInput.directFileHint":
        "Отправляется напрямую при нажатии «Отправить», без загрузки на сервер.",
    "messageInput.sendDirectly": "Отправить напрямую",
    "messageItem.replyPreviewFileOffer": "Предложение файла",
    "fileOffer.unavailable":
        "Эта версия Zam не может прочитать это предложение файла.",
    "fileOffer.details": "{size}, отправлено напрямую",
    "fileOffer.waiting": "Ожидание, пока кто-нибудь примет. Не закрывайте Zam.",
    "fileOffer.fromElsewhere": "Предложено из другого вашего сеанса.",
    "fileOffer.gone": "Больше недоступно из этого сеанса.",
    "fileOffer.expired": "Срок действия этого предложения истёк.",
    "fileOffer.accept": "Принять",
    "fileOffer.retry": "Повторить",
    "fileOffer.cancel": "Отмена",
    "fileOffer.withdraw": "Отозвать",
    "fileOffer.connecting": "Подключение к отправителю...",
    "fileOffer.preparingReceive": "Ожидание, пока отправитель подготовит файл",
    "fileOffer.preparingSend": "Подготовка файла",
    "fileOffer.acceptedElsewhere":
        "Принято на другом вашем устройстве ({device})",
    "fileOffer.untrusted":
        "Этому предложению нельзя доверять: оно пришло не с устройства, которое указано.",
    "fileOffer.progress": "{done} из {total}, {rate}/с",
    "fileOffer.verifying": "Проверка файла...",
    "fileOffer.savedDone": "Файл сохранён и проверен.",
    "fileOffer.sentDone": "Доставлено: {peer}.",
    "fileOffer.sendingTo": "Кому: {peer}",
    "fileOffer.cancelled": "Передача отменена.",
    "fileOffer.failedOffline":
        "Отправитель недоступен. У него должен быть открыт Zam.",
    "fileOffer.failedRefused": "Сеанс отправителя отклонил эту передачу.",
    "fileOffer.failedNoRelay":
        "Для одноранговых соединений требуется ретранслятор, но его нет (TURN), поэтому файл нельзя отправить, не показав IP-адрес.",
    "fileOffer.failedConnection": "Соединение потеряно.",
    "fileOffer.failedStalled": "Передача перестала продвигаться.",
    "fileOffer.failedCorrupt":
        "Файл был изменён по пути, поэтому его отбросили.",
    "fileOffer.failedWrite":
        "Не удалось записать файл. Возможно, диск заполнен?",
    "fileOffer.failedStorageFull": "Недостаточно места для этого файла.",
    "fileOffer.failedHash":
        "Готовый файл не совпал с ожидаемым, поэтому его отбросили.",
    "fileOffer.failedUnsupported":
        "Это устройство пока не может сохранять прямые передачи.",
    "ownStatus.statusClearedButPresenceRemains":
        "Статус очищен, но сервер всё ещё показывает сообщение присутствия «{presenceLeft}». Скорее всего, оно задано другим сеансом этой учётной записи (другим приложением или клиентом) - очистите его там или завершите тот сеанс.",
    "qrLogin.failed": "Не удалось войти по QR-коду. Попробуйте ещё раз.",
    "qrLogin.cancelled": "Вход по QR-коду отменён.",
    "qrLogin.cancelledOther": "Другое устройство отменило вход.",
    "qrLogin.insecure":
        "Соединению с другим устройством нельзя доверять, поэтому вход остановлен.",
    "qrLogin.wrongServer":
        "Другое устройство выполнило вход на {server}, а это не тот сервер, который вы выбрали здесь.",
    "qrLogin.codeMismatch":
        "Число не совпало, поэтому вход остановлен. Продолжайте, только если число на другом устройстве - то, которое вы ввели.",
    "qrLogin.untrustedApproval":
        "Новое устройство попросило вас подтвердить вход по адресу, не принадлежащему провайдеру входа вашей учётной записи, поэтому запрос отклонён.",
    "qrLogin.enterNumber":
        "Введите число, показанное на другом вашем устройстве. Это проверяет, что соединены только вы двое.",
    "qrLogin.numberLabel": "Число",
    "qrLogin.confirm": "Продолжить",
    "qrLogin.waitingApproval":
        "Подтвердите вход на другом устройстве, чтобы завершить.",
    "qrLogin.approvalCode":
        "Если другое устройство запросит код, введите этот:",
    "qrLogin.waitingSecrets":
        "Вход подтверждён. Вернитесь на другое устройство, чтобы оно передало ваши ключи шифрования.",
    "qrLogin.notVerified":
        "Вы вошли, но этот сеанс не смог получить ваши ключи шифрования. Подтвердите его в настройках, чтобы читать старые зашифрованные сообщения.",
    "qrLogin.linkConnecting": "Подключение к новому устройству...",
    "qrLogin.linkShowNumber": "Введите это число на новом устройстве",
    "qrLogin.linkDoneVerified":
        "На новом устройстве выполнен вход, и оно подтверждено.",
    "qrLogin.denied": "Вход был отклонён на другом устройстве.",
    "qrLogin.expired": "Срок действия QR-кода истёк. Попробуйте ещё раз.",
    "qrLogin.notALoginCode":
        "Это не код входа с нового устройства этой учётной записи. Откройте «Войти по QR-коду» на устройстве, на котором хотите войти.",
    "qrLogin.notSupportedHere":
        "Провайдер входа этой учётной записи не поддерживает вход по QR-коду.",
    "qrLogin.signInButton": "Войти по QR-коду",
    "qrLogin.signInTitle": "Войти по QR-коду",
    "qrLogin.signInSteps":
        "На устройстве, где вход в Zam уже выполнен, откройте «Настройки», затем «Учётная запись», затем «Сканировать QR-код для входа на новом устройстве» и отсканируйте этот код.",
    "qrLogin.codeAlt":
        "QR-код для сканирования с устройства, на котором выполнен вход",
    "qrLogin.preparing": "Подготовка кода...",
    "qrLogin.matchCode":
        "На странице подтверждения будет показан этот код. Подтверждайте, только если он совпадает.",
    "qrLogin.signingIn": "Вход...",
    "qrLogin.cancel": "Отмена",
    "qrLogin.linkButton": "Сканировать QR-код для входа на новом устройстве",
    "qrLogin.linkTitle": "Привязать новое устройство",
    "qrLogin.linkIntro":
        "На новом устройстве выберите «Войти по QR-коду», затем отсканируйте показанный им код. Вы подтверждаете вход на странице входа вашей учётной записи, после чего два устройства подтверждают друг друга.",
    "qrLogin.linkWarning":
        "Продолжайте, только если устройство сейчас у вас в руках.",
    "qrLogin.linkApprove":
        "Подтвердите вход на {host}. Убедитесь, что показанный там код совпадает с кодом на новом устройстве, и подтверждайте, только если устройство ваше.",
    "qrLogin.linkApproveButton": "Подтвердить на {host}",
    "qrLogin.linkWaiting": "Ожидание входа на новом устройстве...",
    "qrLogin.linkDone":
        "На новом устройстве выполнен вход. Завершите его подтверждение в окне, которое только что открылось на обоих устройствах.",
    "qrLogin.linkDoneUnverified":
        "На новом устройстве выполнен вход. Не удалось автоматически начать подтверждение; подтвердите его в «Настройки», затем «Сеансы».",
    "qrLogin.notADeviceCode":
        "Это недействительный код. Введите код, показанный на новом устройстве.",
    "qrLogin.loginSectionTitle": "Вход",
    "qrLogin.loginSectionIntro":
        "Войдите на другом устройстве с этого, не вводя имя пользователя и пароль.",
    "qrLogin.codeButton": "Ввести код с нового устройства",
    "qrLogin.codeTitle": "Войти по коду",
    "qrLogin.codeIntro":
        "На новом устройстве выберите «Войти по QR-коду». Под QR-кодом показан короткий код; введите его здесь.",
    "qrLogin.codeLabel": "Код, показанный на новом устройстве",
    "qrLogin.codeContinue": "Продолжить",
    "qrLogin.orEnterCode":
        "Нет камеры? На устройстве, где вход выполнен, откройте «Настройки», затем «Учётная запись», затем «Вход», выберите «Ввести код с нового устройства» и введите код ниже.",
    "qrLogin.notAShownCode":
        "Это не код с устройства, на котором выполнен вход. На таком устройстве откройте «Настройки», затем «Учётная запись», затем «Вход» и выберите «Показать QR-код для сканирования на новом устройстве».",
    "qrLogin.showButton":
        "Показать QR-код для сканирования на новом устройстве",
    "qrLogin.showTitle": "Показать код для нового устройства",
    "qrLogin.showIntro":
        "На новом устройстве выберите «Войти по QR-коду», затем «Отсканировать код с устройства, на котором выполнен вход», и отсканируйте этот код.",
    "qrLogin.showCodeAlt": "QR-код для сканирования с нового устройства",
    "qrLogin.showEnterNumber": "Введите число, показанное на новом устройстве",
    "qrLogin.showRetry": "Показать новый код",
    "qrLogin.scanInstead":
        "Отсканировать код с устройства, на котором выполнен вход",
    "qrLogin.scanTitle":
        "Отсканировать код с устройства, на котором выполнен вход",
    "qrLogin.scanIntro":
        "На устройстве, где вход выполнен, откройте «Настройки», затем «Учётная запись», затем «Вход», выберите «Показать QR-код для сканирования на новом устройстве» и отсканируйте его здесь.",
    "qrLogin.scanShowNumber":
        "Введите это число на устройстве, где вход выполнен, затем подтвердите там вход.",
    "qrLogin.showInstead": "Показать мой собственный код",
    "qrLogin.chooseIntro":
        "Одновременно вошло более одного нового сеанса. Выберите тот, который вы настраиваете.",
    "qrLogin.linkClose": "Закрыть",
    "qrLogin.tokenNoRoom":
        "Сначала вступите хотя бы в одну комнату. Для ретрансляции входа нужна комната.",
    "qrLogin.tokenNoRelay":
        "На вашем сервере нет сервера звонков для ретрансляции входа.",
    "qrLogin.tokenNotOffered":
        "Ваш сервер не выдает код входа для этой учетной записи.",
    "qrLogin.tokenPasswordWrong": "Пароль не подошел. Попробуйте еще раз.",
    "qrLogin.tokenScanShowNumber":
        "Введите это число на устройстве, где вы уже вошли. Затем оно запросит пароль.",
    "qrLogin.tokenSectionIntro":
        "Покажите здесь код для сканирования новым устройством. Затем введите число, которое показывает это устройство, и свой пароль.",
    "qrLogin.copyCode": "Копировать код",
    "qrLogin.copied": "Скопировано",
    "qrLogin.passwordIntro":
        "Введите пароль, чтобы новое устройство могло войти.",
    "qrLogin.passwordLabel": "Пароль",
    "qrLogin.pasteToggle": "Не получается сканировать? Вставьте код",
    "qrLogin.pasteLabel": "Код с другого устройства",
    "qrLogin.showTextHint":
        "Или скопируйте этот код и вставьте его на новом устройстве.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Сообщение удалено",
    "messageEmbed.inRoom": "в {room}",
    "messageEmbed.jumpToMessage": "Перейти к связанному сообщению:",
    "messageActionsMenu.copyText": "Копировать текст сообщения",
    "messageActionsMenu.textCopied": "Текст сообщения скопирован",
    "messageActionsMenu.couldnTCopyText":
        "Не удалось скопировать текст сообщения",
    "roomSettings.readReceipts": "Отметки о прочтении",
    "roomSettings.readReceiptsRoomHelp":
        "Выберите, могут ли другие участники видеть, какие сообщения вы прочитали в этой комнате.",
    "roomSettings.readReceiptsSpaceHelp":
        "Выберите, могут ли другие участники видеть, какие сообщения вы прочитали в этом пространстве и его комнатах. Собственный выбор комнаты имеет приоритет.",
    "roomSettings.readReceiptsDefaultShare":
        "Зависит от ваших настроек приватности, сейчас показывается другим",
    "roomSettings.readReceiptsDefaultHide":
        "Зависит от ваших настроек приватности, сейчас скрыто от других",
    "roomSettings.readReceiptsShare": "Показывать мои отметки о прочтении",
    "roomSettings.readReceiptsShareDesc":
        "Другие могут видеть, какие сообщения вы прочитали.",
    "roomSettings.readReceiptsHide": "Скрывать мои отметки о прочтении",
    "roomSettings.readReceiptsHideDesc":
        "Состояние непрочитанного по-прежнему синхронизируется, но другие не видят, что вы прочитали.",
    "richPresence.steam": "Расширенный статус Steam",
    "richPresence.steamHint":
        "Показывает игру Steam, в которую вы играете, вместе с её расширенным статусом, например картой или режимом. Это включает локальный порт отладки Steam, который слушает только этот компьютер. Чтобы изменения вступили в силу, Steam нужно перезапустить один раз.",
    "richPresence.steamConnected": "Подключено к Steam.",
    "richPresence.steamNeedsRestart":
        "Порт отладки Steam ещё не открыт. Перезапустите Steam, чтобы открыть его.",
    "richPresence.steamNotRunning":
        "Steam не запущен. Запустите его, и Zam подключится автоматически.",
    "richPresence.restartSteam": "Перезапустить Steam",
    "richPresence.restartSteamTitle": "Перезапустить Steam?",
    "richPresence.restartSteamBody":
        "Steam закроется и откроется снова. Игры, запущенные из Steam, могут быть закрыты вместе с ним.",
    "richPresence.restartSteamFailed":
        "Не удалось перезапустить Steam: {error}",
    "richPresence.steamEnableFailed":
        "Не удалось включить порт отладки Steam: {error}",
    "richPresence.steamDisableFailed":
        "Не удалось выключить порт отладки Steam: {error}",
    "richPresence.steamUacCancelled":
        "Windows запросила права администратора, но они не были предоставлены, поэтому ничего не изменено.",
    "richPresence.steamFailed": "Ошибка расширенного статуса Steam: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining":
        "Этот звонок соединяет вас напрямую с другими участниками",
    "meshConsent.titleNewcomer":
        "С одним из участников этого звонка можно связаться только напрямую",
    "meshConsent.noCallServer":
        "На вашем домашнем сервере нет сервера звонков, поэтому аудио, видео и демонстрация экрана идут напрямую с вашего устройства к каждому участнику звонка.",
    "meshConsent.someoneWithoutCallServer":
        "Один из участников звонка находится на домашнем сервере без сервера звонков. Чтобы слышать и видеть его, ваше устройство подключается к его устройству напрямую.",
    "meshConsent.ipVisible":
        "У вашего домашнего сервера нет ретранслятора (TURN), поэтому все, с кем вы соединяетесь напрямую, видят ваш IP-адрес, который может примерно выдать ваше местоположение.",
    "meshConsent.relayed":
        "Соединение идёт через ретранслятор вашего домашнего сервера: другие видят его адрес, а не ваш IP-адрес. Если через ретранслятор до кого-то не достучаться, вы соединяетесь с ним напрямую, и он видит ваш IP-адрес. Чтобы этого не было, включите «Требовать ретранслятор для одноранговых звонков» в настройках голоса и видео.",
    "meshConsent.relayRequired":
        "«Требовать ретранслятор для одноранговых звонков» включено, но у вашего домашнего сервера нет ретранслятора (TURN), поэтому соединиться не получится. Выключите это в настройках голоса и видео, чтобы соединиться напрямую.",
    "meshConsent.titleFileTransfer":
        "Эта передача файла соединяет вас напрямую с другим человеком",
    "meshConsent.fileTransferDirect":
        "У вашего сервера или у сервера собеседника нет сервера звонков, поэтому файл передаётся напрямую с одного устройства на другое.",
    "meshConsent.join": "Присоединиться",
    "meshConsent.connectDirectly": "Подключиться напрямую",
    "meshConsent.joinWithoutThem": "Присоединиться без них",
    "meshConsent.notNow": "Не сейчас",
    "meshConsent.titlePluginPublish": "Подключиться к звонку через {label}?",
    "meshConsent.titlePluginReceive": "Кто-то в этом звонке использует {label}",
    "meshConsent.pluginPublish":
        "Ваш звук, видео и демонстрация экрана идут через {label}: способ передачи звонков, который добавляет плагин. Слышать и видеть вас смогут только те, у кого в Zam есть этот же плагин.",
    "meshConsent.pluginReceive":
        "Кто-то в этом звонке передаёт звук и видео через {label}, который добавляет плагин. Чтобы слышать и видеть его, Zam тоже использует {label}.",
    "meshConsent.pluginIpVisible":
        "Те, с кем вы связываетесь через {label}, видят ваш IP-адрес, по которому можно примерно определить, где вы находитесь.",
    "meshConsent.pluginIpHidden":
        "{label} не показывает ваш IP-адрес собеседникам.",
    "meshConsent.pluginThirdParty":
        "Медиа звонка также проходят через {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Подключиться без него",
    "meshConsent.usePlugin": "Использовать {label}",
    "voiceCall.pluginTransportGone":
        "{label} остановлен, поэтому никто в звонке не слышит и не видит вас, пока вы не переподключитесь.",
    "voiceCall.pluginTransportFailed":
        "Не удалось запустить {label} для этого звонка.",
    "voiceCall.meshNeedsTurn":
        "«Требовать ретранслятор для одноранговых звонков» включено, но у вашего домашнего сервера нет ретранслятора (TURN). Выключите это в настройках голоса и видео, чтобы присоединиться.",
    "voiceAudioSettings.meshRelayOnly":
        "Требовать ретранслятор для одноранговых звонков",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Скрывает ваш IP от других. Без ретранслятора связи не будет.",
    "voiceCall.meshPeerUnreachable":
        "Кто-то в этом звонке доступен только напрямую, но ретранслятор обязателен, а у вашего домашнего сервера его нет (TURN), поэтому вы его не услышите.",
    "meshConsent.usePublicStun": "Использовать публичный STUN-сервер.",
    "meshConsent.usePublicStunHint":
        "На вашем домашнем сервере нет сервера, который помогает соединениям проходить через домашние роутеры, поэтому без него большинство прямых соединений не работает. STUN-сервер Cloudflare узнает ваш IP-адрес, но ничего о звонке.",
    "voiceAudioSettings.meshPublicStun": "Использовать публичный STUN-сервер",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare видит ваш IP, но не звонок. Только если на вашем сервере его нет.",
    "settingsSearch.meshPublicStun": "Использовать публичный STUN-сервер",
    "voiceCall.meshFailed":
        "Не удалось соединиться напрямую с {name}. Сеть собеседника может это блокировать, или домашний сервер собеседника не предлагает способа пройти через домашние роутеры.",
    "voiceCall.meshFailedNoServers":
        "Не удалось соединиться напрямую с {name}. Ваш домашний сервер не предлагает ни ретранслятора, ни STUN-сервера, поэтому соединения через домашние роутеры обычно не работают. Помочь может включение опции «Использовать публичный STUN-сервер» в настройках раздела «Голос и видео».",
    "settingsSearch.meshRelayOnly":
        "Требовать ретранслятор для одноранговых звонков",
    "messageActionsMenu.viewEditHistory": "Показать историю правок",
    "roomSettingsNav.audit": "Журнал аудита",
    "editHistory.title": "История правок",
    "editHistory.open": "Показать историю правок",
    "editHistory.current": "Текущая",
    "editHistory.original": "Исходное",
    "editHistory.loading": "Загрузка истории правок...",
    "editHistory.loadFailed": "Не удалось загрузить историю правок",
    "editHistory.empty": "История правок для этого сообщения недоступна.",
    "editHistory.undecryptable": "Не удалось расшифровать эту версию.",
    "editHistory.noText": "В этой версии нет текста.",
    "editHistory.originalNotLoaded": "Исходное сообщение не загружено.",
    "nicknameSection.title": "Никнейм",
    "nicknameSection.label": "Ваш никнейм",
    "nicknameSection.hint":
        "Отображается вместо вашего имени только в этой комнате. Оставьте поле пустым, чтобы использовать общее имя.",
    "nicknameSection.spaceHint":
        "Применяется к этому пространству и ко всем комнатам и подпространствам, в которых вы состоите. Оставьте поле пустым, чтобы использовать общее имя.",
    "nicknameSection.save": "Сохранить",
    "nicknameSection.reset": "Сбросить",
    "nicknameSection.saving": "Сохранение…",
    "nicknameSection.saved": "Сохранено",
    "nicknameSection.saveFailed": "Не удалось сохранить никнейм.",
    "nicknameSection.notJoined": "Вы не состоите в этой комнате.",
    "nicknameSection.partialFailure":
        "Не удалось обновить комнаты: {failed} из {total}.",
    "auditLog.intro":
        "Изменения участников, модерации и настроек этой комнаты, сначала новые.",
    "auditLog.introSpace":
        "Изменения участников, модерации и настроек этого пространства, сначала новые.",
    "auditLog.filtersLabel": "Фильтр журнала аудита",
    "auditLog.filter.all": "Все",
    "auditLog.filter.moderation": "Модерация",
    "auditLog.filter.members": "Участники",
    "auditLog.filter.settings": "Настройки",
    "auditLog.loading": "Загрузка истории...",
    "auditLog.loadingMore": "Загрузка...",
    "auditLog.loadMore": "Загрузить ещё",
    "auditLog.loadFailed": "Не удалось загрузить журнал аудита.",
    "auditLog.retry": "Повторить",
    "auditLog.empty": "Для этого фильтра нет записей.",
    "auditLog.reason": "Причина: {reason}",
    "auditLog.member.join": "{actor} присоединился к комнате",
    "auditLog.member.leave": "{actor} покинул комнату",
    "auditLog.member.kick": "{actor} исключил {target}",
    "auditLog.member.ban": "{actor} заблокировал {target}",
    "auditLog.member.unban": "{actor} разблокировал {target}",
    "auditLog.member.invite": "{actor} пригласил {target}",
    "auditLog.member.inviteRejected": "{actor} отклонил приглашение",
    "auditLog.member.inviteRetracted":
        "{actor} отозвал приглашение для {target}",
    "auditLog.member.knock": "{actor} запросил доступ",
    "auditLog.member.displayname":
        "{actor} изменил отображаемое имя на {value}",
    "auditLog.member.displaynameChanged":
        "{actor} изменил отображаемое имя с {detail} на {value}",
    "auditLog.member.displaynameRemoved": "{actor} удалил отображаемое имя",
    "auditLog.member.avatar": "{actor} изменил аватар",
    "auditLog.power.user":
        "{actor} изменил уровень прав {target} с {detail} на {value}",
    "auditLog.power.defaults":
        "{actor} изменил уровни прав по умолчанию или для отдельных действий",
    "auditLog.acl": "{actor} изменил список доступа сервера",
    "auditLog.redaction": "{actor} удалил сообщение",
    "auditLog.settings.name": "{actor} изменил название комнаты на {value}",
    "auditLog.settings.nameChanged":
        "{actor} изменил название комнаты с {detail} на {value}",
    "auditLog.settings.nameRemoved": "{actor} удалил название комнаты",
    "auditLog.settings.topic": "{actor} изменил тему",
    "auditLog.settings.avatar": "{actor} изменил аватар комнаты",
    "auditLog.settings.avatarRemoved": "{actor} удалил аватар комнаты",
    "auditLog.settings.joinRules": "{actor} изменил правило входа на {value}",
    "auditLog.settings.historyVisibility":
        "{actor} изменил видимость истории на {value}",
    "auditLog.settings.guestAccess":
        "{actor} изменил доступ для гостей: {value}",
    "auditLog.settings.encryption": "{actor} включил сквозное шифрование",
    "auditLog.settings.pinned": "{actor} изменил закреплённые сообщения",
    "auditLog.settings.canonicalAlias":
        "{actor} изменил основной адрес на {value}",
    "auditLog.settings.canonicalAliasRemoved": "{actor} удалил основной адрес",
    "auditLog.settings.tombstone": "{actor} обновил комнату до {value}",
    "auditLog.settings.spaceChildAdded":
        "{actor} добавил {target} в это пространство",
    "auditLog.settings.spaceChildRemoved":
        "{actor} удалил {target} из этого пространства",
    "auditLog.settings.spaceParentAdded":
        "{actor} добавил это пространство в {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} удалил это пространство из {target}",
    "inviteBlocking.blockAllInvites": "Блокировать все приглашения",
    "inviteBlocking.blockAllInvitesHintServer": "Ваш сервер их отклоняет",
    "inviteBlocking.blockAllInvitesHintClient":
        "Приложение их скрывает. На сервер они всё равно приходят.",
    "inviteBlocking.hiddenNote": "Приглашения заблокированы. Скрыто: {count}.",
    "inviteBlocking.showingAnyway":
        "Приглашения заблокированы. Всё равно показываем их.",
    "inviteBlocking.showAnyway": "Показать всё равно",
    "inviteBlocking.hide": "Скрыть",
    "inviteBlocking.couldNotSave":
        "Не удалось изменить настройку приглашений. Попробуйте ещё раз.",
    "inviteBlocking.userNotAccepting": "{user} не принимает приглашения",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Виджеты",
    "roomHeaderMenu.widgets": "Виджеты",
    "slashCommands.addAWidgetToThisRoom": "Добавить виджет в эту комнату",
    "widgets.panelTitle": "Виджеты",
    "widgets.add": "Добавить виджет",
    "widgets.empty": "В этой комнате нет виджетов.",
    "widgets.liveGames": "Игры в процессе",
    "widgets.liveGamesCount":
        "{count, plural, one {# игра в процессе} few {# игры в процессе} many {# игр в процессе} other {# игры в процессе}}",
    "widgets.watchGame": "Смотреть",
    "widgets.openGame": "Открыть",
    "widgets.gameActive": "Активна {time}",
    "widgets.gameStarted": "Начата {time}",
    "widgets.back": "Назад к виджетам",
    "widgets.resizePanel": "Изменить ширину панели виджетов",
    "widgets.close": "Закрыть виджеты",
    "widgets.openInBrowser": "Открыть в браузере",
    "widgets.remove": "Удалить",
    "widgets.confirmRemove": "Удалить {name} из этой комнаты?",
    "widgets.confirmRemoveButton": "Да, удалить",
    "widgets.removeFailed": "Не удалось удалить виджет",
    "widgets.fullscreen": "Во весь экран",
    "widgets.exitFullscreen": "Выйти из полноэкранного режима",
    "widgets.popOut": "Открыть в отдельном окне",
    "widgets.pictureInPicture": "Картинка в картинке",
    "widgets.inOtherWindow": "Этот виджет открыт в другом окне.",
    "widgets.bringBack": "Вернуть",
    "widgets.focusWindow": "Показать окно",
    "widgets.returnToPanel": "Вернуться на панель",
    "widgets.windowBlocked":
        "Не удалось открыть окно для этого виджета. Разрешите всплывающие окна и попробуйте снова.",
    "widgets.unsafeUrl":
        "Адрес этого виджета не разрешён, поэтому он не был загружен.",
    "widgets.unavailable": "Войдите снова, чтобы открыть этот виджет.",
    "widgets.modal.fallbackTitle": "Виджет",
    "widgets.capabilities.title": "{widget} запрашивает разрешения",
    "widgets.capabilities.remember": "Запомнить мой выбор",
    "widgets.capabilities.approve": "Разрешить",
    "widgets.capabilities.deny": "Отклонить",
    "widgets.perm.sendMessages.title": "Отправлять сообщения от вашего имени",
    "widgets.perm.sendMessages.description":
        "Публиковать в этой комнате от вашего имени.",
    "widgets.perm.changeRoom.title": "Менять данные комнаты",
    "widgets.perm.changeRoom.description":
        "Записывать состояние комнаты, например настройки или сохранённые данные виджета. Это видят все в комнате.",
    "widgets.perm.otherRooms.title": "Видеть ваши другие комнаты",
    "widgets.perm.otherRooms.description":
        "Читать сообщения из комнат, кроме этой.",
    "widgets.perm.deviceMessages.title":
        "Отправлять личные сообщения устройствам",
    "widgets.perm.deviceMessages.description":
        "Напрямую обмениваться сообщениями с устройствами людей, вне комнаты.",
    "widgets.perm.readRoom.title": "Видеть эту комнату",
    "widgets.perm.readRoom.description":
        "Читать сообщения, сведения о комнате и живые обновления в ней.",
    "widgets.perm.liveSessions.title": "Запускать живые сеансы",
    "widgets.perm.liveSessions.description":
        "Поддерживать живой сеанс с другими, например звонок или общую доску.",
    "widgets.perm.liveConnection.title": "Участие в звонках и live-сессиях",
    "widgets.perm.liveConnection.description":
        "Получение доступа к серверу звонков вашего домашнего сервера от вашего имени, чтобы присоединяться к звонкам или обмениваться данными в реальном времени в комнатах, где вы находитесь.",
    "widgets.perm.stayOpen.title": "Оставаться на экране",
    "widgets.perm.stayOpen.description":
        "Продолжать работу, пока вы пользуетесь другими комнатами, или переводить вас в другую комнату.",
    "widgets.perm.files.title": "Загружать и скачивать файлы",
    "widgets.perm.files.description":
        "Использовать файловое хранилище вашего домашнего сервера.",
    "widgets.perm.people.title": "Искать людей",
    "widgets.perm.people.description":
        "Искать пользователей в каталоге вашего домашнего сервера.",
    "widgets.perm.other.title": "Прочие разрешения",
    "widgets.perm.other.description":
        "Разрешения, которые не подходят ни к одной другой группе.",
    "widgets.perm.details": "Подробнее",
    "widgets.perm.sensitive": "Чувствительное",
    "widgets.capabilities.wantsTo": "{host} хочет:",
    "widgets.capabilities.approveSelected": "Разрешить выбранное",
    "widgets.consent.title": "Открыть {widget}?",
    "widgets.consent.addedBy": "Добавил(а): {user}",
    "widgets.consent.shares":
        "При открытии ваш ID пользователя, отображаемое имя, аватар и ID этой комнаты передаются в {host}. Виджет не может читать или менять что-либо ещё, пока вы не разрешите.",
    "widgets.consent.open": "Открыть виджет",
    "widgets.consent.once": "Только сейчас",
    "widgets.consent.media": "Разрешить камеру, микрофон и демонстрацию экрана",
    "widgets.origin.title": "Загрузить {widget}?",
    "widgets.origin.from": "Этот виджет загружается с:",
    "widgets.origin.warning":
        "Загрузка напрямую подключит ваш браузер к {host}. Этот сайт может видеть ваш IP-адрес и браузер, может показать что угодно, а Zam его не проверяет.",
    "widgets.origin.warning.app":
        "Загрузка напрямую подключит ваше устройство к {host}. Этот сайт может видеть ваш IP-адрес и тип устройства, может показать что угодно, а Zam его не проверяет.",
    "widgets.origin.sendsUserId":
        "Этот адрес также содержит ваш Matrix ID, который будет отправлен на {host}.",
    "widgets.origin.load": "Загрузить виджет",
    "widgets.origin.cancel": "Отмена",
    "widgets.origin.declined": "Этот виджет не загружен.",
    "widgets.origin.review": "Проверить снова",
    "widgets.permissions.button": "Разрешения",
    "widgets.permissions.title": "Разрешения: {widget}",
    "widgets.permissions.allowed": "Разрешено",
    "widgets.permissions.denied": "Отклонено",
    "widgets.permissions.none": "Вас ещё ни о чём не спрашивали.",
    "widgets.permissions.identity": "Подтвердить ваш Matrix ID",
    "widgets.permissions.reset": "Сбросить разрешения",
    "widgets.permissions.resetDone":
        "Разрешения сброшены. Виджет спросит снова.",
    "widgets.permissions.resetHint":
        "Перезагружает виджет и спросит снова, когда ему что-то понадобится.",
    "widgets.permissions.media": "Камера, микрофон и демонстрация экрана",
    "widgets.permissions.mediaHint":
        "Виджет перезагрузится после изменения этой настройки.",
    "widgets.openId.title": "{widget} хочет подтвердить вашу личность",
    "widgets.openId.description":
        "{host} хочет подтвердить ваш ID пользователя Matrix. Он получит короткоживущий токен, который может проверить на вашем домашнем сервере.",
    "widgets.addDialog.title": "Добавить виджет",
    "widgets.addDialog.name": "Имя",
    "widgets.addDialog.url": "URL виджета",
    "widgets.addDialog.urlInvalid": "Введите адрес http:// или https://.",
    "widgets.addDialog.add": "Добавить",
    "widgets.addDialog.added": "Виджет добавлен",
    "widgets.addDialog.failed": "Не удалось добавить виджет",
    "widgets.bundle.loadFailed": "Не удалось загрузить этот виджет.",
    "widgets.jitsi.loginFailed":
        "Не удалось войти на сервер Jitsi. Для входа ему нужна ваша личность Matrix.",
    "widgets.bundle.storedInRoom": "Файл виджета, сохранённый в этой комнате.",
    "widgets.bundle.added": "Виджет добавлен в эту комнату",
    "widgets.bundle.addFailed": "Не удалось добавить этот файл как виджет.",
    "widgets.bundle.addAsWidget": "Добавить как виджет",
    "widgets.bundle.upload": "Загрузить HTML-файл",
    "widgets.bundle.helper":
        "Один HTML-файл, зашифрованный и сохранённый в этой комнате, запускается изолированно от Zam.",
    "widgets.bundle.updateTo": "Обновить до {version}",
    "widgets.bundle.updating": "Обновление…",
    "widgets.bundle.updated": "Виджет обновлён",
    "widgets.bundle.updateFailed": "Не удалось обновить этот виджет.",
    "widgets.bundle.upToDate": "Этот виджет уже обновлён.",
    "widgets.bundle.notHtml": "Выберите HTML-файл (.html или .htm).",
    "widgets.slash.noPermission":
        "У вас нет прав на добавление виджетов в эту комнату.",
    "widgets.slash.invalidUrl": "Введите адрес виджета http:// или https://.",
    "widgets.cap.alwaysOnScreen":
        "Оставаться открытым, пока вы пользуетесь другими комнатами",
    "widgets.cap.screenshot": "Делать снимки экрана виджета",
    "widgets.cap.navigate": "Переходить к другим комнатам в Zam",
    "widgets.cap.requiresClient": "Требовать клиент Matrix",
    "widgets.cap.userDirectory": "Искать в каталоге пользователей",
    "widgets.cap.uploadFile": "Загружать файлы",
    "widgets.cap.downloadFile": "Скачивать файлы",
    "widgets.cap.timelineAll": "Читать сообщения всех комнат",
    "widgets.cap.timelineRoom": "Читать сообщения комнаты {roomName}",
    "widgets.cap.sendState":
        "Отправлять состояние комнаты типа {eventType} с ключом {stateKey}",
    "widgets.cap.sendStateAny":
        "Отправлять любое состояние комнаты типа {eventType}",
    "widgets.cap.receiveState":
        "Получать состояние комнаты типа {eventType} с ключом {stateKey}",
    "widgets.cap.receiveStateAny":
        "Получать любое состояние комнаты типа {eventType}",
    "widgets.cap.sendStateEmpty":
        "Отправлять состояние комнаты {eventType} с пустым ключом состояния",
    "widgets.cap.receiveStateEmpty":
        "Получать состояние комнаты {eventType} с пустым ключом состояния",
    "widgets.cap.sendEvent": "Отправлять события типа {eventType}",
    "widgets.cap.sendMessage": "Отправлять сообщения типа {msgtype}",
    "widgets.cap.receiveEvent": "Получать события типа {eventType}",
    "widgets.cap.receiveMessage": "Получать сообщения типа {msgtype}",
    "widgets.cap.sendEmptyMessage": "Отправлять сообщения с пустым msgtype",
    "widgets.cap.receiveEmptyMessage": "Получать сообщения с пустым msgtype",
    "widgets.cap.sendToDevice":
        "Отправлять сообщения устройствам типа {eventType}",
    "widgets.cap.receiveToDevice":
        "Получать сообщения устройств типа {eventType}",
    "widgets.cap.unknown": "Неизвестное разрешение: {capability}",
    "widgets.cap.sendDelayed":
        "Отправлять события, которые доставляются позже или при вашем уходе",
    "widgets.cap.updateDelayed":
        "Отменять, откладывать или отправлять свои запланированные события",
    "widgets.cap.sendSticky":
        "Отправлять события, которые остаются актуальными какое-то время",
    "widgets.cap.receiveSticky":
        "Получать события, которые остаются актуальными какое-то время",
    "widgets.cap.rtcTransports":
        "Узнавать сервер звонков вашего домашнего сервера",
    "widgets.cap.rtcLivekitGetToken":
        "Получать токены доступа к серверу звонков от вашего имени",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Позволять вашему домашнему серверу завершать участие в звонке при обрыве связи",
    "widgets.cap.sticker": "Отправлять стикеры в этой комнате",
    "widgets.cap.receiveAccountData":
        "Читать данные учётной записи комнаты типа {eventType}",
    "widgets.unsupportedCapabilities":
        "{widget} нужны функции, которые Zam пока не поддерживает, поэтому он может не работать: {features}",
    "scheduledMessages.cannotEncrypt":
        "Не удалось зашифровать это сообщение для планирования.",
    "scheduledMessages.tooFarAheadDays":
        "Это дальше, чем разрешает этот сервер. Предел: {days} дн.",
    "scheduledMessages.tooFarAhead": "Это дальше, чем разрешает этот сервер.",
    "composerActionsMenu.scheduleMessage": "Запланировать сообщение",
    "schedulePicker.title": "Запланировать сообщение",
    "schedulePicker.inOneHour": "Через час",
    "schedulePicker.thisEvening": "Сегодня вечером",
    "schedulePicker.tomorrowMorning": "Завтра утром",
    "schedulePicker.mondayMorning": "В понедельник утром",
    "schedulePicker.customTime": "Выберите дату и время",
    "schedulePicker.setTime": "Задать время",
    "messageInput.scheduledFor": "Запланировано на {when}",
    "messageInput.cancelSchedule": "Отменить планирование",
    "messageInput.scheduleSend": "Запланировать сообщение",
    "messageInput.cannotScheduleAttachments":
        "Запланированные сообщения не могут содержать вложения. Отправьте их сейчас или уберите, чтобы запланировать только текст.",
    "messageInput.roomNotLoadedYet":
        "Эта комната ещё не загрузилась. Пока можно отправлять только обычный текст.",
    "messageInput.messageScheduled": "Сообщение запланировано на {when}",
    "messageInput.failedToSchedule": "Не удалось запланировать сообщение",
    "scheduledMessages.count":
        "{count, plural, one {# запланированное сообщение} few {# запланированных сообщения} many {# запланированных сообщений} other {# запланированного сообщения}}",
    "scheduledMessages.encryptedPreview": "Зашифрованное сообщение",
    "scheduledMessages.sendNow": "Отправить сейчас",
    "scheduledMessages.cancel": "Отменить",
    "scheduledMessages.confirmCancel": "Подтвердить отмену",
    "scheduledMessages.actionFailed":
        "Не удалось изменить запланированное сообщение",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Плагины",
    "pluginsSettings.tabThemes": "Темы",
    "pluginsSettings.tabWidgets": "Виджеты",
    "pluginsSettings.noThemesInThisRepoYet": "В этом репозитории пока нет тем.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "В этом репозитории пока нет виджетов.",
    "pluginsSettings.noRoomsToAddWidget":
        "Вы не можете добавлять виджеты ни в одну из комнат, в которых состоите.",
    "pluginsSettings.addWidgetToRoom": "Комната для {name}",
    "pluginsSettings.chooseRoom": "Выберите комнату",
    "pluginsSettings.addToRoom": "Добавить в комнату",
    "pluginsSettings.widgetAdded": "{name} добавлен в комнату.",
    "pluginsSettings.widgetAddFailed": "Не удалось добавить виджет.",
    "widgets.repos.title": "Из репозиториев",
    "widgets.repos.loading": "Загрузка виджетов...",
    "widgets.repos.empty": "В ваших репозиториях плагинов нет виджетов.",
    "widgets.repos.addFailed": "Не удалось добавить виджет.",
    "widgetRepo.indexFetchFailed":
        "Не удалось прочитать индекс репозитория (HTTP {status}).",
    "widgetRepo.notFound": "Этого виджета больше нет в репозитории.",
    "widgetRepo.fetchFailed": "Не удалось скачать виджет (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "Загруженный файл не соответствует индексу репозитория.",
    "widgetRepo.checksumMismatch":
        "Загруженный файл не соответствует опубликованной контрольной сумме.",
    "widgetLaunch.open": "Открыть виджет",
    "widgetLaunch.notInRoom":
        "В этой комнате нет виджета, который открывает это сообщение.",
    "widgetLaunch.notInRepos":
        "В этой комнате нет виджета, который открывает это сообщение, и его нет в ваших репозиториях плагинов.",
    "widgetLaunch.addTitle": "Добавить {name}?",
    "widgetLaunch.addBody":
        "Это сообщение открывает виджет {name}, которого нет в этой комнате. Добавить его из {repo}? Его увидят все в комнате.",
    "widgetLaunch.add": "Добавить и открыть",
    "widgetLaunch.adding": "Добавление...",
    "widgetLaunch.addFailed": "Не удалось добавить виджет.",
    "stickerAttachment.dropHintDesktop":
        "Отпустите на сообщении, чтобы наклеить · Колёсико: поворот · Shift+Колёсико: размер · Esc: отмена",
    "stickerAttachment.dropHintTouch": "Отпустите на сообщении, чтобы наклеить",
    "stickerAttachment.pickerDragTip":
        "Нажмите для отправки или перетащите на сообщение",
    "stickerAttachment.pickerDragTipTouch":
        "Нажмите для отправки или удерживайте и перетащите на сообщение",
    "stickerAttachment.stuckBy": "Наклеено: {name}",
    "stickerAttachment.remove": "Удалить стикер",
    "stickerAttachment.hideOnMessage": "Скрыть стикеры",
    "stickerAttachment.hideSender": "Скрыть все стикеры от {name}",
    "stickerAttachment.senderHidden": "Стикеры от {name} скрыты",
    "stickerAttachment.undo": "Отменить",
    "stickerAttachment.showCount":
        "{count, plural, one {Показать # стикер} few {Показать # стикера} many {Показать # стикеров} other {Показать # стикера}}",
    "stickerAttachment.couldNotStick": "Не удалось прикрепить стикер",
    "stickerAttachment.couldNotRemove": "Не удалось удалить стикер",
    "stickerAttachment.stickerAlt": "Стикер: {name}",
    "stickerAttachment.attachedStickers": "Наклеенные стикеры",
    "stickerAttachment.move": "Переместить",
    "stickerAttachment.moveHintDesktop":
        "Нажмите на сообщение для размещения · Колёсико для поворота · Shift+колёсико для размера · Esc для отмены",
    "stickerAttachment.moveHintTouch":
        "Нажмите или перетащите на сообщение для размещения",
    "stickerAttachment.couldNotMove": "Не удалось переместить стикер",
    "common.sounds": "Звуки",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Звуков пока нет. Добавьте их в настройках, чтобы отправлять здесь.",
    "soundPicker.preview": "Прослушать: {name}",
    "soundPicker.send": "Отправить: {name}",
    "soundPicker.sendFailed": "Не удалось отправить этот звук.",
    "soundMessage.label": "Звук",
    "soundMessage.play": "Воспроизвести: {name}",
    "soundMessage.stop": "Остановить: {name}",
    "soundMessage.addToMine": "Добавить {name} в мои звуки",
    "soundMessage.alreadyMine": "Уже в ваших звуках",
    "soundMessage.added": "{name} добавлен в ваши звуки.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Загружать историю комнат в фоне",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "Поиск завершится раньше. На Android только при зарядке.",
    "messageSearchPanel.searchingOtherDevice": "Поиск на другом устройстве...",
    "messageSearchPanel.searchedOtherDevice": "Найдено на другом устройстве",
    "messageSearchPanel.includesOtherDevice":
        "Включает результаты с другого устройства",
    "messageSearchPanel.noOtherDevice":
        "Локальная индексация выключена, и ни одно другое подтверждённое устройство не ответило, поэтому поиск по зашифрованным сообщениям не выполнен.",
    "quickActions.createSubspace": "Создать подпространство",
    "quickActions.createSubspaceInNamedSpace":
        "Создать подпространство в {name}",
    "quickActions.createRoomInNamedSpace": "Создать комнату в {name}",
    "quickActions.subspaceHint":
        "Группирует комнаты в сворачиваемую категорию внутри этого пространства.",
    "quickActions.subspaceName": "Имя подпространства",
    "quickActions.mySubspace": "Мое подпространство",
    "spaceSidebar.createSubspace": "Создать подпространство",
    "roomList.createRoomInSubspace": "Создать комнату в подпространстве",
    "notificationSettings.iosPushCustomHostWarning":
        "Стандартный релей Zam пересылает уведомления только на bark.crafty.moe, api.day.app и ntfy.sh. Для собственных хостов нужен свой релей с включённым allow_arbitrary_hosts, иначе доставка будет тихо завершаться с ошибкой.",
    "notificationSettings.iosPushPwaRefresh": "Обновить статус",
    "notificationSettings.iosPushPwaChecking": "Проверка...",
    "notificationSettings.iosPushPwaStep1":
        "Откройте ссылку настройки в Safari, нажмите «Поделиться» и выберите «На экран „Домой“».",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push подключён ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Ожидание входа в Zam Push с экрана «Домой».",
    "notificationSettings.iosPushPwaStep3Pending":
        "После входа подтвердите Zam Push, чтобы он мог расшифровывать предпросмотр сообщений.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Устройство Zam Push подтверждено для зашифрованных сообщений.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Подтвердите это устройство Zam Push для расшифровки предпросмотра сообщений.",
    "notificationSettings.iosPushPwaVerifyButton": "Подтвердить устройство",
    // Image editor and pack image creator
    "imageEditor.title": "Редактировать фото",
    "imageEditor.cropArea": "Область обрезки",
    "imageEditor.rotateLeft": "Повернуть влево",
    "imageEditor.rotateRight": "Повернуть вправо",
    "imageEditor.flip": "Отразить",
    "imageEditor.free": "Свободно",
    "imageEditor.original": "Исходное",
    "imageEditor.square": "Квадрат",
    "imageEditor.reset": "Сбросить",
    "imageEditor.openFailed": "Не удалось открыть это изображение.",
    "imageEditor.saveFailed":
        "Не удалось сохранить отредактированное изображение.",
    "imageEditor.edit": "Обрезать и повернуть",
    "packImageCreator.createEmoji": "Создать эмодзи",
    "packImageCreator.createSticker": "Создать стикер",
    "packImageCreator.changeImage": "Сменить изображение",
    "packImageCreator.addTo": "Добавить в",
    "packImageCreator.myEmojis": "Мои эмодзи",
    "packImageCreator.myStickers": "Мои стикеры",
    "packImageCreator.name": "Имя",
    "packImageCreator.animatedHint":
        "Анимированные изображения добавляются без обрезки.",
    "packImageCreator.created": ":{name}: добавлено.",
    "packImageCreator.create": "Создать",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: ru };

export default catalogue;
