# Transparent media

Updated for the user's request to remove image backgrounds, including portraits.
Original source files are preserved under `design/source-images/`.

The About portrait has since been replaced by the new blazer photo supplied by
the user. Its current transparent asset is `omar-portrait-v2.png`; source, method
and exact prompt are documented in `design/omar-portrait-v2.md`.

| Public asset in `frontend/public/assets/` | Method                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| `projects/clubify-main.png`               | Built-in imagegen background extraction; transparent PNG    |
| `projects/dinecraft-main.png`             | Built-in imagegen extraction outside the circular medallion |
| `eds-logo.png`                            | Built-in imagegen extraction of EDS lettering and caption   |
| `omar-professional.png`                   | Built-in imagegen portrait extraction                       |
| `omar-casual.png`                         | Built-in imagegen portrait extraction                       |
| `omar-idriss-portrait.png`                | Built-in imagegen portrait extraction for metadata          |
| `projects/drivana-main.png`               | Local pixel mask explicitly approved by the user            |

The OI monogram, favicons, MatchUP and Scolaria already had transparent alpha.
Their bitmap content is unchanged. Application screenshots, Cafe Nord's scene
mockup, and Platform Adventure's game scene retain their complete content.
Original JPEG URLs are retained for compatibility; the UI and seeder now use the
transparent PNG derivatives where needed.

## Prompt set

The built-in imagegen tool was used with `transparent_background: true` and the
original image as the edit target. The extraction constraints were:

- Clubify: remove the white background; retain the blue shield, gold pin,
  lettering, spelling and proportions; add no decoration.
- EDS: remove the dark rectangle and white circular backdrop; retain the EDS
  lettering, grey/yellow palette and “EXPERT DEV SOLUTIONS” caption.
- Dinecraft: remove only the fabric outside the circular bronze medallion;
  preserve the complete rim, inner dark material, relief and lettering.
- Professional portrait: remove the office background; preserve the same face,
  hairstyle, sunglasses, suit, tie, lanyard, watch, folder, pose and framing.
- Casual and metadata portraits: remove the white backdrop; preserve the same
  face, hairstyle, beard, black hoodie, pose and framing; retain natural edges.

Three imagegen attempts on DRIVANA left artifacts and were rejected. After the
user approved a local pixel mask, its uniform `#222222` matte was removed from the
original raster. RGB values are unmatted with corresponding alpha so that
compositing over the original matte reconstructs the original pixels within
rounding. No logo artwork was regenerated for the final DRIVANA asset.

`tools/assets/prepare-transparent-images.ps1` records the selected output files,
delivery resizing, original archival, and approved DRIVANA mask. It uses
System.Drawing; Python was not used. Final images live in the public assets
directory, independent of the imagegen output directory.

## Presentation and verification

The hero logo and portraits have no opaque image panel. Project logos use
transparent cover containers and keep their aspect ratios. White MatchUP and
DRIVANA lettering gets a narrow dark edge in the light theme, without a solid
backdrop. EDS's grey lettering is brightened in the dark theme. Screenshot covers
keep their scene presentation.

Browser screenshots and the alpha/round-trip verification report are saved in
`reports/ui/transparent/`.
