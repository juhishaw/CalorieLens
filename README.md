<div align="center">

<img src="docs/banner.png" alt="CalorieLens: three phone screens showing the weekly charts, daily calorie ring and meal ideas" width="100%">

### Track calories, macros, steps and sleep. Made for everyday Indian food.

[![Open the live app](https://img.shields.io/badge/Open_the_live_app-1F9D63?style=for-the-badge&logo=vercel&logoColor=white)](https://calorielens-rose.vercel.app)

![Expo SDK 57](https://img.shields.io/badge/Expo-SDK_57-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.86-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MIT licence](https://img.shields.io/badge/Licence-MIT-1F9D63)

**[calorielens-rose.vercel.app](https://calorielens-rose.vercel.app)** · free, no account, your data stays on your device

</div>

## See it in action

<a href="docs/demo.mp4"><img src="docs/demo.gif" alt="Demo: logging food, adding steps, browsing meal ideas and viewing the week" width="100%"></a>

<p align="center"><sub>Click for the <a href="docs/demo.mp4">full-quality video</a> (46 seconds). The person and data shown are made up.</sub></p>

## Screenshots

<table>
  <tr>
    <td align="center"><b>Diary</b></td>
    <td align="center"><b>Add food</b></td>
    <td align="center"><b>Meal ideas</b></td>
    <td align="center"><b>Week</b></td>
    <td align="center"><b>Body</b></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/diary-dark.png" alt="Diary, dark mode"></td>
    <td><img src="docs/screenshots/add-dark.png" alt="Food search, dark mode"></td>
    <td><img src="docs/screenshots/plan-dark.png" alt="Meal ideas, dark mode"></td>
    <td><img src="docs/screenshots/week-dark.png" alt="Weekly summary, dark mode"></td>
    <td><img src="docs/screenshots/body-dark.png" alt="BMI and weight, dark mode"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/diary-light.png" alt="Diary, light mode"></td>
    <td><img src="docs/screenshots/add-light.png" alt="Food search, light mode"></td>
    <td><img src="docs/screenshots/plan-light.png" alt="Meal ideas, light mode"></td>
    <td><img src="docs/screenshots/week-light.png" alt="Weekly summary, light mode"></td>
    <td><img src="docs/screenshots/body-light.png" alt="BMI and weight, light mode"></td>
  </tr>
</table>

## Features

| | |
|---|---|
| 🍛 **Food search** | A built-in list full of Indian dishes. Pick one, set servings, done. |
| 🏷️ **Your own foods** | Enter a portion, copy a pack label, or build a dish from its ingredients. Saved for next time. |
| 📷 **Barcodes** | Nutrition from [Open Food Facts](https://world.openfoodfacts.org), no key needed. |
| ✨ **Photo estimates** | Claude identifies a meal and estimates it. Native app only, with your own API key. |
| 🥗 **Meal ideas** | Suggestions for your goal and diet (veg, egg, non-veg), with ingredients and steps. |
| 👟 **Activity and sleep** | Steps with estimated calories, workouts, and nightly sleep. |
| 📊 **Weekly view** | Calories, protein, sleep and steps against your targets. |
| ⚖️ **Body and targets** | BMI, weight trend, and daily calories and macros calculated for you. |
| 👨‍👩‍👧 **Several people** | A separate diary and targets for each person on one device. |

## Install it on your phone

Open the [live app](https://calorielens-rose.vercel.app), then:

- **iPhone (Safari):** Share → **Add to Home Screen**
- **Android (Chrome):** ⋮ → **Add to Home screen**

## Run it locally

You need Node 22.

```bash
git clone https://github.com/juhishaw/CalorieLens.git
cd CalorieLens
npm install
npx expo start --go
```

Scan the QR code with Expo Go, or press `w` for the browser. Apple Health sync needs a development build (`npx expo run:ios --device`).

**Photo estimates (optional):** paste an Anthropic API key in **Settings → Photo analysis**. It's kept in the device keychain and sent only to Anthropic. There is no key in this repo.

## Privacy

- Diaries are stored on the device, with no accounts and no CalorieLens server.
- Barcode numbers go to Open Food Facts. Photos go to Anthropic, only if you turn photo estimates on.
- Personal imports go in `src/lib/seed.local.ts`, which Git ignores and the public build never includes.

## Under the hood

```
src/app/         screens (Expo Router)
src/components/  UI, plus add/ for the food entry forms
src/lib/         storage, food list, recipes, meal planner, target formulas
scripts/         public web build and Vercel deploy
```

Targets use Mifflin-St Jeor, or Katch-McArdle when body fat % is known. Check your changes with `npm run typecheck` and `npm run lint`. `scripts/deploy-web.sh` builds the public web edition and deploys it to Vercel.

---

<div align="center"><sub>Calorie and body figures are estimates, not medical advice. Released under the <a href="LICENSE">MIT licence</a>.</sub></div>
