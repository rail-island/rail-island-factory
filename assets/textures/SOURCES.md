# Texture library

The photo sets every surface draws with (docs/models/surfaces.md): albedo (sRGB), OpenGL normal,
roughness and height maps at 512 x 512, fetched and resized by `pnpm exec tsx generator/fetchTextures.ts`.
The height map is Poly Haven's displacement map, high-passed to its local relief and histogram-equalized.
All are CC0 (public domain); no attribution is required, the slugs are recorded here.

| file | origin | author | licence | use |
|---|---|---|---|---|
| `asphalt_albedo.jpg`, `asphalt_normal.jpg`, `asphalt_rough.jpg`, `asphalt_height.jpg` | Poly Haven `aerial_asphalt_01` (https://polyhaven.com/a/aerial_asphalt_01), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | road carriageway, regional airport |
| `bigstone_albedo.jpg`, `bigstone_normal.jpg`, `bigstone_rough.jpg`, `bigstone_height.jpg` | Poly Haven `rocks_ground_06` (https://polyhaven.com/a/rocks_ground_06), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain STONE (cobblestone type) layer |
| `boulder_albedo.jpg`, `boulder_normal.jpg`, `boulder_rough.jpg`, `boulder_height.jpg` | Poly Haven `rock_boulder_dry` (https://polyhaven.com/a/rock_boulder_dry), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | the game's river boulders (rapid rocks) |
| `chippings_albedo.jpg`, `chippings_normal.jpg`, `chippings_rough.jpg`, `chippings_height.jpg` | Poly Haven `gravel_floor_02` (https://polyhaven.com/a/gravel_floor_02), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | road shoulder and tramway bed (loose crushed stone) |
| `clay_albedo.jpg`, `clay_normal.jpg`, `clay_rough.jpg`, `clay_height.jpg` | Poly Haven `red_laterite_soil_stones` (https://polyhaven.com/a/red_laterite_soil_stones), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | the game's red clay terrain (dry badlands ground, canyon floors) |
| `cobblestone_albedo.jpg`, `cobblestone_normal.jpg`, `cobblestone_rough.jpg`, `cobblestone_height.jpg` | Poly Haven `cobblestone_floor_04` (https://polyhaven.com/a/cobblestone_floor_04), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain WALL layer; stone arch bridge, tunnel portals, house plinths, paved roads |
| `concrete_albedo.jpg`, `concrete_normal.jpg`, `concrete_rough.jpg`, `concrete_height.jpg` | Poly Haven `concrete_floor_worn_001` (https://polyhaven.com/a/concrete_floor_worn_001), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain; bridge decks and piers, gallery, airport hub, wire footings, concrete sleepers, dams, road-station dressing |
| `field_albedo.jpg`, `field_normal.jpg`, `field_rough.jpg`, `field_height.jpg` | Poly Haven `farm_furrows` (https://polyhaven.com/a/farm_furrows), 1k JPG resized to 512 x 512 | Poly Haven (Amal Kumar) | CC0 | the game's field terrain (ploughed furrows a farm harvests) |
| `grass_albedo.jpg`, `grass_normal.jpg`, `grass_rough.jpg`, `grass_height.jpg` | Poly Haven `aerial_grass_rock` (https://polyhaven.com/a/aerial_grass_rock), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain (grass layer); airport grass field |
| `limestone_albedo.jpg`, `limestone_normal.jpg`, `limestone_rough.jpg`, `limestone_height.jpg` | Poly Haven `marble_cliff_01` (https://polyhaven.com/a/marble_cliff_01), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | the game's limestone terrain (light alpine rock) |
| `gravel_albedo.jpg`, `gravel_normal.jpg`, `gravel_rough.jpg`, `gravel_height.jpg` | Poly Haven `gravel_embedded_concrete` (https://polyhaven.com/a/gravel_embedded_concrete), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | track ballast, tram track bed |
| `ground_albedo.jpg`, `ground_normal.jpg`, `ground_rough.jpg`, `ground_height.jpg` | Poly Haven `aerial_ground_rock` (https://polyhaven.com/a/aerial_ground_rock), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `mud_albedo.jpg`, `mud_normal.jpg`, `mud_rough.jpg`, `mud_height.jpg` | Poly Haven `aerial_mud_1` (https://polyhaven.com/a/aerial_mud_1), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `pavement_albedo.jpg`, `pavement_normal.jpg`, `pavement_rough.jpg`, `pavement_height.jpg` | Poly Haven `floor_tiles_02` (https://polyhaven.com/a/floor_tiles_02), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain PAVEMENT layer; road shoulders and road-station islands |
| `rock_albedo.jpg`, `rock_normal.jpg`, `rock_rough.jpg`, `rock_height.jpg` | Poly Haven `rock_ground` (https://polyhaven.com/a/rock_ground), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `sand_albedo.jpg`, `sand_normal.jpg`, `sand_rough.jpg`, `sand_height.jpg` | Poly Haven `coast_sand_01` (https://polyhaven.com/a/coast_sand_01), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `sandstone_albedo.jpg`, `sandstone_normal.jpg`, `sandstone_rough.jpg`, `sandstone_height.jpg` | Poly Haven `rock_face_03` (https://polyhaven.com/a/rock_face_03), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | the game's sandstone terrain (table-mountain walls, canyon faces) |
| `slate_albedo.jpg`, `slate_normal.jpg`, `slate_rough.jpg`, `slate_height.jpg` | Poly Haven `dark_rock` (https://polyhaven.com/a/dark_rock), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `snow_albedo.jpg`, `snow_normal.jpg`, `snow_rough.jpg`, `snow_height.jpg` | Poly Haven `snow_field_aerial` (https://polyhaven.com/a/snow_field_aerial), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | terrain |
| `tundra_albedo.jpg`, `tundra_normal.jpg`, `tundra_rough.jpg`, `tundra_height.jpg` | Poly Haven `aerial_rocks_04` (https://polyhaven.com/a/aerial_rocks_04), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | the game's tundra terrain (moss and lichen over grey stone, cold ground below the snow) |
| `wall_albedo.jpg`, `wall_normal.jpg`, `wall_rough.jpg`, `wall_height.jpg` | Poly Haven `red_brick_03` (https://polyhaven.com/a/red_brick_03), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | brick arch bridge, road-station dressing (red brick) |
| `wood_albedo.jpg`, `wood_normal.jpg`, `wood_rough.jpg`, `wood_height.jpg` | Poly Haven `weathered_planks` (https://polyhaven.com/a/weathered_planks), 1k JPG resized to 512 x 512 | Poly Haven | CC0 | wooden sleepers and tram ties, timber trestle, road-station dressing |
