@echo off
setlocal
pushd "%~dp0..\.."
if not defined QZ_HIKE_LAB set "QZ_HIKE_LAB=%TEMP%\qz-hike-lab"
set "NODE_DISABLE_COMPILE_CACHE=1"
node src/terrain/hikePreview.mjs --open
if errorlevel 1 pause
popd
endlocal
