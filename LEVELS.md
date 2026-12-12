# FLINCH · Adding levels

[Race Nova in the final level](https://bigal1486.github.io/flinch/?final) · [Play the campaign](https://bigal1486.github.io/flinch/?campaign) · [Quick race](https://bigal1486.github.io/flinch/?quick) · [Race the bot](https://bigal1486.github.io/flinch/?pilot)

The final challenge lends players the Phantom and starts them against the last rival. Guest challenges leave campaign progress untouched. End the last chapter with a rival to keep that shortcut active.

## Add a campaign level

Open [campaign.js](campaign.js) and find the three rows in the last chapter. Add a comma and a new row after Final light, inside the same array.

```js
['Midnight sun',2770,22,166,5,'rival','Orion',7364]
```

This gives level 19 a 2,770 m course, 22 rings, a starting speed of 166 m/s, five lives and a points duel with Orion. The last number is a new fixed seed so everyone gets the same course. Finish to unlock the next level. Reach the optional goal to get two stars, then do both without damage for three. The menu, saved records, stars, and finish screen all use the same list.

| Goal | Target | Example |
| --- | --- | --- |
| rings | Total passes | 14 |
| chain | Consecutive passes | 8 |
| phase | Number of Phase activations | 2 |
| rival | Name of the rival pilot | 'Blaze' |

Use a new positive seed and plain text for every name. Keep the length below 3,000 m and start with at least 100 m between gates. Aim for 110–165 m per gate at regular speeds. The first three levels give players room to learn. To add a whole region, copy a chapter, choose an existing base index and change its name, sky, color, lighting, spans and missions. Keep the region artwork in a wide WebP file and set the sky to the filename without the extension. Use one of the existing themes. The canyon and polar entries show how to use a fresh environment without changing Quick Race. For best fit, group three levels per chapter.

Edit the fleet table to change the level required for each aircraft. The asset number is 21 plus the ship index. When publishing an update, bump the script query numbers in index.html so returning players get new code. Update the social card and page description if you change the level count.

Run `node check-campaign.cjs` before release. It simulates lane input with a reaction delay at three frame rates. It checks that every level can be completed with three stars, a stationary pilot fails, and replay and ghost data round-trip. Test the first and last levels on a phone as well. Saves belong to the current browser. Append levels to keep earlier saves and links consistent.

## Quick Race


Each row in [levels.js](levels.js) adds 3 km. The order of the rows is the order of the race. The game builds the Worlds menu, starting lines, length, progress markers, soundtrack, unlocks, portals, finish and results from this list.

## Try a fifth leg

Add a comma after the last object in `levels.js`. Paste the following inside the array, just before `];`.

```js
{name:"Afterglow", sky:"karst", theme:"islands", shore:0.686, light:[.659,.365],
 color:"#ff9765", gates:31, music:61.735, spans:[280,1250,2270]}
```

That gives you a 15 km race and a new arrangement of gates and bridges using the island scenery. Add a new panorama in the same folder and change `sky` to its filename without `.webp` to give the world its own horizon. Keep filenames simple and unique, such as `afterglow.webp`. Use art you own or have permission to publish.

| Field | What to put here |
| --- | --- |
| name | A short display name in plain text, such as Afterglow |
| sky | The base name of a wide WebP image. Aim for 1920 × 820, level horizon, water across the entire lower third, no vehicles in the center |
| theme | `islands` for cliffs, jets and whales, `ice` for glaciers, cable cars and balloons, `harbour` for ships and aircraft, or `caldera` for volcanic rock, sparks and lightning |
| shore | Height of the waterline measured down from the top, divided by the image height. For example 525 ÷ 820 gives 0.64 |
| light | Sun or crater position as fractions of the image width and height measured from the top left. Use `null` for overcast weather |
| color | A six-digit hex color for reflections and track lights |
| gates | Number of rings on Sprint. Use 18 to 30 to leave room for the two faster modes, which add 2 or 4 gates up to 34 |
| music | Bass note in hertz. Try 49, 55 or 65.406 |
| spans | Bridge positions in metres from the start of the leg. Leave at least 400 m between towers. Use an empty array for open water |

## Test and publish

1. Run `node check-course.cjs` from this folder to validate the level list, images, gates, flight replays and bot target. The test includes a temporary extra world in memory.
2. Open `index.html` through a local web server, for example with `python3 -m http.server 8080`. The opening flythrough visits each world. Check the skyline and the lighting in a narrow and wide window.
3. Commit the image and the level edit to the publishing branch together. If you want to refresh cached copies immediately, increase the query number for `levels.js` in `index.html`.

Append new legs to keep earlier gate patterns intact. Changing the number of gates or the order of earlier legs changes saved challenges. A longer race also changes the finish bonus and can affect how scores compare. Copy a complete ghost link for testing before a major course change.

## Sharing

The main route is [Play](https://bigal1486.github.io/flinch/). The [bot challenge](https://bigal1486.github.io/flinch/?pilot) uses the same physics as a player. The bot flies a programmed route. Shared links contain the course seed, difficulty, claimed score, distance and a compact flight recording. They are friendly challenges and can be edited by a recipient. There is no authoritative server leaderboard.

The browser stores personal records locally. Photo and clip exports use the current replay. The video option requires a browser with canvas recording support and produces silent MP4 or WebM depending on the available encoder.
