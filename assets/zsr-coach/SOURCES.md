# ZSR Coach source references

**Covers** - provenance, coordinate conversion, measurements and reconstruction choices of the eight ZSR coaches (A, AB, B, Bh, BDs, BDmeer, WRRm, Apee).
**Code** - `generator/zsrCoach.ts`, `generator/zsrCoachParts.ts`, `generator/cdYCoachBody.ts`, `native/<key>/landmarks.json`.
**See also** - [photos](PHOTOS.md), [Czech and Slovak coaches](../../docs/models/czsk-coaches.md).

## Original evidence

All native files come from `janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`, `db/train/coach/zsr_<variant>/`. Each `native/zsr_<variant>/` keeps `vehicle.xml`, `index.xml` and the original BMPs at 0.1 m a pixel; no 4x texture was used. zsr_wlab is archived in the game and not converted.

Authors (vehicle.xml): Vojtech Vohlidka (A, AB, B, BDs, BDmeer, WRRm, Apee), Jan Prochazka (Bh).

## What the XML says

- A, AB, B, Bh: one identical file, the UIC-Y body of the CD green and white coaches (24.5 m, 4.2 m roof) with two roof ventilators (2.2..2.8, 21.6..22.2 m) and a roof hatch; underframe boxes 6.0..10.3, 11.4..13.1, 13.6..18.5 m.
- BDs: the CD BDs body, with the guard's lookout bay (alongy 3.2..4.4 m, 1.6 m from the centreline).
- BDmeer: the CD BDmeer's 26.4 m body; WRRm: identical to cd_wrrm (26.4 m).
- Apee: a coarse file: the same Y plan and 4.2 m section, the body drawn down to the rail (the BMPs paint the bogies on it) and a copy of the BDs's lookout bay with nothing painted on it. The model gives it the Y body on bogies and leaves the bay out.

## What the BMPs say

Side canvases 250 (BDmeer, WRRm 270) by 50 pixels; end canvases 30 by 50 (Apee: `x_dec` and `x_inc`, identical).

- Red (191, 15, 15; BDmeer 192, 0, 0) from 0.9 to 3.2 m, grey (192) roof; two white lines at 1.6..1.7 and 1.4..1.5 m with a pale pink line between, broken around the ZSR mark; a darker red line at 1.1..1.2 m; orange (255, 87, 31) door leaves; red ends. Bh is the same in green (0, 160, 64).
- A: the yellow first class line at 3.1..3.2 m over columns 15..230; AB over 133..230 (the first class half). Yellow class numerals on white plates beside the toilets ("1" / "2").
- Toilet windows: frosted on both sides of A, AB and Bh, on the right of B; clear on BDs.
- Apee: white body with the yellow line, blue (0, 0, 255) 1.2..1.8 m, cyan (0, 204, 255) 0.9..1.2 m, twelve large windows (the outer two frosted), white folding doors at the very ends, ends painted in the side bands, the ZSR mark in white on the blue band.
- Windows are measured as connected components of the non-paint pixels in the window rows; the rest was read from the native pixels.

## Choices and deviations

The paint is the BMPs' (no free photograph of the red ZSR coaches with white stripes, the green Bh or the white and blue Apee was found); everything else follows the photographs of the same types in later or older paint:

- End: the roof's grey runs round over the end down to the eave (the BMPs paint the end red to the top), rubber rollers 1.8 m over all, large lamps at 1.4 m, square buffer plates.
- Bh: eleven bays at 1.8 m and one toilet window (projective fit of `photo-pps-bh-50-56-21-18-300-1.jpg`, 3 cm rms); the BMP copies the B's compartments. Which end holds the toilet is a choice.
- Apee: nine wide windows at 2.1 m (6 cm rms, against 15 cm for the BMP's ten at 1.9 m), hopper lights but for the second, eighth and tenth window, a smooth single door reaching 0.75 m, a single end door with a long slot of glass (`photo-aeer-61-56-19-70-044-1.jpg`).
- BDmeer and Apee ride on the later bogie with an upright damper by each axle box and a yaw damper; the others on the Goerlitz V. No photograph shows an A or the BDmeer's own bogie; they follow the AB and the rebuilt Bdghmeer.
- Floor boxes and ventilators are read off the side photographs (A as AB; BDs and BDmeer as the XML).
- The ZSR mark (a stylised rhombus on the BMPs, 8 to 12 px) is drawn as a white rhombus ring with a bar, simplified. The lettering over the WRRm's windows is left out; its service door is seams only.

## Running numbers

UIC numbers with country code 56 (`ZSR_NUMBERS`, check digits verified by the tests), from the photographs: AB 50 56 39-41 001-6, B 51 56 20-41 816-7, Bh 50 56 21-18 300-1, BDs 51 56 82-40 348-7, WRRm 51 56 88-41 058-5, Apee 61 56 19-70 016-9 (an Apeer; blurred, the check digit agrees). Illustrative: A 51 56 19-41 015-9, BDmeer 50 56 82-44 012-6.

## Photo check

The older four photographs are described in [PHOTOS.md](PHOTOS.md).

| File | Title | Page | Author | Licence | Use |
|---|---|---|---|---|---|
| `photo-zsr-ab-51-56-39-40-200-4.jpg` | ŽSR AB 51 56 39-40 200-4.jpg | https://commons.wikimedia.org/wiki/File:%C5%BDSR_AB_51_56_39-40_200-4.jpg | Rl91 | CC BY-SA 4.0 | a, ab: the round-cornered alloy window frames close up, the yellow line over the first class half (a sister AB 39-40 in CSD green) |
| `photo-zssk-wrrm-51-56-88-41-058-5-2020-08-02.jpg` | ZSSK WRRm 51 56 88-41 058-5 2020-08-02.jpg | https://commons.wikimedia.org/wiki/File:ZSSK_WRRm_51_56_88-41_058-5_2020-08-02.jpg | Rl91 | CC BY-SA 4.0 | wrrm: side of the very type: 5 + 3 + 2 windows, blank service door, net curtains, knife and fork sign, louvre, seven ventilators, floor boxes; the running number |
| `photo-zssk-b-51-56-20-41-816-7.jpg` | ZSSK B 51 56 20-41 816-7.jpg | https://commons.wikimedia.org/wiki/File:ZSSK_B_51_56_20-41_816-7.jpg | Rl91 | CC BY-SA 4.0 | b: end and side: grey roof running round over the end, folding door with a tall round-ended light, window frames, louvre, steps; the running number |
| `photo-praha-hlavni-nadrazi-vuz-apeer.jpg` | Praha hlavní nádraží, vůz Apeer.jpg | https://commons.wikimedia.org/wiki/File:Praha_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_v%C5%AFz_Apeer.jpg | PatrikPaprika | CC BY-SA 4.0 | apee: side of an Apeer: nine wide windows at 2.1 m between the toilets, fixed and hopper panes, smooth door, later bogie, yellow framed class sign; the running number |
| `photo-zssk-bdsee-50-56-82-48-013-0.jpg` | ZSSK BDsee 50 56 82-48 013-0.jpg | https://commons.wikimedia.org/wiki/File:ZSSK_BDsee_50_56_82-48_013-0.jpg | Rl91 | CC BY-SA 4.0 | bds: a sister BDsee 82-48: end three-quarter, steps, the Goerlitz V bogie (its own lookout bay and roof boxes are not used) |
| `photo-zssk-bdghmeer-61-56-28-70-028-3.jpg` | ZSSK Bdghmeer 61 56 28-70 028-3.jpg | https://commons.wikimedia.org/wiki/File:ZSSK_Bdghmeer_61_56_28-70_028-3.jpg | Rl91 | CC BY-SA 4.0 | bdmeer: the coach rebuilt from the BDmeer type: later bogie with yaw damper, floor boxes, handrail by the corner (its doors and windows are changed, not used) |
| `photo-pps-bh-50-56-21-18-300-1.jpg` | PPS Bh 50 56 21-18 300-1.jpg | https://commons.wikimedia.org/wiki/File:PPS_Bh_50_56_21-18_300-1.jpg | Rl91 | CC BY-SA 4.0 | bh: side of the very type: eleven bays at 1.8 m, a toilet window at one end, roof ventilators, two floor boxes; the running number |
| `photo-csd-bdmeer.jpg` | ČSD-BDmeer.jpg | https://commons.wikimedia.org/wiki/File:%C4%8CSD-BDmeer.jpg | Falk2 | CC BY 3.0 | bdmeer: the new BDmeer: end wall with double doors, round roof, rollers, lamps, buffer plates, smooth end door (CSD green, paint not used) |
| `photo-bh-zssk-vlecka-tooz-liptovsky-mikulas-03.jpg` | Bh ZSSK vlečka TOOŽ Liptovský Mikuláš 03.JPG | https://commons.wikimedia.org/wiki/File:Bh_ZSSK_vle%C4%8Dka_TOO%C5%BD_Liptovsk%C3%BD_Mikul%C3%A1%C5%A1_03.JPG | Petr Štefek | CC BY-SA 3.0 cz | bh: the open saloon from inside: window bays both sides |
