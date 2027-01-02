// Ukrainian (uk). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { uk } from "date-fns/locale/uk";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews":
        "Показувати попередній перегляд медіа",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Показувати зображення, відео та попередній перегляд посилань у повідомленнях.",
    "messagesMediaSettings.mediaPreviewsAlways": "Завжди",
    "messagesMediaSettings.mediaPreviewsPrivate": "Лише в приватних кімнатах",
    "messagesMediaSettings.mediaPreviewsNever": "Ніколи",
    "messagesMediaSettings.inviteAvatars": "Показувати аватари в запрошеннях",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Показувати аватар кімнати, до якої вас запрошено.",
    "settingsSearch.mediaPreviews": "Показувати попередній перегляд медіа",
    "settingsSearch.inviteAvatars": "Показувати аватари в запрошеннях",
    "roomSettings.mediaPreviews": "Попередній перегляд медіа",
    "roomSettings.mediaPreviewsDefault": "Типово ({label})",
    "mediaPreview.saveFailed":
        "Не вдалося зберегти налаштування попереднього перегляду медіа",
    "mediaPreview.hidden": "Медіа приховано",
    "mediaPreview.show": "Показати медіа",
    "mediaPreview.hiddenInvite": "Аватар запрошення приховано",

    // Shared
    "common.turnOffCamera": "Вимкнути камеру",
    "common.turnOnCamera": "Увімкнути камеру",
    "common.stopSharing": "Припинити показ",
    "common.changeShareSource": "Змінити, що ви показуєте",
    "common.screenShareOptions": "Параметри демонстрації екрана",
    "common.shareYourScreen": "Показати екран",
    "fileShare.shareAFile": "Поділитися файлом",
    "fileShare.controls": "Керування спільним файлом",
    "fileShare.play": "Відтворити",
    "fileShare.pause": "Пауза",
    "fileShare.seek": "Перемотування",
    "fileShare.localVolume": "Ваша гучність (у дзвінок не передається)",
    "fileShare.cannotPlay":
        "Не вдалося відтворити файл, тому його не було надано.",
    "common.joining": "Приєднання…",
    "common.join": "Приєднатися",
    "common.back": "Назад",
    "common.deleteNamed": "Видалити «{name}»?",
    "common.closeDialog": "Закрити діалог",
    "common.settings": "Налаштування",
    "common.searchResults": "Результати пошуку",
    "common.default": "Типово",
    "common.mute": "Заглушити",
    "common.saving": "Збереження…",
    "common.unblock": "Розблокувати",
    "common.block": "Заблокувати",
    "common.ignore": "Ігнорувати",
    "common.stopIgnoring": "Не ігнорувати",
    "common.closeMenu": "Закрити меню",
    "common.openRoomList": "Відкрити список кімнат",
    "common.uploading": "Вивантаження…",
    "common.uploadImage": "Вивантажити зображення",
    "common.emoji": "Емодзі",
    "common.decline": "Відхилити",
    "common.invitePeople": "Запросити людей",
    "common.close": "Закрити",
    "common.cancel": "Скасувати",
    "common.loading": "Завантаження…",
    "common.loadMore": "Завантажити ще",
    "common.notifications": "Сповіщення",
    "common.save": "Зберегти",
    "common.rename": "Перейменувати",
    "common.nameTaken": "Цю назву вже використано в цьому наборі.",
    "common.renameFailed": "Не вдалося перейменувати.",
    "common.topic": "Тема",
    "common.videoRoom": "Відеокімната",
    "common.reasonOptional": "Причина (необов’язково)",
    "common.actions": "Дії",
    "common.copy": "Копіювати",
    "common.remove": "Вилучити",
    "common.add": "Додати",
    "common.starting": "Запуск…",
    "common.verify": "Верифікувати",
    "common.removeFromFavourites": "Вилучити з вибраного",
    "common.addToFavourites": "Додати до вибраного",
    "common.stickers": "Стікери",
    "common.retry": "Повторити",
    "common.delete": "Видалити",
    "common.checking": "Перевірка…",
    "common.gifs": "GIF-анімації",
    "common.dragOrUseArrowKeysTo":
        "Перетягніть або скористайтеся стрілками, щоб змінити розмір",
    "common.resizePicker": "Змінити розмір вибору",
    "common.noResults": "Нічого не знайдено",
    "common.memberCount":
        "{count, plural, one {# учасник} few {# учасники} many {# учасників} other {# учасника}}",
    "common.replyCount":
        "{count, plural, one {# відповідь} few {# відповіді} many {# відповідей} other {# відповіді}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Автоматичні оновлення",
    "aboutSettings.updateOnMetered": "Оновлювати на лімітних з'єднаннях",
    "aboutSettings.updateOnMeteredHint":
        "Автозавантаження і через мобільний інтернет",
    "aboutSettings.version": "Версія",
    "aboutSettings.currentVersionV": "Поточна версія v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Перевірити наявність оновлень",
    "aboutSettings.autoUpdateHint":
        "Автоматично завантажувати й установлювати оновлення.",
    "aboutSettings.autoUpdateOneTapHint":
        "Автоматично завантажувати оновлення. Для встановлення все ще потрібен один дотик.",
    "aboutSettings.updateAvailable": "Доступне оновлення",
    "aboutSettings.reloading": "Перезавантаження…",
    "aboutSettings.update": "Оновити",
    "aboutSettings.reloadToUpdate": "Перезавантажити для оновлення",
    "aboutSettings.youReOnTheLatestVersion": "У вас остання версія.",
    "aboutSettings.credits": "Подяки",
    "aboutSettings.creditsMidiInstruments": "MIDI-інструменти",
    "aboutSettings.creditsSoundFont":
        "від {author}, на основі Phoenix від {original}. Ліцензія CC BY; перенесено на General MIDI та стиснуто для Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Інструменти, яких бракує в MT-32: {microgm} від {microgmAuthor} (WTFPL) та {generalUser} від {generalUserAuthor}.",
    "aboutSettings.installApp": "Встановити застосунок",
    "aboutSettings.installAppDesc": "Додати Zam на головний екран або в док",
    "aboutSettings.installIosHint":
        "Натисніть «Поділитися», а потім «На екран «Початок»».",
    "aboutSettings.install": "Встановити",
    "aboutSettings.troubleshooting": "Усунення несправностей",
    "aboutSettings.clearCacheAndResync": "Очистити кеш і синхронізувати знову",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Виправляє зниклі та завислі кімнати. Вхід збережеться.",
    "aboutSettings.resyncing": "Повторна синхронізація…",
    "aboutSettings.clearCache": "Очистити кеш",
    "aboutSettings.updateCheckFailed": "Не вдалося перевірити оновлення",
    "aboutSettings.downloadFailed": "Не вдалося завантажити",
    "aboutSettings.installFailed": "Не вдалося встановити",
    "aboutSettings.failedToCheckForUpdates":
        "Не вдалося перевірити наявність оновлень.",
    "aboutSettings.sourceCodeOnGitHub": "Вихідний код на GitHub",
    "aboutSettings.pushGatewaySource": "Вихідний код push-шлюзу (Zygnal)",
    "links.website": "Вебсайт",
    "links.github": "GitHub",
    "links.downloadApps": "Завантажити застосунки",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Профіль",
    "accountSettings.yourAvatar": "Ваш аватар",
    "accountSettings.changeAvatar": "Змінити аватар",
    "accountSettings.yourDisplayName": "Ваше показуване ім’я",
    "accountSettings.saved": "Збережено",
    "accountSettings.account": "Обліковий запис",
    "accountSettings.userId": "ID користувача",
    "accountSettings.homeserver": "Домашній сервер",
    "accountSettings.connection": "З’єднання",
    "accountSettings.presence": "Присутність",
    "accountSettings.password": "Пароль",
    "accountSettings.currentPassword": "Поточний пароль",
    "accountSettings.newPassword": "Новий пароль",
    "accountSettings.confirmNewPassword": "Підтвердьте новий пароль",
    "accountSettings.signOutAllOtherSessions": "Вийти з усіх інших сеансів",
    "accountSettings.changing": "Зміна…",
    "accountSettings.changePassword": "Змінити пароль",
    "accountSettings.passwordChanged": "Пароль змінено.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "Цей сервер не дозволяє змінювати пароль із цього застосунку.",
    "accountSettings.managedByProvider":
        "Ваш пароль, сеанси та обліковий запис керуються на сторінці облікового запису вашого постачальника входу.",
    "accountSettings.manageAccount": "Керувати обліковим записом",
    "accountSettings.emailPhoneNumbers": "Електронна пошта та номери телефонів",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "До цього облікового запису не прив’язано жодної адреси електронної пошти чи номера телефону.",
    "accountSettings.email": "Електронна пошта",
    "accountSettings.phone": "Телефон",
    "accountSettings.thisServerDoesNotAllowManaging":
        "Цей сервер не дозволяє керувати ними з цього застосунку.",
    "accountSettings.threePidsManagedByProvider":
        "Ними можна керувати на сторінці облікового запису вашого постачальника входу.",
    "accountSettings.logOut": "Вийти",
    "accountSettings.lastDeviceTitle":
        "Це ваш єдиний пристрій із виконаним входом",
    "accountSettings.lastDeviceBackedUp":
        "Вашу зашифровану історію збережено в резервній копії, але після повторного входу знадобиться ключ відновлення, щоб її прочитати.",
    "accountSettings.lastDeviceNoBackup":
        "Після виходу ключі шифрування, що зберігаються на цьому пристрої, буде безповоротно втрачено. Без резервної копії ключів або іншого верифікованого пристрою відновити історію зашифрованих повідомлень буде неможливо.",
    "accountSettings.logOutAnyway": "Усе одно вийти",
    "accountSettings.dangerZone": "Небезпечна зона",
    "accountSettings.deactivateAccount": "Деактивувати обліковий запис…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "Деактивація є остаточною, і її неможливо скасувати.",
    "accountSettings.eraseMessagesWherePossible":
        "Стерти повідомлення, де це можливо",
    "accountSettings.deactivating": "Деактивація…",
    "accountSettings.deactivateAccount2": "Деактивувати обліковий запис",
    "accountSettings.avatarUploadFailed": "Не вдалося вивантажити аватар",
    "accountSettings.failedToRemoveAvatar": "Не вдалося вилучити аватар",
    "accountSettings.failedToSaveName": "Не вдалося зберегти ім’я",
    "accountSettings.couldNotSetPresence": "Не вдалося встановити присутність",
    "accountSettings.failedToChangePassword": "Не вдалося змінити пароль",
    "accountSettings.failedToDeactivateAccount":
        "Не вдалося деактивувати обліковий запис",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Вийти з {userId}",
    "accountSwitcher.confirm": "Підтвердити",
    "accountSwitcher.signOut2": "Вийти",
    "accountSwitcher.addAccount": "Додати обліковий запис",
    "accountSwitcher.accountMenu": "Меню облікового запису",
    "accountSwitcher.closeAccountMenu": "Закрити меню облікового запису",
    "accountSwitcher.back": "Назад",
    "accountSwitcher.setYourStatus": "Встановити свій статус",
    "accountSwitcher.setAStatus": "Встановити статус",
    "accountSwitcher.editProfile": "Редагувати профіль",
    "accountSwitcher.switchAccounts": "Перемкнути обліковий запис",
    "accountSwitcher.couldNotSetPresence": "Не вдалося встановити присутність",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Відкрити виклик",
    "activeCallBanner.open": "Відкрити",
    "activeCallBanner.ringing": "Дзвінок…",
    "activeCallBanner.voiceCallInCall": "Голосовий виклик · {length} у виклику",
    "activeCallBanner.leave": "Вийти",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Вирівнювати мої повідомлення праворуч (компонування «бульбашки»)",
    "appearanceSettings.bubbleAllMessages": "Бульбашки для всіх повідомлень",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Повідомлення всіх, а не лише ваші",
    "appearanceSettings.floatingComposer": "Плаваюче поле введення",
    "appearanceSettings.floatingComposerDesc":
        "Повідомлення видно за ним і навколо нього",
    "appearanceSettings.highlightMentions": "Виділяти згадки",
    "appearanceSettings.highlightMentionsDesc":
        "Згадки, відповіді та правила виділення жовтим",
    "appearanceSettings.showNameColours": "Показувати кольори імен",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Імена в кольорі, який обрала сама людина",
    "appearanceSettings.spaceClickOverview": "Показувати огляд простору",
    "appearanceSettings.spaceClickOverviewDesc":
        "Замість відкриття останньої кімнати",
    "appearanceSettings.hideMutedUnread":
        "Приховувати крапки непрочитаного в кімнатах без звуку",
    "appearanceSettings.hideMutedUnreadDesc":
        "Згадки та позначені вами кімнати лишаться видимими",
    "appearanceSettings.splitHomeDms":
        "Відокремити особисті повідомлення від головної",
    "appearanceSettings.splitHomeDmsDesc": "Окрема кнопка на панелі просторів",
    "appearanceSettings.hideEmptyHome":
        "Приховувати головну, коли вона порожня",
    "appearanceSettings.hideEmptyHomeDesc":
        "Поки всі ваші кімнати перебувають у просторах",
    "appearanceSettings.homeAllRooms": "Показувати всі чати на головній",
    "appearanceSettings.homeAllRoomsDesc":
        "Додає кнопку # для кімнат, що не входять до просторів",
    "appearanceSettings.keepRoomListOpen": "Тримати список кімнат відкритим",
    "appearanceSettings.roomListStyle": "Вигляд списку кімнат",
    "appearanceSettings.roomListStyleHint":
        "Зі значками або зображеннями кімнат. Порядок задається в меню списку кімнат.",
    "appearanceSettings.roomListChannels": "Канали",
    "appearanceSettings.roomListClassic": "Класичний",
    "appearanceSettings.roomListClassicNames": "Класичний, без повідомлень",
    "appearanceSettings.roomPictureSize": "Розмір зображень",
    "appearanceSettings.roomPictureLarge": "Великий",
    "appearanceSettings.roomPictureMedium": "Середній",
    "appearanceSettings.roomPictureSmall": "Малий",
    "appearanceSettings.donTAutoCloseTheRoom":
        "Під час зміни простору. Відкриття кімнати закриє його.",
    "appearanceSettings.timestamps": "Позначки часу",
    "appearanceSettings.timeFormat": "Формат часу",
    "appearanceSettings.dateFormat": "Формат дати",
    "appearanceSettings.customDatePattern": "Власний шаблон дати",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Попередній перегляд:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· токени date-fns, наприклад yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Недійсний формат - використовуйте токени date-fns у нижньому регістрі, як-от yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates":
        "Завжди показувати точні дати",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "Замість «Сьогодні» і «Вчора»",
    "appearanceSettings.reduceMotion": "Зменшити анімацію",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "Налаштування пристрою теж завжди діє",
    "appearanceSettings.custom": "Власний",
    "appearanceSettings.12Hour": "12-годинний",
    "appearanceSettings.24Hour": "24-годинний",
    "appearanceSettings.language": "Мова",
    "appearanceSettings.layout": "Компонування",
    "appearanceSettings.displayLanguage": "Мова інтерфейсу",
    "appearanceSettings.displayLanguageHint":
        "Після зміни застосунок перезавантажиться.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Перенаправлення…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Закрити налаштування",
    "appSettings.searchSettings": "Пошук налаштувань…",
    "appSettings.clearSearch": "Очистити пошук",
    "appSettings.searchSettings2": "Пошук налаштувань",
    "appSettings.noSettingsMatch": "Немає відповідних налаштувань",
    "appSettings.noSettingsMatch2":
        "Немає налаштувань за запитом «{searchQuery}».",
    "appSettings.resultCount":
        "{count, plural, one {# результат} few {# результати} many {# результатів} other {# результату}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Перенаправлення…",
    "appShell.notificationAccountNotSignedIn":
        "Це сповіщення для {userId}, але цей обліковий запис не ввійшов на цьому пристрої.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Гілка",
    "appShell.noRoomsYet": "Кімнат ще немає",
    "appShell.resizeRoomList": "Змінити розмір списку кімнат",
    "appShell.createARoomOrStartA":
        "Створіть кімнату або розпочніть особисте повідомлення, щоб почати.",
    "appShell.nothingInHome": "У Домівці порожньо",
    "appShell.allOfYourRoomsLiveIn":
        "Усі ваші кімнати містяться в просторах - відкрийте один із них, щоб їх побачити. Кімнати та особисті повідомлення поза просторами показуються тут.",
    "appShell.noDmOpen": "Жодну розмову не відкрито",
    "appShell.noDmOpenDesc":
        "Оберіть особисте повідомлення у списку або почніть нове.",
    "appShell.openRoomList": "Відкрити список кімнат",
    "appShell.someone": "Хтось",
    "appShell.isCalling": "{name} телефонує",
    "appShell.incomingCall": "Вхідний виклик",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "Автономне сховище повідомлень недоступне в цьому сеансі, тож історію не буде збережено на наступний раз.",
    "appShell.couldnTSendYourReplyIt":
        "Не вдалося надіслати вашу відповідь. Її збережено як чернетку.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Вашу відповідь зі сповіщення збережено як чернетку",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Ваш сервер перестає надсилати повідомлення заблокованих користувачів, тому нові показати не можна. Щоб приховати чиїсь повідомлення, але мати змогу їх прочитати, ігноруйте користувача. Список зберігається у вашому обліковому записі та діє в усіх ваших сеансах.",
    "blockedUsersSettings.youHavenTBlockedAnyone": "Ви нікого не заблокували.",
    "blockedUsersSettings.failed": "Не вдалося",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Ігноровані користувачі",
    "ignoredUsers.description":
        "Повідомлення ігнорованих користувачів згорнуто, і будь-яке з них можна показати. Сповіщення про них не надходять, а особисті чати й запрошення від них приховано. Список діє в усіх ваших сеансах, але інші застосунки можуть нічого не приховувати.",
    "ignoredUsers.enabled": "Приховувати ігнорованих користувачів",
    "ignoredUsers.none": "Ви нікого не ігноруєте.",
    "ignoredUsers.failed":
        "Не вдалося змінити список ігнорованих. Спробуйте ще раз.",
    "ignoredUsers.ignoreFor": "Ігнорувати протягом",
    "ignoredUsers.oneDay": "1 день",
    "ignoredUsers.oneWeek": "1 тиждень",
    "ignoredUsers.untilTurnedOff": "Доки я не вимкну",
    "ignoredUsers.until": "Ігнорується до {time}",
    "ignoredUsers.messageFrom": "Повідомлення від ігнорованого користувача",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# ігнороване повідомлення} few {# ігноровані повідомлення} many {# ігнорованих повідомлень} other {# ігнорованого повідомлення}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# заблоковане повідомлення} few {# заблоковані повідомлення} many {# заблокованих повідомлень} other {# заблокованого повідомлення}}",
    "ignoredUsers.show": "Показати",
    "ignoredUsers.hide": "Приховати",
    "ignoredUsers.invitesHidden":
        "Запрошення від ігнорованих користувачів. Приховано: {count}.",
    "ignoredUsers.invitesShown":
        "Показано запрошення від ігнорованих користувачів.",
    "ignoredUsers.ignoreHint":
        "Згортає повідомлення цього користувача. Їх можна буде показати.",
    "ignoredUsers.blockHint":
        "Ваш сервер перестане надсилати вам повідомлення цього користувача.",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Стікери цих користувачів приховано на цьому пристрої. Їхні повідомлення лишаються видимими.",
    "hiddenStickerSendersSettings.noneHidden":
        "Ви не приховали стікери ні від кого.",
    "hiddenStickerSendersSettings.unhide": "Показати",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Профіль",
    "callParticipantMenu.input": "Вхід",
    "callParticipantMenu.output": "Вихід",
    "callParticipantMenu.opening": "Відкриття…",
    "callParticipantMenu.message": "Повідомлення",
    "callParticipantMenu.mention": "Згадати",
    "callParticipantMenu.userVolume": "Гучність користувача",
    "callParticipantMenu.soundboardVolume": "Гучність саундборду",
    "callParticipantMenu.shareVolume": "Гучність показу",
    "callParticipantMenu.suppressNoise":
        "Приглушувати фоновий шум співрозмовника",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Не потрібно: застосунок співрозмовника вже це робить",
    "callParticipantMenu.hideVideo": "Сховати відео",
    "callParticipantMenu.muteShare": "Вимкнути звук демонстрації екрана",
    "callParticipantMenu.kicking": "Виключення…",
    "callParticipantMenu.confirmKick": "Підтвердити виключення {name}?",
    "callParticipantMenu.kickFromRoom": "Виключити {name} з кімнати",
    "callParticipantMenu.banning": "Блокування…",
    "callParticipantMenu.confirmBan": "Підтвердити блокування {name}?",
    "callParticipantMenu.ban": "Заблокувати {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Не вдалося відкрити особисте повідомлення",
    "callParticipantMenu.couldNotKick": "Не вдалося виключити {name}",
    "callParticipantMenu.couldNotBan": "Не вдалося заблокувати {name}",
    "callParticipantMenu.disconnectFromVoice":
        "Відключити від голосового каналу",
    "callParticipantMenu.disconnecting": "Відключення…",
    "callParticipantMenu.confirmDisconnect":
        "Підтвердити відключення {name} від голосового каналу?",
    "callParticipantMenu.couldNotDisconnect": "Не вдалося відключити {name}",
    "callKick.notPermitted":
        "Ви не можете відключити цього учасника від голосового каналу",
    "callKick.removedFromVoice": "{name} відключив вас від голосового каналу",
    "callKick.removedByServer": "Вас відключили від дзвінка",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "Наскрізне шифрування: лише учасники цього виклику можуть його бачити й чути.",
    "callEncryption.encryptedShort": "Зашифровано",
    "callEncryption.partial":
        "Наскрізне шифрування, окрім {names}: їхній застосунок надсилає звук і відео без шифрування. Ви можете їх чути й бачити, але вони не чутимуть і не бачитимуть вас, доки їхній застосунок не підтримуватиме зашифровані виклики.",
    "callEncryption.partialShort": "Частково зашифровано",
    "callEncryption.notEncrypted":
        "Без наскрізного шифрування: сервер викликів може бачити й чути цей виклик. Виклики в зашифрованих кімнатах зашифровані.",
    "callPopout.blocked":
        "Не вдалося відкрити вікно винесеного дзвінка. Дозвольте спливаючі вікна для цього сайту і спробуйте ще раз.",
    "callPopout.bringBack": "Повернути",
    "callPopout.focusWindow": "Показати вікно",
    "callPopout.inOtherWindow": "Цей дзвінок відкрито в окремому вікні.",
    "callPopout.popOut": "Винести дзвінок в окреме вікно",
    "callPopout.returnToMain": "Повернути в головне вікно",
    "callPopout.windowTitle": "{room} (дзвінок)",
    "callView.ringing": "Дзвінок…",
    "callView.openChat": "Відкрити чат",
    "callView.noOneIsInThisCall": "У цьому виклику нікого немає",
    "callView.backToGrid": "Назад до сітки",
    "callView.widgets": "Віджети",
    "callView.noWidgets": "У цій кімнаті немає віджетів.",
    "callView.openWidgetInCall": "Відкрити {widget} у дзвінку",
    "callView.closeWidgetInCall": "Закрити {widget} у дзвінку",
    "callView.focusWidget": "Показати {widget}",
    "callView.closeWidget": "Закрити віджет",
    "callView.widgetInMainWindow": "Відкрити в головному вікні",
    "callView.widgetInCall": "Відкрито в дзвінку",
    "callView.openInCall": "Відкрити в дзвінку",
    "callView.showWidgetHere": "Показати тут натомість",
    "callView.screenShareQuality": "Якість показу екрана",
    "callView.optionsFor": "Параметри для {name}",
    "callView.muted": "Мікрофон вимкнено",
    "callView.deafened": "Звук вимкнено",
    "callView.mutedForYou": "Заглушено для вас",
    "callView.deviceCountPill": "Пристроїв: {count}",
    "callView.thisDevice": "Цей пристрій",
    "callView.enableAudio": "Увімкнути звук",
    "callView.onHold": "Утримується, поки триває інший виклик",
    "callView.resume": "Відновити",
    "callView.speakerOn": "Використовувати гучномовець",
    "callView.speakerOff": "Не використовувати гучномовець",
    "callView.unmute": "Увімкнути мікрофон",
    "callView.undeafen": "Увімкнути звук",
    "callView.deafen": "Вимкнути звук",
    "callView.disconnect": "Відключитися",
    "callView.joinCall": "Приєднатися до виклику",
    "callView.muteShareAudio": "Вимкнути звук демонстрації",
    "callView.unmuteShareAudio": "Увімкнути звук демонстрації",
    "callView.you": "Ви",
    "callView.sScreen": "Екран {name}",
    "callView.yourScreen": "Ваш екран",
    "callView.exitSpotlightFor": "Вийти з фокусу для {label}",
    "callView.spotlight": "Фокус на {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Створити опитування",
    "createPollDialog.create": "Створити",
    "createPollDialog.hideResultsUntilClosed":
        "Приховувати результати до закриття опитування",
    "createPollDialog.question": "Питання",
    "createPollDialog.askSomething": "Запитайте щось…",
    "createPollDialog.options": "Варіанти",
    "createPollDialog.option": "Варіант {value}",
    "createPollDialog.removeOption": "Вилучити варіант",
    "createPollDialog.addOption": "+ Додати варіант",
    "createPollDialog.allowSelectingMultipleOptions":
        "Дозволити вибір кількох варіантів",
    "createPollDialog.creating": "Створення…",
    "createPollDialog.failedToCreatePoll": "Не вдалося створити опитування",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "Шифрування на цьому пристрої вимкнено, бо закінчилося місце: зашифровані повідомлення не можна ні прочитати, ні надіслати. Звільніть місце й спробуйте знову.",
    "cryptoUnavailableBanner.offLocked":
        "Шифрування на цьому пристрої вимкнено, бо сповіщення досі використовувало його ключі: зашифровані повідомлення не можна ні прочитати, ні надіслати.",
    "cryptoUnavailableBanner.offOther":
        "Шифрування на цьому пристрої вимкнено: зашифровані повідомлення не можна ні прочитати, ні надіслати, а його ключі шифрування не було опубліковано.",
    "cryptoUnavailableBanner.tryAgain": "Спробувати знову",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Спершу звільніть місце",
    "cryptoUnavailableBanner.syncPaused":
        "Шифрування не вдалося запустити, тому цей сеанс припинив синхронізацію, щоб зберегти ключі шифрування, які вам надсилають інші. Перезавантажте, щоб спробувати знову.",
    "cryptoUnavailableBanner.syncPaused.app":
        "Шифрування не вдалося запустити, тому цей сеанс припинив синхронізацію, щоб зберегти ключі шифрування, які вам надсилають інші. Перезапустіть Zam, щоб спробувати знову.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Закрити попередження про шифрування",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Саундборд",
    "soundboard.yourVolume": "Гучність ваших звуків",
    "soundboard.empty":
        "Звуків ще немає. Додайте їх у розділі «Налаштування», «Емодзі» або в налаштуваннях кімнати.",
    "soundboard.sendFailed": "Не вдалося надіслати цей звук до виклику.",
    "soundboard.add": "Додати звук",
    "soundboard.limits": "Аудіофайли до {seconds} с і {kb} КБ.",
    "soundboard.pack": "Набір",
    "soundboard.newPack": "Новий набір",
    "soundboard.packName": "Назва набору",
    "soundboard.enterAPackName": "Введіть назву набору.",
    "soundboard.name": "Назва звуку",
    "soundboard.uploadFailed": "Не вдалося вивантажити звук.",
    "soundboard.removeFailed": "Не вдалося вилучити це.",
    "soundboard.previewFailed": "Не вдалося відтворити цей звук.",
    "soundboard.preview": "Прослухати",
    "soundboard.remove": "Вилучити звук",
    "soundboard.notFound": "Цього звуку більше немає в наборі.",
    "soundboard.noSounds": "У цьому наборі немає звуків",
    "soundboard.deletePack": "Видалити набір",
    "soundboard.deletePackDetail": "Набір і всі його звуки буде видалено.",
    "soundboard.normalizeTitle": "Вирівняти гучність «{name}»?",
    "soundboard.normalizeDetail":
        "Звуки, які відрізняються від цільової гучності на 1 дБ і більше, буде перекодовано. Якість може трохи знизитися.",
    "soundboard.inheritedFrom": "Із {sourceName}",
    "soundboard.addToMine": "Додати до моїх",
    "soundboard.useEverywhere": "Використовувати в кожному виклику",
    "soundboard.usedEverywhere": "У кожному виклику",
    "soundboard.useEverywhereHint":
        "Пропонувати цей набір у ваших викликах у кожній кімнаті, а не лише в цій.",
    "soundboard.globalFailed": "Не вдалося змінити, де пропонується цей набір.",
    "soundboard.addedToYours":
        "{count, plural, one {Додано # звук до вашого набору.} few {Додано # звуки до вашого набору.} many {Додано # звуків до вашого набору.} other {Додано # звуку до вашого набору.}}",
    "soundboard.heardInCall": "Звучали в цьому виклику",
    "soundboard.addToMySoundboard": "Додати до моєї звукової панелі",
    "soundboard.addToMineNamed": "Додати {name} до моєї звукової панелі",
    "soundboard.copyFailed": "Не вдалося додати звук.",
    "soundboard.joinSoundFailed": "Не вдалося зберегти звук входу.",
    "soundboard.alreadyYours": "Уже у вашому наборі.",
    "soundboard.emoji": "Емодзі",
    "soundboard.noEmoji": "Без емодзі",
    "soundboard.clearEmoji": "Очистити емодзі",
    "soundboard.editEmoji": "Змінити емодзі",
    "soundboard.emojiFailed": "Не вдалося зберегти цей емодзі.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Використовуйте від 1 до 100 літер, цифр, дефісів або підкреслень (A-Z, 0-9). Пробіли стають підкресленнями.",
    "soundboard.noPermission": "Ви не можете редагувати звуки в цій кімнаті.",
    "soundboard.notAudio": "Це не аудіофайл.",
    "soundboard.tooBig": "Цей файл завеликий.",
    "soundboard.tooLong": "Звуки можуть тривати щонайбільше {seconds} с.",
    "soundboard.unreadable": "Не вдалося прочитати цей аудіофайл.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Вибрати зображення",
    "packUpload.chooseSound": "Вибрати звук",
    "packUpload.stop": "Зупинити",
    "packUpload.notAnImage":
        "Цей файл не є зображенням. Виберіть зображення або відео до 20 секунд і 8 МБ.",
    "packUpload.imageHint":
        "Для чіткої картинки беріть щонайменше 128×128 пікселів для емодзі та 512×512 для стікерів. Емодзі та стікери не шифруються навіть у зашифрованих кімнатах, тож ваш сервер їх бачить.",
    "packUpload.failed": "Не вдалося додати файл.",
    "packUpload.volume": "Гучність",
    "packUpload.normalize": "Нормалізувати",
    "packUpload.clipping":
        "На цій гучності звук спотвориться. Зменште її, щоб уникнути спотворень.",
    "soundboard.normalize": "Вирівняти гучність",
    "soundboard.normalizeProgress": "Вирівняно {done} з {total}",
    "soundboard.normalizeStop": "Зупинити",
    "soundboard.normalizeDone":
        "Вирівняно: {changed}, пропущено: {skipped}, з помилкою: {failed}.",
    "soundboard.normalizeStopped":
        "Зупинено. Вирівняно: {changed}, пропущено: {skipped}, з помилкою: {failed}.",
    "soundboard.normalizeFailed": "Не вдалося зберегти вирівняні звуки.",
    "customPackSettings.add": "Додати {singular}",
    "customPackSettings.shortcode": "короткий код",
    "customPackSettings.sticker": "Стікер",
    "customPackSettings.remove": "Вилучити {toLowerCase}",
    "customPackSettings.removeDetail":
        "У вже надісланих повідомленнях воно залишиться.",
    "customPackSettings.image": "Зображення",
    "customPackSettings.chooseAtLeastOneUsage":
        "Виберіть принаймні одне призначення.",
    "customPackSettings.failedToRemove": "Не вдалося вилучити {singular}",
    "customPackSettings.failedToUpdateUsage": "Не вдалося оновити призначення",
    "customPackSettings.noCustomImages": "Власних зображень немає",
    "customPackSettings.noCustomEmojis": "Власних емодзі немає",
    "customPackSettings.noCustomStickers": "Власних стікерів немає",
    "customPackSettings.stagedPreview":
        "Попередній перегляд вибраного зображення",

    // src/lib/components/settings/TelegramImport.svelte
    "telegramImport.title": "Імпорт набору стікерів Telegram",
    "telegramImport.linkLabel": "Посилання на набір стікерів або його назва",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Токен бота",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Необов'язково. Потрібно лише якщо вбудована служба стікерів недоступна. Безкоштовний токен можна отримати в @BotFather. Він зберігається лише, поки відкрита ця сторінка.",
    "telegramImport.useOwnToken": "Використати власний токен бота",
    "telegramImport.proxyUnavailable":
        "Вбудована служба стікерів зараз недоступна. Можна імпортувати, використавши власний токен бота.",
    "telegramImport.import": "Імпортувати",
    "telegramImport.importing": "Імпортування…",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Це не посилання на стікери Telegram і не назва набору.",
    "telegramImport.tokenRequired": "Введіть токен бота, щоб імпортувати.",
    "telegramImport.empty": "Цей набір стікерів порожній.",
    "telegramImport.cancelled":
        "Імпорт скасовано. Імпортовано стікерів: {imported} з {total}.",
    "telegramImport.doneWithFailures":
        "Імпортовано {imported} з {total} стікерів з набору {title}. Не вдалося імпортувати: {failed}.",
    "telegramImport.done":
        "Імпортовано {imported} з {total} стікерів з набору {title}.",
    "telegramImport.failed": "Telegram повернув помилку: {message}",
    "telegramImport.failedGeneric": "Не вдалося імпортувати набір стікерів.",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(порожньо)",
    "debugEventItem.redacted": "РЕДАГОВАНО",
    "debugEventItem.id": "id: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "ПАНЕЛЬ НАЛАГОДЖЕННЯ",
    "debugPanel.sync": "Синхронізація:",
    "debugPanel.refresh": "↻ оновити",
    "debugPanel.copied": "скопійовано",
    "debugPanel.copy": "⧉ копіювати",
    "debugPanel.unreadState": "СТАН НЕПРОЧИТАНОГО",
    "debugPanel.unread": "непрочитане:",
    "debugPanel.highlight": "виділення:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx у стрічці:",
    "debugPanel.noReceipt": "немає підтвердження",
    "debugPanel.n1NotInWindow": "-1 (поза вікном!)",
    "debugPanel.events": "/ подій: {totalEvents}",
    "debugPanel.lastEventSender": "відправник останньої події:",
    "debugPanel.me": "(я:",
    "debugPanel.notificationEventsAfterReadMarker":
        "події сповіщень після позначки прочитаного:",
    "debugPanel.from": "[{formatTs}] {getType} від {value} - {msgPreview}",
    "debugPanel.pushRules": "ПРАВИЛА PUSH",
    "debugPanel.default": "(типове)",
    "debugPanel.actions": "дії: {stringify}",
    "debugPanel.conditions": "умови: {stringify}",
    "debugPanel.noPushRulesFound": "правил push не знайдено",
    "debugPanel.readReceiptsEventsWithReceipts":
        "ПІДТВЕРДЖЕННЯ ПРОЧИТАННЯ (подій із підтвердженнями: {length})",
    "debugPanel.noReceipts": "немає підтверджень",
    "debugPanel.urlPreviewInspector": "ІНСПЕКТОР ПЕРЕДПЕРЕГЛЯДУ URL",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "ПОВІДОМЛЕННЯ В СХОВИЩІ ({length}) - що показує інтерфейс",
    "debugPanel.redacted": "РЕДАГОВАНО",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "порожньо",
    "debugPanel.pendingEvents": "ПОДІЇ В ОЧІКУВАННІ ({length})",
    "debugPanel.rawTimelineEvents": "НЕОБРОБЛЕНА СТРІЧКА (подій: {length})",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Апаратне прискорення",
    "gpuDebug.hardwareAccelerationHint":
        "Вимкніть, якщо відео чорне. Потрібен перезапуск.",
    "gpuDebug.gameAuto": "Перезапускатися без GPU, якщо через гру він падає",
    "gpuDebug.gameAutoHint":
        "Якщо гра займає пам'ять GPU і графіка Zam постійно падає, Zam перезапускається без апаратного прискорення до закриття гри. Наступного разу він перезапуститься, щойно ця гра почнеться. Потрібне визначення ігор у Налаштування > Загальні. Чекає на завершення дзвінка.",
    "gpuDebug.gameAutoBlind":
        "Zam не бачить ваших ігор: увімкніть визначення ігор у Налаштування > Загальні та дозвольте запитаний доступ.",
    "gpuDebug.gameAutoActive": "Робота без GPU до закриття гри.",
    "gpuDebug.nvidiaVideo": "Декодування відео NVIDIA",
    "gpuDebug.nvidiaVideoHint":
        "Авто використовує Vulkan, крім Wayland, де вимкнено",
    "gpuDebug.nvidiaVideoActive": "Зараз використовується.",
    "gpuDebug.nvidiaVideoInactive": "Зараз не використовується.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam повернувся до шляху GL після збою процесу GPU. Виберіть Vulkan, щоб спробувати знову.",
    "gpuDebug.nvidiaVideoAuto": "Автоматично",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Вимкнено",
    "gpuDebug.restartToApply": "Перезапустіть Zam, щоб застосувати цю зміну.",
    "gpuDebug.restart": "Перезапустити",
    "gpuDebug.videoDecoding": "Декодування відео",
    "gpuDebug.decodeHardware": "Апаратне",
    "gpuDebug.decodeSoftware": "Програмне",
    "gpuDebug.decodeUnsupported": "Не підтримується",
    "gpuDebug.videoEncode": "Апаратне кодування відео",
    "gpuDebug.videoEncodeHint":
        "Вимкніть, якщо в інших картинка спотворена. Потрібен перезапуск.",
    "gpuDebug.videoEncodeCrashed":
        "Вимкнено автоматично, бо графічний драйвер аварійно завершився під час кодування. Увімкнеться знову після оновлення драйвера, або увімкніть вручну, щоб спробувати ще раз.",
    "gpuDebug.videoEncoding": "Кодування відео",
    "gpuDebug.videoEncodingHint":
        "Виклики надсилають кодек, вибраний у розділі «Голос і відео» (типово H.264). Панель статистики виклику показує, який кодувальник використовує виклик.",
    "gpuDebug.memoryReport": "Звіт про пам’ять",
    "gpuDebug.memoryReportHint":
        "Розбиває пам’ять, яку використовують процеси Zam, зокрема відеопам’ять у процесі GPU, за тим, що її займає. Вимірюйте, коли на екрані видно проблему, а потім скопіюйте звіт у повідомлення про помилку.",
    "gpuDebug.repaint": "Перемалювати",
    "gpuDebug.repaintHint":
        "Перемальовує вікно, якщо щось не так. Дзвінки триватимуть.",
    "gpuDebug.memoryMeasure": "Виміряти",
    "gpuDebug.memoryMeasuring": "Вимірювання…",
    "gpuDebug.memoryRecord": "Записувати пам’ять у часі",
    "gpuDebug.memoryRecordHint":
        "Працює і з закритими налаштуваннями. Зберігає CSV.",
    "gpuDebug.memoryRecordInterval": "Інтервал",
    "gpuDebug.memoryRecordEvery": "Кожні {seconds} с",
    "gpuDebug.memoryRecordStart": "Записувати",
    "gpuDebug.memoryRecordStop": "Зупинити",
    "gpuDebug.memoryRecordStatus": "Зразків: {count} за {elapsed}",
    "gpuDebug.memoryRecordCsv": "Зберегти CSV",
    "gpuDebug.encodeTest": "Запустити тест кодування H.264",
    "gpuDebug.encodeTestHint":
        "Кодує 60 кадрів кожного розміру так, як це робить виклик. Апаратне кодування має бути значно швидшим на кадр, ніж програмне.",
    "gpuDebug.encodeTestRejected": "Відхилено кодувальником",
    "gpuDebug.encodeTestResult": "Фрагментів: {chunks}, {ms} мс на кадр",
    "gpuDebug.skiaGraphite": "Рендерер Skia Graphite (експериментально)",
    "gpuDebug.skiaGraphiteHint":
        "Вимкніть, якщо вікно мерехтить. Потрібен перезапуск.",
    "gpuDebug.skiaGraphiteFailed":
        "Автоматично вимкнено, бо не вдалося запуститися або стався збій процесу GPU. Увімкніть знову, щоб повторити спробу.",
    "gpuDebug.nvidiaEncode": "Кодування відео NVIDIA (експериментально)",
    "gpuDebug.nvidiaEncodeHint":
        "Дзвінки та показ екрана H.264 через NVENC. Потрібен перезапуск.",
    "gpuDebug.featureStatus": "Стан функцій",
    "gpuDebug.details": "Подробиці",
    "gpuExperiments.title": "Експерименти з GPU",
    "gpuExperiments.intro":
        "Для перевірки проблем із відео. Зміни діють після перезапуску. Якщо Zam не пропрацює 15 секунд, під час наступного запуску їх буде пропущено.",
    "gpuExperiments.paused":
        "Останній запуск із цими параметрами не вдався, тому їх вимкнено. Змініть будь-який, щоб спробувати знову.",
    "gpuExperiments.driver": "Відеодрайвер і шар Vulkan",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Журнали",
    "gpuExperiments.on": "Увімк.",
    "gpuExperiments.test": "Перевірити відтворення відео",
    "gpuExperiments.testHint":
        "Відтворює п'ять коротких роликів і перевіряє зображення. У кожному мають бути червона, зелена й синя смуги.",
    "gpuExperiments.run": "Запустити",
    "gpuExperiments.testing": "Перевірка…",
    "gpuExperiments.report": "Звіт",
    "gpuExperiments.reportHint":
        "Результати, відомості про GPU, параметри й журнал одним текстом. Він може містити назви серверів.",
    "gpuExperiments.tenBitHint":
        "nv12: 8-бітні кадри (типово на NVIDIA). p010: повні 10 біт. relabel: 8-бітні кадри під виглядом 10-бітних. off: без 10-бітного відео на GPU.",
    "gpuExperiments.sandboxHint": "Менш безпечно. Лише для швидкої перевірки.",
    "gpuExperiments.keepAfterCrash": "Залишати Vulkan після збоїв",
    "gpuExperiments.keepAfterCrashHint":
        "Інакше після двох збоїв GPU під час відео Zam повернеться до GL.",
    "gpuExperiments.log": "Зберігати вивід у журнал",
    "gpuExperiments.logHint": "Вмикайте разом із журналами нижче.",
    "gpuExperiments.allLogs": "Увімкнути всі журнали",
    "gpuExperiments.showLog": "Показати журнал",
    "gpuExperiments.clearLog": "Очистити журнал",
    "gpuExperiments.logEmpty": "Журнал порожній.",
    "gpuExperiments.extraEnv": "Додаткові змінні середовища",
    "gpuExperiments.extraEnvHint":
        "ІМ'Я=значення через пробіл. Приймаються лише NVD_, ZAM_VK_, __GL_ і деякі інші.",
    "gpuExperiments.extraFeatures": "Додаткові функції Chromium",
    "gpuExperiments.extraDisabledFeatures":
        "Функції Chromium, які слід вимкнути",
    "gpuExperiments.extraSwitches": "Додаткові ключі Chromium",
    "gpuExperiments.extraSwitchesHint":
        "Через пробіл. Приймаються лише ключі графіки та відео.",
    "gpuExperiments.reset": "Скинути все",
    "settingsNav.keybinds": "Гарячі клавіші",
    "settingsSearch.spaceClickOverview":
        "Показувати огляд простору замість відкриття кімнати",
    "settingsSearch.keyboardShortcuts": "Комбінації клавіш",
    "keybinds.intro":
        "Клацніть комбінацію, щоб змінити її, а потім натисніть нові клавіші. Комбінації працюють, коли Zam у фокусі. «Натисни й говори» та «Натисни, щоб вимкнути мікрофон» також можуть використовувати бічну кнопку миші або одну клавішу-модифікатор.",
    "keybinds.resetAll": "Скинути все",
    "keybinds.removedFrom": "Ці клавіші було знято з: {actions}",
    "keybinds.changeFor": "Змінити комбінацію для «{action}»",
    "keybinds.pressKey": "Натисніть клавіші… (Esc скасовує)",
    "keybinds.pressKeyOrButton":
        "Натисніть клавішу або кнопку миші… (Esc скасовує)",
    "keybinds.notSet": "Не задано",
    "keybinds.clear": "Вилучити комбінацію",
    "keybinds.clearFor": "Вилучити комбінацію для «{action}»",
    "keybinds.reset": "Скинути до типової",
    "keybinds.resetFor": "Скинути «{action}» до типової",
    "keybinds.pushToTalkHint":
        "Призначення клавіші вмикає режим «натисни й говори»: у викликах ваш мікрофон передає звук, лише поки клавішу утримують.",
    "keybinds.pushToMuteHint": "Ваш мікрофон вимкнено, поки це утримується.",
    "keybinds.navigateBackHint": "Кнопка «Назад» на миші робить те саме.",
    "keybinds.navigateForwardHint": "Кнопка «Уперед» на миші робить те саме.",
    "keybinds.globalVoice": "Працювати, коли Zam не у фокусі",
    "keybinds.globalVoiceHint":
        "Клавіші голосу й режиму стримера працюють і в інших програмах",
    "keybinds.globalWayland":
        "Тут недоступно: цей робочий стіл Wayland не надає застосункам глобальних комбінацій (портал GlobalShortcuts), тому голосові комбінації працюють, лише коли Zam у фокусі.",
    "keybinds.globalPermission":
        "Спершу macOS має це дозволити: увімкніть Zam у Системні налаштування > Приватність і безпека > Універсальний доступ, а потім поверніться до Zam.",
    "keybinds.globalOpenSettings": "Відкрити системні налаштування",
    "keybinds.globalError":
        "Zam не зміг почати слухати клавіші в інших застосунках ({error}). Голосові комбінації працюють, коли Zam у фокусі.",
    "keybinds.globalPortalHint":
        "Працює в інших програмах. Система може попросити підтвердити клавіші.",
    "keybinds.globalPortalAssigned":
        "Клавіші, призначені вашим робочим столом:",
    "keybinds.globalPortalMouse":
        "Кнопки миші не можуть бути комбінаціями робочого столу: виберіть для них клавішу в налаштуваннях вашого робочого столу.",
    "keybinds.globalPortalConfigure": "Змінити в системних налаштуваннях",
    "keybinds.globalPortalError":
        "Ваш робочий стіл не налаштував комбінації ({error}). Вимкніть і знову ввімкніть це, щоб повторити спробу.",
    "keybinds.helpTitle": "Комбінації клавіш",
    "keybinds.customize": "Налаштувати",
    "keybinds.category.navigation": "Навігація",
    "keybinds.category.chat": "Чат",
    "keybinds.category.voice": "Голос і виклики",
    "keybinds.category.app": "Застосунок",
    "keybinds.category.plugins": "Плагіни",
    "keybinds.action.quickSwitcher": "Швидке перемикання",
    "keybinds.action.prevChannel": "Попередній канал",
    "keybinds.action.nextChannel": "Наступний канал",
    "keybinds.action.prevUnreadChannel": "Попередній непрочитаний канал",
    "keybinds.action.nextUnreadChannel": "Наступний непрочитаний канал",
    "keybinds.action.prevMentionChannel": "Попередній канал зі згадками",
    "keybinds.action.nextMentionChannel": "Наступний канал зі згадками",
    "keybinds.action.prevServer": "Попередній простір",
    "keybinds.action.nextServer": "Наступний простір",
    "keybinds.action.goToHome": "Перейти на головну",
    "keybinds.action.goToSpace": "Перейти до простору {n}",
    "keybinds.action.navigateBack": "Назад",
    "keybinds.action.navigateForward": "Уперед",
    "keybinds.action.previousTextChannel": "Повернутися до попереднього каналу",
    "keybinds.action.returnToCall": "Повернутися до виклику",
    "keybinds.action.markChannelRead": "Позначити канал прочитаним",
    "keybinds.action.markServerRead": "Позначити простір прочитаним",
    "keybinds.action.jumpToOldestUnread":
        "Перейти до найстарішого непрочитаного повідомлення",
    "keybinds.action.emojiPicker": "Вибір емодзі",
    "keybinds.action.gifPicker": "Вибір GIF",
    "keybinds.action.stickerPicker": "Вибір стікерів",
    "keybinds.action.uploadFile": "Вивантажити файл",
    "keybinds.action.search": "Пошук",
    "keybinds.action.togglePins": "Закріплені повідомлення",
    "keybinds.action.toggleInbox": "Скринька сповіщень",
    "keybinds.action.toggleMembers": "Список учасників",
    "keybinds.action.toggleMute": "Перемкнути мікрофон",
    "keybinds.action.toggleDeafen": "Перемкнути звук",
    "keybinds.action.pushToTalk": "Натисни й говори",
    "keybinds.action.pushToMute": "Натисни, щоб вимкнути мікрофон",
    "keybinds.action.answerCall": "Відповісти на вхідний виклик",
    "keybinds.action.declineCall": "Відхилити вхідний виклик",
    "keybinds.action.startCall":
        "Розпочати виклик у цій кімнаті або приєднатися до нього",
    "keybinds.action.toggleCamera": "Перемкнути камеру",
    "keybinds.action.toggleScreenShare": "Перемкнути показ екрана",
    "keybinds.action.leaveCall": "Вийти з виклику",
    "keybinds.action.openSettings": "Відкрити налаштування",
    "keybinds.action.createDm": "Нове особисте повідомлення",
    "draftDm.intro": "Це початок вашого особистого листування з {name}.",
    "draftDm.lazyNote":
        "Нічого не створюється, доки ви не надішлете перше повідомлення. Тоді {name} отримає запрошення.",
    "draftDm.placeholder": "Написати {name}",
    "draftDm.send": "Надіслати",
    "draftDm.starting": "Початок розмови...",
    "draftDm.encrypted": "Буде зашифровано наскрізно",
    "draftDm.discard": "Відкинути чернетку",
    "draftDm.couldNotStart": "Не вдалося розпочати розмову",
    "keybinds.action.createOrJoinSpace":
        "Створити простір або приєднатися до нього",
    "keybinds.action.shortcutsHelp": "Показати комбінації клавіш",
    "keybinds.action.toggleDebug": "Перемкнути панель налагодження",
    "keybinds.action.toggleStreamerMode": "Перемкнути режим стрімера",
    "quickSwitcher.title": "Куди бажаєте перейти?",
    "quickSwitcher.placeholder": "Пошук кімнат, особистих чатів і просторів",
    "quickSwitcher.recentAndUnread": "Нещодавні та непрочитані",
    "quickSwitcher.noResults": "Збігів немає",
    "quickSwitcher.mentioned": "Згадано",
    "quickSwitcher.space": "Простір",
    "quickSwitcher.home": "Домівка",
    "quickSwitcher.hint": "↑↓ - переміщення, Enter - відкрити, Esc - закрити",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Розробник",
    "debugSettings.showAllEvents": "Показувати всі події",
    "debugSettings.orderHints": "Підказки порядку повідомлень",
    "debugSettings.orderHintsHint":
        "Порядок за останнім побаченим відправником, а не за сервером",
    "debugSettings.disableGallerySend": "Не надсилати галереї",
    "debugSettings.disableGallerySendHint":
        "Надсилати файли окремо, а не галереєю (MSC4274)",
    "debugSettings.preUploadAttachments":
        "Завантажувати вкладення до надсилання",
    "debugSettings.preUploadAttachmentsHint":
        "Швидше надсилання. Видалені файли теж витрачають ліміт.",
    "debugSettings.lowMemoryDecoding": "Ощадливе декодування фото",
    "debugSettings.lowMemoryDecodingHint":
        "Зашифровані фото декодуються по одному. Менше пам'яті, але повільніше.",
    "debugSettings.matrixUriRoomLinks": "Посилання на кімнати як URI matrix:",
    "debugSettings.matrixUriRoomLinksHint":
        "Замість matrix.to. Деякі клієнти їх не відкривають.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Системне меню повідомлень на комп'ютері",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "Правий клік відкриває системне меню замість меню Zam",
    "debugSettings.imageMaxMegabytes": "Максимальний розмір зображення (МБ)",
    "debugSettings.imageMaxMegabytesHint":
        "Більші зображення не завантажуються, натомість показується картка для завантаження. 0 = без обмеження.",
    "debugSettings.imageMaxMegapixels":
        "Максимальна роздільність зображення (мегапікселі)",
    "debugSettings.imageMaxMegapixelsHint":
        "Зображення з більшою кількістю пікселів не завантажуються, натомість показується картка для завантаження. 0 = без обмеження.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Ваш домашній сервер не підтримує sticky-події.",
    "debugSettings.stickyCallMembership": "Sticky-участь у дзвінках",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Клієнти, що читають лише стан кімнати, вас не побачать.",
    "debugSettings.indexSync": "Синхронізація індексу повідомлень",
    "debugSettings.indexSyncHint":
        "Записи пошукового індексу обмінюються з вашими іншими підтвердженими сеансами. На обох сеансах має бути ця версія. Сеанси: придатні / підтверджені / усі. Фрагменти: надіслано / отримано.",
    "debugSettings.indexSyncOff":
        "Синхронізація індексу не працює: потрібно ввімкнути індексацію зашифрованих кімнат.",
    "debugSettings.indexSyncNow": "Синхронізувати зараз",
    "debugSettings.indexSyncNever": "ніколи",
    "debugSettings.searchIndex": "Пошуковий індекс",
    "debugSettings.searchIndexHint":
        "Проіндексувати зараз усю історію кожної зашифрованої кімнати на цьому пристрої, а не повільно у фоновому режимі. Під час роботи використовує мережу та сховище.",
    "debugSettings.searchIndexBuild": "Побудувати повний індекс зараз",
    "debugSettings.searchIndexCancel": "Скасувати",
    "debugSettings.searchIndexBar": "Прогрес повного індексу",
    "debugSettings.searchIndexProgress":
        "Готово кімнат: {done} з {total}, додано повідомлень: {messages}",
    "debugSettings.searchIndexPages": "Завантажено сторінок: {pages}",
    "debugSettings.searchIndexCurrentRoom": "Індексується: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Наздоганяємо нещодавні повідомлення в {room}",
    "debugSettings.searchIndexHistoryRoom": "Індексація {room}, до {date}",
    "debugSettings.searchIndexStartRoom":
        "Індексація {room}, досягнуто першого повідомлення",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# кімната завершилася з помилкою і буде повторена пізніше} few {# кімнати завершилися з помилкою і будуть повторені пізніше} many {# кімнат завершилися з помилкою і будуть повторені пізніше} other {# кімнати завершилися з помилкою і будуть повторені пізніше}}",
    "debugSettings.searchIndexWaitingSync": "Очікування синхронізації",
    "debugSettings.searchIndexComplete":
        "Готово: усі зашифровані кімнати проіндексовано.",
    "debugSettings.searchIndexPartial":
        "Готово, але {failed} кімнат ще не оброблено. Фоновий процес повторить спробу.",
    "debugSettings.searchIndexStorage": "Зупинено: сховище майже заповнене.",
    "debugSettings.prefetchTitle": "Фонове завантаження (Android)",
    "debugSettings.prefetchHint":
        "Завантажує зашифровані сторінки історії у фоні, коли застосунок не на передньому плані. Вони залишаються зашифрованими, доки індекс їх не прочитає.",
    "debugSettings.prefetchPages": "Сторінок в очікуванні",
    "debugSettings.prefetchSize": "Розмір",
    "debugSettings.prefetchRooms": "Кімнати",
    "debugSettings.prefetchLastRun": "Останній запуск",
    "debugSettings.prefetchLastResult": "Останній результат",
    "debugSettings.prefetchLastError": "Остання помилка",
    "debugSettings.prefetchRefresh": "Оновити",
    "debugSettings.searchIndexAborted": "Скасовано.",
    "debugSettings.searchIndexUnavailable":
        "Зупинено: індекс не працює на цьому пристрої.",
    "debugSettings.searchIndexDisabled":
        "Спочатку увімкніть індексацію зашифрованих кімнат у налаштуваннях приватності.",
    "debugSettings.searchIndexNotRunning":
        "Індекс зараз не працює. Він запуститься, коли застосунок завантажиться.",
    "debugSettings.indexSyncSessions": "Сеанси",
    "debugSettings.indexSyncAsked": "Запитано",
    "debugSettings.indexSyncRoomsMissing": "Кімнати з прогалинами",
    "debugSettings.indexSyncRequestsReceived": "Отримано запитів",
    "debugSettings.indexSyncChunks": "Фрагменти",
    "debugSettings.indexSyncMerged": "Об'єднано записів",
    "debugSettings.indexSyncRedactions": "Синхронізовано вилучень",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Показувати в журналі чату кожну подію стрічки Matrix.",
    "debugSettings.ignoreCodecSupport":
        "Ігнорувати повідомлену підтримку кодеків",
    "debugSettings.ignoreCodecSupportHint":
        "Надсилати обраний кодек, навіть якщо інші його не відтворять",
    "debugSettings.h264ProfileFix": "Виправлення профілю H.264 на GPU",
    "debugSettings.h264ProfileFixHint":
        "Лишати H.264 на GPU, якщо сервер просить Constrained Baseline",
    "debugSettings.voiceProcessing": "Обробка голосу",
    "debugSettings.pauseGate": "Шумова брама для пауз",
    "debugSettings.pauseGateHint":
        "Паузи тихіші на 20 дБ. Може зрізати тихий початок слів.",
    "debugSettings.noiseAttenuationLimit": "Межа видалення шуму: {value} дБ",
    "debugSettings.noiseAttenuationLimitHint":
        "Для DeepFilterNet3 і DPDFNet. 100 без обмежень (типово {value}).",
    "debugSettings.soundboardInterval": "Інтервал саундборду: {value} мс",
    "debugSettings.soundboardIntervalHint":
        "Частіші звуки однієї людини ігноруються (типово 250)",
    "debugSettings.syncStatus": "Стан синхронізації",
    "debugSettings.clientLogs": "Журнали клієнта",
    "debugSettings.clientLogsHint":
        "Усе, що застосунок записав з моменту запуску, без токенів, паролів і ключів. Надішліть це, коли повідомляєте про помилку.",
    "debugSettings.copyLogs": "Копіювати журнали",
    "debugSettings.saveLogs": "Зберегти журнали",
    "debugSettings.clientLogsCopyFailed": "Не вдалося скопіювати журнали",
    "debugSettings.clientLogsSaveFailed": "Не вдалося зберегти журнали",
    "debugSettings.webViewDebugging": "Налагодження WebView",
    "debugSettings.webViewDebuggingHint":
        "Налагодження по USB через chrome://inspect. Зберігається після перезапуску.",
    "debugSettings.syncLog": "Журнал синхронізації",
    "debugSettings.syncLogEmpty":
        "Поки що нічого не записано. Тут з’являтимуться перезапуски, невдалі запити та скидання стрічки.",
    "debugSettings.refresh": "Оновити",
    "debugSettings.copied": "Скопійовано",
    "debugSettings.startupTiming": "Час запуску",
    "debugSettings.startupTimingHint":
        "Час від завантаження сторінки до кожного кроку запуску. Скопіюйте, щоб поділитися.",
    "debugSettings.startupTimingEmpty": "Кроки запуску ще не записано.",
    "debugSettings.startupTimingRow": "+{dt} мс (о {at} мс)",
    "debugSettings.copyTiming": "Копіювати час",
    "debugSettings.useSlidingSync": "Використовувати sliding sync",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Експериментально. Після зміни застосунок перезавантажиться.",
    "debugSettings.pushStatus": "Стан Push",
    "debugSettings.lastError": "Остання помилка: {lastError}",
    "debugSettings.runDiagnostics": "Запустити діагностику",
    "debugSettings.homeserverPushers": "Pusher-и домашнього сервера",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "Домашній сервер не має зареєстрованих pusher-ів для цього облікового запису.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "Один із pusher-ів відповідає налаштованому URL шлюзу.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "Жоден pusher не відповідає налаштованому URL шлюзу.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(немає)",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(відсутнє)",
    "debugSettings.vapidKey": "Ключ VAPID: {value}",
    "debugSettings.permission": "дозвіл: {permission}",
    "debugSettings.subscription": "підписка: {value}",
    "debugSettings.notFound": "не знайдено",
    "debugSettings.homeserverPusher": "pusher домашнього сервера: {value}",
    "debugSettings.error": "помилка: {error}",
    "debugSettings.gatewaySygnalFirebase": "Шлюз (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Шлюз доступний",
    "debugSettings.gatewayNotReachable": "Шлюз недоступний",
    "debugSettings.nativeSessionPushEnrichment":
        "Нативний сеанс (збагачення push)",
    "debugSettings.homeserver": "домашній сервер: {value}",
    "debugSettings.user": "користувач: {value}",
    "debugSettings.device": "пристрій: {value}",
    "debugSettings.accessToken": "токен доступу: {value}",
    "debugSettings.hideMessageText": "приховувати текст повідомлень: {value}",
    "debugSettings.notificationRulesServer": "Правила сповіщень (сервер)",
    "debugSettings.syncMode": "Режим синхронізації",
    "debugSettings.slidingSyncMsc4186": "Sliding sync (MSC4186)",
    "debugSettings.classicSyncV2": "Класичний /sync (v2)",
    "debugSettings.syncState": "Стан синхронізації",
    "debugSettings.fallback": "Резервний режим",
    "debugSettings.slidingSyncEndpoint": "Кінцева точка sliding sync",
    "debugSettings.joinedRoomsLoaded":
        "Завантажено кімнат, до яких ви приєдналися",
    "debugSettings.roomListWindow": "Вікно списку кімнат",
    "debugSettings.of": "{requested} з {total}",
    "debugSettings.platform": "Платформа",
    "debugSettings.webOrDesktop": "Веб/настільна версія",
    "debugSettings.nativeCapacitor": "Нативна (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push увімкнено в збірці",
    "debugSettings.yes": "Так",
    "debugSettings.no": "Ні",
    "debugSettings.hideUpdatePrompts": "Приховувати сповіщення про оновлення",
    "debugSettings.hideUpdatePromptsHint":
        "Без банерів. Автооновлення й далі встановлюються.",
    "debugSettings.gatewayUrl": "URL шлюзу",
    "debugSettings.appId2": "ID застосунку",
    "debugSettings.notificationPermission": "Дозвіл на сповіщення",
    "debugSettings.fcmToken": "Токен FCM",
    "debugSettings.pushProvider": "Постачальник push",
    "debugSettings.unifiedPushDistributor": "Дистриб’ютор UnifiedPush",
    "debugSettings.unifiedPushEndpoint": "Кінцева точка UnifiedPush",
    "debugSettings.unifiedPushGateway": "Шлюз UnifiedPush",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher зареєстровано в цьому сеансі",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Не вдалося отримати pusher-и з домашнього сервера.",
    "debugSettings.set": "задано",
    "debugSettings.active": "активне",
    "debugSettings.allNotificationsMasterRule":
        "Усі сповіщення (головне правило)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Пошук емодзі…",
    "emojiPicker.searchEmoji2": "Пошук емодзі",
    "emojiPicker.myEmojis": "Мої емодзі",
    "emojiPicker.custom": "Власні",
    "emojiPicker.standard": "Стандартні",
    "emojiPicker.myEmojis2": "Мої емодзі",
    "emojiPicker.recentlyUsed": "Нещодавно використані",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Закрити",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Розширений профіль",
    "extendedProfileDebug.fetchFromServer": "Отримати із сервера",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "Цей сервер не підтримує розширених профілів.",
    "extendedProfileDebug.noneOrTheServerRefused": "немає, або сервер відмовив",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Присутність (GET /presence, прямо із сервера): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "не оголошено (без обмежень)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Правила сервера для полів (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "Не вдалося отримати профіль",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Не вдалося скопіювати до буфера обміну",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Призупинити",
    "flashEmbed.resize": "Змінити розмір програвача",
    "flashEmbed.resizeHint":
        "Перетягніть або скористайтеся стрілками, щоб змінити розмір. Двічі клацніть, щоб скинути.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Переслати повідомлення",
    "forwardMessageDialog.directMessage": "Особисті повідомлення",
    "forwardMessageDialog.searchRooms": "Пошук кімнат",
    "forwardMessageDialog.noJoinedRoomsFound":
        "Кімнат, до яких ви приєдналися, не знайдено",
    "forwardMessageDialog.forwarding": "Пересилання…",
    "forwardMessageDialog.forward": "Переслати",
    "forwardMessageDialog.failedToForwardMessage":
        "Не вдалося переслати повідомлення",
    "forwardMessageDialog.all": "Усі",
    "forwardMessageDialog.forwardedTo": "Переслано: {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Переслано в # чат} few {Переслано в # чати} many {Переслано в # чатів} other {Переслано в # чату}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Комп’ютер",
    "proxySettings.network": "Мережа",
    "proxySettings.proxy": "Проксі",
    "proxySettings.modeSystem": "Використовувати системні налаштування",
    "proxySettings.modeDirect": "Без проксі",
    "proxySettings.modeManual": "Вручну",
    "proxySettings.modePac": "Автоматичне налаштування (PAC)",
    "proxySettings.launchFlagsInUse": "Використані прапорці запуску:",
    "proxySettings.server": "Проксі-сервер",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// або https:// з хостом і портом. Tor зазвичай має адресу socks5://127.0.0.1:9050.",
    "proxySettings.username": "Ім'я користувача (необов'язково)",
    "proxySettings.password": "Пароль (необов'язково)",
    "proxySettings.isolate": "Окремі ланцюги Tor для кожного облікового запису",
    "proxySettings.isolateHint":
        "Підключається до проксі SOCKS5 з випадковими обліковими даними для кожного облікового запису й сервера, щоб Tor використовував для них різні ланцюги. Замінює ім'я користувача та пароль.",
    "proxySettings.isolateUpdate":
        "Оновіть застосунок для повного розділення: доти фонові запити інших ваших облікових записів на тому самому домашньому сервері все ще можуть іти спільним ланцюгом.",
    "proxySettings.bypass": "Не використовувати проксі для",
    "proxySettings.pacUrl": "URL файлу PAC",
    "proxySettings.calls": "Виклики",
    "proxySettings.callsDefault": "Типово (UDP напряму, TCP через проксі)",
    "proxySettings.callsDirect": "Підключатися до серверів викликів напряму",
    "proxySettings.callsProxy": "Лише через проксі",
    "proxySettings.callsDefaultHint":
        "Через проксі UDP немає, тож звук виклику зазвичай іде напряму й проходить через проксі, лише коли виклик має перейти на TCP.",
    "proxySettings.callsDirectHint":
        "Увесь виклик оминає проксі: приєднання, з’єднання із сервером викликів, а також звук і відео через UDP чи TCP. Усе інше все одно використовує проксі. Сервери викликів бачать вашу IP-адресу.",
    "proxySettings.callsProxyHint":
        "Жодних прямих з’єднань, і сервери викликів ніколи не бачать вашої IP-адреси: виклики йдуть через проксі до TURN-ретранслятора сервера викликів через TCP або TLS. Якщо сервер не пропонує TURN-ретранслятора, виклики не з’єднуватимуться. Очікуйте більшої затримки.",
    "proxySettings.callsDirectUnavailable":
        "Виклики не можуть оминати системні налаштування проксі. Щоб це працювало, задайте проксі тут (Вручну або PAC).",
    "proxySettings.callsDirectUnavailableManual":
        "Виклики не можуть оминати системні налаштування проксі. Щоб це працювало, задайте проксі тут (Вручну).",
    "proxySettings.androidBackgroundHint":
        "Сповіщення та швидкі відповіді завантажуються поза WebView і працюють лише через проксі socks5:// або http://.",
    "proxySettings.unsupported":
        "Ця версія Android System WebView не вміє задавати проксі. Оновіть її в Play Маркеті.",
    "proxySettings.callsDirectAddresses": "Надсилається напряму:",
    "proxySettings.save": "Зберегти",
    "proxySettings.saved": "Збережено",
    "proxySettings.applyFailed": "Не вдалося застосувати: {error}",
    "generalSettings.minimiseToTrayOnClose": "Згортати в трей під час закриття",
    "generalSettings.keepZamRunningInTheSystem":
        "Лишати Zam у треї замість виходу",
    "generalSettings.runAtStartup": "Запускати разом із системою",
    "generalSettings.startZamWhenYouLogIn":
        "Запускати Zam, коли ви входите на комп’ютер.",
    "generalSettings.runAtStartupFailed": "Ваша система цього не дозволила.",
    "generalSettings.startMinimized": "Запускати згорнутим у трей",
    "generalSettings.startMinimizedDesc":
        "Під час запуску разом із системою Zam відкривається в системному треї.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "На цій платформі немає загальних налаштувань.",

    // src/lib/components/settings/RichPresenceSettings.svelte
    "richPresence.heading": "Розширена присутність",
    "richPresence.share": "Ділитися тим, що ви робите",
    "richPresence.shareHint":
        "Із програм на цьому комп’ютері. Нижче їх можна вимкнути окремо.",
    "richPresence.arrpc": "Застосунки, що використовують Discord Rich Presence",
    "richPresence.arrpcHint": "Найкраще працює, коли Discord закрито",
    "richPresence.scan": "Виявляти ігри",
    "richPresence.scanHint": "Перевіряє запущені програми кожні кілька секунд",
    "richPresence.scanNeedsPermission":
        "Пісочниця Flatpak не бачить інших програм. Щоб дозволити Zam шукати ігри, виконайте цю команду, а потім перезапустіть Zam:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Не вдалося шукати ігри: {error}",
    "richPresence.media": "Повідомляти про відтворення медіа",
    "richPresence.mediaHint":
        "Музика й відео. Нижче плеєри можна вимкнути окремо.",
    "richPresence.mediaFailed":
        "Не вдалося прочитати відтворення медіа: {error}",
    "richPresence.socket": "Також слухає на {path}.",
    "richPresence.arrpcNeedsShare": "Спершу ввімкніть поширення.",
    "richPresence.listening": "Очікування застосунків на порту {port}.",
    "richPresence.listenFailed": "Не вдалося почати слухати: {error}",
    "richPresence.arrpcFailed": "Не вдалося запустити arRPC: {error}",
    "richPresence.hostNeedsPermission":
        "Пісочниця Flatpak не може керувати іншими програмами. Щоб дозволити Zam це робити, виконайте цю команду, а потім перезапустіть Zam:",
    "richPresence.fake": "Прикидатися, що Discord запущено",
    "richPresence.fakeHint":
        "Деякі програми діляться, лише якщо Discord запущено",
    "richPresence.fakeFailed": "Не вдалося запустити: {error}",
    "richPresence.discordFirst":
        "Discord запустився раніше за Zam, тому застосунки звітують до Discord, а Zam їх не бачить.",
    "richPresence.restartDiscord": "Перезапустити Discord",
    "richPresence.restartDiscordTitle": "Перезапустити Discord?",
    "richPresence.restartDiscordBody":
        "Discord закриється й відкриється знову, що перерве будь-який виклик чи трансляцію, в яких ви перебуваєте. Zam посяде перше місце, щоб застосунки звітували йому, і передасть те, що вони повідомляють, до Discord.",
    "richPresence.restartDiscordFailed":
        "Не вдалося перезапустити Discord: {error}",
    "richPresence.autoRestart": "Перезапускати Discord автоматично",
    "richPresence.autoRestartHint":
        "Раз за запуск Zam. Перерве дзвінок або стрим у Discord.",
    "richPresence.publishFailed": "Не вдалося оновити ваш профіль.",
    "richPresence.gameList": "Список ігор: {count}, оновлено {when}",
    "richPresence.gameListDownloading": "Завантаження списку ігор із Discord…",
    "richPresence.gameListFailed":
        "Не вдалося завантажити список ігор: {error}",
    "richPresence.addedGames": "Зареєстровані ігри",
    "richPresence.addedGamesHint":
        "Ігри, застосунки та медіапрогравачі, виявлені запущеними, а також програми, які ви додаєте самі. Кожне типово дозволено у вашому профілі; вимкніть те, чого не хочете. Ігри виявляються, лише коли ввімкнено «Виявляти ігри», а медіапрогравачі - лише коли ввімкнено «Повідомляти про відтворення медіа».",
    "richPresence.addGame": "Додати гру",
    "richPresence.pickProgram": "Виберіть запущену програму",
    "richPresence.searchPrograms": "Пошук запущених програм",
    "richPresence.noPrograms": "Запущених програм не знайдено.",
    "richPresence.gameName": "Назва, що показується у вашому профілі",
    "richPresence.refreshPrograms": "Оновити",
    "richPresence.lastPlayed": "Востаннє грали {when}",
    "richPresence.neverPlayed": "Ще не грали",
    "richPresence.apps": "Застосунки",
    "richPresence.noApps":
        "Жоден застосунок ще нічого не повідомив. Ті, що повідомлятимуть, з’являться тут і будуть дозволені, доки ви їх не вимкнете.",
    "richPresence.allowApp": "Дозволити {name}",
    "richPresence.forgetApp": "Забути {name}",
    "richPresence.forget": "Забути",
    "richPresence.viaDiscord": "Гра або Discord Rich Presence",
    "richPresence.viaMatrix": "Застосунок Matrix",
    "richPresence.viaScan": "Сканування процесів",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Медіапрогравач",
    "richPresence.viaPlugin": "Плагін",
    "richPresence.viaWidget": "Віджет Matrix",
    "richPresence.widgetsTitle": "Віджети Matrix",
    "richPresence.widgetsToggle": "Ділитися відкритим віджетом",
    "richPresence.widgetsHint": "Показує назву віджета, але не кімнату",
    "richPresence.widget.details": "Використовує віджет",
    "richPresence.blocked": "Заблоковано",
    "richPresence.allowed": "Дозволено",

    // src/lib/components/ui/RichPresenceCard.svelte
    "richPresenceCard.playing": "Грає в {name}",
    "richPresence.sharingTitle": "Показується у вашому профілі",
    "richPresenceCard.listening": "Слухає {name}",
    "richPresenceCard.elapsed": "минуло {time}",
    "richPresenceCard.remaining": "залишилося {time}",
    "richPresenceCard.openLinkTitle": "Відкрити це посилання?",
    "richPresenceCard.openLinkBody":
        "{name} просить відкрити цю адресу у вашому браузері:",
    "richPresenceCard.openidWarning":
        "Це посилання також містить токен OpenID для вашого облікового запису Matrix. Сайт може використати його, щоб дізнатися ваш ID Matrix і домашній сервер, а також побачить вашу IP-адресу.",
    "richPresenceCard.open": "Відкрити",
    "richPresenceCard.openFailed": "Не вдалося отримати токен OpenID.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Обране заблоковано на цьому пристрої. Розблокуйте його, перш ніж змінювати.",
    "favourites.saveFailed": "Не вдалося зберегти обране. Зміну скасовано.",
    "favourites.lockedHint":
        "Обране заблоковано на цьому пристрої. Введіть ключ відновлення або підтвердіть цей пристрій, щоб переглядати та змінювати його.",
    "favourites.unlock": "Розблокувати",
    "privateData.locked":
        "Приватні дані заблоковані на цьому пристрої. Спочатку розблокуйте шифрування.",
    "privateData.keySaveFailed":
        "Не вдалося зберегти ключ приватних даних у секретному сховищі облікового запису. Спробуємо знову під час наступного розблокування.",
    "privateData.unlockToEncrypt":
        "Щоб зашифрувати улюблені GIF, спершу потрібно підтвердити цей пристрій, щоб інші ваші пристрої могли їх читати. Скористайтеся ключем відновлення або підтвердьте цей пристрій з іншого.",
    "privateData.unlockToDecrypt":
        "Ваші улюблені GIF зашифровані. Щоб читати їх на цьому пристрої, отримайте ключ з іншого свого пристрою або введіть ключ відновлення.",
    "settingsSearch.encryptFavouriteGifs": "Шифрувати вибрані GIF",
    "privateData.toggleLabel": "Шифрувати вибрані GIF",
    "privateData.toggleHelp": "Іншим пристроям знадобиться ключ відновлення",
    "privateData.offWarning":
        "Після вимкнення вибрані GIF знову стануть доступними для читання домашньому серверу.",
    "privateData.turnOff": "Вимкнути шифрування",
    "privateData.enableFailed":
        "Не вдалося зашифрувати вибрані GIF. Нічого не змінено.",
    "privateData.disableFailed":
        "Не вдалося вимкнути шифрування вибраних GIF. Нічого не змінено.",
    "gifPicker.searchFavourites": "Пошук у вибраному…",
    "gifPicker.searchKlipy": "Пошук у KLIPY…",
    "gifPicker.searchTenor": "Пошук у Tenor…",
    "gifPicker.searchFavourites2": "Пошук у вибраному",
    "gifPicker.searchGifs": "Пошук GIF",
    "gifPicker.gifResults": "Результати GIF",
    "gifPicker.noFavouriteGifsYetStarA":
        "Улюблених GIF ще немає. Позначте GIF зірочкою, щоб зберегти його тут.",
    "gifPicker.favourites": "Вибране",
    "gifPicker.gifTagged": "GIF з тегами {join}",
    "gifPicker.favouriteGif": "Улюблений GIF {value}",
    "gifPicker.editTags": "Редагувати теги",
    "gifPicker.catFunny": "кіт, смішне",
    "gifPicker.commaSeparatedEnterToSave": "Через кому · Enter, щоб зберегти",
    "gifPicker.trending": "Популярне",
    "gifPicker.gifResult": "Результат GIF {value}",
    "gifPicker.favourite": "Додати до вибраного",
    "gifPicker.poweredByKlipy": "Працює на KLIPY",
    "gifPicker.searchGifsOn": "Шукати GIF на",
    "gifPicker.poweredByTenor": "Працює на Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Додати зображення",
    "imagePackEditor.newPack": "Новий набір",
    "imagePackEditor.packName": "Назва набору",
    "imagePackEditor.shortcode": "короткий код",
    "imagePackEditor.useAsEmoji": "Використовувати як емодзі",
    "imagePackEditor.useAsSticker": "Використовувати як стікер",
    "imagePackEditor.inheritedFrom": "Успадковано від {sourceName}",
    "imagePackEditor.sticker": "Стікер",
    "imagePackEditor.removeImage": "Вилучити зображення",
    "imagePackEditor.noCustomImages": "Власних зображень немає",
    "imagePackEditor.emotes": "{value}: емодзі",
    "imagePackEditor.room": "Кімната",
    "imagePackEditor.chooseAtLeastOneUsage":
        "Виберіть принаймні одне призначення.",
    "imagePackEditor.enterAPackName": "Введіть назву набору.",
    "imagePackEditor.uploadFailed": "Не вдалося вивантажити",
    "imagePackEditor.failedToUpdateUsage": "Не вдалося оновити призначення",
    "imagePackEditor.failedToRemoveImage": "Не вдалося вилучити зображення",
    "imagePackEditor.failedToUpdatePack": "Не вдалося оновити набір",
    "imagePackEditor.addToMine": "Додати до моїх",
    "imagePackEditor.addAllToMyPack":
        "Скопіювати всі зображення цього набору у власний набір",
    "imagePackEditor.addImageToMyPack":
        "Скопіювати це зображення у власний набір",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {Додано # зображення до вашого набору.} few {Додано # зображення до вашого набору.} many {Додано # зображень до вашого набору.} other {Додано # зображення до вашого набору.}}",
    "imagePackEditor.alreadyInYourPack": "Уже у вашому наборі.",
    "imagePackEditor.editDetails": "Редагувати подробиці",
    "imagePackEditor.deletePack": "Видалити набір",
    "imagePackEditor.removeImageDetail":
        "Зображення зникне в усіх, хто використовує цей набір. У вже надісланих повідомленнях воно залишиться.",
    "imagePackEditor.deletePackDetail":
        "Набір і всі його зображення буде видалено.",
    "imagePackEditor.useInAllRooms": "Використовувати в усіх моїх кімнатах",
    "imagePackEditor.useInAllRoomsHint":
        "Його емодзі та стікери з’являються скрізь, де ви спілкуєтеся.",
    "imagePackEditor.attribution": "Авторство: {value}",
    "imagePackEditor.attributionPlaceholder":
        "Авторство / подяка (необов’язково)",
    "imagePackEditor.uploadPackAvatar": "Вивантажити піктограму набору",
    "imagePackEditor.removePackAvatar": "Вилучити піктограму",
    "imagePackEditor.avatarReady":
        "Піктограму вивантажено, збережіть, щоб застосувати.",
    "sharedPackSettings.yourPackDetails": "Подробиці вашого набору",
    "sharedPackSettings.enabledEverywhere": "Набори, ввімкнені в усіх кімнатах",
    "sharedPackSettings.enabledEverywhereHint":
        "Набори з кімнат, у яких ви перебуваєте, можна використовувати в кожній кімнаті, а не лише в тій, якій вони належать. Якщо надіслати емодзі, ввівши його :назву:, його набір увімкнеться.",
    "sharedPackSettings.autoEnabled":
        "Набір увімкнено в усіх ваших кімнатах: {name}",
    "sharedPackSettings.undo": "Скасувати",
    "sharedPackSettings.availableInYourRooms": "Набори у ваших кімнатах",
    "sharedPackSettings.searchPacks": "Пошук наборів",
    "sharedPackSettings.noPacksFound": "Наборів не знайдено",
    "sharedPackSettings.noneEnabled":
        "Немає наборів, ввімкнених в усіх кімнатах",
    "sharedPackSettings.enable": "Використовувати скрізь",
    "sharedPackSettings.disable": "Не використовувати скрізь",
    "sharedPackSettings.remove": "Вилучити",
    "sharedPackSettings.unavailable":
        "Недоступно: ви більше не перебуваєте в {room} або набір було вилучено",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# зображення} few {# зображення} many {# зображень} other {# зображення}}",
    "sharedPackSettings.failedToSave": "Не вдалося зберегти",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Скринька",
    "inboxPanel.noPendingInvites": "Немає запрошень в очікуванні",
    "inboxPanel.roomInvitesWillAppearHere":
        "Запрошення до кімнат з’являтимуться тут.",
    "inboxPanel.pendingInvites": "Запрошень в очікуванні: {length}",
    "inboxPanel.invitedBy": "Запросив(-ла) {sender}",
    "inboxPanel.invitedYou": "Запрошує {sender}",
    "inboxPanel.ignore": "Ігнорувати",
    "inboxPanel.accept": "Прийняти",
    "inboxPanel.pendingJoinRequests":
        "Запитів на приєднання в очікуванні: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "Ви попросили приєднатися - очікування, поки хтось вас впустить.",
    "inboxPanel.cancelRequest": "Скасувати запит",
    "inboxPanel.failedToAcceptInvite": "Не вдалося прийняти запрошення",
    "inboxPanel.failedToRejectInvite": "Не вдалося відхилити запрошення",
    "inboxPanel.failedToCancelJoinRequest":
        "Не вдалося скасувати запит на приєднання",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Вхідний виклик",
    "incomingCallCard.declineCallFrom": "Відхилити виклик від {name}",
    "incomingCallCard.accept": "Прийняти",
    "incomingCallCard.acceptCallFrom": "Прийняти виклик від {name}",
    "incomingCallCard.unknown": "Невідомо",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Запросити людей до",
    "invitePanel.invited": "Запрошено",
    "invitePanel.failed": "Не вдалося",
    "invitePanel.inviteByEmail": "Запросити електронною поштою",
    "invitePanel.nameExampleCom": "name@example.com",
    "invitePanel.inviting": "Запрошення…",
    "invitePanel.invite": "Запросити",
    "invitePanel.invite2": "Запросити: {length}",
    "invitePanel.enterAValidEmailAddress":
        "Введіть дійсну адресу електронної пошти.",
    "invitePanel.couldNotSendTheEmailInvite":
        "Не вдалося надіслати запрошення електронною поштою",
    "invitePanel.couldNotSendTheInvite": "Не вдалося надіслати запрошення",
    "invitePanel.sharesHistory":
        "Запрошені вами люди, можливо, зможуть читати попередні повідомлення, зокрема зашифровані.",
    "invitePanel.thisRoom": "цієї кімнати",
    "invitePanel.thisSpace": "цього простору",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Приєднатися до цієї кімнати?",
    "joinConsentDialog.youClickedALinkTo": "Ви клацнули посилання на",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". Приєднання відкриває ваш ID Matrix усім у кімнаті й додає її до вашого списку кімнат.",
    "joinConsentDialog.thisOpensRoom": "Це відкриває кімнату",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Попередження: це посилання вказує на інший сервер, ніж кімната, на яку воно веде. Продовжуйте, лише якщо довіряєте відправникові.",
    "joinConsentDialog.joinRoom": "Приєднатися до кімнати",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Закрити перегляд ({mediaNoun})",
    "lightbox.viewer": "Перегляд: {MediaNoun}{value}",
    "lightbox.jumpToMessage": "Перейти до повідомлення",
    "lightbox.download": "Завантажити",
    "lightbox.previous": "Попереднє",
    "lightbox.previous2": "Попереднє ({mediaNoun})",
    "lightbox.next": "Наступне",
    "lightbox.next2": "Наступне ({mediaNoun})",
    "lightbox.couldNotLoadThisVideoUse":
        "Не вдалося завантажити це відео. Скористайтеся кнопкою «Завантажити», щоб зберегти його.",
    "lightbox.video": "Відео",
    "lightbox.image": "Зображення",
    "lightbox.videoNoun": "відео",
    "lightbox.imageNoun": "зображення",
    "lightbox.zoomIn": "Збільшити",
    "lightbox.zoomOut": "Зменшити",
    "lightbox.zoomReset": "Скинути масштаб",
    "lightbox.fitToScreen": "За розміром екрана",
    "lightbox.actualSize": "Справжній розмір",
    "messagesMediaSettings.fitImagesToScreen":
        "Розтягувати зображення на екран",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Збільшувати малі зображення під час перегляду",
    "messagesMediaSettings.blurredPreviews": "Розмитий попередній перегляд",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Показувати розмиту версію зображення, поки воно завантажується, якщо застосунок відправника її додав.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "Відео YouTube",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Завантаження звертається до сайту, на якому це розміщено, і розкриває вашу IP-адресу",
    "linkPreview.loadPreviewMedia": "Завантажити медіа для перегляду",
    "linkPreview.playVideo": "Відтворити відео",
    "linkPreview.showPostFrom": "Показати допис із {site}",
    "linkPreview.replyingTo": "У відповідь",
    "linkPreview.showMore": "Показати більше",
    "linkPreview.showLess": "Згорнути",
    "linkPreview.translatedFrom": "Перекладено з мови: {language}",
    "linkPreview.showOriginal": "Показати оригінал",
    "linkPreview.showTranslation": "Показати переклад",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} голос} few {{votes} голоси} many {{votes} голосів} other {{votes} голосу}}",
    "linkPreview.pollFinal": "Остаточні результати",
    "linkPreview.pollEnds": "Завершиться {date}",
    "linkPreview.quoteUnavailable": "Цей допис недоступний.",
    "linkPreview.communityNote": "Читачі додали контекст",
    "linkPreview.repostCount":
        "{count, plural, one {# репост} few {# репости} many {# репостів} other {# репосту}}",
    "linkPreview.likeCount":
        "{count, plural, one {# вподобання} few {# вподобання} many {# вподобань} other {# вподобання}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Відкрити карту",
    "liveLocationBanner.sharingLiveLocation":
        "Ви ділитеся місцеперебуванням наживо",
    "liveLocationBanner.lastUpdatedAt":
        " · останнє оновлення о {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Карта",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} ділиться місцеперебуванням наживо",
    "liveLocationBanner.peopleSharingLiveLocation":
        "Людей, що діляться місцеперебуванням наживо: {length}",
    "liveLocationBanner.viewMap": "Переглянути карту",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Назад",
    "liveLocationMapView.liveLocation": "Місцеперебування наживо",
    "liveLocationMapView.recenter": "Центрувати",
    "liveLocationMapView.waitingForALocationFix":
        "Очікування визначення місцеперебування…",
    "liveLocationMapView.sharingLiveLocation":
        "Ви ділитеся місцеперебуванням наживо",
    "liveLocationMapView.lastUpdatedAt":
        "останнє оновлення о {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "У цій кімнаті немає активних трансляцій місцеперебування.",
    "liveLocationMapView.you": "Ви",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Вхід",
    "loginView.register": "Реєстрація",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Додати обліковий запис",
    "loginView.welcomeBack": "З поверненням!",
    "loginView.signInWithAnotherMatrixAccount":
        "Увійти з іншим обліковим записом Matrix",
    "loginView.signInToYourMatrixAccount":
        "Увійдіть у свій обліковий запис Matrix",
    "loginView.createAnAccount": "Створити обліковий запис",
    "loginView.registerOnAMatrixHomeserver":
        "Зареєструватися на домашньому сервері Matrix",
    "loginView.homeserver": "Домашній сервер",
    "loginView.username": "Ім’я користувача",
    "loginView.password": "Пароль",
    "loginView.showPassword": "Показати пароль",
    "loginView.registrationToken": "Токен реєстрації",
    "loginView.ifRequired": "(якщо потрібен)",
    "loginView.leaveBlankIfNotRequired": "Залиште порожнім, якщо не потрібен",
    "loginView.useSlidingSync": "Використовувати sliding sync",
    "loginView.fasterStartupOnServersThatSupport":
        "Швидший запуск на серверах, що це підтримують.",
    "loginView.pleaseWait": "Зачекайте…",
    "loginView.logIn": "Увійти",
    "loginView.createAccount": "Створити обліковий запис",
    "loginView.donTHaveAnAccount": "Немає облікового запису?",
    "loginView.alreadyHaveAnAccount": "Уже маєте обліковий запис?",
    "loginView.signIn2": "Увійти",
    "loginView.backTo": "← Назад до {activeUserId}",
    "loginView.orContinueAs": "Або продовжити як",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Ваші облікові дані надсилаються безпосередньо вашому домашньому серверу й не зберігаються цим застосунком за межами вашого пристрою.",
    "loginView.loggingIn": "Вхід…",
    "loginView.loginFailedCheckYourCredentials":
        "Не вдалося увійти. Перевірте свої облікові дані.",
    "loginView.creatingAccount": "Створення облікового запису…",
    "loginView.registrationFailed": "Не вдалося зареєструватися.",
    "loginView.or": "або",
    "loginView.continueWithSso": "Продовжити через SSO",
    "loginView.continueWith": "Продовжити через {name}",
    "loginView.redirectingToSso":
        "Перенаправлення до вашого постачальника входу…",
    "loginView.finishSsoInBrowser":
        "Завершіть вхід у браузері, а потім поверніться сюди.",
    "loginView.ssoCouldNotBeVerified":
        "Не вдалося перевірити єдиний вхід. Спробуйте ще раз.",
    "loginView.ssoFailed": "Єдиний вхід не вдався.",
    "loginView.continue": "Продовжити",
    "loginView.signInOnProviderPage":
        "Ви увійдете на власній сторінці вашого домашнього сервера, а потім повернетеся сюди.",
    "loginView.oauthCancelled": "Вхід скасовано.",
    "loginView.oauthDenied": "Постачальник входу відхилив запит: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "Не вдалося перевірити вхід. Спробуйте ще раз.",
    "loginView.oauthFailed": "Не вдалося увійти. Спробуйте ще раз.",
    "loginView.oauthRegistrationRefused":
        "Цей сервер не дозволив Zam зареєструватися для входу.",
    "loginView.oauthRegistrationRefusedFallback":
        "Цей сервер не дозволив Zam зареєструватися для входу. Скористайтеся одним з інших варіантів нижче.",
    "loginView.oauthRegistrationRefusedReason": "Сервер відповів: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam не вдалося зв'язатися із сервером для реєстрації входу. Перевірте з'єднання і спробуйте ще раз.",
    "loginView.checkingServer": "Перевірка сервера…",
    "loginView.homeserverHint": "Частина після двокрапки в @you:server.",
    "loginView.homeserverHintRegister":
        "Ваш обліковий запис розміщуватиметься на цьому сервері. Не знаєте, який вибрати? matrix.org безкоштовний і відкритий для всіх.",
    "loginView.oauthLoginExplainer":
        "{server} виконує вхід на власній сторінці облікового запису. Zam відкриває її, і ви одразу повертаєтеся сюди вже з виконаним входом.",
    "loginView.oauthRegisterExplainer":
        "{server} створює нові облікові записи на власній сторінці облікового запису. Zam відкриває її; виберіть там ім’я користувача й пароль, і ви одразу повернетеся сюди вже з виконаним входом.",
    "loginView.continueTo": "Продовжити на {host}",
    "loginView.createAccountOn": "Створити обліковий запис на {server}",
    "loginView.advancedOptions": "Додаткові параметри",

    // src/lib/components/layout/EncryptionSetupDialog.svelte
    "encryptionSetup.setupTitle": "Захистіть свої повідомлення",
    "encryptionSetup.setupBody":
        "Ваші приватні чати захищено наскрізним шифруванням. Налаштуйте відновлення, щоб читати їх на будь-якому пристрої, на якому ви входитимете пізніше, навіть якщо втратите цей. Це займе кілька секунд.",
    "encryptionSetup.passwordBody":
        "Введіть пароль свого облікового запису, щоб підтвердити, що це ви.",
    "encryptionSetup.setUp": "Налаштувати відновлення",
    "encryptionSetup.later": "Не зараз",
    "encryptionSetup.saveKeyTitle": "Збережіть свій ключ відновлення",
    "encryptionSetup.saveKeyBody":
        "Цей ключ розблоковує ваші зашифровані повідомлення на новому пристрої. Він показується лише один раз: збережіть його в менеджері паролів або завантажте. Без нього втрата пристрою може означати втрату повідомлень.",
    "encryptionSetup.downloadKey": "Завантажити",
    "encryptionSetup.keyFileHeader": "Ключ відновлення Zam для {userId}",
    "encryptionSetup.doneTitle": "Усе готово",
    "encryptionSetup.doneBody":
        "Шифрування на цьому пристрої налаштовано. Ваші повідомлення та історія з інших пристроїв доступні тут.",
    "encryptionSetup.confirmTitle": "Підтвердьте, що це ви",
    "encryptionSetup.confirmBody":
        "Цей обліковий запис уже використовує шифрування. Підтвердьте цей новий пристрій, щоб він міг читати ваші зашифровані повідомлення та історію.",
    "encryptionSetup.useAnotherDevice": "Використати інший пристрій",
    "encryptionSetup.useRecoveryKey": "Використати ключ відновлення",
    "encryptionSetup.verifyInsteadHint":
        "Підтвердження цього пристрою з того, де ви вже ввійшли, працює без ключа відновлення.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "Жоден пристрій не відповів. Відкрийте Zam на пристрої, де це вже працює, і спробуйте знову.",
    "encryptionSetup.fromOtherDeviceNone":
        "Немає іншого підтвердженого пристрою, який можна запитати. Скористайтеся ключем відновлення.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Тримайте Zam відкритим на пристрої, де це вже працює. Він надішле ключ сам; нічого підтверджувати не потрібно.",
    "encryptionSetup.fromOtherDeviceTitle": "Запит до інших пристроїв",
    "encryptionSetup.fromOtherDevice": "Отримати з іншого пристрою",
    "encryptionSetup.anotherDeviceHint":
        "Інший пристрій - це той, на якому ви вже ввійшли, наприклад застосунок Zam або Element на телефоні. Він покаже запит, який потрібно схвалити.",
    "encryptionSetup.recoveryKeyHint":
        "Ваш ключ відновлення починається з «EsT». Ви зберегли його під час першого налаштування шифрування.",
    "encryptionSetup.cantConfirm":
        "Втратили ключ відновлення та інші пристрої?",
    "encryptionSetup.enterKeyTitle": "Введіть свій ключ відновлення",
    "encryptionSetup.enterKeyBody":
        "Вставте ключ відновлення, який ви зберегли під час налаштування шифрування. Пробіли не мають значення.",
    "encryptionSetup.enterPassphraseBody":
        "Введіть парольну фразу відновлення, яку ви вибрали під час налаштування шифрування.",
    "encryptionSetup.back": "Назад",
    "encryptionSetup.connectBackupTitle": "Відновіть свою історію повідомлень",
    "encryptionSetup.connectBackupBody":
        "Цей пристрій верифіковано, але його ще не підключено до вашої резервної копії зашифрованих повідомлень. Введіть ключ відновлення, щоб відновити історію.",
    "encryptionSetup.checking": "Перевірка вашого шифрування…",
    "encryptionSetup.tryAgain": "Спробувати знову",
    "encryptionSetup.openSecuritySettings": "Відкрити налаштування безпеки",

    // src/lib/matrix/registration.ts
    "registration.cancelled": "Створення облікового запису скасовано.",
    "registration.noSupportedFlow":
        "Цей сервер вимагає крок реєстрації, який Zam не може виконати. Спробуйте створити обліковий запис на власному вебсайті сервера.",
    "registration.stageKeptFailing":
        "Сервер постійно відхиляв крок реєстрації. Спробуйте ще раз.",
    "registration.userInUse": "Це ім’я користувача зайнято. Спробуйте інше.",
    "registration.invalidUsername":
        "Це ім’я користувача не дозволено. Використовуйте малі літери, цифри та . _ = - /",
    "registration.exclusiveUsername":
        "Це ім’я користувача зарезервовано на цьому сервері. Спробуйте інше.",
    "registration.weakPassword":
        "Цей пароль занадто слабкий. Спробуйте довший.",
    "registration.weakPasswordReason": "Цей пароль занадто слабкий: {reason}",
    "registration.emailInUse":
        "Цю адресу електронної пошти вже використовує інший обліковий запис.",
    "registration.emailNotAllowed":
        "Цей сервер не приймає цю адресу електронної пошти.",
    "registration.rateLimited":
        "Забагато спроб. Зачекайте хвилину й спробуйте знову.",
    "registration.stepNotAccepted":
        "Сервер не прийняв цей крок. Спробуйте ще раз.",
    "registration.closed": "Цей сервер не приймає нових облікових записів.",
    "registration.invalidToken":
        "Цей токен реєстрації недійсний. Перевірте його й спробуйте знову.",
    "registration.refused": "Сервер відмовився створити обліковий запис.",
    "registration.refusedReason":
        "Сервер відмовився створити обліковий запис: {reason}",
    "registration.serverUnreachable":
        "Не вдалося зв’язатися із сервером. Перевірте адресу та з’єднання.",
    "registration.usernameLowercase":
        "Імена користувачів мають бути в нижньому регістрі.",
    "registration.usernameCharacters":
        "Використовуйте лише малі літери, цифри та . _ = - /",
    "registration.usernameHint":
        "Виберіть ім’я користувача. За ним вас знаходитимуть.",
    "registration.usernameAvailable": "{userId} вільне",
    "registration.yourAddressWillBe": "Ваша адреса буде {userId}",
    "registration.confirmPassword": "Підтвердьте пароль",
    "registration.passwordsDontMatch": "Паролі не збігаються.",
    "registration.closedOnServer":
        "{server} зараз не приймає нових облікових записів. Виберіть інший сервер, щоб створити обліковий запис.",
    "registration.useOtherServer":
        "Натомість створити обліковий запис на {server}",
    "registration.tokenTitle": "Токен реєстрації",
    "registration.tokenBody":
        "{server} працює лише за запрошеннями. Введіть токен реєстрації, який вам дав адміністратор сервера.",
    "registration.termsTitle": "Прийміть умови сервера",
    "registration.termsBody":
        "{server} просить вас прийняти їх перед створенням облікового запису:",
    "registration.termsAccept": "Я прочитав(-ла) ці умови й приймаю їх",
    "registration.emailTitle": "Підтвердьте свою електронну пошту",
    "registration.emailBody":
        "{server} потребує адреси електронної пошти, щоб створити ваш обліковий запис. Ми надішлемо вам посилання для підтвердження.",
    "registration.emailPlaceholder": "you@example.com",
    "registration.sendEmail": "Надіслати лист",
    "registration.emailSent":
        "Ми надіслали посилання на {email}. Відкрийте його, а потім поверніться й натисніть «Продовжити».",
    "registration.emailNotConfirmed":
        "Електронну пошту ще не підтверджено. Відкрийте посилання з листа, а потім натисніть «Продовжити».",
    "registration.emailConfirmed": "Продовжити",
    "registration.captchaTitle": "Доведіть, що ви не робот",
    "registration.captchaBody":
        "{server} просить вас пройти капчу. Вона відкривається на сторінці сервера; повертайтеся сюди, коли закінчите.",
    "registration.fallbackTitle": "Ще один крок",
    "registration.fallbackBody":
        "{server} просить вас завершити крок на власній сторінці. Повертайтеся сюди, коли закінчите.",
    "registration.openStepPage": "Відкрити сторінку",
    "registration.stepDone": "Готово",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Учасників: {length}",
    "memberList.activeOnly": "Показано лише активних учасників",
    "memberList.creators": "Творців: {length}",
    "memberList.admins": "Адміністраторів: {length}",
    "memberList.admin": "Адміністратор",
    "memberList.moderators": "Модераторів: {length}",
    "memberList.defaultRoleMember": "Учасник",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label} це повідомлення?",
    "messageActionsSheet.messageActions": "Дії з повідомленням",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Відпустіть, щоб прикріпити",
    "messageArea.unreadNotifications": "Непрочитані сповіщення",
    "messageArea.encryptionEnabled": "Шифрування ввімкнено",
    "messageArea.joiningVoiceCall": "Приєднання до голосового виклику…",
    "messageArea.startVoiceCall": "Розпочати голосовий виклик",
    "messageArea.showCall": "Відкрити перегляд виклику",
    "messageArea.searchMessages": "Пошук повідомлень",
    "messageArea.threads": "Гілки",
    "messageArea.toggleThreadsList": "Показати чи сховати список гілок",
    "messageArea.unreadThreadMentions": "Непрочитані згадки в гілках",
    "messageArea.unreadThreads": "Непрочитані гілки",
    "messageArea.pinnedMessages": "Закріплені повідомлення",
    "messageArea.notificationsInbox": "Скринька сповіщень",
    "messageArea.mediaAndFiles": "Медіа та файли",
    "messageArea.toggleMemberList": "Показати чи сховати список учасників",
    "messageArea.more": "Ще",
    "messageArea.moreRoomOptions": "Більше параметрів кімнати",
    "messageArea.messageTimeline": "Стрічка повідомлень",
    "messageArea.welcomeTo": "Ласкаво просимо до #",
    "messageArea.thisIsTheBeginningOfThe": "Це початок історії кімнати #",
    "messageArea.loadingHistory": "Завантаження старіших повідомлень",
    "messageArea.room": ".",
    "messageArea.dmStart": "Це початок вашого особистого листування з {name}.",
    "messageArea.newMessages": "Нові повідомлення",
    "messageArea.unreadSince":
        "{count, plural, one {# нове повідомлення з {since}} few {# нові повідомлення з {since}} many {# нових повідомлень з {since}} other {# нового повідомлення з {since}}}",
    "messageArea.markAsRead": "Позначити як прочитане",
    "messageArea.unreadSinceMany": "{count}+ нових повідомлень з {since}",
    "messageArea.unreadMany": "{count}+ нових повідомлень",
    "messageArea.messageFromABlockedUser":
        "Повідомлення від заблокованого користувача",
    "messageArea.thisRoomHasBeenUpgraded": "Цю кімнату оновлено",
    "messageArea.goToNewRoom": "Перейти до нової кімнати",
    "messageArea.joinNewRoom": "Приєднатися до нової кімнати",
    "messageArea.jumpToPresent": "Перейти до теперішнього",
    "messageArea.searchingForMessage": "Пошук повідомлення…",
    "messageArea.viewingMessageContext": "Перегляд контексту повідомлення",
    "messageArea.returnToLive": "Повернутися до поточних",
    "messageArea.closePanel": "Закрити панель",
    "messageArea.someone": "Хтось",
    "messageArea.pinnedMessagesCount": "Закріплені повідомлення ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Показувати входи",
    "messagesMediaSettings.showJoinEventsDesc":
        "Рядок у стрічці, коли хтось приєднується до кімнати.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Приховувати входи тих, хто не може писати",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "У кімнатах, де писати можуть не всі, рядок з'являється лише для входу тих, хто може.",
    "messagesMediaSettings.showLeaveEvents": "Показувати виходи",
    "messagesMediaSettings.showLeaveEventsDesc":
        "Рядок, коли хтось виходить, його вилучено або заблоковано.",
    "membershipLine.joined": "приєднався до кімнати",
    "membershipLine.left": "вийшов із кімнати",
    "membershipLine.kicked": "вилучено користувачем {actor}",
    "membershipLine.banned": "заблоковано користувачем {actor}",
    "membershipLine.reason": "Причина: {reason}",
    "messagesMediaSettings.pingOnReply": "Сповіщати при відповіді",
    "messagesMediaSettings.pingOnReplyDescription":
        "Відповіді сповіщають автора. Можна змінити для кожної.",
    "messageInput.pingOn": "@ УВІМК",
    "messageInput.pingOff": "@ ВИМК",
    "messageInput.pingOnTitle": "Сповістити автора",
    "messageInput.pingOffTitle": "Не сповіщати автора",
    "messageInput.replyingTo": "Відповідь для {replyTargetName}",
    "messageInput.cancelReplyEsc": "Скасувати відповідь (Esc)",
    "messageInput.editingMessage": "Редагування повідомлення",
    "messageInput.cancelEditEsc": "Скасувати редагування (Esc)",
    "messageInput.editFailed": "Не вдалося зберегти зміни",
    "messageInput.editAttachment": "Редагувати вкладення",
    "messageInput.editAttachment2": "Редагувати вкладення {name}",
    "messageInput.custom": "власні",
    "messageInput.yourEmotes": "Ваші емодзі",
    "messageInput.yourNextMessageWillStartA":
        "Ваше наступне повідомлення розпочне",
    "messageInput.thread": "гілку",
    "messageInput.cancelThreadCreation": "Скасувати створення гілки",
    "messageInput.favouriteGifs": "Улюблені GIF",
    "messageInput.sendMessage": "Надіслати повідомлення",
    "messageInput.isTyping": "{value} друкує…",
    "messageInput.andAreTyping": "{value} і {value2} друкують…",
    "messageInput.andAreTyping2": "{value}, {value2} і {value3} друкують…",
    "messageInput.severalPeopleAreTyping": "Кілька людей друкують…",
    "messageInput.noPermissionToSend":
        "Ви не маєте дозволу надсилати тут повідомлення",
    "messageInput.selectARoomToStartChatting":
        "Виберіть кімнату, щоб почати спілкування",
    "messageInput.replyInThread": "Відповісти в гілці...",
    "messageInput.replyTo": "Відповісти {replyTargetName}...",
    "messageInput.message": "Повідомлення в {roomName}",
    "messageInput.isNotAValidUser": "«{token}» не є дійсним користувачем",
    "messageInput.noRoomSelected": "Кімнату не вибрано",
    "messageInput.isNotInThisRoom": "{userId} немає в цій кімнаті",
    "messageInput.youDonTHavePermissionTo":
        "Ви не маєте дозволу змінювати рівні прав у цій кімнаті",
    "messageInput.unhandledCommand": "Невідома команда: /{name}",
    "messageInput.commandFailed": "Не вдалося виконати команду",
    "messageInput.failedToSend": "Не вдалося надіслати",
    "messageInput.unknownCommandEnterAgain":
        "Невідома команда: /{unknown}. Натисніть Enter ще раз, щоб надіслати її як повідомлення.",
    "messageInput.unknownCommandTapAgain":
        "Невідома команда: /{unknown}. Натисніть «Надіслати» ще раз, щоб надіслати її як повідомлення.",
    "messageInput.sedNoMessage":
        "Тут немає вашого повідомлення для редагування",
    "messageInput.sedNoMatch":
        "«{pattern}» немає у вашому останньому повідомленні",
    "messageInput.sedEmpty":
        "Після цього ваше останнє повідомлення стане порожнім",
    "messageInput.sedFailed":
        "Не вдалося відредагувати ваше останнє повідомлення",
    "messageInput.sendingAttachments":
        "{count, plural, one {Надсилання # вкладення…} few {Надсилання # вкладень…} many {Надсилання # вкладень…} other {Надсилання # вкладення…}}",
    "messageInput.cancelSendingAttachments": "Скасувати надсилання",
    "attachmentSend.failedIn":
        "Вкладення до {room} не надіслано. Вони знову в полі введення цього чату.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "Переглянути профіль",
    "messageItem.jumpToTheRepliedToMessage":
        "Перейти до повідомлення, на яке відповідають:",
    "messageItem.originalMessageNotLoaded":
        "Початкове повідомлення не завантажено",
    "messageItem.originalMessageDeleted": "Початкове повідомлення видалено",
    "messageItem.originalMessageUnavailable":
        "Початкове повідомлення недоступне",
    "messageItem.replyPreviewSticker": "Стікер",
    "messageItem.forwarded": "Переслано",
    "messageItem.forwardedFrom": "Переслано від {name}",
    "messageItem.forwardedEmoteActor": "Відправник",
    "messageItem.requestKeys": "Запитати ключі",
    "messageItem.keysRequested": "Ключі запитано",
    "messageItem.requestKeysHelp":
        "Спробувати знову, перевірити резервну копію ключів і запитати у сеансів відправника ключ до цього повідомлення",
    "messageItem.replyPreviewPoll": "Опитування",
    "messageItem.replyPreviewImage": "Зображення",
    "messageItem.replyPreviewVideo": "Відео",
    "messageItem.replyPreviewAudio": "Аудіо",
    "messageItem.replyPreviewFile": "Файл",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# вкладення} few {# вкладення} many {# вкладень} other {# вкладення}}",
    "messageItem.galleryLabel":
        "Галерея, {n, plural, one {# елемент} few {# елементи} many {# елементів} other {# елемента}}",
    "messageItem.galleryOpenItem": "Відкрити {name}",
    "messageItem.galleryDownload": "Завантажити {name}",
    "messageItem.galleryEmpty": "Порожня галерея",
    "messageItem.edited": "(відредаговано)",
    "messageItem.messageLoading": "Завантаження повідомлення",
    "codeBlock.showMore": "Показати більше",
    "codeBlock.showLess": "Показати менше",
    "messageItem.decryptingImage": "Розшифрування зображення...",
    "messageItem.couldnTDecryptImage": "Не вдалося розшифрувати зображення",
    "messageItem.imageUnavailable": "[Зображення недоступне]",
    "messageItem.imageLoadFailed": "Не вдалося завантажити зображення",
    "messageItem.largeImage": "Завелике для попереднього перегляду.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Усе одно відкрити",
    "messageItem.spoiler": "Спойлер",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Відкрити GIF",
    "messageItem.revealSpoiler": "Показати спойлер",
    "messageItem.decryptingVideo": "Розшифрування відео...",
    "messageItem.couldnTDecryptVideo": "Не вдалося розшифрувати відео",
    "messageItem.couldnTDownloadVideo": "Не вдалося завантажити відео",
    "messageItem.couldnTDownloadImage": "Не вдалося завантажити зображення",
    "messageItem.mediaTooLargeForServer":
        "Завеликий файл для вашого сервера ({size}, ліміт {limit})",
    "messageItem.video": "Відео",
    "messageItem.canTBePlayedHere": "Тут відтворити не вдається",
    "messageItem.playbackFailedClickToRetry":
        "Не вдалося відтворити · Клацніть, щоб повторити",
    "messageItem.clickToPlay": "{videoDuration} · Клацніть, щоб відтворити",
    "messageItem.clickToPlay2": "Клацніть, щоб відтворити",
    "messageItem.audio": "Аудіо",
    "messageItem.kb": "{toFixed} КБ",
    "messageItem.mb": "{toFixed} МБ",
    "mediaProgress.ofTotal": "{loaded} з {total}",
    "messageItem.fileAttachment": "Вкладений файл",
    "messageItem.download": "Завантажити",
    "messageItem.openThread": "Відкрити гілку",
    "messageItem.failedToSend": "Не вдалося надіслати.",
    "sendError.blockedByEarlier":
        "Не надіслано: попереднє повідомлення в цій кімнаті не надіслалося, а повідомлення йдуть по черзі. Спершу повторіть або видаліть його.",
    "sendError.retryAll": "Повторити всі",
    "sendError.retryAllFailed":
        "Не вдалося повторно надіслати повідомлення. Перевірте з’єднання та спробуйте ще раз.",
    "messageItem.waitingOnEarlier":
        "Не надіслано: очікує попереднє ненадіслане повідомлення.",
    "sendError.blockedByPolicyServer":
        "Заблоковано сервером політик цієї кімнати",
    "sendError.blockedByPolicyServerReason":
        "Заблоковано сервером політик цієї кімнати: {reason}",
    "messageItem.retrying": "Повторна спроба…",
    "messageItem.showWhoReadThisMessage":
        "Показати, хто прочитав це повідомлення",
    "messageItem.readThis":
        "{count, plural, one {# людина прочитала це} few {# людини прочитали це} many {# людей прочитали це} other {# людини прочитали це}}",
    "messageItem.readBy": "Прочитали",
    "messageItem.messageActions": "Дії з повідомленням",
    "messageItem.editMessage": "Редагувати повідомлення",
    "messageItem.delete": "Видалити?",
    "messageItem.yesDeleteMessage": "Так, видалити повідомлення",
    "messageItem.yes": "Так",
    "messageItem.noKeepMessage": "Ні, залишити повідомлення",
    "messageItem.no": "Ні",
    "messageItem.deleteMessage": "Видалити повідомлення",
    "messageItem.unpinMessage": "Відкріпити повідомлення",
    "messageItem.pinMessage": "Закріпити повідомлення",
    "messageItem.addReaction": "Додати реакцію",
    "messageItem.quickReact": "Швидка реакція",
    "messageItem.reactWith": "Відреагувати {emoji}",
    "messageItem.couldnTAddReaction": "Не вдалося додати реакцію.",
    "messageItem.reply": "Відповісти",
    "messageItem.replyInThread": "Відповісти в гілці",
    "messageItem.forwardMessage": "Переслати повідомлення",
    "messageItem.moreActions": "Більше дій",
    "messageItem.linkCopied": "Посилання скопійовано!",
    "messageItem.copyMessageLink": "Копіювати посилання на повідомлення",
    "messageItem.linkCopied2": "Посилання скопійовано",
    "messageItem.couldnTDeleteTheMessage": "Не вдалося видалити повідомлення",
    "messageItem.couldnTCopyTheMessageLink":
        "Не вдалося скопіювати посилання на повідомлення",
    "messageItem.failedToUnpinMessage": "Не вдалося відкріпити повідомлення",
    "messageItem.failedToPinMessage": "Не вдалося закріпити повідомлення",
    "messageItem.couldNotOpenTheMatrixLink":
        "Не вдалося відкрити посилання Matrix",
    "messageItem.viewSource": "Переглянути джерело",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Джерело повідомлення",
    "viewSource.decrypted": "Розшифрована подія",
    "viewSource.encrypted": "Початкова (зашифрована) подія",
    "viewSource.copied": "Скопійовано",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Вилучити повідомлення",
    "messageRedactAction.removeThisMessage": "Вилучити це повідомлення?",
    "messageRedactAction.removing": "Вилучення…",
    "messageRedactAction.failedToRemoveMessage":
        "Не вдалося вилучити повідомлення",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Поскаржитися на повідомлення",
    "messageReportAction.reportSent": "Скаргу надіслано",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Чому ви скаржитеся на це повідомлення?",
    "messageReportAction.markAsExtremelyOffensive":
        "Позначити як украй образливе",
    "messageReportAction.reporting": "Надсилання скарги…",
    "messageReportAction.report": "Поскаржитися",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Пошук повідомлень",
    "messageSearchPanel.thisRoom": "Ця кімната",
    "messageSearchPanel.allRooms": "Усі кімнати",
    "messageSearchPanel.searchSpace": "Пошук у {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Пошук (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Шукайте повідомлення в цій кімнаті.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Шукайте повідомлення в усіх кімнатах.",
    "messageSearchPanel.thisSpace": "Цей простір",
    "messageSearchPanel.thisSpaceTitle": "Простір: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Пошук повідомлень у всіх кімнатах простору {name}.",
    "messageSearchPanel.dateToday": "Сьогодні",
    "messageSearchPanel.dateYesterday": "Учора",
    "messageSearchPanel.dateWeekAgo": "7 днів тому",
    "messageSearchPanel.dateMonthAgo": "30 днів тому",
    "messageSearchPanel.dateThisMonth": "Цього місяця",
    "messageSearchPanel.dateThisYear": "Цього року",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "Серед завантажених досі результатів збігів немає.",
    "messageSearchPanel.noResultsFor":
        "Немає результатів за запитом «{searched}».",
    "messageSearchPanel.searchFailed": "Не вдалося виконати пошук",
    "messageSearchPanel.jumpFailed":
        "Не вдалося знайти це повідомлення на сервері.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# результат} few {# результати} many {# результатів} other {# результату}}",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Повідомлення",
    "messagesMediaSettings.writing": "Написання",
    "messagesMediaSettings.previews": "Попередній перегляд",
    "messagesMediaSettings.viewingMedia": "Перегляд медіа",
    "messagesMediaSettings.sendingMedia": "Надсилання медіа",
    "messagesMediaSettings.emojiReactions": "Емодзі та реакції",
    "messagesMediaSettings.showMatrixIds": "Показувати ID Matrix",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server замість показуваних імен",
    "messagesMediaSettings.readReceiptAvatars":
        "Аватари підтверджень прочитання",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Хто прочитав повідомлення. Ваші позначки видно іншим.",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "Утримувати для відкриття меню повідомлення",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "На сенсорних екранах. Якщо вимкнено, меню відкриває дотик.",
    "messagesMediaSettings.checkSpelling": "Перевіряти правопис",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Також керує автозаміною на цьому пристрої",
    "messagesMediaSettings.linkPreviews": "Попередній перегляд посилань",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "Якщо вимкнено, сервер не завантажує сторінки за посиланнями",
    "messagesMediaSettings.sendLinkPreviews":
        "Додавати попередній перегляд посилань до надсиланих повідомлень",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "У застосунках для ПК та Android сайти бачать ваш IP",
    "messagesMediaSettings.autoplayGifVideos": "Автовідтворення GIF-відео",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "Якщо вимкнено, торкніться, щоб відтворити",
    "messagesMediaSettings.pauseVideosOffScreen":
        "Призупиняти відео поза екраном",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Заощаджує заряд. Продовжувати треба вручну.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Надсилати відео, що завантажуються швидше",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "MP4 відтворюється під час завантаження. Якість та сама.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Надсилати фото, що з’являються швидше",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "JPEG стає чіткішим під час завантаження. Якість та сама.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Вилучати місцезнаходження та інші метадані із вивантажень",
    "messagesMediaSettings.stripMetadataDescription":
        "GPS-координати, дані камери та інші приховані відомості",
    "messagesMediaSettings.stripMetadataWarning":
        "Попередження: коли це вимкнено, файли, які ви надсилаєте, можуть розкрити вашу особисту інформацію, зокрема місце, де їх було зроблено.",
    "messagesMediaSettings.hideEmojiCodes": "Ховати коди емодзі",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "У полі введення видно лише зображення власного емодзі, без :коду:",
    "messagesMediaSettings.hideRecentEmoji":
        "Приховати розділ нещодавно використаних емодзі",
    "messagesMediaSettings.hideRecentEmojiDescription": "Угорі панелі емодзі",
    "messagesMediaSettings.recentEmojiCount":
        "Скільки нещодавніх емодзі показувати",
    "messagesMediaSettings.recentEmojiCountDescription": "Угорі панелі емодзі",
    "messagesMediaSettings.quickReactions": "Швидкі реакції",
    "messagesMediaSettings.quickReactionsDescription":
        "Нещодавні емодзі як швидкі реакції в меню повідомлень",
    "messagesMediaSettings.quickReactionsOff": "Вимк.",
    "messagesMediaSettings.randomizeFileNames": "Випадкові імена файлів",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Випадкові літери та цифри. Розширення зберігається.",
    "messagesMediaSettings.sendGifsAsGifv": "Надсилати GIF як GIF-відео",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Набагато менші. Деякі застосунки покажуть звичайне відео.",
    "messagesMediaSettings.discordImportTitle": "Імпорт обраного з Discord",
    "messagesMediaSettings.discordImportDescription":
        "Із застосунку Discord. Завантаженим GIF потрібен сервіс оновлення посилань.",
    "messagesMediaSettings.discordImportButton": "Імпортувати",
    "messagesMediaSettings.discordImportBusy": "Перевірка посилань...",
    "messagesMediaSettings.discordImportChecking":
        "Перевірка посилань... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {Імпортовано # GIF.} other {Імпортовано # GIF.}}",
    "messagesMediaSettings.discordImportSkipped":
        "Пропущено {discord} завантажених у Discord і {broken} неробочих посилань.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {Цей GIF уже є в обраному.} other {Усі # GIF уже є в обраному.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Не вдалося знайти дані настільного застосунку Discord на цьому комп'ютері.",
    "messagesMediaSettings.discordImportNoneImportable":
        "Не вдалося імпортувати жодного GIF.",
    "messagesMediaSettings.discordImportFailed":
        "Не вдалося імпортувати обране з Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {Не вдалося скопіювати # GIF, завантажений в Discord.} few {Не вдалося скопіювати # GIF, завантажені в Discord.} many {Не вдалося скопіювати # GIF, завантажених в Discord.} other {Не вдалося скопіювати # GIF, завантажених в Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Служба оновлення Discord",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Посилання на GIF, завантажені в Discord, з часом застарівають. Щоб імпортувати й їх, введіть адресу служби оновлення, яку ви запускаєте самі (services/discord-refresh-proxy у вихідному коді Zam). Після цього GIF завантажуються на ваш домашній сервер.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Посилання на GIF, завантажені в Discord, з часом застарівають. Zam оновлює їх через службу оновлення і завантажує GIF на ваш домашній сервер. Залиште поле порожнім, щоб використовувати вбудовану службу, або введіть адресу служби, яку ви запускаєте самі (services/discord-refresh-proxy у вихідному коді Zam).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Використовувати власну службу оновлення",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Введіть адресу https:// (http:// працює лише на цьому комп'ютері).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Не вдалося зв'язатися зі службою оновлення Discord.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "Службу оновлення Discord обмежено за кількістю запитів. Спробуйте пізніше.",
    "messagesMediaSettings.discordRefreshHttpError":
        "Служба оновлення Discord повернула помилку ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "Служба оновлення Discord відхилила ключ цього застосунку.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "Служба оновлення Discord надіслала відповідь, яку Zam не зміг прочитати.",
    "messagesMediaSettings.defaultTab": "Типова вкладка",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "Яка вкладка відкривається у виборі GIF.",
    "messagesMediaSettings.defaultGifTab": "Типова вкладка GIF",
    "messagesMediaSettings.favourites": "Вибране",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Банк звуків",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "Звуки інструментів, що використовуються для відтворення вкладень MIDI.",
    "midiSoundBank.system": "Системний",
    "midiSoundBank.included": "Вбудований",
    "midiSoundBank.custom": "Власний",
    "midiSoundBank.noSystemSoundBankFound":
        "На цьому пристрої не знайдено системного банку звуків, тож використовується вбудований.",
    "midiSoundBank.chooseFile": "Вибрати файл",
    "midiSoundBank.chooseAnotherFile": "Вибрати інший файл",
    "midiSoundBank.saving": "Збереження…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Власний: файл SF2, SF3 або DLS до 256 МБ, що зберігається на цьому пристрої.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Використайте файл SF2, SF3 або DLS.",
    "midiSoundBank.thatFileIsEmpty": "Цей файл порожній.",
    "midiSoundBank.fileIsTooLarge": "Цей файл завеликий (макс. 256 МБ).",
    "midiSoundBank.notASoundBank": "Цей файл не є банком звуків.",
    "midiSoundBank.couldNotSave":
        "Не вдалося зберегти банк звуків на цьому пристрої (можливо, сховище заповнене).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Тестовий діалог",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Маршрут push-сповіщень",
    "pushRoute.intro":
        "Push-сповіщення ніколи не містять тексту повідомлень. У них є ID кімнати й повідомлення, кількість непрочитаних і випадкова мітка вашого облікового запису. Саме повідомлення Zam потім отримує з вашого сервера. Від маршруту залежить, хто ще може це прочитати.",
    "pushRoute.auto": "Автоматично",
    "pushRoute.autoHint":
        "Напряму, якщо ваш сервер це підтримує і все працює. Інакше через власний шлюз Matrix push-сервера, якщо він є, або через ретранслятор.",
    "pushRoute.autoHintBrowser":
        "Напряму, якщо ваш сервер це підтримує і все працює. Інакше через ретранслятор.",
    "pushRoute.direct": "Напряму, із шифруванням",
    "pushRoute.directHint":
        "Ваш сервер → push-сервер → цей пристрій. Ніхто дорогою не може їх прочитати. Push-сервер бачить лише час надсилання та розмір.",
    "pushRoute.directUnsupported": "Ваш сервер цього не підтримує (MSC4174).",
    "pushRoute.directMixed":
        "Тут недоступно: ваші облікові записи на різних серверах, а браузер приймає push-сповіщення лише від одного відправника.",
    "pushRoute.relay": "Ретранслятор, із шифруванням",
    "pushRoute.relayHint":
        "Ваш сервер → ретранслятор → push-сервер → цей пристрій. Ретранслятор ({host}) може їх прочитати. Push-сервер бачить лише час надсилання та розмір.",
    "pushRoute.gateway": "Шлюз Matrix, без шифрування",
    "pushRoute.gatewayHint":
        "Ваш сервер → шлюз → push-сервер → цей пристрій. Прочитати їх можуть і шлюз, і push-сервер. Деякі push-сервери самі є шлюзом, для решти це загальнодоступний {host}.",
    "pushRoute.inUse": "Поточний маршрут",
    "pushRoute.encryptedFull":
        "Зашифровано. Жоден сервер дорогою не може прочитати ваші push.",
    "pushRoute.encryptedPartial":
        "Зашифровано, але ретранслятор може прочитати ваші push.",
    "pushRoute.encryptedNone":
        "Не зашифровано. Усі сервери дорогою можуть прочитати ваші push.",
    "pushRoute.hopEncrypted": "Не може прочитати ваші push",
    "pushRoute.hopNotEncrypted": "Може прочитати ваші push",
    "pushRoute.hopServer": "Ваш сервер",
    "pushRoute.hopRelay": "Ретранслятор",
    "pushRoute.hopGateway": "Шлюз Matrix",
    "pushRoute.hopPush": "Push-сервер",
    "pushRoute.hopDevice": "Цей пристрій",
    "pushRoute.seesServer": "Надсилає push і знає, що в ньому",
    "pushRoute.seesDevice": "Відкриває push",
    "pushRoute.seesIds": "Бачить ID, кількість і мітку",
    "pushRoute.seesSealed": "Бачить лише час надсилання та розмір",
    "pushRoute.confirming":
        "Очікування перевірного push від вашого сервера. Це триває до хвилини.",
    "pushRoute.unconfirmed":
        "Перевірний push від вашого сервера не надійшов, тож сповіщення цим шляхом можуть не приходити. Виберіть інший маршрут.",
    "pushRoute.unconfirmedAuto":
        "Ваш сервер підтримує пряме надсилання, але перевірний push не надійшов. Zam використовує інший маршрут і спробує знову через день.",
    "pushRoute.unsupported":
        "Цей пристрій не отримує push-сповіщень: цим маршрутом їх не можна надіслати. Виберіть інший.",
    "pushRoute.shell":
        "Цей пристрій не отримує push-сповіщень: установлений застосунок застарий, щоб їх розшифрувати. Оновіть його або виберіть інший маршрут.",
    "pushRoute.autoHintFcm":
        "Напряму, якщо ваш сервер це підтримує і все працює. Інакше через ретранслятор. Якщо зашифровані push-сповіщення не надходять на цей пристрій вчасно, використовуються звичайні від Google.",
    "pushRoute.fcm": "Google (Firebase), без шифрування",
    "pushRoute.fcmHint":
        "Ваш сервер → ретранслятор → Google → цей пристрій. Прочитати їх можуть і ретранслятор ({host}), і Google.",
    "pushRoute.slow":
        "Ретранслятор не позначає зашифровані push-сповіщення як термінові, тому в режимі сну вони можуть надходити із запізненням. У такому разі виберіть інший маршрут.",
    "pushRoute.slowDirect":
        "Ваш сервер не позначає прямі push-сповіщення як термінові, тож вони можуть надходити із запізненням, поки пристрій спить. Автоматичний режим натомість використовує ретранслятор.",
    "pushRoute.lost":
        "Зашифрований перевірний push від ретранслятора не надійшов, тому сповіщення цим маршрутом можуть не надходити. Виберіть інший маршрут.",
    "pushRoute.noAddress":
        "Google не надав цьому пристрою адресу для зашифрованих push-сповіщень, тому цим маршрутом вони не надходять. Виберіть інший маршрут.",
    "pushRoute.plain":
        "Зашифровані push-сповіщення не надходять на цей пристрій вчасно, тому Zam використовує звичайні від Google, без шифрування. Пізніше він спробує знову.",
    "pushRoute.switchFailed": "Не вдалося змінити маршрут push-сповіщень",
    "notificationSettings.thisDevice": "Цей пристрій",
    "notificationSettings.systemPermission": "Системний дозвіл",
    "notificationSettings.pushNotifications": "Push-сповіщення",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "Дозвіл заблоковано в системних налаштуваннях",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Сповіщення тут не підтримуються",
    "notificationSettings.allowThisAppToSendNotifications":
        "Дозволити цьому застосунку надсилати сповіщення",
    "notificationSettings.requesting": "Запит…",
    "notificationSettings.blocked": "Заблоковано",
    "notificationSettings.unavailable": "Недоступно",
    "notificationSettings.enable": "Увімкнути",
    "notificationSettings.pushService": "Служба push",
    "notificationSettings.iosPushTitle": "Push-сповіщення iOS",
    "notificationSettings.iosPushModeLabel": "Ретранслятор push",
    "notificationSettings.iosPushModeDescription":
        "Сторонні збірки iOS отримують сповіщення через зовнішній застосунок-ретранслятор або супутній веб-застосунок.",
    "notificationSettings.iosPushModeOff": "Вимкнено",
    "notificationSettings.iosPushModeBark": "Bark (Рекомендовано для дзвінків)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "Супутній push-застосунок (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "URL push Bark",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Встановіть Bark з App Store, потім вставте сюди URL вашого сервера Bark та ключ пристрою.",
    "notificationSettings.iosPushNtfyUrlLabel": "URL топіка ntfy",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Встановіть ntfy з App Store, підпишіться на важковгаданий топік і вставте сюди його повний URL.",
    "notificationSettings.iosPushNtfyTokenLabel":
        "Токен доступу (необов'язково)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Зберегти та зареєструвати",
    "notificationSettings.iosPushSaving": "Збереження...",
    "notificationSettings.iosPushSaved": "Ретранслятор push зареєстровано.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Введіть дійсний URL Bark https://, включно з ключем пристрою.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Введіть дійсний URL топіка ntfy https://.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "Токен доступу не повинен містити переносів рядків.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Надсилати деталі незашифрованих повідомлень через ретранслятор push",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Імена та незашифрований текст проходять через шлюз",
    "notificationSettings.iosPushSendUnencryptedWarning":
        'Попередження про конфіденційність: увімкнення цього параметра надсилає імена відправників, назви кімнат і текст повідомлень із незашифрованих кімнат через шлюз push Sygnal, Bark/ntfy та Apple APNs. Зашифровані кімнати й надалі розкривають лише метадані відправника й кімнати та відображають "Зашифроване повідомлення". Залиште цей параметр вимкненим, щоб пуши містили лише ID події.',
    "notificationSettings.iosPushPwaDescription":
        'Отримуйте повні сповіщення з наскрізним шифруванням, прев\'ю відправника та повідомлення через Web Push. Відкрийте це посилання в Safari, натисніть "Поділитися", потім "На початковий екран", відкрийте Zam Push з початкового екрана, щоб увійти, підтвердити шифрування та увімкнути сповіщення.',
    "notificationSettings.iosPushPwaOpenSafari":
        "Відкрити посилання налаштування",
    "notificationSettings.iosPushPwaCopyLink": "Копіювати посилання",
    "notificationSettings.iosPushPwaCopied": "Посилання скопійовано",
    "notificationSettings.iosPushActiveBark":
        "Активно: ретранслятор Bark зареєстровано.",
    "notificationSettings.iosPushActiveNtfy":
        "Активно: ретранслятор ntfy зареєстровано.",
    "notificationSettings.iosPushActivePwa":
        "Активно: керується супутнім push-застосунком.",
    "notificationSettings.iosPushActiveOff":
        "Push-сповіщення вимкнено на цьому пристрої iOS.",
    "notificationSettings.test": "Тестове сповіщення",
    "notificationSettings.testHint":
        "Показує сповіщення зараз, щоб перевірити, чи дозволяє система сповіщення від Zam.",
    "notificationSettings.testPopUpsOff":
        "Для спливаючих сповіщень вибрано «Жодних», тому повідомлення їх не показуватимуть.",
    "notificationSettings.testSend": "Надіслати",
    "notificationSettings.testBody": "Сповіщення від Zam працюють.",
    "notificationSettings.testFailed":
        "Система не показала сповіщення ({reason}).",
    "notificationSettings.desktopPush": "Сповіщати, коли Zam закрито",
    "notificationSettings.desktopPushHint":
        "Push-сповіщення запускає Zam у фоні, щоб показати його, після чого Zam закривається. Повідомлення йдуть через службу UnifiedPush.",
    "notificationSettings.desktopPushNoDistributor":
        "Службу UnifiedPush не знайдено. У KDE встановіть KUnifiedPush і виберіть push-сервер у Системних параметрах.",
    "notificationSettings.desktopPushActionRequired":
        "Служба UnifiedPush ще не має push-сервера. У KDE виберіть його в Системних параметрах і ввімкніть це знову.",
    "notificationSettings.desktopPushFailed":
        "Служба UnifiedPush відхилила реєстрацію. Вимкніть і ввімкніть це, щоб спробувати ще раз.",
    "notificationSettings.desktopPushWaiting": "Очікування служби UnifiedPush…",
    "notificationSettings.desktopPushHintWindows":
        "Push-сповіщення запускає Zam у фоні, щоб показати його, після чого Zam закривається. Сповіщення йдуть через Microsoft і ніколи не містять тексту повідомлень.",
    "notificationSettings.desktopPushActiveWindows":
        "Увімкнено. Windows запускає Zam, коли надходить повідомлення.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows не прийняла реєстрацію. Перевірте з’єднання, потім вимкніть і ввімкніть це, щоб спробувати ще раз.",
    "notificationSettings.pushServiceLabel": "Доставка через",
    "notificationSettings.pushServiceDescription":
        "Коли застосунок закрито. UnifiedPush працює без Google.",
    "notificationSettings.pushServiceAutomatic": "Автоматично",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), тут недоступно",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "Не встановлено дистриб’ютора UnifiedPush. Встановіть його (наприклад, ntfy), щоб отримувати сповіщення без служб Google.",
    "notificationSettings.pushServiceActiveFcm":
        "Зараз використовується Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Зараз використовується UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "Жодна служба push не активна, тож сповіщення надходять, лише поки застосунок відкрито.",
    "notificationSettings.pushServiceSwitchFailed":
        "Не вдалося перемкнути службу push",
    "notificationSettings.sound": "Звук",
    "notificationSettings.notificationSound": "Звук сповіщення",
    "notificationSettings.playASoundForLoudNotifications":
        "Відтворювати звук для гучних сповіщень",
    "notificationSettings.desktopAlerts": "Сповіщення на комп’ютері",
    "notificationSettings.taskbarFlash": "Мигання на панелі завдань",
    "notificationSettings.popUps": "Спливаючі вікна",
    "notificationSettings.popUpNotifications": "Спливаючі сповіщення",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Поки Zam у фоні",
    "notificationSettings.multipleDevices": "Кілька пристроїв",
    "notificationSettings.quietOnMyOtherDevices":
        "Тиша на моїх інших пристроях",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Доки пристрій, яким ви користуєтеся, не простоїть стільки",
    "notificationSettings.custom": "Власне…",
    "notificationSettings.customQuietDurationInMinutes":
        "Власна тривалість тиші, у хвилинах",
    "notificationSettings.minutesMax":
        "хвилин (макс. {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Не вдалося зберегти у вашому обліковому записі - інші ваші пристрої можуть зберегти старе налаштування. Перевірте з’єднання та спробуйте знову.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Повторити збереження налаштування тиші для інших пристроїв",
    "notificationSettings.retrying": "Повторна спроба…",
    "notificationSettings.notificationRules": "Правила сповіщень",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Гучно = сповіщати зі звуком · Тихо = сповіщати без звуку · Вимк. = без сповіщення",
    "notificationSettings.ruleLevelLoud": "Гучно",
    "notificationSettings.ruleLevelSilent": "Тихо",
    "notificationSettings.ruleLevelOff": "Вимк.",
    "notificationSettings.keywordHighlights": "Виділення за ключовими словами",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Отримуйте сповіщення, коли повідомлення містить слово чи фразу. Регістр не враховується;",
    "notificationSettings.and": "та",
    "notificationSettings.areWildcards": "є символами підстановки.",
    "notificationSettings.addAKeyword": "Додайте ключове слово…",
    "notificationSettings.newKeyword": "Нове ключове слово",
    "notificationSettings.noKeywordRulesYet":
        "Правил для ключових слів ще немає.",
    "notificationSettings.behaviorFor": "Поведінка для {pattern}",
    "notificationSettings.enable2": "Увімкнути {pattern}",
    "notificationSettings.loudOnly": "Лише гучно",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Лише сповіщення зі звуком",
    "notificationSettings.silentAndLoud": "Тихо та гучно",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Кожне сповіщення, гучне чи тихе",
    "notificationSettings.none": "Жодних",
    "notificationSettings.neverAlertOnThisDevice":
        "Ніколи не сповіщати на цьому пристрої",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Не вдалося зберегти налаштування сповіщень",
    "notificationSettings.highlightSound": "Виділення + звук",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Сповіщати з виділенням і звуком",
    "notificationSettings.highlight": "Виділення",
    "notificationSettings.notifyWithAHighlight": "Сповіщати з виділенням",
    "notificationSettings.notify": "Сповіщати",
    "notificationSettings.notifyWithoutAHighlight": "Сповіщати без виділення",
    "notificationSettings.failedToAddKeyword":
        "Не вдалося додати ключове слово",
    "notificationSettings.failedToUpdateKeyword":
        "Не вдалося оновити ключове слово",
    "notificationSettings.failedToDeleteKeyword":
        "Не вдалося видалити ключове слово",
    "notificationSettings.accountNotificationsOff":
        "Сповіщення для цього облікового запису вимкнено",
    "notificationSettings.accountNotificationsOffDetail":
        "Вимкнено на сервері, жоден пристрій не сповіщає",
    "notificationSettings.accountNotifications":
        "Сповіщення для цього облікового запису",
    "notificationSettings.accountNotificationsDetail":
        "На всіх ваших пристроях",
    "notificationSettings.thisDeviceNotifications":
        "Сповіщення на цьому пристрої",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Спливні вікна, звуки та push. Інші пристрої не зачіпає.",
    "notificationSettings.couldNotUpdateNotifications":
        "Не вдалося оновити налаштування сповіщень",
    "notificationSettings.turnOn": "Увімкнути",
    "notificationSettings.couldNotTurnOnNotifications":
        "Не вдалося ввімкнути сповіщення",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Очистити все",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Не вдалося оновити сповіщення із сервера. Торкніться, щоб повторити.",
    "notificationsPanel.noNotifications": "Сповіщень немає.",
    "notificationsPanel.jumpToMessage": "Перейти до повідомлення:",
    "notificationsPanel.message": "(повідомлення)",
    "notificationsPanel.invitedYouTo": "Запрошує вас до {roomName}",
    "notificationsPanel.unread": "Не прочитано",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "У черзі",
    "outboxStrip.sending": "Надсилання…",
    "outboxStrip.failed": "Не вдалося",
    "outboxStrip.sendNow": "Надіслати зараз",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Виберіть емодзі статусу",
    "ownStatusEditor.whatSHappening": "Що відбувається?",
    "ownStatusEditor.statusText": "Текст статусу",
    "ownStatusEditor.clearStatus": "Очистити статус",
    "ownStatusEditor.couldNotSaveStatus": "Не вдалося зберегти статус",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Закріплені повідомлення",
    "pinnedMessagesPanel.noPinnedMessages": "Закріплених повідомлень немає.",
    "pinnedMessagesPanel.jump": "Перейти",
    "pinnedMessagesPanel.unpin": "Відкріпити",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Плагін",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Назад до плагінів",
    "pluginSettingsForm.settings": "Налаштування {pluginName}",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "Цей плагін не має налаштувань.",
    "pluginSettingsForm.moveUp": "Перемістити вгору",
    "pluginSettingsForm.moveDown": "Перемістити вниз",
    "pluginSettingsForm.removeRow": "Вилучити рядок",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.back": "← Назад",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Синхронізуйте ввімкнені плагіни та їхні налаштування з вашим обліковим записом Matrix (інакше вони окремі для кожного пристрою). Отримання показує, що зміниться, ще до того, як щось запуститься.",
    "pluginsSettings.pushToAccount": "Надіслати в обліковий запис",
    "pluginsSettings.pullFromAccount": "Отримати з облікового запису",
    "pluginsSettings.thisPullWill": "Це отримання:",
    "pluginsSettings.addRepos": "Додасть репозиторії: {join}",
    "pluginsSettings.installFromRepos":
        "Встановить із їхніх репозиторіїв: {join}",
    "pluginsSettings.couldNotInstall":
        "Застосовано, але ці плагіни не вдалося встановити: {join}",
    "pluginsSettings.enable": "Увімкне: {join}",
    "pluginsSettings.disable": "Вимкне: {join}",
    "pluginsSettings.updateSettingsFor": "Оновить налаштування для: {join}",
    "pluginsSettings.setAutoUpdate": "Встановить автооновлення: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Встановить автооновлення для окремих плагінів: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Не встановлено на цьому пристрої (встановіть із «Огляду», потім отримайте знову): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Нічого змінювати; уже синхронізовано.",
    "pluginsSettings.apply": "Застосувати",
    "pluginsSettings.installed": "Встановлені",
    "pluginsSettings.noPluginsInstalled": "Плагінів не встановлено.",
    "pluginsSettings.needsUpdate": "Потрібне оновлення",
    "pluginsSettings.updateToV": "Оновити до v{value}",
    "pluginsSettings.updating": "Оновлення...",
    "pluginsSettings.update": "Оновити",
    "pluginsSettings.pluginSettings": "Налаштування плагіна",
    "pluginsSettings.enable2": "Увімкнути {name}",
    "pluginsSettings.working": "Виконується...",
    "pluginsSettings.autoUpdateThisPlugin": "Автоматично оновлювати цей плагін",
    "pluginsSettings.autoDefault": "Типово ({value})",
    "pluginsSettings.autoOn": "Увімк.",
    "pluginsSettings.autoOff": "Вимк.",
    "pluginsSettings.confirmRemove": "Підтвердити вилучення {name}",
    "pluginsSettings.removePlugin": "Вилучити плагін",
    "pluginsSettings.remove": "Вилучити {name}",
    "pluginsSettings.browse": "Огляд",
    "pluginsSettings.noPluginsInThisRepoYet":
        "У цьому репозиторії ще немає плагінів.",
    "pluginsSettings.install": "Встановити",
    "pluginsSettings.repos": "Репозиторії",
    "pluginsSettings.official": "Офіційний",
    "pluginsSettings.fromServer": "Установлено цим сервером",
    "pluginsSettings.localFolder": "Локальна тека",
    "pluginsSettings.loadFromFolder": "Завантажити плагін із теки",
    "pluginsSettings.loadFromFolderHint":
        "Для розробки плагіна: виберіть теку з його manifest.json і збіркою або теку репозиторію з кількома такими теками плагінів. Zam зберігає копію й запускає її як будь-який плагін; скористайтеся «Перезавантажити» після перебудови. Він виконує код з повною довірою, тож завантажуйте лише теки, які ви написали або яким довіряєте.",
    "pluginsSettings.chooseFolder": "Вибрати теку",
    "pluginsSettings.reload": "Перезавантажити",
    "pluginsSettings.reloading": "Перезавантаження…",
    "pluginsSettings.reloadFromFolder": "Перезавантажити з теки",
    "pluginsSettings.removeRepo": "Вилучити репозиторій",
    "pluginsSettings.addARepo": "Додати репозиторій",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Репозиторії третіх сторін виконують код з повною довірою та повним доступом до вашого облікового запису й повідомлень. Додавайте лише ті репозиторії, яким довіряєте.",
    "pluginsSettings.ownerRepoOrGithubUrl": "owner/repo або URL GitHub",
    "pluginsSettings.repoHost": "Хостинг репозиторію",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Інший",
    "pluginsSettings.customRepoUrl": "https://git.example.com/owner/repo",
    "pluginsSettings.customRepoHint":
        "Репозиторій на сервері Forgejo або Gitea. Сервер має дозволяти міждоменні запити (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "Не вдалося з'єднатися з {host}. Перевірте, що він доступний і дозволяє міждоменні запити (CORS).",
    "pluginsSettings.addRepo": "Додати репозиторій",
    "pluginsSettings.syncPlugins": "Синхронізація плагінів",
    "pluginsSettings.disableAllPlugins": "Вимкнути всі плагіни",
    "pluginsSettings.autoUpdatePlugins": "Автооновлення плагінів",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Автоматично отримувати новіші версії плагінів із репозиторіїв.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Набір ваших плагінів надіслано у ваш обліковий запис.",
    "pluginsSettings.pushFailed": "Не вдалося надіслати.",
    "pluginsSettings.pullFailed": "Не вдалося отримати.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Синхронізований набір плагінів застосовано.",
    "pluginsSettings.updateFailed": "Не вдалося оновити.",
    "pluginsSettings.couldnTRemovePlugin":
        "Не вдалося вилучити плагін: {message}",
    "pluginsSettings.couldnTRemovePlugin2": "Не вдалося вилучити плагін.",
    "pluginsSettings.cannotAddThisRepo": "Не можна додати цей репозиторій.",
    "pluginsSettings.noIndexJson": "Немає index.json ({status})",
    "pluginsSettings.installFailed": "Не вдалося встановити.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Остаточні результати",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Результати буде показано після завершення опитування",
    "pollBody.chooseUpTo": "· виберіть до {maxSelections}",
    "pollBody.selected": "вибрано",
    "pollBody.submitting": "Надсилання…",
    "pollBody.submitVote": "Проголосувати",
    "pollBody.closeThisPoll": "Завершити це опитування?",
    "pollBody.closing": "Завершення…",
    "pollBody.closePoll": "Завершити опитування",
    "pollBody.pollUnsupportedFormat": "[Опитування - непідтримуваний формат]",
    "pollBody.failedToSubmitVote": "Не вдалося проголосувати",
    "pollBody.failedToClosePoll": "Не вдалося завершити опитування",
    "pollBody.voteCount":
        "{count, plural, one {# голос} few {# голоси} many {# голосів} other {# голосу}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "привіт",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Приватність",
    "privacySafetySettings.privateReadReceipts":
        "Приватні підтвердження прочитання",
    "privacySafetySettings.editHistory": "Історія редагувань",
    "privacySafetySettings.editHistoryFull": "Зберігати повну історію",
    "privacySafetySettings.editHistoryLatest":
        "Зберігати лише останнє редагування",
    "privacySafetySettings.editHistoryHidden": "Приховати також оригінал",
    "privacySafetySettings.editHistoryFullHint":
        "Попередні версії зміненого повідомлення залишаються видимими.",
    "privacySafetySettings.editHistoryLatestHint":
        "Попередні версії видаляються після кожного редагування.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Спершу надсилає заповнювач "_", а потім редагує до справжнього тексту. Інші застосунки показують кожне повідомлення як змінене, а їхні сповіщення можуть показувати "_".',
    "hiddenHistory.editFailed":
        "Не вдалося надіслати текст повідомлення, тому повідомлення видалено.",
    "hiddenHistory.copyText": "Копіювати текст",
    "privacySafetySettings.sendTypingIndicators": "Надсилати індикатори набору",
    "privacySafetySettings.indexEncryptedRooms":
        "Індексувати зашифровані кімнати на цьому пристрої",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Дає змогу шукати в них. Після вимкнення копію буде видалено.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Призупиняти фонове індексування на лімітних з'єднаннях",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Чекає на Wi-Fi за мобільного інтернету чи заощадження даних",
    "privacySafetySettings.letOthersInARoomSee":
        "Інші в кімнаті бачать, що ви друкуєте",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Інші не бачать, докуди ви дочитали. Можна змінити для кімнат.",
    "privacySafetySettings.streamerMode": "Режим стрімера",
    "privacySafetySettings.streamerModeHint":
        "Розмиває імена, фото й дані акаунта на цьому пристрої",
    "privacySafetySettings.hideFromCapture":
        "Приховувати Zam під час захоплення екрана",
    "privacySafetySettings.hideFromCaptureHint":
        "Від знімків і показу екрана, навіть ваших. Не від усіх програм на macOS.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Приховувати текст повідомлень у сповіщеннях",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Показує лише відправника та кімнату, на цьому пристрої",
    "privacySafetySettings.gifPickerMedia": "Медіа у виборі GIF",
    "privacySafetySettings.gifPickerMediaHint":
        "«Напряму» вантажить із сайтів GIF, вони побачать ваш IP",
    "privacySafetySettings.gifPickerDirect": "Напряму",
    "privacySafetySettings.gifPickerDirectTitle":
        "Завантажувати обрані GIF просто з Tenor, GIPHY та KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Домашній сервер",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Завантажувати лише копію, збережену з кожним обраним",
    "privacySafetySettings.linkPreviewMedia":
        "Медіа попереднього перегляду посилань",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "«Усе» вантажить і з інших сайтів, вони побачать ваш IP",
    "privacySafetySettings.blockedUsers": "Заблоковані користувачі",
    "privacySafetySettings.hiddenStickerSenders":
        "Приховані відправники стікерів",
    "privacySafetySettings.all": "Усі",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Також завантажувати вбудовування YouTube, X/Twitter, Bluesky, Instagram, TikTok і GIF безпосередньо з тих сайтів",
    "privacySafetySettings.homeserverOnly": "Лише домашній сервер",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Завантажувати лише медіа попереднього перегляду, які віддає ваш власний домашній сервер",
    "privacySafetySettings.off": "Вимкнено",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Ніколи не завантажувати медіа попереднього перегляду автоматично",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "Більше про вас",
    "profileFieldsEditor.cardPreview": "Попередній перегляд картки",
    "profileFieldsEditor.banner": "Банер",
    "profileFieldsEditor.yourBanner": "Ваш банер",
    "profileFieldsEditor.changeBanner": "Змінити банер",
    "profileFieldsEditor.showWhenIAmInA": "Показувати, коли я у виклику",
    "profileFieldsEditor.addsInACallToYour":
        "Показує «У дзвінку» в профілі під час дзвінків",
    "profileFieldsEditor.pronouns": "Займенники",
    "profileFieldsEditor.pronounsPlaceholder": "він/його, вона/її, вони/їх",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Розділяйте комами, найбажаніші спершу.",
    "profileFieldsEditor.status": "Статус",
    "profileFieldsEditor.statusEmoji": "Емодзі статусу",
    "profileFieldsEditor.pickAStatusEmoji": "Виберіть емодзі статусу",
    "profileFieldsEditor.onHolidayUntilThe23rd": "У відпустці до 23-го",
    "profileFieldsEditor.statusText": "Текст статусу",
    "profileFieldsEditor.bio": "Про себе",
    "profileFieldsEditor.tellPeopleAboutYourself": "Розкажіть людям про себе",
    "profileFieldsEditor.timezone": "Часовий пояс",
    "profileFieldsEditor.timezoneRegion": "Регіон часового поясу",
    "profileFieldsEditor.notSet": "Не задано",
    "profileFieldsEditor.timezoneCity": "Місто часового поясу",
    "profileFieldsEditor.chooseACity": "Виберіть місто",
    "profileFieldsEditor.europeLondon": "Europe/London",
    "profileFieldsEditor.useMine": "Використати мій",
    "profileFieldsEditor.usernameColour": "Колір імені користувача",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Колір імені користувача на темних темах",
    "profileFieldsEditor.darkThemes": "темні теми",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Колір імені користувача на світлих темах",
    "profileFieldsEditor.lightThemes": "світлі теми",
    "profileFieldsEditor.resetToDefault": "Скинути до типового",
    "profileFieldsEditor.chooseAColour": "Виберіть колір",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "Один колір для темних тем і один для світлих, щоб ваше ім’я було читабельним в обох випадках.",
    "profileFieldsEditor.links": "Посилання",
    "profileFieldsEditor.label": "Підпис",
    "profileFieldsEditor.linkLabel": "Підпис посилання",
    "profileFieldsEditor.httpsExampleOrg": "https://example.org",
    "profileFieldsEditor.linkAddress": "Адреса посилання",
    "profileFieldsEditor.removeLink": "Вилучити посилання",
    "profileFieldsEditor.addLink": "Додати посилання",
    "profileFieldsEditor.saved": "Збережено",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Використайте назву часового поясу, як-от Europe/London.",
    "profileFieldsEditor.chooseACity2": "Виберіть місто.",
    "profileFieldsEditor.bannerUploadFailed": "Не вдалося вивантажити банер",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Не вдалося зберегти поля профілю",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Закрити",
    "profileFooter.switchAccounts": "Перемкнути обліковий запис",
    "profileFooter.unknown": "Невідомо",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Шлюз push",
    "pushDiagnostics.notificationRelay": "Ретранслятор сповіщень",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Push-сповіщення ретранслюються через цей шлюз. Він бачить, які кімнати й відправники вам сповіщають, але ніколи не бачить тексту ваших повідомлень.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Попередження: ваш домашній сервер спрямовує push-сповіщення цього пристрою на інший шлюз ({join}). Саме той шлюз, а не наведений вище, бачить метадані ваших сповіщень.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Перевірено: ваш домашній сервер спрямовує сповіщення на цей шлюз.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "Для цього облікового запису ще не зареєстровано push-сповіщень.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Не вдалося показати код верифікації.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "QR-код для верифікації пристрою",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "Новий особистий чат",
    "quickActions.createRoomInSpace": "Створити кімнату в просторі",
    "quickActions.createNewRoom": "Створити нову кімнату",
    "quickActions.createNewSpace": "Створити новий простір",
    "quickActions.joinRoomByAddress": "Приєднатися до кімнати за адресою",
    "quickActions.createARoom": "Створити кімнату",
    "quickActions.createASpace": "Створити простір",
    "quickActions.newDirectMessage": "Нове особисте повідомлення",
    "quickActions.joinARoom": "Приєднатися до кімнати",
    "quickActions.spaceName": "Назва простору",
    "quickActions.roomName": "Назва кімнати",
    "quickActions.mySpace": "Мій простір",
    "quickActions.optional": "(необов’язково)",
    "quickActions.additionalCreators": "Додаткові творці (кімната v12)",
    "quickActions.additionalCreatorsHint":
        "Інші користувачі, які разом із вами стануть творцями нової кімнати. У кімнаті v12 владу творця неможливо забрати.",
    "quickActions.starterRooms": "Додати текстову та голосову кімнати",
    "quickActions.starterRoomsHint":
        "Будь-хто, кого ви запросите до простору, зможе до них приєднатися.",
    "quickActions.starterTextName": "загальна",
    "quickActions.starterVoiceName": "Голосова",
    "quickActions.whatSThisSpaceAbout": "Про що цей простір?",
    "quickActions.whatSThisRoomAbout": "Про що ця кімната?",
    "quickActions.opensStraightIntoACallMessages":
        "Відкривається одразу у виклику. Повідомлення також працюють.",
    "quickActions.enableEncryption": "Увімкнути шифрування",
    "quickActions.canTBeTurnedOffLater": "Пізніше вимкнути його не можна.",
    "quickActions.findSomeoneToMessage": "Знайдіть, кому написати…",
    "quickActions.encryptThisDm": "Зашифрувати цей особистий чат",
    "quickActions.openTheDm": "Відкрити особистий чат",
    "quickActions.roomAddressOrId": "Адреса або ID кімнати",
    "quickActions.roomServerCom": "#room:server.com",
    "quickActions.requestSentYouLlBeAble":
        "Запит надіслано - ви зможете приєднатися, щойно хтось вас впустить.",
    "quickActions.youCanTJoinThisRoom":
        "Ви не можете приєднатися до цієї кімнати напряму, але можете попросити дозволу приєднатися.",
    "quickActions.requestToJoin": "Попросити приєднатися",
    "quickActions.create": "Створити",
    "quickActions.somethingWentWrong": "Щось пішло не так",
    "quickActions.enterARoomAddressRoomServer":
        "Введіть адресу кімнати (#room:server.com) або ID кімнати (!id:server.com)",
    "quickActions.couldNotSendTheJoinRequest":
        "Не вдалося надіслати запит на приєднання",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Пошук адреси…",
    "joins.notFound": "За цією адресою кімнату не знайдено",
    "joins.space": "Простір",
    "joins.memberCount":
        "{count, plural, one {{formatted} учасник} few {{formatted} учасники} many {{formatted} учасників} other {{formatted} учасника}}",
    "joins.alreadyJoined": "Ви вже в цій кімнаті",
    "joins.open": "Відкрити",
    "joins.hintSlow":
        "У {name} {count} учасників, і вашого сервера в ній поки немає. Приєднання може тривати кілька хвилин.",
    "joins.hintMaybe":
        "Велика кімната. Якщо вашого сервера в ній ще немає, приєднання може тривати кілька хвилин.",
    "joins.phaseJoining": "Приєднання…",
    "joins.phaseLoading": "Завантаження кімнати…",
    "joins.closeHint":
        "Це вікно можна закрити. Приєднання триватиме, і кімната з’явиться у вашому списку.",
    "joins.continueInBackground": "Продовжити у фоновому режимі",
    "joins.tryAgain": "Спробувати знову",
    "joins.joined": "Ви приєдналися до {name}",
    "joins.timedOut":
        "Ваш сервер перервав приєднання після {elapsed}. Великі кімнати можуть приєднуватися довше, ніж дозволяє сервер. Спробуйте ще раз.",
    "joins.timedOutShort": "Перервано сервером після {elapsed}",
    "joins.failed": "Не вдалося приєднатися до цієї кімнати",
    "joins.section": "Приєднання",
    "joins.dismiss": "Закрити",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Реакції",
    "reactionsViewer.count":
        "{count, plural, one {# реакція} few {# реакції} many {# реакцій} other {# реакції}}",
    "reactionsViewer.empty": "Це повідомлення не має реакцій.",
    "reactionsViewer.removeYours": "Прибрати вашу реакцію",
    "reactionsViewer.sending": "надсилання…",
    "reactionsViewer.couldNotRemove": "Не вдалося прибрати вашу реакцію.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "ще +{overflow}",
    "reactorPopover.reactedWith": "Відреагували з {label}",
    "reactorPopover.userList": "Список користувачів",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Редагувати вкладення",
    "renameAttachmentDialog.filename": "Назва файлу",
    "renameAttachmentDialog.playAsGif": "Відтворювати як GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Відтворюється по колу без звуку, як GIF.",
    "renameAttachmentDialog.markSpoiler": "Позначити як спойлер",
    "renameAttachmentDialog.markSpoilerHint":
        "Приховує зображення під обкладинкою, доки його не натиснуть.",
    "renameThreadDialog.nameThread": "Назвати гілку",
    "renameThreadDialog.renameThread": "Перейменувати гілку",
    "renameThreadDialog.threadName": "Назва гілки",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Усі в кімнаті бачать цю назву в Zam. Інші застосунки Matrix її не показують.",
    "renameThreadDialog.removeName": "Вилучити назву",
    "renameThreadDialog.couldNotSaveTheName": "Не вдалося зберегти назву",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Огляд кімнат",
    "roomDirectory.onYourHomeserver": "на вашому домашньому сервері",
    "roomDirectory.publicRooms": "Публічні кімнати {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} кімнат",
    "roomDirectory.searchRooms": "Пошук кімнат…",
    "roomDirectory.serverOptional": "Сервер (необов’язково)",
    "roomDirectory.search": "Пошук",
    "roomDirectory.changeServer": "Змінити сервер",
    "roomDirectory.joined": "Ви учасник",
    "roomDirectory.noRoomsFound": "Кімнат не знайдено.",
    "roomDirectory.space": "Простір",
    "roomDirectory.open": "Відкрита",
    "roomDirectory.knockOnly": "Лише за запитом",
    "roomDirectory.requestToJoin": "Попросити приєднатися",
    "roomDirectory.requested": "Запит надіслано",
    "roomDirectory.somethingWentWrong": "Щось пішло не так",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Політики кімнати",
    "roomInfo.policyServer": "Сервер політик: {server}",
    "roomInfo.aclBlocked": "Заблоковані сервери: {servers}",
    "roomInfo.aclOnly": "Лише ці сервери: {servers}",
    "roomInfo.aclNoneAllowed": "Жоден сервер не дозволений",
    "roomInfo.aclIpBlocked": "Сервери з IP-адресою заблоковано",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "Більше параметрів кімнати",
    "roomHeaderOverflowMenu.unread": "непрочитано",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} непрочитана згадка} few {{badge} непрочитані згадки} many {{badge} непрочитаних згадок} other {{badge} непрочитаної згадки}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} закріплене повідомлення} few {{badge} закріплені повідомлення} many {{badge} закріплених повідомлень} other {{badge} закріпленого повідомлення}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} непрочитане сповіщення} few {{badge} непрочитані сповіщення} many {{badge} непрочитаних сповіщень} other {{badge} непрочитаного сповіщення}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} елемент} few {{badge} елементи} many {{badge} елементів} other {{badge} елемента}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} учасник} few {{badge} учасники} many {{badge} учасників} other {{badge} учасника}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Завершити впорядкування",
    "roomList.reorderRooms": "Впорядкувати кімнати",
    "roomList.spaceSettings": "Налаштування простору",
    "roomList.sortDmsBy": "Сортувати ОП",
    "roomList.dmSortRecent": "За останнім повідомленням",
    "roomList.dmSortUnread": "Спершу непрочитані",
    "roomList.dmSortOnline": "Спершу в мережі",
    "roomList.dmSortName": "За ім'ям (А–Я)",
    "roomList.sortRoomsBy": "Сортувати кімнати",
    "roomList.sortRooms": "Сортування кімнат",
    "roomList.sortDms": "Сортування особистих повідомлень",
    "roomList.roomSortManual": "За замовчуванням",
    "roomList.roomSortRecent": "Останнє повідомлення",
    "roomList.roomSortUnread": "Спочатку непрочитані",
    "roomList.roomSortMentions": "Спочатку згадки",
    "roomList.roomSortName": "За ім'ям (А–Я)",
    "roomList.roomSortCreatedOldest": "За датою створення (спочатку старі)",
    "roomList.roomSortCreatedNewest": "За датою створення (спочатку нові)",
    "roomList.searchMessages": "Пошук повідомлень",
    "roomList.pendingInvites": "Запрошення в очікуванні",
    "roomList.wantsToMessageYou": "Хоче вам написати",
    "roomList.showAllInvites": "Показати всі запрошення ({count})",
    "roomList.inVoice": "{name} - у голосовому",
    "roomList.orderValue": "Значення порядку",
    "roomList.roomSettings": "Налаштування кімнати",
    "roomList.favourites": "Вибране",
    "roomList.channels": "Кімнати",
    "roomList.rooms": "Кімнати",
    "roomList.lowPriority": "Низький пріоритет",
    "roomList.browseRooms": "Огляд кімнат",
    "roomList.members": "Учасників: {numMembers}",
    "roomList.requested": "Запит надіслано",
    "roomList.cancelRequest": "Скасувати запит",
    "roomList.youCanTJoinThisRoom":
        "Ви не можете приєднатися до цієї кімнати напряму - попросити дозволу приєднатися?",
    "roomList.notNow": "Не зараз",
    "roomList.requestToJoin": "Попросити приєднатися",
    "roomList.muted": "Без звуку",
    "roomList.directMessages": "Особисті повідомлення",
    "roomList.previewYou": "Ви: {text}",
    "roomList.search": "Пошук кімнат",
    "roomList.oldRooms": "Старі кімнати",
    "roomList.filterPlaceholder": "Знайти кімнату",
    "roomList.filterNoMatches": "Немає відповідних кімнат",
    "roomList.filterClear": "Очистити",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Розмови",
    "roomList.noRoomsYet": "Кімнат ще немає",
    "roomList.emptyCategory": "Немає кімнат",
    "roomList.copyRoomLink": "Копіювати посилання на кімнату",
    "roomList.markAsRead": "Позначити прочитаним",
    "roomList.markAsUnread": "Позначити як непрочитане",
    "roomList.addToSpace": "Додати до простору",
    "roomList.clickAgainToLeave": "Клацніть ще раз, щоб вийти",
    "roomList.clickAgainToLeaveLastMember":
        "Ви єдиний учасник, тож після вашого виходу ніхто не зможе приєднатися. Клацніть ще раз, щоб вийти",
    "roomList.leaveRoom": "Вийти з кімнати",
    "roomList.couldNotSendTheJoinRequest":
        "Не вдалося надіслати запит на приєднання",
    "roomList.orderMustBeBetween0And":
        "Порядок має бути між 0 і 1 - натомість використано {value}.",
    "roomList.failedToSetOrder": "Не вдалося задати порядок",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Перейти до повідомлення",
    "roomMediaPanel.media": "Медіа",
    "roomMediaPanel.closeMediaPanel": "Закрити панель медіа",
    "roomMediaPanel.hideWidgetInvites": "Приховати запрошення віджетів",
    "roomMediaPanel.showWidgetInvites": "Показати запрошення віджетів",
    "roomMediaPanel.media2": "Медіа ({length}{value})",
    "roomMediaPanel.files": "Файли ({length}{value})",
    "roomMediaPanel.tryAgain": "Спробувати знову",
    "roomMediaPanel.play": "{name} - відтворити",
    "roomMediaPanel.video": "Відео",
    "roomMediaPanel.audio": "Аудіо",
    "roomMediaPanel.file": "Файл",
    "roomMediaPanel.decryptingMedia": "Розшифрування медіа",
    "roomMediaPanel.decryptingMedia2": "Розшифрування медіа...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "Не вдалося завантажити медіа",
    "roomMediaPanel.couldNotLoadThisMedia": "Не вдалося завантажити це медіа.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "Медіа в останніх кількох сотнях повідомлень не знайдено.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "Файлів в останніх кількох сотнях повідомлень не знайдено.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "У цій кімнаті ще немає зображень чи відео.",
    "roomMediaPanel.noFilesInThisRoomYet": "У цій кімнаті ще немає файлів.",
    "roomMediaPanel.couldNotLoadMedia": "Не вдалося завантажити медіа.",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "Не вдалося завантажити більше медіа.",
    "roomMediaPanel.failedToDownloadAttachment":
        "Не вдалося завантажити вкладення",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Закрити налаштування",
    "roomSettings.settings": "{name} - Налаштування",
    "roomSettings.roomAvatar": "Аватар кімнати",
    "roomSettings.roomName": "Назва кімнати",
    "roomSettings.saved": "Збережено!",
    "roomSettings.saveChanges": "Зберегти зміни",
    "roomSettings.advanced": "Додатково",
    "roomSettings.spaceId": "ID простору",
    "roomSettings.publicAddress": "Публічна адреса",
    "roomSettings.roomId": "ID кімнати",
    "roomSettings.copied": "Скопійовано!",
    "roomSettings.roomVersionV": "Версія кімнати: v{getVersion}",
    "roomSettings.upgradeRoom": "Оновити кімнату…",
    "roomSettings.thisCreatesANewRoomOn":
        "Це створює нову кімнату версії v{recommendedVersion} і позначає цю як замінену. Учасників буде спрямовано до нової кімнати.",
    "roomSettings.upgrading": "Оновлення…",
    "roomSettings.upgradeRoom2": "Оновити кімнату",
    "roomSettings.additionalCreators": "Додаткові творці (кімната v12)",
    "roomSettings.additionalCreatorsHint":
        "Інші користувачі, які разом із вами стануть творцями оновленої кімнати. У кімнаті v12 владу творця неможливо забрати.",
    "roomSettings.whoCanJoin": "Хто може приєднатися?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Учасники простору - приєднатися може будь-хто з {parentSpaceNames}",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Учасники простору - приєднатися може будь-хто з батьківського простору",
    "roomSettings.joinRuleInvite":
        "За запрошенням - учасників потрібно запрошувати",
    "roomSettings.joinRuleKnock":
        "За запитом - користувачі можуть попросити приєднатися",
    "roomSettings.joinRulePublic": "Відкрита - приєднатися може будь-хто",
    "roomSettings.messageHistory": "Історія повідомлень",
    "roomSettings.historyWorldReadable": "Усі (зокрема гості)",
    "roomSettings.historyShared": "Усі, хто приєднався",
    "roomSettings.historyInvited": "Учасники з моменту запрошення",
    "roomSettings.historyJoined": "Учасники з моменту приєднання",
    "roomSettings.guestAccess": "Гостьовий доступ",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Дозволити гостям приєднуватися без облікового запису",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Гості - це анонімні облікові записи, які домашній сервер створює на вимогу. Багато серверів повністю вимикають реєстрацію гостей, і тоді це не діє.",
    "roomSettings.discoverability": "Можливість знайти",
    "roomSettings.addresses": "Адреси",
    "roomSettings.loadingAddresses": "Завантаження адрес…",
    "roomSettings.noAddressesYet": "Адрес ще немає.",
    "roomSettings.main": "Основна",
    "roomSettings.remove": "Вилучити {alias}",
    "roomSettings.mainAddress": "Основна адреса",
    "roomSettings.joinPublic": "Відкрита",
    "roomSettings.joinInvite": "За запрошенням",
    "roomSettings.joinKnock": "За запитом",
    "roomSettings.joinSpace": "Учасники простору",
    "roomSettings.noMainAddress": "Немає основної адреси",
    "roomSettings.set": "Задати",
    "roomSettings.myRoom": "my-room",
    "roomSettings.serverAccessControl": "Керування доступом серверів",
    "roomSettings.policyServer": "Сервер політик",
    "roomSettings.policyServerNone": "Немає",
    "roomSettings.policyServerHint":
        "Домашні сервери просять цей сервер схвалювати кожне повідомлення в кімнаті. Його правила встановлює той, хто ним керує.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Керуйте тим, які домашні сервери можуть брати участь у цій кімнаті. Символи підстановки:",
    "roomSettings.matchesAnyCharacters": "відповідає будь-яким символам,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "відповідає одному. Заборонені сервери виключаються з федерації для цієї кімнати.",
    "roomSettings.noServerAclIsSetAll":
        "ACL сервера не задано. Брати участь можуть усі сервери.",
    "roomSettings.allowedServersOnePerLine":
        "Дозволені сервери (по одному в рядку)",
    "roomSettings.deniedServersOnePerLine":
        "Заборонені сервери (по одному в рядку)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Дозволити сервери, ідентифіковані за прямою IP-адресою",
    "roomSettings.saveServerAcl": "Зберегти ACL сервера",
    "roomSettings.youDoNotHavePermissionTo":
        "Ви не маєте дозволу редагувати ACL серверів для цієї кімнати.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Застосовується до простору та всіх його кімнат.",
    "roomSettings.notificationLevel": "Рівень сповіщень",
    "roomSettings.encryption": "Шифрування",
    "roomSettings.encrypted": "Зашифровано",
    "roomSettings.notEncrypted": "Не зашифровано",
    "roomSettings.messagesInThisRoomAreEnd":
        "Повідомлення в цій кімнаті мають наскрізне шифрування. Це неможливо вимкнути.",
    "roomSettings.roomKey": "Ключ кімнати",
    "roomSettings.resetRoomKey": "Скинути ключ кімнати",
    "roomSettings.resetRoomKeyHint":
        "Якщо люди не можуть прочитати ваші повідомлення тут, ваше наступне повідомлення використає новий ключ і знову поділиться ним з кожним сеансом у кімнаті.",
    "roomSettings.couldNotResetRoomKey": "Не вдалося скинути ключ кімнати",
    "roomSettings.enableEncryption": "Увімкнути шифрування",
    "roomSettings.typeToConfirm":
        "Введіть {ENABLE_ENCRYPTION_CONFIRM_PHRASE}, щоб підтвердити",
    "roomSettings.enabling": "Увімкнення…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Рівень прав, потрібний для кожної дії (0–100).",
    "roomSettings.nameAnyThread": "Називати будь-яку гілку",
    "roomSettings.joinCallsVoiceVideo":
        "Приєднуватися до викликів (голос/відео)",
    "roomSettings.perm.groupMessages": "Повідомлення",
    "roomSettings.perm.groupCalls": "Виклики та місцезнаходження",
    "roomSettings.perm.groupRoom": "Налаштування кімнати",
    "roomSettings.perm.groupModeration": "Учасники та модерація",
    "roomSettings.perm.groupDefaults": "Загальні значення за замовчуванням",
    "roomSettings.perm.groupCustom": "Власні типи подій",
    "roomSettings.perm.sendMessages": "Надсилати повідомлення",
    "roomSettings.perm.sendStickers": "Надсилати стікери",
    "roomSettings.perm.react": "Додавати реакції",
    "roomSettings.perm.redactOwn": "Видаляти власні повідомлення та реакції",
    "roomSettings.perm.createPolls": "Створювати опитування",
    "roomSettings.perm.votePolls": "Голосувати в опитуваннях",
    "roomSettings.perm.endPolls": "Завершувати опитування",
    "roomSettings.perm.nameThreads": "Називати власні гілки",
    "roomSettings.perm.offerFiles": "Пропонувати прямі передачі файлів",
    "roomSettings.perm.ringCalls":
        "Викликати учасників під час початку виклику",
    "roomSettings.perm.disconnectFromCall": "Відключати інших від викликів",
    "roomSettings.perm.liveLocation":
        "Ділитися місцезнаходженням у реальному часі",
    "roomSettings.perm.roomName": "Змінювати назву",
    "roomSettings.perm.roomTopic": "Змінювати тему",
    "roomSettings.perm.roomAvatar": "Змінювати аватар",
    "roomSettings.perm.roomAddresses": "Змінювати адреси",
    "roomSettings.perm.joinRules": "Змінювати, хто може приєднатися",
    "roomSettings.perm.historyVisibility": "Змінювати видимість історії",
    "roomSettings.perm.guestAccess": "Змінювати доступ для гостей",
    "roomSettings.perm.encryption": "Вмикати шифрування",
    "roomSettings.perm.powerLevels": "Змінювати дозволи та ролі",
    "roomSettings.perm.serverAcl": "Змінювати список доступу серверів",
    "roomSettings.perm.pins": "Закріплювати повідомлення",
    "roomSettings.perm.spaceChildren": "Керувати кімнатами в цьому просторі",
    "roomSettings.perm.roleTags": "Редагувати теги ролей",
    "roomSettings.perm.widgets": "Керувати віджетами",
    "roomSettings.perm.emotes": "Керувати емодзі та стікерами",
    "roomSettings.perm.soundboard": "Керувати саундбордом",
    "roomSettings.perm.upgrade": "Оновлювати кімнату",
    "roomSettings.perm.invite": "Запрошувати учасників",
    "roomSettings.perm.kick": "Виключати учасників",
    "roomSettings.perm.ban": "Блокувати учасників",
    "roomSettings.perm.redactOthers": "Видаляти чужі повідомлення",
    "roomSettings.perm.usersDefault": "Рівень учасників за замовчуванням",
    "roomSettings.perm.eventsDefault": "Інші події",
    "roomSettings.perm.eventsDefaultHint":
        "Будь-який тип події, що не стосується стану, без власного рівня вище.",
    "roomSettings.perm.stateDefault": "Інші зміни налаштувань",
    "roomSettings.perm.stateDefaultHint":
        "Будь-який тип події стану без власного рівня вище.",
    "roomSettings.perm.inherited": "за замовчуванням",
    "roomSettings.perm.mixed": "змішаний",
    "roomSettings.perm.mixedValue": "Різні",
    "roomSettings.perm.customLevel": "Власний рівень",
    "roomSettings.perm.mixedHint":
        "Ці типи подій мають різні рівні. Зміна тут задасть їх усі.",
    "roomSettings.perm.useDefault": "Використовувати за замовчуванням",
    "roomSettings.perm.encryptedLocked":
        "Тут діє шифрування, тож це слідує за «Надсилати повідомлення».",
    "roomSettings.perm.encryptedNote":
        "Ця кімната зашифрована. Сервер бачить більшість повідомлень лише як зашифровані події, тому стікери, опитування, назви гілок і пропозиції файлів слідують за «Надсилати повідомлення». Реакції та видалення не шифруються і мають власні рівні.",
    "roomSettings.perm.customHint":
        "Задайте рівень для будь-якого іншого типу події, наприклад надісланого ботом або іншим клієнтом.",
    "roomSettings.perm.customTypePlaceholder":
        "Тип події, напр. com.example.event",
    "roomSettings.perm.addCustom": "Додати",
    "roomSettings.perm.removeCustom": "Видалити",
    "roomSettings.perm.customTypeEmpty": "Введіть тип події",
    "roomSettings.perm.customTypeInvalid": "Тип події не може містити пробіли",
    "roomSettings.perm.customTypeTooLong": "Цей тип події занадто довгий",
    "roomSettings.perm.customTypeExists":
        "Для цього типу події вже задано рівень",
    "roomSettings.invite": "Запрошувати",
    "roomSettings.searchMembers": "Пошук учасників…",
    "roomSettings.banned": "Заблоковані ({length})",
    "roomSettings.pendingJoinRequests":
        "Запити на приєднання в очікуванні ({length})",
    "roomSettings.deny": "Відхилити",
    "roomSettings.approve": "Схвалити",
    "roomSettings.unban": "Розблокувати",
    "roomSettings.noBannedMembers": "Заблокованих учасників немає",
    "roomSettings.you": " (ви)",
    "roomSettings.setRole": "Призначити роль…",
    "roomSettings.admin100": "Адміністратор (100)",
    "roomSettings.moderator50": "Модератор (50)",
    "roomSettings.member0": "Учасник (0)",
    "roomSettings.roleTags": "Теги ролей",
    "roomSettings.roleTagsHint":
        "Назва, колір і значок для кожного рівня прав (MSC3949). Рівні без тега використовують найближчий нижчий.",
    "roomSettings.roleTagLevel": "Рівень прав",
    "roomSettings.roleTagName": "Назва",
    "roomSettings.roleTagColor": "Колір",
    "roomSettings.roleTagIcon": "Значок (емодзі)",
    "roomSettings.roleTagPickEmoji": "Вибрати емодзі",
    "roomSettings.roleTagUploadIcon": "Завантажити зображення",
    "roomSettings.roleTagRemoveIcon": "Видалити значок",
    "roomSettings.addRoleTag": "Додати тег",
    "roomSettings.removeRoleTag": "Видалити тег",
    "roomSettings.saveRoleTags": "Зберегти теги",
    "roomSettings.roleTagsSaved": "Теги ролей збережено",
    "roomSettings.roleTagsSaveFailed":
        "Не вдалося зберегти теги ролей: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "Два теги використовують рівень прав {level}",
    "roomSettings.roleTagNameRequired": "Кожен тег потребує назви",
    "roomSettings.roleTagLevelInvalid": "Рівень прав має бути цілим числом",
    "roomSettings.roleTagClearColor": "Прибрати колір",
    "roomSettings.customLevel": "Власний ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "У цій кімнаті ще немає тегів; показано стандартні.",
    "roomSettings.muted1": "Заглушений (-1)",
    "roomSettings.kick": "Виключити",
    "roomSettings.ban": "Заблокувати",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Приховувати повідомлення цього користувача всюди (зберігається у вашому обліковому записі)",
    "roomSettings.setThe": "Задайте поле",
    "roomSettings.fieldOnEachChildRoomTo":
        "у кожній дочірній кімнаті, щоб керувати порядком сортування (лексикографічним). Залиште порожнім, щоб сортувати за часом створення.",
    "roomSettings.suggested": "Рекомендована",
    "roomSettings.removeSuggestedHint": "Прибрати позначку рекомендації",
    "roomSettings.markAsSuggested": "Позначити як рекомендовану",
    "roomSettings.unsuggest": "Не рекомендувати",
    "roomSettings.suggest": "Рекомендувати",
    "roomSettings.order": "порядок",
    "roomSettings.removeFromSpace": "Вилучити з простору",
    "roomSettings.noChildRooms": "Немає дочірніх кімнат",
    "roomSettings.useYourGlobalNotificationSettings":
        "Використовувати ваші загальні налаштування сповіщень.",
    "notificationLevel.all": "Усі",
    "notificationLevel.mentions": "Згадки",
    "notificationLevel.mute": "Заглушити",
    "roomSettings.allMessages": "Усі повідомлення",
    "roomSettings.notifyForEveryMessage": "Сповіщати про кожне повідомлення.",
    "roomSettings.mentionsOnly": "Лише згадки",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Сповіщати лише про @згадки та ключові слова.",
    "roomSettings.neverNotify": "Ніколи не сповіщати.",
    "roomSettings.failedToUpdateNotifications":
        "Не вдалося оновити сповіщення.",
    "roomSettings.failedToEnableEncryption": "Не вдалося ввімкнути шифрування",
    "roomSettings.failedToSave": "Не вдалося зберегти",
    "roomSettings.uploadFailed": "Не вдалося вивантажити",
    "roomSettings.failedToUpgradeRoom": "Не вдалося оновити кімнату",
    "roomSettings.failedToSaveServerAcl": "Не вдалося зберегти ACL сервера",
    "roomSettings.couldNotChangeVisibility": "Не вдалося змінити видимість",
    "roomSettings.couldNotLoadThisRoomS":
        "Не вдалося завантажити адреси цієї кімнати",
    "roomSettings.couldNotAddThatAddress": "Не вдалося додати цю адресу",
    "roomSettings.thisAddressIsPublishedAsOne":
        "Ця адреса опублікована як одна з адрес кімнати, а ви не маєте дозволу скасовувати її публікацію, тож її не можна вилучити. Зверніться до адміністратора кімнати.",
    "roomSettings.couldNotRemoveThatAddress": "Не вдалося вилучити цю адресу",
    "roomSettings.couldNotSetTheMainAddress":
        "Не вдалося задати основну адресу",
    "roomSettings.failed": "Не вдалося",
    "roomSettings.muted": "Заглушений",
    "roomSettings.admin": "Адміністратор",
    "roomSettings.moderator": "Модератор",
    "roomSettings.member": "Учасник",
    "roomSettings.creatorLabel": "Творець",
    "roomSettings.failedToUpdateSuggestion": "Не вдалося оновити рекомендацію",
    "roomSettings.listThisRoomInTheServerDirectory":
        "Включити цю кімнату до каталогу сервера",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "Включити цей простір до каталогу сервера",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Включає кімнату за ID. Щоб її можна було знайти за назвою, потрібна ще й опублікована адреса - додайте її нижче.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Включає простір за ID. Щоб його можна було знайти за назвою, потрібна ще й опублікована адреса - додайте її нижче.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "Опублікована адреса дозволяє людям знаходити цю кімнату й приєднуватися до неї за назвою, а не за ID.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "Опублікована адреса дозволяє людям знаходити цей простір і приєднуватися до нього за назвою, а не за ID.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Виберіть, як ця кімната сповіщає вас.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Виберіть, як цей простір сповіщає вас.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Виберіть, що показати",
    "screenSharePicker.noPreview": "Без попереднього перегляду",
    "screenSharePicker.screens": "Екрани",
    "screenSharePicker.windows": "Вікна",
    "screenSharePicker.quality": "Якість: {quality}",
    "screenSharePicker.audio": "Звук",
    "screenSharePicker.audioAuto": "Застосунок вікна або весь звук для екрана",
    "screenSharePicker.audioSystemExceptZam": "Увесь звук, окрім Zam",
    "screenSharePicker.audioSystem": "Увесь системний звук",
    "screenSharePicker.audioApps": "Застосунки",
    "screenSharePicker.audioNone": "Без звуку",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Роздільна здатність",
    "screenShareQualityChips.frameRate": "Частота кадрів",
    "screenShareQualityChips.fps": "{f} кадр/с",
    "screenShareQualityChips.videoCodec": "Відеокодек",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "Кодується на вашій відеокарті",
    "screenShareQualityChips.codecSoftware": "Кодується на вашому процесорі",
    "screenShareQualityChips.codecHint":
        "Для вашої камери та показу екрана. Перелічено лише кодеки, які можуть відтворити всі учасники виклику.",
    "screenShareQualityChips.codecBackupHint":
        "Хтось у виклику не може відтворити {codec}, тому він отримує копію H.264, яка потребує більше вихідного трафіку.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Хтось у цьому зашифрованому виклику не може відтворити {picked}, тож ви надсилаєте {current}, доки цей учасник не вийде.",
    "screenShareQualityChips.bitrate": "Макс. бітрейт",
    "screenShareQualityChips.bitrateUpTo": "До",
    "screenShareQualityChips.bitrateCapHint":
        "Це межа, а не ціль: показ екрана використовує лише те, що потрібно зображенню й що може передати ваше з’єднання, аж до цього значення.",
    "screenShareQualityChips.bitrateAuto": "Автоматично",
    "screenShareQualityChips.bitrateAutoHint":
        "Без обмежень: трансляція надсилає стільки, скільки зараз витримує ваше з'єднання, і знижує потік, коли канал заповнюється або глядач відстає.",
    "screenShareQualityChips.bitrateAutoNow":
        "Ваше вивантаження зараз близько {upload}.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Швидкість вивантаження відстежується наживо, поки ви надсилаєте відео.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Обмежено швидкістю вивантаження, яку ви вказали: {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Необов'язково. Вкажіть швидкість вивантаження, щоб трансляція її не перевищувала; залиште порожнім, щоб слідувати за з'єднанням.",
    "screenShareQualityChips.uploadOverride": "Швидкість вивантаження (Мбіт/с)",
    "screenShareQualityChips.uploadOverrideAuto": "Авто",
    "screenShareQualityChips.kbps": "{n} кбіт/с",
    "screenShareQualityChips.mbps": "{n} Мбіт/с",
    "screenShareQualityChips.nativeCapture": "Помічник захоплення Windows",
    "screenShareQualityChips.nativeCaptureHint":
        "Захоплює та кодує трансляцію в окремому процесі, щоб вимоглива гра не спричиняла ривків. Застосується до наступної трансляції.",
    "screenShareQualityChips.obsCapture": "Захоплення ігор OBS",
    "screenShareQualityChips.obsCaptureBusy":
        "Завантаження файлів захоплення ігор OBS...",
    "screenShareQualityChips.obsCaptureSource":
        "Використовує файли захоплення ігор OBS Studio 33.0.3 (GPL-2.0-or-later), завантажені з релізу OBS на GitHub.",
    "screenShareQualityChips.obsCaptureLicense": "Ліцензія",
    "screenShareQualityChips.obsCaptureSourceCode": "Вихідний код",
    "screenShareQualityChips.obsCaptureSourceArchive": "Архів вихідного коду",
    "screenShareQualityChips.borderlessCapture": "Захоплення вікна без рамки",
    "screenShareQualityChips.borderlessCaptureHint":
        "Приховує жовту рамку навколо спільних вікон у Windows 10. Використовує більше ресурсів процесора та додає невелику затримку.",
    "screenShareQualityChips.obsCaptureHelp":
        "Використовує файли захоплення ігор OBS Studio. Античіт має сприймати це як захоплення ігор OBS, але Zam не може гарантувати, що це не буде заблоковано чи позначено. Використовуйте на свій ризик.",
    "screenShareQualityChips.obsCaptureFailed":
        "Не вдалося налаштувати захоплення ігор OBS. Перевірте з'єднання та спробуйте ще раз.",
    "screenShareQualityChips.shareSystemAudio": "Ділитися системним звуком",
    "screenShareQualityChips.appliesToNextShare":
        "Застосовується до наступного показу",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Ділитися системним звуком (застосовується до наступного показу)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality": "Якість показу екрана",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Показано останнє завантажене значення - воно може бути застарілим.",
    "securitySettings.securityEncryption": "Безпека та шифрування",
    "securitySettings.setUpRecoverySoYourCross":
        "Налаштуйте відновлення, щоб ваша ідентичність перехресного підписування й історія зашифрованих повідомлень зберігалися після виходу на кожному пристрої.",
    "securitySettings.verification": "Верифікація",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Стан шифрування в цьому сеансі невідомий.",
    "securitySettings.endToEndEncryption": "Наскрізне шифрування",
    "securitySettings.crossSigning": "Перехресне підписування",
    "securitySettings.recoverySecureBackup":
        "Відновлення (захищена резервна копія)",
    "securitySettings.keysInSecretStorage": "Ключі в захищеному сховищі",
    "securitySettings.passphraseUnlock": "Розблокування парольною фразою",
    "securitySettings.thisSession": "Цей сеанс",
    "securitySettings.backupKeyOnThisSession":
        "Ключ резервної копії в цьому сеансі",
    "securitySettings.statusUnknown": "Невідомо",
    "securitySettings.statusReady": "Готово",
    "securitySettings.statusSetUp": "Налаштовано",
    "securitySettings.statusStored": "Збережено",
    "securitySettings.statusNotStored": "Не збережено",
    "securitySettings.statusAvailable": "Доступно",
    "securitySettings.statusKeyOnly": "Лише ключ",
    "securitySettings.statusMatches": "Збігається",
    "securitySettings.statusNotLoaded": "Не завантажено",
    "securitySettings.recoveryKeyId": "ID ключа відновлення:",
    "securitySettings.setUpRecovery": "Налаштувати відновлення",
    "securitySettings.approveOnAccountPageHint":
        "Ваш сервер може попросити схвалити це на сторінці облікового запису.",
    "securitySettings.approveOnAccountPage":
        "Схвалити на сторінці облікового запису",
    "securitySettings.approveOnAccountPageBody":
        "Ваш сервер потребує, щоб ви дозволили цю зміну. Відкрийте сторінку облікового запису, схваліть скидання вашої криптографічної ідентичності, а потім поверніться й продовжуйте.",
    "securitySettings.approveOnAccountPageRetry":
        "Сервер ще не побачив схвалення. Схваліть його на сторінці облікового запису, а потім продовжуйте.",
    "securitySettings.openAccountPage": "Відкрити сторінку облікового запису",
    "securitySettings.iVeApprovedIt": "Я схвалив(-ла)",
    "securitySettings.weLlCreateA": "Ми створимо",
    "securitySettings.recoveryKey": "ключ відновлення",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- одноразовий код, що розблоковує вашу зашифровану історію та верифікує нові сеанси. Зберігайте його в надійному місці, наприклад у менеджері паролів; він показується лише один раз, і ми не можемо відновити його для вас.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Підтвердьте пароль облікового запису, щоб створити ваші ключі шифрування.",
    "securitySettings.accountPassword": "Пароль облікового запису",
    "securitySettings.alsoLetMeUnlockWithA":
        "Також дозволити розблокування парольною фразою, яку я виберу (необов’язково - ваш ключ відновлення все одно працює й усе одно показується).",
    "securitySettings.recoveryPassphrase": "Парольна фраза відновлення",
    "securitySettings.atLeastCharactersWeCanT":
        "Щонайменше {MIN_PASSPHRASE_LENGTH} символів. Ми не можемо скинути її для вас.",
    "securitySettings.settingUp": "Налаштування…",
    "securitySettings.continue": "Продовжити",
    "securitySettings.saveYourRecoveryKey": "Збережіть свій ключ відновлення",
    "securitySettings.thisIsShown": "Це показується",
    "securitySettings.onlyOnce": "лише один раз",
    "securitySettings.storeItNowWithoutItYou":
        ". Збережіть його зараз - без нього ви не зможете відновити зашифровану історію, якщо втратите доступ до своїх сеансів.",
    "securitySettings.copied": "Скопійовано",
    "securitySettings.copyKey": "Копіювати ключ",
    "securitySettings.youCanAlsoUnlockWithThe":
        "Ви також можете розблокувати парольною фразою, яку вибрали. Усе одно збережіть ключ - це єдиний шлях, якщо ви забудете парольну фразу.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "Я зберіг(-ла) свій ключ відновлення в надійному місці.",
    "securitySettings.done": "Готово",
    "securitySettings.keysNotOnServer":
        "Ваші ключі перехресного підписування так і не дійшли до сервера",
    "securitySettings.keysNotOnServerHint":
        "Цей сеанс створив їх під час налаштування відновлення, але вивантаження не завершилося, тож жоден із ваших сеансів не може верифікувати інший. Вивантажте їх зараз, щоб це виправити.",
    "securitySettings.uploadKeys": "Вивантажити ключі",
    "securitySettings.couldNotUploadKeys": "Не вдалося вивантажити ваші ключі",
    "securitySettings.recoveryIsSetUp": "Відновлення налаштовано",
    "securitySettings.yourCrossSigningKeysAndA":
        "Ваші ключі перехресного підписування та резервна копія ключів надійно зберігаються на сервері під захистом вашого ключа відновлення.",
    "securitySettings.recoveryIsNotSetUp": "Відновлення не налаштовано",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "Цей обліковий запис не має ключа відновлення й резервної копії ключів, доки ви не завершите крок нижче.",
    "securitySettings.turnOn": "Увімкнути",
    "securitySettings.resetRecovery": "Скинути відновлення",
    "securitySettings.lostYourRecoveryKey": "Втратили ключ відновлення?",
    "securitySettings.resettingCreatesA": "Скидання створює",
    "securitySettings.new": "новий",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "ключ відновлення й замінює вашу поточну резервну копію. Ваш старий ключ відновлення перестане працювати, а інші сеанси може знадобитися верифікувати знову. Робіть це, лише якщо ви втратили поточний ключ.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Ваш старий ключ відновлення й резервну копію було скинуто, але нове відновлення не створено. Завершіть його налаштування зараз - ваші повідомлення не можна буде відновити в новому сеансі, доки ви цього не зробите.",
    "securitySettings.working": "Виконується…",
    "securitySettings.finishSettingUpRecovery":
        "Завершити налаштування відновлення",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Підтвердьте пароль облікового запису, щоб скинути відновлення.",
    "securitySettings.resetting": "Скидання…",
    "securitySettings.resetCreateNewKey": "Скинути й створити новий ключ",
    "securitySettings.messageHistoryBackup":
        "Резервна копія історії повідомлень",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Верифікувати цей сеанс і відновити історію",
    "securitySettings.recoveryKey2": "Ключ відновлення",
    "securitySettings.passphrase": "Парольна фраза",
    "securitySettings.enterYour": "Введіть",
    "securitySettings.recoveryPassphrase2": "парольну фразу відновлення",
    "securitySettings.toVerifyThisSessionAndRestore":
        "щоб верифікувати цей сеанс і відновити вашу історію зашифрованих повідомлень.",
    "securitySettings.offlineMessages": "Офлайн-повідомлення",
    "securitySettings.offlineMessagesOn": "Увімк.",
    "securitySettings.offlineMessagesOff": "Вимк.",
    "securitySettings.offlineMessagesHelp":
        "Тримає на сервері сеанс-замісник, щоб новий вхід міг прочитати повідомлення, надіслані, поки всі ваші сеанси були офлайн.",
    "securitySettings.turnOnOfflineMessages": "Увімкнути офлайн-повідомлення",
    "securitySettings.enterYourToTurnOnOffline": "Введіть",
    "securitySettings.toTurnOnOfflineMessages":
        "щоб увімкнути офлайн-повідомлення.",
    "securitySettings.offlineMessagesTurnedOn":
        "Офлайн-повідомлення увімкнено.",
    "securitySettings.offlineMessagesFailed":
        "Не вдалося увімкнути офлайн-повідомлення. Спробуйте пізніше.",
    "securitySettings.thisSessionIsNowVerified": "Цей сеанс верифіковано",
    "securitySettings.encryptedHistoryRestored":
        "Зашифровану історію відновлено",
    "securitySettings.couldNotSetUpRecovery":
        "Не вдалося налаштувати відновлення",
    "securitySettings.couldNotResetRecovery": "Не вдалося скинути відновлення",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Не вдалося завершити налаштування відновлення",
    "securitySettings.couldNotVerifyThisSession":
        "Не вдалося верифікувати цей сеанс",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Сканування сервера…",
    "serverSettings.what": "Можливості сервера",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "- це те, що він оголошує. Елементи, позначені «Невідомо», сервер не оголошує, і їх виявляють лише під час використання.",
    "serverSettings.accountMessaging": "Обліковий запис і обмін повідомленнями",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Голосові / відеовиклики (MatrixRTC)",
    "serverSettings.server": "Сервер",
    "serverSettings.latestSpecVersion": "Остання версія специфікації",
    "serverSettings.defaultRoomVersion": "Типова версія кімнати",
    "serverSettings.advertisedFeatures": "Оголошені можливості ({length})",
    "serverSettings.supported": "Підтримується",
    "serverSettings.notSupported": "Не підтримується",
    "serverSettings.unknown": "Невідомо",
    "serverSettings.changePassword": "Зміна пароля",
    "serverSettings.changeDisplayName": "Зміна показуваного імені",
    "serverSettings.changeAvatar": "Зміна аватара",
    "serverSettings.manageEmailsPhoneNumbers":
        "Керування адресами електронної пошти / номерами телефонів",
    "serverSettings.threads": "Гілки",
    "serverSettings.privateReadReceipts": "Приватні підтвердження прочитання",
    "serverSettings.sfuDiscoveryRtcFoci": "Виявлення SFU (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup":
        "Відкладені події (очищення викликів)",
    "serverSettings.failedToReadServerCapabilities":
        "Не вдалося прочитати можливості сервера",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Назва сеансу",
    "sessionSettings.current": "Поточний",
    "sessionSettings.rename": "Перейменувати",
    "sessionSettings.signOut": "Вийти?",
    "sessionSettings.signOut2": "Вийти",
    "sessionSettings.manageAtProvider": "Керувати",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Підтвердьте пароль облікового запису, щоб вийти з цього сеансу.",
    "sessionSettings.accountPassword": "Пароль облікового запису",
    "sessionSettings.signingOut": "Вихід…",
    "sessionSettings.encryption": "Шифрування",
    "sessionSettings.lastSeen": "Остання активність: {time}",
    "sessionSettings.active": "Активне",
    "sessionSettings.unavailable": "Недоступне",
    "sessionSettings.thisDeviceSKey": "Ключ цього пристрою",
    "sessionSettings.loadingDeviceKey": "Завантаження ключа пристрою…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "Наскрізне шифрування не вдалося запустити в цьому сеансі. Зашифровані кімнати показуватимуть заглушки.",
    "sessionSettings.encryptNewDirectMessages":
        "Шифрувати нові особисті повідомлення",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Вимкніть, якщо застосунок співрозмовника не вміє розшифровувати",
    "identityChange.own":
        "Ваші ключі перехресного підписування змінилися. Верифікуйте цей сеанс знову або скиньте й повторно підпишіть свої пристрої, перш ніж довіряти зашифрованим повідомленням.",
    "identityChange.other":
        "Ідентичність перехресного підписування користувача {user} змінилася. Зашифровані повідомлення йому утримуються, доки ви не приймете нову ідентичність.",
    "identityChange.accept": "Прийняти нову ідентичність",
    "identityChange.withdraw": "Скасувати верифікацію",
    "identityChange.dismiss": "Закрити попередження про ідентичність",
    "sessionSettings.excludeInsecureDevices":
        "Виключати пристрої без перехресного підписування",
    "sessionSettings.excludeInsecureDevicesHelp":
        "Ви не прочитаєте їхні повідомлення, а вони ваші",
    "sessionSettings.onlySendToVerifiedDevices":
        "Надсилати лише на верифіковані пристрої",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Непідтверджені пристрої, навіть ваші, їх не отримають",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Пристрої, на яких зараз виконано вхід у цей обліковий запис.",
    "sessionSettings.refreshing": "Оновлення…",
    "sessionSettings.refresh": "Оновити",
    "sessionSettings.loadingSessions": "Завантаження сеансів…",
    "sessionSettings.otherSessions": "Інші сеанси {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "Інших сеансів немає - ви ввійшли лише тут.",
    "sessionSettings.failedToLoadSessions": "Не вдалося завантажити сеанси",
    "sessionSettings.failedToRenameSession": "Не вдалося перейменувати сеанс",
    "sessionSettings.failedToSignOutSession": "Не вдалося вийти із сеансу",
    "sessionSettings.couldNotStartVerification":
        "Не вдалося розпочати верифікацію",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Поділитися місцезнаходженням",
    "shareLocationDialog.sendOnce": "Надіслати один раз",
    "shareLocationDialog.shareLive": "Ділитися наживо",
    "shareLocationDialog.locating": "Визначення місцезнаходження…",
    "shareLocationDialog.useMyCurrentLocation":
        "Використати моє поточне місцезнаходження",
    "shareLocationDialog.descriptionOptional": "Опис (необов’язково)",
    "shareLocationDialog.eGHomeTheCafOn": "напр. Дім, кав’ярня на розі…",
    "shareLocationDialog.duration": "Тривалість",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Ваше місцезнаходження наживо доступне цій кімнаті, доки ви не зупините або не спливе таймер.",
    "shareLocationDialog.sharing": "Надсилання…",
    "shareLocationDialog.share": "Поділитися",
    "shareLocationDialog.failedToStartLiveLocation":
        "Не вдалося розпочати показ місцезнаходження наживо",
    "shareLocationDialog.failedToShareLocation":
        "Не вдалося поділитися місцезнаходженням",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "Файлів, які не додано: {droppedFiles}. Ділитися можна щонайбільше {SHARE_MAX_FILES} файлами, по {value} МБ кожен і {value2} МБ загалом.",
    "shareTargetSheet.addAMessage": "Додайте повідомлення…",
    "shareTargetSheet.searchRooms": "Пошук кімнат",
    "shareTargetSheet.noJoinedRoomsFound":
        "Кімнат, до яких ви приєдналися, не знайдено",
    "shareTargetSheet.send": "Надіслати",
    "shareTargetSheet.shareToARoom": "Поділитися в кімнаті",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Головна",
    "homeLanding.swipeHint":
        "Проведіть праворуч або торкніться меню, щоб побачити свої кімнати.",
    "homeLanding.links": "Посилання",
    "homeLanding.homeserver.heading": "Ваш домашній сервер",
    "homeLanding.homeserver.url": "Адреса",
    "homeLanding.homeserver.software": "ПЗ сервера",
    "homeLanding.homeserver.liveKitCalling": "Дзвінки через LiveKit",
    "homeLanding.homeserver.delayedEvents":
        "Надійний вихід із дзвінка (відкладені події)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Автентифіковані медіа",
    "homeLanding.homeserver.signIn": "Вхід",
    "homeLanding.homeserver.signInOAuth": "OAuth (нова автентифікація)",
    "homeLanding.homeserver.signInPassword": "Пароль",
    "homeLanding.homeserver.moreDetails": "Докладніше",
    "spaceLandingPanel.subspaces": "Підпростори",
    "spaceLandingPanel.yourRooms": "Ваші кімнати",
    "spaceLandingPanel.loadingRooms": "Завантаження кімнат…",
    "spaceLandingPanel.browseRooms": "Огляд кімнат",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "Ви ще не приєдналися до жодної кімнати в {spaceName}. Виберіть одну, щоб почати.",
    "spaceLandingPanel.thereAreNoRoomsInYet": "У {spaceName} ще немає кімнат.",
    "spaceLandingPanel.thisSpace": "цей простір",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Не вдалося приєднатися до {value}. Спробуйте через «Огляд кімнат» у списку кімнат.",
    "spaceLandingPanel.thatRoom": "ту кімнату",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Особисті повідомлення",
    "spaceSidebar.outsideSpaces": "Кімнати поза просторами",
    "spaceSidebar.home": "Домівка",
    "spaceSidebar.addASpace": "Додати простір",
    "spaceSidebar.exploreRooms": "Огляд кімнат",
    "spaceSidebar.folderColor": "Колір теки",
    "spaceSidebar.addExistingRoomToSpace": "Додати наявну кімнату до простору",
    "spaceSidebar.noRoomsAvailableToAdd":
        "Немає кімнат, доступних для додавання.",
    "spaceSidebar.spaceSettings": "Налаштування простору",
    "spaceSidebar.copySpaceLink": "Копіювати посилання на простір",
    "spaceSidebar.markAsRead": "Позначити прочитаним",
    "spaceSidebar.createRoom": "Створити кімнату",
    "spaceSidebar.addExistingRoom": "Додати наявну кімнату",
    "spaceSidebar.removeFromFolder": "Вилучити з теки",
    "spaceSidebar.newFolder": "Нова тека",
    "spaceSidebar.clickAgainToLeave": "Клацніть ще раз, щоб вийти",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "Ви єдиний учасник, тож після вашого виходу ніхто не зможе приєднатися до цього простору. Клацніть ще раз, щоб вийти",
    "spaceSidebar.leaveSpace": "Вийти з простору",
    "spaceSidebar.setColor": "Задати колір",
    "spaceSidebar.dissolveFolder": "Розформувати теку",
    "spaceSidebar.folder": "Папка",
    "pinnedRooms.pinToSidebar": "Закріпити на бічній панелі",
    "pinnedRooms.unpinFromSidebar": "Відкріпити від бічної панелі",
    "pinnedRooms.saveFailed":
        "Не вдалося оновити закріплені кімнати. Спробуйте ще раз.",
    "spaceSidebar.liveBadge": "LIVE",
    "spaceSidebar.inVoiceCount": "{count} у голосовому каналі",
    "spaceSidebar.moreParticipants": "+{count} ще",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Відновлення сеансу…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Пошук стікерів…",
    "stickerPicker.searchStickers2": "Пошук стікерів",
    "stickerPicker.noStickerPacksAvailable": "Немає доступних наборів стікерів",
    "stickerPicker.myStickers": "Мої стікери",
    "stickerPicker.myStickers2": "Мої стікери",
    "stickerPicker.openEmoteSettings": "Додати або створити набори стікерів",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "themeColorEditor.themeColors": "Кольори теми",
    "themeColorEditor.presetName": "Назва шаблону",
    "themeColorEditor.savePreset": "Зберегти шаблон",
    "themeColorEditor.import": "Імпортувати",
    "themeColorEditor.pasteThemeCode": "Вставте код теми",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Копіювати поточний шаблон до буфера обміну",
    "themeColorEditor.copied": "Скопійовано!",
    "themeColorEditor.presets": "Шаблони",
    "themeColorEditor.delete": "Видалити?",
    "themeColorEditor.confirmDelete": "Підтвердити видалення {name}",
    "themeColorEditor.rename": "Перейменувати",
    "themeColorEditor.delete2": "Видалити {name}",
    "themeColorEditor.readOnlyPreset": "Шаблон лише для читання",
    "themeColorEditor.duplicateToCustomize": "Дублювати для налаштування",
    "themeColorEditor.colors": "Кольори",
    "themeColorEditor.backgrounds": "Фони",
    "themeColorEditor.resetToDefault": "Скинути до типового",
    "themeColorEditor.text": "Текст",
    "themeColorEditor.accentsSemantics": "Акценти та семантика",
    "themeColorEditor.presence": "Присутність",
    "themeColorEditor.details": "Деталі",
    "themeColorEditor.contrastWarnings": "Попередження про контраст",
    "themeColorEditor.messageDisplay": "Показ повідомлень",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Зберігається лише на цьому пристрої. Не синхронізується між вашими пристроями.",
    "themeColorEditor.interfaceScale": "Масштаб інтерфейсу: {percent}%",
    "themeColorEditor.messageTextScale":
        "Розмір тексту повідомлень: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "Змінює лише повідомлення в чаті та поле введення.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Масштабує весь текст і відступи в застосунку.",
    "themeColorEditor.font": "Шрифт",
    "themeColorEditor.custom": "Власний - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Замінити власний шрифт…",
    "themeColorEditor.uploadCustomFont": "Вивантажити власний шрифт…",
    "themeColorEditor.themeFont": "Шрифт теми",
    "themeColorEditor.themeCss": "CSS теми",
    "themeColorEditor.themeCssHint":
        "Передається разом із посиланнями на теми та синхронізованими темами. Посилання, імпорти та зовнішні шрифти або зображення видаляються.",
    "themeColorEditor.themeCssRemoved":
        "Деякі правила буде відкинуто: вони завантажують зовнішні ресурси, або CSS незавершений.",
    "themeCss.migrated":
        "Ваш власний CSS перенесено до теми «{name}» (Налаштування > Вигляд > редактор теми).",
    "themeCss.migratedPartly":
        "Ваш власний CSS перенесено до теми «{name}» (Налаштування > Вигляд > редактор теми). Правила, що завантажують зовнішні ресурси, видалено.",
    "themeCss.migrateDropped":
        "Ваш попередній власний CSS не вдалося перенести до теми: він завантажує лише зовнішні ресурси або його не вдалося прочитати. Він збережений на цьому пристрої.",
    "themeCss.migrateTooLarge":
        "Ваш попередній власний CSS завеликий, щоб перенести його до теми, тож він залишився на цьому пристрої.",
    "themeCss.migratedName": "Моя тема",
    "themeColorEditor.themeCssRecovery":
        "Якщо якесь правило робить Zam непридатним до використання, відкрийте його, додавши до адреси ?nocustomcss, щоб вимкнути CSS теми і повернутися.",
    "themeColorEditor.themeFontHint":
        "Передається разом з кодом теми. Зберігається на вашому сервері під час збереження теми.",
    "themeColorEditor.chooseFont": "Вибрати шрифт",
    "themeColorEditor.saveFont": "Зберегти шрифт",
    "themeColorEditor.removeFont": "Прибрати шрифт",
    "themeColorEditor.fontReadyToSave":
        "{name} готовий. Він завантажиться під час збереження.",
    "themeColorEditor.fontInUse": "Поточний шрифт: {name}",
    "themeColorEditor.fontTooLarge": "Файли шрифтів мають бути не більше 2 МБ.",
    "themeColorEditor.fontUnavailable":
        "Не вдалося завантажити цей шрифт на цьому пристрої: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "Браузер так і не завершив завантаження цього шрифта. Режим блокування на iPhone і iPad блокує користувацькі шрифти.",
    "themeColorEditor.fontLoadTimedOut.app":
        "Завантаження цього шрифту не завершилося. Режим блокування на iPhone та iPad забороняє власні шрифти.",
    "themeColorEditor.fontNotAFont": "Цей файл не є придатним шрифтом.",
    "themeColorEditor.fontUnsupportedType":
        "Виберіть шрифт .woff2, .woff, .ttf або .otf.",
    "themeColorEditor.fontUploadFailed":
        "Не вдалося завантажити шрифт. Спробуйте ще раз.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf або .otf до 10 МБ. Зберігається лише на цьому пристрої.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "Щодо жовтих бджіл, що ґулю з’їли, чи ж ви цього не знаєте? Фах - це все.",
    "themeColorEditor.cannotSavePreset": "Не вдалося зберегти шаблон",
    "themeColorEditor.notAValidThemeCode": "Недійсний код теми",
    "themeColorEditor.imported": "Імпортовано",
    "themeColorEditor.fromRepo": "З {repo} (v{version})",
    "themeCode.applyTheme": "Застосувати тему",
    "themeCode.applied": "Тему «{name}» застосовано",
    "themeCode.undo": "Скасувати",
    "themeCode.placeholder": "[Тема Zam: {name}]",
    "themeCode.placeholderUnnamed": "[Тема Zam]",
    "themeRepo.apply": "Застосувати",
    "themeRepo.fetchFailed": "Не вдалося завантажити тему (HTTP {status}).",
    "themeRepo.invalidTheme": "Файл теми недійсний.",
    "themeRepo.notInstalled": "Цю тему більше не встановлено.",
    "themeRepo.updateHint":
        "Замінює цю тему версією v{version} з репозиторію. Локальні зміни буде втрачено.",
    "themeRepo.updated": "{name} оновлено до v{version}.",
    "themeColorEditor.cannotImportPreset": "Не вдалося імпортувати шаблон",
    "themeColorEditor.copy": "{activePresetName} (копія)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Гілка",
    "threadPanel.collapseThread": "Згорнути гілку",
    "threadPanel.expandThread": "Розгорнути гілку",
    "threadPanel.closeThread": "Закрити гілку",
    "threadPanel.noRepliesYetStartTheThread":
        "Відповідей ще немає. Розпочніть гілку нижче.",
    "threadPanel.loadOlderReplies": "Завантажити старіші відповіді",

    // src/lib/components/layout/ThreadsListPanel.svelte
    "bridgedChannels.voice": "Голосовий канал",
    "bridgedChannels.stage": "Сцена",
    "bridgedChannels.announcement": "Канал оголошень",
    "bridgedChannels.forum": "Форум",
    "bridgedChannels.media": "Медіаканал",
    "bridgedChannels.privateThread": "Приватна гілка",
    "bridgedThreads.joinFailed": "Не вдалося приєднатися до гілки.",
    "bridgedThreads.joinThread": "Приєднатися до гілки",
    "bridgedThreads.threadRooms": "Кімнати гілок",
    "bridgedThreads.thread": "Гілка",
    "bridgedThreads.goToParent": "Перейти до {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# учасник} few {# учасники} many {# учасників} other {# учасника}}",
    "threadsListPanel.threads": "Гілки",
    "threadsListPanel.closeThreadsPanel": "Закрити панель гілок",
    "threadsListPanel.noThreadsInThisRoomYet": "У цій кімнаті ще немає гілок.",
    "threadsListPanel.youParticipated": "Ви брали участь",
    "threadsListPanel.unreadMentions": "Непрочитані згадки",
    "threadsListPanel.unreadReplies": "Непрочитані відповіді",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Не вдалося завантажити гілки для цієї кімнати.",
    "threadsListPanel.unknownSender": "Невідомо",
    "threadsListPanel.allThreads": "Усі гілки",
    "threadsListPanel.myThreads": "Мої гілки",
    "threadsListPanel.filterThreads": "Фільтр гілок",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "Ви тут не розпочинали гілок і не відповідали в жодній.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "На вашому пристрої закінчилося місце. Zam не може зберігати повідомлення чи ключі шифрування, доки ви не звільните місце.",
    "storageBanner.lowStorage":
        "На вашому пристрої майже закінчилося місце (залишилося {free}). Звільніть місце найближчим часом, інакше Zam не зможе зберігати повідомлення чи ключі шифрування.",
    "storageBanner.checkAgain": "Перевірити знову",
    "storageBanner.dismissLowStorageWarning":
        "Закрити попередження про сховище",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Додайте Zam на екран «Додому» (Поділитися, потім «На екран Додому»). Safari через тиждень видаляє дані невстановлених сайтів, зокрема вхід і ключі шифрування.",
    "installBanner.dismiss": "Закрити сповіщення про встановлення",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Ваш сервер досяг ліміту щомісячно активних користувачів, тому ваш обліковий запис зараз не може надсилати повідомлення й синхронізуватися.",
    "usageLimits.bannerDisabled":
        "Ваш сервер вимкнено адміністратором, тому ваш обліковий запис зараз не може надсилати повідомлення й синхронізуватися.",
    "usageLimits.bannerResource":
        "Ваш обліковий запис досяг ліміту використання на сервері, тому деякі дії зараз заблоковано.",
    "usageLimits.bannerMediaQuota":
        "Ви вичерпали квоту завантаження медіафайлів на сервері. Завантаження знову працюватиме після скидання квоти.",
    "usageLimits.canUpgrade": "Перехід на вищий тариф збільшить цей ліміт.",
    "usageLimits.learnMore": "Докладніше",
    "usageLimits.contactAdmin": "Зв'язатися з адміністратором сервера",
    "usageLimits.dismiss": "Закрити попередження про ліміт",
    "usageLimits.toastResource":
        "Ваш сервер блокує цей обліковий запис, бо досягнуто ліміту використання.",
    "usageLimits.toastMediaQuota":
        "Не вдалося завантажити: досягнуто ліміту завантаження медіафайлів.",
    "usageLimits.toastRateLimited":
        "Сервер обмежує передавання медіафайлів. Спробуйте трохи згодом.",
    "usageLimits.toastRateLimitedFor":
        "Сервер обмежує передавання медіафайлів. Спробуйте знову через {seconds} с.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification":
        "Закрити сповіщення про оновлення",
    "updateBanner.installFailed": "Не вдалося встановити",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Вилучити {userId}",
    "userPicker.searching": "Пошук…",
    "userPicker.noMatchingUsers": "Відповідних користувачів немає",
    "userPicker.available":
        "{optionCount, plural, one {Доступний # результат} few {Доступні # результати} many {Доступно # результатів} other {Доступно # результату}}",
    "userPicker.invite": "Запросити {candidateShown}",
    "userPicker.alreadyAdded": "Уже додано",
    "userPicker.alreadyInThisRoom": "Уже в цій кімнаті",
    "userPicker.sendAnInviteToThisExact":
        "Надіслати запрошення на цей точний ID користувача",
    "userPicker.noMatchesTypeAFullUser":
        "Збігів немає. Введіть повний ID користувача, наприклад",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "щоб запросити того, кого немає в каталозі.",
    "userPicker.searchForPeople": "Пошук людей…",
    "userPicker.userSearchFailedYouCanStill":
        "Не вдалося виконати пошук користувачів - ви все одно можете ввести повний ID користувача.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Копіювати ID користувача",
    "userProfileCard.copied": "Скопійовано",
    "userProfileCard.localTime": "місцевий час {localTime} ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "Не є учасником цієї кімнати",
    "userProfileCard.powerLevel": "Рівень прав: {level}",
    "userProfileCard.powerLevelCreator": "Рівень прав: творець",
    "userProfileCard.mutualRooms": "Спільних кімнат: {total}",
    "userProfileCard.more": "ще +{moreCount}",
    "userProfileCard.mentionGroups": "Групи згадувань",
    "userProfileCard.sessions": "Сеанси",
    "userProfileCard.sessionsCount": "Сеансів: {total}",
    "userProfileCard.refreshSessions": "Запитати в сервера їхні поточні сеанси",
    "userProfileCard.noKnownSessions":
        "Цей сеанс не знає жодного з їхніх сеансів, тож вони не можуть прочитати ваші зашифровані повідомлення.",
    "userProfileCard.couldNotLoadSessions":
        "Не вдалося завантажити їхні сеанси",
    "userProfileCard.keysChanged": "Ключі змінено",
    "userProfileCard.keysChangedHint":
        "Сеанс із позначкою «Ключі змінено» має нові ключі, які цей сеанс не зміг прийняти. Йому може знадобитися вийти й увійти знову.",
    "userProfileCard.opening": "Відкриття…",
    "userProfileCard.message": "Повідомлення",
    "userProfileCard.verifyUser": "Верифікувати користувача",
    "userProfileCard.editProfile": "Редагувати профіль",
    "userProfileCard.kicking": "Виключення…",
    "userProfileCard.confirmKick": "Підтвердити виключення?",
    "userProfileCard.kick": "Виключити",
    "userProfileCard.banning": "Блокування…",
    "userProfileCard.confirmBan": "Підтвердити блокування?",
    "userProfileCard.ban": "Заблокувати",
    "userProfileCard.couldNotStartVerification":
        "Не вдалося розпочати верифікацію",
    "userProfileCard.couldNotCopyToClipboard":
        "Не вдалося скопіювати до буфера обміну",
    "userProfileCard.couldNotOpenDm": "Не вдалося відкрити особистий чат",
    "userProfileCard.couldNotKick": "Не вдалося виключити",
    "userProfileCard.couldNotBan": "Не вдалося заблокувати",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted": "Цей сеанс тепер надійний.",
    "verificationModal.theirIdentityIsNowVerified":
        "Їхню ідентичність тепер верифіковано.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "Довіру не встановлено. Ви можете розпочати знову будь-коли.",
    "verificationModal.didYourOtherSessionJustScan":
        "Ваш інший сеанс щойно просканував цей код?",
    "verificationModal.didJustScanThisCode":
        "{otherUserId} щойно просканував(-ла) цей код?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Підтверджуйте, лише якщо ви самі просканували його щойно.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Підтверджуйте, лише якщо ви бачили, як вони сканували його щойно.",
    "verificationModal.no": "Ні",
    "verificationModal.yesIScannedIt": "Так, я просканував(-ла)",
    "verificationModal.deviceWithThisUser": "на пристрої цього користувача",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Підтвердьте, що такі самі емодзі в такому самому порядку з’являються {value}.",
    "verificationModal.theyDonTMatch": "Вони не збігаються",
    "verificationModal.confirming": "Підтвердження…",
    "verificationModal.theyMatch": "Вони збігаються",
    "verificationModal.verificationCodeForYourOtherSession":
        "Код верифікації для вашого іншого сеансу",
    "verificationModal.verificationCodeFor":
        "Код верифікації для {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Проскануйте це вашим іншим сеансом.",
    "verificationModal.askThemToScanThisCode":
        "Попросіть їх просканувати цей код.",
    "verificationModal.noCodeToShowRightNow": "Зараз немає коду для показу.",
    "verificationModal.couldNotLoadTheScanner":
        "Не вдалося завантажити сканер.",
    "verificationModal.scanAgain": "Сканувати знову",
    "verificationModal.compareAShortListOfEmoji":
        "Порівняйте короткий список емодзі для верифікації або скористайтеся QR-кодом.",
    "verificationModal.compareEmoji": "Порівняти емодзі",
    "verificationModal.showACodeForTheOther":
        "Показати код для сканування іншою стороною",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Просканувати їхній код камерою",
    "verificationModal.chooseADifferentMethod": "Вибрати інший спосіб",
    "verificationModal.waitingForTheOtherSideTo":
        "Очікування підтвердження від іншої сторони…",
    "verificationModal.verifyYourOtherSession": "Верифікувати ваш інший сеанс",
    "verificationModal.verify": "Верифікувати {value}",
    "verificationModal.couldNotConfirmTheMatch": "Не вдалося підтвердити збіг",
    "verificationModal.couldNotReportTheMismatch":
        "Не вдалося повідомити про розбіжність",
    "verificationModal.session": "у вашому іншому сеансі",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "дивляться: {count}",
    "videoTile.watchers": "Дивляться",
    "videoTile.noWatchers": "Ніхто не дивиться",
    "videoTile.maybeWatching": "{name} (можливо, дивиться)",
    "videoTile.muteShareAudio": "Вимкнути звук демонстрації екрана",
    "videoTile.unmuteShareAudio": "Увімкнути звук демонстрації екрана",
    "videoTile.shareVocalCut":
        "Зберігати розбірливість голосів поверх звуку демонстрації",
    "videoTile.fullscreen": "На весь екран",
    "videoTile.exitFullscreen": "Вийти з повноекранного режиму",
    "videoTile.pictureInPicture": "Картинка в картинці",
    "videoTile.exitPictureInPicture": "Вийти з режиму «картинка в картинці»",
    "videoTile.watchStream": "Дивитися трансляцію",
    "videoTile.stopWatching": "Припинити перегляд",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Пристрій",
    "voiceAudioSettings.inputDevice": "Пристрій введення",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "Збережений мікрофон не знайдено - використовується типовий, доки він не повернеться.",
    "voiceAudioSettings.microphoneLevel": "Рівень мікрофона",
    "voiceAudioSettings.stopTest": "Зупинити тест",
    "voiceAudioSettings.testMic": "Перевірити мікрофон",
    "voiceAudioSettings.outputDevice": "Пристрій виведення",
    "voiceAudioSettings.chooseOutputDevice": "Виберіть пристрій виведення…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "Виведенням звуку на цій платформі керує операційна система.",
    "voiceAudioSettings.testSpeaker": "Перевірити динамік",
    "voiceAudioSettings.callVolume": "Гучність виклику",
    "voiceAudioSettings.incomingCallAudio": "Звук вхідного виклику",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Звук вхідного виклику - якщо це рухається, а ви нічого не чуєте, перевірте вибраний пристрій виведення й системну гучність.",
    "voiceAudioSettings.voiceProcessing": "Обробка голосу",
    "voiceAudioSettings.noiseSuppression": "Шумозаглушення",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "Типово. Тримає голос на рівному рівні.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer тут не працює. Використовується RNNoise.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "Третина навантаження на CPU, очищає трохи слабше",
    "voiceAudioSettings.noiseSuppressionGpu": "Прискорення GPU",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Розвантажує CPU, додає близько 11 мс затримки",
    "voiceAudioSettings.noiseSuppressionNpu":
        "Прискорення NPU (експериментально)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Розвантажує CPU і GPU, використовуючи ШІ-чип комп'ютера",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "Підтримуваний NPU не знайдено. Потрібен ШІ-чип і Windows 11 24H2 або macOS 14.4 чи новіша.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint":
        "Легкий і стабільний, працює на вашому пристрої",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise тут не працює. Використовується базове приглушення.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint": "Із плагіна, працює на вашому пристрої",
    "voiceAudioSettings.nsPluginUnavailable":
        "Плагін вимкнено. Використовується FastEnhancer.",
    "voiceAudioSettings.nsPluginCantRun":
        "Не працює на цьому пристрої. Використовується FastEnhancer.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Плагіни тут не працюють. Використовується базове приглушення.",
    "voiceAudioSettings.nsPluginMissing": "Фільтр плагіна (не ввімкнено)",
    "voiceAudioSettings.nsBrowser": "Браузер",
    "voiceAudioSettings.nsBrowser.app": "Вбудоване",
    "voiceAudioSettings.nsOff": "Вимкнено",
    "voiceAudioSettings.nsDeepFilterHint":
        "ШІ на вашому пристрої. Уперше завантажить 11 МБ.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 тут не працює. Використовується базове приглушення.",
    "voiceAudioSettings.nsBrowserHint": "Прибирає лише рівний фоновий гул",
    "voiceAudioSettings.nsOffHint":
        "Ваш мікрофон надсилається без видалення шуму.",
    "voiceAudioSettings.echoCancellation": "Усунення відлуння",
    "voiceAudioSettings.autoGainControl": "Автоматичне регулювання підсилення",
    "voiceAudioSettings.agcNormalize": "Нормалізація",
    "voiceAudioSettings.agcNormalizeHint":
        "Вирівнює гучність після видалення шуму",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Браузер",
    "voiceAudioSettings.agcBrowser.app": "Вбудоване",
    "voiceAudioSettings.agcOff": "Вимкнено",
    "voiceAudioSettings.agcZamHint": "AGC2 з WebRTC, після видалення шуму",
    "voiceAudioSettings.agcBrowserHint":
        "Може змінювати гучність мікрофона в системі",
    "voiceAudioSettings.agcOffHint": "Надсилається з гучністю вашої системи",
    "voiceAudioSettings.normalizeVoices": "Вирівнювати гучність голосів",
    "voiceAudioSettings.normalizeVoicesHint":
        "Тихих робить гучнішими, гучних тихішими",
    "voiceAudioSettings.normalizeSoundboard": "Вирівнювати гучність саундборда",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Відтворює всі звуки з подібною гучністю",
    "voiceAudioSettings.shareVocalCut":
        "Зберігати розбірливість голосів поверх спільного звуку",
    "voiceAudioSettings.shareVocalCutHint":
        "Приглушує мовні частоти у звуці показу та саундборді",
    "voiceAudioSettings.shareVocalCutOnlyTalking": "Лише поки хтось говорить",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Коли ніхто не говорить, звук демонстрації грає повністю.",
    "voiceAudioSettings.pushToTalk": "Натисни й говори",
    "voiceAudioSettings.pushToTalkHint":
        "Мікрофон працює, лише поки утримується клавіша",
    "voiceAudioSettings.pushToTalkNoKey":
        "Щоб «натисни й говори» запрацювало, потрібна клавіша.",
    "voiceAudioSettings.pushToTalkSetKey": "Задати клавішу «натисни й говори»",
    "voiceAudioSettings.camera": "Камера",
    "voiceAudioSettings.cameraDisabled": "Вимкнено",
    "voiceAudioSettings.mirrorMyCamera": "Віддзеркалювати мою камеру",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Лише ваш перегляд. Інші бачать вас як зазвичай.",
    "voiceAudioSettings.cannotWatch": "Відео, яке я не можу переглянути",
    "voiceAudioSettings.cannotWatchHint":
        "Виберіть кодеки, що нічого не показують (або показують чорну картинку) на цьому пристрої. Тоді інші учасники виклику надсилатимуть вам H.264. Zam також заповнює це, коли потік надходить, але ніколи не декодується.",
    "voiceAudioSettings.videoCodec": "Відеокодек",
    "voiceAudioSettings.videoCodecHint":
        "Авто обирає найкращий, який відтворять усі",
    "voiceAudioSettings.videoCodecAuto": "Автоматично",
    "voiceAudioSettings.adaptiveStream": "Адаптивна якість відео",
    "voiceAudioSettings.adaptiveStreamHint":
        "Заощаджує трафік. Діє з наступного дзвінка.",
    "voiceAudioSettings.shareSmoothing": "Згладжувати вхідні трансляції екрана",
    "voiceAudioSettings.shareSmoothingHint":
        "Менше ривків, але картинка відстає на цей час",
    "voiceAudioSettings.shareSmoothingOff": "Вимк.",
    "voiceAudioSettings.stopPreview": "Зупинити перегляд",
    "voiceAudioSettings.preview": "Попередній перегляд",
    "voiceAudioSettings.callSounds": "Звуки викликів",
    "voiceAudioSettings.playCallSounds": "Відтворювати звуки викликів",
    "voiceAudioSettings.customJoinSounds": "Відтворювати звуки входу інших",
    "voiceAudioSettings.customJoinSoundsHint":
        "Звук, який кожен обрав для входу",
    "voiceAudioSettings.yourJoinSound": "Ваш звук входу",
    "voiceAudioSettings.yourJoinSoundHint":
        "Що чують інші, коли ви входите до виклику.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Додайте звуки до звукової панелі, щоб вибрати один.",
    "voiceAudioSettings.soundVolume": "Гучність звуків",
    "voiceAudioSettings.ringing": "Дзвінок",
    "voiceAudioSettings.ringForIncomingDmCalls":
        "Дзвонити під час вхідних викликів в особистих чатах",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Дзвінки в кімнатах не дзвонять",
    "voiceAudioSettings.ringtoneVolume": "Гучність мелодії дзвінка",
    "voiceAudioSettings.ringtone": "Мелодія дзвінка",
    "voiceAudioSettings.ringtoneDefault": "Типова",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Мелодія плагіна (плагін не завантажено)",
    "voiceAudioSettings.fullScreenCalls":
        "Показувати виклики на екрані блокування",
    "voiceAudioSettings.fullScreenCallsHint":
        "Вмикає екран. Android запитує про це окремо.",
    "voiceAudioSettings.fullScreenCallsAllow": "Дозволити",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Мікрофон недоступний - перевірте дозволи браузера",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam не може використовувати мікрофон.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Камера недоступна - перевірте дозволи браузера",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam не може використовувати камеру.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Увімкнути звук",
    "voiceCallPanel.openCallView": "Відкрити перегляд виклику",
    "voiceCallPanel.connectionStats": "Статистика з’єднання",
    "voiceCallPanel.openCall": "Відкрити виклик",
    "voiceCallPanel.openCallWithVideo":
        "Відкрити виклик ({n, plural, one {# відео} few {# відео} many {# відео} other {# відео}})",
    "voiceCallPanel.sharingYourScreen": "Ви показуєте свій екран",
    "voiceCallPanel.shareQuality": "Якість показу екрана",
    "callStats.title": "З’єднання виклику",
    "callStats.copyJson": "Копіювати як JSON",
    "callStats.copied": "Статистику виклику скопійовано",
    "callStats.copyFailed": "Не вдалося скопіювати",
    "callStats.loading": "Вимірювання...",
    "callStats.notInCall": "Не у виклику",
    "callStats.tcpWarning":
        "Медіа йде через TCP. Загублений пакет затримує все, що за ним, доки його не буде надіслано повторно, що проявляється як відставання звуку або розсинхронізація. Зазвичай це спричиняє брандмауер або мережа, що блокує UDP.",
    "callStats.serverSwitchedTcp":
        "Сервер викликів перемкнув вас на TCP: він більше не пропонує UDP цьому пристрою. Він робить так, коли UDP-з’єднання не вдається або обривається, поки сигналізація продовжує працювати, і запам’ятовує це для цього виклику, тож повторне приєднання з цього пристрою певний час залишається на TCP. Ваша мережа цілком може передавати UDP без проблем; це не те саме, що блокування брандмауером.",
    "callStats.serverCandidates": "Кандидати сервера",
    "callStats.serverCandidatesNoUdp": "Лише TCP (перемкнуто сервером)",
    "callStats.publishing": "публікація",
    "callStats.listening": "прослуховування",
    "callStats.signalRtt": "Пінг сигналізації",
    "callStats.yourQuality": "Ваше з’єднання",
    "callStats.sending": "Надсилання",
    "callStats.receiving": "Отримання",
    "callStats.participant": "Учасник",
    "callStats.theirQuality": "Їхнє з’єднання",
    "callStats.loss": "Втрати",
    "callStats.jitter": "Джитер",
    "callStats.buffer": "Буфер",
    "callStats.legend":
        "«Їхнє з’єднання» - це оцінка сервером каналу цієї людини, тож низька оцінка там вказує на їхню мережу, а не вашу. Втрати та джитер стосуються їхнього звуку, що доходить до вас, за останню секунду.",
    "callStats.noTransport": "Не підключено",
    "callStats.video": "Відео",
    "callStats.videoChecking": "Перевірка…",
    "callStats.videoSending": "Надсилається",
    "callStats.videoNotSending": "Ще не надсилається",
    "callStats.videoCaptureEnded": "Захоплення зупинено: запустіть його знову",
    "callStats.videoCaptureStalled":
        "Немає нових кадрів: показуване вікно може бути згорнуте чи перекрите, або камеру зайнято",
    "callStats.videoPlaying": "Відтворюється",
    "callStats.videoNotSubscribed": "Ще не отримується",
    "callStats.videoHiddenByYou": "Приховано вами",
    "callStats.videoTurnedOff": "Вимкнено ними",
    "callStats.videoPausedByServer":
        "Призупинено сервером викликів: ваше з’єднання зараз цього не витримує",
    "callStats.videoNoPackets":
        "Нічого не надходить: перевірте їхню сторону надсилання або ваше з’єднання",
    "callStats.videoCantDecrypt":
        "Надходить, але не розшифровується: хтось із вас може мати старішу версію Zam, або ключ не надійшов",
    "callStats.videoCantDecode":
        "Надходить, але цей пристрій не може його декодувати: спробуйте інший відеокодек у меню якості показу екрана",
    "callStats.videoNotShown":
        "Отримується, але не на екрані: відкрийте перегляд виклику, щоб дивитися",
    "callStats.videoNotPainting":
        "Декодується, але не малюється: спробуйте закрити й знову відкрити перегляд виклику",
    "callStats.capture": "Захоплення",
    "callStats.framesArrivedDecoded": "Кадри: надійшло / декодовано",
    "callStats.framesEncoded": "Закодовано кадрів",
    "callStats.onScreen": "На екрані",
    "callStats.onScreenNo": "Ні",
    "callStats.onScreenNoPicture": "Картинки ще немає",
    "callStats.decryptErrors": "Помилки розшифрування",
    "callStats.trackState": "Доріжка",
    "callStats.trackNoFrames": "Зараз немає кадрів",
    "callStats.proxyRoute": "Проксі",
    "callStats.routeSignalling": "З’єднання із сервером викликів",
    "callStats.routeSending": "Медіа, яке ви надсилаєте",
    "callStats.routeReceiving": "Медіа, яке ви отримуєте",
    "callStats.routeDirect": "Напряму",
    "callStats.routeProxy": "Через {proxy}",
    "callStats.path": "Шлях",
    "callStats.iceRtt": "Пінг ICE",
    "callStats.mediaRtt": "Пінг медіа",
    "callStats.upload": "Вивантаження",
    "callStats.download": "Завантаження",
    "callStats.availableUpload": "Доступне вивантаження",
    "callStats.outgoingLoss": "Втрати вихідних",
    "callStats.remoteAddress": "Адреса сервера",
    "callStats.candidates": "Кандидати",
    "callStats.pathUdp": "UDP (напряму)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "TURN-ретранслятор (UDP)",
    "callStats.pathRelayTcp": "TURN-ретранслятор (TCP)",
    "callStats.pathRelayTls": "TURN-ретранслятор (TLS)",
    "callStats.pathUnknown": "Невідомо",
    "callStats.qualityExcellent": "Відмінно",
    "callStats.qualityGood": "Добре",
    "callStats.qualityPoor": "Погано",
    "callStats.qualityLost": "Втрачено",
    "callStats.qualityUnknown": "Невідомо",
    "callStats.streams": "Медіапотоки",
    "callStats.you": "Ви",
    "callStats.sourceMicrophone": "Мікрофон",
    "callStats.sourceCamera": "Камера",
    "callStats.sourceScreenShare": "Показ екрана",
    "callStats.sourceScreenShareAudio": "Звук показу екрана",
    "callStats.sourceUnknown": "Інша доріжка",
    "callStats.sent": "надіслано",
    "callStats.received": "отримано",
    "callStats.layer": "шар {rid}",
    "callStats.codec": "Кодек",
    "callStats.codecOptions": "Параметри кодека",
    "callStats.bitrate": "Бітрейт",
    "callStats.bitrateTarget": "{rate} із макс. {target}",
    "callStats.packetDuration": "Звук у пакеті",
    "callStats.resolution": "Роздільна здатність",
    "callStats.encoder": "Кодувальник",
    "callStats.decoder": "Декодер",
    "callStats.hardware": "апаратний",
    "callStats.software": "програмний",
    "callStats.limitedBy": "Стримується через",
    "callStats.limitCpu": "процесор",
    "callStats.limitBandwidth": "пропускну здатність",
    "callStats.limitNone": "нічого",
    "callStats.shareHeldByViewers":
        "Глядач не встигає: вашу трансляцію обмежено до {rate} Мбіт/с",
    "callStats.limitOther": "інше",
    "callStats.frameTime": "Час на кадр",
    "callStats.resent": "Надіслано повторно",
    "callStats.droppedFrames": "Пропущені кадри",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Ваше відео кодується програмно, що навантажує процесор і може призводити до пропуску кадрів під навантаженням. «Налаштування» > «Налагодження» показує, чи доступне апаратне кодування відео (video_encode у розділі «Стан функцій»).",
    "callStats.cpuLimitHint":
        "Відеокодувальник знижує якість, бо процесор не справляється.",
    "callStats.micTitle": "Ваш мікрофон",
    "callStats.micFilter": "Шумозаглушення",
    "callStats.micSpeed": "Швидкість обробки",
    "callStats.micSteppedDown":
        "Цей пристрій не справлявся з вибраним шумозаглушенням. Зараз працює легший варіант.",
    "callStats.incomingFilterOff":
        "Цей пристрій не встигав фільтрувати голоси інших. Ви чуєте їх без фільтра.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Увімкнути мікрофон",
    "voiceCallPanel.undeafen": "Увімкнути звук",
    "voiceCallPanel.deafen": "Вимкнути звук",
    "voiceCallPanel.disconnect": "Відключитися",
    "voiceCallPanel.moreControls": "Ще елементи керування дзвінком",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Перемотати",
    "voiceMessagePlayer.speed": "Швидкість відтворення",
    "voiceMessagePlayer.voiceMessage": "Голосове повідомлення",
    "midiPlayer.play": "Відтворити",
    "midiPlayer.pause": "Пауза",
    "midiPlayer.seek": "Позиція",
    "midiPlayer.volume": "Гучність",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Скасувати запис",
    "voiceRecorder.stop": "Зупинити",
    "voiceRecorder.discard": "Відкинути",
    "voiceRecorder.discardRecording": "Відкинути запис",
    "voiceRecorder.voiceMessage": "Голосове повідомлення",
    "voiceRecorder.sending": "Надсилання…",
    "voiceRecorder.send": "Надіслати",
    "voiceRecorder.microphoneAccessWasDenied": "Доступ до мікрофона відхилено.",
    "voiceRecorder.recordingFailed": "Не вдалося записати.",
    "voiceRecorder.nothingWasRecorded": "Нічого не було записано.",
    "voiceRecorder.failedToSendVoiceMessage":
        "Не вдалося надіслати голосове повідомлення",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "Що нового",
    "whatsNew.loadingReleaseNotes": "Завантаження приміток до випуску…",
    "whatsNew.releaseNotesUnavailable": "Примітки до випуску недоступні.",
    "whatsNew.viewOnGithub": "Переглянути на GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "Що нового",
    "whatsNewModal.whatSNewSince": "Що нового від v{from}",
    "whatsNewModal.whatSNewInV": "Що нового у v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable": "Примітки до випуску недоступні.",
    "whatsNewModal.viewOnGithub": "Переглянути на GitHub",
    "whatsNewModal.gotIt": "Зрозуміло",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Верифікувати ваш інший сеанс",
    "verificationRequestCard.verificationRequest": "Запит на верифікацію",
    "verificationRequestCard.anotherOfYourSessions": "Інший із ваших сеансів",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Пропущений виклик",
    "callEventCard.ongoingCall": "Триваючий виклик",
    "callEventCard.callEnded": "Виклик завершено",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Вивантажити файл",
    "composerActionsMenu.camera": "Камера",
    "composerActionsMenu.recordVideo": "Записати відео",
    "composerActionsMenu.photosAndVideos": "Фото та відео",
    "composerActionsMenu.files": "Файли",
    "composerActionsMenu.more": "Інші дії",
    "gallery.allowTitle": "Ваші фото просто тут",
    "gallery.allowBody":
        "Надайте доступ до фото й відео, щоб прикріплювати їх, не виходячи з чату.",
    "gallery.allow": "Надати доступ",
    "gallery.openSettings": "Відкрити налаштування",
    "gallery.limited": "Показано лише вибрані вами фото.",
    "gallery.change": "Змінити",
    "gallery.empty": "Немає фото й відео",
    "gallery.loadFailed": "Не вдалося завантажити фото",
    "gallery.readFailed": "Не вдалося прикріпити {name}",
    "composerActionsMenu.sendFileDirectly": "Надіслати файл напряму",
    "composerActionsMenu.createPoll": "Створити опитування",
    "composerActionsMenu.recordVoiceMessage": "Записати голосове повідомлення",
    "composerActionsMenu.shareLocation": "Поділитися місцезнаходженням",
    "composerActionsMenu.createThread": "Створити гілку",
    "composerActionsMenu.insertTimestamp": "Вставити мітку часу",
    "timestampPicker.title": "Вставити мітку часу",
    "timestampPicker.dateAndTime": "Дата і час",
    "timestampPicker.format": "Формат",
    "timestampPicker.insert": "Вставити",
    "timestampPicker.cancel": "Скасувати",
    "timestampPicker.styleShortTime": "Короткий час",
    "timestampPicker.styleLongTime": "Довгий час",
    "timestampPicker.styleShortDate": "Коротка дата",
    "timestampPicker.styleLongDate": "Довга дата",
    "timestampPicker.styleShortDateTime": "Коротка дата і час",
    "timestampPicker.styleLongDateTime": "Довга дата і час",
    "timestampPicker.styleRelative": "Відносний",
    "composerActionsMenu.inviteToGame": "Запросити до гри",
    "gameInvite.title": "Запросити до гри",
    "gameInvite.game": "Гра",
    "gameInvite.note": "Примітка (необов'язково)",
    "gameInvite.notePlaceholder": "Напишіть щось…",
    "gameInvite.send": "Надіслати запрошення",
    "gameInvite.noGames":
        "Зараз немає запущеної гри Steam, до якої можна запросити.",
    "gameInvite.failedToSend": "Не вдалося надіслати запрошення.",
    "gameInvite.cardTitle": "Запрошення до гри",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} з {max} у групі",
    "gameInvite.confirmSteam": "Запустити {game} з аргументами: {connect}",
    "gameInvite.confirmLobby": "Приєднатися до лобі {game}",
    "gameInvite.joinGame": "Приєднатися до гри",
    "gameInvite.joinSent": "Запит на приєднання надіслано в гру.",
    "gameInvite.openInDesktop":
        "Відкрийте в настільному застосунку Zam, щоб приєднатися.",
    "gameInvite.joinUnsupported":
        "Приєднання до цієї гри на цьому комп'ютері не підтримується.",
    "gameInvite.joinInvalid": "Це запрошення недійсне.",
    "gameInvite.joinFailed": "Не вдалося приєднатися до гри.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Не вдалося додати реакцію",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Запуск камери…",
    "qrScanner.cameraAccessWasDenied": "Доступ до камери відхилено.",
    "qrScanner.noCameraWasFoundOnThis": "На цьому пристрої не знайдено камери.",
    "qrScanner.theCameraIsAlreadyInUse":
        "Камеру вже використовує інший застосунок.",
    "qrScanner.couldNotOpenTheCameraA":
        "Не вдалося відкрити камеру. Потрібне безпечне з’єднання (https).",
    "qrScanner.codeFoundCheckingIt": "Код знайдено - перевірка…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Не вдалося розпочати верифікацію за цим кодом.",
    "qrScanner.thatIsnTAVerificationCode": "Це не код верифікації.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "На цьому пристрої немає доступної камери.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Не вдалося запустити попередній перегляд камери.",
    "qrScanner.pointTheCameraAtTheirCode": "Наведіть камеру на їхній код.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "Не вдалося зберегти зображення",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Не вдалося автоматично виявити сервер - використовується адреса як введено",
    "client.discoveredHomeserverFailedValidation":
        "Виявлений домашній сервер не пройшов перевірку",
    "client.thisHomeserverDoesnTSupportSliding":
        "Цей домашній сервер не підтримує sliding sync, тому натомість використовується класична синхронізація.",
    "client.notLoggedIn": "Вхід не виконано",
    "client.creatorsNotInvited":
        "Кімнату створено, але цих людей не вдалося запросити: {users}",
    "client.creatorsNeedRoomV12":
        "Додаткові творці потребують кімнати версії 12 або новішої, а цей сервер її не пропонує.",
    "client.oauthProviderChanged":
        "Постачальник входу сервера змінився. Спробуйте ще раз.",
    "client.thisEventTypeCannotBeForwarded": "Цей тип події не можна переслати",
    "client.notConnected": "Не підключено",
    "client.thisServerDoesNotAllowSigning":
        "Цей сервер не дозволяє виходити із сеансів за допомогою пароля - скористайтеся його сторінкою облікового запису.",
    "client.incorrectPassword": "Неправильний пароль",
    "client.thisServerDoesNotAllowConfirming":
        "Цей сервер не дозволяє підтверджувати цю дію паролем - скористайтеся його сторінкою облікового запису.",
    "client.directMessages": "Особисті повідомлення",
    "client.messagesInDirectMessageRooms":
        "Повідомлення в кімнатах особистих повідомлень",
    "client.rooms": "Кімнати",
    "client.messagesInAllOtherRooms": "Повідомлення в усіх інших кімнатах",
    "client.fullMatrixIdMentions": "Згадки повним ID Matrix",
    "client.messagesUsingYourFullUserHomeserver":
        "Повідомлення з вашим повним ID @user:homeserver",
    "client.displayNameMentions": "Згадки показуваного імені",
    "client.messagesContainingYourDisplayName":
        "Повідомлення, що містять ваше показуване ім’я",
    "client.usernameMentions": "Згадки імені користувача",
    "client.messagesContainingYourUsernameWithoutServer":
        "Повідомлення, що містять ваше ім’я користувача (без сервера)",
    "client.roomMentions": "Згадки @room",
    "client.messagesUsingRoomToNotifyEveryone":
        "Повідомлення з @room, що сповіщають усіх",
    "client.invitations": "Запрошення",
    "client.whenYouAreInvitedToA": "Коли вас запрошують до кімнати",
    "client.polls": "Опитування",
    "client.pollsStartedOrEndedInRooms":
        "Опитування, розпочаті або завершені в кімнатах і особистих повідомленнях",
    "client.thisRoom": "ця кімната",
    "client.keywordCannotStartWith": "Ключове слово не може починатися з «.»",
    "client.room": "Кімната",
    "client.enterAShortcode": "Введіть короткий код.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Використовуйте лише літери, цифри, підкреслення та дефіси, не більше 100 символів.",
    "client.chooseAtLeastOneUsage": "Виберіть принаймні одне призначення.",
    "client.imageNotFound": "Зображення не знайдено.",
    "client.noPermissionToEditPack":
        "Ви не маєте дозволу редагувати цей набір.",
    "client.invalidPowerLevels": "Недійсні рівні прав: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "Рівень прав творців кімнати не можна задати в кімнатах v12",
    "client.restrictedJoinRequiresAtLeastOne":
        "Обмежене приєднання потребує принаймні одного батьківського простору",
    "client.orderMustBeAtMost50":
        "Порядок має містити щонайбільше 50 друкованих символів ASCII (від пробілу до ~)",
    "client.cannotSetSuggestedOnASpace":
        "Не можна задати рекомендацію для дочірнього елемента простору без via",
    "client.pollHasNoEventId": "Опитування не має ID події",
    "client.unsupportedPoll": "Непідтримуване опитування",
    "client.youCanTCloseThisPoll": "Ви не можете завершити це опитування",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Мікрофон відключено - перемкнено на типовий пристрій",
    "client.cameraDisconnected": "Камеру відключено",
    "client.cameraIsDisabledInSettings":
        "Вашу камеру вимкнено в налаштуваннях «Голос і відео»",
    "client.unknownRoom": "Невідома кімната",
    "client.theServerRejectedItYouMay":
        "сервер відхилив це - можливо, ви не маєте дозволу приєднуватися до викликів у цій кімнаті",
    "client.callMembershipFailed":
        "Не вдалося стати учасником виклику: {detail}",
    "client.voiceServerRejectedTheJoin":
        "Голосовий сервер відхилив приєднання ({status})",
    "client.voiceCallDisconnected": "Голосовий виклик відключено",
    "client.couldNotReachCallServer":
        "Не вдалося підключитися до {server}, тож ви можете не чути деяких людей у цьому виклику.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Ваш мікрофон, схоже, мовчить - перевірте пристрій введення",
    "client.micLostAfterBackground":
        "Мікрофон зайняв інший застосунок. Двічі натисніть «Вимкнути мікрофон», щоб повернути його.",
    "client.audioDeviceError": "Помилка аудіопристрою: {message}",
    "client.couldnTSwitchToThatKept":
        "Не вдалося перемкнутися на цей пристрій ({what}) - залишено попередній",
    "client.couldnTSwitchToThatUsing":
        "Не вдалося перемкнутися на цей пристрій ({what}) - використовується типовий",
    "client.couldnTSwitchToThatPick":
        "Не вдалося перемкнутися на цей пристрій ({what}) - виберіть інший",
    "client.encryptedCallsUnsupported":
        "Цей виклик має наскрізне шифрування, а цей браузер не може шифрувати медіа виклику. Спробуйте свіжу версію Chrome, Firefox чи Safari або настільний застосунок.",
    "client.encryptedCallsUnsupported.app":
        "Цей виклик має наскрізне шифрування, а Zam не може шифрувати медіа виклику на цьому пристрої. Оновіть Zam і систему або приєднайтеся з іншого пристрою.",
    "client.codecCouldNotBeDecoded":
        "Цей пристрій не може декодувати відео {codec}. Натомість запитується H.264.",
    "client.couldNotSwitchVideoCodec": "Не вдалося перемкнути відеокодек",
    "client.androidShareNeedsWebView":
        "Для показу екрана в цій кімнаті потрібен новіший Android System WebView.",
    "client.screenShareStopped": "Показ екрана зупинено.",
    "client.couldNotStartScreenShare": "Не вдалося розпочати показ екрана",
    "client.couldNotShareScreenAudio": "Показ екрана розпочато без його звуку",
    "client.couldnTChangeScreenShareQuality":
        "Не вдалося змінити якість показу екрана",
    "client.couldNotStartTheCameraCheck":
        "Не вдалося запустити камеру - перевірте дозволи",
    "client.couldnTApplyAudioProcessingChange":
        "Не вдалося застосувати зміну обробки звуку ({error})",
    "client.deviceNounMicrophone": "мікрофон",
    "client.deviceNounCamera": "камера",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck":
        "Не вдалося розпочати перевірку емодзі",
    "crypto.couldNotCancelTheVerification": "Не вдалося скасувати верифікацію",
    "crypto.noCodeAvailableTheOtherSide":
        "Код недоступний - інша сторона не може його просканувати.",
    "crypto.couldNotGenerateAQrCode": "Не вдалося згенерувати QR-код",
    "crypto.thatCodeDoesnTMatchThis": "Цей код не відповідає цій верифікації",
    "crypto.couldNotConfirmTheQrMatch": "Не вдалося підтвердити збіг QR-коду",
    "crypto.couldNotCancelTheQrMatch": "Не вдалося скасувати збіг QR-коду",
    "crypto.encryptionIsNotReadyOnThis": "Шифрування в цьому сеансі не готове",
    "crypto.roomIsNotEncrypted": "Ця кімната не зашифрована.",
    "crypto.roomKeyDiscarded":
        "Ваше наступне повідомлення тут використає новий ключ кімнати, яким знову поділяться з кожним сеансом у кімнаті.",
    "crypto.encryptionKeysUnchecked":
        "Не вдалося звірити ключі шифрування цього сеансу із сервером. Перевірте з’єднання й перезавантажте.",
    "crypto.encryptionKeysUnchecked.app":
        "Не вдалося перевірити ключі шифрування цього сеансу на сервері. Перевірте з'єднання та перезапустіть Zam.",
    "crypto.encryptionDataLost":
        "Дані шифрування цього сеансу втрачено (очищено дані браузера або виконано перевстановлення), тому з нього вийшли, щоб інші не шифрували для ключів, яких він більше не має. Увійдіть знову.",
    "crypto.encryptionDataLost.app":
        "Дані шифрування цього сеансу втрачено (очищено дані застосунку або виконано перевстановлення), тому з нього вийшли, щоб інші не шифрували для ключів, яких він більше не має. Увійдіть знову.",
    "crypto.restoredFromVault":
        "Дані шифрування було втрачено зі сховища і відновлено з резервної копії цього пристрою.",
    "crypto.accountApprovalCancelled":
        "Схвалення на сторінці облікового запису скасовано.",
    "crypto.accountPasswordRequired":
        "Для підтвердження цього сервер потребує пароль вашого облікового запису.",
    "crypto.thisServerCanTConfirmEncryption":
        "Цей сервер не може підтвердити налаштування шифрування паролем - скористайтеся його сторінкою облікового запису.",
    "crypto.incorrectPassword": "Неправильний пароль",
    "crypto.failedToGenerateARecoveryKey":
        "Не вдалося згенерувати ключ відновлення",
    "crypto.yourOldRecoveryWasResetBut":
        "Ваше старе відновлення скинуто, але налаштувати нове не вдалося.",
    "crypto.thatKeyDoesnTMatchThis":
        "Цей ключ не відповідає резервній копії цього облікового запису на сервері.",
    "crypto.thatDoesnTLookLikeA":
        "Це не схоже на дійсний ключ відновлення. Перевірте на помилки й спробуйте знову.",
    "crypto.thisAccountHasNoRecoverySet":
        "Для цього облікового запису ще не налаштовано відновлення. Спершу налаштуйте відновлення в сеансі, який має ваші ключі.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "Цей ключ відновлення не відповідає цьому обліковому запису. Перевірте на помилки й спробуйте знову.",
    "crypto.thisAccountSRecoveryWasnT":
        "Відновлення цього облікового запису не було налаштовано з парольною фразою. Скористайтеся натомість ключем відновлення.",
    "crypto.couldnTUseYourPassphraseOn":
        "Не вдалося використати вашу парольну фразу на цьому пристрої. Спробуйте натомість ключ відновлення.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "Ця парольна фраза не відповідає цьому обліковому запису. Перевірте на помилки й спробуйте знову.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Вхід не виконано",
    "media.failedToFetchAttachment": "Не вдалося отримати вкладення: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "Зашифроване вкладення має недійсний URL",
    "media.failedToFetchEncryptedAttachment":
        "Не вдалося отримати зашифроване вкладення: {status}",
    "media.uploadInterrupted":
        "Вивантаження перервано. Перевірте з’єднання та спробуйте ще раз.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "Медіа було вивантажено іншим обліковим записом",
    "pluginHost.notLoggedIn": "Вхід не виконано",
    "pluginHost.notConnected": "Не підключено",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Вхід не виконано",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions": "Дії подвійного дотику та свайпу",
    "doubleTapReply.doubleTapAMessageToReply":
        "Двічі торкніться повідомлення, щоб відповісти, відреагувати чи відредагувати, або проведіть ним ліворуч, щоб відповісти / відредагувати.",
    "doubleTapReply.doubleTapYourMessages":
        "Подвійний дотик до ваших повідомлень",
    "doubleTapReply.nothing": "Нічого",
    "doubleTapReply.reaction": "Реакція",
    "doubleTapReply.reply": "Відповісти",
    "doubleTapReply.edit": "Редагувати",
    "doubleTapReply.doubleTapOtherMessages":
        "Подвійний дотик до чужих повідомлень",
    "doubleTapReply.reactionEmoji": "Емодзі реакції",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Надсилається, коли дію подвійного дотику встановлено на «Реакція».",
    "doubleTapReply.swipeToReplyEdit": "Свайп для відповіді / редагування",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Проведіть повідомлення ліворуч, щоб відповісти; проведіть своє далі, щоб відредагувати.",
    "doubleTapReply.swipeDistanceToEdit": "Відстань свайпу для редагування",
    "doubleTapReply.swipeEditDistanceDesc":
        "Наскільки далеко провести власне повідомлення вліво, щоб його відредагувати, як частка ширини екрана. Коротший свайп відповідає.",
    "doubleTapReply.failedToReact": "Не вдалося відреагувати",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Надіслати повідомлення про дію",
    "slashFun.appendToYourMessage":
        "Дописати ¯\\_(ツ)_/¯ до вашого повідомлення",
    "slashFun.appendToYourMessage2":
        "Дописати (╯°□°)╯︵ ┻━┻ до вашого повідомлення",
    "slashFun.appendToYourMessage3":
        "Дописати ┬─┬ ノ( ゜-゜ノ) до вашого повідомлення",
    "slashFun.appendToYourMessage4": "Дописати ( ͡° ͜ʖ ͡°) до вашого повідомлення",
    "slashFun.sendYourMessageAsASpoiler":
        "Надіслати ваше повідомлення як спойлер",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Надіслати ваше повідомлення без форматування markdown",
    "slashFun.funSlashCommands": "Веселі слеш-команди",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Кумедні слеш-команди: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Заміна тексту",
    "textReplacer.applyYourOwnStringOrRegex":
        "Застосовувати ваші власні заміни рядків чи регулярних виразів до тексту вихідних повідомлень.",
    "textReplacer.replacementRules": "Правила заміни",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Застосовуються до тексту ваших вихідних повідомлень по порядку. Отримувачі бачать звичайний текст.",
    "textReplacer.find": "Знайти",
    "textReplacer.textOrPattern": "текст або шаблон",
    "textReplacer.replaceWith": "Замінити на",
    "textReplacer.regex": "Регулярний вираз",
    "textReplacer.ignoreCase": "Ігнорувати регістр",
    "previewRewriter.name": "Перезапис попереднього перегляду посилань",
    "previewRewriter.description":
        "Отримувати попередній перегляд посилань з іншої адреси, наприклад із дзеркала сайту, до якого ваш домашній сервер не може достукатися.",
    "previewRewriter.rules": "Правила перезапису",
    "previewRewriter.rulesDescription":
        "Застосовуються по порядку до адреси, з якої отримується попередній перегляд. Саме посилання не змінюється.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Плашки посилань на повідомлення",
    "messageLinkPill.description":
        "Показує вставлені посилання на повідомлення у вигляді компактної плашки з назвою кімнати або особистого чату, на які вони ведуть, і підсвічує відповідний попередній перегляд, коли ви наводите курсор на плашку.",
    "messageLinkPill.viewMessage": "Переглянути повідомлення",
    "messageLinkPill.viewMessageIn":
        "Переглянути цитоване повідомлення в {room}",
    "messageLinkPill.viewQuotedMessage": "Переглянути цитоване повідомлення",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "У вашому обліковому записі ще немає даних синхронізації плагінів.",
    "pluginBoot.theSyncDataOnYourAccount":
        "Дані синхронізації у вашому обліковому записі пошкоджені.",
    "pluginBoot.autoUpdateFailed": "Не вдалося автоматично оновити: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "Невідповідність ID плагіна: індекс перелічує «{entryId}», маніфест оголошує «{manifestId}»",
    "pluginPin.cannotInstallPluginWithIdIt":
        "Не можна встановити плагін з ID «{manifestId}»: це вбудований плагін",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "Плагін «{manifestId}» уже встановлено з іншого репозиторію",

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString":
        "Посилання на репозиторій має бути рядком",
    "repo.repoReferenceCannotBeEmpty":
        "Посилання на репозиторій не може бути порожнім",
    "repo.branchCannotBeEmpty": "Гілка не може бути порожньою",
    "repo.branchCannotContain": "Гілка не може містити '..'",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Недійсне посилання на репозиторій: зайві сегменти шляху (не /tree/<гілка>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Недійсне посилання на репозиторій: має бути owner/repo",
    "repo.ownerCannotBeEmpty": "Власник не може бути порожнім",
    "repo.invalidOwnerMustMatchAZa":
        "Недійсний власник: має відповідати [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "Репозиторій не може бути порожнім",
    "repo.invalidRepoMustMatchAZa":
        "Недійсний репозиторій: має відповідати [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps":
        "Репозиторії поза GitHub мають використовувати https://",
    "repo.invalidRepoHost": "Неправильна адреса сервера",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Введіть репозиторій (owner/repo або URL GitHub).",
    "repoList.thatIsTheOfficialRepoAlready":
        "Це офіційний репозиторій (уже включений).",
    "repoList.thatRepoIsAlreadyAdded": "Цей репозиторій уже додано.",
    "repoList.enterACustomRepoUrl":
        "Введіть адресу репозиторію, наприклад https://git.example.com/owner/repo.",
    "repoList.notAGithubRepo":
        "Це не репозиторій GitHub. Для інших серверів виберіть «Інший».",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain":
        "Не вдалося завантажити GIF, спробуйте ще раз.",
    "gifSearch.couldnTReachKlipyTryAgain":
        "Не вдалося зв’язатися з KLIPY - спробуйте ще раз.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "Ви не можете ділитися місцезнаходженням наживо в цій кімнаті.",
    "liveLocation.couldnTStartLiveLocation":
        "Не вдалося розпочати показ місцезнаходження наживо",
    "liveLocation.expired": "Закінчилося",
    "liveLocation.lessThanAMinuteLeft": "залишилося менше хвилини",
    "liveLocation.minLeft": "залишилося {totalMin} хв",
    "liveLocation.hLeft": "залишилося {h} год",
    "liveLocation.hMinLeft": "залишилося {h} год {m} хв",
    "liveLocation.justNow": "щойно",
    "liveLocation.sAgo": "{floor} с тому",
    "liveLocation.minAgo": "{floor} хв тому",
    "liveLocation.hAgo": "{floor} год тому",
    "liveLocation.n15Minutes": "15 хвилин",
    "liveLocation.n1Hour": "1 година",
    "liveLocation.n8Hours": "8 годин",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Не вдалося надіслати",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Не вдалося прочитати цей файл.",
    "settings.thatFileIsnTAValid": "Цей файл не є дійсним шрифтом.",
    "settings.fontCouldnTBeSavedOn":
        "Не вдалося зберегти шрифт на цьому пристрої.",
    "settings.themePresetRemovedRemotely":
        "Пресет теми «{name}» було видалено на іншому пристрої.",
    "settings.cannotSaveAPresetWithBuilt":
        "Не можна зберегти шаблон із вбудованою назвою: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "Ви поза мережею: надсилання додано до поля введення",
    "shareInbox.sendingTheShare": "Надсилання спільного вмісту…",
    "shareInbox.couldnTSendTheShare": "Не вдалося надіслати",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Спершу завершується інша верифікація. Спробуйте ще раз.",
    "verification.waitingForTheOtherSideTo":
        "Очікування, поки інша сторона прийме…",
    "verification.acceptedSettingUpTheCheck":
        "Прийнято - підготовка перевірки…",
    "verification.verifying": "Верифікація…",
    "verification.sessionVerified": "Сеанс верифіковано",
    "verification.userVerified": "Користувача верифіковано",
    "verification.verificationCancelled": "Верифікацію скасовано",
    "verification.verified": "Верифіковано",
    "verification.unverified": "Не верифіковано",
    "verification.signedByYou": "Підписано вами",
    "verification.notSignedByOwner": "Не підписано власником",
    "verification.verifyWithAnotherDevice": "Верифікувати іншим пристроєм",
    "verification.useAnotherDevice": "Використати інший пристрій",
    "verification.couldNotSendVerificationRequest":
        "Не вдалося надіслати запит на верифікацію",
    "verification.sessionNotKnownYet":
        "Цей сеанс ще не знає про той. Зачекайте кілька секунд і спробуйте знову або розпочніть верифікацію з нового сеансу.",
    "verification.accountHasNoIdentity":
        "Ключів перехресного підписування вашого облікового запису немає на сервері, тож інші ваші сеанси не можуть верифікувати цей. Відкрийте «Налаштування» > «Безпека та шифрування» в сеансі, де ви налаштовували відновлення: якщо там пропонується вивантажити ваші ключі, зробіть це. Якщо ви ніколи не налаштовували відновлення, налаштуйте його в будь-якому сеансі.",
    "verification.sessionHasNoKeys":
        "Цей сеанс не опублікував своїх ключів шифрування, тож його неможливо верифікувати, і він не може отримувати зашифровані повідомлення. Вийдіть із нього й увійдіть знову.",
    "verification.sessionKeysRejected":
        "Ключі шифрування того сеансу було відхилено цим сеансом. Вийдіть із нього й увійдіть знову.",
    "verification.identityChanged": "Ідентичність змінилася",
    "verification.couldnTAcceptThisRequestTry":
        "Не вдалося прийняти цей запит. Спробуйте ще раз.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Не вдалося завантажити компонент виклику. Перевірте з’єднання, а потім перезавантажте сторінку, щоб спробувати знову.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Не вдалося завантажити компонент викликів. Перевірте з'єднання та перезапустіть Zam, щоб спробувати знову.",
    "voiceCall.rejoin": "Повернутися",
    "voiceCall.rejoinVoicePrompt":
        "Ви були в голосовому виклику в {room}. Повернутися?",
    "voiceCall.rejoinVideoPrompt":
        "Ви були у відеовиклику в {room}. Повернутися?",
    "voiceCall.couldNotJoinTheVoiceCall":
        "Не вдалося приєднатися до голосового виклику",
    "voiceCall.joinedWithoutAMicrophone":
        "Ваш мікрофон недоступний - ви все одно можете слухати й показувати свій екран",
    "voiceCall.couldNotMuteYourMicrophone": "Не вдалося вимкнути ваш мікрофон",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Не вдалося увімкнути ваш мікрофон - перевірте пристрій введення",
    "voiceCall.connecting": "З’єднання…",
    "voiceCall.startedSharing": "{name} показує свій екран",
    "voiceCall.watch": "Дивитися",
    "voiceCall.voiceConnected": "Голос підключено",
    "voiceCall.reconnecting": "Повторне з’єднання…",
    "voiceCall.gpuGivenUp":
        "Графіка постійно збоїла, тож GPU вимкнено до перезапуску Zam, а відео кодується програмно.",
    "voiceCall.gpuRecovered":
        "Графіку перезапущено, тож виклик перепідключився, щоб відео й далі кодувалося на GPU.",
    "voiceCall.gpuEncodeCrashed":
        "Графічний драйвер аварійно завершився під час кодування вашого відео, тому Zam відтепер кодує його програмно. Якщо показ екрана зупинився, почніть його знову.",
    "voiceCall.restartZam": "Перезапустити Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "Вас заблоковано в цій кімнаті - виклик завершено",
    "voiceCall.youLeftThisRoomCallEnded":
        "Ви вийшли з цієї кімнати - виклик завершено",
    "voiceCall.youWereRemovedFromThisRoom":
        "Вас вилучено з цієї кімнати - виклик завершено",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "Випусків ще не знайдено.",
    "update.githubApiError": "Помилка API GitHub ({status}).",
    "update.staleBuild":
        "Ця вебверсія ({current}) старіша за останній випуск ({latest}). Можливо, сервер ще не встиг оновитися; спробуйте знову за кілька хвилин.",
    "update.couldNotReadTheLatestVersion":
        "Не вдалося прочитати останню версію.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword": "Введіть поточний пароль.",
    "accountSecurity.enterANewPassword": "Введіть новий пароль.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "Новий пароль має містити щонайменше 8 символів.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "Новий пароль має відрізнятися від поточного.",
    "accountSecurity.passwordsDoNotMatch": "Паролі не збігаються.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Вимкнено - завжди сповіщати",
    "activeSession.n15Seconds": "15 секунд",
    "activeSession.n30Seconds": "30 секунд",
    "activeSession.n1Minute": "1 хвилина",
    "activeSession.n2Minutes": "2 хвилини",
    "activeSession.n5Minutes": "5 хвилин",
    "activeSession.n10Minutes": "10 хвилин",
    "activeSession.n30Minutes": "30 хвилин",
    "activeSession.enterANumberOfMinutes": "Введіть кількість хвилин.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Виберіть щонайменше 1 хвилину - для коротших проміжків скористайтеся списком вище.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Виберіть {MAX_CUSTOM_GRACE_MINUTES} хвилин (2 години) або менше.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Мікрофон",
    "audioDevices.speaker": "Динамік",
    "audioDevices.camera": "Камера",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "Не вдалося завантажити · Повторити",
    "audioPlayback.clickToPlay": "Клацніть, щоб відтворити",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "Сеанс змінився до завершення операції",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf":
        "Використайте файл шрифту .woff2, .ttf або .otf.",
    "customFont.thatFontFileIsEmpty": "Цей файл шрифту порожній.",
    "customFont.fontFileIsTooLargeMax": "Файл шрифту завеликий (макс. 10 МБ).",
    "customFont.customFont": "Власний шрифт",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Невідомо",
    "deviceSessions.justNow": "Щойно",
    "deviceSessions.desktopApp": "Настільний застосунок",
    "deviceSessions.on": "{client} на {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {# хвилину тому} few {# хвилини тому} many {# хвилин тому} other {# хвилини тому}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {# годину тому} few {# години тому} many {# годин тому} other {# години тому}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {# день тому} few {# дні тому} many {# днів тому} other {# дня тому}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Екран",
    "displaySources.untitledWindow": "Вікно без назви",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Не вдалося розшифрувати - можливо, у вас немає ключів до цього повідомлення.",
    "encryptionState.theSenderChoseNotToShare":
        "Відправник вирішив не ділитися ключами до цього повідомлення.",
    "encryptionState.theSenderDidNotShareThe":
        "Відправник не поділився ключами, бо цей пристрій не верифіковано. Верифікуйте цей пристрій, щоб читати такі повідомлення.",
    "encryptionState.senderDeviceNotCrossSigned":
        "Пристрій відправника не підписано перехресно його власником, тому це повідомлення приховано. Попросіть його верифікувати той сеанс.",
    "encryptionState.senderDeviceUnknown":
        "Це повідомлення не вдається зв’язати з жодним відомим пристроєм відправника, тому його приховано.",
    "encryptionState.senderIdentityChanged":
        "Ідентичність відправника змінилася після того, як ви його верифікували, тому це повідомлення приховано. Верифікуйте його знову, щоб прочитати.",
    "encryptionState.historicalNoBackup":
        "Це повідомлення було надіслано до того, як цей пристрій ввійшов, і резервної копії ключів, з якої його можна відновити, немає.",
    "encryptionState.historicalBackupUnconfigured":
        "Це повідомлення було надіслано до того, як цей пристрій ввійшов. Введіть ключ відновлення, щоб відновити його з резервної копії ключів.",
    "encryptionState.historicalWorkingBackup":
        "Це повідомлення було надіслано до того, як цей пристрій ввійшов, і його не знайдено у вашій резервній копії ключів.",
    "encryptionState.historicalNotJoined":
        "Це повідомлення було надіслано, коли вас не було в кімнаті.",
    "encryptionState.encryptedMessage": "🔒 Зашифроване повідомлення",
    "encryptionState.decryptingMessage": "Розшифрування повідомлення...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "Шифрування цього повідомлення не вдалося повністю перевірити.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Зашифровано неверифікованим користувачем.",
    "eventShield.encryptedByADeviceNotVerified":
        "Зашифровано пристроєм, не верифікованим його власником.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Зашифровано невідомим або видаленим пристроєм.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "Автентичність цього зашифрованого повідомлення не можна гарантувати на цьому пристрої.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "Відправника було верифіковано раніше, але він змінив свою ідентичність.",
    "eventShield.keySharedBy":
        "Ключ до цього повідомлення вам передав(ла) {user}, тому відправника неможливо підтвердити.",
    "eventShield.theSenderDoesnTMatchThe":
        "Відправник не збігається з власником пристрою, що надіслав це повідомлення.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "Статус потребує і емодзі, і тексту.",
    "extendedProfile.inACall": "У виклику",
    "extendedProfile.inACallForMin": "У виклику {minutes} хв",
    "extendedProfile.inACallForH": "У виклику {hours} год",
    "extendedProfile.other": "Інше",
    "extendedProfile.atMostLinks": "Щонайбільше посилань: {MAX_CONNECTIONS}.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Посилання мають бути адресами http, https, mailto або matrix.",
    "extendedProfile.inACallForHMin": "У виклику {hours} год {minutes} хв",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "Для місцезнаходження потрібне безпечне з’єднання (HTTPS) - відкрийте застосунок через https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "Дозвіл на місцезнаходження відхилено - перевірте дозволи сайту.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Ваше розташування недоступне (визначення місцезнаходження вимкнено або немає сигналу GPS).",
    "geoErrors.timedOutGettingYourLocation":
        "Час очікування визначення місцезнаходження вичерпано.",
    "geoErrors.couldnTGetYourLocation":
        "Не вдалося визначити ваше місцезнаходження.",
    "geoErrors.locationIsnTAvailableInThis":
        "Визначення місцезнаходження недоступне в цьому браузері.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "Геопозиція недоступна на цьому пристрої.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Доступно лише для кімнат усередині простору",
    "joinRules.thisRoomSVersionDoesnT":
        "Версія цієї кімнати не підтримує приєднання, обмежене простором",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Підготовка…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Отримання вашої зашифрованої історії…",
    "keyBackup.restoringYourEncryptedHistory":
        "Відновлення вашої зашифрованої історії…",
    "keyBackup.restoringOfKeys": "Відновлення ключів: {successes} з {total}…",
    "keyBackup.restoringInBackground":
        "Кожен ключ відкриває частину ваших старіших повідомлень. Можна й далі користуватися Zam: відкрите повідомлення одразу отримує свій ключ, решта завершиться у фоні.",
    "keyBackup.restoreFailed":
        "Не вдалося відновити всі ключі з резервної копії. Відкриті повідомлення все одно отримають свої ключі.",
    "keyBackup.noEncryptedHistoryToRestore":
        "Немає зашифрованої історії для відновлення",
    "keyBackup.restored":
        "{count, plural, one {Відновлено # ключ} few {Відновлено # ключі} many {Відновлено # ключів} other {Відновлено # ключа}}",
    "keyBackup.ofKeysRestored": "Відновлено ключів: {imported} з {total}",
    "keyBackup.notSetUp": "Не налаштовано",
    "keyBackup.notTrusted": "Не довірено",
    "keyBackup.notConnected": "Не підключено",
    "keyBackup.on": "Увімкнено",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "Історія зашифрованих повідомлень не зберігається в резервній копії. Налаштуйте відновлення, щоб її захистити.",
    "keyBackup.aBackupExistsOnTheServer":
        "Резервна копія є на сервері, але цей сеанс їй ще не довіряє.",
    "keyBackup.aBackupExistsButThisSession":
        "Резервна копія є, але цей сеанс до неї не підключено. Введіть ключ відновлення, щоб відновити вашу історію.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "Історія повідомлень зберігається в резервній копії (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "Історія повідомлень зберігається в резервній копії.",
    "keyBackup.noKeysBackedUpYet": "Ключів у резервній копії ще немає",
    "keyBackup.backedUp":
        "{count, plural, one {# ключ у резервній копії} few {# ключі в резервній копії} many {# ключів у резервній копії} other {# ключа в резервній копії}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# ключ ще потрібно вивантажити} few {# ключі ще потрібно вивантажити} many {# ключів ще потрібно вивантажити} other {# ключа ще потрібно вивантажити}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Усе в цьому сеансі збережено в резервній копії",
    "keyBackup.notSet": "Не задано",
    "keyExportSettings.exportOrImportRoomKeys":
        "Експорт або імпорт ключів кімнат",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "Файл ключів дозволяє іншому застосунку Matrix або новому сеансу читати вашу історію зашифрованих повідомлень. Зберігайте файл і його парольну фразу в надійному місці: будь-хто, хто має і те, і те, може читати ваші повідомлення.",
    "keyExportSettings.export": "Експорт",
    "keyExportSettings.import": "Імпорт",
    "keyExportSettings.passphrase": "Парольна фраза",
    "keyExportSettings.confirmPassphrase": "Підтвердьте парольну фразу",
    "keyExportSettings.passphrasesDontMatch": "Парольні фрази не збігаються",
    "keyExportSettings.exportKeys": "Експортувати ключі",
    "keyExportSettings.exporting": "Експорт…",
    "keyExportSettings.exported":
        "{count, plural, one {Експортовано # ключ} few {Експортовано # ключі} many {Експортовано # ключів} other {Експортовано # ключа}}",
    "keyExportSettings.couldNotExportYourKeys":
        "Не вдалося експортувати ваші ключі",
    "keyExportSettings.keyFile": "Файл ключів",
    "keyExportSettings.importKeys": "Імпортувати ключі",
    "keyExportSettings.wrongPassphrase":
        "Неправильна парольна фраза, або файл було змінено",
    "keyExportSettings.notAKeyFile": "Це не файл ключів, або він пошкоджений",
    "keyExportSettings.newerFormat":
        "Цей файл ключів створено новішим застосунком, і його не можна прочитати тут",
    "keyExportSettings.couldNotImportTheKeys": "Не вдалося імпортувати ключі",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty": "Ключове слово не може бути порожнім",
    "keywordRules.keywordCannotStartWith":
        "Ключове слово не може починатися з «.»",
    "keywordRules.youAlreadyHaveARuleFor":
        "У вас уже є правило для цього ключового слова",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Повідомлення від {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# нове повідомлення від {sender}} few {# нові повідомлення від {sender}} many {# нових повідомлень від {sender}} other {# нового повідомлення від {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# нове повідомлення} few {# нові повідомлення} many {# нових повідомлень} other {# нового повідомлення}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Не вдалося зупинити показ вашого місцезнаходження наживо - воно й досі видиме цій кімнаті. Скористайтеся «Повторити зупинку», щоб спробувати знову.",
    "liveShareStop.stopping": "Зупинка…",
    "liveShareStop.stillSharingCouldnTStop":
        "Показ триває - не вдалося зупинити",
    "liveShareStop.youReAlreadySharingYourLive":
        "Ви вже ділитеся своїм місцезнаходженням наживо в цій кімнаті.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Ваш попередній показ місцезнаходження наживо тут ще не зупинено - зупиніть його через банер кімнати, перш ніж розпочинати новий.",
    "liveShareStop.stop": "Зупинити",
    "liveShareStop.retryStop": "Повторити зупинку",

    // src/lib/utils/location.ts
    "location.location": "Місцезнаходження",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} з {length}{value2}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.selectMessages": "Вибрати повідомлення",
    "messageActionsMenu.edit": "Редагувати",
    "messageActionsMenu.unpin": "Відкріпити",
    "messageActionsMenu.pin": "Закріпити",
    "messageActionsMenu.copyLink": "Копіювати посилання на повідомлення",
    "messageActionsMenu.copyLinkAddress": "Копіювати адресу посилання",
    "messageActionsMenu.openLink": "Відкрити посилання",
    "messageActionsMenu.copyImage": "Копіювати зображення",
    "messageActionsMenu.saveImage": "Зберегти зображення",
    "messageActionsMenu.couldnTCopyImage": "Не вдалося скопіювати зображення",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Не вдалося скопіювати адресу посилання",
    "messageActionsMenu.viewReactions": "Переглянути реакції",
    "messageActionsMenu.markUnread": "Позначити як непрочитане",
    "messageActionsMenu.couldNotMarkUnread":
        "Не вдалося позначити як непрочитане",
    "messageActionsMenu.report": "Поскаржитися",
    "messageSelection.count": "Вибрано: {count}",
    "messageSelection.exit": "Скасувати вибір",
    "messageSelection.toolbar": "Вибір повідомлень",
    "messageSelection.copied":
        "{count, plural, one {Скопійовано # повідомлення} few {Скопійовано # повідомлення} many {Скопійовано # повідомлень} other {Скопійовано # повідомлення}}",
    "messageSelection.copyFailed": "Не вдалося скопіювати вибрані повідомлення",
    "messageSelection.confirmDelete":
        "{count, plural, one {Видалити # повідомлення? Цю дію неможливо скасувати.} few {Видалити # повідомлення? Цю дію неможливо скасувати.} many {Видалити # повідомлень? Цю дію неможливо скасувати.} other {Видалити # повідомлення? Цю дію неможливо скасувати.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# з них ви не можете видалити, його буде пропущено.} few {# з них ви не можете видалити, їх буде пропущено.} many {# з них ви не можете видалити, їх буде пропущено.} other {# з них ви не можете видалити, їх буде пропущено.}}",
    "messageSelection.deleted":
        "{count, plural, one {Видалено # повідомлення} few {Видалено # повідомлення} many {Видалено # повідомлень} other {Видалено # повідомлення}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {Не вдалося видалити # повідомлення} few {Не вдалося видалити # повідомлення} many {Не вдалося видалити # повідомлень} other {Не вдалося видалити # повідомлення}}",
    "messageSelection.skipped":
        "{count, plural, one {Пропущено # повідомлення, яке ви не можете видалити} few {Пропущено # повідомлення, які ви не можете видалити} many {Пропущено # повідомлень, які ви не можете видалити} other {Пропущено # повідомлення, які ви не можете видалити}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "Системний типовий",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "Доступ до мікрофона заблоковано - дозвольте його в налаштуваннях браузера чи системи, щоб говорити",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam не може використовувати мікрофон.",
    "micErrorMessage.allowInSettings": "Дозволити в налаштуваннях",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "Мікрофон не знайдено - підключіть його або виберіть інший пристрій введення, щоб говорити",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Не вдалося відкрити ваш мікрофон - можливо, його використовує інший застосунок",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Введіть рівень прав",
    "mutePowerLevel.mustBeAWholeNumber": "Має бути цілим числом",
    "mutePowerLevel.useToMute":
        "Використовуйте {MUTE_POWER_LEVEL}, щоб заглушити",
    "mutePowerLevel.youCanTSetALevel":
        "Ви не можете задати рівень, вищий за власний ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Відповісти",
    "notifActions.reply2": "Відповісти…",
    "notifActions.markAsRead": "Позначити прочитаним",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "надіслав(-ла) повідомлення",
    "notificationPrivacy.sentAnUpdate": "надіслав(-ла) оновлення",
    "notificationPrivacy.newMessage": "Нове повідомлення",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Сповіщення заблоковано, тож вхідні виклики не сповіщатимуть вас, коли це вікно приховано. Розблокуйте сповіщення в системних налаштуваннях.",
    "notifyPermission.thisBrowserCanTShowCall":
        "Цей браузер не може показувати сповіщення про виклики, коли вікно приховано.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "Цей пристрій не може показувати сповіщення про виклики, коли Zam приховано.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Додайте питання.",
    "pollContent.addAtLeastTwoOptions": "Додайте щонайменше два варіанти.",
    "pollContent.atMostOptions": "Щонайбільше варіантів: {MAX_ANSWERS}.",
    "pollContent.invalidNumberOfSelections": "Недійсна кількість виборів.",
    "pollContent.thePollHasEnded": "Опитування завершилося.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Введіть рівень прав",
    "powerLevels.mustBeAWholeNumber": "Має бути цілим числом",
    "powerLevels.mustBe0OrHigher": "Має бути 0 або більше",
    "powerLevels.youCanTSetALevel":
        "Ви не можете задати рівень, вищий за власний ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "У мережі",
    "presence.away": "Відійшов(-ла)",
    "presence.offline": "Поза мережею",
    "presence.seenAsOnlineWhileTheApp":
        "Показується як «у мережі», поки застосунок синхронізується",
    "presence.shownAsIdleToOtherUsers":
        "Показується іншим користувачам як неактивний",
    "presence.doNotDisturb": "Не турбувати",
    "presence.doNotDisturbDescription":
        "Вимикає сповіщення та дзвінки на всіх ваших пристроях",
    "presence.invisible": "Невидимий",
    "presence.invisibleHidesActivity":
        "Невидимий також приховує від інших ваші підтвердження прочитання і набір тексту.",
    "presence.unsupportedByServer":
        "Цей сервер не підтримує присутність, тому встановити статус неможливо.",
    "presence.shareViaProfile": "Ділитися статусом через профіль",
    "presence.shareViaProfileDescription":
        "На цьому сервері присутність вимкнено. Zam може опублікувати ваш статус у полі профілю. Його побачать інші користувачі Zam і всі, хто може читати ваш профіль.",
    "presence.appearOfflineToOtherUsers":
        "Показуватися іншим користувачам поза мережею",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "Ваш домашній сервер не має правила сповіщень «{label}», тож його неможливо змінити.",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "Ваш домашній сервер відхилив зміну сповіщень «{label}».",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "Сповіщення «{label}» не змінилися на вашому домашньому сервері.",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "Не вдалося зберегти сповіщення «{label}». Перевірте з’єднання та спробуйте знову.",

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(немає URL шлюзу)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Введіть парольну фразу.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Використайте щонайменше {MIN_PASSPHRASE_LENGTH} символів.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Не вдалося надіслати скаргу",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Введіть адресу.",
    "roomAliases.addressesCannotContainSpaces":
        "Адреси не можуть містити пробілів.",
    "roomAliases.addressesCannotContain": "Адреси не можуть містити «:».",
    "roomAliases.addressesCannotContain2": "Адреси не можуть містити «#».",
    "roomAliases.addressesCannotContainControlCharacters":
        "Адреси не можуть містити керівних символів.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "Адреса задовга (макс. {MAX_ALIAS_LENGTH} символів).",
    "roomAliases.thatAddressAlreadyExists": "Ця адреса вже існує.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange": "сервер відхилив зміну",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "Кімнату створено, але додати її до простору не вдалося: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "Особисте повідомлення створено, але зберегти його у вашому списку особистих чатів не вдалося: {detailSentence} Воно може відображатися як звичайна кімната, доки спробу не буде повторено.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "Кімнату створено, але додавання її до простору ще не підтверджено - можливо, воно ще зберігається. Повторіть, якщо кімната не з’явиться в просторі.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "Особисте повідомлення створено, але збереження його у вашому списку особистих чатів ще не підтверджено - можливо, воно ще зберігається. Повторіть, якщо воно не з’явиться у вашому списку.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted": "Ця кімната вже зашифрована.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "Щоб увімкнути шифрування, потрібен рівень прав {required}.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "Ви вже маєте особисте повідомлення з цим користувачем, і воно не зашифроване. Шифрування не можна додати автоматично - відкрийте його й увімкніть у налаштуваннях безпеки кімнати.",
    "roomEncryption.enableEncryptionWarning":
        "Шифрування не можна вимкнути після того, як його ввімкнено. Усім знадобиться клієнт, що підтримує шифрування, щоб читати нові повідомлення.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Гілки",
    "roomHeaderMenu.pinnedMessages": "Закріплені повідомлення",
    "roomHeaderMenu.notificationsInbox": "Скринька сповіщень",
    "roomHeaderMenu.mediaAndFiles": "Медіа та файли",
    "roomHeaderMenu.memberList": "Список учасників",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Зображення",
    "roomMedia.video": "Відео",
    "roomMedia.file": "Файл",
    "roomMedia.audio": "Аудіо",
    "roomMedia.kb": "{toFixed} КБ",
    "roomMedia.mb": "{toFixed} МБ",
    "roomMedia.gb": "{toFixed} ГБ",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "Загальні",
    "roomSettingsNav.access": "Доступ",
    "roomSettingsNav.security": "Безпека",
    "roomSettingsNav.permissions": "Дозволи",
    "roomSettingsNav.members": "Учасники",
    "roomSettingsNav.emotes": "Емодзі",
    "roomSettingsNav.rooms": "Кімнати",
    "roomSettingsNav.mentionGroups": "Групи згадувань",
    "roomSettings.perm.mentionGroups": "Керувати групами згадувань",
    "mentionGroups.description":
        "Якщо написати @ім'я в повідомленні, сповіщення отримають усі учасники групи. Групи, створені в просторі, працюють у всіх кімнатах цього простору.",
    "mentionGroups.create": "Нова група",
    "mentionGroups.name": "Назва",
    "mentionGroups.namePlaceholder": "наприклад, модератори",
    "mentionGroups.handle": "Згадування: @{handle}",
    "mentionGroups.members": "Учасники",
    "mentionGroups.addMember": "Додати",
    "mentionGroups.searchMembers": "Знайдіть учасників або введіть Matrix ID",
    "mentionGroups.memberCount":
        "{count, plural, one {# учасник} few {# учасники} many {# учасників} other {# учасника}}",
    "mentionGroups.empty": "Груп згадувань поки немає.",
    "mentionGroups.inheritedHeading": "З батьківських просторів",
    "mentionGroups.inheritedFrom": "З {space}",
    "mentionGroups.overridden": "Перевизначено групою цієї кімнати",
    "mentionGroups.save": "Зберегти",
    "mentionGroups.delete": "Видалити",
    "mentionGroups.cancel": "Скасувати",
    "mentionGroups.edit": "Редагувати",
    "mentionGroups.removeMember": "Видалити {name}",
    "mentionGroups.deleteConfirm": "Видалити групу @{handle}?",
    "mentionGroups.saveFailed": "Не вдалося зберегти групу згадувань",
    "mentionGroups.deleteFailed": "Не вдалося видалити групу згадувань",
    "mentionGroups.invalidName": "Використовуйте літери, цифри, - або _",
    "mentionGroups.reservedName": "Цю назву зарезервовано",
    "mentionGroups.duplicate": "Група з такою назвою вже є тут",
    "mentionGroups.noPermission":
        "У вас немає прав змінювати групи згадувань тут.",
    "mentionGroups.suggestion":
        "Група, {count, plural, one {# учасник} few {# учасники} many {# учасників} other {# учасника}}",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Неперевірений стан кімнати",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Деякі відомості про цю кімнату (ролі, членство та дозволи) отримано безпосередньо із сервера й не підтверджено синхронізацією, тому вони можуть бути неточними. Дії все одно перевіряються сервером незалежно від того, що показано тут.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "Рекомендована сервером версія кімнати недоступна.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "Ця кімната має останню версію (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "Ви не маєте дозволу оновлювати цю кімнату.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Збережено в Завантаження",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Не вдалося прочитати стан шифрування цього облікового запису. Тут нічого не є достовірним, доки він не завантажиться - поки що не налаштовуйте й не скидайте відновлення.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "Шифрування в цьому сеансі ще не готове. Перезавантажте, якщо це триває.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "Шифрування в цьому сеансі ще не готове. Перезапустіть Zam, якщо це не минає.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "Список дозволених порожній, що забороняє федерацію всім серверам.",
    "serverAcl.denyListContainsWhichBansAll":
        "Список заборонених містить *, що блокує всі сервери.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "Ця конфігурація блокує ваш власний сервер ({ownServerName}), що порушить федерацію.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Перехресне підписування (E2EE)",
    "serverCapabilities.privateReadReceipts":
        "Приватні підтвердження прочитання",
    "serverCapabilities.threadedRelations": "Зв’язки гілок",
    "serverCapabilities.spaceSummaries": "Зведення просторів",
    "serverCapabilities.busyPresence": "Присутність «зайнятий»",
    "serverCapabilities.dehydratedDevices": "Дегідратовані пристрої",
    "serverCapabilities.filterPublicRoomsByType":
        "Фільтр публічних кімнат за типом",
    "serverCapabilities.authenticatedMedia": "Автентифіковані медіа",
    "serverCapabilities.intentionalMentions": "Навмисні згадки",
    "serverCapabilities.slidingSyncSimplified": "Sliding sync (спрощений)",
    "serverCapabilities.sharedRoomsWithAUser": "Спільні кімнати з користувачем",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Обліковий запис",
    "settingsNav.securitySessions": "Безпека та сеанси",
    "settingsNav.privacySafety": "Приватність і безпека",
    "settingsNav.app": "Застосунок",
    "settingsNav.appearance": "Вигляд",
    "settingsNav.messagesMedia": "Повідомлення та медіа",
    "settingsNav.voiceVideo": "Голос і відео",
    "settingsNav.emotes": "Емодзі",
    "settingsNav.advanced": "Додатково",
    "settingsNav.general": "Загальні",
    "settingsNav.plugins": "Плагіни",
    "settingsNav.server": "Сервер",
    "settingsNav.about": "Про застосунок",
    "settingsNav.debug": "Налагодження",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Показуване ім’я",
    "settingsSearch.avatar": "Аватар",
    "settingsSearch.presence": "Присутність",
    "settingsSearch.changePassword": "Змінити пароль",
    "settingsSearch.logOut": "Вийти",
    "settingsSearch.deactivateAccount": "Деактивувати обліковий запис",
    "settingsSearch.sessions": "Сеанси",
    "settingsSearch.encryptNewDirectMessages":
        "Шифрувати нові особисті повідомлення",
    "settingsSearch.onlySendToVerifiedDevices":
        "Надсилати лише на верифіковані пристрої",
    "settingsSearch.setUpRecovery": "Налаштувати відновлення",
    "settingsSearch.restoreMessageHistory": "Відновити історію повідомлень",
    "settingsSearch.verifyThisSession": "Верифікувати цей сеанс",
    "settingsSearch.rightAlignMyMessages":
        "Вирівнювати мої повідомлення праворуч",
    "settingsSearch.showWhenIAmInA": "Показувати, коли я у виклику",
    "settingsSearch.showNameColours": "Показувати кольори імен",
    "settingsSearch.floatingComposer": "Плаваюче поле введення",
    "settingsSearch.highlightMentions": "Виділяти згадки",
    "settingsSearch.textSize": "Розмір тексту",
    "settingsSearch.font": "Шрифт",
    "settingsSearch.themePresets": "Шаблони тем",
    "settingsSearch.importExportTheme": "Імпорт / експорт теми",
    "settingsSearch.timeFormat": "Формат часу",
    "settingsSearch.dateFormat": "Формат дати",
    "settingsSearch.showMatrixIds": "Показувати ID Matrix",
    "settingsSearch.showJoinEvents": "Показувати входи",
    "settingsSearch.hideReadOnlyJoins":
        "Приховувати входи тих, хто не може писати",
    "settingsSearch.showLeaveEvents": "Показувати виходи",
    "settingsSearch.readReceiptAvatars": "Аватари підтверджень прочитання",
    "settingsSearch.linkPreviews": "Попередній перегляд посилань",
    "settingsSearch.gifPickerMedia": "Медіа у виборі GIF",
    "settingsSearch.linkPreviewMedia": "Медіа попереднього перегляду посилань",
    "settingsSearch.autoplayGifVideos": "Автовідтворення GIF-відео",
    "settingsSearch.pauseVideosOffScreen": "Призупиняти відео поза екраном",
    "settingsSearch.sendVideosThatStreamFaster":
        "Надсилати відео, що завантажуються швидше",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Надсилати фото, що з’являються швидше",
    "settingsSearch.removeLocationAndMetadata":
        "Вилучати місцезнаходження та інші метадані із вивантажень",
    "settingsSearch.sendGifsAsGifv": "Надсилати GIF як GIF-відео",
    "settingsSearch.hideRecentEmoji":
        "Приховати розділ нещодавно використаних емодзі",
    "settingsSearch.recentEmojiCount": "Кількість нещодавніх емодзі",
    "settingsSearch.quickReactions": "Швидкі реакції",
    "settingsSearch.midiSoundBank": "Банк звуків MIDI",
    "settingsSearch.holdToOpenMessageMenu":
        "Утримувати для відкриття меню повідомлення",
    "settingsSearch.checkSpelling": "Перевіряти правопис",
    "settingsSearch.gifDefaultTab": "Типова вкладка GIF",
    "settingsSearch.minimiseToTrayOnClose": "Згортати в трей під час закриття",
    "settingsSearch.richPresence": "Розширена присутність",
    "settingsSearch.runAtStartup": "Запускати разом із системою",
    "settingsSearch.startMinimized": "Запускати згорнутим у трей",
    "settingsSearch.proxy": "Проксі",
    "settingsSearch.reduceMotion": "Зменшити анімацію",
    "settingsSearch.hideMutedUnread":
        "Приховувати крапки непрочитаного в кімнатах без звуку",
    "settingsSearch.splitHomeDms":
        "Відокремити особисті повідомлення від головної",
    "settingsSearch.homeAllRooms": "Показувати всі чати на головній",
    "settingsSearch.keepRoomListOpen": "Тримати список кімнат відкритим",
    "settingsSearch.roomListStyle": "Вигляд списку кімнат",
    "settingsSearch.customEmotes": "Власні емодзі",
    "settingsSearch.pushNotificationsPermission": "Дозвіл на push-сповіщення",
    "settingsSearch.notificationSound": "Звук сповіщення",
    "settingsSearch.taskbarFlash": "Мигання на панелі завдань",
    "settingsSearch.popUpNotifications": "Спливаючі сповіщення",
    "settingsSearch.quietOnMyOtherDevices": "Тиша на моїх інших пристроях",
    "settingsSearch.privateReadReceipts": "Приватні підтвердження прочитання",
    "settingsSearch.hideMessageTextInNotifications":
        "Приховувати текст повідомлень у сповіщеннях",
    "settingsSearch.notificationRules": "Правила сповіщень",
    "settingsSearch.keywordHighlights": "Виділення за ключовими словами",
    "settingsSearch.inputDevice": "Пристрій введення",
    "settingsSearch.outputDevice": "Пристрій виведення",
    "settingsSearch.camera": "Камера",
    "settingsSearch.noiseSuppression": "Шумозаглушення",
    "settingsSearch.echoCancellation": "Усунення відлуння",
    "settingsSearch.autoGainControl": "Автоматичне регулювання підсилення",
    "settingsSearch.normalizeVoices": "Вирівнювати гучність голосів",
    "settingsSearch.normalizeSoundboard": "Вирівнювати гучність саундборда",
    "settingsSearch.shareVocalCut":
        "Зберігати розбірливість голосів поверх спільного звуку",
    "settingsSearch.mirrorMyCamera": "Віддзеркалювати мою камеру",
    "settingsSearch.videoCodec": "Відеокодек",
    "settingsSearch.noiseSuppressionGpu": "Прискорення GPU",
    "settingsSearch.adaptiveStream": "Адаптивна якість відео",
    "settingsSearch.callVolume": "Гучність виклику",
    "settingsSearch.customJoinSounds": "Відтворювати звуки входу інших",
    "settingsSearch.yourJoinSound": "Ваш звук входу",
    "settingsSearch.playCallSounds": "Відтворювати звуки викликів",
    "settingsSearch.ringForIncomingDmCalls":
        "Дзвонити під час вхідних викликів в особистих чатах",
    "settingsSearch.blockedUsers": "Заблоковані користувачі",
    "settingsSearch.hiddenStickerSenders": "Приховані відправники стікерів",
    "settingsSearch.serverCapabilities": "Можливості сервера",
    "settingsSearch.plugins": "Плагіни",
    "settingsSearch.pluginRepositories": "Репозиторії плагінів",
    "settingsSearch.syncPlugins": "Синхронізація плагінів",
    "settingsSearch.checkForUpdates": "Перевірити наявність оновлень",
    "settingsSearch.clearCache": "Очистити кеш",
    "settingsSearch.showAllEvents": "Показувати всі події",
    "settingsSearch.orderHints": "Підказки порядку повідомлень",
    "settingsSearch.disableGallerySend": "Не надсилати галереї",
    "settingsSearch.preUploadAttachments":
        "Завантажувати вкладення до надсилання",
    "settingsSearch.lowMemoryDecoding": "Ощадливе декодування фото",
    "settingsSearch.stickyCallMembership": "Sticky-участь у дзвінках",
    "settingsSearch.pushDiagnostics": "Діагностика push",
    "settingsSearch.desktopPush": "Сповіщення, коли Zam закрито",
    "settingsSearch.pushRoute": "Маршрут push-сповіщень (хто їх бачить)",
    "settingsSearch.pushService": "Служба push (UnifiedPush / Firebase)",
    "settingsSearch.language": "Мова",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Створити опитування",
    "slashCommands.shareYourLocation": "Поділитися місцезнаходженням",
    "slashCommands.joinARoomByAddress": "Приєднатися до кімнати за адресою",
    "slashCommands.leaveTheCurrentRoom": "Вийти з поточної кімнати",
    "slashCommands.inviteAUserToThisRoom":
        "Запросити користувача до цієї кімнати",
    "slashCommands.setTheRoomTopic": "Задати тему кімнати",
    "slashCommands.removeAUserFromThisRoom":
        "Виключити користувача з цієї кімнати",
    "slashCommands.userServerReason": "<@user:server> [причина]",
    "slashCommands.banAUserFromThisRoom":
        "Заблокувати користувача в цій кімнаті",
    "slashCommands.setYourDisplayName": "Задати ваше показуване ім’я",
    "slashCommands.displayName": "<показуване ім’я>",
    "slashCommands.setAUserSPowerLevel": "Задати рівень прав користувача",
    "slashCommands.userServerLevel": "<@user:server> [рівень]",
    "slashCommands.resetAUserSPowerLevel":
        "Скинути рівень прав користувача до типового",
    "slashCommands.discardSession":
        "Використати новий ключ кімнати для вашого наступного повідомлення, якщо люди не можуть прочитати ваші",
    "slashCommands.usage": "Використання: /{name} {argHint}",
    "slashCommands.usage2": "Використання: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Підключено",
    "syncStatus.reconnecting": "Повторне з’єднання…",
    "syncStatus.connectionError": "Помилка з’єднання",
    "syncStatus.offline": "Поза мережею",
    "syncStatus.connecting": "З’єднання…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Акцент",
    "themePalette.background": "Фон",
    "themePalette.secondaryBackground": "Другорядний фон",
    "themePalette.tertiaryBackground": "Третинний фон",
    "themePalette.hoverBackground": "Фон при наведенні",
    "themePalette.selectedBackground": "Фон вибраного",
    "themePalette.primaryText": "Основний текст",
    "themePalette.secondaryText": "Другорядний текст",
    "themePalette.mutedText": "Приглушений текст",
    "themePalette.danger": "Небезпека",
    "themePalette.positive": "Позитивний",
    "themePalette.mentionHighlight": "Виділення згадки",
    "themePalette.link": "Посилання",
    "themePalette.warning": "Попередження",
    "themePalette.onlineStatus": "Статус «у мережі»",
    "themePalette.idleStatus": "Статус «неактивний»",
    "themePalette.doNotDisturbStatus": "Статус «не турбувати»",
    "themePalette.offlineStatus": "Статус «поза мережею»",
    "themePalette.divider": "Роздільник",
    "themePalette.spoilerBackground": "Фон спойлера",
    "themePalette.ownMessageBubble": "Бульбашка власного повідомлення",
    "themePalette.primaryTextOnBackground": "Основний текст на фоні",
    "themePalette.secondaryTextOnBackground": "Другорядний текст на фоні",
    "themePalette.mutedTextOnTertiaryBackground":
        "Приглушений текст на третинному фоні",
    "themePalette.whiteTextOnAccentButtons": "Білий текст на акцентних кнопках",
    "themePalette.whiteTextOnDangerButtons": "Білий текст на кнопках небезпеки",
    "themePalette.whiteTextOnOwnBubble": "Білий текст на власній бульбашці",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (копія)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(без попереднього перегляду)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "Ви не маєте дозволу запрошувати людей до цієї кімнати.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Ваш домашній сервер не має сервера ідентифікації, тож запрошення електронною поштою недоступні.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Вчора о {time}",
    "timeFormat.today": "Сьогодні",
    "timeFormat.yesterday": "Вчора",
    "timeFormat.separatorDatePattern": "EEEE, d MMMM yyyy",
    "timeFormat.monthDayPattern": "d MMM",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Перевірка оновлень…",
    "updateStatus.youReOnTheLatestVersion":
        "У вас остання версія{versionSuffix}",
    "updateStatus.checkForUpdates": "Перевірити наявність оновлень",
    "updateStatus.updateAvailable": "Доступне оновлення{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "Минулого разу оновлення{versionSuffix} не встановилося",
    "updateStatus.downloadInstall": "Завантажити й встановити",
    "updateStatus.downloadingV": "Завантаження v{version}",
    "updateStatus.downloadingUpdate": "Завантаження оновлення",
    "updateStatus.updateReadyInstall":
        "Оновлення{versionSuffix} готове - встановити",
    "updateStatus.install": "Встановити",
    "updateStatus.updateReadyRestartToApply":
        "Оновлення{versionSuffix} готове - перезапустіть, щоб застосувати",
    "updateStatus.restartToApply": "Перезапустити для застосування",
    "updateStatus.reopenToApply":
        "Оновлення встановлено{versionSuffix}. Закрийте Zam і відкрийте його знову, щоб завершити",
    "updateStatus.updateReadyReloadToApply":
        "Оновлення{versionSuffix} готове - перезавантажте, щоб застосувати",
    "updateStatus.reloadToApply": "Перезавантажити для застосування",
    "updateStatus.aNewVersionIsAvailable":
        "Доступна нова версія{versionSuffix}",
    "updateStatus.openReleasePage": "Відкрити сторінку випуску",
    "updateStatus.flatpakManualUpdate":
        "Доступне оновлення{versionSuffix}. Встановіть його з центру програм або командою flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Доступне оновлення{versionSuffix}. Йому потрібні нові дозволи, які Flatpak надає лише через центр програм або flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Доступне оновлення{versionSuffix}. Автооновлення Flatpak було відхилено; встановіть його з центру програм або командою flatpak update",
    "updateStatus.flatpakNoPortal":
        "Доступне оновлення{versionSuffix}. Ця версія Flatpak не вміє оновлювати програми сама; встановіть його з центру програм або командою flatpak update",
    "updateStatus.packageManagerUpdate":
        "Доступне оновлення{versionSuffix}. Оновіть через {manager}",
    "updateStatus.updateCheckFailed": "Не вдалося перевірити оновлення",
    "updateStatus.checkForUpdatesToInstallThe":
        "Перевірте оновлення, щоб встановити останню версію.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} МБ",
    "uploadLimits.kb": "{round} КБ",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "«{fileName}» перевищує ліміт вивантаження сервера ({formatByteLimit})",

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent":
        "Запит на верифікацію надіслано",
    "verificationMessage.waitingForThemToAccept":
        "Очікування, поки вони приймуть…",
    "verificationMessage.noLongerPending": "Більше не очікує",
    "verificationMessage.wantsToVerify": "{senderName} хоче верифікуватися",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Порівняйте емодзі, щоб підтвердити, що це справді вони",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} надіслав(-ла) запит на верифікацію",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Перевірка шифрування…",
    "verificationStatus.encryptionUnavailable": "Шифрування недоступне",
    "verificationStatus.statusUnavailable": "Стан недоступний",
    "verificationStatus.verified": "Верифіковано",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "Цей сеанс верифіковано, а шифрування повністю налаштовано.",
    "verificationStatus.notSetUp": "Не налаштовано",
    "verificationStatus.recoveryNotSetUp": "Відновлення не налаштовано",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Налаштуйте шифрування, щоб захистити свої повідомлення на всіх пристроях.",
    "verificationStatus.setUp": "Налаштувати",
    "verificationStatus.encryptionSetupIncomplete":
        "Налаштування шифрування не завершено",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "Цей сеанс верифіковано, але налаштування шифрування не завершено.",
    "verificationStatus.finishSetup": "Завершити налаштування",
    "verificationStatus.unverified": "Не верифіковано",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "Цей сеанс ще не верифіковано.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Посилання скопійовано",

    // src/routes/+page.svelte
    "rootPage.failedToReconnectPleaseLogIn":
        "Не вдалося перепідключитися. Увійдіть знову.",
    "rootPage.storageWipedSessionRecovered":
        "Браузер скинув сховище Zam, імовірно, через заповнений диск. Вхід відновлено, але деякі налаштування могли повернутися до типових значень.",
    "rootPage.storageWipedSessionRecovered.app":
        "Сховище Zam було скинуто, ймовірно, через брак місця на диску. Вхід відновлено, але деякі налаштування могли повернутися до типових.",
    "rootPage.sessionOpenInAnotherTab":
        "Цей сеанс відкрито в іншій вкладці. Ця вкладка продовжить роботу, щойно та закриється.",
    "rootPage.sessionOpenInAnotherTab.app":
        "Цей сеанс відкрито в іншому вікні Zam. Це вікно продовжить роботу, коли те закриється.",
    "rootPage.signedInButSyncingCouldNot":
        "Вхід виконано, але синхронізацію не вдалося запустити. Спробуйте ще раз.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Ваш сеанс закінчився. Увійдіть знову.",

    // ownStatus
    "ownStatus.profileField": "поле профілю {key}",
    "ownStatus.theServerStillHas": "На сервері все ще є: {leftovers}",
    "messageInput.directFile": "Напряму",
    "messageInput.directFileHint":
        "Надсилається напряму, коли ви натискаєте «надіслати», а не вивантажується.",
    "messageInput.sendDirectly": "Надіслати напряму",
    "messageItem.replyPreviewFileOffer": "Пропозиція файлу",
    "fileOffer.unavailable":
        "Цю пропозицію файлу не може прочитати ця версія Zam.",
    "fileOffer.details": "{size}, надіслано напряму",
    "fileOffer.waiting":
        "Очікування, поки хтось прийме. Тримайте Zam відкритим.",
    "fileOffer.fromElsewhere": "Запропоновано з іншого з ваших сеансів.",
    "fileOffer.gone": "Більше недоступно з цього сеансу.",
    "fileOffer.expired": "Ця пропозиція закінчилася.",
    "fileOffer.accept": "Прийняти",
    "fileOffer.retry": "Спробувати знову",
    "fileOffer.cancel": "Скасувати",
    "fileOffer.withdraw": "Відкликати",
    "fileOffer.connecting": "З’єднання з відправником...",
    "fileOffer.preparingReceive": "Очікування, поки відправник підготує файл",
    "fileOffer.preparingSend": "Підготовка файлу",
    "fileOffer.acceptedElsewhere":
        "Прийнято на іншому вашому пристрої ({device})",
    "fileOffer.untrusted":
        "Цій пропозиції не можна довіряти: вона надійшла не з пристрою, який вона називає.",
    "fileOffer.progress": "{done} з {total}, {rate}/с",
    "fileOffer.verifying": "Перевірка файлу...",
    "fileOffer.savedDone": "Файл збережено й перевірено.",
    "fileOffer.sentDone": "Доставлено {peer}.",
    "fileOffer.sendingTo": "Для {peer}",
    "fileOffer.cancelled": "Передачу скасовано.",
    "fileOffer.failedOffline":
        "Відправник недоступний. Йому потрібно відкрити Zam.",
    "fileOffer.failedRefused": "Сеанс відправника відхилив цю передачу.",
    "fileOffer.failedNoRelay":
        "Для однорангових з'єднань потрібен ретранслятор, але його немає (TURN), тож файл не можна надіслати, не показавши IP-адресу.",
    "fileOffer.failedConnection": "З’єднання втрачено.",
    "fileOffer.failedStalled": "Передача перестала просуватися.",
    "fileOffer.failedCorrupt":
        "Файл було змінено дорогою, тому його відкинуто.",
    "fileOffer.failedWrite": "Не вдалося записати файл. Чи не заповнений диск?",
    "fileOffer.failedStorageFull": "Недостатньо місця для цього файлу.",
    "fileOffer.failedHash": "Завершений файл не збігся, тому його відкинуто.",
    "fileOffer.failedUnsupported":
        "Цей пристрій поки що не може зберігати прямі передачі.",
    "ownStatus.statusClearedButPresenceRemains":
        "Статус очищено, але сервер усе ще показує повідомлення присутності «{presenceLeft}». Його, імовірно, задано в іншому сеансі цього облікового запису (інший застосунок чи клієнт) - очистіть його там або вийдіть із того сеансу.",
    "qrLogin.failed": "Не вдалося увійти за QR-кодом. Спробуйте ще раз.",
    "qrLogin.cancelled": "Вхід за QR-кодом скасовано.",
    "qrLogin.cancelledOther": "Інший пристрій скасував вхід.",
    "qrLogin.insecure":
        "Не вдалося довіряти з’єднанню з іншим пристроєм, тому вхід зупинено.",
    "qrLogin.wrongServer":
        "На іншому пристрої виконано вхід на {server}, а це не той сервер, який ви вибрали тут.",
    "qrLogin.codeMismatch":
        "Число не збіглося, тому вхід зупинено. Продовжуйте, лише якщо число, показане на іншому пристрої, - це те, яке ви ввели.",
    "qrLogin.untrustedApproval":
        "Новий пристрій попросив вас схвалити на адресі, що не належить постачальнику входу вашого облікового запису, тому це було відхилено.",
    "qrLogin.enterNumber":
        "Введіть число, показане на вашому іншому пристрої. Це перевіряє, що з’єднано лише вас двох.",
    "qrLogin.numberLabel": "Число",
    "qrLogin.confirm": "Продовжити",
    "qrLogin.waitingApproval":
        "Схваліть вхід на вашому іншому пристрої, щоб завершити.",
    "qrLogin.approvalCode": "Якщо інший пристрій попросить код, введіть цей:",
    "qrLogin.waitingSecrets":
        "Вхід підтверджено. Поверніться на інший пристрій, щоб він міг передати ваші ключі шифрування.",
    "qrLogin.notVerified":
        "Ви ввійшли, але цей сеанс не зміг отримати ваші ключі шифрування. Верифікуйте його в налаштуваннях, щоб читати старіші зашифровані повідомлення.",
    "qrLogin.linkConnecting": "З’єднання з новим пристроєм...",
    "qrLogin.linkShowNumber": "Введіть це число на новому пристрої",
    "qrLogin.linkDoneVerified":
        "На новому пристрої виконано вхід, і його верифіковано.",
    "qrLogin.denied": "Вхід відхилено на іншому пристрої.",
    "qrLogin.expired": "QR-код закінчився. Спробуйте ще раз.",
    "qrLogin.notALoginCode":
        "Це не код входу з нового пристрою цього облікового запису. Відкрийте «Увійти за QR-кодом» на пристрої, на якому ви хочете ввійти.",
    "qrLogin.notSupportedHere":
        "Постачальник входу цього облікового запису не підтримує вхід за QR-кодом.",
    "qrLogin.signInButton": "Увійти за QR-кодом",
    "qrLogin.signInTitle": "Вхід за QR-кодом",
    "qrLogin.signInSteps":
        "На пристрої, де в Zam уже виконано вхід, відкрийте «Налаштування», потім «Обліковий запис», потім «Сканувати QR-код, щоб увійти на новому пристрої» і проскануйте цей код.",
    "qrLogin.codeAlt": "QR-код для сканування з пристрою, де виконано вхід",
    "qrLogin.preparing": "Підготовка коду...",
    "qrLogin.matchCode":
        "Сторінка схвалення покаже цей код. Схвалюйте, лише якщо він збігається.",
    "qrLogin.signingIn": "Вхід...",
    "qrLogin.cancel": "Скасувати",
    "qrLogin.linkButton": "Сканувати QR-код, щоб увійти на новому пристрої",
    "qrLogin.linkTitle": "Підключити новий пристрій",
    "qrLogin.linkIntro":
        "На новому пристрої виберіть «Увійти за QR-кодом», а потім проскануйте код, який він покаже. Ви схвалюєте вхід на сторінці входу вашого облікового запису, після чого обидва пристрої верифікуються один щодо одного.",
    "qrLogin.linkWarning":
        "Продовжуйте лише для пристрою, який зараз у ваших руках.",
    "qrLogin.linkApprove":
        "Схваліть вхід на {host}. Перевірте, що код там збігається з кодом на новому пристрої, і схвалюйте, лише якщо пристрій ваш.",
    "qrLogin.linkApproveButton": "Схвалити на {host}",
    "qrLogin.linkWaiting": "Очікування входу на новому пристрої...",
    "qrLogin.linkDone":
        "На новому пристрої виконано вхід. Завершіть його верифікацію у вікні, що щойно відкрилося на обох пристроях.",
    "qrLogin.linkDoneUnverified":
        "На новому пристрої виконано вхід. Верифікацію не вдалося запустити автоматично; верифікуйте його в розділі «Налаштування», потім «Сеанси».",
    "qrLogin.notADeviceCode":
        "Це недійсний код. Введіть код, показаний на новому пристрої.",
    "qrLogin.loginSectionTitle": "Вхід",
    "qrLogin.loginSectionIntro":
        "Увійдіть на іншому пристрої з цього, не вводячи ім’я користувача й пароль.",
    "qrLogin.codeButton": "Ввести код з нового пристрою",
    "qrLogin.codeTitle": "Вхід за кодом",
    "qrLogin.codeIntro":
        "На новому пристрої виберіть «Увійти за QR-кодом». Під QR-кодом він показує короткий код; введіть цей код тут.",
    "qrLogin.codeLabel": "Код, показаний на новому пристрої",
    "qrLogin.codeContinue": "Продовжити",
    "qrLogin.orEnterCode":
        "Немає камери? На пристрої, де виконано вхід, відкрийте «Налаштування», потім «Обліковий запис», потім «Вхід», виберіть «Ввести код з нового пристрою» і введіть код нижче.",
    "qrLogin.notAShownCode":
        "Це не код з пристрою, де виконано вхід. На пристрої, де виконано вхід, відкрийте «Налаштування», потім «Обліковий запис», потім «Вхід» і виберіть «Показати QR-код для сканування новим пристроєм».",
    "qrLogin.showButton": "Показати QR-код для сканування новим пристроєм",
    "qrLogin.showTitle": "Показати код для нового пристрою",
    "qrLogin.showIntro":
        "На новому пристрої виберіть «Увійти за QR-кодом», потім «Сканувати код з пристрою, де виконано вхід», і проскануйте цей код.",
    "qrLogin.showCodeAlt": "QR-код для сканування з нового пристрою",
    "qrLogin.showEnterNumber": "Введіть число, яке показує новий пристрій",
    "qrLogin.showRetry": "Показати новий код",
    "qrLogin.scanInstead":
        "Натомість сканувати код з пристрою, де виконано вхід",
    "qrLogin.scanTitle": "Сканувати код з пристрою, де виконано вхід",
    "qrLogin.scanIntro":
        "На пристрої, де виконано вхід, відкрийте «Налаштування», потім «Обліковий запис», потім «Вхід», виберіть «Показати QR-код для сканування новим пристроєм» і проскануйте його тут.",
    "qrLogin.scanShowNumber":
        "Введіть це число на пристрої, де виконано вхід, а потім схваліть вхід там.",
    "qrLogin.showInstead": "Натомість показати мій власний код",
    "qrLogin.chooseIntro":
        "У той самий момент увійшло більше ніж один новий сеанс. Виберіть той, який ви налаштовуєте.",
    "qrLogin.linkClose": "Закрити",
    "qrLogin.tokenNoRoom":
        "Спершу приєднайтеся принаймні до однієї кімнати. Для ретрансляції входу потрібна кімната.",
    "qrLogin.tokenNoRelay":
        "На вашому сервері немає сервера викликів для ретрансляції входу.",
    "qrLogin.tokenNotOffered":
        "Ваш сервер не видає код входу для цього облікового запису.",
    "qrLogin.tokenPasswordWrong": "Пароль не підійшов. Спробуйте ще раз.",
    "qrLogin.tokenScanShowNumber":
        "Введіть це число на пристрої, на якому ви ввійшли. Після цього пристрій запитає пароль.",
    "qrLogin.tokenSectionIntro":
        "Покажіть тут код, який новий пристрій має відсканувати. Потім введіть число, яке показує той пристрій, і пароль.",
    "qrLogin.copyCode": "Копіювати код",
    "qrLogin.copied": "Скопійовано",
    "qrLogin.passwordIntro": "Введіть пароль, щоб новий пристрій міг увійти.",
    "qrLogin.passwordLabel": "Пароль",
    "qrLogin.pasteToggle": "Не можете сканувати? Вставте код",
    "qrLogin.pasteLabel": "Код з іншого пристрою",
    "qrLogin.showTextHint":
        "Або скопіюйте цей код і вставте його на новому пристрої.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Повідомлення видалено",
    "messageEmbed.inRoom": "у {room}",
    "messageEmbed.jumpToMessage":
        "Перейти до повідомлення, на яке є посилання:",
    "messageActionsMenu.copyText": "Копіювати текст повідомлення",
    "messageActionsMenu.textCopied": "Текст повідомлення скопійовано",
    "messageActionsMenu.couldnTCopyText":
        "Не вдалося скопіювати текст повідомлення",
    "roomSettings.readReceipts": "Позначки про прочитання",
    "roomSettings.readReceiptsRoomHelp":
        "Виберіть, чи можуть інші учасники бачити, які повідомлення ви прочитали в цій кімнаті.",
    "roomSettings.readReceiptsSpaceHelp":
        "Виберіть, чи можуть інші учасники бачити, які повідомлення ви прочитали в цьому просторі та його кімнатах. Власний вибір кімнати має пріоритет.",
    "roomSettings.readReceiptsDefaultShare":
        "Залежить від ваших налаштувань приватності, зараз показується іншим",
    "roomSettings.readReceiptsDefaultHide":
        "Залежить від ваших налаштувань приватності, зараз приховано від інших",
    "roomSettings.readReceiptsShare": "Показувати мої позначки про прочитання",
    "roomSettings.readReceiptsShareDesc":
        "Інші можуть бачити, які повідомлення ви прочитали.",
    "roomSettings.readReceiptsHide": "Приховувати мої позначки про прочитання",
    "roomSettings.readReceiptsHideDesc":
        "Стан непрочитаного і далі синхронізується, але інші не бачать, що ви прочитали.",
    "richPresence.steam": "Розширена присутність Steam",
    "richPresence.steamHint":
        "Показувати гру Steam, у яку ви граєте, разом із її станом розширеної присутності, наприклад картою чи режимом. Це вмикає локальний порт налагодження Steam, який слухає лише цей комп’ютер. Щоб зміни набули чинності, Steam потрібно перезапустити один раз.",
    "richPresence.steamConnected": "Підключено до Steam.",
    "richPresence.steamNeedsRestart":
        "Порт налагодження Steam ще не відкрито. Перезапустіть Steam, щоб відкрити його.",
    "richPresence.steamNotRunning":
        "Steam не запущено. Запустіть його, і Zam підключиться автоматично.",
    "richPresence.restartSteam": "Перезапустити Steam",
    "richPresence.restartSteamTitle": "Перезапустити Steam?",
    "richPresence.restartSteamBody":
        "Steam закриється і відкриється знову. Ігри, запущені зі Steam, можуть закритися разом із ним.",
    "richPresence.restartSteamFailed":
        "Не вдалося перезапустити Steam: {error}",
    "richPresence.steamEnableFailed":
        "Не вдалося увімкнути порт налагодження Steam: {error}",
    "richPresence.steamDisableFailed":
        "Не вдалося вимкнути порт налагодження Steam: {error}",
    "richPresence.steamUacCancelled":
        "Windows запросила права адміністратора, але їх не надали, тому нічого не змінено.",
    "richPresence.steamFailed":
        "Розширена присутність Steam не працює: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining": "Цей дзвінок з’єднує вас напряму з іншими",
    "meshConsent.titleNewcomer":
        "Із кимось у цьому дзвінку можна зв’язатися лише напряму",
    "meshConsent.noCallServer":
        "На вашому домашньому сервері немає сервера дзвінків, тому аудіо, відео та показ екрана передаються напряму з вашого пристрою кожному учаснику дзвінка.",
    "meshConsent.someoneWithoutCallServer":
        "Хтось у цьому дзвінку перебуває на домашньому сервері без сервера дзвінків. Щоб чути й бачити цю людину, ваш пристрій підключається до її пристрою напряму.",
    "meshConsent.ipVisible":
        "Ваш домашній сервер не має ретранслятора (TURN), тож усі, з ким ви з'єднуєтеся напряму, бачать вашу IP-адресу, яка може приблизно видати ваше місцеперебування.",
    "meshConsent.relayed":
        "З'єднання йде через ретранслятор вашого домашнього сервера: інші бачать його адресу, а не вашу IP-адресу. Якщо через ретранслятор когось не вдається досягти, ви з'єднуєтеся з ним напряму, і він бачить вашу IP-адресу. Щоб цього не було, увімкніть «Вимагати ретранслятор для однорангових дзвінків» у налаштуваннях голосу й відео.",
    "meshConsent.relayRequired":
        "«Вимагати ретранслятор для однорангових дзвінків» увімкнено, але ваш домашній сервер не має ретранслятора (TURN), тож з'єднатися не вийде. Вимкніть це в налаштуваннях голосу й відео, щоб з'єднатися напряму.",
    "meshConsent.titleFileTransfer":
        "Ця передача файлу з'єднує вас напряму з іншою людиною",
    "meshConsent.fileTransferDirect":
        "У вашого сервера або в сервера співрозмовника немає сервера дзвінків, тому файл передається напряму з одного пристрою на інший.",
    "meshConsent.join": "Приєднатися",
    "meshConsent.connectDirectly": "Підключитися напряму",
    "meshConsent.joinWithoutThem": "Приєднатися без них",
    "meshConsent.notNow": "Не зараз",
    "meshConsent.titlePluginPublish": "Приєднатися до дзвінка через {label}?",
    "meshConsent.titlePluginReceive":
        "Хтось у цьому дзвінку використовує {label}",
    "meshConsent.pluginPublish":
        "Ваш звук, відео та демонстрація екрана йдуть через {label}: спосіб передавання дзвінків, який додає плагін. Чути й бачити вас зможуть лише ті, у кого в Zam є цей самий плагін.",
    "meshConsent.pluginReceive":
        "Хтось у цьому дзвінку передає звук і відео через {label}, який додає плагін. Щоб чути й бачити його, Zam теж використовує {label}.",
    "meshConsent.pluginIpVisible":
        "Ті, з ким ви з'єднуєтеся через {label}, бачать вашу IP-адресу, за якою можна приблизно визначити, де ви.",
    "meshConsent.pluginIpHidden":
        "{label} не показує вашу IP-адресу співрозмовникам.",
    "meshConsent.pluginThirdParty":
        "Медіа дзвінка також проходять через {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Приєднатися без нього",
    "meshConsent.usePlugin": "Використати {label}",
    "voiceCall.pluginTransportGone":
        "{label} зупинено, тож ніхто в дзвінку не чує й не бачить вас, доки ви не приєднаєтеся знову.",
    "voiceCall.pluginTransportFailed":
        "Не вдалося запустити {label} для цього дзвінка.",
    "voiceCall.meshNeedsTurn":
        "«Вимагати ретранслятор для однорангових дзвінків» увімкнено, але ваш домашній сервер не має ретранслятора (TURN). Вимкніть це в налаштуваннях голосу й відео, щоб приєднатися.",
    "voiceAudioSettings.meshRelayOnly":
        "Вимагати ретранслятор для однорангових дзвінків",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Приховує ваш IP від інших. Без ретранслятора зв’язку не буде.",
    "voiceCall.meshPeerUnreachable":
        "Когось у цьому дзвінку можна досягти лише напряму, але ретранслятор обов'язковий, а ваш домашній сервер його не має (TURN), тож ви його не почуєте.",
    "meshConsent.usePublicStun": "Використовувати публічний STUN-сервер.",
    "meshConsent.usePublicStunHint":
        "На вашому домашньому сервері немає сервера, який допомагає з’єднанням проходити через домашні маршрутизатори, тому без нього більшість прямих з’єднань не працює. STUN-сервер Cloudflare дізнається вашу IP-адресу, але нічого про дзвінок.",
    "voiceAudioSettings.meshPublicStun":
        "Використовувати публічний STUN-сервер",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare бачить ваш IP, але не дзвінок. Лише якщо на вашому сервері його немає.",
    "settingsSearch.meshPublicStun": "Використовувати публічний STUN-сервер",
    "voiceCall.meshFailed":
        "Не вдалося з’єднатися напряму з {name}. Мережа співрозмовника може це блокувати, або домашній сервер співрозмовника не пропонує способу пройти через домашні маршрутизатори.",
    "voiceCall.meshFailedNoServers":
        "Не вдалося з’єднатися напряму з {name}. Ваш домашній сервер не пропонує ні ретранслятора, ні STUN-сервера, тож з’єднання через домашні маршрутизатори зазвичай не працюють. Може допомогти увімкнення опції «Використовувати публічний STUN-сервер» у налаштуваннях розділу «Голос і відео».",
    "settingsSearch.meshRelayOnly":
        "Вимагати ретранслятор для однорангових дзвінків",
    "messageActionsMenu.viewEditHistory": "Переглянути історію редагування",
    "roomSettingsNav.audit": "Журнал аудиту",
    "editHistory.title": "Історія редагування",
    "editHistory.open": "Переглянути історію редагування",
    "editHistory.current": "Поточна",
    "editHistory.original": "Оригінал",
    "editHistory.loading": "Завантаження історії редагування...",
    "editHistory.loadFailed": "Не вдалося завантажити історію редагування",
    "editHistory.empty":
        "Для цього повідомлення історія редагування недоступна.",
    "editHistory.undecryptable": "Не вдалося розшифрувати цю версію.",
    "editHistory.noText": "У цій версії немає тексту.",
    "editHistory.originalNotLoaded": "Початкове повідомлення не завантажено.",
    "nicknameSection.title": "Нікнейм",
    "nicknameSection.label": "Ваш нікнейм",
    "nicknameSection.hint":
        "Показується замість вашого імені лише в цій кімнаті. Залиште поле порожнім, щоб використовувати загальне ім'я.",
    "nicknameSection.spaceHint":
        "Застосовується до цього простору та до всіх кімнат і підпросторів, до яких ви приєднані. Залиште поле порожнім, щоб використовувати загальне ім'я.",
    "nicknameSection.save": "Зберегти",
    "nicknameSection.reset": "Скинути",
    "nicknameSection.saving": "Збереження…",
    "nicknameSection.saved": "Збережено",
    "nicknameSection.saveFailed": "Не вдалося зберегти нікнейм.",
    "nicknameSection.notJoined": "Вас немає в цій кімнаті.",
    "nicknameSection.partialFailure":
        "Не вдалося оновити кімнати: {failed} з {total}.",
    "auditLog.intro":
        "Зміни учасників, модерації та налаштувань цієї кімнати, спочатку нові.",
    "auditLog.introSpace":
        "Зміни учасників, модерації та налаштувань цього простору, спочатку нові.",
    "auditLog.filtersLabel": "Фільтр журналу аудиту",
    "auditLog.filter.all": "Усі",
    "auditLog.filter.moderation": "Модерація",
    "auditLog.filter.members": "Учасники",
    "auditLog.filter.settings": "Налаштування",
    "auditLog.loading": "Завантаження історії...",
    "auditLog.loadingMore": "Завантаження...",
    "auditLog.loadMore": "Завантажити ще",
    "auditLog.loadFailed": "Не вдалося завантажити журнал аудиту.",
    "auditLog.retry": "Спробувати ще раз",
    "auditLog.empty": "Для цього фільтра нічого показати.",
    "auditLog.reason": "Причина: {reason}",
    "auditLog.member.join": "{actor} приєднався до кімнати",
    "auditLog.member.leave": "{actor} покинув кімнату",
    "auditLog.member.kick": "{actor} виключив {target}",
    "auditLog.member.ban": "{actor} заблокував {target}",
    "auditLog.member.unban": "{actor} розблокував {target}",
    "auditLog.member.invite": "{actor} запросив {target}",
    "auditLog.member.inviteRejected": "{actor} відхилив запрошення",
    "auditLog.member.inviteRetracted":
        "{actor} відкликав запрошення для {target}",
    "auditLog.member.knock": "{actor} попросився приєднатися",
    "auditLog.member.displayname":
        "{actor} змінив відображуване ім'я на {value}",
    "auditLog.member.displaynameChanged":
        "{actor} змінив відображуване ім'я з {detail} на {value}",
    "auditLog.member.displaynameRemoved": "{actor} видалив відображуване ім'я",
    "auditLog.member.avatar": "{actor} змінив аватар",
    "auditLog.power.user":
        "{actor} змінив рівень повноважень {target} з {detail} на {value}",
    "auditLog.power.defaults":
        "{actor} змінив типові або окремі рівні повноважень для дій",
    "auditLog.acl": "{actor} змінив список доступу сервера",
    "auditLog.redaction": "{actor} видалив повідомлення",
    "auditLog.settings.name": "{actor} змінив назву кімнати на {value}",
    "auditLog.settings.nameChanged":
        "{actor} змінив назву кімнати з {detail} на {value}",
    "auditLog.settings.nameRemoved": "{actor} видалив назву кімнати",
    "auditLog.settings.topic": "{actor} змінив тему",
    "auditLog.settings.avatar": "{actor} змінив аватар кімнати",
    "auditLog.settings.avatarRemoved": "{actor} видалив аватар кімнати",
    "auditLog.settings.joinRules":
        "{actor} змінив правило приєднання на {value}",
    "auditLog.settings.historyVisibility":
        "{actor} змінив видимість історії на {value}",
    "auditLog.settings.guestAccess":
        "{actor} змінив доступ для гостей: {value}",
    "auditLog.settings.encryption": "{actor} увімкнув наскрізне шифрування",
    "auditLog.settings.pinned": "{actor} змінив закріплені повідомлення",
    "auditLog.settings.canonicalAlias":
        "{actor} змінив основну адресу на {value}",
    "auditLog.settings.canonicalAliasRemoved": "{actor} видалив основну адресу",
    "auditLog.settings.tombstone": "{actor} оновив кімнату до {value}",
    "auditLog.settings.spaceChildAdded":
        "{actor} додав {target} до цього простору",
    "auditLog.settings.spaceChildRemoved":
        "{actor} вилучив {target} із цього простору",
    "auditLog.settings.spaceParentAdded":
        "{actor} додав цей простір до {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} вилучив цей простір із {target}",
    "inviteBlocking.blockAllInvites": "Блокувати всі запрошення",
    "inviteBlocking.blockAllInvitesHintServer": "Ваш сервер їх відхиляє",
    "inviteBlocking.blockAllInvitesHintClient":
        "Застосунок їх приховує. На сервер вони все одно надходять.",
    "inviteBlocking.hiddenNote": "Запрошення заблоковано. Приховано: {count}.",
    "inviteBlocking.showingAnyway":
        "Запрошення заблоковано. Усе одно показуємо їх.",
    "inviteBlocking.showAnyway": "Показати все одно",
    "inviteBlocking.hide": "Приховати",
    "inviteBlocking.couldNotSave":
        "Не вдалося змінити налаштування запрошень. Спробуйте ще раз.",
    "inviteBlocking.userNotAccepting": "{user} не приймає запрошення",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "Віджети",
    "roomHeaderMenu.widgets": "Віджети",
    "slashCommands.addAWidgetToThisRoom": "Додати віджет до цієї кімнати",
    "widgets.panelTitle": "Віджети",
    "widgets.add": "Додати віджет",
    "widgets.empty": "У цій кімнаті немає віджетів.",
    "widgets.liveGames": "Ігри в процесі",
    "widgets.liveGamesCount":
        "{count, plural, one {# гра в процесі} few {# гри в процесі} many {# ігор в процесі} other {# гри в процесі}}",
    "widgets.watchGame": "Дивитися",
    "widgets.openGame": "Відкрити",
    "widgets.gameActive": "Активна {time}",
    "widgets.gameStarted": "Почата {time}",
    "widgets.back": "Назад до віджетів",
    "widgets.resizePanel": "Змінити розмір панелі віджетів",
    "widgets.close": "Закрити віджети",
    "widgets.openInBrowser": "Відкрити в браузері",
    "widgets.remove": "Видалити",
    "widgets.confirmRemove": "Видалити {name} з цієї кімнати?",
    "widgets.confirmRemoveButton": "Так, видалити",
    "widgets.removeFailed": "Не вдалося видалити віджет",
    "widgets.fullscreen": "На весь екран",
    "widgets.exitFullscreen": "Вийти з повноекранного режиму",
    "widgets.popOut": "Відкрити в окремому вікні",
    "widgets.pictureInPicture": "Картинка в картинці",
    "widgets.inOtherWindow": "Цей віджет відкрито в іншому вікні.",
    "widgets.bringBack": "Повернути",
    "widgets.focusWindow": "Показати вікно",
    "widgets.returnToPanel": "Повернутися на панель",
    "widgets.windowBlocked":
        "Не вдалося відкрити вікно для цього віджета. Дозвольте спливаючі вікна й спробуйте ще раз.",
    "widgets.unsafeUrl":
        "Адреса цього віджета не дозволена, тому його не завантажено.",
    "widgets.unavailable": "Увійдіть знову, щоб відкрити цей віджет.",
    "widgets.modal.fallbackTitle": "Віджет",
    "widgets.capabilities.title": "{widget} запитує дозволи",
    "widgets.capabilities.remember": "Запам'ятати мій вибір",
    "widgets.capabilities.approve": "Дозволити",
    "widgets.capabilities.deny": "Відхилити",
    "widgets.perm.sendMessages.title":
        "Надсилати повідомлення від вашого імені",
    "widgets.perm.sendMessages.description":
        "Публікувати в цій кімнаті від вашого імені.",
    "widgets.perm.changeRoom.title": "Змінювати дані кімнати",
    "widgets.perm.changeRoom.description":
        "Записувати стан кімнати, наприклад налаштування або збережені дані віджета. Їх бачать усі в кімнаті.",
    "widgets.perm.otherRooms.title": "Бачити ваші інші кімнати",
    "widgets.perm.otherRooms.description":
        "Читати повідомлення з кімнат, відмінних від цієї.",
    "widgets.perm.deviceMessages.title":
        "Надсилати приватні повідомлення пристроям",
    "widgets.perm.deviceMessages.description":
        "Обмінюватися повідомленнями напряму з пристроями людей, поза кімнатою.",
    "widgets.perm.readRoom.title": "Бачити цю кімнату",
    "widgets.perm.readRoom.description":
        "Читати повідомлення, відомості про кімнату та живі оновлення в ній.",
    "widgets.perm.liveSessions.title": "Запускати живі сеанси",
    "widgets.perm.liveSessions.description":
        "Підтримувати живий сеанс з іншими, наприклад дзвінок або спільну дошку.",
    "widgets.perm.liveConnection.title":
        "Участь у дзвінках і сесіях у реальному часі",
    "widgets.perm.liveConnection.description":
        "Отримання доступу до сервера дзвінків вашого домашнього сервера від вашого імені, щоб приєднуватися до дзвінків або обмінюватися даними в реальному часі в кімнатах, де ви перебуваєте.",
    "widgets.perm.stayOpen.title": "Залишатися на екрані",
    "widgets.perm.stayOpen.description":
        "Продовжувати працювати, поки ви користуєтеся іншими кімнатами, або переводити вас до іншої кімнати.",
    "widgets.perm.files.title": "Завантажувати та отримувати файли",
    "widgets.perm.files.description":
        "Використовувати сховище файлів вашого домашнього сервера.",
    "widgets.perm.people.title": "Шукати людей",
    "widgets.perm.people.description":
        "Шукати користувачів у каталозі вашого домашнього сервера.",
    "widgets.perm.other.title": "Інші дозволи",
    "widgets.perm.other.description":
        "Дозволи, які не належать до жодної іншої групи.",
    "widgets.perm.details": "Деталі",
    "widgets.perm.sensitive": "Чутливе",
    "widgets.capabilities.wantsTo": "{host} хоче:",
    "widgets.capabilities.approveSelected": "Дозволити вибране",
    "widgets.consent.title": "Відкрити {widget}?",
    "widgets.consent.addedBy": "Додав(ла): {user}",
    "widgets.consent.shares":
        "Під час відкриття ваш ID користувача, відображуване ім'я, аватар і ID цієї кімнати передаються до {host}. Він не може читати чи змінювати нічого іншого, доки ви не дозволите.",
    "widgets.consent.open": "Відкрити віджет",
    "widgets.consent.once": "Лише цього разу",
    "widgets.consent.media": "Дозволити камеру, мікрофон і демонстрацію екрана",
    "widgets.origin.title": "Завантажити {widget}?",
    "widgets.origin.from": "Цей віджет завантажується з:",
    "widgets.origin.warning":
        "Завантаження напряму з'єднає ваш браузер із {host}. Цей сайт може бачити вашу IP-адресу та браузер, може показати що завгодно, а Zam його не перевіряє.",
    "widgets.origin.warning.app":
        "Завантаження напряму з'єднає ваш пристрій із {host}. Цей сайт може бачити вашу IP-адресу та тип пристрою, може показати що завгодно, а Zam його не перевіряє.",
    "widgets.origin.sendsUserId":
        "Ця адреса також містить ваш Matrix ID, який буде надіслано на {host}.",
    "widgets.origin.load": "Завантажити віджет",
    "widgets.origin.cancel": "Скасувати",
    "widgets.origin.declined": "Цей віджет не завантажено.",
    "widgets.origin.review": "Перевірити знову",
    "widgets.permissions.button": "Дозволи",
    "widgets.permissions.title": "Дозволи для {widget}",
    "widgets.permissions.allowed": "Дозволено",
    "widgets.permissions.denied": "Відхилено",
    "widgets.permissions.none": "Вас ще ні про що не питали.",
    "widgets.permissions.identity": "Підтвердити ваш Matrix ID",
    "widgets.permissions.reset": "Скинути дозволи",
    "widgets.permissions.resetDone": "Дозволи скинуто. Віджет запитає знову.",
    "widgets.permissions.resetHint":
        "Перезавантажує віджет і запитає знову, коли він щось попросить.",
    "widgets.permissions.media": "Камера, мікрофон і демонстрація екрана",
    "widgets.permissions.mediaHint":
        "Віджет перезавантажиться після зміни цього параметра.",
    "widgets.openId.title": "{widget} хоче підтвердити вашу особу",
    "widgets.openId.description":
        "{host} хоче підтвердити ваш ID користувача Matrix. Він отримає короткоживучий токен, який може перевірити на вашому домашньому сервері.",
    "widgets.addDialog.title": "Додати віджет",
    "widgets.addDialog.name": "Назва",
    "widgets.addDialog.url": "URL віджета",
    "widgets.addDialog.urlInvalid": "Введіть адресу http:// або https://.",
    "widgets.addDialog.add": "Додати",
    "widgets.addDialog.added": "Віджет додано",
    "widgets.addDialog.failed": "Не вдалося додати віджет",
    "widgets.bundle.loadFailed": "Не вдалося завантажити цей віджет.",
    "widgets.jitsi.loginFailed":
        "Не вдалося увійти на сервер Jitsi. Для входу йому потрібна ваша ідентичність Matrix.",
    "widgets.bundle.storedInRoom": "Файл віджета, збережений у цій кімнаті.",
    "widgets.bundle.added": "Віджет додано до цієї кімнати",
    "widgets.bundle.addFailed": "Не вдалося додати цей файл як віджет.",
    "widgets.bundle.addAsWidget": "Додати як віджет",
    "widgets.bundle.upload": "Завантажити HTML-файл",
    "widgets.bundle.helper":
        "Один HTML-файл, зашифрований і збережений у цій кімнаті, запускається ізольовано від Zam.",
    "widgets.bundle.updateTo": "Оновити до {version}",
    "widgets.bundle.updating": "Оновлення…",
    "widgets.bundle.updated": "Віджет оновлено",
    "widgets.bundle.updateFailed": "Не вдалося оновити цей віджет.",
    "widgets.bundle.upToDate": "Цей віджет уже оновлено.",
    "widgets.bundle.notHtml": "Виберіть HTML-файл (.html або .htm).",
    "widgets.slash.noPermission":
        "У вас немає прав додавати віджети до цієї кімнати.",
    "widgets.slash.invalidUrl": "Введіть адресу віджета http:// або https://.",
    "widgets.cap.alwaysOnScreen":
        "Залишатися відкритим, поки ви користуєтеся іншими кімнатами",
    "widgets.cap.screenshot": "Робити знімки екрана віджета",
    "widgets.cap.navigate": "Переходити до інших кімнат у Zam",
    "widgets.cap.requiresClient": "Вимагати клієнт Matrix",
    "widgets.cap.userDirectory": "Шукати в каталозі користувачів",
    "widgets.cap.uploadFile": "Вивантажувати файли",
    "widgets.cap.downloadFile": "Завантажувати файли",
    "widgets.cap.timelineAll": "Читати повідомлення всіх кімнат",
    "widgets.cap.timelineRoom": "Читати повідомлення кімнати {roomName}",
    "widgets.cap.sendState":
        "Надсилати стан кімнати типу {eventType} з ключем {stateKey}",
    "widgets.cap.sendStateAny":
        "Надсилати будь-який стан кімнати типу {eventType}",
    "widgets.cap.receiveState":
        "Отримувати стан кімнати типу {eventType} з ключем {stateKey}",
    "widgets.cap.receiveStateAny":
        "Отримувати будь-який стан кімнати типу {eventType}",
    "widgets.cap.sendStateEmpty":
        "Надсилати стан кімнати {eventType} з порожнім ключем стану",
    "widgets.cap.receiveStateEmpty":
        "Отримувати стан кімнати {eventType} з порожнім ключем стану",
    "widgets.cap.sendEvent": "Надсилати події типу {eventType}",
    "widgets.cap.sendMessage": "Надсилати повідомлення типу {msgtype}",
    "widgets.cap.receiveEvent": "Отримувати події типу {eventType}",
    "widgets.cap.receiveMessage": "Отримувати повідомлення типу {msgtype}",
    "widgets.cap.sendEmptyMessage": "Надсилати повідомлення з порожнім msgtype",
    "widgets.cap.receiveEmptyMessage":
        "Отримувати повідомлення з порожнім msgtype",
    "widgets.cap.sendToDevice":
        "Надсилати повідомлення пристроям типу {eventType}",
    "widgets.cap.receiveToDevice":
        "Отримувати повідомлення пристроїв типу {eventType}",
    "widgets.cap.unknown": "Невідомий дозвіл: {capability}",
    "widgets.cap.sendDelayed":
        "Надсилати події, що доставляються пізніше або коли ви виходите",
    "widgets.cap.updateDelayed":
        "Скасовувати, відкладати або надсилати свої заплановані події",
    "widgets.cap.sendSticky":
        "Надсилати події, що залишаються актуальними деякий час",
    "widgets.cap.receiveSticky":
        "Отримувати події, що залишаються актуальними деякий час",
    "widgets.cap.rtcTransports":
        "Дізнаватися сервер дзвінків вашого домашнього сервера",
    "widgets.cap.rtcLivekitGetToken":
        "Отримувати токени доступу до сервера дзвінків від вашого імені",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Дозволяти вашому домашньому серверу завершувати участь у дзвінку при розриві з'єднання",
    "widgets.cap.sticker": "Надсилати стікери в цій кімнаті",
    "widgets.cap.receiveAccountData":
        "Читати дані облікового запису кімнати типу {eventType}",
    "widgets.unsupportedCapabilities":
        "{widget} потрібні функції, які Zam ще не підтримує, тому він може не працювати: {features}",
    "scheduledMessages.cannotEncrypt":
        "Не вдалося зашифрувати це повідомлення для планування.",
    "scheduledMessages.tooFarAheadDays":
        "Це далі, ніж дозволяє цей сервер. Ліміт: {days} дн.",
    "scheduledMessages.tooFarAhead": "Це далі, ніж дозволяє цей сервер.",
    "composerActionsMenu.scheduleMessage": "Запланувати повідомлення",
    "schedulePicker.title": "Запланувати повідомлення",
    "schedulePicker.inOneHour": "Через годину",
    "schedulePicker.thisEvening": "Сьогодні ввечері",
    "schedulePicker.tomorrowMorning": "Завтра вранці",
    "schedulePicker.mondayMorning": "У понеділок вранці",
    "schedulePicker.customTime": "Виберіть дату й час",
    "schedulePicker.setTime": "Встановити час",
    "messageInput.scheduledFor": "Заплановано на {when}",
    "messageInput.cancelSchedule": "Скасувати планування",
    "messageInput.scheduleSend": "Запланувати повідомлення",
    "messageInput.cannotScheduleAttachments":
        "Заплановані повідомлення не можуть містити вкладення. Надішліть їх зараз або приберіть, щоб запланувати лише текст.",
    "messageInput.roomNotLoadedYet":
        "Ця кімната ще не завантажилась. Поки що можна надсилати лише звичайний текст.",
    "messageInput.messageScheduled": "Повідомлення заплановано на {when}",
    "messageInput.failedToSchedule": "Не вдалося запланувати повідомлення",
    "scheduledMessages.count":
        "{count, plural, one {# заплановане повідомлення} few {# заплановані повідомлення} many {# запланованих повідомлень} other {# заплановане повідомлення}}",
    "scheduledMessages.encryptedPreview": "Зашифроване повідомлення",
    "scheduledMessages.sendNow": "Надіслати зараз",
    "scheduledMessages.cancel": "Скасувати",
    "scheduledMessages.confirmCancel": "Підтвердити скасування",
    "scheduledMessages.actionFailed":
        "Не вдалося змінити заплановане повідомлення",
    // Repo widgets
    "pluginsSettings.tabPlugins": "Плагіни",
    "pluginsSettings.tabThemes": "Теми",
    "pluginsSettings.tabWidgets": "Віджети",
    "pluginsSettings.noThemesInThisRepoYet":
        "У цьому репозиторії поки немає тем.",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "У цьому репозиторії поки немає віджетів.",
    "pluginsSettings.noRoomsToAddWidget":
        "Ви не можете додавати віджети до жодної кімнати, до якої приєдналися.",
    "pluginsSettings.addWidgetToRoom": "Кімната для {name}",
    "pluginsSettings.chooseRoom": "Виберіть кімнату",
    "pluginsSettings.addToRoom": "Додати до кімнати",
    "pluginsSettings.widgetAdded": "{name} додано до кімнати.",
    "pluginsSettings.widgetAddFailed": "Не вдалося додати віджет.",
    "widgets.repos.title": "З репозиторіїв",
    "widgets.repos.loading": "Завантаження віджетів...",
    "widgets.repos.empty": "У ваших репозиторіях плагінів немає віджетів.",
    "widgets.repos.addFailed": "Не вдалося додати віджет.",
    "widgetRepo.indexFetchFailed":
        "Не вдалося прочитати індекс репозиторію (HTTP {status}).",
    "widgetRepo.notFound": "Цього віджета більше немає в репозиторії.",
    "widgetRepo.fetchFailed": "Не вдалося завантажити віджет (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "Завантажений файл не відповідає індексу репозиторію.",
    "widgetRepo.checksumMismatch":
        "Завантажений файл не відповідає опублікованій контрольній сумі.",
    "widgetLaunch.open": "Відкрити віджет",
    "widgetLaunch.notInRoom":
        "У цій кімнаті немає віджета, який відкриває це повідомлення.",
    "widgetLaunch.notInRepos":
        "У цій кімнаті немає віджета, який відкриває це повідомлення, і його немає у ваших репозиторіях плагінів.",
    "widgetLaunch.addTitle": "Додати {name}?",
    "widgetLaunch.addBody":
        "Це повідомлення відкриває віджет {name}, якого немає в цій кімнаті. Додати його з {repo}? Його побачать усі в кімнаті.",
    "widgetLaunch.add": "Додати й відкрити",
    "widgetLaunch.adding": "Додавання...",
    "widgetLaunch.addFailed": "Не вдалося додати віджет.",
    "stickerAttachment.dropHintDesktop":
        "Відпустіть на повідомленні, щоб наклеїти · Колесо: поворот · Shift+Колесо: розмір · Esc: скасувати",
    "stickerAttachment.dropHintTouch":
        "Відпустіть на повідомленні, щоб наклеїти",
    "stickerAttachment.pickerDragTip":
        "Натисніть для надсилання або перетягніть на повідомлення",
    "stickerAttachment.pickerDragTipTouch":
        "Торкніться для надсилання або утримуйте й перетягніть на повідомлення",
    "stickerAttachment.stuckBy": "Наклеїла/наклеїв {name}",
    "stickerAttachment.remove": "Видалити стікер",
    "stickerAttachment.hideOnMessage": "Сховати стікери",
    "stickerAttachment.hideSender": "Сховати всі стікери від {name}",
    "stickerAttachment.senderHidden": "Стікери від {name} приховано",
    "stickerAttachment.undo": "Скасувати",
    "stickerAttachment.showCount":
        "{count, plural, one {Показати # стікер} few {Показати # стікери} many {Показати # стікерів} other {Показати # стікера}}",
    "stickerAttachment.couldNotStick": "Не вдалося прикріпити стікер",
    "stickerAttachment.couldNotRemove": "Не вдалося видалити стікер",
    "stickerAttachment.stickerAlt": "Стікер: {name}",
    "stickerAttachment.attachedStickers": "Наклеєні стікери",
    "stickerAttachment.move": "Перемістити",
    "stickerAttachment.moveHintDesktop":
        "Натисніть на повідомлення для розміщення · Коліщатко для обертання · Shift+коліщатко для розміру · Esc для скасування",
    "stickerAttachment.moveHintTouch":
        "Торкніться або перетягніть на повідомлення для розміщення",
    "stickerAttachment.couldNotMove": "Не вдалося перемістити стікер",
    "common.sounds": "Звуки",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "Звуків поки немає. Додайте їх у налаштуваннях, щоб надсилати тут.",
    "soundPicker.preview": "Прослухати: {name}",
    "soundPicker.send": "Надіслати: {name}",
    "soundPicker.sendFailed": "Не вдалося надіслати цей звук.",
    "soundMessage.label": "Звук",
    "soundMessage.play": "Відтворити: {name}",
    "soundMessage.stop": "Зупинити: {name}",
    "soundMessage.addToMine": "Додати {name} до моїх звуків",
    "soundMessage.alreadyMine": "Уже у ваших звуках",
    "soundMessage.added": "{name} додано до ваших звуків.",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Завантажувати історію кімнат у фоні",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "Пошук завершиться швидше. На Android лише під час заряджання.",
    "messageSearchPanel.searchingOtherDevice": "Пошук на іншому пристрої...",
    "messageSearchPanel.searchedOtherDevice": "Знайдено на іншому пристрої",
    "messageSearchPanel.includesOtherDevice":
        "Містить результати з іншого пристрою",
    "messageSearchPanel.noOtherDevice":
        "Локальне індексування вимкнено, і жоден інший підтверджений пристрій не відповів, тому пошук зашифрованих повідомлень неможливий.",
    "quickActions.createSubspace": "Створити підпростір",
    "quickActions.createSubspaceInNamedSpace": "Створити підпростір у {name}",
    "quickActions.createRoomInNamedSpace": "Створити кімнату у {name}",
    "quickActions.subspaceHint":
        "Групує кімнати у згортану категорію всередині цього простору.",
    "quickActions.subspaceName": "Назва підпростору",
    "quickActions.mySubspace": "Мій підпростір",
    "spaceSidebar.createSubspace": "Створити підпростір",
    "roomList.createRoomInSubspace": "Створити кімнату в підпросторі",
    "notificationSettings.iosPushCustomHostWarning":
        "Стандартний релей Zam пересилає сповіщення лише на bark.crafty.moe, api.day.app та ntfy.sh. Для власних хостів потрібен власний релей з увімкненим allow_arbitrary_hosts, інакше доставка тихо зазнаватиме невдачі.",
    "notificationSettings.iosPushPwaRefresh": "Оновити статус",
    "notificationSettings.iosPushPwaChecking": "Перевірка...",
    "notificationSettings.iosPushPwaStep1":
        "Відкрийте посилання налаштування в Safari, натисніть «Поділитися» та виберіть «На початковий екран».",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push підключено ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Очікування входу в Zam Push з початкового екрана.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Після входу підтвердьте Zam Push, щоб він міг розшифровувати попередній перегляд повідомлень.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Пристрій Zam Push підтверджено для зашифрованих повідомлень.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Підтвердьте цей пристрій Zam Push для розшифрування попереднього перегляду повідомлень.",
    "notificationSettings.iosPushPwaVerifyButton": "Підтвердити пристрій",
    // Image editor and pack image creator
    "imageEditor.title": "Редагувати фото",
    "imageEditor.cropArea": "Область обрізання",
    "imageEditor.rotateLeft": "Повернути ліворуч",
    "imageEditor.rotateRight": "Повернути праворуч",
    "imageEditor.flip": "Відобразити",
    "imageEditor.free": "Вільно",
    "imageEditor.original": "Оригінал",
    "imageEditor.square": "Квадрат",
    "imageEditor.reset": "Скинути",
    "imageEditor.openFailed": "Не вдалося відкрити це зображення.",
    "imageEditor.saveFailed": "Не вдалося зберегти відредаговане зображення.",
    "imageEditor.edit": "Обрізати і повернути",
    "packImageCreator.createEmoji": "Створити емодзі",
    "packImageCreator.createSticker": "Створити стікер",
    "packImageCreator.changeImage": "Змінити зображення",
    "packImageCreator.addTo": "Додати до",
    "packImageCreator.myEmojis": "Мої емодзі",
    "packImageCreator.myStickers": "Мої стікери",
    "packImageCreator.name": "Назва",
    "packImageCreator.animatedHint":
        "Анімовані зображення додаються без обрізання.",
    "packImageCreator.created": ":{name}: додано.",
    "packImageCreator.create": "Створити",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: uk };

export default catalogue;
