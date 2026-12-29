# ３D玉ころがし３

iPad やスマホを傾けて玉を転がす3Dゲーム。全15レベル（ひろば → めいろ → おとしあな → てき）。

https://sorafjah.github.io/tamakoro3/

- 調整値：`js/cfg.js`、レベルの形：`js/levels.js`（文字の絵で書く）
- `js/sim.js` と `js/tilt.js` は画面なしで動く（node で確かめられる）。`tools/` に確かめ用のスクリプト
- 更新するときは `?v=日付` を `index.html` と `js/*.js` でそろえ、`cfg.js` の VERSION と build コメントも変える
