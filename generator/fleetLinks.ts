// The web links of the world fleet's models (docs/models/world-fleet.md, "Web links"),
// spread into MODEL_LINKS (linkTable.ts): each model's Wikipedia article and the Commons
// page of every photograph in its assets/<name>/SOURCES.md. No `node:` imports.

import type { ModelLink } from "./linkTable.ts";

/** Each fleet model's web links: its article first, then its photographs' Commons pages. */
export const FLEET_LINKS: Readonly<Record<string, readonly ModelLink[]>> = {
  "proc-vehicle-addis-ababa-lrt": [
    { title: "Wikipedia: Addis Ababa Light Rail", url: "https://en.wikipedia.org/wiki/Addis_Ababa_Light_Rail" },
    { title: "Wikimedia Commons: Addis Ababa Light Rail vehicle, March 2015.jpg", url: "https://commons.wikimedia.org/wiki/File:Addis_Ababa_Light_Rail_vehicle,_March_2015.jpg" },
  ],
  "proc-vehicle-adl-enviro200": [
    { title: "Wikipedia: Alexander Dennis Enviro200", url: "https://en.wikipedia.org/wiki/Alexander_Dennis_Enviro200" },
    { title: "Wikimedia Commons: Alexander Dennis Enviro 200 demonstrator.JPG", url: "https://commons.wikimedia.org/wiki/File:Alexander_Dennis_Enviro_200_demonstrator.JPG" },
    { title: "Wikimedia Commons: Enviro 200 rear.JPG", url: "https://commons.wikimedia.org/wiki/File:Enviro_200_rear.JPG" },
  ],
  "proc-vehicle-adl-enviro400": [
    { title: "Wikipedia: Alexander Dennis Enviro400", url: "https://en.wikipedia.org/wiki/Alexander_Dennis_Enviro400" },
    { title: "Wikimedia Commons: Stagecoach Yorkshire, Alexander Dennis Enviro400H (12164, YN62 BEY) (8665170139).jpg", url: "https://commons.wikimedia.org/wiki/File:Stagecoach_Yorkshire,_Alexander_Dennis_Enviro400H_(12164,_YN62_BEY)_(8665170139).jpg" },
    { title: "Wikimedia Commons: Alexander Dennis Enviro 400 (16302529900).jpg", url: "https://commons.wikimedia.org/wiki/File:Alexander_Dennis_Enviro_400_(16302529900).jpg" },
    { title: "Wikimedia Commons: LX12DGF-Ilford-P1630866.jpg", url: "https://commons.wikimedia.org/wiki/File:LX12DGF-Ilford-P1630866.jpg" },
    { title: "Wikimedia Commons: RouteBranded275-LX12DDN-Barkingside-P1410632 (36216312794).jpg", url: "https://commons.wikimedia.org/wiki/File:RouteBranded275-LX12DDN-Barkingside-P1410632_(36216312794).jpg" },
    { title: "Wikimedia Commons: RouteBranded275-LX12DDF-Barkingside-P1410649 (36863031946).jpg", url: "https://commons.wikimedia.org/wiki/File:RouteBranded275-LX12DDF-Barkingside-P1410649_(36863031946).jpg" },
    { title: "Wikimedia Commons: Stagecoach London 10123 LX12 DDV.jpg", url: "https://commons.wikimedia.org/wiki/File:Stagecoach_London_10123_LX12_DDV.jpg" },
    { title: "Wikimedia Commons: MX58 FUP Stagecoach Events (Manchester) Enviro 400. 19426 Olympic games vehicle. (7614912844).jpg", url: "https://commons.wikimedia.org/wiki/File:MX58_FUP_Stagecoach_Events_(Manchester)_Enviro_400._19426_Olympic_games_vehicle._(7614912844).jpg" },
    { title: "Wikimedia Commons: MX58 FUP Olympic Games Vehicle Stagecoach Events (Manchester) Enviro 400. 19428 (7614912678).jpg", url: "https://commons.wikimedia.org/wiki/File:MX58_FUP_Olympic_Games_Vehicle_Stagecoach_Events_(Manchester)_Enviro_400._19428_(7614912678).jpg" },
  ],
  "proc-vehicle-adl-enviro500": [
    { title: "Wikipedia: Alexander Dennis Enviro500", url: "https://en.wikipedia.org/wiki/Alexander_Dennis_Enviro500" },
    { title: "Wikimedia Commons: KMB LU3721 112.jpg", url: "https://commons.wikimedia.org/wiki/File:KMB_LU3721_112.jpg" },
    { title: "Wikimedia Commons: Open-top Enviro 500 in Washington DC.jpg", url: "https://commons.wikimedia.org/wiki/File:Open-top_Enviro_500_in_Washington_DC.jpg" },
  ],
  "proc-vehicle-aec-mammoth-major": [
    { title: "Wikimedia Commons: AEC Mammoth Major Tanker. - geograph.org.uk - 689148.jpg", url: "https://commons.wikimedia.org/wiki/File:AEC_Mammoth_Major_Tanker._-_geograph.org.uk_-_689148.jpg" },
  ],
  "proc-vehicle-aec-routemaster": [
    { title: "Wikipedia: AEC Routemaster", url: "https://en.wikipedia.org/wiki/AEC_Routemaster" },
    { title: "Wikimedia Commons: AEC Routemaster.JPG", url: "https://commons.wikimedia.org/wiki/File:AEC_Routemaster.JPG" },
    { title: "Wikimedia Commons: Arriva London (SP) Routemaster bus RM6 (VLT 6), route 159 second to last day.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_(SP)_Routemaster_bus_RM6_(VLT_6),_route_159_second_to_last_day.jpg" },
  ],
  "proc-vehicle-airbus-a220": [
    { title: "Wikipedia: Airbus A220", url: "https://en.wikipedia.org/wiki/Airbus_A220" },
    { title: "Wikimedia Commons: (SGP-Singapore) Air Niugini Airbus A220-300 P2-PGA @ Singapore Airshow 2026-02-07.jpg", url: "https://commons.wikimedia.org/wiki/File:(SGP-Singapore)_Air_Niugini_Airbus_A220-300_P2-PGA_@_Singapore_Airshow_2026-02-07.jpg" },
  ],
  "proc-vehicle-airbus-a300": [
    { title: "Wikipedia: Airbus A300", url: "https://en.wikipedia.org/wiki/Airbus_A300" },
    { title: "Wikimedia Commons: AIRBUS A 300 B (16428835251).jpg", url: "https://commons.wikimedia.org/wiki/File:AIRBUS_A_300_B_(16428835251).jpg" },
  ],
  "proc-vehicle-airbus-a310": [
    { title: "Wikipedia: Airbus A310", url: "https://en.wikipedia.org/wiki/Airbus_A310" },
    { title: "Wikimedia Commons: Airbus A310-300 Air Transat (TSC) C-GLAT - MSN 588 (9510329329).jpg", url: "https://commons.wikimedia.org/wiki/File:Airbus_A310-300_Air_Transat_(TSC)_C-GLAT_-_MSN_588_(9510329329).jpg" },
  ],
  "proc-vehicle-airbus-a320": [
    { title: "Wikipedia: Airbus A320 family", url: "https://en.wikipedia.org/wiki/Airbus_A320_family" },
    { title: "Wikimedia Commons: 14cd - Swissair Airbus A319-112; HB-IPY@ZRH;15.02.1998 (5424583398).jpg", url: "https://commons.wikimedia.org/wiki/File:14cd_-_Swissair_Airbus_A319-112;_HB-IPY@ZRH;15.02.1998_(5424583398).jpg" },
  ],
  "proc-vehicle-airbus-a320neo": [
    { title: "Wikipedia: Airbus A321neo", url: "https://en.wikipedia.org/wiki/Airbus_A321neo" },
    { title: "Wikimedia Commons: 20230602 B-324K at CGO 01.jpg", url: "https://commons.wikimedia.org/wiki/File:20230602_B-324K_at_CGO_01.jpg" },
    { title: "Wikimedia Commons: 4X-AGK Independence Day 09-05-2019b.jpg", url: "https://commons.wikimedia.org/wiki/File:4X-AGK_Independence_Day_09-05-2019b.jpg" },
  ],
  "proc-vehicle-airbus-a330": [
    { title: "Wikipedia: Airbus A330", url: "https://en.wikipedia.org/wiki/Airbus_A330" },
    { title: "Wikimedia Commons: 9K-APF Airbus A330-841 Kuwait Airways Frankfurt 22.6.22 (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:9K-APF_Airbus_A330-841_Kuwait_Airways_Frankfurt_22.6.22_(cropped).jpg" },
  ],
  "proc-vehicle-airbus-a340": [
    { title: "Wikipedia: Airbus A340", url: "https://en.wikipedia.org/wiki/Airbus_A340" },
    { title: "Wikimedia Commons: 18cg - Airlanka Airbus A340-311; 4R-ADA@FRA;01.04.1998 (5445375360).jpg", url: "https://commons.wikimedia.org/wiki/File:18cg_-_Airlanka_Airbus_A340-311;_4R-ADA@FRA;01.04.1998_(5445375360).jpg" },
    { title: "Wikimedia Commons: A- 340- 600 (5811453390).jpg", url: "https://commons.wikimedia.org/wiki/File:A-_340-_600_(5811453390).jpg" },
  ],
  "proc-vehicle-airbus-a350": [
    { title: "Wikipedia: Airbus A350", url: "https://en.wikipedia.org/wiki/Airbus_A350" },
    { title: "Wikimedia Commons: A350XWB-Demo.jpg", url: "https://commons.wikimedia.org/wiki/File:A350XWB-Demo.jpg" },
    { title: "Wikimedia Commons: A350 First Flight - Low pass 02.jpg", url: "https://commons.wikimedia.org/wiki/File:A350_First_Flight_-_Low_pass_02.jpg" },
  ],
  "proc-vehicle-airbus-beluga-xl": [
    { title: "Wikipedia: Airbus BelugaXL", url: "https://en.wikipedia.org/wiki/Airbus_BelugaXL" },
    { title: "Wikimedia Commons: Hamburg-Finkenwerder Airport Airbus Transport International Airbus A330-743L Beluga XL F-GXLH (DSC09365).jpg", url: "https://commons.wikimedia.org/wiki/File:Hamburg-Finkenwerder_Airport_Airbus_Transport_International_Airbus_A330-743L_Beluga_XL_F-GXLH_(DSC09365).jpg" },
  ],
  "proc-vehicle-airbus-h145": [
    { title: "Wikipedia: Eurocopter EC145", url: "https://en.wikipedia.org/wiki/Eurocopter_EC145" },
    { title: "Wikimedia Commons: 121st Medical Company fly UH-72A Lakota helicopters.jpg", url: "https://commons.wikimedia.org/wiki/File:121st_Medical_Company_fly_UH-72A_Lakota_helicopters.jpg" },
  ],
  "proc-vehicle-alexandria-double-deck": [
    { title: "Wikipedia: Trams in Alexandria", url: "https://en.wikipedia.org/wiki/Trams_in_Alexandria" },
    { title: "Wikimedia Commons: Alexandria, Egyiptom 1969. A Saad Zaghloul a Ramleh villamos-v\u00e9g\u00e1llom\u00e1s k\u00f6zel\u00e9ben. Fortepan 58104.jpg", url: "https://commons.wikimedia.org/wiki/File:Alexandria,_Egyiptom_1969._A_Saad_Zaghloul_a_Ramleh_villamos-v%C3%A9g%C3%A1llom%C3%A1s_k%C3%B6zel%C3%A9ben._Fortepan_58104.jpg" },
  ],
  "proc-vehicle-alstom-citadis": [
    { title: "Wikipedia: Citadis", url: "https://en.wikipedia.org/wiki/Citadis" },
    { title: "Wikimedia Commons: 15tenerife tram.jpg", url: "https://commons.wikimedia.org/wiki/File:15tenerife_tram.jpg" },
    { title: "Wikimedia Commons: Tramway-bordeaux-face-avant.jpg", url: "https://commons.wikimedia.org/wiki/File:Tramway-bordeaux-face-avant.jpg" },
    { title: "Wikimedia Commons: Citadis 402 Bordeaux 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Citadis_402_Bordeaux_1.jpg" },
    { title: "Wikimedia Commons: Alstom Citadis 402 Bordeaux.jpg", url: "https://commons.wikimedia.org/wiki/File:Alstom_Citadis_402_Bordeaux.jpg" },
    { title: "Wikimedia Commons: Citadis 402 LUAS green line.jpg", url: "https://commons.wikimedia.org/wiki/File:Citadis_402_LUAS_green_line.jpg" },
    { title: "Wikimedia Commons: Bordeaux tram on bridge.jpg", url: "https://commons.wikimedia.org/wiki/File:Bordeaux_tram_on_bridge.jpg" },
  ],
  "proc-vehicle-alstom-citadis-x05": [
    { title: "Wikipedia: Citadis", url: "https://en.wikipedia.org/wiki/Citadis" },
    { title: "Wikimedia Commons: Alstom Citadis X05 - 405.jpg", url: "https://commons.wikimedia.org/wiki/File:Alstom_Citadis_X05_-_405.jpg" },
  ],
  "proc-vehicle-alstom-tfs": [
    { title: "Wikimedia Commons: TFS 2042 - Grenoble (mai 2012).jpg", url: "https://commons.wikimedia.org/wiki/File:TFS_2042_-_Grenoble_(mai_2012).jpg" },
  ],
  "proc-vehicle-american-lafrance": [
    { title: "Wikimedia Commons: Glendale-American LaFrance - Foamite 700 Series-1954-2.jpg", url: "https://commons.wikimedia.org/wiki/File:Glendale-American_LaFrance_-_Foamite_700_Series-1954-2.jpg" },
  ],
  "proc-vehicle-amsterdam-9g": [
    { title: "Wikipedia: Trams in Amsterdam", url: "https://en.wikipedia.org/wiki/Trams_in_Amsterdam" },
    { title: "Wikimedia Commons: GVB 9G 790 (Amsterdam tram) at Rembrandtplein on route 14.jpg", url: "https://commons.wikimedia.org/wiki/File:GVB_9G_790_(Amsterdam_tram)_at_Rembrandtplein_on_route_14.jpg" },
  ],
  "proc-vehicle-antonov-an124": [
    { title: "Wikipedia: Antonov An-124 Ruslan", url: "https://en.wikipedia.org/wiki/Antonov_An-124_Ruslan" },
    { title: "Wikimedia Commons: AN124RampDown.JPG", url: "https://commons.wikimedia.org/wiki/File:AN124RampDown.JPG" },
  ],
  "proc-vehicle-antonov-an148": [
    { title: "Wikipedia: Antonov An-148", url: "https://en.wikipedia.org/wiki/Antonov_An-148" },
    { title: "Wikimedia Commons: Air Koryo Antonov An-148-100B.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Koryo_Antonov_An-148-100B.jpg" },
    { title: "Wikimedia Commons: An-158 UR-NTN (6086048444).jpg", url: "https://commons.wikimedia.org/wiki/File:An-158_UR-NTN_(6086048444).jpg" },
  ],
  "proc-vehicle-antonov-an2": [
    { title: "Wikipedia: Antonov An-2", url: "https://en.wikipedia.org/wiki/Antonov_An-2" },
    { title: "Wikimedia Commons: AN2 R.jpeg", url: "https://commons.wikimedia.org/wiki/File:AN2_R.jpeg" },
  ],
  "proc-vehicle-antonov-an225": [
    { title: "Wikipedia: Antonov An-225 Mriya", url: "https://en.wikipedia.org/wiki/Antonov_An-225_Mriya" },
    { title: "Wikimedia Commons: Antonov Design Bureau Antonov An-225 Mriya at Leipzig Halle (EDDP-LEJ).jpg", url: "https://commons.wikimedia.org/wiki/File:Antonov_Design_Bureau_Antonov_An-225_Mriya_at_Leipzig_Halle_(EDDP-LEJ).jpg" },
  ],
  "proc-vehicle-antonov-an24": [
    { title: "Wikipedia: Antonov An-24", url: "https://en.wikipedia.org/wiki/Antonov_An-24" },
    { title: "Wikimedia Commons: Antonov An-24.jpg", url: "https://commons.wikimedia.org/wiki/File:Antonov_An-24.jpg" },
  ],
  "proc-vehicle-ashok-leyland-captain": [
    { title: "Wikimedia Commons: Ashok Leyland Tipper Truck 726.jpg", url: "https://commons.wikimedia.org/wiki/File:Ashok_Leyland_Tipper_Truck_726.jpg" },
  ],
  "proc-vehicle-ashok-leyland-viking": [
    { title: "Wikipedia: Ashok Leyland Viking", url: "https://en.wikipedia.org/wiki/Ashok_Leyland_Viking" },
    { title: "Wikimedia Commons: MTC Bus 21G.JPG", url: "https://commons.wikimedia.org/wiki/File:MTC_Bus_21G.JPG" },
    { title: "Wikimedia Commons: City Bus Hyd.jpg", url: "https://commons.wikimedia.org/wiki/File:City_Bus_Hyd.jpg" },
  ],
  "proc-vehicle-atr-72": [
    { title: "Wikipedia: ATR 72", url: "https://en.wikipedia.org/wiki/ATR_72" },
    { title: "Wikimedia Commons: ATR 3.jpg", url: "https://commons.wikimedia.org/wiki/File:ATR_3.jpg" },
  ],
  "proc-vehicle-autocar-acx-refuse": [
    { title: "Wikimedia Commons: 15 Autocar (6037147668).jpg", url: "https://commons.wikimedia.org/wiki/File:15_Autocar_(6037147668).jpg" },
  ],
  "proc-vehicle-avia-a31": [
    { title: "Wikimedia Commons: Avia A31.JPG", url: "https://commons.wikimedia.org/wiki/File:Avia_A31.JPG" },
  ],
  "proc-vehicle-bac-111": [
    { title: "Wikipedia: BAC One-Eleven", url: "https://en.wikipedia.org/wiki/BAC_One-Eleven" },
    { title: "Wikimedia Commons: BAC 111-510ED 'G-AVMU' (24980480106).jpg", url: "https://commons.wikimedia.org/wiki/File:BAC_111-510ED_%27G-AVMU%27_(24980480106).jpg" },
  ],
  "proc-vehicle-bae-146": [
    { title: "Wikipedia: British Aerospace 146", url: "https://en.wikipedia.org/wiki/British_Aerospace_146" },
    { title: "Wikimedia Commons: Air tanker at Range Fire.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_tanker_at_Range_Fire.jpg" },
  ],
  "proc-vehicle-bedford-tk": [
    { title: "Wikipedia: Bedford TK", url: "https://en.wikipedia.org/wiki/Bedford_TK" },
    { title: "Wikimedia Commons: Bangladesh Police (DMP) Bedford TK wrecker. (31379671166).jpg", url: "https://commons.wikimedia.org/wiki/File:Bangladesh_Police_(DMP)_Bedford_TK_wrecker._(31379671166).jpg" },
  ],
  "proc-vehicle-beech-king-air": [
    { title: "Wikipedia: Beechcraft King Air", url: "https://en.wikipedia.org/wiki/Beechcraft_King_Air" },
    { title: "Wikimedia Commons: Be-e90-070323-a radecki-03.jpg", url: "https://commons.wikimedia.org/wiki/File:Be-e90-070323-a_radecki-03.jpg" },
  ],
  "proc-vehicle-belaz-75710": [
    { title: "Wikipedia: BelAZ 75710", url: "https://en.wikipedia.org/wiki/BelAZ_75710" },
    { title: "Wikimedia Commons: BelAZ 75710 5.png", url: "https://commons.wikimedia.org/wiki/File:BelAZ_75710_5.png" },
  ],
  "proc-vehicle-bell-206": [
    { title: "Wikipedia: Bell 206", url: "https://en.wikipedia.org/wiki/Bell_206" },
    { title: "Wikimedia Commons: A new looking AB206 at Farke airbase. (11278474235).jpg", url: "https://commons.wikimedia.org/wiki/File:A_new_looking_AB206_at_Farke_airbase._(11278474235).jpg" },
    { title: "Wikimedia Commons: Bell 206B Jet Ranger III at Filton Airfield 2006-06-10.jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B_Jet_Ranger_III_at_Filton_Airfield_2006-06-10.jpg" },
    { title: "Wikimedia Commons: Bell 206B Jetranger G-OCST (18829807001).jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B_Jetranger_G-OCST_(18829807001).jpg" },
    { title: "Wikimedia Commons: Bell 206B Jet Ranger SE-JKD (8362245848).jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B_Jet_Ranger_SE-JKD_(8362245848).jpg" },
    { title: "Wikimedia Commons: Bell 206A orthographical image.svg", url: "https://commons.wikimedia.org/wiki/File:Bell_206A_orthographical_image.svg" },
    { title: "Wikimedia Commons: LAPD Bell 206 Jetranger.jpg", url: "https://commons.wikimedia.org/wiki/File:LAPD_Bell_206_Jetranger.jpg" },
    { title: "Wikimedia Commons: Bell 206B JetRanger N503W FDK MD1.jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B_JetRanger_N503W_FDK_MD1.jpg" },
    { title: "Wikimedia Commons: Bell 206B JetRanger N503W FDK MD2.jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B_JetRanger_N503W_FDK_MD2.jpg" },
    { title: "Wikimedia Commons: G-DOFY Bell Jet Ranger 206 Helicopter (28970039001).jpg", url: "https://commons.wikimedia.org/wiki/File:G-DOFY_Bell_Jet_Ranger_206_Helicopter_(28970039001).jpg" },
    { title: "Wikimedia Commons: Bell 206B-3 JetRanger FrontL TAM 3Feb2010 (14443624498).jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_206B-3_JetRanger_FrontL_TAM_3Feb2010_(14443624498).jpg" },
    { title: "Wikimedia Commons: G-ONTV Bell Jet Ranger 206 Helicopter (26905333130).jpg", url: "https://commons.wikimedia.org/wiki/File:G-ONTV_Bell_Jet_Ranger_206_Helicopter_(26905333130).jpg" },
  ],
  "proc-vehicle-bell-b60e": [
    { title: "Wikimedia Commons: Bell B25D articulated dump truck (21167094964).jpg", url: "https://commons.wikimedia.org/wiki/File:Bell_B25D_articulated_dump_truck_(21167094964).jpg" },
  ],
  "proc-vehicle-berliet-t100": [
    { title: "Wikipedia: Berliet T100", url: "https://en.wikipedia.org/wiki/Berliet_T100" },
    { title: "Wikimedia Commons: Berliet T100 (vue avant gauche) - Fondation Marius Berliet, octobre 2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Berliet_T100_(vue_avant_gauche)_-_Fondation_Marius_Berliet,_octobre_2018.jpg" },
  ],
  "proc-vehicle-berlin-flexity": [
    { title: "Wikipedia: Flexity Berlin", url: "https://en.wikipedia.org/wiki/Flexity_Berlin" },
    { title: "Wikimedia Commons: Bombardier Flexity Berlin.jpg", url: "https://commons.wikimedia.org/wiki/File:Bombardier_Flexity_Berlin.jpg" },
  ],
  "proc-vehicle-birney-safety-car": [
    { title: "Wikipedia: Birney", url: "https://en.wikipedia.org/wiki/Birney" },
    { title: "Wikimedia Commons: Fort Collins streetcar 21 at City Park (1987).jpg", url: "https://commons.wikimedia.org/wiki/File:Fort_Collins_streetcar_21_at_City_Park_(1987).jpg" },
  ],
  "proc-vehicle-blackpool-balloon": [
    { title: "Wikimedia Commons: Blackpool tram 726 Balloon car.jpg", url: "https://commons.wikimedia.org/wiki/File:Blackpool_tram_726_Balloon_car.jpg" },
    { title: "Wikimedia Commons: BLACKPOOL TRAMWAYS BALLOON TRAM AT FLEETWOOD JULY 2012 (7581594908).jpg", url: "https://commons.wikimedia.org/wiki/File:BLACKPOOL_TRAMWAYS_BALLOON_TRAM_AT_FLEETWOOD_JULY_2012_(7581594908).jpg" },
    { title: "Wikimedia Commons: Blackpool Transport 717 (Phillp R Thorpe) (9127559828).jpg", url: "https://commons.wikimedia.org/wiki/File:Blackpool_Transport_717_(Phillp_R_Thorpe)_(9127559828).jpg" },
    { title: "Wikimedia Commons: Blackpool tram '717' 0910.jpg", url: "https://commons.wikimedia.org/wiki/File:Blackpool_tram_%27717%27_0910.jpg" },
    { title: "Wikimedia Commons: Balloon Tram \"Walter Luff\" on Blackpool Promenade - geograph.org.uk - 6920548.jpg", url: "https://commons.wikimedia.org/wiki/File:Balloon_Tram_%22Walter_Luff%22_on_Blackpool_Promenade_-_geograph.org.uk_-_6920548.jpg" },
    { title: "Wikimedia Commons: Blackpool - 717 - 49005730696.jpg", url: "https://commons.wikimedia.org/wiki/File:Blackpool_-_717_-_49005730696.jpg" },
  ],
  "proc-vehicle-blackpool-flexity": [
    { title: "Wikipedia: Flexity 2", url: "https://en.wikipedia.org/wiki/Flexity_2" },
    { title: "Wikimedia Commons: Blackpool Transport 003 (9126084712).jpg", url: "https://commons.wikimedia.org/wiki/File:Blackpool_Transport_003_(9126084712).jpg" },
    { title: "Wikimedia Commons: Evergem tram 2017 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Evergem_tram_2017_02.jpg" },
  ],
  "proc-vehicle-blue-bird-vision": [
    { title: "Wikipedia: Blue Bird Vision", url: "https://en.wikipedia.org/wiki/Blue_Bird_Vision" },
    { title: "Wikimedia Commons: 2008 blue bird vision.jpg", url: "https://commons.wikimedia.org/wiki/File:2008_blue_bird_vision.jpg" },
    { title: "Wikimedia Commons: 2020 Blue Bird Vision 142.jpg", url: "https://commons.wikimedia.org/wiki/File:2020_Blue_Bird_Vision_142.jpg" },
    { title: "Wikimedia Commons: Back of Blue Bird Vision School Bus BGCS26.jpg", url: "https://commons.wikimedia.org/wiki/File:Back_of_Blue_Bird_Vision_School_Bus_BGCS26.jpg" },
    { title: "Wikimedia Commons: 2020 Blue Bird Vision, front left, 11-07-2026.jpg", url: "https://commons.wikimedia.org/wiki/File:2020_Blue_Bird_Vision,_front_left,_11-07-2026.jpg" },
    { title: "Wikimedia Commons: 2022-2024 BlueBird Vision.jpg", url: "https://commons.wikimedia.org/wiki/File:2022-2024_BlueBird_Vision.jpg" },
  ],
  "proc-vehicle-bn-islander": [
    { title: "Wikipedia: Britten-Norman BN-2 Islander", url: "https://en.wikipedia.org/wiki/Britten-Norman_BN-2_Islander" },
    { title: "Wikimedia Commons: 2006-05-25-172629 Iceland H\u00f3lmahverfi.jpg", url: "https://commons.wikimedia.org/wiki/File:2006-05-25-172629_Iceland_H%C3%B3lmahverfi.jpg" },
  ],
  "proc-vehicle-boeing-314": [
    { title: "Wikipedia: Boeing 314 Clipper", url: "https://en.wikipedia.org/wiki/Boeing_314_Clipper" },
    { title: "Wikimedia Commons: BOAC Boeing Model 314A Clipper on Lagos Lagoon.jpg", url: "https://commons.wikimedia.org/wiki/File:BOAC_Boeing_Model_314A_Clipper_on_Lagos_Lagoon.jpg" },
  ],
  "proc-vehicle-boeing-377": [
    { title: "Wikipedia: Boeing 377 Stratocruiser", url: "https://en.wikipedia.org/wiki/Boeing_377_Stratocruiser" },
    { title: "Wikimedia Commons: 377Transocean (4477474530).jpg", url: "https://commons.wikimedia.org/wiki/File:377Transocean_(4477474530).jpg" },
  ],
  "proc-vehicle-boeing-707": [
    { title: "Wikipedia: Boeing 707", url: "https://en.wikipedia.org/wiki/Boeing_707" },
    { title: "Wikimedia Commons: 1959 Pan America Boeing 707(1).jpg", url: "https://commons.wikimedia.org/wiki/File:1959_Pan_America_Boeing_707(1).jpg" },
    { title: "Wikimedia Commons: 1959 Pan America Boeing 707(3).jpg", url: "https://commons.wikimedia.org/wiki/File:1959_Pan_America_Boeing_707(3).jpg" },
  ],
  "proc-vehicle-boeing-727": [
    { title: "Wikipedia: Boeing 727", url: "https://en.wikipedia.org/wiki/Boeing_727" },
    { title: "Wikimedia Commons: 11gg - Northwest Airlines Boeing 727-251; N203US@FLL;30.01.1998 (8064695962).jpg", url: "https://commons.wikimedia.org/wiki/File:11gg_-_Northwest_Airlines_Boeing_727-251;_N203US@FLL;30.01.1998_(8064695962).jpg" },
    { title: "Wikimedia Commons: AeroSur Boeing 727 Tail (7375662050).jpg", url: "https://commons.wikimedia.org/wiki/File:AeroSur_Boeing_727_Tail_(7375662050).jpg" },
  ],
  "proc-vehicle-boeing-737-200": [
    { title: "Wikipedia: Boeing 737", url: "https://en.wikipedia.org/wiki/Boeing_737" },
    { title: "Wikimedia Commons: 2011-05-19-flughafen-erfurt-by-RalfR-43 737 Air Berlin.jpg", url: "https://commons.wikimedia.org/wiki/File:2011-05-19-flughafen-erfurt-by-RalfR-43_737_Air_Berlin.jpg" },
  ],
  "proc-vehicle-boeing-737-max": [
    { title: "Wikipedia: Boeing 737 MAX", url: "https://en.wikipedia.org/wiki/Boeing_737_MAX" },
    { title: "Wikimedia Commons: 02142019 GOL B738M PR-XMA KMIA NASEDIT (33286349418).jpg", url: "https://commons.wikimedia.org/wiki/File:02142019_GOL_B738M_PR-XMA_KMIA_NASEDIT_(33286349418).jpg" },
    { title: "Wikimedia Commons: 737 MAX 10 Roll Out (Nov 2019) - 003.jpg", url: "https://commons.wikimedia.org/wiki/File:737_MAX_10_Roll_Out_(Nov_2019)_-_003.jpg" },
  ],
  "proc-vehicle-boeing-747-8": [
    { title: "Wikipedia: Boeing 747-8", url: "https://en.wikipedia.org/wiki/Boeing_747-8" },
    { title: "Wikimedia Commons: 747-8I (N6067E) takeoff.jpg", url: "https://commons.wikimedia.org/wiki/File:747-8I_(N6067E)_takeoff.jpg" },
  ],
  "proc-vehicle-boeing-757": [
    { title: "Wikipedia: Boeing 757", url: "https://en.wikipedia.org/wiki/Boeing_757" },
    { title: "Wikimedia Commons: Air Force Boeing 757 in Pegasus Field Antarctica.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Force_Boeing_757_in_Pegasus_Field_Antarctica.jpg" },
    { title: "Wikimedia Commons: Boeing 757-236 G-BNSF Air Europe Newcastle Airport.jpg", url: "https://commons.wikimedia.org/wiki/File:Boeing_757-236_G-BNSF_Air_Europe_Newcastle_Airport.jpg" },
  ],
  "proc-vehicle-boeing-767": [
    { title: "Wikipedia: Boeing 767", url: "https://en.wikipedia.org/wiki/Boeing_767" },
    { title: "Wikimedia Commons: 19-46063 Boeing KC-46A Pegasus USAF RAF Fairford 18.7.22 (52516305561).jpg", url: "https://commons.wikimedia.org/wiki/File:19-46063_Boeing_KC-46A_Pegasus_USAF_RAF_Fairford_18.7.22_(52516305561).jpg" },
    { title: "Wikimedia Commons: Air Canada 767 C-GAUN Gimli Glider.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Canada_767_C-GAUN_Gimli_Glider.jpg" },
  ],
  "proc-vehicle-boeing-777": [
    { title: "Wikipedia: Boeing 777", url: "https://en.wikipedia.org/wiki/Boeing_777" },
    { title: "Wikimedia Commons: 20251024 Boeing 777-36NER(SF) of Kalitta Air (N778CK) on final approach at HKG.jpg", url: "https://commons.wikimedia.org/wiki/File:20251024_Boeing_777-36NER(SF)_of_Kalitta_Air_(N778CK)_on_final_approach_at_HKG.jpg" },
  ],
  "proc-vehicle-boeing-787": [
    { title: "Wikipedia: Boeing 787 Dreamliner", url: "https://en.wikipedia.org/wiki/Boeing_787_Dreamliner" },
    { title: "Wikimedia Commons: Boeing 787 N1015B ANA Airlines (27611880663) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Boeing_787_N1015B_ANA_Airlines_(27611880663)_(cropped).jpg" },
  ],
  "proc-vehicle-boeing-dreamlifter": [
    { title: "Wikipedia: Boeing Dreamlifter", url: "https://en.wikipedia.org/wiki/Boeing_Dreamlifter" },
    { title: "Wikimedia Commons: Boeing, N780BA, B747-409(LCF) Dreamlifter - PAE (19833251496).jpg", url: "https://commons.wikimedia.org/wiki/File:Boeing,_N780BA,_B747-409(LCF)_Dreamlifter_-_PAE_(19833251496).jpg" },
  ],
  "proc-vehicle-bombardier-crj200": [
    { title: "Wikipedia: Bombardier CRJ100/200", url: "https://en.wikipedia.org/wiki/Bombardier_CRJ100%2F200" },
    { title: "Wikimedia Commons: American Eagle operated by SkyWest CRJ-200 (N955SW) (13641859024).jpg", url: "https://commons.wikimedia.org/wiki/File:American_Eagle_operated_by_SkyWest_CRJ-200_(N955SW)_(13641859024).jpg" },
    { title: "Wikimedia Commons: Bombardier CRJ-100 Lufthansa D-ACJJ - MSN 7298 - Now in UTair fleet as VQ-BGU (3238726666).jpg", url: "https://commons.wikimedia.org/wiki/File:Bombardier_CRJ-100_Lufthansa_D-ACJJ_-_MSN_7298_-_Now_in_UTair_fleet_as_VQ-BGU_(3238726666).jpg" },
  ],
  "proc-vehicle-bombardier-crj900": [
    { title: "Wikipedia: Bombardier CRJ700 series", url: "https://en.wikipedia.org/wiki/Bombardier_CRJ700_series" },
    { title: "Wikimedia Commons: AC Jazz CRJ705 YQR.jpg", url: "https://commons.wikimedia.org/wiki/File:AC_Jazz_CRJ705_YQR.jpg" },
  ],
  "proc-vehicle-bombardier-global": [
    { title: "Wikipedia: Bombardier Global 7500", url: "https://en.wikipedia.org/wiki/Bombardier_Global_7500" },
    { title: "Wikimedia Commons: Bd700 (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Bd700_(cropped).jpg" },
  ],
  "proc-vehicle-boston-type-8": [
    { title: "Wikimedia Commons: MBTA Green Line Type 8 in poor condition behind Riverside Carhouse June 2025.jpg", url: "https://commons.wikimedia.org/wiki/File:MBTA_Green_Line_Type_8_in_poor_condition_behind_Riverside_Carhouse_June_2025.jpg" },
  ],
  "proc-vehicle-bristol-lodekka": [
    { title: "Wikipedia: Bristol Lodekka", url: "https://en.wikipedia.org/wiki/Bristol_Lodekka" },
    { title: "Wikimedia Commons: Lodekka Double Decker Dress Shop.jpg", url: "https://commons.wikimedia.org/wiki/File:Lodekka_Double_Decker_Dress_Shop.jpg" },
    { title: "Wikimedia Commons: Bristol Omnibus bus 7283 (HHY 186D), 2012 Bristol Vintage Bus Group open day (2) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Bristol_Omnibus_bus_7283_(HHY_186D),_2012_Bristol_Vintage_Bus_Group_open_day_(2)_(cropped).jpg" },
    { title: "Wikimedia Commons: Bristol Lodekka (7325991290).jpg", url: "https://commons.wikimedia.org/wiki/File:Bristol_Lodekka_(7325991290).jpg" },
    { title: "Wikimedia Commons: Double-decker, \u017dijeme Lond\u00fdnem, Brno (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Double-decker,_%C5%BDijeme_Lond%C3%BDnem,_Brno_(2).jpg" },
    { title: "Wikimedia Commons: Double-decker, \u017dijeme Lond\u00fdnem, Brno (5).jpg", url: "https://commons.wikimedia.org/wiki/File:Double-decker,_%C5%BDijeme_Lond%C3%BDnem,_Brno_(5).jpg" },
    { title: "Wikimedia Commons: Double-decker, \u017dijeme Lond\u00fdnem, Brno (6).jpg", url: "https://commons.wikimedia.org/wiki/File:Double-decker,_%C5%BDijeme_Lond%C3%BDnem,_Brno_(6).jpg" },
  ],
  "proc-vehicle-brookville-liberty": [
    { title: "Wikipedia: Brookville Liberty Modern Streetcar", url: "https://en.wikipedia.org/wiki/Brookville_Liberty_Modern_Streetcar" },
    { title: "Wikimedia Commons: Brookville-built car 201804 of OKC Streetcar on 4th St east of Robinson Ave (2021).jpg", url: "https://commons.wikimedia.org/wiki/File:Brookville-built_car_201804_of_OKC_Streetcar_on_4th_St_east_of_Robinson_Ave_(2021).jpg" },
  ],
  "proc-vehicle-brussels-pcc": [
    { title: "Wikipedia: Trams in Brussels", url: "https://en.wikipedia.org/wiki/Trams_in_Brussels" },
    { title: "Wikimedia Commons: L83 PCC7912 Berchem-Shopping.jpg", url: "https://commons.wikimedia.org/wiki/File:L83_PCC7912_Berchem-Shopping.jpg" },
  ],
  "proc-vehicle-bucharest-v3a": [
    { title: "Wikimedia Commons: Tramvai in Bucuresti - panoramio.jpg", url: "https://commons.wikimedia.org/wiki/File:Tramvai_in_Bucuresti_-_panoramio.jpg" },
  ],
  "proc-vehicle-budapest-ganz-uv": [
    { title: "Wikipedia: Ganz UV", url: "https://en.wikipedia.org/wiki/Ganz_UV" },
    { title: "Wikimedia Commons: Lijn47UVwagn.jpg", url: "https://commons.wikimedia.org/wiki/File:Lijn47UVwagn.jpg" },
  ],
  "proc-vehicle-buenos-aires-colectivo": [
    { title: "Wikipedia: Colectivo", url: "https://en.wikipedia.org/wiki/Colectivo" },
    { title: "Wikimedia Commons: Buenos Aires - Colectivo 194 - 120227 142641.jpg", url: "https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Colectivo_194_-_120227_142641.jpg" },
    { title: "Wikimedia Commons: Buenos Aires - Colectivo L\u00ednea 26 - 20130313 124442.jpg", url: "https://commons.wikimedia.org/wiki/File:Buenos_Aires_-_Colectivo_L%C3%ADnea_26_-_20130313_124442.jpg" },
  ],
  "proc-vehicle-buenos-aires-premetro": [
    { title: "Wikipedia: Premetro (Buenos Aires)", url: "https://en.wikipedia.org/wiki/Premetro_(Buenos_Aires)" },
    { title: "Wikimedia Commons: Estaci\u00f3n General Savio (2).JPG", url: "https://commons.wikimedia.org/wiki/File:Estaci%C3%B3n_General_Savio_(2).JPG" },
  ],
  "proc-vehicle-bussing-d2u": [
    { title: "Wikimedia Commons: B\u00fcssing D2U 64 1629 001.jpg", url: "https://commons.wikimedia.org/wiki/File:B%C3%BCssing_D2U_64_1629_001.jpg" },
    { title: "Wikimedia Commons: B\u00fcssing D2U 64 1629 002.jpg", url: "https://commons.wikimedia.org/wiki/File:B%C3%BCssing_D2U_64_1629_002.jpg" },
    { title: "Wikimedia Commons: B\u00fcssing D2U 64 1629 003.jpg", url: "https://commons.wikimedia.org/wiki/File:B%C3%BCssing_D2U_64_1629_003.jpg" },
    { title: "Wikimedia Commons: B\u00fcssing D2U Dinklage.jpg", url: "https://commons.wikimedia.org/wiki/File:B%C3%BCssing_D2U_Dinklage.jpg" },
  ],
  "proc-vehicle-byd-k9": [
    { title: "Wikipedia: BYD K series", url: "https://en.wikipedia.org/wiki/BYD_K_series" },
    { title: "Wikimedia Commons: BYD K9 Gemilang, SBS Transit.jpg", url: "https://commons.wikimedia.org/wiki/File:BYD_K9_Gemilang,_SBS_Transit.jpg" },
    { title: "Wikimedia Commons: Keolis Syntus RRReis BYD K9UB 2098 06-10-2022.jpg", url: "https://commons.wikimedia.org/wiki/File:Keolis_Syntus_RRReis_BYD_K9UB_2098_06-10-2022.jpg" },
  ],
  "proc-vehicle-cable-car-dunedin": [
    { title: "Wikipedia: Cable car (railway)", url: "https://en.wikipedia.org/wiki/Cable_car_(railway)" },
    { title: "Wikimedia Commons: Falcon Street steps.jpg", url: "https://commons.wikimedia.org/wiki/File:Falcon_Street_steps.jpg" },
  ],
  "proc-vehicle-caf-urbos": [
    { title: "Wikipedia: CAF Urbos", url: "https://en.wikipedia.org/wiki/CAF_Urbos" },
    { title: "Wikimedia Commons: 19-es villamos (2205).jpg", url: "https://commons.wikimedia.org/wiki/File:19-es_villamos_(2205).jpg" },
  ],
  "proc-vehicle-cairo-cta-bus": [
    { title: "Wikimedia Commons: Cairo bus.jpg", url: "https://commons.wikimedia.org/wiki/File:Cairo_bus.jpg" },
  ],
  "proc-vehicle-canadair-cl415": [
    { title: "Wikipedia: Canadair CL-415", url: "https://en.wikipedia.org/wiki/Canadair_CL-415" },
    { title: "Wikimedia Commons: Bombardier-415 (cropped).JPG", url: "https://commons.wikimedia.org/wiki/File:Bombardier-415_(cropped).JPG" },
  ],
  "proc-vehicle-caravelle": [
    { title: "Wikipedia: Sud Aviation Caravelle", url: "https://en.wikipedia.org/wiki/Sud_Aviation_Caravelle" },
    { title: "Wikimedia Commons: Aero Jet Caravelle; HB-ICJ@ZRH;11.08.1994 (4848256908).jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_Jet_Caravelle;_HB-ICJ@ZRH;11.08.1994_(4848256908).jpg" },
  ],
  "proc-vehicle-cat-797": [
    { title: "Wikipedia: Caterpillar 797", url: "https://en.wikipedia.org/wiki/Caterpillar_797" },
    { title: "Wikimedia Commons: Caterpillar-797-haul-truck-the-big-mining-truck.jpg", url: "https://commons.wikimedia.org/wiki/File:Caterpillar-797-haul-truck-the-big-mining-truck.jpg" },
  ],
  "proc-vehicle-cessna-172": [
    { title: "Wikipedia: Cessna 172", url: "https://en.wikipedia.org/wiki/Cessna_172" },
    { title: "Wikimedia Commons: 1963-Cessna-172D.jpg", url: "https://commons.wikimedia.org/wiki/File:1963-Cessna-172D.jpg" },
  ],
  "proc-vehicle-cessna-caravan": [
    { title: "Wikipedia: Cessna 208 Caravan", url: "https://en.wikipedia.org/wiki/Cessna_208_Caravan" },
    { title: "Wikimedia Commons: 101108-A-5370B-002 AC-208 Hellfire launch (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:101108-A-5370B-002_AC-208_Hellfire_launch_(cropped).jpg" },
  ],
  "proc-vehicle-chausson-aph": [
    { title: "Wikimedia Commons: Chausson APH-1 - SGTE.jpg", url: "https://commons.wikimedia.org/wiki/File:Chausson_APH-1_-_SGTE.jpg" },
  ],
  "proc-vehicle-chicken-bus": [
    { title: "Wikipedia: Bus transport in Central America", url: "https://en.wikipedia.org/wiki/Bus_transport_in_Central_America" },
    { title: "Wikimedia Commons: Colorful Buses in Antigua Guatemala, 2020.jpg", url: "https://commons.wikimedia.org/wiki/File:Colorful_Buses_in_Antigua_Guatemala,_2020.jpg" },
  ],
  "proc-vehicle-christchurch-boon": [
    { title: "Wikipedia: Christchurch tramway system", url: "https://en.wikipedia.org/wiki/Christchurch_tramway_system" },
    { title: "Wikimedia Commons: Christchurch Tram.jpg", url: "https://commons.wikimedia.org/wiki/File:Christchurch_Tram.jpg" },
  ],
  "proc-vehicle-citroen-h-van": [
    { title: "Wikipedia: Citro\u00ebn H Van", url: "https://en.wikipedia.org/wiki/Citro%C3%ABn_H_Van" },
    { title: "Wikimedia Commons: CitroenHYInt.jpg", url: "https://commons.wikimedia.org/wiki/File:CitroenHYInt.jpg" },
    { title: "Wikimedia Commons: Citro\u00ebn Typ H 1981 grey vl TCE.jpg", url: "https://commons.wikimedia.org/wiki/File:Citro%C3%ABn_Typ_H_1981_grey_vl_TCE.jpg" },
    { title: "Wikimedia Commons: Citro\u00ebn HY72 (1973) - Flickr - FaceMePLS.jpg", url: "https://commons.wikimedia.org/wiki/File:Citro%C3%ABn_HY72_(1973)_-_Flickr_-_FaceMePLS.jpg" },
    { title: "Wikimedia Commons: Citroen H Van 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Citroen_H_Van_2.jpg" },
    { title: "Wikimedia Commons: Citroen H Van 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Citroen_H_Van_1.jpg" },
    { title: "Wikimedia Commons: 20120701 Citro\u00ebn HY trasera.jpg", url: "https://commons.wikimedia.org/wiki/File:20120701_Citro%C3%ABn_HY_trasera.jpg" },
    { title: "Wikimedia Commons: Citroen H van Eurotunnel.jpg", url: "https://commons.wikimedia.org/wiki/File:Citroen_H_van_Eurotunnel.jpg" },
    { title: "Wikimedia Commons: Citroen HY 3 von hinten (fcm).jpg", url: "https://commons.wikimedia.org/wiki/File:Citroen_HY_3_von_hinten_(fcm).jpg" },
    { title: "Wikimedia Commons: 1973 CITROEN H78 HY78, pic3.JPG", url: "https://commons.wikimedia.org/wiki/File:1973_CITROEN_H78_HY78,_pic3.JPG" },
    { title: "Wikimedia Commons: 1973 CITROEN H78 HY78, pic5.JPG", url: "https://commons.wikimedia.org/wiki/File:1973_CITROEN_H78_HY78,_pic5.JPG" },
    { title: "Wikimedia Commons: 1973 CITROEN H78 HY78, pic9.JPG", url: "https://commons.wikimedia.org/wiki/File:1973_CITROEN_H78_HY78,_pic9.JPG" },
  ],
  "proc-vehicle-cobus-3000": [
    { title: "Wikipedia: Cobus Industries", url: "https://en.wikipedia.org/wiki/Cobus_Industries" },
    { title: "Wikimedia Commons: TXL Cobus 2700.jpg", url: "https://commons.wikimedia.org/wiki/File:TXL_Cobus_2700.jpg" },
  ],
  "proc-vehicle-comac-arj21": [
    { title: "Wikipedia: Comac C909", url: "https://en.wikipedia.org/wiki/Comac_C909" },
    { title: "Wikimedia Commons: (SGP-Singapore) Air Central Comac ARJ21-700P2F B-3388 @ Singapore Airshow 2024-02-25.jpg", url: "https://commons.wikimedia.org/wiki/File:(SGP-Singapore)_Air_Central_Comac_ARJ21-700P2F_B-3388_@_Singapore_Airshow_2024-02-25.jpg" },
  ],
  "proc-vehicle-comac-c919": [
    { title: "Wikipedia: Comac C919", url: "https://en.wikipedia.org/wiki/Comac_C919" },
    { title: "Wikimedia Commons: (SGP-Singapore) China Eastern Airlines Comac C919-100ER B-919A @ Singapore Airshow 2024-02-25 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:(SGP-Singapore)_China_Eastern_Airlines_Comac_C919-100ER_B-919A_@_Singapore_Airshow_2024-02-25_(2).jpg" },
  ],
  "proc-vehicle-concorde": [
    { title: "Wikipedia: Concorde", url: "https://en.wikipedia.org/wiki/Concorde" },
    { title: "Wikimedia Commons: 02.03.69 1er vol de Concorde (1969) - 53Fi1931 - cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:02.03.69_1er_vol_de_Concorde_(1969)_-_53Fi1931_-_cropped.jpg" },
    { title: "Wikimedia Commons: British Airways Concorde G-BOAC 03.jpg", url: "https://commons.wikimedia.org/wiki/File:British_Airways_Concorde_G-BOAC_03.jpg" },
    { title: "Wikimedia Commons: Concorde G-BOAB at Heathrow.jpg", url: "https://commons.wikimedia.org/wiki/File:Concorde_G-BOAB_at_Heathrow.jpg" },
    { title: "Wikimedia Commons: Concorde Ramp.jpg", url: "https://commons.wikimedia.org/wiki/File:Concorde_Ramp.jpg" },
    { title: "Wikimedia Commons: Concorde.highup.arp.750pix.jpg", url: "https://commons.wikimedia.org/wiki/File:Concorde.highup.arp.750pix.jpg" },
    { title: "Wikimedia Commons: Sinsheim Auto & Technik Museum.jpg", url: "https://commons.wikimedia.org/wiki/File:Sinsheim_Auto_%26_Technik_Museum.jpg" },
    { title: "Wikimedia Commons: ConcordeBG.jpg", url: "https://commons.wikimedia.org/wiki/File:ConcordeBG.jpg" },
    { title: "Wikimedia Commons: Air France Concorde; F-BVFF@GVA;09.09.1995 (6083478845).jpg", url: "https://commons.wikimedia.org/wiki/File:Air_France_Concorde;_F-BVFF@GVA;09.09.1995_(6083478845).jpg" },
    { title: "Wikimedia Commons: 215ey - Air France Concorde; F-BVFB@CDG;19.03.2003 (4708436781).jpg", url: "https://commons.wikimedia.org/wiki/File:215ey_-_Air_France_Concorde;_F-BVFB@CDG;19.03.2003_(4708436781).jpg" },
  ],
  "proc-vehicle-convair-880": [
    { title: "Wikipedia: Convair 880", url: "https://en.wikipedia.org/wiki/Convair_880" },
    { title: "Wikimedia Commons: Air-to-air with a Convair 880.jpg", url: "https://commons.wikimedia.org/wiki/File:Air-to-air_with_a_Convair_880.jpg" },
  ],
  "proc-vehicle-croydon-cr4000": [
    { title: "Wikipedia: Bombardier CR4000", url: "https://en.wikipedia.org/wiki/Bombardier_CR4000" },
    { title: "Wikimedia Commons: Dashing Through the Snow (crop)- geograph.org.uk - 1624272.jpg", url: "https://commons.wikimedia.org/wiki/File:Dashing_Through_the_Snow_(crop)-_geograph.org.uk_-_1624272.jpg" },
    { title: "Wikimedia Commons: Gravel Hill tram stop - geograph.org.uk - 825646.jpg", url: "https://commons.wikimedia.org/wiki/File:Gravel_Hill_tram_stop_-_geograph.org.uk_-_825646.jpg" },
  ],
  "proc-vehicle-csepel-d450": [
    { title: "Wikimedia Commons: Budapesti Ipari V\u00e1s\u00e1r. Csepel D-450 t\u00edpus\u00fa nyergesvontat\u00f3. Fortepan 77108.jpg", url: "https://commons.wikimedia.org/wiki/File:Budapesti_Ipari_V%C3%A1s%C3%A1r._Csepel_D-450_t%C3%ADpus%C3%BA_nyergesvontat%C3%B3._Fortepan_77108.jpg" },
  ],
  "proc-vehicle-curitiba-biarticulado": [
    { title: "Wikipedia: Rede Integrada de Transporte", url: "https://en.wikipedia.org/wiki/Rede_Integrada_de_Transporte" },
    { title: "Wikimedia Commons: COP8MOP3 2006 Curitiba bus 2.jpg", url: "https://commons.wikimedia.org/wiki/File:COP8MOP3_2006_Curitiba_bus_2.jpg" },
    { title: "Wikimedia Commons: COP8MOP3 2006 Curitiba busstop 2.jpg", url: "https://commons.wikimedia.org/wiki/File:COP8MOP3_2006_Curitiba_busstop_2.jpg" },
    { title: "Wikimedia Commons: Cidade Sorriso - GD349 - Flickr - Rafael Delazari (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Cidade_Sorriso_-_GD349_-_Flickr_-_Rafael_Delazari_(1).jpg" },
    { title: "Wikimedia Commons: Cidade Sorriso - GD349 - Flickr - Rafael Delazari.jpg", url: "https://commons.wikimedia.org/wiki/File:Cidade_Sorriso_-_GD349_-_Flickr_-_Rafael_Delazari.jpg" },
    { title: "Wikimedia Commons: Curitiba RIT 7 Set 12 2016 3637.jpg", url: "https://commons.wikimedia.org/wiki/File:Curitiba_RIT_7_Set_12_2016_3637.jpg" },
    { title: "Wikimedia Commons: Curitiba RIT 7 Set 12 2016 3640.jpg", url: "https://commons.wikimedia.org/wiki/File:Curitiba_RIT_7_Set_12_2016_3640.jpg" },
    { title: "Wikimedia Commons: Expresso Biarticulado Curitiba Volvo B12M.jpg", url: "https://commons.wikimedia.org/wiki/File:Expresso_Biarticulado_Curitiba_Volvo_B12M.jpg" },
    { title: "Wikimedia Commons: Curitiba RIT 7 Set 12 2016 3639.jpg", url: "https://commons.wikimedia.org/wiki/File:Curitiba_RIT_7_Set_12_2016_3639.jpg" },
    { title: "Wikimedia Commons: Biarticulado en Curitiba.jpg", url: "https://commons.wikimedia.org/wiki/File:Biarticulado_en_Curitiba.jpg" },
  ],
  "proc-vehicle-daewoo-bs106": [
    { title: "Wikipedia: Zyle Daewoo Bus", url: "https://en.wikipedia.org/wiki/Zyle_Daewoo_Bus" },
    { title: "Wikimedia Commons: Daewoo BS106.jpg", url: "https://commons.wikimedia.org/wiki/File:Daewoo_BS106.jpg" },
  ],
  "proc-vehicle-daf-2600": [
    { title: "Wikimedia Commons: DAF 2600 truck - 220505.jpg", url: "https://commons.wikimedia.org/wiki/File:DAF_2600_truck_-_220505.jpg" },
    { title: "Wikimedia Commons: 1963 DAF A 2600 DP pic1.JPG", url: "https://commons.wikimedia.org/wiki/File:1963_DAF_A_2600_DP_pic1.JPG" },
  ],
  "proc-vehicle-daf-cf-refuse": [
    { title: "Wikimedia Commons: DAF CF, North Fremantle, 2020 (02).jpg", url: "https://commons.wikimedia.org/wiki/File:DAF_CF,_North_Fremantle,_2020_(02).jpg" },
  ],
  "proc-vehicle-daf-xf": [
    { title: "Wikipedia: DAF XF", url: "https://en.wikipedia.org/wiki/DAF_XF" },
    { title: "Wikimedia Commons: DAF XF 2017.jpg", url: "https://commons.wikimedia.org/wiki/File:DAF_XF_2017.jpg" },
    { title: "Wikimedia Commons: DAF XF Euro6 510 6X2 FTS (XF 106) 1.jpg", url: "https://commons.wikimedia.org/wiki/File:DAF_XF_Euro6_510_6X2_FTS_(XF_106)_1.jpg" },
  ],
  "proc-vehicle-dalian-tram": [
    { title: "Wikipedia: Dalian Tram", url: "https://en.wikipedia.org/wiki/Dalian_Tram" },
    { title: "Wikimedia Commons: DL2000 & DL7000.jpg", url: "https://commons.wikimedia.org/wiki/File:DL2000_%26_DL7000.jpg" },
  ],
  "proc-vehicle-danfo": [
    { title: "Wikipedia: Danfo", url: "https://en.wikipedia.org/wiki/Danfo" },
    { title: "Wikimedia Commons: The Danfo of Lagos.jpg", url: "https://commons.wikimedia.org/wiki/File:The_Danfo_of_Lagos.jpg" },
  ],
  "proc-vehicle-dassault-falcon-7x": [
    { title: "Wikipedia: Dassault Falcon 7X", url: "https://en.wikipedia.org/wiki/Dassault_Falcon_7X" },
    { title: "Wikimedia Commons: A-0801 ZRH 23.01.25 (54382857643).jpg", url: "https://commons.wikimedia.org/wiki/File:A-0801_ZRH_23.01.25_(54382857643).jpg" },
  ],
  "proc-vehicle-dekotora": [
    { title: "Wikipedia: Dekotora", url: "https://en.wikipedia.org/wiki/Dekotora" },
    { title: "Wikimedia Commons: Ichibanboshi (Dekotora), Fuso T-Series,.jpg", url: "https://commons.wikimedia.org/wiki/File:Ichibanboshi_(Dekotora),_Fuso_T-Series,.jpg" },
  ],
  "proc-vehicle-dennis-fire-engine": [
    { title: "Wikimedia Commons: DennisSabre.JPG", url: "https://commons.wikimedia.org/wiki/File:DennisSabre.JPG" },
  ],
  "proc-vehicle-dennis-trident-hk": [
    { title: "Wikipedia: Dennis Trident 3", url: "https://en.wikipedia.org/wiki/Dennis_Trident_3" },
    { title: "Wikimedia Commons: Atr1 Dennis Trident demonstrator (19894744119).jpg", url: "https://commons.wikimedia.org/wiki/File:Atr1_Dennis_Trident_demonstrator_(19894744119).jpg" },
    { title: "Wikimedia Commons: BCTRANSITDENNISTRIDENT2000.jpg", url: "https://commons.wikimedia.org/wiki/File:BCTRANSITDENNISTRIDENT2000.jpg" },
  ],
  "proc-vehicle-designline-olymbus": [
    { title: "Wikipedia: Environmental Performance Vehicles", url: "https://en.wikipedia.org/wiki/Environmental_Performance_Vehicles" },
    { title: "Wikimedia Commons: EV Uptown.jpg", url: "https://commons.wikimedia.org/wiki/File:EV_Uptown.jpg" },
    { title: "Wikimedia Commons: REEV Right side Photo.jpg", url: "https://commons.wikimedia.org/wiki/File:REEV_Right_side_Photo.jpg" },
  ],
  "proc-vehicle-dh-comet": [
    { title: "Wikipedia: De Havilland Comet", url: "https://en.wikipedia.org/wiki/De_Havilland_Comet" },
    { title: "Wikimedia Commons: BOAC Comet 1952 Entebbe.jpg", url: "https://commons.wikimedia.org/wiki/File:BOAC_Comet_1952_Entebbe.jpg" },
    { title: "Wikimedia Commons: Comet Canopus.jpg", url: "https://commons.wikimedia.org/wiki/File:Comet_Canopus.jpg" },
  ],
  "proc-vehicle-dh-dragon-rapide": [
    { title: "Wikipedia: De Havilland Dragon Rapide", url: "https://en.wikipedia.org/wiki/De_Havilland_Dragon_Rapide" },
    { title: "Wikimedia Commons: Aircraft of the Royal Air Force, 1939-1945- De Havilland Dh.89 Rapide and Dominie. MH4576.jpg", url: "https://commons.wikimedia.org/wiki/File:Aircraft_of_the_Royal_Air_Force,_1939-1945-_De_Havilland_Dh.89_Rapide_and_Dominie._MH4576.jpg" },
  ],
  "proc-vehicle-dhc-beaver": [
    { title: "Wikipedia: De Havilland Canada DHC-2 Beaver", url: "https://en.wikipedia.org/wiki/De_Havilland_Canada_DHC-2_Beaver" },
    { title: "Wikimedia Commons: 600hpDH2.jpg", url: "https://commons.wikimedia.org/wiki/File:600hpDH2.jpg" },
  ],
  "proc-vehicle-dhc-dash8": [
    { title: "Wikipedia: De Havilland Canada Dash 8", url: "https://en.wikipedia.org/wiki/De_Havilland_Canada_Dash_8" },
    { title: "Wikimedia Commons: Air Canada Jazz De Havilland Canada DHC-8-102 Dash 8 C-GANQ 833 (7097889771).jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Canada_Jazz_De_Havilland_Canada_DHC-8-102_Dash_8_C-GANQ_833_(7097889771).jpg" },
  ],
  "proc-vehicle-dhc-twin-otter": [
    { title: "Wikipedia: De Havilland Canada DHC-6 Twin Otter", url: "https://en.wikipedia.org/wiki/De_Havilland_Canada_DHC-6_Twin_Otter" },
    { title: "Wikimedia Commons: Aerov\u00edas DAP-TWIN otter (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Aerov%C3%ADas_DAP-TWIN_otter_(cropped).jpg" },
  ],
  "proc-vehicle-dongfeng-eq140": [
    { title: "Wikipedia: Dongfeng EQ140", url: "https://en.wikipedia.org/wiki/Dongfeng_EQ140" },
    { title: "Wikimedia Commons: Dongfeng EQ155-1 1984-1990.jpg", url: "https://commons.wikimedia.org/wiki/File:Dongfeng_EQ155-1_1984-1990.jpg" },
  ],
  "proc-vehicle-doppelmayr-omega": [
    { title: "Wikipedia: Gondola lift", url: "https://en.wikipedia.org/wiki/Gondola_lift" },
    { title: "Wikimedia Commons: 14-Telef\u00e9rico-La-Paz-nX-3.jpg", url: "https://commons.wikimedia.org/wiki/File:14-Telef%C3%A9rico-La-Paz-nX-3.jpg" },
    { title: "Wikimedia Commons: Yllastunturi Gondola Lifts 20090301.JPG", url: "https://commons.wikimedia.org/wiki/File:Yllastunturi_Gondola_Lifts_20090301.JPG" },
    { title: "Wikimedia Commons: Disney Skyliner, gondola cabin.jpg", url: "https://commons.wikimedia.org/wiki/File:Disney_Skyliner,_gondola_cabin.jpg" },
    { title: "Wikimedia Commons: Disney Skyliner (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Disney_Skyliner_(cropped).jpg" },
    { title: "Wikimedia Commons: WDW - Disney Skyliner.jpg", url: "https://commons.wikimedia.org/wiki/File:WDW_-_Disney_Skyliner.jpg" },
  ],
  "proc-vehicle-douglas-dc10": [
    { title: "Wikipedia: McDonnell Douglas DC-10", url: "https://en.wikipedia.org/wiki/McDonnell_Douglas_DC-10" },
    { title: "Wikimedia Commons: Continental Airlines DC-10.jpg", url: "https://commons.wikimedia.org/wiki/File:Continental_Airlines_DC-10.jpg" },
    { title: "Wikimedia Commons: KC-10 Extender with the 76th Air Refueling Squadron.jpg", url: "https://commons.wikimedia.org/wiki/File:KC-10_Extender_with_the_76th_Air_Refueling_Squadron.jpg" },
  ],
  "proc-vehicle-douglas-dc3": [
    { title: "Wikipedia: Douglas DC-3", url: "https://en.wikipedia.org/wiki/Douglas_DC-3" },
    { title: "Wikimedia Commons: 2022-06-09 Douglas DC-3 of McDonald's at Taupo.jpg", url: "https://commons.wikimedia.org/wiki/File:2022-06-09_Douglas_DC-3_of_McDonald%27s_at_Taupo.jpg" },
  ],
  "proc-vehicle-douglas-dc6": [
    { title: "Wikipedia: Douglas DC-6", url: "https://en.wikipedia.org/wiki/Douglas_DC-6" },
    { title: "Wikimedia Commons: 6609-UAL-DC-6-NorthRampStapletonDEN.jpg", url: "https://commons.wikimedia.org/wiki/File:6609-UAL-DC-6-NorthRampStapletonDEN.jpg" },
  ],
  "proc-vehicle-douglas-dc8": [
    { title: "Wikipedia: Douglas DC-8", url: "https://en.wikipedia.org/wiki/Douglas_DC-8" },
    { title: "Wikimedia Commons: Air Spain Douglas DC-8-21EC-BXR.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Spain_Douglas_DC-8-21EC-BXR.jpg" },
    { title: "Wikimedia Commons: DC-8 Airborne Laboratory in flight over snow-capped Sierra Nevada mountain range.jpg", url: "https://commons.wikimedia.org/wiki/File:DC-8_Airborne_Laboratory_in_flight_over_snow-capped_Sierra_Nevada_mountain_range.jpg" },
  ],
  "proc-vehicle-douglas-dc9": [
    { title: "Wikipedia: McDonnell Douglas DC-9", url: "https://en.wikipedia.org/wiki/McDonnell_Douglas_DC-9" },
    { title: "Wikimedia Commons: Air Canada DC-9-32; CF-TLU@JFK, August 1968.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Canada_DC-9-32;_CF-TLU@JFK,_August_1968.jpg" },
  ],
  "proc-vehicle-dubai-citadis": [
    { title: "Wikipedia: Dubai Tram", url: "https://en.wikipedia.org/wiki/Dubai_Tram" },
    { title: "Wikimedia Commons: Dubai Tram Alstom Citadis 402 at Al Sufouh.jpg", url: "https://commons.wikimedia.org/wiki/File:Dubai_Tram_Alstom_Citadis_402_at_Al_Sufouh.jpg" },
  ],
  "proc-vehicle-duewag-b80": [
    { title: "Wikipedia: Stadtbahnwagen B", url: "https://en.wikipedia.org/wiki/Stadtbahnwagen_B" },
    { title: "Wikimedia Commons: I12 356 Bf Olof-Palme-Allee, ET 7756.jpg", url: "https://commons.wikimedia.org/wiki/File:I12_356_Bf_Olof-Palme-Allee,_ET_7756.jpg" },
  ],
  "proc-vehicle-duewag-gt8": [
    { title: "Wikipedia: Duewag GT8 Typ Freiburg", url: "https://en.wikipedia.org/wiki/Duewag_GT8_Typ_Freiburg" },
    { title: "Wikimedia Commons: Duewag GT8.jpg", url: "https://commons.wikimedia.org/wiki/File:Duewag_GT8.jpg" },
  ],
  "proc-vehicle-duewag-u2": [
    { title: "Wikimedia Commons: DuwagSanDiego.jpg", url: "https://commons.wikimedia.org/wiki/File:DuwagSanDiego.jpg" },
  ],
  "proc-vehicle-durmazlar-silkworm": [
    { title: "Wikimedia Commons: Durmazlar Silkworm near Be\u015fyol T2, January 2026.jpg", url: "https://commons.wikimedia.org/wiki/File:Durmazlar_Silkworm_near_Be%C5%9Fyol_T2,_January_2026.jpg" },
  ],
  "proc-vehicle-electron-t5l64": [
    { title: "Wikipedia: Electrontrans", url: "https://en.wikipedia.org/wiki/Electrontrans" },
    { title: "Wikimedia Commons: Electron T5L64 Franka square 1.JPG", url: "https://commons.wikimedia.org/wiki/File:Electron_T5L64_Franka_square_1.JPG" },
    { title: "Wikimedia Commons: ElectronTramway-in-Lviv.JPG", url: "https://commons.wikimedia.org/wiki/File:ElectronTramway-in-Lviv.JPG" },
  ],
  "proc-vehicle-embraer-bandeirante": [
    { title: "Wikipedia: Embraer EMB 110 Bandeirante", url: "https://en.wikipedia.org/wiki/Embraer_EMB_110_Bandeirante" },
    { title: "Wikimedia Commons: Cook Islands IMG 4970 (8451963059).jpg", url: "https://commons.wikimedia.org/wiki/File:Cook_Islands_IMG_4970_(8451963059).jpg" },
  ],
  "proc-vehicle-embraer-brasilia": [
    { title: "Wikipedia: Embraer EMB 120 Brasilia", url: "https://en.wikipedia.org/wiki/Embraer_EMB_120_Brasilia" },
    { title: "Wikimedia Commons: EC-HTS 2 EMB.120(F) Brazilia Swiftair Cargo PMI 04JUN13 (8953072920).jpg", url: "https://commons.wikimedia.org/wiki/File:EC-HTS_2_EMB.120(F)_Brazilia_Swiftair_Cargo_PMI_04JUN13_(8953072920).jpg" },
  ],
  "proc-vehicle-embraer-e190": [
    { title: "Wikipedia: Embraer E-Jet family", url: "https://en.wikipedia.org/wiki/Embraer_E-Jet_family" },
    { title: "Wikimedia Commons: First Embraer E190 ever built, retired in Kingman, AZ.jpg", url: "https://commons.wikimedia.org/wiki/File:First_Embraer_E190_ever_built,_retired_in_Kingman,_AZ.jpg" },
    { title: "Wikimedia Commons: Hannover Airport Air France Hop Embraer ERJ-170STD F-HBXC (DSC04968).jpg", url: "https://commons.wikimedia.org/wiki/File:Hannover_Airport_Air_France_Hop_Embraer_ERJ-170STD_F-HBXC_(DSC04968).jpg" },
  ],
  "proc-vehicle-embraer-e195-e2": [
    { title: "Wikipedia: Embraer E-Jet E2 family", url: "https://en.wikipedia.org/wiki/Embraer_E-Jet_E2_family" },
    { title: "Wikimedia Commons: EC-NHA Embraer 195-E2 Binter arrecife 29-02-20.jpg", url: "https://commons.wikimedia.org/wiki/File:EC-NHA_Embraer_195-E2_Binter_arrecife_29-02-20.jpg" },
    { title: "Wikimedia Commons: EGLF - Embraer E190-E2 - PR-ZGQ (42923565984).jpg", url: "https://commons.wikimedia.org/wiki/File:EGLF_-_Embraer_E190-E2_-_PR-ZGQ_(42923565984).jpg" },
  ],
  "proc-vehicle-embraer-erj145": [
    { title: "Wikipedia: Embraer ERJ family", url: "https://en.wikipedia.org/wiki/Embraer_ERJ_family" },
    { title: "Wikimedia Commons: 465ka (4263619765).jpg", url: "https://commons.wikimedia.org/wiki/File:465ka_(4263619765).jpg" },
  ],
  "proc-vehicle-embraer-phenom-300": [
    { title: "Wikipedia: Embraer Phenom 300", url: "https://en.wikipedia.org/wiki/Embraer_Phenom_300" },
    { title: "Wikimedia Commons: Embraer Phenom 300 Mockup.jpg", url: "https://commons.wikimedia.org/wiki/File:Embraer_Phenom_300_Mockup.jpg" },
  ],
  "proc-vehicle-faw-j7": [
    { title: "Wikimedia Commons: 20220709 Jiefang J7 truck on Shangdu Road.jpg", url: "https://commons.wikimedia.org/wiki/File:20220709_Jiefang_J7_truck_on_Shangdu_Road.jpg" },
  ],
  "proc-vehicle-faw-jiefang-ca10": [
    { title: "Wikimedia Commons: FAW Jiefang CA10 IAA Transportation 2026 (DSC1066).jpg", url: "https://commons.wikimedia.org/wiki/File:FAW_Jiefang_CA10_IAA_Transportation_2026_(DSC1066).jpg" },
  ],
  "proc-vehicle-fiat-682": [
    { title: "Wikimedia Commons: Fiat 682 1.JPG", url: "https://commons.wikimedia.org/wiki/File:Fiat_682_1.JPG" },
  ],
  "proc-vehicle-flexity-outlook": [
    { title: "Wikipedia: Flexity Outlook", url: "https://en.wikipedia.org/wiki/Flexity_Outlook" },
    { title: "Wikimedia Commons: Bombardier Cityrunner 2020.jpg", url: "https://commons.wikimedia.org/wiki/File:Bombardier_Cityrunner_2020.jpg" },
    { title: "Wikimedia Commons: Flexity outlook 4403 heading south, 2014 08 31 (8) (14918534190).jpg", url: "https://commons.wikimedia.org/wiki/File:Flexity_outlook_4403_heading_south,_2014_08_31_(8)_(14918534190).jpg" },
  ],
  "proc-vehicle-florence-sirio": [
    { title: "Wikipedia: Hitachi Sirio", url: "https://en.wikipedia.org/wiki/Hitachi_Sirio" },
    { title: "Wikimedia Commons: Tramvia firenze sirio.jpg", url: "https://commons.wikimedia.org/wiki/File:Tramvia_firenze_sirio.jpg" },
  ],
  "proc-vehicle-flxible-clipper": [
    { title: "Wikipedia: Flxible", url: "https://en.wikipedia.org/wiki/Flxible" },
    { title: "Wikimedia Commons: 1947 Flxible Clipper.jpg", url: "https://commons.wikimedia.org/wiki/File:1947_Flxible_Clipper.jpg" },
    { title: "Wikimedia Commons: 1955 Ansair Flxible Clipper Bus (30680614642).jpg", url: "https://commons.wikimedia.org/wiki/File:1955_Ansair_Flxible_Clipper_Bus_(30680614642).jpg" },
  ],
  "proc-vehicle-fokker-100": [
    { title: "Wikipedia: Fokker 100", url: "https://en.wikipedia.org/wiki/Fokker_100" },
    { title: "Wikimedia Commons: Fokker 100 (KLM) PH-OFN (10676665315).jpg", url: "https://commons.wikimedia.org/wiki/File:Fokker_100_(KLM)_PH-OFN_(10676665315).jpg" },
  ],
  "proc-vehicle-fokker-50": [
    { title: "Wikipedia: Fokker 50", url: "https://en.wikipedia.org/wiki/Fokker_50" },
    { title: "Wikimedia Commons: Fokker 50 Aero.jpg", url: "https://commons.wikimedia.org/wiki/File:Fokker_50_Aero.jpg" },
  ],
  "proc-vehicle-fokker-f27": [
    { title: "Wikipedia: Fokker F27 Friendship", url: "https://en.wikipedia.org/wiki/Fokker_F27_Friendship" },
    { title: "Wikimedia Commons: 322aa - LAB Fokker F27, CP-2013@CBB,25.09.2004 - Flickr - Aero Icarus.jpg", url: "https://commons.wikimedia.org/wiki/File:322aa_-_LAB_Fokker_F27,_CP-2013@CBB,25.09.2004_-_Flickr_-_Aero_Icarus.jpg" },
  ],
  "proc-vehicle-fokker-f28": [
    { title: "Wikipedia: Fokker F28 Fellowship", url: "https://en.wikipedia.org/wiki/Fokker_F28_Fellowship" },
    { title: "Wikimedia Commons: A-2803 Fokker 28 TNI ANGKATAN UDARA (8391006789).jpg", url: "https://commons.wikimedia.org/wiki/File:A-2803_Fokker_28_TNI_ANGKATAN_UDARA_(8391006789).jpg" },
    { title: "Wikimedia Commons: Air Namibia F28-3000 V5-KEX (6350319131).jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Namibia_F28-3000_V5-KEX_(6350319131).jpg" },
  ],
  "proc-vehicle-ford-cargo": [
    { title: "Wikipedia: Ford Cargo", url: "https://en.wikipedia.org/wiki/Ford_Cargo" },
    { title: "Wikimedia Commons: Ford-Cargo-Pritschenkipper.jpg", url: "https://commons.wikimedia.org/wiki/File:Ford-Cargo-Pritschenkipper.jpg" },
  ],
  "proc-vehicle-ford-model-tt": [
    { title: "Wikipedia: Ford Model TT", url: "https://en.wikipedia.org/wiki/Ford_Model_TT" },
    { title: "Wikimedia Commons: 1919FordModelTT.jpg", url: "https://commons.wikimedia.org/wiki/File:1919FordModelTT.jpg" },
  ],
  "proc-vehicle-ford-transit-mk1": [
    { title: "Wikimedia Commons: Ford Transit (Mk1) (24670303502).jpg", url: "https://commons.wikimedia.org/wiki/File:Ford_Transit_(Mk1)_(24670303502).jpg" },
    { title: "Wikimedia Commons: 1965 Ford Transit 1.jpg", url: "https://commons.wikimedia.org/wiki/File:1965_Ford_Transit_1.jpg" },
    { title: "Wikimedia Commons: 1965 Ford Transit (15199259784).jpg", url: "https://commons.wikimedia.org/wiki/File:1965_Ford_Transit_(15199259784).jpg" },
    { title: "Wikimedia Commons: 1965 Ford Transit.jpg", url: "https://commons.wikimedia.org/wiki/File:1965_Ford_Transit.jpg" },
    { title: "Wikimedia Commons: 1966 Ford Transit Camper 1.7 Front.jpg", url: "https://commons.wikimedia.org/wiki/File:1966_Ford_Transit_Camper_1.7_Front.jpg" },
    { title: "Wikimedia Commons: 1966 Ford Transit Camper 1.7 Rear.jpg", url: "https://commons.wikimedia.org/wiki/File:1966_Ford_Transit_Camper_1.7_Rear.jpg" },
  ],
  "proc-vehicle-ford-trimotor": [
    { title: "Wikipedia: Ford Trimotor", url: "https://en.wikipedia.org/wiki/Ford_Trimotor" },
    { title: "Wikimedia Commons: Air Zoo December 2019 046 (Ford Tri-Motor).jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Zoo_December_2019_046_(Ford_Tri-Motor).jpg" },
  ],
  "proc-vehicle-foshan-hydrogen": [
    { title: "Wikimedia Commons: Huaian Trams Line 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Huaian_Trams_Line_1.jpg" },
  ],
  "proc-vehicle-freightliner-cascadia": [
    { title: "Wikipedia: Freightliner Cascadia", url: "https://en.wikipedia.org/wiki/Freightliner_Cascadia" },
    { title: "Wikimedia Commons: Walmart Freightliner Cascadia truck - Bainbridge, GA 2026.jpg", url: "https://commons.wikimedia.org/wiki/File:Walmart_Freightliner_Cascadia_truck_-_Bainbridge,_GA_2026.jpg" },
  ],
  "proc-vehicle-fuso-aero-queen": [
    { title: "Wikipedia: Mitsubishi Fuso Aero Bus", url: "https://en.wikipedia.org/wiki/Mitsubishi_Fuso_Aero_Bus" },
    { title: "Wikimedia Commons: H674-06401-Tohoku-PJ-MS86JP.jpg", url: "https://commons.wikimedia.org/wiki/File:H674-06401-Tohoku-PJ-MS86JP.jpg" },
    { title: "Wikimedia Commons: KC-MS822P-Izuhakone-2581.jpg", url: "https://commons.wikimedia.org/wiki/File:KC-MS822P-Izuhakone-2581.jpg" },
  ],
  "proc-vehicle-fuso-canter": [
    { title: "Wikipedia: Mitsubishi Fuso Canter", url: "https://en.wikipedia.org/wiki/Mitsubishi_Fuso_Canter" },
    { title: "Wikimedia Commons: 1976 Mitsubishi Canter (6914979489).jpg", url: "https://commons.wikimedia.org/wiki/File:1976_Mitsubishi_Canter_(6914979489).jpg" },
  ],
  "proc-vehicle-fuso-super-great": [
    { title: "Wikipedia: Mitsubishi Fuso Super Great", url: "https://en.wikipedia.org/wiki/Mitsubishi_Fuso_Super_Great" },
    { title: "Wikimedia Commons: JAL Royal Catering 25 Super Great catering truck.jpg", url: "https://commons.wikimedia.org/wiki/File:JAL_Royal_Catering_25_Super_Great_catering_truck.jpg" },
  ],
  "proc-vehicle-ganz-csmg": [
    { title: "Wikipedia: Ganz CSMG", url: "https://en.wikipedia.org/wiki/Ganz_CSMG" },
    { title: "Wikimedia Commons: 14-05-06-Tram-Budapest-Keleti-p\u00e1lyaudvar-RalfR.jpg", url: "https://commons.wikimedia.org/wiki/File:14-05-06-Tram-Budapest-Keleti-p%C3%A1lyaudvar-RalfR.jpg" },
  ],
  "proc-vehicle-gaz-51": [
    { title: "Wikipedia: GAZ-51", url: "https://en.wikipedia.org/wiki/GAZ-51" },
    { title: "Wikimedia Commons: GAZ-51A (7663537188).jpg", url: "https://commons.wikimedia.org/wiki/File:GAZ-51A_(7663537188).jpg" },
  ],
  "proc-vehicle-gaz-66": [
    { title: "Wikipedia: GAZ-66", url: "https://en.wikipedia.org/wiki/GAZ-66" },
    { title: "Wikimedia Commons: A GAZ-66 truck at Tambov Airshow 2007.jpg", url: "https://commons.wikimedia.org/wiki/File:A_GAZ-66_truck_at_Tambov_Airshow_2007.jpg" },
  ],
  "proc-vehicle-gillig-low-floor": [
    { title: "Wikipedia: Gillig Low Floor", url: "https://en.wikipedia.org/wiki/Gillig_Low_Floor" },
    { title: "Wikimedia Commons: SamTrans 2959, Gillig Low Floor at San Mateo County Fair.jpg", url: "https://commons.wikimedia.org/wiki/File:SamTrans_2959,_Gillig_Low_Floor_at_San_Mateo_County_Fair.jpg" },
    { title: "Wikimedia Commons: DDOT Gillig Low Floor 1218 (ret.) near Rosa Parks TC, Route 9.jpg", url: "https://commons.wikimedia.org/wiki/File:DDOT_Gillig_Low_Floor_1218_(ret.)_near_Rosa_Parks_TC,_Route_9.jpg" },
  ],
  "proc-vehicle-glenelg-h-class": [
    { title: "Wikipedia: H type Adelaide tram", url: "https://en.wikipedia.org/wiki/H_type_Adelaide_tram" },
    { title: "Wikimedia Commons: Adelaide tram 360.jpg", url: "https://commons.wikimedia.org/wiki/File:Adelaide_tram_360.jpg" },
  ],
  "proc-vehicle-gm-new-look": [
    { title: "Wikipedia: GM New Look bus", url: "https://en.wikipedia.org/wiki/GM_New_Look_bus" },
    { title: "Wikimedia Commons: SPEED - Santa Monica Intercity Bus Lines 2525 GM New Look Bus at Tokyo Comic con 2024 (forward-right).jpg", url: "https://commons.wikimedia.org/wiki/File:SPEED_-_Santa_Monica_Intercity_Bus_Lines_2525_GM_New_Look_Bus_at_Tokyo_Comic_con_2024_(forward-right).jpg" },
    { title: "Wikimedia Commons: TTC T6H 5307N Bus 2284.jpg", url: "https://commons.wikimedia.org/wiki/File:TTC_T6H_5307N_Bus_2284.jpg" },
  ],
  "proc-vehicle-gm-scenicruiser": [
    { title: "Wikipedia: PD-4501 Scenicruiser", url: "https://en.wikipedia.org/wiki/PD-4501_Scenicruiser" },
    { title: "Wikimedia Commons: Postcard Greyhound Scenicruiser (6186606307).jpg", url: "https://commons.wikimedia.org/wiki/File:Postcard_Greyhound_Scenicruiser_(6186606307).jpg" },
    { title: "Wikimedia Commons: London Bus Museum Transportfest 2013 019 (10383698196).jpg", url: "https://commons.wikimedia.org/wiki/File:London_Bus_Museum_Transportfest_2013_019_(10383698196).jpg" },
    { title: "Wikimedia Commons: London Bus Museum Transportfest 2013 021 (10383683496).jpg", url: "https://commons.wikimedia.org/wiki/File:London_Bus_Museum_Transportfest_2013_021_(10383683496).jpg" },
    { title: "Wikimedia Commons: London Bus Museum Transportfest 2013 024 (10383621984).jpg", url: "https://commons.wikimedia.org/wiki/File:London_Bus_Museum_Transportfest_2013_024_(10383621984).jpg" },
    { title: "Wikimedia Commons: 1954 GM Scenicruiser (10383602123).jpg", url: "https://commons.wikimedia.org/wiki/File:1954_GM_Scenicruiser_(10383602123).jpg" },
    { title: "Wikimedia Commons: 1954 GM Scenicruiser (10383455766).jpg", url: "https://commons.wikimedia.org/wiki/File:1954_GM_Scenicruiser_(10383455766).jpg" },
    { title: "Wikimedia Commons: London Bus Museum Transportfest 2013 022 (10383676926).jpg", url: "https://commons.wikimedia.org/wiki/File:London_Bus_Museum_Transportfest_2013_022_(10383676926).jpg" },
  ],
  "proc-vehicle-gmunden-vario": [
    { title: "Wikimedia Commons: Gmunden Schloss Weyer Haltestelle.jpg", url: "https://commons.wikimedia.org/wiki/File:Gmunden_Schloss_Weyer_Haltestelle.jpg" },
  ],
  "proc-vehicle-gotha-t2-62": [
    { title: "Wikimedia Commons: Strassenbahn Betrieb, Dessau, Linie 1,with Gotha T2-62 Triebwagen nr 38, Dessau Sued, DDR, May 1990.jpg", url: "https://commons.wikimedia.org/wiki/File:Strassenbahn_Betrieb,_Dessau,_Linie_1,with_Gotha_T2-62_Triebwagen_nr_38,_Dessau_Sued,_DDR,_May_1990.jpg" },
  ],
  "proc-vehicle-gothenburg-m29": [
    { title: "Wikimedia Commons: M29 829, Korsv\u00e4gen, augusti 2012.jpg", url: "https://commons.wikimedia.org/wiki/File:M29_829,_Korsv%C3%A4gen,_augusti_2012.jpg" },
  ],
  "proc-vehicle-gulfstream-g650": [
    { title: "Wikipedia: Gulfstream G650/G700/G800", url: "https://en.wikipedia.org/wiki/Gulfstream_G650%2FG700%2FG800" },
    { title: "Wikimedia Commons: EBACE 2023, Le Grand-Saconnex (EB237513).jpg", url: "https://commons.wikimedia.org/wiki/File:EBACE_2023,_Le_Grand-Saconnex_(EB237513).jpg" },
  ],
  "proc-vehicle-hague-gtl8": [
    { title: "Wikimedia Commons: HTM GTL 3121.JPG", url: "https://commons.wikimedia.org/wiki/File:HTM_GTL_3121.JPG" },
  ],
  "proc-vehicle-havana-camello": [
    { title: "Wikimedia Commons: Autobus de TUSSAM en La Habana.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_de_TUSSAM_en_La_Habana.jpg" },
    { title: "Wikimedia Commons: Autobushabana.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobushabana.jpg" },
  ],
  "proc-vehicle-helsinki-artic": [
    { title: "Wikipedia: \u0160koda Artic", url: "https://en.wikipedia.org/wiki/%C5%A0koda_Artic" },
    { title: "Wikimedia Commons: 40T 385 Plze\u0148.jpg", url: "https://commons.wikimedia.org/wiki/File:40T_385_Plze%C5%88.jpg" },
    { title: "Wikimedia Commons: Artic (tram) in Helsinki.jpg", url: "https://commons.wikimedia.org/wiki/File:Artic_(tram)_in_Helsinki.jpg" },
  ],
  "proc-vehicle-helsinki-valmet": [
    { title: "Wikipedia: Valmet Nr I", url: "https://en.wikipedia.org/wiki/Valmet_Nr_I" },
    { title: "Wikimedia Commons: Valmet Nr I Helsinki 125908.jpg", url: "https://commons.wikimedia.org/wiki/File:Valmet_Nr_I_Helsinki_125908.jpg" },
  ],
  "proc-vehicle-hess-lightram": [
    { title: "Wikipedia: Carrosserie Hess", url: "https://en.wikipedia.org/wiki/Carrosserie_Hess" },
    { title: "Wikimedia Commons: Bucharest HESS bus 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Bucharest_HESS_bus_1.jpg" },
  ],
  "proc-vehicle-heuliez-gx337": [
    { title: "Wikimedia Commons: GX337BHNS-PalmExpress1.JPG", url: "https://commons.wikimedia.org/wiki/File:GX337BHNS-PalmExpress1.JPG" },
    { title: "Wikimedia Commons: Heuliez Bus GX 337 ELEC - RATP Bus 92.jpg", url: "https://commons.wikimedia.org/wiki/File:Heuliez_Bus_GX_337_ELEC_-_RATP_Bus_92.jpg" },
  ],
  "proc-vehicle-hino-300": [
    { title: "Wikimedia Commons: Dutro110SDMicrobusCA.jpg", url: "https://commons.wikimedia.org/wiki/File:Dutro110SDMicrobusCA.jpg" },
  ],
  "proc-vehicle-hino-blue-ribbon": [
    { title: "Wikipedia: Hino Blue Ribbon", url: "https://en.wikipedia.org/wiki/Hino_Blue_Ribbon" },
    { title: "Wikimedia Commons: Entetsu bus 173 HINO Blue Ribbon City(KL-HU2PPEE).jpg", url: "https://commons.wikimedia.org/wiki/File:Entetsu_bus_173_HINO_Blue_Ribbon_City(KL-HU2PPEE).jpg" },
    { title: "Wikimedia Commons: Entetsu bus 88 HINO Blue Ribbon HU(KC-HU2PPCE).jpg", url: "https://commons.wikimedia.org/wiki/File:Entetsu_bus_88_HINO_Blue_Ribbon_HU(KC-HU2PPCE).jpg" },
  ],
  "proc-vehicle-hino-profia": [
    { title: "Wikipedia: Hino Profia", url: "https://en.wikipedia.org/wiki/Hino_Profia" },
    { title: "Wikimedia Commons: Profia-dump.jpg", url: "https://commons.wikimedia.org/wiki/File:Profia-dump.jpg" },
  ],
  "proc-vehicle-hiroshima-green-mover": [
    { title: "Wikimedia Commons: Hiroden-5100-2.jpg", url: "https://commons.wikimedia.org/wiki/File:Hiroden-5100-2.jpg" },
  ],
  "proc-vehicle-hondajet": [
    { title: "Wikipedia: Honda HA-420 HondaJet", url: "https://en.wikipedia.org/wiki/Honda_HA-420_HondaJet" },
    { title: "Wikimedia Commons: AERO Friedrichshafen 2018, Friedrichshafen (1X7A4376).jpg", url: "https://commons.wikimedia.org/wiki/File:AERO_Friedrichshafen_2018,_Friedrichshafen_(1X7A4376).jpg" },
  ],
  "proc-vehicle-hong-kong-tram": [
    { title: "Wikipedia: Hong Kong Tramways", url: "https://en.wikipedia.org/wiki/Hong_Kong_Tramways" },
    { title: "Wikimedia Commons: 13-08-09-hongkong-by-RalfR-026.jpg", url: "https://commons.wikimedia.org/wiki/File:13-08-09-hongkong-by-RalfR-026.jpg" },
    { title: "Wikimedia Commons: Hong Kong Tramways 120(026) North Point to Whitty Street Depot 09-10-2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Hong_Kong_Tramways_120(026)_North_Point_to_Whitty_Street_Depot_09-10-2018.jpg" },
    { title: "Wikimedia Commons: HK Tramways 120 at Chun Yeung Street (20181215091123).jpg", url: "https://commons.wikimedia.org/wiki/File:HK_Tramways_120_at_Chun_Yeung_Street_(20181215091123).jpg" },
    { title: "Wikimedia Commons: HK 香港電車 Hongkong Tramways 上環電車總站 Sheung Wan 德輔道中 Des Voeux Road Central the Tram 120 green body July 2019 SSG.jpg", url: "https://commons.wikimedia.org/wiki/File:HK_%E9%A6%99%E6%B8%AF%E9%9B%BB%E8%BB%8A_Hongkong_Tramways_%E4%B8%8A%E7%92%B0%E9%9B%BB%E8%BB%8A%E7%B8%BD%E7%AB%99_Sheung_Wan_%E5%BE%B7%E8%BC%94%E9%81%93%E4%B8%AD_Des_Voeux_Road_Central_the_Tram_120_green_body_July_2019_SSG.jpg" },
    { title: "Wikimedia Commons: HK Tramways 120 at Admiralty MTR Station (20190130130223).jpg", url: "https://commons.wikimedia.org/wiki/File:HK_Tramways_120_at_Admiralty_MTR_Station_(20190130130223).jpg" },
    { title: "Wikimedia Commons: Hong Kong Tramways 120(026) Shek Tong Tsui to North Point 09-10-2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Hong_Kong_Tramways_120(026)_Shek_Tong_Tsui_to_North_Point_09-10-2018.jpg" },
    { title: "Wikimedia Commons: Hong Kong Tram 88 & 120 on Hennessy Road.jpg", url: "https://commons.wikimedia.org/wiki/File:Hong_Kong_Tram_88_%26_120_on_Hennessy_Road.jpg" },
    { title: "Wikimedia Commons: Hong Kong Tramways 80 to Sai Wan Ho Depot(Rear) 04-07-2026.jpg", url: "https://commons.wikimedia.org/wiki/File:Hong_Kong_Tramways_80_to_Sai_Wan_Ho_Depot(Rear)_04-07-2026.jpg" },
  ],
  "proc-vehicle-animal-bus-knifeboard-omnibus": [
    { title: "Wikipedia: Horsebus", url: "https://en.wikipedia.org/wiki/Horsebus" },
    { title: "Wikimedia Commons: First vehicle to cross Holborn Viaduct.jpg", url: "https://commons.wikimedia.org/wiki/File:First_vehicle_to_cross_Holborn_Viaduct.jpg" },
    { title: "Wikimedia Commons: Copenhagen horse bus.jpg", url: "https://commons.wikimedia.org/wiki/File:Copenhagen_horse_bus.jpg" },
    { title: "Wikimedia Commons: Hestetrukken omnibus på Strøget.jpg", url: "https://commons.wikimedia.org/wiki/File:Hestetrukken_omnibus_p%C3%A5_Str%C3%B8get.jpg" },
  ],
  "proc-vehicle-animal-bus-paris-omnibus": [
    { title: "Wikipedia: Horsebus", url: "https://en.wikipedia.org/wiki/Horsebus" },
    { title: "Wikimedia Commons: Omnibus place Saint-Sulpice, 6ème arrondissement, Paris, PH1174.jpg", url: "https://commons.wikimedia.org/wiki/File:Omnibus_place_Saint-Sulpice,_6%C3%A8me_arrondissement,_Paris,_PH1174.jpg" },
    { title: "Wikimedia Commons: Tramway hippomobile CGO.jpg", url: "https://commons.wikimedia.org/wiki/File:Tramway_hippomobile_CGO.jpg" },
  ],
  "proc-vehicle-animal-bus-stagecoach": [
    { title: "Wikipedia: Concord coach", url: "https://en.wikipedia.org/wiki/Concord_coach" },
    { title: "Wikimedia Commons: Concord Coach no. 251.jpg", url: "https://commons.wikimedia.org/wiki/File:Concord_Coach_no._251.jpg" },
    { title: "Wikimedia Commons: 1852 Concord stagecoach--detail of suspension (19501573013).jpg", url: "https://commons.wikimedia.org/wiki/File:1852_Concord_stagecoach--detail_of_suspension_(19501573013).jpg" },
    { title: "Wikimedia Commons: Concord Coach No. 206, Abbot-Downing Company Carriage Works, Concord, NH, c. 1867 - Collings Foundation - Massachusetts - DSC06795.jpg", url: "https://commons.wikimedia.org/wiki/File:Concord_Coach_No._206,_Abbot-Downing_Company_Carriage_Works,_Concord,_NH,_c._1867_-_Collings_Foundation_-_Massachusetts_-_DSC06795.jpg" },
    { title: "Wikimedia Commons: Old stagecoach at Wells Fargo in New York (9728314158).jpg", url: "https://commons.wikimedia.org/wiki/File:Old_stagecoach_at_Wells_Fargo_in_New_York_(9728314158).jpg" },
  ],
  "proc-vehicle-animal-bus-wagonette": [
    { title: "Wikipedia: Wagonette", url: "https://en.wikipedia.org/wiki/Wagonette" },
    { title: "Wikimedia Commons: Break wagonette, 1890.jpg", url: "https://commons.wikimedia.org/wiki/File:Break_wagonette,_1890.jpg" },
    { title: "Wikimedia Commons: Charabanc horse drawn wagon late 19th century.jpg", url: "https://commons.wikimedia.org/wiki/File:Charabanc_horse_drawn_wagon_late_19th_century.jpg" },
    { title: "Wikimedia Commons: Royal Charabanc (19th century) (26769741549).jpg", url: "https://commons.wikimedia.org/wiki/File:Royal_Charabanc_(19th_century)_(26769741549).jpg" },
    { title: "Wikimedia Commons: Carriage - Sark.jpg", url: "https://commons.wikimedia.org/wiki/File:Carriage_-_Sark.jpg" },
  ],
  "proc-vehicle-animal-tram-double-deck": [
    { title: "Wikipedia: Horsecar", url: "https://en.wikipedia.org/wiki/Horsecar" },
    { title: "Wikimedia Commons: 20040610 Victor Harbor Tramway.jpg", url: "https://commons.wikimedia.org/wiki/File:20040610_Victor_Harbor_Tramway.jpg" },
    { title: "Wikimedia Commons: Victor Harbor SA Horse Tram.jpg", url: "https://commons.wikimedia.org/wiki/File:Victor_Harbor_SA_Horse_Tram.jpg" },
    { title: "Wikimedia Commons: Victor Harbor Horse Drawn Tram - panoramio.jpg", url: "https://commons.wikimedia.org/wiki/File:Victor_Harbor_Horse_Drawn_Tram_-_panoramio.jpg" },
    { title: "Wikimedia Commons: Australia victor harbor granite island tram.jpg", url: "https://commons.wikimedia.org/wiki/File:Australia_victor_harbor_granite_island_tram.jpg" },
  ],
  "proc-vehicle-hs-trident": [
    { title: "Wikipedia: Hawker Siddeley Trident", url: "https://en.wikipedia.org/wiki/Hawker_Siddeley_Trident" },
    { title: "Wikimedia Commons: British Airways Trident3B (7107744185).jpg", url: "https://commons.wikimedia.org/wiki/File:British_Airways_Trident3B_(7107744185).jpg" },
    { title: "Wikimedia Commons: British Airways Trident G-AWZV.jpg", url: "https://commons.wikimedia.org/wiki/File:British_Airways_Trident_G-AWZV.jpg" },
  ],
  "proc-vehicle-hyundai-elec-city": [
    { title: "Wikipedia: Hyundai Elec City", url: "https://en.wikipedia.org/wiki/Hyundai_Elec_City" },
    { title: "Wikimedia Commons: ElecCity RBus 5006 2039.jpg", url: "https://commons.wikimedia.org/wiki/File:ElecCity_RBus_5006_2039.jpg" },
    { title: "Wikimedia Commons: SCTC B0 ElecCity Articulated bus.jpg", url: "https://commons.wikimedia.org/wiki/File:SCTC_B0_ElecCity_Articulated_bus.jpg" },
  ],
  "proc-vehicle-hyundai-universe": [
    { title: "Wikipedia: Hyundai Universe", url: "https://en.wikipedia.org/wiki/Hyundai_Universe" },
    { title: "Wikimedia Commons: Hyundai Universe Space Luxury Front Side.jpg", url: "https://commons.wikimedia.org/wiki/File:Hyundai_Universe_Space_Luxury_Front_Side.jpg" },
    { title: "Wikimedia Commons: Gimpo Bus 3000 - Universe 2019 rear.jpg", url: "https://commons.wikimedia.org/wiki/File:Gimpo_Bus_3000_-_Universe_2019_rear.jpg" },
  ],
  "proc-vehicle-hyundai-xcient": [
    { title: "Wikipedia: Hyundai Xcient", url: "https://en.wikipedia.org/wiki/Hyundai_Xcient" },
    { title: "Wikimedia Commons: Hyundai Xcient 6x2 tractor. Spielvogel.jpg", url: "https://commons.wikimedia.org/wiki/File:Hyundai_Xcient_6x2_tractor._Spielvogel.jpg" },
  ],
  "proc-vehicle-ikarus-260": [
    { title: "Wikipedia: Ikarus 260", url: "https://en.wikipedia.org/wiki/Ikarus_260" },
    { title: "Wikimedia Commons: Ikarus 260 (FKB-536), Tisza Vol\u00e1n, Mak\u00f3 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus_260_(FKB-536),_Tisza_Vol%C3%A1n,_Mak%C3%B3_03.jpg" },
    { title: "Wikimedia Commons: MVK Ikarus 260.JPG", url: "https://commons.wikimedia.org/wiki/File:MVK_Ikarus_260.JPG" },
    { title: "Wikimedia Commons: Ikarus 260.00 (BPO-671) 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus_260.00_(BPO-671)_2.jpg" },
    { title: "Wikimedia Commons: Ikarus 260.00 (BPO-671) 6.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus_260.00_(BPO-671)_6.jpg" },
    { title: "Wikimedia Commons: Ikarus260-02 in naumburg2007 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus260-02_in_naumburg2007_1.jpg" },
    { title: "Wikimedia Commons: Gda\u0144sk Wrzeszcz \u2013 Historyczny Ikarus 260.JPG", url: "https://commons.wikimedia.org/wiki/File:Gda%C5%84sk_Wrzeszcz_%E2%80%93_Historyczny_Ikarus_260.JPG" },
  ],
  "proc-vehicle-ikarus-280": [
    { title: "Wikipedia: Ikarus 280", url: "https://en.wikipedia.org/wiki/Ikarus_280" },
    { title: "Wikimedia Commons: Muzeum MHD, Ikarus 280.jpg", url: "https://commons.wikimedia.org/wiki/File:Muzeum_MHD,_Ikarus_280.jpg" },
    { title: "Wikimedia Commons: Szentendre, autobusz-allomas, Ikarus 280, Volanbusz.jpg", url: "https://commons.wikimedia.org/wiki/File:Szentendre,_autobusz-allomas,_Ikarus_280,_Volanbusz.jpg" },
    { title: "Wikimedia Commons: Ikarus-280, Budapest, BPO-445, line 79.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus-280,_Budapest,_BPO-445,_line_79.jpg" },
    { title: "Wikimedia Commons: Pardubice, Vozovna Dukla, Ikarus 280 (Cottbus) II.JPG", url: "https://commons.wikimedia.org/wiki/File:Pardubice,_Vozovna_Dukla,_Ikarus_280_(Cottbus)_II.JPG" },
    { title: "Wikimedia Commons: 38-as busz (CLV-112).jpg", url: "https://commons.wikimedia.org/wiki/File:38-as_busz_(CLV-112).jpg" },
    { title: "Wikimedia Commons: Ikarus 280 in Krak\u00f3w - rear.jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus_280_in_Krak%C3%B3w_-_rear.jpg" },
  ],
  "proc-vehicle-ikarus-55": [
    { title: "Wikipedia: Ikarus 55", url: "https://en.wikipedia.org/wiki/Ikarus_55" },
    { title: "Wikimedia Commons: Ikarus 55, 1971 (6980101314).jpg", url: "https://commons.wikimedia.org/wiki/File:Ikarus_55,_1971_(6980101314).jpg" },
    { title: "Wikimedia Commons: Ikarus 55.JPG", url: "https://commons.wikimedia.org/wiki/File:Ikarus_55.JPG" },
  ],
  "proc-vehicle-ilyushin-il18": [
    { title: "Wikipedia: Ilyushin Il-18", url: "https://en.wikipedia.org/wiki/Ilyushin_Il-18" },
    { title: "Wikimedia Commons: Hans-Grade-Museum 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Hans-Grade-Museum_03.jpg" },
  ],
  "proc-vehicle-ilyushin-il62": [
    { title: "Wikipedia: Ilyushin Il-62", url: "https://en.wikipedia.org/wiki/Ilyushin_Il-62" },
    { title: "Wikimedia Commons: 2013-01-06 Il-62 at Ukraine State Aviation Museum.jpg", url: "https://commons.wikimedia.org/wiki/File:2013-01-06_Il-62_at_Ukraine_State_Aviation_Museum.jpg" },
    { title: "Wikimedia Commons: Air-to-air with a Russian Air Force Ilyushin Il-62M (retouched).jpg", url: "https://commons.wikimedia.org/wiki/File:Air-to-air_with_a_Russian_Air_Force_Ilyushin_Il-62M_(retouched).jpg" },
  ],
  "proc-vehicle-ilyushin-il86": [
    { title: "Wikipedia: Ilyushin Il-86", url: "https://en.wikipedia.org/wiki/Ilyushin_Il-86" },
    { title: "Wikimedia Commons: Airborne command and control aircraft IL-86VKP (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Airborne_command_and_control_aircraft_IL-86VKP_(2).jpg" },
  ],
  "proc-vehicle-ilyushin-il96": [
    { title: "Wikipedia: Ilyushin Il-96", url: "https://en.wikipedia.org/wiki/Ilyushin_Il-96" },
    { title: "Wikimedia Commons: Aeroflot Ilyushin Il-96-300 Petrov.jpg", url: "https://commons.wikimedia.org/wiki/File:Aeroflot_Ilyushin_Il-96-300_Petrov.jpg" },
    { title: "Wikimedia Commons: CU-T1250@PEK (20181107114529).jpg", url: "https://commons.wikimedia.org/wiki/File:CU-T1250@PEK_(20181107114529).jpg" },
  ],
  "proc-vehicle-international-acco": [
    { title: "Wikimedia Commons: 1973 International ACCO Truck (17118626952).jpg", url: "https://commons.wikimedia.org/wiki/File:1973_International_ACCO_Truck_(17118626952).jpg" },
  ],
  "proc-vehicle-international-transtar": [
    { title: "Wikimedia Commons: International cabover (19546477232).jpg", url: "https://commons.wikimedia.org/wiki/File:International_cabover_(19546477232).jpg" },
  ],
  "proc-vehicle-irisbus-crossway-le": [
    { title: "Wikipedia: Iveco Crossway", url: "https://en.wikipedia.org/wiki/Iveco_Crossway" },
    { title: "Wikimedia Commons: Stenbus 1773, prav\u00e1 strana.jpg", url: "https://commons.wikimedia.org/wiki/File:Stenbus_1773,_prav%C3%A1_strana.jpg" },
    { title: "Wikimedia Commons: Stenbus 1773, \u010delo a prav\u00e1 strana.jpg", url: "https://commons.wikimedia.org/wiki/File:Stenbus_1773,_%C4%8Delo_a_prav%C3%A1_strana.jpg" },
    { title: "Wikimedia Commons: Jablonec nad Nisou, Doln\u00ed n\u00e1m\u011bst\u00ed, autobus Crossway.jpg", url: "https://commons.wikimedia.org/wiki/File:Jablonec_nad_Nisou,_Doln%C3%AD_n%C3%A1m%C4%9Bst%C3%AD,_autobus_Crossway.jpg" },
    { title: "Wikimedia Commons: J\u00edlovi\u0161t\u011b, Pra\u017esk\u00e1, Crossway 1151, zezadu.jpg", url: "https://commons.wikimedia.org/wiki/File:J%C3%ADlovi%C5%A1t%C4%9B,_Pra%C5%BEsk%C3%A1,_Crossway_1151,_zezadu.jpg" },
    { title: "Wikimedia Commons: Irisbus Crossway LE 12M 7823, Brno, Rosick\u00e1 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Irisbus_Crossway_LE_12M_7823,_Brno,_Rosick%C3%A1_02.jpg" },
    { title: "Wikimedia Commons: Brno, Bene\u0161ova, smy\u010dka Hlavn\u00ed n\u00e1dra\u017e\u00ed, Irisbus Crossway LE 12M \u010d. 7813 (01).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_Bene%C5%A1ova,_smy%C4%8Dka_Hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_Irisbus_Crossway_LE_12M_%C4%8D._7813_(01).jpg" },
    { title: "Wikimedia Commons: Crossway LE \u010d\u00edslo 1254 Veolia Transport Praha.jpg", url: "https://commons.wikimedia.org/wiki/File:Crossway_LE_%C4%8D%C3%ADslo_1254_Veolia_Transport_Praha.jpg" },
    { title: "Wikimedia Commons: Iveco Crossway LE, -4504, DP Praha (41982013495).jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_Crossway_LE,_-4504,_DP_Praha_(41982013495).jpg" },
    { title: "Wikimedia Commons: Praha, H\u00e1je, Crossway Veolia.JPG", url: "https://commons.wikimedia.org/wiki/File:Praha,_H%C3%A1je,_Crossway_Veolia.JPG" },
    { title: "Wikimedia Commons: Liberec, F\u00fcgnerova, autobus 704 na lince 12.jpg", url: "https://commons.wikimedia.org/wiki/File:Liberec,_F%C3%BCgnerova,_autobus_704_na_lince_12.jpg" },
  ],
  "proc-vehicle-irisbus-citelis": [
    { title: "Wikipedia: Irisbus Citelis", url: "https://en.wikipedia.org/wiki/Irisbus_Citelis" },
    { title: "Wikimedia Commons: VER Ennepetal Irisbus Citelis 100 8033.jpg", url: "https://commons.wikimedia.org/wiki/File:VER_Ennepetal_Irisbus_Citelis_100_8033.jpg" },
    { title: "Wikimedia Commons: Svinov mosty dolní zastávka, městský autobus.jpg", url: "https://commons.wikimedia.org/wiki/File:Svinov_mosty_doln%C3%AD_zast%C3%A1vka,_m%C4%9Bstsk%C3%BD_autobus.jpg" },
    { title: "Wikimedia Commons: Irisbus Citelis 12M CNG 219, Pardubice, nábřeží Závodu míru.jpg", url: "https://commons.wikimedia.org/wiki/File:Irisbus_Citelis_12M_CNG_219,_Pardubice,_n%C3%A1b%C5%99e%C5%BE%C3%AD_Z%C3%A1vodu_m%C3%ADru.jpg" },
    { title: "Wikimedia Commons: Irisbus Citelis 18 CNG in Strasbourg.jpg", url: "https://commons.wikimedia.org/wiki/File:Irisbus_Citelis_18_CNG_in_Strasbourg.jpg" },
    { title: "Wikimedia Commons: Irisbus Citelis 18 of Arriva in Prague.JPG", url: "https://commons.wikimedia.org/wiki/File:Irisbus_Citelis_18_of_Arriva_in_Prague.JPG" },
    { title: "Wikimedia Commons: T\u00e1bor autobusov\u00e9 n\u00e1dra\u017e\u00ed, m\u011bstsk\u00fd autobus, zezadu.jpg", url: "https://commons.wikimedia.org/wiki/File:T%C3%A1bor_autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD,_m%C4%9Bstsk%C3%BD_autobus,_zezadu.jpg" },
    { title: "Wikimedia Commons: Aulnay-sous-Bois - 93600 - 2024.01.06 - RATP - RATP - Irisbus Citelis 18 n\u00b01982 (vue arri\u00e8re) \u00a9 Anthony Levrot.jpg", url: "https://commons.wikimedia.org/wiki/File:Aulnay-sous-Bois_-_93600_-_2024.01.06_-_RATP_-_RATP_-_Irisbus_Citelis_18_n%C2%B01982_(vue_arri%C3%A8re)_%C2%A9_Anthony_Levrot.jpg" },
    { title: "Wikimedia Commons: Jacob-Bellecombette - 73000 - 2018.05.02 - Stac - Transdev Chamb\u00e9ry - Irisbus Citelis 18 n\u00b04005 (vue de face) \u00a9 Anthony Levrot.jpg", url: "https://commons.wikimedia.org/wiki/File:Jacob-Bellecombette_-_73000_-_2018.05.02_-_Stac_-_Transdev_Chamb%C3%A9ry_-_Irisbus_Citelis_18_n%C2%B04005_(vue_de_face)_%C2%A9_Anthony_Levrot.jpg" },
    { title: "Wikimedia Commons: Brno, Autotec, Citelis CNG III.jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_Autotec,_Citelis_CNG_III.jpg" },
    { title: "Wikimedia Commons: Bus Rubis profil.png", url: "https://commons.wikimedia.org/wiki/File:Bus_Rubis_profil.png" },
  ],
  "proc-vehicle-irizar-i8": [
    { title: "Wikimedia Commons: Irizar i4.jpg", url: "https://commons.wikimedia.org/wiki/File:Irizar_i4.jpg" },
  ],
  "proc-vehicle-istanbul-nostalgic": [
    { title: "Wikipedia: Istanbul nostalgic tramways", url: "https://en.wikipedia.org/wiki/Istanbul_nostalgic_tramways" },
    { title: "Wikimedia Commons: New battery powered Taksim Nostalgic Tram and Taksim Tram stop 02.jpg", url: "https://commons.wikimedia.org/wiki/File:New_battery_powered_Taksim_Nostalgic_Tram_and_Taksim_Tram_stop_02.jpg" },
  ],
  "proc-vehicle-isuzu-elf": [
    { title: "Wikipedia: Isuzu Elf", url: "https://en.wikipedia.org/wiki/Isuzu_Elf" },
    { title: "Wikimedia Commons: 1stElf.jpg", url: "https://commons.wikimedia.org/wiki/File:1stElf.jpg" },
  ],
  "proc-vehicle-isuzu-erga": [
    { title: "Wikipedia: Isuzu Erga", url: "https://en.wikipedia.org/wiki/Isuzu_Erga" },
    { title: "Wikimedia Commons: ERGAEV 202511.jpg", url: "https://commons.wikimedia.org/wiki/File:ERGAEV_202511.jpg" },
    { title: "Wikimedia Commons: Entetsu bus 175 ISUZU ERGA type-B(KL-LV834N1).jpg", url: "https://commons.wikimedia.org/wiki/File:Entetsu_bus_175_ISUZU_ERGA_type-B(KL-LV834N1).jpg" },
  ],
  "proc-vehicle-isuzu-giga": [
    { title: "Wikipedia: Isuzu Giga", url: "https://en.wikipedia.org/wiki/Isuzu_Giga" },
    { title: "Wikimedia Commons: 2025 Isuzu Giga GVW25.jpg", url: "https://commons.wikimedia.org/wiki/File:2025_Isuzu_Giga_GVW25.jpg" },
  ],
  "proc-vehicle-iveco-crossway": [
    { title: "Wikipedia: Irisbus Crossway", url: "https://en.wikipedia.org/wiki/Irisbus_Crossway" },
    { title: "Wikimedia Commons: Irisbus Crossway Penn-ar-Bed \u00e0 Morlaix.JPG", url: "https://commons.wikimedia.org/wiki/File:Irisbus_Crossway_Penn-ar-Bed_%C3%A0_Morlaix.JPG" },
  ],
  "proc-vehicle-iveco-daily": [
    { title: "Wikipedia: Iveco Daily", url: "https://en.wikipedia.org/wiki/Iveco_Daily" },
    { title: "Wikimedia Commons: 2014 Iveco Daily 35 S13 MWB 2.3.jpg", url: "https://commons.wikimedia.org/wiki/File:2014_Iveco_Daily_35_S13_MWB_2.3.jpg" },
    { title: "Wikimedia Commons: Iveco Daily Mk6.jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_Daily_Mk6.jpg" },
    { title: "Wikimedia Commons: 2020 Iveco Daily Hi-Matic 2.3 Rear.jpg", url: "https://commons.wikimedia.org/wiki/File:2020_Iveco_Daily_Hi-Matic_2.3_Rear.jpg" },
    { title: "Wikimedia Commons: Iveco Daily 35-150, Gliwice 2017.06.25.jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_Daily_35-150,_Gliwice_2017.06.25.jpg" },
    { title: "Wikimedia Commons: Iveco Daily (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_Daily_(1).jpg" },
    { title: "Wikimedia Commons: Iveco Daily 35-150- MG 3473.jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_Daily_35-150-_MG_3473.jpg" },
  ],
  "proc-vehicle-iveco-s-way": [
    { title: "Wikipedia: Iveco S-Way", url: "https://en.wikipedia.org/wiki/Iveco_S-Way" },
    { title: "Wikimedia Commons: 2019 Iveco S-Way in Madrid.jpg", url: "https://commons.wikimedia.org/wiki/File:2019_Iveco_S-Way_in_Madrid.jpg" },
    { title: "Wikimedia Commons: IVECO S-WAY zugeschnitten.jpg", url: "https://commons.wikimedia.org/wiki/File:IVECO_S-WAY_zugeschnitten.jpg" },
    { title: "Wikimedia Commons: IVECO S-Way NP Lastwagen bei Edeka (2024).jpg", url: "https://commons.wikimedia.org/wiki/File:IVECO_S-Way_NP_Lastwagen_bei_Edeka_(2024).jpg" },
    { title: "Wikimedia Commons: Iveco S-Way en Vilanova de Arousa.jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_S-Way_en_Vilanova_de_Arousa.jpg" },
    { title: "Wikimedia Commons: EDEKA IVECO S-Way LNG 450 (2026).jpg", url: "https://commons.wikimedia.org/wiki/File:EDEKA_IVECO_S-Way_LNG_450_(2026).jpg" },
    { title: "Wikimedia Commons: Iveco S-Way (IMG 20220721 161155).jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_S-Way_(IMG_20220721_161155).jpg" },
    { title: "Wikimedia Commons: Nufam 2023, Rheinstetten (P1130498).jpg", url: "https://commons.wikimedia.org/wiki/File:Nufam_2023,_Rheinstetten_(P1130498).jpg" },
    { title: "Wikimedia Commons: Iveco S-Way Prototype 2019 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_S-Way_Prototype_2019_2.jpg" },
    { title: "Wikimedia Commons: Gefahrguttransport Düsenkraftstoff 30 1863, 1.jpeg", url: "https://commons.wikimedia.org/wiki/File:Gefahrguttransport_D%C3%BCsenkraftstoff_30_1863,_1.jpeg" },
    { title: "Wikimedia Commons: Camion citerne à Pforzheim.jpg", url: "https://commons.wikimedia.org/wiki/File:Camion_citerne_%C3%A0_Pforzheim.jpg" },
    { title: "Wikimedia Commons: Stokota ППЦ для светлых нефтепродуктов.JPG", url: "https://commons.wikimedia.org/wiki/File:Stokota_%D0%9F%D0%9F%D0%A6_%D0%B4%D0%BB%D1%8F_%D1%81%D0%B2%D0%B5%D1%82%D0%BB%D1%8B%D1%85_%D0%BD%D0%B5%D1%84%D1%82%D0%B5%D0%BF%D1%80%D0%BE%D0%B4%D1%83%D0%BA%D1%82%D0%BE%D0%B2.JPG" },
    { title: "Wikimedia Commons: Camión cisterna de YPF en la Ruta Nacional 12 en Capioví (Argentina).jpg", url: "https://commons.wikimedia.org/wiki/File:Cami%C3%B3n_cisterna_de_YPF_en_la_Ruta_Nacional_12_en_Capiov%C3%AD_(Argentina).jpg" },
    { title: "Wikimedia Commons: Palletways-Megacamion-ejemplo.jpg", url: "https://commons.wikimedia.org/wiki/File:Palletways-Megacamion-ejemplo.jpg" },
    { title: "Wikimedia Commons: IVECO S-WAY SEITE.jpg", url: "https://commons.wikimedia.org/wiki/File:IVECO_S-WAY_SEITE.jpg" },
    { title: "Wikimedia Commons: Denain - Iveco S-Way d'Amazon (03).JPG", url: "https://commons.wikimedia.org/wiki/File:Denain_-_Iveco_S-Way_d%27Amazon_(03).JPG" },
  ],
  "proc-vehicle-iveco-turbostar": [
    { title: "Wikimedia Commons: Iveco TurboStar 190-38 1994 (9630433709).jpg", url: "https://commons.wikimedia.org/wiki/File:Iveco_TurboStar_190-38_1994_(9630433709).jpg" },
  ],
  "proc-vehicle-jeepney": [
    { title: "Wikipedia: Jeepney", url: "https://en.wikipedia.org/wiki/Jeepney" },
    { title: "Wikimedia Commons: 202403 A jeepney in Makati, Manila.jpg", url: "https://commons.wikimedia.org/wiki/File:202403_A_jeepney_in_Makati,_Manila.jpg" },
    { title: "Wikimedia Commons: Fairview Cubao Jeepney (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Fairview_Cubao_Jeepney_(cropped).jpg" },
  ],
  "proc-vehicle-jelcz-043": [
    { title: "Wikipedia: Jelcz", url: "https://en.wikipedia.org/wiki/Jelcz" },
    { title: "Wikimedia Commons: Jelcz 043 and P01 Pozna\u0144 RB1.JPG", url: "https://commons.wikimedia.org/wiki/File:Jelcz_043_and_P01_Pozna%C5%84_RB1.JPG" },
  ],
  "proc-vehicle-jingle-bus": [
    { title: "Wikipedia: Truck art in South Asia", url: "https://en.wikipedia.org/wiki/Truck_art_in_South_Asia" },
    { title: "Wikimedia Commons: London - Pakistani decorated bus.jpg", url: "https://commons.wikimedia.org/wiki/File:London_-_Pakistani_decorated_bus.jpg" },
  ],
  "proc-vehicle-junkers-ju52": [
    { title: "Wikipedia: Junkers Ju 52", url: "https://en.wikipedia.org/wiki/Junkers_Ju_52" },
    { title: "Wikimedia Commons: AAC.1 F-BBYB STA Ringway 1948 edited-2.jpg", url: "https://commons.wikimedia.org/wiki/File:AAC.1_F-BBYB_STA_Ringway_1948_edited-2.jpg" },
  ],
  "proc-vehicle-kamaz-5320": [
    { title: "Wikimedia Commons: \u0413\u0443\u043b\u044c\u0434\u0430\u043b\u0430, \u0430\u0441\u0441\u0435\u043d\u0438\u0437\u0430\u0442\u043e\u0440 \u041a\u0430\u043c\u0410\u0417-5320.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%93%D1%83%D0%BB%D1%8C%D0%B4%D0%B0%D0%BB%D0%B0,_%D0%B0%D1%81%D1%81%D0%B5%D0%BD%D0%B8%D0%B7%D0%B0%D1%82%D0%BE%D1%80_%D0%9A%D0%B0%D0%BC%D0%90%D0%97-5320.jpg" },
  ],
  "proc-vehicle-kamaz-54901": [
    { title: "Wikimedia Commons: \u041a\u0410\u041c\u0410\u0417-54901.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%90%D0%9C%D0%90%D0%97-54901.jpg" },
  ],
  "proc-vehicle-karosa-long": [
    { title: "Wikimedia Commons: Karosa b741 ta.jpg", url: "https://commons.wikimedia.org/wiki/File:Karosa_b741_ta.jpg" },
    { title: "Wikimedia Commons: Praha, V\u00edt\u011bzn\u00e9 n\u00e1m\u011bst\u00ed, Karosa B 941.jpg", url: "https://commons.wikimedia.org/wiki/File:Praha,_V%C3%ADt%C4%9Bzn%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Karosa_B_941.jpg" },
  ],
  "proc-vehicle-karosa-renault-citybus-12m": [
    { title: "Wikimedia Commons: DOD gar\u00e1\u017ee Vr\u0161ovice 2015, autobus Irisbus Citybus 12M, 3261 vy\u0159azen\u00fd, prav\u00fd bok.jpg", url: "https://commons.wikimedia.org/wiki/File:DOD_gar%C3%A1%C5%BEe_Vr%C5%A1ovice_2015,_autobus_Irisbus_Citybus_12M,_3261_vy%C5%99azen%C3%BD,_prav%C3%BD_bok.jpg" },
    { title: "Wikimedia Commons: 20180717-DPP-3223 (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:20180717-DPP-3223_(cropped).jpg" },
    { title: "Wikimedia Commons: Autobus 3212 zezadu, \u010ceskomoravsk\u00e1.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_3212_zezadu,_%C4%8Ceskomoravsk%C3%A1.jpg" },
    { title: "Wikimedia Commons: Mod\u0159any, autobus 1240 v zast\u00e1vce Komo\u0159any, \u010delo.jpg", url: "https://commons.wikimedia.org/wiki/File:Mod%C5%99any,_autobus_1240_v_zast%C3%A1vce_Komo%C5%99any,_%C4%8Delo.jpg" },
    { title: "Wikimedia Commons: Leti\u0161t\u011b Ruzyn\u011b, termin\u00e1l 1, Airport Express modr\u00fd, zezadu.jpg", url: "https://commons.wikimedia.org/wiki/File:Leti%C5%A1t%C4%9B_Ruzyn%C4%9B,_termin%C3%A1l_1,_Airport_Express_modr%C3%BD,_zezadu.jpg" },
    { title: "Wikimedia Commons: Hostavice, autobus 1025, zezadu.jpg", url: "https://commons.wikimedia.org/wiki/File:Hostavice,_autobus_1025,_zezadu.jpg" },
  ],
  "proc-vehicle-karosa-renault-citybus-18m": [
    { title: "Wikimedia Commons: Bus line 197 Irisbus Agora L - Citybus 18M.JPG", url: "https://commons.wikimedia.org/wiki/File:Bus_line_197_Irisbus_Agora_L_-_Citybus_18M.JPG" },
    { title: "Wikimedia Commons: DOD gar\u00e1\u017ee Vr\u0161ovice 2015, autobus Irisbus Citybus 18M.jpg", url: "https://commons.wikimedia.org/wiki/File:DOD_gar%C3%A1%C5%BEe_Vr%C5%A1ovice_2015,_autobus_Irisbus_Citybus_18M.jpg" },
    { title: "Wikimedia Commons: Bus line 253 Irisbus Agora L - Citybus 18M.JPG", url: "https://commons.wikimedia.org/wiki/File:Bus_line_253_Irisbus_Agora_L_-_Citybus_18M.JPG" },
    { title: "Wikimedia Commons: Praha, Kobylisy, Irisbus Citybus KL 6525 zep\u0159edu.jpg", url: "https://commons.wikimedia.org/wiki/File:Praha,_Kobylisy,_Irisbus_Citybus_KL_6525_zep%C5%99edu.jpg" },
  ],
  "proc-vehicle-karosa-short": [
    { title: "Wikimedia Commons: Karosa B 731, 7246.jpg", url: "https://commons.wikimedia.org/wiki/File:Karosa_B_731,_7246.jpg" },
    { title: "Wikimedia Commons: Karosa B 931 number 7458 in Brno.jpg", url: "https://commons.wikimedia.org/wiki/File:Karosa_B_931_number_7458_in_Brno.jpg" },
    { title: "Wikimedia Commons: B931E.jpg", url: "https://commons.wikimedia.org/wiki/File:B931E.jpg" },
  ],
  "proc-vehicle-karosa-sm11": [
    { title: "Wikipedia: Karosa \u0160M 11", url: "https://en.wikipedia.org/wiki/Karosa_%C5%A0M_11" },
    { title: "Wikimedia Commons: Bus \u0160M11 Brno(1).jpg", url: "https://commons.wikimedia.org/wiki/File:Bus_%C5%A0M11_Brno(1).jpg" },
    { title: "Wikimedia Commons: St\u0159e\u0161ovice, Karosa \u0160M 11.jpg", url: "https://commons.wikimedia.org/wiki/File:St%C5%99e%C5%A1ovice,_Karosa_%C5%A0M_11.jpg" },
    { title: "Wikimedia Commons: Muzeum MHD, autobus \u0160M 11, zezadu.jpg", url: "https://commons.wikimedia.org/wiki/File:Muzeum_MHD,_autobus_%C5%A0M_11,_zezadu.jpg" },
    { title: "Wikimedia Commons: T3SUCS 7269 a \u0160M11 7135 vozovna St\u0159e\u0161ovice.jpg", url: "https://commons.wikimedia.org/wiki/File:T3SUCS_7269_a_%C5%A0M11_7135_vozovna_St%C5%99e%C5%A1ovice.jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, autobus \u0160M 11.JPG", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_autobus_%C5%A0M_11.JPG" },
    { title: "Wikimedia Commons: Ostrava, Karosa \u0160M 11 (zadek).jpg", url: "https://commons.wikimedia.org/wiki/File:Ostrava,_Karosa_%C5%A0M_11_(zadek).jpg" },
    { title: "Wikimedia Commons: \u010cEZ Arena Ostrava 2007 - Flickr - Infodad (58).jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8CEZ_Arena_Ostrava_2007_-_Flickr_-_Infodad_(58).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2016, Karosa \u0160M 11 (2).JPG", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2016,_Karosa_%C5%A0M_11_(2).JPG" },
  ],
  "proc-vehicle-kei-truck": [
    { title: "Wikimedia Commons: Suzuki Carry 405.JPG", url: "https://commons.wikimedia.org/wiki/File:Suzuki_Carry_405.JPG" },
  ],
  "proc-vehicle-kenworth-c500-log": [
    { title: "Wikimedia Commons: Kenworth C500 Cement Mixer Truck.jpg", url: "https://commons.wikimedia.org/wiki/File:Kenworth_C500_Cement_Mixer_Truck.jpg" },
    { title: "Wikimedia Commons: Oil truck 006 - Arnegard North Dakota - 2013-07-07 (9309110699).jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_truck_006_-_Arnegard_North_Dakota_-_2013-07-07_(9309110699).jpg" },
    { title: "Wikimedia Commons: Abandoned truck shows a hard life 2010 - panoramio.jpg", url: "https://commons.wikimedia.org/wiki/File:Abandoned_truck_shows_a_hard_life_2010_-_panoramio.jpg" },
    { title: "Wikimedia Commons: Logging truck on the new bridge (52113403039).jpg", url: "https://commons.wikimedia.org/wiki/File:Logging_truck_on_the_new_bridge_(52113403039).jpg" },
    { title: "Wikimedia Commons: Main Street Bridge reconstruction, 2005-2010 138.jpg", url: "https://commons.wikimedia.org/wiki/File:Main_Street_Bridge_reconstruction,_2005-2010_138.jpg" },
    { title: "Wikimedia Commons: Andrew Scheer in Alberta - 2018 (31455822707).jpg", url: "https://commons.wikimedia.org/wiki/File:Andrew_Scheer_in_Alberta_-_2018_(31455822707).jpg" },
    { title: "Wikimedia Commons: California Log Truck.jpg", url: "https://commons.wikimedia.org/wiki/File:California_Log_Truck.jpg" },
    { title: "Wikimedia Commons: Logging truck seen at Sky Londa.jpg", url: "https://commons.wikimedia.org/wiki/File:Logging_truck_seen_at_Sky_Londa.jpg" },
    { title: "Wikimedia Commons: B double logging truck in Australia.jpg", url: "https://commons.wikimedia.org/wiki/File:B_double_logging_truck_in_Australia.jpg" },
  ],
  "proc-vehicle-kenworth-k100": [
    { title: "Wikimedia Commons: Kenworth K100 1973 at Legendy 2019 in Prague.jpg", url: "https://commons.wikimedia.org/wiki/File:Kenworth_K100_1973_at_Legendy_2019_in_Prague.jpg" },
  ],
  "proc-vehicle-kenworth-t680": [
    { title: "Wikimedia Commons: Kenworth T680 in Hesperia, white.JPG", url: "https://commons.wikimedia.org/wiki/File:Kenworth_T680_in_Hesperia,_white.JPG" },
  ],
  "proc-vehicle-kenworth-t909-road-train": [
    { title: "Wikimedia Commons: 00 4591 Road train - Great Northern Highway (Western Australia).jpg", url: "https://commons.wikimedia.org/wiki/File:00_4591_Road_train_-_Great_Northern_Highway_(Western_Australia).jpg" },
  ],
  "proc-vehicle-kenworth-w900": [
    { title: "Wikipedia: Kenworth W900", url: "https://en.wikipedia.org/wiki/Kenworth_W900" },
    { title: "Wikimedia Commons: Haycock Petroleum Kenworth W900L tanker (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Haycock_Petroleum_Kenworth_W900L_tanker_(2).jpg" },
    { title: "Wikimedia Commons: Kenworth W900 semi in red.jpg", url: "https://commons.wikimedia.org/wiki/File:Kenworth_W900_semi_in_red.jpg" },
    { title: "Wikimedia Commons: Bakersfield, (CA) Truck Kenworth at Flying J Travel Plaza (4).jpg", url: "https://commons.wikimedia.org/wiki/File:Bakersfield,_(CA)_Truck_Kenworth_at_Flying_J_Travel_Plaza_(4).jpg" },
    { title: "Wikimedia Commons: Kenworth W900 in pink and white (Garten Trucking, CT).jpg", url: "https://commons.wikimedia.org/wiki/File:Kenworth_W900_in_pink_and_white_(Garten_Trucking,_CT).jpg" },
    { title: "Wikimedia Commons: Loves Freightliner tanker truck, southern Oklahoma.jpg", url: "https://commons.wikimedia.org/wiki/File:Loves_Freightliner_tanker_truck,_southern_Oklahoma.jpg" },
    { title: "Wikimedia Commons: KenworthTruckRed.jpg", url: "https://commons.wikimedia.org/wiki/File:KenworthTruckRed.jpg" },
    { title: "Wikimedia Commons: Tweed Transport Kenworth W900L Right-Side.jpg", url: "https://commons.wikimedia.org/wiki/File:Tweed_Transport_Kenworth_W900L_Right-Side.jpg" },
    { title: "Wikimedia Commons: Tweed Transport Kenworth W900L Front.jpg", url: "https://commons.wikimedia.org/wiki/File:Tweed_Transport_Kenworth_W900L_Front.jpg" },
    { title: "Wikimedia Commons: Tweed Transport Kenworth W900L Right-Quarter.jpg", url: "https://commons.wikimedia.org/wiki/File:Tweed_Transport_Kenworth_W900L_Right-Quarter.jpg" },
    { title: "Wikimedia Commons: Bakersfield, (CA) Truck Kenworth at Flying J Travel Plaza (5).jpg", url: "https://commons.wikimedia.org/wiki/File:Bakersfield,_(CA)_Truck_Kenworth_at_Flying_J_Travel_Plaza_(5).jpg" },
    { title: "Wikimedia Commons: Haycock Petroleum Kenworth W900L tanker (3).jpg", url: "https://commons.wikimedia.org/wiki/File:Haycock_Petroleum_Kenworth_W900L_tanker_(3).jpg" },
  ],
  "proc-vehicle-king-long-coach": [
    { title: "Wikipedia: King Long", url: "https://en.wikipedia.org/wiki/King_Long" },
    { title: "Wikimedia Commons: King Long KLQ 6118GQ bus in Damascus.JPG", url: "https://commons.wikimedia.org/wiki/File:King_Long_KLQ_6118GQ_bus_in_Damascus.JPG" },
  ],
  "proc-vehicle-kinki-sharyo-lrv": [
    { title: "Wikipedia: Kinki Sharyo", url: "https://en.wikipedia.org/wiki/Kinki_Sharyo" },
    { title: "Wikimedia Commons: Phoenix Kinki Sharyo LRV Cab.jpg", url: "https://commons.wikimedia.org/wiki/File:Phoenix_Kinki_Sharyo_LRV_Cab.jpg" },
  ],
  "proc-vehicle-kolkata-tram": [
    { title: "Wikipedia: Trams in Kolkata", url: "https://en.wikipedia.org/wiki/Trams_in_Kolkata" },
    { title: "Wikimedia Commons: A tram in Calcutta - LIFE.jpg", url: "https://commons.wikimedia.org/wiki/File:A_tram_in_Calcutta_-_LIFE.jpg" },
  ],
  "proc-vehicle-koncar-tmk2200": [
    { title: "Wikipedia: TMK 2200", url: "https://en.wikipedia.org/wiki/TMK_2200" },
    { title: "Wikimedia Commons: Zg tram1-2.jpg", url: "https://commons.wikimedia.org/wiki/File:Zg_tram1-2.jpg" },
  ],
  "proc-vehicle-konstal-105n": [
    { title: "Wikipedia: Konstal 105N", url: "https://en.wikipedia.org/wiki/Konstal_105N" },
    { title: "Wikimedia Commons: 105N Gda\u0144sk.jpg", url: "https://commons.wikimedia.org/wiki/File:105N_Gda%C5%84sk.jpg" },
    { title: "Wikimedia Commons: Konstal 105N Pozna\u0144 RB2.JPG", url: "https://commons.wikimedia.org/wiki/File:Konstal_105N_Pozna%C5%84_RB2.JPG" },
  ],
  "proc-vehicle-kraz-255": [
    { title: "Wikipedia: KrAZ-255", url: "https://en.wikipedia.org/wiki/KrAZ-255" },
    { title: "Wikimedia Commons: Finnish Artillery Museum 009 - KrAZ-255 PMP (26792351279).jpg", url: "https://commons.wikimedia.org/wiki/File:Finnish_Artillery_Museum_009_-_KrAZ-255_PMP_(26792351279).jpg" },
  ],
  "proc-vehicle-ktm-5": [
    { title: "Wikipedia: KTM-5", url: "https://en.wikipedia.org/wiki/KTM-5" },
    { title: "Wikimedia Commons: Tram 71-605 in Yaroslavl 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_71-605_in_Yaroslavl_01.jpg" },
  ],
  "proc-vehicle-kvag-gt4": [
    { title: "Wikipedia (de): Maschinenfabrik Esslingen GT4", url: "https://de.wikipedia.org/wiki/Maschinenfabrik_Esslingen_GT4" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Stuttgart Stra\u00dfenbahnmuseum GT4 632.jpg", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Stra%C3%9Fenbahnmuseum_GT4_632.jpg" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Stuttgart Stra\u00dfenbahnmuseum GT4 631.jpg", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Stra%C3%9Fenbahnmuseum_GT4_631.jpg" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Stuttgart Mercedesstra\u00dfe GT4 629.jpg", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_629.jpg" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Stuttgart Mercedesstra\u00dfe GT4 632.jpg", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_632.jpg" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Stuttgart Mercedesstra\u00dfe GT4 632 hinten.JPG", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Stuttgart_Mercedesstra%C3%9Fe_GT4_632_hinten.JPG" },
  ],
  "proc-vehicle-kyiv-12": [
    { title: "Wikimedia Commons: \u041a\u0438\u0457\u0432-12.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%B8%D1%97%D0%B2-12.jpg" },
  ],
  "proc-vehicle-laz-695": [
    { title: "Wikipedia: LAZ-695", url: "https://en.wikipedia.org/wiki/LAZ-695" },
    { title: "Wikimedia Commons: Bus LAZ-695M cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:Bus_LAZ-695M_cropped.jpg" },
    { title: "Wikimedia Commons: LAZ-695N in Chkalovsk.jpg", url: "https://commons.wikimedia.org/wiki/File:LAZ-695N_in_Chkalovsk.jpg" },
  ],
  "proc-vehicle-learjet-35": [
    { title: "Wikipedia: Learjet 35", url: "https://en.wikipedia.org/wiki/Learjet_35" },
    { title: "Wikimedia Commons: LJ-3 LJ35 FinAirForce (6777135457).jpg", url: "https://commons.wikimedia.org/wiki/File:LJ-3_LJ35_FinAirForce_(6777135457).jpg" },
  ],
  "proc-vehicle-let-l410": [
    { title: "Wikipedia: Let L-410 Turbolet", url: "https://en.wikipedia.org/wiki/Let_L-410_Turbolet" },
    { title: "Wikimedia Commons: Green Bird (F-OIXG) (9718636097).jpg", url: "https://commons.wikimedia.org/wiki/File:Green_Bird_(F-OIXG)_(9718636097).jpg" },
  ],
  "proc-vehicle-leyland-atlantean": [
    { title: "Wikipedia: Leyland Atlantean", url: "https://en.wikipedia.org/wiki/Leyland_Atlantean" },
    { title: "Wikimedia Commons: 1016 Leyland PDR1A-1 Atlantean in Junee.jpg", url: "https://commons.wikimedia.org/wiki/File:1016_Leyland_PDR1A-1_Atlantean_in_Junee.jpg" },
    { title: "Wikimedia Commons: Delaine Atlantean 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Delaine_Atlantean_2.jpg" },
  ],
  "proc-vehicle-leyland-national": [
    { title: "Wikipedia: Leyland National", url: "https://en.wikipedia.org/wiki/Leyland_National" },
    { title: "Wikimedia Commons: Hague Bus Museum bus, 1975 Leyland National (27-69-GB), Westnederland 3114, Showbus UK 2002.jpg", url: "https://commons.wikimedia.org/wiki/File:Hague_Bus_Museum_bus,_1975_Leyland_National_(27-69-GB),_Westnederland_3114,_Showbus_UK_2002.jpg" },
    { title: "Wikimedia Commons: Greater Manchester PTE Leyland National at Whitehaven Harbour (geograph 7167138).jpg", url: "https://commons.wikimedia.org/wiki/File:Greater_Manchester_PTE_Leyland_National_at_Whitehaven_Harbour_(geograph_7167138).jpg" },
    { title: "Wikimedia Commons: MAN 30N nearside, Leyland National 53.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_30N_nearside,_Leyland_National_53.jpg" },
    { title: "Wikimedia Commons: MAN 30N offside rear, Leyland National 53.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_30N_offside_rear,_Leyland_National_53.jpg" },
    { title: "Wikimedia Commons: MAN 30N, Leyland National 53.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_30N,_Leyland_National_53.jpg" },
    { title: "Wikimedia Commons: Ulsterbus bus 1600 (EOI 8060) 1972 Leyland National, 1980 Bangor bus rally.jpg", url: "https://commons.wikimedia.org/wiki/File:Ulsterbus_bus_1600_(EOI_8060)_1972_Leyland_National,_1980_Bangor_bus_rally.jpg" },
  ],
  "proc-vehicle-liaz-100": [
    { title: "Wikimedia Commons: LIAZ 110 valn\u00edk Lib\u0161t\u00e1t - 8403.JPG", url: "https://commons.wikimedia.org/wiki/File:LIAZ_110_valn%C3%ADk_Lib%C5%A1t%C3%A1t_-_8403.JPG" },
  ],
  "proc-vehicle-liaz-5292": [
    { title: "Wikipedia: LiAZ-5292", url: "https://en.wikipedia.org/wiki/LiAZ-5292" },
    { title: "Wikimedia Commons: LiAZ-5292.21 17449.jpg", url: "https://commons.wikimedia.org/wiki/File:LiAZ-5292.21_17449.jpg" },
    { title: "Wikimedia Commons: LiAZ-5292 in Moscow 2.jpg", url: "https://commons.wikimedia.org/wiki/File:LiAZ-5292_in_Moscow_2.jpg" },
  ],
  "proc-vehicle-liaz-677": [
    { title: "Wikipedia: LiAZ-677", url: "https://en.wikipedia.org/wiki/LiAZ-677" },
    { title: "Wikimedia Commons: Gagarinsky District bus \u0412677\u041d\u0422750 2023-02 Kosygina Street LiAZ-677M 220.jpg", url: "https://commons.wikimedia.org/wiki/File:Gagarinsky_District_bus_%D0%92677%D0%9D%D0%A2750_2023-02_Kosygina_Street_LiAZ-677M_220.jpg" },
    { title: "Wikimedia Commons: \u041b\u0438\u0410\u0417 677.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9B%D0%B8%D0%90%D0%97_677.jpg" },
    { title: "Wikimedia Commons: \u041f\u0430\u0440\u0430\u0434 \u0430\u0432\u0442\u043e\u0431\u0443\u0441\u043e\u0432-2015, \u041c\u043e\u0441\u043a\u0432\u0430. \u041b\u0438\u0410\u0417-677, \u0432\u0438\u0434 \u0441\u0437\u0430\u0434\u0438.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B0%D1%80%D0%B0%D0%B4_%D0%B0%D0%B2%D1%82%D0%BE%D0%B1%D1%83%D1%81%D0%BE%D0%B2-2015,_%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0._%D0%9B%D0%B8%D0%90%D0%97-677,_%D0%B2%D0%B8%D0%B4_%D1%81%D0%B7%D0%B0%D0%B4%D0%B8.jpg" },
    { title: "Wikimedia Commons: \u041f\u0430\u0440\u0430\u0434 \u0430\u0432\u0442\u043e\u0431\u0443\u0441\u043e\u0432-2015, \u041c\u043e\u0441\u043a\u0432\u0430. \u041b\u0438\u0410\u0417-677, \u0432\u0438\u0434 \u0441\u0431\u043e\u043a\u0443.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B0%D1%80%D0%B0%D0%B4_%D0%B0%D0%B2%D1%82%D0%BE%D0%B1%D1%83%D1%81%D0%BE%D0%B2-2015,_%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0._%D0%9B%D0%B8%D0%90%D0%97-677,_%D0%B2%D0%B8%D0%B4_%D1%81%D0%B1%D0%BE%D0%BA%D1%83.jpg" },
    { title: "Wikimedia Commons: Noginsk bus \u0410\u041c630 50 2006-10 1159714592 Noginsk bus station LiAZ-677.JPG", url: "https://commons.wikimedia.org/wiki/File:Noginsk_bus_%D0%90%D0%9C630_50_2006-10_1159714592_Noginsk_bus_station_LiAZ-677.JPG" },
    { title: "Wikimedia Commons: Noginsk bus \u0410\u041c628 50 2007-02 1171113569 Noginsk bus station LiAZ-677.JPG", url: "https://commons.wikimedia.org/wiki/File:Noginsk_bus_%D0%90%D0%9C628_50_2007-02_1171113569_Noginsk_bus_station_LiAZ-677.JPG" },
    { title: "Wikimedia Commons: \u0416\u0443\u043a\u043e\u0432\u0441\u043a\u0438\u0439, \u0430\u0432\u0442\u043e\u0431\u0443\u0441 \u041b\u0438\u0410\u0417-677\u041c 666 \u041a666\u041c\u041090 \u041c\u043e\u0441\u0442\u0440\u0430\u043d\u0441\u0430\u0432\u0442\u043e (14720632594).jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%96%D1%83%D0%BA%D0%BE%D0%B2%D1%81%D0%BA%D0%B8%D0%B9,_%D0%B0%D0%B2%D1%82%D0%BE%D0%B1%D1%83%D1%81_%D0%9B%D0%B8%D0%90%D0%97-677%D0%9C_666_%D0%9A666%D0%9C%D0%9090_%D0%9C%D0%BE%D1%81%D1%82%D1%80%D0%B0%D0%BD%D1%81%D0%B0%D0%B2%D1%82%D0%BE_(14720632594).jpg" },
    { title: "Wikimedia Commons: Moscow bus 2026-09 1789487950 Moscow transport museum LiAZ-677.JPG", url: "https://commons.wikimedia.org/wiki/File:Moscow_bus_2026-09_1789487950_Moscow_transport_museum_LiAZ-677.JPG" },
  ],
  "proc-vehicle-liebherr-ltm": [
    { title: "Wikimedia Commons: Liebherr LTM 1100-5.1.jpg", url: "https://commons.wikimedia.org/wiki/File:Liebherr_LTM_1100-5.1.jpg" },
  ],
  "proc-vehicle-lisbon-articulado": [
    { title: "Wikipedia: Trams in Lisbon", url: "https://en.wikipedia.org/wiki/Trams_in_Lisbon" },
    { title: "Wikimedia Commons: Trams de Lisbonne, Tram 502.jpg", url: "https://commons.wikimedia.org/wiki/File:Trams_de_Lisbonne,_Tram_502.jpg" },
    { title: "Wikimedia Commons: CarrrisTram502route15(2016).jpg", url: "https://commons.wikimedia.org/wiki/File:CarrrisTram502route15(2016).jpg" },
    { title: "Wikimedia Commons: CarrrisTram504(tr\u00e1s)2016.jpg", url: "https://commons.wikimedia.org/wiki/File:CarrrisTram504(tr%C3%A1s)2016.jpg" },
    { title: "Wikimedia Commons: Lisboa 0323 (18903185854).jpg", url: "https://commons.wikimedia.org/wiki/File:Lisboa_0323_(18903185854).jpg" },
    { title: "Wikimedia Commons: Carris Tram route 15 Lisbon 12 2016 9832.jpg", url: "https://commons.wikimedia.org/wiki/File:Carris_Tram_route_15_Lisbon_12_2016_9832.jpg" },
    { title: "Wikimedia Commons: Carris - 501 - Flickr - antoniovera1.jpg", url: "https://commons.wikimedia.org/wiki/File:Carris_-_501_-_Flickr_-_antoniovera1.jpg" },
    { title: "Wikimedia Commons: Tram Lissabon nei.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_Lissabon_nei.jpg" },
    { title: "Wikimedia Commons: CCFL510(2009)15E.jpg", url: "https://commons.wikimedia.org/wiki/File:CCFL510(2009)15E.jpg" },
    { title: "Wikimedia Commons: Trams de Lisbonne, Tram 509.jpg", url: "https://commons.wikimedia.org/wiki/File:Trams_de_Lisbonne,_Tram_509.jpg" },
  ],
  "proc-vehicle-lisbon-remodelado": [
    { title: "Wikipedia: Trams in Lisbon", url: "https://en.wikipedia.org/wiki/Trams_in_Lisbon" },
    { title: "Wikimedia Commons: El\u00e9trico de Lisboa (120FAITH 3364) (37354870041).jpg", url: "https://commons.wikimedia.org/wiki/File:El%C3%A9trico_de_Lisboa_(120FAITH_3364)_(37354870041).jpg" },
  ],
  "proc-vehicle-lm-68": [
    { title: "Wikipedia: LM-68M", url: "https://en.wikipedia.org/wiki/LM-68M" },
    { title: "Wikimedia Commons: Saint Petersburg tram 6249 2012-09 1348918600 Trinity Bridge LM-68.JPG", url: "https://commons.wikimedia.org/wiki/File:Saint_Petersburg_tram_6249_2012-09_1348918600_Trinity_Bridge_LM-68.JPG" },
  ],
  "proc-vehicle-lockheed-constellation": [
    { title: "Wikipedia: Lockheed L-1049 Super Constellation", url: "https://en.wikipedia.org/wiki/Lockheed_L-1049_Super_Constellation" },
    { title: "Wikimedia Commons: Air India L-1049G Super Constellation at Prague Airport.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_India_L-1049G_Super_Constellation_at_Prague_Airport.jpg" },
  ],
  "proc-vehicle-lockheed-electra": [
    { title: "Wikipedia: Lockheed L-188 Electra", url: "https://en.wikipedia.org/wiki/Lockheed_L-188_Electra" },
    { title: "Wikimedia Commons: Atlantic.airlines.electra.g-lofd.arp.jpg", url: "https://commons.wikimedia.org/wiki/File:Atlantic.airlines.electra.g-lofd.arp.jpg" },
  ],
  "proc-vehicle-lockheed-l100": [
    { title: "Wikipedia: Lockheed L-100 Hercules", url: "https://en.wikipedia.org/wiki/Lockheed_L-100_Hercules" },
    { title: "Wikimedia Commons: Air Botswana Cargo Lockheed L-100-30 Hercules (L-382G) Marmet.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Botswana_Cargo_Lockheed_L-100-30_Hercules_(L-382G)_Marmet.jpg" },
  ],
  "proc-vehicle-lockheed-tristar": [
    { title: "Wikipedia: Lockheed L-1011 TriStar", url: "https://en.wikipedia.org/wiki/Lockheed_L-1011_TriStar" },
    { title: "Wikimedia Commons: Air Canada Lockheed L-1011 TriStar CF-TNF 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Canada_Lockheed_L-1011_TriStar_CF-TNF_03.jpg" },
    { title: "Wikimedia Commons: Air India Lockheed L-1011-500 TriStar at Lisbon Airport.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_India_Lockheed_L-1011-500_TriStar_at_Lisbon_Airport.jpg" },
  ],
  "proc-vehicle-lohr-car-transporter": [
    { title: "Wikimedia Commons: Chinese car transporter.jpg", url: "https://commons.wikimedia.org/wiki/File:Chinese_car_transporter.jpg" },
  ],
  "proc-vehicle-mack-anthem": [
    { title: "Wikipedia: Mack Anthem", url: "https://en.wikipedia.org/wiki/Mack_Anthem" },
    { title: "Wikimedia Commons: 2025 Mack Anthem 6x4 tractor (Stand Up Sleeper) in Lacquer Red, front right.jpg", url: "https://commons.wikimedia.org/wiki/File:2025_Mack_Anthem_6x4_tractor_(Stand_Up_Sleeper)_in_Lacquer_Red,_front_right.jpg" },
  ],
  "proc-vehicle-mack-b61": [
    { title: "Wikimedia Commons: Mack B61, VCV Australia, Brisbane South Branch, 2023, 04.jpg", url: "https://commons.wikimedia.org/wiki/File:Mack_B61,_VCV_Australia,_Brisbane_South_Branch,_2023,_04.jpg" },
  ],
  "proc-vehicle-mack-granite-dump": [
    { title: "Wikimedia Commons: Mack CV 713 Granite 2007 (9193953079) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Mack_CV_713_Granite_2007_(9193953079)_(cropped).jpg" },
    { title: "Wikimedia Commons: Dump truck full of debris.jpg", url: "https://commons.wikimedia.org/wiki/File:Dump_truck_full_of_debris.jpg" },
    { title: "Wikimedia Commons: NCDOT-Mack-dump-truck-20110706-5957557063.jpg", url: "https://commons.wikimedia.org/wiki/File:NCDOT-Mack-dump-truck-20110706-5957557063.jpg" },
    { title: "Wikimedia Commons: MackDumpTruck.jpg", url: "https://commons.wikimedia.org/wiki/File:MackDumpTruck.jpg" },
    { title: "Wikimedia Commons: Mack Granite.JPG", url: "https://commons.wikimedia.org/wiki/File:Mack_Granite.JPG" },
    { title: "Wikimedia Commons: 2011 Mack GU813 Dump in Mack White, Front Left, 04-03-2022.jpg", url: "https://commons.wikimedia.org/wiki/File:2011_Mack_GU813_Dump_in_Mack_White,_Front_Left,_04-03-2022.jpg" },
    { title: "Wikimedia Commons: Walnut St blocked BM2023.agr.jpg", url: "https://commons.wikimedia.org/wiki/File:Walnut_St_blocked_BM2023.agr.jpg" },
    { title: "Wikimedia Commons: HWY 2024-06-11 Div 3 Hurricane prep -451-103.jpg", url: "https://commons.wikimedia.org/wiki/File:HWY_2024-06-11_Div_3_Hurricane_prep_-451-103.jpg" },
  ],
  "proc-vehicle-magirus-ladder": [
    { title: "Wikimedia Commons: DSC06050 DL, Iveco Magirus 160E30, Feuerwehr der Stadt Wien, Front Right, 2023-10.jpg", url: "https://commons.wikimedia.org/wiki/File:DSC06050_DL,_Iveco_Magirus_160E30,_Feuerwehr_der_Stadt_Wien,_Front_Right,_2023-10.jpg" },
  ],
  "proc-vehicle-magirus-saturn": [
    { title: "Wikimedia Commons: Magirus Deutz Muni front.jpg", url: "https://commons.wikimedia.org/wiki/File:Magirus_Deutz_Muni_front.jpg" },
  ],
  "proc-vehicle-man-cla": [
    { title: "Wikipedia: MAN CLA", url: "https://en.wikipedia.org/wiki/MAN_CLA" },
    { title: "Wikimedia Commons: PNP Man CLA 18.300 Police Truck (Original Work).jpg", url: "https://commons.wikimedia.org/wiki/File:PNP_Man_CLA_18.300_Police_Truck_(Original_Work).jpg" },
  ],
  "proc-vehicle-man-f8": [
    { title: "Wikimedia Commons: MAN F8 M\u00f6belwagen.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_F8_M%C3%B6belwagen.jpg" },
    { title: "Wikimedia Commons: MAN F8 Koffer.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_F8_Koffer.jpg" },
  ],
  "proc-vehicle-man-lions-city": [
    { title: "Wikipedia: MAN Lion's City", url: "https://en.wikipedia.org/wiki/MAN_Lion's_City" },
    { title: "Wikimedia Commons: SL MAN Lion's City NL253 Hybrid 4842, T-Centralen, 2019 (01).jpg", url: "https://commons.wikimedia.org/wiki/File:SL_MAN_Lion%27s_City_NL253_Hybrid_4842,_T-Centralen,_2019_(01).jpg" },
    { title: "Wikimedia Commons: Bus 547 Stadtwerke Baden-Baden (MAN Lion's City Hybrid).jpg", url: "https://commons.wikimedia.org/wiki/File:Bus_547_Stadtwerke_Baden-Baden_(MAN_Lion%27s_City_Hybrid).jpg" },
  ],
  "proc-vehicle-man-sl200": [
    { title: "Wikipedia: MAN SL200", url: "https://en.wikipedia.org/wiki/MAN_SL200" },
    { title: "Wikimedia Commons: SL200-hannover.jpg", url: "https://commons.wikimedia.org/wiki/File:SL200-hannover.jpg" },
    { title: "Wikimedia Commons: SL200-weihrauch.jpg", url: "https://commons.wikimedia.org/wiki/File:SL200-weihrauch.jpg" },
  ],
  "proc-vehicle-man-tgl": [
    { title: "Wikimedia Commons: Scania G410 & MAN TGL 12.220, RWG Westerstede-Klamperesch (2023).jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_G410_%26_MAN_TGL_12.220,_RWG_Westerstede-Klamperesch_(2023).jpg" },
    { title: "Wikimedia Commons: MAN TGL Lenz Abschleppdienst.jpg", url: "https://commons.wikimedia.org/wiki/File:MAN_TGL_Lenz_Abschleppdienst.jpg" },
  ],
  "proc-vehicle-marcopolo-paradiso-dd": [
    { title: "Wikipedia: Marcopolo Paradiso", url: "https://en.wikipedia.org/wiki/Marcopolo_Paradiso" },
    { title: "Wikimedia Commons: Paradiso G8 1200 da Ande Transportes.jpg", url: "https://commons.wikimedia.org/wiki/File:Paradiso_G8_1200_da_Ande_Transportes.jpg" },
    { title: "Wikimedia Commons: Paradiso G8 da Transportes \u00danica.jpg", url: "https://commons.wikimedia.org/wiki/File:Paradiso_G8_da_Transportes_%C3%9Anica.jpg" },
  ],
  "proc-vehicle-marcopolo-torino": [
    { title: "Wikimedia Commons: Torino14.JPG", url: "https://commons.wikimedia.org/wiki/File:Torino14.JPG" },
    { title: "Wikimedia Commons: Torino99.JPG", url: "https://commons.wikimedia.org/wiki/File:Torino99.JPG" },
  ],
  "proc-vehicle-matatu": [
    { title: "Wikipedia: Matatu", url: "https://en.wikipedia.org/wiki/Matatu" },
    { title: "Wikimedia Commons: 2022Matatu.jpg", url: "https://commons.wikimedia.org/wiki/File:2022Matatu.jpg" },
    { title: "Wikimedia Commons: Blue Hot Wheels themed matatu in Nairobi.jpg", url: "https://commons.wikimedia.org/wiki/File:Blue_Hot_Wheels_themed_matatu_in_Nairobi.jpg" },
  ],
  "proc-vehicle-maz-500": [
    { title: "Wikipedia: MAZ-500", url: "https://en.wikipedia.org/wiki/MAZ-500" },
    { title: "Wikimedia Commons: MAZ-500 (Belagro-2019) 02.jpg", url: "https://commons.wikimedia.org/wiki/File:MAZ-500_(Belagro-2019)_02.jpg" },
  ],
  "proc-vehicle-mb-actros": [
    { title: "Wikipedia: Mercedes-Benz Actros", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Actros" },
    { title: "Wikimedia Commons: 2018-09-14 (501) Mercedes-Benz Actros 1845 of Pillar trans at ASFINAG Raststation Viehdorf, Austria.jpg", url: "https://commons.wikimedia.org/wiki/File:2018-09-14_(501)_Mercedes-Benz_Actros_1845_of_Pillar_trans_at_ASFINAG_Raststation_Viehdorf,_Austria.jpg" },
    { title: "Wikimedia Commons: Mercedes-Benz Actros (2018) 1Y7A6189.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Actros_(2018)_1Y7A6189.jpg" },
  ],
  "proc-vehicle-mb-arocs": [
    { title: "Wikimedia Commons: MERCEDES-BENZ Arocs 963-8-H, Aasloop.jpg", url: "https://commons.wikimedia.org/wiki/File:MERCEDES-BENZ_Arocs_963-8-H,_Aasloop.jpg" },
  ],
  "proc-vehicle-mb-citaro": [
    { title: "Wikipedia: Mercedes-Benz Citaro", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Citaro" },
    { title: "Wikimedia Commons: Arriva 529.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_529.jpg" },
    { title: "Wikimedia Commons: Arriva 531.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_531.jpg" },
    { title: "Wikimedia Commons: Arriva 534.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_534.jpg" },
    { title: "Wikimedia Commons: Arriva 536.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_536.jpg" },
    { title: "Wikimedia Commons: Arriva 522.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_522.jpg" },
    { title: "Wikimedia Commons: Citaro Seite.jpg", url: "https://commons.wikimedia.org/wiki/File:Citaro_Seite.jpg" },
    { title: "Wikimedia Commons: ELavoir 2Gareroutiere2.JPG", url: "https://commons.wikimedia.org/wiki/File:ELavoir_2Gareroutiere2.JPG" },
    { title: "Wikimedia Commons: 351 EMT - Flickr - antoniovera1.jpg", url: "https://commons.wikimedia.org/wiki/File:351_EMT_-_Flickr_-_antoniovera1.jpg" },
  ],
  "proc-vehicle-mb-citaro-blue": [
    { title: "Wikipedia: Mercedes-Benz Citaro", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Citaro" },
    { title: "Wikimedia Commons: SBG S\xfcdbadenBus, blau, Mercedes-Benz Citaro.jpg", url: "https://commons.wikimedia.org/wiki/File:SBG_S%C3%BCdbadenBus,_blau,_Mercedes-Benz_Citaro.jpg" },
    { title: "Wikimedia Commons: ELavoir 2Gareroutiere2.JPG", url: "https://commons.wikimedia.org/wiki/File:ELavoir_2Gareroutiere2.JPG" },
    { title: "Wikimedia Commons: 5. autobuss uz Me\u017eciema ielas.jpg", url: "https://commons.wikimedia.org/wiki/File:5._autobuss_uz_Me%C5%BEciema_ielas.jpg" },
  ],
  "proc-vehicle-mb-ecitaro": [
    { title: "Wikipedia: Mercedes-Benz Citaro", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Citaro" },
    { title: "Wikimedia Commons: Mercedes Benz eCitaro bvg Berlin (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes_Benz_eCitaro_bvg_Berlin_(cropped).jpg" },
    { title: "Wikimedia Commons: 2010 09 27 Hannover 151150 (8599634777).jpg", url: "https://commons.wikimedia.org/wiki/File:2010_09_27_Hannover_151150_(8599634777).jpg" },
  ],
  "proc-vehicle-mb-econic": [
    { title: "Wikipedia: Mercedes-Benz Econic", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Econic" },
    { title: "Wikimedia Commons: Freightliner EconicSD - Front and right side IAA 2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Freightliner_EconicSD_-_Front_and_right_side_IAA_2018.jpg" },
  ],
  "proc-vehicle-mb-kurzhauber": [
    { title: "Wikimedia Commons: Mercedes-Benz Kurzhauber IMG 20220508 151720.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Kurzhauber_IMG_20220508_151720.jpg" },
  ],
  "proc-vehicle-mb-l1113": [
    { title: "Wikimedia Commons: Oslo - Mercedes-Benz 1113.jpg", url: "https://commons.wikimedia.org/wiki/File:Oslo_-_Mercedes-Benz_1113.jpg" },
  ],
  "proc-vehicle-mb-ng": [
    { title: "Wikimedia Commons: Mercedes Benz NG 1632.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes_Benz_NG_1632.jpg" },
    { title: "Wikimedia Commons: Mercedes-Benz NG 1632 Sattelschlepper.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_NG_1632_Sattelschlepper.jpg" },
  ],
  "proc-vehicle-mb-o302": [
    { title: "Wikipedia: Mercedes-Benz O302", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_O302" },
    { title: "Wikimedia Commons: Mercedes Benz O302.Behind.JPG", url: "https://commons.wikimedia.org/wiki/File:Mercedes_Benz_O302.Behind.JPG" },
  ],
  "proc-vehicle-mb-o305": [
    { title: "Wikipedia: Mercedes-Benz O305", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_O305" },
    { title: "Wikimedia Commons: Mercedes-Benz O 305 Heppenheim 100 1915.JPG", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_O_305_Heppenheim_100_1915.JPG" },
    { title: "Wikimedia Commons: MBO305-307-Transperth.JPG", url: "https://commons.wikimedia.org/wiki/File:MBO305-307-Transperth.JPG" },
    { title: "Wikimedia Commons: Mercedes-Benz O 305 Heppenheim 100 1914.JPG", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_O_305_Heppenheim_100_1914.JPG" },
    { title: "Wikimedia Commons: Wuppertal Engelsfest 2015 030 (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Wuppertal_Engelsfest_2015_030_(cropped).jpg" },
    { title: "Wikimedia Commons: Wuppertal Engelsfest 2015 028.jpg", url: "https://commons.wikimedia.org/wiki/File:Wuppertal_Engelsfest_2015_028.jpg" },
  ],
  "proc-vehicle-mb-o345-g": [
    { title: "Wikipedia (German): Mercedes-Benz O 345", url: "https://de.wikipedia.org/wiki/Mercedes-Benz_O_345" },
    { title: "Wikimedia Commons: Mercedes O345G MPK \u0141\xf3d\u017a.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes_O345G_MPK_%C5%81%C3%B3d%C5%BA.jpg" },
    { title: "Wikimedia Commons: MB Conecto.jpg", url: "https://commons.wikimedia.org/wiki/File:MB_Conecto.jpg" },
    { title: "Wikimedia Commons: Bia\u0142ystok - Mercedes-Benz O345G Conecto - BKM660 - BI 78335 - 2016-09-09 13-08-31.jpg", url: "https://commons.wikimedia.org/wiki/File:Bia%C5%82ystok_-_Mercedes-Benz_O345G_Conecto_-_BKM660_-_BI_78335_-_2016-09-09_13-08-31.jpg" },
    { title: "Wikimedia Commons: 2665 77-1.jpg", url: "https://commons.wikimedia.org/wiki/File:2665_77-1.jpg" },
    { title: "Wikimedia Commons: D\u0101rzi\u0146i, autobus na kone\u010dn\xe9 stanici.jpg", url: "https://commons.wikimedia.org/wiki/File:D%C4%81rzi%C5%86i,_autobus_na_kone%C4%8Dn%C3%A9_stanici.jpg" },
    { title: "Wikimedia Commons: Mercedes-Benz autobusy, H\xe1je, zezadu (01).jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_autobusy,_H%C3%A1je,_zezadu_(01).jpg" },
    { title: "Wikimedia Commons: Mercedes-Benz Conecto n\xb012327 (vue arri\xe8re) - Buscool (Chamb\xe9ry).jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Conecto_n%C2%B012327_(vue_arri%C3%A8re)_-_Buscool_(Chamb%C3%A9ry).jpg" },
  ],
  "proc-vehicle-mb-o3500": [
    { title: "Wikimedia Commons: Mercedes O3500 mit Anh\u00e4nger 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes_O3500_mit_Anh%C3%A4nger_1.jpg" },
  ],
  "proc-vehicle-mb-o405": [
    { title: "Wikipedia: Mercedes-Benz O405", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_O405" },
    { title: "Wikimedia Commons: Mercedes-Benz O 405 Viernheim 100 2269.jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_O_405_Viernheim_100_2269.jpg" },
    { title: "Wikimedia Commons: Bendybus 21 18s07.JPG", url: "https://commons.wikimedia.org/wiki/File:Bendybus_21_18s07.JPG" },
  ],
  "proc-vehicle-mb-sprinter-minibus": [
    { title: "Wikipedia: Mercedes-Benz Sprinter", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Sprinter" },
    { title: "Wikimedia Commons: 2000 Mercedes-Benz Sprinter 208 CDi MWB 2.1.jpg", url: "https://commons.wikimedia.org/wiki/File:2000_Mercedes-Benz_Sprinter_208_CDi_MWB_2.1.jpg" },
    { title: "Wikimedia Commons: 2006-14 4x4 Mercedes-Benz Sprinter - fr.jpg", url: "https://commons.wikimedia.org/wiki/File:2006-14_4x4_Mercedes-Benz_Sprinter_-_fr.jpg" },
  ],
  "proc-vehicle-mb-tourismo": [
    { title: "Wikipedia: Mercedes-Benz Tourismo", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Tourismo" },
    { title: "Wikimedia Commons: Mercedes-Benz Tourismo, Berlin (20180910 131307).jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Tourismo,_Berlin_(20180910_131307).jpg" },
    { title: "Wikimedia Commons: Mercedes-Benz Tourismo (vue avant) - Trans-Alpes (Saint-Jean-de-Maurienne * \u00e9t\u00e9 2018).jpg", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Tourismo_(vue_avant)_-_Trans-Alpes_(Saint-Jean-de-Maurienne_*_%C3%A9t%C3%A9_2018).jpg" },
  ],
  "proc-vehicle-mb-unimog": [
    { title: "Wikimedia Commons: CCF Unimog U5023 - Elitt (2).jpg", url: "https://commons.wikimedia.org/wiki/File:CCF_Unimog_U5023_-_Elitt_(2).jpg" },
    { title: "Wikimedia Commons: CCF Unimog U5023 - Gimaex.jpg", url: "https://commons.wikimedia.org/wiki/File:CCF_Unimog_U5023_-_Gimaex.jpg" },
  ],
  "proc-vehicle-mb-zetros": [
    { title: "Wikipedia: Mercedes-Benz Zetros", url: "https://en.wikipedia.org/wiki/Mercedes-Benz_Zetros" },
    { title: "Wikimedia Commons: Mercedes-Benz Zetros 1833 at IAA 2014.JPG", url: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Zetros_1833_at_IAA_2014.JPG" },
  ],
  "proc-vehicle-mci-d4505": [
    { title: "Wikipedia: MCI D-Series", url: "https://en.wikipedia.org/wiki/MCI_D-Series" },
    { title: "Wikimedia Commons: Greyhound-Bus.jpg", url: "https://commons.wikimedia.org/wiki/File:Greyhound-Bus.jpg" },
    { title: "Wikimedia Commons: MTA MCI D4500CT - Flickr - JLaw45.jpg", url: "https://commons.wikimedia.org/wiki/File:MTA_MCI_D4500CT_-_Flickr_-_JLaw45.jpg" },
  ],
  "proc-vehicle-md-80": [
    { title: "Wikipedia: McDonnell Douglas MD-80", url: "https://en.wikipedia.org/wiki/McDonnell_Douglas_MD-80" },
    { title: "Wikimedia Commons: 21ay - Scandinavian Airlines MD-87; OY-KHI@ZRH;22.04.1998 (5134779519).jpg", url: "https://commons.wikimedia.org/wiki/File:21ay_-_Scandinavian_Airlines_MD-87;_OY-KHI@ZRH;22.04.1998_(5134779519).jpg" },
  ],
  "proc-vehicle-medellin-metrocable": [
    { title: "Wikipedia: Metrocable (Medell\u00edn)", url: "https://en.wikipedia.org/wiki/Metrocable_(Medell%C3%ADn)" },
    { title: "Wikimedia Commons: Metrocablemed.jpg", url: "https://commons.wikimedia.org/wiki/File:Metrocablemed.jpg" },
    { title: "Wikimedia Commons: L\u00ednea K (Medell\u00edn Metrocable) 02.jpg", url: "https://commons.wikimedia.org/wiki/File:L%C3%ADnea_K_(Medell%C3%ADn_Metrocable)_02.jpg" },
    { title: "Wikimedia Commons: L\u00ednea K (Medell\u00edn Metrocable) 03.jpg", url: "https://commons.wikimedia.org/wiki/File:L%C3%ADnea_K_(Medell%C3%ADn_Metrocable)_03.jpg" },
    { title: "Wikimedia Commons: Metrocable - L\u00ednea J (3208533784).jpg", url: "https://commons.wikimedia.org/wiki/File:Metrocable_-_L%C3%ADnea_J_(3208533784).jpg" },
    { title: "Wikimedia Commons: 2018 Medell\u00edn , Metrocable estaci\u00f3n Villa Sierra de la L\u00ednea H.jpg", url: "https://commons.wikimedia.org/wiki/File:2018_Medell%C3%ADn_,_Metrocable_estaci%C3%B3n_Villa_Sierra_de_la_L%C3%ADnea_H.jpg" },
    { title: "Wikimedia Commons: Estaci\u00f3n Santo Domingo, Medell\u00edn 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Estaci%C3%B3n_Santo_Domingo,_Medell%C3%ADn_03.jpg" },
    { title: "Wikimedia Commons: Metrocable - Reaching the least developed suburban areas of Medell\u00edn (5083096780).jpg", url: "https://commons.wikimedia.org/wiki/File:Metrocable_-_Reaching_the_least_developed_suburban_areas_of_Medell%C3%ADn_(5083096780).jpg" },
  ],
  "proc-vehicle-melbourne-b-class": [
    { title: "Wikipedia: B class Melbourne tram", url: "https://en.wikipedia.org/wiki/B_class_Melbourne_tram" },
    { title: "Wikimedia Commons: B1.2001 at Acland Street (B1 Final Farewell Tour).jpg", url: "https://commons.wikimedia.org/wiki/File:B1.2001_at_Acland_Street_(B1_Final_Farewell_Tour).jpg" },
  ],
  "proc-vehicle-melbourne-e-class": [
    { title: "Wikipedia: E class Melbourne tram", url: "https://en.wikipedia.org/wiki/E_class_Melbourne_tram" },
    { title: "Wikimedia Commons: E2.6066 bourke, 2023 (01).jpg", url: "https://commons.wikimedia.org/wiki/File:E2.6066_bourke,_2023_(01).jpg" },
  ],
  "proc-vehicle-melbourne-w-class": [
    { title: "Wikipedia: W class Melbourne tram", url: "https://en.wikipedia.org/wiki/W_class_Melbourne_tram" },
    { title: "Wikimedia Commons: Ballarat tram 661.jpg", url: "https://commons.wikimedia.org/wiki/File:Ballarat_tram_661.jpg" },
  ],
  "proc-vehicle-mil-mi8": [
    { title: "Wikipedia: Mil Mi-8", url: "https://en.wikipedia.org/wiki/Mil_Mi-8" },
    { title: "Wikimedia Commons: Mi-8T 12411 V i PVO VS, august 04, 2008.JPG", url: "https://commons.wikimedia.org/wiki/File:Mi-8T_12411_V_i_PVO_VS,_august_04,_2008.JPG" },
    { title: "Wikimedia Commons: Mil Mi-8T two-view silhouette.png", url: "https://commons.wikimedia.org/wiki/File:Mil_Mi-8T_two-view_silhouette.png" },
    { title: "Wikimedia Commons: Миль Ми-8-9-17-18-19-171-172 7962, Печора RP112850.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9C%D0%B8%D0%BB%D1%8C_%D0%9C%D0%B8-8-9-17-18-19-171-172_7962,_%D0%9F%D0%B5%D1%87%D0%BE%D1%80%D0%B0_RP112850.jpg" },
    { title: "Wikimedia Commons: Миль Ми-8-9-17-18-19-171-172 7641, Печора RP113341.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%9C%D0%B8%D0%BB%D1%8C_%D0%9C%D0%B8-8-9-17-18-19-171-172_7641,_%D0%9F%D0%B5%D1%87%D0%BE%D1%80%D0%B0_RP113341.jpg" },
    { title: "Wikimedia Commons: Аэродромы и терминалы-терминал, Печора RP114172.jpg", url: "https://commons.wikimedia.org/wiki/File:%D0%90%D1%8D%D1%80%D0%BE%D0%B4%D1%80%D0%BE%D0%BC%D1%8B_%D0%B8_%D1%82%D0%B5%D1%80%D0%BC%D0%B8%D0%BD%D0%B0%D0%BB%D1%8B-%D1%82%D0%B5%D1%80%D0%BC%D0%B8%D0%BD%D0%B0%D0%BB,_%D0%9F%D0%B5%D1%87%D0%BE%D1%80%D0%B0_RP114172.jpg" },
    { title: "Wikimedia Commons: CCCP-25269 Mil Mi-8 Aeroflot (7723966630).jpg", url: "https://commons.wikimedia.org/wiki/File:CCCP-25269_Mil_Mi-8_Aeroflot_(7723966630).jpg" },
    { title: "Wikimedia Commons: CCCP-25269 Mil Mi-8 Aeroflot (7723964214).jpg", url: "https://commons.wikimedia.org/wiki/File:CCCP-25269_Mil_Mi-8_Aeroflot_(7723964214).jpg" },
    { title: "Wikimedia Commons: Green Mil Mi-8 front MW.JPG", url: "https://commons.wikimedia.org/wiki/File:Green_Mil_Mi-8_front_MW.JPG" },
    { title: "Wikimedia Commons: Green Mil Mi-8 rear side MW.JPG", url: "https://commons.wikimedia.org/wiki/File:Green_Mil_Mi-8_rear_side_MW.JPG" },
    { title: "Wikimedia Commons: CCCP-22190 Mil Mi-8 Aeroflot (7296604338).jpg", url: "https://commons.wikimedia.org/wiki/File:CCCP-22190_Mil_Mi-8_Aeroflot_(7296604338).jpg" },
  ],
  "proc-vehicle-milan-ventotto": [
    { title: "Wikipedia: ATM Class 1500", url: "https://en.wikipedia.org/wiki/ATM_Class_1500" },
    { title: "Wikimedia Commons: ATM Car 1813 rainbow livery.jpg", url: "https://commons.wikimedia.org/wiki/File:ATM_Car_1813_rainbow_livery.jpg" },
    { title: "Wikimedia Commons: ATM Class 1500 1661.jpg", url: "https://commons.wikimedia.org/wiki/File:ATM_Class_1500_1661.jpg" },
  ],
  "proc-vehicle-montpellier-citadis": [
    { title: "Wikipedia: Montpellier tramway", url: "https://en.wikipedia.org/wiki/Montpellier_tramway" },
    { title: "Wikimedia Commons: Citadis 401 Tramway de Montpellier ligne T1 2011.jpg", url: "https://commons.wikimedia.org/wiki/File:Citadis_401_Tramway_de_Montpellier_ligne_T1_2011.jpg" },
  ],
  "proc-vehicle-namc-ys11": [
    { title: "Wikipedia: NAMC YS-11", url: "https://en.wikipedia.org/wiki/NAMC_YS-11" },
    { title: "Wikimedia Commons: 'Japan Navy Schedule 21' Atsugi route 4 departure. (8382459963).jpg", url: "https://commons.wikimedia.org/wiki/File:%27Japan_Navy_Schedule_21%27_Atsugi_route_4_departure._(8382459963).jpg" },
  ],
  "proc-vehicle-neoplan-cityliner": [
    { title: "Wikimedia Commons: Lviv Neoplan Cityliner-95.jpg", url: "https://commons.wikimedia.org/wiki/File:Lviv_Neoplan_Cityliner-95.jpg" },
    { title: "Wikimedia Commons: Neoplan Cityliner IAA 2016 (1) Travelarz.JPG", url: "https://commons.wikimedia.org/wiki/File:Neoplan_Cityliner_IAA_2016_(1)_Travelarz.JPG" },
  ],
  "proc-vehicle-neoplan-skyliner": [
    { title: "Wikipedia: Neoplan Skyliner", url: "https://en.wikipedia.org/wiki/Neoplan_Skyliner" },
    { title: "Wikimedia Commons: Neoplan Skyliner 2011 Autobus Oberbayern.jpg", url: "https://commons.wikimedia.org/wiki/File:Neoplan_Skyliner_2011_Autobus_Oberbayern.jpg" },
    { title: "Wikimedia Commons: Flixbus (Vestmotorvejen) in 2019.04.jpg", url: "https://commons.wikimedia.org/wiki/File:Flixbus_(Vestmotorvejen)_in_2019.04.jpg" },
    { title: "Wikimedia Commons: Neoplan Skyliner, Busworld Europe 2023, Brussels (P1140191).jpg", url: "https://commons.wikimedia.org/wiki/File:Neoplan_Skyliner,_Busworld_Europe_2023,_Brussels_(P1140191).jpg" },
    { title: "Wikimedia Commons: NeoplanSkyliner, Busworld Europe 2023, Brussels (P1140190).jpg", url: "https://commons.wikimedia.org/wiki/File:NeoplanSkyliner,_Busworld_Europe_2023,_Brussels_(P1140190).jpg" },
    { title: "Wikimedia Commons: Flixbus (Vestmotorvejen) in 2019.02.jpg", url: "https://commons.wikimedia.org/wiki/File:Flixbus_(Vestmotorvejen)_in_2019.02.jpg" },
    { title: "Wikimedia Commons: Aire de Venoy-Grosse Pierre - Autocar FlixBus (mars 2022).jpg", url: "https://commons.wikimedia.org/wiki/File:Aire_de_Venoy-Grosse_Pierre_-_Autocar_FlixBus_(mars_2022).jpg" },
    { title: "Wikimedia Commons: Kombardo Expressen on Ingerslevsgade 06.jpg", url: "https://commons.wikimedia.org/wiki/File:Kombardo_Expressen_on_Ingerslevsgade_06.jpg" },
  ],
  "proc-vehicle-new-flyer-xcelsior": [
    { title: "Wikipedia: New Flyer Xcelsior", url: "https://en.wikipedia.org/wiki/New_Flyer_Xcelsior" },
    { title: "Wikimedia Commons: New Flyer Xcelsior.jpg", url: "https://commons.wikimedia.org/wiki/File:New_Flyer_Xcelsior.jpg" },
    { title: "Wikimedia Commons: Xcelsior XE40 at Hillcrest Complex (2024).jpg", url: "https://commons.wikimedia.org/wiki/File:Xcelsior_XE40_at_Hillcrest_Complex_(2024).jpg" },
  ],
  "proc-vehicle-new-orleans-perley-thomas": [
    { title: "Wikipedia: St. Charles Streetcar Line", url: "https://en.wikipedia.org/wiki/St._Charles_Streetcar_Line" },
    { title: "Wikimedia Commons: 426 on StCharles.jpg", url: "https://commons.wikimedia.org/wiki/File:426_on_StCharles.jpg" },
  ],
  "proc-vehicle-new-routemaster": [
    { title: "Wikipedia: New Routemaster", url: "https://en.wikipedia.org/wiki/New_Routemaster" },
    { title: "Wikimedia Commons: London United bus LT86 (LTZ 1086), route 9, 26 October 2013 (1).jpg", url: "https://commons.wikimedia.org/wiki/File:London_United_bus_LT86_(LTZ_1086),_route_9,_26_October_2013_(1).jpg" },
    { title: "Wikimedia Commons: Arriva London bus LT6 (LT12 FHT), route 38, 16 April 2013 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_bus_LT6_(LT12_FHT),_route_38,_16_April_2013_(2).jpg" },
    { title: "Wikimedia Commons: Arriva London LT7 LT12 GHT rear.jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_LT7_LT12_GHT_rear.jpg" },
    { title: "Wikimedia Commons: Arriva London bus LT1 (LT61 AHT) 2011 New Bus for London, Sutton, 7 January 2012 (3).jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_bus_LT1_(LT61_AHT)_2011_New_Bus_for_London,_Sutton,_7_January_2012_(3).jpg" },
    { title: "Wikimedia Commons: Arriva London bus LT7 (LT12 GHT), Showbus 2012 rally (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_bus_LT7_(LT12_GHT),_Showbus_2012_rally_(2).jpg" },
    { title: "Wikimedia Commons: Arriva London bus LT7 (LT12 GHT), Showbus 2012 rally (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Arriva_London_bus_LT7_(LT12_GHT),_Showbus_2012_rally_(1).jpg" },
  ],
  "proc-vehicle-ngong-ping-crystal": [
    { title: "Wikipedia: Ngong Ping 360", url: "https://en.wikipedia.org/wiki/Ngong_Ping_360" },
    { title: "Wikimedia Commons: A cable car of Ngong Ping 360.jpg", url: "https://commons.wikimedia.org/wiki/File:A_cable_car_of_Ngong_Ping_360.jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cabins.JPG", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cabins.JPG" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 22-06-2024(2).jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_22-06-2024(2).jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 106 22-06-2020.jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_106_22-06-2020.jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 17(2) 22-06-2020.jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_17(2)_22-06-2020.jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 cable car 5 09-01-2016.jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_cable_car_5_09-01-2016.jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 29-01-2015(9).jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_29-01-2015(9).jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 (T1) 2.JPG", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_(T1)_2.JPG" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 59(2) 22-06-2020.jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_59(2)_22-06-2020.jpg" },
    { title: "Wikimedia Commons: Ngong Ping 360 Cable Car 29-01-2015(2).jpg", url: "https://commons.wikimedia.org/wiki/File:Ngong_Ping_360_Cable_Car_29-01-2015(2).jpg" },
  ],
  "proc-vehicle-nottingham-incentro": [
    { title: "Wikipedia: Bombardier Incentro", url: "https://en.wikipedia.org/wiki/Bombardier_Incentro" },
    { title: "Wikimedia Commons: Tram-de-Nantes.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram-de-Nantes.jpg" },
  ],
  "proc-vehicle-nova-lfs": [
    { title: "Wikipedia: Nova Bus LFS", url: "https://en.wikipedia.org/wiki/Nova_Bus_LFS" },
    { title: "Wikimedia Commons: 2012 Novabus LFSA Articulated (5887) lays up at Park Row & Beekman Street.jpg", url: "https://commons.wikimedia.org/wiki/File:2012_Novabus_LFSA_Articulated_(5887)_lays_up_at_Park_Row_%26_Beekman_Street.jpg" },
    { title: "Wikimedia Commons: 9-924 retired 1999 LFS.jpg", url: "https://commons.wikimedia.org/wiki/File:9-924_retired_1999_LFS.jpg" },
  ],
  "proc-vehicle-oslo-sl79": [
    { title: "Wikipedia: SL79", url: "https://en.wikipedia.org/wiki/SL79" },
    { title: "Wikimedia Commons: Brand new SL79 in 1982.jpg", url: "https://commons.wikimedia.org/wiki/File:Brand_new_SL79_in_1982.jpg" },
  ],
  "proc-vehicle-otokar-kent": [
    { title: "Wikipedia: Otokar", url: "https://en.wikipedia.org/wiki/Otokar" },
    { title: "Wikimedia Commons: Otokar kent c.jpg", url: "https://commons.wikimedia.org/wiki/File:Otokar_kent_c.jpg" },
  ],
  "proc-vehicle-pakistani-truck-art": [
    { title: "Wikimedia Commons: Pakistani truck.jpg", url: "https://commons.wikimedia.org/wiki/File:Pakistani_truck.jpg" },
  ],
  "proc-vehicle-paz-672": [
    { title: "Wikipedia: Pavlovo Bus Factory", url: "https://en.wikipedia.org/wiki/Pavlovo_Bus_Factory" },
    { title: "Wikimedia Commons: PAZ-672 at Bronevoy Pereulok 12 in Minsk 24 August 2014.JPG", url: "https://commons.wikimedia.org/wiki/File:PAZ-672_at_Bronevoy_Pereulok_12_in_Minsk_24_August_2014.JPG" },
  ],
  "proc-vehicle-pcc-streamliner": [
    { title: "Wikipedia: PCC streetcar", url: "https://en.wikipedia.org/wiki/PCC_streetcar" },
    { title: "Wikimedia Commons: BostonPictureWindow.jpg", url: "https://commons.wikimedia.org/wiki/File:BostonPictureWindow.jpg" },
    { title: "Wikimedia Commons: PA Trolley MuseumPCC 1711 PA2.jpg", url: "https://commons.wikimedia.org/wiki/File:PA_Trolley_MuseumPCC_1711_PA2.jpg" },
    { title: "Wikimedia Commons: PA Trolley MuseumPCC 1711 PA3.jpg", url: "https://commons.wikimedia.org/wiki/File:PA_Trolley_MuseumPCC_1711_PA3.jpg" },
    { title: "Wikimedia Commons: PA Trolley MuseumPCC 1711 PA1.jpg", url: "https://commons.wikimedia.org/wiki/File:PA_Trolley_MuseumPCC_1711_PA1.jpg" },
    { title: "Wikimedia Commons: Senator John Heinz History Center - IMG 7644.JPG", url: "https://commons.wikimedia.org/wiki/File:Senator_John_Heinz_History_Center_-_IMG_7644.JPG" },
    { title: "Wikimedia Commons: 19671112 05 PAT 1704 Drake Loop (14314760557).jpg", url: "https://commons.wikimedia.org/wiki/File:19671112_05_PAT_1704_Drake_Loop_(14314760557).jpg" },
    { title: "Wikimedia Commons: PCC 4500 at Humber Loop.jpg", url: "https://commons.wikimedia.org/wiki/File:PCC_4500_at_Humber_Loop.jpg" },
    { title: "Wikimedia Commons: Route 15 PCC.jpg", url: "https://commons.wikimedia.org/wiki/File:Route_15_PCC.jpg" },
  ],
  "proc-vehicle-peak-2-peak": [
    { title: "Wikipedia: Peak 2 Peak Gondola", url: "https://en.wikipedia.org/wiki/Peak_2_Peak_Gondola" },
    { title: "Wikimedia Commons: Telepherique-Canada-Vancouver-Whistler-Blackcomb-200907.jpg", url: "https://commons.wikimedia.org/wiki/File:Telepherique-Canada-Vancouver-Whistler-Blackcomb-200907.jpg" },
    { title: "Wikimedia Commons: Peak 2 Peak Carrier.JPG", url: "https://commons.wikimedia.org/wiki/File:Peak_2_Peak_Carrier.JPG" },
    { title: "Wikimedia Commons: Peak 2 Peak Terminal.JPG", url: "https://commons.wikimedia.org/wiki/File:Peak_2_Peak_Terminal.JPG" },
    { title: "Wikimedia Commons: Peak 2 Peak Whistler - panoramio.jpg", url: "https://commons.wikimedia.org/wiki/File:Peak_2_Peak_Whistler_-_panoramio.jpg" },
    { title: "Wikimedia Commons: Whistler 7079 (4958777283).jpg", url: "https://commons.wikimedia.org/wiki/File:Whistler_7079_(4958777283).jpg" },
    { title: "Wikimedia Commons: Whistler 7075 (4958775829).jpg", url: "https://commons.wikimedia.org/wiki/File:Whistler_7075_(4958775829).jpg" },
    { title: "Wikimedia Commons: Peak 2 Peak gondola leaves Whistler station (3132464326).jpg", url: "https://commons.wikimedia.org/wiki/File:Peak_2_Peak_gondola_leaves_Whistler_station_(3132464326).jpg" },
    { title: "Wikimedia Commons: Getting on the Peak 2 Peak (3132467896).jpg", url: "https://commons.wikimedia.org/wiki/File:Getting_on_the_Peak_2_Peak_(3132467896).jpg" },
  ],
  "proc-vehicle-pegaso-comet": [
    { title: "Wikimedia Commons: 1974 Pegaso Comet (4520771385).jpg", url: "https://commons.wikimedia.org/wiki/File:1974_Pegaso_Comet_(4520771385).jpg" },
  ],
  "proc-vehicle-pesa-swing": [
    { title: "Wikipedia: Pesa Swing", url: "https://en.wikipedia.org/wiki/Pesa_Swing" },
    { title: "Wikimedia Commons: Cluj-Napoca, PESA 81, 2012.06.07.jpg", url: "https://commons.wikimedia.org/wiki/File:Cluj-Napoca,_PESA_81,_2012.06.07.jpg" },
    { title: "Wikimedia Commons: J26 175 Blvd. Christo Botev, ET 2303.jpg", url: "https://commons.wikimedia.org/wiki/File:J26_175_Blvd._Christo_Botev,_ET_2303.jpg" },
  ],
  "proc-vehicle-peterbilt-379": [
    { title: "Wikipedia: Peterbilt 379", url: "https://en.wikipedia.org/wiki/Peterbilt_379" },
    { title: "Wikimedia Commons: 2003 Peterbilt 379.jpeg", url: "https://commons.wikimedia.org/wiki/File:2003_Peterbilt_379.jpeg" },
    { title: "Wikimedia Commons: 2000 Peterbilt 379.jpg", url: "https://commons.wikimedia.org/wiki/File:2000_Peterbilt_379.jpg" },
    { title: "Wikimedia Commons: Green Peterbilt 379.jpg", url: "https://commons.wikimedia.org/wiki/File:Green_Peterbilt_379.jpg" },
    { title: "Wikimedia Commons: 1993 Peterbilt 379 sleeper cab, 08-07-2022.jpg", url: "https://commons.wikimedia.org/wiki/File:1993_Peterbilt_379_sleeper_cab,_08-07-2022.jpg" },
    { title: "Wikimedia Commons: Flat bed trailer.jpg", url: "https://commons.wikimedia.org/wiki/File:Flat_bed_trailer.jpg" },
  ],
  "proc-vehicle-peterbilt-579": [
    { title: "Wikimedia Commons: U.S. NNSA Armored Peterbilt 579 hauling Safeguards Transporter.jpg", url: "https://commons.wikimedia.org/wiki/File:U.S._NNSA_Armored_Peterbilt_579_hauling_Safeguards_Transporter.jpg" },
  ],
  "proc-vehicle-philadelphia-kawasaki": [
    { title: "Wikipedia: T (SEPTA Metro)", url: "https://en.wikipedia.org/wiki/T_(SEPTA_Metro)" },
    { title: "Wikimedia Commons: SEPTA Route 34 trolley 9107.jpg", url: "https://commons.wikimedia.org/wiki/File:SEPTA_Route_34_trolley_9107.jpg" },
  ],
  "proc-vehicle-pierce-arrow-xt": [
    { title: "Wikimedia Commons: Jackson FD Aerial 1 (1988-89) 105' Pierce Arrow.jpg", url: "https://commons.wikimedia.org/wiki/File:Jackson_FD_Aerial_1_(1988-89)_105%27_Pierce_Arrow.jpg" },
  ],
  "proc-vehicle-pilatus-pc12": [
    { title: "Wikipedia: Pilatus PC-12", url: "https://en.wikipedia.org/wiki/Pilatus_PC-12" },
    { title: "Wikimedia Commons: M-TOMS (6987213780) (3).jpg", url: "https://commons.wikimedia.org/wiki/File:M-TOMS_(6987213780)_(3).jpg" },
  ],
  "proc-vehicle-piper-cherokee": [
    { title: "Wikipedia: Piper PA-28 Cherokee", url: "https://en.wikipedia.org/wiki/Piper_PA-28_Cherokee" },
    { title: "Wikimedia Commons: Enaer T-35 Pill\u00e1n - A742737.jpg", url: "https://commons.wikimedia.org/wiki/File:Enaer_T-35_Pill%C3%A1n_-_A742737.jpg" },
  ],
  "proc-vehicle-plaxton-panorama": [
    { title: "Wikipedia: Plaxton Panorama Elite", url: "https://en.wikipedia.org/wiki/Plaxton_Panorama_Elite" },
    { title: "Wikimedia Commons: Magical Mystery Tour Bedford VAL Plaxton Panorama Elite II.jpg", url: "https://commons.wikimedia.org/wiki/File:Magical_Mystery_Tour_Bedford_VAL_Plaxton_Panorama_Elite_II.jpg" },
    { title: "Wikimedia Commons: Sheffield United Tours preserved coach 1966 AEC Reliance Plaxton Panorama KWE 374D.jpg", url: "https://commons.wikimedia.org/wiki/File:Sheffield_United_Tours_preserved_coach_1966_AEC_Reliance_Plaxton_Panorama_KWE_374D.jpg" },
  ],
  "proc-vehicle-poma-funitel": [
    { title: "Wikipedia: Funitel", url: "https://en.wikipedia.org/wiki/Funitel" },
    { title: "Wikimedia Commons: Funitel 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Funitel_1.jpg" },
    { title: "Wikimedia Commons: Squaw Valley Funitel Olympic Valley.jpg", url: "https://commons.wikimedia.org/wiki/File:Squaw_Valley_Funitel_Olympic_Valley.jpg" },
    { title: "Wikimedia Commons: Funitel Fond.JPG", url: "https://commons.wikimedia.org/wiki/File:Funitel_Fond.JPG" },
    { title: "Flickr: Grand Fond Funitel, Val Thorens", url: "https://www.flickr.com/photos/msquirrell/8461804718/" },
  ],
  "proc-vehicle-porto-eurotram": [
    { title: "Wikipedia: Porto Metro", url: "https://en.wikipedia.org/wiki/Porto_Metro" },
    { title: "Wikimedia Commons: Metro do porto.jpg", url: "https://commons.wikimedia.org/wiki/File:Metro_do_porto.jpg" },
    { title: "Wikimedia Commons: M\u00e9tros de Porto (Portugal) (6665484843).jpg", url: "https://commons.wikimedia.org/wiki/File:M%C3%A9tros_de_Porto_(Portugal)_(6665484843).jpg" },
    { title: "Wikimedia Commons: Porto, Bombardier Eurotram (Flexity Outlook) \u010d. MP041.jpg", url: "https://commons.wikimedia.org/wiki/File:Porto,_Bombardier_Eurotram_(Flexity_Outlook)_%C4%8D._MP041.jpg" },
    { title: "Wikimedia Commons: MP Eurotram (55209882115).jpg", url: "https://commons.wikimedia.org/wiki/File:MP_Eurotram_(55209882115).jpg" },
    { title: "Wikimedia Commons: Metro do Porto - Material circulante (8253971066).jpg", url: "https://commons.wikimedia.org/wiki/File:Metro_do_Porto_-_Material_circulante_(8253971066).jpg" },
    { title: "Wikimedia Commons: Oporto - Metro de Porto - 20110425 132445.jpg", url: "https://commons.wikimedia.org/wiki/File:Oporto_-_Metro_de_Porto_-_20110425_132445.jpg" },
    { title: "Wikimedia Commons: Portugal 2008 Porto Metro do Porto auf der Ponte Dom Luis I - 29767288515.jpg", url: "https://commons.wikimedia.org/wiki/File:Portugal_2008_Porto_Metro_do_Porto_auf_der_Ponte_Dom_Luis_I_-_29767288515.jpg" },
  ],
  "proc-vehicle-praga-v3s": [
    { title: "Wikipedia: Praga V3S", url: "https://en.wikipedia.org/wiki/Praga_V3S" },
    { title: "Wikimedia Commons: Mal\u00e1 Mor\u00e1vka - Praga V3S crop.jpg", url: "https://commons.wikimedia.org/wiki/File:Mal%C3%A1_Mor%C3%A1vka_-_Praga_V3S_crop.jpg" },
  ],
  "proc-vehicle-proterra-catalyst": [
    { title: "Wikipedia: Proterra Catalyst", url: "https://en.wikipedia.org/wiki/Proterra_Catalyst" },
    { title: "Wikimedia Commons: King County Metro Proterra Catalyst (24471101374).jpg", url: "https://commons.wikimedia.org/wiki/File:King_County_Metro_Proterra_Catalyst_(24471101374).jpg" },
    { title: "Wikimedia Commons: Proterra electric bus at Eastgate P&R (23516861652).jpg", url: "https://commons.wikimedia.org/wiki/File:Proterra_electric_bus_at_Eastgate_P%26R_(23516861652).jpg" },
  ],
  "proc-vehicle-renault-magnum": [
    { title: "Wikipedia: Renault Magnum", url: "https://en.wikipedia.org/wiki/Renault_Magnum" },
    { title: "Wikimedia Commons: Renault Magnum 385 Ti 1992 (11973865063).jpg", url: "https://commons.wikimedia.org/wiki/File:Renault_Magnum_385_Ti_1992_(11973865063).jpg" },
  ],
  "proc-vehicle-renault-pr100": [
    { title: "Wikipedia: Renault PR100", url: "https://en.wikipedia.org/wiki/Renault_PR100" },
    { title: "Wikimedia Commons: JHM-1980- Berliet PR100 B Toulon.jpg", url: "https://commons.wikimedia.org/wiki/File:JHM-1980-_Berliet_PR100_B_Toulon.jpg" },
  ],
  "proc-vehicle-renault-t": [
    { title: "Wikipedia: Renault Trucks T", url: "https://en.wikipedia.org/wiki/Renault_Trucks_T" },
    { title: "Wikimedia Commons: M Way's \"Princess Amy\" - Renault T-Truck (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:M_Way%27s_%22Princess_Amy%22_-_Renault_T-Truck_(cropped).jpg" },
  ],
  "proc-vehicle-rio-bonde": [
    { title: "Wikipedia: Santa Teresa Tram", url: "https://en.wikipedia.org/wiki/Santa_Teresa_Tram" },
    { title: "Wikimedia Commons: At Rio de Janeiro 2019 466.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Rio_de_Janeiro_2019_466.jpg" },
  ],
  "proc-vehicle-roosevelt-island-tram": [
    { title: "Wikipedia: Roosevelt Island Tramway", url: "https://en.wikipedia.org/wiki/Roosevelt_Island_Tramway" },
    { title: "Wikimedia Commons: Roosevelt Island tramcar 2010.jpg", url: "https://commons.wikimedia.org/wiki/File:Roosevelt_Island_tramcar_2010.jpg" },
    { title: "Wikimedia Commons: New Roosevelt tram fr QBB jeh.jpg", url: "https://commons.wikimedia.org/wiki/File:New_Roosevelt_tram_fr_QBB_jeh.jpg" },
    { title: "Wikimedia Commons: Those guys on top of the Tram (37715015142).jpg", url: "https://commons.wikimedia.org/wiki/File:Those_guys_on_top_of_the_Tram_(37715015142).jpg" },
    { title: "Wikimedia Commons: Roosevelt Island Tram Car.jpg", url: "https://commons.wikimedia.org/wiki/File:Roosevelt_Island_Tram_Car.jpg" },
    { title: "Wikimedia Commons: 2024-11-18- Roosevelt Island Tramway-0597.jpg", url: "https://commons.wikimedia.org/wiki/File:2024-11-18-_Roosevelt_Island_Tramway-0597.jpg" },
  ],
  "proc-vehicle-rosenbauer-panther": [
    { title: "Wikipedia: Rosenbauer Panther", url: "https://en.wikipedia.org/wiki/Rosenbauer_Panther" },
    { title: "Wikimedia Commons: Flugfeldl\u00f6schfahrzeug Rosenbauer Panther Foam 10, Tag der Feuerwehr, 2024 Stadtw\u00e4ldchen.jpg", url: "https://commons.wikimedia.org/wiki/File:Flugfeldl%C3%B6schfahrzeug_Rosenbauer_Panther_Foam_10,_Tag_der_Feuerwehr,_2024_Stadtw%C3%A4ldchen.jpg" },
  ],
  "proc-vehicle-saab-2000": [
    { title: "Wikipedia: Saab 2000", url: "https://en.wikipedia.org/wiki/Saab_2000" },
    { title: "Wikimedia Commons: ES-NSF Saab 2000 NyxAir VBY.jpg", url: "https://commons.wikimedia.org/wiki/File:ES-NSF_Saab_2000_NyxAir_VBY.jpg" },
  ],
  "proc-vehicle-saab-340": [
    { title: "Wikipedia: Saab 340", url: "https://en.wikipedia.org/wiki/Saab_340" },
    { title: "Wikimedia Commons: JA953A (6977308911).jpg", url: "https://commons.wikimedia.org/wiki/File:JA953A_(6977308911).jpg" },
  ],
  "proc-vehicle-sarajevo-k2yu": [
    { title: "Wikipedia: Trams in Sarajevo", url: "https://en.wikipedia.org/wiki/Trams_in_Sarajevo" },
    { title: "Wikimedia Commons: Tram K2YU Sarajevo BiH.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_K2YU_Sarajevo_BiH.jpg" },
  ],
  "proc-vehicle-saurer-postbus": [
    { title: "Wikipedia: Saurer", url: "https://en.wikipedia.org/wiki/Saurer" },
    { title: "Wikimedia Commons: Postauto Saurer 3-DUK Alpenwagen IV-U (1964).jpg", url: "https://commons.wikimedia.org/wiki/File:Postauto_Saurer_3-DUK_Alpenwagen_IV-U_(1964).jpg" },
  ],
  "proc-vehicle-scammell-contractor": [
    { title: "Wikimedia Commons: Mk 1 Scammell Contractor - geograph.org.uk - 1291403.jpg", url: "https://commons.wikimedia.org/wiki/File:Mk_1_Scammell_Contractor_-_geograph.org.uk_-_1291403.jpg" },
  ],
  "proc-vehicle-scania-111": [
    { title: "Wikimedia Commons: Scania L111 en Lojsta.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_L111_en_Lojsta.jpg" },
  ],
  "proc-vehicle-scania-citywide": [
    { title: "Wikipedia: Scania Citywide", url: "https://en.wikipedia.org/wiki/Scania_Citywide" },
    { title: "Wikimedia Commons: Heidelberg - Scania Citywide - Viabus - SP-VB 164 - 2016-08-13 18-10-03.jpg", url: "https://commons.wikimedia.org/wiki/File:Heidelberg_-_Scania_Citywide_-_Viabus_-_SP-VB_164_-_2016-08-13_18-10-03.jpg" },
    { title: "Wikimedia Commons: Scania Citywide in Nieder\u00f6sterreich.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_Citywide_in_Nieder%C3%B6sterreich.jpg" },
  ],
  "proc-vehicle-scania-lb141": [
    { title: "Wikimedia Commons: Scania-LBS141-Sattelschlepper.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania-LBS141-Sattelschlepper.jpg" },
    { title: "Wikimedia Commons: Scania LB 141.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_LB_141.jpg" },
  ],
  "proc-vehicle-scania-r": [
    { title: "Wikimedia Commons: Scania R500 mit Holzpelletsbeh\u00e4lter (2021).jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_R500_mit_Holzpelletsbeh%C3%A4lter_(2021).jpg" },
    { title: "Wikimedia Commons: Scania R500 Ballast Tractor Puller 2013 in India 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_R500_Ballast_Tractor_Puller_2013_in_India_01.jpg" },
  ],
  "proc-vehicle-scania-s-v8": [
    { title: "Wikimedia Commons: Scania S730 at Girvan - geograph.org.uk - 6565410.jpg", url: "https://commons.wikimedia.org/wiki/File:Scania_S730_at_Girvan_-_geograph.org.uk_-_6565410.jpg" },
  ],
  "proc-vehicle-setra-s515": [
    { title: "Wikipedia: Setra", url: "https://en.wikipedia.org/wiki/Setra" },
    { title: "Wikimedia Commons: Setra S 515 LE, Busworld Europe 2023, Brussels (P1140119).jpg", url: "https://commons.wikimedia.org/wiki/File:Setra_S_515_LE,_Busworld_Europe_2023,_Brussels_(P1140119).jpg" },
  ],
  "proc-vehicle-shacman-x3000": [
    { title: "Wikimedia Commons: Shacman Zhiyun S300 001.jpg", url: "https://commons.wikimedia.org/wiki/File:Shacman_Zhiyun_S300_001.jpg" },
  ],
  "proc-vehicle-sheffield-supertram": [
    { title: "Wikipedia: South Yorkshire Supertram", url: "https://en.wikipedia.org/wiki/South_Yorkshire_Supertram" },
    { title: "Wikimedia Commons: Siemens-Duewag Supertram LRV.jpg", url: "https://commons.wikimedia.org/wiki/File:Siemens-Duewag_Supertram_LRV.jpg" },
  ],
  "proc-vehicle-shinmaywa-us2": [
    { title: "Wikipedia: ShinMaywa US-2", url: "https://en.wikipedia.org/wiki/ShinMaywa_US-2" },
    { title: "Wikimedia Commons: 9904 Shin Meiwa US-2 JMSDF (7575441596).jpg", url: "https://commons.wikimedia.org/wiki/File:9904_Shin_Meiwa_US-2_JMSDF_(7575441596).jpg" },
  ],
  "proc-vehicle-ship-aframax": [
    { title: "Wikipedia: Aframax", url: "https://en.wikipedia.org/wiki/Aframax" },
    { title: "Wikimedia Commons: Atlas Maritime's Mitera Marigo Aframax Oil Tanker.jpg", url: "https://commons.wikimedia.org/wiki/File:Atlas_Maritime%27s_Mitera_Marigo_Aframax_Oil_Tanker.jpg" },
  ],
  "proc-vehicle-ship-amazon-riverboat": [
    { title: "Wikipedia: Riverboat", url: "https://en.wikipedia.org/wiki/Riverboat" },
    { title: "Wikimedia Commons: A riverboat on the Willamette River, Oregon.jpg", url: "https://commons.wikimedia.org/wiki/File:A_riverboat_on_the_Willamette_River,_Oregon.jpg" },
  ],
  "proc-vehicle-ship-amsterdam-ijveer": [
    { title: "Wikimedia Commons: Amsterdam - Het IJ - GVB Ferry - View SE.jpg", url: "https://commons.wikimedia.org/wiki/File:Amsterdam_-_Het_IJ_-_GVB_Ferry_-_View_SE.jpg" },
  ],
  "proc-vehicle-ship-anchor-handler": [
    { title: "Wikipedia: Anchor handling tug supply vessel", url: "https://en.wikipedia.org/wiki/Anchor_handling_tug_supply_vessel" },
    { title: "Wikimedia Commons: Balder Viking anchor handling.JPG", url: "https://commons.wikimedia.org/wiki/File:Balder_Viking_anchor_handling.JPG" },
  ],
  "proc-vehicle-ship-arktika": [
    { title: "Wikipedia: Arktika-class icebreaker", url: "https://en.wikipedia.org/wiki/Arktika-class_icebreaker" },
    { title: "Wikimedia Commons: 50 Let Pobedy.jpg", url: "https://commons.wikimedia.org/wiki/File:50_Let_Pobedy.jpg" },
  ],
  "proc-vehicle-ship-attenborough": [
    { title: "Wikipedia: RRS Sir David Attenborough", url: "https://en.wikipedia.org/wiki/RRS_Sir_David_Attenborough" },
    { title: "Wikimedia Commons: Launch of RRS Sir David Attenborough 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Launch_of_RRS_Sir_David_Attenborough_01.jpg" },
  ],
  "proc-vehicle-ship-bateau-mouche": [
    { title: "Wikipedia: Bateaux Mouches", url: "https://en.wikipedia.org/wiki/Bateaux_Mouches" },
    { title: "Wikimedia Commons: Bateau mouche jnl 4.jpg", url: "https://commons.wikimedia.org/wiki/File:Bateau_mouche_jnl_4.jpg" },
  ],
  "proc-vehicle-ship-bc-spirit": [
    { title: "Wikipedia: S-class ferry", url: "https://en.wikipedia.org/wiki/S-class_ferry" },
    { title: "Wikimedia Commons: SpiritOfBritishColumbia.jpg", url: "https://commons.wikimedia.org/wiki/File:SpiritOfBritishColumbia.jpg" },
  ],
  "proc-vehicle-ship-bluenose": [
    { title: "Wikipedia: Bluenose II", url: "https://en.wikipedia.org/wiki/Bluenose_II" },
    { title: "Wikimedia Commons: 2022-08-04 01 BLUENOSE II - IMO 5419086 \u2013 off Blue Rocks NS CAN.jpg", url: "https://commons.wikimedia.org/wiki/File:2022-08-04_01_BLUENOSE_II_-_IMO_5419086_%E2%80%93_off_Blue_Rocks_NS_CAN.jpg" },
  ],
  "proc-vehicle-ship-bosphorus-vapur": [
    { title: "Wikipedia: Ferries in Istanbul", url: "https://en.wikipedia.org/wiki/Ferries_in_Istanbul" },
    { title: "Wikimedia Commons: 20131205 Istanbul 172.jpg", url: "https://commons.wikimedia.org/wiki/File:20131205_Istanbul_172.jpg" },
  ],
  "proc-vehicle-ship-cable-layer": [
    { title: "Wikipedia: Cable layer", url: "https://en.wikipedia.org/wiki/Cable_layer" },
    { title: "Wikimedia Commons: 2024-11-26 03 CABLE INNOVATOR - IMO 9101132 \u2013 Victoria, BC CAN.jpg", url: "https://commons.wikimedia.org/wiki/File:2024-11-26_03_CABLE_INNOVATOR_-_IMO_9101132_%E2%80%93_Victoria,_BC_CAN.jpg" },
    { title: "Wikimedia Commons: Port Side of CS Cable Innovator.jpg", url: "https://commons.wikimedia.org/wiki/File:Port_Side_of_CS_Cable_Innovator.jpg" },
    { title: "Wikimedia Commons: Cable Innovator, 5 June 2016 (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Innovator,_5_June_2016_(1).jpg" },
    { title: "Wikimedia Commons: 2024-12-18 04 CABLE INNOVATOR - IMO 9101132 \u2013 Victoria, BC CAN.jpg", url: "https://commons.wikimedia.org/wiki/File:2024-12-18_04_CABLE_INNOVATOR_-_IMO_9101132_%E2%80%93_Victoria,_BC_CAN.jpg" },
    { title: "Wikimedia Commons: 2024-10-22 01 CABLE INNOVATOR - IMO 9101132 \u2013 Victoria, BC CAN.jpg", url: "https://commons.wikimedia.org/wiki/File:2024-10-22_01_CABLE_INNOVATOR_-_IMO_9101132_%E2%80%93_Victoria,_BC_CAN.jpg" },
    { title: "Wikimedia Commons: 2024-10-22 02 CABLE INNOVATOR - IMO 9101132 \u2013 Victoria, BC CAN.jpg", url: "https://commons.wikimedia.org/wiki/File:2024-10-22_02_CABLE_INNOVATOR_-_IMO_9101132_%E2%80%93_Victoria,_BC_CAN.jpg" },
    { title: "Wikimedia Commons: Cable Innovator, 5 June 2016 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Innovator,_5_June_2016_(2).jpg" },
    { title: "Wikimedia Commons: Cable Innovator, 5 June 2016 (3).jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Innovator,_5_June_2016_(3).jpg" },
    { title: "Wikimedia Commons: Cable Innovator (23 July 2015).jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Innovator_(23_July_2015).jpg" },
    { title: "Wikimedia Commons: Cable Innovator (C-Power).jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Innovator_(C-Power).jpg" },
    { title: "Wikimedia Commons: Cable-laying ship Cable Innovator, whilst docked at the Royal Naval Dockyard in Bermuda.jpg", url: "https://commons.wikimedia.org/wiki/File:Cable-laying_ship_Cable_Innovator,_whilst_docked_at_the_Royal_Naval_Dockyard_in_Bermuda.jpg" },
  ],
  "proc-vehicle-ship-capesize": [
    { title: "Wikipedia: Capesize", url: "https://en.wikipedia.org/wiki/Capesize" },
    { title: "Wikimedia Commons: 140303 Cape Elise - 03.jpg", url: "https://commons.wikimedia.org/wiki/File:140303_Cape_Elise_-_03.jpg" },
  ],
  "proc-vehicle-ship-channel-ropax": [
    { title: "Wikimedia Commons: Spirit of Britain in pursuit.jpg", url: "https://commons.wikimedia.org/wiki/File:Spirit_of_Britain_in_pursuit.jpg" },
    { title: "Wikimedia Commons: SOBArrival.JPG", url: "https://commons.wikimedia.org/wiki/File:SOBArrival.JPG" },
  ],
  "proc-vehicle-ship-chemical-tanker": [
    { title: "Wikipedia: Chemical tanker", url: "https://en.wikipedia.org/wiki/Chemical_tanker" },
    { title: "Wikimedia Commons: STEN AURORA Clyde 2019.jpg", url: "https://commons.wikimedia.org/wiki/File:STEN_AURORA_Clyde_2019.jpg" },
  ],
  "proc-vehicle-ship-crane-vessel": [
    { title: "Wikipedia: SSCV Sleipnir", url: "https://en.wikipedia.org/wiki/SSCV_Sleipnir" },
    { title: "Wikimedia Commons: SLEIPNIR (50504958661).jpg", url: "https://commons.wikimedia.org/wiki/File:SLEIPNIR_(50504958661).jpg" },
    { title: "Wikimedia Commons: Sleipnir in Haugesund, Norway.jpg", url: "https://commons.wikimedia.org/wiki/File:Sleipnir_in_Haugesund,_Norway.jpg" },
    { title: "Wikimedia Commons: Sleipnir2.jpg", url: "https://commons.wikimedia.org/wiki/File:Sleipnir2.jpg" },
    { title: "Wikimedia Commons: SLEIPNIR (51089782223).jpg", url: "https://commons.wikimedia.org/wiki/File:SLEIPNIR_(51089782223).jpg" },
    { title: "Wikimedia Commons: Sleipnir (ship, 2019) IMO 9781425 Calandkanaal pic5.JPG", url: "https://commons.wikimedia.org/wiki/File:Sleipnir_(ship,_2019)_IMO_9781425_Calandkanaal_pic5.JPG" },
    { title: "Wikimedia Commons: Sleipnir (ship, 2019) IMO 9781425 Calandkanaal pic11.JPG", url: "https://commons.wikimedia.org/wiki/File:Sleipnir_(ship,_2019)_IMO_9781425_Calandkanaal_pic11.JPG" },
    { title: "Wikimedia Commons: SLEIPNIR & KOLGA (49688119148).jpg", url: "https://commons.wikimedia.org/wiki/File:SLEIPNIR_%26_KOLGA_(49688119148).jpg" },
    { title: "Wikimedia Commons: Sleipnir (ship, 2019) IMO 9781425 Calandkanaal pic13.JPG", url: "https://commons.wikimedia.org/wiki/File:Sleipnir_(ship,_2019)_IMO_9781425_Calandkanaal_pic13.JPG" },
  ],
  "proc-vehicle-ship-cutty-sark": [
    { title: "Wikipedia: Cutty Sark", url: "https://en.wikipedia.org/wiki/Cutty_Sark" },
    { title: "Wikimedia Commons: CuttySarkAndHMSWorcester.jpg", url: "https://commons.wikimedia.org/wiki/File:CuttySarkAndHMSWorcester.jpg" },
    { title: "Wikimedia Commons: Cutty Sark (1987).jpg", url: "https://commons.wikimedia.org/wiki/File:Cutty_Sark_(1987).jpg" },
    { title: "Wikimedia Commons: Cutty sark October 2003.jpg", url: "https://commons.wikimedia.org/wiki/File:Cutty_sark_October_2003.jpg" },
    { title: "Wikimedia Commons: Northeast View of the Cutty Sark in Greenwich.jpg", url: "https://commons.wikimedia.org/wiki/File:Northeast_View_of_the_Cutty_Sark_in_Greenwich.jpg" },
    { title: "Wikimedia Commons: Cutty Sark 2012 landscaping.JPG", url: "https://commons.wikimedia.org/wiki/File:Cutty_Sark_2012_landscaping.JPG" },
    { title: "Wikimedia Commons: Cutty Sark stern.jpg", url: "https://commons.wikimedia.org/wiki/File:Cutty_Sark_stern.jpg" },
  ],
  "proc-vehicle-ship-dhow": [
    { title: "Wikipedia: Dhow", url: "https://en.wikipedia.org/wiki/Dhow" },
    { title: "Wikimedia Commons: Another Dhow.JPG", url: "https://commons.wikimedia.org/wiki/File:Another_Dhow.JPG" },
  ],
  "proc-vehicle-ship-drillship": [
    { title: "Wikipedia: Drillship", url: "https://en.wikipedia.org/wiki/Drillship" },
    { title: "Wikimedia Commons: Deep Value Driller docked at Nedrev\u00e5ge.jpg", url: "https://commons.wikimedia.org/wiki/File:Deep_Value_Driller_docked_at_Nedrev%C3%A5ge.jpg" },
  ],
  "proc-vehicle-ship-elbe-paddle": [
    { title: "Wikipedia: S\u00e4chsische Dampfschiffahrt", url: "https://en.wikipedia.org/wiki/S%C3%A4chsische_Dampfschiffahrt" },
    { title: "Wikimedia Commons: Dresden (1926).jpg", url: "https://commons.wikimedia.org/wiki/File:Dresden_(1926).jpg" },
    { title: "Wikimedia Commons: Schiff Dresden in Pillnitz 2010-09-15.jpg", url: "https://commons.wikimedia.org/wiki/File:Schiff_Dresden_in_Pillnitz_2010-09-15.jpg" },
    { title: "Wikimedia Commons: PD DRESDEN am 1.4.2012.jpg", url: "https://commons.wikimedia.org/wiki/File:PD_DRESDEN_am_1.4.2012.jpg" },
    { title: "Wikimedia Commons: Ship Dresden Labe 2012 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Ship_Dresden_Labe_2012_1.jpg" },
    { title: "Wikimedia Commons: Dresden ENI 05801680 P K\u00f6nigstein 24-05-2016.jpg", url: "https://commons.wikimedia.org/wiki/File:Dresden_ENI_05801680_P_K%C3%B6nigstein_24-05-2016.jpg" },
    { title: "Wikimedia Commons: Schiff Dresden - Bild 003.jpg", url: "https://commons.wikimedia.org/wiki/File:Schiff_Dresden_-_Bild_003.jpg" },
    { title: "Wikimedia Commons: 20230406.Dresden (ship, 1926).-011.jpg", url: "https://commons.wikimedia.org/wiki/File:20230406.Dresden_(ship,_1926).-011.jpg" },
    { title: "Wikimedia Commons: Dd-flottenparade 2024 pd dresden.jpg", url: "https://commons.wikimedia.org/wiki/File:Dd-flottenparade_2024_pd_dresden.jpg" },
  ],
  "proc-vehicle-ship-emma-maersk": [
    { title: "Wikipedia: Emma M\u00e6rsk", url: "https://en.wikipedia.org/wiki/Emma_M%C3%A6rsk" },
    { title: "Wikimedia Commons: 2023 Emma Maersk - IMO 9321483 - by 2eight - 9SC4259.jpg", url: "https://commons.wikimedia.org/wiki/File:2023_Emma_Maersk_-_IMO_9321483_-_by_2eight_-_9SC4259.jpg" },
    { title: "Wikimedia Commons: Emma M\u00e6rsk 5.jpg", url: "https://commons.wikimedia.org/wiki/File:Emma_M%C3%A6rsk_5.jpg" },
  ],
  "proc-vehicle-ship-europaschiff": [
    { title: "Wikimedia Commons: Motor cargo ship Cairo.jpg", url: "https://commons.wikimedia.org/wiki/File:Motor_cargo_ship_Cairo.jpg" },
  ],
  "proc-vehicle-ship-expedition-cruise": [
    { title: "Wikipedia: MS Roald Amundsen", url: "https://en.wikipedia.org/wiki/MS_Roald_Amundsen" },
    { title: "Wikimedia Commons: Hurtigrutten Roald amundsen.jpg", url: "https://commons.wikimedia.org/wiki/File:Hurtigrutten_Roald_amundsen.jpg" },
  ],
  "proc-vehicle-ship-feeder-container": [
    { title: "Wikipedia: Feeder ship", url: "https://en.wikipedia.org/wiki/Feeder_ship" },
    { title: "Wikimedia Commons: 2015-02-07 VEGA SCORPIO - IMO 9491599, with tug, BARBADOS II - IMO 9229221.jpg", url: "https://commons.wikimedia.org/wiki/File:2015-02-07_VEGA_SCORPIO_-_IMO_9491599,_with_tug,_BARBADOS_II_-_IMO_9229221.jpg" },
    { title: "Wikimedia Commons: BF Fortaleza (IMO 9130432) River Thames 2020.jpg", url: "https://commons.wikimedia.org/wiki/File:BF_Fortaleza_(IMO_9130432)_River_Thames_2020.jpg" },
    { title: "Wikimedia Commons: VEGA SCORPIO 2112.jpg", url: "https://commons.wikimedia.org/wiki/File:VEGA_SCORPIO_2112.jpg" },
  ],
  "proc-vehicle-ship-felucca": [
    { title: "Wikipedia: Felucca", url: "https://en.wikipedia.org/wiki/Felucca" },
    { title: "Wikimedia Commons: Felucca R02.jpg", url: "https://commons.wikimedia.org/wiki/File:Felucca_R02.jpg" },
  ],
  "proc-vehicle-ship-fireboat": [
    { title: "Wikipedia: Fireboat", url: "https://en.wikipedia.org/wiki/Fireboat" },
    { title: "Wikimedia Commons: Excellence Fire Boat No.6.JPG", url: "https://commons.wikimedia.org/wiki/File:Excellence_Fire_Boat_No.6.JPG" },
  ],
  "proc-vehicle-ship-fishing-cutter": [
    { title: "Wikipedia: Bottom trawling", url: "https://en.wikipedia.org/wiki/Bottom_trawling" },
    { title: "Wikimedia Commons: FMIB 36645 Otter trawl.jpeg", url: "https://commons.wikimedia.org/wiki/File:FMIB_36645_Otter_trawl.jpeg" },
  ],
  "proc-vehicle-ship-gondola": [
    { title: "Wikipedia: Gondola", url: "https://en.wikipedia.org/wiki/Gondola" },
    { title: "Wikimedia Commons: Ferri da gondola.jpg", url: "https://commons.wikimedia.org/wiki/File:Ferri_da_gondola.jpg" },
  ],
  "proc-vehicle-ship-handysize": [
    { title: "Wikipedia: Handysize", url: "https://en.wikipedia.org/wiki/Handysize" },
    { title: "Wikimedia Commons: Polish Bulk Carrier Kociewie in the Port of Hamburg.jpg", url: "https://commons.wikimedia.org/wiki/File:Polish_Bulk_Carrier_Kociewie_in_the_Port_of_Hamburg.jpg" },
  ],
  "proc-vehicle-ship-harbour-tug": [
    { title: "Wikipedia: Tugboat", url: "https://en.wikipedia.org/wiki/Tugboat" },
    { title: "Wikimedia Commons: Ship and Tugs Sydney 1942 slnsw.jpg", url: "https://commons.wikimedia.org/wiki/File:Ship_and_Tugs_Sydney_1942_slnsw.jpg" },
    { title: "Wikimedia Commons: Svitzer Tyr - Ystad-2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Tyr_-_Ystad-2018.jpg" },
    { title: "Wikimedia Commons: Svitzer Tyr - - Ystad-2018.jpg", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Tyr_-_-_Ystad-2018.jpg" },
    { title: "Wikimedia Commons: Svitzer Freja tug.jpg", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Freja_tug.jpg" },
    { title: "Wikimedia Commons: MULTRATUG 32 & MARGRETHE MAERSK (48489922037).jpg", url: "https://commons.wikimedia.org/wiki/File:MULTRATUG_32_%26_MARGRETHE_MAERSK_(48489922037).jpg" },
    { title: "Wikimedia Commons: Remorqueur VB MALABATA port de Tanger KAUNAS.jpg", url: "https://commons.wikimedia.org/wiki/File:Remorqueur_VB_MALABATA_port_de_Tanger_KAUNAS.jpg" },
    { title: "Wikimedia Commons: Svitzer Trym.1.ajb.jpg", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Trym.1.ajb.jpg" },
    { title: "Wikimedia Commons: Svitzer Trym.jpg", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Trym.jpg" },
    { title: "Wikimedia Commons: Svitzer Trym, IMO 9548354 in Fredericia harbor, pic1.JPG", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Trym,_IMO_9548354_in_Fredericia_harbor,_pic1.JPG" },
    { title: "Wikimedia Commons: Svitzer Trym, IMO 9548354 in Fredericia harbor, pic2.JPG", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Trym,_IMO_9548354_in_Fredericia_harbor,_pic2.JPG" },
    { title: "Wikimedia Commons: Svitzer Tyr 1.JPG", url: "https://commons.wikimedia.org/wiki/File:Svitzer_Tyr_1.JPG" },
    { title: "Wikimedia Commons: Taurus Gdansk 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Taurus_Gdansk_01.jpg" },
    { title: "Wikimedia Commons: Tug Marshall Foss off Des Moines, WA 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Tug_Marshall_Foss_off_Des_Moines,_WA_01.jpg" },
  ],
  "proc-vehicle-ship-heavy-lift": [
    { title: "Wikipedia: Heavy-lift ship", url: "https://en.wikipedia.org/wiki/Heavy-lift_ship" },
    { title: "Wikimedia Commons: MV Blue Marlin carrying USS Cole.jpg", url: "https://commons.wikimedia.org/wiki/File:MV_Blue_Marlin_carrying_USS_Cole.jpg" },
    { title: "Wikimedia Commons: RFA Sir Tristram & MV Dan Lifter late 1982.JPG", url: "https://commons.wikimedia.org/wiki/File:RFA_Sir_Tristram_%26_MV_Dan_Lifter_late_1982.JPG" },
  ],
  "proc-vehicle-ship-hopper-dredger": [
    { title: "Wikipedia: Trailing suction hopper dredger", url: "https://en.wikipedia.org/wiki/Trailing_suction_hopper_dredger" },
    { title: "Wikimedia Commons: 1987 sucker-dredger Beaufort Sea.jpg", url: "https://commons.wikimedia.org/wiki/File:1987_sucker-dredger_Beaufort_Sea.jpg" },
  ],
  "proc-vehicle-ship-hurtigruten": [
    { title: "Wikimedia Commons: MS \"Richard With\" bei den Lofoten (2015).jpg", url: "https://commons.wikimedia.org/wiki/File:MS_%22Richard_With%22_bei_den_Lofoten_(2015).jpg" },
  ],
  "proc-vehicle-ship-icon": [
    { title: "Wikipedia: Icon of the Seas", url: "https://en.wikipedia.org/wiki/Icon_of_the_Seas" },
    { title: "Wikimedia Commons: Icon of the Seas Puerto Rico 2025 (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Icon_of_the_Seas_Puerto_Rico_2025_(cropped).jpg" },
  ],
  "proc-vehicle-ship-ideal-x": [
    { title: "Wikipedia: SS Ideal X", url: "https://en.wikipedia.org/wiki/SS_Ideal_X" },
    { title: "Wikimedia Commons: Ideal X.jpg", url: "https://commons.wikimedia.org/wiki/File:Ideal_X.jpg" },
    { title: "Wikimedia Commons: Type T2-SE-A1 tanker Hat Creek underway at sea on 16 August 1943.jpg", url: "https://commons.wikimedia.org/wiki/File:Type_T2-SE-A1_tanker_Hat_Creek_underway_at_sea_on_16_August_1943.jpg" },
  ],
  "proc-vehicle-ship-incat": [
    { title: "Wikimedia Commons: 1997 WP\u30b7\u30fc\u30d0\u30fc\u30c9.jpg", url: "https://commons.wikimedia.org/wiki/File:1997_WP%E3%82%B7%E3%83%BC%E3%83%90%E3%83%BC%E3%83%89.jpg" },
  ],
  "proc-vehicle-ship-jetfoil": [
    { title: "Wikipedia: Boeing 929 Jetfoil", url: "https://en.wikipedia.org/wiki/Boeing_929_Jetfoil" },
    { title: "Wikimedia Commons: 20091105-TurboJET Urzela.jpg", url: "https://commons.wikimedia.org/wiki/File:20091105-TurboJET_Urzela.jpg" },
  ],
  "proc-vehicle-ship-jp-overnight-ferry": [
    { title: "Wikimedia Commons: \u5927\u962a\u6e2f\u3055\u3093\u3075\u3089\u308f\u3042FT \u521d\u5165\u6e2f.jpg", url: "https://commons.wikimedia.org/wiki/File:%E5%A4%A7%E9%98%AA%E6%B8%AF%E3%81%95%E3%82%93%E3%81%B5%E3%82%89%E3%82%8F%E3%81%82FT_%E5%88%9D%E5%85%A5%E6%B8%AF.jpg" },
  ],
  "proc-vehicle-ship-junk": [
    { title: "Wikipedia: Junk (ship)", url: "https://en.wikipedia.org/wiki/Junk_(ship)" },
    { title: "Wikimedia Commons: Chinese Junk 1848 SLNSW FL8637336.jpg", url: "https://commons.wikimedia.org/wiki/File:Chinese_Junk_1848_SLNSW_FL8637336.jpg" },
  ],
  "proc-vehicle-ship-kettuvallam": [
    { title: "Wikipedia: Kettuvallam", url: "https://en.wikipedia.org/wiki/Kettuvallam" },
    { title: "Wikimedia Commons: Alappuzha Boat Beauty W.jpg", url: "https://commons.wikimedia.org/wiki/File:Alappuzha_Boat_Beauty_W.jpg" },
  ],
  "proc-vehicle-ship-laker": [
    { title: "Wikipedia: Lake freighter", url: "https://en.wikipedia.org/wiki/Lake_freighter" },
    { title: "Wikimedia Commons: AMAnderson.jpg", url: "https://commons.wikimedia.org/wiki/File:AMAnderson.jpg" },
    { title: "Wikimedia Commons: Edmund Fitzgerald, 1971, 3 of 4 (restored; cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Edmund_Fitzgerald,_1971,_3_of_4_(restored;_cropped).jpg" },
  ],
  "proc-vehicle-ship-liberty": [
    { title: "Wikipedia: Liberty ship", url: "https://en.wikipedia.org/wiki/Liberty_ship" },
    { title: "Wikimedia Commons: JeremiahO'Brienbow27may07.jpg", url: "https://commons.wikimedia.org/wiki/File:JeremiahO%27Brienbow27may07.jpg" },
    { title: "Wikimedia Commons: Jeremiah O.Brien 2022-c.jpg", url: "https://commons.wikimedia.org/wiki/File:Jeremiah_O.Brien_2022-c.jpg" },
  ],
  "proc-vehicle-ship-lng-moss": [
    { title: "Wikipedia: LNG carrier", url: "https://en.wikipedia.org/wiki/LNG_carrier" },
    { title: "Wikimedia Commons: 2023-05-20 02 LNG tanker, GULF ENERGY - IMO 7390143.jpg", url: "https://commons.wikimedia.org/wiki/File:2023-05-20_02_LNG_tanker,_GULF_ENERGY_-_IMO_7390143.jpg" },
    { title: "Wikimedia Commons: LNG Carrier DSME.jpg", url: "https://commons.wikimedia.org/wiki/File:LNG_Carrier_DSME.jpg" },
    { title: "Wikimedia Commons: Methanier aspher LNGRIVERS.jpg", url: "https://commons.wikimedia.org/wiki/File:Methanier_aspher_LNGRIVERS.jpg" },
    { title: "Wikimedia Commons: LNG Carrier Fuji Lng.jpg", url: "https://commons.wikimedia.org/wiki/File:LNG_Carrier_Fuji_Lng.jpg" },
  ],
  "proc-vehicle-ship-lng-qmax": [
    { title: "Wikipedia: Q-Max", url: "https://en.wikipedia.org/wiki/Q-Max" },
    { title: "Wikimedia Commons: Mozah.JPG", url: "https://commons.wikimedia.org/wiki/File:Mozah.JPG" },
  ],
  "proc-vehicle-ship-lobster-boat": [
    { title: "Wikimedia Commons: Lobster boat in marina.jpg", url: "https://commons.wikimedia.org/wiki/File:Lobster_boat_in_marina.jpg" },
  ],
  "proc-vehicle-ship-longtail": [
    { title: "Wikipedia: Long-tail boat", url: "https://en.wikipedia.org/wiki/Long-tail_boat" },
    { title: "Wikimedia Commons: Long-tail boat engine Ko Kai.jpg", url: "https://commons.wikimedia.org/wiki/File:Long-tail_boat_engine_Ko_Kai.jpg" },
  ],
  "proc-vehicle-ship-lpg-carrier": [
    { title: "Wikipedia: Gas carrier", url: "https://en.wikipedia.org/wiki/Gas_carrier" },
    { title: "Wikimedia Commons: Gaschem J\u00fcmme.jpg", url: "https://commons.wikimedia.org/wiki/File:Gaschem_J%C3%BCmme.jpg" },
  ],
  "proc-vehicle-ship-manly-freshwater": [
    { title: "Wikipedia: Freshwater-class ferry", url: "https://en.wikipedia.org/wiki/Freshwater-class_ferry" },
    { title: "Wikimedia Commons: Collaroy Construction.jpg", url: "https://commons.wikimedia.org/wiki/File:Collaroy_Construction.jpg" },
  ],
  "proc-vehicle-ship-msc-gulsun": [
    { title: "Wikipedia: MSC G\u00fcls\u00fcn", url: "https://en.wikipedia.org/wiki/MSC_G%C3%BCls%C3%BCn" },
    { title: "Wikimedia Commons: MSC G\u00dcLSUN (49165782991).jpg", url: "https://commons.wikimedia.org/wiki/File:MSC_G%C3%9CLSUN_(49165782991).jpg" },
    { title: "Wikimedia Commons: MSC G\u00dcLS\u00dcN (48675118678) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:MSC_G%C3%9CLS%C3%9CN_(48675118678)_(cropped).jpg" },
  ],
  "proc-vehicle-ship-narrowboat": [
    { title: "Wikipedia: Narrowboat", url: "https://en.wikipedia.org/wiki/Narrowboat" },
    { title: "Wikimedia Commons: 20110603 Regents Canal narrowboat London 49.jpg", url: "https://commons.wikimedia.org/wiki/File:20110603_Regents_Canal_narrowboat_London_49.jpg" },
  ],
  "proc-vehicle-ship-nile-cruiser": [
    { title: "Wikimedia Commons: Nile cruiser (3646491985).jpg", url: "https://commons.wikimedia.org/wiki/File:Nile_cruiser_(3646491985).jpg" },
  ],
  "proc-vehicle-ship-normandie": [
    { title: "Wikipedia: SS Normandie", url: "https://en.wikipedia.org/wiki/SS_Normandie" },
    { title: "Wikimedia Commons: Postal card of the ocean liner Normandie.jpg", url: "https://commons.wikimedia.org/wiki/File:Postal_card_of_the_ocean_liner_Normandie.jpg" },
  ],
  "proc-vehicle-ship-oasis": [
    { title: "Wikipedia: Oasis-class cruise ship", url: "https://en.wikipedia.org/wiki/Oasis-class_cruise_ship" },
    { title: "Wikimedia Commons: Allure of the Seas (ship, 2010) in Malaga (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Allure_of_the_Seas_(ship,_2010)_in_Malaga_(cropped).jpg" },
  ],
  "proc-vehicle-ship-ocean-tug": [
    { title: "Wikipedia: Tugboat", url: "https://en.wikipedia.org/wiki/Tugboat" },
    { title: "Wikimedia Commons: Ship and Tugs Sydney 1942 slnsw.jpg", url: "https://commons.wikimedia.org/wiki/File:Ship_and_Tugs_Sydney_1942_slnsw.jpg" },
  ],
  "proc-vehicle-ship-olympic": [
    { title: "Wikipedia: RMS Olympic", url: "https://en.wikipedia.org/wiki/RMS_Olympic" },
    { title: "Wikimedia Commons: Olympic in New York cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:Olympic_in_New_York_cropped.jpg" },
    { title: "Wikimedia Commons: OLYMPIC - Sjohistoriska museet - Fo192178 (Cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:OLYMPIC_-_Sj%C3%B6historiska_museet_-_Fo192178_(Cropped).jpg" },
    { title: "Wikimedia Commons: Titanic side plan annotated English.png", url: "https://commons.wikimedia.org/wiki/File:Titanic_side_plan_annotated_English.png" },
    { title: "Wikimedia Commons: Olympic, Southampton, 1929.jpg", url: "https://commons.wikimedia.org/wiki/File:Olympic,_Southampton,_1929.jpg" },
    { title: "Wikimedia Commons: RMS Olympic in Southampton floating dock, F.G.O. Stuart.jpg", url: "https://commons.wikimedia.org/wiki/File:RMS_Olympic_in_Southampton_floating_dock,_F.G.O._Stuart.jpg" },
    { title: "Wikimedia Commons: RMS Olympic's propellers.jpg", url: "https://commons.wikimedia.org/wiki/File:RMS_Olympic%27s_propellers.jpg" },
    { title: "Wikimedia Commons: RMS Olympic near Isle of Wight.jpg", url: "https://commons.wikimedia.org/wiki/File:RMS_Olympic_near_Isle_of_Wight.jpg" },
    { title: "Wikimedia Commons: Steamship Olympic after deck with New Jersey shoreline in background LCCN2002721357.jpg", url: "https://commons.wikimedia.org/wiki/File:Steamship_Olympic_after_deck_with_New_Jersey_shoreline_in_background_LCCN2002721357.jpg" },
    { title: "Wikimedia Commons: Olympic and Titanic Side Plan 1911.png", url: "https://commons.wikimedia.org/wiki/File:Olympic_and_Titanic_Side_Plan_1911.png" },
    { title: "Wikimedia Commons: Lifeboats on Olympic Boat Deck.jpg", url: "https://commons.wikimedia.org/wiki/File:Lifeboats_on_Olympic_Boat_Deck.jpg" },
    { title: "Wikimedia Commons: Olympic in drydock 1928 autochrome process (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:Olympic_in_drydock_1928_autochrome_process_(cropped).jpg" },
    { title: "Wikimedia Commons: Olympic stardboard view at Queen's Island.jpg", url: "https://commons.wikimedia.org/wiki/File:Olympic_stardboard_view_at_Queen%27s_Island.jpg" },
    { title: "Wikimedia Commons: Fore deck of White Star Steamship Olympic at dock in New York Harbor LCCN2002721352.jpg", url: "https://commons.wikimedia.org/wiki/File:Fore_deck_of_White_Star_Steamship_Olympic_at_dock_in_New_York_Harbor_LCCN2002721352.jpg" },
    { title: "Wikimedia Commons: Olympic in Belfast before Launch.jpg", url: "https://commons.wikimedia.org/wiki/File:Olympic_in_Belfast_before_Launch.jpg" },
  ],
  "proc-vehicle-ship-panamax-container": [
    { title: "Wikipedia: Panamax", url: "https://en.wikipedia.org/wiki/Panamax" },
    { title: "Wikimedia Commons: Container Ship CMA CGM Theodore Roosevelt in NY Harbor on Sept 7, 2017 (36415318053).jpg", url: "https://commons.wikimedia.org/wiki/File:Container_Ship_CMA_CGM_Theodore_Roosevelt_in_NY_Harbor_on_Sept_7,_2017_(36415318053).jpg" },
  ],
  "proc-vehicle-ship-pctc": [
    { title: "Wikipedia: Roll-on/roll-off", url: "https://en.wikipedia.org/wiki/Roll-on%2Froll-off" },
    { title: "Wikimedia Commons: BYD Hefei, Porto di Livorno, 2025.jpg", url: "https://commons.wikimedia.org/wiki/File:BYD_Hefei,_Porto_di_Livorno,_2025.jpg" },
  ],
  "proc-vehicle-ship-pilot-boat": [
    { title: "Wikipedia: Pilot boat", url: "https://en.wikipedia.org/wiki/Pilot_boat" },
    { title: "Wikimedia Commons: 2pilot-boats hg.jpg", url: "https://commons.wikimedia.org/wiki/File:2pilot-boats_hg.jpg" },
  ],
  "proc-vehicle-ship-polarstern": [
    { title: "Wikipedia: RV Polarstern", url: "https://en.wikipedia.org/wiki/RV_Polarstern" },
    { title: "Wikimedia Commons: Polarstern MOSAiC.jpg", url: "https://commons.wikimedia.org/wiki/File:Polarstern_MOSAiC.jpg" },
  ],
  "proc-vehicle-ship-product-tanker": [
    { title: "Wikipedia: Oil tanker", url: "https://en.wikipedia.org/wiki/Oil_tanker" },
    { title: "Wikimedia Commons: Emerald Express in Panama Canal.jpg", url: "https://commons.wikimedia.org/wiki/File:Emerald_Express_in_Panama_Canal.jpg" },
    { title: "Wikimedia Commons: Mariposa (IMO 9425540).jpg", url: "https://commons.wikimedia.org/wiki/File:Mariposa_(IMO_9425540).jpg" },
    { title: "Wikimedia Commons: Oil Products Tanker Celsius Richmond departing Fremantle Outer Harbour, August 2021 06.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_Products_Tanker_Celsius_Richmond_departing_Fremantle_Outer_Harbour,_August_2021_06.jpg" },
    { title: "Wikimedia Commons: Oil Products Tanker Celsius Richmond departing Fremantle Outer Harbour, August 2021 07.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_Products_Tanker_Celsius_Richmond_departing_Fremantle_Outer_Harbour,_August_2021_07.jpg" },
    { title: "Wikimedia Commons: Oil Products Tanker MP MR Tanker 2 at BP Oil Refinery Jetty, Kwinana, October 2023 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_Products_Tanker_MP_MR_Tanker_2_at_BP_Oil_Refinery_Jetty,_Kwinana,_October_2023_02.jpg" },
    { title: "Wikimedia Commons: Oil Products Tanker MP MR Tanker 2 at BP Oil Refinery Jetty, Kwinana, October 2023 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_Products_Tanker_MP_MR_Tanker_2_at_BP_Oil_Refinery_Jetty,_Kwinana,_October_2023_03.jpg" },
    { title: "Wikimedia Commons: Oil products tanker Kanala entering Port of Los Angeles.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_products_tanker_Kanala_entering_Port_of_Los_Angeles.jpg" },
    { title: "Wikimedia Commons: Tanker \"FPMC 26\" IMO 9433846 (16262740674).jpg", url: "https://commons.wikimedia.org/wiki/File:Tanker_%22FPMC_26%22_IMO_9433846_(16262740674).jpg" },
  ],
  "proc-vehicle-ship-purse-seiner": [
    { title: "Wikipedia: Seine fishing", url: "https://en.wikipedia.org/wiki/Seine_fishing" },
    { title: "Wikimedia Commons: Drum net seiner.jpg", url: "https://commons.wikimedia.org/wiki/File:Drum_net_seiner.jpg" },
  ],
  "proc-vehicle-ship-push-barge": [
    { title: "Wikipedia: Barge", url: "https://en.wikipedia.org/wiki/Barge" },
    { title: "Wikimedia Commons: Barge, River Thames - geograph.org.uk - 2099639.jpg", url: "https://commons.wikimedia.org/wiki/File:Barge,_River_Thames_-_geograph.org.uk_-_2099639.jpg" },
  ],
  "proc-vehicle-ship-queen-mary-2": [
    { title: "Wikipedia: Queen Mary 2", url: "https://en.wikipedia.org/wiki/Queen_Mary_2" },
    { title: "Wikimedia Commons: 20161001 Queen Mary Aerial 2.jpg", url: "https://commons.wikimedia.org/wiki/File:20161001_Queen_Mary_Aerial_2.jpg" },
  ],
  "proc-vehicle-ship-raketa": [
    { title: "Wikipedia: Raketa (hydrofoil)", url: "https://en.wikipedia.org/wiki/Raketa_(hydrofoil)" },
    { title: "Wikimedia Commons: Kstovo-Volga-Raketa-1380.jpg", url: "https://commons.wikimedia.org/wiki/File:Kstovo-Volga-Raketa-1380.jpg" },
  ],
  "proc-vehicle-ship-reefer": [
    { title: "Wikipedia: Reefer ship", url: "https://en.wikipedia.org/wiki/Reefer_ship" },
    { title: "Wikimedia Commons: BALTIC JASMINE.jpg", url: "https://commons.wikimedia.org/wiki/File:BALTIC_JASMINE.jpg" },
  ],
  "proc-vehicle-ship-rhine-tanker": [
    { title: "Wikipedia: Barge", url: "https://en.wikipedia.org/wiki/Barge" },
    { title: "Wikimedia Commons: AWB Rajawali Natuna.jpg", url: "https://commons.wikimedia.org/wiki/File:AWB_Rajawali_Natuna.jpg" },
  ],
  "proc-vehicle-ship-riva-aquarama": [
    { title: "Wikipedia: Riva Aquarama", url: "https://en.wikipedia.org/wiki/Riva_Aquarama" },
    { title: "Wikimedia Commons: Riva 'Gorgeous' Stern.JPG", url: "https://commons.wikimedia.org/wiki/File:Riva_%27Gorgeous%27_Stern.JPG" },
  ],
  "proc-vehicle-ship-river-cruise": [
    { title: "Wikipedia: River cruise", url: "https://en.wikipedia.org/wiki/River_cruise" },
    { title: "Wikimedia Commons: Ganges Voyger Cruise Ship near Hooghly Imambara 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Ganges_Voyger_Cruise_Ship_near_Hooghly_Imambara_1.jpg" },
  ],
  "proc-vehicle-ship-rnli-shannon": [
    { title: "Wikipedia: Shannon-class lifeboat", url: "https://en.wikipedia.org/wiki/Shannon-class_lifeboat" },
    { title: "Wikimedia Commons: Barmouth lifeboat Ella Larsen.jpg", url: "https://commons.wikimedia.org/wiki/File:Barmouth_lifeboat_Ella_Larsen.jpg" },
  ],
  "proc-vehicle-ship-roro": [
    { title: "Wikipedia: Roll-on/roll-off", url: "https://en.wikipedia.org/wiki/Roll-on%2Froll-off" },
    { title: "Wikimedia Commons: RoRoVera(gwz).jpg", url: "https://commons.wikimedia.org/wiki/File:RoRoVera(gwz).jpg" },
    { title: "Wikimedia Commons: Roll-On Roll-Off (RO-RO) ship, starboard ramp.jpg", url: "https://commons.wikimedia.org/wiki/File:Roll-On_Roll-Off_(RO-RO)_ship,_starboard_ramp.jpg" },
  ],
  "proc-vehicle-ship-sailing-yacht": [
    { title: "Wikipedia: Sloop", url: "https://en.wikipedia.org/wiki/Sloop" },
    { title: "Wikimedia Commons: Bermudian sloops racing.jpg", url: "https://commons.wikimedia.org/wiki/File:Bermudian_sloops_racing.jpg" },
  ],
  "proc-vehicle-ship-sampan": [
    { title: "Wikipedia: Sampan", url: "https://en.wikipedia.org/wiki/Sampan" },
    { title: "Wikimedia Commons: Indonesian Sampan.jpg", url: "https://commons.wikimedia.org/wiki/File:Indonesian_Sampan.jpg" },
  ],
  "proc-vehicle-ship-seawise-giant": [
    { title: "Wikipedia: Seawise Giant", url: "https://en.wikipedia.org/wiki/Seawise_Giant" },
    { title: "Wikimedia Commons: \"Seawise Giant\" - Singapore, 1990.jpg", url: "https://commons.wikimedia.org/wiki/File:%22Seawise_Giant%22_-_Singapore,_1990.jpg" },
  ],
  "proc-vehicle-ship-sedov": [
    { title: "Wikimedia Commons: Sedov, Gdynia, 20090705, 3.jpg", url: "https://commons.wikimedia.org/wiki/File:Sedov,_Gdynia,_20090705,_3.jpg" },
  ],
  "proc-vehicle-ship-self-unloader": [
    { title: "Wikimedia Commons: CarlDBradley ship.jpg", url: "https://commons.wikimedia.org/wiki/File:CarlDBradley_ship.jpg" },
  ],
  "proc-vehicle-ship-shrimp-trawler": [
    { title: "Wikipedia: Trawling", url: "https://en.wikipedia.org/wiki/Trawling" },
    { title: "Wikimedia Commons: Shrimp boats tow fire-resistant oil-containment boom in Gulf of Mexico 2010-05-03 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Shrimp_boats_tow_fire-resistant_oil-containment_boom_in_Gulf_of_Mexico_2010-05-03_1.jpg" },
  ],
  "proc-vehicle-ship-srn4": [
    { title: "Wikipedia: SR.N4", url: "https://en.wikipedia.org/wiki/SR.N4" },
    { title: "Wikimedia Commons: BHC SR.N4 GH-2004.jpg", url: "https://commons.wikimedia.org/wiki/File:BHC_SR.N4_GH-2004.jpg" },
  ],
  "proc-vehicle-ship-ss-great-britain": [
    { title: "Wikipedia: SS Great Britain", url: "https://en.wikipedia.org/wiki/SS_Great_Britain" },
    { title: "Wikimedia Commons: Bristol MMB 43 SS Great Britain.jpg", url: "https://commons.wikimedia.org/wiki/File:Bristol_MMB_43_SS_Great_Britain.jpg" },
    { title: "Wikimedia Commons: SS Great Britain diagram.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_diagram.jpg" },
    { title: "Wikimedia Commons: Great Western Dry Dock, Bristol, 2006 (08).jpg", url: "https://commons.wikimedia.org/wiki/File:Great_Western_Dry_Dock,_Bristol,_2006_(08).jpg" },
    { title: "Wikimedia Commons: SS Great Britain - geograph.org.uk - 1135916.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_-_geograph.org.uk_-_1135916.jpg" },
    { title: "Wikimedia Commons: SS Great Britain in Bristol Harbour (2235).jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_in_Bristol_Harbour_(2235).jpg" },
    { title: "Wikimedia Commons: SS Great Britain figurehead, starboard side.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_figurehead,_starboard_side.jpg" },
    { title: "Wikimedia Commons: SS 'Great Britain' weather deck, Great Western Dockyard, Bristol 13.10.2005 PA130016 (10510861306).jpg", url: "https://commons.wikimedia.org/wiki/File:SS_%27Great_Britain%27_weather_deck,_Great_Western_Dockyard,_Bristol_13.10.2005_PA130016_(10510861306).jpg" },
    { title: "Wikimedia Commons: Stern view of the SS Great Britain.jpg", url: "https://commons.wikimedia.org/wiki/File:Stern_view_of_the_SS_Great_Britain.jpg" },
    { title: "Wikimedia Commons: SS Great Britain hatches and deck.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_hatches_and_deck.jpg" },
    { title: "Wikimedia Commons: SS Great Britain forcastle.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_forcastle.jpg" },
    { title: "Wikimedia Commons: Hull of the SS Great Britain, Great Western Dockyard, Bristol - geograph.org.uk - 5761957.jpg", url: "https://commons.wikimedia.org/wiki/File:Hull_of_the_SS_Great_Britain,_Great_Western_Dockyard,_Bristol_-_geograph.org.uk_-_5761957.jpg" },
    { title: "Wikimedia Commons: Great Britain propeller and rudder wideshot.jpg", url: "https://commons.wikimedia.org/wiki/File:Great_Britain_propeller_and_rudder_wideshot.jpg" },
    { title: "Wikimedia Commons: SS Great Britain deck.jpg", url: "https://commons.wikimedia.org/wiki/File:SS_Great_Britain_deck.jpg" },
  ],
  "proc-vehicle-ship-ss-united-states": [
    { title: "Wikipedia: SS United States", url: "https://en.wikipedia.org/wiki/SS_United_States" },
    { title: "Wikimedia Commons: \"United States\" - Hampton Roads, 1989.jpg", url: "https://commons.wikimedia.org/wiki/File:%22United_States%22_-_Hampton_Roads,_1989.jpg" },
  ],
  "proc-vehicle-ship-star-ferry": [
    { title: "Wikipedia: Star Ferry", url: "https://en.wikipedia.org/wiki/Star_Ferry" },
    { title: "Wikimedia Commons: CELESTIAL STAR.JPG", url: "https://commons.wikimedia.org/wiki/File:CELESTIAL_STAR.JPG" },
  ],
  "proc-vehicle-ship-staten-island": [
    { title: "Wikipedia: Staten Island Ferry", url: "https://en.wikipedia.org/wiki/Staten_Island_Ferry" },
    { title: "Wikimedia Commons: Spirit of America - Staten Island Ferry.jpg", url: "https://commons.wikimedia.org/wiki/File:Spirit_of_America_-_Staten_Island_Ferry.jpg" },
  ],
  "proc-vehicle-ship-stena-hss": [
    { title: "Wikipedia: HSS 1500", url: "https://en.wikipedia.org/wiki/HSS_1500" },
    { title: "Wikimedia Commons: StenaLine-StenaExplorer-DunLoaghaire-2008-04-07 5.jpg", url: "https://commons.wikimedia.org/wiki/File:StenaLine-StenaExplorer-DunLoaghaire-2008-04-07_5.jpg" },
  ],
  "proc-vehicle-ship-stern-trawler": [
    { title: "Wikipedia: Trawler", url: "https://en.wikipedia.org/wiki/Trawler" },
    { title: "Wikimedia Commons: Two trawlers in S\u00e8te.jpg", url: "https://commons.wikimedia.org/wiki/File:Two_trawlers_in_S%C3%A8te.jpg" },
  ],
  "proc-vehicle-ship-sternwheeler": [
    { title: "Wikipedia: Paddle steamer", url: "https://en.wikipedia.org/wiki/Paddle_steamer" },
    { title: "Wikimedia Commons: Great Eastern painting smooth sea-2.jpg", url: "https://commons.wikimedia.org/wiki/File:Great_Eastern_painting_smooth_sea-2.jpg" },
  ],
  "proc-vehicle-ship-superyacht": [
    { title: "Wikipedia: Superyacht", url: "https://en.wikipedia.org/wiki/Superyacht" },
    { title: "Wikimedia Commons: Nord IMO 9853785 S Hamburg 19-09-2021.jpg", url: "https://commons.wikimedia.org/wiki/File:Nord_IMO_9853785_S_Hamburg_19-09-2021.jpg" },
  ],
  "proc-vehicle-ship-supply-vessel": [
    { title: "Wikipedia: Platform supply vessel", url: "https://en.wikipedia.org/wiki/Platform_supply_vessel" },
    { title: "Wikimedia Commons: Crane testing bags on an offshore support vessel.jpg", url: "https://commons.wikimedia.org/wiki/File:Crane_testing_bags_on_an_offshore_support_vessel.jpg" },
  ],
  "proc-vehicle-ship-swiss-paddle": [
    { title: "Wikipedia: Paddle steamer", url: "https://en.wikipedia.org/wiki/Paddle_steamer" },
    { title: "Wikimedia Commons: Dampfschiff Stadt Luzern 1928.jpg", url: "https://commons.wikimedia.org/wiki/File:Dampfschiff_Stadt_Luzern_1928.jpg" },
    { title: "Wikimedia Commons: DS Stadt Luzern02.JPG", url: "https://commons.wikimedia.org/wiki/File:DS_Stadt_Luzern02.JPG" },
    { title: "Wikimedia Commons: D S Stadt Luzern (9507701849).jpg", url: "https://commons.wikimedia.org/wiki/File:D_S_Stadt_Luzern_(9507701849).jpg" },
    { title: "Wikimedia Commons: DS Stadt Luzern 11 09 2016 1611.jpg", url: "https://commons.wikimedia.org/wiki/File:DS_Stadt_Luzern_11_09_2016_1611.jpg" },
    { title: "Wikimedia Commons: Dampfschiff Stadt Luzern volle Fahrt.jpg", url: "https://commons.wikimedia.org/wiki/File:Dampfschiff_Stadt_Luzern_volle_Fahrt.jpg" },
    { title: "Wikimedia Commons: DS STADT LUZERN (29908754922).jpg", url: "https://commons.wikimedia.org/wiki/File:DS_STADT_LUZERN_(29908754922).jpg" },
  ],
  "proc-vehicle-ship-sydney-first-fleet": [
    { title: "Wikipedia: First Fleet-class ferry", url: "https://en.wikipedia.org/wiki/First_Fleet-class_ferry" },
    { title: "Wikimedia Commons: First Fleet-class ferry MV Alexander.jpg", url: "https://commons.wikimedia.org/wiki/File:First_Fleet-class_ferry_MV_Alexander.jpg" },
  ],
  "proc-vehicle-ship-tallink-megastar": [
    { title: "Wikipedia: MS Megastar", url: "https://en.wikipedia.org/wiki/MS_Megastar" },
    { title: "Wikimedia Commons: Megastar departing Tallinn 1 February 2017.jpg", url: "https://commons.wikimedia.org/wiki/File:Megastar_departing_Tallinn_1_February_2017.jpg" },
  ],
  "proc-vehicle-ship-thames-barge": [
    { title: "Wikipedia: Thames sailing barge", url: "https://en.wikipedia.org/wiki/Thames_sailing_barge" },
    { title: "Wikimedia Commons: Barge Race - geograph.org.uk - 595188.jpg", url: "https://commons.wikimedia.org/wiki/File:Barge_Race_-_geograph.org.uk_-_595188.jpg" },
  ],
  "proc-vehicle-ship-towboat": [
    { title: "Wikipedia: Pusher (boat)", url: "https://en.wikipedia.org/wiki/Pusher_(boat)" },
    { title: "Wikimedia Commons: Tow boat La Crosse.jpg", url: "https://commons.wikimedia.org/wiki/File:Tow_boat_La_Crosse.jpg" },
  ],
  "proc-vehicle-ship-triple-e": [
    { title: "Wikipedia: Triple E-class container ship", url: "https://en.wikipedia.org/wiki/Triple_E-class_container_ship" },
    { title: "Wikimedia Commons: MANILA MAERSK at Hamburg.jpg", url: "https://commons.wikimedia.org/wiki/File:MANILA_MAERSK_at_Hamburg.jpg" },
    { title: "Wikimedia Commons: Maersk Majestic.jpg", url: "https://commons.wikimedia.org/wiki/File:Maersk_Majestic.jpg" },
  ],
  "proc-vehicle-ship-valemax": [
    { title: "Wikipedia: Valemax", url: "https://en.wikipedia.org/wiki/Valemax" },
    { title: "Wikimedia Commons: Vale Dalian shipyard 20111226.jpg", url: "https://commons.wikimedia.org/wiki/File:Vale_Dalian_shipyard_20111226.jpg" },
    { title: "Wikimedia Commons: Vale Rio de Janeiro 20120108 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Vale_Rio_de_Janeiro_20120108_01.jpg" },
  ],
  "proc-vehicle-ship-vaporetto": [
    { title: "Wikipedia: Vaporetto", url: "https://en.wikipedia.org/wiki/Vaporetto" },
    { title: "Wikimedia Commons: ACTV 31 at Fondaco dei Tedeschi.jpg", url: "https://commons.wikimedia.org/wiki/File:ACTV_31_at_Fondaco_dei_Tedeschi.jpg" },
  ],
  "proc-vehicle-ship-victory": [
    { title: "Wikipedia: Victory ship", url: "https://en.wikipedia.org/wiki/Victory_ship" },
    { title: "Wikimedia Commons: RedOakVictory-2013-07-20.jpg", url: "https://commons.wikimedia.org/wiki/File:RedOakVictory-2013-07-20.jpg" },
    { title: "Wikimedia Commons: SS AMERICAN VICTORY.JPG", url: "https://commons.wikimedia.org/wiki/File:SS_AMERICAN_VICTORY.JPG" },
  ],
  "proc-vehicle-ship-viking-longship": [
    { title: "Wikipedia: Longship", url: "https://en.wikipedia.org/wiki/Longship" },
    { title: "Wikimedia Commons: DRAKEN HARALD H\u00c5RFAGRE. 9. BORDGANG SNART P\u00c5 PLASS.jpg", url: "https://commons.wikimedia.org/wiki/File:DRAKEN_HARALD_H%C3%85RFAGRE._9._BORDGANG_SNART_P%C3%85_PLASS.jpg" },
  ],
  "proc-vehicle-ship-vlcc": [
    { title: "Wikipedia: Oil tanker", url: "https://en.wikipedia.org/wiki/Oil_tanker" },
    { title: "Wikimedia Commons: Oil pump on an oil tanker.jpg", url: "https://commons.wikimedia.org/wiki/File:Oil_pump_on_an_oil_tanker.jpg" },
  ],
  "proc-vehicle-ship-volga-don": [
    { title: "Wikimedia Commons: Volgo-Don 191 in Butakovskiy Gulf 2016-05-12 Pic 02.JPG", url: "https://commons.wikimedia.org/wiki/File:Volgo-Don_191_in_Butakovskiy_Gulf_2016-05-12_Pic_02.JPG" },
  ],
  "proc-vehicle-ship-voyaging-canoe": [
    { title: "Wikipedia: H\u014dk\u016ble\u02bba", url: "https://en.wikipedia.org/wiki/H%C5%8Dk%C5%ABle%CA%BBa" },
    { title: "Wikimedia Commons: Compartmenthokuleadazeee.jpg", url: "https://commons.wikimedia.org/wiki/File:Compartmenthokuleadazeee.jpg" },
  ],
  "proc-vehicle-ship-wsf-jumbo": [
    { title: "Wikipedia: Jumbo Mark-II-class ferry", url: "https://en.wikipedia.org/wiki/Jumbo_Mark-II-class_ferry" },
    { title: "Wikimedia Commons: MV Tacoma in Puget Sound.jpg", url: "https://en.wikipedia.org/wiki/File:MV_Tacoma_in_Puget_Sound.jpg" },
  ],
  "proc-vehicle-ship-yangtze-cargo": [
    { title: "Wikipedia: Yangtze", url: "https://en.wikipedia.org/wiki/Yangtze" },
    { title: "Wikimedia Commons: Yangtze-Ships.JPG", url: "https://commons.wikimedia.org/wiki/File:Yangtze-Ships.JPG" },
  ],
  "proc-vehicle-siemens-avenio": [
    { title: "Wikipedia: Siemens Avenio", url: "https://en.wikipedia.org/wiki/Siemens_Avenio" },
    { title: "Wikimedia Commons: J27 443 Siemens Avenio f\u00fcr Doha.jpg", url: "https://commons.wikimedia.org/wiki/File:J27_443_Siemens_Avenio_f%C3%BCr_Doha.jpg" },
  ],
  "proc-vehicle-siemens-combino": [
    { title: "Wikipedia: Siemens Combino", url: "https://en.wikipedia.org/wiki/Siemens_Combino" },
    { title: "Wikimedia Commons: Basel combino (1192395101).jpg", url: "https://commons.wikimedia.org/wiki/File:Basel_combino_(1192395101).jpg" },
    { title: "Wikimedia Commons: Combino Erfurt1.JPG", url: "https://commons.wikimedia.org/wiki/File:Combino_Erfurt1.JPG" },
    { title: "Wikimedia Commons: BVB Tram car 325, line 8 towards Neuweilerstrasse at Basel, Switserland p02.JPG", url: "https://commons.wikimedia.org/wiki/File:BVB_Tram_car_325,_line_8_towards_Neuweilerstrasse_at_Basel,_Switserland_p02.JPG" },
    { title: "Wikimedia Commons: BVB Tram car 328, line 8 towards Neuweilerstrasse at Basel, Switserland p03.JPG", url: "https://commons.wikimedia.org/wiki/File:BVB_Tram_car_328,_line_8_towards_Neuweilerstrasse_at_Basel,_Switserland_p03.JPG" },
    { title: "Wikimedia Commons: Siemens Combino Be.jpg", url: "https://commons.wikimedia.org/wiki/File:Siemens_Combino_Be.jpg" },
    { title: "Wikimedia Commons: Lijn 8 bij Claraplatz bij halte.jpg", url: "https://commons.wikimedia.org/wiki/File:Lijn_8_bij_Claraplatz_bij_halte.jpg" },
    { title: "Wikimedia Commons: Basel SBB tram stop IV.jpg", url: "https://commons.wikimedia.org/wiki/File:Basel_SBB_tram_stop_IV.jpg" },
  ],
  "proc-vehicle-siemens-combino-supra": [
    { title: "Wikipedia: Siemens Avenio", url: "https://en.wikipedia.org/wiki/Siemens_Avenio" },
    { title: "Wikimedia Commons: Budapest, Corvin-negyed, villamos, 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Budapest,_Corvin-negyed,_villamos,_2.jpg" },
  ],
  "proc-vehicle-siemens-s70": [
    { title: "Wikipedia: Siemens S700 and S70", url: "https://en.wikipedia.org/wiki/Siemens_S700_and_S70" },
    { title: "Wikimedia Commons: Atlanta Streetcar arriving at King Memorial Stop.jpg", url: "https://commons.wikimedia.org/wiki/File:Atlanta_Streetcar_arriving_at_King_Memorial_Stop.jpg" },
  ],
  "proc-vehicle-siemens-ulf": [
    { title: "Wikimedia Commons: Tramwien ulfA rennerring.jpg", url: "https://commons.wikimedia.org/wiki/File:Tramwien_ulfA_rennerring.jpg" },
    { title: "Wikimedia Commons: 44 Alser Stra\u00dfe 2.JPG", url: "https://commons.wikimedia.org/wiki/File:44_Alser_Stra%C3%9Fe_2.JPG" },
    { title: "Wikimedia Commons: Johann-Nepomuk-Berger-Platz 1.JPG", url: "https://commons.wikimedia.org/wiki/File:Johann-Nepomuk-Berger-Platz_1.JPG" },
    { title: "Wikimedia Commons: 2017-05-06 AT Wien 17 Hernals & Wien 18 W\u00e4hring, Antonigasse, Sommarugagasse, A 45 Linie 42 (51250106319).jpg", url: "https://commons.wikimedia.org/wiki/File:2017-05-06_AT_Wien_17_Hernals_%26_Wien_18_W%C3%A4hring,_Antonigasse,_Sommarugagasse,_A_45_Linie_42_(51250106319).jpg" },
    { title: "Wikimedia Commons: 2017-09-01 AT Wien 13 Hietzing, Hietzinger Hauptstra\u00dfe, Hst. Fichtnergasse, A1 78 Linie 58 (47720629791).jpg", url: "https://commons.wikimedia.org/wiki/File:2017-09-01_AT_Wien_13_Hietzing,_Hietzinger_Hauptstra%C3%9Fe,_Hst._Fichtnergasse,_A1_78_Linie_58_(47720629791).jpg" },
  ],
  "proc-vehicle-sikorsky-s92": [
    { title: "Wikipedia: Sikorsky S-92", url: "https://en.wikipedia.org/wiki/Sikorsky_S-92" },
    { title: "Wikimedia Commons: Anduki Airfield 15 October 2022 08.jpg", url: "https://commons.wikimedia.org/wiki/File:Anduki_Airfield_15_October_2022_08.jpg" },
    { title: "Wikimedia Commons: Anduki Airfield 14 October 2023 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Anduki_Airfield_14_October_2023_03.jpg" },
    { title: "Wikimedia Commons: Anduki Airfield 14 October 2023 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Anduki_Airfield_14_October_2023_02.jpg" },
    { title: "Wikimedia Commons: BSP Sikorsky S-92 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:BSP_Sikorsky_S-92_(2).jpg" },
    { title: "Wikimedia Commons: Anduki 13 June 2021 05.jpg", url: "https://commons.wikimedia.org/wiki/File:Anduki_13_June_2021_05.jpg" },
    { title: "Wikimedia Commons: 2023 Royal International Air Tattoo G-MCGK (53079861183).jpg", url: "https://commons.wikimedia.org/wiki/File:2023_Royal_International_Air_Tattoo_G-MCGK_(53079861183).jpg" },
    { title: "Wikimedia Commons: RIAT 150723 Sikorsky S-92 G-MCGK.jpg", url: "https://commons.wikimedia.org/wiki/File:RIAT_150723_Sikorsky_S-92_G-MCGK.jpg" },
    { title: "Wikimedia Commons: 2019 Royal International Air Tattoo 1P4A8326 (48387259287).jpg", url: "https://commons.wikimedia.org/wiki/File:2019_Royal_International_Air_Tattoo_1P4A8326_(48387259287).jpg" },
    { title: "Wikimedia Commons: S-92 (53078981511).jpg", url: "https://commons.wikimedia.org/wiki/File:S-92_(53078981511).jpg" },
    { title: "Wikimedia Commons: Sikorsky S-92A G-MCGG (34742301432).jpg", url: "https://commons.wikimedia.org/wiki/File:Sikorsky_S-92A_G-MCGG_(34742301432).jpg" },
    { title: "Wikimedia Commons: G-MCGG (22559718784).jpg", url: "https://commons.wikimedia.org/wiki/File:G-MCGG_(22559718784).jpg" },
    { title: "Wikimedia Commons: Sikorsky S-92 rotor P1230176.jpg", url: "https://commons.wikimedia.org/wiki/File:Sikorsky_S-92_rotor_P1230176.jpg" },
    { title: "Wikimedia Commons: Anduki Airfield 15 October 2022 05.jpg", url: "https://commons.wikimedia.org/wiki/File:Anduki_Airfield_15_October_2022_05.jpg" },
    { title: "Wikimedia Commons: EI-ICD.jpg", url: "https://commons.wikimedia.org/wiki/File:EI-ICD.jpg" },
  ],
  "proc-vehicle-singapore-double-deck": [
    { title: "Wikipedia: MAN Lion's City", url: "https://en.wikipedia.org/wiki/MAN_Lion's_City" },
    { title: "Wikimedia Commons: KMB MAN ND323F (A95) 12m (Gemilang Coachwork Bodywork) (51839562546).jpg", url: "https://commons.wikimedia.org/wiki/File:KMB_MAN_ND323F_(A95)_12m_(Gemilang_Coachwork_Bodywork)_(51839562546).jpg" },
    { title: "Wikimedia Commons: SBS Transit MAN A95 (SG5999Z) on Service 7.jpg", url: "https://commons.wikimedia.org/wiki/File:SBS_Transit_MAN_A95_(SG5999Z)_on_Service_7.jpg" },
  ],
  "proc-vehicle-sinotruk-howo": [
    { title: "Wikimedia Commons: Royal Thai Army, Sinotruk Howo 6x6 tractor unit..jpg", url: "https://commons.wikimedia.org/wiki/File:Royal_Thai_Army,_Sinotruk_Howo_6x6_tractor_unit..jpg" },
  ],
  "proc-vehicle-skoda-10t": [
    { title: "Wikipedia: \u0160koda 10 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_10_T" },
    { title: "Wikimedia Commons: DCstreetcar test.JPG", url: "https://commons.wikimedia.org/wiki/File:DCstreetcar_test.JPG" },
    { title: "Wikimedia Commons: PortlandStreetcar5.jpg", url: "https://commons.wikimedia.org/wiki/File:PortlandStreetcar5.jpg" },
  ],
  "proc-vehicle-skoda-13t": [
    { title: "Wikipedia: \u0160koda 13 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_13_T" },
    { title: "Wikimedia Commons: Tram 13T Brno(1).jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_13T_Brno(1).jpg" },
  ],
  "proc-vehicle-skoda-14t": [
    { title: "Wikipedia: \u0160koda 14 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_14_T" },
    { title: "Wikimedia Commons: Praha, Ko\u0161\u00ed\u0159e, Tram \u0160koda 14T.JPG", url: "https://commons.wikimedia.org/wiki/File:Praha,_Ko%C5%A1%C3%AD%C5%99e,_Tram_%C5%A0koda_14T.JPG" },
    { title: "Wikimedia Commons: Skoda 14T 9149.JPG", url: "https://commons.wikimedia.org/wiki/File:Skoda_14T_9149.JPG" },
  ],
  "proc-vehicle-skoda-14tr": [
    { title: "Wikipedia: \u0160koda 14Tr", url: "https://en.wikipedia.org/wiki/%C5%A0koda_14Tr" },
    { title: "Wikimedia Commons: Szeged 5-\u00f6s trolibusz V\u00e9rt\u00f3i \u00fat 2012-02-27 (2).JPG", url: "https://commons.wikimedia.org/wiki/File:Szeged_5-%C3%B6s_trolibusz_V%C3%A9rt%C3%B3i_%C3%BAt_2012-02-27_(2).JPG" },
    { title: "Wikimedia Commons: Side elevation, \u0160koda 14Tr trolleybus, built 1981\u20131998.png", url: "https://commons.wikimedia.org/wiki/File:Side_elevation,_%C5%A0koda_14Tr_trolleybus,_built_1981%E2%80%931998.png" },
    { title: "Wikimedia Commons: Jihlava, \u0160koda 14Tr, rok 1992 (11).jpg", url: "https://commons.wikimedia.org/wiki/File:Jihlava,_%C5%A0koda_14Tr,_rok_1992_(11).jpg" },
    { title: "Wikimedia Commons: Jihlava, \u0160koda 14Tr, rok 1992 (12).jpg", url: "https://commons.wikimedia.org/wiki/File:Jihlava,_%C5%A0koda_14Tr,_rok_1992_(12).jpg" },
    { title: "Wikimedia Commons: Plze\u0148, \u0160koda 14Tr, rok 1994 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88,_%C5%A0koda_14Tr,_rok_1994_(2).jpg" },
    { title: "Wikimedia Commons: Zl\u00edn, \u0160koda 14Tr, rok 1992 (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Zl%C3%ADn,_%C5%A0koda_14Tr,_rok_1992_(2).jpg" },
  ],
  "proc-vehicle-skoda-15t": [
    { title: "Wikipedia: \u0160koda 15 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_15_T" },
    { title: "Wikimedia Commons: Karlovo n\u00e1m\u011bst\u00ed, \u0160koda 15T.jpg", url: "https://commons.wikimedia.org/wiki/File:Karlovo_n%C3%A1m%C4%9Bst%C3%AD,_%C5%A0koda_15T.jpg" },
    { title: "Wikimedia Commons: Palack\u00e9ho n\u00e1m\u011bst\u00ed, \u0160koda 15T.jpg", url: "https://commons.wikimedia.org/wiki/File:Palack%C3%A9ho_n%C3%A1m%C4%9Bst%C3%AD,_%C5%A0koda_15T.jpg" },
    { title: "Wikimedia Commons: Tram 15T, Prague Michle.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_15T,_Prague_Michle.jpg" },
    { title: "Wikimedia Commons: \u0160koda 15T, Zborovsk\u00e1, st\u00e1n\u00ed.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_15T,_Zborovsk%C3%A1,_st%C3%A1n%C3%AD.jpg" },
    { title: "Wikimedia Commons: 15T Riga.jpg", url: "https://commons.wikimedia.org/wiki/File:15T_Riga.jpg" },
    { title: "Wikimedia Commons: \u0160koda 15T, kryt podvozku.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_15T,_kryt_podvozku.jpg" },
    { title: "Wikimedia Commons: \u0160koda 15T, Zborovsk\u00e1, odjezd.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_15T,_Zborovsk%C3%A1,_odjezd.jpg" },
  ],
  "proc-vehicle-skoda-15tr": [
    { title: "Wikipedia: \u0160koda 15Tr", url: "https://en.wikipedia.org/wiki/%C5%A0koda_15Tr" },
    { title: "Wikimedia Commons: \u0160koda15trInTallinn.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda15trInTallinn.jpg" },
    { title: "Wikimedia Commons: Plze\u0148, \u0160koda 15Tr, rok 1994.jpg", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88,_%C5%A0koda_15Tr,_rok_1994.jpg" },
    { title: "Wikimedia Commons: 13-07-28-\u00dast\u00ed-29.jpg", url: "https://commons.wikimedia.org/wiki/File:13-07-28-%C3%9Ast%C3%AD-29.jpg" },
    { title: "Wikimedia Commons: \u00dast\u00ed nad Labem, V Rokli, trolejbus 521.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%9Ast%C3%AD_nad_Labem,_V_Rokli,_trolejbus_521.jpg" },
    { title: "Wikimedia Commons: D\u016flce, trolejbus 542.jpg", url: "https://commons.wikimedia.org/wiki/File:D%C5%AFlce,_trolejbus_542.jpg" },
  ],
  "proc-vehicle-skoda-24tr": [
    { title: "Wikipedia (cs): \u0160koda 24Tr", url: "https://cs.wikipedia.org/wiki/%C5%A0koda_24Tr" },
    { title: "Wikimedia Commons: Trolej 24Tr.JPG", url: "https://commons.wikimedia.org/wiki/File:Trolej_24Tr.JPG" },
    { title: "Wikimedia Commons: 24Tr-IRISBUS-Plzen.jpg", url: "https://commons.wikimedia.org/wiki/File:24Tr-IRISBUS-Plzen.jpg" },
    { title: "Wikimedia Commons: Trolejbus \u0160KODA 24Tr prototyp MDML 51 (Mari\u00e1nsk\u00e9 L\u00e1zn\u011b - Reitenbergerova).jpg", url: "https://commons.wikimedia.org/wiki/File:Trolejbus_%C5%A0KODA_24Tr_prototyp_MDML_51_(Mari%C3%A1nsk%C3%A9_L%C3%A1zn%C4%9B_-_Reitenbergerova).jpg" },
    { title: "Wikimedia Commons: Zl\u00edn, \u0160koda 24Tr Irisbus Citybus \u010d. 203.jpg", url: "https://commons.wikimedia.org/wiki/File:Zl%C3%ADn,_%C5%A0koda_24Tr_Irisbus_Citybus_%C4%8D._203.jpg" },
    { title: "Wikimedia Commons: Zlin - DSZO - Skoda 24Tr Agora.jpg", url: "https://commons.wikimedia.org/wiki/File:Zlin_-_DSZO_-_Skoda_24Tr_Agora.jpg" },
    { title: "Wikimedia Commons: \u0160koda 24Tr Irisbus Citybus.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_24Tr_Irisbus_Citybus.jpg" },
    { title: "Wikimedia Commons: \u0160koda 26Tr - 567 (DP Plze\u0148) a \u0160koda 24Tr Citybus - 501 (DP Plze\u0148).jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_26Tr_-_567_(DP_Plze%C5%88)_a_%C5%A0koda_24Tr_Citybus_-_501_(DP_Plze%C5%88).jpg" },
    { title: "Wikimedia Commons: Trolejbusy \u0160KODA 24Tr MDML 52 & 55 (Mari\u00e1nsk\u00e9 L\u00e1zn\u011b - City Service).jpg", url: "https://commons.wikimedia.org/wiki/File:Trolejbusy_%C5%A0KODA_24Tr_MDML_52_%26_55_(Mari%C3%A1nsk%C3%A9_L%C3%A1zn%C4%9B_-_City_Service).jpg" },
  ],
  "proc-vehicle-skoda-29t": [
    { title: "Wikipedia: \u0160koda 29 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_29_T" },
    { title: "Wikimedia Commons: \u0160koda-29-T.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda-29-T.jpg" },
    { title: "Wikimedia Commons: \u0160koda 29 T 7404 at Kr\u00ed\u017ena.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_29_T_7404_at_Kr%C3%AD%C5%BEna.jpg" },
  ],
  "proc-vehicle-skoda-706-rt": [
    { title: "Wikimedia Commons: \u0160koda 706 RT file 02.jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_706_RT_file_02.jpg" },
  ],
  "proc-vehicle-skoda-706-rto": [
    { title: "Wikipedia: \u0160koda 706 RTO", url: "https://en.wikipedia.org/wiki/%C5%A0koda_706_RTO" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, \u0160koda 706 RTO MEX \u010d. 128 (04).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_%C5%A0koda_706_RTO_MEX_%C4%8D._128_(04).jpg" },
    { title: "Wikimedia Commons: DPMO Ostrava - Flickr - Infodad (22).jpg", url: "https://commons.wikimedia.org/wiki/File:DPMO_Ostrava_-_Flickr_-_Infodad_(22).jpg" },
    { title: "Wikimedia Commons: Autobus \u0160koda 706 RTO 3.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_%C5%A0koda_706_RTO_3.jpg" },
    { title: "Wikimedia Commons: Autobus \u0160koda 706 RTO 4.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_%C5%A0koda_706_RTO_4.jpg" },
    { title: "Wikimedia Commons: DPMO Ostrava - Flickr - Infodad (24).jpg", url: "https://commons.wikimedia.org/wiki/File:DPMO_Ostrava_-_Flickr_-_Infodad_(24).jpg" },
    { title: "Wikimedia Commons: Autobus \u0160koda 706 RTO 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_%C5%A0koda_706_RTO_1.jpg" },
  ],
  "proc-vehicle-solaris-tramino": [
    { title: "Wikipedia: Solaris Tramino", url: "https://en.wikipedia.org/wiki/Solaris_Tramino" },
    { title: "Wikimedia Commons: Braunschweig Emsstra\u00dfe Solaris Tramino 1452.JPG", url: "https://commons.wikimedia.org/wiki/File:Braunschweig_Emsstra%C3%9Fe_Solaris_Tramino_1452.JPG" },
  ],
  "proc-vehicle-solaris-trollino": [
    { title: "Wikipedia: Solaris Trollino", url: "https://en.wikipedia.org/wiki/Solaris_Trollino" },
    { title: "Wikimedia Commons: Solaris Trollino 18AC - Gdynia03.jpg", url: "https://commons.wikimedia.org/wiki/File:Solaris_Trollino_18AC_-_Gdynia03.jpg" },
    { title: "Wikimedia Commons: SolarisT18InTallinn.jpg", url: "https://commons.wikimedia.org/wiki/File:SolarisT18InTallinn.jpg" },
  ],
  "proc-vehicle-solaris-urbino-12e": [
    { title: "Wikimedia Commons: Solaris Urbino 12 electric (2), Warszawa, 2015-08-06.jpg", url: "https://commons.wikimedia.org/wiki/File:Solaris_Urbino_12_electric_(2),_Warszawa,_2015-08-06.jpg" },
  ],
  "proc-vehicle-songthaew": [
    { title: "Wikipedia: Songthaew", url: "https://en.wikipedia.org/wiki/Songthaew" },
    { title: "Wikimedia Commons: Isuzu N-Series songthaew 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Isuzu_N-Series_songthaew_01.jpg" },
  ],
  "proc-vehicle-sor-cn85": [
    { title: "Wikipedia (cs): SOR CN 8,5", url: "https://cs.wikipedia.org/wiki/SOR_CN_8,5" },
    { title: "SOR Libchavy: CN 8,5 / CN 9,5 / CN 10,5 (leaflet)", url: "https://www.sor.cz/wp-content/uploads/2017/09/CN_85-95-105_ANG_LoRes.pdf" },
    { title: "Wikimedia Commons: SOR CN 8,5 in Kielce.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_8,5_in_Kielce.jpg" },
    { title: "Wikimedia Commons: SOR CN 8,5 - rear.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_8,5_-_rear.jpg" },
    { title: "Wikimedia Commons: SOR CN 8.5 \u010d\u00edslo 1244 na lince 293, lev\u00e1 strana.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_8.5_%C4%8D%C3%ADslo_1244_na_lince_293,_lev%C3%A1_strana.jpg" },
    { title: "Wikimedia Commons: SOR CN 8,5 of Arriva V\u00fdchodn\u00ed \u010cechy a.s. obr.03.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_8,5_of_Arriva_V%C3%BDchodn%C3%AD_%C4%8Cechy_a.s._obr.03.jpg" },
    { title: "Wikimedia Commons: Ozna\u010den\u00ed autobusu \u010cSAD Jablonec - IDOL.jpg", url: "https://commons.wikimedia.org/wiki/File:Ozna%C4%8Den%C3%AD_autobusu_%C4%8CSAD_Jablonec_-_IDOL.jpg" },
    { title: "Wikimedia Commons: JilemniceAN SOR CN8,5 + IVECO Crossway a.JPG", url: "https://commons.wikimedia.org/wiki/File:JilemniceAN_SOR_CN8,5_%2B_IVECO_Crossway_a.JPG" },
    { title: "Wikimedia Commons: \u010cesk\u00fd Dub, Masarykova, autobus.jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8Cesk%C3%BD_Dub,_Masarykova,_autobus.jpg" },
    { title: "Wikimedia Commons: Fr\u00fddlant - autobusov\u00e9 n\u00e1dra\u017e\u00ed (stav prosinec 2026) (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Fr%C3%BDdlant_-_autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD_(stav_prosinec_2026)_(2).jpg" },
  ],
  "proc-vehicle-sor-cn12": [
    { title: "Wikipedia (cs): SOR CN 12", url: "https://cs.wikipedia.org/wiki/SOR_CN_12" },
    { title: "Wikimedia Commons: SOR CN 12 Arriva St\u0159edn\u00ed \u010cechy.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_12_Arriva_St%C5%99edn%C3%AD_%C4%8Cechy.jpg" },
    { title: "Wikimedia Commons: Olomouc, AN, odstavn\u00e9 parkovi\u0161t\u011b, SOR CNG 12, Arriva Morava.jpg", url: "https://commons.wikimedia.org/wiki/File:Olomouc,_AN,_odstavn%C3%A9_parkovi%C5%A1t%C4%9B,_SOR_CNG_12,_Arriva_Morava.jpg" },
    { title: "Wikimedia Commons: Ostrava, SOR CNG12 \u010d. 24-1111.jpg", url: "https://commons.wikimedia.org/wiki/File:Ostrava,_SOR_CNG12_%C4%8D._24-1111.jpg" },
    { title: "Wikimedia Commons: Opava, SOR CNG 12 \u010d. 22-1038.jpg", url: "https://commons.wikimedia.org/wiki/File:Opava,_SOR_CNG_12_%C4%8D._22-1038.jpg" },
    { title: "Wikimedia Commons: SOR CN 12.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_CN_12.jpg" },
    { title: "Wikimedia Commons: P\u0159\u00edbram, autobusov\u00e9 n\u00e1dra\u017e\u00ed, SOR.jpg", url: "https://commons.wikimedia.org/wiki/File:P%C5%99%C3%ADbram,_autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD,_SOR.jpg" },
    { title: "Wikimedia Commons: Mil\u00edn, SOR CN 12.JPG", url: "https://commons.wikimedia.org/wiki/File:Mil%C3%ADn,_SOR_CN_12.JPG" },
    { title: "Wikimedia Commons: Liberec, autobusov\u00e9 n\u00e1dra\u017e\u00ed, autobus (01).jpg", url: "https://commons.wikimedia.org/wiki/File:Liberec,_autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD,_autobus_(01).jpg" },
    { title: "Wikimedia Commons: Teplice, Bene\u0161ovo n\u00e1m\u011bst\u00ed, autobus 461, SOR CN 12, Arriva Teplice.jpg", url: "https://commons.wikimedia.org/wiki/File:Teplice,_Bene%C5%A1ovo_n%C3%A1m%C4%9Bst%C3%AD,_autobus_461,_SOR_CN_12,_Arriva_Teplice.jpg" },
  ],
  "proc-vehicle-sor-ns": [
    { title: "Wikipedia (cs): SOR NS 12", url: "https://cs.wikipedia.org/wiki/SOR_NS_12" },
    { title: "Wikimedia Commons: SOR NS 12, Libchavy 01.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NS_12,_Libchavy_01.jpg" },
    { title: "Wikimedia Commons: Plze\u0148sk\u00fd autobus SOR NS12.jpg", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88sk%C3%BD_autobus_SOR_NS12.jpg" },
    { title: "Wikimedia Commons: SOR NS 18 Bratislava.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NS_18_Bratislava.jpg" },
    { title: "Wikimedia Commons: SOR NS 12, Libchavy 02.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NS_12,_Libchavy_02.jpg" },
    { title: "Wikimedia Commons: SOR NS12 back.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NS12_back.jpg" },
    { title: "Wikimedia Commons: SORNSG18 BA37.jpg", url: "https://commons.wikimedia.org/wiki/File:SORNSG18_BA37.jpg" },
    { title: "Wikimedia Commons: Plze\u0148sk\u00fd autobus SOR NS 18.png", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88sk%C3%BD_autobus_SOR_NS_18.png" },
    { title: "Wikimedia Commons: SOR NSG 12 - Ba\u0161ka, u cihelny.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NSG_12_-_Ba%C5%A1ka,_u_cihelny.jpg" },
    { title: "Wikimedia Commons: SOR NS 12 - Alba Iulia (2).jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_NS_12_-_Alba_Iulia_(2).jpg" },
  ],
  "proc-vehicle-sor-nb12": [
    { title: "Wikipedia: SOR NB 12", url: "https://en.wikipedia.org/wiki/SOR_NB_12" },
    { title: "Wikimedia Commons: SOR NB 12 n\u00b03613 in Prague.JPG", url: "https://commons.wikimedia.org/wiki/File:SOR_NB_12_n%C2%B03613_in_Prague.JPG" },
    { title: "Wikimedia Commons: SOR TNB 12 3703, Brno, Srbsk\u00e1 02.jpg", url: "https://commons.wikimedia.org/wiki/File:SOR_TNB_12_3703,_Brno,_Srbsk%C3%A1_02.jpg" },
  ],
  "proc-vehicle-stadler-tango": [
    { title: "Wikipedia: Stadler Tango", url: "https://en.wikipedia.org/wiki/Stadler_Tango" },
    { title: "Wikimedia Commons: AB ABe 8-12 Tango auf dem Bahnhofplatz in St. Gallen (2026).jpg", url: "https://commons.wikimedia.org/wiki/File:AB_ABe_8-12_Tango_auf_dem_Bahnhofplatz_in_St._Gallen_(2026).jpg" },
    { title: "Wikimedia Commons: BLT Tango Batteriestrasse.jpg", url: "https://commons.wikimedia.org/wiki/File:BLT_Tango_Batteriestrasse.jpg" },
  ],
  "proc-vehicle-stadler-variobahn": [
    { title: "Wikipedia: Stadler Variobahn", url: "https://en.wikipedia.org/wiki/Stadler_Variobahn" },
    { title: "Wikimedia Commons: Bybanen23.juni2010.jpg", url: "https://commons.wikimedia.org/wiki/File:Bybanen23.juni2010.jpg" },
  ],
  "proc-vehicle-stanserhorn-cabrio": [
    { title: "Wikipedia: Stanserhorn", url: "https://en.wikipedia.org/wiki/Stanserhorn" },
    { title: "Wikimedia Commons: Cabriobahn.jpg", url: "https://commons.wikimedia.org/wiki/File:Cabriobahn.jpg" },
    { title: "Wikimedia Commons: Stanserhorn Seilbahn Cabriogondel 2.JPG", url: "https://commons.wikimedia.org/wiki/File:Stanserhorn_Seilbahn_Cabriogondel_2.JPG" },
    { title: "Wikimedia Commons: Stanserhorn-Cabrio.JPG", url: "https://commons.wikimedia.org/wiki/File:Stanserhorn-Cabrio.JPG" },
  ],
  "proc-vehicle-star-266": [
    { title: "Wikipedia: Star 266", url: "https://en.wikipedia.org/wiki/Star_266" },
    { title: "Wikimedia Commons: STAR 266.jpg", url: "https://commons.wikimedia.org/wiki/File:STAR_266.jpg" },
  ],
  "proc-vehicle-steam-tram": [
    { title: "Wikipedia: Tram engine", url: "https://en.wikipedia.org/wiki/Tram_engine" },
    { title: "Wikimedia Commons: Bruehl Feuriger Elias.jpg", url: "https://commons.wikimedia.org/wiki/File:Bruehl_Feuriger_Elias.jpg" },
  ],
  "proc-vehicle-strasbourg-eurotram": [
    { title: "Wikipedia: Socimi Eurotram", url: "https://en.wikipedia.org/wiki/Socimi_Eurotram" },
    { title: "Wikimedia Commons: Bombardier Eurotram n\u00b01003 CTS Alt Winm\u00e4rik.jpg", url: "https://commons.wikimedia.org/wiki/File:Bombardier_Eurotram_n%C2%B01003_CTS_Alt_Winm%C3%A4rik.jpg" },
    { title: "Wikimedia Commons: CTS Strasbourg Tram (5405147815).jpg", url: "https://commons.wikimedia.org/wiki/File:CTS_Strasbourg_Tram_(5405147815).jpg" },
    { title: "Wikimedia Commons: CTS Strasbourg Tram (5405149303).jpg", url: "https://commons.wikimedia.org/wiki/File:CTS_Strasbourg_Tram_(5405149303).jpg" },
    { title: "Wikimedia Commons: CTS 1037 14March2009.jpg", url: "https://commons.wikimedia.org/wiki/File:CTS_1037_14March2009.jpg" },
    { title: "Wikimedia Commons: Eurotram 1005.jpg", url: "https://commons.wikimedia.org/wiki/File:Eurotram_1005.jpg" },
    { title: "Wikimedia Commons: Strasbourg - Stra\u00dfenbahn - Fahrzeugtypen.jpg", url: "https://commons.wikimedia.org/wiki/File:Strasbourg_-_Stra%C3%9Fenbahn_-_Fahrzeugtypen.jpg" },
    { title: "Wikimedia Commons: Top view of the first full floor tramway on the European Scenery.jpg", url: "https://commons.wikimedia.org/wiki/File:Top_view_of_the_first_full_floor_tramway_on_the_European_Scenery.jpg" },
  ],
  "proc-vehicle-sugarloaf-bondinho": [
    { title: "Wikipedia: Sugarloaf Cable Car", url: "https://en.wikipedia.org/wiki/Sugarloaf_Cable_Car" },
    { title: "Wikimedia Commons: Bondinho do P\u00e3o de A\u00e7\u00facar by Diego Baravelli.jpg", url: "https://commons.wikimedia.org/wiki/File:Bondinho_do_P%C3%A3o_de_A%C3%A7%C3%BAcar_by_Diego_Baravelli.jpg" },
    { title: "Wikimedia Commons: Cable Car Coming Up to the Sugarloaf Mountain.jpg", url: "https://commons.wikimedia.org/wiki/File:Cable_Car_Coming_Up_to_the_Sugarloaf_Mountain.jpg" },
    { title: "Wikimedia Commons: Viajando com Cristo.JPG", url: "https://commons.wikimedia.org/wiki/File:Viajando_com_Cristo.JPG" },
    { title: "Wikimedia Commons: Morro da Urca - panoramio - Leo Balter (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Morro_da_Urca_-_panoramio_-_Leo_Balter_(1).jpg" },
    { title: "Wikimedia Commons: Pão de Açucar (3427827148).jpg", url: "https://commons.wikimedia.org/wiki/File:P%C3%A3o_de_A%C3%A7ucar_(3427827148).jpg" },
    { title: "Wikimedia Commons: At Rio de Janeiro 2019 773.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Rio_de_Janeiro_2019_773.jpg" },
    { title: "Wikimedia Commons: At Rio de Janeiro 2019 830.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Rio_de_Janeiro_2019_830.jpg" },
    { title: "Wikimedia Commons: At Rio de Janeiro 2019 580.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Rio_de_Janeiro_2019_580.jpg" },
    { title: "Wikimedia Commons: At Rio de Janeiro 2019 592.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Rio_de_Janeiro_2019_592.jpg" },
    { title: "Wikimedia Commons: Bondinho from Pao de Acucar (15740933554).jpg", url: "https://commons.wikimedia.org/wiki/File:Bondinho_from_Pao_de_Acucar_(15740933554).jpg" },
  ],
  "proc-vehicle-sukhoi-superjet": [
    { title: "Wikipedia: Yakovlev SJ-100", url: "https://en.wikipedia.org/wiki/Yakovlev_SJ-100" },
    { title: "Wikimedia Commons: Air-to-air photo of a Sukhoi Superjet 100 (97004) over Italy.jpg", url: "https://commons.wikimedia.org/wiki/File:Air-to-air_photo_of_a_Sukhoi_Superjet_100_(97004)_over_Italy.jpg" },
  ],
  "proc-vehicle-swiss-standard-tram": [
    { title: "Wikimedia Commons: S02 741 Bw Weissenb\u00fchl, Winterdiensttriebwagen 504.jpg", url: "https://commons.wikimedia.org/wiki/File:S02_741_Bw_Weissenb%C3%BChl,_Winterdiensttriebwagen_504.jpg" },
  ],
  "proc-vehicle-sydney-leyland-atlantean": [
    { title: "Wikipedia: Leyland Atlantean", url: "https://en.wikipedia.org/wiki/Leyland_Atlantean" },
    { title: "Wikimedia Commons: 1016 Leyland PDR1A-1 Atlantean in Junee.jpg", url: "https://commons.wikimedia.org/wiki/File:1016_Leyland_PDR1A-1_Atlantean_in_Junee.jpg" },
    { title: "Wikimedia Commons: Delaine Atlantean 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Delaine_Atlantean_2.jpg" },
  ],
  "proc-vehicle-sydney-r-class": [
    { title: "Wikipedia: R-class Sydney tram", url: "https://en.wikipedia.org/wiki/R-class_Sydney_tram" },
    { title: "Wikimedia Commons: 1740 at Sydney Tramway Museum.jpg", url: "https://commons.wikimedia.org/wiki/File:1740_at_Sydney_Tramway_Museum.jpg" },
  ],
  "proc-vehicle-tata-lpt": [
    { title: "Wikimedia Commons: Horn OK Please Pune (4823687230).jpg", url: "https://commons.wikimedia.org/wiki/File:Horn_OK_Please_Pune_(4823687230).jpg" },
  ],
  "proc-vehicle-tata-starbus": [
    { title: "Wikipedia: Tata Starbus", url: "https://en.wikipedia.org/wiki/Tata_Starbus" },
    { title: "Wikimedia Commons: Tata Marcopolo Green Chandigarh Ind.jpg", url: "https://commons.wikimedia.org/wiki/File:Tata_Marcopolo_Green_Chandigarh_Ind.jpg" },
    { title: "Wikimedia Commons: Best cbd wad.jpg", url: "https://commons.wikimedia.org/wiki/File:Best_cbd_wad.jpg" },
  ],
  "proc-vehicle-tatra-148": [
    { title: "Wikipedia: Tatra 148", url: "https://en.wikipedia.org/wiki/Tatra_148" },
    { title: "Wikimedia Commons: 100RIES 02, Tatra 148 VS1.jpg", url: "https://commons.wikimedia.org/wiki/File:100RIES_02,_Tatra_148_VS1.jpg" },
  ],
  "proc-vehicle-tatra-500-hb": [
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2013, Tatra 500 HB (16).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2013,_Tatra_500_HB_(16).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2013, Tatra 500 HB (01).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2013,_Tatra_500_HB_(01).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2013, Tatra 500 HB (04).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2013,_Tatra_500_HB_(04).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2013, Tatra 500 HB (05).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2013,_Tatra_500_HB_(05).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2012, Tatra 500 HB (07).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2012,_Tatra_500_HB_(07).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2012, Tatra 500 HB (09).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2012,_Tatra_500_HB_(09).jpg" },
    { title: "Wikimedia Commons: Brno, \u0158e\u010dkovice, depozit\u00e1\u0159 TMB, DOD 2015, Tatra 500 HB (2015-04-25; 01).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%98e%C4%8Dkovice,_depozit%C3%A1%C5%99_TMB,_DOD_2015,_Tatra_500_HB_(2015-04-25;_01).jpg" },
  ],
  "proc-vehicle-tatra-815": [
    { title: "Wikipedia: Tatra 815", url: "https://en.wikipedia.org/wiki/Tatra_815" },
    { title: "Wikimedia Commons: Tatra-815 6x6 shot 2010.JPG", url: "https://commons.wikimedia.org/wiki/File:Tatra-815_6x6_shot_2010.JPG" },
  ],
  "proc-vehicle-tatra-k2": [
    { title: "Wikipedia: Tatra K2", url: "https://en.wikipedia.org/wiki/Tatra_K2" },
    { title: "Wikimedia Commons: 100RIES 58.jpg", url: "https://commons.wikimedia.org/wiki/File:100RIES_58.jpg" },
    { title: "Wikimedia Commons: Brno, Komensk\u00e9ho n\u00e1m\u011bst\u00ed, Tatra K2YU \u010d. 1131.jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_Komensk%C3%A9ho_n%C3%A1m%C4%9Bst%C3%AD,_Tatra_K2YU_%C4%8D._1131.jpg" },
    { title: "Wikimedia Commons: Rozlou\u010den\u00ed s 1126 (26).jpg", url: "https://commons.wikimedia.org/wiki/File:Rozlou%C4%8Den%C3%AD_s_1126_(26).jpg" },
    { title: "Wikimedia Commons: Rozlou\u010den\u00ed s 1126 (22).jpg", url: "https://commons.wikimedia.org/wiki/File:Rozlou%C4%8Den%C3%AD_s_1126_(22).jpg" },
    { title: "Wikimedia Commons: Tramvaje v Brn\u011b (62).jpg", url: "https://commons.wikimedia.org/wiki/File:Tramvaje_v_Brn%C4%9B_(62).jpg" },
    { title: "Wikimedia Commons: Brno, \u0160ilingrovo n\u00e1m\u011bst\u00ed, Tatra K2YU \u010d. 1123.jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_%C5%A0ilingrovo_n%C3%A1m%C4%9Bst%C3%AD,_Tatra_K2YU_%C4%8D._1123.jpg" },
    { title: "Wikimedia Commons: Brno, M\u011bsto Brno, Moravsk\u00e9 n\u00e1m\u011bst\u00ed, Tatra K2 (4).jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_M%C4%9Bsto_Brno,_Moravsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD,_Tatra_K2_(4).jpg" },
  ],
  "proc-vehicle-tatra-kt4": [
    { title: "Wikipedia: Tatra KT4", url: "https://en.wikipedia.org/wiki/Tatra_KT4" },
    { title: "Wikimedia Commons: G\u00f6rlitz Tatra no. 6 July 1992.jpg", url: "https://commons.wikimedia.org/wiki/File:G%C3%B6rlitz_Tatra_no._6_July_1992.jpg" },
    { title: "Wikimedia Commons: Stra\u00dfenbahn Gera DDR Tatra Tram 320 and Trabant. Aug 1989.jpg", url: "https://commons.wikimedia.org/wiki/File:Stra%C3%9Fenbahn_Gera_DDR_Tatra_Tram_320_and_Trabant._Aug_1989.jpg" },
    { title: "Wikimedia Commons: 20220604 Tatra KT4 Weimar.jpg", url: "https://commons.wikimedia.org/wiki/File:20220604_Tatra_KT4_Weimar.jpg" },
    { title: "Wikimedia Commons: 302+318Demiani.JPG", url: "https://commons.wikimedia.org/wiki/File:302%2B318Demiani.JPG" },
    { title: "Wikimedia Commons: TLT Tatra KT4D 170 02-12-2022.jpg", url: "https://commons.wikimedia.org/wiki/File:TLT_Tatra_KT4D_170_02-12-2022.jpg" },
  ],
  "proc-vehicle-tatra-kt8": [
    { title: "Wikipedia: Tatra KT8D5", url: "https://en.wikipedia.org/wiki/Tatra_KT8D5" },
    { title: "Wikimedia Commons: Ostrava, Tatra KT8D5 (1992).jpg", url: "https://commons.wikimedia.org/wiki/File:Ostrava,_Tatra_KT8D5_(1992).jpg" },
    { title: "Wikimedia Commons: Krejc\u00e1rek, 9003.jpg", url: "https://commons.wikimedia.org/wiki/File:Krejc%C3%A1rek,_9003.jpg" },
    { title: "Wikimedia Commons: Miskolc, Tatra KT8D5, 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Miskolc,_Tatra_KT8D5,_02.jpg" },
    { title: "Wikimedia Commons: V\u00fdluka Zenklova, Vychovatelna, Tatra KT8D5.jpg", url: "https://commons.wikimedia.org/wiki/File:V%C3%BDluka_Zenklova%2C_Vychovatelna%2C_Tatra_KT8D5.jpg" },
  ],
  "proc-vehicle-tatra-phoenix": [
    { title: "Wikipedia: Tatra Phoenix", url: "https://en.wikipedia.org/wiki/Tatra_Phoenix" },
    { title: "Wikimedia Commons: Tatra-158-Phoenix a LIAZ-19.33-SA KAMPA-Doln\u00ed-Brann\u00e1-0397.jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra-158-Phoenix_a_LIAZ-19.33-SA_KAMPA-Doln%C3%AD-Brann%C3%A1-0397.jpg" },
  ],
  "proc-vehicle-tatra-t1": [
    { title: "Wikipedia: Tatra T1", url: "https://en.wikipedia.org/wiki/Tatra_T1" },
    { title: "Wikimedia Commons: Ostrava, Tatra T1 (4) cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:Ostrava,_Tatra_T1_(4)_cropped.jpg" },
  ],
  "proc-vehicle-tatra-t2": [
    { title: "Wikipedia: Tatra T2", url: "https://en.wikipedia.org/wiki/Tatra_T2" },
    { title: "Wikimedia Commons: Historical Tatra T2 tram in Prague.jpg", url: "https://commons.wikimedia.org/wiki/File:Historical_Tatra_T2_tram_in_Prague.jpg" },
    { title: "Wikimedia Commons: Plze\u0148, N\u00e1m\u011bst\u00ed Republiky, Tatra T2 cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88,_N%C3%A1m%C4%9Bst%C3%AD_Republiky,_Tatra_T2_cropped.jpg" },
  ],
  "proc-vehicle-tatra-t2r": [
    { title: "Wikipedia: Tatra T2R", url: "https://cs.wikipedia.org/wiki/Tatra_T2R" },
    { title: "Wikimedia Commons: T2 v Liberci.jpg", url: "https://commons.wikimedia.org/wiki/File:T2_v_Liberci.jpg" },
    { title: "Wikimedia Commons: Tatra T2 v Liberci (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T2_v_Liberci_(2).jpg" },
    { title: "Wikimedia Commons: Tatra T2 v Liberci (3).jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T2_v_Liberci_(3).jpg" },
    { title: "Wikimedia Commons: Tatra T2 v Liberci.jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T2_v_Liberci.jpg" },
    { title: "Wikimedia Commons: Tatra T2R \u010d. 18, Zelen\u00e9 \u00dadol\u00ed.jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T2R_%C4%8D._18,_Zelen%C3%A9_%C3%9Adol%C3%AD.jpg" },
    { title: "Wikimedia Commons: V\u016fz P.JPG", url: "https://commons.wikimedia.org/wiki/File:V%C5%AFz_P.JPG" },
    { title: "Wikimedia Commons: Ostrava - Flickr - Infodad (24).jpg", url: "https://commons.wikimedia.org/wiki/File:Ostrava_-_Flickr_-_Infodad_(24).jpg" },
    { title: "Wikimedia Commons: Tram T2R Brno.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_T2R_Brno.jpg" },
  ],
  "proc-vehicle-tatra-t3": [
    { title: "Wikipedia: Tatra T3", url: "https://en.wikipedia.org/wiki/Tatra_T3" },
    { title: "Wikimedia Commons: Praha, Tatra T3SUCS \u010d. 7290.jpg", url: "https://commons.wikimedia.org/wiki/File:Praha%2C_Tatra_T3SUCS_%C4%8D._7290.jpg" },
  ],
  "proc-vehicle-tatra-t4": [
    { title: "Wikipedia: Tatra T4", url: "https://en.wikipedia.org/wiki/Tatra_T4" },
    { title: "Wikimedia Commons: 20180714 Leipzig 2107.jpg", url: "https://commons.wikimedia.org/wiki/File:20180714_Leipzig_2107.jpg" },
    { title: "Wikimedia Commons: 3321+3427(2017.07.06)-25- Tatra T4R (35623743411).jpg", url: "https://commons.wikimedia.org/wiki/File:3321%2B3427(2017.07.06)-25-_Tatra_T4R_(35623743411).jpg" },
  ],
  "proc-vehicle-tatra-t5c5": [
    { title: "Wikipedia: Tatra T5C5", url: "https://en.wikipedia.org/wiki/Tatra_T5C5" },
    { title: "Wikimedia Commons: 47-es villamos (4281) 2.jpg", url: "https://commons.wikimedia.org/wiki/File:47-es_villamos_(4281)_2.jpg" },
    { title: "Wikimedia Commons: Budapest Tram.jpg", url: "https://commons.wikimedia.org/wiki/File:Budapest_Tram.jpg" },
  ],
  "proc-vehicle-tatra-t6": [
    { title: "Wikipedia: Tatra T6A5", url: "https://en.wikipedia.org/wiki/Tatra_T6A5" },
    { title: "Wikimedia Commons: Praha, Tatra T6A5 \u010d. 8601.jpg", url: "https://commons.wikimedia.org/wiki/File:Praha%2C_Tatra_T6A5_%C4%8D._8601.jpg" },
    { title: "Wikimedia Commons: Tatra T6A5, -8745, DP Praha (28134245817).jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T6A5,_-8745,_DP_Praha_(28134245817).jpg" },
    { title: "Wikimedia Commons: Praha, Kobylisy, Tramvaj T6A5.JPG", url: "https://commons.wikimedia.org/wiki/File:Praha,_Kobylisy,_Tramvaj_T6A5.JPG" },
    { title: "Wikimedia Commons: Tatra T6A5, -8625+8626, DP Praha (42284199544).jpg", url: "https://commons.wikimedia.org/wiki/File:Tatra_T6A5%2C_-8625%2B8626%2C_DP_Praha_%2842284199544%29.jpg" },
  ],
  "proc-vehicle-tedom-c12": [
    { title: "Wikipedia (cs): TEDOM C 12", url: "https://cs.wikipedia.org/wiki/TEDOM_C_12" },
    { title: "Wikimedia Commons: Tedom bus, Liberec - n\u00b0612 CNG.JPG", url: "https://commons.wikimedia.org/wiki/File:Tedom_bus,_Liberec_-_n%C2%B0612_CNG.JPG" },
    { title: "Wikimedia Commons: Liberec, autobus Tedom u n\u00e1dra\u017e\u00ed.jpg", url: "https://commons.wikimedia.org/wiki/File:Liberec,_autobus_Tedom_u_n%C3%A1dra%C5%BE%C3%AD.jpg" },
    { title: "Wikimedia Commons: Jablonec nad Nisou, Pra\u017esk\u00e1, autobus v zast\u00e1vce Pra\u017esk\u00e1.jpg", url: "https://commons.wikimedia.org/wiki/File:Jablonec_nad_Nisou,_Pra%C5%BEsk%C3%A1,_autobus_v_zast%C3%A1vce_Pra%C5%BEsk%C3%A1.jpg" },
    { title: "Wikimedia Commons: Tedom C 12 G Bratislava, Nov\u00fd most.JPG", url: "https://commons.wikimedia.org/wiki/File:Tedom_C_12_G_Bratislava,_Nov%C3%BD_most.JPG" },
    { title: "Wikimedia Commons: Tedom C 12 G Bratislava, Nov\u00fd most - 2012.JPG", url: "https://commons.wikimedia.org/wiki/File:Tedom_C_12_G_Bratislava,_Nov%C3%BD_most_-_2012.JPG" },
    { title: "Wikimedia Commons: Back of a Tedom bus, Liberec - n\u00b0613.JPG", url: "https://commons.wikimedia.org/wiki/File:Back_of_a_Tedom_bus,_Liberec_-_n%C2%B0613.JPG" },
    { title: "Wikimedia Commons: T\u0159eb\u00ed\u010d TEDOM C 12 backside in Charles Square.jpg", url: "https://commons.wikimedia.org/wiki/File:T%C5%99eb%C3%AD%C4%8D_TEDOM_C_12_backside_in_Charles_Square.jpg" },
  ],
  "proc-vehicle-tedom-kronos-123": [
    { title: "Wikipedia (cs): TEDOM Kronos 123", url: "https://cs.wikipedia.org/wiki/TEDOM_Kronos_123" },
    { title: "Wikimedia Commons: Pardubice, Vozovna Dukla, Tedom Kronos, zadn\u00ed \u010delo.JPG", url: "https://commons.wikimedia.org/wiki/File:Pardubice,_Vozovna_Dukla,_Tedom_Kronos,_zadn%C3%AD_%C4%8Delo.JPG" },
    { title: "Wikimedia Commons: Pardubice, Vozovna Dukla, Tedom Kronos.JPG", url: "https://commons.wikimedia.org/wiki/File:Pardubice,_Vozovna_Dukla,_Tedom_Kronos.JPG" },
    { title: "Wikimedia Commons: JilemniceAN TEDOM Kronos 123G b.JPG", url: "https://commons.wikimedia.org/wiki/File:JilemniceAN_TEDOM_Kronos_123G_b.JPG" },
    { title: "Wikimedia Commons: JilemniceAN TEDOMa.JPG", url: "https://commons.wikimedia.org/wiki/File:JilemniceAN_TEDOMa.JPG" },
    { title: "Wikimedia Commons: JilemniceAN TEDOM Kronos 123G a.JPG", url: "https://commons.wikimedia.org/wiki/File:JilemniceAN_TEDOM_Kronos_123G_a.JPG" },
    { title: "Wikimedia Commons: JilemniceAN TEDOM Kronos 123G c.JPG", url: "https://commons.wikimedia.org/wiki/File:JilemniceAN_TEDOM_Kronos_123G_c.JPG" },
    { title: "Wikimedia Commons: Liberec, F\u00fcgnerova, autobus TEDOM II.jpg", url: "https://commons.wikimedia.org/wiki/File:Liberec,_F%C3%BCgnerova,_autobus_TEDOM_II.jpg" },
    { title: "Wikimedia Commons: Liberec, F\u00fcgnerova, autobus Tedom.jpg", url: "https://commons.wikimedia.org/wiki/File:Liberec,_F%C3%BCgnerova,_autobus_Tedom.jpg" },
    { title: "Wikimedia Commons: Liberec, OC Nisa bus.JPG", url: "https://commons.wikimedia.org/wiki/File:Liberec,_OC_Nisa_bus.JPG" },
    { title: "Wikimedia Commons: Tedom Kronos 123G (15812934310).jpg", url: "https://commons.wikimedia.org/wiki/File:Tedom_Kronos_123G_(15812934310).jpg" },
    { title: "Wikimedia Commons: Tedom Kronos, Bardejov.jpg", url: "https://commons.wikimedia.org/wiki/File:Tedom_Kronos,_Bardejov.jpg" },
    { title: "Wikimedia Commons: Let\u0148any, Tedom Kronos.jpg", url: "https://commons.wikimedia.org/wiki/File:Let%C5%88any,_Tedom_Kronos.jpg" },
    { title: "Wikimedia Commons: Let\u0148any, TEDOM Kronos 123 D \u010d\u00edslo 1036.jpg", url: "https://commons.wikimedia.org/wiki/File:Let%C5%88any,_TEDOM_Kronos_123_D_%C4%8D%C3%ADslo_1036.jpg" },
    { title: "Wikimedia Commons: Brno, Autotec, Autobusy TEDOM.jpg", url: "https://commons.wikimedia.org/wiki/File:Brno,_Autotec,_Autobusy_TEDOM.jpg" },
  ],
  "proc-vehicle-tesla-semi": [
    { title: "Wikipedia: Tesla Semi", url: "https://en.wikipedia.org/wiki/Tesla_Semi" },
    { title: "Wikimedia Commons: Tesla Semi 5.jpg", url: "https://commons.wikimedia.org/wiki/File:Tesla_Semi_5.jpg" },
  ],
  "proc-vehicle-thomas-saf-t-liner": [
    { title: "Wikipedia: Thomas Saf-T-Liner C2", url: "https://en.wikipedia.org/wiki/Thomas_Saf-T-Liner_C2" },
    { title: "Wikimedia Commons: Evolved Thomas C2.jpg", url: "https://commons.wikimedia.org/wiki/File:Evolved_Thomas_C2.jpg" },
    { title: "Wikimedia Commons: Thomas C2 rear.jpg", url: "https://commons.wikimedia.org/wiki/File:Thomas_C2_rear.jpg" },
  ],
  "proc-vehicle-titlis-rotair": [
    { title: "Wikipedia: Titlis", url: "https://en.wikipedia.org/wiki/Titlis" },
    { title: "Wikimedia Commons: Titlis Rotair.jpg", url: "https://commons.wikimedia.org/wiki/File:Titlis_Rotair.jpg" },
    { title: "Flickr: Mount Titlis cable car", url: "https://www.flickr.com/photos/shearings/14348013481/" },
    { title: "Flickr: Up in the snowy Alps", url: "https://www.flickr.com/photos/gags9999/14067388104/" },
    { title: "Flickr: Mt Titlis, Switzerland", url: "https://www.flickr.com/photos/viator-things-to-do/1360926282/" },
    { title: "Flickr: Station Stand, Titlis", url: "https://www.flickr.com/photos/sonsespics/51490727820/" },
  ],
  "proc-vehicle-toei-9000": [
    { title: "Wikipedia: Toei 9000 series", url: "https://en.wikipedia.org/wiki/Toei_9000_series" },
    { title: "Wikimedia Commons: Toden-9001-9002-00.jpg", url: "https://commons.wikimedia.org/wiki/File:Toden-9001-9002-00.jpg" },
  ],
  "proc-vehicle-tokyu-300": [
    { title: "Wikipedia: Tokyu 300 series", url: "https://en.wikipedia.org/wiki/Tokyu_300_series" },
    { title: "Wikimedia Commons: Model 300-303 of Tokyo Kyuko Kabushikigaisha.JPG", url: "https://commons.wikimedia.org/wiki/File:Model_300-303_of_Tokyo_Kyuko_Kabushikigaisha.JPG" },
  ],
  "proc-vehicle-toronto-clrv": [
    { title: "Wikipedia: Canadian Light Rail Vehicle", url: "https://en.wikipedia.org/wiki/Canadian_Light_Rail_Vehicle" },
    { title: "Wikimedia Commons: 512 ROW at Avenue.jpg", url: "https://commons.wikimedia.org/wiki/File:512_ROW_at_Avenue.jpg" },
  ],
  "proc-vehicle-toronto-flexity": [
    { title: "Wikipedia: Flexity Outlook (Toronto)", url: "https://en.wikipedia.org/wiki/Flexity_Outlook_(Toronto)" },
    { title: "Wikimedia Commons: 20111110streetcar1.jpg", url: "https://commons.wikimedia.org/wiki/File:20111110streetcar1.jpg" },
  ],
  "proc-vehicle-toyama-portram": [
    { title: "Wikimedia Commons: MillionMemorialTLR0606.jpg", url: "https://commons.wikimedia.org/wiki/File:MillionMemorialTLR0606.jpg" },
  ],
  "proc-vehicle-toyota-coaster": [
    { title: "Wikipedia: Toyota Coaster", url: "https://en.wikipedia.org/wiki/Toyota_Coaster" },
    { title: "Wikimedia Commons: Totota Coaster GX XZB70.jpg", url: "https://commons.wikimedia.org/wiki/File:Toyota_Coaster_GX_XZB70.jpg" },
  ],
  "proc-vehicle-translohr": [
    { title: "Wikipedia: Translohr", url: "https://en.wikipedia.org/wiki/Translohr" },
    { title: "Wikimedia Commons: 2019 Medell\u00edn - Tranv\u00eda en la estaci\u00f3n Bicentenario.jpg", url: "https://commons.wikimedia.org/wiki/File:2019_Medell%C3%ADn_-_Tranv%C3%ADa_en_la_estaci%C3%B3n_Bicentenario.jpg" },
    { title: "Wikimedia Commons: 58,300 T6 Translohr n\u00b0622 par Cramos.JPG", url: "https://commons.wikimedia.org/wiki/File:58,300_T6_Translohr_n%C2%B0622_par_Cramos.JPG" },
  ],
  "proc-vehicle-transmilenio": [
    { title: "Wikipedia: TransMilenio", url: "https://en.wikipedia.org/wiki/TransMilenio" },
    { title: "Wikimedia Commons: Articulado de Transmilenio en el Eje Ambiental.JPG", url: "https://commons.wikimedia.org/wiki/File:Articulado_de_Transmilenio_en_el_Eje_Ambiental.JPG" },
  ],
  "proc-vehicle-trieste-opicina": [
    { title: "Wikipedia: Trieste\u2013Opicina tramway", url: "https://en.wikipedia.org/wiki/Trieste%E2%80%93Opicina_tramway" },
    { title: "Wikimedia Commons: Opicina Tramway (3980148206).jpg", url: "https://commons.wikimedia.org/wiki/File:Opicina_Tramway_(3980148206).jpg" },
  ],
  "proc-vehicle-tupolev-tu104": [
    { title: "Wikipedia: Tupolev Tu-104", url: "https://en.wikipedia.org/wiki/Tupolev_Tu-104" },
    { title: "Wikimedia Commons: Aeroflot Tupolev Tu-104A at Arlanda, July 1972.jpg", url: "https://commons.wikimedia.org/wiki/File:Aeroflot_Tupolev_Tu-104A_at_Arlanda,_July_1972.jpg" },
  ],
  "proc-vehicle-tupolev-tu134": [
    { title: "Wikipedia: Tupolev Tu-134", url: "https://en.wikipedia.org/wiki/Tupolev_Tu-134" },
    { title: "Wikimedia Commons: CCCP-45075 Tupolev Tu.124A ( Converted Into 1st Tu.134 Prototype ) (8019060107).jpg", url: "https://commons.wikimedia.org/wiki/File:CCCP-45075_Tupolev_Tu.124A_(_Converted_Into_1st_Tu.134_Prototype_)_(8019060107).jpg" },
  ],
  "proc-vehicle-tupolev-tu144": [
    { title: "Wikipedia: Tupolev Tu-144", url: "https://en.wikipedia.org/wiki/Tupolev_Tu-144" },
    { title: "Wikimedia Commons: 1973 06 Bourget TU144 (13).jpg", url: "https://commons.wikimedia.org/wiki/File:1973_06_Bourget_TU144_(13).jpg" },
    { title: "Wikimedia Commons: Aircraft Mig-21I under the wing of the plane Tu-144 (9678535680).jpg", url: "https://commons.wikimedia.org/wiki/File:Aircraft_Mig-21I_under_the_wing_of_the_plane_Tu-144_(9678535680).jpg" },
  ],
  "proc-vehicle-tupolev-tu154": [
    { title: "Wikipedia: Tupolev Tu-154", url: "https://en.wikipedia.org/wiki/Tupolev_Tu-154" },
    { title: "Wikimedia Commons: Air Koryo, Tupolev Tu-154B, P-552.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Koryo,_Tupolev_Tu-154B,_P-552.jpg" },
    { title: "Wikimedia Commons: Budapest, Aeropark M\u00fazeum, Tupolev-154 B-2 (HA-LCG), 3.jpg", url: "https://commons.wikimedia.org/wiki/File:Budapest,_Aeropark_M%C3%BAzeum,_Tupolev-154_B-2_(HA-LCG),_3.jpg" },
  ],
  "proc-vehicle-turin-2800": [
    { title: "Wikipedia: Trams in Turin", url: "https://en.wikipedia.org/wiki/Trams_in_Turin" },
    { title: "Wikimedia Commons: Torino, se\u011doj en ATM-2800-tramo, 1.jpeg", url: "https://commons.wikimedia.org/wiki/File:Torino,_se%C4%9Doj_en_ATM-2800-tramo,_1.jpeg" },
  ],
  "proc-vehicle-ud-quon": [
    { title: "Wikipedia: UD Quon", url: "https://en.wikipedia.org/wiki/UD_Quon" },
    { title: "Wikimedia Commons: Keisei-driving-school 120 Quon training-truck.jpg", url: "https://commons.wikimedia.org/wiki/File:Keisei-driving-school_120_Quon_training-truck.jpg" },
  ],
  "proc-vehicle-ural-4320": [
    { title: "Wikipedia: Ural-4320", url: "https://en.wikipedia.org/wiki/Ural-4320" },
    { title: "Wikimedia Commons: Ural-4320-armoured-Russian Army.jpg", url: "https://commons.wikimedia.org/wiki/File:Ural-4320-armoured-Russian_Army.jpg" },
  ],
  "proc-vehicle-van-hool-a330": [
    { title: "Wikipedia: Van Hool", url: "https://en.wikipedia.org/wiki/Van_Hool" },
    { title: "Wikimedia Commons: Van Hool A330 7214 auto-\u00e9cole.jpg", url: "https://commons.wikimedia.org/wiki/File:Van_Hool_A330_7214_auto-%C3%A9cole.jpg" },
  ],
  "proc-vehicle-van-hool-astromega": [
    { title: "Wikimedia Commons: DATTCO Van Hool Astromega coach.jpg", url: "https://commons.wikimedia.org/wiki/File:DATTCO_Van_Hool_Astromega_coach.jpg" },
    { title: "Wikimedia Commons: Hato Bus 793 'O Sola Mio Astromega.jpg", url: "https://commons.wikimedia.org/wiki/File:Hato_Bus_793_%27O_Sola_Mio_Astromega.jpg" },
  ],
  "proc-vehicle-van-hool-exquicity": [
    { title: "Wikipedia: Van Hool", url: "https://en.wikipedia.org/wiki/Van_Hool" },
    { title: "Wikimedia Commons: Van Hool ExquiCity 24 METTIS n\u00b01315 P+R Woippy.jpg", url: "https://commons.wikimedia.org/wiki/File:Van_Hool_ExquiCity_24_METTIS_n%C2%B01315_P%2BR_Woippy.jpg" },
    { title: "Wikimedia Commons: GliderBus-Belfast-CityCntr-P1510248 (30616418917).jpg", url: "https://commons.wikimedia.org/wiki/File:GliderBus-Belfast-CityCntr-P1510248_(30616418917).jpg" },
    { title: "Wikimedia Commons: GliderBus-Belfast-TitanicQuarter-P1510182 (45557402291).jpg", url: "https://commons.wikimedia.org/wiki/File:GliderBus-Belfast-TitanicQuarter-P1510182_(45557402291).jpg" },
    { title: "Wikimedia Commons: Belfast-GliderBus-TitanicQuarter-P1510185.jpg", url: "https://commons.wikimedia.org/wiki/File:Belfast-GliderBus-TitanicQuarter-P1510185.jpg" },
    { title: "Wikimedia Commons: \"Glider\" bus, Belfast - December 2017(1) - geograph.org.uk - 5627113.jpg", url: "https://commons.wikimedia.org/wiki/File:%22Glider%22_bus,_Belfast_-_December_2017(1)_-_geograph.org.uk_-_5627113.jpg" },
    { title: "Wikimedia Commons: Glider Belfast outside City Hall 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Glider_Belfast_outside_City_Hall_1.jpg" },
    { title: "Wikimedia Commons: GliderBus-Belfast-CityCntr-P1510146 (43739936370).jpg", url: "https://commons.wikimedia.org/wiki/File:GliderBus-Belfast-CityCntr-P1510146_(43739936370).jpg" },
  ],
  "proc-vehicle-vanoise-express": [
    { title: "Wikipedia: Vanoise Express", url: "https://en.wikipedia.org/wiki/Vanoise_Express" },
    { title: "Wikimedia Commons: Vanoise Express.jpg", url: "https://commons.wikimedia.org/wiki/File:Vanoise_Express.jpg" },
    { title: "Wikimedia Commons: Vanoise Express 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Vanoise_Express_2.jpg" },
  ],
  "proc-vehicle-vario-lf": [
    { title: "Wikimedia Commons: Vario LF2+.JPG", url: "https://commons.wikimedia.org/wiki/File:Vario_LF2%2B.JPG" },
    { title: "Wikimedia Commons: Vario LF2.E 1401.jpg", url: "https://commons.wikimedia.org/wiki/File:Vario_LF2.E_1401.jpg" },
  ],
  "proc-vehicle-vdl-citea": [
    { title: "Wikipedia: VDL Citea", url: "https://en.wikipedia.org/wiki/VDL_Citea" },
    { title: "Wikimedia Commons: Nobina 845 VDL-Citea LLE-120 Rautatientorilla linjalla 55.jpg", url: "https://commons.wikimedia.org/wiki/File:Nobina_845_VDL-Citea_LLE-120_Rautatientorilla_linjalla_55.jpg" },
    { title: "Wikimedia Commons: VDL Citea SLF-120 Electric in Nes (Ameland).jpg", url: "https://commons.wikimedia.org/wiki/File:VDL_Citea_SLF-120_Electric_in_Nes_(Ameland).jpg" },
  ],
  "proc-vehicle-vickers-vc10": [
    { title: "Wikipedia: Vickers VC10", url: "https://en.wikipedia.org/wiki/Vickers_VC10" },
    { title: "Wikimedia Commons: BAC Super VC10 (48866255332).jpg", url: "https://commons.wikimedia.org/wiki/File:BAC_Super_VC10_(48866255332).jpg" },
  ],
  "proc-vehicle-vickers-viscount": [
    { title: "Wikipedia: Vickers Viscount", url: "https://en.wikipedia.org/wiki/Vickers_Viscount" },
    { title: "Wikimedia Commons: Air Zimbabwe Viscount 1981.jpg", url: "https://commons.wikimedia.org/wiki/File:Air_Zimbabwe_Viscount_1981.jpg" },
  ],
  "proc-vehicle-vienna-e1": [
    { title: "Wikimedia Commons: Wien I Karlsplatz Type E1 4866 26.09.20 JM.jpg", url: "https://commons.wikimedia.org/wiki/File:Wien_I_Karlsplatz_Type_E1_4866_26.09.20_JM.jpg" },
  ],
  "proc-vehicle-vienna-flexity": [
    { title: "Wikimedia Commons: Wien Flexity - tram type D (1).jpg", url: "https://commons.wikimedia.org/wiki/File:Wien_Flexity_-_tram_type_D_(1).jpg" },
  ],
  "proc-vehicle-vityaz-m": [
    { title: "Wikimedia Commons: 71-931M in row.jpg", url: "https://commons.wikimedia.org/wiki/File:71-931M_in_row.jpg" },
  ],
  "proc-vehicle-volgren-optimus": [
    { title: "Wikipedia: Volgren", url: "https://en.wikipedia.org/wiki/Volgren" },
    { title: "Wikimedia Commons: Brisbane Transport Volgren CR224L bodied Scania L94UB CNG.jpg", url: "https://commons.wikimedia.org/wiki/File:Brisbane_Transport_Volgren_CR224L_bodied_Scania_L94UB_CNG.jpg" },
    { title: "Wikimedia Commons: Volgren Toei.jpg", url: "https://commons.wikimedia.org/wiki/File:Volgren_Toei.jpg" },
  ],
  "proc-vehicle-volvo-7900e": [
    { title: "Wikipedia: Volvo 7900", url: "https://en.wikipedia.org/wiki/Volvo_7900" },
    { title: "Wikimedia Commons: Hamburg Hochbahn 7479.jpg", url: "https://commons.wikimedia.org/wiki/File:Hamburg_Hochbahn_7479.jpg" },
    { title: "Wikimedia Commons: BJ63 UJZ on route 9.jpg", url: "https://commons.wikimedia.org/wiki/File:BJ63_UJZ_on_route_9.jpg" },
  ],
  "proc-vehicle-volvo-9700": [
    { title: "Wikipedia: Volvo 9700", url: "https://en.wikipedia.org/wiki/Volvo_9700" },
    { title: "Wikimedia Commons: Savonlinja Volvo B7R 9700S.jpg", url: "https://commons.wikimedia.org/wiki/File:Savonlinja_Volvo_B7R_9700S.jpg" },
    { title: "Wikimedia Commons: Volvo9700H-UG-B11R-Busworld2013.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo9700H-UG-B11R-Busworld2013.jpg" },
  ],
  "proc-vehicle-volvo-f88": [
    { title: "Wikipedia: Volvo F88", url: "https://en.wikipedia.org/wiki/Volvo_F88" },
    { title: "Wikimedia Commons: 1975 Volvo F88 (PDN 285P) articulated low loader, 2012 HCVS Tyne-Tees Run.jpg", url: "https://commons.wikimedia.org/wiki/File:1975_Volvo_F88_(PDN_285P)_articulated_low_loader,_2012_HCVS_Tyne-Tees_Run.jpg" },
    { title: "Wikimedia Commons: WOV24 29 - Volvo F88.jpg", url: "https://commons.wikimedia.org/wiki/File:WOV24_29_-_Volvo_F88.jpg" },
  ],
  "proc-vehicle-volvo-fh16": [
    { title: "Wikipedia: Volvo FH", url: "https://en.wikipedia.org/wiki/Volvo_FH" },
    { title: "Wikimedia Commons: Volvo FH16 750 mit Saugbaggeraufbau.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH16_750_mit_Saugbaggeraufbau.jpg" },
    { title: "Wikimedia Commons: Sattel-Tieflader.jpg", url: "https://commons.wikimedia.org/wiki/File:Sattel-Tieflader.jpg" },
    { title: "Wikimedia Commons: Volvo FH 460 Euro 6 Globetrotter Biotta.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH_460_Euro_6_Globetrotter_Biotta.jpg" },
    { title: "Wikimedia Commons: Volvo FH12 Modell 1993 Volumen-Gardinenplsattelzug rot Plane hellgrau.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH12_Modell_1993_Volumen-Gardinenplsattelzug_rot_Plane_hellgrau.jpg" },
    { title: "Wikimedia Commons: Volvo FH 16 8x4 2014. Spielvogel 5.JPG", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH_16_8x4_2014._Spielvogel_5.JPG" },
    { title: "Wikimedia Commons: Volvo FH 16 8x4 2014. Spielvogel 3.JPG", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH_16_8x4_2014._Spielvogel_3.JPG" },
    { title: "Wikimedia Commons: Volvo FH16 750 (55055899190).jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH16_750_(55055899190).jpg" },
    { title: "Wikimedia Commons: Volvo FH16 750 Globetrotter XL - Mapima - Kysucké Nové Mesto, SK.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FH16_750_Globetrotter_XL_-_Mapima_-_Kysuck%C3%A9_Nov%C3%A9_Mesto,_SK.jpg" },
  ],
  "proc-vehicle-volvo-fmx-tipper": [
    { title: "Wikimedia Commons: Volvo FMX 420 Tipper.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FMX_420_Tipper.jpg" },
    { title: "Wikimedia Commons: Mittlere Baureihe, Volvo FM und FMX Kipper.jpg", url: "https://commons.wikimedia.org/wiki/File:Mittlere_Baureihe,_Volvo_FM_und_FMX_Kipper.jpg" },
    { title: "Wikimedia Commons: Volvo FMX 460 Hinterkipper 8x4. Spielvogel.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FMX_460_Hinterkipper_8x4._Spielvogel.jpg" },
    { title: "Wikimedia Commons: 20200507 Volvo FMX 420 8x4.jpg", url: "https://commons.wikimedia.org/wiki/File:20200507_Volvo_FMX_420_8x4.jpg" },
    { title: "Wikimedia Commons: Volvo FMX (2. Gen.) Kipper.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_FMX_(2._Gen.)_Kipper.jpg" },
    { title: "Wikimedia Commons: Blue Volvo FMX truck for gravel transport.jpg", url: "https://commons.wikimedia.org/wiki/File:Blue_Volvo_FMX_truck_for_gravel_transport.jpg" },
    { title: "Wikimedia Commons: Volvo FMX 10x4 dump truck 2014. Spielvogel 2.JPG", url: "https://commons.wikimedia.org/wiki/File:Volvo_FMX_10x4_dump_truck_2014._Spielvogel_2.JPG" },
    { title: "Wikimedia Commons: Volvo truck with gravel (Minsk).jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_truck_with_gravel_(Minsk).jpg" },
  ],
  "proc-vehicle-volvo-vnl": [
    { title: "Wikimedia Commons: Volvo VNL 860 transporting a Chevrolet Silverado, Essex, Ontario, 2025-08-30 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Volvo_VNL_860_transporting_a_Chevrolet_Silverado,_Essex,_Ontario,_2025-08-30_01.jpg" },
  ],
  "proc-vehicle-vw-constellation": [
    { title: "Wikipedia: Volkswagen Constellation", url: "https://en.wikipedia.org/wiki/Volkswagen_Constellation" },
    { title: "Wikimedia Commons: Volkswagen Constellation, Havana.jpg", url: "https://commons.wikimedia.org/wiki/File:Volkswagen_Constellation,_Havana.jpg" },
  ],
  "proc-vehicle-vw-t1-samba": [
    { title: "Wikipedia: Volkswagen Type 2", url: "https://en.wikipedia.org/wiki/Volkswagen_Type_2" },
    { title: "Wikimedia Commons: 1958 Volkswagen T1 Transporter Kombi bus.jpg", url: "https://commons.wikimedia.org/wiki/File:1958_Volkswagen_T1_Transporter_Kombi_bus.jpg" },
    { title: "Wikimedia Commons: 1964 Volkswagen T1 Transporter Kombi bus (6106456722).jpg", url: "https://commons.wikimedia.org/wiki/File:1964_Volkswagen_T1_Transporter_Kombi_bus_(6106456722).jpg" },
  ],
  "proc-vehicle-western-star-4900": [
    { title: "Wikimedia Commons: Western Star 4900 dumpster truck.jpg", url: "https://commons.wikimedia.org/wiki/File:Western_Star_4900_dumpster_truck.jpg" },
    { title: "Wikimedia Commons: Western Star 4900EX with Stratosphere sleeper, front left.jpg", url: "https://commons.wikimedia.org/wiki/File:Western_Star_4900EX_with_Stratosphere_sleeper,_front_left.jpg" },
    { title: "Wikimedia Commons: Western Star 4900EX with Stratosphere sleeper, front right.jpg", url: "https://commons.wikimedia.org/wiki/File:Western_Star_4900EX_with_Stratosphere_sleeper,_front_right.jpg" },
    { title: "Wikimedia Commons: 2016 Western Star 4900SA conventional, Belmont.jpg", url: "https://commons.wikimedia.org/wiki/File:2016_Western_Star_4900SA_conventional,_Belmont.jpg" },
    { title: "Wikimedia Commons: Western Star 4900SF tractor, front right (Bethel, PA).jpg", url: "https://commons.wikimedia.org/wiki/File:Western_Star_4900SF_tractor,_front_right_(Bethel,_PA).jpg" },
    { title: "Wikimedia Commons: Western Star 4900 (15066296554).jpg", url: "https://commons.wikimedia.org/wiki/File:Western_Star_4900_(15066296554).jpg" },
    { title: "Wikimedia Commons: Flat bed trailer.jpg", url: "https://commons.wikimedia.org/wiki/File:Flat_bed_trailer.jpg" },
  ],
  "proc-vehicle-white-3000": [
    { title: "Wikimedia Commons: White 3000 - Delivery Truck.jpg", url: "https://commons.wikimedia.org/wiki/File:White_3000_-_Delivery_Truck.jpg" },
  ],
  "proc-vehicle-wroclaw-skoda-16t": [
    { title: "Wikipedia: \u0160koda 16 T", url: "https://en.wikipedia.org/wiki/%C5%A0koda_16_T" },
    { title: "Wikimedia Commons: 16T Wroclaw 3002.jpg", url: "https://commons.wikimedia.org/wiki/File:16T_Wroclaw_3002.jpg" },
  ],
  "proc-vehicle-xian-ma60": [
    { title: "Wikipedia: Xi'an MA60", url: "https://en.wikipedia.org/wiki/Xi'an_MA60" },
    { title: "Wikimedia Commons: B-3706 - Okay Airways - Modern Ark 60 - DLC (9575868910).jpg", url: "https://commons.wikimedia.org/wiki/File:B-3706_-_Okay_Airways_-_Modern_Ark_60_-_DLC_(9575868910).jpg" },
  ],
  "proc-vehicle-yakovlev-yak40": [
    { title: "Wikipedia: Yakovlev Yak-40", url: "https://en.wikipedia.org/wiki/Yakovlev_Yak-40" },
    { title: "Wikimedia Commons: Airstairs on Yak-40 RA-87500.jpg", url: "https://commons.wikimedia.org/wiki/File:Airstairs_on_Yak-40_RA-87500.jpg" },
    { title: "Wikimedia Commons: Eesti Lennundusmuuseum. JAK-40 salong.jpg", url: "https://commons.wikimedia.org/wiki/File:Eesti_Lennundusmuuseum._JAK-40_salong.jpg" },
  ],
  "proc-vehicle-yakovlev-yak42": [
    { title: "Wikipedia: Yakovlev Yak-42", url: "https://en.wikipedia.org/wiki/Yakovlev_Yak-42" },
    { title: "Wikimedia Commons: Yak-42D (5453983163).jpg", url: "https://commons.wikimedia.org/wiki/File:Yak-42D_(5453983163).jpg" },
  ],
  "proc-vehicle-yutong-u10": [
    { title: "Yutong: U10 (leaflet)", url: "https://en.yutong.com/z/2026NME/images/pdf/U10.pdf" },
    { title: "Wikimedia Commons: TCB bus 312.jpg", url: "https://commons.wikimedia.org/wiki/File:TCB_bus_312.jpg" },
    { title: "Wikimedia Commons: Yutong U10 L9101 Albus Salzburg.jpg", url: "https://commons.wikimedia.org/wiki/File:Yutong_U10_L9101_Albus_Salzburg.jpg" },
    { title: "Wikimedia Commons: Yutong U10 L9109 Albus Salzburg.jpg", url: "https://commons.wikimedia.org/wiki/File:Yutong_U10_L9109_Albus_Salzburg.jpg" },
    { title: "Wikimedia Commons: 20231217 J2-5204 at Jinxiu 4th Street 02.jpg", url: "https://commons.wikimedia.org/wiki/File:20231217_J2-5204_at_Jinxiu_4th_Street_02.jpg" },
    { title: "Wikimedia Commons: Busworld Europe 2025, Brussels (20251003-P1052249).jpg", url: "https://commons.wikimedia.org/wiki/File:Busworld_Europe_2025,_Brussels_(20251003-P1052249).jpg" },
  ],
  "proc-vehicle-yutong-e12": [
    { title: "Wikipedia: Yutong", url: "https://en.wikipedia.org/wiki/Yutong" },
    { title: "Wikimedia Commons: Autobus YUTONG E10 w Mr\u0105gowie.jpg", url: "https://commons.wikimedia.org/wiki/File:Autobus_YUTONG_E10_w_Mr%C4%85gowie.jpg" },
    { title: "Wikimedia Commons: Yutong, Busworld Europe 2023, Brussels (P1140388).jpg", url: "https://commons.wikimedia.org/wiki/File:Yutong,_Busworld_Europe_2023,_Brussels_(P1140388).jpg" },
  ],
  "proc-vehicle-za-rea-vaya": [
    { title: "Wikipedia: Rea Vaya", url: "https://en.wikipedia.org/wiki/Rea_Vaya" },
    { title: "Wikimedia Commons: Rea Vaya stop in CBD.JPG", url: "https://commons.wikimedia.org/wiki/File:Rea_Vaya_stop_in_CBD.JPG" },
  ],
  "proc-vehicle-zeppelin-nt": [
    { title: "Wikipedia: Zeppelin NT", url: "https://en.wikipedia.org/wiki/Zeppelin_NT" },
    { title: "Wikimedia Commons: 2003-07-26 16-49-36 Germany Baden-W\u00fcrttemberg Unterailingen.JPG", url: "https://commons.wikimedia.org/wiki/File:2003-07-26_16-49-36_Germany_Baden-W%C3%BCrttemberg_Unterailingen.JPG" },
  ],
  "proc-vehicle-zil-130": [
    { title: "Wikipedia: ZIL-130", url: "https://en.wikipedia.org/wiki/ZIL-130" },
    { title: "Wikimedia Commons: ZIL-130 in Dnipropetrovsk.png", url: "https://commons.wikimedia.org/wiki/File:ZIL-130_in_Dnipropetrovsk.png" },
  ],
  "proc-vehicle-ziu-9": [
    { title: "Wikipedia: ZiU-9", url: "https://en.wikipedia.org/wiki/ZiU-9" },
    { title: "Wikimedia Commons: ZiU-682v in Minsk.JPG", url: "https://commons.wikimedia.org/wiki/File:ZiU-682v_in_Minsk.JPG" },
    { title: "Wikimedia Commons: ZiU 9 Athens.jpg", url: "https://commons.wikimedia.org/wiki/File:ZiU_9_Athens.jpg" },
  ],
  "proc-vehicle-zurich-cobra": [
    { title: "Wikimedia Commons: Zurich Be 5-6 Cobra 3002 Letzistrasse.jpg", url: "https://commons.wikimedia.org/wiki/File:Zurich_Be_5-6_Cobra_3002_Letzistrasse.jpg" },
    { title: "Wikimedia Commons: Zurich Albisrieden 2012 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Zurich_Albisrieden_2012_02.jpg" },
    { title: "Wikimedia Commons: Tram Electrolux.jpg", url: "https://commons.wikimedia.org/wiki/File:Tram_Electrolux.jpg" },
    { title: "Wikimedia Commons: Cobra Voralpen-Express.jpg", url: "https://commons.wikimedia.org/wiki/File:Cobra_Voralpen-Express.jpg" },
    { title: "Wikimedia Commons: Be 5-6 Bombardier Cobra Tram (No.3082, route 3).jpg", url: "https://commons.wikimedia.org/wiki/File:Be_5-6_Bombardier_Cobra_Tram_(No.3082,_route_3).jpg" },
  ],
  "proc-vehicle-zurich-tram-2000": [
    { title: "Wikipedia: Tram 2000", url: "https://en.wikipedia.org/wiki/Tram_2000" },
    { title: "Wikimedia Commons: Bern tram nr 82, Linie 6 to Worb Dorf. july 2011 - Flickr - sludgegulper.jpg", url: "https://commons.wikimedia.org/wiki/File:Bern_tram_nr_82,_Linie_6_to_Worb_Dorf._july_2011_-_Flickr_-_sludgegulper.jpg" },
    { title: "Wikimedia Commons: Colombier-Tram.jpg", url: "https://commons.wikimedia.org/wiki/File:Colombier-Tram.jpg" },
  ],
};
