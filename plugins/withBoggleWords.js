// Expo config plugin: bundles assets/boggleWords.txt into the iOS app so the
// native solver can read it from the app bundle. Runs during `expo prebuild`
// (ios/ is generated, so this is the supported way to add a resource).
const fs = require('fs');
const path = require('path');
const { withXcodeProject, IOSConfig } = require('expo/config-plugins');

const WORDS_FILE = 'boggleWords.txt';

module.exports = function withBoggleWords(config) {
  return withXcodeProject(config, (cfg) => {
    const { projectRoot, platformProjectRoot } = cfg.modRequest;
    const projectName = IOSConfig.XcodeUtils.getProjectName(projectRoot);

    fs.copyFileSync(
      path.join(projectRoot, 'assets', WORDS_FILE),
      path.join(platformProjectRoot, projectName, WORDS_FILE),
    );

    const filepath = `${projectName}/${WORDS_FILE}`;
    if (!cfg.modResults.hasFile(filepath)) {
      IOSConfig.XcodeUtils.addResourceFileToGroup({
        filepath,
        groupName: projectName,
        isBuildFile: true,
        project: cfg.modResults,
      });
    }
    return cfg;
  });
};
