Unicode true
!include "MUI2.nsh"
!define APP "Stencil Studio"
!ifndef VER
  !define VER "1.0.0"
!endif
Name "${APP}"
OutFile "dist/Stencil-Studio-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
InstallDirRegKey HKCU "Software\StencilStudio" "dir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "dist/.icon-ico/icon.ico"
!define MUI_UNICON "dist/.icon-ico/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Stencil Studio.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Stencil Studio jetzt starten"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"
VIProductVersion "${VER}.0"
VIAddVersionKey /LANG=${LANG_GERMAN} "ProductName" "${APP}"
VIAddVersionKey /LANG=${LANG_GERMAN} "FileDescription" "${APP} Installer"
VIAddVersionKey /LANG=${LANG_GERMAN} "FileVersion" "${VER}"
Section "Install"
  ; leises Update: warten, bis das laufende Programm beendet ist (Datei nicht mehr gesperrt)
  IfSilent 0 donewait
  IfFileExists "$INSTDIR\Stencil Studio.exe" 0 donewait
  StrCpy $R9 0
  waitloop:
    ClearErrors
    FileOpen $R8 "$INSTDIR\Stencil Studio.exe" a
    IfErrors busy
    FileClose $R8
    Goto donewait
  busy:
    IntOp $R9 $R9 + 1
    IntCmp $R9 60 donewait
    Sleep 500
    Goto waitloop
  donewait:
  SetOutPath "$INSTDIR"
  File /r "dist/win-unpacked/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\${APP}"
  CreateShortcut "$SMPROGRAMS\${APP}\${APP}.lnk" "$INSTDIR\Stencil Studio.exe"
  CreateShortcut "$SMPROGRAMS\${APP}\Deinstallieren.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\Stencil Studio.exe"
  WriteRegStr HKCU "Software\StencilStudio" "dir" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio" "DisplayName" "${APP}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio" "DisplayIcon" "$INSTDIR\Stencil Studio.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio" "NoModify" 1
  ; Dateityp .stencil (Doppelklick öffnet das Projekt)
  WriteRegStr HKCU "Software\Classes\.stencil" "" "StencilStudio.Project"
  WriteRegStr HKCU "Software\Classes\StencilStudio.Project" "" "Stencil-Studio-Projekt"
  WriteRegStr HKCU "Software\Classes\StencilStudio.Project\DefaultIcon" "" "$INSTDIR\Stencil Studio.exe,0"
  WriteRegStr HKCU "Software\Classes\StencilStudio.Project\shell\open\command" "" '"$INSTDIR\Stencil Studio.exe" "%1"'
  ; nach einem leisen Update (Auto-Updater) das Programm wieder starten
  IfSilent 0 +2
  Exec '"$INSTDIR\Stencil Studio.exe"'
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\${APP}.lnk"
  RMDir /r "$SMPROGRAMS\${APP}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\StencilStudio"
  DeleteRegKey HKCU "Software\Classes\.stencil"
  DeleteRegKey HKCU "Software\Classes\StencilStudio.Project"
  DeleteRegKey HKCU "Software\StencilStudio"
SectionEnd
