// Japanese (ja). Same keys and placeholders as ../en.ts; a string missing
// here falls back to English (`npm run i18n:missing` lists them).

import { ja } from "date-fns/locale/ja";
import type { MessageKey } from "../en";
import type { LocaleCatalogue } from "../index";

const messages: Partial<Record<MessageKey, string>> = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "メディアプレビューを表示",
    "messagesMediaSettings.mediaPreviewsDescription":
        "メッセージ内の画像、動画、リンクプレビューを表示します。",
    "messagesMediaSettings.mediaPreviewsAlways": "常に",
    "messagesMediaSettings.mediaPreviewsPrivate": "プライベートなルームのみ",
    "messagesMediaSettings.mediaPreviewsNever": "表示しない",
    "messagesMediaSettings.inviteAvatars": "招待でアバターを表示",
    "messagesMediaSettings.inviteAvatarsDescription":
        "招待されたルームのアバターを表示します。",
    "settingsSearch.mediaPreviews": "メディアプレビューを表示",
    "settingsSearch.inviteAvatars": "招待でアバターを表示",
    "roomSettings.mediaPreviews": "メディアプレビュー",
    "roomSettings.mediaPreviewsDefault": "デフォルトを使用（{label}）",
    "mediaPreview.saveFailed": "メディアプレビューの設定を保存できませんでした",
    "mediaPreview.hidden": "メディアを非表示",
    "mediaPreview.show": "メディアを表示",
    "mediaPreview.hiddenInvite": "招待のアバターを非表示",

    "common.turnOffCamera": "カメラをオフにする",
    "common.turnOnCamera": "カメラをオンにする",
    "common.stopSharing": "共有を停止",
    "common.changeShareSource": "共有する内容を変更",
    "common.screenShareOptions": "画面共有のオプション",
    "common.shareYourScreen": "画面を共有",
    "fileShare.shareAFile": "ファイルを共有",
    "fileShare.controls": "ファイル共有の操作",
    "fileShare.play": "再生",
    "fileShare.pause": "一時停止",
    "fileShare.seek": "再生位置",
    "fileShare.localVolume": "自分の音量（通話には送信されません）",
    "fileShare.cannotPlay":
        "このファイルを再生できなかったため、共有されませんでした。",
    "common.joining": "参加中…",
    "common.join": "参加",
    "common.back": "戻る",
    "common.deleteNamed": "「{name}」を削除しますか？",
    "common.closeDialog": "ダイアログを閉じる",
    "common.settings": "設定",
    "common.searchResults": "検索結果",
    "common.default": "デフォルト",
    "common.mute": "ミュート",
    "common.saving": "保存中…",
    "common.unblock": "ブロック解除",
    "common.block": "ブロック",
    "common.ignore": "無視",
    "common.stopIgnoring": "無視を解除",
    "common.closeMenu": "メニューを閉じる",
    "common.openRoomList": "ルーム一覧を開く",
    "common.uploading": "アップロード中…",
    "common.uploadImage": "画像をアップロード",
    "common.emoji": "絵文字",
    "common.decline": "拒否",
    "common.invitePeople": "メンバーを招待",
    "common.close": "閉じる",
    "common.cancel": "キャンセル",
    "common.loading": "読み込み中…",
    "common.loadMore": "さらに読み込む",
    "common.notifications": "通知",
    "common.save": "保存",
    "common.rename": "名前を変更",
    "common.nameTaken": "この名前はこのパックで既に使われています。",
    "common.renameFailed": "名前を変更できませんでした。",
    "common.topic": "トピック",
    "common.videoRoom": "ビデオルーム",
    "common.reasonOptional": "理由（任意）",
    "common.actions": "操作",
    "common.copy": "コピー",
    "common.remove": "削除",
    "common.add": "追加",
    "common.starting": "開始中…",
    "common.verify": "検証",
    "common.removeFromFavourites": "お気に入りから削除",
    "common.addToFavourites": "お気に入りに追加",
    "common.stickers": "ステッカー",
    "common.retry": "再試行",
    "common.delete": "削除",
    "common.checking": "確認中…",
    "common.gifs": "GIF",
    "common.dragOrUseArrowKeysTo": "ドラッグするか矢印キーでサイズを変更",
    "common.resizePicker": "ピッカーのサイズを変更",
    "common.noResults": "結果なし",
    "common.memberCount": "{count, plural, other {#人のメンバー}}",
    "common.replyCount": "{count, plural, other {#件の返信}}",
    "aboutSettings.automaticUpdates": "自動更新",
    "aboutSettings.updateOnMetered": "従量制接続でも更新",
    "aboutSettings.updateOnMeteredHint":
        "モバイルデータ通信でも自動でダウンロード",
    "aboutSettings.version": "バージョン",
    "aboutSettings.currentVersionV": "現在のバージョン v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "アップデートを確認",
    "aboutSettings.autoUpdateHint":
        "アップデートを自動でダウンロードしてインストールします。",
    "aboutSettings.autoUpdateOneTapHint":
        "アップデートを自動でダウンロードします。インストールにはタップが1回必要です。",
    "aboutSettings.updateAvailable": "アップデートがあります",
    "aboutSettings.reloading": "再読み込み中…",
    "aboutSettings.update": "アップデート",
    "aboutSettings.reloadToUpdate": "再読み込みして更新",
    "aboutSettings.youReOnTheLatestVersion": "最新バージョンを使用しています。",
    "aboutSettings.credits": "クレジット",
    "aboutSettings.creditsMidiInstruments": "MIDI音源",
    "aboutSettings.creditsSoundFont":
        "{author} 作。{original} の Phoenix を基にしています。CC BY でライセンスされ、General MIDI に再マッピングして Zam 用に圧縮しています。",
    "aboutSettings.creditsSoundFontGaps":
        "MT-32 にない音色: {microgmAuthor} 作の {microgm}（WTFPL）と、{generalUserAuthor} 作の {generalUser}。",
    "aboutSettings.installApp": "アプリをインストール",
    "aboutSettings.installAppDesc": "Zam をホーム画面や Dock に追加",
    "aboutSettings.installIosHint":
        "共有をタップし、「ホーム画面に追加」を選択してください。",
    "aboutSettings.install": "インストール",
    "aboutSettings.troubleshooting": "トラブルシューティング",
    "aboutSettings.clearCacheAndResync": "キャッシュを消去して再同期",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "見つからない、または固まったルームを修復します。サインインしたままです。",
    "aboutSettings.resyncing": "再同期中…",
    "aboutSettings.clearCache": "キャッシュを消去",
    "aboutSettings.updateCheckFailed": "アップデートの確認に失敗しました",
    "aboutSettings.downloadFailed": "ダウンロードに失敗しました",
    "aboutSettings.installFailed": "インストールに失敗しました",
    "aboutSettings.failedToCheckForUpdates":
        "アップデートの確認に失敗しました。",
    "aboutSettings.sourceCodeOnGitHub": "GitHub のソースコード",
    "aboutSettings.pushGatewaySource":
        "プッシュゲートウェイのソースコード (Zygnal)",
    "links.website": "ウェブサイト",
    "links.github": "GitHub",
    "links.downloadApps": "アプリをダウンロード",
    "accountSettings.profile": "プロフィール",
    "accountSettings.yourAvatar": "あなたのアバター",
    "accountSettings.changeAvatar": "アバターを変更",
    "accountSettings.yourDisplayName": "表示名",
    "accountSettings.saved": "保存しました",
    "accountSettings.account": "アカウント",
    "accountSettings.userId": "ユーザーID",
    "accountSettings.homeserver": "ホームサーバー",
    "accountSettings.connection": "接続",
    "accountSettings.presence": "プレゼンス",
    "accountSettings.password": "パスワード",
    "accountSettings.currentPassword": "現在のパスワード",
    "accountSettings.newPassword": "新しいパスワード",
    "accountSettings.confirmNewPassword": "新しいパスワード（確認）",
    "accountSettings.signOutAllOtherSessions":
        "他のすべてのセッションからサインアウト",
    "accountSettings.changing": "変更中…",
    "accountSettings.changePassword": "パスワードを変更",
    "accountSettings.passwordChanged": "パスワードを変更しました。",
    "accountSettings.thisServerDoesNotAllowChanging":
        "このサーバーでは、このアプリからパスワードを変更できません。",
    "accountSettings.managedByProvider":
        "パスワード、セッション、アカウントはサインインプロバイダのアカウントページで管理されています。",
    "accountSettings.manageAccount": "アカウントを管理",
    "accountSettings.emailPhoneNumbers": "メールアドレスと電話番号",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "このアカウントにはメールアドレスも電話番号も登録されていません。",
    "accountSettings.email": "メールアドレス",
    "accountSettings.phone": "電話番号",
    "accountSettings.thisServerDoesNotAllowManaging":
        "このサーバーでは、このアプリから管理できません。",
    "accountSettings.threePidsManagedByProvider":
        "これらはサインインプロバイダのアカウントページで管理されています。",
    "accountSettings.logOut": "ログアウト",
    "accountSettings.lastDeviceTitle": "これは唯一のサインイン済みデバイスです",
    "accountSettings.lastDeviceBackedUp":
        "暗号化された履歴はバックアップされていますが、再度サインインした後に読むには回復キーが必要です。",
    "accountSettings.lastDeviceNoBackup":
        "ログアウトすると、このデバイスに保存されている暗号化キーが完全に失われます。キーのバックアップや他の確認済みデバイスがない場合、暗号化されたメッセージ履歴は復元できません。",
    "accountSettings.logOutAnyway": "それでもログアウト",
    "homeLanding.title": "ホーム",
    "homeLanding.swipeHint":
        "右にスワイプするか、メニューをタップしてルームを表示します。",
    "homeLanding.links": "リンク",
    "homeLanding.homeserver.heading": "あなたのホームサーバー",
    "homeLanding.homeserver.url": "アドレス",
    "homeLanding.homeserver.software": "サーバーソフトウェア",
    "homeLanding.homeserver.liveKitCalling": "LiveKit通話",
    "homeLanding.homeserver.delayedEvents": "確実な通話退出（遅延イベント）",
    "homeLanding.homeserver.slidingSync": "スライディング同期",
    "homeLanding.homeserver.authenticatedMedia": "認証付きメディア",
    "homeLanding.homeserver.signIn": "サインイン",
    "homeLanding.homeserver.signInOAuth": "OAuth（次世代認証）",
    "homeLanding.homeserver.signInPassword": "パスワード",
    "homeLanding.homeserver.moreDetails": "詳細",
    "spaceLandingPanel.subspaces": "サブスペース",
    "spaceLandingPanel.yourRooms": "参加中のルーム",
    "accountSettings.dangerZone": "危険な操作",
    "accountSettings.deactivateAccount": "アカウントを無効化…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "無効化は永続的で、元に戻せません。",
    "accountSettings.eraseMessagesWherePossible":
        "可能な範囲でメッセージを消去",
    "accountSettings.deactivating": "無効化中…",
    "accountSettings.deactivateAccount2": "アカウントを無効化",
    "accountSettings.avatarUploadFailed":
        "アバターのアップロードに失敗しました",
    "accountSettings.failedToRemoveAvatar": "アバターの削除に失敗しました",
    "accountSettings.failedToSaveName": "名前の保存に失敗しました",
    "accountSettings.couldNotSetPresence": "プレゼンスを設定できませんでした",
    "accountSettings.failedToChangePassword": "パスワードの変更に失敗しました",
    "accountSettings.failedToDeactivateAccount":
        "アカウントの無効化に失敗しました",
    "accountSwitcher.signOut": "{userId} からサインアウト",
    "accountSwitcher.confirm": "確認",
    "accountSwitcher.signOut2": "サインアウト",
    "accountSwitcher.addAccount": "アカウントを追加",
    "accountSwitcher.accountMenu": "アカウントメニュー",
    "accountSwitcher.closeAccountMenu": "アカウントメニューを閉じる",
    "accountSwitcher.back": "戻る",
    "accountSwitcher.setYourStatus": "ステータスを設定",
    "accountSwitcher.setAStatus": "ステータスを設定",
    "accountSwitcher.editProfile": "プロフィールを編集",
    "accountSwitcher.switchAccounts": "アカウントを切り替え",
    "accountSwitcher.couldNotSetPresence": "プレゼンスを設定できませんでした",
    "activeCallBanner.openCall": "通話を開く",
    "activeCallBanner.open": "開く",
    "activeCallBanner.ringing": "呼び出し中…",
    "activeCallBanner.voiceCallInCall": "音声通話 · 通話時間 {length}",
    "activeCallBanner.leave": "退出",
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "自分のメッセージを右寄せ（吹き出し表示）",
    "appearanceSettings.bubbleAllMessages":
        "すべてのメッセージを吹き出しで表示",
    "appearanceSettings.bubbleAllMessagesDesc":
        "自分だけでなく全員のメッセージ",
    "appearanceSettings.floatingComposer": "入力欄を浮かせて表示",
    "appearanceSettings.floatingComposerDesc":
        "メッセージが入力欄の後ろや周りにも表示されます",
    "appearanceSettings.highlightMentions": "メンションをハイライト",
    "appearanceSettings.highlightMentionsDesc":
        "メンション、返信、ハイライトルールを黄色で表示",
    "appearanceSettings.showNameColours": "名前の色を表示",
    "appearanceSettings.drawPeopleSNamesInThe": "各自が選んだ色で名前を表示",
    "appearanceSettings.spaceClickOverview": "スペースの概要を表示",
    "appearanceSettings.spaceClickOverviewDesc":
        "最後のルームを開く代わりに表示",
    "appearanceSettings.hideMutedUnread":
        "ミュートしたルームの未読マークを隠す",
    "appearanceSettings.hideMutedUnreadDesc":
        "メンションと未読にしたルームは表示されます",
    "appearanceSettings.splitHomeDms": "ホームからダイレクトメッセージを分ける",
    "appearanceSettings.splitHomeDmsDesc": "スペースバーに専用ボタンを表示",
    "appearanceSettings.hideEmptyHome": "空のときはホームを隠す",
    "appearanceSettings.hideEmptyHomeDesc":
        "すべてのルームがスペースに入っている間",
    "appearanceSettings.homeAllRooms": "ホームにすべてのチャットを表示",
    "appearanceSettings.homeAllRoomsDesc":
        "スペースに属さないルーム用の # ボタンを追加します",
    "appearanceSettings.keepRoomListOpen": "ルーム一覧を開いたままにする",
    "appearanceSettings.roomListStyle": "ルーム一覧のスタイル",
    "appearanceSettings.roomListStyleHint":
        "アイコンまたはルームの画像で表示します。並び順はルーム一覧のメニューで設定します。",
    "appearanceSettings.roomListChannels": "チャンネル",
    "appearanceSettings.roomListClassic": "クラシック",
    "appearanceSettings.roomListClassicNames": "クラシック（メッセージなし）",
    "appearanceSettings.roomPictureSize": "画像のサイズ",
    "appearanceSettings.roomPictureLarge": "大",
    "appearanceSettings.roomPictureMedium": "中",
    "appearanceSettings.roomPictureSmall": "小",
    "appearanceSettings.donTAutoCloseTheRoom":
        "スペースの切り替え時。ルームを開くと閉じます。",
    "appearanceSettings.timestamps": "タイムスタンプ",
    "appearanceSettings.timeFormat": "時刻の形式",
    "appearanceSettings.dateFormat": "日付の形式",
    "appearanceSettings.customDatePattern": "カスタム日付パターン",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "プレビュー:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· date-fns のトークン（例: yyyy-MM-dd）",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "形式が正しくありません。yyyy-MM-dd のような小文字の date-fns トークンを使ってください。",
    "appearanceSettings.alwaysShowAbsoluteDates": "常に絶対日付を表示",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        "「今日」「昨日」の代わりに表示",
    "appearanceSettings.reduceMotion": "モーションを減らす",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "端末側の設定も常に適用されます",
    "appearanceSettings.custom": "カスタム",
    "appearanceSettings.12Hour": "12時間制",
    "appearanceSettings.24Hour": "24時間制",
    "appearanceSettings.language": "言語",
    "appearanceSettings.layout": "レイアウト",
    "appearanceSettings.displayLanguage": "表示言語",
    "appearanceSettings.displayLanguageHint":
        "変更するとアプリが再読み込みされます。",
    "appPage.redirecting": "リダイレクト中…",
    "appSettings.closeSettings": "設定を閉じる",
    "appSettings.searchSettings": "設定を検索…",
    "appSettings.clearSearch": "検索をクリア",
    "appSettings.searchSettings2": "設定を検索",
    "appSettings.noSettingsMatch": "一致する設定がありません",
    "appSettings.noSettingsMatch2":
        "「{searchQuery}」に一致する設定がありません。",
    "appSettings.resultCount": "{count, plural, other {#件の結果}}",
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "リダイレクト中…",
    "appShell.notificationAccountNotSignedIn":
        "この通知は {userId} 宛てですが、この端末ではサインインしていません。",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "スレッド",
    "appShell.noRoomsYet": "ルームがまだありません",
    "appShell.resizeRoomList": "ルーム一覧のサイズを変更",
    "appShell.createARoomOrStartA":
        "ルームを作成するか、ダイレクトメッセージを開始してください。",
    "appShell.nothingInHome": "ホームに何もありません",
    "appShell.allOfYourRoomsLiveIn":
        "すべてのルームはスペース内にあります。スペースを開くと表示されます。スペース外のルームとダイレクトメッセージはここに表示されます。",
    "appShell.noDmOpen": "開いている会話はありません",
    "appShell.noDmOpenDesc":
        "一覧からダイレクトメッセージを選ぶか、新しく始めてください。",
    "appShell.openRoomList": "ルーム一覧を開く",
    "appShell.someone": "だれか",
    "appShell.isCalling": "{name} から着信中",
    "appShell.incomingCall": "着信",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "このセッションではオフラインメッセージの保存が利用できないため、履歴は次回に残りません。",
    "appShell.couldnTSendYourReplyIt":
        "返信を送信できませんでした。下書きとして保存されています。",
    "appShell.yourNotificationReplyWasSavedAs":
        "通知からの返信を下書きとして保存しました",
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "ブロックしたユーザーのメッセージはホームサーバーから送信されなくなるため、新しいメッセージは表示できません。非表示にしつつ後から読めるようにするには、代わりに無視してください。リストはアカウントに保存され、すべてのセッションに適用されます。",
    "blockedUsersSettings.youHavenTBlockedAnyone":
        "ブロックしているユーザーはいません。",
    "blockedUsersSettings.failed": "失敗しました",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "無視したユーザー",
    "ignoredUsers.description":
        "無視したユーザーのメッセージは折りたたまれ、個別に表示できます。通知は届かず、ダイレクトメッセージと招待も非表示になります。リストはすべてのセッションに適用されますが、他のアプリでは非表示にならない場合があります。",
    "ignoredUsers.enabled": "無視したユーザーを非表示にする",
    "ignoredUsers.none": "誰も無視していません。",
    "ignoredUsers.failed":
        "無視リストを変更できませんでした。もう一度お試しください。",
    "ignoredUsers.ignoreFor": "無視する期間",
    "ignoredUsers.oneDay": "1日",
    "ignoredUsers.oneWeek": "1週間",
    "ignoredUsers.untilTurnedOff": "オフにするまで",
    "ignoredUsers.until": "{time} まで無視",
    "ignoredUsers.messageFrom": "無視したユーザーからのメッセージ",
    "ignoredUsers.ignoredCount":
        "{count, plural, other {無視したメッセージ #件}}",
    "ignoredUsers.blockedCount":
        "{count, plural, other {ブロックしたメッセージ #件}}",
    "ignoredUsers.show": "表示",
    "ignoredUsers.hide": "非表示",
    "ignoredUsers.invitesHidden":
        "無視したユーザーからの招待: {count} 件を非表示にしました。",
    "ignoredUsers.invitesShown": "無視したユーザーからの招待を表示しています。",
    "ignoredUsers.ignoreHint":
        "メッセージを折りたたみます。後から表示できます。",
    "ignoredUsers.blockHint":
        "ホームサーバーがこのユーザーのメッセージを送信しなくなります。",
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "これらのユーザーのスタンプはこの端末で非表示になります。メッセージは引き続き表示されます。",
    "hiddenStickerSendersSettings.noneHidden":
        "スタンプを非表示にしているユーザーはいません。",
    "hiddenStickerSendersSettings.unhide": "再表示",
    "callParticipantMenu.profile": "プロフィール",
    "callParticipantMenu.input": "入力",
    "callParticipantMenu.output": "出力",
    "callParticipantMenu.opening": "開いています…",
    "callParticipantMenu.message": "メッセージ",
    "callParticipantMenu.mention": "メンション",
    "callParticipantMenu.userVolume": "ユーザーの音量",
    "callParticipantMenu.soundboardVolume": "サウンドボードの音量",
    "callParticipantMenu.shareVolume": "共有音量",
    "callParticipantMenu.suppressNoise": "相手の背景ノイズを抑制",
    "callParticipantMenu.noiseAlreadyFiltered":
        "相手のアプリですでに処理されているため不要です",
    "callParticipantMenu.hideVideo": "ビデオを非表示",
    "callParticipantMenu.muteShare": "画面共有をミュート",
    "callParticipantMenu.kicking": "キック中…",
    "callParticipantMenu.confirmKick": "{name} をキックしますか？",
    "callParticipantMenu.kickFromRoom": "{name} をルームからキック",
    "callParticipantMenu.banning": "BAN中…",
    "callParticipantMenu.confirmBan": "{name} をBANしますか？",
    "callParticipantMenu.ban": "{name} をBAN",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "ダイレクトメッセージを開けませんでした",
    "callParticipantMenu.couldNotKick": "{name} をキックできませんでした",
    "callParticipantMenu.couldNotBan": "{name} をBANできませんでした",
    "callParticipantMenu.disconnectFromVoice": "通話から切断",
    "callParticipantMenu.disconnecting": "切断中…",
    "callParticipantMenu.confirmDisconnect": "{name} を通話から切断しますか？",
    "callParticipantMenu.couldNotDisconnect": "{name} を切断できませんでした",
    "callKick.notPermitted": "このメンバーを通話から切断する権限がありません",
    "callKick.removedFromVoice": "{name} により通話から退出させられました",
    "callKick.removedByServer": "通話から退出させられました",
    "callEncryption.encrypted":
        "エンドツーエンド暗号化: この通話の参加者だけが映像と音声を見聞きできます。",
    "callEncryption.encryptedShort": "暗号化済み",
    "callEncryption.partial":
        "エンドツーエンド暗号化（{names} を除く）: そのアプリは音声と映像を暗号化せずに送信します。あなたは相手を見聞きできますが、相手のアプリが暗号化通話に対応するまで、相手はあなたを見聞きできません。",
    "callEncryption.partialShort": "一部暗号化",
    "callEncryption.notEncrypted":
        "エンドツーエンド暗号化されていません: 通話サーバーがこの通話を見聞きできます。暗号化されたルームでの通話は暗号化されます。",
    "callPopout.blocked":
        "ポップアウトウィンドウを開けませんでした。このサイトでポップアップを許可して、もう一度お試しください。",
    "callPopout.bringBack": "戻す",
    "callPopout.focusWindow": "ウィンドウを表示",
    "callPopout.inOtherWindow":
        "この通話はポップアウトウィンドウで開いています。",
    "callPopout.popOut": "通話をポップアウト",
    "callPopout.returnToMain": "メインウィンドウに戻す",
    "callPopout.windowTitle": "{room}（通話）",
    "callView.ringing": "呼び出し中…",
    "callView.openChat": "チャットを開く",
    "callView.noOneIsInThisCall": "この通話には誰もいません",
    "callView.backToGrid": "グリッドに戻る",
    "callView.widgets": "ウィジェット",
    "callView.noWidgets": "このルームにウィジェットはありません。",
    "callView.openWidgetInCall": "{widget}を通話で開く",
    "callView.closeWidgetInCall": "{widget}を通話から閉じる",
    "callView.focusWidget": "{widget}を表示",
    "callView.closeWidget": "ウィジェットを閉じる",
    "callView.widgetInMainWindow": "メインウィンドウで開く",
    "callView.widgetInCall": "通話で開いています",
    "callView.openInCall": "通話で開く",
    "callView.showWidgetHere": "代わりにここに表示",
    "callView.screenShareQuality": "画面共有の品質",
    "callView.optionsFor": "{name} のオプション",
    "callView.muted": "ミュート中",
    "callView.deafened": "スピーカーミュート中",
    "callView.mutedForYou": "あなたに対してミュート中",
    "callView.deviceCountPill": "{count}台のデバイス",
    "callView.thisDevice": "この端末",
    "callView.enableAudio": "音声を有効にする",
    "callView.onHold": "別の通話が有効なため保留中",
    "callView.resume": "再開",
    "callView.speakerOn": "スピーカーを使用",
    "callView.speakerOff": "スピーカーの使用を停止",
    "callView.unmute": "ミュート解除",
    "callView.undeafen": "スピーカーミュート解除",
    "callView.deafen": "スピーカーミュート",
    "callView.disconnect": "切断",
    "callView.joinCall": "通話に参加",
    "callView.muteShareAudio": "共有の音声をミュート",
    "callView.unmuteShareAudio": "共有の音声のミュートを解除",
    "callView.you": "あなた",
    "callView.sScreen": "{name} の画面",
    "callView.yourScreen": "あなたの画面",
    "callView.exitSpotlightFor": "{label} のスポットライトを解除",
    "callView.spotlight": "{label} をスポットライト",
    "createPollDialog.createPoll": "投票を作成",
    "createPollDialog.create": "作成",
    "createPollDialog.hideResultsUntilClosed": "投票が終了するまで結果を隠す",
    "createPollDialog.question": "質問",
    "createPollDialog.askSomething": "質問を入力…",
    "createPollDialog.options": "選択肢",
    "createPollDialog.option": "選択肢 {value}",
    "createPollDialog.removeOption": "選択肢を削除",
    "createPollDialog.addOption": "+ 選択肢を追加",
    "createPollDialog.allowSelectingMultipleOptions": "複数選択を許可",
    "createPollDialog.creating": "作成中…",
    "createPollDialog.failedToCreatePoll": "投票の作成に失敗しました",
    "cryptoUnavailableBanner.offOutOfStorage":
        "ストレージが不足したため、このデバイスでは暗号化がオフになっています。暗号化されたメッセージを読み書きできません。空き容量を確保してから再試行してください。",
    "cryptoUnavailableBanner.offLocked":
        "通知がキーを使用していたため、このデバイスでは暗号化がオフになっています。暗号化されたメッセージを読み書きできません。",
    "cryptoUnavailableBanner.offOther":
        "このデバイスでは暗号化がオフになっています。暗号化されたメッセージを読み書きできず、暗号化キーも公開されていません。",
    "cryptoUnavailableBanner.tryAgain": "再試行",
    "cryptoUnavailableBanner.freeUpSpaceFirst":
        "先に空き容量を確保してください",
    "cryptoUnavailableBanner.syncPaused":
        "暗号化を開始できなかったため、他のユーザーから届く暗号化キーを保持する目的で、このセッションの同期を停止しました。再読み込みして再試行してください。",
    "cryptoUnavailableBanner.syncPaused.app":
        "暗号化を開始できなかったため、他のユーザーから届く暗号化キーを保持する目的で、このセッションの同期を停止しました。Zamを再起動して再試行してください。",
    "cryptoUnavailableBanner.dismissEncryptionWarning": "暗号化の警告を閉じる",
    "soundboard.title": "サウンドボード",
    "soundboard.yourVolume": "自分のサウンドの音量",
    "soundboard.empty":
        "サウンドはまだありません。設定の「絵文字」か、ルームの設定で追加できます。",
    "soundboard.sendFailed": "サウンドを通話に送信できませんでした。",
    "soundboard.add": "サウンドを追加",
    "soundboard.emoji": "絵文字",
    "soundboard.noEmoji": "絵文字なし",
    "soundboard.clearEmoji": "絵文字をクリア",
    "soundboard.editEmoji": "絵文字を編集",
    "soundboard.emojiFailed": "その絵文字を保存できませんでした。",
    "soundboard.limits": "{seconds} 秒以内、{kb} KB 以下の音声ファイル。",
    "soundboard.pack": "パック",
    "soundboard.newPack": "新しいパック",
    "soundboard.packName": "パック名",
    "soundboard.enterAPackName": "パック名を入力してください。",
    "soundboard.name": "サウンド名",
    "soundboard.uploadFailed": "サウンドをアップロードできませんでした。",
    "soundboard.removeFailed": "削除できませんでした。",
    "soundboard.previewFailed": "サウンドを再生できませんでした。",
    "soundboard.preview": "試聴",
    "soundboard.remove": "サウンドを削除",
    "soundboard.notFound": "このサウンドはパックにもうありません。",
    "soundboard.noSounds": "このパックにサウンドはありません",
    "soundboard.deletePack": "パックを削除",
    "soundboard.deletePackDetail": "パックとそのサウンドがすべて削除されます。",
    "soundboard.normalizeTitle": "「{name}」の音量を揃えますか？",
    "soundboard.normalizeDetail":
        "目標の音量から1 dB以上離れたサウンドを再エンコードします。音質がわずかに下がることがあります。",
    "soundboard.inheritedFrom": "{sourceName} から",
    "soundboard.addToMine": "自分のパックに追加",
    "soundboard.useEverywhere": "すべての通話で使う",
    "soundboard.usedEverywhere": "すべての通話で使用中",
    "soundboard.useEverywhereHint":
        "このルームだけでなく、すべてのルームの通話でこのパックを使えるようにします。",
    "soundboard.globalFailed": "このパックを使う場所を変更できませんでした。",
    "soundboard.addedToYours":
        "{count, plural, other {#件のサウンドを自分のパックに追加しました。}}",
    "soundboard.heardInCall": "この通話で再生されたサウンド",
    "soundboard.addToMySoundboard": "自分のサウンドボードに追加",
    "soundboard.addToMineNamed": "{name} を自分のサウンドボードに追加",
    "soundboard.copyFailed": "サウンドを追加できませんでした。",
    "soundboard.joinSoundFailed": "参加サウンドを保存できませんでした。",
    "soundboard.alreadyYours": "すでに自分のパックにあります。",
    "soundboard.badName":
        "1～100 文字の英数字 (A-Z, 0-9)、ハイフン、アンダースコアを使ってください。スペースはアンダースコアになります。",
    "soundboard.noPermission": "このルームのサウンドは編集できません。",
    "soundboard.notAudio": "音声ファイルではありません。",
    "soundboard.tooBig": "ファイルが大きすぎます。",
    "soundboard.tooLong": "サウンドの長さは最大 {seconds} 秒です。",
    "soundboard.unreadable": "音声ファイルを読み込めませんでした。",
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "画像を選択",
    "packUpload.chooseSound": "サウンドを選択",
    "packUpload.stop": "停止",
    "packUpload.notAnImage":
        "このファイルは画像ではありません。画像か、20秒・8 MB以内の動画を使用してください。",
    "packUpload.imageHint":
        "きれいに表示するには、絵文字は128×128ピクセル以上、ステッカーは512×512ピクセル以上の画像を使用してください。絵文字とステッカーは暗号化されたルームでも暗号化されないため、ホームサーバーから見えます。",
    "packUpload.failed": "ファイルを追加できませんでした。",
    "packUpload.volume": "音量",
    "packUpload.normalize": "正規化",
    "packUpload.clipping":
        "この音量では音が割れます。歪みを避けるには下げてください。",
    "soundboard.normalize": "音量を揃える",
    "soundboard.normalizeProgress": "{done} / {total} 件を処理中",
    "soundboard.normalizeStop": "停止",
    "soundboard.normalizeDone":
        "揃えた: {changed}件、スキップ: {skipped}件、失敗: {failed}件",
    "soundboard.normalizeStopped":
        "中止しました。揃えた: {changed}件、スキップ: {skipped}件、失敗: {failed}件",
    "soundboard.normalizeFailed":
        "音量を揃えたサウンドを保存できませんでした。",
    "customPackSettings.add": "{singular} を追加",
    "customPackSettings.shortcode": "ショートコード",
    "customPackSettings.sticker": "ステッカー",
    "customPackSettings.remove": "{toLowerCase} を削除",
    "customPackSettings.removeDetail":
        "送信済みのメッセージには引き続き表示されます。",
    "customPackSettings.image": "画像",
    "customPackSettings.chooseAtLeastOneUsage":
        "用途を1つ以上選択してください。",
    "customPackSettings.failedToRemove": "{singular} の削除に失敗しました",
    "customPackSettings.failedToUpdateUsage": "用途の更新に失敗しました",
    "customPackSettings.noCustomImages": "カスタム画像はありません",
    "customPackSettings.noCustomEmojis": "カスタム絵文字はありません",
    "customPackSettings.noCustomStickers": "カスタムステッカーはありません",
    "customPackSettings.stagedPreview": "選択した画像のプレビュー",
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "（空）",
    "debugEventItem.redacted": "削除済み",
    "debugEventItem.id": "id: {eventId}",
    "debugPanel.debugPanel": "デバッグパネル",
    "debugPanel.sync": "同期:",
    "debugPanel.refresh": "↻ 更新",
    "debugPanel.copied": "コピーしました",
    "debugPanel.copy": "⧉ コピー",
    "debugPanel.unreadState": "未読状態",
    "debugPanel.unread": "未読:",
    "debugPanel.highlight": "ハイライト:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "タイムライン内の readIdx:",
    "debugPanel.noReceipt": "既読情報なし",
    "debugPanel.n1NotInWindow": "-1（ウィンドウ外！）",
    "debugPanel.events": "/ 全{totalEvents}件のイベント",
    "debugPanel.lastEventSender": "最後のイベント送信者:",
    "debugPanel.me": "（自分:",
    "debugPanel.notificationEventsAfterReadMarker":
        "既読マーカー以降の通知イベント:",
    "debugPanel.from": "[{formatTs}] {value} からの {getType} - {msgPreview}",
    "debugPanel.pushRules": "プッシュルール",
    "debugPanel.default": "（デフォルト）",
    "debugPanel.actions": "アクション: {stringify}",
    "debugPanel.conditions": "条件: {stringify}",
    "debugPanel.noPushRulesFound": "プッシュルールが見つかりません",
    "debugPanel.readReceiptsEventsWithReceipts":
        "既読情報（既読のある{length}件のイベント）",
    "debugPanel.noReceipts": "既読情報なし",
    "debugPanel.urlPreviewInspector": "URLプレビューインスペクタ",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "ストアのメッセージ（{length}件） - UIが描画する内容",
    "debugPanel.redacted": "削除済み",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "空",
    "debugPanel.pendingEvents": "保留中のイベント（{length}件）",
    "debugPanel.rawTimelineEvents": "生のタイムライン（{length}件のイベント）",
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "ハードウェアアクセラレーション",
    "gpuDebug.hardwareAccelerationHint":
        "動画が黒くなる場合はオフに。再起動が必要です。",
    "gpuDebug.gameAuto": "ゲームで GPU がクラッシュしたら GPU なしで再起動",
    "gpuDebug.gameAutoHint":
        "ゲームがGPUメモリを占有してZamの描画が繰り返しクラッシュすると、ゲームが終了するまでハードウェアアクセラレーションなしで再起動します。次回からは、そのゲームが始まるとすぐに再起動します。設定 > 一般のゲーム検出が必要です。通話中は終了まで待ちます。",
    "gpuDebug.gameAutoBlind":
        "Zamがゲームを検出できません。設定 > 一般でゲーム検出をオンにし、求められたアクセスを許可してください。",
    "gpuDebug.gameAutoActive": "ゲームが終了するまでGPUなしで動作中です。",
    "gpuDebug.nvidiaVideo": "NVIDIA ビデオデコード",
    "gpuDebug.nvidiaVideoHint": "自動では Vulkan を使用 (Wayland ではオフ)",
    "gpuDebug.nvidiaVideoActive": "現在使用中です。",
    "gpuDebug.nvidiaVideoInactive": "現在は使用していません。",
    "gpuDebug.nvidiaVideoFailed":
        "GPUプロセスがクラッシュしたため、Zam は GL 経路に戻りました。再試行するには Vulkan を選んでください。",
    "gpuDebug.nvidiaVideoAuto": "自動",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "オフ",
    "gpuDebug.restartToApply":
        "この変更を適用するには Zam を再起動してください。",
    "gpuDebug.restart": "再起動",
    "gpuDebug.videoDecoding": "ビデオデコード",
    "gpuDebug.decodeHardware": "ハードウェア",
    "gpuDebug.decodeSoftware": "ソフトウェア",
    "gpuDebug.decodeUnsupported": "非対応",
    "gpuDebug.videoEncode": "ハードウェアビデオエンコード",
    "gpuDebug.videoEncodeHint":
        "相手の映像が乱れる場合はオフに。再起動が必要です。",
    "gpuDebug.videoEncodeCrashed":
        "エンコード中にグラフィックドライバがクラッシュしたため、自動的にオフになりました。ドライバを更新すると元に戻ります。再度試すにはオンにしてください。",
    "gpuDebug.videoEncoding": "ビデオエンコード",
    "gpuDebug.videoEncodingHint":
        "通話では「音声とビデオ」で選んだコーデックを送信します（既定は H.264）。通話統計パネルで、通話が使用しているエンコーダを確認できます。",
    "gpuDebug.encodeTest": "H.264 エンコードテストを実行",
    "gpuDebug.encodeTestHint":
        "通話と同じ方法で、サイズごとに60フレームをエンコードします。ハードウェアは1フレームあたりソフトウェアより大幅に速いはずです。",
    "gpuDebug.encodeTestRejected": "エンコーダに拒否されました",
    "gpuDebug.encodeTestResult": "{chunks}チャンク、1フレームあたり{ms}ms",
    "gpuDebug.skiaGraphite": "Skia Graphite レンダラー（実験的）",
    "gpuDebug.skiaGraphiteHint":
        "ウィンドウがちらつく場合はオフに。再起動が必要です。",
    "gpuDebug.skiaGraphiteFailed":
        "起動に失敗したか GPU プロセスがクラッシュしたため、自動的にオフになりました。再試行するにはもう一度オンにしてください。",
    "gpuDebug.nvidiaEncode": "NVIDIA ビデオエンコード（実験的）",
    "gpuDebug.nvidiaEncodeHint":
        "H.264 の通話と画面共有に NVENC を使用。再起動が必要です。",
    "gpuDebug.featureStatus": "機能の状態",
    "gpuDebug.details": "詳細",
    "gpuExperiments.title": "GPU の実験",
    "gpuExperiments.intro":
        "動画の問題を調べるための設定です。変更は再起動後に反映されます。Zam が 15 秒間開いたままにならなかった場合、次回の起動では無視されます。",
    "gpuExperiments.paused":
        "前回、これらの設定での起動に失敗したため、無効になっています。どれかを変更すると再試行します。",
    "gpuExperiments.driver": "動画ドライバーと Vulkan レイヤー",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "ログ",
    "gpuExperiments.on": "オン",
    "gpuExperiments.test": "動画再生をテスト",
    "gpuExperiments.testHint":
        "短い動画を 5 本再生して映像を確認します。どれも赤、緑、青の帯が表示されるはずです。",
    "gpuExperiments.run": "実行",
    "gpuExperiments.testing": "テスト中…",
    "gpuExperiments.report": "レポート",
    "gpuExperiments.reportHint":
        "テスト結果、GPU の詳細、設定、ログを 1 つのテキストにまとめます。サーバー名が含まれることがあります。",
    "gpuExperiments.tenBitHint":
        "nv12: 8 ビットのフレーム (NVIDIA の既定)。p010: 完全な 10 ビット。relabel: 8 ビットのフレームを 10 ビットとして渡す。off: GPU で 10 ビット動画を再生しない。",
    "gpuExperiments.sandboxHint":
        "安全性が下がります。短時間のテスト専用です。",
    "gpuExperiments.keepAfterCrash": "クラッシュ後も Vulkan を使う",
    "gpuExperiments.keepAfterCrashHint":
        "オフの場合、動画の再生中に GPU が 2 回クラッシュすると GL に戻ります。",
    "gpuExperiments.log": "出力をログに保存",
    "gpuExperiments.logHint": "下のログと一緒にオンにしてください。",
    "gpuExperiments.allLogs": "すべてのログをオンにする",
    "gpuExperiments.showLog": "ログを表示",
    "gpuExperiments.clearLog": "ログを消去",
    "gpuExperiments.logEmpty": "ログは空です。",
    "gpuExperiments.extraEnv": "追加の環境変数",
    "gpuExperiments.extraEnvHint":
        "NAME=値 をスペースで区切って入力します。NVD_、ZAM_VK_、__GL_ など一部のみ使えます。",
    "gpuExperiments.extraFeatures": "追加の Chromium 機能",
    "gpuExperiments.extraDisabledFeatures": "無効にする Chromium 機能",
    "gpuExperiments.extraSwitches": "追加の Chromium スイッチ",
    "gpuExperiments.extraSwitchesHint":
        "スペースで区切って入力します。グラフィックと動画のスイッチのみ使えます。",
    "gpuExperiments.reset": "すべてリセット",
    "settingsNav.keybinds": "キー割り当て",
    "settingsSearch.spaceClickOverview":
        "ルームを開く代わりにスペースの概要を表示",
    "settingsSearch.keyboardShortcuts": "キーボードショートカット",
    "keybinds.intro":
        "ショートカットをクリックしてから新しいキーを押すと変更できます。ショートカットは Zam がアクティブなときだけ動作します。プッシュトゥトークとプッシュトゥミュートには、マウスのサイドボタンや単独の修飾キーも使えます。",
    "keybinds.resetAll": "すべてリセット",
    "keybinds.removedFrom": "次のキーは取り除かれました: {actions}",
    "keybinds.changeFor": "{action} のショートカットを変更",
    "keybinds.pressKey": "キーを押してください…（Esc でキャンセル）",
    "keybinds.pressKeyOrButton":
        "キーまたはマウスボタンを押してください…（Esc でキャンセル）",
    "keybinds.notSet": "未設定",
    "keybinds.clear": "ショートカットを削除",
    "keybinds.clearFor": "{action} のショートカットを削除",
    "keybinds.reset": "既定に戻す",
    "keybinds.resetFor": "{action} を既定に戻す",
    "keybinds.pushToTalkHint":
        "キーを設定するとプッシュトゥトークがオンになります。通話中は押している間だけマイクが送信します。",
    "keybinds.pushToMuteHint": "押している間はマイクがミュートされます。",
    "keybinds.navigateBackHint": "マウスの戻るボタンでも操作できます。",
    "keybinds.navigateForwardHint": "マウスの進むボタンでも操作できます。",
    "keybinds.globalVoice": "Zam がアクティブでなくても有効",
    "keybinds.globalVoiceHint":
        "音声と配信者モードのキーは他のアプリでも使えます",
    "keybinds.globalWayland":
        "ここでは利用できません。この Wayland デスクトップはアプリにグローバルショートカット（GlobalShortcuts ポータル）を提供していないため、音声ショートカットは Zam がアクティブなときだけ動作します。",
    "keybinds.globalPermission":
        "先に macOS の許可が必要です。システム設定 > プライバシーとセキュリティ > アクセシビリティ で Zam をオンにしてから、Zam に戻ってください。",
    "keybinds.globalOpenSettings": "システム設定を開く",
    "keybinds.globalError":
        "他のアプリ使用中のキー監視を開始できませんでした（{error}）。音声ショートカットは Zam がアクティブなときだけ動作します。",
    "keybinds.globalPortalHint":
        "他のアプリでも動作します。デスクトップ側で確認を求められることがあります。",
    "keybinds.globalPortalAssigned": "デスクトップが割り当てたキー:",
    "keybinds.globalPortalMouse":
        "マウスボタンはデスクトップのショートカットにできません。デスクトップの設定でキーを割り当ててください。",
    "keybinds.globalPortalConfigure": "システム設定で変更",
    "keybinds.globalPortalError":
        "デスクトップがショートカットを設定しませんでした（{error}）。オフにしてからもう一度オンにすると再試行します。",
    "keybinds.helpTitle": "キーボードショートカット",
    "keybinds.customize": "カスタマイズ",
    "keybinds.category.navigation": "ナビゲーション",
    "keybinds.category.chat": "チャット",
    "keybinds.category.voice": "音声と通話",
    "keybinds.category.app": "アプリ",
    "keybinds.category.plugins": "プラグイン",
    "keybinds.action.quickSwitcher": "クイック切り替え",
    "keybinds.action.prevChannel": "前のチャンネル",
    "keybinds.action.nextChannel": "次のチャンネル",
    "keybinds.action.prevUnreadChannel": "前の未読チャンネル",
    "keybinds.action.nextUnreadChannel": "次の未読チャンネル",
    "keybinds.action.prevMentionChannel": "メンションのある前のチャンネル",
    "keybinds.action.nextMentionChannel": "メンションのある次のチャンネル",
    "keybinds.action.prevServer": "前のスペース",
    "keybinds.action.nextServer": "次のスペース",
    "keybinds.action.goToHome": "ホームへ移動",
    "keybinds.action.goToSpace": "スペース {n} へ移動",
    "keybinds.action.navigateBack": "戻る",
    "keybinds.action.navigateForward": "進む",
    "keybinds.action.previousTextChannel": "前のチャンネルに戻る",
    "keybinds.action.returnToCall": "通話に戻る",
    "keybinds.action.markChannelRead": "チャンネルを既読にする",
    "keybinds.action.markServerRead": "スペースを既読にする",
    "keybinds.action.jumpToOldestUnread": "最も古い未読メッセージに移動",
    "keybinds.action.emojiPicker": "絵文字ピッカー",
    "keybinds.action.gifPicker": "GIFピッカー",
    "keybinds.action.stickerPicker": "ステッカーピッカー",
    "keybinds.action.uploadFile": "ファイルをアップロード",
    "keybinds.action.search": "検索",
    "keybinds.action.togglePins": "ピン留めしたメッセージ",
    "keybinds.action.toggleInbox": "通知の受信トレイ",
    "keybinds.action.toggleMembers": "メンバーリスト",
    "keybinds.action.toggleMute": "ミュートを切り替え",
    "keybinds.action.toggleDeafen": "スピーカーミュートを切り替え",
    "keybinds.action.pushToTalk": "プッシュトゥトーク",
    "keybinds.action.pushToMute": "プッシュトゥミュート",
    "keybinds.action.answerCall": "着信に応答",
    "keybinds.action.declineCall": "着信を拒否",
    "keybinds.action.startCall": "このルームで通話を開始または参加",
    "keybinds.action.toggleCamera": "カメラを切り替え",
    "keybinds.action.toggleScreenShare": "画面共有を切り替え",
    "keybinds.action.leaveCall": "通話から退出",
    "keybinds.action.openSettings": "設定を開く",
    "keybinds.action.createDm": "新しいダイレクトメッセージ",
    "draftDm.intro": "これは {name} とのダイレクトメッセージの始まりです。",
    "draftDm.lazyNote":
        "最初のメッセージを送信するまで何も作成されません。その時点で {name} が招待されます。",
    "draftDm.placeholder": "{name} にメッセージ",
    "draftDm.send": "送信",
    "draftDm.starting": "会話を開始しています…",
    "draftDm.encrypted": "エンドツーエンド暗号化されます",
    "draftDm.discard": "下書きを破棄",
    "draftDm.couldNotStart": "会話を開始できませんでした",
    "keybinds.action.createOrJoinSpace": "スペースを作成または参加",
    "keybinds.action.shortcutsHelp": "キーボードショートカットを表示",
    "keybinds.action.toggleDebug": "デバッグパネルを切り替え",
    "keybinds.action.toggleStreamerMode": "配信者モードの切り替え",
    "quickSwitcher.title": "どこへ移動しますか？",
    "quickSwitcher.placeholder": "ルーム、ダイレクトメッセージ、スペースを検索",
    "quickSwitcher.recentAndUnread": "最近と未読",
    "quickSwitcher.noResults": "一致なし",
    "quickSwitcher.mentioned": "メンションあり",
    "quickSwitcher.space": "スペース",
    "quickSwitcher.home": "ホーム",
    "quickSwitcher.hint": "↑↓ で移動、Enter で開く、Esc で閉じる",
    "debugSettings.developer": "開発者",
    "debugSettings.showAllEvents": "すべてのイベントを表示",
    "debugSettings.orderHints": "メッセージ順序のヒント",
    "debugSettings.orderHintsHint":
        "サーバー順ではなく、送信者が最後に見た内容で並べ替え",
    "debugSettings.disableGallerySend": "ギャラリーを送信しない",
    "debugSettings.disableGallerySendHint":
        "ギャラリー (MSC4274) ではなくファイルごとに送信",
    "debugSettings.preUploadAttachments": "送信前に添付ファイルをアップロード",
    "debugSettings.preUploadAttachmentsHint":
        "送信が速くなります。削除したファイルも容量に数えられます。",
    "debugSettings.lowMemoryDecoding": "省メモリで写真をデコード",
    "debugSettings.lowMemoryDecodingHint":
        "暗号化された写真を 1 枚ずつデコードします。メモリは減りますが遅くなります。",
    "debugSettings.matrixUriRoomLinks": "ルームリンクを matrix: URI にする",
    "debugSettings.matrixUriRoomLinksHint":
        "matrix.to の代わりに使用。開けないクライアントもあります。",
    "debugSettings.nativeMessageMenuOnDesktop":
        "デスクトップでシステムのメッセージメニューを使う",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "右クリックで Zam ではなくシステムのメニューを開く",
    "debugSettings.imageMaxMegabytes": "画像の最大サイズ（MB）",
    "debugSettings.imageMaxMegabytesHint":
        "これより大きい画像は読み込まず、ダウンロードカードを表示します。0 = 制限なし。",
    "debugSettings.imageMaxMegapixels": "画像の最大解像度（メガピクセル）",
    "debugSettings.imageMaxMegapixelsHint":
        "これより画素数の多い画像は読み込まず、ダウンロードカードを表示します。0 = 制限なし。",
    "debugSettings.stickyCallMembershipUnsupported":
        "お使いのホームサーバーはスティッキーイベントに対応していません。",
    "debugSettings.stickyCallMembership": "スティッキー通話メンバーシップ",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354。ルーム状態だけを読むクライアントには表示されません。",
    "debugSettings.indexSync": "メッセージインデックスの同期",
    "debugSettings.indexSyncHint":
        "検索インデックスのエントリを、確認済みの他のセッションと交換します。両方のセッションがこのバージョンである必要があります。セッション：対象 / 確認済み / すべて。チャンク：送信 / 受信。",
    "debugSettings.indexSyncOff":
        "インデックス同期は動作していません。暗号化ルームのインデックス作成を有効にしてください。",
    "debugSettings.indexSyncNow": "今すぐ同期",
    "debugSettings.indexSyncNever": "なし",
    "debugSettings.searchIndex": "検索インデックス",
    "debugSettings.searchIndexHint":
        "このデバイス上の暗号化ルームすべての履歴を、バックグラウンドでゆっくり進めるのではなく今すぐインデックス化します。実行中はネットワークとストレージを使います。",
    "debugSettings.searchIndexBuild": "今すぐ完全なインデックスを作成",
    "debugSettings.searchIndexCancel": "キャンセル",
    "debugSettings.searchIndexBar": "完全なインデックスの進捗",
    "debugSettings.searchIndexProgress":
        "{total} ルーム中 {done} 完了、{messages} 件のメッセージを追加",
    "debugSettings.searchIndexPages": "{pages} ページ取得済み",
    "debugSettings.searchIndexCurrentRoom": "インデックス中: {room}",
    "debugSettings.searchIndexRecentRoom": "{room} の最近のメッセージを取得中",
    "debugSettings.searchIndexHistoryRoom":
        "{room} をインデックス中、{date} まで",
    "debugSettings.searchIndexStartRoom":
        "{room} をインデックス中、最初のメッセージに到達",
    "debugSettings.searchIndexRetrying":
        "{count, plural, other {# 件のルームでエラーが発生しました。後で再試行します}}",
    "debugSettings.searchIndexWaitingSync": "同期が追いつくのを待っています",
    "debugSettings.searchIndexComplete":
        "完了: すべての暗号化ルームがインデックス化されました。",
    "debugSettings.searchIndexPartial":
        "完了しましたが、{failed} 件のルームはまだ完了していません。バックグラウンドで再試行されます。",
    "debugSettings.searchIndexStorage":
        "停止: ストレージの空きがほとんどありません。",
    "debugSettings.prefetchTitle": "バックグラウンドダウンロード (Android)",
    "debugSettings.prefetchHint":
        "アプリが前面にないとき、暗号化された履歴ページをバックグラウンドで取得します。インデックスが読むまで暗号化されたままです。",
    "debugSettings.prefetchPages": "待機中のページ",
    "debugSettings.prefetchSize": "サイズ",
    "debugSettings.prefetchRooms": "ルーム",
    "debugSettings.prefetchLastRun": "最終実行",
    "debugSettings.prefetchLastResult": "前回の結果",
    "debugSettings.prefetchLastError": "前回のエラー",
    "debugSettings.prefetchRefresh": "更新",
    "debugSettings.searchIndexAborted": "キャンセルしました。",
    "debugSettings.searchIndexUnavailable":
        "停止: このデバイスではインデックスが動作していません。",
    "debugSettings.searchIndexDisabled":
        "先にプライバシー設定で暗号化ルームのインデックスを有効にしてください。",
    "debugSettings.searchIndexNotRunning":
        "インデックスは現在動作していません。アプリの読み込みが終わると開始します。",
    "debugSettings.indexSyncSessions": "セッション",
    "debugSettings.indexSyncAsked": "問い合わせ",
    "debugSettings.indexSyncRoomsMissing": "欠けがあるルーム",
    "debugSettings.indexSyncRequestsReceived": "受信したリクエスト",
    "debugSettings.indexSyncChunks": "チャンク",
    "debugSettings.indexSyncMerged": "統合したエントリ",
    "debugSettings.indexSyncRedactions": "同期した削除",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "チャットログにすべての Matrix タイムラインイベントを表示します。",
    "debugSettings.ignoreCodecSupport": "報告されたコーデック対応を無視",
    "debugSettings.ignoreCodecSupportHint":
        "他の人が再生できなくても選んだコーデックで送信",
    "debugSettings.h264ProfileFix": "GPU H.264 プロファイル修正",
    "debugSettings.h264ProfileFixHint":
        "サーバーが Constrained Baseline を求めても GPU の H.264 を維持",
    "debugSettings.voiceProcessing": "音声処理",
    "debugSettings.pauseGate": "ポーズゲート",
    "debugSettings.pauseGateHint":
        "無音部分を 20 dB 下げます。静かな語頭が切れることがあります。",
    "debugSettings.noiseAttenuationLimit": "ノイズ除去の上限: {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "DeepFilterNet3 と DPDFNet 用。100 は無制限 (既定 {value})。",
    "debugSettings.soundboardInterval": "サウンドボードの間隔: {value} ms",
    "debugSettings.soundboardIntervalHint":
        "同じ人の速すぎるサウンドは無視されます (既定 250)",
    "debugSettings.syncStatus": "同期状態",
    "debugSettings.clientLogs": "クライアントログ",
    "debugSettings.clientLogsHint":
        "アプリ起動以降に記録されたすべての内容です（トークン、パスワード、キーは削除済み）。バグを報告する際に送ってください。",
    "debugSettings.copyLogs": "ログをコピー",
    "debugSettings.saveLogs": "ログを保存",
    "debugSettings.clientLogsCopyFailed": "ログをコピーできませんでした",
    "debugSettings.clientLogsSaveFailed": "ログを保存できませんでした",
    "debugSettings.webViewDebugging": "WebView デバッグ",
    "debugSettings.webViewDebuggingHint":
        "USB 経由で chrome://inspect から検査。再起動後も有効です。",
    "debugSettings.syncLog": "同期ログ",
    "debugSettings.syncLogEmpty":
        "まだ記録はありません。再起動、失敗したリクエスト、タイムラインのリセットがここに表示されます。",
    "debugSettings.refresh": "更新",
    "debugSettings.copied": "コピーしました",
    "debugSettings.startupTiming": "起動時間",
    "debugSettings.startupTimingHint":
        "ページ読み込みから各起動ステップまでの時間です。コピーして共有できます。",
    "debugSettings.startupTimingEmpty":
        "起動ステップはまだ記録されていません。",
    "debugSettings.startupTimingRow": "+{dt} ms（{at} ms時点）",
    "debugSettings.copyTiming": "時間をコピー",
    "debugSettings.useSlidingSync": "スライディング同期を使用",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "試験的な機能。変更するとアプリが再読み込みされます。",
    "debugSettings.pushStatus": "プッシュ状態",
    "debugSettings.lastError": "最後のエラー: {lastError}",
    "debugSettings.runDiagnostics": "診断を実行",
    "debugSettings.homeserverPushers": "ホームサーバーのプッシャー",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "このアカウントに登録されたプッシャーは、ホームサーバーにありません。",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "設定されたゲートウェイ URL に一致するプッシャーがあります。",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "設定されたゲートウェイ URL に一致するプッシャーはありません。",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "（なし）",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push（PWA）",
    "debugSettings.missing": "（なし）",
    "debugSettings.vapidKey": "VAPID キー: {value}",
    "debugSettings.permission": "permission: {permission}",
    "debugSettings.subscription": "subscription: {value}",
    "debugSettings.notFound": "見つかりません",
    "debugSettings.homeserverPusher": "ホームサーバーのプッシャー: {value}",
    "debugSettings.error": "エラー: {error}",
    "debugSettings.gatewaySygnalFirebase": "ゲートウェイ（Sygnal / Firebase）",
    "debugSettings.gatewayReachable": "ゲートウェイに到達可能",
    "debugSettings.gatewayNotReachable": "ゲートウェイに到達できません",
    "debugSettings.nativeSessionPushEnrichment":
        "ネイティブセッション（プッシュ拡張）",
    "debugSettings.homeserver": "ホームサーバー: {value}",
    "debugSettings.user": "ユーザー: {value}",
    "debugSettings.device": "デバイス: {value}",
    "debugSettings.accessToken": "アクセストークン: {value}",
    "debugSettings.hideMessageText": "メッセージ本文を隠す: {value}",
    "debugSettings.notificationRulesServer": "通知ルール（サーバー）",
    "debugSettings.syncMode": "同期モード",
    "debugSettings.slidingSyncMsc4186": "スライディング同期（MSC4186）",
    "debugSettings.classicSyncV2": "クラシック /sync（v2）",
    "debugSettings.syncState": "同期状態",
    "debugSettings.fallback": "フォールバック",
    "debugSettings.slidingSyncEndpoint": "スライディング同期エンドポイント",
    "debugSettings.joinedRoomsLoaded": "読み込み済みの参加ルーム",
    "debugSettings.roomListWindow": "ルーム一覧のウィンドウ",
    "debugSettings.of": "全{total}件中{requested}件",
    "debugSettings.platform": "プラットフォーム",
    "debugSettings.webOrDesktop": "Web/デスクトップ",
    "debugSettings.nativeCapacitor": "ネイティブ（Capacitor）",
    "debugSettings.pushEnabledInBuild": "ビルドでプッシュ有効",
    "debugSettings.yes": "はい",
    "debugSettings.no": "いいえ",
    "debugSettings.hideUpdatePrompts": "アップデートの案内を隠す",
    "debugSettings.hideUpdatePromptsHint":
        "バナーと通知を非表示。自動更新は続きます。",
    "debugSettings.gatewayUrl": "ゲートウェイ URL",
    "debugSettings.appId2": "アプリ ID",
    "debugSettings.notificationPermission": "通知の権限",
    "debugSettings.fcmToken": "FCM トークン",
    "debugSettings.pushProvider": "プッシュプロバイダ",
    "debugSettings.unifiedPushDistributor": "UnifiedPush ディストリビュータ",
    "debugSettings.unifiedPushEndpoint": "UnifiedPush エンドポイント",
    "debugSettings.unifiedPushGateway": "UnifiedPush ゲートウェイ",
    "debugSettings.pusherRegisteredThisSession":
        "このセッションでプッシャーを登録",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "ホームサーバーからプッシャーを取得できませんでした。",
    "debugSettings.set": "設定済み",
    "debugSettings.active": "有効",
    "debugSettings.allNotificationsMasterRule":
        "すべての通知（マスタールール）",
    "emojiPicker.searchEmoji": "絵文字を検索…",
    "emojiPicker.searchEmoji2": "絵文字を検索",
    "emojiPicker.myEmojis": "マイ絵文字",
    "emojiPicker.custom": "カスタム",
    "emojiPicker.standard": "標準",
    "emojiPicker.myEmojis2": "マイ絵文字",
    "emojiPicker.recentlyUsed": "最近使った絵文字",
    "errorToasts.dismiss": "閉じる",
    "extendedProfileDebug.extendedProfile": "拡張プロフィール",
    "extendedProfileDebug.fetchFromServer": "サーバーから取得",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "このサーバーは拡張プロフィールに対応していません。",
    "extendedProfileDebug.noneOrTheServerRefused":
        "なし、またはサーバーが拒否しました",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "プレゼンス（GET /presence、サーバーから直接）: {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions": "告知なし（制限なし）",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "フィールドのサーバールール（m.profile_fields）: {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "プロフィールを取得できませんでした",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "クリップボードにコピーできませんでした",
    "flashEmbed.suspend": "一時停止",
    "flashEmbed.resize": "プレーヤーのサイズを変更",
    "flashEmbed.resizeHint":
        "ドラッグするか矢印キーでサイズを変更。ダブルクリックでリセット",
    "forwardMessageDialog.forwardMessage": "メッセージを転送",
    "forwardMessageDialog.directMessage": "ダイレクトメッセージ",
    "forwardMessageDialog.searchRooms": "ルームを検索",
    "forwardMessageDialog.noJoinedRoomsFound": "参加中のルームが見つかりません",
    "forwardMessageDialog.forwarding": "転送中…",
    "forwardMessageDialog.forward": "転送",
    "forwardMessageDialog.failedToForwardMessage":
        "メッセージの転送に失敗しました",
    "forwardMessageDialog.all": "すべて",
    "forwardMessageDialog.forwardedTo": "{name}に転送しました",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, other {#件のチャットに転送しました}}",
    "generalSettings.desktop": "デスクトップ",
    "proxySettings.network": "ネットワーク",
    "proxySettings.proxy": "プロキシ",
    "proxySettings.modeSystem": "システム設定を使用",
    "proxySettings.modeDirect": "プロキシなし",
    "proxySettings.modeManual": "手動",
    "proxySettings.modePac": "自動構成（PAC）",
    "proxySettings.launchFlagsInUse": "使用中の起動フラグ:",
    "proxySettings.server": "プロキシサーバー",
    "proxySettings.serverHint":
        "socks5://、socks4://、http:// または https:// にホストとポートを続けて指定します。Tor は通常 socks5://127.0.0.1:9050 です。",
    "proxySettings.username": "ユーザー名（任意）",
    "proxySettings.password": "パスワード（任意）",
    "proxySettings.isolate": "アカウントごとに Tor 回線を分ける",
    "proxySettings.isolateHint":
        "アカウントとサーバーごとにランダムな認証情報で SOCKS5 プロキシに接続し、Tor がそれぞれ別の回線を使うようにします。ユーザー名とパスワードの代わりに使われます。",
    "proxySettings.isolateUpdate":
        "完全に分けるにはアプリを更新してください。それまでは、同じホームサーバーにある他のアカウントのバックグラウンド通信が回線を共有することがあります。",
    "proxySettings.bypass": "プロキシを使用しない対象",
    "proxySettings.pacUrl": "PAC ファイルの URL",
    "proxySettings.calls": "通話",
    "proxySettings.callsDefault": "既定（UDP は直接、TCP はプロキシ経由）",
    "proxySettings.callsDirect": "通話サーバーに直接接続",
    "proxySettings.callsProxy": "プロキシ経由のみ",
    "proxySettings.callsDefaultHint":
        "プロキシ経由の UDP はないため、通話音声は通常は直接送られ、通話が TCP にフォールバックする必要があるときだけプロキシ経由になります。",
    "proxySettings.callsDirectHint":
        "通話全体がプロキシを経由しません。参加、通話サーバーへの接続、UDP または TCP 経由の音声と映像が対象です。それ以外は引き続きプロキシを使用します。通話サーバーにあなたの IP アドレスが見えます。",
    "proxySettings.callsProxyHint":
        "直接接続は行わず、通話サーバーに IP アドレスも見えません。通話はプロキシ経由で、通話サーバーの TURN リレーに TCP または TLS で送られます。サーバーが TURN リレーを提供しない場合、通話は接続できません。遅延が増える見込みです。",
    "proxySettings.callsDirectUnavailable":
        "通話はシステムのプロキシ設定を迂回できません。これを機能させるには、ここでプロキシ（手動または PAC）を設定してください。",
    "proxySettings.callsDirectUnavailableManual":
        "通話はシステムのプロキシ設定を迂回できません。これを機能させるには、ここでプロキシ（手動）を設定してください。",
    "proxySettings.androidBackgroundHint":
        "通知とクイック返信は WebView の外で取得され、socks5:// または http:// プロキシ経由でのみ動作します。",
    "proxySettings.unsupported":
        "このバージョンの Android System WebView ではプロキシを設定できません。Play ストアから更新してください。",
    "proxySettings.callsDirectAddresses": "直接送信:",
    "proxySettings.save": "保存",
    "proxySettings.saved": "保存しました",
    "proxySettings.applyFailed": "適用できませんでした: {error}",
    "generalSettings.minimiseToTrayOnClose": "閉じるときにトレイへ最小化",
    "generalSettings.keepZamRunningInTheSystem":
        "終了せずにシステムトレイに残す",
    "generalSettings.runAtStartup": "起動時に実行",
    "generalSettings.startZamWhenYouLogIn":
        "コンピューターにログインしたときに Zam を起動します。",
    "generalSettings.runAtStartupFailed": "システムで許可されませんでした。",
    "generalSettings.startMinimized": "トレイに最小化して起動",
    "generalSettings.startMinimizedDesc":
        "ログイン時の起動ではシステムトレイに表示します。",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "このプラットフォームで利用できる一般設定はありません。",
    "favourites.locked":
        "このデバイスではお気に入りがロックされています。変更するにはロックを解除してください。",
    "favourites.saveFailed":
        "お気に入りを保存できませんでした。変更は元に戻されました。",
    "favourites.lockedHint":
        "このデバイスではお気に入りがロックされています。リカバリーキーを入力するか、このデバイスを認証すると、表示と変更ができます。",
    "favourites.unlock": "ロック解除",
    "privateData.locked":
        "このデバイスでは非公開データがロックされています。先に暗号化のロックを解除してください。",
    "privateData.keySaveFailed":
        "非公開データの鍵をアカウントのシークレットストレージに保存できませんでした。次回のロック解除時に再試行します。",
    "privateData.unlockToEncrypt":
        "お気に入りGIFを暗号化するには、他のデバイスでも読めるように、まずこのデバイスを確認する必要があります。リカバリーキーを使うか、別のデバイスからこのデバイスを承認してください。",
    "privateData.unlockToDecrypt":
        "お気に入りGIFは暗号化されています。このデバイスで読むには、別のデバイスからキーを受け取るか、リカバリーキーを入力してください。",
    "settingsSearch.encryptFavouriteGifs": "お気に入りGIFを暗号化",
    "privateData.toggleLabel": "お気に入りGIFを暗号化",
    "privateData.toggleHelp": "他の端末で読むには復元キーが必要です",
    "privateData.offWarning":
        "オフにすると、お気に入りのGIFはホームサーバーから再び読めるようになります。",
    "privateData.turnOff": "暗号化をオフにする",
    "privateData.enableFailed":
        "お気に入りGIFを暗号化できませんでした。変更はありません。",
    "privateData.disableFailed":
        "お気に入りGIFの暗号化をオフにできませんでした。変更はありません。",
    "gifPicker.searchFavourites": "お気に入りを検索…",
    "gifPicker.searchKlipy": "KLIPY を検索…",
    "gifPicker.searchTenor": "Tenor を検索…",
    "gifPicker.searchFavourites2": "お気に入りを検索",
    "gifPicker.searchGifs": "GIF を検索",
    "gifPicker.gifResults": "GIF の検索結果",
    "gifPicker.noFavouriteGifsYetStarA":
        "お気に入りの GIF はまだありません。GIF にスターを付けるとここに保存されます。",
    "gifPicker.favourites": "お気に入り",
    "gifPicker.gifTagged": "{join} のタグが付いた GIF",
    "gifPicker.favouriteGif": "お気に入りの GIF {value}",
    "gifPicker.editTags": "タグを編集",
    "gifPicker.catFunny": "猫, 面白い",
    "gifPicker.commaSeparatedEnterToSave": "カンマ区切り · Enter で保存",
    "gifPicker.trending": "人気",
    "gifPicker.gifResult": "GIF の結果 {value}",
    "gifPicker.favourite": "お気に入り",
    "gifPicker.poweredByKlipy": "KLIPY 提供",
    "gifPicker.searchGifsOn": "GIFの検索先",
    "gifPicker.poweredByTenor": "Tenor 提供",
    "imagePackEditor.addImage": "画像を追加",
    "imagePackEditor.newPack": "新しいパック",
    "imagePackEditor.packName": "パック名",
    "imagePackEditor.shortcode": "ショートコード",
    "imagePackEditor.useAsEmoji": "絵文字として使用",
    "imagePackEditor.useAsSticker": "ステッカーとして使用",
    "imagePackEditor.inheritedFrom": "{sourceName} から継承",
    "imagePackEditor.sticker": "ステッカー",
    "imagePackEditor.removeImage": "画像を削除",
    "imagePackEditor.noCustomImages": "カスタム画像はありません",
    "imagePackEditor.emotes": "{value} 個のエモート",
    "imagePackEditor.room": "ルーム",
    "imagePackEditor.chooseAtLeastOneUsage": "用途を1つ以上選択してください。",
    "imagePackEditor.enterAPackName": "パック名を入力してください。",
    "imagePackEditor.uploadFailed": "アップロードに失敗しました",
    "imagePackEditor.failedToUpdateUsage": "用途の更新に失敗しました",
    "imagePackEditor.failedToRemoveImage": "画像の削除に失敗しました",
    "imagePackEditor.failedToUpdatePack": "パックの更新に失敗しました",
    "imagePackEditor.addToMine": "自分のパックに追加",
    "imagePackEditor.addAllToMyPack":
        "このパックのすべての画像を自分のパックにコピー",
    "imagePackEditor.addImageToMyPack": "この画像を自分のパックにコピー",
    "imagePackEditor.addedToYourPack":
        "{count, plural, other {#枚の画像をパックに追加しました。}}",
    "imagePackEditor.alreadyInYourPack": "すでにパックにあります。",
    "imagePackEditor.editDetails": "詳細を編集",
    "imagePackEditor.deletePack": "パックを削除",
    "imagePackEditor.removeImageDetail":
        "このパックを使用している全員から削除されます。送信済みのメッセージには引き続き表示されます。",
    "imagePackEditor.deletePackDetail":
        "パックとその画像がすべて削除されます。",
    "imagePackEditor.useInAllRooms": "すべてのルームで使用",
    "imagePackEditor.useInAllRoomsHint":
        "絵文字とステッカーが、チャットするすべての場所に表示されます。",
    "imagePackEditor.attribution": "クレジット: {value}",
    "imagePackEditor.attributionPlaceholder": "クレジット / 出典（任意）",
    "imagePackEditor.uploadPackAvatar": "パックのアイコンをアップロード",
    "imagePackEditor.removePackAvatar": "アイコンを削除",
    "imagePackEditor.avatarReady":
        "アイコンをアップロードしました。保存して適用してください。",
    "sharedPackSettings.yourPackDetails": "パックの詳細",
    "sharedPackSettings.enabledEverywhere": "すべてのルームで有効なパック",
    "sharedPackSettings.enabledEverywhereHint":
        "参加中のルームのパックを、そのパックを所有するルームだけでなく、すべてのルームで使用できます。絵文字の :名前: を入力して送信すると、そのパックが有効になります。",
    "sharedPackSettings.autoEnabled":
        "すべてのルームで有効にしたパック: {name}",
    "sharedPackSettings.undo": "元に戻す",
    "sharedPackSettings.availableInYourRooms": "ルーム内のパック",
    "sharedPackSettings.searchPacks": "パックを検索",
    "sharedPackSettings.noPacksFound": "パックが見つかりません",
    "sharedPackSettings.noneEnabled":
        "すべてのルームで有効なパックはありません",
    "sharedPackSettings.enable": "すべての場所で使用",
    "sharedPackSettings.disable": "すべての場所での使用を停止",
    "sharedPackSettings.remove": "削除",
    "sharedPackSettings.unavailable":
        "利用できません: {room} に参加していないか、パックが削除されました",
    "sharedPackSettings.packSummary":
        "{room}、{count, plural, other {#枚の画像}}",
    "sharedPackSettings.failedToSave": "保存に失敗しました",
    "inboxPanel.inbox": "受信トレイ",
    "inboxPanel.noPendingInvites": "保留中の招待はありません",
    "inboxPanel.roomInvitesWillAppearHere":
        "ルームへの招待がここに表示されます。",
    "inboxPanel.pendingInvites": "保留中の招待: {length}",
    "inboxPanel.invitedBy": "{sender} からの招待",
    "inboxPanel.invitedYou": "{sender}さんからの招待",
    "inboxPanel.ignore": "無視",
    "inboxPanel.accept": "承認",
    "inboxPanel.pendingJoinRequests": "保留中の参加リクエスト: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "参加をリクエストしました。承認を待っています。",
    "inboxPanel.cancelRequest": "リクエストをキャンセル",
    "inboxPanel.failedToAcceptInvite": "招待の承認に失敗しました",
    "inboxPanel.failedToRejectInvite": "招待の拒否に失敗しました",
    "inboxPanel.failedToCancelJoinRequest":
        "参加リクエストのキャンセルに失敗しました",
    "incomingCallCard.incomingCall": "着信",
    "incomingCallCard.declineCallFrom": "{name} からの通話を拒否",
    "incomingCallCard.accept": "応答",
    "incomingCallCard.acceptCallFrom": "{name} からの通話に応答",
    "incomingCallCard.unknown": "不明",
    "invitePanel.invitePeopleTo": "メンバーを招待",
    "invitePanel.invited": "招待済み",
    "invitePanel.failed": "失敗しました",
    "invitePanel.inviteByEmail": "メールで招待",
    "invitePanel.nameExampleCom": "name@example.com",
    "invitePanel.inviting": "招待中…",
    "invitePanel.invite": "招待",
    "invitePanel.invite2": "{length}人を招待",
    "invitePanel.enterAValidEmailAddress":
        "有効なメールアドレスを入力してください。",
    "invitePanel.couldNotSendTheEmailInvite":
        "メール招待を送信できませんでした",
    "invitePanel.couldNotSendTheInvite": "招待を送信できませんでした",
    "invitePanel.sharesHistory":
        "招待した人は、暗号化されたものを含む以前のメッセージを読める場合があります。",
    "invitePanel.thisRoom": "このルーム",
    "invitePanel.thisSpace": "このスペース",
    "joinConsentDialog.joinThisRoom": "このルームに参加しますか？",
    "joinConsentDialog.youClickedALinkTo": "次のリンクをクリックしました:",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        "。参加すると Matrix ID がルーム内の全員に共有され、ルーム一覧に追加されます。",
    "joinConsentDialog.thisOpensRoom": "開くルーム:",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "警告: このリンクは、解決先のルームとは異なるサーバーを指しています。送信者を信頼できる場合のみ続行してください。",
    "joinConsentDialog.joinRoom": "ルームに参加",
    "lightbox.closeViewer": "{mediaNoun}ビューアを閉じる",
    "lightbox.viewer": "{MediaNoun}ビューア{value}",
    "lightbox.jumpToMessage": "メッセージへ移動",
    "lightbox.download": "ダウンロード",
    "lightbox.previous": "前へ",
    "lightbox.previous2": "前の{mediaNoun}",
    "lightbox.next": "次へ",
    "lightbox.next2": "次の{mediaNoun}",
    "lightbox.couldNotLoadThisVideoUse":
        "この動画を読み込めませんでした。代わりに「ダウンロード」で保存してください。",
    "lightbox.video": "動画",
    "lightbox.image": "画像",
    "lightbox.videoNoun": "動画",
    "lightbox.imageNoun": "画像",
    "lightbox.zoomIn": "拡大",
    "lightbox.zoomOut": "縮小",
    "lightbox.zoomReset": "ズームをリセット",
    "lightbox.fitToScreen": "画面に合わせる",
    "lightbox.actualSize": "実際のサイズ",
    "messagesMediaSettings.fitImagesToScreen": "画像を画面に合わせる",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "画像ビューアで小さい画像を拡大",
    "messagesMediaSettings.blurredPreviews": "ぼかしプレビュー",
    "messagesMediaSettings.blurredPreviewsDescription":
        "送信者のアプリがぼかし画像の情報を付けている場合、画像の読み込み中にぼかした画像を表示します。",
    "linkPreview.youtubeVideo": "YouTube 動画",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "読み込むと配信元のサイトに接続するため、あなたの IP アドレスが伝わります",
    "linkPreview.loadPreviewMedia": "プレビューを読み込む",
    "linkPreview.playVideo": "動画を再生",
    "linkPreview.showPostFrom": "{site} の投稿を表示",
    "linkPreview.replyingTo": "返信先:",
    "linkPreview.showMore": "もっと見る",
    "linkPreview.showLess": "閉じる",
    "linkPreview.translatedFrom": "{language}から翻訳",
    "linkPreview.showOriginal": "原文を表示",
    "linkPreview.showTranslation": "翻訳を表示",
    "linkPreview.pollVotes": "{count, plural, other {{votes}票}}",
    "linkPreview.pollFinal": "最終結果",
    "linkPreview.pollEnds": "{date}に終了",
    "linkPreview.quoteUnavailable": "このポストは表示できません。",
    "linkPreview.communityNote": "読者が背景情報を追加しました",
    "linkPreview.repostCount": "{count, plural, other {リポスト#件}}",
    "linkPreview.likeCount": "{count, plural, other {いいね#件}}",
    "liveLocationBanner.openMap": "地図を開く",
    "liveLocationBanner.sharingLiveLocation": "現在地を共有中",
    "liveLocationBanner.lastUpdatedAt":
        " · 最終更新 {timeOnly}（{updatedAgoLabel}）",
    "liveLocationBanner.map": "地図",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} が現在地を共有中",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length}人が位置情報を共有中",
    "liveLocationBanner.viewMap": "地図を表示",
    "liveLocationMapView.back": "戻る",
    "liveLocationMapView.liveLocation": "位置情報の共有",
    "liveLocationMapView.recenter": "中心に戻す",
    "liveLocationMapView.waitingForALocationFix": "位置情報を取得しています…",
    "liveLocationMapView.sharingLiveLocation": "位置情報を共有中",
    "liveLocationMapView.lastUpdatedAt":
        "{timeOnly}に更新（{updatedAgoLabel}）",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "このルームで共有中の位置情報はありません。",
    "liveLocationMapView.you": "あなた",
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",
    "loginView.signIn": "サインイン",
    "loginView.register": "登録",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "アカウントを追加",
    "loginView.welcomeBack": "おかえりなさい！",
    "loginView.signInWithAnotherMatrixAccount":
        "別のMatrixアカウントでサインイン",
    "loginView.signInToYourMatrixAccount": "Matrixアカウントにサインイン",
    "loginView.createAnAccount": "アカウントを作成",
    "loginView.registerOnAMatrixHomeserver": "Matrixホームサーバーで登録",
    "loginView.homeserver": "ホームサーバー",
    "loginView.username": "ユーザー名",
    "loginView.password": "パスワード",
    "loginView.showPassword": "パスワードを表示",
    "loginView.registrationToken": "登録トークン",
    "loginView.ifRequired": "（必要な場合）",
    "loginView.leaveBlankIfNotRequired": "不要な場合は空欄のままにしてください",
    "loginView.useSlidingSync": "スライディングシンクを使用",
    "loginView.fasterStartupOnServersThatSupport":
        "対応サーバーでは起動が速くなります。",
    "loginView.pleaseWait": "しばらくお待ちください…",
    "loginView.logIn": "ログイン",
    "loginView.createAccount": "アカウント作成",
    "loginView.donTHaveAnAccount": "アカウントをお持ちでないですか？",
    "loginView.alreadyHaveAnAccount": "すでにアカウントをお持ちですか？",
    "loginView.signIn2": "サインイン",
    "loginView.backTo": "← {activeUserId}に戻る",
    "loginView.orContinueAs": "または次で続行",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "認証情報はホームサーバーに直接送信され、このアプリが端末外に保存することはありません。",
    "loginView.loggingIn": "ログインしています…",
    "loginView.loginFailedCheckYourCredentials":
        "ログインに失敗しました。認証情報を確認してください。",
    "loginView.creatingAccount": "アカウントを作成しています…",
    "loginView.registrationFailed": "登録に失敗しました。",
    "loginView.or": "または",
    "loginView.continueWithSso": "SSOで続行",
    "loginView.continueWith": "{name}で続行",
    "loginView.redirectingToSso": "サインイン先へリダイレクトしています…",
    "loginView.finishSsoInBrowser":
        "ブラウザでサインインを完了してから、ここに戻ってください。",
    "loginView.ssoCouldNotBeVerified":
        "シングルサインオンを検証できませんでした。もう一度お試しください。",
    "loginView.ssoFailed": "シングルサインオンに失敗しました。",
    "loginView.continue": "続行",
    "loginView.signInOnProviderPage":
        "ホームサーバーのページでサインインし、そのあとここに戻ります。",
    "loginView.oauthCancelled": "サインインはキャンセルされました。",
    "loginView.oauthDenied": "サインイン先がリクエストを拒否しました: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "サインインを検証できませんでした。もう一度お試しください。",
    "loginView.oauthFailed":
        "サインインに失敗しました。もう一度お試しください。",
    "loginView.oauthRegistrationRefused":
        "このサーバーはZamのサインイン用登録を許可しませんでした。",
    "loginView.oauthRegistrationRefusedFallback":
        "このサーバーはZamのサインイン用登録を許可しませんでした。下のいずれかの方法をお使いください。",
    "loginView.oauthRegistrationRefusedReason": "サーバーの応答: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "サインインのための登録でサーバーに接続できませんでした。接続を確認してもう一度お試しください。",
    "loginView.checkingServer": "サーバーを確認しています…",
    "loginView.homeserverHint": "@you:server のコロンより後ろの部分です。",
    "loginView.homeserverHintRegister":
        "アカウントはこのサーバー上に作られます。迷ったら matrix.org が無料で誰でも使えます。",
    "loginView.oauthLoginExplainer":
        "{server}のアカウントページでサインインします。Zamがそのページを開き、サインイン済みのままここに戻ります。",
    "loginView.oauthRegisterExplainer":
        "{server}のアカウントページで新しいアカウントを作成します。Zamがそのページを開くので、そこでユーザー名とパスワードを決めてください。サインイン済みのままここに戻ります。",
    "loginView.continueTo": "{host}に進む",
    "loginView.createAccountOn": "{server}でアカウントを作成",
    "loginView.advancedOptions": "詳細オプション",
    "encryptionSetup.setupTitle": "メッセージを保護",
    "encryptionSetup.setupBody":
        "プライベートなチャットはエンドツーエンド暗号化されています。リカバリーを設定しておくと、この端末を失っても、あとでサインインしたどの端末でも読めます。数秒で終わります。",
    "encryptionSetup.passwordBody":
        "本人確認のため、アカウントのパスワードを入力してください。",
    "encryptionSetup.setUp": "リカバリーを設定",
    "encryptionSetup.later": "あとで",
    "encryptionSetup.saveKeyTitle": "リカバリーキーを保存",
    "encryptionSetup.saveKeyBody":
        "このキーは新しい端末で暗号化メッセージを解錠するためのものです。表示されるのは一度だけです。パスワードマネージャーに保存するか、ダウンロードしてください。失うと、端末を紛失したときにメッセージを失う可能性があります。",
    "encryptionSetup.downloadKey": "ダウンロード",
    "encryptionSetup.keyFileHeader": "{userId}のZamリカバリーキー",
    "encryptionSetup.doneTitle": "設定が完了しました",
    "encryptionSetup.doneBody":
        "この端末で暗号化が設定されました。メッセージと、他の端末の履歴がここで利用できます。",
    "encryptionSetup.confirmTitle": "本人確認",
    "encryptionSetup.confirmBody":
        "このアカウントはすでに暗号化を使用しています。新しい端末を承認すると、暗号化メッセージと履歴を読めるようになります。",
    "encryptionSetup.useAnotherDevice": "別の端末を使用",
    "encryptionSetup.useRecoveryKey": "リカバリーキーを使用",
    "encryptionSetup.verifyInsteadHint":
        "すでにサインイン済みのデバイスからこのデバイスを承認すれば、リカバリーキーは不要です。",
    "encryptionSetup.fromOtherDeviceTimeout":
        "どのデバイスも応答しませんでした。これがすでに使えているデバイスでZamを開いて、もう一度お試しください。",
    "encryptionSetup.fromOtherDeviceNone":
        "問い合わせできる確認済みのデバイスが他にありません。代わりにリカバリーキーを使ってください。",
    "encryptionSetup.fromOtherDeviceWaiting":
        "これがすでに使えているデバイスでZamを開いたままにしてください。キーは自動で送られます。承認は不要です。",
    "encryptionSetup.fromOtherDeviceTitle": "他のデバイスに問い合わせ中",
    "encryptionSetup.fromOtherDevice": "別のデバイスから受け取る",
    "encryptionSetup.anotherDeviceHint":
        "別の端末とは、すでにサインイン済みの端末（スマートフォンのZamやElementアプリなど）です。承認リクエストが表示されます。",
    "encryptionSetup.recoveryKeyHint":
        "リカバリーキーは「EsT」で始まります。暗号化を最初に設定したときに保存したものです。",
    "encryptionSetup.cantConfirm": "リカバリーキーも他の端末も失いましたか？",
    "encryptionSetup.enterKeyTitle": "リカバリーキーを入力",
    "encryptionSetup.enterKeyBody":
        "暗号化の設定時に保存したリカバリーキーを貼り付けてください。スペースは無視されます。",
    "encryptionSetup.enterPassphraseBody":
        "暗号化の設定時に決めたリカバリーパスフレーズを入力してください。",
    "encryptionSetup.back": "戻る",
    "encryptionSetup.connectBackupTitle": "メッセージ履歴を復元",
    "encryptionSetup.connectBackupBody":
        "この端末は検証済みですが、暗号化メッセージのバックアップにまだ接続していません。リカバリーキーを入力して履歴を復元してください。",
    "encryptionSetup.checking": "暗号化を確認しています…",
    "encryptionSetup.tryAgain": "再試行",
    "encryptionSetup.openSecuritySettings": "セキュリティ設定を開く",
    "registration.cancelled": "アカウント作成はキャンセルされました。",
    "registration.noSupportedFlow":
        "このサーバーはZamが完了できない登録手順を要求しています。サーバーのWebサイトでアカウントを作成してみてください。",
    "registration.stageKeptFailing":
        "サーバーが登録手順を繰り返し拒否しました。もう一度お試しください。",
    "registration.userInUse":
        "そのユーザー名は使われています。別の名前をお試しください。",
    "registration.invalidUsername":
        "そのユーザー名は使用できません。小文字、数字、. _ = - / を使ってください。",
    "registration.exclusiveUsername":
        "そのユーザー名はこのサーバーで予約されています。別の名前をお試しください。",
    "registration.weakPassword":
        "パスワードが弱すぎます。より長いものにしてください。",
    "registration.weakPasswordReason": "パスワードが弱すぎます: {reason}",
    "registration.emailInUse":
        "そのメールアドレスは別のアカウントで使用されています。",
    "registration.emailNotAllowed":
        "このサーバーはそのメールアドレスを受け付けません。",
    "registration.rateLimited":
        "試行回数が多すぎます。1分待ってから再度お試しください。",
    "registration.stepNotAccepted":
        "サーバーがその手順を受け付けませんでした。もう一度お試しください。",
    "registration.closed": "このサーバーは新規アカウントを受け付けていません。",
    "registration.invalidToken":
        "その登録トークンは無効です。確認して再度お試しください。",
    "registration.refused": "サーバーがアカウント作成を拒否しました。",
    "registration.refusedReason":
        "サーバーがアカウント作成を拒否しました: {reason}",
    "registration.serverUnreachable":
        "サーバーに接続できませんでした。アドレスと接続を確認してください。",
    "registration.usernameLowercase": "ユーザー名は小文字で入力してください。",
    "registration.usernameCharacters":
        "小文字、数字、. _ = - / のみ使用できます。",
    "registration.usernameHint":
        "ユーザー名を決めてください。この名前で見つけてもらえます。",
    "registration.usernameAvailable": "{userId} は使用できます",
    "registration.yourAddressWillBe": "あなたのアドレスは {userId} になります",
    "registration.confirmPassword": "パスワードの確認",
    "registration.passwordsDontMatch": "パスワードが一致しません。",
    "registration.closedOnServer":
        "{server}は現在、新規アカウントを受け付けていません。別のサーバーを選んで作成してください。",
    "registration.useOtherServer": "代わりに{server}でアカウントを作成",
    "registration.tokenTitle": "登録トークン",
    "registration.tokenBody":
        "{server}は招待制です。サーバー管理者から渡された登録トークンを入力してください。",
    "registration.termsTitle": "サーバーの規約に同意",
    "registration.termsBody":
        "{server}では、アカウント作成前に以下への同意が必要です:",
    "registration.termsAccept": "これらの規約を読み、同意します",
    "registration.emailTitle": "メールアドレスを確認",
    "registration.emailBody":
        "{server}ではアカウント作成にメールアドレスが必要です。確認用のリンクをお送りします。",
    "registration.emailPlaceholder": "you@example.com",
    "registration.sendEmail": "メールを送信",
    "registration.emailSent":
        "{email}にリンクを送信しました。リンクを開いてから、ここに戻って「続行」を押してください。",
    "registration.emailNotConfirmed":
        "メールアドレスがまだ確認されていません。メール内のリンクを開いてから「続行」を押してください。",
    "registration.emailConfirmed": "続行",
    "registration.captchaTitle": "ロボットでないことを確認",
    "registration.captchaBody":
        "{server}ではcaptchaの解答が必要です。サーバーのページで開きます。終わったらここに戻ってください。",
    "registration.fallbackTitle": "あと1ステップ",
    "registration.fallbackBody":
        "{server}のページで最後の手順を完了する必要があります。終わったらここに戻ってください。",
    "registration.openStepPage": "ページを開く",
    "registration.stepDone": "完了しました",
    "memberList.members": "メンバー: {length}",
    "memberList.activeOnly": "アクティブなメンバーのみ表示しています",
    "memberList.creators": "作成者: {length}",
    "memberList.admins": "管理者: {length}",
    "memberList.admin": "管理者",
    "memberList.moderators": "モデレーター: {length}",
    "memberList.defaultRoleMember": "メンバー",
    "memberList.roleSection": "{name}: {length}",
    "messageActionsSheet.thisMessage": "このメッセージを{label}しますか？",
    "messageActionsSheet.messageActions": "メッセージ操作",
    "messageArea.dropToAttach": "ドロップして添付",
    "messageArea.unreadNotifications": "未読の通知",
    "messageArea.encryptionEnabled": "暗号化が有効",
    "messageArea.joiningVoiceCall": "音声通話に参加しています…",
    "messageArea.startVoiceCall": "音声通話を開始",
    "messageArea.showCall": "通話画面を開く",
    "messageArea.searchMessages": "メッセージを検索",
    "messageArea.threads": "スレッド",
    "messageArea.toggleThreadsList": "スレッド一覧の表示切替",
    "messageArea.unreadThreadMentions": "スレッドでの未読メンション",
    "messageArea.unreadThreads": "未読スレッド",
    "messageArea.pinnedMessages": "ピン留めしたメッセージ",
    "messageArea.notificationsInbox": "通知の受信箱",
    "messageArea.mediaAndFiles": "メディアとファイル",
    "messageArea.toggleMemberList": "メンバー一覧の表示切替",
    "messageArea.more": "その他",
    "messageArea.moreRoomOptions": "その他のルームオプション",
    "messageArea.messageTimeline": "メッセージタイムライン",
    "messageArea.welcomeTo": "ようこそ #",
    "messageArea.thisIsTheBeginningOfThe": "ここが #",
    "messageArea.loadingHistory": "過去のメッセージを読み込み中",
    "messageArea.room": "ルームの始まりです。",
    "messageArea.dmStart": "{name} とのダイレクトメッセージの始まりです。",
    "messageArea.newMessages": "新着メッセージ",
    "messageArea.unreadSince":
        "{count, plural, other {{since}以降の新着メッセージ#件}}",
    "messageArea.markAsRead": "既読にする",
    "messageArea.unreadSinceMany": "{since}以降の新着メッセージ{count}件以上",
    "messageArea.unreadMany": "新着メッセージ{count}件以上",
    "messageArea.messageFromABlockedUser":
        "ブロックしたユーザーからのメッセージ",
    "messageArea.thisRoomHasBeenUpgraded":
        "このルームはアップグレードされました",
    "messageArea.goToNewRoom": "新しいルームへ移動",
    "messageArea.joinNewRoom": "新しいルームに参加",
    "messageArea.jumpToPresent": "最新へ移動",
    "messageArea.searchingForMessage": "メッセージを検索しています…",
    "messageArea.viewingMessageContext": "メッセージの前後を表示中",
    "messageArea.returnToLive": "最新に戻る",
    "messageArea.closePanel": "パネルを閉じる",
    "messageArea.someone": "誰か",
    "messageArea.pinnedMessagesCount": "ピン留めしたメッセージ（{count}）",
    "messagesMediaSettings.showJoinEvents": "参加イベントを表示",
    "messagesMediaSettings.showJoinEventsDesc":
        "誰かがルームに参加したとき、タイムラインに1行表示します。",
    "messagesMediaSettings.hideReadOnlyJoins":
        "メッセージを送信できない人の参加を隠す",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "一部の人だけが投稿できるルームでは、その人たちの参加だけを表示します。",
    "messagesMediaSettings.showLeaveEvents": "退出イベントを表示",
    "messagesMediaSettings.showLeaveEventsDesc":
        "誰かが退出、キック、またはBANされたとき1行表示します。",
    "membershipLine.joined": "がルームに参加しました",
    "membershipLine.left": "がルームから退出しました",
    "membershipLine.kicked": "{actor} によって退室させられました",
    "membershipLine.banned": "{actor} によってBANされました",
    "membershipLine.reason": "理由: {reason}",
    "messagesMediaSettings.pingOnReply": "返信時に通知",
    "messagesMediaSettings.pingOnReplyDescription":
        "返信で相手に通知します。返信ごとに変更できます。",
    "messageInput.pingOn": "@ オン",
    "messageInput.pingOff": "@ オフ",
    "messageInput.pingOnTitle": "投稿者に通知する",
    "messageInput.pingOffTitle": "投稿者に通知しない",
    "messageInput.replyingTo": "{replyTargetName}に返信",
    "messageInput.cancelReplyEsc": "返信をキャンセル（Esc）",
    "messageInput.editingMessage": "メッセージを編集中",
    "messageInput.cancelEditEsc": "編集をキャンセル（Esc）",
    "messageInput.editFailed": "編集を保存できませんでした",
    "messageInput.editAttachment": "添付ファイルを編集",
    "messageInput.editAttachment2": "添付ファイル{name}を編集",
    "messageInput.custom": "カスタム",
    "messageInput.yourEmotes": "あなたのエモート",
    "messageInput.yourNextMessageWillStartA": "次のメッセージは",
    "messageInput.thread": "スレッド",
    "messageInput.cancelThreadCreation": "スレッド作成をキャンセル",
    "messageInput.favouriteGifs": "お気に入りのGIF",
    "messageInput.sendMessage": "メッセージを送信",
    "messageInput.isTyping": "{value}が入力中…",
    "messageInput.andAreTyping": "{value}と{value2}が入力中…",
    "messageInput.andAreTyping2": "{value}、{value2}、{value3}が入力中…",
    "messageInput.severalPeopleAreTyping": "複数の人が入力中…",
    "messageInput.noPermissionToSend":
        "ここでメッセージを送信する権限がありません",
    "messageInput.selectARoomToStartChatting": "ルームを選んでチャットを開始",
    "messageInput.replyInThread": "スレッドで返信...",
    "messageInput.replyTo": "{replyTargetName}に返信...",
    "messageInput.message": "メッセージ {roomName}",
    "messageInput.isNotAValidUser": "「{token}」は有効なユーザーではありません",
    "messageInput.noRoomSelected": "ルームが選択されていません",
    "messageInput.isNotInThisRoom": "{userId}はこのルームにいません",
    "messageInput.youDonTHavePermissionTo":
        "このルームの権限レベルを変更する権限がありません",
    "messageInput.unhandledCommand": "未対応のコマンド: /{name}",
    "messageInput.commandFailed": "コマンドに失敗しました",
    "messageInput.failedToSend": "送信に失敗しました",
    "messageInput.unknownCommandEnterAgain":
        "不明なコマンド: /{unknown}。もう一度 Enter を押すとメッセージとして送信します。",
    "messageInput.unknownCommandTapAgain":
        "不明なコマンド: /{unknown}。もう一度送信をタップするとメッセージとして送信します。",
    "messageInput.sedNoMessage": "ここで編集できるメッセージがありません",
    "messageInput.sedNoMatch":
        "「{pattern}」は直前のメッセージに含まれていません",
    "messageInput.sedEmpty": "直前のメッセージが空になってしまいます",
    "messageInput.sedFailed": "直前のメッセージを編集できませんでした",
    "messageInput.sendingAttachments":
        "{count, plural, other {#件の添付ファイルを送信中…}}",
    "messageInput.cancelSendingAttachments": "送信をキャンセル",
    "attachmentSend.failedIn":
        "{room} への添付ファイルは送信されませんでした。そのチャットの入力欄に戻しました。",
    "messageItem.viewProfile": "プロフィールを表示",
    "messageItem.jumpToTheRepliedToMessage": "返信元のメッセージへ移動:",
    "messageItem.originalMessageNotLoaded":
        "元のメッセージが読み込まれていません",
    "messageItem.originalMessageDeleted": "元のメッセージは削除されました",
    "messageItem.originalMessageUnavailable": "元のメッセージは利用できません",
    "messageItem.replyPreviewSticker": "ステッカー",
    "messageItem.forwarded": "転送済み",
    "messageItem.forwardedFrom": "{name} から転送",
    "messageItem.forwardedEmoteActor": "送信者",
    "messageItem.requestKeys": "鍵をリクエスト",
    "messageItem.keysRequested": "鍵をリクエストしました",
    "messageItem.requestKeysHelp":
        "再試行し、鍵のバックアップを確認し、送信者のセッションにこのメッセージの鍵を求めます",
    "messageItem.replyPreviewPoll": "投票",
    "messageItem.replyPreviewImage": "画像",
    "messageItem.replyPreviewVideo": "動画",
    "messageItem.replyPreviewAudio": "音声",
    "messageItem.replyPreviewFile": "ファイル",
    "messageItem.replyPreviewGallery": "{n, plural, other {#件の添付ファイル}}",
    "messageItem.galleryLabel": "ギャラリー、{n, plural, other {#件}}",
    "messageItem.galleryOpenItem": "{name}を開く",
    "messageItem.galleryDownload": "{name}をダウンロード",
    "messageItem.galleryEmpty": "空のギャラリー",
    "messageItem.edited": "（編集済み）",
    "messageItem.messageLoading": "メッセージを読み込み中",
    "codeBlock.showMore": "もっと見る",
    "codeBlock.showLess": "折りたたむ",
    "messageItem.decryptingImage": "画像を復号しています...",
    "messageItem.couldnTDecryptImage": "画像を復号できませんでした",
    "messageItem.imageUnavailable": "[画像は利用できません]",
    "messageItem.imageLoadFailed": "画像を読み込めませんでした",
    "messageItem.largeImage": "大きすぎてプレビューできません。",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "それでも開く",
    "messageItem.spoiler": "ネタバレ",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "GIFを開く",
    "messageItem.revealSpoiler": "ネタバレを表示",
    "messageItem.decryptingVideo": "動画を復号しています...",
    "messageItem.couldnTDecryptVideo": "動画を復号できませんでした",
    "messageItem.couldnTDownloadVideo": "動画をダウンロードできませんでした",
    "messageItem.couldnTDownloadImage": "画像をダウンロードできませんでした",
    "messageItem.mediaTooLargeForServer":
        "サーバーで取得できるサイズを超えています（{size}、上限 {limit}）",
    "messageItem.video": "動画",
    "messageItem.canTBePlayedHere": "ここでは再生できません",
    "messageItem.playbackFailedClickToRetry":
        "再生に失敗しました · クリックで再試行",
    "messageItem.clickToPlay": "{videoDuration} · クリックで再生",
    "messageItem.clickToPlay2": "クリックで再生",
    "messageItem.audio": "音声",
    "messageItem.kb": "{toFixed} KB",
    "messageItem.mb": "{toFixed} MB",
    "mediaProgress.ofTotal": "{loaded} / {total}",
    "messageItem.fileAttachment": "添付ファイル",
    "messageItem.download": "ダウンロード",
    "messageItem.openThread": "スレッドを開く",
    "messageItem.failedToSend": "送信に失敗しました。",
    "sendError.blockedByEarlier":
        "未送信：このルームで以前のメッセージの送信に失敗しました。メッセージは順番に送信されるため、先に失敗したメッセージを再試行するか削除してください。",
    "sendError.retryAll": "すべて再試行",
    "sendError.retryAllFailed":
        "失敗したメッセージを再送できませんでした。接続を確認して、もう一度お試しください。",
    "messageItem.waitingOnEarlier":
        "未送信：以前の失敗したメッセージを待っています。",
    "sendError.blockedByPolicyServer":
        "このルームのポリシーサーバーによりブロックされました",
    "sendError.blockedByPolicyServerReason":
        "このルームのポリシーサーバーによりブロックされました：{reason}",
    "messageItem.retrying": "再試行しています…",
    "messageItem.showWhoReadThisMessage": "このメッセージを読んだ人を表示",
    "messageItem.readThis": "{count, plural, other {#人が読んでいます}}",
    "messageItem.readBy": "既読",
    "messageItem.messageActions": "メッセージ操作",
    "messageItem.editMessage": "メッセージを編集",
    "messageItem.delete": "削除しますか？",
    "messageItem.yesDeleteMessage": "はい、メッセージを削除",
    "messageItem.yes": "はい",
    "messageItem.noKeepMessage": "いいえ、メッセージを残す",
    "messageItem.no": "いいえ",
    "messageItem.deleteMessage": "メッセージを削除",
    "messageItem.unpinMessage": "ピン留めを解除",
    "messageItem.pinMessage": "ピン留め",
    "messageItem.addReaction": "リアクションを追加",
    "messageItem.quickReact": "クイックリアクション",
    "messageItem.reactWith": "{emoji} でリアクション",
    "messageItem.couldnTAddReaction": "リアクションを追加できませんでした。",
    "messageItem.reply": "返信",
    "messageItem.replyInThread": "スレッドで返信",
    "messageItem.forwardMessage": "メッセージを転送",
    "messageItem.moreActions": "その他の操作",
    "messageItem.linkCopied": "リンクをコピーしました！",
    "messageItem.copyMessageLink": "メッセージのリンクをコピー",
    "messageItem.linkCopied2": "リンクをコピーしました",
    "messageItem.couldnTDeleteTheMessage": "メッセージを削除できませんでした",
    "messageItem.couldnTCopyTheMessageLink":
        "メッセージのリンクをコピーできませんでした",
    "messageItem.failedToUnpinMessage": "ピン留めの解除に失敗しました",
    "messageItem.failedToPinMessage": "ピン留めに失敗しました",
    "messageItem.couldNotOpenTheMatrixLink": "Matrixのリンクを開けませんでした",
    "messageItem.viewSource": "ソースを表示",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "メッセージのソース",
    "viewSource.decrypted": "復号されたイベント",
    "viewSource.encrypted": "元のイベント（暗号化済み）",
    "viewSource.copied": "コピーしました",

    "messageRedactAction.removeMessage": "メッセージを削除",
    "messageRedactAction.removeThisMessage": "このメッセージを削除しますか？",
    "messageRedactAction.removing": "削除しています…",
    "messageRedactAction.failedToRemoveMessage":
        "メッセージの削除に失敗しました",
    "messageReportAction.reportMessage": "メッセージを報告",
    "messageReportAction.reportSent": "報告を送信しました",
    "messageReportAction.whyAreYouReportingThisMessage":
        "このメッセージを報告する理由は何ですか？",
    "messageReportAction.markAsExtremelyOffensive": "極めて攻撃的としてマーク",
    "messageReportAction.reporting": "報告しています…",
    "messageReportAction.report": "報告",
    "messageSearchPanel.searchMessages": "メッセージを検索",
    "messageSearchPanel.thisRoom": "このルーム",
    "messageSearchPanel.allRooms": "すべてのルーム",
    "messageSearchPanel.searchSpace": "{name} を検索",
    "messageSearchPanel.searchTryFromOrHasImage":
        "検索 (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "このルームのメッセージを検索します。",
    "messageSearchPanel.searchForMessagesAllRooms":
        "すべてのルームからメッセージを検索します。",
    "messageSearchPanel.thisSpace": "このスペース",
    "messageSearchPanel.thisSpaceTitle": "スペース：{name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "{name} のすべてのルームでメッセージを検索します。",
    "messageSearchPanel.dateToday": "今日",
    "messageSearchPanel.dateYesterday": "昨日",
    "messageSearchPanel.dateWeekAgo": "7日前",
    "messageSearchPanel.dateMonthAgo": "30日前",
    "messageSearchPanel.dateThisMonth": "今月",
    "messageSearchPanel.dateThisYear": "今年",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "これまでに読み込んだ結果には一致がありません。",
    "messageSearchPanel.noResultsFor": "「{searched}」の結果はありません。",
    "messageSearchPanel.searchFailed": "検索に失敗しました",
    "messageSearchPanel.jumpFailed":
        "サーバーでそのメッセージを見つけられませんでした。",
    "messageSearchPanel.resultCount": "{count, plural, other {#件の結果}}",
    "messagesMediaSettings.messages": "メッセージ",
    "messagesMediaSettings.writing": "入力",
    "messagesMediaSettings.previews": "プレビュー",
    "messagesMediaSettings.viewingMedia": "メディアの表示",
    "messagesMediaSettings.sendingMedia": "メディアの送信",
    "messagesMediaSettings.emojiReactions": "絵文字とリアクション",
    "messagesMediaSettings.showMatrixIds": "Matrix IDを表示",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "表示名の代わりに @user:server",
    "messagesMediaSettings.readReceiptAvatars": "既読のアバター",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "既読した人を表示。あなたの既読は相手に見えます。",
    "messagesMediaSettings.holdToOpenMessageMenu":
        "長押しでメッセージメニューを開く",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "タッチ画面用。オフの場合はタップで開きます。",
    "messagesMediaSettings.checkSpelling": "スペルチェック",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "この端末の自動修正も切り替えます",
    "messagesMediaSettings.linkPreviews": "リンクプレビュー",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "オフの場合、ホームサーバーはリンク先を取得しません",
    "messagesMediaSettings.sendLinkPreviews":
        "送信するメッセージにリンクプレビューを添付",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "デスクトップと Android のアプリでは、リンク先に IP が伝わります",
    "messagesMediaSettings.autoplayGifVideos": "GIF動画を自動再生",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "オフの場合はタップで再生",
    "messagesMediaSettings.pauseVideosOffScreen": "画面外の動画を一時停止",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "バッテリーを節約。再開は手動です。",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "より速くストリーミングできる動画を送信",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "MP4 をダウンロード中に再生可能に。画質は同じです。",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "より早く表示される写真を送信",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "JPEG が読み込みながら鮮明に。画質は同じです。",
    "messagesMediaSettings.removeLocationAndMetadata":
        "アップロードから位置情報などのメタデータを削除",
    "messagesMediaSettings.stripMetadataDescription":
        "GPS の位置情報、カメラ情報などの隠れたデータ",
    "messagesMediaSettings.stripMetadataWarning":
        "警告: これをオフにすると、送信するファイルから撮影場所などの個人情報が漏れる可能性があります。",
    "messagesMediaSettings.hideEmojiCodes": "絵文字のコードを隠す",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "入力欄でカスタム絵文字の画像だけを表示し、:コード: は表示しません",
    "messagesMediaSettings.hideRecentEmoji":
        "最近使った絵文字のセクションを非表示",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "絵文字ピッカーの一番上",
    "messagesMediaSettings.recentEmojiCount": "表示する最近使った絵文字の数",
    "messagesMediaSettings.recentEmojiCountDescription":
        "絵文字ピッカーの一番上",
    "messagesMediaSettings.quickReactions": "クイックリアクション",
    "messagesMediaSettings.quickReactionsDescription":
        "最近使った絵文字をメッセージメニューに表示",
    "messagesMediaSettings.quickReactionsOff": "オフ",
    "messagesMediaSettings.randomizeFileNames": "ファイル名をランダム化",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "ランダムな英数字にします。拡張子は残ります。",
    "messagesMediaSettings.sendGifsAsGifv": "GIFをGIF動画として送信",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "大幅に小さくなります。通常の動画として表示するアプリもあります。",
    "messagesMediaSettings.discordImportTitle":
        "Discordからお気に入りをインポート",
    "messagesMediaSettings.discordImportDescription":
        "Discord アプリから。アップロードされた GIF には更新サービスが必要です。",
    "messagesMediaSettings.discordImportButton": "インポート",
    "messagesMediaSettings.discordImportBusy": "リンクを確認しています...",
    "messagesMediaSettings.discordImportChecking":
        "リンクを確認しています... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, other {GIFを#件インポートしました。}}",
    "messagesMediaSettings.discordImportSkipped":
        "Discordにアップロードされた{discord}件と、壊れたリンク{broken}件をスキップしました。",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, other {#件のGIFはすでにお気に入りに登録されています。}}",
    "messagesMediaSettings.discordImportNotFound":
        "このコンピュータでDiscordデスクトップアプリのデータが見つかりませんでした。",
    "messagesMediaSettings.discordImportNoneImportable":
        "インポートできるGIFはありませんでした。",
    "messagesMediaSettings.discordImportFailed":
        "Discordからお気に入りをインポートできませんでした。",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, other {DiscordにアップロードされたGIFを#件コピーできませんでした。}}",
    "messagesMediaSettings.discordRefreshServiceTitle": "Discord更新サービス",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "DiscordにアップロードされたGIFへのリンクは期限切れになります。これらも取り込むには、ご自身で運用している更新サービスのアドレスを入力してください(Zamのソースコードにある services/discord-refresh-proxy)。GIFはお使いのホームサーバーにアップロードされます。",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "DiscordにアップロードされたGIFへのリンクは期限切れになります。Zamは更新サービスを通じてリンクを更新し、GIFをお使いのホームサーバーにアップロードします。組み込みのサービスを使うには空欄のままにし、ご自身で運用しているサービスを使うにはそのアドレスを入力してください(Zamのソースコードにある services/discord-refresh-proxy)。",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "自分の更新サービスを使う",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "https:// のアドレスを入力してください(http:// はこのコンピュータでのみ使用できます)。",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Discord更新サービスに接続できませんでした。",
    "messagesMediaSettings.discordRefreshRateLimited":
        "Discord更新サービスはレート制限されています。しばらくしてから再試行してください。",
    "messagesMediaSettings.discordRefreshHttpError":
        "Discord更新サービスがエラーを返しました({status})。",
    "messagesMediaSettings.discordRefreshForbidden":
        "Discord更新サービスがこのアプリのキーを拒否しました。",
    "messagesMediaSettings.discordRefreshBadResponse":
        "Discord更新サービスから、Zamが読み取れない応答が返されました。",
    "messagesMediaSettings.defaultTab": "既定のタブ",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "GIFピッカーが開くタブです。",
    "messagesMediaSettings.defaultGifTab": "既定のGIFタブ",
    "messagesMediaSettings.favourites": "お気に入り",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "サウンドバンク",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "MIDIの添付ファイルを再生するときに使う楽器音です。",
    "midiSoundBank.system": "システム",
    "midiSoundBank.included": "同梱",
    "midiSoundBank.custom": "カスタム",
    "midiSoundBank.noSystemSoundBankFound":
        "この端末にシステムのサウンドバンクが見つからないため、同梱のものを使用します。",
    "midiSoundBank.chooseFile": "ファイルを選択",
    "midiSoundBank.chooseAnotherFile": "別のファイルを選択",
    "midiSoundBank.saving": "保存しています…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "カスタム: SF2、SF3、DLSファイル（最大256 MB）をこの端末に保存します。",
    "midiSoundBank.useAnSf2Sf3OrDls": "SF2、SF3、DLSファイルを使用します。",
    "midiSoundBank.thatFileIsEmpty": "そのファイルは空です。",
    "midiSoundBank.fileIsTooLarge":
        "そのファイルは大きすぎます（最大256 MB）。",
    "midiSoundBank.notASoundBank":
        "そのファイルはサウンドバンクではありません。",
    "midiSoundBank.couldNotSave":
        "サウンドバンクをこの端末に保存できませんでした（ストレージが満杯かもしれません）。",
    "modalDialog.fixture.fixtureDialog": "フィクスチャダイアログ",
    "pushRoute.title": "プッシュの経路",
    "pushRoute.intro":
        "プッシュにメッセージの本文は含まれません。含まれるのは、ルームとメッセージの ID、未読数、アカウントを示すランダムなタグです。本文はその後 Zam がホームサーバーから取得します。経路によって、これらを読める相手が変わります。",
    "pushRoute.auto": "自動",
    "pushRoute.autoHint":
        "ホームサーバーが対応していて正常に動作すれば直接送信します。それ以外は、プッシュサーバー自身の Matrix ゲートウェイがあればそれを、なければ中継を使います。",
    "pushRoute.autoHintBrowser":
        "ホームサーバーが対応していて正常に動作すれば直接送信します。それ以外は中継を使います。",
    "pushRoute.direct": "直接（暗号化）",
    "pushRoute.directHint":
        "ホームサーバー → プッシュサーバー → この端末。途中では誰も読めません。プッシュサーバーにわかるのは、送信時刻とサイズだけです。",
    "pushRoute.directUnsupported":
        "ホームサーバーが対応していません（MSC4174）。",
    "pushRoute.directMixed":
        "ここでは使えません。アカウントが別々のホームサーバーにあり、ブラウザーは 1 つの送信元からしかプッシュを受け取れません。",
    "pushRoute.relay": "中継（暗号化）",
    "pushRoute.relayHint":
        "ホームサーバー → 中継 → プッシュサーバー → この端末。中継（{host}）は読むことができます。プッシュサーバーにわかるのは、送信時刻とサイズだけです。",
    "pushRoute.gateway": "Matrix ゲートウェイ（暗号化なし）",
    "pushRoute.gatewayHint":
        "ホームサーバー → ゲートウェイ → プッシュサーバー → この端末。ゲートウェイとプッシュサーバーの両方が読めます。自身がゲートウェイを兼ねるプッシュサーバーもあり、それ以外は公開の {host} を使います。",
    "pushRoute.inUse": "使用中の経路",
    "pushRoute.encryptedFull":
        "暗号化されています。途中のサーバーはプッシュを読めません。",
    "pushRoute.encryptedPartial":
        "暗号化されていますが、中継はプッシュを読めます。",
    "pushRoute.encryptedNone":
        "暗号化されていません。途中のすべてのサーバーがプッシュを読めます。",
    "pushRoute.hopEncrypted": "プッシュを読めません",
    "pushRoute.hopNotEncrypted": "プッシュを読めます",
    "pushRoute.hopServer": "ホームサーバー",
    "pushRoute.hopRelay": "中継",
    "pushRoute.hopGateway": "Matrix ゲートウェイ",
    "pushRoute.hopPush": "プッシュサーバー",
    "pushRoute.hopDevice": "この端末",
    "pushRoute.seesServer": "プッシュの送信元で、内容を知っています",
    "pushRoute.seesDevice": "プッシュを開きます",
    "pushRoute.seesIds": "ID、未読数、タグがわかります",
    "pushRoute.seesSealed": "送信時刻とサイズだけがわかります",
    "pushRoute.confirming":
        "ホームサーバーからのテストプッシュを待っています。最大 1 分かかります。",
    "pushRoute.unconfirmed":
        "ホームサーバーのテストプッシュが届きませんでした。この経路では通知が届かない可能性があります。別の経路を選んでください。",
    "pushRoute.unconfirmedAuto":
        "ホームサーバーは直接送信に対応していますが、テストプッシュが届きませんでした。別の経路を使い、1 日後に再試行します。",
    "pushRoute.unsupported":
        "この端末にはプッシュが届きません。この経路では送信できないため、別の経路を選んでください。",
    "pushRoute.shell":
        "この端末にはプッシュが届きません。インストール済みのアプリが古く、復号できません。更新するか、別の経路を選んでください。",
    "pushRoute.autoHintFcm":
        "ホームサーバーが対応していて正常に動作すれば直接送信します。それ以外は中継を使います。暗号化されたプッシュがこの端末に遅れずに届かない場合は、Google の通常のプッシュを使います。",
    "pushRoute.fcm": "Google（Firebase、暗号化なし）",
    "pushRoute.fcmHint":
        "ホームサーバー → 中継 → Google → この端末。中継（{host}）と Google の両方が読めます。",
    "pushRoute.slow":
        "中継は暗号化されたプッシュを緊急として送信しないため、端末のスリープ中は遅れて届くことがあります。その場合は別の経路を選んでください。",
    "pushRoute.slowDirect":
        "ホームサーバーが直接プッシュを緊急として送信しないため、この端末のスリープ中は届くのが遅れることがあります。「自動」では代わりに中継を使います。",
    "pushRoute.lost":
        "中継からの暗号化されたテストプッシュが届きませんでした。この経路では通知が届かない可能性があります。別の経路を選んでください。",
    "pushRoute.noAddress":
        "Google から暗号化プッシュ用のアドレスを取得できなかったため、この経路ではプッシュが届きません。別の経路を選んでください。",
    "pushRoute.plain":
        "暗号化されたプッシュがこの端末に遅れずに届かないため、暗号化されない Google の通常のプッシュを使います。後で再試行します。",
    "pushRoute.switchFailed": "プッシュの経路を変更できませんでした",
    "notificationSettings.thisDevice": "この端末",
    "notificationSettings.systemPermission": "システムの権限",
    "notificationSettings.pushNotifications": "プッシュ通知",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "システム設定で権限がブロックされています",
    "notificationSettings.notificationsAreNotSupportedHere":
        "ここでは通知はサポートされていません",
    "notificationSettings.allowThisAppToSendNotifications":
        "このアプリに通知の送信を許可",
    "notificationSettings.requesting": "要求しています…",
    "notificationSettings.blocked": "ブロック済み",
    "notificationSettings.unavailable": "利用不可",
    "notificationSettings.enable": "有効化",
    "notificationSettings.pushService": "プッシュサービス",
    "notificationSettings.test": "テスト通知",
    "notificationSettings.testHint":
        "今すぐ通知を 1 件表示し、システムが Zam の通知を許可しているか確認します。",
    "notificationSettings.testPopUpsOff":
        "ポップアップ通知が「なし」に設定されているため、メッセージの通知は表示されません。",
    "notificationSettings.testSend": "送信",
    "notificationSettings.testBody": "Zam の通知は正常に動作しています。",
    "notificationSettings.testFailed":
        "システムが通知を表示しませんでした ({reason})。",
    "notificationSettings.desktopPush": "Zam を閉じているときも通知する",
    "notificationSettings.desktopPushHint":
        "プッシュが届くと Zam がバックグラウンドで起動して通知を表示し、その後終了します。メッセージは UnifiedPush サービスを経由します。",
    "notificationSettings.desktopPushNoDistributor":
        "UnifiedPush サービスが見つかりません。KDE では KUnifiedPush をインストールし、システム設定でプッシュサーバーを選んでください。",
    "notificationSettings.desktopPushActionRequired":
        "UnifiedPush サービスにプッシュサーバーが設定されていません。KDE ではシステム設定で選んでから、もう一度オンにしてください。",
    "notificationSettings.desktopPushFailed":
        "UnifiedPush サービスに登録を拒否されました。オフにしてからオンにすると再試行します。",
    "notificationSettings.desktopPushWaiting":
        "UnifiedPush サービスを待っています…",
    "notificationSettings.desktopPushHintWindows":
        "プッシュが届くと Zam がバックグラウンドで起動して通知を表示し、その後終了します。プッシュは Microsoft を経由しますが、メッセージの本文は含まれません。",
    "notificationSettings.desktopPushActiveWindows":
        "オンです。メッセージが届くと Windows が Zam を起動します。",
    "notificationSettings.desktopPushFailedWindows":
        "Windows に登録できませんでした。接続を確認し、オフにしてからオンにすると再試行します。",
    "notificationSettings.pushServiceLabel": "配信経路",
    "notificationSettings.pushServiceDescription":
        "アプリを閉じているときに使用。UnifiedPush は Google 不要です。",
    "notificationSettings.pushServiceAutomatic": "自動",
    "notificationSettings.pushServiceFcm": "Google（Firebase）",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google（Firebase）、ここでは利用不可",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "UnifiedPushの配信アプリがインストールされていません。Googleのサービスなしで通知を受けるには、ntfyなどをインストールしてください。",
    "notificationSettings.pushServiceActiveFcm":
        "現在Google（Firebase）を使用しています。",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "現在UnifiedPush（{label}）を使用しています。",
    "notificationSettings.pushServiceActiveNone":
        "有効なプッシュサービスがないため、通知はアプリを開いている間だけ届きます。",
    "notificationSettings.pushServiceSwitchFailed":
        "プッシュサービスを切り替えられませんでした",
    "notificationSettings.sound": "サウンド",
    "notificationSettings.notificationSound": "通知音",
    "notificationSettings.playASoundForLoudNotifications":
        "大きな通知で音を鳴らす",
    "notificationSettings.desktopAlerts": "デスクトップのアラート",
    "notificationSettings.taskbarFlash": "タスクバーの点滅",
    "notificationSettings.popUps": "ポップアップ",
    "notificationSettings.popUpNotifications": "ポップアップ通知",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "Zam がバックグラウンドのとき",
    "notificationSettings.multipleDevices": "複数のデバイス",
    "notificationSettings.quietOnMyOtherDevices": "他のデバイスでは静かに",
    "notificationSettings.whileYouReActivelyUsingOne":
        "使用中の端末がこの時間操作されなくなるまで",
    "notificationSettings.custom": "カスタム…",
    "notificationSettings.customQuietDurationInMinutes":
        "カスタムの静穏時間（分）",
    "notificationSettings.minutesMax": "分（最大 {MAX_CUSTOM_GRACE_MINUTES}）",
    "notificationSettings.couldnTSaveToYourAccount":
        "アカウントに保存できませんでした。他の端末は古い設定のままかもしれません。接続を確認して再度お試しください。",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "他端末の静穏設定の保存を再試行",
    "notificationSettings.retrying": "再試行しています…",
    "notificationSettings.notificationRules": "通知ルール",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "大 = 音ありで通知 · 静か = 音なしで通知 · オフ = 通知しない",
    "notificationSettings.ruleLevelLoud": "大",
    "notificationSettings.ruleLevelSilent": "静か",
    "notificationSettings.ruleLevelOff": "オフ",
    "notificationSettings.keywordHighlights": "キーワードのハイライト",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "メッセージに特定の単語やフレーズが含まれるときに通知します。照合は大文字小文字を区別しません。",
    "notificationSettings.and": "と",
    "notificationSettings.areWildcards": "はワイルドカードです。",
    "notificationSettings.addAKeyword": "キーワードを追加…",
    "notificationSettings.newKeyword": "新しいキーワード",
    "notificationSettings.noKeywordRulesYet":
        "キーワードルールはまだありません。",
    "notificationSettings.behaviorFor": "{pattern}の動作",
    "notificationSettings.enable2": "{pattern}を有効化",
    "notificationSettings.loudOnly": "大のみ",
    "notificationSettings.onlyNotificationsThatMakeASound": "音が鳴る通知のみ",
    "notificationSettings.silentAndLoud": "静かと大",
    "notificationSettings.everyNotificationLoudOrSilent":
        "すべての通知（大または静か）",
    "notificationSettings.none": "なし",
    "notificationSettings.neverAlertOnThisDevice": "この端末では通知しない",
    "notificationSettings.couldNotSaveNotificationSetting":
        "通知設定を保存できませんでした",
    "notificationSettings.highlightSound": "ハイライト + 音",
    "notificationSettings.notifyWithAHighlightAndSound": "ハイライトと音で通知",
    "notificationSettings.highlight": "ハイライト",
    "notificationSettings.notifyWithAHighlight": "ハイライトで通知",
    "notificationSettings.notify": "通知",
    "notificationSettings.notifyWithoutAHighlight": "ハイライトなしで通知",
    "notificationSettings.failedToAddKeyword":
        "キーワードを追加できませんでした",
    "notificationSettings.failedToUpdateKeyword":
        "キーワードを更新できませんでした",
    "notificationSettings.failedToDeleteKeyword":
        "キーワードを削除できませんでした",
    "notificationSettings.accountNotificationsOff":
        "このアカウントの通知はオフです",
    "notificationSettings.accountNotificationsOffDetail":
        "サーバー側でオフのため、どの端末にも通知されません",
    "notificationSettings.accountNotifications": "このアカウントの通知",
    "notificationSettings.accountNotificationsDetail": "すべての端末が対象",
    "notificationSettings.thisDeviceNotifications": "このデバイスの通知",
    "notificationSettings.thisDeviceNotificationsDetail":
        "ポップアップ、音、プッシュ。他の端末は通知し続けます。",
    "notificationSettings.couldNotUpdateNotifications":
        "通知設定を更新できませんでした",
    "notificationSettings.turnOn": "オンにする",
    "notificationSettings.couldNotTurnOnNotifications":
        "通知をオンにできませんでした",
    "notificationSettings.iosPushTitle": "iOSプッシュ通知",
    "notificationSettings.iosPushModeLabel": "プッシュ中継",
    "notificationSettings.iosPushModeDescription":
        "サイドロードされたiOSビルドは、外部の中継アプリまたはコンパニオンWebアプリを介して通知を受け取ります。",
    "notificationSettings.iosPushModeOff": "オフ",
    "notificationSettings.iosPushModeBark": "Bark (通話の着信に推奨)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "コンパニオン プッシュ PWA (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "BarkプッシュURL",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "App StoreからBarkをインストールし、BarkサーバーのURLとデバイスキーをここに貼り付けてください。",
    "notificationSettings.iosPushNtfyUrlLabel": "ntfyトピックURL",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "App Storeからntfyをインストールし、推測されにくいトピックを購読して、その完全なURLをここに貼り付けてください。",
    "notificationSettings.iosPushNtfyTokenLabel": "アクセストークン (任意)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "保存して登録",
    "notificationSettings.iosPushSaving": "保存中...",
    "notificationSettings.iosPushSaved": "プッシュ中継が登録されました。",
    "notificationSettings.iosPushInvalidBarkUrl":
        "デバイスキーを含む有効なhttps:// Bark URLを入力してください。",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "有効なhttps:// ntfyトピックURLを入力してください。",
    "notificationSettings.iosPushInvalidNtfyToken":
        "アクセストークンに改行を含めることはできません。",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "暗号化されていないメッセージの詳細をプッシュ中継経由で送信",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "名前と暗号化されていない本文がゲートウェイを通ります",
    "notificationSettings.iosPushSendUnencryptedWarning":
        "プライバシーに関する警告: これを有効にすると、暗号化されていないルームの送信者名、ルーム名、メッセージテキストがSygnalプッシュゲートウェイ、Bark/ntfy、Apple APNsを経由して送信されます。暗号化されたルームは引き続き送信者とルームのメタデータのみを公開し、「暗号化されたメッセージ」と表示します。プッシュをイベントIDのみに保つには、これをオフのままにしてください。",
    "notificationSettings.iosPushPwaDescription":
        "Web Push経由で、送信者とメッセージのプレビューを含むエンドツーエンド暗号化された通知を受信します。このリンクをSafariで開き、[共有]をタップしてから[ホーム画面に追加]をタップし、ホーム画面からZam Pushを開いてサインイン、暗号化の検証、プッシュ通知の有効化を行ってください。",
    "notificationSettings.iosPushPwaOpenSafari": "セットアップリンクを開く",
    "notificationSettings.iosPushPwaCopyLink": "リンクをコピー",
    "notificationSettings.iosPushPwaCopied": "リンクをコピーしました",
    "notificationSettings.iosPushActiveBark":
        "有効: Bark中継が登録されています。",
    "notificationSettings.iosPushActiveNtfy":
        "有効: ntfy中継が登録されています。",
    "notificationSettings.iosPushActivePwa":
        "有効: コンパニオン プッシュ PWAによって管理されています。",
    "notificationSettings.iosPushActiveOff":
        "このiOSデバイスではプッシュ通知がオフになっています。",
    "notificationsPanel.clearAll": "すべて消去",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "サーバーの通知を更新できませんでした。タップで再試行。",
    "notificationsPanel.noNotifications": "通知はありません。",
    "notificationsPanel.jumpToMessage": "メッセージへ移動:",
    "notificationsPanel.message": "（メッセージ）",
    "notificationsPanel.invitedYouTo": "{roomName}に招待しました",
    "notificationsPanel.unread": "未読",
    "outboxStrip.queued": "送信待ち",
    "outboxStrip.sending": "送信中…",
    "outboxStrip.failed": "失敗",
    "outboxStrip.sendNow": "今すぐ送信",
    "ownStatusEditor.pickAStatusEmoji": "ステータス絵文字を選択",
    "ownStatusEditor.whatSHappening": "いまどうしてる？",
    "ownStatusEditor.statusText": "ステータステキスト",
    "ownStatusEditor.clearStatus": "ステータスをクリア",
    "ownStatusEditor.couldNotSaveStatus": "ステータスを保存できませんでした",
    "pinnedMessagesPanel.pinnedMessages": "ピン留めしたメッセージ",
    "pinnedMessagesPanel.noPinnedMessages":
        "ピン留めしたメッセージはありません。",
    "pinnedMessagesPanel.jump": "移動",
    "pinnedMessagesPanel.unpin": "ピン留めを解除",
    "pluginPopoverHost.plugin": "プラグイン",
    "pluginSettingsForm.backToPlugins": "プラグイン一覧に戻る",
    "pluginSettingsForm.settings": "{pluginName}の設定",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "このプラグインに設定はありません。",
    "pluginSettingsForm.moveUp": "上へ移動",
    "pluginSettingsForm.moveDown": "下へ移動",
    "pluginSettingsForm.removeRow": "行を削除",
    "pluginsSettings.back": "← 戻る",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "有効なプラグインとその設定をMatrixアカウントに同期します（オフなら端末ごと）。取り込み時は、実行前に変更内容が表示されます。",
    "pluginsSettings.pushToAccount": "アカウントへ書き出し",
    "pluginsSettings.pullFromAccount": "アカウントから取り込み",
    "pluginsSettings.thisPullWill": "この取り込みで行うこと:",
    "pluginsSettings.addRepos": "リポジトリを追加: {join}",
    "pluginsSettings.installFromRepos": "リポジトリからインストール: {join}",
    "pluginsSettings.couldNotInstall":
        "適用しましたが、次のプラグインはインストールできませんでした: {join}",
    "pluginsSettings.enable": "有効化: {join}",
    "pluginsSettings.disable": "無効化: {join}",
    "pluginsSettings.updateSettingsFor": "設定を更新: {join}",
    "pluginsSettings.setAutoUpdate": "自動更新を設定: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "プラグインごとの自動更新を設定: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "この端末には未インストールです（参照からインストールしてから再度取り込んでください）: {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "変更はありません。すでに同期されています。",
    "pluginsSettings.apply": "適用",
    "pluginsSettings.installed": "インストール済み",
    "pluginsSettings.noPluginsInstalled":
        "プラグインがインストールされていません。",
    "pluginsSettings.needsUpdate": "更新あり",
    "pluginsSettings.updateToV": "v{value}に更新",
    "pluginsSettings.updating": "更新しています...",
    "pluginsSettings.update": "更新",
    "pluginsSettings.pluginSettings": "プラグインの設定",
    "pluginsSettings.enable2": "{name}を有効化",
    "pluginsSettings.working": "処理しています...",
    "pluginsSettings.autoUpdateThisPlugin": "このプラグインを自動更新",
    "pluginsSettings.autoDefault": "既定 ({value})",
    "pluginsSettings.autoOn": "オン",
    "pluginsSettings.autoOff": "オフ",
    "pluginsSettings.confirmRemove": "{name}の削除を確認",
    "pluginsSettings.removePlugin": "プラグインを削除",
    "pluginsSettings.remove": "{name}を削除",
    "pluginsSettings.browse": "参照",
    "pluginsSettings.noPluginsInThisRepoYet":
        "このリポジトリにはまだプラグインがありません。",
    "pluginsSettings.install": "インストール",
    "pluginsSettings.repos": "リポジトリ",
    "pluginsSettings.official": "公式",
    "pluginsSettings.fromServer": "このサーバーがインストール",
    "pluginsSettings.localFolder": "ローカルフォルダー",
    "pluginsSettings.loadFromFolder": "フォルダーからプラグインを読み込む",
    "pluginsSettings.loadFromFolderHint":
        "プラグイン開発用: manifest.json とバンドルが入ったフォルダー、またはそのようなプラグインフォルダーを複数含むリポジトリのフォルダーを選びます。Zam はそのコピーを保存し、通常のプラグインと同じように実行します。ビルドし直したら「再読み込み」を使ってください。完全な権限で動くコードなので、自分で書いたか信頼できるフォルダーだけを読み込んでください。",
    "pluginsSettings.chooseFolder": "フォルダーを選択",
    "pluginsSettings.reload": "再読み込み",
    "pluginsSettings.reloading": "再読み込み中…",
    "pluginsSettings.reloadFromFolder": "フォルダーから再読み込み",
    "pluginsSettings.removeRepo": "リポジトリを削除",
    "pluginsSettings.addARepo": "リポジトリを追加",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "第三者のリポジトリは、アカウントとメッセージへの完全なアクセス権を持つ全信頼のコードを実行します。信頼できるリポジトリだけを追加してください。",
    "pluginsSettings.ownerRepoOrGithubUrl": "owner/repo または GitHub URL",
    "pluginsSettings.repoHost": "リポジトリのホスト",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "カスタム",
    "pluginsSettings.customRepoUrl": "https://git.example.com/owner/repo",
    "pluginsSettings.customRepoHint":
        "Forgejo または Gitea サーバー上のリポジトリ。サーバーがクロスオリジンリクエスト(CORS)を許可している必要があります。",
    "pluginsSettings.customRepoUnreachable":
        "{host} に接続できませんでした。オンラインで、クロスオリジンリクエスト(CORS)を許可しているか確認してください。",
    "pluginsSettings.addRepo": "リポジトリを追加",
    "pluginsSettings.syncPlugins": "プラグインを同期",
    "pluginsSettings.disableAllPlugins": "すべてのプラグインを無効化",
    "pluginsSettings.autoUpdatePlugins": "プラグインを自動更新",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "リポジトリのプラグインの新しいバージョンを自動で取り込みます。",
    "pluginsSettings.pushedYourPluginSetToYour":
        "プラグイン構成をアカウントに書き出しました。",
    "pluginsSettings.pushFailed": "書き出しに失敗しました。",
    "pluginsSettings.pullFailed": "取り込みに失敗しました。",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "同期されたプラグイン構成を適用しました。",
    "pluginsSettings.updateFailed": "更新に失敗しました。",
    "pluginsSettings.couldnTRemovePlugin":
        "プラグインを削除できませんでした: {message}",
    "pluginsSettings.couldnTRemovePlugin2":
        "プラグインを削除できませんでした。",
    "pluginsSettings.cannotAddThisRepo": "このリポジトリは追加できません。",
    "pluginsSettings.noIndexJson": "index.json がありません（{status}）",
    "pluginsSettings.installFailed": "インストールに失敗しました。",
    "pollBody.finalResults": "最終結果",
    "pollBody.resultsAreRevealedWhenThePoll":
        "結果は投票の終了時に公開されます",
    "pollBody.chooseUpTo": "· 最大{maxSelections}件まで選択",
    "pollBody.selected": "選択済み",
    "pollBody.submitting": "送信しています…",
    "pollBody.submitVote": "投票を送信",
    "pollBody.closeThisPoll": "この投票を締め切りますか？",
    "pollBody.closing": "締め切っています…",
    "pollBody.closePoll": "投票を締め切る",
    "pollBody.pollUnsupportedFormat": "[投票 - 未対応の形式]",
    "pollBody.failedToSubmitVote": "投票の送信に失敗しました",
    "pollBody.failedToClosePoll": "投票の締め切りに失敗しました",
    "pollBody.voteCount": "{count, plural, other {#票}}",
    "portal.fixture.hello": "こんにちは",
    "privacySafetySettings.privacy": "プライバシー",
    "privacySafetySettings.privateReadReceipts": "非公開の既読",
    "privacySafetySettings.editHistory": "編集履歴",
    "privacySafetySettings.editHistoryFull": "完全な履歴を残す",
    "privacySafetySettings.editHistoryLatest": "最新の編集のみ残す",
    "privacySafetySettings.editHistoryHidden": "元の内容も隠す",
    "privacySafetySettings.editHistoryFullHint":
        "編集されたメッセージの以前のバージョンは表示されたままになります。",
    "privacySafetySettings.editHistoryLatestHint":
        "編集するたびに以前のバージョンが削除されます。",
    "privacySafetySettings.editHistoryHiddenHint":
        '最初に "_" のプレースホルダーを送信し、その後実際の本文に編集します。他のアプリでは全メッセージが編集済みと表示され、通知には "_" と表示される場合があります。',
    "hiddenHistory.editFailed":
        "メッセージの本文を送信できなかったため、メッセージを削除しました。",
    "hiddenHistory.copyText": "テキストをコピー",
    "privacySafetySettings.sendTypingIndicators": "入力中の表示を送信",
    "privacySafetySettings.indexEncryptedRooms":
        "この端末で暗号化ルームをインデックス化",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "検索できるようにします。オフにするとコピーは削除されます。",
    "privacySafetySettings.pauseIndexOnMetered":
        "従量制接続ではバックグラウンドのインデックス作成を一時停止",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "モバイルデータやデータセーバー使用時は Wi-Fi を待ちます",
    "privacySafetySettings.letOthersInARoomSee":
        "ルームの他の人に入力中であることが見えます",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "どこまで読んだかを隠します。ルームごとに変更できます。",
    "privacySafetySettings.streamerMode": "配信者モード",
    "privacySafetySettings.streamerModeHint":
        "この端末で名前、画像、アカウント情報をぼかします",
    "privacySafetySettings.hideFromCapture": "画面キャプチャからZamを隠す",
    "privacySafetySettings.hideFromCaptureHint":
        "自分のものを含むスクリーンショットと画面共有から隠します。macOS の一部アプリは対象外です。",
    "privacySafetySettings.hideMessageTextInNotifications":
        "通知でメッセージ本文を隠す",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "この端末では送信者とルームだけを表示",
    "privacySafetySettings.gifPickerMedia": "GIFピッカーのメディア",
    "privacySafetySettings.gifPickerMediaHint":
        "「直接」では GIF サイトから読み込み、IP が伝わります",
    "privacySafetySettings.gifPickerDirect": "直接",
    "privacySafetySettings.gifPickerDirectTitle":
        "お気に入りのGIFをTenor、GIPHY、KLIPYから直接読み込む",
    "privacySafetySettings.gifPickerHomeserver": "ホームサーバー",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "各お気に入りに保存されたコピーのみを読み込む",
    "privacySafetySettings.linkPreviewMedia": "リンクプレビューのメディア",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        "「すべて」では他サイトからも読み込み、IP が伝わります",
    "privacySafetySettings.blockedUsers": "ブロックしたユーザー",
    "privacySafetySettings.hiddenStickerSenders":
        "スタンプを非表示にしたユーザー",
    "privacySafetySettings.all": "すべて",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "YouTube、X/Twitter、Bluesky、Instagram、TikTok、GIFの埋め込みも各サイトから直接読み込む",
    "privacySafetySettings.homeserverOnly": "ホームサーバーのみ",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "自分のホームサーバーが配信するプレビューメディアのみ読み込む",
    "privacySafetySettings.off": "オフ",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "プレビューのメディアを自動で読み込まない",
    "profileFieldsEditor.moreAboutYou": "あなたについて",
    "profileFieldsEditor.cardPreview": "カードのプレビュー",
    "profileFieldsEditor.banner": "バナー",
    "profileFieldsEditor.yourBanner": "あなたのバナー",
    "profileFieldsEditor.changeBanner": "バナーを変更",
    "profileFieldsEditor.showWhenIAmInA": "通話中に表示",
    "profileFieldsEditor.addsInACallToYour":
        "通話中、プロフィールに「通話中」と表示",
    "profileFieldsEditor.pronouns": "代名詞",
    "profileFieldsEditor.pronounsPlaceholder": "he/him, she/her, they/them",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "カンマで区切ってください。最も希望するものを先に。",
    "profileFieldsEditor.status": "ステータス",
    "profileFieldsEditor.statusEmoji": "ステータス絵文字",
    "profileFieldsEditor.pickAStatusEmoji": "ステータス絵文字を選択",
    "profileFieldsEditor.onHolidayUntilThe23rd": "23日まで休暇中",
    "profileFieldsEditor.statusText": "ステータステキスト",
    "profileFieldsEditor.bio": "自己紹介",
    "profileFieldsEditor.tellPeopleAboutYourself": "自己紹介を書いてください",
    "profileFieldsEditor.timezone": "タイムゾーン",
    "profileFieldsEditor.timezoneRegion": "タイムゾーンの地域",
    "profileFieldsEditor.notSet": "未設定",
    "profileFieldsEditor.timezoneCity": "タイムゾーンの都市",
    "profileFieldsEditor.chooseACity": "都市を選択",
    "profileFieldsEditor.europeLondon": "Europe/London",
    "profileFieldsEditor.useMine": "自分のものを使う",
    "profileFieldsEditor.usernameColour": "ユーザー名の色",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "ダークテーマでのユーザー名の色",
    "profileFieldsEditor.darkThemes": "ダークテーマ",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "ライトテーマでのユーザー名の色",
    "profileFieldsEditor.lightThemes": "ライトテーマ",
    "profileFieldsEditor.resetToDefault": "既定に戻す",
    "profileFieldsEditor.chooseAColour": "色を選択",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "ダークテーマ用とライトテーマ用に1色ずつ設定すると、どちらでも名前が読みやすく保たれます。",
    "profileFieldsEditor.links": "リンク",
    "profileFieldsEditor.label": "ラベル",
    "profileFieldsEditor.linkLabel": "リンクのラベル",
    "profileFieldsEditor.httpsExampleOrg": "https://example.org",
    "profileFieldsEditor.linkAddress": "リンクのアドレス",
    "profileFieldsEditor.removeLink": "リンクを削除",
    "profileFieldsEditor.addLink": "リンクを追加",
    "profileFieldsEditor.saved": "保存しました",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Europe/London のようなタイムゾーン名を使ってください。",
    "profileFieldsEditor.chooseACity2": "都市を選択してください。",
    "profileFieldsEditor.bannerUploadFailed":
        "バナーのアップロードに失敗しました",
    "profileFieldsEditor.failedToSaveProfileFields":
        "プロフィール項目の保存に失敗しました",
    "profileFooter.dismiss": "閉じる",
    "profileFooter.switchAccounts": "アカウントを切り替え",
    "profileFooter.unknown": "不明",
    "pushDiagnostics.pushGateway": "プッシュゲートウェイ",
    "pushDiagnostics.notificationRelay": "通知リレー",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "プッシュ通知はこのゲートウェイ経由で中継されます。どのルームと送信者が通知するかは見えますが、メッセージ本文は見えません。",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "警告: ホームサーバーがこの端末のプッシュ通知を別のゲートウェイ（{join}）に振り分けています。通知のメタデータを見るのは上のゲートウェイではなく、そちらです。",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "確認済み: ホームサーバーが通知をこのゲートウェイに振り分けています。",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "このアカウントにはまだプッシュ通知が登録されていません。",
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "検証コードを描画できませんでした。",
    "qrCodeImage.qrCodeForDeviceVerification": "デバイス検証用のQRコード",
    "quickActions.newDm": "新しいDM",
    "quickActions.createRoomInSpace": "スペース内にルームを作成",
    "quickActions.createNewRoom": "新しいルームを作成",
    "quickActions.createNewSpace": "新しいスペースを作成",
    "quickActions.joinRoomByAddress": "アドレスでルームに参加",
    "quickActions.createARoom": "ルームを作成",
    "quickActions.createASpace": "スペースを作成",
    "quickActions.newDirectMessage": "新しいダイレクトメッセージ",
    "quickActions.joinARoom": "ルームに参加",
    "quickActions.spaceName": "スペース名",
    "quickActions.roomName": "ルーム名",
    "quickActions.mySpace": "マイスペース",
    "quickActions.optional": "（任意）",
    "quickActions.additionalCreators": "追加の作成者（ルームバージョン12）",
    "quickActions.additionalCreatorsHint":
        "新しいルームの作成者としてあなたと一緒になる他のユーザーです。ルームバージョン12では作成者の権限を取り消せません。",
    "quickActions.starterRooms": "テキストルームとボイスルームを追加",
    "quickActions.starterRoomsHint":
        "スペースに招待した人は誰でも参加できます。",
    "quickActions.starterTextName": "general",
    "quickActions.starterVoiceName": "ボイス",
    "quickActions.whatSThisSpaceAbout": "このスペースは何について？",
    "quickActions.whatSThisRoomAbout": "このルームは何について？",
    "quickActions.opensStraightIntoACallMessages":
        "開くとすぐに通話が始まります。メッセージも使えます。",
    "quickActions.enableEncryption": "暗号化を有効化",
    "quickActions.canTBeTurnedOffLater": "あとからオフにはできません。",
    "quickActions.findSomeoneToMessage": "メッセージする相手を探す…",
    "quickActions.encryptThisDm": "このDMを暗号化",
    "quickActions.openTheDm": "DMを開く",
    "quickActions.roomAddressOrId": "ルームのアドレスまたはID",
    "quickActions.roomServerCom": "#room:server.com",
    "quickActions.requestSentYouLlBeAble":
        "リクエストを送信しました。誰かが承認すると参加できます。",
    "quickActions.youCanTJoinThisRoom":
        "このルームには直接参加できませんが、参加をリクエストできます。",
    "quickActions.requestToJoin": "参加をリクエスト",
    "quickActions.create": "作成",
    "quickActions.somethingWentWrong": "問題が発生しました",
    "quickActions.enterARoomAddressRoomServer":
        "ルームのアドレス（#room:server.com）またはルームID（!id:server.com）を入力してください",
    "quickActions.couldNotSendTheJoinRequest":
        "参加リクエストを送信できませんでした",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "アドレスを検索中…",
    "joins.notFound": "このアドレスにルームが見つかりません",
    "joins.space": "スペース",
    "joins.memberCount": "{count, plural, other {{formatted}人のメンバー}}",
    "joins.alreadyJoined": "すでにこのルームに参加しています",
    "joins.open": "開く",
    "joins.hintSlow":
        "{name}には{count}人のメンバーがいて、あなたのサーバーはまだ参加していません。参加には数分かかることがあります。",
    "joins.hintMaybe":
        "大規模なルームです。サーバーがまだ参加していない場合、参加には数分かかることがあります。",
    "joins.phaseJoining": "参加中…",
    "joins.phaseLoading": "ルームを読み込み中…",
    "joins.closeHint":
        "閉じても構いません。参加処理は続き、ルーム一覧に表示されます。",
    "joins.continueInBackground": "バックグラウンドで続行",
    "joins.tryAgain": "再試行",
    "joins.joined": "{name}に参加しました",
    "joins.timedOut":
        "サーバーが{elapsed}後に参加を停止しました。大規模なルームは、サーバーの許容時間を超えることがあります。もう一度お試しください。",
    "joins.timedOutShort": "{elapsed}後にサーバーが停止",
    "joins.failed": "このルームに参加できませんでした",
    "joins.section": "参加中",
    "joins.dismiss": "閉じる",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "リアクション",
    "reactionsViewer.count": "{count, plural, other {#件のリアクション}}",
    "reactionsViewer.empty": "このメッセージにリアクションはありません。",
    "reactionsViewer.removeYours": "自分のリアクションを削除",
    "reactionsViewer.sending": "送信中…",
    "reactionsViewer.couldNotRemove": "リアクションを削除できませんでした。",
    "reactorPopover.more": "他{overflow}件",
    "reactorPopover.reactedWith": "{label}でリアクション",
    "reactorPopover.userList": "ユーザー一覧",
    "renameAttachmentDialog.editAttachment": "添付ファイルを編集",
    "renameAttachmentDialog.filename": "ファイル名",
    "renameAttachmentDialog.playAsGif": "GIFとして再生",
    "renameAttachmentDialog.playAsGifHint":
        "GIFのように音声なしでループ再生します。",
    "renameAttachmentDialog.markSpoiler": "ネタバレとしてマーク",
    "renameAttachmentDialog.markSpoilerHint":
        "クリックされるまで画像をカバーで隠します。",
    "renameThreadDialog.nameThread": "スレッドに名前を付ける",
    "renameThreadDialog.renameThread": "スレッド名を変更",
    "renameThreadDialog.threadName": "スレッド名",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "ルームの全員がZamでこの名前を見ます。他のMatrixアプリでは表示されません。",
    "renameThreadDialog.removeName": "名前を削除",
    "renameThreadDialog.couldNotSaveTheName": "名前を保存できませんでした",
    "roomDirectory.exploreRooms": "ルームを探す",
    "roomDirectory.onYourHomeserver": "あなたのホームサーバー上",
    "roomDirectory.publicRooms": "公開ルーム {value}",
    "roomDirectory.rooms": "· 約{totalEstimate}ルーム",
    "roomDirectory.searchRooms": "ルームを検索…",
    "roomDirectory.serverOptional": "サーバー（任意）",
    "roomDirectory.search": "検索",
    "roomDirectory.changeServer": "サーバーを変更",
    "roomDirectory.joined": "参加済み",
    "roomDirectory.noRoomsFound": "ルームが見つかりません。",
    "roomDirectory.space": "スペース",
    "roomDirectory.open": "開く",
    "roomDirectory.knockOnly": "ノックのみ",
    "roomDirectory.requestToJoin": "参加をリクエスト",
    "roomDirectory.requested": "リクエスト済み",
    "roomDirectory.somethingWentWrong": "問題が発生しました",
    "roomHeaderOverflowMenu.moreRoomOptions": "その他のルームオプション",
    "roomHeaderOverflowMenu.unread": "未読",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, other {{badge}件の未読メンション}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, other {{badge}件のピン留めメッセージ}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, other {{badge}件の未読通知}}",
    "roomHeaderOverflowMenu.badgeMedia": "{count, plural, other {{badge}件}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, other {{badge}人のメンバー}}",
    "roomList.doneReordering": "並べ替えを完了",
    "roomList.reorderRooms": "ルームを並べ替え",
    "roomList.spaceSettings": "スペース設定",
    "roomList.sortDmsBy": "DMの並び順",
    "roomList.dmSortRecent": "最新のメッセージ",
    "roomList.dmSortUnread": "未読を先に",
    "roomList.dmSortOnline": "オンラインを先に",
    "roomList.dmSortName": "名前順（A–Z）",
    "roomList.sortRoomsBy": "ルームの並び順",
    "roomList.sortRooms": "ルームの並べ替え",
    "roomList.sortDms": "ダイレクトメッセージの並べ替え",
    "roomList.roomSortManual": "標準の順序",
    "roomList.roomSortRecent": "最新のメッセージ順",
    "roomList.roomSortUnread": "未読を先に",
    "roomList.roomSortMentions": "メンションを先に",
    "roomList.roomSortName": "名前順（A–Z）",
    "roomList.roomSortCreatedOldest": "作成日順（古い順）",
    "roomList.roomSortCreatedNewest": "作成日順（新しい順）",
    "roomList.searchMessages": "メッセージを検索",
    "roomList.pendingInvites": "保留中の招待",
    "roomList.wantsToMessageYou": "あなたにメッセージを送ろうとしています",
    "roomList.showAllInvites": "招待をすべて表示（{count}件）",
    "roomList.inVoice": "{name} - 通話中",
    "roomList.orderValue": "並び順の値",
    "roomList.roomSettings": "ルーム設定",
    "roomList.favourites": "お気に入り",
    "roomList.channels": "ルーム",
    "roomList.rooms": "ルーム",
    "roomList.lowPriority": "低優先",
    "roomList.browseRooms": "ルームを参照",
    "roomList.members": "{numMembers}人のメンバー",
    "roomList.requested": "リクエスト済み",
    "roomList.cancelRequest": "リクエストをキャンセル",
    "roomList.youCanTJoinThisRoom":
        "このルームには直接参加できません。代わりに参加をリクエストしますか？",
    "roomList.notNow": "あとで",
    "roomList.requestToJoin": "参加をリクエスト",
    "roomList.muted": "ミュート",
    "roomList.directMessages": "ダイレクトメッセージ",
    "roomList.previewYou": "あなた: {text}",
    "roomList.search": "ルームを検索",
    "roomList.oldRooms": "古いルーム",
    "roomList.filterPlaceholder": "ルームを探す",
    "roomList.filterNoMatches": "一致するルームはありません",
    "roomList.filterClear": "クリア",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "会話",
    "roomList.noRoomsYet": "ルームはまだありません",
    "roomList.emptyCategory": "ルームなし",
    "roomList.copyRoomLink": "ルームのリンクをコピー",
    "roomList.markAsRead": "既読にする",
    "roomList.markAsUnread": "未読にする",
    "roomList.addToSpace": "スペースに追加",
    "roomList.clickAgainToLeave": "もう一度クリックすると退出",
    "roomList.leaveRoom": "ルームを退出",
    "roomList.couldNotSendTheJoinRequest":
        "参加リクエストを送信できませんでした",
    "roomList.orderMustBeBetween0And":
        "並び順は0から1の間で指定してください。代わりに {value} を使用しました。",
    "roomList.failedToSetOrder": "並び順を設定できませんでした",
    "roomMediaPanel.jumpToMessage": "メッセージへ移動",
    "roomMediaPanel.media": "メディア",
    "roomMediaPanel.closeMediaPanel": "メディアパネルを閉じる",
    "roomMediaPanel.hideWidgetInvites": "ウィジェットの招待を非表示",
    "roomMediaPanel.showWidgetInvites": "ウィジェットの招待を表示",
    "roomMediaPanel.media2": "メディア（{length}{value}）",
    "roomMediaPanel.files": "ファイル（{length}{value}）",
    "roomMediaPanel.tryAgain": "再試行",
    "roomMediaPanel.play": "{name} - 再生",
    "roomMediaPanel.video": "ビデオ",
    "roomMediaPanel.audio": "音声",
    "roomMediaPanel.file": "ファイル",
    "roomMediaPanel.decryptingMedia": "メディアを復号中",
    "roomMediaPanel.decryptingMedia2": "メディアを復号中...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "メディアを読み込めませんでした",
    "roomMediaPanel.couldNotLoadThisMedia":
        "このメディアを読み込めませんでした。",
    "roomMediaPanel.noMediaFoundInTheLast":
        "直近数百件のメッセージにメディアはありません。",
    "roomMediaPanel.noFilesFoundInTheLast":
        "直近数百件のメッセージにファイルはありません。",
    "roomMediaPanel.noImagesOrVideosInThis":
        "このルームにはまだ画像もビデオもありません。",
    "roomMediaPanel.noFilesInThisRoomYet":
        "このルームにはまだファイルがありません。",
    "roomMediaPanel.couldNotLoadMedia": "メディアを読み込めませんでした。",
    "roomMediaPanel.couldNotLoadMoreMedia":
        "これ以上メディアを読み込めませんでした。",
    "roomMediaPanel.failedToDownloadAttachment":
        "添付ファイルのダウンロードに失敗しました",
    "roomSettings.closeSettings": "設定を閉じる",
    "roomSettings.settings": "{name} - 設定",
    "roomSettings.roomAvatar": "ルームのアバター",
    "roomSettings.roomName": "ルーム名",
    "roomSettings.saved": "保存しました",
    "roomSettings.saveChanges": "変更を保存",
    "roomSettings.advanced": "詳細設定",
    "roomSettings.spaceId": "スペースID",
    "roomSettings.publicAddress": "公開アドレス",
    "roomSettings.roomId": "ルームID",
    "roomSettings.copied": "コピーしました",
    "roomSettings.roomVersionV": "ルームバージョン: v{getVersion}",
    "roomSettings.upgradeRoom": "ルームをアップグレード…",
    "roomSettings.thisCreatesANewRoomOn":
        "v{recommendedVersion} で新しいルームを作成し、このルームを置き換え済みにします。メンバーは新しいルームへ案内されます。",
    "roomSettings.upgrading": "アップグレード中…",
    "roomSettings.upgradeRoom2": "ルームをアップグレード",
    "roomSettings.additionalCreators": "追加の作成者（ルームバージョン12）",
    "roomSettings.additionalCreatorsHint":
        "アップグレード後のルームの作成者としてあなたと一緒になる他のユーザーです。ルームバージョン12では作成者の権限を取り消せません。",
    "roomSettings.whoCanJoin": "参加できるのは誰ですか？",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "スペースメンバー - {parentSpaceNames} のメンバーなら誰でも参加できます",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "スペースメンバー - 親スペースのメンバーなら誰でも参加できます",
    "roomSettings.joinRuleInvite":
        "招待のみ - メンバーは招待される必要があります",
    "roomSettings.joinRuleKnock":
        "参加リクエスト - ユーザーは参加をリクエストできます",
    "roomSettings.joinRulePublic": "公開 - 誰でも参加できます",
    "roomSettings.messageHistory": "メッセージ履歴",
    "roomSettings.historyWorldReadable": "誰でも（ゲストを含む）",
    "roomSettings.historyShared": "参加すれば誰でも",
    "roomSettings.historyInvited": "メンバー（招待された時点から）",
    "roomSettings.historyJoined": "メンバー（参加した時点から）",
    "roomSettings.guestAccess": "ゲストアクセス",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "アカウントなしでゲストの参加を許可する",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "ゲストはホームサーバーが必要に応じて作成する匿名アカウントです。多くのサーバーはゲスト登録を完全に無効にしており、その場合はこの設定は効果がありません。",
    "roomSettings.discoverability": "検出可能性",
    "roomSettings.addresses": "アドレス",
    "roomSettings.loadingAddresses": "アドレスを読み込み中…",
    "roomSettings.noAddressesYet": "アドレスはまだありません。",
    "roomSettings.main": "メイン",
    "roomSettings.remove": "{alias} を削除",
    "roomSettings.mainAddress": "メインアドレス",
    "roomSettings.joinPublic": "公開",
    "roomSettings.joinInvite": "招待のみ",
    "roomSettings.joinKnock": "参加リクエスト",
    "roomSettings.joinSpace": "スペースのメンバー",
    "roomSettings.noMainAddress": "メインアドレスなし",
    "roomSettings.set": "設定",
    "roomSettings.myRoom": "my-room",
    "roomSettings.serverAccessControl": "サーバーアクセス制御",
    "roomSettings.policyServer": "ポリシーサーバー",
    "roomSettings.policyServerNone": "なし",
    "roomSettings.policyServerHint":
        "ホームサーバーは、このルームのすべてのメッセージを承認するようこのサーバーに求めます。ルールは運営者が決めます。",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "このルームに参加できるホームサーバーを制御します。ワイルドカード:",
    "roomSettings.matchesAnyCharacters": "は任意の文字列に一致、",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "は1文字に一致。拒否されたサーバーはこのルームのフェデレーションから除外されます。",
    "roomSettings.noServerAclIsSetAll":
        "サーバーACLは設定されていません。すべてのサーバーが参加できます。",
    "roomSettings.allowedServersOnePerLine": "許可するサーバー（1行に1つ）",
    "roomSettings.deniedServersOnePerLine": "拒否するサーバー（1行に1つ）",
    "roomSettings.allowServersIdentifiedByARaw":
        "生のIPアドレスで識別されるサーバーを許可する",
    "roomSettings.saveServerAcl": "サーバーACLを保存",
    "roomSettings.youDoNotHavePermissionTo":
        "このルームのサーバーACLを編集する権限がありません。",
    "roomSettings.appliesToTheSpaceAndAll":
        "スペースとそのすべてのルームに適用されます。",
    "roomSettings.notificationLevel": "通知レベル",
    "roomSettings.encryption": "暗号化",
    "roomSettings.encrypted": "暗号化済み",
    "roomSettings.notEncrypted": "暗号化されていません",
    "roomSettings.messagesInThisRoomAreEnd":
        "このルームのメッセージはエンドツーエンド暗号化されています。オフにはできません。",
    "roomSettings.roomKey": "ルームキー",
    "roomSettings.resetRoomKey": "ルームキーをリセット",
    "roomSettings.resetRoomKeyHint":
        "ここでメッセージを読めない人がいる場合、次のメッセージを新しいキーで送信し、ルーム内のすべてのセッションと共有し直します。",
    "roomSettings.couldNotResetRoomKey": "ルームキーをリセットできませんでした",
    "roomSettings.enableEncryption": "暗号化を有効にする",
    "roomSettings.typeToConfirm":
        "確認のため {ENABLE_ENCRYPTION_CONFIRM_PHRASE} を入力",
    "roomSettings.enabling": "有効化中…",
    "roomSettings.powerLevelRequiredForEachAction":
        "各操作に必要な権限レベル（0-100）。",
    "roomSettings.nameAnyThread": "任意のスレッドに名前を付ける",
    "roomSettings.joinCallsVoiceVideo": "通話に参加（音声/ビデオ）",
    "roomSettings.perm.groupMessages": "メッセージ",
    "roomSettings.perm.groupCalls": "通話と位置情報",
    "roomSettings.perm.groupRoom": "ルーム設定",
    "roomSettings.perm.groupModeration": "メンバーとモデレーション",
    "roomSettings.perm.groupDefaults": "その他すべてのデフォルト",
    "roomSettings.perm.groupCustom": "カスタムイベントタイプ",
    "roomSettings.perm.sendMessages": "メッセージを送信",
    "roomSettings.perm.sendStickers": "スタンプを送信",
    "roomSettings.perm.react": "リアクションを追加",
    "roomSettings.perm.redactOwn": "自分のメッセージとリアクションを削除",
    "roomSettings.perm.createPolls": "投票を作成",
    "roomSettings.perm.votePolls": "投票に参加",
    "roomSettings.perm.endPolls": "投票を終了",
    "roomSettings.perm.nameThreads": "自分のスレッドに名前を付ける",
    "roomSettings.perm.offerFiles": "ダイレクトファイル転送を提供",
    "roomSettings.perm.ringCalls": "通話開始時にメンバーを呼び出す",
    "roomSettings.perm.disconnectFromCall": "他のメンバーを通話から切断",
    "roomSettings.perm.liveLocation": "リアルタイム位置情報を共有",
    "roomSettings.perm.roomName": "名前を変更",
    "roomSettings.perm.roomTopic": "トピックを変更",
    "roomSettings.perm.roomAvatar": "アバターを変更",
    "roomSettings.perm.roomAddresses": "アドレスを変更",
    "roomSettings.perm.joinRules": "参加できるユーザーを変更",
    "roomSettings.perm.historyVisibility": "履歴の公開範囲を変更",
    "roomSettings.perm.guestAccess": "ゲストアクセスを変更",
    "roomSettings.perm.encryption": "暗号化を有効化",
    "roomSettings.perm.powerLevels": "権限とロールを変更",
    "roomSettings.perm.serverAcl": "サーバーアクセスリストを変更",
    "roomSettings.perm.pins": "メッセージをピン留め",
    "roomSettings.perm.spaceChildren": "このスペースのルームを管理",
    "roomSettings.perm.roleTags": "ロールタグを編集",
    "roomSettings.perm.widgets": "ウィジェットを管理",
    "roomSettings.perm.emotes": "絵文字とスタンプを管理",
    "roomSettings.perm.soundboard": "サウンドボードを管理",
    "roomSettings.perm.upgrade": "ルームをアップグレード",
    "roomSettings.perm.invite": "メンバーを招待",
    "roomSettings.perm.kick": "メンバーを退出させる",
    "roomSettings.perm.ban": "メンバーをBAN",
    "roomSettings.perm.redactOthers": "他のユーザーのメッセージを削除",
    "roomSettings.perm.usersDefault": "メンバーのデフォルトレベル",
    "roomSettings.perm.eventsDefault": "その他のイベント",
    "roomSettings.perm.eventsDefaultHint":
        "上で個別のレベルがない、状態イベント以外のすべてのイベントタイプ。",
    "roomSettings.perm.stateDefault": "その他の設定変更",
    "roomSettings.perm.stateDefaultHint":
        "上で個別のレベルがない、すべての状態イベントタイプ。",
    "roomSettings.perm.inherited": "デフォルト",
    "roomSettings.perm.mixed": "混在",
    "roomSettings.perm.mixedValue": "混在",
    "roomSettings.perm.customLevel": "カスタムレベル",
    "roomSettings.perm.mixedHint":
        "これらのイベントタイプはそれぞれ異なるレベルです。ここで変更すると、すべてに設定されます。",
    "roomSettings.perm.useDefault": "デフォルトを使用",
    "roomSettings.perm.encryptedLocked":
        "ここでは暗号化されているため、「メッセージを送信」に従います。",
    "roomSettings.perm.encryptedNote":
        "このルームは暗号化されています。サーバーからはほとんどのメッセージが暗号化されたイベントとしてしか見えないため、スタンプ、投票、スレッド名、ファイル提供は「メッセージを送信」に従います。リアクションと削除は暗号化されず、独自のレベルを保ちます。",
    "roomSettings.perm.customHint":
        "ボットや他のクライアントが送信するものなど、任意の他のイベントタイプにレベルを設定します。",
    "roomSettings.perm.customTypePlaceholder":
        "イベントタイプ（例: com.example.event）",
    "roomSettings.perm.addCustom": "追加",
    "roomSettings.perm.removeCustom": "削除",
    "roomSettings.perm.customTypeEmpty": "イベントタイプを入力してください",
    "roomSettings.perm.customTypeInvalid":
        "イベントタイプに空白を含めることはできません",
    "roomSettings.perm.customTypeTooLong": "そのイベントタイプは長すぎます",
    "roomSettings.perm.customTypeExists":
        "そのイベントタイプにはすでにレベルが設定されています",
    "roomSettings.invite": "招待",
    "roomSettings.searchMembers": "メンバーを検索…",
    "roomSettings.banned": "BAN済み ({length})",
    "roomSettings.pendingJoinRequests": "保留中の参加リクエスト ({length})",
    "roomSettings.deny": "拒否",
    "roomSettings.approve": "承認",
    "roomSettings.unban": "BAN解除",
    "roomSettings.noBannedMembers": "BANされたメンバーはいません",
    "roomSettings.you": " (あなた)",
    "roomSettings.setRole": "ロールを設定…",
    "roomSettings.admin100": "管理者 (100)",
    "roomSettings.moderator50": "モデレーター (50)",
    "roomSettings.member0": "メンバー (0)",
    "roomSettings.roleTags": "ロールタグ",
    "roomSettings.roleTagsHint":
        "各権限レベルに表示される名前、色、アイコン (MSC3949)。タグのないレベルは、それより低い直近のタグを使います。",
    "roomSettings.roleTagLevel": "権限レベル",
    "roomSettings.roleTagName": "名前",
    "roomSettings.roleTagColor": "色",
    "roomSettings.roleTagIcon": "アイコン (絵文字)",
    "roomSettings.roleTagPickEmoji": "絵文字を選ぶ",
    "roomSettings.roleTagUploadIcon": "画像をアップロード",
    "roomSettings.roleTagRemoveIcon": "アイコンを削除",
    "roomSettings.addRoleTag": "タグを追加",
    "roomSettings.removeRoleTag": "タグを削除",
    "roomSettings.saveRoleTags": "タグを保存",
    "roomSettings.roleTagsSaved": "ロールタグを保存しました",
    "roomSettings.roleTagsSaveFailed":
        "ロールタグを保存できませんでした: {error}",
    "roomSettings.roleTagDuplicateLevel":
        "2つのタグが権限レベル {level} を使っています",
    "roomSettings.roleTagNameRequired": "すべてのタグに名前が必要です",
    "roomSettings.roleTagLevelInvalid": "権限レベルは整数で指定してください",
    "roomSettings.roleTagClearColor": "色をクリア",
    "roomSettings.customLevel": "カスタム ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "このルームにはまだタグがないため、既定のタグを表示しています。",
    "roomSettings.muted1": "ミュート (-1)",
    "roomSettings.kick": "キック",
    "roomSettings.ban": "BAN",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "このユーザーのメッセージをすべての場所で非表示にする（アカウントに保存）",
    "roomSettings.setThe": "各子ルームの",
    "roomSettings.fieldOnEachChildRoomTo":
        "フィールドを設定して並び順を制御します（辞書順）。空欄にすると作成時刻順になります。",
    "roomSettings.suggested": "推奨",
    "roomSettings.removeSuggestedHint": "推奨のヒントを削除",
    "roomSettings.markAsSuggested": "推奨としてマーク",
    "roomSettings.unsuggest": "推奨を解除",
    "roomSettings.suggest": "推奨する",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "スペースから削除",
    "roomSettings.noChildRooms": "子ルームはありません",
    "roomSettings.useYourGlobalNotificationSettings":
        "グローバルの通知設定を使用します。",
    "notificationLevel.all": "すべて",
    "notificationLevel.mentions": "メンション",
    "notificationLevel.mute": "ミュート",
    "roomSettings.allMessages": "すべてのメッセージ",
    "roomSettings.notifyForEveryMessage": "すべてのメッセージで通知します。",
    "roomSettings.mentionsOnly": "メンションのみ",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "@メンションとキーワードのみ通知します。",
    "roomSettings.neverNotify": "通知しません。",
    "roomSettings.failedToUpdateNotifications": "通知を更新できませんでした。",
    "roomSettings.failedToEnableEncryption": "暗号化を有効にできませんでした",
    "roomSettings.failedToSave": "保存できませんでした",
    "roomSettings.uploadFailed": "アップロードに失敗しました",
    "roomSettings.failedToUpgradeRoom":
        "ルームをアップグレードできませんでした",
    "roomSettings.failedToSaveServerAcl": "サーバーACLを保存できませんでした",
    "roomSettings.couldNotChangeVisibility": "公開範囲を変更できませんでした",
    "roomSettings.couldNotLoadThisRoomS":
        "このルームのアドレスを読み込めませんでした",
    "roomSettings.couldNotAddThatAddress": "そのアドレスを追加できませんでした",
    "roomSettings.thisAddressIsPublishedAsOne":
        "このアドレスはルームのアドレスの1つとして公開されており、公開停止の権限がないため削除できません。ルーム管理者に問い合わせてください。",
    "roomSettings.couldNotRemoveThatAddress":
        "そのアドレスを削除できませんでした",
    "roomSettings.couldNotSetTheMainAddress":
        "メインアドレスを設定できませんでした",
    "roomSettings.failed": "失敗しました",
    "roomSettings.muted": "ミュート中",
    "roomSettings.admin": "管理者",
    "roomSettings.moderator": "モデレーター",
    "roomSettings.member": "メンバー",
    "roomSettings.creatorLabel": "作成者",
    "roomSettings.failedToUpdateSuggestion": "推奨を更新できませんでした",
    "roomSettings.listThisRoomInTheServerDirectory":
        "このルームをサーバーディレクトリに掲載する",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "このスペースをサーバーディレクトリに掲載する",
    "roomSettings.listsTheRoomByIdBeingFound":
        "IDでルームを掲載します。名前で見つけてもらうには公開アドレスも必要です。以下で追加してください。",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "IDでスペースを掲載します。名前で見つけてもらうには公開アドレスも必要です。以下で追加してください。",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "公開アドレスを設定すると、IDではなく名前でこのルームを見つけて参加できます。",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "公開アドレスを設定すると、IDではなく名前でこのスペースを見つけて参加できます。",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "このルームの通知方法を選択してください。",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "このスペースの通知方法を選択してください。",
    "screenSharePicker.chooseWhatToShare": "共有するものを選択",
    "screenSharePicker.noPreview": "プレビューなし",
    "screenSharePicker.screens": "画面",
    "screenSharePicker.windows": "ウィンドウ",
    "screenSharePicker.quality": "品質: {quality}",
    "screenSharePicker.audio": "音声",
    "screenSharePicker.audioAuto": "ウィンドウのアプリ、または画面全体の音声",
    "screenSharePicker.audioSystemExceptZam": "Zam以外のすべての音声",
    "screenSharePicker.audioSystem": "すべてのシステム音声",
    "screenSharePicker.audioApps": "アプリケーション",
    "screenSharePicker.audioNone": "音声なし",
    "screenShareQualityChips.resolution": "解像度",
    "screenShareQualityChips.frameRate": "フレームレート",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "ビデオコーデック",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "グラフィックカードでエンコード",
    "screenShareQualityChips.codecSoftware": "プロセッサでエンコード",
    "screenShareQualityChips.codecHint":
        "カメラと画面共有に適用されます。通話の全員が再生できるコーデックのみ表示されます。",
    "screenShareQualityChips.codecBackupHint":
        "通話の誰かが {codec} を再生できないため、その人にはH.264のコピーが送られ、アップロードが増えます。",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "この暗号化通話の誰かが {picked} を再生できないため、その人が退出するまで {current} を送信します。",
    "screenShareQualityChips.bitrate": "最大ビットレート",
    "screenShareQualityChips.bitrateUpTo": "最大",
    "screenShareQualityChips.bitrateCapHint":
        "これは上限であり目標値ではありません。共有は映像に必要な分と回線が運べる分だけを使い、最大でこの値までです。",
    "screenShareQualityChips.bitrateAuto": "自動",
    "screenShareQualityChips.bitrateAutoHint":
        "上限なし: 共有は現在の回線が扱える量を送信し、回線が混雑するか視聴者が遅れると送信量を下げます。",
    "screenShareQualityChips.bitrateAutoNow":
        "現在のアップロード速度は約 {upload} です。",
    "screenShareQualityChips.bitrateAutoUnknown":
        "映像を送信している間、アップロード速度をリアルタイムで確認します。",
    "screenShareQualityChips.bitrateAutoOverridden":
        "入力したアップロード速度 {upload} を上限にしています。",
    "screenShareQualityChips.uploadOverrideCapHint":
        "任意。アップロード速度を入力すると共有をその速度以下に抑えます。空欄の場合は回線に合わせます。",
    "screenShareQualityChips.uploadOverride": "アップロード速度 (Mbps)",
    "screenShareQualityChips.uploadOverrideAuto": "自動",
    "screenShareQualityChips.kbps": "{n} kbps",
    "screenShareQualityChips.mbps": "{n} Mbps",
    "screenShareQualityChips.nativeCapture": "Windows キャプチャヘルパー",
    "screenShareQualityChips.nativeCaptureHint":
        "画面共有を別プロセスでキャプチャしてエンコードするため、負荷の高いゲームでもカクつきません。次回の共有から適用されます。",
    "screenShareQualityChips.obsCapture": "OBS ゲームキャプチャ",
    "screenShareQualityChips.obsCaptureBusy":
        "OBS ゲームキャプチャのファイルをダウンロード中...",
    "screenShareQualityChips.obsCaptureSource":
        "OBS Studio 33.0.3 のゲームキャプチャファイル (GPL-2.0-or-later) を、OBS の GitHub リリースからダウンロードして使用します。",
    "screenShareQualityChips.obsCaptureLicense": "ライセンス",
    "screenShareQualityChips.obsCaptureSourceCode": "ソースコード",
    "screenShareQualityChips.obsCaptureSourceArchive": "ソースアーカイブ",
    "screenShareQualityChips.borderlessCapture": "枠なしウィンドウキャプチャ",
    "screenShareQualityChips.borderlessCaptureHint":
        "Windows 10 で共有ウィンドウの周りに表示される黄色い枠を隠します。CPU の使用量が増え、わずかに遅延します。",
    "screenShareQualityChips.obsCaptureHelp":
        "OBS Studio のゲームキャプチャファイルを使用します。アンチチートは OBS のゲームキャプチャと同様に扱うはずですが、Zam はブロックやフラグ付けされないことを保証できません。自己責任でご利用ください。",
    "screenShareQualityChips.obsCaptureFailed":
        "OBS ゲームキャプチャを設定できませんでした。接続を確認して、もう一度お試しください。",
    "screenShareQualityChips.shareSystemAudio": "システム音声を共有",
    "screenShareQualityChips.appliesToNextShare": "次回の共有に適用",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "システム音声を共有（次回の共有に適用）",
    "screenShareQualityPopover.screenShareQuality": "画面共有の品質",
    "securitySettings.showingTheLastReadingThatLoaded":
        "最後に読み込めた測定値を表示しています。古い可能性があります。",
    "securitySettings.securityEncryption": "セキュリティと暗号化",
    "securitySettings.setUpRecoverySoYourCross":
        "リカバリーを設定すると、クロス署名のIDと暗号化されたメッセージ履歴が、すべてのデバイスでサインアウトしても保持されます。",
    "securitySettings.verification": "検証",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "このセッションの暗号化状態は不明です。",
    "securitySettings.endToEndEncryption": "エンドツーエンド暗号化",
    "securitySettings.crossSigning": "クロス署名",
    "securitySettings.recoverySecureBackup": "リカバリー（安全なバックアップ）",
    "securitySettings.keysInSecretStorage": "安全なストレージ内のキー",
    "securitySettings.passphraseUnlock": "パスフレーズでロック解除",
    "securitySettings.thisSession": "このセッション",
    "securitySettings.backupKeyOnThisSession":
        "このセッションのバックアップキー",
    "securitySettings.statusUnknown": "不明",
    "securitySettings.statusReady": "準備完了",
    "securitySettings.statusSetUp": "設定済み",
    "securitySettings.statusStored": "保存済み",
    "securitySettings.statusNotStored": "未保存",
    "securitySettings.statusAvailable": "利用可能",
    "securitySettings.statusKeyOnly": "キーのみ",
    "securitySettings.statusMatches": "一致",
    "securitySettings.statusNotLoaded": "未読み込み",
    "securitySettings.recoveryKeyId": "リカバリーキーID:",
    "securitySettings.setUpRecovery": "リカバリーを設定",
    "securitySettings.approveOnAccountPageHint":
        "サーバーがアカウントページでの承認を求める場合があります。",
    "securitySettings.approveOnAccountPage": "アカウントページで承認",
    "securitySettings.approveOnAccountPageBody":
        "サーバーがこの変更の許可を求めています。アカウントページを開いて暗号IDのリセットを承認し、戻って続行してください。",
    "securitySettings.approveOnAccountPageRetry":
        "サーバーはまだ承認を確認できていません。アカウントページで承認してから続行してください。",
    "securitySettings.openAccountPage": "アカウントページを開く",
    "securitySettings.iVeApprovedIt": "承認しました",
    "securitySettings.weLlCreateA": "作成するのは",
    "securitySettings.recoveryKey": "リカバリーキー",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "です。これは暗号化された履歴を解錠し、新しいセッションを検証するワンタイムコードです。パスワードマネージャーなど安全な場所に保管してください。表示は一度きりで、こちらでは復元できません。",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "暗号キーを作成するにはアカウントのパスワードを確認してください。",
    "securitySettings.accountPassword": "アカウントのパスワード",
    "securitySettings.alsoLetMeUnlockWithA":
        "自分で選んだパスフレーズでも解錠できるようにする（任意 - リカバリーキーは引き続き有効で、表示もされます）。",
    "securitySettings.recoveryPassphrase": "リカバリーパスフレーズ",
    "securitySettings.atLeastCharactersWeCanT":
        "{MIN_PASSPHRASE_LENGTH}文字以上。こちらではリセットできません。",
    "securitySettings.settingUp": "設定中…",
    "securitySettings.continue": "続行",
    "securitySettings.saveYourRecoveryKey": "リカバリーキーを保存",
    "securitySettings.thisIsShown": "この表示は",
    "securitySettings.onlyOnce": "一度きりです。",
    "securitySettings.storeItNowWithoutItYou":
        "今すぐ保存してください - これがないと、セッションへのアクセスを失ったときに暗号化された履歴を復元できません。",
    "securitySettings.copied": "コピーしました",
    "securitySettings.copyKey": "キーをコピー",
    "securitySettings.youCanAlsoUnlockWithThe":
        "選択したパスフレーズでも解錠できます。パスフレーズを忘れたときの唯一の手段なので、キーは必ず保管してください。",
    "securitySettings.iVeSavedMyRecoveryKey":
        "リカバリーキーは安全な場所に保管しました。",
    "securitySettings.done": "完了",
    "securitySettings.keysNotOnServer":
        "クロス署名キーがサーバーに届いていません",
    "securitySettings.keysNotOnServerHint":
        "このセッションがリカバリー設定時に生成しましたが、アップロードが完了しなかったため、どのセッションも互いを検証できません。今すぐアップロードして修正してください。",
    "securitySettings.uploadKeys": "キーをアップロード",
    "securitySettings.couldNotUploadKeys": "キーをアップロードできませんでした",
    "securitySettings.recoveryIsSetUp": "リカバリーは設定済みです",
    "securitySettings.yourCrossSigningKeysAndA":
        "クロス署名キーとキーバックアップはサーバーに安全に保存され、リカバリーキーで保護されています。",
    "securitySettings.recoveryIsNotSetUp": "リカバリーは設定されていません",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "このアカウントにはリカバリーキーもキーバックアップもありません。以下の手順を完了してください。",
    "securitySettings.turnOn": "オンにする",
    "securitySettings.resetRecovery": "リカバリーをリセット",
    "securitySettings.lostYourRecoveryKey": "リカバリーキーを紛失しましたか？",
    "securitySettings.resettingCreatesA": "リセットすると",
    "securitySettings.new": "新しい",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "リカバリーキーが作成され、現在のバックアップが置き換わります。古いリカバリーキーは使えなくなり、他のセッションの再検証が必要になる場合があります。現在のキーを紛失した場合にのみ行ってください。",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "古いリカバリーキーとバックアップはリセットされましたが、新しいリカバリーは作成されていません。今すぐ設定を完了してください。完了するまで、新しいセッションでメッセージを復元できません。",
    "securitySettings.working": "処理中…",
    "securitySettings.finishSettingUpRecovery": "リカバリーの設定を完了",
    "securitySettings.confirmYourAccountPasswordToReset":
        "リカバリーをリセットするにはアカウントのパスワードを確認してください。",
    "securitySettings.resetting": "リセット中…",
    "securitySettings.resetCreateNewKey": "リセットして新しいキーを作成",
    "securitySettings.messageHistoryBackup": "メッセージ履歴のバックアップ",
    "securitySettings.verifyThisSessionRestoreHistory":
        "このセッションを検証して履歴を復元",
    "securitySettings.recoveryKey2": "リカバリーキー",
    "securitySettings.passphrase": "パスフレーズ",
    "securitySettings.enterYour":
        "このセッションを検証し、暗号化されたメッセージ履歴を復元するには、",
    "securitySettings.recoveryPassphrase2": "リカバリーパスフレーズ",
    "securitySettings.toVerifyThisSessionAndRestore": "を入力してください。",
    "securitySettings.offlineMessages": "オフラインメッセージ",
    "securitySettings.offlineMessagesOn": "オン",
    "securitySettings.offlineMessagesOff": "オフ",
    "securitySettings.offlineMessagesHelp":
        "サーバー上に代理セッションを保持し、すべてのセッションがオフラインの間に送られたメッセージを新しくサインインした端末で読めるようにします。",
    "securitySettings.turnOnOfflineMessages":
        "オフラインメッセージをオンにする",
    "securitySettings.enterYourToTurnOnOffline":
        "オフラインメッセージをオンにするには、",
    "securitySettings.toTurnOnOfflineMessages": "を入力してください。",
    "securitySettings.offlineMessagesTurnedOn":
        "オフラインメッセージがオンになりました。",
    "securitySettings.offlineMessagesFailed":
        "オフラインメッセージをオンにできませんでした。しばらくしてからもう一度お試しください。",
    "securitySettings.thisSessionIsNowVerified":
        "このセッションは検証済みになりました",
    "securitySettings.encryptedHistoryRestored":
        "暗号化された履歴を復元しました",
    "securitySettings.couldNotSetUpRecovery":
        "リカバリーを設定できませんでした",
    "securitySettings.couldNotResetRecovery":
        "リカバリーをリセットできませんでした",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "リカバリーの設定を完了できませんでした",
    "securitySettings.couldNotVerifyThisSession":
        "このセッションを検証できませんでした",
    "serverSettings.scanningServer": "サーバーをスキャン中…",
    "serverSettings.what": "以下は",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "が通知する機能です。「不明」と表示される項目はサーバーが通知しておらず、使用時にのみ検出されます。",
    "serverSettings.accountMessaging": "アカウントとメッセージング",
    "serverSettings.voiceVideoCallingMatrixrtc": "音声/ビデオ通話 (MatrixRTC)",
    "serverSettings.server": "サーバー",
    "serverSettings.latestSpecVersion": "最新の仕様バージョン",
    "serverSettings.defaultRoomVersion": "既定のルームバージョン",
    "serverSettings.advertisedFeatures": "通知されている機能 ({length})",
    "serverSettings.supported": "対応",
    "serverSettings.notSupported": "非対応",
    "serverSettings.unknown": "不明",
    "serverSettings.changePassword": "パスワードを変更",
    "serverSettings.changeDisplayName": "表示名を変更",
    "serverSettings.changeAvatar": "アバターを変更",
    "serverSettings.manageEmailsPhoneNumbers": "メール/電話番号を管理",
    "serverSettings.threads": "スレッド",
    "serverSettings.privateReadReceipts": "非公開の既読通知",
    "serverSettings.sfuDiscoveryRtcFoci": "SFUディスカバリ (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup": "遅延イベント（通話の後片付け）",
    "serverSettings.failedToReadServerCapabilities":
        "サーバー機能を読み取れませんでした",
    "sessionSettings.sessionName": "セッション名",
    "sessionSettings.current": "現在",
    "sessionSettings.rename": "名前を変更",
    "sessionSettings.signOut": "サインアウトしますか？",
    "sessionSettings.signOut2": "サインアウト",
    "sessionSettings.manageAtProvider": "管理",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "このセッションをサインアウトするにはアカウントのパスワードを確認してください。",
    "sessionSettings.accountPassword": "アカウントのパスワード",
    "sessionSettings.signingOut": "サインアウト中…",
    "sessionSettings.encryption": "暗号化",
    "sessionSettings.lastSeen": "最終アクセス: {time}",
    "sessionSettings.active": "有効",
    "sessionSettings.unavailable": "利用不可",
    "sessionSettings.thisDeviceSKey": "このデバイスのキー",
    "sessionSettings.loadingDeviceKey": "デバイスキーを読み込み中…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "このセッションでエンドツーエンド暗号化を開始できませんでした。暗号化されたルームではプレースホルダーが表示されます。",
    "sessionSettings.encryptNewDirectMessages":
        "新しいダイレクトメッセージを暗号化",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "相手のアプリが復号できない場合はオフに",
    "identityChange.own":
        "クロス署名キーが変更されました。暗号化されたメッセージを信頼する前に、このセッションを再検証するか、リセットして各デバイスに再署名してください。",
    "identityChange.other":
        "{user} のクロス署名IDが変更されました。新しいIDを承認するまで、その相手への暗号化メッセージは保留されます。",
    "identityChange.accept": "新しいIDを承認",
    "identityChange.withdraw": "検証を取り消す",
    "identityChange.dismiss": "ID警告を閉じる",
    "sessionSettings.excludeInsecureDevices":
        "クロス署名されていないデバイスを除外",
    "sessionSettings.excludeInsecureDevicesHelp":
        "互いのメッセージを読めなくなります",
    "sessionSettings.onlySendToVerifiedDevices": "検証済みのデバイスにのみ送信",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "未認証の端末 (自分の端末も含む) には届きません",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "このアカウントに現在サインインしているデバイス。",
    "sessionSettings.refreshing": "更新中…",
    "sessionSettings.refresh": "更新",
    "sessionSettings.loadingSessions": "セッションを読み込み中…",
    "sessionSettings.otherSessions": "他のセッション {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "他のセッションはありません - サインインしているのはここだけです。",
    "sessionSettings.failedToLoadSessions": "セッションを読み込めませんでした",
    "sessionSettings.failedToRenameSession":
        "セッション名を変更できませんでした",
    "sessionSettings.failedToSignOutSession":
        "セッションをサインアウトできませんでした",
    "sessionSettings.couldNotStartVerification": "検証を開始できませんでした",
    "shareLocationDialog.shareLocation": "位置情報を共有",
    "shareLocationDialog.sendOnce": "1回だけ送信",
    "shareLocationDialog.shareLive": "ライブ共有",
    "shareLocationDialog.locating": "位置を取得中…",
    "shareLocationDialog.useMyCurrentLocation": "現在地を使用",
    "shareLocationDialog.descriptionOptional": "説明（任意）",
    "shareLocationDialog.eGHomeTheCafOn": "例: 自宅、5丁目通り沿いのカフェ…",
    "shareLocationDialog.duration": "期間",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "ライブ位置情報は、停止するかタイマーが終了するまでこのルームと共有されます。",
    "shareLocationDialog.sharing": "共有中…",
    "shareLocationDialog.share": "共有",
    "shareLocationDialog.failedToStartLiveLocation":
        "ライブ位置情報を開始できませんでした",
    "shareLocationDialog.failedToShareLocation":
        "位置情報を共有できませんでした",
    "shareTargetSheet.fileSWerenTAddedShares":
        "{droppedFiles}件のファイルは追加されませんでした。共有は{SHARE_MAX_FILES}件まで、1件あたり{value} MB、合計{value2} MBまでです。",
    "shareTargetSheet.addAMessage": "メッセージを追加…",
    "shareTargetSheet.searchRooms": "ルームを検索",
    "shareTargetSheet.noJoinedRoomsFound": "参加中のルームが見つかりません",
    "shareTargetSheet.send": "送信",
    "shareTargetSheet.shareToARoom": "ルームに共有",
    "spaceLandingPanel.loadingRooms": "ルームを読み込み中…",
    "spaceLandingPanel.browseRooms": "ルームを探す",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "{spaceName} のルームにまだ参加していません。1つ選んで始めてください。",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "{spaceName} にはまだルームがありません。",
    "spaceLandingPanel.thisSpace": "このスペース",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "{value} に参加できませんでした。ルーム一覧の「ルームを探す」から試してください。",
    "spaceLandingPanel.thatRoom": "そのルーム",
    "spaceSidebar.directMessages": "ダイレクトメッセージ",
    "spaceSidebar.outsideSpaces": "スペース外のルーム",
    "spaceSidebar.home": "ホーム",
    "spaceSidebar.addASpace": "スペースを追加",
    "spaceSidebar.exploreRooms": "ルームを探す",
    "spaceSidebar.folderColor": "フォルダの色",
    "spaceSidebar.addExistingRoomToSpace": "既存のルームをスペースに追加",
    "spaceSidebar.noRoomsAvailableToAdd": "追加できるルームがありません。",
    "spaceSidebar.spaceSettings": "スペース設定",
    "spaceSidebar.copySpaceLink": "スペースリンクをコピー",
    "spaceSidebar.markAsRead": "既読にする",
    "spaceSidebar.createRoom": "ルームを作成",
    "spaceSidebar.addExistingRoom": "既存のルームを追加",
    "spaceSidebar.removeFromFolder": "フォルダから削除",
    "spaceSidebar.newFolder": "新しいフォルダ",
    "spaceSidebar.clickAgainToLeave": "もう一度クリックで退出",
    "spaceSidebar.leaveSpace": "スペースを退出",
    "spaceSidebar.setColor": "色を設定",
    "spaceSidebar.dissolveFolder": "フォルダを解散",
    "spaceSidebar.folder": "フォルダー",
    "pinnedRooms.pinToSidebar": "サイドバーにピン留め",
    "pinnedRooms.unpinFromSidebar": "サイドバーからピン留めを解除",
    "pinnedRooms.saveFailed":
        "ピン留めしたルームを更新できませんでした。もう一度お試しください。",
    "spaceSidebar.liveBadge": "ライブ",
    "spaceSidebar.inVoiceCount": "通話中 {count} 人",
    "spaceSidebar.moreParticipants": "+{count} 人",
    "splash.restoringSession": "セッションを復元中…",
    "stickerPicker.searchStickers": "ステッカーを検索…",
    "stickerPicker.searchStickers2": "ステッカーを検索",
    "stickerPicker.noStickerPacksAvailable":
        "利用できるステッカーパックがありません",
    "stickerPicker.myStickers": "マイステッカー",
    "stickerPicker.myStickers2": "マイステッカー",
    "stickerPicker.openEmoteSettings": "ステッカーパックを追加または作成",
    "swfEmbed.adobeFlash": "Adobe Flash",
    "telegramImport.title": "Telegram ステッカーパックをインポート",
    "telegramImport.linkLabel": "ステッカーパックのリンクまたは名前",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "ボットトークン",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "任意です。内蔵のステッカーサービスが利用できない場合にのみ必要です。無料のトークンは @BotFather から取得できます。このページを開いている間だけ保持されます。",
    "telegramImport.useOwnToken": "自分のボットトークンを使う",
    "telegramImport.proxyUnavailable":
        "内蔵のステッカーサービスは現在利用できません。代わりに自分のボットトークンでインポートできます。",
    "telegramImport.import": "インポート",
    "telegramImport.importing": "インポート中...",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "Telegram のステッカーリンクまたはパック名ではありません。",
    "telegramImport.tokenRequired":
        "インポートするにはボットトークンを入力してください。",
    "telegramImport.empty": "このステッカーパックにはステッカーがありません。",
    "telegramImport.cancelled":
        "インポートをキャンセルしました。{total} 個中 {imported} 個のステッカーをインポートしました。",
    "telegramImport.doneWithFailures":
        "{title} から {total} 個中 {imported} 個のステッカーをインポートしました。{failed} 個はインポートできませんでした。",
    "telegramImport.done":
        "{title} から {total} 個中 {imported} 個のステッカーをインポートしました。",
    "telegramImport.failed": "Telegram がエラーを返しました: {message}",
    "telegramImport.failedGeneric":
        "ステッカーパックをインポートできませんでした。",
    "themeColorEditor.themeColors": "テーマの色",
    "themeColorEditor.presetName": "プリセット名",
    "themeColorEditor.savePreset": "プリセットを保存",
    "themeColorEditor.import": "インポート",
    "themeColorEditor.pasteThemeCode": "テーマコードを貼り付け",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "現在のプリセットをクリップボードにコピー",
    "themeColorEditor.copied": "コピーしました",
    "themeColorEditor.presets": "プリセット",
    "themeColorEditor.delete": "削除しますか？",
    "themeColorEditor.confirmDelete": "{name} の削除を確認",
    "themeColorEditor.rename": "名前を変更",
    "themeColorEditor.delete2": "{name} を削除",
    "themeColorEditor.readOnlyPreset": "読み取り専用プリセット",
    "themeColorEditor.duplicateToCustomize": "複製してカスタマイズ",
    "themeColorEditor.colors": "色",
    "themeColorEditor.backgrounds": "背景",
    "themeColorEditor.resetToDefault": "既定に戻す",
    "themeColorEditor.text": "テキスト",
    "themeColorEditor.accentsSemantics": "アクセントと意味付け",
    "themeColorEditor.presence": "プレゼンス",
    "themeColorEditor.details": "詳細",
    "themeColorEditor.contrastWarnings": "コントラストの警告",
    "themeColorEditor.messageDisplay": "メッセージ表示",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "このデバイスにのみ保存されます。アカウント間では同期されません。",
    "themeColorEditor.interfaceScale": "インターフェースの倍率: {percent}%",
    "themeColorEditor.messageTextScale": "メッセージの文字サイズ: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "チャットのメッセージと入力欄だけを拡大縮小します。",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "アプリ全体の文字と余白を拡大縮小します。",
    "themeColorEditor.font": "フォント",
    "themeColorEditor.custom": "カスタム - {customFontName}",
    "themeColorEditor.replaceCustomFont": "カスタムフォントを差し替え…",
    "themeColorEditor.uploadCustomFont": "カスタムフォントをアップロード…",
    "themeColorEditor.themeFont": "テーマのフォント",
    "themeColorEditor.themeCss": "テーマの CSS",
    "themeColorEditor.themeCssHint":
        "共有するテーマのリンクや同期されたテーマに含まれます。リンク、インポート、外部のフォントや画像は削除されます。",
    "themeColorEditor.themeCssRemoved":
        "一部のルールは破棄されます。外部リソースを読み込むか、CSS が不完全です。",
    "themeCss.migrated":
        "カスタム CSS をテーマ「{name}」に移動しました（設定 > 外観 > テーマエディター）。",
    "themeCss.migratedPartly":
        "カスタム CSS をテーマ「{name}」に移動しました（設定 > 外観 > テーマエディター）。外部リソースを読み込むルールは削除されました。",
    "themeCss.migrateDropped":
        "以前のカスタム CSS は、外部リソースだけを読み込むか読み取れないため、テーマに移せませんでした。このデバイスには残っています。",
    "themeCss.migrateTooLarge":
        "以前のカスタム CSS はテーマに移すには大きすぎるため、このデバイスに残しました。",
    "themeCss.migratedName": "マイテーマ",
    "themeColorEditor.themeCssRecovery":
        "ルールのせいで Zam が使えなくなったら、アドレスに ?nocustomcss を付けて開くと、テーマの CSS がオフになって元に戻せます。",
    "themeColorEditor.themeFontHint":
        "テーマコードに含まれます。テーマを保存すると、ご自身のサーバーに保存されます。",
    "themeColorEditor.chooseFont": "フォントを選択",
    "themeColorEditor.saveFont": "フォントを保存",
    "themeColorEditor.removeFont": "フォントを削除",
    "themeColorEditor.fontReadyToSave":
        "{name} の準備ができました。保存時にアップロードされます。",
    "themeColorEditor.fontInUse": "現在のフォント: {name}",
    "themeColorEditor.fontTooLarge":
        "フォントファイルは 2 MB 以下にしてください。",
    "themeColorEditor.fontUnavailable":
        "この端末ではこのフォントを読み込めませんでした: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "ブラウザーがこのフォントの読み込みを完了しませんでした。iPhone と iPad のロックダウンモードはカスタムフォントをブロックします。",
    "themeColorEditor.fontLoadTimedOut.app":
        "このフォントの読み込みが完了しませんでした。iPhoneとiPadのロックダウンモードはカスタムフォントをブロックします。",
    "themeColorEditor.fontNotAFont":
        "このファイルは使用できるフォントではありません。",
    "themeColorEditor.fontUnsupportedType":
        ".woff2、.woff、.ttf、.otf のフォントを選択してください。",
    "themeColorEditor.fontUploadFailed":
        "フォントをアップロードできませんでした。もう一度お試しください。",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2、.ttf、.otf で最大10 MB。このデバイスにのみ保存されます。",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "いろはにほへと ちりぬるを わかよたれそ つねならむ",
    "themeColorEditor.cannotSavePreset": "プリセットを保存できません",
    "themeColorEditor.notAValidThemeCode": "有効なテーマコードではありません",
    "themeColorEditor.imported": "インポートしました",
    "themeColorEditor.fromRepo": "{repo} から (v{version})",
    "themeCode.applyTheme": "テーマを適用",
    "themeCode.applied": "テーマ「{name}」を適用しました",
    "themeCode.undo": "元に戻す",
    "themeCode.placeholder": "[Zamのテーマ: {name}]",
    "themeCode.placeholderUnnamed": "[Zamのテーマ]",
    "themeRepo.apply": "適用",
    "themeRepo.fetchFailed":
        "テーマをダウンロードできませんでした (HTTP {status})。",
    "themeRepo.invalidTheme": "このテーマファイルは無効です。",
    "themeRepo.notInstalled": "このテーマはもうインストールされていません。",
    "themeRepo.updateHint":
        "このテーマをリポジトリの v{version} で置き換えます。ローカルの変更は失われます。",
    "themeRepo.updated": "{name} を v{version} に更新しました。",
    "themeColorEditor.cannotImportPreset": "プリセットをインポートできません",
    "themeColorEditor.copy": "{activePresetName} (コピー)",
    "threadPanel.thread": "スレッド",
    "threadPanel.collapseThread": "スレッドを折りたたむ",
    "threadPanel.expandThread": "スレッドを展開",
    "threadPanel.closeThread": "スレッドを閉じる",
    "threadPanel.noRepliesYetStartTheThread":
        "まだ返信はありません。下からスレッドを始めてください。",
    "threadPanel.loadOlderReplies": "古い返信を読み込む",
    "bridgedChannels.voice": "ボイスチャンネル",
    "bridgedChannels.stage": "ステージチャンネル",
    "bridgedChannels.announcement": "アナウンスチャンネル",
    "bridgedChannels.forum": "フォーラム",
    "bridgedChannels.media": "メディアチャンネル",
    "bridgedChannels.privateThread": "プライベートスレッド",
    "bridgedThreads.joinFailed": "スレッドに参加できませんでした。",
    "bridgedThreads.joinThread": "スレッドに参加",
    "bridgedThreads.threadRooms": "スレッドルーム",
    "bridgedThreads.thread": "スレッド",
    "bridgedThreads.goToParent": "{name} に移動",
    "bridgedThreads.memberCount": "{count, plural, other {# 人のメンバー}}",
    "threadsListPanel.threads": "スレッド",
    "threadsListPanel.closeThreadsPanel": "スレッドパネルを閉じる",
    "threadsListPanel.noThreadsInThisRoomYet":
        "このルームにはまだスレッドがありません。",
    "threadsListPanel.youParticipated": "参加済み",
    "threadsListPanel.unreadMentions": "未読のメンション",
    "threadsListPanel.unreadReplies": "未読の返信",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "このルームのスレッドを読み込めませんでした。",
    "threadsListPanel.unknownSender": "不明",
    "threadsListPanel.allThreads": "すべてのスレッド",
    "threadsListPanel.myThreads": "自分のスレッド",
    "threadsListPanel.filterThreads": "スレッドを絞り込む",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "ここで開始または返信したスレッドはありません。",
    "storageBanner.outOfStorage":
        "デバイスの空き容量がありません。空きを確保するまで、Zamはメッセージや暗号化キーを保存できません。",
    "storageBanner.lowStorage":
        "デバイスの空き容量がほとんどありません（残り {free}）。早めに空きを確保してください。そうしないとZamはメッセージや暗号化キーを保存できません。",
    "storageBanner.checkAgain": "再確認",
    "storageBanner.dismissLowStorageWarning": "容量警告を閉じる",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Zam をホーム画面に追加してください(共有、ホーム画面に追加)。Safari はインストールされていないサイトのデータを 1 週間後に削除し、ログイン情報や暗号鍵も失われます。",
    "installBanner.dismiss": "インストールの案内を閉じる",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "ホームサーバーが月間アクティブユーザー数の上限に達したため、現在このアカウントはメッセージの送信や同期ができません。",
    "usageLimits.bannerDisabled":
        "ホームサーバーが管理者によって無効化されたため、現在このアカウントはメッセージの送信や同期ができません。",
    "usageLimits.bannerResource":
        "このアカウントはホームサーバーの利用上限に達したため、現在一部の操作がブロックされています。",
    "usageLimits.bannerMediaQuota":
        "ホームサーバーのメディアアップロード枠を使い切りました。リセットされるとアップロードできるようになります。",
    "usageLimits.canUpgrade":
        "プランをアップグレードするとこの上限が引き上げられます。",
    "usageLimits.learnMore": "詳細",
    "usageLimits.contactAdmin": "サーバー管理者に連絡",
    "usageLimits.dismiss": "利用上限の警告を閉じる",
    "usageLimits.toastResource":
        "利用上限に達したため、ホームサーバーがこのアカウントをブロックしています。",
    "usageLimits.toastMediaQuota":
        "アップロードに失敗しました: メディアのアップロード上限に達しています。",
    "usageLimits.toastRateLimited":
        "サーバーがメディア転送を制限しています。しばらくしてからもう一度お試しください。",
    "usageLimits.toastRateLimitedFor":
        "サーバーがメディア転送を制限しています。{seconds} 秒後にもう一度お試しください。",
    "updateBanner.dismissUpdateNotification": "更新通知を閉じる",
    "updateBanner.installFailed": "インストールに失敗しました",
    "userPicker.remove": "{userId} を削除",
    "userPicker.searching": "検索中…",
    "userPicker.noMatchingUsers": "一致するユーザーはいません",
    "userPicker.available":
        "{optionCount, plural, other {#件の結果が利用可能}}",
    "userPicker.invite": "{candidateShown} を招待",
    "userPicker.alreadyAdded": "追加済み",
    "userPicker.alreadyInThisRoom": "すでにこのルームに参加しています",
    "userPicker.sendAnInviteToThisExact": "このユーザーIDに招待を送信",
    "userPicker.noMatchesTypeAFullUser": "一致なし。完全なユーザーID（例:",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "）を入力すると、ディレクトリに一覧されていない人を招待できます。",
    "userPicker.searchForPeople": "人を検索…",
    "userPicker.userSearchFailedYouCanStill":
        "ユーザー検索に失敗しました - 完全なユーザーIDを直接入力できます。",
    "userProfileCard.copyUserId": "ユーザーIDをコピー",
    "userProfileCard.copied": "コピーしました",
    "userProfileCard.localTime": "{localTime} の現地時間 ({timezone})",
    "userProfileCard.notAMemberOfThisRoom":
        "このルームのメンバーではありません",
    "userProfileCard.powerLevel": "権限レベル: {level}",
    "userProfileCard.powerLevelCreator": "権限レベル: 作成者",
    "userProfileCard.mutualRooms": "共通のルーム: {total}",
    "userProfileCard.more": "他 {moreCount} 件",
    "userProfileCard.mentionGroups": "メンショングループ",
    "userProfileCard.sessions": "セッション",
    "userProfileCard.sessionsCount": "セッション: {total}",
    "userProfileCard.refreshSessions":
        "サーバーに現在のセッションを問い合わせる",
    "userProfileCard.noKnownSessions":
        "このセッションは相手のセッションを1つも把握していないため、相手はあなたの暗号化メッセージを読めません。",
    "userProfileCard.couldNotLoadSessions":
        "相手のセッションを読み込めませんでした",
    "userProfileCard.keysChanged": "キーが変更されました",
    "userProfileCard.keysChangedHint":
        "「キーが変更されました」と表示されるセッションは、このセッションが引き継げなかった新しいキーを持っています。サインアウトしてサインインし直す必要があるかもしれません。",
    "userProfileCard.opening": "開いています…",
    "userProfileCard.message": "メッセージ",
    "userProfileCard.verifyUser": "ユーザーを検証",
    "userProfileCard.kicking": "キック中…",
    "userProfileCard.confirmKick": "キックしますか？",
    "userProfileCard.kick": "キック",
    "userProfileCard.banning": "BAN中…",
    "userProfileCard.confirmBan": "BANしますか？",
    "userProfileCard.ban": "BAN",
    "userProfileCard.couldNotStartVerification": "検証を開始できませんでした",
    "userProfileCard.couldNotCopyToClipboard":
        "クリップボードにコピーできませんでした",
    "userProfileCard.couldNotOpenDm": "DMを開けませんでした",
    "userProfileCard.couldNotKick": "キックできませんでした",
    "userProfileCard.couldNotBan": "BANできませんでした",
    "verificationModal.thisSessionIsNowTrusted":
        "このセッションは信頼済みになりました。",
    "verificationModal.theirIdentityIsNowVerified":
        "相手のIDは検証済みになりました。",
    "verificationModal.noTrustWasEstablishedYouCan":
        "信頼は確立されませんでした。いつでもやり直せます。",
    "verificationModal.didYourOtherSessionJustScan":
        "他のセッションがこのコードを今読み取りましたか？",
    "verificationModal.didJustScanThisCode":
        "{otherUserId} がこのコードを今読み取りましたか？",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "自分で今スキャンした場合のみ確認してください。",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "相手が今スキャンするのを見た場合のみ確認してください。",
    "verificationModal.no": "いいえ",
    "verificationModal.yesIScannedIt": "はい、スキャンしました",
    "verificationModal.deviceWithThisUser": "このユーザーのデバイス",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "他のあなたの {value} に同じ絵文字が同じ順序で表示されることを確認してください。",
    "verificationModal.theyDonTMatch": "一致しません",
    "verificationModal.confirming": "確認中…",
    "verificationModal.theyMatch": "一致します",
    "verificationModal.verificationCodeForYourOtherSession":
        "他のセッションの検証コード",
    "verificationModal.verificationCodeFor": "{otherUserId} の検証コード",
    "verificationModal.scanThisWithYourOtherSession":
        "他のセッションでこれをスキャンしてください。",
    "verificationModal.askThemToScanThisCode":
        "相手にこのコードをスキャンしてもらってください。",
    "verificationModal.noCodeToShowRightNow": "表示できるコードがありません。",
    "verificationModal.couldNotLoadTheScanner":
        "スキャナーを読み込めませんでした。",
    "verificationModal.scanAgain": "もう一度スキャン",
    "verificationModal.compareAShortListOfEmoji":
        "短い絵文字のリストを比較して検証するか、QRコードを使用してください。",
    "verificationModal.compareEmoji": "絵文字を比較",
    "verificationModal.showACodeForTheOther": "相手がスキャンするコードを表示",
    "verificationModal.scanTheirCodeWithTheCamera":
        "カメラで相手のコードをスキャン",
    "verificationModal.chooseADifferentMethod": "別の方法を選ぶ",
    "verificationModal.waitingForTheOtherSideTo": "相手の確認を待っています…",
    "verificationModal.verifyYourOtherSession": "他のセッションを検証",
    "verificationModal.verify": "{value} を検証",
    "verificationModal.couldNotConfirmTheMatch": "一致を確認できませんでした",
    "verificationModal.couldNotReportTheMismatch":
        "不一致を報告できませんでした",
    "verificationModal.session": "セッション",
    "videoTile.watchingCount": "{count}人が視聴中",
    "videoTile.watchers": "視聴中",
    "videoTile.noWatchers": "視聴者はいません",
    "videoTile.maybeWatching": "{name}(視聴中の可能性あり)",
    "videoTile.muteShareAudio": "画面共有の音声をミュート",
    "videoTile.unmuteShareAudio": "画面共有の音声のミュートを解除",
    "videoTile.shareVocalCut": "共有音声の上でも声を聞き取りやすくする",
    "videoTile.fullscreen": "全画面",
    "videoTile.exitFullscreen": "全画面を終了",
    "videoTile.pictureInPicture": "ピクチャーインピクチャー",
    "videoTile.exitPictureInPicture": "ピクチャーインピクチャーを終了",
    "voiceAudioSettings.device": "デバイス",
    "voiceAudioSettings.inputDevice": "入力デバイス",
    "videoTile.stopWatching": "視聴をやめる",
    "videoTile.watchStream": "配信を見る",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "保存されたマイクが見つかりません - 再び利用できるまで既定のマイクを使用します。",
    "voiceAudioSettings.microphoneLevel": "マイクのレベル",
    "voiceAudioSettings.stopTest": "テストを停止",
    "voiceAudioSettings.testMic": "マイクをテスト",
    "voiceAudioSettings.outputDevice": "出力デバイス",
    "voiceAudioSettings.chooseOutputDevice": "出力デバイスを選択…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "このプラットフォームでは音声出力はOSが制御します。",
    "voiceAudioSettings.testSpeaker": "スピーカーをテスト",
    "voiceAudioSettings.callVolume": "通話の音量",
    "voiceAudioSettings.incomingCallAudio": "着信音",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "着信音 - これが動いても何も聞こえない場合は、選択中の出力デバイスとシステム音量を確認してください。",
    "voiceAudioSettings.voiceProcessing": "音声処理",
    "voiceAudioSettings.noiseSuppression": "ノイズ抑制",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "既定。声の大きさを一定に保ちます。",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "ここでは FastEnhancer が動作しません。RNNoise を使用します。",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "CPU 使用は約 3 分の 1、効果はやや控えめ",
    "voiceAudioSettings.noiseSuppressionGpu": "GPUアクセラレーション",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "CPU の負荷を下げ、約 11 ms 遅延が増えます",
    "voiceAudioSettings.noiseSuppressionNpu": "NPUアクセラレーション（試験的）",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "パソコンの AI チップを使い、CPU と GPU の負荷を下げます",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "対応する NPU が見つかりません。AI チップと、Windows 11 24H2 以降または macOS 14.4 以降が必要です。",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint": "軽量で安定。端末上で動作します",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "ここでは RNNoise が動作しません。基本の抑制を使用します。",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint": "プラグイン提供。端末上で動作します",
    "voiceAudioSettings.nsPluginUnavailable":
        "プラグインがオフです。FastEnhancer を使用します。",
    "voiceAudioSettings.nsPluginCantRun":
        "この端末では動作しません。FastEnhancer を使用します。",
    "voiceAudioSettings.nsPluginUnsupported":
        "ここではプラグインを使えません。基本の抑制を使用します。",
    "voiceAudioSettings.nsPluginMissing": "プラグインフィルター（無効）",
    "voiceAudioSettings.nsBrowser": "ブラウザ",
    "voiceAudioSettings.nsBrowser.app": "標準",
    "voiceAudioSettings.nsOff": "オフ",
    "voiceAudioSettings.nsDeepFilterHint":
        "端末上の AI。初回に 11 MB をダウンロードします。",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "ここでは DeepFilterNet3 が動作しません。基本の抑制を使用します。",
    "voiceAudioSettings.nsBrowserHint": "一定の背景音だけを取り除きます",
    "voiceAudioSettings.nsOffHint":
        "マイクの音はノイズ除去なしで送信されます。",
    "voiceAudioSettings.echoCancellation": "エコーキャンセル",
    "voiceAudioSettings.autoGainControl": "自動ゲイン制御",
    "voiceAudioSettings.agcNormalize": "ノーマライズ",
    "voiceAudioSettings.agcNormalizeHint": "ノイズ除去後に音量を均一化",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "ブラウザ",
    "voiceAudioSettings.agcBrowser.app": "標準",
    "voiceAudioSettings.agcOff": "オフ",
    "voiceAudioSettings.agcZamHint": "WebRTC の AGC2 (ノイズ除去後)",
    "voiceAudioSettings.agcBrowserHint":
        "システムのマイク音量が変わることがあります",
    "voiceAudioSettings.agcOffHint": "システムの音量のまま送信",
    "voiceAudioSettings.normalizeVoices": "声の音量を均一にする",
    "voiceAudioSettings.normalizeVoicesHint":
        "小さい声を上げ、大きい声を下げます",
    "voiceAudioSettings.normalizeSoundboard": "サウンドボードの音量を均一化",
    "voiceAudioSettings.normalizeSoundboardHint":
        "すべてのサウンドを同じくらいの音量で再生",
    "voiceAudioSettings.shareVocalCut":
        "共有音声の上でも声を聞き取りやすくする",
    "voiceAudioSettings.shareVocalCutHint":
        "共有音声とサウンドボードの声の帯域を下げます",
    "voiceAudioSettings.shareVocalCutOnlyTalking": "誰かが話している間だけ",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "誰も話していないときは共有音声をそのまま再生します。",
    "voiceAudioSettings.pushToTalk": "押して話す",
    "voiceAudioSettings.pushToTalkHint": "キーを押している間だけマイクが有効",
    "voiceAudioSettings.pushToTalkNoKey":
        "押して話すにはキーの設定が必要です。",
    "voiceAudioSettings.pushToTalkSetKey": "押して話すキーを設定",
    "voiceAudioSettings.camera": "カメラ",
    "voiceAudioSettings.cameraDisabled": "無効",
    "voiceAudioSettings.mirrorMyCamera": "カメラをミラー表示",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "自分のプレビューのみ。相手には通常どおり見えます。",
    "voiceAudioSettings.cannotWatch": "再生できないビデオ",
    "voiceAudioSettings.cannotWatchHint":
        "このデバイスで何も表示されない（または真っ黒になる）コーデックを選んでください。通話の他の人はあなたにH.264を送るようになります。Zamはストリームが届いてもデコードできない場合にもこれを自動設定します。",
    "voiceAudioSettings.videoCodec": "ビデオコーデック",
    "voiceAudioSettings.videoCodecHint":
        "自動では全員が再生できる最適なものを選びます",
    "voiceAudioSettings.videoCodecAuto": "自動",
    "voiceAudioSettings.adaptiveStream": "適応型ビデオ画質",
    "voiceAudioSettings.adaptiveStreamHint":
        "データ量を節約。次の通話から適用されます。",
    "voiceAudioSettings.shareSmoothing": "受信する画面共有をなめらかにする",
    "voiceAudioSettings.shareSmoothingHint":
        "カクつきを減らしますが、その分映像が遅れます",
    "voiceAudioSettings.shareSmoothingOff": "オフ",
    "voiceAudioSettings.stopPreview": "プレビューを停止",
    "voiceAudioSettings.preview": "プレビュー",
    "voiceAudioSettings.callSounds": "通話サウンド",
    "voiceAudioSettings.playCallSounds": "通話サウンドを再生",
    "voiceAudioSettings.customJoinSounds": "他の人の参加サウンドを再生",
    "voiceAudioSettings.customJoinSoundsHint": "参加時に各自が選んだ音を再生",
    "voiceAudioSettings.yourJoinSound": "自分の参加サウンド",
    "voiceAudioSettings.yourJoinSoundHint":
        "あなたが通話に参加したときに他の人が聞く音です。",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "サウンドボードにサウンドを追加すると選べます。",
    "voiceAudioSettings.soundVolume": "音量",
    "voiceAudioSettings.ringing": "着信音",
    "voiceAudioSettings.ringForIncomingDmCalls": "着信DM通話で鳴らす",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "ルームの通話では鳴りません",
    "voiceAudioSettings.ringtoneVolume": "着信音の音量",
    "voiceAudioSettings.ringtone": "着信音",
    "voiceAudioSettings.ringtoneDefault": "デフォルト",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "プラグインの着信音（プラグインが読み込まれていません）",
    "voiceAudioSettings.fullScreenCalls": "ロック画面に通話を表示",
    "voiceAudioSettings.fullScreenCallsHint":
        "画面を点灯します。Android で別途許可が必要です。",
    "voiceAudioSettings.fullScreenCallsAllow": "許可",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "マイクを利用できません - ブラウザの権限を確認してください",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zamはマイクを使用できません。",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "カメラを利用できません - ブラウザの権限を確認してください",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zamはカメラを使用できません。",
    "voiceCallPanel.enableAudio": "音声を有効にする",
    "voiceCallPanel.openCallView": "通話ビューを開く",
    "voiceCallPanel.connectionStats": "接続統計",
    "voiceCallPanel.openCall": "通話を開く",
    "voiceCallPanel.openCallWithVideo":
        "通話を開く ({n, plural, other {#件のビデオ}})",
    "voiceCallPanel.sharingYourScreen": "画面を共有中",
    "voiceCallPanel.shareQuality": "画面共有の品質",
    "callStats.title": "通話の接続",
    "callStats.copyJson": "JSONとしてコピー",
    "callStats.copied": "通話統計をコピーしました",
    "callStats.copyFailed": "コピーできませんでした",
    "callStats.loading": "計測中...",
    "callStats.notInCall": "通話に参加していません",
    "callStats.tcpWarning":
        "メディアがTCP経由で流れています。パケットが失われると、再送されるまで後続がすべて止まり、音声の遅れや同期ずれとして現れます。通常はファイアウォールかネットワークがUDPを遮断していることが原因です。",
    "callStats.serverSwitchedTcp":
        "通話サーバーがこのデバイスをTCPに切り替えました。このデバイスにはUDPを提供しなくなっています。UDP接続が失敗または切断してもシグナリングが動作し続けた場合にそうなり、この通話の間は記憶されるため、このデバイスから再接続するとしばらくTCPのままです。ネットワークがUDPを問題なく通せる場合もあり、ファイアウォールによる遮断とは異なります。",
    "callStats.serverCandidates": "サーバー候補",
    "callStats.serverCandidatesNoUdp": "TCPのみ（サーバーによる切り替え）",
    "callStats.publishing": "配信中",
    "callStats.listening": "受信中",
    "callStats.signalRtt": "シグナリングのping",
    "callStats.yourQuality": "あなたの接続",
    "callStats.sending": "送信",
    "callStats.receiving": "受信",
    "callStats.participant": "参加者",
    "callStats.theirQuality": "相手の接続",
    "callStats.loss": "損失",
    "callStats.jitter": "ジッター",
    "callStats.buffer": "バッファ",
    "callStats.legend":
        "「相手の接続」はサーバーが判定したその人の回線の評価なので、評価が低い場合はあなたではなく相手のネットワークが原因です。損失とジッターは、直近1秒間にあなたに届いた相手の音声に関する値です。",
    "callStats.noTransport": "未接続",
    "callStats.video": "ビデオ",
    "callStats.videoChecking": "確認中…",
    "callStats.videoSending": "送信中",
    "callStats.videoNotSending": "まだ送信されていません",
    "callStats.videoCaptureEnded": "キャプチャ停止: 再開してください",
    "callStats.videoCaptureStalled":
        "新しいフレームがありません: 共有中のウィンドウが最小化または隠れているか、カメラが使用中の可能性があります",
    "callStats.videoPlaying": "再生中",
    "callStats.videoNotSubscribed": "まだ受信していません",
    "callStats.videoHiddenByYou": "あなたが非表示にしています",
    "callStats.videoTurnedOff": "相手がオフにしています",
    "callStats.videoPausedByServer":
        "通話サーバーが一時停止中: 現在の接続では受信できません",
    "callStats.videoNoPackets":
        "何も届いていません: 相手の送信側か、あなたの接続を確認してください",
    "callStats.videoCantDecrypt":
        "届いていますが復号できません: どちらかが古いZamを使っているか、キーがまだ届いていない可能性があります",
    "callStats.videoCantDecode":
        "届いていますがこのデバイスではデコードできません: 画面共有の品質メニューで別のビデオコーデックを試してください",
    "callStats.videoNotShown":
        "受信済みですが画面に表示されていません: 通話ビューを開いて視聴してください",
    "callStats.videoNotPainting":
        "デコード済みですが描画されていません: 通話ビューを閉じて開き直してください",
    "callStats.capture": "キャプチャ",
    "callStats.framesArrivedDecoded": "到着 / デコード済みフレーム",
    "callStats.framesEncoded": "エンコード済みフレーム",
    "callStats.onScreen": "画面表示",
    "callStats.onScreenNo": "なし",
    "callStats.onScreenNoPicture": "まだ映像なし",
    "callStats.decryptErrors": "復号エラー",
    "callStats.trackState": "トラック",
    "callStats.trackNoFrames": "現在フレームなし",
    "callStats.proxyRoute": "プロキシ",
    "callStats.routeSignalling": "通話サーバーへの接続",
    "callStats.routeSending": "送信メディア",
    "callStats.routeReceiving": "受信メディア",
    "callStats.routeDirect": "直接",
    "callStats.routeProxy": "{proxy} 経由",
    "callStats.path": "経路",
    "callStats.iceRtt": "ICEのping",
    "callStats.mediaRtt": "メディアのping",
    "callStats.upload": "アップロード",
    "callStats.download": "ダウンロード",
    "callStats.availableUpload": "利用可能なアップロード",
    "callStats.outgoingLoss": "送信の損失",
    "callStats.remoteAddress": "サーバーアドレス",
    "callStats.candidates": "候補",
    "callStats.pathUdp": "UDP（直接）",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "TURNリレー（UDP）",
    "callStats.pathRelayTcp": "TURNリレー（TCP）",
    "callStats.pathRelayTls": "TURNリレー（TLS）",
    "callStats.pathUnknown": "不明",
    "callStats.qualityExcellent": "最良",
    "callStats.qualityGood": "良好",
    "callStats.qualityPoor": "不良",
    "callStats.qualityLost": "切断",
    "callStats.qualityUnknown": "不明",
    "callStats.streams": "メディアストリーム",
    "callStats.you": "あなた",
    "callStats.sourceMicrophone": "マイク",
    "callStats.sourceCamera": "カメラ",
    "callStats.sourceScreenShare": "画面共有",
    "callStats.sourceScreenShareAudio": "画面共有の音声",
    "callStats.sourceUnknown": "その他のトラック",
    "callStats.sent": "送信済み",
    "callStats.received": "受信済み",
    "callStats.layer": "レイヤー {rid}",
    "callStats.codec": "コーデック",
    "callStats.codecOptions": "コーデックオプション",
    "callStats.bitrate": "ビットレート",
    "callStats.bitrateTarget": "最大 {target} 中 {rate}",
    "callStats.packetDuration": "1パケットあたりの音声",
    "callStats.resolution": "解像度",
    "callStats.encoder": "エンコーダー",
    "callStats.decoder": "デコーダー",
    "callStats.hardware": "ハードウェア",
    "callStats.software": "ソフトウェア",
    "callStats.limitedBy": "制限要因",
    "callStats.limitCpu": "CPU",
    "callStats.limitBandwidth": "帯域幅",
    "callStats.limitNone": "なし",
    "callStats.shareHeldByViewers":
        "視聴者の回線が追いつかないため、共有を {rate} Mbps に抑えています",
    "callStats.limitOther": "その他",
    "callStats.frameTime": "1フレームあたりの時間",
    "callStats.resent": "再送",
    "callStats.droppedFrames": "ドロップしたフレーム",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "ビデオはソフトウェアでエンコードされているため、CPUを消費し、負荷が高いとフレームが落ちることがあります。設定 > デバッグでハードウェアビデオエンコードが利用できるか確認できます（機能ステータスの video_encode）。",
    "callStats.cpuLimitHint":
        "CPUが追いつかないため、ビデオエンコーダーが品質を下げています。",
    "callStats.micTitle": "あなたのマイク",
    "callStats.micFilter": "ノイズ抑制",
    "callStats.micSpeed": "処理速度",
    "callStats.micSteppedDown":
        "この端末では選択したノイズ抑制の処理が追いつかなかったため、より軽いものを使用しています。",
    "callStats.incomingFilterOff":
        "この端末では他の人の声のノイズ抑制が追いつかなかったため、そのままの音声で再生しています。",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "ミュート解除",
    "voiceCallPanel.undeafen": "スピーカーミュートを解除",
    "voiceCallPanel.deafen": "スピーカーをミュート",
    "voiceCallPanel.disconnect": "切断",
    "voiceCallPanel.moreControls": "その他の通話操作",
    "voiceMessagePlayer.seek": "シーク",
    "voiceMessagePlayer.speed": "再生速度",
    "voiceMessagePlayer.voiceMessage": "ボイスメッセージ",
    "midiPlayer.play": "再生",
    "midiPlayer.pause": "一時停止",
    "midiPlayer.seek": "再生位置",
    "midiPlayer.volume": "音量",
    "voiceRecorder.cancelRecording": "録音をキャンセル",
    "voiceRecorder.stop": "停止",
    "voiceRecorder.discard": "破棄",
    "voiceRecorder.discardRecording": "録音を破棄",
    "voiceRecorder.voiceMessage": "ボイスメッセージ",
    "voiceRecorder.sending": "送信中…",
    "voiceRecorder.send": "送信",
    "voiceRecorder.microphoneAccessWasDenied":
        "マイクへのアクセスが拒否されました。",
    "voiceRecorder.recordingFailed": "録音に失敗しました。",
    "voiceRecorder.nothingWasRecorded": "何も録音されていません。",
    "voiceRecorder.failedToSendVoiceMessage":
        "ボイスメッセージを送信できませんでした",
    "whatsNew.whatSNew": "新機能",
    "whatsNew.loadingReleaseNotes": "リリースノートを読み込み中…",
    "whatsNew.releaseNotesUnavailable": "リリースノートを取得できません。",
    "whatsNew.viewOnGithub": "GitHub で見る",
    "whatsNewModal.whatSNew": "新機能",
    "whatsNewModal.whatSNewSince": "v{from} 以降の新機能",
    "whatsNewModal.whatSNewInV": "v{APP_VERSION} の新機能",
    "whatsNewModal.releaseNotesUnavailable": "リリースノートを取得できません。",
    "whatsNewModal.viewOnGithub": "GitHub で見る",
    "whatsNewModal.gotIt": "了解",
    "verificationRequestCard.verifyYourOtherSession": "別のセッションを検証",
    "verificationRequestCard.verificationRequest": "検証リクエスト",
    "verificationRequestCard.anotherOfYourSessions": "あなたの別のセッション",
    "callEventCard.missedCall": "不在着信",
    "callEventCard.ongoingCall": "通話中",
    "callEventCard.callEnded": "通話終了",
    "composerActionsMenu.uploadAFile": "ファイルをアップロード",
    "composerActionsMenu.sendFileDirectly": "ファイルを直接送信",
    "composerActionsMenu.createPoll": "投票を作成",
    "composerActionsMenu.recordVoiceMessage": "ボイスメッセージを録音",
    "composerActionsMenu.shareLocation": "位置情報を共有",
    "composerActionsMenu.createThread": "スレッドを作成",
    "composerActionsMenu.insertTimestamp": "タイムスタンプを挿入",
    "timestampPicker.title": "タイムスタンプを挿入",
    "timestampPicker.dateAndTime": "日時",
    "timestampPicker.format": "形式",
    "timestampPicker.insert": "挿入",
    "timestampPicker.cancel": "キャンセル",
    "timestampPicker.styleShortTime": "短い時刻",
    "timestampPicker.styleLongTime": "長い時刻",
    "timestampPicker.styleShortDate": "短い日付",
    "timestampPicker.styleLongDate": "長い日付",
    "timestampPicker.styleShortDateTime": "短い日付と時刻",
    "timestampPicker.styleLongDateTime": "長い日付と時刻",
    "timestampPicker.styleRelative": "相対時刻",
    "composerActionsMenu.inviteToGame": "ゲームに招待",
    "gameInvite.title": "ゲームに招待",
    "gameInvite.game": "ゲーム",
    "gameInvite.note": "メモ（任意）",
    "gameInvite.notePlaceholder": "なにか書く…",
    "gameInvite.send": "招待を送信",
    "gameInvite.noGames": "今招待できる実行中の Steam ゲームはありません。",
    "gameInvite.failedToSend": "招待を送信できませんでした。",
    "gameInvite.cardTitle": "ゲームへの招待",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "パーティー {current}/{max}人",
    "gameInvite.confirmSteam": "{game} を引数 {connect} で起動します",
    "gameInvite.confirmLobby": "{game} のロビーに参加します",
    "gameInvite.joinGame": "ゲームに参加",
    "gameInvite.joinSent": "ゲームに参加を送信しました。",
    "gameInvite.openInDesktop":
        "参加するには Zam デスクトップアプリで開いてください。",
    "gameInvite.joinUnsupported":
        "このコンピューターではこのゲームへの参加に対応していません。",
    "gameInvite.joinInvalid": "この招待は無効です。",
    "gameInvite.joinFailed": "ゲームに参加できませんでした。",
    "reactions.couldNotAddReaction": "リアクションを追加できませんでした",
    "qrScanner.startingTheCamera": "カメラを起動中…",
    "qrScanner.cameraAccessWasDenied": "カメラへのアクセスが拒否されました。",
    "qrScanner.noCameraWasFoundOnThis":
        "このデバイスにカメラが見つかりません。",
    "qrScanner.theCameraIsAlreadyInUse": "カメラは別のアプリで使用中です。",
    "qrScanner.couldNotOpenTheCameraA":
        "カメラを開けませんでした。安全な(https)接続が必要です。",
    "qrScanner.codeFoundCheckingIt": "コードを検出 - 確認中…",
    "qrScanner.couldNotStartVerificationWithThat":
        "そのコードでは検証を開始できませんでした。",
    "qrScanner.thatIsnTAVerificationCode": "検証コードではありません。",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "このデバイスには利用できるカメラがありません。",
    "qrScanner.couldNotStartTheCameraPreview":
        "カメラプレビューを開始できませんでした。",
    "qrScanner.pointTheCameraAtTheirCode":
        "相手のコードにカメラを向けてください。",
    "desktopContextMenu.failedToSaveImage": "画像を保存できませんでした",
    "client.serverAutoDiscoveryFailedUsingThe":
        "サーバーの自動検出に失敗 - 入力したアドレスを使用します",
    "client.discoveredHomeserverFailedValidation":
        "検出されたホームサーバーが検証に失敗しました",
    "client.thisHomeserverDoesnTSupportSliding":
        "このホームサーバーはsliding syncに対応していないため、代わりに従来のsyncを使用します。",
    "client.notLoggedIn": "ログインしていません",
    "client.creatorsNotInvited":
        "ルームは作成されましたが、次のユーザーを招待できませんでした: {users}",
    "client.creatorsNeedRoomV12":
        "追加の作成者にはルームバージョン12以降が必要ですが、このサーバーは提供していません。",
    "client.oauthProviderChanged":
        "サーバーのサインイン方式が変更されました。もう一度お試しください。",
    "client.thisEventTypeCannotBeForwarded":
        "この種類のイベントは転送できません",
    "client.notConnected": "接続していません",
    "client.thisServerDoesNotAllowSigning":
        "このサーバーはパスワードによるセッションのサインアウトを許可していません。代わりにアカウントページを使用してください。",
    "client.incorrectPassword": "パスワードが違います",
    "client.thisServerDoesNotAllowConfirming":
        "このサーバーはパスワードによる確認を許可していません。代わりにアカウントページを使用してください。",
    "client.directMessages": "ダイレクトメッセージ",
    "client.messagesInDirectMessageRooms":
        "ダイレクトメッセージルーム内のメッセージ",
    "client.rooms": "ルーム",
    "client.messagesInAllOtherRooms": "その他すべてのルーム内のメッセージ",
    "client.fullMatrixIdMentions": "完全なMatrix IDでのメンション",
    "client.messagesUsingYourFullUserHomeserver":
        "完全な @user:homeserver IDを含むメッセージ",
    "client.displayNameMentions": "表示名でのメンション",
    "client.messagesContainingYourDisplayName":
        "あなたの表示名を含むメッセージ",
    "client.usernameMentions": "ユーザー名でのメンション",
    "client.messagesContainingYourUsernameWithoutServer":
        "あなたのユーザー名(サーバー部分なし)を含むメッセージ",
    "client.roomMentions": "@room メンション",
    "client.messagesUsingRoomToNotifyEveryone":
        "@room で全員に通知するメッセージ",
    "client.invitations": "招待",
    "client.whenYouAreInvitedToA": "ルームに招待されたとき",
    "client.polls": "投票",
    "client.pollsStartedOrEndedInRooms":
        "ルームやダイレクトメッセージで開始または終了した投票",
    "client.thisRoom": "このルーム",
    "client.keywordCannotStartWith": "キーワードは「.」で始められません",
    "client.room": "ルーム",
    "client.enterAShortcode": "ショートコードを入力してください。",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "使用できるのは英数字、アンダースコア、ハイフンのみで、100文字までです。",
    "client.chooseAtLeastOneUsage": "用途を1つ以上選択してください。",
    "client.imageNotFound": "画像が見つかりません。",
    "client.noPermissionToEditPack": "このパックを編集する権限がありません。",
    "client.invalidPowerLevels": "無効な権限レベル: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "v12ルームではルーム作成者の権限レベルを設定できません",
    "client.restrictedJoinRequiresAtLeastOne":
        "制限付き参加には少なくとも1つの親スペースが必要です",
    "client.orderMustBeAtMost50":
        "並び順は印刷可能なASCII文字50文字以内(スペース〜~)にしてください",
    "client.cannotSetSuggestedOnASpace":
        "via のないスペース子要素には「おすすめ」を設定できません",
    "client.pollHasNoEventId": "投票にイベントIDがありません",
    "client.unsupportedPoll": "サポートされていない投票です",
    "client.youCanTCloseThisPoll": "この投票は締め切れません",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "マイクが切断されました - デフォルトのデバイスに切り替えました",
    "client.cameraDisconnected": "カメラが切断されました",
    "client.cameraIsDisabledInSettings":
        "カメラは「音声と映像」の設定で無効になっています",
    "client.unknownRoom": "不明なルーム",
    "client.theServerRejectedItYouMay":
        "サーバーが拒否しました - このルームで通話に参加する権限がない可能性があります",
    "client.callMembershipFailed": "通話への参加に失敗しました: {detail}",
    "client.voiceServerRejectedTheJoin":
        "音声サーバーが参加を拒否しました({status})",
    "client.voiceCallDisconnected": "音声通話が切断されました",
    "client.couldNotReachCallServer":
        "{server} に接続できませんでした。この通話の一部の音声が聞こえない可能性があります。",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "マイクが無音のようです - 入力デバイスを確認してください",
    "client.micLostAfterBackground":
        "マイクが別のアプリに使われています。ミュートを2回タップして取り戻してください。",
    "client.audioDeviceError": "音声デバイスのエラー: {message}",
    "client.couldnTSwitchToThatKept":
        "{what} に切り替えられませんでした - 以前のものを維持します",
    "client.couldnTSwitchToThatUsing":
        "{what} に切り替えられませんでした - デフォルトのデバイスを使用します",
    "client.couldnTSwitchToThatPick":
        "{what} に切り替えられませんでした - 別のデバイスを選択してください",
    "client.encryptedCallsUnsupported":
        "この通話はエンドツーエンド暗号化されていますが、このブラウザは通話メディアを暗号化できません。最新のChrome、Firefox、Safari、またはデスクトップアプリをお試しください。",
    "client.encryptedCallsUnsupported.app":
        "この通話はエンドツーエンド暗号化されていますが、このデバイスではZamが通話メディアを暗号化できません。Zamとシステムを更新するか、別のデバイスから参加してください。",
    "client.codecCouldNotBeDecoded":
        "このデバイスは {codec} 映像をデコードできません。代わりにH.264を要求します。",
    "client.couldNotSwitchVideoCodec":
        "映像コーデックを切り替えられませんでした",
    "client.androidShareNeedsWebView":
        "このルームで画面共有するには、新しいAndroid System WebViewが必要です。",
    "client.screenShareStopped": "画面共有が停止しました。",
    "client.couldNotStartScreenShare": "画面共有を開始できませんでした",
    "client.couldNotShareScreenAudio": "画面共有を音声なしで開始しました",
    "client.couldnTChangeScreenShareQuality":
        "画面共有の品質を変更できませんでした",
    "client.couldNotStartTheCameraCheck":
        "カメラを起動できませんでした - 権限を確認してください",
    "client.couldnTApplyAudioProcessingChange":
        "音声処理の変更を適用できませんでした({error})",
    "client.deviceNounMicrophone": "マイク",
    "client.deviceNounCamera": "カメラ",
    "crypto.couldNotStartTheEmojiCheck": "絵文字の照合を開始できませんでした",
    "crypto.couldNotCancelTheVerification": "検証をキャンセルできませんでした",
    "crypto.noCodeAvailableTheOtherSide":
        "利用できるコードがありません - 相手がコードを読み取れません。",
    "crypto.couldNotGenerateAQrCode": "QRコードを生成できませんでした",
    "crypto.thatCodeDoesnTMatchThis": "そのコードはこの検証と一致しません",
    "crypto.couldNotConfirmTheQrMatch": "QRコードの一致を確認できませんでした",
    "crypto.couldNotCancelTheQrMatch":
        "QRコードの照合をキャンセルできませんでした",
    "crypto.encryptionIsNotReadyOnThis":
        "このセッションでは暗号化の準備ができていません",
    "crypto.roomIsNotEncrypted": "このルームは暗号化されていません。",
    "crypto.roomKeyDiscarded":
        "次にここへ送るメッセージは新しいルームキーを使い、再びルーム内のすべてのセッションと共有されます。",
    "crypto.encryptionKeysUnchecked":
        "このセッションの暗号鍵をサーバーと照合できませんでした。接続を確認して再読み込みしてください。",
    "crypto.encryptionKeysUnchecked.app":
        "このセッションの暗号化キーをサーバーで確認できませんでした。接続を確認してZamを再起動してください。",
    "crypto.encryptionDataLost":
        "このセッションの暗号化データが失われた(ブラウザデータの消去または再インストール)ため、もう持っていない鍵への暗号化を防ぐためにサインアウトしました。もう一度サインインしてください。",
    "crypto.encryptionDataLost.app":
        "このセッションの暗号化データが失われた(アプリデータの消去または再インストール)ため、もう持っていない鍵への暗号化を防ぐためにサインアウトしました。もう一度サインインしてください。",
    "crypto.restoredFromVault":
        "暗号化データがストレージから失われたため、この端末のバックアップから復元されました。",
    "crypto.accountApprovalCancelled":
        "アカウントページでの承認がキャンセルされました。",
    "crypto.accountPasswordRequired":
        "このサーバーではこれを確認するためにアカウントのパスワードが必要です。",
    "crypto.thisServerCanTConfirmEncryption":
        "このサーバーはパスワードによる暗号化設定の確認に対応していません。代わりにアカウントページを使用してください。",
    "crypto.incorrectPassword": "パスワードが違います",
    "crypto.failedToGenerateARecoveryKey": "リカバリーキーの生成に失敗しました",
    "crypto.yourOldRecoveryWasResetBut":
        "古いリカバリーはリセットされましたが、新しいリカバリーの設定に失敗しました。",
    "crypto.thatKeyDoesnTMatchThis":
        "そのキーはサーバー上のこのアカウントのバックアップと一致しません。",
    "crypto.thatDoesnTLookLikeA":
        "有効なリカバリーキーではないようです。入力ミスを確認してもう一度お試しください。",
    "crypto.thisAccountHasNoRecoverySet":
        "このアカウントにはまだリカバリーが設定されていません。まず鍵を持っているセッションでリカバリーを設定してください。",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "そのリカバリーキーはこのアカウントと一致しません。入力ミスを確認してもう一度お試しください。",
    "crypto.thisAccountSRecoveryWasnT":
        "このアカウントのリカバリーはパスフレーズで設定されていません。代わりにリカバリーキーを使用してください。",
    "crypto.couldnTUseYourPassphraseOn":
        "このデバイスではパスフレーズを使用できませんでした。代わりにリカバリーキーをお試しください。",
    "crypto.thatPassphraseDoesnTMatchThis":
        "そのパスフレーズはこのアカウントと一致しません。入力ミスを確認してもう一度お試しください。",
    "media.notLoggedIn": "ログインしていません",
    "media.failedToFetchAttachment":
        "添付ファイルを取得できませんでした: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "暗号化された添付ファイルのURLが無効です",
    "media.failedToFetchEncryptedAttachment":
        "暗号化された添付ファイルを取得できませんでした: {status}",
    "media.uploadInterrupted":
        "アップロードが中断されました。接続を確認して、もう一度お試しください。",
    "pluginHost.mediaWasUploadedByADifferent":
        "メディアは別のアカウントによってアップロードされました",
    "pluginHost.notLoggedIn": "ログインしていません",
    "pluginHost.notConnected": "接続していません",
    "runtime.notLoggedIn": "ログインしていません",
    "doubleTapReply.doubleTapSwipeActions": "ダブルタップとスワイプの操作",
    "doubleTapReply.doubleTapAMessageToReply":
        "メッセージをダブルタップして返信・リアクション・編集、または左にスワイプして返信/編集します。",
    "doubleTapReply.doubleTapYourMessages": "自分のメッセージをダブルタップ",
    "doubleTapReply.nothing": "なし",
    "doubleTapReply.reaction": "リアクション",
    "doubleTapReply.reply": "返信",
    "doubleTapReply.edit": "編集",
    "doubleTapReply.doubleTapOtherMessages": "他の人のメッセージをダブルタップ",
    "doubleTapReply.reactionEmoji": "リアクションの絵文字",
    "doubleTapReply.sentWhenADoubleTapAction":
        "ダブルタップの動作が「リアクション」に設定されているときに送信されます。",
    "doubleTapReply.swipeToReplyEdit": "スワイプで返信/編集",
    "doubleTapReply.swipeAMessageLeftToReply":
        "メッセージを左にスワイプして返信、自分のメッセージはさらにスワイプして編集します。",
    "doubleTapReply.swipeDistanceToEdit": "編集するスワイプ距離",
    "doubleTapReply.swipeEditDistanceDesc":
        "自分のメッセージを左にスワイプして編集するまでの距離（画面幅に対する割合）。短いスワイプは返信になります。",
    "doubleTapReply.failedToReact": "リアクションできませんでした",
    "slashFun.sendAnActionMessage": "アクションメッセージを送信",
    "slashFun.appendToYourMessage": "メッセージに ¯\\_(ツ)_/¯ を追加",
    "slashFun.appendToYourMessage2": "メッセージに (╯°□°)╯︵ ┻━┻ を追加",
    "slashFun.appendToYourMessage3": "メッセージに ┬─┬ ノ( ゜-゜ノ) を追加",
    "slashFun.appendToYourMessage4": "メッセージに ( ͡° ͜ʖ ͡°) を追加",
    "slashFun.sendYourMessageAsASpoiler": "メッセージをスポイラーとして送信",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "メッセージをMarkdown書式なしで送信",
    "slashFun.funSlashCommands": "おもしろスラッシュコマンド",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "ネタ用スラッシュコマンド: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain。",
    "textReplacer.textReplacer": "テキスト置換",
    "textReplacer.applyYourOwnStringOrRegex":
        "送信メッセージのテキストに独自の文字列または正規表現の置換を適用します。",
    "textReplacer.replacementRules": "置換ルール",
    "textReplacer.appliedToYourOutgoingMessageText":
        "送信メッセージのテキストに順番に適用されます。受信者には通常のテキストが表示されます。",
    "textReplacer.find": "検索",
    "textReplacer.textOrPattern": "テキストまたはパターン",
    "textReplacer.replaceWith": "置換後",
    "textReplacer.regex": "正規表現",
    "textReplacer.ignoreCase": "大文字と小文字を区別しない",
    "previewRewriter.name": "リンクプレビューの書き換え",
    "previewRewriter.description":
        "別のアドレス(ホームサーバーから到達できないサイトのミラーなど)からリンクプレビューを取得します。",
    "previewRewriter.rules": "書き換えルール",
    "previewRewriter.rulesDescription":
        "プレビューの取得先アドレスに順番に適用されます。リンク自体は変更されません。",
    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "メッセージリンクのピル",
    "messageLinkPill.description":
        "貼り付けたメッセージリンクを、リンク先のルームまたはDMの名前を示すコンパクトなピルとして表示します。ピルにカーソルを合わせると、対応するプレビューがハイライトされます。",
    "messageLinkPill.viewMessage": "メッセージを表示",
    "messageLinkPill.viewMessageIn": "{room} の引用メッセージを表示",
    "messageLinkPill.viewQuotedMessage": "引用メッセージを表示",

    "pluginBoot.noPluginSyncDataOnYour":
        "アカウントにまだプラグインの同期データがありません。",
    "pluginBoot.theSyncDataOnYourAccount":
        "アカウントの同期データが壊れています。",
    "pluginBoot.autoUpdateFailed": "自動更新に失敗しました: {value}",
    "pluginPin.pluginIdMismatchIndexListsManifest":
        "プラグインIDの不一致: インデックスは「{entryId}」、マニフェストは「{manifestId}」を宣言しています",
    "pluginPin.cannotInstallPluginWithIdIt":
        "ID「{manifestId}」のプラグインはインストールできません: 組み込みプラグインです",
    "pluginPin.pluginIsAlreadyInstalledFromA":
        "プラグイン「{manifestId}」は別のリポジトリからすでにインストールされています",
    "repo.repoReferenceMustBeAString":
        "リポジトリ参照は文字列である必要があります",
    "repo.repoReferenceCannotBeEmpty": "リポジトリ参照は空にできません",
    "repo.branchCannotBeEmpty": "ブランチは空にできません",
    "repo.branchCannotContain": "ブランチに「..」を含めることはできません",
    "repo.invalidRepoReferenceExtraPathSegments":
        "無効なリポジトリ参照: 余分なパスセグメントがあります(/tree/<branch> ではありません)",
    "repo.invalidRepoReferenceMustBeOwner":
        "無効なリポジトリ参照: owner/repo の形式である必要があります",
    "repo.ownerCannotBeEmpty": "オーナーは空にできません",
    "repo.invalidOwnerMustMatchAZa":
        "無効なオーナー: [A-Za-z0-9][A-Za-z0-9._-]* に一致する必要があります",
    "repo.repoCannotBeEmpty": "リポジトリは空にできません",
    "repo.invalidRepoMustMatchAZa":
        "無効なリポジトリ: [A-Za-z0-9][A-Za-z0-9._-]* に一致する必要があります",
    "repo.customRepoNeedsHttps":
        "GitHub 以外のリポジトリは https:// を使う必要があります",
    "repo.invalidRepoHost": "サーバーのアドレスが無効です",
    "repoList.enterARepoOwnerRepoOr":
        "リポジトリを入力してください(owner/repo または GitHub URL)。",
    "repoList.thatIsTheOfficialRepoAlready":
        "それは公式リポジトリです(すでに含まれています)。",
    "repoList.thatRepoIsAlreadyAdded":
        "そのリポジトリはすでに追加されています。",
    "repoList.enterACustomRepoUrl":
        "リポジトリのアドレスを入力してください(例: https://git.example.com/owner/repo)。",
    "repoList.notAGithubRepo":
        "GitHub のリポジトリではありません。ほかのサーバーは「カスタム」を選んでください。",
    "gifSearch.couldNotLoadGifsTryAgain":
        "GIFを読み込めませんでした。もう一度お試しください。",
    "gifSearch.couldnTReachKlipyTryAgain":
        "KLIPY に接続できませんでした - もう一度お試しください。",
    "liveLocation.youCanTShareLiveLocation":
        "このルームではライブ位置情報を共有できません。",
    "liveLocation.couldnTStartLiveLocation":
        "ライブ位置情報を開始できませんでした",
    "liveLocation.expired": "期限切れ",
    "liveLocation.lessThanAMinuteLeft": "残り1分未満",
    "liveLocation.minLeft": "残り {totalMin} 分",
    "liveLocation.hLeft": "残り {h} 時間",
    "liveLocation.hMinLeft": "残り {h} 時間 {m} 分",
    "liveLocation.justNow": "たった今",
    "liveLocation.sAgo": "{floor} 秒前",
    "liveLocation.minAgo": "{floor} 分前",
    "liveLocation.hAgo": "{floor} 時間前",
    "liveLocation.n15Minutes": "15分",
    "liveLocation.n1Hour": "1時間",
    "liveLocation.n8Hours": "8時間",
    "outbox.failedToSend": "送信できませんでした",
    "settings.couldNotReadThatFile": "そのファイルを読み込めませんでした。",
    "settings.thatFileIsnTAValid":
        "そのファイルは有効なフォントではありません。",
    "settings.fontCouldnTBeSavedOn":
        "フォントをこのデバイスに保存できませんでした。",
    "settings.themePresetRemovedRemotely":
        "テーマプリセット「{name}」は別のデバイスで削除されました。",
    "settings.cannotSaveAPresetWithBuilt":
        "組み込み名ではプリセットを保存できません: {name}",
    "shareInbox.youReOfflineTheShareWas":
        "オフラインです: 共有内容を入力欄に追加しました",
    "shareInbox.sendingTheShare": "共有を送信中…",
    "shareInbox.couldnTSendTheShare": "共有を送信できませんでした",
    "verification.finishingAnotherVerificationFirstTryAgain":
        "別の検証を完了しています。もう一度お試しください。",
    "verification.waitingForTheOtherSideTo": "相手が承認するのを待っています…",
    "verification.acceptedSettingUpTheCheck": "承認されました - 照合を設定中…",
    "verification.verifying": "検証中…",
    "verification.sessionVerified": "セッションを検証しました",
    "verification.userVerified": "ユーザーを検証しました",
    "verification.verificationCancelled": "検証はキャンセルされました",
    "verification.verified": "検証済み",
    "verification.unverified": "未検証",
    "verification.signedByYou": "あなたが署名済み",
    "verification.notSignedByOwner": "オーナーによる署名なし",
    "verification.verifyWithAnotherDevice": "別のデバイスで検証",
    "verification.useAnotherDevice": "別のデバイスを使用",
    "verification.couldNotSendVerificationRequest":
        "検証リクエストを送信できませんでした",
    "verification.sessionNotKnownYet":
        "このセッションはまだ相手のセッションを認識していません。数秒待ってからもう一度お試しになるか、新しいセッションから検証を開始してください。",
    "verification.accountHasNoIdentity":
        "アカウントのクロス署名鍵がサーバーにないため、他のセッションからこのセッションを検証できません。リカバリーを設定したセッションで 設定 > セキュリティと暗号化 を開き、鍵のアップロードを求められたら実行してください。リカバリーを設定していない場合は、いずれかのセッションで設定してください。",
    "verification.sessionHasNoKeys":
        "そのセッションは暗号化鍵を公開していないため、検証も暗号化メッセージの受信もできません。サインアウトしてサインインし直してください。",
    "verification.sessionKeysRejected":
        "そのセッションの暗号化鍵はこのセッションで拒否されました。サインアウトしてサインインし直してください。",
    "verification.identityChanged": "識別情報が変更されました",
    "verification.couldnTAcceptThisRequestTry":
        "このリクエストを承認できませんでした。もう一度お試しください。",
    "voiceCall.couldnTLoadTheCallComponent":
        "通話コンポーネントを読み込めませんでした。接続を確認してから、ページを再読み込みしてお試しください。",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "通話コンポーネントを読み込めませんでした。接続を確認し、Zamを再起動して再試行してください。",
    "voiceCall.rejoin": "再参加",
    "voiceCall.rejoinVoicePrompt":
        "{room} の音声通話に参加していました。再参加しますか？",
    "voiceCall.rejoinVideoPrompt":
        "{room} のビデオ通話に参加していました。再参加しますか？",
    "voiceCall.couldNotJoinTheVoiceCall": "音声通話に参加できませんでした",
    "voiceCall.joinedWithoutAMicrophone":
        "マイクを使用できません - 聞くことと画面共有はできます",
    "voiceCall.couldNotMuteYourMicrophone": "マイクをミュートできませんでした",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "マイクのミュートを解除できませんでした - 入力デバイスを確認してください",
    "voiceCall.connecting": "接続中…",
    "voiceCall.startedSharing": "{name} さんが画面を共有しています",
    "voiceCall.watch": "視聴",
    "voiceCall.voiceConnected": "音声接続済み",
    "voiceCall.reconnecting": "再接続中…",
    "voiceCall.gpuGivenUp":
        "グラフィックが繰り返しクラッシュしたため、Zam を再起動するまでGPUを無効にし、映像はソフトウェアでエンコードします。",
    "voiceCall.gpuRecovered":
        "グラフィックが再起動したため、GPUでの映像エンコードを維持するために通話を再接続しました。",
    "voiceCall.gpuEncodeCrashed":
        "映像のエンコード中にグラフィックドライバがクラッシュしたため、今後 Zam はソフトウェアでエンコードします。画面共有が止まった場合は、もう一度開始してください。",
    "voiceCall.restartZam": "Zam を再起動",
    "voiceCall.youWereBannedFromThisRoom":
        "このルームからBANされました - 通話を終了しました",
    "voiceCall.youLeftThisRoomCallEnded":
        "このルームを退出しました - 通話を終了しました",
    "voiceCall.youWereRemovedFromThisRoom":
        "このルームから削除されました - 通話を終了しました",
    "update.noReleasesFoundYet": "リリースがまだ見つかりません。",
    "update.githubApiError": "GitHub APIエラー({status})。",
    "update.staleBuild":
        "このWeb版({current})は最新リリース({latest})より古いです。サーバーの更新が追いついていない可能性があります。数分後にもう一度お試しください。",
    "update.couldNotReadTheLatestVersion":
        "最新バージョンを取得できませんでした。",
    "accountSecurity.enterYourCurrentPassword":
        "現在のパスワードを入力してください。",
    "accountSecurity.enterANewPassword": "新しいパスワードを入力してください。",
    "accountSecurity.newPasswordMustBeAtLeast":
        "新しいパスワードは8文字以上にしてください。",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "新しいパスワードは現在のパスワードと異なる必要があります。",
    "accountSecurity.passwordsDoNotMatch": "パスワードが一致しません。",
    "activeSession.offAlwaysNotify": "オフ - 常に通知",
    "activeSession.n15Seconds": "15秒",
    "activeSession.n30Seconds": "30秒",
    "activeSession.n1Minute": "1分",
    "activeSession.n2Minutes": "2分",
    "activeSession.n5Minutes": "5分",
    "activeSession.n10Minutes": "10分",
    "activeSession.n30Minutes": "30分",
    "activeSession.enterANumberOfMinutes": "分数を入力してください。",
    "activeSession.chooseAtLeast1MinuteUse":
        "1分以上を選んでください - それより短い場合は上のリストを使用してください。",
    "activeSession.chooseMinutes2HoursOrLess":
        "{MAX_CUSTOM_GRACE_MINUTES} 分(2時間)以下を選んでください。",
    "audioDevices.microphone": "マイク",
    "audioDevices.speaker": "スピーカー",
    "audioDevices.camera": "カメラ",
    "audioPlayback.failedToLoadRetry": "読み込みに失敗しました · 再試行",
    "audioPlayback.clickToPlay": "クリックして再生",
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "操作が完了する前にセッションが変更されました",
    "customFont.useAWoff2TtfOrOtf":
        ".woff2、.ttf、.otf のフォントファイルを使用してください。",
    "customFont.thatFontFileIsEmpty": "そのフォントファイルは空です。",
    "customFont.fontFileIsTooLargeMax":
        "フォントファイルが大きすぎます(最大10 MB)。",
    "customFont.customFont": "カスタムフォント",
    "deviceSessions.unknown": "不明",
    "deviceSessions.justNow": "たった今",
    "deviceSessions.desktopApp": "デスクトップアプリ",
    "deviceSessions.on": "{os} 上の {client}",
    "deviceSessions.minutesAgo": "{count, plural, other {#分前}}",
    "deviceSessions.hoursAgo": "{count, plural, other {#時間前}}",
    "deviceSessions.daysAgo": "{count, plural, other {#日前}}",
    "displaySources.screen": "画面",
    "displaySources.untitledWindow": "無題のウインドウ",
    "encryptionState.unableToDecryptYouMayNot":
        "復号できません - このメッセージの鍵を持っていない可能性があります。",
    "encryptionState.theSenderChoseNotToShare":
        "送信者がこのメッセージの鍵を共有しないことを選択しました。",
    "encryptionState.theSenderDidNotShareThe":
        "このデバイスが未検証のため、送信者は鍵を共有しませんでした。このようなメッセージを読むにはこのデバイスを検証してください。",
    "encryptionState.senderDeviceNotCrossSigned":
        "送信者のデバイスはオーナーによるクロス署名がないため、このメッセージは非表示です。相手にそのセッションの検証を依頼してください。",
    "encryptionState.senderDeviceUnknown":
        "このメッセージは送信者の既知のデバイスと関連付けられないため、非表示です。",
    "encryptionState.senderIdentityChanged":
        "検証した後に送信者の識別情報が変更されたため、このメッセージは非表示です。読むにはもう一度検証してください。",
    "encryptionState.historicalNoBackup":
        "このメッセージはこのデバイスがサインインする前に送信されたもので、復元元のキーバックアップがありません。",
    "encryptionState.historicalBackupUnconfigured":
        "このメッセージはこのデバイスがサインインする前に送信されました。リカバリーキーを入力してキーバックアップから復元してください。",
    "encryptionState.historicalWorkingBackup":
        "このメッセージはこのデバイスがサインインする前に送信され、キーバックアップ内で見つかりませんでした。",
    "encryptionState.historicalNotJoined":
        "このメッセージはあなたがルームにいない間に送信されました。",
    "encryptionState.encryptedMessage": "🔒 暗号化されたメッセージ",
    "encryptionState.decryptingMessage": "メッセージを復号しています...",
    "eventShield.thisMessageSEncryptionCouldNot":
        "このメッセージの暗号化は完全には検証できませんでした。",
    "eventShield.encryptedByAnUnverifiedUser":
        "未検証のユーザーによる暗号化です。",
    "eventShield.encryptedByADeviceNotVerified":
        "オーナーが検証していないデバイスによる暗号化です。",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "不明または削除済みのデバイスによる暗号化です。",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "この暗号化メッセージの真正性はこのデバイスでは保証できません。",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "送信者は以前に検証されましたが、識別情報が変更されました。",
    "eventShield.keySharedBy":
        "このメッセージの鍵は{user}から共有されたため、送信者を確認できません。",
    "eventShield.theSenderDoesnTMatchThe":
        "送信者が、このメッセージを送ったデバイスのオーナーと一致しません。",
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "ステータスには絵文字とテキストの両方が必要です。",
    "extendedProfile.inACall": "通話中",
    "extendedProfile.inACallForMin": "{minutes} 分通話中",
    "extendedProfile.inACallForH": "{hours} 時間通話中",
    "extendedProfile.other": "その他",
    "extendedProfile.atMostLinks": "リンクは最大 {MAX_CONNECTIONS} 件です。",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "リンクは http、https、mailto または matrix アドレスである必要があります。",
    "extendedProfile.inACallForHMin": "{hours} 時間 {minutes} 分通話中",
    "geoErrors.locationNeedsASecureHttpsConnection":
        "位置情報には安全な(HTTPS)接続が必要です - アプリをhttpsで開いてください。",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "位置情報の権限が拒否されました - サイトの権限を確認してください。",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "現在地を取得できません(位置情報がオフ、またはGPSが測位していません)。",
    "geoErrors.timedOutGettingYourLocation":
        "現在地の取得がタイムアウトしました。",
    "geoErrors.couldnTGetYourLocation": "現在地を取得できませんでした。",
    "geoErrors.locationIsnTAvailableInThis":
        "このブラウザでは位置情報を利用できません。",
    "geoErrors.locationIsnTAvailableInThis.app":
        "このデバイスでは位置情報を利用できません。",
    "joinRules.onlyAvailableForRoomsInsideA":
        "スペース内のルームでのみ利用できます",
    "joinRules.thisRoomSVersionDoesnT":
        "このルームのバージョンはスペース制限付き参加に対応していません",
    "keyBackup.preparing": "準備中…",
    "keyBackup.fetchingYourEncryptedHistory": "暗号化された履歴を取得中…",
    "keyBackup.restoringYourEncryptedHistory": "暗号化された履歴を復元中…",
    "keyBackup.restoringOfKeys": "{total} 件中 {successes} 件の鍵を復元中…",
    "keyBackup.restoringInBackground":
        "各鍵は過去のメッセージのまとまりを復号します。Zam はこのまま使えます。開いたメッセージはすぐに鍵を取得し、残りはバックグラウンドで完了します。",
    "keyBackup.restoreFailed":
        "バックアップからすべての鍵を復元できませんでした。開いたメッセージは引き続き鍵を取得します。",
    "keyBackup.noEncryptedHistoryToRestore": "復元する暗号化履歴がありません",
    "keyBackup.restored": "{count, plural, other {#件の鍵を復元しました}}",
    "keyBackup.ofKeysRestored": "{total} 件中 {imported} 件の鍵を復元しました",
    "keyBackup.notSetUp": "未設定",
    "keyBackup.notTrusted": "信頼されていません",
    "keyBackup.notConnected": "接続していません",
    "keyBackup.on": "オン",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "暗号化されたメッセージ履歴がバックアップされていません。保護するにはリカバリーを設定してください。",
    "keyBackup.aBackupExistsOnTheServer":
        "サーバーにバックアップがありますが、このセッションではまだ信頼されていません。",
    "keyBackup.aBackupExistsButThisSession":
        "バックアップはありますが、このセッションは接続されていません。リカバリーキーを入力して履歴を復元してください。",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "メッセージ履歴をバックアップ中です(v{version})。",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "メッセージ履歴をバックアップ中です。",
    "keyBackup.noKeysBackedUpYet": "まだバックアップされた鍵はありません",
    "keyBackup.backedUp": "{count, plural, other {#件の鍵をバックアップ済み}}",
    "keyBackup.stillToUpload":
        "{count, plural, other {#件の鍵がアップロード待ち}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "このセッションのすべてがバックアップ済みです",
    "keyBackup.notSet": "未設定",
    "keyExportSettings.exportOrImportRoomKeys":
        "ルーム鍵のエクスポートとインポート",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "鍵ファイルがあると、別のMatrixアプリや新しいセッションが暗号化されたメッセージ履歴を読めます。ファイルとパスフレーズは安全な場所に保管してください: 両方を持つ人はあなたのメッセージを読めます。",
    "keyExportSettings.export": "エクスポート",
    "keyExportSettings.import": "インポート",
    "keyExportSettings.passphrase": "パスフレーズ",
    "keyExportSettings.confirmPassphrase": "パスフレーズを再入力",
    "keyExportSettings.passphrasesDontMatch": "パスフレーズが一致しません",
    "keyExportSettings.exportKeys": "鍵をエクスポート",
    "keyExportSettings.exporting": "エクスポート中…",
    "keyExportSettings.exported":
        "{count, plural, other {#件の鍵をエクスポートしました}}",
    "keyExportSettings.couldNotExportYourKeys":
        "鍵をエクスポートできませんでした",
    "keyExportSettings.keyFile": "鍵ファイル",
    "keyExportSettings.importKeys": "鍵をインポート",
    "keyExportSettings.wrongPassphrase":
        "パスフレーズが違うか、ファイルが変更されています",
    "keyExportSettings.notAKeyFile": "鍵ファイルではないか、破損しています",
    "keyExportSettings.newerFormat":
        "この鍵ファイルは新しいバージョンのアプリで作成されたため、ここでは読み込めません",
    "keyExportSettings.couldNotImportTheKeys": "鍵をインポートできませんでした",
    "keywordRules.keywordCannotBeEmpty": "キーワードは空にできません",
    "keywordRules.keywordCannotStartWith": "キーワードは「.」で始められません",
    "keywordRules.youAlreadyHaveARuleFor":
        "このキーワードのルールはすでにあります",
    "liveAnnouncer.messageFrom": "{sender} からのメッセージ",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, other {{sender} からの新着メッセージ#件}}",
    "liveAnnouncer.newMessages": "{count, plural, other {新着メッセージ#件}}",
    "liveShareStop.couldnTStopSharingYourLive":
        "ライブ位置情報の共有を停止できませんでした - まだこのルームに表示されています。もう一度停止するには「停止を再試行」を使用してください。",
    "liveShareStop.stopping": "停止中…",
    "liveShareStop.stillSharingCouldnTStop": "共有中 - 停止できませんでした",
    "liveShareStop.youReAlreadySharingYourLive":
        "このルームですでにライブ位置情報を共有しています。",
    "liveShareStop.yourLastLiveLocationShareHere":
        "このルームでの前回のライブ位置情報の共有がまだ停止していません - 新しい共有を始める前に、ルームのバナーから停止してください。",
    "liveShareStop.stop": "停止",
    "liveShareStop.retryStop": "停止を再試行",
    "location.location": "位置情報",
    "mediaGallery.of": "{value} / {length}{value2}",
    "messageActionsMenu.selectMessages": "メッセージを選択",
    "messageActionsMenu.edit": "編集",
    "messageActionsMenu.unpin": "ピン留めを解除",
    "messageActionsMenu.pin": "ピン留め",
    "messageActionsMenu.copyLink": "メッセージのリンクをコピー",
    "messageActionsMenu.copyLinkAddress": "リンクのアドレスをコピー",
    "messageActionsMenu.openLink": "リンクを開く",
    "messageActionsMenu.copyImage": "画像をコピー",
    "messageActionsMenu.saveImage": "画像を保存",
    "messageActionsMenu.couldnTCopyImage": "画像をコピーできませんでした",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "リンクのアドレスをコピーできませんでした",
    "messageActionsMenu.viewReactions": "リアクションを表示",
    "messageActionsMenu.markUnread": "未読にする",
    "messageActionsMenu.couldNotMarkUnread": "未読にできませんでした",
    "messageActionsMenu.report": "通報",
    "messageSelection.count": "{count}件選択中",
    "messageSelection.exit": "選択をキャンセル",
    "messageSelection.toolbar": "メッセージの選択",
    "messageSelection.copied":
        "{count, plural, other {#件のメッセージをコピーしました}}",
    "messageSelection.copyFailed": "選択したメッセージをコピーできませんでした",
    "messageSelection.confirmDelete":
        "{count, plural, other {#件のメッセージを削除しますか？この操作は取り消せません。}}",
    "messageSelection.confirmSkipped":
        "{count, plural, other {そのうち#件は削除できないため、スキップされます。}}",
    "messageSelection.deleted":
        "{count, plural, other {#件のメッセージを削除しました}}",
    "messageSelection.deleteFailed":
        "{count, plural, other {#件のメッセージを削除できませんでした}}",
    "messageSelection.skipped":
        "{count, plural, other {削除できない#件のメッセージをスキップしました}}",
    "messageDisplay.systemDefault": "システム設定に従う",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "マイクへのアクセスがブロックされています - 話すにはブラウザーまたはシステムの設定で許可してください",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zamはマイクを使用できません。",
    "micErrorMessage.allowInSettings": "設定で許可する",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "マイクが見つかりません - 通話に参加するにはマイクを接続するか、別の入力デバイスを選択してください",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "マイクを開けませんでした - 別のアプリが使用している可能性があります",
    "mutePowerLevel.enterAPowerLevel": "権限レベルを入力してください",
    "mutePowerLevel.mustBeAWholeNumber": "整数である必要があります",
    "mutePowerLevel.useToMute": "ミュートには {MUTE_POWER_LEVEL} を使用",
    "mutePowerLevel.youCanTSetALevel":
        "自分のレベル({ceiling})より高いレベルは設定できません",
    "notifActions.reply": "返信",
    "notifActions.reply2": "返信…",
    "notifActions.markAsRead": "既読にする",
    "notificationPrivacy.sentAMessage": "メッセージを送信しました",
    "notificationPrivacy.sentAnUpdate": "更新を送信しました",
    "notificationPrivacy.newMessage": "新着メッセージ",
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "通知がブロックされているため、このウインドウが非表示のとき着信通話を通知できません。システム設定で通知を許可してください。",
    "notifyPermission.thisBrowserCanTShowCall":
        "このブラウザはウインドウが非表示のときに通話の通知を表示できません。",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "このデバイスでは、Zamが非表示のときに着信通知を表示できません。",
    "pollContent.addAQuestion": "質問を追加してください。",
    "pollContent.addAtLeastTwoOptions": "選択肢を2つ以上追加してください。",
    "pollContent.atMostOptions": "選択肢は最大 {MAX_ANSWERS} 件です。",
    "pollContent.invalidNumberOfSelections": "選択数の指定が無効です。",
    "pollContent.thePollHasEnded": "投票は終了しました。",
    "powerLevels.enterAPowerLevel": "権限レベルを入力してください",
    "powerLevels.mustBeAWholeNumber": "整数である必要があります",
    "powerLevels.mustBe0OrHigher": "0以上である必要があります",
    "powerLevels.youCanTSetALevel":
        "自分のレベル({ceiling})より高いレベルは設定できません",
    "presence.online": "オンライン",
    "presence.away": "離席中",
    "presence.offline": "オフライン",
    "presence.seenAsOnlineWhileTheApp":
        "アプリが同期している間はオンラインとして表示されます",
    "presence.shownAsIdleToOtherUsers":
        "他のユーザーにはアイドルとして表示されます",
    "presence.doNotDisturb": "応答不可",
    "presence.doNotDisturbDescription":
        "すべての端末で通知と着信を鳴らしません",
    "presence.invisible": "オフライン表示",
    "presence.invisibleHidesActivity":
        "オフライン表示にすると、既読通知と入力中の表示も他のユーザーに見えなくなります。",
    "presence.unsupportedByServer":
        "このホームサーバーはプレゼンスに対応していないため、設定できるステータスはありません。",
    "presence.shareViaProfile": "プロフィール経由でステータスを共有",
    "presence.shareViaProfileDescription":
        "このホームサーバーではプレゼンスが無効です。代わりに Zam がプロフィールのフィールドにステータスを公開できます。他の Zam ユーザーのほか、プロフィールを閲覧できる人なら誰でも見られます。",
    "presence.appearOfflineToOtherUsers": "他のユーザーにオフラインとして表示",
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        "ホームサーバーに「{label}」の通知ルールがないため、変更できませんでした。",
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        "ホームサーバーが「{label}」通知の変更を拒否しました。",
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        "ホームサーバーで「{label}」通知は変更されませんでした。",
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        "「{label}」通知を保存できませんでした。接続を確認してもう一度お試しください。",
    "pusherVerification.noGatewayUrl": "(ゲートウェイURLなし)",
    "recoveryPassphrase.enterAPassphrase": "パスフレーズを入力してください。",
    "recoveryPassphrase.useAtLeastCharacters":
        "{MIN_PASSPHRASE_LENGTH} 文字以上にしてください。",
    "reportMessage.failedToSendReport": "通報を送信できませんでした",
    "roomAliases.enterAnAddress": "アドレスを入力してください。",
    "roomAliases.addressesCannotContainSpaces":
        "アドレスにスペースは使えません。",
    "roomAliases.addressesCannotContain": "アドレスに「:」は使えません。",
    "roomAliases.addressesCannotContain2": "アドレスに「#」は使えません。",
    "roomAliases.addressesCannotContainControlCharacters":
        "アドレスに制御文字は使えません。",
    "roomAliases.addressIsTooLongMaxCharacters":
        "アドレスが長すぎます(最大 {MAX_ALIAS_LENGTH} 文字)。",
    "roomAliases.thatAddressAlreadyExists": "そのアドレスはすでに存在します。",
    "roomCreationOutcome.theServerRejectedTheChange":
        "サーバーが変更を拒否しました",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "ルームは作成されましたが、スペースへの追加に失敗しました: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "ダイレクトメッセージは作成されましたが、DMリストへの保存に失敗しました: {detailSentence} 再試行するまで通常のルームとして表示される場合があります。",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "ルームは作成されましたが、スペースへの追加はまだ確認されていません - まだ保存中の可能性があります。スペースにルームが表示されない場合は再試行してください。",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "ダイレクトメッセージは作成されましたが、DMリストへの保存はまだ確認されていません - まだ保存中の可能性があります。DMリストに表示されない場合は再試行してください。",
    "roomEncryption.thisRoomIsAlreadyEncrypted":
        "このルームはすでに暗号化されています。",
    "roomEncryption.youNeedPowerLevelToEnable":
        "暗号化を有効にするには権限レベル {required} が必要です。",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "このユーザーとのダイレクトメッセージがすでにあり、暗号化されていません。暗号化は自動では追加できません - そのルームを開き、ルームのセキュリティ設定から有効にしてください。",
    "roomEncryption.enableEncryptionWarning":
        "一度有効にすると暗号化は解除できません。新しいメッセージを読むには全員が暗号化に対応したクライアントを必要とします。",
    "roomHeaderMenu.threads": "スレッド",
    "roomHeaderMenu.pinnedMessages": "ピン留めしたメッセージ",
    "roomHeaderMenu.notificationsInbox": "通知受信箱",
    "roomHeaderMenu.mediaAndFiles": "メディアとファイル",
    "roomHeaderMenu.memberList": "メンバーリスト",
    "roomMedia.image": "画像",
    "roomMedia.video": "動画",
    "roomMedia.file": "ファイル",
    "roomMedia.audio": "音声",
    "roomMedia.kb": "{toFixed} KB",
    "roomMedia.mb": "{toFixed} MB",
    "roomMedia.gb": "{toFixed} GB",
    "roomSettingsNav.general": "一般",
    "roomSettingsNav.access": "アクセス",
    "roomSettingsNav.security": "セキュリティ",
    "roomSettingsNav.permissions": "権限",
    "roomSettingsNav.members": "メンバー",
    "roomSettingsNav.emotes": "絵文字",
    "roomSettingsNav.rooms": "ルーム",
    "roomSettingsNav.mentionGroups": "メンショングループ",
    "roomSettings.perm.mentionGroups": "メンショングループを管理",
    "mentionGroups.description":
        "メッセージで @名前 と入力すると、グループの全員に通知されます。スペースで作成したグループは、そのスペースのすべてのルームで使えます。",
    "mentionGroups.create": "新しいグループ",
    "mentionGroups.name": "名前",
    "mentionGroups.namePlaceholder": "例: モデレーター",
    "mentionGroups.handle": "@{handle} でメンション",
    "mentionGroups.members": "メンバー",
    "mentionGroups.addMember": "追加",
    "mentionGroups.searchMembers": "メンバーを検索するか、Matrix ID を入力",
    "mentionGroups.memberCount": "{count, plural, other {#人のメンバー}}",
    "mentionGroups.empty": "メンショングループはまだありません。",
    "mentionGroups.inheritedHeading": "親スペースから",
    "mentionGroups.inheritedFrom": "{space} から",
    "mentionGroups.overridden": "このルームのグループで上書きされています",
    "mentionGroups.save": "保存",
    "mentionGroups.delete": "削除",
    "mentionGroups.cancel": "キャンセル",
    "mentionGroups.edit": "編集",
    "mentionGroups.removeMember": "{name} を削除",
    "mentionGroups.deleteConfirm": "グループ @{handle} を削除しますか？",
    "mentionGroups.saveFailed": "メンショングループを保存できませんでした",
    "mentionGroups.deleteFailed": "メンショングループを削除できませんでした",
    "mentionGroups.invalidName": "文字、数字、- または _ を使ってください",
    "mentionGroups.reservedName": "その名前は予約されています",
    "mentionGroups.duplicate": "この場所には同じ名前のグループがすでにあります",
    "mentionGroups.noPermission":
        "ここではメンショングループを編集する権限がありません。",
    "mentionGroups.suggestion":
        "グループ、{count, plural, other {#人のメンバー}}",
    "roomStateTrust.unverifiedRoomState": "未検証のルーム状態",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "このルームの詳細(ロール、メンバーシップ、権限)の一部はサーバーから直接取得され、syncで確認されていないため、不正確な可能性があります。表示内容に関係なく、操作はサーバーによって適用されます。",
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "サーバー推奨のルームバージョンは利用できません。",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "このルームは最新バージョン(v{recommendedVersion})です。",
    "roomUpgrade.youDonTHavePermissionTo":
        "このルームをアップグレードする権限がありません。",
    "saveFile.savedToDownloads": "ダウンロードに保存しました",
    "securityStatusView.couldnTReadThisAccountS":
        "このアカウントの暗号化状態を読み取れませんでした。読み込まれるまでここに表示される内容は信頼できません - リカバリーの設定やリセットはまだ行わないでください。",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "このセッションではまだ暗号化の準備ができていません。続く場合は再読み込みしてください。",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "このセッションではまだ暗号化の準備ができていません。続く場合はZamを再起動してください。",
    "serverAcl.allowListIsEmptyWhichDenies":
        "許可リストが空のため、すべてのサーバーのフェデレーションが拒否されます。",
    "serverAcl.denyListContainsWhichBansAll":
        "拒否リストに * が含まれているため、すべてのサーバーがBANされます。",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "この設定は自分のサーバー({ownServerName})をBANするため、フェデレーションが壊れます。",
    "serverCapabilities.crossSigningE2ee": "クロス署名(E2EE)",
    "serverCapabilities.privateReadReceipts": "プライベート既読通知",
    "serverCapabilities.threadedRelations": "スレッド関連",
    "serverCapabilities.spaceSummaries": "スペース概要",
    "serverCapabilities.busyPresence": "取り込み中プレゼンス",
    "serverCapabilities.dehydratedDevices": "デハイドレーテッドデバイス",
    "serverCapabilities.filterPublicRoomsByType": "公開ルームを種類で絞り込み",
    "serverCapabilities.authenticatedMedia": "認証付きメディア",
    "serverCapabilities.intentionalMentions": "意図的なメンション",
    "serverCapabilities.slidingSyncSimplified": "sliding sync(簡易)",
    "serverCapabilities.sharedRoomsWithAUser": "ユーザーとの共通ルーム",
    "settingsNav.account": "アカウント",
    "settingsNav.securitySessions": "セキュリティとセッション",
    "settingsNav.privacySafety": "プライバシーと安全",
    "settingsNav.app": "アプリ",
    "settingsNav.appearance": "外観",
    "settingsNav.messagesMedia": "メッセージとメディア",
    "settingsNav.voiceVideo": "音声と映像",
    "settingsNav.emotes": "絵文字",
    "settingsNav.advanced": "詳細設定",
    "settingsNav.general": "一般",
    "settingsNav.plugins": "プラグイン",
    "settingsNav.server": "サーバー",
    "settingsNav.about": "このアプリについて",
    "settingsNav.debug": "デバッグ",
    "settingsSearch.displayName": "表示名",
    "settingsSearch.avatar": "アバター",
    "settingsSearch.presence": "プレゼンス",
    "settingsSearch.changePassword": "パスワードを変更",
    "settingsSearch.logOut": "ログアウト",
    "settingsSearch.deactivateAccount": "アカウントを無効化",
    "settingsSearch.sessions": "セッション",
    "settingsSearch.encryptNewDirectMessages":
        "新しいダイレクトメッセージを暗号化",
    "settingsSearch.onlySendToVerifiedDevices": "検証済みのデバイスにのみ送信",
    "settingsSearch.setUpRecovery": "リカバリーを設定",
    "settingsSearch.restoreMessageHistory": "メッセージ履歴を復元",
    "settingsSearch.verifyThisSession": "このセッションを検証",
    "settingsSearch.rightAlignMyMessages": "自分のメッセージを右寄せ",
    "settingsSearch.showWhenIAmInA": "通話中であることを表示",
    "settingsSearch.showNameColours": "名前の色を表示",
    "settingsSearch.floatingComposer": "入力欄を浮かせて表示",
    "settingsSearch.highlightMentions": "メンションをハイライト",
    "settingsSearch.textSize": "文字サイズ",
    "settingsSearch.font": "フォント",
    "settingsSearch.themePresets": "テーマのプリセット",
    "settingsSearch.importExportTheme": "テーマのインポート/エクスポート",
    "settingsSearch.timeFormat": "時刻の形式",
    "settingsSearch.dateFormat": "日付の形式",
    "settingsSearch.showMatrixIds": "Matrix IDを表示",
    "settingsSearch.showJoinEvents": "参加イベントを表示",
    "settingsSearch.hideReadOnlyJoins":
        "メッセージを送信できない人の参加を隠す",
    "settingsSearch.showLeaveEvents": "退出イベントを表示",
    "settingsSearch.readReceiptAvatars": "既読のアバター",
    "settingsSearch.linkPreviews": "リンクプレビュー",
    "settingsSearch.gifPickerMedia": "GIFピッカーのメディア",
    "settingsSearch.linkPreviewMedia": "リンクプレビューのメディア",
    "settingsSearch.autoplayGifVideos": "GIF動画を自動再生",
    "settingsSearch.pauseVideosOffScreen": "画面外の動画を一時停止",
    "settingsSearch.sendVideosThatStreamFaster":
        "ストリーミングが速い形式で動画を送信",
    "settingsSearch.sendPhotosThatAppearSooner": "表示が速い形式で写真を送信",
    "settingsSearch.removeLocationAndMetadata":
        "アップロードから位置情報などのメタデータを削除",
    "settingsSearch.sendGifsAsGifv": "GIFをGIF動画として送信",
    "settingsSearch.hideRecentEmoji": "最近使った絵文字のセクションを非表示",
    "settingsSearch.recentEmojiCount": "最近使った絵文字の数",
    "settingsSearch.quickReactions": "クイックリアクション",
    "settingsSearch.midiSoundBank": "MIDIサウンドバンク",
    "settingsSearch.holdToOpenMessageMenu": "長押しでメッセージメニューを開く",
    "settingsSearch.checkSpelling": "スペルチェック",
    "settingsSearch.gifDefaultTab": "GIFの既定タブ",
    "settingsSearch.minimiseToTrayOnClose": "閉じるときにトレイへ最小化",
    "settingsSearch.runAtStartup": "起動時に実行",
    "settingsSearch.startMinimized": "トレイに最小化して起動",
    "settingsSearch.proxy": "プロキシ",
    "settingsSearch.reduceMotion": "モーションを減らす",
    "settingsSearch.hideMutedUnread": "ミュートしたルームの未読マークを隠す",
    "settingsSearch.splitHomeDms": "ホームからダイレクトメッセージを分ける",
    "settingsSearch.homeAllRooms": "ホームにすべてのチャットを表示",
    "settingsSearch.keepRoomListOpen": "ルームリストを開いたままにする",
    "settingsSearch.roomListStyle": "ルーム一覧のスタイル",
    "settingsSearch.customEmotes": "カスタム絵文字",
    "settingsSearch.pushNotificationsPermission": "プッシュ通知の権限",
    "settingsSearch.notificationSound": "通知音",
    "settingsSearch.taskbarFlash": "タスクバーの点滅",
    "settingsSearch.popUpNotifications": "ポップアップ通知",
    "settingsSearch.quietOnMyOtherDevices": "他のデバイスでは静かに",
    "settingsSearch.privateReadReceipts": "プライベート既読通知",
    "settingsSearch.hideMessageTextInNotifications":
        "通知でメッセージ本文を隠す",
    "settingsSearch.notificationRules": "通知ルール",
    "settingsSearch.keywordHighlights": "キーワードのハイライト",
    "settingsSearch.inputDevice": "入力デバイス",
    "settingsSearch.outputDevice": "出力デバイス",
    "settingsSearch.camera": "カメラ",
    "settingsSearch.noiseSuppression": "ノイズ抑制",
    "settingsSearch.echoCancellation": "エコーキャンセル",
    "settingsSearch.autoGainControl": "自動ゲイン調整",
    "settingsSearch.normalizeVoices": "音量を均一化",
    "settingsSearch.normalizeSoundboard": "サウンドボードの音量を均一化",
    "settingsSearch.shareVocalCut": "共有音声の上でも声を聞き取りやすくする",
    "settingsSearch.mirrorMyCamera": "カメラをミラー表示",
    "settingsSearch.videoCodec": "映像コーデック",
    "settingsSearch.noiseSuppressionGpu": "GPUアクセラレーション",
    "settingsSearch.adaptiveStream": "適応型ビデオ画質",
    "settingsSearch.callVolume": "通話音量",
    "settingsSearch.customJoinSounds": "他の人の参加サウンドを再生",
    "settingsSearch.yourJoinSound": "自分の参加サウンド",
    "settingsSearch.playCallSounds": "通話音を再生",
    "settingsSearch.ringForIncomingDmCalls": "DMの着信通話で呼び出し音を鳴らす",
    "settingsSearch.blockedUsers": "ブロックしたユーザー",
    "settingsSearch.hiddenStickerSenders": "スタンプを非表示にしたユーザー",
    "settingsSearch.serverCapabilities": "サーバーの機能",
    "settingsSearch.plugins": "プラグイン",
    "settingsSearch.pluginRepositories": "プラグインリポジトリ",
    "settingsSearch.syncPlugins": "プラグインを同期",
    "settingsSearch.checkForUpdates": "アップデートを確認",
    "settingsSearch.clearCache": "キャッシュを消去",
    "settingsSearch.showAllEvents": "すべてのイベントを表示",
    "settingsSearch.orderHints": "メッセージ順序のヒント",
    "settingsSearch.disableGallerySend": "ギャラリーを送信しない",
    "settingsSearch.preUploadAttachments": "送信前に添付ファイルをアップロード",
    "settingsSearch.lowMemoryDecoding": "省メモリで写真をデコード",
    "settingsSearch.stickyCallMembership": "スティッキー通話メンバーシップ",
    "settingsSearch.pushDiagnostics": "プッシュの診断",
    "settingsSearch.desktopPush": "Zam を閉じているときの通知",
    "settingsSearch.pushRoute": "プッシュの経路（誰が見られるか）",
    "settingsSearch.pushService": "プッシュサービス(UnifiedPush / Firebase)",
    "settingsSearch.language": "言語",
    "slashCommands.createAPoll": "投票を作成",
    "slashCommands.shareYourLocation": "位置情報を共有",
    "slashCommands.joinARoomByAddress": "アドレスでルームに参加",
    "slashCommands.leaveTheCurrentRoom": "現在のルームを退出",
    "slashCommands.inviteAUserToThisRoom": "このルームにユーザーを招待",
    "slashCommands.setTheRoomTopic": "ルームのトピックを設定",
    "slashCommands.removeAUserFromThisRoom": "このルームからユーザーを削除",
    "slashCommands.userServerReason": "<@user:server> [理由]",
    "slashCommands.banAUserFromThisRoom": "このルームからユーザーをBAN",
    "slashCommands.setYourDisplayName": "表示名を設定",
    "slashCommands.displayName": "<表示名>",
    "slashCommands.setAUserSPowerLevel": "ユーザーの権限レベルを設定",
    "slashCommands.userServerLevel": "<@user:server> [レベル]",
    "slashCommands.resetAUserSPowerLevel": "ユーザーの権限レベルを既定値に戻す",
    "slashCommands.discardSession":
        "メッセージが読めない場合、次のメッセージで新しいルームキーを使用",
    "slashCommands.usage": "使い方: /{name} {argHint}",
    "slashCommands.usage2": "使い方: /{name}",
    "syncStatus.connected": "接続済み",
    "syncStatus.reconnecting": "再接続中…",
    "syncStatus.connectionError": "接続エラー",
    "syncStatus.offline": "オフライン",
    "syncStatus.connecting": "接続中…",
    "themePalette.accent": "アクセント",
    "themePalette.background": "背景",
    "themePalette.secondaryBackground": "背景(副)",
    "themePalette.tertiaryBackground": "背景(第三)",
    "themePalette.hoverBackground": "背景(ホバー)",
    "themePalette.selectedBackground": "背景(選択中)",
    "themePalette.primaryText": "本文テキスト",
    "themePalette.secondaryText": "補助テキスト",
    "themePalette.mutedText": "弱いテキスト",
    "themePalette.danger": "危険",
    "themePalette.positive": "肯定",
    "themePalette.mentionHighlight": "メンションのハイライト",
    "themePalette.link": "リンク",
    "themePalette.warning": "警告",
    "themePalette.onlineStatus": "オンラインのステータス",
    "themePalette.idleStatus": "アイドルのステータス",
    "themePalette.doNotDisturbStatus": "取り込み中のステータス",
    "themePalette.offlineStatus": "オフラインのステータス",
    "themePalette.divider": "区切り線",
    "themePalette.spoilerBackground": "スポイラーの背景",
    "themePalette.ownMessageBubble": "自分のメッセージの吹き出し",
    "themePalette.primaryTextOnBackground": "背景上の本文テキスト",
    "themePalette.secondaryTextOnBackground": "背景上の補助テキスト",
    "themePalette.mutedTextOnTertiaryBackground": "背景(第三)上の弱いテキスト",
    "themePalette.whiteTextOnAccentButtons": "アクセントボタン上の白文字",
    "themePalette.whiteTextOnDangerButtons": "危険ボタン上の白文字",
    "themePalette.whiteTextOnOwnBubble": "自分の吹き出し上の白文字",
    "themePreset.copy": "{newName}(コピー)",
    "threadList.noPreview": "(プレビューなし)",
    "threePidInvite.youDonTHavePermissionTo":
        "このルームに人を招待する権限がありません。",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "ホームサーバーにIDサーバーがないため、メールでの招待は利用できません。",
    "timeFormat.yesterdayAt": "昨日 {time}",
    "timeFormat.today": "今日",
    "timeFormat.yesterday": "昨日",
    "timeFormat.separatorDatePattern": "EEEE, MMMM d, yyyy",
    "timeFormat.monthDayPattern": "MMM d",
    "timeFormat.compactDateTime": "{date}, {time}",
    "updateStatus.checkingForUpdates": "アップデートを確認中…",
    "updateStatus.youReOnTheLatestVersion": "最新バージョンです{versionSuffix}",
    "updateStatus.checkForUpdates": "アップデートを確認",
    "updateStatus.updateAvailable": "アップデートがあります{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "前回のアップデート{versionSuffix}はインストールされませんでした",
    "updateStatus.downloadInstall": "ダウンロードしてインストール",
    "updateStatus.downloadingV": "v{version} をダウンロード中",
    "updateStatus.downloadingUpdate": "アップデートをダウンロード中",
    "updateStatus.updateReadyInstall":
        "アップデートの準備ができました{versionSuffix} - インストール",
    "updateStatus.install": "インストール",
    "updateStatus.updateReadyRestartToApply":
        "アップデートの準備ができました{versionSuffix} - 再起動して適用",
    "updateStatus.restartToApply": "再起動して適用",
    "updateStatus.reopenToApply":
        "アップデートをインストールしました{versionSuffix}。完了するには Zam を終了してもう一度開いてください",
    "updateStatus.updateReadyReloadToApply":
        "アップデートの準備ができました{versionSuffix} - 再読み込みして適用",
    "updateStatus.reloadToApply": "再読み込みして適用",
    "updateStatus.aNewVersionIsAvailable":
        "新しいバージョンがあります{versionSuffix}",
    "updateStatus.openReleasePage": "リリースページを開く",
    "updateStatus.flatpakManualUpdate":
        "アップデートがあります{versionSuffix}。ソフトウェアセンターか flatpak update でインストールしてください",
    "updateStatus.flatpakNeedsPermissions":
        "アップデートがあります{versionSuffix}。新しい権限が必要で、Flatpak はソフトウェアセンターか flatpak update でのみ許可します",
    "updateStatus.flatpakUpdateDeclined":
        "アップデートがあります{versionSuffix}。Flatpak の自動アップデートが拒否されたため、ソフトウェアセンターか flatpak update でインストールしてください",
    "updateStatus.flatpakNoPortal":
        "アップデートがあります{versionSuffix}。この Flatpak のバージョンはアプリ自身による更新に対応していません。ソフトウェアセンターか flatpak update でインストールしてください",
    "updateStatus.packageManagerUpdate":
        "アップデートがあります{versionSuffix}。{manager}で更新してください",
    "updateStatus.updateCheckFailed": "アップデートの確認に失敗しました",
    "updateStatus.checkForUpdatesToInstallThe":
        "最新バージョンをインストールするにはアップデートを確認してください。",
    "uploadLimits.mb": "{round} MB",
    "uploadLimits.kb": "{round} KB",
    "uploadLimits.exceedsTheServerSUploadLimit":
        "「{fileName}」はサーバーのアップロード上限 {formatByteLimit} を超えています",
    "verificationMessage.verificationRequestSent":
        "検証リクエストを送信しました",
    "verificationMessage.waitingForThemToAccept": "相手の承認を待っています…",
    "verificationMessage.noLongerPending": "保留中ではなくなりました",
    "verificationMessage.wantsToVerify":
        "{senderName} さんが検証を希望しています",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "絵文字を照合して本人であることを確認してください",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} さんが検証リクエストを送信しました",
    "verificationStatus.checkingEncryption": "暗号化を確認中…",
    "verificationStatus.encryptionUnavailable": "暗号化を利用できません",
    "verificationStatus.statusUnavailable": "ステータスを取得できません",
    "verificationStatus.verified": "検証済み",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "このセッションは検証済みで、暗号化も完全に設定されています。",
    "verificationStatus.notSetUp": "未設定",
    "verificationStatus.recoveryNotSetUp": "復元が未設定です",
    "verificationStatus.setUpEncryptionToSecureYour":
        "デバイス間でメッセージを保護するには暗号化を設定してください。",
    "verificationStatus.setUp": "設定",
    "verificationStatus.encryptionSetupIncomplete":
        "暗号化の設定が完了していません",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "このセッションは検証済みですが、暗号化の設定が完了していません。",
    "verificationStatus.finishSetup": "設定を完了",
    "verificationStatus.unverified": "未検証",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "このセッションはまだ検証されていません。",
    "rootLayout.linkCopied": "リンクをコピーしました",
    "rootPage.failedToReconnectPleaseLogIn":
        "再接続に失敗しました。もう一度ログインしてください。",
    "rootPage.storageWipedSessionRecovered":
        "ディスクがいっぱいになったため、ブラウザーが Zam のストレージをリセットした可能性があります。サインインは復元されましたが、一部の設定が既定値に戻っている場合があります。",
    "rootPage.storageWipedSessionRecovered.app":
        "Zamのストレージがリセットされました。ディスクの空き容量不足が原因と思われます。サインインは復元されましたが、一部の設定が既定値に戻っている可能性があります。",
    "rootPage.sessionOpenInAnotherTab":
        "このセッションは別のタブで開かれています。そのタブを閉じると、このタブで続行します。",
    "rootPage.sessionOpenInAnotherTab.app":
        "このセッションは別のZamウィンドウで開かれています。そちらを閉じると、ここで続行します。",
    "rootPage.signedInButSyncingCouldNot":
        "サインインしましたが、同期を開始できませんでした。もう一度お試しください。",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "セッションの有効期限が切れました。もう一度サインインしてください。",
    "ownStatus.profileField": "プロフィール項目 {key}",
    "ownStatus.theServerStillHas": "サーバーにはまだ残っています: {leftovers}",
    "messageInput.directFile": "直接",
    "messageInput.directFileHint":
        "送信を押すと直接送られます。アップロードはされません。",
    "messageInput.sendDirectly": "直接送信",
    "messageItem.replyPreviewFileOffer": "ファイルの送信",
    "fileOffer.unavailable":
        "このバージョンの Zam ではこのファイル送信を読み取れません。",
    "fileOffer.details": "{size}、直接送信",
    "fileOffer.waiting":
        "誰かが受け取るのを待っています。Zam を開いたままにしてください。",
    "fileOffer.fromElsewhere": "自分の別のセッションから送信されました。",
    "fileOffer.gone": "このセッションからはもう利用できません。",
    "fileOffer.expired": "この送信は期限切れです。",
    "fileOffer.accept": "受け取る",
    "fileOffer.retry": "再試行",
    "fileOffer.cancel": "キャンセル",
    "fileOffer.withdraw": "取り消す",
    "fileOffer.connecting": "送信者に接続中…",
    "fileOffer.preparingReceive": "送信者がファイルを準備するのを待っています",
    "fileOffer.preparingSend": "ファイルを準備しています",
    "fileOffer.acceptedElsewhere": "別の端末で承認されました（{device}）",
    "fileOffer.untrusted":
        "この依頼は信頼できません。指定された端末から送られたものではありません。",
    "fileOffer.progress": "{done} / {total}、{rate}/秒",
    "fileOffer.verifying": "ファイルを検証中…",
    "fileOffer.savedDone": "ファイルを保存し、検証しました。",
    "fileOffer.sentDone": "{peer} に届きました。",
    "fileOffer.sendingTo": "宛先: {peer}",
    "fileOffer.cancelled": "転送はキャンセルされました。",
    "fileOffer.failedOffline":
        "送信者に接続できません。送信者が Zam を開いている必要があります。",
    "fileOffer.failedRefused": "送信者のセッションがこの転送を拒否しました。",
    "fileOffer.failedNoRelay":
        "ピアツーピア接続に中継サーバーが必須ですが、中継（TURN）サーバーがないため、IPアドレスを見せずにファイルを送ることはできません。",
    "fileOffer.failedConnection": "接続が切れました。",
    "fileOffer.failedStalled": "転送が進まなくなりました。",
    "fileOffer.failedCorrupt":
        "転送中にファイルが改変されたため、破棄しました。",
    "fileOffer.failedWrite":
        "ファイルを書き込めませんでした。ディスクがいっぱいではありませんか？",
    "fileOffer.failedStorageFull":
        "このファイルを保存する空き容量がありません。",
    "fileOffer.failedHash":
        "完成したファイルが一致しなかったため、破棄しました。",
    "fileOffer.failedUnsupported":
        "このデバイスはまだ直接転送の保存に対応していません。",
    "ownStatus.statusClearedButPresenceRemains":
        "ステータスは消去されましたが、サーバーにはまだプレゼンスメッセージ「{presenceLeft}」が表示されています。おそらくこのアカウントの別のセッション(別のアプリやクライアント)が設定しています - そこで消去するか、そのセッションをサインアウトしてください。",
    "qrLogin.failed":
        "QR コードでのサインインに失敗しました。もう一度お試しください。",
    "qrLogin.cancelled": "QR コードでのサインインはキャンセルされました。",
    "qrLogin.cancelledOther":
        "もう一方のデバイスがサインインをキャンセルしました。",
    "qrLogin.insecure":
        "もう一方のデバイスとの接続を信頼できなかったため、サインインを中止しました。",
    "qrLogin.wrongServer":
        "もう一方のデバイスは {server} にサインインしていますが、ここで選んだサーバーとは異なります。",
    "qrLogin.codeMismatch":
        "番号が一致しなかったため、サインインを中止しました。もう一方のデバイスに表示された番号が入力した番号と同じ場合にのみ続行してください。",
    "qrLogin.untrustedApproval":
        "新しいデバイスが、このアカウントのサインインプロバイダーに属さないアドレスでの承認を求めたため、拒否しました。",
    "qrLogin.enterNumber":
        "もう一方のデバイスに表示された番号を入力してください。2 台のデバイスだけが接続されていることを確認します。",
    "qrLogin.numberLabel": "番号",
    "qrLogin.confirm": "続行",
    "qrLogin.waitingApproval":
        "完了するには、もう一方のデバイスでサインインを承認してください。",
    "qrLogin.approvalCode":
        "もう一方のデバイスでコードを求められたら、これを入力してください:",
    "qrLogin.waitingSecrets":
        "承認されました。暗号鍵を共有できるよう、もう一方のデバイスに戻ってください。",
    "qrLogin.notVerified":
        "サインインしましたが、このセッションは暗号鍵を受け取れませんでした。過去の暗号化メッセージを読むには、設定から検証してください。",
    "qrLogin.linkConnecting": "新しいデバイスに接続中…",
    "qrLogin.linkShowNumber": "この番号を新しいデバイスに入力してください",
    "qrLogin.linkDoneVerified":
        "新しいデバイスはサインインし、検証されました。",
    "qrLogin.denied": "もう一方のデバイスでサインインが拒否されました。",
    "qrLogin.expired":
        "QR コードの有効期限が切れました。もう一度お試しください。",
    "qrLogin.notALoginCode":
        "このアカウントの新しいデバイスのサインインコードではありません。サインインしたいデバイスで「QR コードでサインイン」を開いてください。",
    "qrLogin.notSupportedHere":
        "このアカウントのサインインプロバイダーは QR コードでのサインインに対応していません。",
    "qrLogin.signInButton": "QR コードでサインイン",
    "qrLogin.signInTitle": "QR コードでサインイン",
    "qrLogin.signInSteps":
        "Zam にサインイン済みのデバイスで、設定 → アカウント →「QR コードをスキャンして新しいデバイスをサインイン」を開き、このコードをスキャンしてください。",
    "qrLogin.codeAlt": "サインイン済みのデバイスでスキャンする QR コード",
    "qrLogin.preparing": "コードを準備中…",
    "qrLogin.matchCode":
        "承認ページにこのコードが表示されます。一致する場合にのみ承認してください。",
    "qrLogin.signingIn": "サインイン中…",
    "qrLogin.cancel": "キャンセル",
    "qrLogin.linkButton": "QR コードをスキャンして新しいデバイスをサインイン",
    "qrLogin.linkTitle": "新しいデバイスをリンク",
    "qrLogin.linkIntro":
        "新しいデバイスで「QR コードでサインイン」を選び、表示されたコードをスキャンしてください。アカウントのサインインページでサインインを承認すると、2 台のデバイスが相互に検証されます。",
    "qrLogin.linkWarning":
        "今あなたの手元にあるデバイスの場合にのみ続行してください。",
    "qrLogin.linkApprove":
        "{host} でサインインを承認してください。表示されるコードが新しいデバイスのコードと一致することを確認し、自分のデバイスの場合にのみ承認してください。",
    "qrLogin.linkApproveButton": "{host} で承認",
    "qrLogin.linkWaiting": "新しいデバイスのサインインを待っています…",
    "qrLogin.linkDone":
        "新しいデバイスはサインインしました。両方のデバイスで開いたウィンドウで検証を完了してください。",
    "qrLogin.linkDoneUnverified":
        "新しいデバイスはサインインしました。検証を自動で開始できなかったため、設定 → セッションから検証してください。",
    "qrLogin.notADeviceCode":
        "有効なコードではありません。新しいデバイスに表示されたコードを入力してください。",
    "qrLogin.loginSectionTitle": "ログイン",
    "qrLogin.loginSectionIntro":
        "ユーザー名とパスワードを入力せずに、このデバイスから別のデバイスをサインインさせます。",
    "qrLogin.codeButton": "新しいデバイスのコードを入力",
    "qrLogin.codeTitle": "コードでサインイン",
    "qrLogin.codeIntro":
        "新しいデバイスで「QR コードでサインイン」を選びます。QR コードの下に短いコードが表示されるので、ここに入力してください。",
    "qrLogin.codeLabel": "新しいデバイスに表示されたコード",
    "qrLogin.codeContinue": "続行",
    "qrLogin.orEnterCode":
        "カメラがない場合: サインイン済みのデバイスで設定 → アカウント → ログインを開き、「新しいデバイスのコードを入力」を選んで、下のコードを入力してください。",
    "qrLogin.notAShownCode":
        "サインイン済みのデバイスのコードではありません。サインイン済みのデバイスで設定 → アカウント → ログインを開き、「新しいデバイスでスキャンする QR コードを表示」を選んでください。",
    "qrLogin.showButton": "新しいデバイスでスキャンする QR コードを表示",
    "qrLogin.showTitle": "新しいデバイス用のコードを表示",
    "qrLogin.showIntro":
        "新しいデバイスで「QR コードでサインイン」→「サインイン済みのデバイスのコードをスキャン」を選び、このコードをスキャンしてください。",
    "qrLogin.showCodeAlt": "新しいデバイスでスキャンする QR コード",
    "qrLogin.showEnterNumber":
        "新しいデバイスに表示された番号を入力してください",
    "qrLogin.showRetry": "新しいコードを表示",
    "qrLogin.scanInstead": "代わりにサインイン済みのデバイスのコードをスキャン",
    "qrLogin.scanTitle": "サインイン済みのデバイスのコードをスキャン",
    "qrLogin.scanIntro":
        "サインイン済みのデバイスで設定 → アカウント → ログインを開き、「新しいデバイスでスキャンする QR コードを表示」を選んで、ここでスキャンしてください。",
    "qrLogin.scanShowNumber":
        "この番号をサインイン済みのデバイスに入力し、そこでサインインを承認してください。",
    "qrLogin.showInstead": "代わりに自分のコードを表示",
    "qrLogin.chooseIntro":
        "同時に複数の新しいセッションがサインインしました。設定中のセッションを選んでください。",
    "qrLogin.linkClose": "閉じる",
    "qrLogin.tokenNoRoom":
        "まずルームに1つ以上参加してください。サインインの中継にはルームが必要です。",
    "qrLogin.tokenNoRelay":
        "サインインを中継するための通話サーバーがサーバーにありません。",
    "qrLogin.tokenNotOffered":
        "このアカウントのサインインコードは、サーバーから発行されません。",
    "qrLogin.tokenPasswordWrong":
        "パスワードが正しくありません。もう一度お試しください。",
    "qrLogin.tokenScanShowNumber":
        "この番号をサインイン済みのデバイスに入力してください。その後、パスワードを求められます。",
    "qrLogin.tokenSectionIntro":
        "新しいデバイスにスキャンしてもらうコードをここに表示します。そのデバイスに表示された番号を入力し、パスワードを入力してください。",
    "qrLogin.copyCode": "コードをコピー",
    "qrLogin.copied": "コピーしました",
    "qrLogin.passwordIntro":
        "新しいデバイスがサインインできるよう、パスワードを入力してください。",
    "qrLogin.passwordLabel": "パスワード",
    "qrLogin.pasteToggle": "スキャンできませんか? コードを貼り付け",
    "qrLogin.pasteLabel": "もう一方のデバイスのコード",
    "qrLogin.showTextHint":
        "または、このコードをコピーして新しいデバイスに貼り付けてください。",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "削除されたメッセージ",
    "messageEmbed.inRoom": "{room} 内",
    "messageEmbed.jumpToMessage": "リンク先のメッセージへ移動:",

    // Rich presence: Discord restart and stand-in process
    "richPresence.hostNeedsPermission":
        "Flatpak のサンドボックスは他のプログラムを操作できません。Zam にこれを許可するには、次のコマンドを実行してから Zam を再起動してください:",
    "richPresence.viaScan": "プロセススキャン",
    "richPresence.viaRpc": "Discord リッチプレゼンス",
    "richPresence.viaMedia": "メディアプレーヤー",
    "richPresence.viaPlugin": "プラグイン",
    "richPresence.viaWidget": "Matrixウィジェット",
    "richPresence.widgetsTitle": "Matrixウィジェット",
    "richPresence.widgetsToggle": "開いているウィジェットを共有",
    "richPresence.widgetsHint": "ウィジェット名を表示。ルームは表示しません",
    "richPresence.widget.details": "ウィジェットを使用中",
    "richPresence.media": "メディア再生を共有",
    "richPresence.mediaHint":
        "曲と動画。プレーヤーは下で個別にオフにできます。",
    "richPresence.mediaFailed": "メディア再生を読み取れませんでした: {error}",
    "richPresence.fake": "Discord が起動しているように見せる",
    "richPresence.fakeHint": "Discord の起動中だけ共有するアプリに対応",
    "richPresence.fakeFailed": "起動できませんでした: {error}",
    "richPresence.discordFirst":
        "Discord が Zam より先に起動したため、アプリは Discord に報告し、Zam には届きません。",
    "richPresence.restartDiscord": "Discord を再起動",
    "richPresence.restartDiscordTitle": "Discord を再起動しますか?",
    "richPresence.restartDiscordBody":
        "Discord が閉じてからもう一度開くため、通話や配信の最中だった場合は終了します。Zam が先頭の枠を取ってアプリの報告を受け取り、その内容を Discord に転送します。",
    "richPresence.restartDiscordFailed":
        "Discord を再起動できませんでした: {error}",
    "richPresence.autoRestart": "Discord を自動で再起動",
    "richPresence.autoRestartHint":
        "Zam の起動ごとに 1 回。Discord の通話や配信は終了します。",
    "gpuDebug.memoryReport": "メモリレポート",
    "gpuDebug.memoryReportHint":
        "Zam のプロセスが使っているメモリ (GPU プロセスのビデオメモリを含む) を、何が保持しているかごとに内訳表示します。問題が表示されている状態で測定し、レポートをバグ報告にコピーしてください。",
    "gpuDebug.repaint": "再描画",
    "gpuDebug.repaintHint":
        "表示が崩れたときにウィンドウを再描画。通話は続きます。",
    "gpuDebug.memoryMeasure": "測定",
    "gpuDebug.memoryMeasuring": "測定中…",
    "gpuDebug.memoryRecord": "メモリを継続的に記録",
    "gpuDebug.memoryRecordHint": "設定を閉じても記録を続け、CSV で保存します。",
    "gpuDebug.memoryRecordInterval": "間隔",
    "gpuDebug.memoryRecordEvery": "{seconds} 秒ごと",
    "gpuDebug.memoryRecordStart": "記録",
    "gpuDebug.memoryRecordStop": "停止",
    "gpuDebug.memoryRecordStatus": "{elapsed} で {count} サンプル",
    "gpuDebug.memoryRecordCsv": "CSV を保存",
    "richPresence.heading": "リッチプレゼンス",
    "richPresence.share": "今していることを共有",
    "richPresence.shareHint":
        "このコンピューターのアプリから。下で個別にオフにできます。",
    "richPresence.arrpc": "Discord リッチプレゼンスを使うアプリ",
    "richPresence.arrpcHint": "Discord を閉じているときに最適です",
    "richPresence.scan": "ゲームを検出",
    "richPresence.scanHint": "数秒ごとに実行中のプログラムを確認",
    "richPresence.scanNeedsPermission":
        "Flatpak のサンドボックスからは他のプログラムが見えません。Zam がゲームを探せるようにするには、次のコマンドを実行してから Zam を再起動してください:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "ゲームを探せませんでした: {error}",
    "richPresence.socket": "{path} でも待ち受けています。",
    "richPresence.arrpcNeedsShare": "先に共有をオンにしてください。",
    "richPresence.listening": "ポート {port} でアプリを待ち受けています。",
    "richPresence.listenFailed": "待ち受けを開始できませんでした: {error}",
    "richPresence.arrpcFailed": "arRPC を開始できませんでした: {error}",
    "richPresence.publishFailed": "プロフィールを更新できませんでした。",
    "richPresence.gameList": "ゲーム一覧: {count} 件 (更新: {when})",
    "richPresence.gameListDownloading":
        "Discord からゲーム一覧をダウンロード中…",
    "richPresence.gameListFailed":
        "ゲーム一覧をダウンロードできませんでした: {error}",
    "richPresence.addedGames": "登録済みのゲーム",
    "richPresence.addedGamesHint":
        "実行中に見つかったゲーム、アプリ、メディアプレーヤーと、自分で追加したプログラムです。それぞれ既定でプロフィールへの表示が許可されます。不要なものはオフにしてください。ゲームは「ゲームを検出」がオンのときだけ、メディアプレーヤーは「メディア再生を共有」がオンのときだけ見つかります。",
    "richPresence.addGame": "ゲームを追加",
    "richPresence.pickProgram": "実行中のプログラムを選択",
    "richPresence.searchPrograms": "実行中のプログラムを検索",
    "richPresence.noPrograms": "実行中のプログラムが見つかりません。",
    "richPresence.gameName": "プロフィールに表示する名前",
    "richPresence.refreshPrograms": "更新",
    "richPresence.lastPlayed": "最終プレイ: {when}",
    "richPresence.neverPlayed": "まだプレイしていません",
    "richPresence.apps": "アプリ",
    "richPresence.noApps":
        "まだ何も報告したアプリはありません。報告したアプリはここに表示され、オフにしない限り許可されます。",
    "richPresence.allowApp": "{name} を許可",
    "richPresence.forgetApp": "{name} を削除",
    "richPresence.forget": "削除",
    "richPresence.viaDiscord": "ゲームまたは Discord リッチプレゼンス",
    "richPresence.viaMatrix": "Matrix アプリ",
    "richPresence.blocked": "ブロック中",
    "richPresence.allowed": "許可済み",
    "richPresenceCard.playing": "{name} をプレイ中",
    "richPresence.sharingTitle": "プロフィールに表示中",
    "richPresenceCard.listening": "{name} を再生中",
    "richPresenceCard.elapsed": "{time} 経過",
    "richPresenceCard.remaining": "残り {time}",
    "richPresenceCard.openLinkTitle": "このリンクを開きますか?",
    "richPresenceCard.openLinkBody":
        "{name} がこのアドレスをブラウザーで開こうとしています:",
    "richPresenceCard.openidWarning":
        "このリンクには Matrix アカウントの OpenID トークンも含まれています。サイトはこれを使ってあなたの Matrix ID とホームサーバーを知ることができ、IP アドレスも見えます。",
    "richPresenceCard.open": "開く",
    "richPresenceCard.openFailed": "OpenID トークンを取得できませんでした。",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "ルームのポリシー",
    "roomInfo.policyServer": "ポリシーサーバー: {server}",
    "roomInfo.aclBlocked": "ブロックされたサーバー: {servers}",
    "roomInfo.aclOnly": "これらのサーバーのみ: {servers}",
    "roomInfo.aclNoneAllowed": "許可されているサーバーはありません",
    "roomInfo.aclIpBlocked": "IPアドレスのサーバーはブロックされています",
    "roomList.clickAgainToLeaveLastMember":
        "メンバーはあなただけなので、退出すると誰も参加できなくなります。もう一度クリックすると退出します",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "メンバーはあなただけなので、退出するとこのスペースには誰も参加できなくなります。もう一度クリックすると退出します",
    "userProfileCard.editProfile": "プロフィールを編集",
    "composerActionsMenu.camera": "カメラ",
    "composerActionsMenu.recordVideo": "動画を撮影",
    "composerActionsMenu.photosAndVideos": "写真と動画",
    "composerActionsMenu.files": "ファイル",
    "composerActionsMenu.more": "その他の操作",
    "gallery.allowTitle": "ここに写真を表示",
    "gallery.allowBody":
        "写真と動画へのアクセスを許可すると、チャットを離れずに添付できます。",
    "gallery.allow": "アクセスを許可",
    "gallery.openSettings": "設定を開く",
    "gallery.limited": "選択した写真のみ表示しています。",
    "gallery.change": "変更",
    "gallery.empty": "写真や動画はありません",
    "gallery.loadFailed": "写真を読み込めませんでした",
    "gallery.readFailed": "{name} を添付できませんでした",
    "settingsSearch.richPresence": "リッチプレゼンス",
    "messageActionsMenu.copyText": "メッセージのテキストをコピー",
    "messageActionsMenu.textCopied": "メッセージのテキストをコピーしました",
    "messageActionsMenu.couldnTCopyText":
        "メッセージのテキストをコピーできませんでした",
    "roomSettings.readReceipts": "既読情報",
    "roomSettings.readReceiptsRoomHelp":
        "このルームで既読にしたメッセージを他のメンバーが見られるかどうかを選択します。",
    "roomSettings.readReceiptsSpaceHelp":
        "このスペースとそのルームで既読にしたメッセージを他のメンバーが見られるかどうかを選択します。ルーム自身の設定が優先されます。",
    "roomSettings.readReceiptsDefaultShare":
        "プライバシー設定に従い、現在は他の人に共有されています",
    "roomSettings.readReceiptsDefaultHide":
        "プライバシー設定に従い、現在は他の人から非表示になっています",
    "roomSettings.readReceiptsShare": "自分の既読情報を共有する",
    "roomSettings.readReceiptsShareDesc":
        "他の人があなたが既読にしたメッセージを確認できます。",
    "roomSettings.readReceiptsHide": "自分の既読情報を非表示にする",
    "roomSettings.readReceiptsHideDesc":
        "未読の状態は引き続き同期されますが、他の人があなたの既読状況を見ることはできません。",
    "richPresence.steam": "Steam リッチプレゼンス",
    "richPresence.steamHint":
        "プレイ中の Steam ゲームを、マップやモードなどのリッチプレゼンス状態とともに表示します。これにより Steam のローカルデバッグポートが有効になり、このコンピューターからのみ接続を受け付けます。反映させるには Steam を一度再起動する必要があります。",
    "richPresence.steamConnected": "Steam に接続しました。",
    "richPresence.steamNeedsRestart":
        "Steam のデバッグポートはまだ開いていません。Steam を再起動して開いてください。",
    "richPresence.steamNotRunning":
        "Steam が起動していません。起動すると Zam が自動的に接続します。",
    "richPresence.restartSteam": "Steam を再起動",
    "richPresence.restartSteamTitle": "Steam を再起動しますか?",
    "richPresence.restartSteamBody":
        "Steam が閉じてから再び起動します。Steam から起動したゲームも一緒に終了する場合があります。",
    "richPresence.restartSteamFailed":
        "Steam を再起動できませんでした: {error}",
    "richPresence.steamEnableFailed":
        "Steam のデバッグポートを有効にできませんでした: {error}",
    "richPresence.steamDisableFailed":
        "Steam のデバッグポートを無効にできませんでした: {error}",
    "richPresence.steamUacCancelled":
        "Windows が管理者権限を求めましたが許可されなかったため、何も変更されませんでした。",
    "richPresence.steamFailed": "Steam リッチプレゼンスに失敗しました: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining": "この通話は他の参加者と直接接続されます",
    "meshConsent.titleNewcomer":
        "この通話の参加者の一人は、直接接続でしか到達できません",
    "meshConsent.noCallServer":
        "お使いのホームサーバーには通話サーバーがないため、音声・ビデオ・画面共有は、お使いの端末から通話内の各参加者へ直接送られます。",
    "meshConsent.someoneWithoutCallServer":
        "この通話の参加者の一人は、通話サーバーのないホームサーバーを使用しています。その人の音声と映像を受信するため、お使いの端末はその人の端末に直接接続します。",
    "meshConsent.ipVisible":
        "ホームサーバーに中継（TURN）サーバーがないため、直接接続する相手全員にあなたのIPアドレスが見え、おおよその所在地が分かる場合があります。",
    "meshConsent.relayed":
        "この接続はホームサーバーの中継サーバーを経由します。相手にはあなたのIPアドレスではなく、中継サーバーのアドレスが見えます。中継で相手に届かない場合は直接接続するため、その相手にはIPアドレスが見えます。これを防ぐには、音声とビデオの設定で「ピアツーピア通話に中継サーバーを必須にする」をオンにしてください。",
    "meshConsent.relayRequired":
        "「ピアツーピア通話に中継サーバーを必須にする」がオンですが、ホームサーバーに中継（TURN）サーバーがないため接続できません。直接接続するには、音声とビデオの設定でオフにしてください。",
    "meshConsent.titleFileTransfer": "このファイル転送は相手と直接接続します",
    "meshConsent.fileTransferDirect":
        "あなたまたは相手のホームサーバーに通話サーバーがないため、ファイルは端末から端末へ直接送られます。",
    "meshConsent.join": "参加",
    "meshConsent.connectDirectly": "直接接続",
    "meshConsent.joinWithoutThem": "その人を除いて参加",
    "meshConsent.notNow": "今はしない",
    "meshConsent.titlePluginPublish": "{label} 経由でこの通話に参加しますか？",
    "meshConsent.titlePluginReceive": "この通話の誰かが {label} を使っています",
    "meshConsent.pluginPublish":
        "あなたの音声、映像、画面共有は、プラグインが追加する通話の伝送方式 {label} を通ります。同じプラグインを入れた Zam の人だけがあなたの声や映像を受け取れます。",
    "meshConsent.pluginReceive":
        "この通話の誰かがプラグインの追加した {label} で音声と映像を送っています。その人の声や映像を受け取るため、Zam も {label} を使います。",
    "meshConsent.pluginIpVisible":
        "{label} でつながる相手にはあなたの IP アドレスが見え、おおよその居場所がわかる場合があります。",
    "meshConsent.pluginIpHidden":
        "{label} は相手にあなたの IP アドレスを見せません。",
    "meshConsent.pluginThirdParty":
        "通話のメディアは {thirdParty} も経由します。",
    "meshConsent.pluginJoinWithout": "使わずに参加",
    "meshConsent.usePlugin": "{label} を使う",
    "voiceCall.pluginTransportGone":
        "{label} が停止したため、再参加するまで通話の誰にもあなたの声や映像は届きません。",
    "voiceCall.pluginTransportFailed":
        "この通話で {label} を開始できませんでした。",
    "voiceCall.meshNeedsTurn":
        "「ピアツーピア通話に中継サーバーを必須にする」がオンですが、ホームサーバーに中継（TURN）サーバーがありません。参加するには、音声とビデオの設定でオフにしてください。",
    "voiceAudioSettings.meshRelayOnly":
        "ピアツーピア通話に中継サーバーを必須にする",
    "voiceAudioSettings.meshRelayOnlyHint":
        "相手に IP を見せません。リレーがないと接続できません。",
    "voiceCall.meshPeerUnreachable":
        "この通話には直接しか接続できない人がいますが、中継サーバーが必須で、ホームサーバーに中継（TURN）サーバーがないため、その人の声は聞こえません。",
    "meshConsent.usePublicStun": "公開STUNサーバーを使用する。",
    "meshConsent.usePublicStunHint":
        "ホームサーバーには家庭用ルーターを越えて接続するのを助けるサーバーがないため、それがないと直接接続のほとんどは失敗します。CloudflareのSTUNサーバーはあなたのIPアドレスを知ることになりますが、通話の内容は知りません。",
    "voiceAudioSettings.meshPublicStun": "公開STUNサーバーを使用する",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare に IP は伝わりますが通話は伝わりません。サーバーにない場合のみ使用。",
    "settingsSearch.meshPublicStun": "公開STUNサーバーを使用する",
    "voiceCall.meshFailed":
        "{name}への直接接続に失敗しました。相手のネットワークが接続をブロックしているか、相手のホームサーバーに家庭用ルーターを越える方法がない可能性があります。",
    "voiceCall.meshFailedNoServers":
        "{name}への直接接続に失敗しました。ホームサーバーには中継サーバーもSTUNサーバーもないため、家庭用ルーターを経由する接続は通常失敗します。「音声と映像」設定で「公開STUNサーバーを使用する」をオンにすると改善する場合があります。",
    "settingsSearch.meshRelayOnly":
        "ピアツーピア通話に中継サーバーを必須にする",
    "messageActionsMenu.viewEditHistory": "編集履歴を表示",
    "roomSettingsNav.audit": "監査ログ",
    "editHistory.title": "編集履歴",
    "editHistory.open": "編集履歴を表示",
    "editHistory.current": "現在",
    "editHistory.original": "元のメッセージ",
    "editHistory.loading": "編集履歴を読み込み中...",
    "editHistory.loadFailed": "編集履歴を読み込めませんでした",
    "editHistory.empty": "このメッセージの編集履歴はありません。",
    "editHistory.undecryptable": "このバージョンを復号できませんでした。",
    "editHistory.noText": "このバージョンにはテキストがありません。",
    "editHistory.originalNotLoaded": "元のメッセージが読み込まれていません。",
    "nicknameSection.title": "ニックネーム",
    "nicknameSection.label": "あなたのニックネーム",
    "nicknameSection.hint":
        "このルームでのみ表示名の代わりに表示されます。空欄にすると全体の名前を使用します。",
    "nicknameSection.spaceHint":
        "このスペースと、その中で参加しているすべてのルームおよびサブスペースに適用されます。空欄にすると全体の名前を使用します。",
    "nicknameSection.save": "保存",
    "nicknameSection.reset": "リセット",
    "nicknameSection.saving": "保存中…",
    "nicknameSection.saved": "保存しました",
    "nicknameSection.saveFailed": "ニックネームを保存できませんでした。",
    "nicknameSection.notJoined": "このルームに参加していません。",
    "nicknameSection.partialFailure":
        "{total} 件中 {failed} 件のルームを更新できませんでした。",
    "auditLog.intro":
        "このルームのメンバー、モデレーション、設定の変更を新しい順に表示します。",
    "auditLog.introSpace":
        "このスペースのメンバー、モデレーション、設定の変更を新しい順に表示します。",
    "auditLog.filtersLabel": "監査ログを絞り込む",
    "auditLog.filter.all": "すべて",
    "auditLog.filter.moderation": "モデレーション",
    "auditLog.filter.members": "メンバー",
    "auditLog.filter.settings": "設定",
    "auditLog.loading": "履歴を読み込み中...",
    "auditLog.loadingMore": "読み込み中...",
    "auditLog.loadMore": "さらに読み込む",
    "auditLog.loadFailed": "監査ログを読み込めませんでした。",
    "auditLog.retry": "再試行",
    "auditLog.empty": "この条件に一致する項目はありません。",
    "auditLog.reason": "理由: {reason}",
    "auditLog.member.join": "{actor} がルームに参加しました",
    "auditLog.member.leave": "{actor} がルームを退出しました",
    "auditLog.member.kick": "{actor} が {target} をキックしました",
    "auditLog.member.ban": "{actor} が {target} をBANしました",
    "auditLog.member.unban": "{actor} が {target} のBANを解除しました",
    "auditLog.member.invite": "{actor} が {target} を招待しました",
    "auditLog.member.inviteRejected": "{actor} が招待を辞退しました",
    "auditLog.member.inviteRetracted":
        "{actor} が {target} への招待を取り消しました",
    "auditLog.member.knock": "{actor} が参加を希望しました",
    "auditLog.member.displayname": "{actor} が表示名を {value} に変更しました",
    "auditLog.member.displaynameChanged":
        "{actor} が表示名を {detail} から {value} に変更しました",
    "auditLog.member.displaynameRemoved": "{actor} が表示名を削除しました",
    "auditLog.member.avatar": "{actor} がアバターを変更しました",
    "auditLog.power.user":
        "{actor} が {target} の権限レベルを {detail} から {value} に変更しました",
    "auditLog.power.defaults":
        "{actor} がデフォルトまたは操作ごとの権限レベルを変更しました",
    "auditLog.acl": "{actor} がサーバーのアクセスリストを変更しました",
    "auditLog.redaction": "{actor} がメッセージを削除しました",
    "auditLog.settings.name": "{actor} がルーム名を {value} に変更しました",
    "auditLog.settings.nameChanged":
        "{actor} がルーム名を {detail} から {value} に変更しました",
    "auditLog.settings.nameRemoved": "{actor} がルーム名を削除しました",
    "auditLog.settings.topic": "{actor} がトピックを変更しました",
    "auditLog.settings.avatar": "{actor} がルームのアバターを変更しました",
    "auditLog.settings.avatarRemoved":
        "{actor} がルームのアバターを削除しました",
    "auditLog.settings.joinRules":
        "{actor} が参加ルールを {value} に変更しました",
    "auditLog.settings.historyVisibility":
        "{actor} が履歴の公開範囲を {value} に変更しました",
    "auditLog.settings.guestAccess":
        "{actor} がゲストアクセスを {value} に変更しました",
    "auditLog.settings.encryption":
        "{actor} がエンドツーエンド暗号化を有効にしました",
    "auditLog.settings.pinned": "{actor} がピン留めメッセージを変更しました",
    "auditLog.settings.canonicalAlias":
        "{actor} がメインアドレスを {value} に変更しました",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} がメインアドレスを削除しました",
    "auditLog.settings.tombstone":
        "{actor} がルームを {value} にアップグレードしました",
    "auditLog.settings.spaceChildAdded":
        "{actor} が {target} をこのスペースに追加しました",
    "auditLog.settings.spaceChildRemoved":
        "{actor} が {target} をこのスペースから削除しました",
    "auditLog.settings.spaceParentAdded":
        "{actor} がこのスペースを {target} に追加しました",
    "auditLog.settings.spaceParentRemoved":
        "{actor} がこのスペースを {target} から削除しました",
    "inviteBlocking.blockAllInvites": "すべての招待をブロック",
    "inviteBlocking.blockAllInvitesHintServer": "ホームサーバーが拒否します",
    "inviteBlocking.blockAllInvitesHintClient":
        "このアプリで非表示にします。サーバーには届きます。",
    "inviteBlocking.hiddenNote":
        "招待はブロックされています。{count} 件を非表示にしました。",
    "inviteBlocking.showingAnyway":
        "招待はブロックされていますが、表示しています。",
    "inviteBlocking.showAnyway": "表示する",
    "inviteBlocking.hide": "非表示",
    "inviteBlocking.couldNotSave":
        "招待の設定を変更できませんでした。もう一度お試しください。",
    "inviteBlocking.userNotAccepting": "{user} は招待を受け付けていません",
    // Room widgets (WidgetsPanel, WidgetFrame, consent and capability dialogs)
    "messageArea.widgets": "ウィジェット",
    "roomHeaderMenu.widgets": "ウィジェット",
    "slashCommands.addAWidgetToThisRoom": "このルームにウィジェットを追加",
    "widgets.panelTitle": "ウィジェット",
    "widgets.add": "ウィジェットを追加",
    "widgets.empty": "このルームにウィジェットはありません。",
    "widgets.liveGames": "進行中のゲーム",
    "widgets.liveGamesCount": "{count, plural, other {# 件の進行中のゲーム}}",
    "widgets.watchGame": "観戦",
    "widgets.openGame": "開く",
    "widgets.gameActive": "{time}に活動中",
    "widgets.gameStarted": "{time}に開始",
    "widgets.back": "ウィジェット一覧に戻る",
    "widgets.resizePanel": "ウィジェットパネルのサイズを変更",
    "widgets.close": "ウィジェットを閉じる",
    "widgets.openInBrowser": "ブラウザで開く",
    "widgets.remove": "削除",
    "widgets.confirmRemove": "このルームから {name} を削除しますか？",
    "widgets.confirmRemoveButton": "はい、削除します",
    "widgets.removeFailed": "ウィジェットを削除できませんでした",
    "widgets.fullscreen": "全画面表示",
    "widgets.exitFullscreen": "全画面表示を終了",
    "widgets.popOut": "別のウィンドウで開く",
    "widgets.pictureInPicture": "ピクチャーインピクチャー",
    "widgets.inOtherWindow": "このウィジェットは別のウィンドウで開いています。",
    "widgets.bringBack": "戻す",
    "widgets.focusWindow": "ウィンドウを前面に表示",
    "widgets.returnToPanel": "パネルに戻る",
    "widgets.windowBlocked":
        "このウィジェットのウィンドウを開けませんでした。ポップアップを許可してもう一度お試しください。",
    "widgets.unsafeUrl":
        "このウィジェットのアドレスは許可されていないため、読み込まれませんでした。",
    "widgets.unavailable":
        "このウィジェットを開くには、再度サインインしてください。",
    "widgets.modal.fallbackTitle": "ウィジェット",
    "widgets.capabilities.title": "{widget} が権限を求めています",
    "widgets.capabilities.remember": "選択を記憶する",
    "widgets.capabilities.approve": "許可",
    "widgets.capabilities.deny": "拒否",
    "widgets.perm.sendMessages.title": "あなたの名前でメッセージを送信",
    "widgets.perm.sendMessages.description":
        "このルームにあなたの名前で投稿します。",
    "widgets.perm.changeRoom.title": "ルームのデータを変更",
    "widgets.perm.changeRoom.description":
        "設定やウィジェットの保存データなど、ルームの状態を書き込みます。ルーム内の全員が閲覧できます。",
    "widgets.perm.otherRooms.title": "他のルームを閲覧",
    "widgets.perm.otherRooms.description":
        "このルーム以外のルームのメッセージを読み取ります。",
    "widgets.perm.deviceMessages.title":
        "プライベートなデバイスメッセージを送信",
    "widgets.perm.deviceMessages.description":
        "ルーム外で、相手のデバイスと直接メッセージをやり取りします。",
    "widgets.perm.readRoom.title": "このルームを閲覧",
    "widgets.perm.readRoom.description":
        "このルームのメッセージ、ルームの詳細、ライブ更新を読み取ります。",
    "widgets.perm.liveSessions.title": "ライブセッションを実行",
    "widgets.perm.liveSessions.description":
        "通話や共有ボードのように、他の人とライブセッションを続けます。",
    "widgets.perm.liveConnection.title": "通話とライブセッションへの参加",
    "widgets.perm.liveConnection.description":
        "あなたとして、ホームサーバーの通話サーバーへのアクセスを取得し、参加中のルームで通話に参加したりライブデータを交換したりします。",
    "widgets.perm.stayOpen.title": "画面に残る",
    "widgets.perm.stayOpen.description":
        "他のルームを使用中も動作し続けます。または別のルームへ移動させます。",
    "widgets.perm.files.title": "ファイルのアップロードとダウンロード",
    "widgets.perm.files.description":
        "ホームサーバーのファイルストレージを使用します。",
    "widgets.perm.people.title": "ユーザーを検索",
    "widgets.perm.people.description":
        "ホームサーバーのディレクトリでユーザーを検索します。",
    "widgets.perm.other.title": "その他の権限",
    "widgets.perm.other.description":
        "他のどのカテゴリにも当てはまらない権限です。",
    "widgets.perm.details": "詳細",
    "widgets.perm.sensitive": "機密",
    "widgets.capabilities.wantsTo": "{host} が次を求めています:",
    "widgets.capabilities.approveSelected": "選択したものを許可",
    "widgets.consent.title": "{widget} を開きますか？",
    "widgets.consent.addedBy": "追加者: {user}",
    "widgets.consent.shares":
        "開くと、あなたのユーザーID、表示名、アバター、このルームのIDが {host} に共有されます。許可するまで、それ以外の情報を読み取ったり変更したりすることはできません。",
    "widgets.consent.open": "ウィジェットを開く",
    "widgets.consent.once": "今回のみ",
    "widgets.consent.media": "カメラ、マイク、画面共有を許可",
    "widgets.origin.title": "{widget} を読み込みますか？",
    "widgets.origin.from": "このウィジェットの読み込み元:",
    "widgets.origin.warning":
        "読み込むと、ブラウザが{host}へ直接接続します。そのサイトはあなたのIPアドレスとブラウザを確認でき、任意の内容を表示することもできます。Zamは内容を検証しません。",
    "widgets.origin.warning.app":
        "読み込むと、デバイスが{host}へ直接接続します。そのサイトはあなたのIPアドレスとデバイスの種類を確認でき、任意の内容を表示することもできます。Zamは内容を検証しません。",
    "widgets.origin.sendsUserId":
        "このアドレスにはあなたのMatrix IDも含まれており、{host}に送信されます。",
    "widgets.origin.load": "ウィジェットを読み込む",
    "widgets.origin.cancel": "キャンセル",
    "widgets.origin.declined": "このウィジェットは読み込まれていません。",
    "widgets.origin.review": "もう一度確認",
    "widgets.permissions.button": "権限",
    "widgets.permissions.title": "{widget} の権限",
    "widgets.permissions.allowed": "許可済み",
    "widgets.permissions.denied": "拒否済み",
    "widgets.permissions.none": "まだ何も確認されていません。",
    "widgets.permissions.identity": "Matrix IDを確認",
    "widgets.permissions.reset": "権限をリセット",
    "widgets.permissions.resetDone":
        "権限をリセットしました。ウィジェットは次回あらためて確認します。",
    "widgets.permissions.resetHint":
        "ウィジェットを再読み込みし、次に必要になったときに再度確認します。",
    "widgets.permissions.media": "カメラ、マイク、画面共有",
    "widgets.permissions.mediaHint":
        "この設定を変更すると、ウィジェットが再読み込みされます。",
    "widgets.openId.title": "{widget} があなたを確認しようとしています",
    "widgets.openId.description":
        "{host} は Matrix ユーザーIDの確認を求めています。ホームサーバーで確認できる短期間有効なトークンが渡されます。",
    "widgets.addDialog.title": "ウィジェットを追加",
    "widgets.addDialog.name": "名前",
    "widgets.addDialog.url": "ウィジェットのURL",
    "widgets.addDialog.urlInvalid":
        "http:// または https:// で始まるアドレスを入力してください。",
    "widgets.addDialog.add": "追加",
    "widgets.addDialog.added": "ウィジェットを追加しました",
    "widgets.addDialog.failed": "ウィジェットを追加できませんでした",
    "widgets.bundle.loadFailed": "このウィジェットを読み込めませんでした。",
    "widgets.jitsi.loginFailed":
        "Jitsiサーバーにサインインできませんでした。参加するにはMatrixのIDが必要です。",
    "widgets.bundle.storedInRoom":
        "このルームに保存されたウィジェットファイルです。",
    "widgets.bundle.added": "ウィジェットをこのルームに追加しました",
    "widgets.bundle.addFailed":
        "このファイルをウィジェットとして追加できませんでした。",
    "widgets.bundle.addAsWidget": "ウィジェットとして追加",
    "widgets.bundle.upload": "HTMLファイルをアップロード",
    "widgets.bundle.helper":
        "1つのHTMLファイルを、このルームに暗号化して保存し、Zamから分離して実行します。",
    "widgets.bundle.updateTo": "{version} に更新",
    "widgets.bundle.updating": "更新中…",
    "widgets.bundle.updated": "ウィジェットを更新しました",
    "widgets.bundle.updateFailed": "このウィジェットを更新できませんでした。",
    "widgets.bundle.upToDate": "このウィジェットは最新です。",
    "widgets.bundle.notHtml":
        "HTMLファイル（.html または .htm）を選択してください。",
    "widgets.slash.noPermission":
        "このルームにウィジェットを追加する権限がありません。",
    "widgets.slash.invalidUrl":
        "http:// または https:// のウィジェットアドレスを入力してください。",
    "widgets.cap.alwaysOnScreen": "他のルームを使用中も開いたままにする",
    "widgets.cap.screenshot": "ウィジェットのスクリーンショットを撮る",
    "widgets.cap.navigate": "Zam を他のルームへ移動する",
    "widgets.cap.requiresClient": "Matrix クライアントを必須とする",
    "widgets.cap.userDirectory": "ユーザーディレクトリを検索する",
    "widgets.cap.uploadFile": "ファイルをアップロードする",
    "widgets.cap.downloadFile": "ファイルをダウンロードする",
    "widgets.cap.timelineAll": "すべてのルームのメッセージを読む",
    "widgets.cap.timelineRoom": "ルーム {roomName} のメッセージを読む",
    "widgets.cap.sendState":
        "キー {stateKey} で {eventType} のルーム状態を送信する",
    "widgets.cap.sendStateAny": "任意の {eventType} のルーム状態を送信する",
    "widgets.cap.receiveState":
        "キー {stateKey} で {eventType} のルーム状態を受信する",
    "widgets.cap.receiveStateAny": "任意の {eventType} のルーム状態を受信する",
    "widgets.cap.sendStateEmpty":
        "state key が空のルーム状態 {eventType} を送信",
    "widgets.cap.receiveStateEmpty":
        "state key が空のルーム状態 {eventType} を受信",
    "widgets.cap.sendEvent": "{eventType} イベントを送信する",
    "widgets.cap.sendMessage": "{msgtype} メッセージを送信する",
    "widgets.cap.receiveEvent": "{eventType} イベントを受信する",
    "widgets.cap.receiveMessage": "{msgtype} メッセージを受信する",
    "widgets.cap.sendEmptyMessage": "空の msgtype のメッセージを送信",
    "widgets.cap.receiveEmptyMessage": "空の msgtype のメッセージを受信",
    "widgets.cap.sendToDevice": "{eventType} のデバイスメッセージを送信する",
    "widgets.cap.receiveToDevice": "{eventType} のデバイスメッセージを受信する",
    "widgets.cap.unknown": "不明な権限: {capability}",
    "widgets.cap.sendDelayed":
        "後で、または退出時に配信されるイベントを送信する",
    "widgets.cap.updateDelayed":
        "予約したイベントをキャンセル、延期、または送信する",
    "widgets.cap.sendSticky": "しばらく有効なイベントを送信する",
    "widgets.cap.receiveSticky": "しばらく有効なイベントを受信する",
    "widgets.cap.rtcTransports": "ホームサーバーの通話サーバーを調べる",
    "widgets.cap.rtcLivekitGetToken":
        "あなたとして通話サーバーのアクセストークンを取得する",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "切断時にホームサーバーが通話からの退出を処理できるようにする",
    "widgets.cap.sticker": "このルームにステッカーを送信する",
    "widgets.cap.receiveAccountData":
        "ルームのアカウントデータ（{eventType}）を読む",
    "widgets.unsupportedCapabilities":
        "{widget} には Zam がまだ対応していない機能が必要なため、動作しない可能性があります: {features}",
    "scheduledMessages.cannotEncrypt":
        "このメッセージを予約用に暗号化できませんでした。",
    "scheduledMessages.tooFarAheadDays":
        "このサーバーの上限より先の日時です。上限は {days} 日です。",
    "scheduledMessages.tooFarAhead": "このサーバーの上限より先の日時です。",
    "composerActionsMenu.scheduleMessage": "メッセージを予約",
    "schedulePicker.title": "メッセージを予約",
    "schedulePicker.inOneHour": "1時間後",
    "schedulePicker.thisEvening": "今晩",
    "schedulePicker.tomorrowMorning": "明日の朝",
    "schedulePicker.mondayMorning": "月曜日の朝",
    "schedulePicker.customTime": "日時を選択",
    "schedulePicker.setTime": "時刻を設定",
    "messageInput.scheduledFor": "{when} に予約済み",
    "messageInput.cancelSchedule": "予約をキャンセル",
    "messageInput.scheduleSend": "メッセージを予約",
    "messageInput.cannotScheduleAttachments":
        "予約メッセージには添付ファイルを含められません。今すぐ送信するか、添付を外してテキストだけ予約してください。",
    "messageInput.roomNotLoadedYet":
        "このルームはまだ読み込み中です。読み込みが終わるまでは通常のテキストしか送信できません。",
    "messageInput.messageScheduled": "{when} に送信するよう予約しました",
    "messageInput.failedToSchedule": "メッセージを予約できませんでした",
    "scheduledMessages.count":
        "{count, plural, other {予約済みのメッセージ #件}}",
    "scheduledMessages.encryptedPreview": "暗号化されたメッセージ",
    "scheduledMessages.sendNow": "今すぐ送信",
    "scheduledMessages.cancel": "キャンセル",
    "scheduledMessages.confirmCancel": "キャンセルを確定",
    "scheduledMessages.actionFailed": "予約メッセージを更新できませんでした",
    // Repo widgets
    "pluginsSettings.tabPlugins": "プラグイン",
    "pluginsSettings.tabThemes": "テーマ",
    "pluginsSettings.tabWidgets": "ウィジェット",
    "pluginsSettings.noThemesInThisRepoYet":
        "このリポジトリにはまだテーマがありません。",
    "pluginsSettings.noWidgetsInThisRepoYet":
        "このリポジトリにはまだウィジェットがありません。",
    "pluginsSettings.noRoomsToAddWidget":
        "参加しているルームにウィジェットを追加できません。",
    "pluginsSettings.addWidgetToRoom": "{name} のルーム",
    "pluginsSettings.chooseRoom": "ルームを選択",
    "pluginsSettings.addToRoom": "ルームに追加",
    "pluginsSettings.widgetAdded": "{name} をルームに追加しました。",
    "pluginsSettings.widgetAddFailed": "ウィジェットを追加できませんでした。",
    "widgets.repos.title": "リポジトリから",
    "widgets.repos.loading": "ウィジェットを読み込み中...",
    "widgets.repos.empty": "プラグインリポジトリにウィジェットはありません。",
    "widgets.repos.addFailed": "ウィジェットを追加できませんでした。",
    "widgetRepo.indexFetchFailed":
        "リポジトリのインデックスを読み込めませんでした (HTTP {status})。",
    "widgetRepo.notFound": "そのウィジェットはリポジトリにもうありません。",
    "widgetRepo.fetchFailed":
        "ウィジェットをダウンロードできませんでした (HTTP {status})。",
    "widgetRepo.sizeMismatch":
        "ダウンロードしたファイルがリポジトリのインデックスと一致しません。",
    "widgetRepo.checksumMismatch":
        "ダウンロードしたファイルが公開されたチェックサムと一致しません。",
    "widgetLaunch.open": "ウィジェットを開く",
    "widgetLaunch.notInRoom":
        "このルームには、このメッセージが開くウィジェットがありません。",
    "widgetLaunch.notInRepos":
        "このルームには、このメッセージが開くウィジェットがなく、プラグインリポジトリにもありません。",
    "widgetLaunch.addTitle": "{name} を追加しますか？",
    "widgetLaunch.addBody":
        "このメッセージは {name} ウィジェットを開きますが、このルームにはありません。{repo} から追加しますか？ルームの全員に表示されます。",
    "widgetLaunch.add": "追加して開く",
    "widgetLaunch.adding": "追加中...",
    "widgetLaunch.addFailed": "ウィジェットを追加できませんでした。",
    "stickerAttachment.dropHintDesktop":
        "メッセージにドロップして貼り付け · スクロールで回転 · Shift+スクロールでサイズ変更 · Escでキャンセル",
    "stickerAttachment.dropHintTouch": "メッセージにドロップして貼り付け",
    "stickerAttachment.pickerDragTip":
        "クリックで送信、またはメッセージにドラッグ",
    "stickerAttachment.pickerDragTipTouch":
        "タップで送信、または長押ししてメッセージにドラッグ",
    "stickerAttachment.stuckBy": "{name} が貼り付け",
    "stickerAttachment.remove": "スタンプを削除",
    "stickerAttachment.hideOnMessage": "スタンプを非表示",
    "stickerAttachment.hideSender": "{name} のスタンプをすべて非表示",
    "stickerAttachment.senderHidden": "{name} のスタンプを非表示にしました",
    "stickerAttachment.undo": "元に戻す",
    "stickerAttachment.showCount":
        "{count, plural, other {#件のスタンプを表示}}",
    "stickerAttachment.couldNotStick": "スタンプを貼り付けられませんでした",
    "stickerAttachment.couldNotRemove": "スタンプを削除できませんでした",
    "stickerAttachment.stickerAlt": "スタンプ: {name}",
    "stickerAttachment.attachedStickers": "貼り付けられたスタンプ",
    "stickerAttachment.move": "移動",
    "stickerAttachment.moveHintDesktop":
        "メッセージをクリックして配置 · スクロールで回転 · Shift+スクロールでサイズ変更 · Escでキャンセル",
    "stickerAttachment.moveHintTouch":
        "メッセージをタップまたはドラッグして配置",
    "stickerAttachment.couldNotMove": "スタンプを移動できませんでした",
    "common.sounds": "サウンド",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "サウンドはまだありません。設定で追加すると、ここから送信できます。",
    "soundPicker.preview": "{name}を試聴",
    "soundPicker.send": "{name}を送信",
    "soundPicker.sendFailed": "そのサウンドを送信できませんでした。",
    "soundMessage.label": "サウンド",
    "soundMessage.play": "{name}を再生",
    "soundMessage.stop": "{name}を停止",
    "soundMessage.addToMine": "{name}をマイサウンドに追加",
    "soundMessage.alreadyMine": "マイサウンドに追加済み",
    "soundMessage.added": "{name}をマイサウンドに追加しました。",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "バックグラウンドでルーム履歴をダウンロード",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "検索が早く終わります。Android では充電中のみ。",
    "messageSearchPanel.searchingOtherDevice": "他のデバイスを検索中...",
    "messageSearchPanel.searchedOtherDevice": "他のデバイスで検索しました",
    "messageSearchPanel.includesOtherDevice": "他のデバイスの結果を含みます",
    "messageSearchPanel.noOtherDevice":
        "ローカルインデックスがオフで、他の認証済みデバイスからも応答がなかったため、暗号化メッセージを検索できませんでした。",
    "quickActions.createSubspace": "サブスペースを作成",
    "quickActions.createSubspaceInNamedSpace": "{name}内にサブスペースを作成",
    "quickActions.createRoomInNamedSpace": "{name}内に部屋を作成",
    "quickActions.subspaceHint":
        "このスペース内で部屋を折りたたみ可能なカテゴリとしてグループ化します。",
    "quickActions.subspaceName": "サブスペース名",
    "quickActions.mySubspace": "マイサブスペース",
    "spaceSidebar.createSubspace": "サブスペースを作成",
    "roomList.createRoomInSubspace": "サブスペース内に部屋を作成",
    "notificationSettings.iosPushCustomHostWarning":
        "デフォルトの Zam リレーは bark.crafty.moe、api.day.app、ntfy.sh にのみ転送します。カスタムホストには allow_arbitrary_hosts を有効にしたセルフホストリレーが必要で、そうでない場合は通知がサイレントに失敗します。",
    "notificationSettings.iosPushPwaRefresh": "状態を更新",
    "notificationSettings.iosPushPwaChecking": "確認中...",
    "notificationSettings.iosPushPwaStep1":
        "Safari でセットアップリンクを開き、共有をタップして「ホーム画面に追加」を選択します。",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push が接続されました ({deviceId})。",
    "notificationSettings.iosPushPwaStep2Waiting":
        "ホーム画面の Zam Push にサインインするのを待っています。",
    "notificationSettings.iosPushPwaStep3Pending":
        "サインイン後、メッセージプレビューを復号できるよう Zam Push を検証してください。",
    "notificationSettings.iosPushPwaStep3Verified":
        "暗号化メッセージ用に Zam Push デバイスが検証されました。",
    "notificationSettings.iosPushPwaStep3Unverified":
        "メッセージプレビューを復号するには、この Zam Push デバイスを検証してください。",
    "notificationSettings.iosPushPwaVerifyButton": "デバイスを検証",
    // Image editor and pack image creator
    "imageEditor.title": "写真を編集",
    "imageEditor.cropArea": "切り抜き範囲",
    "imageEditor.rotateLeft": "左に回転",
    "imageEditor.rotateRight": "右に回転",
    "imageEditor.flip": "反転",
    "imageEditor.free": "自由",
    "imageEditor.original": "原寸",
    "imageEditor.square": "正方形",
    "imageEditor.reset": "リセット",
    "imageEditor.openFailed": "この画像を開けませんでした。",
    "imageEditor.saveFailed": "編集した画像を保存できませんでした。",
    "imageEditor.edit": "切り抜いて回転",
    "packImageCreator.createEmoji": "絵文字を作成",
    "packImageCreator.createSticker": "スタンプを作成",
    "packImageCreator.changeImage": "画像を変更",
    "packImageCreator.addTo": "追加先",
    "packImageCreator.myEmojis": "マイ絵文字",
    "packImageCreator.myStickers": "マイスタンプ",
    "packImageCreator.name": "名前",
    "packImageCreator.animatedHint":
        "アニメーション画像は切り抜かず、そのまま追加されます。",
    "packImageCreator.created": ":{name}: を追加しました。",
    "packImageCreator.create": "作成",
};

const catalogue: LocaleCatalogue = { messages, dateLocale: ja };

export default catalogue;
