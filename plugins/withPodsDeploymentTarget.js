const { withDangerousMod } = require("@expo/config-plugins");
const fs = require("fs");
const path = require("path");

const MARKER = "# jnbot: raise pod deployment targets";
// Xcode 27 rejects deployment targets below 15.0, which some pods (and their resource bundles) still declare.
const SNIPPET = `
    ${MARKER}
    min_target = podfile_properties['ios.deploymentTarget'] || '15.1'
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        target_version = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = min_target if target_version && Gem::Version.new(target_version) < Gem::Version.new(min_target)
      end
    end`;

module.exports = function withPodsDeploymentTarget(config) {
  return withDangerousMod(config, [
    "ios",
    (mod) => {
      const podfilePath = path.join(mod.modRequest.platformProjectRoot, "Podfile");
      const contents = fs.readFileSync(podfilePath, "utf8");
      if (!contents.includes(MARKER)) {
        fs.writeFileSync(podfilePath, contents.replace("post_install do |installer|", `post_install do |installer|${SNIPPET}`));
      }
      return mod;
    },
  ]);
};
