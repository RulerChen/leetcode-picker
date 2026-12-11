# LeetCode Picker

Chrome extension that picks a random LeetCode problem.

<div align="center">
 <img src="store/screenshot-1-rating.png" width="75%" alt="Pick by contest rating">
</div>
<div align="center">
  <img src="store/screenshot-2-company.png" width="75%" alt="Pick by difficulty and company">
</div>
<div align="center">
  <img src="store/screenshot-3-settings.png" width="75%" alt="Ratings in place of difficulty on LeetCode">
</div>

## Install

You can install the extension from the [Chrome Web Store](https://chromewebstore.google.com/detail/leetcode-picker/jgineokpngglkppkedpbmglfhblhehgf) or load it as an unpacked extension:

1. Clone this repo, or download it as a ZIP and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repo folder.
4. Pin LeetCode Picker from the toolbar's extensions menu. Sign in to leetcode.com to use the Status filter.

## Features

- Pick by contest rating range or by difficulty.
- Filter by topic, company, solve status and minimum likes.
- Settings (gear button) for leetcode.com problem pages and lists:
  - Show the contest rating in place of the difficulty, or N/A in the difficulty color when there is none.
  - Hide the difficulty behind a blank pill. Click it to see the difficulty or rating, click again to cover it.

## Data

Ratings from [zerotrac/leetcode_problem_rating](https://github.com/zerotrac/leetcode_problem_rating)  
Companies from [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems)
