# LEO Express class 480

**Covers** - the LEO Express class 480 (Stadler FLIRT, five cars, 2012): what it is built on, its parameters, the figures and the photo measurements that matched it, its references and what still differs.
**Code** - `generator/leoExpress480.ts` (`LEO_EXPRESS_480_DESIGN`), `generator/leoExpressNose.ts`, `generator/leoExpressCar.ts`, `generator/leoExpressSkin.ts`, registered in `generator/czModern.ts`; `generator/shinkansen.ts` (`middleCarAt`, `rearEnd`); `assets/leo-express-480/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [netherlands-trains.md](netherlands-trains.md) (the NS FLIRT 3), [switzerland-trains.md](switzerland-trains.md) (the SBB FLIRT), [czech-emus.md](czech-emus.md)

## LEO Express 480 (`proc-vehicle-leo-express-480`)

- **Built on** the series kit (shinkansen.ts) with its own cab, sides and roof: `leoExpressNose.ts`
  (the long-distance crash front), `leoExpressCar.ts` (windows, paint, names, fairings, underframe),
  `leoExpressSkin.ts` (surfaces, paint laid on them, the lettering); only the bogies are the SBB FLIRT's
  (`sbbFlirtCar.ts`). The two liveries share one body (`leoSeries`).
- **Parameters**: `unit` `endCar` (the motor end car, default), `middleCar` (the second car, with its
  door), `train`; `cars` 3 .. 5 (default 4) with `train`; `livery` `gold` (Black and
  gold, 2012, default) and `orange` (Black and orange, the current brand). The middle car without doors
  appears only in the five-car train (`middleCarAt`); a lone middle car is the second car.
- **Figures** (de.wikipedia "Stadler FLIRT", cs.wikipedia "LEO Express", Railway Gazette 2012): five
  five-car units 480 001 - 005, 3 kV DC, 160 km/h, 2,000 kW (the motor bogie under each cab), 237
  seats (6 Premium, 19 Business, 212 Economy), four single-leaf doors a side, the third car without
  doors. No length or weight is published: the model is 107.6 m over the couplers (end cars 24.7 m
  from the coupler to the joint, intermediate cars 19.4 m), measured below; 2.88 m wide (the FLIRT
  160's), 4.09 m over the fairings, the Jacobs bogies' wheelbase 2.70 m (marked on the bogie frame);
  weights 52 / 33 t (an estimate, 170 t the unit).
- **The train** (`middleCarAt`, `rearEnd`): the Economy end car (a high window, a tall one, the door,
  four windows), the second car (four windows, a blank wall, the door, two windows), the middle car
  (eight windows, no door), the fourth car (the second turned), the Premium and Business end car (two
  high windows, the door, five windows), read from `photo-480-005-cz-le-vrbice.jpg` and
  `photo-vlak-leo-express-v-aktualnim-brandu-2.jpg`. Jacobs bogies under the four joints, the motor
  bogie 4.46 m behind the bumper. Four cars leave out the middle car, three the fourth.
- **Pantographs**: single arms over the two end cars' inner ends, the leading one raised; what stands
  over the joints beside the middle car are covers, not pantographs.
- **The face**, measured with cameras fitted to `photo-480-001-cerhenice1/2/3.jpg`, the Praha and the
  Ostrava photographs and checked by laying the model over them: the glass 1.0 m wide at its foot
  (2.20 m) and 1.76 m at its head (3.24 m) in its black surround, the frame in the livery's colour 0.2 m wide
  beside its foot and 0.35 m at its upper corners, running into the cap over the cab; the destination
  box standing out over the glass between two cheeks; the closed white lens with a headlight, a red
  lamp and the operator's name; the crease at 1.3 m, buffers, coupler pocket and plough under it. The
  tables of the curves stand in `leoExpressNose.ts`.
- **Roof**: fairings flush with the sides from 3.54 to 4.09 m hide the equipment in the well between
  them; behind the cab a smooth cover with two dark panes let into the fairing, on every car a grey
  air-conditioning case with a pale louvred panel and a field of slots beside it.
- **Car lengths**: a projective fit on `photo-480-001-sokolec.jpg` gave 24.36 m tip to joint and
  19.4 m a car, but its scale rested on an assumed length. The cameras above, scaled by the 2.70 m
  wheelbase, give about 19.6 - 20 m and 16.4 m, a unit of about 90 m. The model keeps 107.6 m; its
  windows behind the end door are spread over the longer rest.
- **Liveries**: `gold` - black, the frame, cap and sweep gold with a white line under it, the doors'
  gold foot, slanted "LEO" 0.57 m tall with a thin "EXPRESS" close behind, number 480 001-7; `orange` -
  black, the frame, cap and doors orange, "leo" over "express" with three dots and a bar toward the
  cab on the left side and toward the door on the right, where "express" runs on over the cab, number
  480 003-3.
- **Budget**: end car 15,666 triangles (gold) / 14,904 (orange), middle car 6,186; the distant model at
  most 100 a car, 500 the five-car train.

### What still differs

- The length (above); the top of the roof equipment is guessed from oblique photographs.
- The coupler is drawn bare, not in its grey cover; the small "powered by renfe" of some orange units,
  the route map and the window stickers are left out; the frosted windows are not told apart.
- The end car's distant model shows the gold band along the car but not the sweep.
