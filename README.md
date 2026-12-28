# Yashik Garg’s portfolio

The site uses plain HTML, CSS, and JavaScript, with a Three.js scene bundled by esbuild. The build copies the public pages and assets into `dist/` and writes the scene to `dist/journey-scene.js`. Opening [index.html](index.html) directly shows the still-image version.

## The 3D tour

Visitors ride a rail cart through one hall. It starts with an introduction and work history, passes each project on its own platform, turns at the far end, and comes back past client work, side projects, skills, leadership, Off the Record, and contact. Projects are separate from each other. Only the two Agenoria stops belong together. The second runs from the worker to the database. Text sits on the left unless a stop's `data-text` says `right`, `bottom`, or `wide`, and `frames` in [scene/main.js](scene/main.js) moves the scene to match. Each stop is a `.stop` section in `index.html`, and longer detail folds into a `<details class="bench">` inside it.

[journey.js](journey.js) maps scroll position to progress, loads the scene, and runs the loading screen and the guided tour. The loading screen is a line drawing of the real first view, laid exactly where the scene appears, so the lines turn into the finished models. It gives way after 15 seconds, when the visitor chooses **Show the page now**, or when the scene cannot run. **Take the tour** scrolls from stop to stop and waits at each one, with controls to pause, skip ahead, or end it. Scrolling by hand pauses it. A link to a stop more than one place away fades the text and flies the camera over the hall instead of scrolling past everything in between.

The scene lives in [scene/](scene). `layout.js` holds the platforms and route, `world.js` the hall, `cart.js` the cart, `robot.js` the guide who rides it, `stands.js` what each stop does, `exhibits.js` the loading of finished models, `light.js` the light on moving parts, and `main.js` the camera and rendering. Still images in `assets/stills` appear with reduced motion or data saving on, when WebGL is unavailable, and if the page opens before the scene is ready. After changing how the scene looks, recapture them with `npm run build && node scripts/capture-stills.mjs`. That script needs Google Chrome.

### Models

The models are built and lit in Blender 4.5 by the Python scripts in [art/](art), one file per stop. Each script places its parts, traces the light, and stores it in the textures, so the browser only shows the result. Finished files are in `assets/scene`. `<stop>.glb` is the shape, `<stop>.webp` the room light, `<stop>-lit.webp` the light from the stop's own lamps, and `.s.webp` and `.s.glb` the smaller copies. Phones only get the small copies. Larger screens start with the small pictures and fetch the full ones for the stops near the visitor. The build adds a compressed `.glbz` next to each model, and browsers that cannot unpack it use the `.glb`. The site never needs the scripts, and the build does not publish them.

To change a model, set `ART_WORK` to a work folder that holds the downloaded models in `assets/models`, surfaces in `assets/surfaces`, and people in `assets/rocketbox`. These downloads are large and are not in this repository.

1. Write the route for Blender with `node art/route.mjs` and the printed pictures with `node art/pic.mjs art/pics/<name>.html`.
2. Run `blender -b --factory-startup -P art/run.py -- <stop> photo` for a quick look, then `-- <stop> bake 2048` to trace the light. The hall, cart, and client pieces use `pbr` in place of `bake`.
3. Run `node art/tools/pack.mjs <stop>` to write the small files for the site, then `node art/tools/phone.mjs <stop>` for the lighter phone model (not needed for the hall and cart). After changing the cart, run `node art/tools/parked.mjs` for the light copy that waits in line on a phone (it also needs `gltfpack`). The tools need `sharp`, `meshoptimizer`, `@gltf-transform/core`, `@gltf-transform/extensions`, and `@gltf-transform/functions`.
4. After a change to the first view, redraw the loading screen with `art/tools/plan.mjs` and `art/tools/planenc.mjs`.

## Shared content and Quick view

Case studies and service descriptions live in [content.js](content.js). The page shows them in dialogs, and [build-quick.mjs](scripts/build-quick.mjs) combines them with `index.html` to write `quick.html`, a plain page with everything on it that prints well. Edit the content once and both pages follow. The build stops with an error if a part it needs is missing from `index.html`.

## Local development

With Node.js and npm installed, run these commands from the project directory.

```sh
cp -n .env.example .env
npm install
npm run build
npm run preview
```

Open `http://localhost:4173`. The preview serves `dist/` and both API routes. Build again and refresh to see a change. To test with Vercel's own tooling, run `npx vercel dev`.

Sign in and select the portfolio project when prompted. Open the URL printed by the CLI, normally `http://localhost:3000`. Use `node scripts/build-site.mjs` for a standalone static build. [Vercel CLI development](https://vercel.com/docs/cli/dev)

The Agenoria lab can replay or step through a simulated worker retry. The Visual Site Builder starts with a short cursor walkthrough and offers the full tutorial on demand. Publishing creates a snapshot in the fragment of a storefront URL. Compare shows the draft and published copy side by side with catalogue availability supplied separately. The simulations use fictional records. The included résumé is the supplied PDF.

## Vercel deployment

The Vercel project uses the repository root and the Other framework preset. The build publishes `dist/`, and the two Web API adapters in `api/` serve chat and Off the Record. Add `NVIDIA_API_KEY` as a sensitive Production variable. Set `SPOTIFY_FEATURED_URL` and, optionally, `SPOTIFY_FEATURED_ARTIST` as Production variables for the featured track or collection. The local `.env` stays outside the deployment.

Configure a Vercel Firewall rate limit on `POST /api/portfolio-chat` with a per-IP limit of 10 requests per 60 seconds. Production serves [yashik.is-a.dev](https://yashik.is-a.dev/), with `www` redirecting to the primary hostname. Verify the site and both API routes on the Vercel deployment URL before using a new build in production. [Vercel Functions](https://vercel.com/docs/functions/runtimes/node-js) · [Vercel rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)

## Portfolio chat

The assistant uses [NVIDIA Nemotron 3.5 Lightning](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b) and the public résumé and portfolio facts in [portfolio-facts.mjs](server/portfolio-facts.mjs). Update that file when project or résumé details used by the AI change. The three starter answers read the core stack and internship entries directly from `index.html`.

The chatbot backend is a [Vercel Function](https://vercel.com/docs/functions/runtimes/node-js). Sign in on the [NVIDIA model’s Build page](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b/build), then select **Generate API Key** under **Prototype**. Save the key as `NVIDIA_API_KEY` in your local `.env`, or in Vercel’s Production environment as a sensitive variable. Live answers require an active key with sufficient quota. The static site and locally answered suggestions also work without a key.

The model selects passages from the public notes. The server validates those IDs and assembles the reply from the original text with portfolio links. Vercel runtime logs record response times and outcomes without question or answer text. Run the offline suite with `node --test tests/portfolio-chat.test.mjs`. The [eval report](docs/portfolio-chat-evals.md) includes the live NVIDIA command and results. The [chatbot implementation plan](docs/portfolio-chat-plan.md) records the options for a larger knowledge base or new actions.

## Off the Record

The Off the Record stop pairs a Spotify selection with the latest three completed Hevy sessions and a calendar for the current and previous month. Use Vercel Dev to preview the Spotify player on your computer.

1. Set `SPOTIFY_FEATURED_URL` in your ignored `.env` for local testing, or in Vercel’s Production environment for the live site. Use a public Spotify track, playlist, or album link. Update or clear the optional `SPOTIFY_FEATURED_ARTIST` byline when changing the selection. Restart Vercel Dev after a local change or redeploy after a production change. To pick from your recent plays, run `python3 scripts/connect_spotify.py --update-portfolio` with the same Spotify Developer app Client ID. Its redirect URI must include `http://127.0.0.1:8765/callback`. [Vercel environment variables](https://vercel.com/docs/environment-variables) · [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. The site displays the [saved Hevy workout summary](assets/hevy-workouts.js) with its last sync date. Refresh that file from the connected Hevy account and redeploy to publish a newer snapshot. The calendar shows daily workout counts, the longest streak in each month, and monthly volume. Volume is weight multiplied by reps, with warm-ups excluded. The recent list shows up to three completed sessions with titles, dates, approximate durations, exercise names, and set counts. Workout dates use India time.

The Spotify helper requests read-only access to recent plays and saves the selection in `.env` with `--update-portfolio`. The sleeve loads the cover from [Spotify’s oEmbed API](https://developer.spotify.com/personal/documentation/embeds/reference/oembed). The vinyl button controls playback through the [Spotify iFrame API](https://developer.spotify.com/personal/documentation/embeds/references/iframe-api). Playback starts on click, and Spotify may serve a preview. Revoke helper access through [Spotify Apps](https://www.spotify.com/account/apps/) at any time. To remove the featured selection, clear its URL in the environment and redeploy.

### Refresh Hevy through the connected account

Use this prompt in a scheduled task attached to the local portfolio project. It uses the connected Hevy app and writes to the existing snapshot. [Desktop scheduled tasks](https://learn.chatgpt.com/docs/automations?surface=app)

> Refresh Off the Record using my connected Hevy account. Read completed workouts newest first until you have the current and previous calendar months in Asia/Kolkata and the three most recent completed workouts. Exclude invalid timestamps and future dates, deduplicate workouts by ID, and use each workout’s local start date. Follow the format in `assets/hevy-workouts.js`. Save daily counts, monthly sums of recorded weight in kg multiplied by reps for non-warm-up sets, and three recent summaries with titles, dates, durations rounded to minutes, exercise titles, and set counts. Update only `assets/hevy-workouts.js` after verifying the date range is complete. If Hevy is unavailable or the export is incomplete, keep the current snapshot and report the problem.

## Sources

- Project scope and contribution details come from the supplied work briefs and résumé. The résumé lists both Cisco Networking Academy certificates.
- The [IIIT Delhi lab roster](https://coelifi.iiitd.ac.in/people.html) and [Summer 2025 internship announcement](https://in.linkedin.com/in/mohit-aggarwal-783173221) support the project internship.
- The AI credential comes from [Yashik’s public LinkedIn profile](https://in.linkedin.com/in/yashik18).
- The research entry links to the [paper](https://doi.org/10.1109/ANTS66931.2025.11429769) and the [IEEE ANTS award announcement](https://www.linkedin.com/posts/ieee-ants-04636522a_congratulations-to-the-best-paper-awardees-activity-7407697118221488129-k7ba).

## Artwork

The 3D scene combines models made for this site with scanned objects and photographed surfaces from [Poly Haven](https://polyhaven.com/license), which are in the public domain (CC0). The people at the Leadership stop come from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) under the MIT licence, included in [assets/scene/Rocketbox-LICENSE.txt](assets/scene/Rocketbox-LICENSE.txt). They are stock characters and do not show real team members.

Headings and text use [Archivo](https://github.com/Omnibus-Type/Archivo) under the [SIL Open Font License](assets/fonts/Archivo-LICENSE.txt).

The circuit board uses technology marks from [Devicon](https://github.com/devicons/devicon) and [Simple Icons](https://simpleicons.org/) and concept icons from [Lucide](https://lucide.dev/). License files are included in [assets/stack-icons](assets/stack-icons).

The hero artwork was generated with the built-in ImageGen tool and encoded as WebP.

- [Interface](assets/hero-interface.webp) · A beautifully machined graphite control surface with three floating translucent glass UI panes, one pane shaped like a simple visual editor with a lime selection frame and abstract geometric layout, fine micro-etched edges. The composition should read as a real object photographed on a desk in a black studio. A single chartreuse refracted highlight.
- [Platform](assets/hero-platform.webp) · A beautifully machined graphite computing module with three distinct black glass service blocks connected by slim inset chartreuse routes. A central upright translucent green glass routing block distributes the routes along the motherboard. The composition should read as a real object photographed on a desk in a black studio.
- [Infrastructure](assets/hero-infrastructure.webp) · A compact sculptural cluster of three beautifully machined graphite server sleds arranged as a low horizontal object, individually milled vent patterns, a few pale green status lights and a visible luminous chartreuse conduit carrying light between the sleds. The composition should read as a real object photographed on a desk in a black studio.

Shared hero prompt

> Stylized-concept artwork for a full-stack software engineer portfolio. landscape 3:2 composition, orthographic three-quarter view slightly above the object, carefully centered with dark negative space and safe margins around all four edges, deep charcoal-black seamless studio backdrop (#0b0e0b) with very subtle olive reflected light, premium tactile matte graphite, understated chartreuse #dcf565 accent, realistic glass and machined metal materials, soft edge lighting, crisp silhouette and distinctly readable large shapes at small sizes. Fill about 75 percent of the width with the object. No letters, labels, logos, frame, people, extra decoration or watermark. Output only the artwork.

[Previous hero artwork](assets/stack.webp)

> Use case: stylized-concept. Asset: square editorial hero artwork for a full-stack engineer’s cream-and-electric-lime portfolio. A single architectural sculpture suspended against pure near-black studio space: 5 thin dark graphite square circuit-board-like slabs, visibly separated, all in the same dramatic 3/4 isometric orientation, arranged as an exploded stack from upper right to lower left. A brilliant acid lime square glass/ceramic module inset on the upper surface of the second slab shines through traces and reflects very softly onto its neighbors. The top layer is an empty dark wireframe aperture. Physically realistic premium industrial materials, tactile etched black surfaces, fine gold-free circuitry, cinematic ray-traced rim lighting. Black background with very faint grain, artwork large and centered with comfortable breathing room, no distracting extras. Crisp sophisticated monochrome black and electric chartreuse #ddf568 accent, high contrast, luxury editorial product photography, not neon cyberpunk. No text, no lettering, no logos, no markup, no border.

[Earlier industrial storefront artwork](assets/work-light.webp)

> Use case: product-mockup. Landscape product photograph for a fictional industrial hardware catalog used inside a web developer portfolio demo. One small premium amber and black compact square LED work light with a sturdy black articulated metal stand and ribbed sides, 3/4 front view, switched off, centered with wide breathing room on an uninterrupted warm pale gray seamless studio background. Natural clean shadows, crisp real materials, catalog-ready photography, a compact piece of useful workshop equipment. Neutral warm gray overall with understated amber accent on housing. No words, no markings, no labels, no logo, no watermark, no cables.

[Studio lamp photograph for the builder demo](assets/studio-lamp.webp)

> Use case: product-mockup. A wide landscape editorial photograph for the hero of an original fictional lighting design studio storefront. At right of center, a single sculptural dome table lamp made of rich deep oxblood lacquered metal, with small gently illuminated opal glass diffuser beneath the dome, on a plinth of blue-grey concrete. Wide airy warm lilac-grey studio backdrop, strong late afternoon directional light, well-defined diagonal shadows, pared-back premium design magazine art direction. Show the full lamp and generous negative space on the left and around the silhouette. The lamp should feel architecturally designed, tangible, and simple. Use subtle photographic grain and precise textures. Horizontal 3:2 composition. No people, lettering, logos, watermark, graphic overlays, or typography.

The client section shows diagrams drawn in `index.html`. After editing one, run `node scripts/capture-diagrams.mjs` to update the monitor in the scene. The six client pictures below are no longer used on the page.

[Industrial catalogue artwork](assets/catalogue-hydraulics.webp)

> Use case: product-mockup. Photoreal industrial commerce editorial banner for a software portfolio case study about equipment fitment, catalogue search and quoting. A compact precision-machined hydraulic gear pump, with brushed steel flanges, dark anodized core, crisp bolted details and a fluted drive shaft, sits next to two separate heavy-duty fittings on a dark graphite workbench. Place the pump right of center, leave the left third darker and relatively clear for a small HTML fitment panel. Industrial cyan rim light, soft cool grey overhead light, restrained black and steel palette. Low camera, three-quarter perspective, macro editorial product photography, believable workshop materials. Wide landscape composition, clean edges, no people. No text, logos, serial numbers, graphic labels, overlays, or watermark.


[credit discovery cover](assets/credit-discovery.webp)

> Use case: product-mockup. Wide landscape editorial product photograph for an anonymous credit-card discovery case study. Two completely fictional blank payment cards, matte midnight blue and brushed periwinkle metal, one with a single small unmarked gold contact chip, suspended and slightly staggered over a dark navy concrete pedestal. Dramatic low three-quarter angle, restrained cobalt rim light, tactile finishes, sharp edges, premium financial product photography. Position the cards toward the right half, with the left third earthy deep indigo shadow and clear for a later HTML overlay. Quiet studio scene. Show the full cards with generous space around them so they remain recognizable inside a short landscape crop. No writing, numbers, symbols other than the physical contact chip, logos, watermarks, or payment network marks.

[hospital operations cover](assets/hospital-operations.webp)

> Use case: photorealistic-natural. Wide landscape editorial photograph for an anonymous hospital operations software case study. A modern hospital administration desk in soft sea-green light, with a tablet at an elegant tilted angle, generic inactive display with a slight blue-green reflection, a simple closed slate clipboard with blank paper beneath it, and an unbranded pen, distant hospital corridor with frosted privacy glass softly out of focus. No people. Arrange the desk objects primarily in the right half, left third in a clean dark teal shadow for a later HTML overlay. Calm realistic architectural photography, tactile materials, subtle window light, rich charcoal and pine-green tones. Keep the main objects recognizable in a very short landscape crop. No text, logos, dashboard content, patients, or personal information.

[payment gateway cover](assets/payment-gateway.webp)

> Use case: product-mockup. Wide landscape premium editorial product photograph for an anonymous checkout and gateway integration case study. A compact unbranded contactless payment terminal with a dark glass screen sits next to a graphite phone held by a small stand, both at slightly offset angles, on a sculpted dusty-plum surface. The blank black screens catch a soft magenta reflection. Restrained purple gradient in the background, crisp detail and dark, natural shadows. Place the devices mostly in the right half with enough breathing room, keeping left third as dark plum negative space for a later HTML overlay. Realistic modern hardware, no people. No text, digits, logos, UI screens, or watermarks.

[localized publishing cover](assets/localized-publishing.webp)

> Use case: photorealistic-natural. Wide landscape editorial architectural photograph for an anonymous regional publishing and city-level routing case study. A contemporary Indian neighborhood storefront facade with ochre and sea-green panels, a deep archway, muted terracotta plaster and a clean street step, sun falling diagonally across the facade. Sophisticated color and tactile architectural materials. Put the most interesting door, arch and color elements toward the right. Leave the left third a quiet shaded plaster wall as negative space for an HTML route overlay. Compose for a short wide crop with the main arch readable. Empty street, no people, signs, lettering, brand marks, vehicles, or watermark.

[editorial storefront cover](assets/editorial-storefront.webp)

> Use case: photorealistic-natural. Wide landscape interiors editorial photograph for an anonymous bedding retailer's CMS and SEO case study. A minimal low walnut bed dressed in deep cinnamon and oatmeal linen, neatly folded textured throw and pillows, afternoon natural sunlight striping the bed and warm plaster wall. Premium boutique homeware art direction, real linen weave, soft rich shadow, quiet inviting atmosphere. Important textile and furniture detail centered on the right half and visible in a short wide crop. The left third remains a darker warm brown shaded wall with minimal detail for an HTML overlay. No people, visible logos, typography, labels, or watermarks.

## Payment marks

- [PayPal Monogram](https://newsroom.paypal-corp.com/media-resources) from the PayPal Newsroom, resized for the badges.
- [PayU wordmark](https://payu.in/assets/header/logo-light.svg) from the PayU India site.
- [Razorpay mark](https://razorpay.com/) from the site's favicon.
