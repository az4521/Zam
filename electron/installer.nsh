; Custom pre-install close hook for Zam (overrides _CHECK_APP_RUNNING in
; electron-builder's allowOnlyOneInstallerInstance.nsh).
;
; The default NSIS macro either invokes PowerShell Stop-Process (which hard-kills
; Chromium child processes like the GPU process before main) or sends WM_CLOSE
; via taskkill (which Zam's minimize-to-tray handler hides to the tray instead of
; quitting). Both broke manual installer updates and could trigger false GPU
; encode-crash locks.
;
; Instead, signal the running instance to quit cleanly via --quit-for-update,
; wait up to ~5s for it to exit on its own, and only then fall back to force-
; killing the process tree and any native capture/audio helper executables.

!ifndef ZAM_FIND_APP_DEFINED
!define ZAM_FIND_APP_DEFINED
!macro ZAM_FIND_APP _RETURN
  !ifdef INSTALL_MODE_PER_ALL_USERS
    nsExec::Exec `"$CmdPath" /C tasklist /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO CSV /NH | "$SYSDIR\findstr.exe" /B /I /C:"\"${APP_EXECUTABLE_FILENAME}\""`
    Pop ${_RETURN}
  !else
    nsExec::Exec `"$CmdPath" /C tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO CSV /NH | "$SYSDIR\findstr.exe" /B /I /C:"\"${APP_EXECUTABLE_FILENAME}\""`
    Pop ${_RETURN}
  !endif
!macroend
!endif

!macro customCheckAppRunning
  System::Call 'kernel32::GetCurrentProcessId() i .r9'
  !insertmacro ZAM_FIND_APP $R0
  ${If} $R0 == 0
    DetailPrint "$(appClosing)"
    ${If} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      nsExec::Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --quit-for-update'
      Pop $0
    ${EndIf}

    ; Wait up to 5 seconds (20 x 250ms) for Zam to flush and exit cleanly.
    StrCpy $R1 0
    ${Do}
      Sleep 250
      !insertmacro ZAM_FIND_APP $R0
      ${If} $R0 != 0
        ${Break}
      ${EndIf}
      IntOp $R1 $R1 + 1
    ${LoopWhile} $R1 < 20

    ; Still running (hung or elevated): force-terminate the process tree.
    ${If} $R0 == 0
      !ifdef INSTALL_MODE_PER_ALL_USERS
        nsExec::Exec 'taskkill /F /T /IM "${APP_EXECUTABLE_FILENAME}" /FI "PID ne $9"'
      !else
        nsExec::Exec 'taskkill /F /T /IM "${APP_EXECUTABLE_FILENAME}" /FI "PID ne $9" /FI "USERNAME eq %USERNAME%"'
      !endIf
      Pop $0
      Sleep 500
    ${EndIf}
  ${EndIf}

  ; Ensure native capture/audio helper binaries are not holding file locks.
  !ifdef INSTALL_MODE_PER_ALL_USERS
    nsExec::Exec 'taskkill /F /IM zam-share.exe'
    Pop $0
    nsExec::Exec 'taskkill /F /IM zam-app-audio.exe'
    Pop $0
    nsExec::Exec 'taskkill /F /IM zam-media.exe'
    Pop $0
  !else
    nsExec::Exec 'taskkill /F /IM zam-share.exe /FI "USERNAME eq %USERNAME%"'
    Pop $0
    nsExec::Exec 'taskkill /F /IM zam-app-audio.exe /FI "USERNAME eq %USERNAME%"'
    Pop $0
    nsExec::Exec 'taskkill /F /IM zam-media.exe /FI "USERNAME eq %USERNAME%"'
    Pop $0
  !endIf
!macroend
