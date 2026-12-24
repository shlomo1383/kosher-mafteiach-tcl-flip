# Kosher Mafteiach for TCL Flip phones

An WebView app that disaplays mafteiach.app on TCL flip phones with the D-pad.

## Features
- D-pad navigation and a custom small-screen design
- Built-in PDF reader for Drive files
- YouTube, Ashreinu, JEM, SIE and chabad.org links blocked

## Keys
| Key | Action |
|---|---|
| Arrows / OK | Move, scroll, open |
| Left soft | Search |
| Right soft | Menu |
| Back | Close / go back |
| * and # | Zoom |
| 1-4 | Jump to a tab |
| 5 | Years |
| 0 | Back to top |
| 8 | Help |

## Install
Download the APK from Releases, then `adb install -r mafteiach.apk`. The package name is `com.apple.six`.

## Build
Needs a JDK, the Android SDK and uber-apk-signer. Run `powershell -ExecutionPolicy Bypass -File .\build.ps1`.