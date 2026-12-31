# The Roys home

The room combines the supplied cottage illustration with animated 3D characters and props. Day and night share the same layout. The frame above the sofa and the date opening use the supplied sunset illustration, cleaned of its corner logo and optimized as `sunset-drive.webp`. The frame in `glass.css` and the date crop in `src/driveFrame.ts` align with the same section of wall. This image is public to anyone who can reach the app. It is separate from the encrypted journal.

The artwork lives in `public/home/`. The interface, plant count and day selector are native controls. `src/pose.ts` maps the 16 individually addressable plants to each room. `src/Room.tsx` coordinates the timeline and layer order. `src/clay.ts` draws the jointed figures, props and shadows.

## The living room

Image Gen adapted the supplied sunset cottage reference into empty day and night rooms for wide and tall screens. The room is a fixed-view set. The sofa, window view, table and small objects are painted into the four WebP backgrounds. The living plants, people, cat and fire are rendered separately. `src/interior.ts` projects the art onto shallow 3D geometry for the curtains, stone, mantel and wooden shelves. `src/cottage.ts` animates the butterfly’s curved wings in 3D using `monarch.webp`. The optional blue pair uses the same texture behind the cast in a bounded area over the shelves. `src/flame.ts` models flowing fire with noise. `src/Hearth.tsx` aligns the candlelight, string lights and steam to each image. Keep the shelves clear when changing them. Plant positions use the logical dimensions in `src/pose.ts`, which may differ from the image pixels.

`src/framing.ts` keeps the art, meshes, shadows and tap targets on one scale. It crops the walls and floor to fit different screens. `src/camera.ts` moves the entire room together during the opening greeting, pointer movement and the room tour. The controls stay anchored to the screen.

`WindowView` overlays a day and night landscape inside the original panes. Each actor has a separate floor mark and sill contact in `src/routine.ts`. The window drinks use the same anchors in `src/couple.ts`. `src/journalWalk.ts` sets his route and the book position. The album changes parents from the room to his body when his hands reach the mantel. Update both layouts and run the journal contact tests when moving the mantel. `src/Ivy.tsx` places the wall foliage behind the pots and the characters.

The WebGL layer renders the couple and the kitten as jointed meshes. `src/gestures.ts` coordinates their reactions with the clock in `src/Room.tsx`. Image Gen created a 16-species botanical atlas. The plants share that texture in the room and in the glass garden view. Their vertices move more at the tips so the pots stay on the shelves.

- `src/finish.ts` generates normal, roughness and occlusion maps from a repeatable noise field. The skin shader approximates subsurface scattering with wrapped diffuse light and warm transmission around thin edges. A Fresnel term lights the silhouettes.
- `src/stage.ts` sets up the directional shadow map, contact shadows and day-to-night lighting.
- `src/roomLight.ts` uses the live depth and color buffers for ambient occlusion and screen-space planar reflections. It mirrors the visible actors across their floor contact lines, masks out the rug, then applies ACES tone mapping to the rendered layer. Backdrop lighting and furniture reflections are baked into the room art.
- `src/Room.tsx` loads the 3D renderer only on devices with WebGL 2, adjusts resolution under sustained load and pauses rendering when the journal or a dialog covers the room.
- Without WebGL 2, `src/pots.ts` draws the saved plant positions and `moments.webp` shows 150 frames rendered from the same character rigs. Pausing switches to `cuddle.webp`. The room tour and journal remain available, while tap reactions and the walk to the shelves require the live renderer.

## Legacy tree artwork

# The Roys artwork

These are the prompts used with built-in Image Gen. The first three used the supplied Gemini concept. Moonlight, rain and winter used the clean twilight scene as the reference. Only the assets used for archived tree photos remain in public/.

## twilight.webp

Use case: precise-object-edit. Edit this exact 16:10 landscape app concept into its full-bleed clean background plate for animation. Preserve this beautiful detailed illustration identically edge to edge, the same composition, lighting, dreamy luminous white blossom canopy, central tree, warm lanterns, crescent, starry twilight sky, flowered meadow and mountains. ONLY REMOVE all the user interface (all words, logo, buttons top and bottom and icons), the two rabbits (fill behind them with meadow flowers and tree roots) and the four-point watermark at bottom right, seamlessly reconstructing the scenery beneath. Keep the central trunk at 49% x, its base at 74% y, canopy top at 26% y. No text, symbols, borders, UI or rabbits. Maximum resolution.

## sunlight.webp

Use case: lighting-weather. Make a daylight version of this exact 16:10 picture as a clean widescreen animation background. REMOVE all user interface including buttons, icons, lettering and logos at top and bottom and sparkle watermark. Remove the two rabbits completely, fill behind with meadow and roots. Preserve the EXACT layout and framing and every detail of this gorgeous hand-painted landscape, but change the light to a radiant blue sky sunny day, wispy fluffy white clouds, gentle beams of warm sunlight, luminous white dogwood blossoms, vibrant green grass, flowers. No stars, moon or streaks. Keep both hanging lanterns. Keep the central trunk at 49% x, its base at 74% y, canopy top at 26% y. No text, symbols, borders, UI or rabbits. Maximum resolution.

## bunnies.webp

Use case: illustration-story. Reference is for character design ONLY. Create an animation sprite sheet with transparent background in a wide landscape aspect ratio. 4 columns by 3 rows, 12 equally sized cells, generous clear gutters. In each cell a different full body pose of a cute small fluffy ivory white bunny rabbit as seen by the tree. Refined detailed painterly storybook animation, realistic soft white fur with golden rim light, pink inner ears, bright black eyes, tiny pink nose, round little bunny tail, natural quadruped anatomy, adorable. All single bunnies are side profile facing RIGHT. First row: four consecutive poses of the SAME bunny with a tiny delicate white daisy flower crown in a running hop cycle: 1 crouched compressed ready to jump, 2 pushing off with powerful rear feet, 3 fully extended airborne with front paws reaching forward and hind legs stretched back, 4 landing front feet down rear up. Second row: same four running poses of the other bunny with ONE small white flower tucked at its ear, no crown. Bottom row: 1 flower crown rabbit sitting alert, 2 single flower rabbit sitting alert, 3 BOTH rabbits snuggling together eyes closed exactly like reference, 4 BOTH rabbits nuzzling nose to nose looking at each other. No props, scenery, words, labels, lines, grid or ground shadows. Full silhouettes with space between, no cropped ears or feet, transparent background.

## moonlight.webp

Use case: lighting-weather. Edit this exact landscape picture, change ONLY the lighting and weather to deep midnight, a dark jewel-blue star filled sky with the same small golden crescent moon. No sun or streaks, no orange sky, deep blue mountains in moonlight, luminous white and pale pink blossoms softly lit like little stars. Golden lanterns glowing beautifully, scattered tiny golden fireflies among the flowers, a magical wash of silvery moonlight in center foreground to illuminate meadow. Romantic and cozy. Preserve the EXACT same composition, style and detail, 16:10 aspect ratio widescreen, identical tree trunk and roots position at center 49% x, base at 74% y. No rabbits, no new objects, no text, UI, watermark or borders. Full bleed animation background plate.

## winter.webp

Use case: lighting-weather. Edit this exact landscape picture, change ONLY the lighting and weather to beautiful snowy winter daytime during soft overcast weather. A luminous pearl sky with misty blue clouds, heavy snow resting on the branches, blossoms, framing trees, mountains and meadow, some frosted flowers poking through soft carpet of snow. Golden lanterns glowing beautifully. No moon stars or sun. Calm, magical and cozy. Falling snow added separately in code, so NO snowflakes in air. Preserve the EXACT same composition, style and detail, 16:10 aspect ratio widescreen, identical tree trunk and roots position at center 49% x, base at 74% y. No rabbits, no new objects, no text, UI, watermark or borders. Full bleed animation background plate.

## rain.webp

Use case: lighting-weather. Edit this exact landscape picture, change ONLY the lighting and weather to rainy day overcast, moody soft grey-blue storm clouds over misty mountain peaks, wet, dark lush green foliage, wet meadow of flowers with sparkling droplets. Luminous white and pale pink blossoms. Golden lanterns glowing beautifully. No moon stars or sun. Rain added separately in code so NO streaks. Enchanting magical and cozy. Preserve the EXACT same composition, style and detail, 16:10 aspect ratio widescreen, identical tree trunk and roots position at center 49% x, base at 74% y. No rabbits, no new objects, no text, UI, watermark or borders. Full bleed animation background plate.


## Clear backgrounds for the growing tree

The files public/grove-{sunlight,twilight,rain,winter,moonlight}.webp were made with built-in Image Gen using the corresponding earlier landscape as input and this prompt for each one.

Use case: precise-object-edit. Edit this exact 16:10 game landscape illustration into a background plate. REMOVE the entire single flowering tree in the very center, including every root, trunk, branch, blossom and shadow belonging to that tree. Seamlessly inpaint the distant mountain valley, sky and flowered clearing that continue behind it. The entire middle 50% of the image must be completely open with an unobstructed distant view, no central trees or objects at all. We will plant an animated tree separately in code. Preserve the grassy or snowy meadow surface at exactly 73% of the height, both big framing trees at the edges, the overhanging boughs, two lanterns at identical positions, mountains, lighting, weather, colors and scale. Do not change framing. No animals in the clearing, lettering, UI, border, watermark. Maximum quality.
