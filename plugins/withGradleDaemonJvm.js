const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

// Gradle 8.14 cannot run builds on Java 25+, so pin its daemon to an installed JDK 17 whatever JAVA_HOME is.
module.exports = function withGradleDaemonJvm(config) {
  return withDangerousMod(config, [
    "android",
    (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, "gradle", "gradle-daemon-jvm.properties");
      fs.writeFileSync(file, "toolchainVersion=17\n");
      return mod;
    },
  ]);
};
