# Replacement portrait

The user supplied `Gemini_Generated_Image_9k4ss99k4ss99k4s.jfif` to replace the
hoodie portrait in the About section. The earlier request for transparent
portraits still applies.

- Original reference: `design/source-images/omar-portrait-v2-reference.jfif`.
- Final transparent PNG: `frontend/public/assets/omar-portrait-v2.png`, 1083 × 1452.
- Used in: the About section and Open Graph/Twitter portrait metadata.
- Previous portrait assets are retained.
- Display: a transparent 4:5 frame grows to 440 px on desktop, 360 px on tablet,
  and 320 px on phones, constrained by the available width. CSS cover sizing and
  a small zoom reduce transparent headroom while preserving facial proportions.
- Method: built-in Imagegen editing with `transparent_background: true`; the
  selected PNG is copied directly into the workspace, without further image edits.

## Final prompt

Use case: background-extraction. Asset type: transparent portrait PNG for a personal portfolio. Input image 1 is the edit target, not a style reference. Remove only the cafe background, plants, windows, lights, furniture and chair. Keep the exact same man unchanged: same face and facial proportions, expression, eyes, skin tone and natural skin texture, beard, hairstyle, black blazer, dark T-shirt, body proportions, pose and original lighting. Preserve the original subject pixels as faithfully as possible. No beautification, face reshaping, retouching, new clothing, new pose or added content. Keep natural fine hair edges and the full visible upper body. Use an actual transparent alpha background, including any gaps around the arms; no colored backdrop, shadow, halo, checkerboard raster or outline. Retain the original portrait composition and proportions.
