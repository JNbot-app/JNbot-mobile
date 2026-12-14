import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

// Xcode 27 folded Simulator.app into DeviceHub.app; Expo CLI only knows the old app.
const require = createRequire(import.meta.url);
const cliDir = path.dirname(require.resolve('@expo/cli/package.json', { paths: [path.dirname(require.resolve('expo/package.json'))] }));
const startDir = path.join(cliDir, 'build/src/start');

const patches = [
  [
    'doctor/apple/SimulatorAppPrerequisite.js',
    [
      [
        'return await getSimulatorAppIdViaAppleScriptAsync() ?? await getSimulatorAppIdFromBundleAsync();',
        `return await getSimulatorAppIdViaAppleScriptAsync() ?? await getSimulatorAppIdFromBundleAsync() ?? await (0, _osascript().execAsync)('id of app "DeviceHub"').then((id)=>id.trim(), ()=>null);`,
      ],
      ["result !== 'com.apple.iphonesimulator' &&", "result !== 'com.apple.iphonesimulator' && result !== 'com.apple.dt.Devices' &&"],
    ],
  ],
  [
    'platforms/ios/ensureSimulatorAppRunning.js',
    [
      ['whose name is "Simulator"', 'whose name is "Simulator" or name is "DeviceHub"'],
      [
        "await (0, _spawnasync().default)('open', args);",
        "await (0, _spawnasync().default)('open', args).catch(()=>(0, _spawnasync().default)('open', ['-a', 'DeviceHub']));",
      ],
    ],
  ],
  [
    'platforms/ios/AppleDeviceManager.js',
    [
      [
        'await _osascript().execAsync(`tell application "Simulator" to activate`);',
        'await _osascript().execAsync(`tell application "Simulator" to activate`).catch(()=>_osascript().execAsync(`tell application "DeviceHub" to activate`));',
      ],
    ],
  ],
];

for (const [relative, replacements] of patches) {
  const file = path.join(startDir, relative);
  let source = fs.readFileSync(file, 'utf8');
  for (const [broken, fixed] of replacements) {
    if (source.includes(fixed)) continue;
    if (!source.includes(broken)) throw new Error(`@expo/cli changed; review ${relative}.`);
    source = source.replace(broken, fixed);
  }
  fs.rmSync(file);
  fs.writeFileSync(file, source);
}
