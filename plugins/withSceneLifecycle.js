const { withAppDelegate, withInfoPlist } = require("@expo/config-plugins");

// The iOS 27 SDK refuses to launch apps without the UIScene life cycle, so React Native starts from a scene delegate.
const START_IN_APP_DELEGATE = `#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif
`;

const SCENE_DELEGATE = `
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene, let appDelegate = UIApplication.shared.delegate as? AppDelegate else { return }
    let launchOptions = connectionOptions.urlContexts.first.map { [UIApplication.LaunchOptionsKey.url: $0.url] }
    window = UIWindow(windowScene: windowScene)
    // Modules such as AdMob still read the app delegate's window.
    appDelegate.window = window
    appDelegate.reactNativeFactory?.startReactNative(withModuleName: "main", in: window, launchOptions: launchOptions)
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    for context in URLContexts {
      _ = UIApplication.shared.delegate?.application?(UIApplication.shared, open: context.url, options: [:])
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    _ = UIApplication.shared.delegate?.application?(UIApplication.shared, continue: userActivity) { _ in }
  }
}
`;

module.exports = function withSceneLifecycle(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: "Default Configuration",
            UISceneDelegateClassName: "$(PRODUCT_MODULE_NAME).SceneDelegate",
          },
        ],
      },
    };
    return mod;
  });
  return withAppDelegate(config, (mod) => {
    const { contents } = mod.modResults;
    if (contents.includes("class SceneDelegate")) return mod;
    if (!contents.includes(START_IN_APP_DELEGATE)) throw new Error("AppDelegate template changed; review withSceneLifecycle.");
    mod.modResults.contents = contents.replace(START_IN_APP_DELEGATE, "") + SCENE_DELEGATE;
    return mod;
  });
};
