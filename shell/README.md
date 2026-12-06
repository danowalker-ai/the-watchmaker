# The Watchmaker — iPhone app (shell)

The app is a thin wrapper: a full-screen web view that loads the game from
https://danowalker-ai.github.io/the-watchmaker/ and passes haptic moments to Core Haptics.

## One-time setup

1. In Xcode: File → New → Project → iOS → App. Product Name `TheWatchmaker`, Team = your Personal Team,
   Organization Identifier `com.danowalker`, Interface SwiftUI, Language Swift, Testing None.
2. In the project navigator, delete the template's `ContentView.swift` (Move to Trash).
3. Replace the contents of `TheWatchmakerApp.swift` with this folder's `TheWatchmakerApp.swift`.
4. Drag `GameView.swift` and `Haptics.swift` into the project (check "Copy items if needed").
5. Select the TheWatchmaker target → General → Deployment Info: iPhone only, Portrait only.
   Supported Destinations: remove iPad and Mac if listed.
6. Pick your iPhone at the top and press Run.

## Offline copy

Drag the `Bundle` folder from this zip into the project too. When asked, choose
"Create folder references" (it shows as a blue folder). The app uses it when there's no internet.

## Every 7 days (free Apple account)

Apps installed with a free account expire after 7 days. Plug in the phone and press Run again.
