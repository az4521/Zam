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

!macro customCheckAppRunning
  ${GetProcessInfo} 0 $pid $1 $2 $3 $4
  ${if} $3 != "${APP_EXECUTABLE_FILENAME}"
    !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
    ${if} $R0 == 0
      DetailPrint "$(appClosing)"
      IfFileExists "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 +3
        nsExec::Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --quit-for-update'
        Pop $0

      ; Wait up to 5 seconds (20 x 250ms) for Zam to flush and exit cleanly.
      StrCpy $R1 0
      zam_wait_exit:
        IntOp $R1 $R1 + 1
        Sleep 250
        !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
        ${if} $R0 == 0
          ${if} $R1 < 20
            Goto zam_wait_exit
          ${endIf}
        ${else}
          Goto zam_after_close
        ${endIf}

      ; Still running (hung or elevated): force-terminate the process tree.
      !ifdef INSTALL_MODE_PER_ALL_USERS
        nsExec::Exec 'taskkill /F /T /IM "${APP_EXECUTABLE_FILENAME}" /FI "PID ne $pid"'
      !else
        nsExec::Exec 'taskkill /F /T /IM "${APP_EXECUTABLE_FILENAME}" /FI "PID ne $pid" /FI "USERNAME eq %USERNAME%"'
      !endIf
      Pop $0
      Sleep 500
    ${endIf}

    zam_after_close:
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
  ${endIf}
!macroend
