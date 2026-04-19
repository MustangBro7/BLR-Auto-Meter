#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const buildGradlePath = path.join(root, "android", "build.gradle");

const projectsStart = "// @custom begin appledouble-safe-projects";
const projectsEnd = "// @custom end appledouble-safe-projects";
const tasksStart = "// @custom begin appledouble-safe-tasks";
const tasksEnd = "// @custom end appledouble-safe-tasks";

const projectBlock = [
  `  ${projectsStart}`,
  '  if (project.path != ":") {',
  '    def projectBuildName = project.path.substring(1).replace(":", "/")',
  "    def buildRoot = new File(",
  '      System.getProperty("java.io.tmpdir"),',
  '      "blr-auto-meter-gradle/${Integer.toHexString(rootProject.projectDir.absolutePath.hashCode())}"',
  "    )",
  "    def cxxBuildRoot = new File(",
  '      System.getProperty("java.io.tmpdir"),',
  '      "blr-auto-meter-cxx/${Integer.toHexString(rootProject.projectDir.absolutePath.hashCode())}"',
  "    )",
  "",
  "    buildDir = new File(buildRoot, projectBuildName)",
  "",
  '    def legacyBuildDir = new File(project.projectDir, "build")',
  "    def legacyBuildPath = legacyBuildDir.toPath()",
  "    if (java.nio.file.Files.isSymbolicLink(legacyBuildPath)) {",
  "      java.nio.file.Files.deleteIfExists(legacyBuildPath)",
  "    } else if (legacyBuildDir.exists()) {",
  "      legacyBuildDir.deleteDir()",
  "    }",
  "    buildDir.mkdirs()",
  "    java.nio.file.Files.createSymbolicLink(legacyBuildPath, buildDir.toPath())",
  "",
  '    def shouldMoveCxxBuild = project.path == ":app" || new File(project.projectDir, "CMakeLists.txt").exists()',
  "    if (shouldMoveCxxBuild) {",
  "      def configureCxxBuild = {",
  "        def cxxBuildDir = new File(cxxBuildRoot, projectBuildName)",
  '        def androidExtension = extensions.getByName("android")',
  "        androidExtension.externalNativeBuild {",
  "          cmake {",
  "            buildStagingDirectory cxxBuildDir",
  "          }",
  "        }",
  "      }",
  "",
  '      plugins.withId("com.android.library") {',
  "        configureCxxBuild()",
  "      }",
  '      plugins.withId("com.android.application") {',
  "        configureCxxBuild()",
  "      }",
  "    }",
  "  }",
  `  ${projectsEnd}`,
].join("\n");

const tasksBlock = [
  tasksStart,
  "def deleteAppleDoubleFiles(File dir) {",
  "  if (!dir.exists()) {",
  "    return",
  "  }",
  "",
  "  dir.eachFileRecurse { file ->",
  '    if (file.name.startsWith("._")) {',
  "      if (file.isDirectory()) {",
  "        file.deleteDir()",
  "      } else {",
  "        file.delete()",
  "      }",
  "    }",
  "  }",
  "}",
  "",
  "def shouldDeleteAppleDoubleBeforeTask(String taskName) {",
  "  def lowerName = taskName.toLowerCase(Locale.ROOT)",
  '  return lowerName.contains("bundle") ||',
  '    lowerName.contains("compile") ||',
  '    lowerName.contains("codegen") ||',
  '    lowerName.contains("dex") ||',
  '    lowerName.contains("generate") ||',
  '    lowerName.contains("java") ||',
  '    lowerName.contains("jar") ||',
  '    lowerName.contains("kotlin") ||',
  '    lowerName.contains("resource") ||',
  '    lowerName.contains("runtime") ||',
  '    lowerName.contains("transform")',
  "}",
  "",
  "gradle.projectsEvaluated {",
  "  allprojects { project ->",
  "    project.tasks.configureEach { task ->",
  "      if (shouldDeleteAppleDoubleBeforeTask(task.name)) {",
  "        task.doFirst {",
  "          deleteAppleDoubleFiles(rootProject.projectDir)",
  '          deleteAppleDoubleFiles(new File(rootProject.projectDir.parentFile, "node_modules"))',
  "        }",
  "      }",
  "    }",
  "  }",
  "}",
  tasksEnd,
].join("\n");

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function removeBlock(source, start, end) {
  const pattern = new RegExp(`\\n?\\s*${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}\\n?`, "g");
  return source.replace(pattern, "\n");
}

let source = fs.readFileSync(buildGradlePath, "utf8");
source = removeBlock(source, projectsStart, projectsEnd);
source = removeBlock(source, tasksStart, tasksEnd);

const allProjectsIndex = source.indexOf("allprojects {");
if (allProjectsIndex === -1) {
  throw new Error("Could not find allprojects block in android/build.gradle");
}
const allProjectsInsertAt = source.indexOf("\n", allProjectsIndex);
source = `${source.slice(0, allProjectsInsertAt + 1)}${projectBlock}\n${source.slice(allProjectsInsertAt + 1)}`;

const applyPluginAnchor = 'apply plugin: "expo-root-project"';
const applyPluginIndex = source.indexOf(applyPluginAnchor);
if (applyPluginIndex === -1) {
  throw new Error("Could not find expo-root-project apply line in android/build.gradle");
}
source = `${source.slice(0, applyPluginIndex)}${tasksBlock}\n\n${source.slice(applyPluginIndex)}`;

fs.writeFileSync(buildGradlePath, source);
