# Source in Bash to use FeeFlow's project-local Android tools and build caches.
feeflow_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
export JAVA_HOME="$feeflow_root/.tooling/jdk"
export ANDROID_HOME="$feeflow_root/.tooling/android-sdk"
export ANDROID_USER_HOME="$feeflow_root/.tooling/android-user"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
export GRADLE_USER_HOME="$feeflow_root/.tooling/gradle"
export npm_config_cache="$feeflow_root/.tooling/npm-cache"
export __UNSAFE_EXPO_HOME_DIRECTORY="$feeflow_root/.tooling/expo-home"
export PLAYWRIGHT_BROWSERS_PATH="$feeflow_root/.tooling/playwright"
export EXPO_NO_TELEMETRY=1
export NEXT_TELEMETRY_DISABLED=1
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
unset feeflow_root
