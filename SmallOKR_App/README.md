This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

## Web、Windows 和 macOS

在 SmallOKR_App 目录使用 Node 22.12+ 和 npm ci 安装依赖。移动端继续使用 npm run android 或 npm run ios。

| 命令 | 用途 |
| --- | --- |
| `npm run web` | 在 http://127.0.0.1:5173 开发 |
| `npm run build:web` | 将 dist 目录发布到站点根路径 |
| `npm run desktop` | 启动当前系统的 Tauri 开发窗口 |
| `npm run build:desktop` | 在 src-tauri/target/release/bundle 生成当前系统安装包 |

桌面开发需要 Rust stable。macOS 需要 Xcode 命令行工具，Windows 需要 MSVC C++ 构建工具、Windows SDK 和 WebView2。也可以在 GitHub Actions 手动运行 SmallOKR Desktop，填写网关地址后下载两端的未签名构建产物。

### 网关

开发配置放在 .env.development.local，生产配置放在 .env.production.local。Vite 也会读取原有 .env 和 .env.local，请检查是否带入本机地址。示例域名应替换为实际网关。

```dotenv
API_BASE_URL=https://api.example.com
USER_API_BASE_URL=https://accounts.example.com
```

用户网关留空时沿用业务网关。Web 未设置 API_BASE_URL 和 API_HOST 时使用同源路径，可由站点反向代理 /api/。桌面包需在构建前配置完整 HTTPS 地址。以上配置会打入客户端，请勿填写密钥。跨域部署时网关需允许实际站点来源、请求头和预检请求，包括开发来源 http://127.0.0.1:5173 和桌面来源（macOS 的 tauri://localhost、Windows 的 http://tauri.localhost）。各端独立保存登录状态。

### Android 调试证书

调试版默认使用系统信任的证书，并保留本机 HTTP 联调支持。如果开发网关使用自签名 CA，可把该 CA 的公开证书放到 `android/app/src/debug/res/raw/local_root_ca.crt` 后重新构建。请勿放入私钥。该目录中的本地证书不会参与发布版构建。

### 客户端版本与发布

各端统一使用 package.json 的三段版本号。Android versionCode 和 iOS CURRENT_PROJECT_VERSION 使用 主版本 × 10000 + 次版本 × 100 + 修订号，后两段各限两位。发布前运行 `npm run check:version -- v0.1.0`，替换为本次标签。同步更新 package-lock.json、Cargo.toml、Cargo.lock、Android 和 iOS 工程。

推送版本标签会触发 Windows x64 安装包构建并上传至同名 GitHub Release。其他平台的本地正式包使用相同标签的代码和 external 网关。上传前核对包内版本、签名和目标架构。iOS 模拟器包不能安装到真机。
