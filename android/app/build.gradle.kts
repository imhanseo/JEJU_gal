import java.util.Properties

plugins {
    id("com.android.application")
}

// 서명 정보는 저장소에 두지 않는다.
// 내 컴퓨터: android/keystore.properties (GitHub에 올리지 않음)
// GitHub에서 만들 때: 저장소 Secrets의 값을 환경 변수로 받는다
val keyProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun secret(name: String, env: String): String? = keyProps.getProperty(name) ?: System.getenv(env)
val storePath = secret("storeFile", "GAL_KEYSTORE_PATH")

android {
    namespace = "app.jejugal.gal"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.jejugal.gal"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    signingConfigs {
        if (storePath != null && file(storePath).exists()) {
            create("release") {
                storeFile = file(storePath)
                storePassword = secret("storePassword", "GAL_KEYSTORE_PASSWORD")
                keyAlias = secret("keyAlias", "GAL_KEY_ALIAS")
                keyPassword = secret("keyPassword", "GAL_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
