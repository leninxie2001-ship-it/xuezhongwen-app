# 上架 App Store 的步骤

打包方式二选一。两种都要先有苹果开发者账号（每年 99 美元，https://developer.apple.com/programs ）。

## 先做这三件事

1. **联系邮箱**：把 `public/privacy.html` 里两处标着 `CONTACT_EMAIL` 的试玩说明换成真的邮箱。苹果要求能联系到开发者。
2. **发布隐私政策网页和数据库规则**：在 `server/` 里运行
   `npx firebase-tools@latest deploy --only database,hosting --project xuezhongwen-app`（先 `npm run build:web`）。
   没有规则，好友、PK 和游戏房间都用不了，审核会不通过。
   隐私政策如果放在别的网址，改 `src/lib/safety.ts` 里的 `PRIVACY_URL`，再打包。
3. **应用编号**：现在是 `com.siyuan.xuezhongwen`（`app.json`）。第一次上传后不能再改。

## 方式一：Expo 云端打包（Windows 也可以）

```
npm ci
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```

打包时自己登录苹果账号，签名证书由 Expo 生成。Firebase 的公开设置已经写在 `eas.json` 里。

## 方式二：在 Mac 上用 Xcode 打包

需要 Xcode 26 或更新的版本（苹果从 2026 年 4 月 28 日起的要求）和 CocoaPods。

```
npm ci
npx expo prebuild -p ios --clean
cd ios && pod install && cd ..
open ios/*.xcworkspace
```

在 Xcode 里选自己的 Team，再选 Product > Archive，然后 Distribute App > App Store Connect。

## App Store Connect 里要填的

- 名称、副标题、关键词、介绍：`listing-en.md`（英语）和 `listing-es.md`（西语）。
- 隐私政策网址：https://xuezhongwen-app.web.app/privacy.html
- 类别：教育。
- 截图：iPhone 6.9 寸，1320 x 2868 或 1290 x 2796，至少 1 张，最多 10 张。装上 TestFlight 版以后在手机上截。
- App 隐私（按现在的代码，都用于“App 功能”，关联到账号，没注册的人是匿名账号，不用于跟踪）：
  名字（玩家自己填的名字）、邮箱地址（注册账号的人）、用户 ID、游戏内容、其他用户内容（线索、画、猜的词）、产品互动（学习进度和经验值）。
- 年龄分级问卷：有用户写的内容（游戏房间里的文字和画），要如实选。

审核备注可以写：

> No login is needed; an account with an email is optional and keeps progress online. Lessons, review, speaking and the alarm work on one device. Friends and game rooms use an anonymous account.
> To try a game room, open Friends > Open or join a room on one device and join with the room number on a second one (Undercover needs three).
> Players can be reported and blocked from every room and from the Friends tab. "Delete my online data" is at the bottom of the Friends tab; "Delete my account" is on the account page (我, top right).

举报会存在 Firebase 数据库的 `reports` 里，在 Firebase 控制台看。规则页写了 24 小时内处理，所以要每天看一次。

## 先用 TestFlight 在真手机上试

还没有在真手机上测过：录音、闹钟响铃、闹钟选时间、画画、两台手机的 PK。
