Set-Location $PSScriptRoot
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt  = (Get-ChildItem "$sdk\build-tools" -Directory | Sort-Object Name | Select-Object -Last 1).FullName
$jar = (Get-ChildItem "$sdk\platforms\*\android.jar" | Select-Object -Last 1).FullName
Remove-Item build, signed-out -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force build\classes | Out-Null
javac -encoding UTF-8 -source 8 -target 8 -classpath $jar -d build\classes (Get-ChildItem src -Recurse -Filter *.java).FullName
if ($LASTEXITCODE) { throw "javac failed" }
& "$bt\d8.bat" --lib $jar --min-api 26 --output build (Get-ChildItem build\classes -Recurse -Filter *.class).FullName
if ($LASTEXITCODE) { throw "d8 failed" }
& "$bt\aapt2.exe" compile --dir res -o build\res.zip
if ($LASTEXITCODE) { throw "resource compile failed" }
& "$bt\aapt2.exe" link -I $jar --manifest AndroidManifest.xml -A assets --min-sdk-version 26 --target-sdk-version 30 -o build\mafteiach.apk build\res.zip
if ($LASTEXITCODE) { throw "aapt2 link failed" }
Push-Location build; & "$bt\aapt.exe" add mafteiach.apk classes.dex; Pop-Location
uber-apk-signer -a build\mafteiach.apk --out signed-out
if ($LASTEXITCODE) { throw "signing failed" }