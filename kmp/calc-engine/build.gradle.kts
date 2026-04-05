import org.gradle.api.tasks.Sync

plugins {
    kotlin("multiplatform") version "2.0.21"
}

group = "app.aaps"
version = "0.1.0"

val jsModuleName = "aaps-calc-engine"
val siblingNpmDist = layout.projectDirectory.dir("../../packages/aaps-calc-engine/dist")

kotlin {
    js {
        moduleName = jsModuleName
        browser()
        binaries.library()
        useEsModules()
        generateTypeScriptDefinitions()
    }

    sourceSets {
        commonMain.dependencies {
        }
        commonTest.dependencies {
            implementation(kotlin("test"))
        }
    }
}

tasks.register<Sync>("syncJsToSiblingNpmDist") {
    group = "distribution"
    description = "Copy built JS and TypeScript definitions to sibling npm dist"
    dependsOn("jsBrowserProductionLibraryDistribution")

    from(layout.buildDirectory.dir("dist/js/productionLibrary")) {
        include("$jsModuleName.js", "$jsModuleName.js.map", "$jsModuleName.d.ts")
        rename("$jsModuleName.js", "index.js")
        rename("$jsModuleName.js.map", "index.js.map")
        rename("$jsModuleName.d.ts", "index.d.ts")
    }

    into(siblingNpmDist)
}

rootProject.the<org.jetbrains.kotlin.gradle.targets.js.nodejs.NodeJsRootExtension>().download = false
rootProject.the<org.jetbrains.kotlin.gradle.targets.js.yarn.YarnRootExtension>().download = false

tasks.matching { it.name == "kotlinStoreYarnLock" || it.name == "kotlinUpgradeYarnLock" }.configureEach {
    enabled = false
}
