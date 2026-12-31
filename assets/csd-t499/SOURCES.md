# CSD T 499.0 / CD 759 source references

**Covers** - provenance of the T 499.0 "Kyklop": native files, photographs, dimensions, coordinate conversion and reconstruction choices.
**Code** - `generator/csdT499.ts`, `generator/csdT499Body.ts`, `generator/csdT499Under.ts`, `generator/dieselParts.ts`, `generator/dieselComparison.ts`, `native/landmarks.json`.
**See also** - [comparison](COMPARISON.md), [photographs](PHOTOS.md), [the models' reference](../../docs/models/diesel-locos.md).

## Original evidence

`janproch/vlakosimdb` revision `b170acfe6dbd1e8e6f17dd3bfd19bafa3d2fc94f`,
`db/train/loco/diesel/csd_t499` (Vojtech Vohlidka): `native/vehicle.xml`
(76 t, 3000 kW, 140 km/h), `native/index.xml`, `x_both.bmp`, `z_both.bmp`,
`y_dec.bmp`. No enhanced texture exists or was used.

The class: two Bo'Bo' express prototypes by CKD, 1974, T 499.0001 and 0002,
later CD 759 001 and 002; the nickname "Kyklop" comes from the big headlight in
the middle of each face (de.wikipedia, CSD-Baureihe T 499.0). The textures show
the yellow and blue of T 499.0002 as restored (the photographs).

## Dimensions

17.84 m over the buffers, 3.09 m wide, 4.646 m high, 10.0 m between the pivots,
2.6 m bogie wheelbase, 1.0 m wheels (de.wikipedia, infobox). The XML draws the
pivots 10.05 m apart and the body 16.5 m long (source x 0.5 .. 17.0); the model
keeps the body and the published running gear.

## Coordinates and profiles

Factory X = source x - 8.75. `x_both` (30 x 50) is 3 x 5 m, `z_both` (180 x 50)
18 x 5 m, 0.1 m a pixel; row r spans 5 - (r + 1) / 10 to 5 - r / 10 m.

- `alongz` (base): the face at source x 0.5 at 2.0 m, raked back to 0.8 at
  4.1 m and tucked in to 0.6 at 1.5 m; the frame 1.0 .. 1.5 m; the skirt under
  each end; the roof clip raises the machine room's roof to 4.3 m between
  source x 2.6 and 14.9.
- `alongx`: upright sides to 3.4 m, the cab roof rounding to 4.1 m (the machine
  room's to 4.3 m).
- The face's corners curve back 0.15 m (photographs; no plan clip).

## Running number

T 499.0002 (photographed in this livery); CD 759 002-9 from 1988.

## Deviations

- Standard 1.75 m buffer spacing (the BMP agrees within a pixel).
- The photographs win over the native drawing: windscreen panes 0.77 m deep, not 0.7;
  belt at 2.12 m, not 2.0; the end windows of the machine room up to 0.65 m further
  out; fuel tank, air drum and a second box in place of one tank. The landmarks carry
  these as `photoBox`.
- Livery and gear as restored in 2015: grey bogies edged in white, a red star.
- Guessed: the fans on the +X roof (no photograph from above; the native roof bitmap
  only), the two exhausts' openings, the bogies' inner parts.

## Measured on photographs

The cameras of P1, P2, P3 and `photo-t499-0002-three-quarter.jpg` (P4) were solved
together (28 shared points; residuals 2.5 to 4.9 px, about 2 to 4 cm) with the
published length, pivots and wheelbase as the scale. The heights and lengths in
`csdT499Body.ts` and `csdT499Under.ts` are read through them.

## Photographs

From Wikimedia Commons, 1280 px thumbnails; two more are in [PHOTOS.md](PHOTOS.md).

| File | Title | Page | Author | Licence | Use |
| --- | --- | --- | --- | --- | --- |
| `photo-locomotive-t-499.jpg` | Locomotive T 499.jpg | https://commons.wikimedia.org/wiki/File:Locomotive_T_499.jpg | Rainerhaufe at German Wikipedia | CC BY-SA 3.0 | measured (P1): face, -X end bay, tanks, plough |
| `photo-t-499-0002-kyklop.jpg` | T 499 0002 Kyklop.jpg | https://commons.wikimedia.org/wiki/File:T_499_0002_Kyklop.jpg | Plutowiki | CC0 | measured (P2): +X end, right side, running gear |
| `photo-t-499-0002.jpg` | T 499 0002.jpg | https://commons.wikimedia.org/wiki/File:T_499_0002.jpg | Plutowiki | CC0 | measured (P3): left side, roof line, low grilles |
| `photo-czech-raildays-2015-cd-759-kyklop-02.jpg` | Czech Raildays 2015, ČD 759 Kyklop (02).jpg | https://commons.wikimedia.org/wiki/File:Czech_Raildays_2015,_%C4%8CD_759_Kyklop_(02).jpg | Miďonek | CC BY-SA 3.0 | +X face and buffer beam |
| `photo-muzeum-cd-luzna-u-rakovnika-panoramio-8.jpg` | Muzeum ČD Lužná u Rakovníka - panoramio (8).jpg | https://commons.wikimedia.org/wiki/File:Muzeum_%C4%8CD_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_-_panoramio_(8).jpg | Jiří Bernard | CC BY-SA 3.0 | -X end, roof scoops, bogie |
| `photo-muzeum-cd-luzna-u-rakovnika-panoramio-124.jpg` | Muzeum ČD Lužná u Rakovníka - panoramio (124).jpg | https://commons.wikimedia.org/wiki/File:Muzeum_%C4%8CD_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_-_panoramio_(124).jpg | Jiří Bernard | CC BY-SA 3.0 | left side nearly square-on: paint, louvres, roof |
| `photo-czech-raildays-2015-cd-759-kyklop-05.jpg` | Czech Raildays 2015, ČD 759 Kyklop (05).jpg | https://commons.wikimedia.org/wiki/File:Czech_Raildays_2015,_%C4%8CD_759_Kyklop_(05).jpg | Miďonek | CC BY-SA 3.0 | -X face nearly head-on |
| `photo-czech-raildays-2015-cd-759-kyklop-07.jpg` | Czech Raildays 2015, ČD 759 Kyklop (07).jpg | https://commons.wikimedia.org/wiki/File:Czech_Raildays_2015,_%C4%8CD_759_Kyklop_(07).jpg | Miďonek | CC BY-SA 3.0 | -X face, windscreen and lamps |
