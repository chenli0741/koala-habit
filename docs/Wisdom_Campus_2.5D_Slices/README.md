# Wisdom Campus 2.5D Assets (v2 - Shadow-Separated Edition)

## Updates in v2
- **Shadow-Free Character Sprites**: All 53 character & NPC sprites in `04_characters_campus_transparent/` and `05_characters_town_transparent/` have had their baked-in ground shadows stripped and have been tightly cropped (4px padding) so the bottom center anchor `(0.5, 1.0)` aligns directly with the soles of the shoes for accurate Y-Sort depth sorting and building occlusion.
- **Standalone Contact Shadows (`07_shadows_transparent/`)**:
  - `shadow_character_sm.png` (48x24): For small/child characters
  - `shadow_character_md.png` (64x32): Standard character contact shadow
  - `shadow_character_lg.png` (88x42): For wide poses / group / large props
  - `shadow_prop_md.png` (96x48): For street lamps, signs, and benches

## Recommended Rendering Layer Order
1. **Ground Layer** (`01_scenes_full/`)
2. **Shadow Layer** (`07_shadows_transparent/` rendered at character foot `(x, y)`)
3. **Y-Sort Dynamic Layer** (Buildings `02_`, Props `03_`, Characters `04_`/`05_` sorted by foot `Y` coordinate; apply `opacity: 0.35` X-Ray mode when player `Y` is behind a building's footprint)
