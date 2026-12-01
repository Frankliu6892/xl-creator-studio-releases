# ==============================================================================
# XL Creator Studio — TikTok LIVE Studio Dark Charcoal NSIS Theme (MUI2)
# Palette: #0D0D10 / #161618 Charcoal • #F4F4F6 Text • #FE2C55 Crimson • #25F4EE Cyan
# ==============================================================================

!define MUI_BGCOLOR "161618"
!define MUI_TEXTCOLOR "F4F4F6"
!define MUI_FORCECLASSICCONTROLS

!define MUI_DIRECTORYPAGE_BGCOLOR "222226"
!define MUI_DIRECTORYPAGE_TEXTCOLOR "FFFFFF"

!define MUI_INSTFILESPAGE_COLORS "25F4EE 121214"
!define MUI_INSTFILESPAGE_PROGRESSBAR "smooth"

!define MUI_FINISHPAGE_TITLE "XL Creator Studio Is Ready"
!define MUI_FINISHPAGE_TEXT "XL Creator Studio has been installed on your computer.$\r$\n$\r$\nClick Finish to launch your 9:16 LIVE broadcast and short-video studio."
!define MUI_FINISHPAGE_RUN_TEXT "Launch XL Creator Studio now"

!define MUI_CUSTOMFUNCTION_GUIINIT XlDarkGuiInit
!ifdef BUILD_UNINSTALLER
  !define MUI_CUSTOMFUNCTION_UNGUIINIT un.XlDarkGuiInit
!endif

!ifndef BUILD_UNINSTALLER
  !macro customWelcomePage
    !insertmacro skipPageIfUpdated
    !define MUI_WELCOMEPAGE_TITLE "Welcome to XL Creator Studio"
    !define MUI_WELCOMEPAGE_TEXT "All-in-one 9:16 LIVE broadcaster, movable Shop widgets, secondary-screen LIVE Chat monitor, -14 LUFS studio audio, and short-video suite.$\r$\n$\r$\nClick Next to choose your installation options."
    !insertmacro MUI_PAGE_WELCOME
    # Style the immediately following PAGE_INSTALL_MODE dialog in dark charcoal
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW XlStyleInstallModeShow
  !macroend

  !macro customPageAfterChangeDir
    !include StrContains.nsh

    !insertmacro skipPageIfUpdated
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW XlStyleDirectoryShow
    !insertmacro MUI_PAGE_DIRECTORY

    # Ensure custom directory path keeps the application subfolder & style InstFiles page dark
    !define MUI_PAGE_CUSTOMFUNCTION_PRE XlSanitizeInstDirPre
    !define MUI_PAGE_CUSTOMFUNCTION_SHOW XlStyleInstFilesShow
  !macroend
!endif

!macro XlApplyDarkOuterChrome
  # Enable Windows 10/11 Native Immersive Dark Title Bar (Attr 20, plus Win10 1809 Attr 19 fallback)
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 20, *i 1, i 4)'
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 19, *i 1, i 4)'

  # Paint outer wizard frame, header bar, and bottom branding bar in #161618 charcoal
  SetCtlColors $HWNDPARENT "F4F4F6" "161618"
  SetCtlColors $mui.Header.Background "F4F4F6" "161618"
  SetCtlColors $mui.Header.Text "FFFFFF" "161618"
  SetCtlColors $mui.Header.SubText "A1A1AA" "161618"

  # Hide legacy 3D etched shadow static (1028) so branding text (1256) renders crisp
  ShowWindow $mui.Branding.Background ${SW_HIDE}
  SetCtlColors $mui.Branding.Text "71717A" "161618"

  # Refresh outer window frame
  System::Call 'user32::RedrawWindow(p $HWNDPARENT, p 0, p 0, i 0x0585)'
!macroend

# Define GUI callback functions inside customHeader (expanded after MUI2.nsh & assistedInstaller.nsh)
!macro customHeader
  Function XlDarkGuiInit
    !insertmacro XlApplyDarkOuterChrome
  FunctionEnd

  !ifdef BUILD_UNINSTALLER
    Function un.XlDarkGuiInit
      !insertmacro XlApplyDarkOuterChrome
    FunctionEnd
  !else
    Function XlStyleInstallModeShow
      SetCtlColors $MultiUser.InstallModePage "F4F4F6" "161618"
      SetCtlColors $MultiUser.InstallModePage.Text "F4F4F6" "161618"
      SetCtlColors $MultiUser.InstallModePage.AllUsers "F4F4F6" "161618"
      SetCtlColors $MultiUser.InstallModePage.CurrentUser "F4F4F6" "161618"
      SetCtlColors $RadioButtonLabel1 "A1A1AA" "161618"
      System::Call 'UXTHEME::SetWindowTheme(p $MultiUser.InstallModePage.AllUsers, w " ", w " ")'
      System::Call 'UXTHEME::SetWindowTheme(p $MultiUser.InstallModePage.CurrentUser, w " ", w " ")'
    FunctionEnd

    Function XlStyleDirectoryShow
      SetCtlColors $mui.DirectoryPage "F4F4F6" "161618"
      SetCtlColors $mui.DirectoryPage.Text "D4D4D8" "161618"
      SetCtlColors $mui.DirectoryPage.DirectoryBox "F4F4F6" "161618"
      SetCtlColors $mui.DirectoryPage.SpaceRequired "A1A1AA" "161618"
      SetCtlColors $mui.DirectoryPage.SpaceAvailable "25F4EE" "161618"
      System::Call 'UXTHEME::SetWindowTheme(p $mui.DirectoryPage.DirectoryBox, w " ", w " ")'
      System::Call 'user32::RedrawWindow(p $mui.DirectoryPage, p 0, p 0, i 0x0585)'
    FunctionEnd

    Function XlSanitizeInstDirPre
      ${StrContains} $0 "${APP_FILENAME}" $INSTDIR
      ${If} $0 == ""
        StrCpy $INSTDIR "$INSTDIR\${APP_FILENAME}"
      ${EndIf}
    FunctionEnd

    Function XlStyleInstFilesShow
      SetCtlColors $mui.InstFilesPage "F4F4F6" "161618"
      SetCtlColors $mui.InstFilesPage.Text "D4D4D8" "161618"
      System::Call 'user32::RedrawWindow(p $mui.InstFilesPage, p 0, p 0, i 0x0585)'
    FunctionEnd
  !endif
!macroend

!macro customInstall
  CreateDirectory "$SMPROGRAMS\XL Creator Studio"
  CreateShortCut "$SMPROGRAMS\XL Creator Studio\XL Creator Studio.lnk" "$INSTDIR\XL Creator Studio.exe" "" "$INSTDIR\XL Creator Studio.exe" 0
  CreateShortCut "$SMPROGRAMS\XL Creator Studio\Uninstall XL Creator Studio.lnk" "$INSTDIR\Uninstall XL Creator Studio.exe" "" "$INSTDIR\Uninstall XL Creator Studio.exe" 0
!macroend

!macro customUnInstall
  nsExec::ExecToStack 'taskkill /F /IM "XL Creator Studio.exe" /T'
  Delete "$SMPROGRAMS\XL Creator Studio\Uninstall XL Creator Studio.lnk"
  Delete "$SMPROGRAMS\XL Creator Studio\XL Creator Studio.lnk"
  RMDir "$SMPROGRAMS\XL Creator Studio"
!macroend
