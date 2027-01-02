// The UI string catalogue: every user-facing string in the app, in English.
// Keys are `<area>.<slug>`; `common.*` holds strings shared by several areas.
// Placeholders are `{name}`; counts use `{n, plural, one {...} other {...}}`.
// Other languages (see ./aii.ts) must use the same keys and placeholders.

export const en = {
    // Media preview configuration (MSC4278).
    "messagesMediaSettings.mediaPreviews": "Show media previews",
    "messagesMediaSettings.mediaPreviewsDescription":
        "Show images, videos and link previews in messages.",
    "messagesMediaSettings.mediaPreviewsAlways": "Always",
    "messagesMediaSettings.mediaPreviewsPrivate": "Only in private rooms",
    "messagesMediaSettings.mediaPreviewsNever": "Never",
    "messagesMediaSettings.inviteAvatars": "Show avatars on invites",
    "messagesMediaSettings.inviteAvatarsDescription":
        "Show the avatar of a room you have been invited to.",
    "settingsSearch.mediaPreviews": "Show media previews",
    "settingsSearch.inviteAvatars": "Show avatars on invites",
    "roomSettings.mediaPreviews": "Media previews",
    "roomSettings.mediaPreviewsDefault": "Use default ({label})",
    "mediaPreview.saveFailed": "Could not save the media preview setting",
    "mediaPreview.hidden": "Media hidden",
    "mediaPreview.show": "Show media",
    "mediaPreview.hiddenInvite": "Invite avatar hidden",

    // Scheduled send (stores/scheduledMessages, matrix/client)
    "scheduledMessages.cannotEncrypt":
        "Couldn't encrypt this message for scheduling.",
    "scheduledMessages.tooFarAheadDays":
        "That's further ahead than this server allows. The limit is {days} days.",
    "scheduledMessages.tooFarAhead":
        "That's further ahead than this server allows.",
    "composerActionsMenu.scheduleMessage": "Schedule message",
    "schedulePicker.title": "Schedule message",
    "schedulePicker.inOneHour": "In one hour",
    "schedulePicker.thisEvening": "This evening",
    "schedulePicker.tomorrowMorning": "Tomorrow morning",
    "schedulePicker.mondayMorning": "Monday morning",
    "schedulePicker.customTime": "Pick a date and time",
    "schedulePicker.setTime": "Set time",
    "messageInput.scheduledFor": "Scheduled for {when}",
    "messageInput.cancelSchedule": "Cancel schedule",
    "messageInput.scheduleSend": "Schedule message",
    "messageInput.cannotScheduleAttachments":
        "Scheduled messages can't include attachments. Send them now, or remove them to schedule the text.",
    "messageInput.roomNotLoadedYet":
        "This room hasn't finished loading. Only plain text can be sent until it has.",
    "messageInput.messageScheduled": "Message scheduled for {when}",
    "messageInput.failedToSchedule": "Couldn't schedule the message",
    "scheduledMessages.count":
        "{count, plural, one {# scheduled message} other {# scheduled messages}}",
    "scheduledMessages.encryptedPreview": "Encrypted message",
    "scheduledMessages.sendNow": "Send now",
    "scheduledMessages.cancel": "Cancel",
    "scheduledMessages.confirmCancel": "Confirm cancel",
    "scheduledMessages.actionFailed": "Couldn't update the scheduled message",
    // Shared
    "common.turnOffCamera": "Turn off camera",
    "common.turnOnCamera": "Turn on camera",
    "common.stopSharing": "Stop sharing",
    "common.changeShareSource": "Change what you're sharing",
    "common.screenShareOptions": "Screen share options",
    "common.shareYourScreen": "Share your screen",
    "fileShare.shareAFile": "Share a file",
    "fileShare.controls": "File share controls",
    "fileShare.play": "Play",
    "fileShare.pause": "Pause",
    "fileShare.seek": "Seek",
    "fileShare.localVolume": "Your volume (not sent to the call)",
    "fileShare.cannotPlay": "Couldn't play this file, so it wasn't shared.",
    "common.joining": "Joining…",
    "common.join": "Join",
    "common.back": "Back",
    "common.deleteNamed": 'Delete "{name}"?',
    "common.closeDialog": "Close dialog",
    "common.settings": "Settings",
    "common.searchResults": "Search results",
    "common.default": "Default",
    "common.mute": "Mute",
    "common.saving": "Saving…",
    "common.unblock": "Unblock",
    "common.block": "Block",
    "common.ignore": "Ignore",
    "common.stopIgnoring": "Stop ignoring",
    "common.closeMenu": "Close menu",
    "common.openRoomList": "Open room list",
    "common.uploading": "Uploading…",
    "common.uploadImage": "Upload Image",
    "common.emoji": "Emoji",
    "common.decline": "Decline",
    "common.invitePeople": "Invite People",
    "common.close": "Close",
    "common.cancel": "Cancel",
    "common.loading": "Loading…",
    "common.loadMore": "Load more",
    "common.notifications": "Notifications",
    "common.save": "Save",
    "common.rename": "Rename",
    "common.nameTaken": "That name is already used in this pack.",
    "common.renameFailed": "Could not rename it.",
    "common.topic": "Topic",
    "common.videoRoom": "Video room",
    "common.reasonOptional": "Reason (optional)",
    "common.actions": "Actions",
    "common.copy": "Copy",
    "common.remove": "Remove",
    "common.add": "Add",
    "common.starting": "Starting…",
    "common.verify": "Verify",
    "common.removeFromFavourites": "Remove from favourites",
    "common.addToFavourites": "Add to favourites",
    "common.stickers": "Stickers",
    "common.retry": "Retry",
    "common.delete": "Delete",
    "common.checking": "Checking…",
    "common.gifs": "GIFs",
    "common.dragOrUseArrowKeysTo": "Drag or use arrow keys to resize",
    "common.resizePicker": "Resize picker",
    "common.noResults": "No results",
    "common.memberCount": "{count, plural, one {# member} other {# members}}",
    "common.replyCount": "{count, plural, one {# reply} other {# replies}}",

    // src/lib/components/settings/AboutSettings.svelte
    "aboutSettings.automaticUpdates": "Automatic updates",
    "aboutSettings.updateOnMetered": "Update on metered networks",
    "aboutSettings.updateOnMeteredHint":
        "Automatic downloads on mobile data too",
    "aboutSettings.version": "Version",
    "aboutSettings.currentVersionV": "Current version v{APP_VERSION}",
    "aboutSettings.checkForUpdates": "Check for updates",
    "aboutSettings.autoUpdateHint":
        "Download and install updates automatically.",
    "aboutSettings.autoUpdateOneTapHint":
        "Download updates automatically. Installing still needs one tap.",
    "aboutSettings.updateAvailable": "Update available",
    "aboutSettings.reloading": "Reloading…",
    "aboutSettings.update": "Update",
    "aboutSettings.reloadToUpdate": "Reload to update",
    "aboutSettings.youReOnTheLatestVersion": "You’re on the latest version.",
    "aboutSettings.installApp": "Install app",
    "aboutSettings.installAppDesc": "Add Zam to your home screen or dock",
    "aboutSettings.installIosHint": "Tap Share, then Add to Home Screen.",
    "aboutSettings.install": "Install",
    "aboutSettings.credits": "Credits",
    "aboutSettings.creditsMidiInstruments": "MIDI instruments",
    "aboutSettings.creditsSoundFont":
        "by {author}, based on Phoenix by {original}. Licensed under CC BY; remapped to General MIDI and compressed for Zam.",
    "aboutSettings.creditsSoundFontGaps":
        "Instruments the MT-32 lacks: {microgm} by {microgmAuthor} (WTFPL) and {generalUser} by {generalUserAuthor}.",
    "aboutSettings.troubleshooting": "Troubleshooting",
    "aboutSettings.clearCacheAndResync": "Clear cache and resync",
    "aboutSettings.reDownloadsYourRoomsFromThe":
        "Fixes missing or stuck rooms. You stay signed in.",
    "aboutSettings.resyncing": "Resyncing…",
    "aboutSettings.clearCache": "Clear cache",
    "aboutSettings.updateCheckFailed": "Update check failed",
    "aboutSettings.downloadFailed": "Download failed",
    "aboutSettings.installFailed": "Install failed",
    "aboutSettings.failedToCheckForUpdates": "Failed to check for updates.",
    "aboutSettings.sourceCodeOnGitHub": "Source code on GitHub",
    "aboutSettings.pushGatewaySource": "Push gateway source (Zygnal)",
    "links.website": "Website",
    "links.github": "GitHub",
    "links.downloadApps": "Download the apps",

    // src/lib/components/settings/AccountSettings.svelte
    "accountSettings.profile": "Profile",
    "accountSettings.yourAvatar": "Your avatar",
    "accountSettings.changeAvatar": "Change avatar",
    "accountSettings.yourDisplayName": "Your display name",
    "accountSettings.saved": "Saved",
    "accountSettings.account": "Account",
    "accountSettings.userId": "User ID",
    "accountSettings.homeserver": "Homeserver",
    "accountSettings.connection": "Connection",
    "accountSettings.presence": "Presence",
    "accountSettings.password": "Password",
    "accountSettings.currentPassword": "Current password",
    "accountSettings.newPassword": "New password",
    "accountSettings.confirmNewPassword": "Confirm new password",
    "accountSettings.signOutAllOtherSessions": "Sign out all other sessions",
    "accountSettings.changing": "Changing…",
    "accountSettings.changePassword": "Change password",
    "accountSettings.passwordChanged": "Password changed.",
    "accountSettings.thisServerDoesNotAllowChanging":
        "This server does not allow changing your password from this app.",
    "accountSettings.managedByProvider":
        "Your password, sessions and account are managed on your sign-in provider's account page.",
    "accountSettings.manageAccount": "Manage account",
    "accountSettings.emailPhoneNumbers": "Email & phone numbers",
    "accountSettings.noEmailAddressesOrPhoneNumbers":
        "No email addresses or phone numbers are linked to this account.",
    "accountSettings.email": "Email",
    "accountSettings.phone": "Phone",
    "accountSettings.thisServerDoesNotAllowManaging":
        "This server does not allow managing them from this app.",
    "accountSettings.threePidsManagedByProvider":
        "These are managed on your sign-in provider's account page.",
    "accountSettings.logOut": "Log Out",
    "accountSettings.lastDeviceTitle": "This is your only signed-in device",
    "accountSettings.lastDeviceBackedUp":
        "Your encrypted history is backed up, but you will need your recovery key to read it after signing in again.",
    "accountSettings.lastDeviceNoBackup":
        "Logging out will permanently lose the encryption keys stored on this device. Without a key backup or another verified device, your encrypted message history cannot be recovered.",
    "accountSettings.logOutAnyway": "Log out anyway",
    "accountSettings.dangerZone": "Danger zone",
    "accountSettings.deactivateAccount": "Deactivate account…",
    "accountSettings.deactivationIsPermanentAndCannotBe":
        "Deactivation is permanent and cannot be undone.",
    "accountSettings.eraseMessagesWherePossible":
        "Erase messages where possible",
    "accountSettings.deactivating": "Deactivating…",
    "accountSettings.deactivateAccount2": "Deactivate account",
    "accountSettings.avatarUploadFailed": "Avatar upload failed",
    "accountSettings.failedToRemoveAvatar": "Failed to remove avatar",
    "accountSettings.failedToSaveName": "Failed to save name",
    "accountSettings.couldNotSetPresence": "Could not set presence",
    "accountSettings.failedToChangePassword": "Failed to change password",
    "accountSettings.failedToDeactivateAccount": "Failed to deactivate account",

    // src/lib/components/layout/AccountSwitcher.svelte
    "accountSwitcher.signOut": "Sign out {userId}",
    "accountSwitcher.confirm": "Confirm",
    "accountSwitcher.signOut2": "Sign out",
    "accountSwitcher.addAccount": "Add account",
    "accountSwitcher.accountMenu": "Account menu",
    "accountSwitcher.closeAccountMenu": "Close account menu",
    "accountSwitcher.back": "Back",
    "accountSwitcher.setYourStatus": "Set your status",
    "accountSwitcher.setAStatus": "Set a status",
    "accountSwitcher.editProfile": "Edit Profile",
    "accountSwitcher.switchAccounts": "Switch Accounts",
    "accountSwitcher.couldNotSetPresence": "Could not set presence",

    // src/lib/components/layout/ActiveCallBanner.svelte
    "activeCallBanner.openCall": "Open call",
    "activeCallBanner.open": "Open",
    "activeCallBanner.ringing": "Ringing…",
    "activeCallBanner.voiceCallInCall": "Voice call · {length} in call",
    "activeCallBanner.leave": "Leave",

    // src/lib/components/settings/AppearanceSettings.svelte
    "appearanceSettings.rightAlignMyMessagesBubbleLayout":
        "Right-align my messages",
    "appearanceSettings.bubbleAllMessages": "Bubbles for all messages",
    "appearanceSettings.bubbleAllMessagesDesc":
        "Everyone's messages, not just your own",
    "appearanceSettings.floatingComposer": "Floating message box",
    "appearanceSettings.floatingComposerDesc":
        "Messages show behind and around it",
    "appearanceSettings.highlightMentions": "Highlight mentions",
    "appearanceSettings.highlightMentionsDesc":
        "Mentions, replies and highlight rules in yellow",
    "appearanceSettings.showNameColours": "Show name colours",
    "appearanceSettings.drawPeopleSNamesInThe":
        "Names in the colour people picked",
    "appearanceSettings.hideMutedUnread": "Hide unread dots for muted rooms",
    "appearanceSettings.hideMutedUnreadDesc":
        "Mentions and rooms you mark unread still show",
    "appearanceSettings.splitHomeDms": "Separate Direct Messages from Home",
    "appearanceSettings.splitHomeDmsDesc": "Their own button in the space bar",
    "appearanceSettings.hideEmptyHome": "Hide Home when it is empty",
    "appearanceSettings.hideEmptyHomeDesc":
        "While all your rooms are in spaces",
    "appearanceSettings.homeAllRooms": "Show all chats in Home",
    "appearanceSettings.homeAllRoomsDesc":
        "Adds a # button for rooms that are not in a space",
    "appearanceSettings.spaceClickOverview": "Show space overview",
    "appearanceSettings.spaceClickOverviewDesc":
        "Instead of opening the last room",
    "appearanceSettings.keepRoomListOpen": "Keep room list open",
    "appearanceSettings.roomListStyle": "Room list style",
    "appearanceSettings.roomListStyleHint":
        "With icons, or with the rooms' pictures. The order is set in the room list's menu.",
    "appearanceSettings.roomListChannels": "Channels",
    "appearanceSettings.roomListClassic": "Classic",
    "appearanceSettings.roomListClassicNames": "Classic, no messages",
    "appearanceSettings.roomPictureSize": "Picture size",
    "appearanceSettings.roomPictureLarge": "Large",
    "appearanceSettings.roomPictureMedium": "Medium",
    "appearanceSettings.roomPictureSmall": "Small",
    "appearanceSettings.donTAutoCloseTheRoom":
        "When switching spaces. Opening a room closes it.",
    "appearanceSettings.timestamps": "Timestamps",
    "appearanceSettings.timeFormat": "Time format",
    "appearanceSettings.dateFormat": "Date format",
    "appearanceSettings.customDatePattern": "Custom date pattern",
    "appearanceSettings.yyyyMmDd": "yyyy-MM-dd",
    "appearanceSettings.preview": "Preview:",
    "appearanceSettings.dateFnsTokensEGYyyy":
        "· date-fns tokens, e.g. yyyy-MM-dd",
    "appearanceSettings.invalidFormatUseLowercaseDateFns":
        "Invalid format - use lowercase date-fns tokens like yyyy-MM-dd.",
    "appearanceSettings.alwaysShowAbsoluteDates": "Always show absolute dates",
    "appearanceSettings.replaceTodayAndYesterdayWithThe":
        'Instead of "Today" and "Yesterday"',
    "appearanceSettings.reduceMotion": "Reduce motion",
    "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice":
        "Your device's own setting always applies too",
    "appearanceSettings.custom": "Custom",
    "appearanceSettings.12Hour": "12-hour",
    "appearanceSettings.24Hour": "24-hour",
    "appearanceSettings.language": "Language",
    "appearanceSettings.layout": "Layout",
    "appearanceSettings.displayLanguage": "Display language",
    "appearanceSettings.displayLanguageHint": "Changing it reloads the app.",

    // src/routes/app/+page.svelte
    "appPage.redirecting": "Redirecting…",

    // src/lib/components/layout/AppSettings.svelte
    "appSettings.closeSettings": "Close settings",
    "appSettings.searchSettings": "Search settings…",
    "appSettings.clearSearch": "Clear search",
    "appSettings.searchSettings2": "Search settings",
    "appSettings.noSettingsMatch": "No settings match",
    "appSettings.noSettingsMatch2": 'No settings match "{searchQuery}".',
    "appSettings.resultCount":
        "{count, plural, one {# result} other {# results}}",

    // src/lib/components/layout/AppShell.svelte
    "appShell.zam": "({notificationCount}) Zam",
    "appShell.redirecting": "Redirecting…",
    "appShell.notificationAccountNotSignedIn":
        "That notification is for {userId}, which isn't signed in on this device.",
    "appShell.notificationInThread": "{room} › {thread}",
    "appShell.notificationThread": "Thread",
    "appShell.noRoomsYet": "No rooms yet",
    "appShell.resizeRoomList": "Resize room list",
    "appShell.createARoomOrStartA":
        "Create a room or start a direct message to get going.",
    "appShell.nothingInHome": "Nothing in Home",
    "appShell.allOfYourRoomsLiveIn":
        "All of your rooms live in spaces - open one to see them. Rooms and direct messages outside a space show up here.",
    "appShell.noDmOpen": "No conversation open",
    "appShell.noDmOpenDesc":
        "Pick a direct message from the list, or start a new one.",
    "appShell.openRoomList": "Open Room List",
    "appShell.someone": "Someone",
    "appShell.isCalling": "{name} is calling",
    "appShell.incomingCall": "Incoming call",
    "appShell.offlineMessageStorageIsUnavailableThis":
        "Offline message storage is unavailable this session, so history won't be saved for next time.",
    "appShell.couldnTSendYourReplyIt":
        "Couldn't send your reply. It's saved as a draft.",
    "appShell.yourNotificationReplyWasSavedAs":
        "Your notification reply was saved as a draft",

    // src/lib/components/settings/BlockedUsersSettings.svelte
    "blockedUsersSettings.messagesFromBlockedUsersAreHidden":
        "Your homeserver stops sending you messages from blocked users, so new ones can't be shown. To hide someone's messages but still be able to read them, ignore them instead. The list is stored on your account and applies to all your sessions.",
    "blockedUsersSettings.youHavenTBlockedAnyone":
        "You haven't blocked anyone.",
    "blockedUsersSettings.failed": "Failed",

    // src/lib/components/settings/IgnoredUsersSettings.svelte and other places
    "ignoredUsers.title": "Ignored users",
    "ignoredUsers.description":
        "Messages from ignored users are collapsed, and you can show any of them. You aren't notified about them, and DMs and invites from these users are hidden. The list applies to all your sessions, but other apps may not hide anything.",
    "ignoredUsers.enabled": "Hide ignored users",
    "ignoredUsers.none": "You aren't ignoring anyone.",
    "ignoredUsers.failed": "Couldn't change your ignore list. Try again.",
    "ignoredUsers.ignoreFor": "Ignore for",
    "ignoredUsers.oneDay": "1 day",
    "ignoredUsers.oneWeek": "1 week",
    "ignoredUsers.untilTurnedOff": "Until I turn it off",
    "ignoredUsers.until": "Ignored until {time}",
    "ignoredUsers.messageFrom": "Message from an ignored user",
    "ignoredUsers.ignoredCount":
        "{count, plural, one {# ignored message} other {# ignored messages}}",
    "ignoredUsers.blockedCount":
        "{count, plural, one {# blocked message} other {# blocked messages}}",
    "ignoredUsers.show": "Show",
    "ignoredUsers.hide": "Hide",
    "ignoredUsers.invitesHidden": "Invites from ignored users: {count} hidden.",
    "ignoredUsers.invitesShown": "Showing invites from ignored users.",
    "ignoredUsers.ignoreHint":
        "Collapses their messages. You can still show them.",
    "ignoredUsers.blockHint":
        "Your homeserver stops sending you their messages.",

    // src/lib/components/settings/HiddenStickerSendersSettings.svelte
    "hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice":
        "Stickers from these people are hidden on this device. Their messages stay visible.",
    "hiddenStickerSendersSettings.noneHidden":
        "You haven't hidden stickers from anyone.",
    "hiddenStickerSendersSettings.unhide": "Unhide",

    // src/lib/components/layout/CallParticipantMenu.svelte
    "callParticipantMenu.profile": "Profile",
    "callParticipantMenu.input": "Input",
    "callParticipantMenu.output": "Output",
    "callParticipantMenu.opening": "Opening…",
    "callParticipantMenu.message": "Message",
    "callParticipantMenu.mention": "Mention",
    "callParticipantMenu.userVolume": "User Volume",
    "callParticipantMenu.soundboardVolume": "Soundboard Volume",
    "callParticipantMenu.shareVolume": "Share Volume",
    "callParticipantMenu.suppressNoise": "Suppress their background noise",
    "callParticipantMenu.noiseAlreadyFiltered":
        "Not needed: their app already does this",
    "callParticipantMenu.hideVideo": "Hide video",
    "callParticipantMenu.muteShare": "Mute screen share",
    "callParticipantMenu.kicking": "Kicking…",
    "callParticipantMenu.confirmKick": "Confirm kick {name}?",
    "callParticipantMenu.kickFromRoom": "Kick {name} from room",
    "callParticipantMenu.banning": "Banning…",
    "callParticipantMenu.confirmBan": "Confirm ban {name}?",
    "callParticipantMenu.ban": "Ban {name}",
    "callParticipantMenu.couldNotOpenADirectMessage":
        "Could not open a direct message",
    "callParticipantMenu.couldNotKick": "Could not kick {name}",
    "callParticipantMenu.couldNotBan": "Could not ban {name}",
    "callParticipantMenu.disconnectFromVoice": "Disconnect from voice",
    "callParticipantMenu.disconnecting": "Disconnecting…",
    "callParticipantMenu.confirmDisconnect":
        "Confirm disconnecting {name} from voice?",
    "callParticipantMenu.couldNotDisconnect": "Could not disconnect {name}",
    "callKick.notPermitted": "You cannot disconnect this member from voice",
    "callKick.removedFromVoice": "{name} removed you from the voice channel",
    "callKick.removedByServer": "You were removed from the call",

    // src/lib/components/layout/CallView.svelte
    "callEncryption.encrypted":
        "End-to-end encrypted: only the people in this call can see and hear it.",
    "callEncryption.encryptedShort": "Encrypted",
    "callEncryption.partial":
        "End-to-end encrypted, except {names}: their app sends audio and video without encryption. You can hear and see them, but they can't hear or see you until their app supports encrypted calls.",
    "callEncryption.partialShort": "Partly encrypted",
    "callEncryption.notEncrypted":
        "Not end-to-end encrypted: the call server can see and hear this call. Calls in encrypted rooms are encrypted.",
    "callPopout.blocked":
        "Could not open the pop-out window. Allow pop-ups for this site and try again.",
    "callPopout.bringBack": "Bring back",
    "callPopout.focusWindow": "Show window",
    "callPopout.inOtherWindow": "This call is open in a pop-out window.",
    "callPopout.popOut": "Pop out call",
    "callPopout.returnToMain": "Return to main window",
    "callPopout.windowTitle": "{room} (call)",
    "callView.ringing": "Ringing…",
    "callView.openChat": "Open chat",
    "callView.noOneIsInThisCall": "No one is in this call",
    "callView.backToGrid": "Back to grid",
    "callView.widgets": "Widgets",
    "callView.noWidgets": "No widgets in this room.",
    "callView.openWidgetInCall": "Open {widget} in the call",
    "callView.closeWidgetInCall": "Close {widget} in the call",
    "callView.focusWidget": "Show {widget}",
    "callView.closeWidget": "Close widget",
    "callView.widgetInMainWindow": "Open in the main window",
    "callView.widgetInCall": "Open in the call",
    "callView.openInCall": "Open in call",
    "callView.showWidgetHere": "Show here instead",
    "callView.screenShareQuality": "Screen share quality",
    "callView.optionsFor": "Options for {name}",
    "callView.muted": "Muted",
    "callView.deafened": "Deafened",
    "callView.mutedForYou": "Muted for you",
    "callView.deviceCountPill": "{count} devices",
    "callView.thisDevice": "This device",
    "callView.enableAudio": "Enable audio",
    "callView.onHold": "On hold while another call is active",
    "callView.resume": "Resume",
    "callView.speakerOn": "Use speaker",
    "callView.speakerOff": "Stop using speaker",
    "callView.unmute": "Unmute",
    "callView.undeafen": "Undeafen",
    "callView.deafen": "Deafen",
    "callView.disconnect": "Disconnect",
    "callView.joinCall": "Join Call",
    "callView.muteShareAudio": "Mute share audio",
    "callView.unmuteShareAudio": "Unmute share audio",
    "callView.you": "You",
    "callView.sScreen": "{name}'s screen",
    "callView.yourScreen": "Your screen",
    "callView.exitSpotlightFor": "Exit spotlight for {label}",
    "callView.spotlight": "Spotlight {label}",

    // src/lib/components/messages/CreatePollDialog.svelte
    "createPollDialog.createPoll": "Create poll",
    "createPollDialog.create": "Create",
    "createPollDialog.hideResultsUntilClosed":
        "Hide results until the poll is closed",
    "createPollDialog.question": "Question",
    "createPollDialog.askSomething": "Ask something…",
    "createPollDialog.options": "Options",
    "createPollDialog.option": "Option {value}",
    "createPollDialog.removeOption": "Remove option",
    "createPollDialog.addOption": "+ Add option",
    "createPollDialog.allowSelectingMultipleOptions":
        "Allow selecting multiple options",
    "createPollDialog.creating": "Creating…",
    "createPollDialog.failedToCreatePoll": "Failed to create poll",

    // src/lib/components/layout/CryptoUnavailableBanner.svelte
    "cryptoUnavailableBanner.offOutOfStorage":
        "Encryption is off on this device because it ran out of storage: encrypted messages can't be read or sent. Free up space, then try again.",
    "cryptoUnavailableBanner.offLocked":
        "Encryption is off on this device because a notification was still using its keys: encrypted messages can't be read or sent.",
    "cryptoUnavailableBanner.offOther":
        "Encryption is off on this device: encrypted messages can't be read or sent, and its encryption keys weren't published.",
    "cryptoUnavailableBanner.tryAgain": "Try again",
    "cryptoUnavailableBanner.freeUpSpaceFirst": "Free up space first",
    "cryptoUnavailableBanner.syncPaused":
        "Encryption couldn't start, so this session has stopped syncing to keep the encryption keys others send you. Reload to try again.",
    "cryptoUnavailableBanner.syncPaused.app":
        "Encryption couldn't start, so this session has stopped syncing to keep the encryption keys others send you. Restart Zam to try again.",
    "cryptoUnavailableBanner.dismissEncryptionWarning":
        "Dismiss encryption warning",

    // src/lib/components/layout/SoundboardPopover.svelte, settings/SoundPackEditor.svelte
    "soundboard.title": "Soundboard",
    "soundboard.yourVolume": "Your sounds volume",
    "soundboard.empty":
        "No sounds yet. Add some under Settings, Emotes, or in a room's settings.",
    "soundboard.sendFailed": "Couldn't send that sound to the call.",
    "soundboard.add": "Add a sound",
    "soundboard.limits": "Audio files up to {seconds} seconds and {kb} KB.",
    "soundboard.pack": "Pack",
    "soundboard.newPack": "New pack",
    "soundboard.packName": "Pack name",
    "soundboard.enterAPackName": "Enter a pack name.",
    "soundboard.name": "Sound name",
    "soundboard.uploadFailed": "Couldn't upload the sound.",
    "soundboard.removeFailed": "Couldn't remove that.",
    "soundboard.previewFailed": "Couldn't play that sound.",
    "soundboard.preview": "Preview",
    "soundboard.remove": "Remove sound",
    "soundboard.notFound": "That sound is no longer in the pack.",
    "soundboard.noSounds": "No sounds in this pack",
    "soundboard.deletePack": "Delete pack",
    "soundboard.deletePackDetail":
        "This deletes the pack and all of its sounds.",
    "soundboard.normalizeTitle": 'Normalize "{name}"?',
    "soundboard.normalizeDetail":
        "Every sound 1 dB or more off the target loudness is re-encoded, which may slightly lower its quality.",
    "soundboard.inheritedFrom": "From {sourceName}",
    "soundboard.addToMine": "Add to mine",
    "soundboard.useEverywhere": "Use in every call",
    "soundboard.usedEverywhere": "In every call",
    "soundboard.useEverywhereHint":
        "Offer this pack in your calls in every room, not only this one.",
    "soundboard.globalFailed": "Couldn't change where this pack is offered.",
    "soundboard.addedToYours":
        "{count, plural, one {Added # sound to your pack.} other {Added # sounds to your pack.}}",
    "soundboard.heardInCall": "Played in this call",
    "soundboard.addToMySoundboard": "Add to my soundboard",
    "soundboard.addToMineNamed": "Add {name} to my soundboard",
    "soundboard.copyFailed": "Couldn't add the sound.",
    "soundboard.joinSoundFailed": "Couldn't save your join sound.",
    "soundboard.alreadyYours": "Already in your pack.",
    // src/lib/matrix/soundboard.ts
    "soundboard.badName":
        "Use 1 to 100 letters, numbers, dashes or underscores (A-Z, 0-9). Spaces become underscores.",
    "soundboard.noPermission": "You can't edit sounds in this room.",
    "soundboard.notAudio": "That isn't an audio file.",
    "soundboard.tooBig": "That file is too big.",
    "soundboard.tooLong": "Sounds can be at most {seconds} seconds long.",
    "soundboard.unreadable": "Couldn't read that audio file.",
    "soundboard.emoji": "Emoji",
    "soundboard.noEmoji": "No emoji",
    "soundboard.clearEmoji": "Clear emoji",
    "soundboard.editEmoji": "Edit emoji",
    "soundboard.emojiFailed": "Couldn't save that emoji.",

    // src/lib/components/settings/CustomPackSettings.svelte
    // src/lib/components/ui/PackUploadForm.svelte
    "packUpload.chooseImage": "Choose image",
    "packUpload.chooseSound": "Choose sound",
    "packUpload.stop": "Stop",
    "packUpload.notAnImage":
        "That file isn't an image. Use an image, or a video of up to 20 seconds and 8 MB.",
    "packUpload.imageHint":
        "For a sharp picture, use at least 128×128 pixels for emoji and 512×512 for stickers. Emoji and stickers aren't encrypted, even in encrypted rooms, so your homeserver can see them.",
    "packUpload.failed": "Couldn't add that file.",
    // Sound volume: PackUploadForm and SoundPackEditor
    "packUpload.volume": "Volume",
    "packUpload.normalize": "Normalize",
    "packUpload.clipping":
        "At this volume the sound will clip. Lower it to avoid distortion.",
    "soundboard.normalize": "Normalize volume",
    "soundboard.normalizeProgress": "Normalizing {done} of {total}",
    "soundboard.normalizeStop": "Stop",
    "soundboard.normalizeDone":
        "Normalized {changed}, skipped {skipped}, failed {failed}.",
    "soundboard.normalizeStopped":
        "Stopped. Normalized {changed}, skipped {skipped}, failed {failed}.",
    "soundboard.normalizeFailed": "Couldn't save the normalized sounds.",
    "customPackSettings.add": "Add {singular}",
    "customPackSettings.shortcode": "shortcode",
    "customPackSettings.sticker": "Sticker",
    "customPackSettings.remove": "Remove {toLowerCase}",
    "customPackSettings.removeDetail":
        "Messages it was already sent in still show it.",
    "customPackSettings.image": "Image",
    "customPackSettings.chooseAtLeastOneUsage": "Choose at least one usage.",
    "customPackSettings.failedToRemove": "Failed to remove {singular}",
    "customPackSettings.failedToUpdateUsage": "Failed to update usage",
    "customPackSettings.noCustomImages": "No custom images",
    "customPackSettings.noCustomEmojis": "No custom emojis",
    "customPackSettings.noCustomStickers": "No custom stickers",
    "customPackSettings.stagedPreview": "Selected image preview",

    // src/lib/components/debug/DebugEventItem.svelte
    "debugEventItem.stateKey": "state_key",
    "debugEventItem.empty": "(empty)",
    "debugEventItem.redacted": "REDACTED",
    "debugEventItem.id": "id: {eventId}",

    // src/lib/components/debug/DebugPanel.svelte
    "debugPanel.debugPanel": "DEBUG PANEL",
    "debugPanel.sync": "Sync:",
    "debugPanel.refresh": "↻ refresh",
    "debugPanel.copied": "copied",
    "debugPanel.copy": "⧉ copy",
    "debugPanel.unreadState": "UNREAD STATE",
    "debugPanel.unread": "unread:",
    "debugPanel.highlight": "highlight:",
    "debugPanel.userid": "userId:",
    "debugPanel.readuptoid": "readUpToId:",
    "debugPanel.readidxInTimeline": "readIdx in timeline:",
    "debugPanel.noReceipt": "no receipt",
    "debugPanel.n1NotInWindow": "-1 (not in window!)",
    "debugPanel.events": "/ {totalEvents} events",
    "debugPanel.lastEventSender": "last event sender:",
    "debugPanel.me": "(me:",
    "debugPanel.notificationEventsAfterReadMarker":
        "notification events after read marker:",
    "debugPanel.from": "[{formatTs}] {getType} from {value} - {msgPreview}",
    "debugPanel.pushRules": "PUSH RULES",
    "debugPanel.default": "(default)",
    "debugPanel.actions": "actions: {stringify}",
    "debugPanel.conditions": "conditions: {stringify}",
    "debugPanel.noPushRulesFound": "no push rules found",
    "debugPanel.readReceiptsEventsWithReceipts":
        "READ RECEIPTS ({length} events with receipts)",
    "debugPanel.noReceipts": "no receipts",
    "debugPanel.urlPreviewInspector": "URL PREVIEW INSPECTOR",
    "debugPanel.https": "https://...",
    "debugPanel.storeMessagesWhatTheUiRenders":
        "STORE MESSAGES ({length}) - what the UI renders",
    "debugPanel.redacted": "REDACTED",
    "debugPanel.rel": "rel={relType}",
    "debugPanel.empty": "empty",
    "debugPanel.pendingEvents": "PENDING EVENTS ({length})",
    "debugPanel.rawTimelineEvents": "RAW TIMELINE ({length} events)",

    // src/lib/components/settings/GpuDebug.svelte
    "gpuDebug.title": "GPU",
    "gpuDebug.hardwareAcceleration": "Hardware acceleration",
    "gpuDebug.hardwareAccelerationHint":
        "Turn off if videos are black. Needs a restart.",
    "gpuDebug.gameAuto": "Restart without the GPU if a game makes it crash",
    "gpuDebug.gameAutoHint":
        "If a game takes the GPU's memory and Zam's graphics keep crashing, Zam restarts without hardware acceleration until the game closes. Next time, it restarts as soon as that game starts. Needs game detection in Settings > General. Waits for the end of a call.",
    "gpuDebug.gameAutoBlind":
        "Zam can't see your games: turn on game detection in Settings > General and allow any access it asks for.",
    "gpuDebug.gameAutoActive": "Running without the GPU until the game closes.",
    "gpuDebug.nvidiaVideo": "NVIDIA video decoding",
    "gpuDebug.nvidiaVideoHint":
        "Automatic uses Vulkan, except on Wayland, where it is off",
    "gpuDebug.nvidiaVideoActive": "In use now.",
    "gpuDebug.nvidiaVideoInactive": "Not in use now.",
    "gpuDebug.nvidiaVideoFailed":
        "Zam went back to the GL path after the GPU process crashed. Choose Vulkan to try again.",
    "gpuDebug.nvidiaVideoAuto": "Automatic",
    "gpuDebug.nvidiaVideoVulkan": "Vulkan",
    "gpuDebug.nvidiaVideoOff": "Off",
    "gpuDebug.restartToApply": "Restart Zam to apply this change.",
    "gpuDebug.restart": "Restart",
    "gpuDebug.videoDecoding": "Video decoding",
    "gpuDebug.decodeHardware": "Hardware",
    "gpuDebug.decodeSoftware": "Software",
    "gpuDebug.decodeUnsupported": "Not supported",
    "gpuDebug.videoEncode": "Hardware video encoding",
    "gpuDebug.videoEncodeHint":
        "Turn off if others see a broken picture. Needs a restart.",
    "gpuDebug.videoEncodeCrashed":
        "Turned off automatically because the graphics driver crashed while encoding. Comes back on after a driver update, or turn it on again to retry.",
    "gpuDebug.videoEncoding": "Video encoding",
    "gpuDebug.videoEncodingHint":
        "Calls send the codec chosen in Voice & Video (H.264 by default). The call stats panel shows which encoder a call is using.",
    "gpuDebug.memoryReport": "Memory report",
    "gpuDebug.memoryReportHint":
        "Breaks down the memory Zam's processes use, including video memory in the GPU process, by what holds it. Measure with the screen showing the problem, then copy the report into a bug report.",
    "gpuDebug.repaint": "Repaint",
    "gpuDebug.repaintHint":
        "Redraws the window if parts look wrong. Calls keep going.",
    "gpuDebug.memoryMeasure": "Measure",
    "gpuDebug.memoryMeasuring": "Measuring…",
    "gpuDebug.memoryRecord": "Record memory over time",
    "gpuDebug.memoryRecordHint":
        "Keeps sampling with Settings closed. Saves a CSV.",
    "gpuDebug.memoryRecordInterval": "Interval",
    "gpuDebug.memoryRecordEvery": "Every {seconds} s",
    "gpuDebug.memoryRecordStart": "Record",
    "gpuDebug.memoryRecordStop": "Stop",
    "gpuDebug.memoryRecordStatus": "{count} samples over {elapsed}",
    "gpuDebug.memoryRecordCsv": "Save CSV",
    "gpuDebug.encodeTest": "Run H.264 encode test",
    "gpuDebug.encodeTestHint":
        "Encodes 60 frames per size the way a call does. Hardware should be much faster per frame than software.",
    "gpuDebug.encodeTestRejected": "Rejected by the encoder",
    "gpuDebug.encodeTestResult": "{chunks} chunks, {ms} ms per frame",
    "gpuDebug.skiaGraphite": "Skia Graphite renderer (experimental)",
    "gpuDebug.skiaGraphiteHint":
        "Turn off if the window flickers. Needs a restart.",
    "gpuDebug.skiaGraphiteFailed":
        "Turned off automatically because it failed to start or crashed the GPU process. Turn it on again to retry.",
    "gpuDebug.nvidiaEncode": "NVIDIA video encoding (experimental)",
    "gpuDebug.nvidiaEncodeHint":
        "H.264 calls and screen shares with NVENC. Needs a restart.",
    "gpuDebug.featureStatus": "Feature status",
    "gpuDebug.details": "Details",
    "gpuExperiments.title": "GPU experiments",
    "gpuExperiments.intro":
        "For testing video problems. Changes apply after a restart. If Zam doesn't stay open for 15 seconds, the next start leaves them out.",
    "gpuExperiments.paused":
        "The last start with these options failed, so they are off. Change one to try again.",
    "gpuExperiments.driver": "Video driver and Vulkan layer",
    "gpuExperiments.chromium": "Chromium",
    "gpuExperiments.logs": "Logs",
    "gpuExperiments.on": "On",
    "gpuExperiments.test": "Test video playback",
    "gpuExperiments.testHint":
        "Plays five short clips and checks the picture. Every clip should show red, green and blue bars.",
    "gpuExperiments.run": "Run",
    "gpuExperiments.testing": "Testing…",
    "gpuExperiments.report": "Report",
    "gpuExperiments.reportHint":
        "Test results, GPU details, options and the log in one text. It can contain server names.",
    "gpuExperiments.tenBitHint":
        "nv12: 8-bit frames (default on NVIDIA). p010: full 10-bit. relabel: 8-bit frames passed off as 10-bit. off: no 10-bit video on the GPU.",
    "gpuExperiments.sandboxHint": "Less secure. Only for a quick test.",
    "gpuExperiments.keepAfterCrash": "Keep Vulkan after crashes",
    "gpuExperiments.keepAfterCrashHint":
        "Otherwise Zam goes back to the GL path after two GPU crashes during video.",
    "gpuExperiments.log": "Save output to a log",
    "gpuExperiments.logHint": "Turn this on with any of the logs below.",
    "gpuExperiments.allLogs": "Turn on all logs",
    "gpuExperiments.showLog": "Show log",
    "gpuExperiments.clearLog": "Clear log",
    "gpuExperiments.logEmpty": "The log is empty.",
    "gpuExperiments.extraEnv": "Extra environment variables",
    "gpuExperiments.extraEnvHint":
        "NAME=value, separated by spaces. Only NVD_, ZAM_VK_, __GL_ and a few others are accepted.",
    "gpuExperiments.extraFeatures": "Extra Chromium features",
    "gpuExperiments.extraDisabledFeatures": "Chromium features to turn off",
    "gpuExperiments.extraSwitches": "Extra Chromium switches",
    "gpuExperiments.extraSwitchesHint":
        "Separated by spaces. Only graphics and video switches are accepted.",
    "gpuExperiments.reset": "Reset all",
    "settingsNav.keybinds": "Keybinds",
    "settingsSearch.keyboardShortcuts": "Keyboard shortcuts",
    "keybinds.intro":
        "Click a shortcut to change it, then press the new keys. Shortcuts work while Zam is focused. Push to talk and push to mute can also use a mouse side button or a single modifier key.",
    "keybinds.resetAll": "Reset all",
    "keybinds.removedFrom": "Those keys were taken off: {actions}",
    "keybinds.changeFor": "Change shortcut for {action}",
    "keybinds.pressKey": "Press keys… (Esc cancels)",
    "keybinds.pressKeyOrButton": "Press a key or mouse button… (Esc cancels)",
    "keybinds.notSet": "Not set",
    "keybinds.clear": "Remove shortcut",
    "keybinds.clearFor": "Remove shortcut for {action}",
    "keybinds.reset": "Reset to default",
    "keybinds.resetFor": "Reset {action} to its default",
    "keybinds.pushToTalkHint":
        "Setting a key turns push to talk on: in calls your mic only sends while it is held.",
    "keybinds.pushToMuteHint": "Your mic is muted while this is held.",
    "keybinds.navigateBackHint": "The back button on your mouse does this too.",
    "keybinds.navigateForwardHint":
        "The forward button on your mouse does this too.",
    "keybinds.globalVoice": "Work when Zam isn't focused",
    "keybinds.globalVoiceHint":
        "Voice and streamer mode keys work in other apps too",
    "keybinds.globalWayland":
        "Not available here: this Wayland desktop doesn't offer global shortcuts to apps (the GlobalShortcuts portal), so voice shortcuts only work while Zam is focused.",
    "keybinds.globalPermission":
        "macOS has to allow this first: turn on Zam in System Settings > Privacy & Security > Accessibility, then come back to Zam.",
    "keybinds.globalOpenSettings": "Open System Settings",
    "keybinds.globalError":
        "Zam couldn't start listening for keys in other apps ({error}). Voice shortcuts work while Zam is focused.",
    "keybinds.globalPortalHint":
        "Works in other apps. Your desktop may ask you to confirm the keys.",
    "keybinds.globalPortalAssigned": "Keys your desktop assigned:",
    "keybinds.globalPortalMouse":
        "Mouse buttons can't be desktop shortcuts: pick a key for them in your desktop's settings.",
    "keybinds.globalPortalConfigure": "Change in system settings",
    "keybinds.globalPortalError":
        "Your desktop didn't set up the shortcuts ({error}). Turn this off and on again to retry.",
    "keybinds.helpTitle": "Keyboard shortcuts",
    "keybinds.customize": "Customize",
    "keybinds.category.navigation": "Navigation",
    "keybinds.category.chat": "Chat",
    "keybinds.category.voice": "Voice and calls",
    "keybinds.category.app": "App",
    "keybinds.category.plugins": "Plugins",
    "keybinds.action.quickSwitcher": "Quick switcher",
    "keybinds.action.prevChannel": "Previous channel",
    "keybinds.action.nextChannel": "Next channel",
    "keybinds.action.prevUnreadChannel": "Previous unread channel",
    "keybinds.action.nextUnreadChannel": "Next unread channel",
    "keybinds.action.prevMentionChannel": "Previous channel with mentions",
    "keybinds.action.nextMentionChannel": "Next channel with mentions",
    "keybinds.action.prevServer": "Previous space",
    "keybinds.action.nextServer": "Next space",
    "keybinds.action.goToHome": "Go to Home",
    "keybinds.action.goToSpace": "Go to space {n}",
    "keybinds.action.navigateBack": "Go back",
    "keybinds.action.navigateForward": "Go forward",
    "keybinds.action.previousTextChannel": "Return to previous channel",
    "keybinds.action.returnToCall": "Return to call",
    "keybinds.action.markChannelRead": "Mark channel as read",
    "keybinds.action.markServerRead": "Mark space as read",
    "keybinds.action.jumpToOldestUnread": "Jump to oldest unread message",
    "keybinds.action.emojiPicker": "Emoji picker",
    "keybinds.action.gifPicker": "GIF picker",
    "keybinds.action.stickerPicker": "Sticker picker",
    "keybinds.action.uploadFile": "Upload a file",
    "keybinds.action.search": "Search",
    "keybinds.action.togglePins": "Pinned messages",
    "keybinds.action.toggleInbox": "Notifications inbox",
    "keybinds.action.toggleMembers": "Member list",
    "keybinds.action.toggleMute": "Toggle mute",
    "keybinds.action.toggleDeafen": "Toggle deafen",
    "keybinds.action.pushToTalk": "Push to talk",
    "keybinds.action.pushToMute": "Push to mute",
    "keybinds.action.answerCall": "Answer incoming call",
    "keybinds.action.declineCall": "Decline incoming call",
    "keybinds.action.startCall": "Start or join a call in this room",
    "keybinds.action.toggleCamera": "Toggle camera",
    "keybinds.action.toggleScreenShare": "Toggle screen share",
    "keybinds.action.leaveCall": "Leave call",
    "keybinds.action.openSettings": "Open settings",
    "keybinds.action.createDm": "New direct message",
    "draftDm.intro": "This is the start of your direct messages with {name}.",
    "draftDm.lazyNote":
        "Nothing is created until you send your first message. {name} is invited then.",
    "draftDm.placeholder": "Message {name}",
    "draftDm.send": "Send",
    "draftDm.starting": "Starting conversation...",
    "draftDm.encrypted": "Will be end-to-end encrypted",
    "draftDm.discard": "Discard draft",
    "draftDm.couldNotStart": "Could not start the conversation",
    "keybinds.action.createOrJoinSpace": "Create or join a space",
    "keybinds.action.shortcutsHelp": "Show keyboard shortcuts",
    "keybinds.action.toggleDebug": "Toggle debug panel",
    "keybinds.action.toggleStreamerMode": "Toggle streamer mode",
    "quickSwitcher.title": "Where would you like to go?",
    "quickSwitcher.placeholder": "Search rooms, DMs and spaces",
    "quickSwitcher.recentAndUnread": "Recent and unread",
    "quickSwitcher.noResults": "No matches",
    "quickSwitcher.mentioned": "Mentioned",
    "quickSwitcher.space": "Space",
    "quickSwitcher.home": "Home",
    "quickSwitcher.hint": "↑↓ to move, Enter to open, Esc to close",

    // src/lib/components/settings/DebugSettings.svelte
    "debugSettings.developer": "Developer",
    "debugSettings.showAllEvents": "Show all events",
    "debugSettings.orderHints": "Message order hints",
    "debugSettings.orderHintsHint":
        "Sort by what each sender saw last, not server order",
    "debugSettings.disableGallerySend": "Don't send galleries",
    "debugSettings.disableGallerySendHint":
        "Send each file as its own message, not as one gallery (MSC4274)",
    "debugSettings.preUploadAttachments": "Upload attachments before sending",
    "debugSettings.preUploadAttachmentsHint":
        "Faster sending. Removed files still use your upload quota.",
    "debugSettings.lowMemoryDecoding": "Low-memory photo decoding",
    "debugSettings.lowMemoryDecodingHint":
        "Decodes encrypted photos one at a time. Less memory, but slower.",
    "debugSettings.matrixUriRoomLinks": "Room links as matrix: URIs",
    "debugSettings.matrixUriRoomLinksHint":
        "Instead of matrix.to. Some clients can't open them.",
    "debugSettings.nativeMessageMenuOnDesktop":
        "Native message menu on desktop",
    "debugSettings.nativeMessageMenuOnDesktopHint":
        "Right-click opens the system menu instead of Zam's",
    "debugSettings.imageMaxMegabytes": "Max image size (MB)",
    "debugSettings.imageMaxMegabytesHint":
        "Larger images show a download card instead of loading. 0 = no limit.",
    "debugSettings.imageMaxMegapixels": "Max image resolution (megapixels)",
    "debugSettings.imageMaxMegapixelsHint":
        "Images with more pixels show a download card instead of loading. 0 = no limit.",
    "debugSettings.stickyCallMembershipUnsupported":
        "Your homeserver doesn't support sticky events.",
    "debugSettings.stickyCallMembership": "Sticky call membership",
    "debugSettings.stickyCallMembershipHint":
        "MSC4354. Clients that only read room state won't see you.",
    "debugSettings.indexSync": "Message index sync",
    "debugSettings.indexSyncHint":
        "Search-index entries are traded with your other verified sessions. Both sessions need to be running this version. Sessions: eligible / verified / all. Chunks: sent / received.",
    "debugSettings.indexSyncOff":
        "Index sync isn't running: it needs encrypted-room indexing turned on.",
    "debugSettings.indexSyncNow": "Sync now",
    "debugSettings.indexSyncNever": "never",
    "debugSettings.searchIndex": "Search index",
    "debugSettings.searchIndexHint":
        "Index the full history of every encrypted room on this device now, instead of slowly in the background. Uses network and storage while it runs.",
    "debugSettings.searchIndexBuild": "Build full index now",
    "debugSettings.searchIndexCancel": "Cancel",
    "debugSettings.searchIndexBar": "Full index progress",
    "debugSettings.searchIndexProgress":
        "{done} of {total} rooms finished, {messages} messages added",
    "debugSettings.searchIndexPages": "{pages} pages fetched",
    "debugSettings.searchIndexCurrentRoom": "Indexing: {room}",
    "debugSettings.searchIndexRecentRoom":
        "Catching up recent messages in {room}",
    "debugSettings.searchIndexHistoryRoom": "Indexing {room}, back to {date}",
    "debugSettings.searchIndexStartRoom":
        "Indexing {room}, reached its first message",
    "debugSettings.searchIndexRetrying":
        "{count, plural, one {# room hit an error and will be retried later} other {# rooms hit an error and will be retried later}}",
    "debugSettings.searchIndexWaitingSync": "Waiting for sync to catch up",
    "debugSettings.searchIndexComplete":
        "Finished: every encrypted room is indexed.",
    "debugSettings.searchIndexPartial":
        "Finished, but {failed} rooms are not done yet. The background crawler will retry them.",
    "debugSettings.searchIndexStorage": "Stopped: storage is nearly full.",
    "debugSettings.prefetchTitle": "Background download (Android)",
    "debugSettings.prefetchHint":
        "Downloads encrypted history pages in the background while the app is not in front. They stay encrypted until the index reads them.",
    "debugSettings.prefetchPages": "Pages waiting",
    "debugSettings.prefetchSize": "Size",
    "debugSettings.prefetchRooms": "Rooms",
    "debugSettings.prefetchLastRun": "Last run",
    "debugSettings.prefetchLastResult": "Last result",
    "debugSettings.prefetchLastError": "Last error",
    "debugSettings.prefetchRefresh": "Refresh",
    "debugSettings.searchIndexAborted": "Cancelled.",
    "debugSettings.searchIndexUnavailable":
        "Stopped: the index isn't running on this device.",
    "debugSettings.searchIndexDisabled":
        "Turn on indexing for encrypted rooms in privacy settings first.",
    "debugSettings.searchIndexNotRunning":
        "The index isn't running right now. It starts once the app has finished loading.",
    "debugSettings.indexSyncSessions": "Sessions",
    "debugSettings.indexSyncAsked": "Asked",
    "debugSettings.indexSyncRoomsMissing": "Rooms with holes",
    "debugSettings.indexSyncRequestsReceived": "Requests received",
    "debugSettings.indexSyncChunks": "Chunks",
    "debugSettings.indexSyncMerged": "Entries merged",
    "debugSettings.indexSyncRedactions": "Redactions synced",
    "debugSettings.displayEveryMatrixTimelineEventIn":
        "Display every Matrix timeline event in the chat log.",
    "debugSettings.ignoreCodecSupport": "Ignore reported codec support",
    "debugSettings.ignoreCodecSupportHint":
        "Send the picked codec even if others can't play it",
    "debugSettings.h264ProfileFix": "GPU H.264 profile fix",
    "debugSettings.h264ProfileFixHint":
        "Keep GPU H.264 when the server asks for Constrained Baseline",
    "debugSettings.voiceProcessing": "Voice processing",
    "debugSettings.pauseGate": "Pause gate",
    "debugSettings.pauseGateHint":
        "20 dB quieter pauses. May clip soft word starts.",
    "debugSettings.noiseAttenuationLimit": "Noise removal limit: {value} dB",
    "debugSettings.noiseAttenuationLimitHint":
        "For DeepFilterNet3 and DPDFNet. 100 is unlimited (default {value}).",
    "debugSettings.soundboardInterval": "Soundboard interval: {value} ms",
    "debugSettings.soundboardIntervalHint":
        "Faster sounds from one person are ignored (default 250)",
    "debugSettings.syncStatus": "Sync Status",
    "debugSettings.clientLogs": "Client logs",
    "debugSettings.clientLogsHint":
        "Everything the app has logged since it started, with tokens, passwords and keys removed. Send this when reporting a bug.",
    "debugSettings.copyLogs": "Copy logs",
    "debugSettings.saveLogs": "Save logs",
    "debugSettings.clientLogsCopyFailed": "Couldn't copy the logs",
    "debugSettings.clientLogsSaveFailed": "Couldn't save the logs",
    "debugSettings.webViewDebugging": "WebView debugging",
    "debugSettings.webViewDebuggingHint":
        "Inspect over USB at chrome://inspect. Stays on after restarts.",
    "debugSettings.syncLog": "Sync log",
    "debugSettings.syncLogEmpty":
        "Nothing logged yet. Restarts, failed requests and timeline resets show up here.",
    "debugSettings.refresh": "Refresh",
    "debugSettings.copied": "Copied",
    "debugSettings.startupTiming": "Startup timing",
    "debugSettings.startupTimingHint":
        "Time from page load to each startup step. Copy to share.",
    "debugSettings.startupTimingEmpty": "No startup steps recorded yet.",
    "debugSettings.startupTimingRow": "+{dt} ms (at {at} ms)",
    "debugSettings.copyTiming": "Copy timing",
    "debugSettings.useSlidingSync": "Use sliding sync",
    "debugSettings.experimentalLoadsRoomsInAGrowing":
        "Experimental. Changing it reloads the app.",
    "debugSettings.pushStatus": "Push Status",
    "debugSettings.lastError": "Last error: {lastError}",
    "debugSettings.runDiagnostics": "Run diagnostics",
    "debugSettings.homeserverPushers": "Homeserver Pushers",
    "debugSettings.theHomeserverHasNoPushersRegistered":
        "The homeserver has no pushers registered for this account.",
    "debugSettings.aPusherMatchesTheConfiguredGateway":
        "A pusher matches the configured gateway URL.",
    "debugSettings.noPusherMatchesTheConfiguredGateway":
        "No pusher matches the configured gateway URL.",
    "debugSettings.appId": "app_id: {app_id}",
    "debugSettings.none": "(none)",
    "debugSettings.url": "url: {value}",
    "debugSettings.pushkey": "pushkey: {pushkeyPreview}",
    "debugSettings.webPushPwa": "Web Push (PWA)",
    "debugSettings.missing": "(missing)",
    "debugSettings.vapidKey": "VAPID key: {value}",
    "debugSettings.permission": "permission: {permission}",
    "debugSettings.subscription": "subscription: {value}",
    "debugSettings.notFound": "not found",
    "debugSettings.homeserverPusher": "homeserver pusher: {value}",
    "debugSettings.error": "error: {error}",
    "debugSettings.gatewaySygnalFirebase": "Gateway (Sygnal / Firebase)",
    "debugSettings.gatewayReachable": "Gateway reachable",
    "debugSettings.gatewayNotReachable": "Gateway not reachable",
    "debugSettings.nativeSessionPushEnrichment":
        "Native Session (push enrichment)",
    "debugSettings.homeserver": "homeserver: {value}",
    "debugSettings.user": "user: {value}",
    "debugSettings.device": "device: {value}",
    "debugSettings.accessToken": "access token: {value}",
    "debugSettings.hideMessageText": "hide message text: {value}",
    "debugSettings.notificationRulesServer": "Notification Rules (server)",
    "debugSettings.syncMode": "Sync mode",
    "debugSettings.slidingSyncMsc4186": "Sliding sync (MSC4186)",
    "debugSettings.classicSyncV2": "Classic /sync (v2)",
    "debugSettings.syncState": "Sync state",
    "debugSettings.fallback": "Fallback",
    "debugSettings.slidingSyncEndpoint": "Sliding sync endpoint",
    "debugSettings.joinedRoomsLoaded": "Joined rooms loaded",
    "debugSettings.roomListWindow": "Room list window",
    "debugSettings.of": "{requested} of {total}",
    "debugSettings.platform": "Platform",
    "debugSettings.webOrDesktop": "Web/Desktop",
    "debugSettings.nativeCapacitor": "Native (Capacitor)",
    "debugSettings.pushEnabledInBuild": "Push enabled in build",
    "debugSettings.yes": "Yes",
    "debugSettings.no": "No",
    "debugSettings.hideUpdatePrompts": "Hide update prompts",
    "debugSettings.hideUpdatePromptsHint":
        "No banner or toast. Automatic updates still install.",
    "debugSettings.gatewayUrl": "Gateway URL",
    "debugSettings.appId2": "App ID",
    "debugSettings.notificationPermission": "Notification permission",
    "debugSettings.fcmToken": "FCM token",
    "debugSettings.pushProvider": "Push provider",
    "debugSettings.unifiedPushDistributor": "UnifiedPush distributor",
    "debugSettings.unifiedPushEndpoint": "UnifiedPush endpoint",
    "debugSettings.unifiedPushGateway": "UnifiedPush gateway",
    "debugSettings.pusherRegisteredThisSession":
        "Pusher registered this session",
    "debugSettings.failedToFetchPushersFromHomeserver":
        "Failed to fetch pushers from homeserver.",
    "debugSettings.set": "set",
    "debugSettings.active": "active",
    "debugSettings.allNotificationsMasterRule":
        "All notifications (master rule)",

    // src/lib/components/ui/EmojiPicker.svelte
    "emojiPicker.searchEmoji": "Search emoji…",
    "emojiPicker.searchEmoji2": "Search emoji",
    "emojiPicker.myEmojis": "My emojis",
    "emojiPicker.custom": "Custom",
    "emojiPicker.standard": "Standard",
    "emojiPicker.myEmojis2": "My Emojis",
    "emojiPicker.recentlyUsed": "Recently Used",

    // src/lib/components/ui/ErrorToasts.svelte
    "errorToasts.dismiss": "Dismiss",

    // src/lib/components/settings/ExtendedProfileDebug.svelte
    "extendedProfileDebug.extendedProfile": "Extended profile",
    "extendedProfileDebug.fetchFromServer": "Fetch from server",
    "extendedProfileDebug.thisServerDoesNotSupportExtended":
        "This server does not support extended profiles.",
    "extendedProfileDebug.noneOrTheServerRefused":
        "none, or the server refused",
    "extendedProfileDebug.presenceGetPresenceStraightFromThe":
        "Presence (GET /presence, straight from the server): {value}",
    "extendedProfileDebug.notAdvertisedNoRestrictions":
        "not advertised (no restrictions)",
    "extendedProfileDebug.serverRulesForFieldsMProfile":
        "Server rules for fields (m.profile_fields): {value}",
    "extendedProfileDebug.failedToFetchTheProfile":
        "Failed to fetch the profile",
    "extendedProfileDebug.couldNotCopyToClipboard":
        "Could not copy to clipboard",

    // src/lib/components/ui/FlashEmbed.svelte
    "flashEmbed.suspend": "Suspend",
    "flashEmbed.resize": "Resize player",
    "flashEmbed.resizeHint":
        "Drag or use arrow keys to resize. Double-click to reset.",

    // src/lib/components/messages/ForwardMessageDialog.svelte
    "forwardMessageDialog.forwardMessage": "Forward message",
    "forwardMessageDialog.directMessage": "Direct message",
    "forwardMessageDialog.searchRooms": "Search rooms",
    "forwardMessageDialog.noJoinedRoomsFound": "No joined rooms found",
    "forwardMessageDialog.forwarding": "Forwarding…",
    "forwardMessageDialog.forward": "Forward",
    "forwardMessageDialog.failedToForwardMessage": "Failed to forward message",
    "forwardMessageDialog.all": "All",
    "forwardMessageDialog.forwardedTo": "Forwarded to {name}",
    "forwardMessageDialog.forwardedToChats":
        "{count, plural, one {Forwarded to # chat} other {Forwarded to # chats}}",

    // src/lib/components/settings/GeneralSettings.svelte
    "generalSettings.desktop": "Desktop",
    "proxySettings.network": "Network",
    "proxySettings.proxy": "Proxy",
    "proxySettings.modeSystem": "Use system settings",
    "proxySettings.modeDirect": "No proxy",
    "proxySettings.modeManual": "Manual",
    "proxySettings.modePac": "Automatic configuration (PAC)",
    "proxySettings.launchFlagsInUse": "Launch flags in use:",
    "proxySettings.server": "Proxy server",
    "proxySettings.serverHint":
        "socks5://, socks4://, http:// or https:// with host and port. Tor is usually socks5://127.0.0.1:9050.",
    "proxySettings.username": "Username (optional)",
    "proxySettings.password": "Password (optional)",
    "proxySettings.isolate": "Separate Tor circuits per account",
    "proxySettings.isolateHint":
        "Signs in to the SOCKS5 proxy with random credentials for each account and server, so Tor uses a different circuit for each. Replaces the username and password.",
    "proxySettings.isolateUpdate":
        "Update the app to finish this: until then, background requests for your other accounts on the same homeserver can still share a circuit.",
    "proxySettings.bypass": "Don't use the proxy for",
    "proxySettings.pacUrl": "PAC file URL",
    "proxySettings.calls": "Calls",
    "proxySettings.callsDefault": "Default (UDP direct, TCP through the proxy)",
    "proxySettings.callsDirect": "Connect directly to call servers",
    "proxySettings.callsProxy": "Only through the proxy",
    "proxySettings.callsDefaultHint":
        "There is no UDP through a proxy, so call audio normally goes direct and only goes through the proxy when a call has to fall back to TCP.",
    "proxySettings.callsDirectHint":
        "The whole call skips the proxy: joining, the connection to the call server, and audio and video over UDP or TCP. Everything else still uses the proxy. Call servers see your IP address.",
    "proxySettings.callsProxyHint":
        "No direct connections, and call servers never see your IP address: calls go through the proxy to the call server's TURN relay over TCP or TLS. If the server offers no TURN relay, calls won't connect. Expect more delay.",
    "proxySettings.callsDirectUnavailable":
        "Calls can't bypass the system proxy settings. Set the proxy here (Manual or PAC) for this to work.",
    "proxySettings.callsDirectUnavailableManual":
        "Calls can't bypass the system proxy settings. Set the proxy here (Manual) for this to work.",
    "proxySettings.androidBackgroundHint":
        "Notifications and quick replies are fetched outside the WebView and only work through socks5:// or http:// proxies.",
    "proxySettings.unsupported":
        "This version of Android System WebView can't set a proxy. Update it from the Play Store.",
    "proxySettings.callsDirectAddresses": "Sent direct:",
    "proxySettings.save": "Save",
    "proxySettings.saved": "Saved",
    "proxySettings.applyFailed": "Couldn't apply: {error}",
    "generalSettings.minimiseToTrayOnClose": "Minimise to tray on close",
    "generalSettings.keepZamRunningInTheSystem":
        "Keep Zam in the system tray instead of quitting",
    "generalSettings.runAtStartup": "Run at startup",
    "generalSettings.startZamWhenYouLogIn":
        "Start Zam when you log in to your computer.",
    "generalSettings.runAtStartupFailed": "Your system didn't allow this.",
    "generalSettings.startMinimized": "Start minimised to tray",
    "generalSettings.startMinimizedDesc":
        "Open in the system tray when Zam starts at login.",
    "generalSettings.noGeneralSettingsAreAvailableOn":
        "No general settings are available on this platform.",

    // src/lib/components/settings/RichPresenceSettings.svelte
    "richPresence.heading": "Rich presence",
    "richPresence.share": "Share what you're doing",
    "richPresence.shareHint":
        "From apps on this computer. Switch them off one by one below.",
    "richPresence.arrpc": "Apps that use Discord Rich Presence",
    "richPresence.arrpcHint": "Works best with Discord closed",
    "richPresence.scan": "Detect games",
    "richPresence.scanHint":
        "Checks the list of running programs every few seconds",
    "richPresence.scanNeedsPermission":
        "The Flatpak sandbox cannot see other programs. To let Zam look for games, run this command, then restart Zam:",
    "richPresence.scanGrantCommand":
        "flatpak override --user --talk-name=org.freedesktop.Flatpak moe.crafty.matrix",
    "richPresence.scanFailed": "Couldn't look for games: {error}",
    "richPresence.media": "Report media playback",
    "richPresence.mediaHint":
        "Songs and videos. Switch players off one by one below.",
    "richPresence.mediaFailed": "Couldn't read media playback: {error}",
    "richPresence.socket": "Also listening on {path}.",
    "richPresence.arrpcNeedsShare": "Turn on sharing first.",
    "richPresence.listening": "Listening for apps on port {port}.",
    "richPresence.listenFailed": "Couldn't start listening: {error}",
    "richPresence.arrpcFailed": "Couldn't start arRPC: {error}",
    "richPresence.hostNeedsPermission":
        "The Flatpak sandbox cannot control other programs. To let Zam do this, run this command, then restart Zam:",
    "richPresence.fake": "Pretend Discord is running",
    "richPresence.fakeHint": "Some apps only share while Discord seems to run",
    "richPresence.fakeFailed": "Couldn't start it: {error}",
    "richPresence.discordFirst":
        "Discord started before Zam, so apps report to Discord and Zam doesn't see them.",
    "richPresence.restartDiscord": "Restart Discord",
    "richPresence.restartDiscordTitle": "Restart Discord?",
    "richPresence.restartDiscordBody":
        "Discord will close and open again, which ends any call or stream you're in. Zam takes the first place so apps report to it, and Zam passes what they report on to Discord.",
    "richPresence.restartDiscordFailed": "Couldn't restart Discord: {error}",
    "richPresence.autoRestart": "Restart Discord automatically",
    "richPresence.autoRestartHint":
        "Once per Zam start. Ends any Discord call or stream.",
    "richPresence.publishFailed": "Couldn't update your profile.",
    "richPresence.gameList": "Game list: {count} games, updated {when}",
    "richPresence.gameListDownloading":
        "Downloading the game list from Discord…",
    "richPresence.gameListFailed": "Could not download the game list: {error}",
    "richPresence.addedGames": "Registered games",
    "richPresence.addedGamesHint":
        'Games, apps and media players found running, and programs you add yourself. Each is allowed on your profile by default; switch off the ones you do not want. Games are found only while "Detect games" is on, and media players only while "Report media playback" is on.',
    "richPresence.addGame": "Add a game",
    "richPresence.pickProgram": "Pick a running program",
    "richPresence.searchPrograms": "Search running programs",
    "richPresence.noPrograms": "No running programs found.",
    "richPresence.gameName": "Name shown on your profile",
    "richPresence.refreshPrograms": "Refresh",
    "richPresence.lastPlayed": "Last played {when}",
    "richPresence.neverPlayed": "Not played yet",
    "richPresence.apps": "Apps",
    "richPresence.noApps":
        "No app has reported anything yet. Apps that do will appear here, allowed unless you switch them off.",
    "richPresence.allowApp": "Allow {name}",
    "richPresence.forgetApp": "Forget {name}",
    "richPresence.forget": "Forget",
    "richPresence.viaDiscord": "Game or Discord Rich Presence",
    "richPresence.viaMatrix": "Matrix app",
    "richPresence.viaScan": "Process scan",
    "richPresence.viaRpc": "Discord Rich Presence",
    "richPresence.viaMedia": "Media player",
    "richPresence.viaPlugin": "Plugin",
    "richPresence.viaWidget": "Matrix widget",
    "richPresence.widgetsTitle": "Matrix widgets",
    "richPresence.widgetsToggle": "Share the widget you have open",
    "richPresence.widgetsHint": "Shows the widget's name, never the room",
    "richPresence.widget.details": "Using a widget",
    "richPresence.blocked": "Blocked",
    "richPresence.allowed": "Allowed",

    // src/lib/components/ui/RichPresenceCard.svelte
    "richPresenceCard.playing": "Playing {name}",
    "richPresence.sharingTitle": "Showing on your profile",
    "richPresenceCard.listening": "Listening to {name}",
    "richPresenceCard.elapsed": "{time} elapsed",
    "richPresenceCard.remaining": "{time} left",
    "richPresenceCard.openLinkTitle": "Open this link?",
    "richPresenceCard.openLinkBody":
        "{name} is asking to open this address in your browser:",
    "richPresenceCard.openidWarning":
        "This link also carries an OpenID token for your Matrix account. The site can use it to learn your Matrix ID and homeserver, and it will see your IP address.",
    "richPresenceCard.open": "Open",
    "richPresenceCard.openFailed": "Couldn't get an OpenID token.",

    // src/lib/components/ui/GifPicker.svelte
    "favourites.locked":
        "Favourites are locked on this device. Unlock them before changing them.",
    "favourites.saveFailed":
        "Could not save your favourites. Your change was undone.",
    "favourites.lockedHint":
        "Favourites are locked on this device. Enter your recovery key or verify this device to see and change them.",
    "favourites.unlock": "Unlock",
    "privateData.locked":
        "Private data is locked on this device. Unlock encryption first.",
    "privateData.keySaveFailed":
        "Could not save the private data key to your account's secret storage. It will be retried the next time you unlock.",
    "privateData.unlockToEncrypt":
        "Encrypting your favourite GIFs needs this device confirmed first, so your other devices can read them. Use your recovery key, or approve this device from another one.",
    "privateData.unlockToDecrypt":
        "Your favourite GIFs are encrypted. To read them on this device, get the key from another of your devices or enter your recovery key.",
    "settingsSearch.encryptFavouriteGifs": "Encrypt favourite GIFs",
    "privateData.toggleLabel": "Encrypt favourite GIFs",
    "privateData.toggleHelp":
        "Other devices need your recovery key to read them",
    "privateData.offWarning":
        "Turning this off makes your favourite GIFs readable by the homeserver again.",
    "privateData.turnOff": "Turn off encryption",
    "privateData.enableFailed":
        "Could not encrypt your favourite GIFs. Nothing was changed.",
    "privateData.disableFailed":
        "Could not turn off encryption for your favourite GIFs. Nothing was changed.",
    "gifPicker.searchFavourites": "Search favourites…",
    "gifPicker.searchKlipy": "Search KLIPY…",
    "gifPicker.searchTenor": "Search Tenor…",
    "gifPicker.searchFavourites2": "Search favourites",
    "gifPicker.searchGifs": "Search GIFs",
    "gifPicker.gifResults": "GIF results",
    "gifPicker.noFavouriteGifsYetStarA":
        "No favourite GIFs yet. Star a GIF to save it here.",
    "gifPicker.favourites": "Favourites",
    "gifPicker.gifTagged": "GIF tagged {join}",
    "gifPicker.favouriteGif": "Favourite GIF {value}",
    "gifPicker.editTags": "Edit tags",
    "gifPicker.catFunny": "cat, funny",
    "gifPicker.commaSeparatedEnterToSave": "Comma-separated · Enter to save",
    "gifPicker.trending": "Trending",
    "gifPicker.gifResult": "GIF result {value}",
    "gifPicker.favourite": "Favourite",
    "gifPicker.poweredByKlipy": "Powered by KLIPY",
    "gifPicker.searchGifsOn": "Search GIFs on",
    "gifPicker.poweredByTenor": "Powered by Tenor",

    // src/lib/components/layout/ImagePackEditor.svelte
    "imagePackEditor.addImage": "Add Image",
    "imagePackEditor.newPack": "New pack",
    "imagePackEditor.packName": "Pack name",
    "imagePackEditor.shortcode": "shortcode",
    "imagePackEditor.useAsEmoji": "Use as emoji",
    "imagePackEditor.useAsSticker": "Use as sticker",
    "imagePackEditor.inheritedFrom": "Inherited from {sourceName}",
    "imagePackEditor.sticker": "Sticker",
    "imagePackEditor.removeImage": "Remove image",
    "imagePackEditor.noCustomImages": "No custom images",
    "imagePackEditor.emotes": "{value} Emotes",
    "imagePackEditor.room": "Room",
    "imagePackEditor.chooseAtLeastOneUsage": "Choose at least one usage.",
    "imagePackEditor.enterAPackName": "Enter a pack name.",
    "imagePackEditor.uploadFailed": "Upload failed",
    "imagePackEditor.failedToUpdateUsage": "Failed to update usage",
    "imagePackEditor.failedToRemoveImage": "Failed to remove image",
    "imagePackEditor.failedToUpdatePack": "Failed to update pack",
    "imagePackEditor.addToMine": "Add to mine",
    "imagePackEditor.addAllToMyPack":
        "Copy every image in this pack into your own pack",
    "imagePackEditor.addImageToMyPack": "Copy this image into your own pack",
    "imagePackEditor.addedToYourPack":
        "{count, plural, one {Added # image to your pack.} other {Added # images to your pack.}}",
    "imagePackEditor.alreadyInYourPack": "Already in your pack.",
    "imagePackEditor.editDetails": "Edit details",
    "imagePackEditor.deletePack": "Delete pack",
    "imagePackEditor.removeImageDetail":
        "It goes away for everyone who uses this pack. Messages it was already sent in still show it.",
    "imagePackEditor.deletePackDetail":
        "This deletes the pack and all of its images.",
    "imagePackEditor.useInAllRooms": "Use in all my rooms",
    "imagePackEditor.useInAllRoomsHint":
        "Its emoji and stickers show up everywhere you chat.",
    "imagePackEditor.attribution": "Credit: {value}",
    "imagePackEditor.attributionPlaceholder": "Credit / attribution (optional)",
    "imagePackEditor.uploadPackAvatar": "Upload pack icon",
    "imagePackEditor.removePackAvatar": "Remove icon",
    "imagePackEditor.avatarReady": "Icon uploaded, save to apply.",
    "sharedPackSettings.yourPackDetails": "Your pack details",
    "sharedPackSettings.enabledEverywhere": "Packs enabled in all rooms",
    "sharedPackSettings.enabledEverywhereHint":
        "Packs from rooms you are in can be used in every room, not just the room that owns them. Sending an emoji by typing its :name: enables its pack.",
    "sharedPackSettings.autoEnabled": "Pack enabled in all your rooms: {name}",
    "sharedPackSettings.undo": "Undo",
    "sharedPackSettings.availableInYourRooms": "Packs in your rooms",
    "sharedPackSettings.searchPacks": "Search packs",
    "sharedPackSettings.noPacksFound": "No packs found",
    "sharedPackSettings.noneEnabled": "No packs enabled in all rooms",
    "sharedPackSettings.enable": "Use everywhere",
    "sharedPackSettings.disable": "Stop using everywhere",
    "sharedPackSettings.remove": "Remove",
    "sharedPackSettings.unavailable":
        "Not available: you are no longer in {room} or the pack was removed",
    "sharedPackSettings.packSummary":
        "{room}, {count, plural, one {# image} other {# images}}",
    "sharedPackSettings.failedToSave": "Failed to save",

    // src/lib/components/layout/InboxPanel.svelte
    "inboxPanel.inbox": "Inbox",
    "inboxPanel.noPendingInvites": "No pending invites",
    "inboxPanel.roomInvitesWillAppearHere": "Room invites will appear here.",
    "inboxPanel.pendingInvites": "Pending invites: {length}",
    "inboxPanel.invitedBy": "Invited by {sender}",
    "inboxPanel.invitedYou": "{sender} invited you",
    "inboxPanel.ignore": "Ignore",
    "inboxPanel.accept": "Accept",
    "inboxPanel.pendingJoinRequests": "Pending join requests: {length}",
    "inboxPanel.youAskedToJoinWaitingFor":
        "You asked to join - waiting for someone to let you in.",
    "inboxPanel.cancelRequest": "Cancel request",
    "inboxPanel.failedToAcceptInvite": "Failed to accept invite",
    "inboxPanel.failedToRejectInvite": "Failed to reject invite",
    "inboxPanel.failedToCancelJoinRequest": "Failed to cancel join request",

    // src/lib/components/layout/IncomingCallCard.svelte
    "incomingCallCard.incomingCall": "Incoming call",
    "incomingCallCard.declineCallFrom": "Decline call from {name}",
    "incomingCallCard.accept": "Accept",
    "incomingCallCard.acceptCallFrom": "Accept call from {name}",
    "incomingCallCard.unknown": "Unknown",

    // src/lib/components/layout/InvitePanel.svelte
    "invitePanel.invitePeopleTo": "Invite people to",
    "invitePanel.invited": "Invited",
    "invitePanel.failed": "Failed",
    "invitePanel.inviteByEmail": "Invite by email",
    "invitePanel.nameExampleCom": "name@example.com",
    "invitePanel.inviting": "Inviting…",
    "invitePanel.invite": "Invite",
    "invitePanel.invite2": "Invite {length}",
    "invitePanel.enterAValidEmailAddress": "Enter a valid email address.",
    "invitePanel.couldNotSendTheEmailInvite": "Could not send the email invite",
    "invitePanel.couldNotSendTheInvite": "Could not send the invite",
    "invitePanel.sharesHistory":
        "People you invite may be able to read earlier messages, including encrypted ones.",
    "invitePanel.thisRoom": "this room",
    "invitePanel.thisSpace": "this space",

    // src/lib/components/layout/JoinConsentDialog.svelte
    "joinConsentDialog.joinThisRoom": "Join this room?",
    "joinConsentDialog.youClickedALinkTo": "You clicked a link to",
    "joinConsentDialog.joiningSharesYourMatrixIdWith":
        ". Joining shares your Matrix ID with everyone in the room and adds it to your room list.",
    "joinConsentDialog.thisOpensRoom": "This opens room",
    "joinConsentDialog.warningThisLinkPointsAtA":
        "Warning: this link points at a different server than the room it resolves to. Only continue if you trust the sender.",
    "joinConsentDialog.joinRoom": "Join room",

    // src/lib/components/ui/Lightbox.svelte
    "lightbox.closeViewer": "Close {mediaNoun} viewer",
    "lightbox.viewer": "{MediaNoun} viewer{value}",
    "lightbox.jumpToMessage": "Jump to message",
    "lightbox.download": "Download",
    "lightbox.previous": "Previous",
    "lightbox.previous2": "Previous {mediaNoun}",
    "lightbox.next": "Next",
    "lightbox.next2": "Next {mediaNoun}",
    "lightbox.couldNotLoadThisVideoUse":
        "Could not load this video. Use Download to save it instead.",
    "lightbox.video": "Video",
    "lightbox.image": "Image",
    "lightbox.videoNoun": "video",
    "lightbox.imageNoun": "image",
    "lightbox.zoomIn": "Zoom in",
    "lightbox.zoomOut": "Zoom out",
    "lightbox.zoomReset": "Reset zoom",
    "lightbox.fitToScreen": "Fit to screen",
    "lightbox.actualSize": "Actual size",
    "messagesMediaSettings.fitImagesToScreen": "Fit images to the screen",
    "messagesMediaSettings.fitImagesToScreenDescription":
        "Enlarge small images in the image viewer",
    "messagesMediaSettings.blurredPreviews": "Blurred previews",
    "messagesMediaSettings.blurredPreviewsDescription":
        "Show a blurred version of an image while it loads, when the sender's app included one.",

    // src/lib/components/messages/LinkPreview.svelte
    "linkPreview.youtubeVideo": "YouTube video",
    "linkPreview.xTwitter": "X / Twitter",
    "linkPreview.bluesky": "Bluesky",
    "linkPreview.loadingItContactsTheSiteHosting":
        "Loading it contacts the site hosting it, which reveals your IP address",
    "linkPreview.loadPreviewMedia": "Load preview media",
    "linkPreview.playVideo": "Play video",
    "linkPreview.showPostFrom": "Show the post from {site}",
    "linkPreview.replyingTo": "Replying to",
    "linkPreview.showMore": "Show more",
    "linkPreview.showLess": "Show less",
    "linkPreview.translatedFrom": "Translated from {language}",
    "linkPreview.showOriginal": "Show original",
    "linkPreview.showTranslation": "Show translation",
    "linkPreview.pollVotes":
        "{count, plural, one {{votes} vote} other {{votes} votes}}",
    "linkPreview.pollFinal": "Final results",
    "linkPreview.pollEnds": "Ends {date}",
    "linkPreview.quoteUnavailable": "This post is unavailable.",
    "linkPreview.communityNote": "Readers added context",
    "linkPreview.repostCount":
        "{count, plural, one {# repost} other {# reposts}}",
    "linkPreview.likeCount": "{count, plural, one {# like} other {# likes}}",

    // src/lib/components/layout/LiveLocationBanner.svelte
    "liveLocationBanner.openMap": "Open map",
    "liveLocationBanner.sharingLiveLocation": "Sharing live location",
    "liveLocationBanner.lastUpdatedAt":
        " · last updated at {timeOnly} ({updatedAgoLabel})",
    "liveLocationBanner.map": "Map",
    "liveLocationBanner.isSharingLiveLocation":
        "{getMemberName} is sharing live location",
    "liveLocationBanner.peopleSharingLiveLocation":
        "{length} people sharing live location",
    "liveLocationBanner.viewMap": "View map",

    // src/lib/components/layout/LiveLocationMapView.svelte
    "liveLocationMapView.back": "Back",
    "liveLocationMapView.liveLocation": "Live location",
    "liveLocationMapView.recenter": "Recenter",
    "liveLocationMapView.waitingForALocationFix": "Waiting for a location fix…",
    "liveLocationMapView.sharingLiveLocation": "Sharing live location",
    "liveLocationMapView.lastUpdatedAt":
        "last updated at {timeOnly} ({updatedAgoLabel})",
    "liveLocationMapView.osm": "OSM",
    "liveLocationMapView.noActiveLiveSharesInThis":
        "No active live shares in this room.",
    "liveLocationMapView.you": "You",

    // src/lib/components/messages/LocationBody.svelte
    "locationBody.openstreetmap": "OpenStreetMap",
    "locationBody.googleMaps": "Google Maps",

    // src/lib/components/layout/LoginView.svelte
    "loginView.signIn": "Sign In",
    "loginView.register": "Register",
    "loginView.zam": "Zam - {value}",
    "loginView.addAnAccount": "Add an account",
    "loginView.welcomeBack": "Welcome back!",
    "loginView.signInWithAnotherMatrixAccount":
        "Sign in with another Matrix account",
    "loginView.signInToYourMatrixAccount": "Sign in to your Matrix account",
    "loginView.createAnAccount": "Create an account",
    "loginView.registerOnAMatrixHomeserver": "Register on a Matrix homeserver",
    "loginView.homeserver": "Homeserver",
    "loginView.username": "Username",
    "loginView.password": "Password",
    "loginView.showPassword": "Show password",
    "loginView.registrationToken": "Registration Token",
    "loginView.ifRequired": "(if required)",
    "loginView.leaveBlankIfNotRequired": "Leave blank if not required",
    "loginView.useSlidingSync": "Use sliding sync",
    "loginView.fasterStartupOnServersThatSupport":
        "Faster startup on servers that support it.",
    "loginView.pleaseWait": "Please wait…",
    "loginView.logIn": "Log In",
    "loginView.createAccount": "Create Account",
    "loginView.donTHaveAnAccount": "Don't have an account?",
    "loginView.alreadyHaveAnAccount": "Already have an account?",
    "loginView.signIn2": "Sign in",
    "loginView.backTo": "← Back to {activeUserId}",
    "loginView.orContinueAs": "Or continue as",
    "loginView.yourCredentialsAreSentDirectlyTo":
        "Your credentials are sent directly to your homeserver and never stored by this app beyond your device.",
    "loginView.loggingIn": "Logging in…",
    "loginView.loginFailedCheckYourCredentials":
        "Login failed. Check your credentials.",
    "loginView.creatingAccount": "Creating account…",
    "loginView.registrationFailed": "Registration failed.",
    "loginView.or": "or",
    "loginView.continueWithSso": "Continue with SSO",
    "loginView.continueWith": "Continue with {name}",
    "loginView.redirectingToSso": "Redirecting to your sign-in provider…",
    "loginView.finishSsoInBrowser":
        "Finish signing in in your browser, then come back here.",
    "loginView.ssoCouldNotBeVerified":
        "Single sign-on could not be verified. Please try again.",
    "loginView.ssoFailed": "Single sign-on failed.",
    "loginView.continue": "Continue",
    "loginView.signInOnProviderPage":
        "You will sign in on your homeserver's own page, then come back here.",
    "loginView.oauthCancelled": "Sign-in was cancelled.",
    "loginView.oauthDenied":
        "The sign-in provider refused the request: {reason}",
    "loginView.oauthCouldNotBeVerified":
        "Sign-in could not be verified. Please try again.",
    "loginView.oauthFailed": "Sign-in failed. Please try again.",
    "loginView.oauthRegistrationRefused":
        "This server would not let Zam register for sign-in.",
    "loginView.oauthRegistrationRefusedFallback":
        "This server would not let Zam register for sign-in. Use one of the other options below.",
    "loginView.oauthRegistrationRefusedReason": "The server said: {reason}",
    "loginView.oauthRegistrationNetworkError":
        "Zam could not reach the server to register for sign-in. Check your connection and try again.",
    "loginView.checkingServer": "Checking server…",
    "loginView.homeserverHint": "The part after the colon in @you:server.",
    "loginView.homeserverHintRegister":
        "Your account lives on this server. Not sure? matrix.org is free and open to everyone.",
    "loginView.oauthLoginExplainer":
        "{server} signs you in on its own account page. Zam opens it, and you come straight back here signed in.",
    "loginView.oauthRegisterExplainer":
        "{server} creates new accounts on its own account page. Zam opens it; pick a username and password there, and you come straight back here signed in.",
    "loginView.continueTo": "Continue to {host}",
    "loginView.createAccountOn": "Create account on {server}",
    "loginView.advancedOptions": "Advanced options",

    // src/lib/components/layout/EncryptionSetupDialog.svelte
    "encryptionSetup.setupTitle": "Secure your messages",
    "encryptionSetup.setupBody":
        "Your private chats are end-to-end encrypted. Set up recovery so you can read them on any device you sign in to later, even if you lose this one. It takes a few seconds.",
    "encryptionSetup.passwordBody":
        "Enter your account password to confirm it's you.",
    "encryptionSetup.setUp": "Set up recovery",
    "encryptionSetup.later": "Not now",
    "encryptionSetup.saveKeyTitle": "Save your recovery key",
    "encryptionSetup.saveKeyBody":
        "This key unlocks your encrypted messages on a new device. It's shown only once: save it in a password manager or download it. Without it, a lost device can mean lost messages.",
    "encryptionSetup.downloadKey": "Download",
    "encryptionSetup.keyFileHeader": "Zam recovery key for {userId}",
    "encryptionSetup.doneTitle": "You're all set",
    "encryptionSetup.doneBody":
        "Encryption is set up on this device. Your messages, and your history from other devices, are available here.",
    "encryptionSetup.confirmTitle": "Confirm it's you",
    "encryptionSetup.confirmBody":
        "This account already uses encryption. Confirm this new device so it can read your encrypted messages and history.",
    "encryptionSetup.useAnotherDevice": "Use another device",
    "encryptionSetup.useRecoveryKey": "Use recovery key",
    "encryptionSetup.verifyInsteadHint":
        "Approving this device from one where you're already signed in works without the recovery key.",
    "encryptionSetup.fromOtherDeviceTimeout":
        "No device answered. Open Zam on a device where this already works, then try again.",
    "encryptionSetup.fromOtherDeviceNone":
        "There's no other verified device to ask. Use your recovery key instead.",
    "encryptionSetup.fromOtherDeviceWaiting":
        "Keep Zam open on a device where this already works. It sends the key on its own; nothing to approve.",
    "encryptionSetup.fromOtherDeviceTitle": "Asking your other devices",
    "encryptionSetup.fromOtherDevice": "Get it from another device",
    "encryptionSetup.anotherDeviceHint":
        "Another device means one where you're already signed in, like the Zam or Element app on your phone. It'll show a request to approve.",
    "encryptionSetup.recoveryKeyHint":
        'Your recovery key starts with "EsT". You saved it when you first set up encryption.',
    "encryptionSetup.cantConfirm": "Lost your recovery key and other devices?",
    "encryptionSetup.enterKeyTitle": "Enter your recovery key",
    "encryptionSetup.enterKeyBody":
        "Paste the recovery key you saved when you set up encryption. Spaces don't matter.",
    "encryptionSetup.enterPassphraseBody":
        "Enter the recovery passphrase you chose when you set up encryption.",
    "encryptionSetup.back": "Back",
    "encryptionSetup.connectBackupTitle": "Restore your message history",
    "encryptionSetup.connectBackupBody":
        "This device is verified, but isn't connected to your encrypted message backup yet. Enter your recovery key to restore your history.",
    "encryptionSetup.checking": "Checking your encryption…",
    "encryptionSetup.tryAgain": "Try again",
    "encryptionSetup.openSecuritySettings": "Open security settings",

    // src/lib/matrix/registration.ts
    "registration.cancelled": "Account creation was cancelled.",
    "registration.noSupportedFlow":
        "This server asks for a sign-up step Zam can't complete. Try creating the account on the server's own website.",
    "registration.stageKeptFailing":
        "The server kept rejecting a sign-up step. Please try again.",
    "registration.userInUse": "That username is taken. Try another one.",
    "registration.invalidUsername":
        "That username isn't allowed. Use lowercase letters, numbers and . _ = - /",
    "registration.exclusiveUsername":
        "That username is reserved on this server. Try another one.",
    "registration.weakPassword": "That password is too weak. Try a longer one.",
    "registration.weakPasswordReason": "That password is too weak: {reason}",
    "registration.emailInUse":
        "That email address is already used by another account.",
    "registration.emailNotAllowed":
        "This server doesn't accept that email address.",
    "registration.rateLimited":
        "Too many attempts. Wait a minute, then try again.",
    "registration.stepNotAccepted":
        "The server didn't accept that step. Please try again.",
    "registration.closed": "This server isn't accepting new accounts.",
    "registration.invalidToken":
        "That registration token isn't valid. Check it and try again.",
    "registration.refused": "The server refused to create the account.",
    "registration.refusedReason":
        "The server refused to create the account: {reason}",
    "registration.serverUnreachable":
        "Couldn't reach the server. Check the address and your connection.",
    "registration.usernameLowercase": "Usernames must be lowercase.",
    "registration.usernameCharacters":
        "Use only lowercase letters, numbers and . _ = - /",
    "registration.usernameHint": "Pick a username. People will find you by it.",
    "registration.usernameAvailable": "{userId} is available",
    "registration.yourAddressWillBe": "Your address will be {userId}",
    "registration.confirmPassword": "Confirm password",
    "registration.passwordsDontMatch": "The passwords don't match.",
    "registration.closedOnServer":
        "{server} isn't accepting new accounts right now. Pick another server to create one.",
    "registration.useOtherServer": "Create an account on {server} instead",
    "registration.tokenTitle": "Registration token",
    "registration.tokenBody":
        "{server} is invite-only. Enter the registration token the server's admin gave you.",
    "registration.termsTitle": "Accept the server's terms",
    "registration.termsBody":
        "{server} asks you to accept these before creating your account:",
    "registration.termsAccept": "I've read and accept these terms",
    "registration.emailTitle": "Confirm your email",
    "registration.emailBody":
        "{server} needs an email address to create your account. We'll send you a link to confirm it.",
    "registration.emailPlaceholder": "you@example.com",
    "registration.sendEmail": "Send email",
    "registration.emailSent":
        "We sent a link to {email}. Open it, then come back and press Continue.",
    "registration.emailNotConfirmed":
        "The email isn't confirmed yet. Open the link in it, then press Continue.",
    "registration.emailConfirmed": "Continue",
    "registration.captchaTitle": "Prove you're not a robot",
    "registration.captchaBody":
        "{server} wants you to solve a captcha. It opens on the server's page; come back here when you're done.",
    "registration.fallbackTitle": "One more step",
    "registration.fallbackBody":
        "{server} needs you to finish a step on its own page. Come back here when you're done.",
    "registration.openStepPage": "Open page",
    "registration.stepDone": "I'm done",

    // src/lib/components/layout/MemberList.svelte
    "memberList.members": "Members: {length}",
    "memberList.activeOnly": "Showing active members",
    "memberList.creators": "Creators: {length}",
    "memberList.admins": "Admins: {length}",
    "memberList.admin": "Admin",
    "memberList.moderators": "Moderators: {length}",
    "memberList.defaultRoleMember": "Member",
    "memberList.roleSection": "{name}: {length}",

    // src/lib/components/messages/MessageActionsSheet.svelte
    "messageActionsSheet.thisMessage": "{label} this message?",
    "messageActionsSheet.messageActions": "Message actions",

    // src/lib/components/layout/MessageArea.svelte
    "messageArea.dropToAttach": "Drop to attach",
    "messageArea.unreadNotifications": "Unread notifications",
    "messageArea.encryptionEnabled": "Encryption enabled",
    "messageArea.joiningVoiceCall": "Joining voice call…",
    "messageArea.startVoiceCall": "Start voice call",
    "messageArea.showCall": "Open call view",
    "messageArea.searchMessages": "Search messages",
    "messageArea.threads": "Threads",
    "messageArea.toggleThreadsList": "Toggle threads list",
    "messageArea.unreadThreadMentions": "Unread thread mentions",
    "messageArea.unreadThreads": "Unread threads",
    "messageArea.pinnedMessages": "Pinned messages",
    "messageArea.notificationsInbox": "Notifications inbox",
    "messageArea.mediaAndFiles": "Media and files",
    "messageArea.widgets": "Widgets",
    "messageArea.toggleMemberList": "Toggle member list",
    "messageArea.more": "More",
    "messageArea.moreRoomOptions": "More room options",
    "messageArea.messageTimeline": "Message timeline",
    "messageArea.welcomeTo": "Welcome to #",
    "messageArea.thisIsTheBeginningOfThe": "This is the beginning of the #",
    "messageArea.loadingHistory": "Loading older messages",
    "messageArea.room": "room.",
    "messageArea.dmStart":
        "This is the beginning of your direct message history with {name}.",
    "messageArea.newMessages": "New Messages",
    "messageArea.unreadSince":
        "{count, plural, one {# new message since {since}} other {# new messages since {since}}}",
    "messageArea.markAsRead": "Mark as read",
    "messageArea.unreadSinceMany": "{count}+ new messages since {since}",
    "messageArea.unreadMany": "{count}+ new messages",
    "messageArea.messageFromABlockedUser": "Message from a blocked user",
    "messageArea.thisRoomHasBeenUpgraded": "This room has been upgraded",
    "messageArea.goToNewRoom": "Go to new room",
    "messageArea.joinNewRoom": "Join new room",
    "messageArea.jumpToPresent": "Jump to present",
    "messageArea.searchingForMessage": "Searching for message…",
    "messageArea.viewingMessageContext": "Viewing message context",
    "messageArea.returnToLive": "Return to live",
    "messageArea.closePanel": "Close panel",
    "messageArea.someone": "Someone",
    "messageArea.pinnedMessagesCount": "Pinned messages ({count})",

    // src/lib/components/messages/MessageInput.svelte
    "messagesMediaSettings.showJoinEvents": "Show join events",
    "messagesMediaSettings.showJoinEventsDesc":
        "A line in the timeline when someone joins the room.",
    "messagesMediaSettings.hideReadOnlyJoins":
        "Hide joins from people who can't send messages",
    "messagesMediaSettings.hideReadOnlyJoinsDesc":
        "In rooms where only some people can post, only their joins get a line.",
    "messagesMediaSettings.showLeaveEvents": "Show leave events",
    "messagesMediaSettings.showLeaveEventsDesc":
        "A line when someone leaves, is kicked or is banned.",
    "membershipLine.joined": "joined the room",
    "membershipLine.left": "left the room",
    "membershipLine.kicked": "was kicked by {actor}",
    "membershipLine.banned": "was banned by {actor}",
    "membershipLine.reason": "Reason: {reason}",
    "messagesMediaSettings.pingOnReply": "Ping on reply",
    "messagesMediaSettings.pingOnReplyDescription":
        "Replies ping the author. You can change it per reply.",
    "messageInput.pingOn": "@ ON",
    "messageInput.pingOff": "@ OFF",
    "messageInput.pingOnTitle": "Ping the author",
    "messageInput.pingOffTitle": "Don't ping the author",
    "messageInput.replyingTo": "Replying to {replyTargetName}",
    "messageInput.cancelReplyEsc": "Cancel reply (Esc)",
    "messageInput.editingMessage": "Editing message",
    "messageInput.cancelEditEsc": "Cancel edit (Esc)",
    "messageInput.editFailed": "Couldn't save the edit",
    "messageInput.editAttachment": "Edit attachment",
    "messageInput.editAttachment2": "Edit attachment {name}",
    "messageInput.custom": "custom",
    "messageInput.yourEmotes": "Your emotes",
    "messageInput.yourNextMessageWillStartA": "Your next message will start a",
    "messageInput.thread": "thread",
    "messageInput.cancelThreadCreation": "Cancel thread creation",
    "messageInput.favouriteGifs": "Favourite GIFs",
    "messageInput.sendMessage": "Send message",
    "messageInput.isTyping": "{value} is typing…",
    "messageInput.andAreTyping": "{value} and {value2} are typing…",
    "messageInput.andAreTyping2": "{value}, {value2}, and {value3} are typing…",
    "messageInput.severalPeopleAreTyping": "Several people are typing…",
    "messageInput.noPermissionToSend":
        "You do not have permission to send messages here",
    "messageInput.selectARoomToStartChatting":
        "Select a room to start chatting",
    "messageInput.replyInThread": "Reply in thread...",
    "messageInput.replyTo": "Reply to {replyTargetName}...",
    "messageInput.message": "Message {roomName}",
    "messageInput.isNotAValidUser": '"{token}" is not a valid user',
    "messageInput.noRoomSelected": "No room selected",
    "messageInput.isNotInThisRoom": "{userId} is not in this room",
    "messageInput.youDonTHavePermissionTo":
        "You don't have permission to change power levels in this room",
    "messageInput.unhandledCommand": "Unhandled command: /{name}",
    "messageInput.commandFailed": "Command failed",
    "messageInput.failedToSend": "Failed to send",
    "messageInput.unknownCommandEnterAgain":
        "Unknown command: /{unknown}. Press Enter again to send it as a message.",
    "messageInput.unknownCommandTapAgain":
        "Unknown command: /{unknown}. Tap send again to send it as a message.",
    "messageInput.sedNoMessage": "You have no message here to edit",
    "messageInput.sedNoMatch": '"{pattern}" is not in your last message',
    "messageInput.sedEmpty": "That would leave your last message empty",
    "messageInput.sedFailed": "Could not edit your last message",
    "messageInput.sendingAttachments":
        "{count, plural, one {Sending # attachment…} other {Sending # attachments…}}",
    "messageInput.cancelSendingAttachments": "Cancel sending",
    "attachmentSend.failedIn":
        "Attachments to {room} were not sent. They are back in that chat's message box.",

    // src/lib/components/messages/MessageItem.svelte
    "messageItem.viewProfile": "View profile",
    "messageItem.jumpToTheRepliedToMessage": "Jump to the replied-to message:",
    "messageItem.originalMessageNotLoaded": "Original message not loaded",
    "messageItem.originalMessageDeleted": "Original message deleted",
    "messageItem.originalMessageUnavailable": "Original message unavailable",
    "messageItem.replyPreviewSticker": "Sticker",
    "messageItem.forwarded": "Forwarded",
    "messageItem.forwardedFrom": "Forwarded from {name}",
    "messageItem.forwardedEmoteActor": "Sender",
    "messageItem.requestKeys": "Request keys",
    "messageItem.keysRequested": "Keys requested",
    "messageItem.requestKeysHelp":
        "Try again, check your key backup and ask the sender's sessions for this message's key",
    "messageItem.replyPreviewPoll": "Poll",
    "messageItem.replyPreviewImage": "Image",
    "messageItem.replyPreviewVideo": "Video",
    "messageItem.replyPreviewAudio": "Audio",
    "messageItem.replyPreviewFile": "File",
    "messageItem.replyPreviewGallery":
        "{n, plural, one {# attachment} other {# attachments}}",
    "messageItem.galleryLabel":
        "Gallery, {n, plural, one {# item} other {# items}}",
    "messageItem.galleryOpenItem": "Open {name}",
    "messageItem.galleryDownload": "Download {name}",
    "messageItem.galleryEmpty": "Empty gallery",
    "messageItem.edited": "(edited)",
    "messageItem.messageLoading": "Message loading",
    "codeBlock.showMore": "Show more",
    "codeBlock.showLess": "Show less",
    "messageItem.decryptingImage": "Decrypting image...",
    "messageItem.couldnTDecryptImage": "Couldn't decrypt image",
    "messageItem.imageUnavailable": "[Image unavailable]",
    "messageItem.imageLoadFailed": "Couldn't load image",
    "messageItem.largeImage": "Too large to preview.",
    "messageItem.largeImageSize": "{width} × {height} px",
    "messageItem.openLargeImage": "Open anyway",
    "messageItem.spoiler": "Spoiler",
    "messageItem.gifBadge": "GIF",
    "messageItem.gifOpen": "Open GIF",
    "messageItem.revealSpoiler": "Reveal spoiler",
    "messageItem.decryptingVideo": "Decrypting video...",
    "messageItem.couldnTDecryptVideo": "Couldn't decrypt video",
    "messageItem.couldnTDownloadVideo": "Couldn't download video",
    "messageItem.couldnTDownloadImage": "Couldn't download image",
    "messageItem.mediaTooLargeForServer":
        "Too large for your server to fetch ({size}, limit {limit})",
    "messageItem.video": "Video",
    "messageItem.canTBePlayedHere": "Can't be played here",
    "messageItem.playbackFailedClickToRetry":
        "Playback failed · Click to retry",
    "messageItem.clickToPlay": "{videoDuration} · Click to play",
    "messageItem.clickToPlay2": "Click to play",
    "messageItem.audio": "Audio",
    "messageItem.kb": "{toFixed} KB",
    "messageItem.mb": "{toFixed} MB",
    "mediaProgress.ofTotal": "{loaded} of {total}",
    "messageItem.fileAttachment": "File attachment",
    "messageItem.download": "Download",
    "messageItem.openThread": "Open thread",
    "messageItem.failedToSend": "Failed to send.",
    "sendError.blockedByEarlier":
        "Not sent: an earlier message in this room failed, and messages go out in order. Retry or delete the failed one first.",
    "sendError.retryAll": "Retry all",
    "sendError.retryAllFailed":
        "Retrying failed messages did not work. Check your connection and try again.",
    "messageItem.waitingOnEarlier":
        "Not sent: waiting on an earlier failed message.",
    "sendError.blockedByPolicyServer": "Blocked by this room's policy server",
    "sendError.blockedByPolicyServerReason":
        "Blocked by this room's policy server: {reason}",
    "messageItem.retrying": "Retrying…",
    "messageItem.showWhoReadThisMessage": "Show who read this message",
    "messageItem.readThis":
        "{count, plural, one {# person has read this} other {# people have read this}}",
    "messageItem.readBy": "Read by",
    "messageItem.messageActions": "Message actions",
    "messageItem.editMessage": "Edit message",
    "messageItem.delete": "Delete?",
    "messageItem.yesDeleteMessage": "Yes, delete message",
    "messageItem.yes": "Yes",
    "messageItem.noKeepMessage": "No, keep message",
    "messageItem.no": "No",
    "messageItem.deleteMessage": "Delete message",
    "messageItem.unpinMessage": "Unpin message",
    "messageItem.pinMessage": "Pin message",
    "messageItem.addReaction": "Add reaction",
    "messageItem.quickReact": "Quick react",
    "messageItem.reactWith": "React with {emoji}",
    "messageItem.couldnTAddReaction": "Couldn't add the reaction.",
    "messageItem.reply": "Reply",
    "messageItem.replyInThread": "Reply in thread",
    "messageItem.forwardMessage": "Forward message",
    "messageItem.moreActions": "More actions",
    "messageItem.linkCopied": "Link copied!",
    "messageItem.copyMessageLink": "Copy message link",
    "messageItem.linkCopied2": "Link copied",
    "messageItem.couldnTDeleteTheMessage": "Couldn't delete the message",
    "messageItem.couldnTCopyTheMessageLink": "Couldn't copy the message link",
    "messageItem.failedToUnpinMessage": "Failed to unpin message",
    "messageItem.failedToPinMessage": "Failed to pin message",
    "messageItem.couldNotOpenTheMatrixLink": "Could not open the Matrix link",
    "messageItem.viewSource": "View source",

    // src/lib/components/messages/ViewSourceDialog.svelte
    "viewSource.title": "Message source",
    "viewSource.decrypted": "Decrypted event",
    "viewSource.encrypted": "Original (encrypted) event",
    "viewSource.copied": "Copied",

    // src/lib/components/messages/MessageRedactAction.svelte
    "messageRedactAction.removeMessage": "Remove message",
    "messageRedactAction.removeThisMessage": "Remove this message?",
    "messageRedactAction.removing": "Removing…",
    "messageRedactAction.failedToRemoveMessage": "Failed to remove message",

    // src/lib/components/messages/MessageReportAction.svelte
    "messageReportAction.reportMessage": "Report message",
    "messageReportAction.reportSent": "Report sent",
    "messageReportAction.whyAreYouReportingThisMessage":
        "Why are you reporting this message?",
    "messageReportAction.markAsExtremelyOffensive":
        "Mark as extremely offensive",
    "messageReportAction.reporting": "Reporting…",
    "messageReportAction.report": "Report",

    // src/lib/components/layout/MessageSearchPanel.svelte
    "messageSearchPanel.searchMessages": "Search Messages",
    "messageSearchPanel.thisRoom": "This room",
    "messageSearchPanel.thisSpace": "This space",
    "messageSearchPanel.thisSpaceTitle": "Space: {name}",
    "messageSearchPanel.searchForMessagesInSpace":
        "Search for messages in every room of {name}.",
    "messageSearchPanel.allRooms": "All rooms",
    "messageSearchPanel.searchSpace": "Search {name}",
    "messageSearchPanel.searchTryFromOrHasImage":
        "Search (from:, has:, before:, after:, in:)",
    "messageSearchPanel.searchForMessagesInThisRoom":
        "Search for messages in this room.",
    "messageSearchPanel.searchForMessagesAllRooms":
        "Search for messages across all rooms.",
    "messageSearchPanel.dateToday": "Today",
    "messageSearchPanel.dateYesterday": "Yesterday",
    "messageSearchPanel.dateWeekAgo": "7 days ago",
    "messageSearchPanel.dateMonthAgo": "30 days ago",
    "messageSearchPanel.dateThisMonth": "This month",
    "messageSearchPanel.dateThisYear": "This year",
    "messageSearchPanel.noMatchesInTheResultsLoaded":
        "No matches in the results loaded so far.",
    "messageSearchPanel.noResultsFor": 'No results for "{searched}".',
    "messageSearchPanel.searchFailed": "Search failed",
    "messageSearchPanel.jumpFailed":
        "Couldn't find that message on the server.",
    "messageSearchPanel.resultCount":
        "{count, plural, one {# result} other {# results}}",
    "messageSearchPanel.searchingOtherDevice": "Searching another device...",
    "messageSearchPanel.searchedOtherDevice": "Searched on another device",
    "messageSearchPanel.includesOtherDevice":
        "Includes results from another device",
    "messageSearchPanel.noOtherDevice":
        "Local indexing is off and no other verified device answered, so encrypted messages could not be searched.",

    // src/lib/components/settings/MessagesMediaSettings.svelte
    "messagesMediaSettings.messages": "Messages",
    "messagesMediaSettings.writing": "Writing",
    "messagesMediaSettings.previews": "Previews",
    "messagesMediaSettings.viewingMedia": "Viewing media",
    "messagesMediaSettings.sendingMedia": "Sending media",
    "messagesMediaSettings.emojiReactions": "Emoji & reactions",
    "messagesMediaSettings.showMatrixIds": "Show Matrix IDs",
    "messagesMediaSettings.showFullMatrixIdsLikeUser":
        "@user:server instead of display names",
    "messagesMediaSettings.readReceiptAvatars": "Read receipt avatars",
    "messagesMediaSettings.showWhoHasReadEachMessage":
        "Who has read each message. Others still see yours.",
    "messagesMediaSettings.holdToOpenMessageMenu": "Hold to open message menu",
    "messagesMediaSettings.onTouchDevicesOpenAMessage":
        "On touchscreens. When off, a tap opens the menu.",
    "messagesMediaSettings.checkSpelling": "Check spelling",
    "messagesMediaSettings.underlineMisspelledWordsAnd":
        "Also controls keyboard autocorrect on this device",
    "messagesMediaSettings.linkPreviews": "Link previews",
    "messagesMediaSettings.whenOffNoLinkPreviewIs":
        "When off, your homeserver never fetches linked pages",
    "messagesMediaSettings.sendLinkPreviews":
        "Attach link previews to messages I send",
    "messagesMediaSettings.sendLinkPreviewsDescription":
        "In the desktop and Android apps, linked sites see your IP",
    "messagesMediaSettings.autoplayGifVideos": "Autoplay GIF videos",
    "messagesMediaSettings.autoplayGifVideosDescription":
        "When off, tap one to play it",
    "messagesMediaSettings.pauseVideosOffScreen": "Pause videos off-screen",
    "messagesMediaSettings.pauseAPlayingVideoWhenIt":
        "Saves battery. You restart it yourself.",
    "messagesMediaSettings.sendVideosThatStreamFaster":
        "Send videos that stream faster",
    "messagesMediaSettings.rearrangeMp4VideosYouSend":
        "MP4 videos can play while they download. Same quality.",
    "messagesMediaSettings.sendPhotosThatAppearSooner":
        "Send photos that appear sooner",
    "messagesMediaSettings.rewriteJpegPhotosYouSend":
        "JPEG photos sharpen as they load. Same quality.",
    "messagesMediaSettings.removeLocationAndMetadata":
        "Remove location and other metadata from uploads",
    "messagesMediaSettings.stripMetadataDescription":
        "GPS location, camera details and other hidden data",
    "messagesMediaSettings.stripMetadataWarning":
        "Warning: with this off, files you send can leak your personal information, including the location where they were taken.",
    "messagesMediaSettings.hideEmojiCodes": "Hide emoji codes",
    "messagesMediaSettings.hideEmojiCodesDesc":
        "The message box shows only the picture of a custom emoji, not its :code:",
    "messagesMediaSettings.hideRecentEmoji": "Hide recently used emoji section",
    "messagesMediaSettings.hideRecentEmojiDescription":
        "At the top of the emoji picker",
    "messagesMediaSettings.recentEmojiCount": "Recently used emoji shown",
    "messagesMediaSettings.recentEmojiCountDescription":
        "At the top of the emoji picker",
    "messagesMediaSettings.quickReactions": "Quick reactions",
    "messagesMediaSettings.quickReactionsDescription":
        "Recent emoji as one-click reactions in message menus",
    "messagesMediaSettings.quickReactionsOff": "Off",
    "messagesMediaSettings.randomizeFileNames": "Randomize file names",
    "messagesMediaSettings.randomizeFileNamesDescription":
        "Random letters and numbers. Keeps the extension.",
    "messagesMediaSettings.sendGifsAsGifv": "Send GIFs as GIF videos",
    "messagesMediaSettings.sendGifsAsGifvDescription":
        "Much smaller. Some apps show a normal video.",
    "messagesMediaSettings.discordImportTitle":
        "Import favourites from Discord",
    "messagesMediaSettings.discordImportDescription":
        "From the Discord app. Uploaded GIFs need a refresh service.",
    "messagesMediaSettings.discordImportButton": "Import",
    "messagesMediaSettings.discordImportBusy": "Checking links...",
    "messagesMediaSettings.discordImportChecking":
        "Checking links... {done} / {total}",
    "messagesMediaSettings.discordImportSuccess":
        "{added, plural, one {Imported # GIF.} other {Imported # GIFs.}}",
    "messagesMediaSettings.discordImportSkipped":
        "Skipped {discord} uploaded to Discord and {broken} broken links.",
    "messagesMediaSettings.discordImportAllPresent":
        "{count, plural, one {The GIF was already in your favourites.} other {All # GIFs were already in your favourites.}}",
    "messagesMediaSettings.discordImportNotFound":
        "Couldn't find the Discord desktop app's data on this computer.",
    "messagesMediaSettings.discordImportNoneImportable":
        "No GIFs could be imported.",
    "messagesMediaSettings.discordImportFailed":
        "Couldn't import favourites from Discord.",
    "messagesMediaSettings.discordImportCopyFailed":
        "{count, plural, one {Couldn't copy # GIF uploaded to Discord.} other {Couldn't copy # GIFs uploaded to Discord.}}",
    "messagesMediaSettings.discordRefreshServiceTitle":
        "Discord refresh service",
    "messagesMediaSettings.discordRefreshServiceDescription":
        "Links to GIFs uploaded to Discord expire. To import those too, enter the address of a refresh service you run yourself (services/discord-refresh-proxy in Zam's source). The GIFs are then uploaded to your homeserver.",
    "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn":
        "Links to GIFs uploaded to Discord expire. Zam refreshes them through a refresh service and uploads the GIFs to your homeserver. Leave this empty to use the built-in service, or enter the address of one you run yourself (services/discord-refresh-proxy in Zam's source).",
    "messagesMediaSettings.discordRefreshServiceUseOwn":
        "Use my own refresh service",
    "messagesMediaSettings.discordRefreshServiceInvalid":
        "Enter an https:// address (http:// only works for this computer).",
    "messagesMediaSettings.discordRefreshUnreachable":
        "Couldn't reach the Discord refresh service.",
    "messagesMediaSettings.discordRefreshRateLimited":
        "The Discord refresh service is rate limited. Try again later.",
    "messagesMediaSettings.discordRefreshHttpError":
        "The Discord refresh service returned an error ({status}).",
    "messagesMediaSettings.discordRefreshForbidden":
        "The Discord refresh service rejected this app's key.",
    "messagesMediaSettings.discordRefreshBadResponse":
        "The Discord refresh service sent a reply Zam couldn't read.",
    "messagesMediaSettings.defaultTab": "Default tab",
    "messagesMediaSettings.whichTabTheGifPickerOpens":
        "Which tab the GIF picker opens on.",
    "messagesMediaSettings.defaultGifTab": "Default GIF tab",
    "messagesMediaSettings.favourites": "Favourites",
    "midiSoundBank.midi": "MIDI",
    "midiSoundBank.soundBank": "Sound bank",
    "midiSoundBank.theInstrumentSoundsUsedTo":
        "The instrument sounds used to play MIDI attachments.",
    "midiSoundBank.system": "System",
    "midiSoundBank.included": "Included",
    "midiSoundBank.custom": "Custom",
    "midiSoundBank.noSystemSoundBankFound":
        "No system sound bank was found on this device, so the included one is used.",
    "midiSoundBank.chooseFile": "Choose file",
    "midiSoundBank.chooseAnotherFile": "Choose another file",
    "midiSoundBank.saving": "Saving…",
    "midiSoundBank.sf2Sf3OrDlsUpTo":
        "Custom: an SF2, SF3 or DLS file up to 256 MB, kept on this device.",
    "midiSoundBank.useAnSf2Sf3OrDls": "Use an SF2, SF3 or DLS file.",
    "midiSoundBank.thatFileIsEmpty": "That file is empty.",
    "midiSoundBank.fileIsTooLarge": "That file is too large (max 256 MB).",
    "midiSoundBank.notASoundBank": "That file isn't a sound bank.",
    "midiSoundBank.couldNotSave":
        "Couldn't save the sound bank on this device (storage may be full).",

    // src/lib/components/ui/ModalDialog.fixture.svelte
    "modalDialog.fixture.fixtureDialog": "Fixture dialog",

    // src/lib/components/settings/NotificationSettings.svelte
    "pushRoute.title": "Push route",
    "pushRoute.intro":
        "Pushes never carry message text. They carry the ids of the room and the message, the unread count and a random tag for your account. Zam then gets the message from your homeserver. The route decides who else can read them.",
    "pushRoute.auto": "Automatic",
    "pushRoute.autoHint":
        "Direct if your homeserver offers it and it works. Otherwise the push server's own Matrix gateway if it has one, or else the relay.",
    "pushRoute.autoHintBrowser":
        "Direct if your homeserver offers it and it works. Otherwise the relay.",
    "pushRoute.direct": "Direct, encrypted",
    "pushRoute.directHint":
        "Your homeserver → push server → this device. Nobody in between can read them. The push server only sees when a push is sent and how big it is.",
    "pushRoute.directUnsupported":
        "Your homeserver doesn't offer this (MSC4174).",
    "pushRoute.directMixed":
        "Not possible here: your accounts are on different homeservers, and a browser takes pushes from only one sender.",
    "pushRoute.relay": "Relay, encrypted",
    "pushRoute.relayHint":
        "Your homeserver → relay → push server → this device. The relay ({host}) can read them. The push server only sees when a push is sent and how big it is.",
    "pushRoute.gateway": "Matrix gateway, not encrypted",
    "pushRoute.gatewayHint":
        "Your homeserver → gateway → push server → this device. The gateway and the push server can both read them. Some push servers are their own gateway, for the others it is the public {host}.",
    "pushRoute.inUse": "Route in use",
    "pushRoute.encryptedFull":
        "Encrypted. No server in between can read your pushes.",
    "pushRoute.encryptedPartial":
        "Encrypted, but the relay can read your pushes.",
    "pushRoute.encryptedNone":
        "Not encrypted. Every server in between can read your pushes.",
    "pushRoute.hopEncrypted": "Can't read your pushes",
    "pushRoute.hopNotEncrypted": "Can read your pushes",
    "pushRoute.hopServer": "Your homeserver",
    "pushRoute.hopRelay": "Relay",
    "pushRoute.hopGateway": "Matrix gateway",
    "pushRoute.hopPush": "Push server",
    "pushRoute.hopDevice": "This device",
    "pushRoute.seesServer": "Sends the push and knows what is in it",
    "pushRoute.seesDevice": "Opens the push",
    "pushRoute.seesIds": "Sees the ids, the count and the tag",
    "pushRoute.seesSealed": "Sees only when it is sent and how big it is",
    "pushRoute.confirming":
        "Waiting for a test push from your homeserver. This takes up to a minute.",
    "pushRoute.unconfirmed":
        "Your homeserver's test push did not arrive, so you may get no notifications this way. Pick another route.",
    "pushRoute.unconfirmedAuto":
        "Your homeserver offers direct pushes, but its test push did not arrive. Zam uses another route and tries again in a day.",
    "pushRoute.unsupported":
        "This device gets no pushes: they can't be sent this way. Pick another route.",
    "pushRoute.shell":
        "This device gets no pushes: the installed app is too old to decrypt them. Update it or pick another route.",
    "pushRoute.autoHintFcm":
        "Direct if your homeserver offers it and it works. Otherwise the relay. If encrypted pushes don't arrive in time on this device, Google's own.",
    "pushRoute.fcm": "Google (Firebase), not encrypted",
    "pushRoute.fcmHint":
        "Your homeserver → relay → Google → this device. The relay ({host}) and Google can both read them.",
    "pushRoute.slow":
        "The relay doesn't mark its encrypted pushes as urgent, so they may come late while this device sleeps. Pick another route if they do.",
    "pushRoute.slowDirect":
        "Your homeserver doesn't mark direct pushes as urgent, so they may come late while this device sleeps. Automatic uses the relay instead.",
    "pushRoute.lost":
        "The relay's encrypted test push did not arrive, so you may get no notifications this way. Pick another route.",
    "pushRoute.noAddress":
        "Google gave this device no address for encrypted pushes, so it gets none this way. Pick another route.",
    "pushRoute.plain":
        "Encrypted pushes don't arrive in time on this device, so Zam uses Google's own, which are not encrypted. It tries again later.",
    "pushRoute.switchFailed": "Could not change the push route",
    "notificationSettings.thisDevice": "This device",
    "notificationSettings.systemPermission": "System Permission",
    "notificationSettings.pushNotifications": "Push notifications",
    "notificationSettings.permissionIsBlockedInSystemSettings":
        "Permission is blocked in system settings",
    "notificationSettings.notificationsAreNotSupportedHere":
        "Notifications are not supported here",
    "notificationSettings.allowThisAppToSendNotifications":
        "Allow this app to send notifications",
    "notificationSettings.requesting": "Requesting…",
    "notificationSettings.blocked": "Blocked",
    "notificationSettings.unavailable": "Unavailable",
    "notificationSettings.enable": "Enable",
    "notificationSettings.pushService": "Push Service",
    "notificationSettings.test": "Test notification",
    "notificationSettings.testHint":
        "Shows one now, to check that your system lets Zam post them.",
    "notificationSettings.testPopUpsOff":
        "Pop-up notifications are set to None, so messages will not show one.",
    "notificationSettings.testSend": "Send",
    "notificationSettings.testBody": "Notifications from Zam are working.",
    "notificationSettings.testFailed":
        "Your system did not show the notification ({reason}).",
    "notificationSettings.desktopPush": "Notify me while Zam is closed",
    "notificationSettings.desktopPushHint":
        "A push starts Zam in the background to show it, then Zam closes again. Messages go through a UnifiedPush service.",
    "notificationSettings.desktopPushNoDistributor":
        "No UnifiedPush service was found. On KDE, install KUnifiedPush, then choose a push server in System Settings.",
    "notificationSettings.desktopPushActionRequired":
        "Your UnifiedPush service has no push server yet. On KDE, choose one in System Settings, then turn this on again.",
    "notificationSettings.desktopPushFailed":
        "The UnifiedPush service refused the registration. Turn this off and on to try again.",
    "notificationSettings.desktopPushWaiting":
        "Waiting for the UnifiedPush service…",
    "notificationSettings.desktopPushHintWindows":
        "A push starts Zam in the background to show it, then Zam closes again. Pushes go through Microsoft and never carry message text.",
    "notificationSettings.desktopPushActiveWindows":
        "On. Windows starts Zam when a message arrives.",
    "notificationSettings.desktopPushFailedWindows":
        "Windows did not accept the registration. Check your connection, then turn this off and on to try again.",
    "notificationSettings.pushServiceLabel": "Delivered through",
    "notificationSettings.pushServiceDescription":
        "Used while the app is closed. UnifiedPush works without Google.",
    "notificationSettings.pushServiceAutomatic": "Automatic",
    "notificationSettings.pushServiceFcm": "Google (Firebase)",
    "notificationSettings.pushServiceFcmUnavailable":
        "Google (Firebase), unavailable here",
    "notificationSettings.pushServiceUnifiedPush": "UnifiedPush: {label}",
    "notificationSettings.pushServiceNoDistributor":
        "No UnifiedPush distributor is installed. Install one (for example ntfy) to get notifications without Google services.",
    "notificationSettings.pushServiceActiveFcm":
        "Currently using Google (Firebase).",
    "notificationSettings.pushServiceActiveUnifiedPush":
        "Currently using UnifiedPush ({label}).",
    "notificationSettings.pushServiceActiveNone":
        "No push service is active, so notifications only arrive while the app is open.",
    "notificationSettings.pushServiceSwitchFailed":
        "Couldn't switch push service",
    "notificationSettings.sound": "Sound",
    "notificationSettings.notificationSound": "Notification sound",
    "notificationSettings.playASoundForLoudNotifications":
        "Play a sound for loud notifications",
    "notificationSettings.desktopAlerts": "Desktop alerts",
    "notificationSettings.taskbarFlash": "Taskbar flash",
    "notificationSettings.popUps": "Pop-ups",
    "notificationSettings.popUpNotifications": "Pop-up notifications",
    "notificationSettings.whichNotificationsShowASystemPopUp":
        "While Zam is in the background",
    "notificationSettings.multipleDevices": "Multiple Devices",
    "notificationSettings.quietOnMyOtherDevices": "Quiet on my other devices",
    "notificationSettings.whileYouReActivelyUsingOne":
        "Until the device you use has been idle this long",
    "notificationSettings.custom": "Custom…",
    "notificationSettings.customQuietDurationInMinutes":
        "Custom quiet duration, in minutes",
    "notificationSettings.minutesMax":
        "minutes (max {MAX_CUSTOM_GRACE_MINUTES})",
    "notificationSettings.couldnTSaveToYourAccount":
        "Couldn't save to your account - your other devices may keep the old setting. Check your connection and try again.",
    "notificationSettings.retrySavingTheOtherDeviceQuiet":
        "Retry saving the other-device quiet setting",
    "notificationSettings.retrying": "Retrying…",
    "notificationSettings.notificationRules": "Notification Rules",
    "notificationSettings.loudNotifyWithSoundSilentNotify":
        "Loud = notify with sound · Silent = notify without sound · Off = no notification",
    "notificationSettings.ruleLevelLoud": "Loud",
    "notificationSettings.ruleLevelSilent": "Silent",
    "notificationSettings.ruleLevelOff": "Off",
    "notificationSettings.keywordHighlights": "Keyword Highlights",
    "notificationSettings.getNotifiedWhenAMessageContains":
        "Get notified when a message contains a word or phrase. Matching is case-insensitive;",
    "notificationSettings.and": "and",
    "notificationSettings.areWildcards": "are wildcards.",
    "notificationSettings.addAKeyword": "Add a keyword…",
    "notificationSettings.newKeyword": "New keyword",
    "notificationSettings.noKeywordRulesYet": "No keyword rules yet.",
    "notificationSettings.behaviorFor": "Behavior for {pattern}",
    "notificationSettings.enable2": "Enable {pattern}",
    "notificationSettings.loudOnly": "Loud only",
    "notificationSettings.onlyNotificationsThatMakeASound":
        "Only notifications that make a sound",
    "notificationSettings.silentAndLoud": "Silent and loud",
    "notificationSettings.everyNotificationLoudOrSilent":
        "Every notification, loud or silent",
    "notificationSettings.none": "None",
    "notificationSettings.neverAlertOnThisDevice": "Never alert on this device",
    "notificationSettings.couldNotSaveNotificationSetting":
        "Could not save notification setting",
    "notificationSettings.highlightSound": "Highlight + Sound",
    "notificationSettings.notifyWithAHighlightAndSound":
        "Notify with a highlight and sound",
    "notificationSettings.highlight": "Highlight",
    "notificationSettings.notifyWithAHighlight": "Notify with a highlight",
    "notificationSettings.notify": "Notify",
    "notificationSettings.notifyWithoutAHighlight":
        "Notify without a highlight",
    "notificationSettings.failedToAddKeyword": "Failed to add keyword",
    "notificationSettings.failedToUpdateKeyword": "Failed to update keyword",
    "notificationSettings.failedToDeleteKeyword": "Failed to delete keyword",
    "notificationSettings.accountNotificationsOff":
        "Notifications are turned off for this account",
    "notificationSettings.accountNotificationsOffDetail":
        "Off on the server, so no device notifies",
    "notificationSettings.accountNotifications":
        "Notifications for this account",
    "notificationSettings.accountNotificationsDetail": "On all your devices",
    "notificationSettings.thisDeviceNotifications":
        "Notifications on this device",
    "notificationSettings.thisDeviceNotificationsDetail":
        "Pop-ups, sounds and push. Other devices keep notifying.",
    "notificationSettings.couldNotUpdateNotifications":
        "Couldn't update notification settings",
    "notificationSettings.turnOn": "Turn on",
    "notificationSettings.couldNotTurnOnNotifications":
        "Couldn't turn notifications on",
    "notificationSettings.iosPushTitle": "iOS push notifications",
    "notificationSettings.iosPushModeLabel": "Push relay",
    "notificationSettings.iosPushModeDescription":
        "Sideloaded iOS builds receive notifications through an external relay app or the companion web app.",
    "notificationSettings.iosPushModeOff": "Off",
    "notificationSettings.iosPushModeBark":
        "Bark (Recommended for call ringing)",
    "notificationSettings.iosPushModeNtfy": "ntfy",
    "notificationSettings.iosPushModePwa":
        "Companion Push PWA (zam.crafty.moe/apns_pwa)",
    "notificationSettings.iosPushBarkUrlLabel": "Bark push URL",
    "notificationSettings.iosPushBarkUrlPlaceholder":
        "https://api.day.app/your_device_key",
    "notificationSettings.iosPushBarkUrlHint":
        "Install Bark from the App Store, then paste your Bark server URL and device key here.",
    "notificationSettings.iosPushNtfyUrlLabel": "ntfy topic URL",
    "notificationSettings.iosPushNtfyUrlPlaceholder":
        "https://ntfy.sh/your-secret-topic",
    "notificationSettings.iosPushNtfyUrlHint":
        "Install ntfy from the App Store, subscribe to a hard-to-guess topic, and paste its full URL here.",
    "notificationSettings.iosPushNtfyTokenLabel": "Access token (optional)",
    "notificationSettings.iosPushNtfyTokenPlaceholder": "tk_...",
    "notificationSettings.iosPushSave": "Save & register",
    "notificationSettings.iosPushSaving": "Saving...",
    "notificationSettings.iosPushSaved": "Push relay registered.",
    "notificationSettings.iosPushInvalidBarkUrl":
        "Enter a valid https:// Bark URL including your device key.",
    "notificationSettings.iosPushInvalidNtfyUrl":
        "Enter a valid https:// ntfy topic URL.",
    "notificationSettings.iosPushInvalidNtfyToken":
        "Access token cannot contain line breaks.",
    "notificationSettings.iosPushSendUnencryptedLabel":
        "Send unencrypted message details through push relay",
    "notificationSettings.iosPushSendUnencryptedDescription":
        "Names and unencrypted text go through the gateway",
    "notificationSettings.iosPushSendUnencryptedWarning":
        'Privacy warning: Turning this on sends sender names, room names, and message text from unencrypted rooms through the Sygnal push gateway, Bark/ntfy, and Apple APNs. Encrypted rooms still only expose sender and room metadata and display "Encrypted message". Leave this off to keep pushes event-ID only.',
    "notificationSettings.iosPushPwaDescription":
        "Receive full end-to-end encrypted notifications with sender and message previews via Web Push. Open this link in Safari, tap Share then Add to Home Screen, then open Zam Push from your Home Screen to sign in, verify encryption, and enable push.",
    "notificationSettings.iosPushPwaOpenSafari": "Open setup link",
    "notificationSettings.iosPushPwaCopyLink": "Copy link",
    "notificationSettings.iosPushPwaCopied": "Link copied",
    "notificationSettings.iosPushActiveBark": "Active: Bark relay registered.",
    "notificationSettings.iosPushActiveNtfy": "Active: ntfy relay registered.",
    "notificationSettings.iosPushActivePwa":
        "Active: managed by the Companion Push PWA.",
    "notificationSettings.iosPushActiveOff":
        "Push notifications are turned off on this iOS device.",
    "notificationSettings.iosPushCustomHostWarning":
        "The default Zam relay only forwards to bark.crafty.moe, api.day.app, and ntfy.sh. Custom hosts require a self-hosted relay with allow_arbitrary_hosts enabled, or delivery will fail silently.",
    "notificationSettings.iosPushPwaRefresh": "Refresh status",
    "notificationSettings.iosPushPwaChecking": "Checking...",
    "notificationSettings.iosPushPwaStep1":
        "Open the setup link in Safari, tap Share, and choose Add to Home Screen.",
    "notificationSettings.iosPushPwaStep2Connected":
        "Zam Push connected ({deviceId}).",
    "notificationSettings.iosPushPwaStep2Waiting":
        "Waiting for you to sign in to Zam Push on your Home Screen.",
    "notificationSettings.iosPushPwaStep3Pending":
        "Verify Zam Push after signing in so it can decrypt message previews.",
    "notificationSettings.iosPushPwaStep3Verified":
        "Zam Push device verified for encrypted messages.",
    "notificationSettings.iosPushPwaStep3Unverified":
        "Verify this Zam Push device to decrypt message previews.",
    "notificationSettings.iosPushPwaVerifyButton": "Verify device",

    // src/lib/components/layout/NotificationsPanel.svelte
    "notificationsPanel.clearAll": "Clear all",
    "notificationsPanel.couldNotRefreshServerNotificationsTap":
        "Could not refresh server notifications. Tap to retry.",
    "notificationsPanel.noNotifications": "No notifications.",
    "notificationsPanel.jumpToMessage": "Jump to message:",
    "notificationsPanel.message": "(message)",
    "notificationsPanel.invitedYouTo": "Invited you to {roomName}",
    "notificationsPanel.unread": "Unread",

    // src/lib/components/messages/OutboxStrip.svelte
    "outboxStrip.queued": "Queued",
    "outboxStrip.sending": "Sending…",
    "outboxStrip.failed": "Failed",
    "outboxStrip.sendNow": "Send now",

    // src/lib/components/layout/OwnStatusEditor.svelte
    "ownStatusEditor.pickAStatusEmoji": "Pick a status emoji",
    "ownStatusEditor.whatSHappening": "What's happening?",
    "ownStatusEditor.statusText": "Status text",
    "ownStatusEditor.clearStatus": "Clear status",
    "ownStatusEditor.couldNotSaveStatus": "Could not save status",

    // src/lib/components/layout/PinnedMessagesPanel.svelte
    "pinnedMessagesPanel.pinnedMessages": "Pinned Messages",
    "pinnedMessagesPanel.noPinnedMessages": "No pinned messages.",
    "pinnedMessagesPanel.jump": "Jump",
    "pinnedMessagesPanel.unpin": "Unpin",

    // src/lib/components/plugins/PluginPopoverHost.svelte
    "pluginPopoverHost.plugin": "Plugin",

    // src/lib/components/settings/PluginSettingsForm.svelte
    "pluginSettingsForm.backToPlugins": "Back to plugins",
    "pluginSettingsForm.settings": "{pluginName} settings",
    "pluginSettingsForm.thisPluginHasNoSettings":
        "This plugin has no settings.",
    "pluginSettingsForm.moveUp": "Move up",
    "pluginSettingsForm.moveDown": "Move down",
    "pluginSettingsForm.removeRow": "Remove row",

    // src/lib/components/settings/PluginsSettings.svelte
    "pluginsSettings.tabPlugins": "Plugins",
    "pluginsSettings.tabThemes": "Themes",
    "pluginsSettings.tabWidgets": "Widgets",
    "pluginsSettings.noThemesInThisRepoYet": "This repo has no themes yet.",
    "pluginsSettings.noWidgetsInThisRepoYet": "This repo has no widgets yet.",
    "pluginsSettings.noRoomsToAddWidget":
        "You can't add widgets to any room you have joined.",
    "pluginsSettings.addWidgetToRoom": "Room for {name}",
    "pluginsSettings.chooseRoom": "Choose a room",
    "pluginsSettings.addToRoom": "Add to room",
    "pluginsSettings.widgetAdded": "Added {name} to the room.",
    "pluginsSettings.widgetAddFailed": "Couldn't add the widget.",
    "widgets.repos.title": "From repositories",
    "widgets.repos.loading": "Loading widgets...",
    "widgets.repos.empty": "No widgets in your plugin repositories.",
    "widgets.repos.addFailed": "Couldn't add the widget.",
    "widgetRepo.indexFetchFailed":
        "Couldn't read the repository index (HTTP {status}).",
    "widgetRepo.notFound": "That widget is no longer in the repository.",
    "widgetRepo.fetchFailed": "Couldn't download the widget (HTTP {status}).",
    "widgetRepo.sizeMismatch":
        "The downloaded file doesn't match the repository index.",
    "widgetRepo.checksumMismatch":
        "The downloaded file doesn't match its published checksum.",
    "widgetLaunch.open": "Open widget",
    "widgetLaunch.notInRoom":
        "This room doesn't have the widget this message opens.",
    "widgetLaunch.notInRepos":
        "This room doesn't have the widget this message opens, and it isn't in your plugin repositories.",
    "widgetLaunch.addTitle": "Add {name}?",
    "widgetLaunch.addBody":
        "This message opens the {name} widget, which this room doesn't have. Add it from {repo}? Everyone in the room will see it.",
    "widgetLaunch.add": "Add and open",
    "widgetLaunch.adding": "Adding...",
    "widgetLaunch.addFailed": "Couldn't add the widget.",
    "pluginsSettings.back": "← Back",
    "pluginsSettings.syncYourEnabledPluginsSettingsTo":
        "Sync your enabled plugins + settings to your Matrix account (per-device otherwise). Pulling shows what will change before anything runs.",
    "pluginsSettings.pushToAccount": "Push to account",
    "pluginsSettings.pullFromAccount": "Pull from account",
    "pluginsSettings.thisPullWill": "This pull will:",
    "pluginsSettings.addRepos": "Add repos: {join}",
    "pluginsSettings.installFromRepos": "Install from their repos: {join}",
    "pluginsSettings.couldNotInstall":
        "Applied, but these plugins could not be installed: {join}",
    "pluginsSettings.enable": "Enable: {join}",
    "pluginsSettings.disable": "Disable: {join}",
    "pluginsSettings.updateSettingsFor": "Update settings for: {join}",
    "pluginsSettings.setAutoUpdate": "Set auto-update: {value}",
    "pluginsSettings.setPerPluginAutoUpdate":
        "Set per-plugin auto-update: {join}",
    "pluginsSettings.notInstalledOnThisDeviceInstall":
        "Not installed on this device (install from Browse, then pull again): {join}",
    "pluginsSettings.nothingToChangeAlreadyInSync":
        "Nothing to change; already in sync.",
    "pluginsSettings.apply": "Apply",
    "pluginsSettings.installed": "Installed",
    "pluginsSettings.noPluginsInstalled": "No plugins installed.",
    "pluginsSettings.needsUpdate": "Needs update",
    "pluginsSettings.updateToV": "Update to v{value}",
    "pluginsSettings.updating": "Updating...",
    "pluginsSettings.update": "Update",
    "pluginsSettings.pluginSettings": "Plugin settings",
    "pluginsSettings.enable2": "Enable {name}",
    "pluginsSettings.working": "Working...",
    "pluginsSettings.autoUpdateThisPlugin": "Auto-update this plugin",
    "pluginsSettings.autoDefault": "Default ({value})",
    "pluginsSettings.autoOn": "On",
    "pluginsSettings.autoOff": "Off",
    "pluginsSettings.confirmRemove": "Confirm remove {name}",
    "pluginsSettings.removePlugin": "Remove plugin",
    "pluginsSettings.remove": "Remove {name}",
    "pluginsSettings.browse": "Browse",
    "pluginsSettings.noPluginsInThisRepoYet": "No plugins in this repo yet.",
    "pluginsSettings.install": "Install",
    "pluginsSettings.repos": "Repos",
    "pluginsSettings.official": "Official",
    "pluginsSettings.fromServer": "Installed by this server",
    "pluginsSettings.localFolder": "Local folder",
    "pluginsSettings.loadFromFolder": "Load a plugin from a folder",
    "pluginsSettings.loadFromFolderHint":
        "For developing a plugin: pick the folder with its manifest.json and bundle, or a repo folder holding several such plugin folders. Zam keeps a copy and runs it like any plugin; use Reload after you rebuild. It runs full-trust code, so only load folders you wrote or trust.",
    "pluginsSettings.chooseFolder": "Choose folder",
    "pluginsSettings.reload": "Reload",
    "pluginsSettings.reloading": "Reloading…",
    "pluginsSettings.reloadFromFolder": "Reload from folder",
    "pluginsSettings.removeRepo": "Remove repo",
    "pluginsSettings.addARepo": "Add a repo",
    "pluginsSettings.thirdPartyReposRunFullTrust":
        "Third-party repos run full-trust code with full access to your account and messages. Only add repos you trust.",
    "pluginsSettings.ownerRepoOrGithubUrl": "owner/repo or GitHub URL",
    "pluginsSettings.repoHost": "Repo host",
    "pluginsSettings.repoHostGithub": "GitHub",
    "pluginsSettings.repoHostCustom": "Custom",
    "pluginsSettings.customRepoUrl": "https://git.example.com/owner/repo",
    "pluginsSettings.customRepoHint":
        "A repo on a Forgejo or Gitea server. The server must allow cross-origin requests (CORS).",
    "pluginsSettings.customRepoUnreachable":
        "Couldn't reach {host}. Check that it is online and allows cross-origin requests (CORS).",
    "pluginsSettings.addRepo": "Add repo",
    "pluginsSettings.syncPlugins": "Sync plugins",
    "pluginsSettings.disableAllPlugins": "Disable all plugins",
    "pluginsSettings.autoUpdatePlugins": "Auto-update plugins",
    "pluginsSettings.automaticallyPullNewerVersionsOfRepo":
        "Automatically pull newer versions of repo plugins.",
    "pluginsSettings.pushedYourPluginSetToYour":
        "Pushed your plugin set to your account.",
    "pluginsSettings.pushFailed": "Push failed.",
    "pluginsSettings.pullFailed": "Pull failed.",
    "pluginsSettings.appliedTheSyncedPluginSet":
        "Applied the synced plugin set.",
    "pluginsSettings.updateFailed": "Update failed.",
    "pluginsSettings.couldnTRemovePlugin": "Couldn't remove plugin: {message}",
    "pluginsSettings.couldnTRemovePlugin2": "Couldn't remove plugin.",
    "pluginsSettings.cannotAddThisRepo": "Cannot add this repo.",
    "pluginsSettings.noIndexJson": "No index.json ({status})",
    "pluginsSettings.installFailed": "Install failed.",

    // src/lib/components/messages/PollBody.svelte
    "pollBody.finalResults": "Final results",
    "pollBody.resultsAreRevealedWhenThePoll":
        "Results are revealed when the poll ends",
    "pollBody.chooseUpTo": "· choose up to {maxSelections}",
    "pollBody.selected": "selected",
    "pollBody.submitting": "Submitting…",
    "pollBody.submitVote": "Submit vote",
    "pollBody.closeThisPoll": "Close this poll?",
    "pollBody.closing": "Closing…",
    "pollBody.closePoll": "Close poll",
    "pollBody.pollUnsupportedFormat": "[Poll - unsupported format]",
    "pollBody.failedToSubmitVote": "Failed to submit vote",
    "pollBody.failedToClosePoll": "Failed to close poll",
    "pollBody.voteCount": "{count, plural, one {# vote} other {# votes}}",

    // src/lib/components/ui/Portal.fixture.svelte
    "portal.fixture.hello": "hello",

    // src/lib/components/settings/PrivacySafetySettings.svelte
    "privacySafetySettings.privacy": "Privacy",
    "privacySafetySettings.privateReadReceipts": "Private read receipts",
    "privacySafetySettings.editHistory": "Edit history",
    "privacySafetySettings.editHistoryFull": "Keep full history",
    "privacySafetySettings.editHistoryLatest": "Keep only the latest edit",
    "privacySafetySettings.editHistoryHidden": "Hide the original too",
    "privacySafetySettings.editHistoryFullHint":
        "Earlier versions of an edited message stay visible.",
    "privacySafetySettings.editHistoryLatestHint":
        "Earlier versions are deleted after each edit.",
    "privacySafetySettings.editHistoryHiddenHint":
        'Sends a "_" placeholder first, then edits in the real text. Other apps show every message as edited, and their notifications may show "_".',
    "hiddenHistory.editFailed":
        "A message's text could not be sent, so the message was removed.",
    "hiddenHistory.copyText": "Copy text",
    "privacySafetySettings.sendTypingIndicators": "Send typing indicators",
    "privacySafetySettings.indexEncryptedRooms":
        "Index encrypted rooms on this device",
    "privacySafetySettings.indexEncryptedRoomsHint":
        "Makes them searchable. Turning it off deletes the copy.",
    "privacySafetySettings.pauseIndexOnMetered":
        "Pause background indexing on metered connections",
    "privacySafetySettings.pauseIndexOnMeteredHint":
        "Waits for Wi-Fi on mobile data or Data Saver",
    "privacySafetySettings.backgroundHistoryPrefetch":
        "Download room history in the background",
    "privacySafetySettings.backgroundHistoryPrefetchHint":
        "Search finishes sooner. On Android, only while charging.",
    "privacySafetySettings.letOthersInARoomSee":
        "Others in the room see when you type",
    "privacySafetySettings.hideYourReadReceiptsFromOther":
        "Others can't see how far you've read. Rooms can override it.",
    "privacySafetySettings.streamerMode": "Streamer mode",
    "privacySafetySettings.streamerModeHint":
        "Blurs names, pictures and account details on this device",
    "privacySafetySettings.hideFromCapture": "Hide Zam from screen capture",
    "privacySafetySettings.hideFromCaptureHint":
        "From screenshots and shares, yours too. Not from every macOS app.",
    "privacySafetySettings.hideMessageTextInNotifications":
        "Hide message text in notifications",
    "privacySafetySettings.notificationsOnThisDeviceSayWho":
        "Shows only the sender and room, on this device",
    "privacySafetySettings.gifPickerMedia": "GIF picker media",
    "privacySafetySettings.gifPickerMediaHint":
        '"Direct" loads from the GIF sites, which see your IP',
    "privacySafetySettings.gifPickerDirect": "Direct",
    "privacySafetySettings.gifPickerDirectTitle":
        "Load favourite GIFs straight from Tenor, GIPHY and KLIPY",
    "privacySafetySettings.gifPickerHomeserver": "Homeserver",
    "privacySafetySettings.gifPickerHomeserverTitle":
        "Only load the copy saved with each favourite",
    "privacySafetySettings.linkPreviewMedia": "Link preview media",
    "privacySafetySettings.previewImagesAndVideosUsuallyCome":
        '"All" also loads from other sites, which see your IP',
    "privacySafetySettings.blockedUsers": "Blocked users",
    "privacySafetySettings.hiddenStickerSenders": "Hidden sticker senders",
    "privacySafetySettings.all": "All",
    "privacySafetySettings.loadPreviewMediaFromWhereverIt":
        "Also load YouTube, X/Twitter, Bluesky, Instagram, TikTok and GIF embeds straight from those sites",
    "privacySafetySettings.homeserverOnly": "Homeserver only",
    "privacySafetySettings.onlyLoadPreviewMediaYourOwn":
        "Only load preview media your own homeserver serves",
    "privacySafetySettings.off": "Off",
    "privacySafetySettings.neverLoadPreviewMediaAutomatically":
        "Never load preview media automatically",

    // src/lib/components/settings/ProfileFieldsEditor.svelte
    "profileFieldsEditor.moreAboutYou": "More about you",
    "profileFieldsEditor.cardPreview": "Card preview",
    "profileFieldsEditor.banner": "Banner",
    "profileFieldsEditor.yourBanner": "Your banner",
    "profileFieldsEditor.changeBanner": "Change banner",
    "profileFieldsEditor.showWhenIAmInA": "Show when I am in a call",
    "profileFieldsEditor.addsInACallToYour":
        'Adds "In a call" to your profile during calls',
    "profileFieldsEditor.pronouns": "Pronouns",
    "profileFieldsEditor.pronounsPlaceholder": "he/him, she/her, they/them",
    "profileFieldsEditor.separateWithCommasMostPreferredFirst":
        "Separate with commas, most preferred first.",
    "profileFieldsEditor.status": "Status",
    "profileFieldsEditor.statusEmoji": "Status emoji",
    "profileFieldsEditor.pickAStatusEmoji": "Pick a status emoji",
    "profileFieldsEditor.onHolidayUntilThe23rd": "On holiday until the 23rd",
    "profileFieldsEditor.statusText": "Status text",
    "profileFieldsEditor.bio": "Bio",
    "profileFieldsEditor.tellPeopleAboutYourself": "Tell people about yourself",
    "profileFieldsEditor.timezone": "Timezone",
    "profileFieldsEditor.timezoneRegion": "Timezone region",
    "profileFieldsEditor.notSet": "Not set",
    "profileFieldsEditor.timezoneCity": "Timezone city",
    "profileFieldsEditor.chooseACity": "Choose a city",
    "profileFieldsEditor.europeLondon": "Europe/London",
    "profileFieldsEditor.useMine": "Use mine",
    "profileFieldsEditor.usernameColour": "Username colour",
    "profileFieldsEditor.usernameColourOnDarkThemes":
        "Username colour on dark themes",
    "profileFieldsEditor.darkThemes": "dark themes",
    "profileFieldsEditor.usernameColourOnLightThemes":
        "Username colour on light themes",
    "profileFieldsEditor.lightThemes": "light themes",
    "profileFieldsEditor.resetToDefault": "Reset to default",
    "profileFieldsEditor.chooseAColour": "Choose a colour",
    "profileFieldsEditor.oneColourForDarkThemesAnd":
        "One colour for dark themes and one for light, so your name stays readable either way.",
    "profileFieldsEditor.links": "Links",
    "profileFieldsEditor.label": "Label",
    "profileFieldsEditor.linkLabel": "Link label",
    "profileFieldsEditor.httpsExampleOrg": "https://example.org",
    "profileFieldsEditor.linkAddress": "Link address",
    "profileFieldsEditor.removeLink": "Remove link",
    "profileFieldsEditor.addLink": "Add link",
    "profileFieldsEditor.saved": "Saved",
    "profileFieldsEditor.useATimezoneNameLikeEurope":
        "Use a timezone name like Europe/London.",
    "profileFieldsEditor.chooseACity2": "Choose a city.",
    "profileFieldsEditor.bannerUploadFailed": "Banner upload failed",
    "profileFieldsEditor.failedToSaveProfileFields":
        "Failed to save profile fields",

    // src/lib/components/layout/ProfileFooter.svelte
    "profileFooter.dismiss": "Dismiss",
    "profileFooter.switchAccounts": "Switch accounts",
    "profileFooter.unknown": "Unknown",

    // src/lib/components/settings/PushDiagnostics.svelte
    "pushDiagnostics.pushGateway": "Push Gateway",
    "pushDiagnostics.notificationRelay": "Notification relay",
    "pushDiagnostics.pushNotificationsAreRelayedThroughThis":
        "Push notifications are relayed through this gateway. It can see which rooms and senders notify you, but never your message text.",
    "pushDiagnostics.warningYourHomeserverIsRoutingThis":
        "Warning: your homeserver is routing this device's push notifications to a different gateway ({join}). That gateway, not the one above, sees your notification metadata.",
    "pushDiagnostics.verifiedYourHomeserverRoutesNotificationsTo":
        "Verified: your homeserver routes notifications to this gateway.",
    "pushDiagnostics.noPushNotificationsAreRegisteredOn":
        "No push notifications are registered on this account yet.",

    // src/lib/components/ui/QrCodeImage.svelte
    "qrCodeImage.couldNotRenderTheVerificationCode":
        "Could not render the verification code.",
    "qrCodeImage.qrCodeForDeviceVerification":
        "QR code for device verification",

    // src/lib/components/layout/QuickActions.svelte
    "quickActions.newDm": "New DM",
    "quickActions.createRoomInSpace": "Create room in space",
    "quickActions.createNewRoom": "Create new room",
    "quickActions.createNewSpace": "Create new space",
    "quickActions.joinRoomByAddress": "Join room by address",
    "quickActions.createARoom": "Create a room",
    "quickActions.createASpace": "Create a space",
    "quickActions.newDirectMessage": "New direct message",
    "quickActions.joinARoom": "Join a room",
    "quickActions.spaceName": "Space name",
    "quickActions.roomName": "Room name",
    "quickActions.mySpace": "My Space",
    "quickActions.optional": "(optional)",
    "quickActions.additionalCreators": "Additional creators (room v12)",
    "quickActions.additionalCreatorsHint":
        "Other users who become creators of the new room alongside you. In room v12, creator power can't be taken away.",
    "quickActions.starterRooms": "Add a text room and a voice room",
    "quickActions.starterRoomsHint":
        "Anyone you invite to the space can join them.",
    "quickActions.starterTextName": "general",
    "quickActions.starterVoiceName": "Voice",
    "quickActions.whatSThisSpaceAbout": "What's this space about?",
    "quickActions.whatSThisRoomAbout": "What's this room about?",
    "quickActions.opensStraightIntoACallMessages":
        "Opens straight into a call. Messages still work.",
    "quickActions.enableEncryption": "Enable encryption",
    "quickActions.canTBeTurnedOffLater": "Can't be turned off later.",
    "quickActions.findSomeoneToMessage": "Find someone to message…",
    "quickActions.encryptThisDm": "Encrypt this DM",
    "quickActions.openTheDm": "Open the DM",
    "quickActions.roomAddressOrId": "Room address or ID",
    "quickActions.roomServerCom": "#room:server.com",
    "quickActions.requestSentYouLlBeAble":
        "Request sent - you'll be able to join once someone lets you in.",
    "quickActions.youCanTJoinThisRoom":
        "You can't join this room directly, but you can request to join it.",
    "quickActions.requestToJoin": "Request to join",
    "quickActions.create": "Create",
    "quickActions.somethingWentWrong": "Something went wrong",
    "quickActions.enterARoomAddressRoomServer":
        "Enter a room address (#room:server.com) or room ID (!id:server.com)",
    "quickActions.couldNotSendTheJoinRequest":
        "Could not send the join request",

    // src/lib/stores/joins.svelte.ts, PendingJoins.svelte and the Join dialog
    "joins.lookingUp": "Looking up address…",
    "joins.notFound": "No room found at this address",
    "joins.space": "Space",
    "joins.memberCount":
        "{count, plural, one {{formatted} member} other {{formatted} members}}",
    "joins.alreadyJoined": "You're already in this room",
    "joins.open": "Open",
    "joins.hintSlow":
        "{name} has {count} members and your server isn't in it yet. Joining can take several minutes.",
    "joins.hintMaybe":
        "Large room. If your server isn't in it yet, joining can take several minutes.",
    "joins.phaseJoining": "Joining…",
    "joins.phaseLoading": "Loading room…",
    "joins.closeHint":
        "You can close this. The join keeps going and shows in your room list.",
    "joins.continueInBackground": "Continue in background",
    "joins.tryAgain": "Try again",
    "joins.joined": "Joined {name}",
    "joins.timedOut":
        "Your server stopped the join after {elapsed}. Large rooms can take longer than your server allows. Try again.",
    "joins.timedOutShort": "Stopped by your server after {elapsed}",
    "joins.failed": "Couldn't join this room",
    "joins.section": "Joining",
    "joins.dismiss": "Dismiss",

    // src/lib/components/messages/ReactionsViewer.svelte
    "reactionsViewer.title": "Reactions",
    "reactionsViewer.count":
        "{count, plural, one {# reaction} other {# reactions}}",
    "reactionsViewer.empty": "No reactions on this message.",
    "reactionsViewer.removeYours": "Remove your reaction",
    "reactionsViewer.sending": "sending…",
    "reactionsViewer.couldNotRemove": "Could not remove your reaction.",
    // src/lib/components/messages/ReactorPopover.svelte
    "reactorPopover.more": "+{overflow} more",
    "reactorPopover.reactedWith": "Reacted with {label}",
    "reactorPopover.userList": "User list",

    // src/lib/components/messages/RenameAttachmentDialog.svelte
    "renameAttachmentDialog.editAttachment": "Edit attachment",
    "renameAttachmentDialog.filename": "Filename",
    "renameAttachmentDialog.playAsGif": "Play as GIF",
    "renameAttachmentDialog.playAsGifHint":
        "Plays on a loop with no sound, like a GIF.",
    "renameAttachmentDialog.markSpoiler": "Mark as spoiler",
    "renameAttachmentDialog.markSpoilerHint":
        "Hides the image behind a cover until someone clicks it.",
    "renameThreadDialog.nameThread": "Name thread",
    "renameThreadDialog.renameThread": "Rename thread",
    "renameThreadDialog.threadName": "Thread name",
    "renameThreadDialog.everyoneInTheRoomSeesIt":
        "Everyone in the room sees this name in Zam. Other Matrix apps don't show it.",
    "renameThreadDialog.removeName": "Remove name",
    "renameThreadDialog.couldNotSaveTheName": "Could not save the name",

    // src/lib/components/layout/RoomDirectory.svelte
    "roomDirectory.exploreRooms": "Explore rooms",
    "roomDirectory.onYourHomeserver": "on your homeserver",
    "roomDirectory.publicRooms": "Public rooms {value}",
    "roomDirectory.rooms": "· ~{totalEstimate} rooms",
    "roomDirectory.searchRooms": "Search rooms…",
    "roomDirectory.serverOptional": "Server (optional)",
    "roomDirectory.search": "Search",
    "roomDirectory.changeServer": "Change server",
    "roomDirectory.joined": "Joined",
    "roomDirectory.noRoomsFound": "No rooms found.",
    "roomDirectory.space": "Space",
    "roomDirectory.open": "Open",
    "roomDirectory.knockOnly": "Knock only",
    "roomDirectory.requestToJoin": "Request to join",
    "roomDirectory.requested": "Requested",
    "roomDirectory.somethingWentWrong": "Something went wrong",

    // src/lib/components/layout/RoomInfoBody.svelte
    "roomInfo.policiesTitle": "Room policies",
    "roomInfo.policyServer": "Policy server: {server}",
    "roomInfo.aclBlocked": "Blocked servers: {servers}",
    "roomInfo.aclOnly": "Only these servers: {servers}",
    "roomInfo.aclNoneAllowed": "No servers are allowed",
    "roomInfo.aclIpBlocked": "IP address servers blocked",

    // src/lib/components/layout/RoomHeaderOverflowMenu.svelte
    "roomHeaderOverflowMenu.moreRoomOptions": "More room options",
    "roomHeaderOverflowMenu.unread": "unread",
    "roomHeaderOverflowMenu.badgeThreads":
        "{count, plural, one {{badge} unread mention} other {{badge} unread mentions}}",
    "roomHeaderOverflowMenu.badgePinned":
        "{count, plural, one {{badge} pinned message} other {{badge} pinned messages}}",
    "roomHeaderOverflowMenu.badgeNotifications":
        "{count, plural, one {{badge} unread notification} other {{badge} unread notifications}}",
    "roomHeaderOverflowMenu.badgeMedia":
        "{count, plural, one {{badge} item} other {{badge} items}}",
    "roomHeaderOverflowMenu.badgeMembers":
        "{count, plural, one {{badge} member} other {{badge} members}}",

    // src/lib/components/layout/RoomList.svelte
    "roomList.doneReordering": "Done reordering",
    "roomList.reorderRooms": "Reorder rooms",
    "roomList.spaceSettings": "Space Settings",
    "roomList.sortDmsBy": "Sort DMs by",
    "roomList.dmSortRecent": "Latest message",
    "roomList.dmSortUnread": "Unread first",
    "roomList.dmSortOnline": "Online first",
    "roomList.dmSortName": "Name (A–Z)",
    "roomList.sortRoomsBy": "Sort rooms by",
    "roomList.sortRooms": "Sort rooms",
    "roomList.sortDms": "Sort direct messages",
    "roomList.roomSortManual": "Default order",
    "roomList.roomSortRecent": "Latest message",
    "roomList.roomSortUnread": "Unread first",
    "roomList.roomSortMentions": "Mentions first",
    "roomList.roomSortName": "Name (A–Z)",
    "roomList.roomSortCreatedOldest": "Date created (oldest first)",
    "roomList.roomSortCreatedNewest": "Date created (newest first)",
    "roomList.searchMessages": "Search Messages",
    "roomList.pendingInvites": "Pending Invites",
    "roomList.wantsToMessageYou": "Wants to message you",
    "roomList.showAllInvites": "Show all {count} invites",
    "roomList.inVoice": "{name} - in voice",
    "roomList.orderValue": "Order value",
    "roomList.roomSettings": "Room settings",
    "roomList.favourites": "Favourites",
    "roomList.channels": "Rooms",
    "roomList.rooms": "Rooms",
    "roomList.lowPriority": "Low Priority",
    "roomList.browseRooms": "Browse Rooms",
    "roomList.members": "{numMembers} members",
    "roomList.requested": "Requested",
    "roomList.cancelRequest": "Cancel request",
    "roomList.youCanTJoinThisRoom":
        "You can't join this room directly - request to join instead?",
    "roomList.notNow": "Not now",
    "roomList.requestToJoin": "Request to join",
    "roomList.muted": "Muted",
    "roomList.directMessages": "Direct Messages",
    "roomList.previewYou": "You: {text}",
    "roomList.search": "Search rooms",
    "roomList.oldRooms": "Old rooms",
    "roomList.filterPlaceholder": "Find a room",
    "roomList.filterNoMatches": "No rooms match",
    "roomList.filterClear": "Clear",
    "roomList.previewSender": "{name}: {text}",
    "roomList.conversations": "Conversations",
    "roomList.noRoomsYet": "No rooms yet",
    "roomList.emptyCategory": "No rooms",
    "roomList.copyRoomLink": "Copy Room Link",
    "roomList.markAsRead": "Mark as Read",
    "roomList.markAsUnread": "Mark as Unread",
    "roomList.addToSpace": "Add to Space",
    "roomList.clickAgainToLeave": "Click again to leave",
    "roomList.clickAgainToLeaveLastMember":
        "You're the only member, so no one can join after you leave. Click again to leave",
    "roomList.leaveRoom": "Leave Room",
    "roomList.couldNotSendTheJoinRequest": "Could not send the join request",
    "roomList.orderMustBeBetween0And":
        "Order must be between 0 and 1 - used {value} instead.",
    "roomList.failedToSetOrder": "Failed to set order",

    // src/lib/components/layout/RoomMediaPanel.svelte
    "roomMediaPanel.jumpToMessage": "Jump to message",
    "roomMediaPanel.media": "Media",
    "roomMediaPanel.closeMediaPanel": "Close media panel",
    "roomMediaPanel.hideWidgetInvites": "Hide widget invites",
    "roomMediaPanel.showWidgetInvites": "Show widget invites",
    "roomMediaPanel.media2": "Media ({length}{value})",
    "roomMediaPanel.files": "Files ({length}{value})",
    "roomMediaPanel.tryAgain": "Try again",
    "roomMediaPanel.play": "{name} - play",
    "roomMediaPanel.video": "Video",
    "roomMediaPanel.audio": "Audio",
    "roomMediaPanel.file": "File",
    "roomMediaPanel.decryptingMedia": "Decrypting media",
    "roomMediaPanel.decryptingMedia2": "Decrypting media...",
    "roomMediaPanel.mediaCouldNotBeLoaded": "Media could not be loaded",
    "roomMediaPanel.couldNotLoadThisMedia": "Could not load this media.",
    "roomMediaPanel.noMediaFoundInTheLast":
        "No media found in the last few hundred messages.",
    "roomMediaPanel.noFilesFoundInTheLast":
        "No files found in the last few hundred messages.",
    "roomMediaPanel.noImagesOrVideosInThis":
        "No images or videos in this room yet.",
    "roomMediaPanel.noFilesInThisRoomYet": "No files in this room yet.",
    "roomMediaPanel.couldNotLoadMedia": "Could not load media.",
    "roomMediaPanel.couldNotLoadMoreMedia": "Could not load more media.",
    "roomMediaPanel.failedToDownloadAttachment":
        "Failed to download attachment",

    // src/lib/components/layout/RoomSettings.svelte
    "roomSettings.closeSettings": "Close settings",
    "roomSettings.settings": "{name} - Settings",
    "roomSettings.roomAvatar": "Room Avatar",
    "roomSettings.roomName": "Room Name",
    "roomSettings.saved": "Saved!",
    "roomSettings.saveChanges": "Save Changes",
    "roomSettings.advanced": "Advanced",
    "roomSettings.spaceId": "Space ID",
    "roomSettings.publicAddress": "Public address",
    "roomSettings.roomId": "Room ID",
    "roomSettings.copied": "Copied!",
    "roomSettings.roomVersionV": "Room version: v{getVersion}",
    "roomSettings.upgradeRoom": "Upgrade room…",
    "roomSettings.thisCreatesANewRoomOn":
        "This creates a new room on v{recommendedVersion} and marks this one as replaced. Members will be pointed to the new room.",
    "roomSettings.upgrading": "Upgrading…",
    "roomSettings.upgradeRoom2": "Upgrade room",
    "roomSettings.additionalCreators": "Additional creators (room v12)",
    "roomSettings.additionalCreatorsHint":
        "Other users who become creators of the upgraded room alongside you. In room v12, creator power can't be taken away.",
    "roomSettings.whoCanJoin": "Who can join?",
    "roomSettings.spaceMembersAnyoneInCanJoin":
        "Space members - anyone in {parentSpaceNames} can join",
    "roomSettings.spaceMembersAnyoneInTheParent":
        "Space members - anyone in the parent space can join",
    "roomSettings.joinRuleInvite": "Invite only - members must be invited",
    "roomSettings.joinRuleKnock": "Knock - users can request to join",
    "roomSettings.joinRulePublic": "Public - anyone can join",
    "roomSettings.messageHistory": "Message History",
    "roomSettings.historyWorldReadable": "Anyone (including guests)",
    "roomSettings.historyShared": "Anyone once joined",
    "roomSettings.historyInvited": "Members since invited",
    "roomSettings.historyJoined": "Members since joining",
    "roomSettings.guestAccess": "Guest Access",
    "roomSettings.allowGuestsToJoinWithoutAn":
        "Allow guests to join without an account",
    "roomSettings.guestsAreAnonymousAccountsTheHomeserver":
        "Guests are anonymous accounts the homeserver creates on demand. Many servers disable guest registration entirely, in which case this has no effect.",
    "roomSettings.discoverability": "Discoverability",
    "roomSettings.addresses": "Addresses",
    "roomSettings.loadingAddresses": "Loading addresses…",
    "roomSettings.noAddressesYet": "No addresses yet.",
    "roomSettings.main": "Main",
    "roomSettings.remove": "Remove {alias}",
    "roomSettings.mainAddress": "Main address",
    "roomSettings.joinPublic": "Public",
    "roomSettings.joinInvite": "Invite only",
    "roomSettings.joinKnock": "Ask to join",
    "roomSettings.joinSpace": "Space members",
    "roomSettings.noMainAddress": "No main address",
    "roomSettings.set": "Set",
    "roomSettings.myRoom": "my-room",
    "roomSettings.serverAccessControl": "Server access control",
    "roomSettings.policyServer": "Policy server",
    "roomSettings.policyServerNone": "None",
    "roomSettings.policyServerHint":
        "Homeservers ask this server to approve every message in this room. Its rules are set by whoever runs it.",
    "roomSettings.controlWhichHomeserversMayParticipateIn":
        "Control which homeservers may participate in this room. Wildcards:",
    "roomSettings.matchesAnyCharacters": "matches any characters,",
    "roomSettings.matchesOneDeniedServersAreRemoved":
        "matches one. Denied servers are removed from federation for this room.",
    "roomSettings.noServerAclIsSetAll":
        "No server ACL is set. All servers may participate.",
    "roomSettings.allowedServersOnePerLine": "Allowed servers (one per line)",
    "roomSettings.deniedServersOnePerLine": "Denied servers (one per line)",
    "roomSettings.allowServersIdentifiedByARaw":
        "Allow servers identified by a raw IP address",
    "roomSettings.saveServerAcl": "Save server ACL",
    "roomSettings.youDoNotHavePermissionTo":
        "You do not have permission to edit the server ACL for this room.",
    "roomSettings.appliesToTheSpaceAndAll":
        "Applies to the space and all its rooms.",
    "roomSettings.notificationLevel": "Notification level",
    "roomSettings.encryption": "Encryption",
    "roomSettings.encrypted": "Encrypted",
    "roomSettings.notEncrypted": "Not encrypted",
    "roomSettings.messagesInThisRoomAreEnd":
        "Messages in this room are end-to-end encrypted. This can't be turned off.",
    "roomSettings.roomKey": "Room key",
    "roomSettings.resetRoomKey": "Reset room key",
    "roomSettings.resetRoomKeyHint":
        "If people can't read your messages here, this makes your next message use a new key and share it with every session in the room again.",
    "roomSettings.couldNotResetRoomKey": "Could not reset the room key",
    "roomSettings.enableEncryption": "Enable encryption",
    "roomSettings.typeToConfirm":
        "Type {ENABLE_ENCRYPTION_CONFIRM_PHRASE} to confirm",
    "roomSettings.enabling": "Enabling…",
    "roomSettings.powerLevelRequiredForEachAction":
        "Power level required for each action (0–100).",
    "roomSettings.nameAnyThread": "Name any thread",
    "roomSettings.joinCallsVoiceVideo": "Join calls (voice/video)",
    "roomSettings.perm.groupMessages": "Messages",
    "roomSettings.perm.groupCalls": "Calls and location",
    "roomSettings.perm.groupRoom": "Room settings",
    "roomSettings.perm.groupModeration": "Members and moderation",
    "roomSettings.perm.groupDefaults": "Catch-all defaults",
    "roomSettings.perm.groupCustom": "Custom event types",
    "roomSettings.perm.sendMessages": "Send messages",
    "roomSettings.perm.sendStickers": "Send stickers",
    "roomSettings.perm.react": "Add reactions",
    "roomSettings.perm.redactOwn": "Delete own messages and reactions",
    "roomSettings.perm.createPolls": "Create polls",
    "roomSettings.perm.votePolls": "Vote in polls",
    "roomSettings.perm.endPolls": "End polls",
    "roomSettings.perm.nameThreads": "Name own threads",
    "roomSettings.perm.offerFiles": "Offer direct file transfers",
    "roomSettings.perm.ringCalls": "Ring members when starting a call",
    "roomSettings.perm.disconnectFromCall": "Disconnect others from calls",
    "roomSettings.perm.liveLocation": "Share live location",
    "roomSettings.perm.roomName": "Change name",
    "roomSettings.perm.roomTopic": "Change topic",
    "roomSettings.perm.roomAvatar": "Change avatar",
    "roomSettings.perm.roomAddresses": "Change addresses",
    "roomSettings.perm.joinRules": "Change who can join",
    "roomSettings.perm.historyVisibility": "Change history visibility",
    "roomSettings.perm.guestAccess": "Change guest access",
    "roomSettings.perm.encryption": "Enable encryption",
    "roomSettings.perm.powerLevels": "Change permissions and roles",
    "roomSettings.perm.serverAcl": "Change server access list",
    "roomSettings.perm.pins": "Pin messages",
    "roomSettings.perm.spaceChildren": "Manage rooms in this space",
    "roomSettings.perm.roleTags": "Edit role tags",
    "roomSettings.perm.mentionGroups": "Manage mention groups",
    "roomSettings.perm.widgets": "Manage widgets",
    "roomSettings.perm.emotes": "Manage emotes and stickers",
    "roomSettings.perm.soundboard": "Manage soundboard",
    "roomSettings.perm.upgrade": "Upgrade the room",
    "roomSettings.perm.invite": "Invite members",
    "roomSettings.perm.kick": "Kick members",
    "roomSettings.perm.ban": "Ban members",
    "roomSettings.perm.redactOthers": "Delete others' messages",
    "roomSettings.perm.usersDefault": "Default member level",
    "roomSettings.perm.eventsDefault": "Other events",
    "roomSettings.perm.eventsDefaultHint":
        "Any non-state event type without its own level above.",
    "roomSettings.perm.stateDefault": "Other settings changes",
    "roomSettings.perm.stateDefaultHint":
        "Any state event type without its own level above.",
    "roomSettings.perm.inherited": "default",
    "roomSettings.perm.mixed": "mixed",
    "roomSettings.perm.mixedValue": "Mixed",
    "roomSettings.perm.customLevel": "Custom level",
    "roomSettings.perm.mixedHint":
        "These event types have different levels. Changing this sets them all.",
    "roomSettings.perm.useDefault": "Use default",
    "roomSettings.perm.encryptedLocked":
        "Encrypted here, so this follows Send messages.",
    "roomSettings.perm.encryptedNote":
        "This room is encrypted. The server sees most messages only as encrypted events, so stickers, polls, thread names and file offers all follow Send messages. Reactions and deletions are not encrypted and keep their own levels.",
    "roomSettings.perm.customHint":
        "Set a level for any other event type, for example one a bot or another client sends.",
    "roomSettings.perm.customTypePlaceholder":
        "Event type, e.g. com.example.event",
    "roomSettings.perm.addCustom": "Add",
    "roomSettings.perm.removeCustom": "Remove",
    "roomSettings.perm.customTypeEmpty": "Enter an event type",
    "roomSettings.perm.customTypeInvalid": "Event types can't contain spaces",
    "roomSettings.perm.customTypeTooLong": "That event type is too long",
    "roomSettings.perm.customTypeExists": "That event type already has a level",
    "roomSettings.invite": "Invite",
    "roomSettings.searchMembers": "Search members…",
    "roomSettings.banned": "Banned ({length})",
    "roomSettings.pendingJoinRequests": "Pending join requests ({length})",
    "roomSettings.deny": "Deny",
    "roomSettings.approve": "Approve",
    "roomSettings.unban": "Unban",
    "roomSettings.noBannedMembers": "No banned members",
    "roomSettings.you": " (you)",
    "roomSettings.setRole": "Set role…",
    "roomSettings.admin100": "Admin (100)",
    "roomSettings.moderator50": "Moderator (50)",
    "roomSettings.member0": "Member (0)",
    "roomSettings.roleTags": "Role tags",
    "roomSettings.roleTagsHint":
        "Name, colour and icon shown for each power level (MSC3949). Levels without a tag use the nearest lower one.",
    "roomSettings.roleTagLevel": "Power level",
    "roomSettings.roleTagName": "Name",
    "roomSettings.roleTagColor": "Colour",
    "roomSettings.roleTagIcon": "Icon (emoji)",
    "roomSettings.roleTagPickEmoji": "Pick emoji",
    "roomSettings.roleTagUploadIcon": "Upload image",
    "roomSettings.roleTagRemoveIcon": "Remove icon",
    "roomSettings.addRoleTag": "Add tag",
    "roomSettings.removeRoleTag": "Remove tag",
    "roomSettings.saveRoleTags": "Save tags",
    "roomSettings.roleTagsSaved": "Role tags saved",
    "roomSettings.roleTagsSaveFailed": "Could not save role tags: {error}",
    "roomSettings.roleTagDuplicateLevel": "Two tags use power level {level}",
    "roomSettings.roleTagNameRequired": "Every tag needs a name",
    "roomSettings.roleTagLevelInvalid": "Power level must be a whole number",
    "roomSettings.roleTagClearColor": "Clear colour",
    "roomSettings.customLevel": "Custom ({level})",
    "roomSettings.roleTagsUsingDefaults":
        "This room has no tags yet; showing the default ones.",
    "roomSettings.muted1": "Muted (-1)",
    "roomSettings.kick": "Kick",
    "roomSettings.ban": "Ban",
    "roomSettings.hideThisUserSMessagesEverywhere":
        "Hide this user's messages everywhere (stored on your account)",
    "roomSettings.setThe": "Set the",
    "roomSettings.fieldOnEachChildRoomTo":
        "field on each child room to control sort order (lexicographic). Leave blank to sort by creation time.",
    "roomSettings.suggested": "Suggested",
    "roomSettings.removeSuggestedHint": "Remove suggested hint",
    "roomSettings.markAsSuggested": "Mark as suggested",
    "roomSettings.unsuggest": "Unsuggest",
    "roomSettings.suggest": "Suggest",
    "roomSettings.order": "order",
    "roomSettings.removeFromSpace": "Remove from space",
    "roomSettings.noChildRooms": "No child rooms",
    "roomSettings.useYourGlobalNotificationSettings":
        "Use your global notification settings.",
    "notificationLevel.all": "All",
    "notificationLevel.mentions": "Mentions",
    "notificationLevel.mute": "Mute",
    "roomSettings.allMessages": "All Messages",
    "roomSettings.notifyForEveryMessage": "Notify for every message.",
    "roomSettings.mentionsOnly": "Mentions Only",
    "roomSettings.notifyOnlyForMentionsAndKeywords":
        "Notify only for @mentions and keywords.",
    "roomSettings.neverNotify": "Never notify.",
    "roomSettings.failedToUpdateNotifications":
        "Failed to update notifications.",
    "roomSettings.failedToEnableEncryption": "Failed to enable encryption",
    "roomSettings.failedToSave": "Failed to save",
    "roomSettings.uploadFailed": "Upload failed",
    "roomSettings.failedToUpgradeRoom": "Failed to upgrade room",
    "roomSettings.failedToSaveServerAcl": "Failed to save server ACL",
    "roomSettings.couldNotChangeVisibility": "Could not change visibility",
    "roomSettings.couldNotLoadThisRoomS":
        "Could not load this room's addresses",
    "roomSettings.couldNotAddThatAddress": "Could not add that address",
    "roomSettings.thisAddressIsPublishedAsOne":
        "This address is published as one of the room's addresses and you don't have permission to unpublish it, so it can't be removed. Ask a room admin.",
    "roomSettings.couldNotRemoveThatAddress": "Could not remove that address",
    "roomSettings.couldNotSetTheMainAddress": "Could not set the main address",
    "roomSettings.failed": "Failed",
    "roomSettings.muted": "Muted",
    "roomSettings.admin": "Admin",
    "roomSettings.moderator": "Moderator",
    "roomSettings.member": "Member",
    "roomSettings.creatorLabel": "Creator",
    "roomSettings.failedToUpdateSuggestion": "Failed to update suggestion",
    "roomSettings.listThisRoomInTheServerDirectory":
        "List this room in the server directory",
    "roomSettings.listThisSpaceInTheServerDirectory":
        "List this space in the server directory",
    "roomSettings.listsTheRoomByIdBeingFound":
        "Lists the room by ID. Being found by name also needs a published address - add one below.",
    "roomSettings.listsTheSpaceByIdBeingFound":
        "Lists the space by ID. Being found by name also needs a published address - add one below.",
    "roomSettings.aPublishedAddressLetsPeopleFindRoom":
        "A published address lets people find and join this room by name instead of by ID.",
    "roomSettings.aPublishedAddressLetsPeopleFindSpace":
        "A published address lets people find and join this space by name instead of by ID.",
    "roomSettings.chooseHowThisRoomNotifiesYou":
        "Choose how this room notifies you.",
    "roomSettings.chooseHowThisSpaceNotifiesYou":
        "Choose how this space notifies you.",

    // src/lib/components/layout/ScreenSharePicker.svelte
    "screenSharePicker.chooseWhatToShare": "Choose what to share",
    "screenSharePicker.noPreview": "No preview",
    "screenSharePicker.screens": "Screens",
    "screenSharePicker.windows": "Windows",
    "screenSharePicker.quality": "Quality: {quality}",
    "screenSharePicker.audio": "Audio",
    "screenSharePicker.audioAuto":
        "The window's app, or all audio for a screen",
    "screenSharePicker.audioSystemExceptZam": "All audio except Zam",
    "screenSharePicker.audioSystem": "All system audio",
    "screenSharePicker.audioApps": "Applications",
    "screenSharePicker.audioNone": "No audio",

    // src/lib/components/layout/ScreenShareQualityChips.svelte
    "screenShareQualityChips.resolution": "Resolution",
    "screenShareQualityChips.frameRate": "Frame rate",
    "screenShareQualityChips.fps": "{f} FPS",
    "screenShareQualityChips.videoCodec": "Video codec",
    "screenShareQualityChips.hw": "HW",
    "screenShareQualityChips.codecHardware": "Encoded on your graphics card",
    "screenShareQualityChips.codecSoftware": "Encoded on your processor",
    "screenShareQualityChips.codecHint":
        "For your camera and screen share. Only codecs everyone in the call can play are listed.",
    "screenShareQualityChips.codecBackupHint":
        "Someone in the call can't play {codec}, so they get an H.264 copy, which takes more upload.",
    "screenShareQualityChips.codecEncryptedFallbackHint":
        "Someone in this encrypted call can't play {picked}, so you're sending {current} until they leave.",
    "screenShareQualityChips.bitrate": "Max bitrate",
    "screenShareQualityChips.bitrateUpTo": "Up to",
    "screenShareQualityChips.bitrateCapHint":
        "A limit, not a target: the share uses only what the picture needs and your connection can carry, up to this.",
    "screenShareQualityChips.bitrateAuto": "Automatic",
    "screenShareQualityChips.bitrateAutoHint":
        "No limit: the share sends what your connection carries right now, and backs off when it fills up or a viewer falls behind.",
    "screenShareQualityChips.bitrateAutoNow":
        "Your upload carries about {upload} right now.",
    "screenShareQualityChips.bitrateAutoUnknown":
        "Your upload is followed live while you send video.",
    "screenShareQualityChips.bitrateAutoOverridden":
        "Held to the upload speed you entered, {upload}.",
    "screenShareQualityChips.uploadOverrideCapHint":
        "Optional. Enter your upload speed to keep the share under it; leave it empty to follow the connection.",
    "screenShareQualityChips.uploadOverride": "Upload speed (Mbps)",
    "screenShareQualityChips.uploadOverrideAuto": "Auto",
    "screenShareQualityChips.kbps": "{n} kbps",
    "screenShareQualityChips.mbps": "{n} Mbps",
    "screenShareQualityChips.nativeCapture": "Windows capture helper",
    "screenShareQualityChips.nativeCaptureHint":
        "Captures and encodes the share in a separate process, so a busy game doesn't stutter it. Applies to the next share.",
    "screenShareQualityChips.obsCapture": "OBS game capture",
    "screenShareQualityChips.obsCaptureBusy":
        "Downloading OBS game capture files...",
    "screenShareQualityChips.obsCaptureSource":
        "Uses OBS Studio 33.0.3 game capture files (GPL-2.0-or-later), downloaded from OBS's GitHub release.",
    "screenShareQualityChips.obsCaptureLicense": "License",
    "screenShareQualityChips.obsCaptureSourceCode": "Source code",
    "screenShareQualityChips.obsCaptureSourceArchive": "Source archive",
    "screenShareQualityChips.borderlessCapture": "Borderless window capture",
    "screenShareQualityChips.borderlessCaptureHint":
        "Hides the yellow border around shared windows on Windows 10. Uses more CPU and adds a little delay.",
    "screenShareQualityChips.obsCaptureHelp":
        "Uses OBS Studio's game capture files. Anti-cheat should treat this like OBS game capture, but Zam can't guarantee it won't be blocked or flagged. Use at your own risk.",
    "screenShareQualityChips.obsCaptureFailed":
        "Couldn't set up OBS game capture. Check your connection and try again.",
    "screenShareQualityChips.shareSystemAudio": "Share system audio",
    "screenShareQualityChips.appliesToNextShare": "Applies to next share",
    "screenShareQualityChips.shareSystemAudioAppliesToNext":
        "Share system audio (applies to next share)",

    // src/lib/components/layout/ScreenShareQualityPopover.svelte

    "screenShareQualityPopover.screenShareQuality": "Screen share quality",

    // src/lib/components/settings/SecuritySettings.svelte
    "securitySettings.showingTheLastReadingThatLoaded":
        "Showing the last reading that loaded - it may be out of date.",
    "securitySettings.securityEncryption": "Security & Encryption",
    "securitySettings.setUpRecoverySoYourCross":
        "Set up recovery so your cross-signing identity and encrypted message history survive signing out on every device.",
    "securitySettings.verification": "Verification",
    "securitySettings.encryptionStatusUnknownOnThisSession":
        "Encryption status unknown on this session.",
    "securitySettings.endToEndEncryption": "End-to-end encryption",
    "securitySettings.crossSigning": "Cross-signing",
    "securitySettings.recoverySecureBackup": "Recovery (secure backup)",
    "securitySettings.keysInSecretStorage": "Keys in secure storage",
    "securitySettings.passphraseUnlock": "Unlock with passphrase",
    "securitySettings.thisSession": "This session",
    "securitySettings.backupKeyOnThisSession": "Backup key on this session",
    "securitySettings.statusUnknown": "Unknown",
    "securitySettings.statusReady": "Ready",
    "securitySettings.statusSetUp": "Set up",
    "securitySettings.statusStored": "Stored",
    "securitySettings.statusNotStored": "Not stored",
    "securitySettings.statusAvailable": "Available",
    "securitySettings.statusKeyOnly": "Key only",
    "securitySettings.statusMatches": "Matches",
    "securitySettings.statusNotLoaded": "Not loaded",
    "securitySettings.recoveryKeyId": "Recovery key ID:",
    "securitySettings.setUpRecovery": "Set up recovery",
    "securitySettings.approveOnAccountPageHint":
        "Your server may ask you to approve this on its account page.",
    "securitySettings.approveOnAccountPage": "Approve on your account page",
    "securitySettings.approveOnAccountPageBody":
        "Your server needs you to allow this change. Open your account page, approve resetting your cryptographic identity, then come back and continue.",
    "securitySettings.approveOnAccountPageRetry":
        "The server hasn't seen the approval yet. Approve it on your account page, then continue.",
    "securitySettings.openAccountPage": "Open account page",
    "securitySettings.iVeApprovedIt": "I've approved it",
    "securitySettings.weLlCreateA": "We'll create a",
    "securitySettings.recoveryKey": "recovery key",
    "securitySettings.aOneTimeCodeThatUnlocks":
        "- a one-time code that unlocks your encrypted history and verifies new sessions. Store it somewhere safe like a password manager; it's shown only once and we can't recover it for you.",
    "securitySettings.confirmYourAccountPasswordToCreate":
        "Confirm your account password to create your encryption keys.",
    "securitySettings.accountPassword": "Account password",
    "securitySettings.alsoLetMeUnlockWithA":
        "Also let me unlock with a passphrase I choose (optional - your recovery key still works and is still shown).",
    "securitySettings.recoveryPassphrase": "Recovery passphrase",
    "securitySettings.atLeastCharactersWeCanT":
        "At least {MIN_PASSPHRASE_LENGTH} characters. We can't reset it for you.",
    "securitySettings.settingUp": "Setting up…",
    "securitySettings.continue": "Continue",
    "securitySettings.saveYourRecoveryKey": "Save your recovery key",
    "securitySettings.thisIsShown": "This is shown",
    "securitySettings.onlyOnce": "only once",
    "securitySettings.storeItNowWithoutItYou":
        ". Store it now - without it you can't recover your encrypted history if you lose access to your sessions.",
    "securitySettings.copied": "Copied",
    "securitySettings.copyKey": "Copy key",
    "securitySettings.youCanAlsoUnlockWithThe":
        "You can also unlock with the passphrase you chose. Keep the key anyway - it's the only way in if you forget the passphrase.",
    "securitySettings.iVeSavedMyRecoveryKey":
        "I've saved my recovery key somewhere safe.",
    "securitySettings.done": "Done",
    "securitySettings.keysNotOnServer":
        "Your cross-signing keys never reached the server",
    "securitySettings.keysNotOnServerHint":
        "This session made them while setting up recovery, but the upload didn't finish, so none of your sessions can verify each other. Upload them now to fix this.",
    "securitySettings.uploadKeys": "Upload keys",
    "securitySettings.couldNotUploadKeys": "Could not upload your keys",
    "securitySettings.recoveryIsSetUp": "Recovery is set up",
    "securitySettings.yourCrossSigningKeysAndA":
        "Your cross-signing keys and a key backup are stored securely on the server, protected by your recovery key.",
    "securitySettings.recoveryIsNotSetUp": "Recovery is not set up",
    "securitySettings.thisAccountHasNoRecoveryKey":
        "This account has no recovery key and no key backup until you finish the step below.",
    "securitySettings.turnOn": "Turn on",
    "securitySettings.resetRecovery": "Reset recovery",
    "securitySettings.lostYourRecoveryKey": "Lost your recovery key?",
    "securitySettings.resettingCreatesA": "Resetting creates a",
    "securitySettings.new": "new",
    "securitySettings.recoveryKeyAndReplacesYourCurrent":
        "recovery key and replaces your current backup. Your old recovery key stops working and other sessions may need re-verifying. Only do this if you've lost your current key.",
    "securitySettings.yourOldRecoveryKeyAndBackup":
        "Your old recovery key and backup were reset, but the new recovery wasn't created. Finish setting it up now - your messages can't be recovered on a new session until you do.",
    "securitySettings.working": "Working…",
    "securitySettings.finishSettingUpRecovery": "Finish setting up recovery",
    "securitySettings.confirmYourAccountPasswordToReset":
        "Confirm your account password to reset recovery.",
    "securitySettings.resetting": "Resetting…",
    "securitySettings.resetCreateNewKey": "Reset & create new key",
    "securitySettings.messageHistoryBackup": "Message history backup",
    "securitySettings.verifyThisSessionRestoreHistory":
        "Verify this session & restore history",
    "securitySettings.recoveryKey2": "Recovery key",
    "securitySettings.passphrase": "Passphrase",
    "securitySettings.enterYour": "Enter your",
    "securitySettings.recoveryPassphrase2": "recovery passphrase",
    "securitySettings.toVerifyThisSessionAndRestore":
        "to verify this session and restore your encrypted message history.",
    "securitySettings.offlineMessages": "Offline messages",
    "securitySettings.offlineMessagesOn": "On",
    "securitySettings.offlineMessagesOff": "Off",
    "securitySettings.offlineMessagesHelp":
        "Keeps a stand-in session on your server, so a new sign-in can read messages sent while all your sessions were offline.",
    "securitySettings.turnOnOfflineMessages": "Turn on offline messages",
    "securitySettings.enterYourToTurnOnOffline": "Enter your",
    "securitySettings.toTurnOnOfflineMessages": "to turn on offline messages.",
    "securitySettings.offlineMessagesTurnedOn": "Offline messages are on.",
    "securitySettings.offlineMessagesFailed":
        "Couldn't turn on offline messages. Try again later.",
    "securitySettings.thisSessionIsNowVerified": "This session is now verified",
    "securitySettings.encryptedHistoryRestored": "Encrypted history restored",
    "securitySettings.couldNotSetUpRecovery": "Could not set up recovery",
    "securitySettings.couldNotResetRecovery": "Could not reset recovery",
    "securitySettings.couldNotFinishSettingUpRecovery":
        "Could not finish setting up recovery",
    "securitySettings.couldNotVerifyThisSession":
        "Could not verify this session",

    // src/lib/components/settings/ServerSettings.svelte
    "serverSettings.scanningServer": "Scanning server…",
    "serverSettings.what": "What",
    "serverSettings.advertisesItemsMarkedUnknownArenT":
        "advertises. Items marked “Unknown” aren’t advertised by the server and are detected only when used.",
    "serverSettings.accountMessaging": "Account & messaging",
    "serverSettings.voiceVideoCallingMatrixrtc":
        "Voice / video calling (MatrixRTC)",
    "serverSettings.server": "Server",
    "serverSettings.latestSpecVersion": "Latest spec version",
    "serverSettings.defaultRoomVersion": "Default room version",
    "serverSettings.advertisedFeatures": "Advertised features ({length})",
    "serverSettings.supported": "Supported",
    "serverSettings.notSupported": "Not supported",
    "serverSettings.unknown": "Unknown",
    "serverSettings.changePassword": "Change password",
    "serverSettings.changeDisplayName": "Change display name",
    "serverSettings.changeAvatar": "Change avatar",
    "serverSettings.manageEmailsPhoneNumbers": "Manage emails / phone numbers",
    "serverSettings.threads": "Threads",
    "serverSettings.privateReadReceipts": "Private read receipts",
    "serverSettings.sfuDiscoveryRtcFoci": "SFU discovery (rtc_foci)",
    "serverSettings.delayedEventsCallCleanup": "Delayed events (call cleanup)",
    "serverSettings.failedToReadServerCapabilities":
        "Failed to read server capabilities",

    // src/lib/components/settings/SessionSettings.svelte
    "sessionSettings.sessionName": "Session name",
    "sessionSettings.current": "Current",
    "sessionSettings.rename": "Rename",
    "sessionSettings.signOut": "Sign out?",
    "sessionSettings.signOut2": "Sign out",
    "sessionSettings.manageAtProvider": "Manage",
    "sessionSettings.confirmYourAccountPasswordToSign":
        "Confirm your account password to sign out this session.",
    "sessionSettings.accountPassword": "Account password",
    "sessionSettings.signingOut": "Signing out…",
    "sessionSettings.encryption": "Encryption",
    "sessionSettings.lastSeen": "Last seen {time}",
    "sessionSettings.active": "Active",
    "sessionSettings.unavailable": "Unavailable",
    "sessionSettings.thisDeviceSKey": "This device's key",
    "sessionSettings.loadingDeviceKey": "Loading device key…",
    "sessionSettings.endToEndEncryptionCouldNot":
        "End-to-end encryption could not start on this session. Encrypted rooms will show placeholders.",
    "sessionSettings.encryptNewDirectMessages": "Encrypt new direct messages",
    "sessionSettings.newDmsYouStartAreEncrypted":
        "Turn off if the other person's app can't decrypt",
    "identityChange.own":
        "Your cross-signing keys changed. Verify this session again, or reset and re-sign your devices, before trusting encrypted messages.",
    "identityChange.other":
        "{user}'s cross-signing identity changed. Encrypted messages to them are held back until you accept the new identity.",
    "identityChange.accept": "Accept new identity",
    "identityChange.withdraw": "Withdraw verification",
    "identityChange.dismiss": "Dismiss identity warning",
    "sessionSettings.excludeInsecureDevices":
        "Exclude non-cross-signed devices",
    "sessionSettings.excludeInsecureDevicesHelp":
        "You can't read messages from them, or they yours",
    "sessionSettings.onlySendToVerifiedDevices":
        "Only send to verified devices",
    "sessionSettings.refuseToEncryptMessagesForSessions":
        "Unverified devices, yours too, won't get your messages",
    "sessionSettings.devicesCurrentlySignedInToThis":
        "Devices currently signed in to this account.",
    "sessionSettings.refreshing": "Refreshing…",
    "sessionSettings.refresh": "Refresh",
    "sessionSettings.loadingSessions": "Loading sessions…",
    "sessionSettings.otherSessions": "Other sessions {value}",
    "sessionSettings.noOtherSessionsYouReOnly":
        "No other sessions - you're only signed in here.",
    "sessionSettings.failedToLoadSessions": "Failed to load sessions",
    "sessionSettings.failedToRenameSession": "Failed to rename session",
    "sessionSettings.failedToSignOutSession": "Failed to sign out session",
    "sessionSettings.couldNotStartVerification": "Could not start verification",

    // src/lib/components/messages/ShareLocationDialog.svelte
    "shareLocationDialog.shareLocation": "Share location",
    "shareLocationDialog.sendOnce": "Send once",
    "shareLocationDialog.shareLive": "Share live",
    "shareLocationDialog.locating": "Locating…",
    "shareLocationDialog.useMyCurrentLocation": "Use my current location",
    "shareLocationDialog.descriptionOptional": "Description (optional)",
    "shareLocationDialog.eGHomeTheCafOn": "e.g. Home, the café on 5th…",
    "shareLocationDialog.duration": "Duration",
    "shareLocationDialog.yourLiveLocationIsSharedWith":
        "Your live location is shared with this room until you stop or the timer ends.",
    "shareLocationDialog.sharing": "Sharing…",
    "shareLocationDialog.share": "Share",
    "shareLocationDialog.failedToStartLiveLocation":
        "Failed to start live location",
    "shareLocationDialog.failedToShareLocation": "Failed to share location",

    // src/lib/components/messages/ShareTargetSheet.svelte
    "shareTargetSheet.fileSWerenTAddedShares":
        "{droppedFiles} file(s) weren't added. Shares are limited to {SHARE_MAX_FILES} files, {value} MB each and {value2} MB in total.",
    "shareTargetSheet.addAMessage": "Add a message…",
    "shareTargetSheet.searchRooms": "Search rooms",
    "shareTargetSheet.noJoinedRoomsFound": "No joined rooms found",
    "shareTargetSheet.send": "Send",
    "shareTargetSheet.shareToARoom": "Share to a room",

    // src/lib/components/layout/SpaceLandingPanel.svelte
    "homeLanding.title": "Home",
    "homeLanding.swipeHint": "Swipe right or tap the menu to see your rooms.",
    "homeLanding.links": "Links",
    "homeLanding.homeserver.heading": "Your homeserver",
    "homeLanding.homeserver.url": "Address",
    "homeLanding.homeserver.software": "Server software",
    "homeLanding.homeserver.liveKitCalling": "LiveKit calling",
    "homeLanding.homeserver.delayedEvents":
        "Reliable call leave (delayed events)",
    "homeLanding.homeserver.slidingSync": "Sliding sync",
    "homeLanding.homeserver.authenticatedMedia": "Authenticated media",
    "homeLanding.homeserver.signIn": "Sign-in",
    "homeLanding.homeserver.signInOAuth": "OAuth (next-gen auth)",
    "homeLanding.homeserver.signInPassword": "Password",
    "homeLanding.homeserver.moreDetails": "More details",
    "spaceLandingPanel.subspaces": "Subspaces",
    "spaceLandingPanel.yourRooms": "Your rooms",
    "spaceLandingPanel.loadingRooms": "Loading rooms…",
    "spaceLandingPanel.browseRooms": "Browse rooms",
    "spaceLandingPanel.youHavenTJoinedARoom":
        "You haven't joined a room in {spaceName} yet. Pick one to get started.",
    "spaceLandingPanel.thereAreNoRoomsInYet":
        "There are no rooms in {spaceName} yet.",
    "spaceLandingPanel.thisSpace": "this space",
    "spaceLandingPanel.couldnTJoinTryItFrom":
        "Couldn't join {value}. Try it from Browse Rooms in the room list.",
    "spaceLandingPanel.thatRoom": "that room",

    // src/lib/components/layout/SpaceSidebar.svelte
    "spaceSidebar.directMessages": "Direct messages",
    "spaceSidebar.outsideSpaces": "Rooms outside spaces",
    "spaceSidebar.home": "Home",
    "spaceSidebar.addASpace": "Add a space",
    "spaceSidebar.exploreRooms": "Explore rooms",
    "spaceSidebar.folderColor": "Folder Color",
    "spaceSidebar.addExistingRoomToSpace": "Add existing room to space",
    "spaceSidebar.noRoomsAvailableToAdd": "No rooms available to add.",
    "spaceSidebar.spaceSettings": "Space Settings",
    "spaceSidebar.copySpaceLink": "Copy Space Link",
    "spaceSidebar.markAsRead": "Mark as Read",
    "spaceSidebar.createRoom": "Create Room",
    "spaceSidebar.addExistingRoom": "Add Existing Room",
    "spaceSidebar.removeFromFolder": "Remove from folder",
    "spaceSidebar.newFolder": "New Folder",
    "spaceSidebar.clickAgainToLeave": "Click again to leave",
    "spaceSidebar.clickAgainToLeaveLastMember":
        "You're the only member, so no one can join this space after you leave. Click again to leave",
    "spaceSidebar.leaveSpace": "Leave Space",
    "spaceSidebar.setColor": "Set Color",
    "spaceSidebar.dissolveFolder": "Dissolve Folder",
    "spaceSidebar.folder": "Folder",
    "pinnedRooms.pinToSidebar": "Pin to sidebar",
    "pinnedRooms.unpinFromSidebar": "Unpin from sidebar",
    "pinnedRooms.saveFailed": "Could not update pinned rooms. Try again.",
    "spaceSidebar.liveBadge": "LIVE",
    "spaceSidebar.inVoiceCount": "{count} in voice",
    "spaceSidebar.moreParticipants": "+{count} more",

    // src/lib/components/layout/Splash.svelte
    "splash.restoringSession": "Restoring session…",

    // src/lib/components/ui/StickerPicker.svelte
    "stickerPicker.searchStickers": "Search stickers…",
    "stickerPicker.searchStickers2": "Search stickers",
    "stickerPicker.noStickerPacksAvailable": "No sticker packs available",
    "stickerPicker.myStickers": "My stickers",
    "stickerPicker.myStickers2": "My Stickers",
    "stickerPicker.openEmoteSettings": "Add or create sticker packs",
    "telegramImport.title": "Import Telegram sticker pack",
    "telegramImport.linkLabel": "Sticker pack link or name",
    "telegramImport.linkPlaceholder": "https://t.me/addstickers/PackName",
    "telegramImport.tokenLabel": "Bot token",
    "telegramImport.tokenPlaceholder": "123456:ABC-DEF...",
    "telegramImport.tokenHelp":
        "Optional. Only needed if the built-in sticker service is unavailable. Get a free token from @BotFather. It is kept only while this page is open.",
    "telegramImport.useOwnToken": "Use my own bot token",
    "telegramImport.proxyUnavailable":
        "The built-in sticker service is unavailable right now. You can import with your own bot token instead.",
    "telegramImport.import": "Import",
    "telegramImport.importing": "Importing...",
    "telegramImport.progress": "{done} / {total}",
    "telegramImport.invalidLink":
        "That is not a Telegram sticker link or pack name.",
    "telegramImport.tokenRequired": "Enter a bot token to import.",
    "telegramImport.empty": "This sticker pack has no stickers.",
    "telegramImport.cancelled":
        "Import cancelled. {imported} of {total} stickers were imported.",
    "telegramImport.doneWithFailures":
        "Imported {imported} of {total} stickers from {title}. {failed} could not be imported.",
    "telegramImport.done":
        "Imported {imported} of {total} stickers from {title}.",
    "telegramImport.failed": "Telegram returned an error: {message}",
    "telegramImport.failedGeneric": "The sticker pack could not be imported.",

    // src/lib/components/ui/SwfEmbed.svelte
    "swfEmbed.adobeFlash": "Adobe Flash",

    // src/lib/components/settings/ThemeColorEditor.svelte
    "themeColorEditor.themeColors": "Theme colors",
    "themeColorEditor.presetName": "Preset name",
    "themeColorEditor.savePreset": "Save preset",
    "themeColorEditor.import": "Import",
    "themeColorEditor.pasteThemeCode": "Paste theme code",
    "themeColorEditor.copyCurrentPresetToClipboard":
        "Copy current preset to clipboard",
    "themeColorEditor.copied": "Copied!",
    "themeColorEditor.presets": "Presets",
    "themeColorEditor.delete": "Delete?",
    "themeColorEditor.confirmDelete": "Confirm delete {name}",
    "themeColorEditor.rename": "Rename",
    "themeColorEditor.delete2": "Delete {name}",
    "themeColorEditor.readOnlyPreset": "Read-only preset",
    "themeColorEditor.duplicateToCustomize": "Duplicate to customize",
    "themeColorEditor.colors": "Colors",
    "themeColorEditor.backgrounds": "Backgrounds",
    "themeColorEditor.resetToDefault": "Reset to default",
    "themeColorEditor.text": "Text",
    "themeColorEditor.accentsSemantics": "Accents & semantics",
    "themeColorEditor.presence": "Presence",
    "themeColorEditor.details": "Details",
    "themeColorEditor.contrastWarnings": "Contrast warnings",
    "themeColorEditor.messageDisplay": "Message display",
    "themeColorEditor.savedOnThisDeviceOnlyNot":
        "Saved on this device only. Not synced across your account.",
    "themeColorEditor.interfaceScale": "Interface scale: {percent}%",
    "themeColorEditor.messageTextScale": "Message text size: {percent}%",
    "themeColorEditor.messageTextScaleHint":
        "Scales chat messages and the message composer only.",
    "themeColorEditor.scalesAllTextAndSpacingAcross":
        "Scales all text and spacing across the app.",
    "themeColorEditor.font": "Font",
    "themeColorEditor.custom": "Custom - {customFontName}",
    "themeColorEditor.replaceCustomFont": "Replace custom font…",
    "themeColorEditor.uploadCustomFont": "Upload custom font…",
    "themeColorEditor.themeFont": "Theme font",
    "themeColorEditor.themeCss": "Theme CSS",
    "themeColorEditor.themeCssHint":
        "Travels with shared theme links and synced themes. Links, imports and external fonts or images are removed.",
    "themeColorEditor.themeCssRemoved":
        "Some rules will be dropped: they load external resources, or the CSS is incomplete.",
    "themeCss.migrated":
        "Your custom CSS moved into the theme “{name}” (Settings > Appearance > theme editor).",
    "themeCss.migratedPartly":
        "Your custom CSS moved into the theme “{name}” (Settings > Appearance > theme editor). Rules that load external resources were removed.",
    "themeCss.migrateDropped":
        "Your old custom CSS couldn't move into a theme because it only loads external resources or can't be read. It is still kept on this device.",
    "themeCss.migrateTooLarge":
        "Your old custom CSS is too large to move into a theme, so it was left on this device.",
    "themeCss.migratedName": "My theme",
    "themeColorEditor.themeCssRecovery":
        "If a rule makes Zam unusable, open it with ?nocustomcss added to the address to turn theme CSS off and get back in.",
    "themeColorEditor.themeFontHint":
        "Travels with the theme code. Saved to your own server when you save the theme.",
    "themeColorEditor.chooseFont": "Choose font",
    "themeColorEditor.saveFont": "Save font",
    "themeColorEditor.removeFont": "Remove font",
    "themeColorEditor.fontReadyToSave":
        "{name} is ready. It uploads when you save.",
    "themeColorEditor.fontInUse": "Current font: {name}",
    "themeColorEditor.fontTooLarge": "Font files must be 2 MB or smaller.",
    "themeColorEditor.fontUnavailable":
        "This font could not be loaded on this device: {reason}",
    "themeColorEditor.fontLoadTimedOut":
        "The browser never finished loading this font. Lockdown Mode on iPhone and iPad blocks custom fonts.",
    "themeColorEditor.fontLoadTimedOut.app":
        "This font never finished loading. Lockdown Mode on iPhone and iPad blocks custom fonts.",
    "themeColorEditor.fontNotAFont": "That file is not a usable font.",
    "themeColorEditor.fontUnsupportedType":
        "Choose a .woff2, .woff, .ttf or .otf font.",
    "themeColorEditor.fontUploadFailed":
        "The font could not be uploaded. Try again.",
    "themeColorEditor.woff2TtfOrOtfUpTo":
        ".woff2, .ttf, or .otf up to 10 MB. Stored on this device only.",
    "themeColorEditor.theQuickBrownFoxJumpsOver":
        "The quick brown fox jumps over the lazy dog.",
    "themeColorEditor.cannotSavePreset": "Cannot save preset",
    "themeColorEditor.notAValidThemeCode": "Not a valid theme code",
    "themeColorEditor.imported": "Imported",
    "themeColorEditor.fromRepo": "From {repo} (v{version})",
    "themeCode.applyTheme": "Apply theme",
    "themeCode.applied": "Applied theme {name}",
    "themeCode.undo": "Undo",
    "themeCode.placeholder": "[Zam theme: {name}]",
    "themeCode.placeholderUnnamed": "[Zam theme]",
    "themeRepo.apply": "Apply",
    "themeRepo.fetchFailed": "Couldn't download the theme (HTTP {status}).",
    "themeRepo.invalidTheme": "That theme file isn't valid.",
    "themeRepo.notInstalled": "That theme is no longer installed.",
    "themeRepo.updateHint":
        "Replaces this theme with v{version} from the repo. Local edits are lost.",
    "themeRepo.updated": "Updated {name} to v{version}.",
    "themeColorEditor.cannotImportPreset": "Cannot import preset",
    "themeColorEditor.copy": "{activePresetName} (Copy)",

    // src/lib/components/layout/ThreadPanel.svelte
    "threadPanel.thread": "Thread",
    "threadPanel.collapseThread": "Collapse thread",
    "threadPanel.expandThread": "Expand thread",
    "threadPanel.closeThread": "Close thread",
    "threadPanel.noRepliesYetStartTheThread":
        "No replies yet. Start the thread below.",
    "threadPanel.loadOlderReplies": "Load older replies",

    // src/lib/components/layout/ThreadsListPanel.svelte
    // src/lib/components/ui/ChannelTypeIcon.svelte (ZDMB channel types)
    "bridgedChannels.voice": "Voice channel",
    "bridgedChannels.stage": "Stage channel",
    "bridgedChannels.announcement": "Announcement channel",
    "bridgedChannels.forum": "Forum",
    "bridgedChannels.media": "Media channel",
    "bridgedChannels.privateThread": "Private thread",
    // src/lib/stores/bridgedThreads.svelte.ts (ZDMB Discord threads)
    "bridgedThreads.joinFailed": "Couldn't join the thread.",
    "bridgedThreads.joinThread": "Join thread",
    "bridgedThreads.threadRooms": "Thread rooms",
    "bridgedThreads.thread": "Thread",
    "bridgedThreads.goToParent": "Go to {name}",
    "bridgedThreads.memberCount":
        "{count, plural, one {# member} other {# members}}",
    "threadsListPanel.threads": "Threads",
    "threadsListPanel.closeThreadsPanel": "Close threads panel",
    "threadsListPanel.noThreadsInThisRoomYet": "No threads in this room yet.",
    "threadsListPanel.youParticipated": "You participated",
    "threadsListPanel.unreadMentions": "Unread mentions",
    "threadsListPanel.unreadReplies": "Unread replies",
    "threadsListPanel.couldnTLoadThreadsForThis":
        "Couldn't load threads for this room.",
    "threadsListPanel.unknownSender": "Unknown",
    "threadsListPanel.allThreads": "All threads",
    "threadsListPanel.myThreads": "My threads",
    "threadsListPanel.filterThreads": "Filter threads",
    "threadsListPanel.noThreadsYouParticipatedIn":
        "You haven't started or replied to any threads here.",

    // src/lib/components/layout/StorageBanner.svelte
    "storageBanner.outOfStorage":
        "Your device is out of storage. Zam can't save messages or encryption keys until you free up space.",
    "storageBanner.lowStorage":
        "Your device is almost out of storage ({free} left). Free up space soon, or Zam won't be able to save messages or encryption keys.",
    "storageBanner.checkAgain": "Check again",
    "storageBanner.dismissLowStorageWarning": "Dismiss storage warning",

    // src/lib/components/layout/InstallBanner.svelte
    "installBanner.text":
        "Add Zam to your Home Screen (Share, then Add to Home Screen). Safari erases the data of sites that aren't installed after a week, including your login and encryption keys.",
    "installBanner.dismiss": "Dismiss install notice",

    // src/lib/components/layout/UsageLimitBanner.svelte, stores/usageLimits.svelte.ts
    "usageLimits.bannerMau":
        "Your homeserver has reached its monthly active user limit, so your account can't send messages or sync right now.",
    "usageLimits.bannerDisabled":
        "Your homeserver has been disabled by its administrator, so your account can't send messages or sync right now.",
    "usageLimits.bannerResource":
        "Your account has reached a usage limit on your homeserver, so some actions are blocked right now.",
    "usageLimits.bannerMediaQuota":
        "You've used up your media upload allowance on your homeserver. Uploads will work again when it resets.",
    "usageLimits.canUpgrade": "Upgrading your plan raises this limit.",
    "usageLimits.learnMore": "Learn more",
    "usageLimits.contactAdmin": "Contact the server admin",
    "usageLimits.dismiss": "Dismiss usage limit warning",
    "usageLimits.toastResource":
        "Your homeserver is blocking this account because a usage limit was reached.",
    "usageLimits.toastMediaQuota":
        "Upload failed: you've reached your media upload limit.",
    "usageLimits.toastRateLimited":
        "The server is limiting media transfers. Try again in a moment.",
    "usageLimits.toastRateLimitedFor":
        "The server is limiting media transfers. Try again in {seconds} s.",

    // src/lib/components/layout/UpdateBanner.svelte
    "updateBanner.dismissUpdateNotification": "Dismiss update notification",
    "updateBanner.installFailed": "Install failed",

    // src/lib/components/ui/UserPicker.svelte
    "userPicker.remove": "Remove {userId}",
    "userPicker.searching": "Searching…",
    "userPicker.noMatchingUsers": "No matching users",
    "userPicker.available":
        "{optionCount, plural, one {# result available} other {# results available}}",
    "userPicker.invite": "Invite {candidateShown}",
    "userPicker.alreadyAdded": "Already added",
    "userPicker.alreadyInThisRoom": "Already in this room",
    "userPicker.sendAnInviteToThisExact":
        "Send an invite to this exact user ID",
    "userPicker.noMatchesTypeAFullUser": "No matches. Type a full user ID like",
    "userPicker.userServer": "@user:server",
    "userPicker.toInviteSomeoneTheDirectoryDoesn":
        "to invite someone the directory doesn't list.",
    "userPicker.searchForPeople": "Search for people…",
    "userPicker.userSearchFailedYouCanStill":
        "User search failed - you can still enter a full user ID.",

    // src/lib/components/ui/UserProfileCard.svelte
    "userProfileCard.copyUserId": "Copy user ID",
    "userProfileCard.copied": "Copied",
    "userProfileCard.localTime": "{localTime} local time ({timezone})",
    "userProfileCard.notAMemberOfThisRoom": "Not a member of this room",
    "userProfileCard.powerLevel": "Power level: {level}",
    "userProfileCard.powerLevelCreator": "Power level: Creator",
    "userProfileCard.mutualRooms": "Mutual rooms: {total}",
    "userProfileCard.more": "+{moreCount} more",
    "userProfileCard.mentionGroups": "Mention groups",
    "userProfileCard.sessions": "Sessions",
    "userProfileCard.sessionsCount": "Sessions: {total}",
    "userProfileCard.refreshSessions":
        "Ask the server for their current sessions",
    "userProfileCard.noKnownSessions":
        "This session doesn't know any of their sessions, so they can't read your encrypted messages.",
    "userProfileCard.couldNotLoadSessions": "Could not load their sessions",
    "userProfileCard.keysChanged": "Keys changed",
    "userProfileCard.keysChangedHint":
        "A session marked Keys changed has new keys this session couldn't take on. It may need to sign out and sign back in.",
    "userProfileCard.opening": "Opening…",
    "userProfileCard.message": "Message",
    "userProfileCard.verifyUser": "Verify user",
    "userProfileCard.editProfile": "Edit profile",
    "userProfileCard.kicking": "Kicking…",
    "userProfileCard.confirmKick": "Confirm kick?",
    "userProfileCard.kick": "Kick",
    "userProfileCard.banning": "Banning…",
    "userProfileCard.confirmBan": "Confirm ban?",
    "userProfileCard.ban": "Ban",
    "userProfileCard.couldNotStartVerification": "Could not start verification",
    "userProfileCard.couldNotCopyToClipboard": "Could not copy to clipboard",
    "userProfileCard.couldNotOpenDm": "Could not open DM",
    "userProfileCard.couldNotKick": "Could not kick",
    "userProfileCard.couldNotBan": "Could not ban",

    // src/lib/components/layout/VerificationModal.svelte
    "verificationModal.thisSessionIsNowTrusted": "This session is now trusted.",
    "verificationModal.theirIdentityIsNowVerified":
        "Their identity is now verified.",
    "verificationModal.noTrustWasEstablishedYouCan":
        "No trust was established. You can start again anytime.",
    "verificationModal.didYourOtherSessionJustScan":
        "Did your other session just scan this code?",
    "verificationModal.didJustScanThisCode":
        "Did {otherUserId} just scan this code?",
    "verificationModal.onlyConfirmIfYouScannedIt":
        "Only confirm if you scanned it yourself, just now.",
    "verificationModal.onlyConfirmIfYouWatchedThem":
        "Only confirm if you watched them scan it, just now.",
    "verificationModal.no": "No",
    "verificationModal.yesIScannedIt": "Yes, I scanned it",
    "verificationModal.deviceWithThisUser": "device with this user",
    "verificationModal.confirmTheSameEmojiAppearIn":
        "Confirm the same emoji appear, in the same order, on your other {value}.",
    "verificationModal.theyDonTMatch": "They don't match",
    "verificationModal.confirming": "Confirming…",
    "verificationModal.theyMatch": "They match",
    "verificationModal.verificationCodeForYourOtherSession":
        "Verification code for your other session",
    "verificationModal.verificationCodeFor":
        "Verification code for {otherUserId}",
    "verificationModal.scanThisWithYourOtherSession":
        "Scan this with your other session.",
    "verificationModal.askThemToScanThisCode": "Ask them to scan this code.",
    "verificationModal.noCodeToShowRightNow": "No code to show right now.",
    "verificationModal.couldNotLoadTheScanner": "Could not load the scanner.",
    "verificationModal.scanAgain": "Scan again",
    "verificationModal.compareAShortListOfEmoji":
        "Compare a short list of emoji to verify, or use a QR code.",
    "verificationModal.compareEmoji": "Compare emoji",
    "verificationModal.showACodeForTheOther":
        "Show a code for the other side to scan",
    "verificationModal.scanTheirCodeWithTheCamera":
        "Scan their code with the camera",
    "verificationModal.chooseADifferentMethod": "Choose a different method",
    "verificationModal.waitingForTheOtherSideTo":
        "Waiting for the other side to confirm…",
    "verificationModal.verifyYourOtherSession": "Verify your other session",
    "verificationModal.verify": "Verify {value}",
    "verificationModal.couldNotConfirmTheMatch": "Could not confirm the match",
    "verificationModal.couldNotReportTheMismatch":
        "Could not report the mismatch",
    "verificationModal.session": "session",

    // src/lib/components/layout/VideoTile.svelte
    "videoTile.watchingCount": "{count} watching",
    "videoTile.watchers": "Watching",
    "videoTile.noWatchers": "Nobody is watching",
    "videoTile.maybeWatching": "{name} (may be watching)",
    "videoTile.muteShareAudio": "Mute screen share audio",
    "videoTile.unmuteShareAudio": "Unmute screen share audio",
    "videoTile.shareVocalCut": "Keep voices clear over share audio",
    "videoTile.fullscreen": "Fullscreen",
    "videoTile.exitFullscreen": "Exit fullscreen",
    "videoTile.pictureInPicture": "Picture in picture",
    "videoTile.exitPictureInPicture": "Exit picture in picture",
    "videoTile.watchStream": "Watch stream",
    "videoTile.stopWatching": "Stop watching",

    // src/lib/components/settings/VoiceAudioSettings.svelte
    "voiceAudioSettings.device": "Device",
    "voiceAudioSettings.inputDevice": "Input device",
    "voiceAudioSettings.savedMicrophoneNotFoundUsingThe":
        "Saved microphone not found - using the default until it returns.",
    "voiceAudioSettings.microphoneLevel": "Microphone level",
    "voiceAudioSettings.stopTest": "Stop test",
    "voiceAudioSettings.testMic": "Test mic",
    "voiceAudioSettings.outputDevice": "Output device",
    "voiceAudioSettings.chooseOutputDevice": "Choose output device…",
    "voiceAudioSettings.audioOutputIsRoutedByThe":
        "Audio output is routed by the operating system on this platform.",
    "voiceAudioSettings.testSpeaker": "Test speaker",
    "voiceAudioSettings.callVolume": "Call volume",
    "voiceAudioSettings.incomingCallAudio": "Incoming call audio",
    "voiceAudioSettings.incomingCallAudioIfThisMoves":
        "Incoming call audio - if this moves but you hear nothing, check the selected output device and system volume.",
    "voiceAudioSettings.voiceProcessing": "Voice processing",
    "voiceAudioSettings.noiseSuppression": "Noise suppression",
    "voiceAudioSettings.nsFastEnhancer": "FastEnhancer",
    "voiceAudioSettings.nsFastEnhancerHint":
        "The default. Keeps your voice at an even level.",
    "voiceAudioSettings.nsFastEnhancerUnsupported":
        "FastEnhancer can't run here. RNNoise is used.",
    "voiceAudioSettings.nsFastEnhancerTiny": "FastEnhancer Tiny",
    "voiceAudioSettings.nsFastEnhancerTinyHint":
        "A third of the CPU, cleans up a little less",
    "voiceAudioSettings.noiseSuppressionGpu": "GPU acceleration",
    "voiceAudioSettings.noiseSuppressionGpuHint":
        "Frees up the CPU, adds about 11 ms of delay",
    "voiceAudioSettings.noiseSuppressionNpu": "NPU acceleration (experimental)",
    "voiceAudioSettings.noiseSuppressionNpuHint":
        "Frees up the CPU and GPU by using the computer's AI chip",
    "voiceAudioSettings.noiseSuppressionNpuNone":
        "No supported NPU found. Needs an AI chip, with Windows 11 24H2 or macOS 14.4 or later.",
    "voiceAudioSettings.nsRnnoise": "RNNoise",
    "voiceAudioSettings.nsRnnoiseHint": "Small and steady, runs on your device",
    "voiceAudioSettings.nsRnnoiseUnsupported":
        "RNNoise can't run here. Basic suppression is used.",
    "voiceAudioSettings.nsDeepFilter": "DeepFilterNet3",
    "voiceAudioSettings.nsPluginHint": "From a plugin, runs on your device",
    "voiceAudioSettings.nsPluginUnavailable":
        "The plugin is off. FastEnhancer is used.",
    "voiceAudioSettings.nsPluginCantRun":
        "Can't run on this device. FastEnhancer is used.",
    "voiceAudioSettings.nsPluginUnsupported":
        "Plugins can't run here. Basic suppression is used.",
    "voiceAudioSettings.nsPluginMissing": "Plugin filter (not enabled)",
    "voiceAudioSettings.nsBrowser": "Browser",
    "voiceAudioSettings.nsBrowser.app": "Built-in",
    "voiceAudioSettings.nsOff": "Off",
    "voiceAudioSettings.nsDeepFilterHint":
        "AI on your device. Downloads 11 MB the first time.",
    "voiceAudioSettings.nsDeepFilterUnsupported":
        "DeepFilterNet3 can't run here. Basic suppression is used.",
    "voiceAudioSettings.nsBrowserHint": "Only removes steady background hum",
    "voiceAudioSettings.nsOffHint":
        "Your microphone is sent without noise removal.",
    "voiceAudioSettings.echoCancellation": "Echo cancellation",
    "voiceAudioSettings.autoGainControl": "Auto gain control",
    "voiceAudioSettings.agcNormalize": "Normalize",
    "voiceAudioSettings.agcNormalizeHint":
        "Evens out your volume after noise removal",
    "voiceAudioSettings.agcZam": "AGC2",
    "voiceAudioSettings.agcBrowser": "Browser",
    "voiceAudioSettings.agcBrowser.app": "Built-in",
    "voiceAudioSettings.agcOff": "Off",
    "voiceAudioSettings.agcZamHint": "WebRTC's AGC2, after noise removal",
    "voiceAudioSettings.agcBrowserHint":
        "May change your system microphone volume",
    "voiceAudioSettings.agcOffHint": "Sent at the level your system gives it",
    "voiceAudioSettings.normalizeVoices": "Even out voice volumes",
    "voiceAudioSettings.normalizeVoicesHint":
        "Turns quiet people up and loud people down",
    "voiceAudioSettings.normalizeSoundboard": "Even out soundboard volumes",
    "voiceAudioSettings.normalizeSoundboardHint":
        "Plays all sounds at a similar loudness",
    "voiceAudioSettings.shareVocalCut": "Keep voices clear over shared audio",
    "voiceAudioSettings.shareVocalCutHint":
        "Lowers speech frequencies in shared and soundboard audio",
    "voiceAudioSettings.shareVocalCutOnlyTalking":
        "Only while someone is talking",
    "voiceAudioSettings.shareVocalCutOnlyTalkingHint":
        "Share sound plays in full when nobody is speaking.",
    "voiceAudioSettings.pushToTalk": "Push to talk",
    "voiceAudioSettings.pushToTalkHint":
        "Your mic only sends while you hold the key",
    "voiceAudioSettings.pushToTalkNoKey":
        "Push to talk needs a key before it can work.",
    "voiceAudioSettings.pushToTalkSetKey": "Set a push to talk key",
    "voiceAudioSettings.camera": "Camera",
    "voiceAudioSettings.cameraDisabled": "Disabled",
    "voiceAudioSettings.mirrorMyCamera": "Mirror my camera",
    "voiceAudioSettings.flipYourOwnPreviewOthersAlways":
        "Only your own preview. Others see you normally.",
    "voiceAudioSettings.cannotWatch": "Video I can't watch",
    "voiceAudioSettings.cannotWatchHint":
        "Pick the codecs that show nothing (or a black picture) on this device. Others in the call then send you H.264 instead. Zam also fills this in when a stream arrives and never decodes.",
    "voiceAudioSettings.videoCodec": "Video codec",
    "voiceAudioSettings.videoCodecHint":
        "Automatic picks the best one everyone can play",
    "voiceAudioSettings.videoCodecAuto": "Automatic",
    "voiceAudioSettings.adaptiveStream": "Adaptive video quality",
    "voiceAudioSettings.adaptiveStreamHint":
        "Saves data. Applies from your next call.",
    "voiceAudioSettings.shareSmoothing": "Smooth incoming screen shares",
    "voiceAudioSettings.shareSmoothingHint":
        "Less stutter, but delays the picture by this much",
    "voiceAudioSettings.shareSmoothingOff": "Off",
    "voiceAudioSettings.stopPreview": "Stop preview",
    "voiceAudioSettings.preview": "Preview",
    "voiceAudioSettings.callSounds": "Call sounds",
    "voiceAudioSettings.playCallSounds": "Play call sounds",
    "voiceAudioSettings.customJoinSounds": "Play others' join sounds",
    "voiceAudioSettings.customJoinSoundsHint":
        "The sound each person picked when they join",
    "voiceAudioSettings.yourJoinSound": "Your join sound",
    "voiceAudioSettings.yourJoinSoundHint":
        "What others hear when you join a call.",
    "voiceAudioSettings.yourJoinSoundEmpty":
        "Add sounds to your soundboard to pick one.",
    "voiceAudioSettings.soundVolume": "Sound volume",
    "voiceAudioSettings.ringing": "Ringing",
    "voiceAudioSettings.ringForIncomingDmCalls": "Ring for incoming DM calls",
    "voiceAudioSettings.directMessagesRingRoomsNeverDo":
        "Calls in rooms never ring",
    "voiceAudioSettings.ringtoneVolume": "Ringtone volume",
    "voiceAudioSettings.ringtone": "Ringtone",
    "voiceAudioSettings.ringtoneDefault": "Default",
    "voiceAudioSettings.ringtonePluginOption": "{name} ({plugin})",
    "voiceAudioSettings.ringtoneUnavailable":
        "Plugin ringtone (plugin not loaded)",
    "voiceAudioSettings.fullScreenCalls": "Show calls on the lock screen",
    "voiceAudioSettings.fullScreenCallsHint":
        "Wakes the screen. Android asks for this separately.",
    "voiceAudioSettings.fullScreenCallsAllow": "Allow",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions":
        "Microphone unavailable - check browser permissions",
    "voiceAudioSettings.microphoneUnavailableCheckBrowserPermissions.app":
        "Zam can't use the microphone.",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions":
        "Camera unavailable - check browser permissions",
    "voiceAudioSettings.cameraUnavailableCheckBrowserPermissions.app":
        "Zam can't use the camera.",

    // src/lib/components/layout/VoiceCallPanel.svelte
    "voiceCallPanel.enableAudio": "Enable audio",
    "voiceCallPanel.openCallView": "Open call view",
    "voiceCallPanel.connectionStats": "Connection stats",
    "voiceCallPanel.openCall": "Open call",
    "voiceCallPanel.openCallWithVideo":
        "Open call ({n, plural, one {# video} other {# videos}})",
    "voiceCallPanel.sharingYourScreen": "Sharing your screen",
    "voiceCallPanel.shareQuality": "Screen share quality",
    "callStats.title": "Call connection",
    "callStats.copyJson": "Copy as JSON",
    "callStats.copied": "Copied call stats",
    "callStats.copyFailed": "Could not copy",
    "callStats.loading": "Measuring...",
    "callStats.notInCall": "Not in a call",
    "callStats.tcpWarning":
        "Media is going over TCP. A lost packet holds up everything behind it until it is resent, which shows up as audio falling behind or drifting out of sync. A firewall or network blocking UDP usually causes this.",
    "callStats.serverSwitchedTcp":
        "The call server has switched you to TCP: it no longer offers UDP to this device. It does that after a UDP connection fails or drops while signalling keeps working, and remembers it for this call, so rejoining from this device stays on TCP for a while. Your network may well carry UDP fine; this isn't the same as a firewall blocking it.",
    "callStats.serverCandidates": "Server candidates",
    "callStats.serverCandidatesNoUdp": "TCP only (switched by server)",
    "callStats.publishing": "publishing",
    "callStats.listening": "listening",
    "callStats.signalRtt": "Signalling ping",
    "callStats.yourQuality": "Your connection",
    "callStats.sending": "Sending",
    "callStats.receiving": "Receiving",
    "callStats.participant": "Participant",
    "callStats.theirQuality": "Their connection",
    "callStats.loss": "Loss",
    "callStats.jitter": "Jitter",
    "callStats.buffer": "Buffer",
    "callStats.legend":
        "Their connection is the server's grade of that person's link, so a poor grade there points at their network, not yours. Loss and jitter are for their audio as it reaches you, over the last second.",
    "callStats.noTransport": "Not connected",
    "callStats.video": "Video",
    "callStats.videoChecking": "Checking…",
    "callStats.videoSending": "Sending",
    "callStats.videoNotSending": "Not being sent yet",
    "callStats.videoCaptureEnded": "Capture stopped: start it again",
    "callStats.videoCaptureStalled":
        "No new frames: the shared window may be minimized or covered, or the camera is busy",
    "callStats.videoPlaying": "Playing",
    "callStats.videoNotSubscribed": "Not received yet",
    "callStats.videoHiddenByYou": "Hidden by you",
    "callStats.videoTurnedOff": "Turned off by them",
    "callStats.videoPausedByServer":
        "Paused by the call server: your connection can't take it right now",
    "callStats.videoNoPackets":
        "Nothing is arriving: check their sending side, or your connection",
    "callStats.videoCantDecrypt":
        "Arriving but can't be decrypted: one of you may be on an older Zam, or the key hasn't arrived",
    "callStats.videoCantDecode":
        "Arriving but this device can't decode it: try another video codec in the screen-share quality menu",
    "callStats.videoNotShown":
        "Received, not on screen: open the call view to watch",
    "callStats.videoNotPainting":
        "Decoded but not being drawn: try closing and reopening the call view",
    "callStats.capture": "Capture",
    "callStats.framesArrivedDecoded": "Frames arriving / decoded",
    "callStats.framesEncoded": "Frames encoded",
    "callStats.onScreen": "On screen",
    "callStats.onScreenNo": "No",
    "callStats.onScreenNoPicture": "No picture yet",
    "callStats.decryptErrors": "Decryption errors",
    "callStats.trackState": "Track",
    "callStats.trackNoFrames": "No frames right now",
    "callStats.proxyRoute": "Proxy",
    "callStats.routeSignalling": "Call server connection",
    "callStats.routeSending": "Media you send",
    "callStats.routeReceiving": "Media you receive",
    "callStats.routeDirect": "Direct",
    "callStats.routeProxy": "Through {proxy}",
    "callStats.path": "Path",
    "callStats.iceRtt": "ICE ping",
    "callStats.mediaRtt": "Media ping",
    "callStats.upload": "Upload",
    "callStats.download": "Download",
    "callStats.availableUpload": "Available upload",
    "callStats.outgoingLoss": "Outgoing loss",
    "callStats.remoteAddress": "Server address",
    "callStats.candidates": "Candidates",
    "callStats.pathUdp": "UDP (direct)",
    "callStats.pathTcp": "TCP",
    "callStats.pathRelayUdp": "TURN relay (UDP)",
    "callStats.pathRelayTcp": "TURN relay (TCP)",
    "callStats.pathRelayTls": "TURN relay (TLS)",
    "callStats.pathUnknown": "Unknown",
    "callStats.qualityExcellent": "Excellent",
    "callStats.qualityGood": "Good",
    "callStats.qualityPoor": "Poor",
    "callStats.qualityLost": "Lost",
    "callStats.qualityUnknown": "Unknown",
    "callStats.streams": "Media streams",
    "callStats.you": "You",
    "callStats.sourceMicrophone": "Microphone",
    "callStats.sourceCamera": "Camera",
    "callStats.sourceScreenShare": "Screen share",
    "callStats.sourceScreenShareAudio": "Screen share audio",
    "callStats.sourceUnknown": "Other track",
    "callStats.sent": "sent",
    "callStats.received": "received",
    "callStats.layer": "layer {rid}",
    "callStats.codec": "Codec",
    "callStats.codecOptions": "Codec options",
    "callStats.bitrate": "Bitrate",
    "callStats.bitrateTarget": "{rate} of max {target}",
    "callStats.packetDuration": "Audio per packet",
    "callStats.resolution": "Resolution",
    "callStats.encoder": "Encoder",
    "callStats.decoder": "Decoder",
    "callStats.hardware": "hardware",
    "callStats.software": "software",
    "callStats.limitedBy": "Held back by",
    "callStats.limitCpu": "CPU",
    "callStats.limitBandwidth": "bandwidth",
    "callStats.limitNone": "nothing",
    "callStats.shareHeldByViewers":
        "A viewer can't keep up: your share is held at {rate} Mbps",
    "callStats.limitOther": "other",
    "callStats.frameTime": "Time per frame",
    "callStats.resent": "Resent",
    "callStats.droppedFrames": "Dropped frames",
    "callStats.nackPli": "NACK / PLI",
    "callStats.softwareEncodeHint":
        "Your video is encoded in software, which costs CPU and can drop frames under load. Settings > Debug shows whether hardware video encoding is available (video_encode under Feature status).",
    "callStats.cpuLimitHint":
        "The video encoder is lowering quality because the CPU can't keep up.",
    "callStats.micTitle": "Your microphone",
    "callStats.micFilter": "Noise suppression",
    "callStats.micSpeed": "Processing speed",
    "callStats.micSteppedDown":
        "This device was too slow for the chosen noise suppression. A lighter one is running.",
    "callStats.incomingFilterOff":
        "This device was too slow to filter other people's voices. You hear them unfiltered.",
    "callStats.backendCpu": "CPU",
    "callStats.backendGpu": "GPU",
    "callStats.backendNpu": "NPU",
    "voiceCallPanel.unmute": "Unmute",
    "voiceCallPanel.undeafen": "Undeafen",
    "voiceCallPanel.deafen": "Deafen",
    "voiceCallPanel.disconnect": "Disconnect",
    "voiceCallPanel.moreControls": "More call controls",

    // src/lib/components/messages/VoiceMessagePlayer.svelte
    "voiceMessagePlayer.seek": "Seek",
    "voiceMessagePlayer.speed": "Playback speed",
    "voiceMessagePlayer.voiceMessage": "Voice message",
    "midiPlayer.play": "Play",
    "midiPlayer.pause": "Pause",
    "midiPlayer.seek": "Position",
    "midiPlayer.volume": "Volume",

    // src/lib/components/messages/VoiceRecorder.svelte
    "voiceRecorder.cancelRecording": "Cancel recording",
    "voiceRecorder.stop": "Stop",
    "voiceRecorder.discard": "Discard",
    "voiceRecorder.discardRecording": "Discard recording",
    "voiceRecorder.voiceMessage": "Voice message",
    "voiceRecorder.sending": "Sending…",
    "voiceRecorder.send": "Send",
    "voiceRecorder.microphoneAccessWasDenied": "Microphone access was denied.",
    "voiceRecorder.recordingFailed": "Recording failed.",
    "voiceRecorder.nothingWasRecorded": "Nothing was recorded.",
    "voiceRecorder.failedToSendVoiceMessage": "Failed to send voice message",

    // src/lib/components/settings/WhatsNew.svelte
    "whatsNew.whatSNew": "What's New",
    "whatsNew.loadingReleaseNotes": "Loading release notes…",
    "whatsNew.releaseNotesUnavailable": "Release notes unavailable.",
    "whatsNew.viewOnGithub": "View on GitHub",

    // src/lib/components/layout/WhatsNewModal.svelte
    "whatsNewModal.whatSNew": "What's New",
    "whatsNewModal.whatSNewSince": "What's New since v{from}",
    "whatsNewModal.whatSNewInV": "What's New in v{APP_VERSION}",
    "whatsNewModal.releaseNotesUnavailable": "Release notes unavailable.",
    "whatsNewModal.viewOnGithub": "View on GitHub",
    "whatsNewModal.gotIt": "Got it",

    // src/lib/components/layout/VerificationRequestCard.svelte
    "verificationRequestCard.verifyYourOtherSession":
        "Verify your other session",
    "verificationRequestCard.verificationRequest": "Verification request",
    "verificationRequestCard.anotherOfYourSessions": "Another of your sessions",

    // src/lib/components/messages/CallEventCard.svelte
    "callEventCard.missedCall": "Missed call",
    "callEventCard.ongoingCall": "Ongoing call",
    "callEventCard.callEnded": "Call ended",

    // src/lib/components/messages/ComposerActionsMenu.svelte
    "composerActionsMenu.uploadAFile": "Upload a file",
    "composerActionsMenu.camera": "Camera",
    "composerActionsMenu.recordVideo": "Record video",
    "composerActionsMenu.photosAndVideos": "Photos & videos",
    "composerActionsMenu.files": "Files",
    "composerActionsMenu.more": "More actions",
    "gallery.allowTitle": "See your photos here",
    "gallery.allowBody":
        "Allow access to your photos and videos to attach them without leaving the chat.",
    "gallery.allow": "Allow access",
    "gallery.openSettings": "Open settings",
    "gallery.limited": "Only the photos you chose are shown.",
    "gallery.change": "Change",
    "gallery.empty": "No photos or videos",
    "gallery.loadFailed": "Couldn't load your photos",
    "gallery.readFailed": "Couldn't attach {name}",
    "composerActionsMenu.sendFileDirectly": "Send file directly",
    "composerActionsMenu.createPoll": "Create poll",
    "composerActionsMenu.recordVoiceMessage": "Record voice message",
    "composerActionsMenu.shareLocation": "Share location",
    "composerActionsMenu.createThread": "Create thread",
    "composerActionsMenu.insertTimestamp": "Insert timestamp",
    "timestampPicker.title": "Insert a timestamp",
    "timestampPicker.dateAndTime": "Date and time",
    "timestampPicker.format": "Format",
    "timestampPicker.insert": "Insert",
    "timestampPicker.cancel": "Cancel",
    "timestampPicker.styleShortTime": "Short time",
    "timestampPicker.styleLongTime": "Long time",
    "timestampPicker.styleShortDate": "Short date",
    "timestampPicker.styleLongDate": "Long date",
    "timestampPicker.styleShortDateTime": "Short date and time",
    "timestampPicker.styleLongDateTime": "Long date and time",
    "timestampPicker.styleRelative": "Relative",
    "composerActionsMenu.inviteToGame": "Invite to game",
    "gameInvite.title": "Invite to game",
    "gameInvite.game": "Game",
    "gameInvite.note": "Note (optional)",
    "gameInvite.notePlaceholder": "Say something…",
    "gameInvite.send": "Send invite",
    "gameInvite.noGames": "No running Steam game can be invited right now.",
    "gameInvite.failedToSend": "Couldn't send the invite.",
    "gameInvite.cardTitle": "Game invite",
    "gameInvite.sourceSteam": "Steam",
    "gameInvite.partySize": "{current} of {max} in party",
    "gameInvite.confirmSteam": "Launch {game} with arguments: {connect}",
    "gameInvite.confirmLobby": "Join {game}'s lobby",
    "gameInvite.joinGame": "Join game",
    "gameInvite.joinSent": "Join sent to the game.",
    "gameInvite.openInDesktop": "Open in the Zam desktop app to join.",
    "gameInvite.joinUnsupported":
        "Joining this game is not supported on this computer.",
    "gameInvite.joinInvalid": "This invite is not valid.",
    "gameInvite.joinFailed": "Couldn't join the game.",

    // src/lib/components/messages/Reactions.svelte
    "reactions.couldNotAddReaction": "Could not add reaction",

    // src/lib/components/ui/QrScanner.svelte
    "qrScanner.startingTheCamera": "Starting the camera…",
    "qrScanner.cameraAccessWasDenied": "Camera access was denied.",
    "qrScanner.noCameraWasFoundOnThis": "No camera was found on this device.",
    "qrScanner.theCameraIsAlreadyInUse":
        "The camera is already in use by another app.",
    "qrScanner.couldNotOpenTheCameraA":
        "Could not open the camera. A secure (https) connection is required.",
    "qrScanner.codeFoundCheckingIt": "Code found - checking it…",
    "qrScanner.couldNotStartVerificationWithThat":
        "Could not start verification with that code.",
    "qrScanner.thatIsnTAVerificationCode": "That isn't a verification code.",
    "qrScanner.thisDeviceHasNoCameraAvailable":
        "This device has no camera available.",
    "qrScanner.couldNotStartTheCameraPreview":
        "Could not start the camera preview.",
    "qrScanner.pointTheCameraAtTheirCode": "Point the camera at their code.",

    // src/lib/desktopContextMenu.ts
    "desktopContextMenu.failedToSaveImage": "Failed to save image",

    // src/lib/matrix/client.ts
    "client.serverAutoDiscoveryFailedUsingThe":
        "Server auto-discovery failed - using the address as typed",
    "client.discoveredHomeserverFailedValidation":
        "Discovered homeserver failed validation",
    "client.thisHomeserverDoesnTSupportSliding":
        "This homeserver doesn't support sliding sync, so classic sync is being used instead.",
    "client.notLoggedIn": "Not logged in",
    "client.creatorsNotInvited":
        "The room was made, but these people couldn't be invited: {users}",
    "client.creatorsNeedRoomV12":
        "Additional creators need room version 12 or newer, and this server doesn't offer it.",
    "client.oauthProviderChanged":
        "The server's sign-in provider changed. Please try again.",
    "client.thisEventTypeCannotBeForwarded":
        "This event type cannot be forwarded",
    "client.notConnected": "Not connected",
    "client.thisServerDoesNotAllowSigning":
        "This server does not allow signing out sessions with a password - use its account page instead.",
    "client.incorrectPassword": "Incorrect password",
    "client.thisServerDoesNotAllowConfirming":
        "This server does not allow confirming this action with a password - use its account page instead.",
    "client.directMessages": "Direct messages",
    "client.messagesInDirectMessageRooms": "Messages in direct message rooms",
    "client.rooms": "Rooms",
    "client.messagesInAllOtherRooms": "Messages in all other rooms",
    "client.fullMatrixIdMentions": "Full Matrix ID mentions",
    "client.messagesUsingYourFullUserHomeserver":
        "Messages using your full @user:homeserver ID",
    "client.displayNameMentions": "Display name mentions",
    "client.messagesContainingYourDisplayName":
        "Messages containing your display name",
    "client.usernameMentions": "Username mentions",
    "client.messagesContainingYourUsernameWithoutServer":
        "Messages containing your username (without server)",
    "client.roomMentions": "@room mentions",
    "client.messagesUsingRoomToNotifyEveryone":
        "Messages using @room to notify everyone",
    "client.invitations": "Invitations",
    "client.whenYouAreInvitedToA": "When you are invited to a room",
    "client.polls": "Polls",
    "client.pollsStartedOrEndedInRooms":
        "Polls started or ended in rooms and direct messages",
    "client.thisRoom": "this room",
    "client.keywordCannotStartWith": "Keyword cannot start with '.'",
    "client.room": "Room",
    "client.enterAShortcode": "Enter a shortcode.",
    "client.useOnlyLettersNumbersDotsUnderscores":
        "Use only letters, numbers, underscores, and hyphens, up to 100 characters.",
    "client.chooseAtLeastOneUsage": "Choose at least one usage.",
    "client.imageNotFound": "Image not found.",
    "client.noPermissionToEditPack":
        "You don't have permission to edit this pack.",
    "client.invalidPowerLevels": "Invalid power levels: {shapeError}",
    "client.roomCreatorsPowerLevelCannotBe":
        "Room creators' power level cannot be set in v12 rooms",
    "client.restrictedJoinRequiresAtLeastOne":
        "Restricted join requires at least one parent space",
    "client.orderMustBeAtMost50":
        "Order must be at most 50 printable-ASCII characters (space to ~)",
    "client.cannotSetSuggestedOnASpace":
        "Cannot set suggested on a space child with no via",
    "client.pollHasNoEventId": "Poll has no event id",
    "client.unsupportedPoll": "Unsupported poll",
    "client.youCanTCloseThisPoll": "You can't close this poll",
    "client.microphoneDisconnectedSwitchedToTheDefault":
        "Microphone disconnected - switched to the default device",
    "client.cameraDisconnected": "Camera disconnected",
    "client.cameraIsDisabledInSettings":
        "Your camera is disabled in Voice & Video settings",
    "client.unknownRoom": "Unknown room",
    "client.theServerRejectedItYouMay":
        "the server rejected it - you may lack permission to join calls in this room",
    "client.callMembershipFailed": "Call membership failed: {detail}",
    "client.voiceServerRejectedTheJoin":
        "Voice server rejected the join ({status})",
    "client.voiceCallDisconnected": "Voice call disconnected",
    "client.couldNotReachCallServer":
        "Couldn't connect to {server}, so you may not hear some people in this call.",
    "client.yourMicrophoneAppearsSilentCheckYour":
        "Your microphone appears silent - check your input device",
    "client.micLostAfterBackground":
        "Your microphone was taken by another app. Tap mute twice to get it back.",
    "client.audioDeviceError": "Audio device error: {message}",
    "client.couldnTSwitchToThatKept":
        "Couldn't switch to that {what} - kept your previous one",
    "client.couldnTSwitchToThatUsing":
        "Couldn't switch to that {what} - using the default device",
    "client.couldnTSwitchToThatPick":
        "Couldn't switch to that {what} - pick another device",
    "client.encryptedCallsUnsupported":
        "This call is end-to-end encrypted, and this browser can't encrypt call media. Try a recent Chrome, Firefox or Safari, or the desktop app.",
    "client.encryptedCallsUnsupported.app":
        "This call is end-to-end encrypted, and Zam can't encrypt call media on this device. Update Zam and your system, or join from another device.",
    "client.codecCouldNotBeDecoded":
        "This device can't decode {codec} video. Asking for H.264 instead.",
    "client.couldNotSwitchVideoCodec": "Couldn't switch the video codec",
    "client.androidShareNeedsWebView":
        "Screen sharing in this room needs a newer Android System WebView.",
    "client.screenShareStopped": "Screen sharing stopped.",
    "client.couldNotStartScreenShare": "Could not start screen share",
    "client.couldNotShareScreenAudio": "Screen share started without its audio",
    "client.couldnTChangeScreenShareQuality":
        "Couldn't change screen share quality",
    "client.couldNotStartTheCameraCheck":
        "Could not start the camera - check permissions",
    "client.couldnTApplyAudioProcessingChange":
        "Couldn't apply audio processing change ({error})",
    "client.deviceNounMicrophone": "microphone",
    "client.deviceNounCamera": "camera",

    // src/lib/matrix/crypto.ts
    "crypto.couldNotStartTheEmojiCheck": "Could not start the emoji check",
    "crypto.couldNotCancelTheVerification": "Could not cancel the verification",
    "crypto.noCodeAvailableTheOtherSide":
        "No code available - the other side can't scan one.",
    "crypto.couldNotGenerateAQrCode": "Could not generate a QR code",
    "crypto.thatCodeDoesnTMatchThis":
        "That code doesn't match this verification",
    "crypto.couldNotConfirmTheQrMatch": "Could not confirm the QR match",
    "crypto.couldNotCancelTheQrMatch": "Could not cancel the QR match",
    "crypto.encryptionIsNotReadyOnThis":
        "Encryption is not ready on this session",
    "crypto.roomIsNotEncrypted": "This room isn't encrypted.",
    "crypto.roomKeyDiscarded":
        "Your next message here will use a new room key, shared with every session in the room again.",
    "crypto.encryptionKeysUnchecked":
        "Couldn't check this session's encryption keys with the server. Check your connection and reload.",
    "crypto.encryptionKeysUnchecked.app":
        "Couldn't check this session's encryption keys with the server. Check your connection and restart Zam.",
    "crypto.encryptionDataLost":
        "This session's encryption data was lost (cleared browser data or a reinstall), so it was signed out to keep others from encrypting to keys it no longer has. Sign in again.",
    "crypto.encryptionDataLost.app":
        "This session's encryption data was lost (cleared app data or a reinstall), so it was signed out to keep others from encrypting to keys it no longer has. Sign in again.",
    "crypto.restoredFromVault":
        "Your encryption data was lost from storage and has been restored from this device's backup.",
    "crypto.accountApprovalCancelled":
        "Approval on your account page was cancelled.",
    "crypto.accountPasswordRequired":
        "This server needs your account password to confirm this.",
    "crypto.thisServerCanTConfirmEncryption":
        "This server can't confirm encryption setup with a password - use its account page instead.",
    "crypto.incorrectPassword": "Incorrect password",
    "crypto.failedToGenerateARecoveryKey": "Failed to generate a recovery key",
    "crypto.yourOldRecoveryWasResetBut":
        "Your old recovery was reset, but setting up the new one failed.",
    "crypto.thatKeyDoesnTMatchThis":
        "That key doesn't match this account's backup on the server.",
    "crypto.thatDoesnTLookLikeA":
        "That doesn't look like a valid recovery key. Check for typos and try again.",
    "crypto.thisAccountHasNoRecoverySet":
        "This account has no recovery set up yet. Set up recovery first on a session that has your keys.",
    "crypto.thatRecoveryKeyDoesnTMatch":
        "That recovery key doesn't match this account. Check for typos and try again.",
    "crypto.thisAccountSRecoveryWasnT":
        "This account's recovery wasn't set up with a passphrase. Use your recovery key instead.",
    "crypto.couldnTUseYourPassphraseOn":
        "Couldn't use your passphrase on this device. Try your recovery key instead.",
    "crypto.thatPassphraseDoesnTMatchThis":
        "That passphrase doesn't match this account. Check for typos and try again.",

    // src/lib/matrix/media.ts
    "media.notLoggedIn": "Not logged in",
    "media.failedToFetchAttachment": "Failed to fetch attachment: {status}",
    "media.encryptedAttachmentHasAnInvalidUrl":
        "Encrypted attachment has an invalid URL",
    "media.failedToFetchEncryptedAttachment":
        "Failed to fetch encrypted attachment: {status}",
    "media.uploadInterrupted":
        "The upload was interrupted. Check your connection and try again.",

    // src/lib/matrix/pluginHost.ts
    "pluginHost.mediaWasUploadedByADifferent":
        "Media was uploaded by a different account",
    "pluginHost.notLoggedIn": "Not logged in",
    "pluginHost.notConnected": "Not connected",

    // src/lib/matrix/runtime.ts
    "runtime.notLoggedIn": "Not logged in",

    // src/lib/plugins/builtins/double-tap-reply/index.ts
    "doubleTapReply.doubleTapSwipeActions": "Double-tap & swipe actions",
    "doubleTapReply.doubleTapAMessageToReply":
        "Double-tap a message to reply, react, or edit, or swipe it left to reply / edit.",
    "doubleTapReply.doubleTapYourMessages": "Double-tap your messages",
    "doubleTapReply.nothing": "Nothing",
    "doubleTapReply.reaction": "Reaction",
    "doubleTapReply.reply": "Reply",
    "doubleTapReply.edit": "Edit",
    "doubleTapReply.doubleTapOtherMessages": "Double-tap other messages",
    "doubleTapReply.reactionEmoji": "Reaction emoji",
    "doubleTapReply.sentWhenADoubleTapAction":
        "Sent when a double-tap action is set to Reaction.",
    "doubleTapReply.swipeToReplyEdit": "Swipe to reply / edit",
    "doubleTapReply.swipeAMessageLeftToReply":
        "Swipe a message left to reply; swipe your own further to edit.",
    "doubleTapReply.swipeDistanceToEdit": "Swipe distance to edit",
    "doubleTapReply.swipeEditDistanceDesc":
        "How far you swipe your own message left to edit it, as a share of the screen width. Shorter swipes reply.",
    "doubleTapReply.failedToReact": "Failed to react",

    // src/lib/plugins/builtins/slash-fun/index.ts
    "slashFun.sendAnActionMessage": "Send an action message",
    "slashFun.appendToYourMessage": "Append ¯\\_(ツ)_/¯ to your message",
    "slashFun.appendToYourMessage2": "Append (╯°□°)╯︵ ┻━┻ to your message",
    "slashFun.appendToYourMessage3": "Append ┬─┬ ノ( ゜-゜ノ) to your message",
    "slashFun.appendToYourMessage4": "Append ( ͡° ͜ʖ ͡°) to your message",
    "slashFun.sendYourMessageAsASpoiler": "Send your message as a spoiler",
    "slashFun.sendYourMessageWithoutMarkdownFormatting":
        "Send your message without markdown formatting",
    "slashFun.funSlashCommands": "Fun slash commands",
    "slashFun.noveltySlashCommandsMeShrugTableflip":
        "Novelty slash commands: /me, /shrug, /tableflip, /unflip, /lenny, /spoiler, /plain.",

    // src/lib/plugins/builtins/text-replacer/index.ts
    "textReplacer.textReplacer": "Text replacer",
    "textReplacer.applyYourOwnStringOrRegex":
        "Apply your own string or regex substitutions to outgoing message text.",
    "textReplacer.replacementRules": "Replacement rules",
    "textReplacer.appliedToYourOutgoingMessageText":
        "Applied to your outgoing message text in order. Recipients see standard text.",
    "textReplacer.find": "Find",
    "textReplacer.textOrPattern": "text or pattern",
    "textReplacer.replaceWith": "Replace with",
    "textReplacer.regex": "Regex",
    "textReplacer.ignoreCase": "Ignore case",
    "previewRewriter.name": "Link preview rewriter",
    "previewRewriter.description":
        "Fetch link previews from a different address, e.g. a mirror of a site your homeserver cannot reach.",
    "previewRewriter.rules": "Rewrite rules",
    "previewRewriter.rulesDescription":
        "Applied in order to the address a preview is fetched from. The link itself is not changed.",

    // src/lib/plugins/builtins/message-link-pill/index.ts
    "messageLinkPill.name": "Message link pills",
    "messageLinkPill.description":
        "Shows pasted message links as a compact pill naming the room or DM they point to, and highlights the matching preview when you hover one.",
    "messageLinkPill.viewMessage": "View message",
    "messageLinkPill.viewMessageIn": "View quoted message in {room}",
    "messageLinkPill.viewQuotedMessage": "View quoted message",

    // src/lib/plugins/pluginBoot.ts
    "pluginBoot.noPluginSyncDataOnYour":
        "No plugin sync data on your account yet.",
    "pluginBoot.theSyncDataOnYourAccount":
        "The sync data on your account is malformed.",
    "pluginBoot.autoUpdateFailed": "Auto-update failed: {value}",

    // src/lib/plugins/pluginPin.ts
    "pluginPin.pluginIdMismatchIndexListsManifest":
        'Plugin id mismatch: index lists "{entryId}", manifest declares "{manifestId}"',
    "pluginPin.cannotInstallPluginWithIdIt":
        'Cannot install plugin with id "{manifestId}": it is a built-in plugin',
    "pluginPin.pluginIsAlreadyInstalledFromA":
        'Plugin "{manifestId}" is already installed from a different repository',

    // src/lib/plugins/repo.ts
    "repo.repoReferenceMustBeAString": "Repo reference must be a string",
    "repo.repoReferenceCannotBeEmpty": "Repo reference cannot be empty",
    "repo.branchCannotBeEmpty": "Branch cannot be empty",
    "repo.branchCannotContain": "Branch cannot contain '..'",
    "repo.invalidRepoReferenceExtraPathSegments":
        "Invalid repo reference: extra path segments (not /tree/<branch>)",
    "repo.invalidRepoReferenceMustBeOwner":
        "Invalid repo reference: must be owner/repo",
    "repo.ownerCannotBeEmpty": "Owner cannot be empty",
    "repo.invalidOwnerMustMatchAZa":
        "Invalid owner: must match [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.repoCannotBeEmpty": "Repo cannot be empty",
    "repo.invalidRepoMustMatchAZa":
        "Invalid repo: must match [A-Za-z0-9][A-Za-z0-9._-]*",
    "repo.customRepoNeedsHttps": "Repos outside GitHub must use https://",
    "repo.invalidRepoHost": "Invalid server address",

    // src/lib/plugins/repoList.ts
    "repoList.enterARepoOwnerRepoOr":
        "Enter a repo (owner/repo or a GitHub URL).",
    "repoList.thatIsTheOfficialRepoAlready":
        "That is the official repo (already included).",
    "repoList.thatRepoIsAlreadyAdded": "That repo is already added.",
    "repoList.enterACustomRepoUrl":
        "Enter the repo's address, like https://git.example.com/owner/repo.",
    "repoList.notAGithubRepo":
        "That isn't a GitHub repo. Choose Custom for other servers.",

    // src/lib/stores/gifSearch.svelte.ts
    "gifSearch.couldNotLoadGifsTryAgain": "Couldn't load GIFs - try again.",
    "gifSearch.couldnTReachKlipyTryAgain": "Couldn't reach KLIPY - try again.",

    // src/lib/stores/liveLocation.svelte.ts
    "liveLocation.youCanTShareLiveLocation":
        "You can't share live location in this room.",
    "liveLocation.couldnTStartLiveLocation": "Couldn't start live location",
    "liveLocation.expired": "Expired",
    "liveLocation.lessThanAMinuteLeft": "less than a minute left",
    "liveLocation.minLeft": "{totalMin} min left",
    "liveLocation.hLeft": "{h} h left",
    "liveLocation.hMinLeft": "{h} h {m} min left",
    "liveLocation.justNow": "just now",
    "liveLocation.sAgo": "{floor} s ago",
    "liveLocation.minAgo": "{floor} min ago",
    "liveLocation.hAgo": "{floor} h ago",
    "liveLocation.n15Minutes": "15 minutes",
    "liveLocation.n1Hour": "1 hour",
    "liveLocation.n8Hours": "8 hours",

    // src/lib/stores/outbox.svelte.ts
    "outbox.failedToSend": "Failed to send",

    // src/lib/stores/settings.svelte.ts
    "settings.couldNotReadThatFile": "Could not read that file.",
    "settings.thatFileIsnTAValid": "That file isn't a valid font.",
    "settings.fontCouldnTBeSavedOn": "Font couldn't be saved on this device.",
    "settings.themePresetRemovedRemotely":
        'Theme preset "{name}" was deleted on another device.',
    "settings.cannotSaveAPresetWithBuilt":
        "Cannot save a preset with built-in name: {name}",

    // src/lib/stores/shareInbox.svelte.ts
    "shareInbox.youReOfflineTheShareWas":
        "You're offline: the share was added to the composer",
    "shareInbox.sendingTheShare": "Sending the share…",
    "shareInbox.couldnTSendTheShare": "Couldn't send the share",

    // src/lib/stores/verification.svelte.ts
    "verification.finishingAnotherVerificationFirstTryAgain":
        "Finishing another verification first. Try again.",
    "verification.waitingForTheOtherSideTo":
        "Waiting for the other side to accept…",
    "verification.acceptedSettingUpTheCheck":
        "Accepted - setting up the check…",
    "verification.verifying": "Verifying…",
    "verification.sessionVerified": "Session verified",
    "verification.userVerified": "User verified",
    "verification.verificationCancelled": "Verification cancelled",
    "verification.verified": "Verified",
    "verification.unverified": "Unverified",
    "verification.signedByYou": "Signed by you",
    "verification.notSignedByOwner": "Not signed by owner",
    "verification.verifyWithAnotherDevice": "Verify with another device",
    "verification.useAnotherDevice": "Use another device",
    "verification.couldNotSendVerificationRequest":
        "Could not send the verification request",
    "verification.sessionNotKnownYet":
        "This session doesn't know about that one yet. Wait a few seconds and try again, or start verification from the new session.",
    "verification.accountHasNoIdentity":
        "Your account's cross-signing keys aren't on the server, so your other sessions can't verify this one. Open Settings > Security & Encryption on the session where you set up recovery: if it offers to upload your keys, do that. If you never set up recovery, set it up on any session.",
    "verification.sessionHasNoKeys":
        "That session hasn't published its encryption keys, so it can't be verified or receive encrypted messages. Sign it out and sign back in.",
    "verification.sessionKeysRejected":
        "That session's encryption keys were rejected by this session. Sign it out and sign back in.",
    "verification.identityChanged": "Identity changed",
    "verification.couldnTAcceptThisRequestTry":
        "Couldn't accept this request. Try again.",

    // src/lib/stores/voiceCall.svelte.ts
    "voiceCall.couldnTLoadTheCallComponent":
        "Couldn't load the call component. Check your connection, then reload the page to try again.",
    "voiceCall.couldnTLoadTheCallComponent.app":
        "Couldn't load the call component. Check your connection, then restart Zam to try again.",
    "voiceCall.rejoin": "Rejoin",
    "voiceCall.rejoinVoicePrompt":
        "You were in a voice call in {room}. Rejoin?",
    "voiceCall.rejoinVideoPrompt":
        "You were in a video call in {room}. Rejoin?",
    "voiceCall.couldNotJoinTheVoiceCall": "Could not join the voice call",
    "voiceCall.joinedWithoutAMicrophone":
        "Your microphone isn't available - you can still listen and share your screen",
    "voiceCall.couldNotMuteYourMicrophone": "Could not mute your microphone",
    "voiceCall.couldNotUnmuteYourMicrophoneCheck":
        "Could not unmute your microphone - check your input device",
    "voiceCall.connecting": "Connecting…",
    "voiceCall.startedSharing": "{name} is sharing their screen",
    "voiceCall.watch": "Watch",
    "voiceCall.voiceConnected": "Voice connected",
    "voiceCall.reconnecting": "Reconnecting…",
    "voiceCall.gpuGivenUp":
        "Graphics kept crashing, so the GPU is off until Zam restarts and video is encoded in software.",
    "voiceCall.gpuRecovered":
        "Graphics restarted, so the call reconnected to keep video encoding on the GPU.",
    "voiceCall.gpuEncodeCrashed":
        "The graphics driver crashed while encoding your video, so Zam encodes it in software from now on. If your screen share stopped, start it again.",
    "voiceCall.restartZam": "Restart Zam",
    "voiceCall.youWereBannedFromThisRoom":
        "You were banned from this room - call ended",
    "voiceCall.youLeftThisRoomCallEnded": "You left this room - call ended",
    "voiceCall.youWereRemovedFromThisRoom":
        "You were removed from this room - call ended",

    // src/lib/update.ts
    "update.noReleasesFoundYet": "No releases found yet.",
    "update.githubApiError": "GitHub API error ({status}).",
    "update.staleBuild":
        "This web version ({current}) is older than the latest release ({latest}). The server may still be catching up; try again in a few minutes.",
    "update.couldNotReadTheLatestVersion": "Could not read the latest version.",

    // src/lib/utils/accountSecurity.ts
    "accountSecurity.enterYourCurrentPassword": "Enter your current password.",
    "accountSecurity.enterANewPassword": "Enter a new password.",
    "accountSecurity.newPasswordMustBeAtLeast":
        "New password must be at least 8 characters.",
    "accountSecurity.newPasswordMustBeDifferentFrom":
        "New password must be different from your current password.",
    "accountSecurity.passwordsDoNotMatch": "Passwords do not match.",

    // src/lib/utils/activeSession.ts
    "activeSession.offAlwaysNotify": "Off - always notify",
    "activeSession.n15Seconds": "15 seconds",
    "activeSession.n30Seconds": "30 seconds",
    "activeSession.n1Minute": "1 minute",
    "activeSession.n2Minutes": "2 minutes",
    "activeSession.n5Minutes": "5 minutes",
    "activeSession.n10Minutes": "10 minutes",
    "activeSession.n30Minutes": "30 minutes",
    "activeSession.enterANumberOfMinutes": "Enter a number of minutes.",
    "activeSession.chooseAtLeast1MinuteUse":
        "Choose at least 1 minute - use the list above for shorter times.",
    "activeSession.chooseMinutes2HoursOrLess":
        "Choose {MAX_CUSTOM_GRACE_MINUTES} minutes (2 hours) or less.",

    // src/lib/utils/audioDevices.ts
    "audioDevices.microphone": "Microphone",
    "audioDevices.speaker": "Speaker",
    "audioDevices.camera": "Camera",

    // src/lib/utils/audioPlayback.ts
    "audioPlayback.failedToLoadRetry": "Failed to load · Retry",
    "audioPlayback.clickToPlay": "Click to play",

    // src/lib/utils/clientGeneration.ts
    "clientGeneration.sessionChangedBeforeTheOperationFinished":
        "Session changed before the operation finished",

    // src/lib/utils/customFont.ts
    "customFont.useAWoff2TtfOrOtf": "Use a .woff2, .ttf, or .otf font file.",
    "customFont.thatFontFileIsEmpty": "That font file is empty.",
    "customFont.fontFileIsTooLargeMax": "Font file is too large (max 10 MB).",
    "customFont.customFont": "Custom font",

    // src/lib/utils/deviceSessions.ts
    "deviceSessions.unknown": "Unknown",
    "deviceSessions.justNow": "Just now",
    "deviceSessions.desktopApp": "Desktop app",
    "deviceSessions.on": "{client} on {os}",
    "deviceSessions.minutesAgo":
        "{count, plural, one {# minute ago} other {# minutes ago}}",
    "deviceSessions.hoursAgo":
        "{count, plural, one {# hour ago} other {# hours ago}}",
    "deviceSessions.daysAgo":
        "{count, plural, one {# day ago} other {# days ago}}",

    // src/lib/utils/displaySources.ts
    "displaySources.screen": "Screen",
    "displaySources.untitledWindow": "Untitled window",

    // src/lib/utils/encryptionState.ts
    "encryptionState.unableToDecryptYouMayNot":
        "Unable to decrypt - you may not have the keys for this message.",
    "encryptionState.theSenderChoseNotToShare":
        "The sender chose not to share the keys for this message.",
    "encryptionState.theSenderDidNotShareThe":
        "The sender did not share the keys because this device is unverified. Verify this device to read messages like this.",
    "encryptionState.senderDeviceNotCrossSigned":
        "The sender's device isn't cross-signed by its owner, so this message is hidden. Ask them to verify that session.",
    "encryptionState.senderDeviceUnknown":
        "This message can't be linked to any known device of the sender, so it is hidden.",
    "encryptionState.senderIdentityChanged":
        "The sender's identity has changed since you verified them, so this message is hidden. Verify them again to read it.",
    "encryptionState.historicalNoBackup":
        "This message was sent before this device signed in, and there is no key backup to restore it from.",
    "encryptionState.historicalBackupUnconfigured":
        "This message was sent before this device signed in. Enter your recovery key to restore it from key backup.",
    "encryptionState.historicalWorkingBackup":
        "This message was sent before this device signed in and hasn't been found in your key backup.",
    "encryptionState.historicalNotJoined":
        "This message was sent while you weren't in the room.",
    "encryptionState.encryptedMessage": "🔒 Encrypted message",
    "encryptionState.decryptingMessage": "Decrypting message...",

    // src/lib/utils/eventShield.ts
    "eventShield.thisMessageSEncryptionCouldNot":
        "This message's encryption could not be fully verified.",
    "eventShield.encryptedByAnUnverifiedUser":
        "Encrypted by an unverified user.",
    "eventShield.encryptedByADeviceNotVerified":
        "Encrypted by a device not verified by its owner.",
    "eventShield.encryptedByAnUnknownOrDeleted":
        "Encrypted by an unknown or deleted device.",
    "eventShield.theAuthenticityOfThisEncryptedMessage":
        "The authenticity of this encrypted message can't be guaranteed on this device.",
    "eventShield.theSenderWasPreviouslyVerifiedBut":
        "The sender was previously verified but changed their identity.",
    "eventShield.keySharedBy":
        "{user} shared the key to this message with you, so its sender can't be confirmed.",
    "eventShield.theSenderDoesnTMatchThe":
        "The sender doesn't match the owner of the device that sent this message.",

    // src/lib/utils/extendedProfile.ts
    "extendedProfile.aStatusNeedsBothAnEmoji":
        "A status needs both an emoji and some text.",
    "extendedProfile.inACall": "In a call",
    "extendedProfile.inACallForMin": "In a call for {minutes} min",
    "extendedProfile.inACallForH": "In a call for {hours} h",
    "extendedProfile.other": "Other",
    "extendedProfile.atMostLinks": "At most {MAX_CONNECTIONS} links.",
    "extendedProfile.linksMustBeHttpHttpsMailto":
        "Links must be http, https, mailto or matrix addresses.",
    "extendedProfile.inACallForHMin": "In a call for {hours} h {minutes} min",

    // src/lib/utils/geoErrors.ts
    "geoErrors.locationNeedsASecureHttpsConnection":
        "Location needs a secure (HTTPS) connection - open the app over https.",
    "geoErrors.locationPermissionWasDeniedCheckSite":
        "Location permission was denied - check site permissions.",
    "geoErrors.yourPositionIsUnavailableLocationOff":
        "Your position is unavailable (location off or no GPS fix).",
    "geoErrors.timedOutGettingYourLocation": "Timed out getting your location.",
    "geoErrors.couldnTGetYourLocation": "Couldn't get your location.",
    "geoErrors.locationIsnTAvailableInThis":
        "Location isn't available in this browser.",
    "geoErrors.locationIsnTAvailableInThis.app":
        "Location isn't available on this device.",

    // src/lib/utils/joinRules.ts
    "joinRules.onlyAvailableForRoomsInsideA":
        "Only available for rooms inside a space",
    "joinRules.thisRoomSVersionDoesnT":
        "This room's version doesn't support space-restricted joining",

    // src/lib/utils/keyBackup.ts
    "keyBackup.preparing": "Preparing…",
    "keyBackup.fetchingYourEncryptedHistory":
        "Fetching your encrypted history…",
    "keyBackup.restoringYourEncryptedHistory":
        "Restoring your encrypted history…",
    "keyBackup.restoringOfKeys": "Restoring {successes} of {total} keys…",
    "keyBackup.restoringInBackground":
        "Each key unlocks a batch of your older messages. You can keep using Zam: any message you open fetches its key right away, and the rest finish in the background.",
    "keyBackup.restoreFailed":
        "Couldn't restore all keys from your backup. Messages you open will still fetch their keys.",
    "keyBackup.noEncryptedHistoryToRestore": "No encrypted history to restore",
    "keyBackup.restored":
        "{count, plural, one {# key restored} other {# keys restored}}",
    "keyBackup.ofKeysRestored": "{imported} of {total} keys restored",
    "keyBackup.notSetUp": "Not set up",
    "keyBackup.notTrusted": "Not trusted",
    "keyBackup.notConnected": "Not connected",
    "keyBackup.on": "On",
    "keyBackup.encryptedMessageHistoryIsnTBeing":
        "Encrypted message history isn't being backed up. Set up recovery to protect it.",
    "keyBackup.aBackupExistsOnTheServer":
        "A backup exists on the server but isn't trusted by this session yet.",
    "keyBackup.aBackupExistsButThisSession":
        "A backup exists but this session isn't connected to it. Enter your recovery key to restore your history.",
    "keyBackup.messageHistoryIsBeingBackedUp":
        "Message history is being backed up (v{version}).",
    "keyBackup.messageHistoryIsBeingBackedUp2":
        "Message history is being backed up.",
    "keyBackup.noKeysBackedUpYet": "No keys backed up yet",
    "keyBackup.backedUp":
        "{count, plural, one {# key backed up} other {# keys backed up}}",
    "keyBackup.stillToUpload":
        "{count, plural, one {# key still to upload} other {# keys still to upload}}",
    "keyBackup.everythingOnThisSessionIsBacked":
        "Everything on this session is backed up",
    "keyBackup.notSet": "Not set",
    "keyExportSettings.exportOrImportRoomKeys": "Export or import room keys",
    "keyExportSettings.aKeyFileLetsAnotherApp":
        "A key file lets another Matrix app, or a new session, read your encrypted message history. Keep the file and its passphrase somewhere safe: anyone with both can read your messages.",
    "keyExportSettings.export": "Export",
    "keyExportSettings.import": "Import",
    "keyExportSettings.passphrase": "Passphrase",
    "keyExportSettings.confirmPassphrase": "Confirm passphrase",
    "keyExportSettings.passphrasesDontMatch": "The passphrases don't match",
    "keyExportSettings.exportKeys": "Export keys",
    "keyExportSettings.exporting": "Exporting…",
    "keyExportSettings.exported":
        "{count, plural, one {Exported # key} other {Exported # keys}}",
    "keyExportSettings.couldNotExportYourKeys": "Couldn't export your keys",
    "keyExportSettings.keyFile": "Key file",
    "keyExportSettings.importKeys": "Import keys",
    "keyExportSettings.wrongPassphrase":
        "Wrong passphrase, or the file has been changed",
    "keyExportSettings.notAKeyFile": "That isn't a key file, or it's damaged",
    "keyExportSettings.newerFormat":
        "This key file was made by a newer app and can't be read here",
    "keyExportSettings.couldNotImportTheKeys": "Couldn't import the keys",

    // src/lib/utils/keywordRules.ts
    "keywordRules.keywordCannotBeEmpty": "Keyword cannot be empty",
    "keywordRules.keywordCannotStartWith": "Keyword cannot start with '.'",
    "keywordRules.youAlreadyHaveARuleFor":
        "You already have a rule for this keyword",

    // src/lib/utils/liveAnnouncer.ts
    "liveAnnouncer.messageFrom": "Message from {sender}",
    "liveAnnouncer.newMessagesFrom":
        "{count, plural, one {# new message from {sender}} other {# new messages from {sender}}}",
    "liveAnnouncer.newMessages":
        "{count, plural, one {# new message} other {# new messages}}",

    // src/lib/utils/liveShareStop.ts
    "liveShareStop.couldnTStopSharingYourLive":
        "Couldn't stop sharing your live location - it's still visible to this room. Use Retry stop to try again.",
    "liveShareStop.stopping": "Stopping…",
    "liveShareStop.stillSharingCouldnTStop": "Still sharing - couldn't stop",
    "liveShareStop.youReAlreadySharingYourLive":
        "You're already sharing your live location in this room.",
    "liveShareStop.yourLastLiveLocationShareHere":
        "Your last live location share here hasn't stopped yet - stop it from the room's banner before starting a new one.",
    "liveShareStop.stop": "Stop",
    "liveShareStop.retryStop": "Retry stop",

    // src/lib/utils/location.ts
    "location.location": "Location",

    // src/lib/utils/mediaGallery.ts
    "mediaGallery.of": "{value} of {length}{value2}",

    // src/lib/utils/mentionGroups.ts
    "mentionGroups.description":
        "Typing @name in a message pings everyone in the group. Groups made in a space work in every room of that space.",
    "mentionGroups.create": "New group",
    "mentionGroups.name": "Name",
    "mentionGroups.namePlaceholder": "e.g. moderators",
    "mentionGroups.handle": "Mention with @{handle}",
    "mentionGroups.members": "Members",
    "mentionGroups.addMember": "Add",
    "mentionGroups.searchMembers": "Search members or enter a Matrix ID",
    "mentionGroups.memberCount":
        "{count, plural, one {# member} other {# members}}",
    "mentionGroups.empty": "No mention groups yet.",
    "mentionGroups.inheritedHeading": "From parent spaces",
    "mentionGroups.inheritedFrom": "From {space}",
    "mentionGroups.overridden": "Overridden by this room's group",
    "mentionGroups.save": "Save",
    "mentionGroups.delete": "Delete",
    "mentionGroups.cancel": "Cancel",
    "mentionGroups.edit": "Edit",
    "mentionGroups.removeMember": "Remove {name}",
    "mentionGroups.deleteConfirm": "Delete the group @{handle}?",
    "mentionGroups.saveFailed": "Couldn't save the mention group",
    "mentionGroups.deleteFailed": "Couldn't delete the mention group",
    "mentionGroups.invalidName": "Use letters, numbers, - or _",
    "mentionGroups.reservedName": "That name is reserved",
    "mentionGroups.duplicate": "A group with that name already exists here",
    "mentionGroups.noPermission":
        "You don't have permission to edit mention groups here.",
    "mentionGroups.suggestion":
        "Group, {count, plural, one {# member} other {# members}}",

    // src/lib/utils/messageActionsMenu.ts
    "messageActionsMenu.edit": "Edit",
    "messageActionsMenu.unpin": "Unpin",
    "messageActionsMenu.pin": "Pin",
    "messageActionsMenu.copyLink": "Copy message link",
    "messageActionsMenu.copyLinkAddress": "Copy link address",
    "messageActionsMenu.openLink": "Open link",
    "messageActionsMenu.copyImage": "Copy image",
    "messageActionsMenu.saveImage": "Save image",
    "messageActionsMenu.couldnTCopyImage": "Couldn't copy the image",
    "messageActionsMenu.couldnTCopyLinkAddress":
        "Couldn't copy the link address",
    "messageActionsMenu.viewReactions": "View reactions",
    "messageActionsMenu.markUnread": "Mark as unread",
    "messageActionsMenu.couldNotMarkUnread": "Couldn't mark as unread",
    "messageActionsMenu.viewEditHistory": "View edit history",
    "messageActionsMenu.report": "Report",
    "roomSettings.readReceipts": "Read receipts",
    "roomSettings.readReceiptsRoomHelp":
        "Choose whether other members can see which messages you've read in this room.",
    "roomSettings.readReceiptsSpaceHelp":
        "Choose whether other members can see which messages you've read in this space and its rooms. A room's own choice takes priority.",
    "roomSettings.readReceiptsDefaultShare":
        "Follows your privacy settings, currently shared with others",
    "roomSettings.readReceiptsDefaultHide":
        "Follows your privacy settings, currently hidden from others",
    "roomSettings.readReceiptsShare": "Share my read receipts",
    "roomSettings.readReceiptsShareDesc":
        "Others can see which messages you've read.",
    "roomSettings.readReceiptsHide": "Hide my read receipts",
    "roomSettings.readReceiptsHideDesc":
        "Your unread state still syncs, but others can't see what you've read.",
    "messageActionsMenu.copyText": "Copy message text",
    "messageActionsMenu.textCopied": "Message text copied",
    "messageActionsMenu.couldnTCopyText": "Couldn't copy the message text",
    "messageActionsMenu.selectMessages": "Select messages",

    // src/lib/components/messages/MessageSelectionBar.svelte
    "messageSelection.count": "{count} selected",
    "messageSelection.exit": "Cancel selection",
    "messageSelection.toolbar": "Message selection",
    "messageSelection.copied":
        "{count, plural, one {Copied # message} other {Copied # messages}}",
    "messageSelection.copyFailed": "Couldn't copy the selected messages",
    "messageSelection.confirmDelete":
        "{count, plural, one {Delete # message? This can't be undone.} other {Delete # messages? This can't be undone.}}",
    "messageSelection.confirmSkipped":
        "{count, plural, one {# of them can't be deleted by you and will be skipped.} other {# of them can't be deleted by you and will be skipped.}}",
    "messageSelection.deleted":
        "{count, plural, one {Deleted # message} other {Deleted # messages}}",
    "messageSelection.deleteFailed":
        "{count, plural, one {Couldn't delete # message} other {Couldn't delete # messages}}",
    "messageSelection.skipped":
        "{count, plural, one {Skipped # message you can't delete} other {Skipped # messages you can't delete}}",

    // src/lib/utils/messageDisplay.ts
    "messageDisplay.systemDefault": "System default",

    // src/lib/utils/micErrorMessage.ts
    "micErrorMessage.microphoneAccessIsBlockedAllowIt":
        "Microphone access is blocked - allow it in your browser or system settings to talk",
    "micErrorMessage.microphoneAccessIsBlockedAllowIt.app":
        "Zam can't use the microphone.",
    "micErrorMessage.allowInSettings": "Allow it in settings",
    "micErrorMessage.noMicrophoneFoundConnectOneOr":
        "No microphone found - connect one or pick another input device to talk",
    "micErrorMessage.couldNotOpenYourMicrophoneAnother":
        "Could not open your microphone - another app may be using it",

    // src/lib/utils/mutePowerLevel.ts
    "mutePowerLevel.enterAPowerLevel": "Enter a power level",
    "mutePowerLevel.mustBeAWholeNumber": "Must be a whole number",
    "mutePowerLevel.useToMute": "Use {MUTE_POWER_LEVEL} to mute",
    "mutePowerLevel.youCanTSetALevel":
        "You can't set a level above your own ({ceiling})",

    // src/lib/utils/notifActions.ts
    "notifActions.reply": "Reply",
    "notifActions.reply2": "Reply…",
    "notifActions.markAsRead": "Mark as read",

    // src/lib/utils/notificationPrivacy.ts
    "notificationPrivacy.sentAMessage": "sent a message",
    "notificationPrivacy.sentAnUpdate": "sent an update",
    "notificationPrivacy.newMessage": "New message",

    // src/lib/utils/notifyPermission.ts
    "notifyPermission.notificationsAreBlockedSoIncomingCalls":
        "Notifications are blocked, so incoming calls won't alert you when this window is hidden. Unblock notifications in your system settings.",
    "notifyPermission.thisBrowserCanTShowCall":
        "This browser can't show call alerts when the window is hidden.",
    "notifyPermission.thisBrowserCanTShowCall.app":
        "This device can't show call alerts when Zam is hidden.",

    // src/lib/utils/pollContent.ts
    "pollContent.addAQuestion": "Add a question.",
    "pollContent.addAtLeastTwoOptions": "Add at least two options.",
    "pollContent.atMostOptions": "At most {MAX_ANSWERS} options.",
    "pollContent.invalidNumberOfSelections": "Invalid number of selections.",
    "pollContent.thePollHasEnded": "The poll has ended.",

    // src/lib/utils/powerLevels.ts
    "powerLevels.enterAPowerLevel": "Enter a power level",
    "powerLevels.mustBeAWholeNumber": "Must be a whole number",
    "powerLevels.mustBe0OrHigher": "Must be 0 or higher",
    "powerLevels.youCanTSetALevel":
        "You can't set a level above your own ({ceiling})",

    // src/lib/utils/presence.ts
    "presence.online": "Online",
    "presence.away": "Away",
    "presence.offline": "Offline",
    "presence.seenAsOnlineWhileTheApp":
        "Seen as online while the app is syncing",
    "presence.shownAsIdleToOtherUsers": "Shown as idle to other users",
    "presence.doNotDisturb": "Do Not Disturb",
    "presence.doNotDisturbDescription":
        "Silences notifications and calls on all your devices",
    "presence.invisible": "Invisible",
    "presence.invisibleHidesActivity":
        "Invisible also hides your read receipts and typing from other users.",
    "presence.unsupportedByServer":
        "This homeserver does not support presence, so there is no status to set.",
    "presence.shareViaProfile": "Share my status through my profile",
    "presence.shareViaProfileDescription":
        "This homeserver has presence turned off. Zam can publish your status in a profile field instead. Other Zam users will see it, and so can anyone who can read your profile.",
    "presence.appearOfflineToOtherUsers": "Appear offline to other users",

    // src/lib/utils/pushRuleWrite.ts
    "pushRuleWrite.yourHomeserverHasNoNotificationRule":
        'Your homeserver has no "{label}" notification rule, so it could not be changed.',
    "pushRuleWrite.yourHomeserverRejectedTheChangeTo":
        'Your homeserver rejected the change to "{label}" notifications.',
    "pushRuleWrite.notificationsDidNotChangeOnYour":
        '"{label}" notifications did not change on your homeserver.',
    "pushRuleWrite.couldNotSaveNotificationsCheckYour":
        'Could not save "{label}" notifications. Check your connection and try again.',

    // src/lib/utils/pusherVerification.ts
    "pusherVerification.noGatewayUrl": "(no gateway URL)",

    // src/lib/utils/recoveryPassphrase.ts
    "recoveryPassphrase.enterAPassphrase": "Enter a passphrase.",
    "recoveryPassphrase.useAtLeastCharacters":
        "Use at least {MIN_PASSPHRASE_LENGTH} characters.",

    // src/lib/utils/reportMessage.ts
    "reportMessage.failedToSendReport": "Failed to send report",

    // src/lib/utils/roomAliases.ts
    "roomAliases.enterAnAddress": "Enter an address.",
    "roomAliases.addressesCannotContainSpaces":
        "Addresses cannot contain spaces.",
    "roomAliases.addressesCannotContain": "Addresses cannot contain ':'.",
    "roomAliases.addressesCannotContain2": "Addresses cannot contain '#'.",
    "roomAliases.addressesCannotContainControlCharacters":
        "Addresses cannot contain control characters.",
    "roomAliases.addressIsTooLongMaxCharacters":
        "Address is too long (max {MAX_ALIAS_LENGTH} characters).",
    "roomAliases.thatAddressAlreadyExists": "That address already exists.",

    // src/lib/utils/roomCreationOutcome.ts
    "roomCreationOutcome.theServerRejectedTheChange":
        "the server rejected the change",
    "roomCreationOutcome.theRoomWasCreatedButAdding":
        "The room was created, but adding it to the space failed: {detailSentence}",
    "roomCreationOutcome.theDirectMessageWasCreatedBut":
        "The direct message was created, but saving it to your DM list failed: {detailSentence} It may appear as a normal room until this is retried.",
    "roomCreationOutcome.theRoomWasCreatedButAdding2":
        "The room was created, but adding it to the space hasn't been confirmed yet - it may still be saving. Retry if the room doesn't show up in the space.",
    "roomCreationOutcome.theDirectMessageWasCreatedBut2":
        "The direct message was created, but saving it to your DM list hasn't been confirmed yet - it may still be saving. Retry if it doesn't show up in your DM list.",

    // src/lib/utils/roomEncryption.ts
    "roomEncryption.thisRoomIsAlreadyEncrypted":
        "This room is already encrypted.",
    "roomEncryption.youNeedPowerLevelToEnable":
        "You need power level {required} to enable encryption.",
    "roomEncryption.youAlreadyHaveADirectMessage":
        "You already have a direct message with this user, and it isn't encrypted. Encryption can't be added automatically - open it and turn it on from the room's Security settings.",
    "roomEncryption.enableEncryptionWarning":
        "Encryption can't be turned off once it's on. Everyone will need a client that supports encryption to read new messages.",

    // src/lib/utils/roomHeaderMenu.ts
    "roomHeaderMenu.threads": "Threads",
    "roomHeaderMenu.pinnedMessages": "Pinned messages",
    "roomHeaderMenu.notificationsInbox": "Notifications inbox",
    "roomHeaderMenu.mediaAndFiles": "Media and files",
    "roomHeaderMenu.memberList": "Member list",
    "roomHeaderMenu.widgets": "Widgets",

    // src/lib/utils/roomMedia.ts
    "roomMedia.image": "Image",
    "roomMedia.video": "Video",
    "roomMedia.file": "File",
    "roomMedia.audio": "Audio",
    "roomMedia.kb": "{toFixed} KB",
    "roomMedia.mb": "{toFixed} MB",
    "roomMedia.gb": "{toFixed} GB",

    // src/lib/utils/roomSettingsNav.ts
    "roomSettingsNav.general": "General",
    "roomSettingsNav.access": "Access",
    "roomSettingsNav.security": "Security",
    "roomSettingsNav.permissions": "Permissions",
    "roomSettingsNav.members": "Members",
    "roomSettingsNav.emotes": "Emotes",
    "roomSettingsNav.audit": "Audit log",
    "roomSettingsNav.rooms": "Rooms",
    "roomSettingsNav.mentionGroups": "Mention groups",

    // src/lib/utils/roomStateTrust.ts
    "roomStateTrust.unverifiedRoomState": "Unverified room state",
    "roomStateTrust.unverifiedRoomStateTooltip":
        "Some of this room's details (roles, membership, and permissions) were fetched directly from the server and haven't been confirmed through sync, so they may be inaccurate. Actions are still enforced by the server regardless of what is shown here.",

    // src/lib/utils/roomUpgrade.ts
    "roomUpgrade.theServerSRecommendedRoomVersion":
        "The server's recommended room version isn't available.",
    "roomUpgrade.thisRoomIsOnTheLatest":
        "This room is on the latest version (v{recommendedVersion}).",
    "roomUpgrade.youDonTHavePermissionTo":
        "You don't have permission to upgrade this room.",

    // src/lib/utils/saveFile.ts
    "saveFile.savedToDownloads": "Saved to Downloads",

    // src/lib/utils/securityStatusView.ts
    "securityStatusView.couldnTReadThisAccountS":
        "Couldn't read this account's encryption status. Nothing here is reliable until it loads - don't set up or reset recovery yet.",
    "securityStatusView.encryptionIsnTReadyOnThis":
        "Encryption isn't ready on this session yet. Reload if this persists.",
    "securityStatusView.encryptionIsnTReadyOnThis.app":
        "Encryption isn't ready on this session yet. Restart Zam if this persists.",

    // src/lib/utils/serverAcl.ts
    "serverAcl.allowListIsEmptyWhichDenies":
        "Allow list is empty, which denies all servers from federating.",
    "serverAcl.denyListContainsWhichBansAll":
        "Deny list contains *, which bans all servers.",
    "serverAcl.thisConfigurationBansYourOwnServer":
        "This configuration bans your own server ({ownServerName}), which will break federation.",

    // src/lib/utils/serverCapabilities.ts
    "serverCapabilities.crossSigningE2ee": "Cross-signing (E2EE)",
    "serverCapabilities.privateReadReceipts": "Private read receipts",
    "serverCapabilities.threadedRelations": "Threaded relations",
    "serverCapabilities.spaceSummaries": "Space summaries",
    "serverCapabilities.busyPresence": "Busy presence",
    "serverCapabilities.dehydratedDevices": "Dehydrated devices",
    "serverCapabilities.filterPublicRoomsByType": "Filter public rooms by type",
    "serverCapabilities.authenticatedMedia": "Authenticated media",
    "serverCapabilities.intentionalMentions": "Intentional mentions",
    "serverCapabilities.slidingSyncSimplified": "Sliding sync (simplified)",
    "serverCapabilities.sharedRoomsWithAUser": "Shared rooms with a user",

    // src/lib/utils/settingsNav.ts
    "settingsNav.account": "Account",
    "settingsNav.securitySessions": "Security & Sessions",
    "settingsNav.privacySafety": "Privacy & Safety",
    "settingsNav.app": "App",
    "settingsNav.appearance": "Appearance",
    "settingsNav.messagesMedia": "Messages & Media",
    "settingsNav.voiceVideo": "Voice & Video",
    "settingsNav.emotes": "Emotes",
    "settingsNav.advanced": "Advanced",
    "settingsNav.general": "General",
    "settingsNav.plugins": "Plugins",
    "settingsNav.server": "Server",
    "settingsNav.about": "About",
    "settingsNav.debug": "Debug",

    // src/lib/utils/settingsSearch.ts
    "settingsSearch.displayName": "Display name",
    "settingsSearch.avatar": "Avatar",
    "settingsSearch.presence": "Presence",
    "settingsSearch.changePassword": "Change password",
    "settingsSearch.logOut": "Log out",
    "settingsSearch.deactivateAccount": "Deactivate account",
    "settingsSearch.sessions": "Sessions",
    "settingsSearch.encryptNewDirectMessages": "Encrypt new direct messages",
    "settingsSearch.onlySendToVerifiedDevices": "Only send to verified devices",
    "settingsSearch.setUpRecovery": "Set up recovery",
    "settingsSearch.restoreMessageHistory": "Restore message history",
    "settingsSearch.verifyThisSession": "Verify this session",
    "settingsSearch.rightAlignMyMessages": "Right-align my messages",
    "settingsSearch.showWhenIAmInA": "Show when I am in a call",
    "settingsSearch.showNameColours": "Show name colours",
    "settingsSearch.floatingComposer": "Floating message box",
    "settingsSearch.highlightMentions": "Highlight mentions",
    "settingsSearch.textSize": "Text size",
    "settingsSearch.font": "Font",
    "settingsSearch.themePresets": "Theme presets",
    "settingsSearch.importExportTheme": "Import / export theme",
    "settingsSearch.timeFormat": "Time format",
    "settingsSearch.dateFormat": "Date format",
    "settingsSearch.showMatrixIds": "Show Matrix IDs",
    "settingsSearch.showJoinEvents": "Show join events",
    "settingsSearch.hideReadOnlyJoins":
        "Hide joins from people who can't send messages",
    "settingsSearch.showLeaveEvents": "Show leave events",
    "settingsSearch.readReceiptAvatars": "Read receipt avatars",
    "settingsSearch.linkPreviews": "Link previews",
    "settingsSearch.gifPickerMedia": "GIF picker media",
    "settingsSearch.linkPreviewMedia": "Link preview media",
    "settingsSearch.autoplayGifVideos": "Autoplay GIF videos",
    "settingsSearch.pauseVideosOffScreen": "Pause videos off-screen",
    "settingsSearch.sendVideosThatStreamFaster":
        "Send videos that stream faster",
    "settingsSearch.sendPhotosThatAppearSooner":
        "Send photos that appear sooner",
    "settingsSearch.removeLocationAndMetadata":
        "Remove location and other metadata from uploads",
    "settingsSearch.sendGifsAsGifv": "Send GIFs as GIF videos",
    "settingsSearch.hideRecentEmoji": "Hide recently used emoji section",
    "settingsSearch.recentEmojiCount": "Recently used emoji count",
    "settingsSearch.quickReactions": "Quick reactions",
    "settingsSearch.midiSoundBank": "MIDI sound bank",
    "settingsSearch.holdToOpenMessageMenu": "Hold to open message menu",
    "settingsSearch.checkSpelling": "Check spelling",
    "settingsSearch.gifDefaultTab": "GIF default tab",
    "settingsSearch.minimiseToTrayOnClose": "Minimise to tray on close",
    "settingsSearch.richPresence": "Rich presence",
    "settingsSearch.runAtStartup": "Run at startup",
    "settingsSearch.startMinimized": "Start minimised to tray",
    "settingsSearch.proxy": "Proxy",
    "settingsSearch.reduceMotion": "Reduce motion",
    "settingsSearch.hideMutedUnread": "Hide unread dots for muted rooms",
    "settingsSearch.splitHomeDms": "Separate Direct Messages from Home",
    "settingsSearch.homeAllRooms": "Show all chats in Home",
    "settingsSearch.spaceClickOverview":
        "Show space overview instead of opening a room",
    "settingsSearch.keepRoomListOpen": "Keep room list open",
    "settingsSearch.roomListStyle": "Room list style",
    "settingsSearch.customEmotes": "Custom emotes",
    "settingsSearch.pushNotificationsPermission":
        "Push notifications permission",
    "settingsSearch.notificationSound": "Notification sound",
    "settingsSearch.taskbarFlash": "Taskbar flash",
    "settingsSearch.popUpNotifications": "Pop-up notifications",
    "settingsSearch.quietOnMyOtherDevices": "Quiet on my other devices",
    "settingsSearch.privateReadReceipts": "Private read receipts",
    "settingsSearch.hideMessageTextInNotifications":
        "Hide message text in notifications",
    "settingsSearch.notificationRules": "Notification rules",
    "settingsSearch.keywordHighlights": "Keyword highlights",
    "settingsSearch.inputDevice": "Input device",
    "settingsSearch.outputDevice": "Output device",
    "settingsSearch.camera": "Camera",
    "settingsSearch.noiseSuppression": "Noise suppression",
    "settingsSearch.echoCancellation": "Echo cancellation",
    "settingsSearch.autoGainControl": "Auto gain control",
    "settingsSearch.normalizeVoices": "Even out voice volumes",
    "settingsSearch.normalizeSoundboard": "Even out soundboard volumes",
    "settingsSearch.shareVocalCut": "Keep voices clear over shared audio",
    "settingsSearch.mirrorMyCamera": "Mirror my camera",
    "settingsSearch.videoCodec": "Video codec",
    "settingsSearch.noiseSuppressionGpu": "GPU acceleration",
    "settingsSearch.adaptiveStream": "Adaptive video quality",
    "settingsSearch.callVolume": "Call volume",
    "settingsSearch.customJoinSounds": "Play others' join sounds",
    "settingsSearch.yourJoinSound": "Your join sound",
    "settingsSearch.playCallSounds": "Play call sounds",
    "settingsSearch.ringForIncomingDmCalls": "Ring for incoming DM calls",
    "settingsSearch.blockedUsers": "Blocked users",
    "settingsSearch.hiddenStickerSenders": "Hidden sticker senders",
    "settingsSearch.serverCapabilities": "Server capabilities",
    "settingsSearch.plugins": "Plugins",
    "settingsSearch.pluginRepositories": "Plugin repositories",
    "settingsSearch.syncPlugins": "Sync plugins",
    "settingsSearch.checkForUpdates": "Check for updates",
    "settingsSearch.clearCache": "Clear cache",
    "settingsSearch.showAllEvents": "Show all events",
    "settingsSearch.orderHints": "Message order hints",
    "settingsSearch.disableGallerySend": "Don't send galleries",
    "settingsSearch.preUploadAttachments": "Upload attachments before sending",
    "settingsSearch.lowMemoryDecoding": "Low-memory photo decoding",
    "settingsSearch.stickyCallMembership": "Sticky call membership",
    "settingsSearch.pushDiagnostics": "Push diagnostics",
    "settingsSearch.desktopPush": "Notifications while Zam is closed",
    "settingsSearch.pushRoute": "Push route (who can see your pushes)",
    "settingsSearch.pushService": "Push service (UnifiedPush / Firebase)",
    "settingsSearch.language": "Language",

    // src/lib/utils/slashCommands.ts
    "slashCommands.createAPoll": "Create a poll",
    "slashCommands.shareYourLocation": "Share your location",
    "slashCommands.joinARoomByAddress": "Join a room by address",
    "slashCommands.leaveTheCurrentRoom": "Leave the current room",
    "slashCommands.inviteAUserToThisRoom": "Invite a user to this room",
    "slashCommands.setTheRoomTopic": "Set the room topic",
    "slashCommands.removeAUserFromThisRoom": "Remove a user from this room",
    "slashCommands.userServerReason": "<@user:server> [reason]",
    "slashCommands.banAUserFromThisRoom": "Ban a user from this room",
    "slashCommands.setYourDisplayName": "Set your display name",
    "slashCommands.displayName": "<display name>",
    "slashCommands.setAUserSPowerLevel": "Set a user's power level",
    "slashCommands.userServerLevel": "<@user:server> [level]",
    "slashCommands.resetAUserSPowerLevel":
        "Reset a user's power level to default",
    "slashCommands.discardSession":
        "Use a new room key for your next message, if people can't read yours",
    "slashCommands.addAWidgetToThisRoom": "Add a widget to this room",
    "slashCommands.usage": "Usage: /{name} {argHint}",
    "slashCommands.usage2": "Usage: /{name}",

    // src/lib/utils/syncStatus.ts
    "syncStatus.connected": "Connected",
    "syncStatus.reconnecting": "Reconnecting…",
    "syncStatus.connectionError": "Connection error",
    "syncStatus.offline": "Offline",
    "syncStatus.connecting": "Connecting…",

    // src/lib/utils/themePalette.ts
    "themePalette.accent": "Accent",
    "themePalette.background": "Background",
    "themePalette.secondaryBackground": "Secondary background",
    "themePalette.tertiaryBackground": "Tertiary background",
    "themePalette.hoverBackground": "Hover background",
    "themePalette.selectedBackground": "Selected background",
    "themePalette.primaryText": "Primary text",
    "themePalette.secondaryText": "Secondary text",
    "themePalette.mutedText": "Muted text",
    "themePalette.danger": "Danger",
    "themePalette.positive": "Positive",
    "themePalette.mentionHighlight": "Mention highlight",
    "themePalette.link": "Link",
    "themePalette.warning": "Warning",
    "themePalette.onlineStatus": "Online status",
    "themePalette.idleStatus": "Idle status",
    "themePalette.doNotDisturbStatus": "Do not disturb status",
    "themePalette.offlineStatus": "Offline status",
    "themePalette.divider": "Divider",
    "themePalette.spoilerBackground": "Spoiler background",
    "themePalette.ownMessageBubble": "Own message bubble",
    "themePalette.primaryTextOnBackground": "Primary text on background",
    "themePalette.secondaryTextOnBackground": "Secondary text on background",
    "themePalette.mutedTextOnTertiaryBackground":
        "Muted text on tertiary background",
    "themePalette.whiteTextOnAccentButtons": "White text on accent buttons",
    "themePalette.whiteTextOnDangerButtons": "White text on danger buttons",
    "themePalette.whiteTextOnOwnBubble": "White text on own bubble",

    // src/lib/utils/themePreset.ts
    "themePreset.copy": "{newName} (Copy)",

    // src/lib/utils/threadList.ts
    "threadList.noPreview": "(no preview)",

    // src/lib/utils/threePidInvite.ts
    "threePidInvite.youDonTHavePermissionTo":
        "You don't have permission to invite people to this room.",
    "threePidInvite.yourHomeserverHasNoIdentityServer":
        "Your homeserver has no identity server, so email invites aren't available.",

    // src/lib/utils/timeFormat.ts
    "timeFormat.yesterdayAt": "Yesterday at {time}",
    "timeFormat.today": "Today",
    "timeFormat.yesterday": "Yesterday",
    "timeFormat.separatorDatePattern": "EEEE, MMMM d, yyyy",
    "timeFormat.monthDayPattern": "MMM d",
    "timeFormat.compactDateTime": "{date}, {time}",

    // src/lib/utils/updateStatus.ts
    "updateStatus.checkingForUpdates": "Checking for updates…",
    "updateStatus.youReOnTheLatestVersion":
        "You're on the latest version{versionSuffix}",
    "updateStatus.checkForUpdates": "Check for updates",
    "updateStatus.updateAvailable": "Update available{versionSuffix}",
    "updateStatus.lastInstallFailed":
        "Update{versionSuffix} did not install last time",
    "updateStatus.downloadInstall": "Download & install",
    "updateStatus.downloadingV": "Downloading v{version}",
    "updateStatus.downloadingUpdate": "Downloading update",
    "updateStatus.updateReadyInstall": "Update ready{versionSuffix} - Install",
    "updateStatus.install": "Install",
    "updateStatus.updateReadyRestartToApply":
        "Update ready{versionSuffix} - restart to apply",
    "updateStatus.restartToApply": "Restart to apply",
    "updateStatus.reopenToApply":
        "Update installed{versionSuffix}. Quit Zam and open it again to finish",
    "updateStatus.updateReadyReloadToApply":
        "Update ready{versionSuffix} - reload to apply",
    "updateStatus.reloadToApply": "Reload to apply",
    "updateStatus.aNewVersionIsAvailable":
        "A new version is available{versionSuffix}",
    "updateStatus.openReleasePage": "Open release page",
    "updateStatus.flatpakManualUpdate":
        "Update available{versionSuffix}. Install it from your software center or with flatpak update",
    "updateStatus.flatpakNeedsPermissions":
        "Update available{versionSuffix}. It needs new permissions, which Flatpak only grants through your software center or flatpak update",
    "updateStatus.flatpakUpdateDeclined":
        "Update available{versionSuffix}. Automatic Flatpak updates were declined, so install it from your software center or with flatpak update",
    "updateStatus.flatpakNoPortal":
        "Update available{versionSuffix}. This Flatpak version can't update apps itself; install it from your software center or with flatpak update",
    "updateStatus.packageManagerUpdate":
        "Update available{versionSuffix}. Update it with {manager}",
    "updateStatus.updateCheckFailed": "Update check failed",
    "updateStatus.checkForUpdatesToInstallThe":
        "Check for updates to install the latest version.",

    // src/lib/utils/uploadLimits.ts
    "uploadLimits.mb": "{round} MB",
    "uploadLimits.kb": "{round} KB",
    "uploadLimits.exceedsTheServerSUploadLimit":
        '"{fileName}" exceeds the server\'s {formatByteLimit} upload limit',

    // src/lib/utils/verificationMessage.ts
    "verificationMessage.verificationRequestSent": "Verification request sent",
    "verificationMessage.waitingForThemToAccept": "Waiting for them to accept…",
    "verificationMessage.noLongerPending": "No longer pending",
    "verificationMessage.wantsToVerify": "{senderName} wants to verify",
    "verificationMessage.compareEmojiToConfirmThisIs":
        "Compare emoji to confirm this is really them",
    "verificationMessage.sentAVerificationRequest":
        "{senderName} sent a verification request",

    // src/lib/utils/verificationStatus.ts
    "verificationStatus.checkingEncryption": "Checking encryption…",
    "verificationStatus.encryptionUnavailable": "Encryption unavailable",
    "verificationStatus.statusUnavailable": "Status unavailable",
    "verificationStatus.verified": "Verified",
    "verificationStatus.thisSessionIsVerifiedAndEncryption":
        "This session is verified and encryption is fully set up.",
    "verificationStatus.notSetUp": "Not set up",
    "verificationStatus.recoveryNotSetUp": "Recovery not set up",
    "verificationStatus.setUpEncryptionToSecureYour":
        "Set up encryption to secure your messages across devices.",
    "verificationStatus.setUp": "Set up",
    "verificationStatus.encryptionSetupIncomplete":
        "Encryption setup incomplete",
    "verificationStatus.thisSessionIsVerifiedButEncryption":
        "This session is verified, but encryption setup is incomplete.",
    "verificationStatus.finishSetup": "Finish setup",
    "verificationStatus.unverified": "Unverified",
    "verificationStatus.thisSessionIsnTVerifiedYet":
        "This session isn't verified yet.",

    // src/routes/+layout.svelte
    "rootLayout.linkCopied": "Link copied",

    // src/routes/+page.svelte
    "rootPage.failedToReconnectPleaseLogIn":
        "Failed to reconnect. Please log in again.",
    "rootPage.storageWipedSessionRecovered":
        "Your browser reset Zam's storage, probably because the disk was full. Your sign-in was recovered, but some settings may be back to their defaults.",
    "rootPage.storageWipedSessionRecovered.app":
        "Zam's storage was reset, probably because the disk was full. Your sign-in was recovered, but some settings may be back to their defaults.",
    "rootPage.sessionOpenInAnotherTab":
        "This session is open in another tab. This tab will continue once that one closes.",
    "rootPage.sessionOpenInAnotherTab.app":
        "This session is open in another Zam window. This one will continue once that one closes.",
    "rootPage.signedInButSyncingCouldNot":
        "Signed in, but syncing could not start. Please try again.",
    "rootPage.yourSessionHasExpiredPleaseSign":
        "Your session has expired. Please sign in again.",

    // ownStatus
    "ownStatus.profileField": "profile field {key}",
    "ownStatus.theServerStillHas": "The server still has: {leftovers}",
    "messageInput.directFile": "Direct",
    "messageInput.directFileHint":
        "Sent directly when you press send, not uploaded.",
    "messageInput.sendDirectly": "Send directly",
    "messageItem.replyPreviewFileOffer": "File offer",
    "fileOffer.unavailable":
        "This file offer can't be read by this version of Zam.",
    "fileOffer.details": "{size}, sent directly",
    "fileOffer.waiting": "Waiting for someone to accept. Keep Zam open.",
    "fileOffer.fromElsewhere": "Offered from another of your sessions.",
    "fileOffer.gone": "No longer available from this session.",
    "fileOffer.expired": "This offer has expired.",
    "fileOffer.accept": "Accept",
    "fileOffer.retry": "Try again",
    "fileOffer.cancel": "Cancel",
    "fileOffer.withdraw": "Withdraw",
    "fileOffer.connecting": "Connecting to the sender...",
    "fileOffer.preparingReceive":
        "Waiting for the sender to get the file ready",
    "fileOffer.preparingSend": "Getting the file ready",
    "fileOffer.acceptedElsewhere":
        "Accepted on another of your devices ({device})",
    "fileOffer.untrusted":
        "This offer can't be trusted: it didn't come from the device it names.",
    "fileOffer.progress": "{done} of {total}, {rate}/s",
    "fileOffer.verifying": "Verifying the file...",
    "fileOffer.savedDone": "File saved and verified.",
    "fileOffer.sentDone": "Delivered to {peer}.",
    "fileOffer.sendingTo": "To {peer}",
    "fileOffer.cancelled": "Transfer cancelled.",
    "fileOffer.failedOffline":
        "The sender isn't available. They need Zam open.",
    "fileOffer.failedRefused": "The sender's session refused this transfer.",
    "fileOffer.failedNoRelay":
        "A relay server is required for peer-to-peer connections, but there is no relay (TURN) server, so the file can't be sent without showing an IP address.",
    "fileOffer.failedConnection": "The connection was lost.",
    "fileOffer.failedStalled": "The transfer stopped making progress.",
    "fileOffer.failedCorrupt":
        "The file was altered on the way, so it was discarded.",
    "fileOffer.failedWrite": "The file couldn't be written. Is the disk full?",
    "fileOffer.failedStorageFull": "There isn't enough storage for this file.",
    "fileOffer.failedHash":
        "The finished file didn't match, so it was discarded.",
    "fileOffer.failedUnsupported":
        "This device can't save direct transfers yet.",
    "ownStatus.statusClearedButPresenceRemains":
        'Status cleared, but the server still shows the presence message "{presenceLeft}". It is probably set by another session of this account (another app or client) - clear it there, or sign that session out.',
    "qrLogin.failed": "QR sign-in failed. Please try again.",
    "qrLogin.cancelled": "QR sign-in was cancelled.",
    "qrLogin.cancelledOther": "The other device cancelled the sign-in.",
    "qrLogin.insecure":
        "The connection to the other device could not be trusted, so sign-in was stopped.",
    "qrLogin.wrongServer":
        "The other device is signed in on {server}, which is not the server you chose here.",
    "qrLogin.codeMismatch":
        "The number did not match, so sign-in was stopped. Only continue if the number shown on the other device is the one you typed.",
    "qrLogin.untrustedApproval":
        "The new device asked you to approve on an address that does not belong to your account's sign-in provider, so it was refused.",
    "qrLogin.enterNumber":
        "Enter the number shown on your other device. This checks that only the two of you are connected.",
    "qrLogin.numberLabel": "Number",
    "qrLogin.confirm": "Continue",
    "qrLogin.waitingApproval":
        "Approve the sign-in on your other device to finish.",
    "qrLogin.approvalCode":
        "If your other device asks for a code, enter this one:",
    "qrLogin.waitingSecrets":
        "Approved. Return to the other device so it can share your encryption keys.",
    "qrLogin.notVerified":
        "You are signed in, but this session could not receive your encryption keys. Verify it from Settings to read older encrypted messages.",
    "qrLogin.linkConnecting": "Connecting to the new device...",
    "qrLogin.linkShowNumber": "Type this number on the new device",
    "qrLogin.linkDoneVerified": "The new device is signed in and verified.",
    "qrLogin.denied": "The sign-in was refused on the other device.",
    "qrLogin.expired": "The QR code expired. Please try again.",
    "qrLogin.notALoginCode":
        "That is not a sign-in code from a new device of this account. Open Sign in with QR code on the device you want to sign in.",
    "qrLogin.notSupportedHere":
        "This account's sign-in provider does not support signing in by QR code.",
    "qrLogin.signInButton": "Sign in with QR code",
    "qrLogin.signInTitle": "Sign in with QR code",
    "qrLogin.signInSteps":
        "On a device that is already signed in to Zam, open Settings, then Account, then Scan QR code to sign in a new device, and scan this code.",
    "qrLogin.codeAlt": "QR code to scan from a signed-in device",
    "qrLogin.preparing": "Preparing the code...",
    "qrLogin.matchCode":
        "The approval page will show this code. Only approve if it matches.",
    "qrLogin.signingIn": "Signing in...",
    "qrLogin.cancel": "Cancel",
    "qrLogin.linkButton": "Scan QR code to sign in a new device",
    "qrLogin.linkTitle": "Link a new device",
    "qrLogin.linkIntro":
        "On the new device choose Sign in with QR code, then scan the code it shows. You approve the sign-in on your account's sign-in page, and the two devices are then verified against each other.",
    "qrLogin.linkWarning":
        "Only continue for a device that is in your hands right now.",
    "qrLogin.linkApprove":
        "Approve the sign-in on {host}. Check that the code there matches the one on the new device, and only approve if the device is yours.",
    "qrLogin.linkApproveButton": "Approve on {host}",
    "qrLogin.linkWaiting": "Waiting for the new device to sign in...",
    "qrLogin.linkDone":
        "The new device is signed in. Finish verifying it in the window that just opened on both devices.",
    "qrLogin.linkDoneUnverified":
        "The new device is signed in. Verification could not be started automatically; verify it from Settings, then Sessions.",
    "qrLogin.notADeviceCode":
        "That is not a valid code. Type the code shown on the new device.",
    "qrLogin.loginSectionTitle": "Login",
    "qrLogin.loginSectionIntro":
        "Sign in another device from this one, without typing your username and password.",
    "qrLogin.codeButton": "Enter a code from the new device",
    "qrLogin.codeTitle": "Sign in with a code",
    "qrLogin.codeIntro":
        "On the new device choose Sign in with QR code. It shows a short code under the QR code; type that code here.",
    "qrLogin.codeLabel": "Code shown on the new device",
    "qrLogin.codeContinue": "Continue",
    "qrLogin.orEnterCode":
        "No camera? On a signed-in device open Settings, then Account, then Login, choose Enter a code from the new device, and type the code below.",
    "qrLogin.notAShownCode":
        "That is not a code from a signed-in device. On the signed-in device open Settings, then Account, then Login, and choose Show a QR code for the new device to scan.",
    "qrLogin.showButton": "Show a QR code for the new device to scan",
    "qrLogin.showTitle": "Show a code for the new device",
    "qrLogin.showIntro":
        "On the new device choose Sign in with QR code, then Scan a code from a signed-in device, and scan this code.",
    "qrLogin.showCodeAlt": "QR code to scan from the new device",
    "qrLogin.showEnterNumber": "Type the number the new device shows",
    "qrLogin.showRetry": "Show a new code",
    "qrLogin.scanInstead": "Scan a code from a signed-in device instead",
    "qrLogin.scanTitle": "Scan a code from a signed-in device",
    "qrLogin.scanIntro":
        "On a signed-in device open Settings, then Account, then Login, choose Show a QR code for the new device to scan, and scan it here.",
    "qrLogin.scanShowNumber":
        "Type this number on the signed-in device, then approve the sign-in there.",
    "qrLogin.showInstead": "Show my own code instead",
    "qrLogin.chooseIntro":
        "More than one new session signed in at the same moment. Pick the one you are setting up.",
    "qrLogin.linkClose": "Close",
    "qrLogin.tokenNoRoom":
        "Join at least one room first. The sign-in relay needs one.",
    "qrLogin.tokenNoRelay":
        "Your server has no call server to relay the sign-in through.",
    "qrLogin.tokenNotOffered":
        "Your server won't issue a sign-in code for this account.",
    "qrLogin.tokenPasswordWrong": "That password didn't work. Try again.",
    "qrLogin.tokenScanShowNumber":
        "Type this number on the signed-in device. It will then ask for your password.",
    "qrLogin.tokenSectionIntro":
        "Show a code here for a new device to scan. Then type the number that device shows, and enter your password.",
    "qrLogin.copyCode": "Copy code",
    "qrLogin.copied": "Copied",
    "qrLogin.passwordIntro":
        "Enter your password to let the new device sign in.",
    "qrLogin.passwordLabel": "Password",
    "qrLogin.pasteToggle": "Can't scan? Paste the code",
    "qrLogin.pasteLabel": "Code from your other device",
    "qrLogin.showTextHint": "Or copy this code and paste it on the new device.",
    // src/lib/components/messages/MessageEmbed.svelte
    "messageEmbed.deleted": "Message deleted",
    "messageEmbed.inRoom": "in {room}",
    "messageEmbed.jumpToMessage": "Jump to the linked message:",
    // src/lib/components/settings/RichPresenceSettings.svelte (Steam)
    "richPresence.steam": "Steam rich presence",
    "richPresence.steamHint":
        "Show the Steam game you are playing along with its rich presence status, such as the map or mode. This turns on Steam's local debugging port, which only listens on this computer. Steam has to be restarted once for it to take effect.",
    "richPresence.steamConnected": "Connected to Steam.",
    "richPresence.steamNeedsRestart":
        "Steam's debugging port isn't open yet. Restart Steam to open it.",
    "richPresence.steamNotRunning":
        "Steam isn't running. Start it and Zam will connect automatically.",
    "richPresence.restartSteam": "Restart Steam",
    "richPresence.restartSteamTitle": "Restart Steam?",
    "richPresence.restartSteamBody":
        "Steam will close and start again. Games launched from Steam may be closed along with it.",
    "richPresence.restartSteamFailed": "Couldn't restart Steam: {error}",
    "richPresence.steamEnableFailed":
        "Couldn't turn on Steam's debugging port: {error}",
    "richPresence.steamDisableFailed":
        "Couldn't turn off Steam's debugging port: {error}",
    "richPresence.steamUacCancelled":
        "Windows asked for administrator permission and it wasn't granted, so nothing was changed.",
    "richPresence.steamFailed": "Steam rich presence failed: {error}",
    "richPresence.viaSteam": "Steam",
    "meshConsent.titleJoining": "This call connects you directly to others",
    "meshConsent.titleNewcomer":
        "Someone in this call can only be reached directly",
    "meshConsent.noCallServer":
        "Your homeserver has no call server, so your audio, video and screen share go straight from your device to each person in the call.",
    "meshConsent.someoneWithoutCallServer":
        "Someone in this call is on a homeserver without a call server. To hear and see them, your device connects to theirs directly.",
    "meshConsent.ipVisible":
        "Your homeserver has no relay (TURN) server, so everyone you connect to directly can see your IP address, which can reveal roughly where you are.",
    "meshConsent.relayed":
        "This goes through your homeserver's relay server, so the others see its address, not your IP address. If the relay can't reach someone, you connect to them directly, which shows them your IP address. To prevent that, turn on \"Require a relay server for peer-to-peer calls\" in Voice & Video settings.",
    "meshConsent.relayRequired":
        '"Require a relay server for peer-to-peer calls" is on, but your homeserver has no relay (TURN) server, so this can\'t connect. Turn it off in Voice & Video settings to connect directly.',
    "meshConsent.titleFileTransfer":
        "This file transfer connects you directly to the other person",
    "meshConsent.fileTransferDirect":
        "Your homeserver or theirs has no call server, so the file goes straight from one device to the other.",
    "meshConsent.join": "Join",
    "meshConsent.connectDirectly": "Connect directly",
    "meshConsent.joinWithoutThem": "Join without them",
    "meshConsent.notNow": "Not now",
    "meshConsent.titlePluginPublish": "Join this call over {label}?",
    "meshConsent.titlePluginReceive": "Someone in this call uses {label}",
    "meshConsent.pluginPublish":
        "Your audio, video and screen share go over {label}, a way of carrying calls that a plugin adds. Only people whose Zam has the same plugin can hear and see you.",
    "meshConsent.pluginReceive":
        "Someone in this call sends their audio and video over {label}, which a plugin adds. To hear and see them, Zam uses it too.",
    "meshConsent.pluginIpVisible":
        "People you reach over {label} can see your IP address, which can reveal roughly where you are.",
    "meshConsent.pluginIpHidden":
        "{label} doesn't show your IP address to the people at the other end.",
    "meshConsent.pluginThirdParty":
        "Your call media also passes through {thirdParty}.",
    "meshConsent.pluginJoinWithout": "Join without it",
    "meshConsent.usePlugin": "Use {label}",
    "voiceCall.pluginTransportGone":
        "{label} stopped, so nobody in this call hears or sees you until you rejoin.",
    "voiceCall.pluginTransportFailed": "{label} couldn't start for this call.",
    "voiceCall.meshNeedsTurn":
        '"Require a relay server for peer-to-peer calls" is on, but your homeserver has no relay (TURN) server. Turn it off in Voice & Video settings to join.',
    "voiceAudioSettings.meshRelayOnly":
        "Require a relay server for peer-to-peer calls",
    "voiceAudioSettings.meshRelayOnlyHint":
        "Hides your IP from others. Without a relay, calls won't connect.",
    "voiceCall.meshPeerUnreachable":
        "Someone in this call can only be reached directly, but a relay server is required and your homeserver has no relay (TURN) server, so you won't hear them.",
    "meshConsent.usePublicStun": "Use a public STUN server.",
    "meshConsent.usePublicStunHint":
        "Your homeserver has no server that helps connections through home routers, so most direct connections fail without one. Cloudflare's STUN server would learn your IP address, but nothing about the call.",
    "voiceAudioSettings.meshPublicStun": "Use a public STUN server",
    "voiceAudioSettings.meshPublicStunHint":
        "Cloudflare sees your IP, never the call. Only if your server has none.",
    "settingsSearch.meshPublicStun": "Use a public STUN server",
    "voiceCall.meshFailed":
        "Couldn't connect directly to {name}. Their network may block it, or their homeserver offers no way through home routers.",
    "voiceCall.meshFailedNoServers":
        'Couldn\'t connect directly to {name}. Your homeserver offers no relay or STUN server, so connections through home routers usually fail. Turning on "Use a public STUN server" in Voice & Video settings may help.',
    "settingsSearch.meshRelayOnly":
        "Require a relay server for peer-to-peer calls",

    // src/lib/components/messages/EditHistoryDialog.svelte
    "editHistory.title": "Edit history",
    "editHistory.open": "View edit history",
    "editHistory.current": "Current",
    "editHistory.original": "Original",
    "editHistory.loading": "Loading edit history...",
    "editHistory.loadFailed": "Couldn't load the edit history",
    "editHistory.empty": "No edit history is available for this message.",
    "editHistory.undecryptable": "This version could not be decrypted.",
    "editHistory.noText": "No text in this version.",
    "editHistory.originalNotLoaded": "The original message isn't loaded.",
    // src/lib/components/layout/NicknameSection.svelte
    "nicknameSection.title": "Nickname",
    "nicknameSection.label": "Your nickname",
    "nicknameSection.hint":
        "Shown in place of your display name in this room only. Leave empty to use your global name.",
    "nicknameSection.spaceHint":
        "Applies to this space and every joined room and sub-space in it. Leave empty to use your global name.",
    "nicknameSection.save": "Save",
    "nicknameSection.reset": "Reset",
    "nicknameSection.saving": "Saving…",
    "nicknameSection.saved": "Saved",
    "nicknameSection.saveFailed": "Couldn't save your nickname.",
    "nicknameSection.notJoined": "You're not in this room.",
    "nicknameSection.partialFailure":
        "{failed} of {total} rooms couldn't be updated.",

    // src/lib/components/layout/RoomAuditLog.svelte
    "auditLog.intro":
        "Changes to this room's membership, moderation and settings, newest first.",
    "auditLog.introSpace":
        "Changes to this space's membership, moderation and settings, newest first.",
    "auditLog.filtersLabel": "Filter the audit log",
    "auditLog.filter.all": "All",
    "auditLog.filter.moderation": "Moderation",
    "auditLog.filter.members": "Members",
    "auditLog.filter.settings": "Settings",
    "auditLog.loading": "Loading history...",
    "auditLog.loadingMore": "Loading...",
    "auditLog.loadMore": "Load more",
    "auditLog.loadFailed": "Couldn't load the audit log.",
    "auditLog.retry": "Try again",
    "auditLog.empty": "Nothing to show for this filter.",
    "auditLog.reason": "Reason: {reason}",
    "auditLog.member.join": "{actor} joined the room",
    "auditLog.member.leave": "{actor} left the room",
    "auditLog.member.kick": "{actor} kicked {target}",
    "auditLog.member.ban": "{actor} banned {target}",
    "auditLog.member.unban": "{actor} unbanned {target}",
    "auditLog.member.invite": "{actor} invited {target}",
    "auditLog.member.inviteRejected": "{actor} declined an invite",
    "auditLog.member.inviteRetracted":
        "{actor} withdrew the invite to {target}",
    "auditLog.member.knock": "{actor} asked to join",
    "auditLog.member.displayname":
        "{actor} changed their display name to {value}",
    "auditLog.member.displaynameChanged":
        "{actor} changed their display name from {detail} to {value}",
    "auditLog.member.displaynameRemoved": "{actor} removed their display name",
    "auditLog.member.avatar": "{actor} changed their avatar",
    "auditLog.power.user":
        "{actor} changed the power level of {target} from {detail} to {value}",
    "auditLog.power.defaults":
        "{actor} changed the default or per-action power levels",
    "auditLog.acl": "{actor} changed the server access list",
    "auditLog.redaction": "{actor} removed a message",
    "auditLog.settings.name": "{actor} changed the room name to {value}",
    "auditLog.settings.nameChanged":
        "{actor} changed the room name from {detail} to {value}",
    "auditLog.settings.nameRemoved": "{actor} removed the room name",
    "auditLog.settings.topic": "{actor} changed the topic",
    "auditLog.settings.avatar": "{actor} changed the room avatar",
    "auditLog.settings.avatarRemoved": "{actor} removed the room avatar",
    "auditLog.settings.joinRules": "{actor} changed the join rule to {value}",
    "auditLog.settings.historyVisibility":
        "{actor} changed history visibility to {value}",
    "auditLog.settings.guestAccess": "{actor} changed guest access to {value}",
    "auditLog.settings.encryption": "{actor} turned on end-to-end encryption",
    "auditLog.settings.pinned": "{actor} changed the pinned messages",
    "auditLog.settings.canonicalAlias":
        "{actor} changed the main address to {value}",
    "auditLog.settings.canonicalAliasRemoved":
        "{actor} removed the main address",
    "auditLog.settings.tombstone": "{actor} upgraded the room to {value}",
    "auditLog.settings.spaceChildAdded": "{actor} added {target} to this space",
    "auditLog.settings.spaceChildRemoved":
        "{actor} removed {target} from this space",
    "auditLog.settings.spaceParentAdded":
        "{actor} added this space to {target}",
    "auditLog.settings.spaceParentRemoved":
        "{actor} removed this space from {target}",

    // invite blocking
    "inviteBlocking.blockAllInvites": "Block all invites",
    "inviteBlocking.blockAllInvitesHintServer": "Your homeserver rejects them",
    "inviteBlocking.blockAllInvitesHintClient":
        "This app hides them. They still reach your server.",
    "inviteBlocking.hiddenNote": "Invites are blocked. {count} hidden.",
    "inviteBlocking.showingAnyway": "Invites are blocked. Showing them anyway.",
    "inviteBlocking.showAnyway": "Show anyway",
    "inviteBlocking.hide": "Hide",
    "inviteBlocking.couldNotSave":
        "Couldn't change the invite setting. Try again.",
    "inviteBlocking.userNotAccepting": "{user} isn't accepting invites",

    // src/lib/components/layout/WidgetsPanel.svelte, WidgetFrame.svelte,
    // WidgetCapabilityDialog.svelte, AddWidgetDialog.svelte, /addwidget
    "widgets.panelTitle": "Widgets",
    "widgets.add": "Add widget",
    "widgets.empty": "No widgets in this room.",
    "widgets.liveGames": "Live games",
    "widgets.liveGamesCount":
        "{count, plural, one {# live game} other {# live games}}",
    "widgets.watchGame": "Watch",
    "widgets.openGame": "Open",
    "widgets.gameActive": "Active {time}",
    "widgets.gameStarted": "Started {time}",
    "widgets.back": "Back to widgets",
    "widgets.resizePanel": "Resize widgets panel",
    "widgets.close": "Close widgets",
    "widgets.openInBrowser": "Open in browser",
    "widgets.remove": "Remove",
    "widgets.confirmRemove": "Remove {name} from this room?",
    "widgets.confirmRemoveButton": "Yes, remove",
    "widgets.removeFailed": "Could not remove the widget",
    "widgets.fullscreen": "Full screen",
    "widgets.exitFullscreen": "Exit full screen",
    "widgets.popOut": "Open in a window",
    "widgets.pictureInPicture": "Picture-in-picture",
    "widgets.inOtherWindow": "This widget is open in another window.",
    "widgets.bringBack": "Bring back",
    "widgets.focusWindow": "Focus window",
    "widgets.returnToPanel": "Return to panel",
    "widgets.windowBlocked":
        "Couldn't open a window for this widget. Allow pop-ups and try again.",
    "widgets.unsafeUrl":
        "This widget's address is not allowed, so it was not loaded.",
    "widgets.unavailable": "Sign in again to open this widget.",
    "widgets.modal.fallbackTitle": "Widget",
    "widgets.capabilities.title": "{widget} asks for permissions",
    "widgets.capabilities.remember": "Remember my choice",
    "widgets.capabilities.approve": "Allow",
    "widgets.capabilities.deny": "Deny",
    "widgets.perm.sendMessages.title": "Send messages as you",
    "widgets.perm.sendMessages.description":
        "Post in this room under your name.",
    "widgets.perm.changeRoom.title": "Change room data",
    "widgets.perm.changeRoom.description":
        "Write room state, such as settings or the widget's own saved data. Everyone in the room can see it.",
    "widgets.perm.otherRooms.title": "See your other rooms",
    "widgets.perm.otherRooms.description":
        "Read messages from rooms other than this one.",
    "widgets.perm.deviceMessages.title": "Send private device messages",
    "widgets.perm.deviceMessages.description":
        "Exchange messages directly with people's devices, outside the room.",
    "widgets.perm.readRoom.title": "See this room",
    "widgets.perm.readRoom.description":
        "Read messages, room details and live updates in this room.",
    "widgets.perm.liveSessions.title": "Run live sessions",
    "widgets.perm.liveSessions.description":
        "Keep a live session going with others, like a call or a shared board.",
    "widgets.perm.liveConnection.title": "Join calls and live sessions",
    "widgets.perm.liveConnection.description":
        "Get access to your homeserver's call server as you, to join calls or exchange live data in rooms you're in.",
    "widgets.perm.stayOpen.title": "Stay on screen",
    "widgets.perm.stayOpen.description":
        "Keep running while you use other rooms, or take you to another room.",
    "widgets.perm.files.title": "Upload and download files",
    "widgets.perm.files.description": "Use your homeserver's file storage.",
    "widgets.perm.people.title": "Search for people",
    "widgets.perm.people.description":
        "Look up users in your homeserver's directory.",
    "widgets.perm.other.title": "Other permissions",
    "widgets.perm.other.description": "Permissions that fit nowhere else.",
    "widgets.perm.details": "Details",
    "widgets.perm.sensitive": "Sensitive",
    "widgets.capabilities.wantsTo": "{host} wants to:",
    "widgets.capabilities.approveSelected": "Allow selected",
    "widgets.consent.title": "Open {widget}?",
    "widgets.consent.addedBy": "Added by {user}",
    "widgets.consent.shares":
        "Opening it shares your user ID, display name, avatar and this room's ID with {host}. It cannot read or change anything else until you allow it.",
    "widgets.consent.open": "Open widget",
    "widgets.consent.once": "Just this once",
    "widgets.consent.media": "Allow camera, microphone and screen sharing",
    "widgets.origin.title": "Load {widget}?",
    "widgets.origin.from": "This widget loads from:",
    "widgets.origin.warning":
        "Loading it connects your browser directly to {host}. That site can see your IP address and browser, can show anything, and Zam does not check it.",
    "widgets.origin.warning.app":
        "Loading it connects your device directly to {host}. That site can see your IP address and device type, can show anything, and Zam does not check it.",
    "widgets.origin.sendsUserId":
        "This address also includes your Matrix ID, which is sent to {host}.",
    "widgets.origin.load": "Load widget",
    "widgets.origin.cancel": "Cancel",
    "widgets.origin.declined": "This widget is not loaded.",
    "widgets.origin.review": "Review again",
    "widgets.permissions.button": "Permissions",
    "widgets.permissions.title": "{widget} permissions",
    "widgets.permissions.allowed": "Allowed",
    "widgets.permissions.denied": "Denied",
    "widgets.permissions.none": "You have not been asked anything yet.",
    "widgets.permissions.identity": "Confirm your Matrix ID",
    "widgets.permissions.reset": "Reset permissions",
    "widgets.permissions.resetDone":
        "Permissions reset. The widget will ask again.",
    "widgets.permissions.resetHint":
        "Reloads the widget and asks again next time it needs something.",
    "widgets.permissions.media": "Camera, microphone and screen sharing",
    "widgets.permissions.mediaHint": "The widget reloads when you change this.",
    "widgets.openId.title": "{widget} wants to verify you",
    "widgets.openId.description":
        "{host} wants to confirm your Matrix user ID. It gets a short-lived token it can check with your homeserver.",
    "widgets.addDialog.title": "Add widget",
    "widgets.addDialog.name": "Name",
    "widgets.addDialog.url": "Widget URL",
    "widgets.addDialog.urlInvalid": "Enter an http:// or https:// address.",
    "widgets.addDialog.add": "Add",
    "widgets.addDialog.added": "Widget added",
    "widgets.addDialog.failed": "Could not add the widget",
    "widgets.bundle.loadFailed": "This widget could not be loaded.",
    "widgets.jitsi.loginFailed":
        "Could not sign in to the Jitsi server. It needs your Matrix identity to let you join.",
    "widgets.bundle.storedInRoom": "A widget file stored in this room.",
    "widgets.bundle.added": "Widget added to this room",
    "widgets.bundle.addFailed": "Could not add this file as a widget.",
    "widgets.bundle.addAsWidget": "Add as widget",
    "widgets.bundle.upload": "Upload HTML file",
    "widgets.bundle.helper":
        "A single HTML file, stored encrypted in this room and run isolated from Zam.",
    "widgets.bundle.updateTo": "Update to {version}",
    "widgets.bundle.updating": "Updating…",
    "widgets.bundle.updated": "Widget updated",
    "widgets.bundle.updateFailed": "Could not update this widget.",
    "widgets.bundle.upToDate": "This widget is already up to date.",
    "widgets.bundle.notHtml": "Choose an HTML file (.html or .htm).",
    "widgets.slash.noPermission":
        "You do not have permission to add widgets to this room.",
    "widgets.slash.invalidUrl": "Enter an http:// or https:// widget address.",
    "widgets.cap.alwaysOnScreen": "Stay open while you use other rooms",
    "widgets.cap.screenshot": "Take screenshots of the widget",
    "widgets.cap.navigate": "Move Zam to other rooms",
    "widgets.cap.requiresClient": "Require a Matrix client",
    "widgets.cap.userDirectory": "Search the user directory",
    "widgets.cap.uploadFile": "Upload files",
    "widgets.cap.downloadFile": "Download files",
    "widgets.cap.timelineAll": "Read the messages of every room",
    "widgets.cap.timelineRoom": "Read the messages of room {roomName}",
    "widgets.cap.sendState": "Send {eventType} room state with key {stateKey}",
    "widgets.cap.sendStateAny": "Send any {eventType} room state",
    "widgets.cap.receiveState":
        "Receive {eventType} room state with key {stateKey}",
    "widgets.cap.receiveStateAny": "Receive any {eventType} room state",
    "widgets.cap.sendStateEmpty":
        "Send {eventType} room state with an empty state key",
    "widgets.cap.receiveStateEmpty":
        "Receive {eventType} room state with an empty state key",
    "widgets.cap.sendEvent": "Send {eventType} events",
    "widgets.cap.sendMessage": "Send {msgtype} messages",
    "widgets.cap.receiveEvent": "Receive {eventType} events",
    "widgets.cap.receiveMessage": "Receive {msgtype} messages",
    "widgets.cap.sendEmptyMessage": "Send messages with an empty msgtype",
    "widgets.cap.receiveEmptyMessage": "Receive messages with an empty msgtype",
    "widgets.cap.sendToDevice": "Send {eventType} device messages",
    "widgets.cap.receiveToDevice": "Receive {eventType} device messages",
    "widgets.cap.unknown": "Unknown permission: {capability}",
    "widgets.cap.sendDelayed":
        "Send events that are delivered later, or when you leave",
    "widgets.cap.updateDelayed": "Cancel, delay or send its scheduled events",
    "widgets.cap.sendSticky": "Send events that stay current for a while",
    "widgets.cap.receiveSticky": "Receive events that stay current for a while",
    "widgets.cap.rtcTransports": "Look up your homeserver's call server",
    "widgets.cap.rtcLivekitGetToken": "Get call server access tokens as you",
    "widgets.cap.rtcLivekitDelegateDelayedLeave":
        "Let your homeserver handle leaving a call if you disconnect",
    "widgets.cap.sticker": "Send stickers in this room",
    "widgets.cap.receiveAccountData":
        "Read this room's {eventType} account data",
    "widgets.unsupportedCapabilities":
        "{widget} needs features Zam does not support yet, so it may not work: {features}",
    // Drag-and-drop sticker attachments
    "stickerAttachment.dropHintDesktop":
        "Drop on a message to stick · Scroll to rotate · Shift+Scroll to resize · Esc to cancel",
    "stickerAttachment.dropHintTouch": "Drop on a message to stick",
    "stickerAttachment.pickerDragTip": "Click to send, or drag onto a message",
    "stickerAttachment.pickerDragTipTouch":
        "Tap to send, or hold and drag onto a message",
    "stickerAttachment.stuckBy": "Stuck by {name}",
    "stickerAttachment.remove": "Remove sticker",
    "stickerAttachment.hideOnMessage": "Hide stickers",
    "stickerAttachment.hideSender": "Hide all stickers from {name}",
    "stickerAttachment.senderHidden": "Stickers from {name} are hidden",
    "stickerAttachment.undo": "Undo",
    "stickerAttachment.showCount":
        "{count, plural, one {Show # sticker} other {Show # stickers}}",
    "stickerAttachment.couldNotStick": "Couldn't attach the sticker",
    "stickerAttachment.couldNotRemove": "Couldn't remove the sticker",
    "stickerAttachment.stickerAlt": "Sticker: {name}",
    "stickerAttachment.attachedStickers": "Attached stickers",
    "stickerAttachment.move": "Move",
    "stickerAttachment.moveHintDesktop":
        "Click a message to place · Scroll to rotate · Shift+Scroll to resize · Esc to cancel",
    "stickerAttachment.moveHintTouch": "Tap or drag onto a message to place",
    "stickerAttachment.couldNotMove": "Couldn't move the sticker",
    // src/lib/components/ui/SoundPicker.svelte, messages/SoundMessageChip.svelte
    "common.sounds": "Sounds",
    "messageItem.replyPreviewSound": "🔊 {name}",
    "soundPicker.empty":
        "No sounds yet. Add some in Settings to send them here.",
    "soundPicker.preview": "Preview {name}",
    "soundPicker.send": "Send {name}",
    "soundPicker.sendFailed": "Couldn't send that sound.",
    "soundMessage.label": "Sound",
    "soundMessage.play": "Play {name}",
    "soundMessage.stop": "Stop {name}",
    "soundMessage.addToMine": "Add {name} to my sounds",
    "soundMessage.alreadyMine": "Already in your sounds",
    "soundMessage.added": "Added {name} to your sounds.",
    // Sub-space / subspace support
    "quickActions.createSubspace": "Create sub-space",
    "quickActions.createSubspaceInNamedSpace": "Create sub-space in {name}",
    "quickActions.createRoomInNamedSpace": "Create room in {name}",
    "quickActions.subspaceHint":
        "Groups rooms as a collapsible category inside this space.",
    "quickActions.subspaceName": "Sub-space name",
    "quickActions.mySubspace": "My Sub-space",
    "spaceSidebar.createSubspace": "Create Sub-space",
    "roomList.createRoomInSubspace": "Create room in sub-space",
    // Image editor and pack image creator
    "imageEditor.title": "Edit photo",
    "imageEditor.cropArea": "Crop area",
    "imageEditor.rotateLeft": "Rotate left",
    "imageEditor.rotateRight": "Rotate right",
    "imageEditor.flip": "Flip",
    "imageEditor.free": "Free",
    "imageEditor.original": "Original",
    "imageEditor.square": "Square",
    "imageEditor.reset": "Reset",
    "imageEditor.openFailed": "Couldn't open this picture.",
    "imageEditor.saveFailed": "Couldn't save the edited picture.",
    "imageEditor.edit": "Crop and rotate",
    "packImageCreator.createEmoji": "Create emoji",
    "packImageCreator.createSticker": "Create sticker",
    "packImageCreator.changeImage": "Change image",
    "packImageCreator.addTo": "Add to",
    "packImageCreator.myEmojis": "My emojis",
    "packImageCreator.myStickers": "My stickers",
    "packImageCreator.name": "Name",
    "packImageCreator.animatedHint":
        "Animated pictures are added as they are, without cropping.",
    "packImageCreator.created": ":{name}: was added.",
    "packImageCreator.create": "Create",
};

export type MessageKey = keyof typeof en;
