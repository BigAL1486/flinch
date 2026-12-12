# FLINCH · Adding levels

[Race Astra Gold](https://bigal1486.github.io/flinch/?gold) · [Race the recorded AI run](https://bigal1486.github.io/flinch/?astra) · [Race Nova in the final level](https://bigal1486.github.io/flinch/?final) · [Play the campaign](https://bigal1486.github.io/flinch/?campaign) · [Quick race](https://bigal1486.github.io/flinch/?quick) · [Race the bot](https://bigal1486.github.io/flinch/?pilot)

The final challenge lends players the Phantom and starts them against the last rival. Guest challenges leave campaign progress untouched. End the last chapter with a rival to keep that shortcut active.

The Astra shortcut replays a 62,050-point run recorded through the on-screen controls in a phone-sized browser. It uses the same position samples as other shared ghosts. It stays on level 18 when you append new races. After beating Nova, players can challenge that run. No live AI service is involved.

Astra Gold replays an 81,400-point three-star flight at Aurora Sound. The flight was recorded before the steering update and collected all five gold rings. Open the shortcut or beat Astra to race it. It uses the same flight physics as the campaign. Phase timing matters even if you collect all 50 rings.

## Racing progression

The 18 routes cover 79.11 km. The first gives you five lives for 18 rings over 2.86 km. The last gives you three lives for 50 rings over 6.13 km. Timing gates mark sector two and the final sprint. On a computer, move the mouse or slide one finger left or right on a trackpad. No press is necessary. Two-finger horizontal swipes also steer. Use **Settings → Reverse two-finger swipes** if your system scrolls in the opposite direction. On a touchscreen, drag anywhere. You can still hold and drag with a mouse. The ship holds its line when you stop. A short tap or click on the approaching ring aims at its crossing point. The dashed line shows where you’re heading. Use **Settings → Steering** to cycle between Standard, Quick and Precision. The arrow keys, A and D, and the 1, 2 and 3 shortcuts remain available. Fly through three rings to charge Phase, then activate it before the tightest switches or to double your points. The six chapter rivals each fly a recorded run under the same rules as the player.

The first release of the campaign used shorter routes. Its saved ghost links still launch their original layouts. Leave the shortRoutes table and original seeds unchanged. The campaign keeps earned stars and unlocked ships in the same browser.

## Outside on the course

Five outdoor courses follow open water. Buoys, floating barriers and moving reflections replace the road. Victoria Bay keeps its wet causeway and bridge towers. Each environment has its own terrain and weather. The campaign chart follows the flight path and marks the two timing gates. [scenery.js](scenery.js) places each distant panorama and calculates spray, storm and wind intensity. [landforms.js](landforms.js) builds the nearby terrain in 64 m sections, drawing the landscape and its mirrored view from the same geometry. [vaults.js](vaults.js) and [quays.js](quays.js) add tunnels and waterfront districts. [water.js](water.js) combines both views with the water, road and lens effects. Devices without WebGL get a simpler canvas shoreline and the same route decisions. [velocity.js](velocity.js) renders the airborne particles and rings. [flight.js](flight.js) uses those same conditions for position and timing in the stereo mix. Mobile and desktop share these effects, the course geometry and the scoring rules. Sustained slow frames reduce the pixel budget. Camera effects in Settings turn the more intense motion and lens effects on or off.

The 18 levels offer 59 optional gold rings. Each fork has a blue route and a narrower gold ring on the opposite side. Both count toward the ring goal and protect your streak. Gold adds a flat 1,000 points on top of your ring score and immediately refills Phase. When you finish a course, the game keeps the highest number of gold rings collected in a single finish. Open Records to see the total. The course builder adds forks to new levels automatically.

Use **Settings → Move progress** to copy a campaign snapshot between devices. Open the link on another device and confirm to combine the best results from both. The link includes campaign medals, gold counts, high scores and ship selection. Quick Race records and device preferences stay local. Create a new link after further play. Ghost links are separate and do not import campaign progress.

## Design a route

Each row of [passages.js](passages.js) is one complete course, in campaign order. Its first two strings describe the left and right banks from start to finish. A digit selects a landscape. The generator blends between them and gives each level a stable seed for rocks, trees and piers. The next two arrays list landmarks in thousandths of the course length, so a landmark at 500 stays halfway along the course when you change its length.

| Digit | Natural course | City course |
| --- | --- | --- |
| 0 | Open water | Open bay |
| 1 | Wooded shelf | Marina |
| 2 | Bluffs | Downtown |
| 3 | Gorge | Container terminal |
| 4 | Rock or ice pinnacles | Financial district |
| 5 | Shallows | Use 0–4 |

A tunnel entry such as `[350, 80, 72, .8]` puts the entrance at 35% of the route, with 80 m depth, 72 m width and a height multiplier of 0.8. The last array places falls or lava vents on the left with negative numbers and the right with positive numbers. For the city, leave the tunnel array empty and use the final array for bridges. For ice, sandstone and polar routes, leave the final array empty.

## Add a campaign level

Open [campaign.js](campaign.js) and find the three rows in the last chapter. Add a comma and a new row after Final light, inside the same array.

```js
['Midnight sun',6500,54,193,3,'rival','Orion',17364]
```

Append a matching survey to the list in [passages.js](passages.js). One example for this new polar course is

```js
['201443052310','414055321042',[[163,44,78,.86],[705,111,71,.76]],[]]
```

This gives level 19 a 6,500 m course, 54 rings, a starting speed of 193 m/s, three lives and a points duel with Orion. The last number is a new fixed seed so everyone gets the same course. Finish to unlock the next level. Reach the optional goal to get two stars, then do both without damage for three. The menu, saved records, stars, and finish screen all use the same list.

| Goal | Target | Example |
| --- | --- | --- |
| rings | Total passes | 14 |
| chain | Consecutive passes | 8 |
| phase | Number of Phase activations | 2 |
| rival | Name of the rival pilot | 'Blaze' |

Use a new positive seed and plain text for every name. Choose a larger distance, a slightly higher starting speed and more rings than the previous race. Keep the race within the Quick Race distance (currently 12,000 m) so the ghost is shareable. The course builder spaces rings by flight time, tightens the spacing in the second sector and again in the final sprint, and marks both transitions on the course. The first three levels give players room to learn.

To add a whole region, copy a chapter, choose an existing base index and change its name, sky, color, lighting, spans and missions. Keep the region artwork in a wide WebP file and set the sky to the filename without the extension. Use one of the existing themes. The canyon and polar entries show how to use a fresh environment without changing Quick Race. For best fit, group three levels per chapter.

Edit the fleet table to change the level required for each aircraft. The asset number is 21 plus the ship index. When publishing an update, bump the script query numbers in index.html so returning players get new code. Update the social card and page description if you change the level count.

Run `node check-helm.cjs` to test continuous steering and ring taps across both camera views, including drag variation, finger wobble and cancelled gestures. Run `node check-campaign.cjs` before release. It simulates keyboard input with a reaction delay at five frame rates from 20 to 120 fps, including use of Phase. It checks increasing course time, speed, ring count and rival scores, with less time to react in each successive sector and race. It checks that every level can be completed with three stars, a stationary pilot fails, and replay and ghost data round-trip. Test the first and last levels on a phone as well. Saves belong to the current browser. Append levels to keep earlier saves and links consistent.

## Quick Race


Each row in [levels.js](levels.js) adds 3 km. The order of the rows is the order of the race. The game builds the Worlds menu, starting lines, length, progress markers, soundtrack, unlocks, portals, finish and results from this list.

## Try a fifth leg

Add a comma after the last object in `levels.js`. Paste the following inside the array, just before `];`.

```js
{name:"Afterglow", sky:"karst", theme:"islands", shore:0.686, light:[.659,.365],
 color:"#ff9765", gates:31, music:61.735, spans:[280,1250,2270]}
```

That gives you a 15 km race and a new arrangement of gates using the island scenery. Add a new panorama in the same folder and change `sky` to its filename without `.webp` to give the world its own horizon. Keep filenames simple and unique, such as `afterglow.webp`. Use art you own or have permission to publish.

| Field | What to put here |
| --- | --- |
| name | A short display name in plain text, such as Afterglow |
| sky | The base name of a wide WebP image. Aim for 1920 × 820, level horizon, water across the entire lower third, no vehicles in the center |
| theme | `islands` for waterfalls and cliffs, `ice` for glaciers, `harbour` for docks and skyline, or `caldera` for volcanic rock, sparks and lightning |
| shore | Height of the waterline measured down from the top, divided by the image height. For example 525 ÷ 820 gives 0.64 |
| light | Sun or crater position as fractions of the image width and height measured from the top left. Use `null` for overcast weather |
| color | A six-digit hex color for reflections and track lights |
| gates | Number of rings on Sprint. Use 18 to 30 to leave room for the two faster modes, which add 2 or 4 gates up to 34 |
| music | Bass note in hertz. Try 49, 55 or 65.406 |
| spans | Legacy bridge positions for older builds. Current routes use the landmark array in passages.js |

## Test and publish

1. Run `node check-landforms.cjs` for geometry, `node check-helm.cjs` for steering, and `node check-campaign.cjs` for progression. Run `node check-course.cjs` from this folder to validate the level list, images, gates, flight replays and bot target. The test includes a temporary extra world in memory.
2. Open `index.html` through a local web server, for example with `python3 -m http.server 8080`. The opening flythrough visits each world. Check the skyline and the lighting in a narrow and wide window.
3. Commit the image and the level edit to the publishing branch together. If you want to refresh cached copies immediately, increase the query number for `levels.js` in `index.html`.

Append new legs to keep earlier gate patterns intact. Changing the number of gates or the order of earlier legs changes saved challenges. A longer race also changes the finish bonus and can affect how scores compare. Copy a complete ghost link for testing before a major course change.

## Sharing

The main route is [Play](https://bigal1486.github.io/flinch/). The [bot challenge](https://bigal1486.github.io/flinch/?pilot) uses the same physics as a player. The bot flies a programmed route. Shared links contain the course seed, difficulty, claimed score, distance and a compact flight recording. They are friendly challenges and can be edited by a recipient. There is no authoritative server leaderboard.

The browser stores personal records locally. Photo and clip exports use the current replay. The video option requires a browser with canvas recording support and produces silent MP4 or WebM depending on the available encoder.
