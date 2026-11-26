# Motion implementation

The user supplied `gemini_generated_video_a33be36a.mp4` and explicitly requested
smooth scrolling, kinetic headings and fluid WebGL image distortion. Extracted
reference frames are kept in `reports/ui/motion/reference/`; the video is not
loaded by the public site.

## Motion thesis

- Focal moment: the gold Omar Idriss heading unfolds in 3D with a short stagger
  and a restrained elastic finish. The projects heading unfolds as it enters the
  viewport. The existing identity, portrait, palette and page content are retained.
- Continuity: Lenis momentum and ScrollTrigger share GSAP's ticker. Same-page
  links and router fragments account for the current sticky-header height.
- Feedback: pointer direction and velocity displace project-image pixels with
  a localized wave, then settle back to the original image.
- Budget: the motion runtime and graphics are lazy chunks. Graphics initialize
  on first mouse hover, cap resolution at 1.5 device pixels per CSS pixel, and stop
  ticking once idle, offscreen or hidden. Context resources and listeners are
  released when their directive is destroyed or motion is disabled.

## Implementation

`core/motion/MotionService` owns global preferences, scroll locks, route
transitions and the Lenis lifecycle. `motion-runtime.ts` provides Lenis 1.3.27 and
GSAP 3.15.0 with ScrollTrigger and SplitText. `liquid-image.ts` uses OGL 1.0.11
and an alpha-preserving GLSL displacement shader.

## Selected libraries

The Angular frontend already uses the following stack for the three requested
effects:

| Effect                   | Installed library                        | Responsibility                                                                                     |
| ------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Smooth scrolling         | Lenis 1.3.27 + GSAP ScrollTrigger 3.15.0 | Momentum and scroll-triggered animations share one animation clock.                                |
| Kinetic typography       | GSAP SplitText 3.15.0                    | Split accessible visual copies into characters, then animate their 3D rotation and elastic reveal. |
| Project-image distortion | OGL 1.0.11                               | Render a transparent WebGL canvas with a directional, velocity-sensitive GLSL wave shader.         |

These are complementary roles. Locomotive Scroll, SplitType and Curtains.js are
alternatives to the selected libraries, so they are not loaded alongside them.
React Three Fiber targets React; this project uses Angular.

SplitText is now included in the free GSAP toolset, according to
[GSAP's official pricing page](https://gsap.com/pricing/). A paid SplitText plugin
or a replacement text-splitting package is not needed for this implementation.

## Step 1 — automatic smooth scrolling

The animation switch and its wrapper have been removed at the user's request.
One Lenis instance starts automatically. GSAP's prioritized ticker advances Lenis
before tween rendering; Lenis scroll events update ScrollTrigger. `autoRaf` stays
disabled so there is only one animation clock. Wheel input uses `lerp: 0.085`;
touch input remains native.

Angular owns URL changes and history IDs. Same-page links navigate through the
router instead of copying `history.state` into independent `pushState` entries.
Angular's `Scroll` events supply restoration positions and fragments, while its
built-in viewport writes are disabled. MotionService is the sole scroll writer:
clicked sections move smoothly; direct links and history restoration position
immediately. Starting a navigation cancels old inertia. Native CSS scrolling and
the delayed `window.scrollTo` in project details no longer compete with Lenis.

The loading status is fixed outside document flow, preventing its removal from
shifting the saved position by 40 pixels. Navigation keys cancel pending wheel
momentum before the browser handles them, preserving immediate keyboard control.

## Step 2 — kinetic typography

The large headings are the Latin brand name and the localized `Projets` title.
Both unfold on viewport entry and replay on re-entry. Each character rotates from
90 degrees to zero while its horizontal scale, vertical stretch and skew settle
with `elastic.out(1, 0.7)`. The stagger is 28 ms per letter, capped at 280 ms for
long headings. Geometry lasts 1.05 seconds for the brand and 0.95 for sections.
Opacity follows a separate 0.32-second deceleration, so the elastic movement
never makes letters flash or fade backwards.

The visual layer and word wrappers preserve the 3D context. Temporary
`will-change` hints are removed when the animation completes. Initial opacity is
set before staggered tweens capture their state, preventing visible letters from
flashing during replay. Ordinary ScrollTrigger refreshes retain the completed
animation; translation and width changes rebuild it explicitly.
The brand gradient is painted only on character layers while animation is active,
avoiding duplicate text masks in the 3D context. The period remains in the same
text run as the name, so nested split wrappers cannot move it onto another line.

`KineticTitleDirective` animates an inert, aria-hidden visual clone. Angular's
original text nodes remain attached and accessible. Translation updates and
resizes rebuild the clone; cleanup restores the original DOM. Arabic text uses
word animation to preserve contextual shaping. The Latin brand name still uses
individual letters in the Arabic interface, with its writing direction isolated.

## Step 3 — directional WebGL distortion

Project cards initialize an OGL WebGL canvas on their first mouse hover. A moving
brush and two damped wake samples form a short fluid trail. The shader stretches
its wave field along the signed pointer velocity and advects image features in
the cursor's direction. Gesture intensity is derived from pixels per second and
clamped; quick gestures displace more than slow ones. Reversing direction leaves
the earlier wake to settle instead of snapping the whole field at once.

The shader preserves `object-fit: contain`, fades displacement near the image
bounds, and writes straight RGBA without in-canvas blending, preserving the soft
transparent edges of the supplied logos. The directive retains the latest pointer
position while its graphics module and image decode asynchronously.

`LiquidImageDirective` leaves the native `img` in the document, retaining its alt
text and intrinsic layout. The canvas matches the image's contain fit, CSS filter
and alpha. It never receives pointer input. Unsupported WebGL, context loss,
texture errors or a failed enhancement import leave the native image available.
Only active effects join the existing GSAP ticker. Drawing stops after the wake
settles, when the card leaves the viewport, or when the tab is hidden. Touch and
reduced-motion settings retain native images; no extra WebGL framework was added.

## Competency radar

The Core Competencies SVG traces its gold polygon clockwise over one second on
viewport entry. Each node and its two-line label appear as the trace reaches the
corresponding vertex; the area fill settles in behind the outline. The four
original values and coordinates stay fixed throughout the sequence.

`shared/motion/RadarRevealDirective` uses the existing lazy GSAP runtime and
ScrollTrigger clock, so it follows Lenis without a second animation loop. The
bounded sequence replays on re-entry and completes when scrolled out of view.
There is no continuous sweep or idle animation. A GSAP context restores the
original SVG when reduced motion is requested or the directive is destroyed.
The chart retains its accessible description and a fully visible static default
if the runtime cannot load; the same entry animation works on touch devices.

Browser inspection at 1440px, 390px and 320px passed 15 checks, recorded in
`reports/ui/radar/verification.json`: fractional stroke progression, clockwise
node timing, final visibility, unchanged values, accessible description, label
bounds, replay, reduced-motion interruption, idle stability and route cleanup.
The normalized stroke disables CSS pixel rounding so the one-second reveal stays
continuous instead of jumping between a hidden and a complete outline.

## Experience journey from the new video

The user supplied `gemini_generated_video_ff509425.mp4` (20.01s, 1280 × 720).
The extracted references are `reports/ui/experience-reference/frame-18.05.png`
for the horizontal scene and `frame-7.05.png` in the same directory for the
vertical scene. They guide this section's gold rail, ringed milestones,
alternating text, physical chip forms, fine constellation edges and gentle
floating motion. The video itself is never loaded by the public site.

`shared/experience-journey/ExperienceJourneyComponent` replaces the former row
layout; the old `TimelineRevealDirective` has been removed. The component receives
the existing API/fallback records from the home page, retaining their titles,
dates, organizations, locations, logos and descriptions. The certification link
keeps its LinkedIn destination. Chips are DOM/CSS 3D geometry with a transparent
surround and the actual organization names. They do not use generated labels,
screenshots or another graphics runtime. The decorative chips and local
constellation are aria-hidden; the semantic ordered list retains the content.
Content labels and date formatting follow the four existing languages, and
horizontal travel accounts for RTL.

`experience-motion.ts` loads lazily alongside the shared motion runtime. With
motion enabled, a viewport at least 1101px wide and 700px high and more than one
entry enables automatic horizontal traversal. Each entry holds for 4 seconds
before a 0.8-second GSAP `power3.inOut` transition to the next; the last returns
smoothly to the first. This replaces the pinned scroll range and manual arrows
and milestone buttons. The chapter remains in document flow and autoplay never
changes the page's scroll position. The requested footer indicators, counter and
pause/resume control have been removed, including their styles and translations.
The dwell uses a GSAP delayed call without per-frame indicator updates. The
current chip tilts through CSS and each
current entry is marked with `aria-current="step"`.

Autoplay starts when at least 60% of the chapter is visible and pauses offscreen,
in a hidden document, while hovering readable content, or while an entry holds
keyboard focus. Focus on an entry completes its reveal, immediately positions its stage
and pauses the cycle; leaving the entry resumes the remaining reading time.
GSAP remains the animation clock and Lenis remains the shared scroll writer.
ScrollTrigger still drives the entrance and local constellation parallax.

Narrower or shorter viewports, a single entry, reduced motion and failed imports
retain the vertical journey in normal document flow. At 900px and above, vertical
entries alternate around a central rail; below that width they share a leading
rail. With motion enabled, text reveals and progress follow vertical scrolling.
Under reduced motion or an import failure, text and the full rail remain visible
without the enhancement. Both layouts use the same ordered list and real content.

The constellation belongs only to this section and has scroll-bound parallax.
The CSS chip float moves nine pixels over a five-second cycle and runs only
while the chapter is visible, the document is active and motion is enabled.
Reduced motion also removes chip and node transitions. The component
cancels pending setup, aborts listeners, disconnects its observer and destroys its
controller when inputs, language or preferences change or the route destroys it.
GSAP matchMedia reverts tweens and horizontal state at breakpoint changes. The
controller disconnects visibility/resize observers, aborts hover/focus listeners
and kills both the dwell and travel animation; destruction removes playback,
progress and header state. No timer or pin spacer survives a route change.

The bounded visual review reported no material issue on desktop and mobile.
`node tools/ui/verify-experience-journey.mjs` passed 25 browser checks for this version,
including removal of the footer controls, a complete unattended cycle, a stable
document scroll position, hover/focus pause, offscreen suspension, Arabic RTL,
German labels, reduced motion, 320px/390px reading and route cleanup. Evidence is
in `reports/ui/experience-autoplay/verification.json` with the batched captures.
The local development server was restarted with polling because its two stale
listeners still served the previous manual navigation. Earlier timeline checks
and the historical counts below do not validate this replacement.

## Continuous gold logo reflection

The primary hero monogram carries a warm, diagonal reflection on a repeating
5.2-second cycle: a short sweep across the metal, then a calm interval. The
actual transparent monogram PNG masks the reflection, including its interior
cutouts; the original artwork, wordmark and layout remain intact. Header and
footer lockups retain their static presentation.

`shared/motion/BrandShineDirective` starts the CSS animation automatically while
at least 10% of the monogram is visible. It pauses offscreen and when the document
is hidden, and disconnects its observer and listener when destroyed. Reduced
motion disables the reflection in both CSS and the shared motion preference.
Unsupported CSS masks retain the original image. This small, bounded CSS effect
uses the existing cached logo and adds no animation loop or graphics dependency.

Browser inspection passed 23 checks at 1440px, 390px and 320px, covering automatic
playback, repeated cycles, the alpha mask, stable sizing, static header dimensions,
both themes, offscreen and real background-tab pauses, reduced motion, RTL and
route cleanup. Captures and measurements are in
`reports/ui/brand-shine/verification.json`.

## Services: offers, drawing and scroll

The Services title uses the existing kinetic-heading treatment. Offers keep an
open two-column editorial layout when two are present; an adaptive grid also
handles one or three offers, then becomes a single column on smaller screens.
Titles use the established display face and contact footers align naturally.
Service descriptions still come from the existing data. Public price labels
have been removed at the user's request.

`shared/motion/ServiceRevealDirective` draws the real SVG icon strokes and reveals
the title, description and contact action in a short sequence. A separate gold
divider follows reading progress with ScrollTrigger scrub (350ms smoothing),
synchronized with Lenis. There is no pinned section or extra scroll container.
Hover provides a small icon/arrow response on fine pointers; keyboard focus
immediately reveals the offer and emphasizes its divider. RTL starts at the
opposite reading edge. Reduced motion and failed imports retain complete static
offers; all effects and event listeners are reverted on cleanup.

Each offer links to the existing contact section. Its translated action fills
the subject with the service title when empty, or replaces a previous automatic
selection. A subject edited by the visitor is preserved, as are all other form
fields. The existing router and Lenis own anchor navigation and history.

Browser inspection passed 32 checks at 1440px, 768px, 390px and 320px. It covers
icon drawing, stable layout, real API content, scroll progress, keyboard access,
contact navigation, automatic selection changes, draft preservation, reduced
motion, all four languages, RTL, both themes, hover feedback and route cleanup.
These historical captures predate the removal of public price labels.
Evidence and captures are in `reports/ui/services/verification.json`.

## Portfolio atmosphere and scroll scenes

The background now carries thin gold contours derived from the open curves of
the OI monogram. Two SVG groups drift at a 22/26-second pace, a short reflection
travels along one contour, and six small gold grains move slowly. A separate
parent layer follows overall reading progress with a restrained 100px journey.
There are no new graphics dependencies, image requests, filters or canvas loops.
The fixed artwork remains behind the content, ignores pointer events and is
hidden from assistive technology. Theme colors come from the existing tokens.

`PortfolioAtmosphereComponent` uses the shared lazy GSAP runtime and ticker.
Real document visibility pauses both ambient timelines and disables the scroll
trigger until the tab returns. On screens up to 700px, the secondary contours
and grains are hidden. Reduced motion preserves static contours, removes the
moving reflection and releases every associated tween and trigger. Failed
runtime imports keep the same static illustration. Route destruction aborts
listeners and reverts the animation context.

`ScrollSceneDirective` adds three treatments without changing page scroll:
portrait depth above 768px, a bounded 850ms crop reveal on each project's first
entry, and a gold contact divider that follows the section's reading position.
Project images remain visible throughout; keyboard focus immediately restores
their full frame. Completed images drop their clip-path. Reduced motion and
failed imports retain the original static images and complete divider.

The existing reading progress bar uses scaleX instead of changing width and
recalculates after viewport or page-size changes. Its fill direction follows RTL.

`node tools/ui/verify-atmosphere.mjs` checks real time/scroll changes, keyboard
reveal, live reduced-motion changes, hidden-tab suspension, route cleanup,
themes and 1440/768/390/320px layouts. Evidence is saved under
`reports/ui/atmosphere/`. These checks use the local API fallback and send no
contact messages. The production build, 26 browser checks and 8 existing targeted
unit tests passed for this change. The initial production bundle is 356.70 kB;
the motion runtime (142.66 kB) and graphics (55.74 kB) remain lazy chunks.

## Interaction and accessibility

Automatic wheel inertia follows the user's explicit request without a manual
activation step, including on systems configured to reduce decorative motion.
Typing, the marquee, kinetic titles and WebGL effects still follow the system's
reduced-motion preference independently. The hero title replays when it re-enters
the viewport on the way back up. Keyboard scrolling,
skip links, anchor links, CV downloads and the contact form retain their native
semantics. Gallery scroll locks are reference-counted;
closing the dialog restores its trigger's focus and scrolling.

## Verification

- `tools/ui/verify-smooth-scroll.mjs`: automatic inertia, frame synchronization,
  keyboard takeover, menu history, direct fragments, route restoration and system
  preference changes. Before/after measurements are kept in
  `reports/ui/smooth-scroll/`.
- `tools/ui/verify-motion.mjs`: real wheel momentum, image displacement, idle
  settling, preference changes, translation/RTL, responsive
  headings, native touch scrolling, route cleanup, gallery and no-WebGL fallback.
  A 150-frame sample verifies independent project letters, rotation, stagger,
  elastic overshoot, monotonic opacity, and a fully settled state without layer
  hints. The name also retains per-letter animation in the Arabic interface.
  Real mouse sweeps verify speed sensitivity, direction reversal, vertical input
  and wake lag using the GPU's uploaded uniforms. A framebuffer sample verifies
  transparent pixels and non-premultiplied soft white edges. Every project cover
  is hovered and checked for matching image/canvas bounds, alt text and GPU errors.
- `motion.service.spec.ts`: automatic startup, nested lock ownership, preference
  changes with an active lock, native fallback and destruction during async setup.
- Existing interface and service checks remain applicable.

Browser evidence and measurements are in `reports/ui/motion/verification.json`.

Historical verification for the shared motion implementation completed 9 targeted
scroll scenarios, 59 motion scenarios and 12 unit tests. Unit tests were run with
one Vitest thread after the environment's fork workers timed out. These counts
do not cover the replacement experience journey. The production build with the
new component succeeded: the initial application bundle is 295.41 kB; motion
(142.66 kB), WebGL (55.74 kB) and experience-motion (3.44 kB) remain separate lazy
chunks.

## Reproduced regressions

The targeted browser harness reproduced incorrect history restoration, competing
fragment scrolling, a 40-pixel route-return shift, near-instant scrolling after
manual activation under reduced motion, and keyboard input being overwritten by
wheel inertia. After correction, a 700-pixel wheel input settles across 57 moving
frames without overshoot; the route-return position is restored exactly. The
ScrollTrigger progress discrepancy is zero across 82 sampled GSAP frames. The
shader design was retained during the typography step, then upgraded to the
directional wake in step 3. The WebGL checks found no GPU errors. The test's fast
gesture produces about 1.8 times the displacement strength of its slow gesture;
transparent areas and soft white logo edges remain intact. Native and distorted
captures are saved as `project-native.png` and `project-wave.png` in the same report
directory.

## Primary references

- [Lenis setup and GSAP integration](https://github.com/darkroomengineering/lenis)
- [Angular Scroll events](https://angular.dev/api/router/Scroll)
- [Angular in-memory scrolling](https://angular.dev/api/router/withInMemoryScrolling)
- [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [GSAP SplitText and accessibility](https://gsap.com/docs/v3/Plugins/SplitText/)
- [GSAP timelines](<https://gsap.com/docs/v3/GSAP/gsap.timeline()/>)
- [OGL source](https://github.com/oframe/ogl)
- [WebGL alpha blending](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/blendFunc)
