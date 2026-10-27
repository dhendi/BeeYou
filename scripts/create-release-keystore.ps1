param (
    [string]$Alias = "beeyou-upload-key",
    [string]$Password = "beeyou2026",
    [string]$KeystorePath = "android\app\beeyou-release-key.jks",
    [int]$ValidityDays = 10000,
    [string]$DName = "CN=BeeYou Assistive AAC, OU=Mobile, O=BeeYou, L=San Francisco, ST=California, C=US"
)

# BeeYou Android Release Upload Keystore Generator
# Generates a standard 2048-bit RSA upload keystore compatible with Google Play App Signing.

$ErrorActionPreference = "Stop"

$jdkKeytool = "C:\Users\dhenp\.jdk\jdk-21.0.6+7\bin\keytool.exe"
if (-not (Test-Path $jdkKeytool)) {
    $found = Get-Command "keytool" -ErrorAction SilentlyContinue
    if ($found) {
        $jdkKeytool = $found.Source
    } else {
        throw "Could not find keytool executable. Please install JDK or set JAVA_HOME."
    }
}

Write-Host "=== BeeYou Android Release Keystore Generator ==="
Write-Host "Target Keystore Path: $KeystorePath"
Write-Host "Key Alias:            $Alias"
Write-Host "Validity:             $ValidityDays days (~27 years)"

if (Test-Path $KeystorePath) {
    Write-Warning "Keystore already exists at $KeystorePath. Preserving existing keystore to avoid breaking Google Play key consistency."
} else {
    Write-Host "Generating new upload keystore..."
    & $jdkKeytool -genkeypair `
        -v `
        -keystore $KeystorePath `
        -alias $Alias `
        -keyalg RSA `
        -keysize 2048 `
        -validity $ValidityDays `
        -storepass $Password `
        -keypass $Password `
        -dname $DName

    if (-not (Test-Path $KeystorePath)) {
        throw "Failed to create keystore at $KeystorePath"
    }
    Write-Host "[SUCCESS] Keystore created successfully at $KeystorePath."
}

# Create local signing properties for Gradle build
$propertiesFile = "android\release-signing.properties"
$relativeKeystore = "beeyou-release-key.jks"

$propertiesContent = @"
# BeeYou Android Release Signing Configuration
# (Kept out of version control via .gitignore)
storeFile=$relativeKeystore
storePassword=$Password
keyAlias=$Alias
keyPassword=$Password
"@

Set-Content -Path $propertiesFile -Value $propertiesContent -Encoding Ascii
Write-Host "[SUCCESS] Local release signing properties saved to $propertiesFile."
Write-Host "Gradle release builds (assembleRelease / bundleRelease) will now automatically sign with this key."
