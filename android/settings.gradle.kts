// 갈 GAL 안드로이드 앱: 배포된 홈페이지(https://jejugal.vercel.app)를 앱 화면으로 보여 준다
pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = "GalGal"
include(":app")
