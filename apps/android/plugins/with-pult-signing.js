// Optional production signing for ПУЛЬТ release builds.
//
// Expo prebuild generates android/app/build.gradle on every run and by default
// signs release with the debug key. This plugin keeps that safe fallback when
// no signing material is provided, and switches to a real release keystore when
// these environment variables are present:
//
//   PULT_ANDROID_KEYSTORE_FILE       absolute path to the .jks/.keystore
//   PULT_ANDROID_KEYSTORE_PASSWORD
//   PULT_ANDROID_KEY_ALIAS
//   PULT_ANDROID_KEY_PASSWORD
//
// Secrets are read from the environment at Gradle configuration time and are
// never written into build.gradle or the repository.
const { withAppBuildGradle } = require('@expo/config-plugins')

const MARKER = '// PULT_RELEASE_SIGNING'

const DEBUG_BLOCK = `    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }`

const RELEASE_DEFAULT = `        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug`

const RELEASE_CONFIGURED = `        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig pultHasReleaseSigning ? signingConfigs.release : signingConfigs.debug`

const HELPER = `${MARKER}: optional release signing through environment variables.
// Without PULT_ANDROID_KEYSTORE_FILE, release builds fall back to the debug key.
def pultReleaseStoreFile = System.getenv('PULT_ANDROID_KEYSTORE_FILE')
def pultHasReleaseSigning = pultReleaseStoreFile != null && pultReleaseStoreFile.trim() != '' && new File(pultReleaseStoreFile).exists()
if (pultReleaseStoreFile != null && pultReleaseStoreFile.trim() != '' && !pultHasReleaseSigning) {
    throw new GradleException('PULT_ANDROID_KEYSTORE_FILE does not exist: ' + pultReleaseStoreFile)
}
if (pultHasReleaseSigning && [System.getenv('PULT_ANDROID_KEYSTORE_PASSWORD'), System.getenv('PULT_ANDROID_KEY_ALIAS'), System.getenv('PULT_ANDROID_KEY_PASSWORD')].any { it == null || it.trim() == '' }) {
    throw new GradleException('Release keystore is set but PULT_ANDROID_KEYSTORE_PASSWORD / PULT_ANDROID_KEY_ALIAS / PULT_ANDROID_KEY_PASSWORD is missing')
}

`

const RELEASE_SIGNING_BLOCK = DEBUG_BLOCK.replace(
  /    signingConfigs \{\n([\s\S]*?)\n    \}/,
  (all, body) => `    signingConfigs {\n${body}\n        if (pultHasReleaseSigning) {\n            release {\n                storeFile file(pultReleaseStoreFile)\n                storePassword System.getenv('PULT_ANDROID_KEYSTORE_PASSWORD')\n                keyAlias System.getenv('PULT_ANDROID_KEY_ALIAS')\n                keyPassword System.getenv('PULT_ANDROID_KEY_PASSWORD')\n            }\n        }\n    }`,
)

module.exports = function withPultSigning(config) {
  return withAppBuildGradle(config, config => {
    if (config.modResults.language !== 'groovy') {
      throw new Error('with-pult-signing expects a Groovy app/build.gradle')
    }
    let src = config.modResults.contents
    if (src.includes(MARKER)) return config
    if (!src.includes('\nandroid {')) throw new Error('with-pult-signing: android { block not found in app/build.gradle')
    src = src.replace('\nandroid {', `\n${HELPER}android {`)
    if (!src.includes(DEBUG_BLOCK)) throw new Error('with-pult-signing: expected debug signingConfigs block not found; update the plugin for the new Expo template')
    src = src.replace(DEBUG_BLOCK, RELEASE_SIGNING_BLOCK)
    if (!src.includes(RELEASE_DEFAULT)) throw new Error('with-pult-signing: expected release buildType block not found; update the plugin for the new Expo template')
    src = src.replace(RELEASE_DEFAULT, RELEASE_CONFIGURED)
    config.modResults.contents = src
    return config
  })
}
