// The web pages a model is built from (docs/site/workshop.md, "Web links"): an
// article, a manufacturer's page, a drawing or a database entry, beside the source
// images its assets/<name>/ folder holds. Keyed by the exported model id (`proc-...`).
// The site shows them on the model page's Sources tab; they are not part of the
// game's meta.
//
// Kept apart from the designs on purpose, like factTable.ts: a design module is
// bundled into each of its models' JS files, so a field stated there would rewrite
// every model of that module. No `node:` imports.

import { FLEET_LINKS } from "./fleetLinks.ts";

/** One web link of a model. */
export interface ModelLink {
  /** What the page is, as the site shows it: "Wikipedia: Siemens Vectron". */
  title: string;
  /** The page's absolute https URL. */
  url: string;
}

/** Each model's web links, in the order the site lists them. */
export const MODEL_LINKS: Readonly<Record<string, readonly ModelLink[]>> = {
  "proc-vehicle-aero-a10": [
    { title: "Wikipedia (cs): Aero A-10", url: "https://cs.wikipedia.org/wiki/Aero_A-10" },
    { title: "Wikimedia Commons: Aero A.10 drawing.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A.10_drawing.jpg" },
    { title: "Wikimedia Commons: Aero Ae 10 3-view Flight June 15, 1922.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_Ae_10_3-view_Flight_June_15,_1922.jpg" },
    { title: "Wikimedia Commons: Letecke muzeum Kbely (161).jpg", url: "https://commons.wikimedia.org/wiki/File:Leteck%C3%A9_muzeum_Kbely_(161).jpg" },
    { title: "Wikimedia Commons: Letecke muzeum Kbely (162).jpg", url: "https://commons.wikimedia.org/wiki/File:Leteck%C3%A9_muzeum_Kbely_(162).jpg" },
    { title: "Wikimedia Commons: Aero A.10 (Kbely).JPG", url: "https://commons.wikimedia.org/wiki/File:Aero_A.10_(Kbely).JPG" },
    { title: "Wikimedia Commons: Aero A-10 Kbely 131251.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10_Kbely_131251.jpg" },
    { title: "Wikimedia Commons: Aero A-10 Kbely 131327.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10_Kbely_131327.jpg" },
    { title: "Wikimedia Commons: Aero A-10 Replica (cn 3, L-BALB) 2013-04-30 Andre Gerwing Collection ID 000062.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10_Replica_(cn_3,_L-BALB)_2013-04-30_Andre_Gerwing_Collection_ID_000062.jpg" },
    { title: "Wikimedia Commons: Aero A-10 Replica (cn 3, L-BALB) 2013-04-30 Andre Gerwing Collection ID 000063.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10_Replica_(cn_3,_L-BALB)_2013-04-30_Andre_Gerwing_Collection_ID_000063.jpg" },
    { title: "Wikimedia Commons: Aero A-10 Replica (cn 3, L-BALB) 2013-04-30 Andre Gerwing Collection ID 000064.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10_Replica_(cn_3,_L-BALB)_2013-04-30_Andre_Gerwing_Collection_ID_000064.jpg" },
    { title: "Wikimedia Commons: Aero A.10 - L-BALB (8235026715).jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A.10_-_L-BALB_(8235026715).jpg" },
    { title: "Wikimedia Commons: Aero A-10.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A-10.jpg" },
    { title: "Wikimedia Commons: Aero A.10.jpg", url: "https://commons.wikimedia.org/wiki/File:Aero_A.10.jpg" },
  ],
  "proc-vehicle-american-440": [
    { title: "Wikipedia: Jupiter (locomotive)", url: "https://en.wikipedia.org/wiki/Jupiter_(locomotive)" },
    { title: "Wikipedia: Union Pacific No. 119", url: "https://en.wikipedia.org/wiki/Union_Pacific_No._119" },
  ],
  "proc-vehicle-amtrak-acela": [
    { title: "Wikipedia: Acela Express (trainset)", url: "https://en.wikipedia.org/wiki/Acela_Express_(trainset)" },
  ],
  "proc-vehicle-amtrak-superliner": [
    { title: "Wikipedia: Superliner (railcar)", url: "https://en.wikipedia.org/wiki/Superliner_(railcar)" },
  ],
  "proc-vehicle-blue-train-24": [
    { title: "Wikipedia: Blue Train (Japan)", url: "https://en.wikipedia.org/wiki/Blue_Train_(Japan)" },
  ],
  "proc-vehicle-br-class-378": [
    { title: "Wikipedia: British Rail Class 378", url: "https://en.wikipedia.org/wiki/British_Rail_Class_378" },
    { title: "TfL: Class 378 data sheet", url: "https://foi.tfl.gov.uk/FOI-0416-2223/Class%20378%20Data%20Sheet.pdf" },
  ],
  "proc-vehicle-budd-rdc": [
    { title: "Wikipedia: Budd Rail Diesel Car", url: "https://en.wikipedia.org/wiki/Budd_Rail_Diesel_Car" },
  ],
  "proc-vehicle-cablecar-cabin": [
    { title: "Wikipedia: Ulriksbanen", url: "https://en.wikipedia.org/wiki/Ulriksbanen" },
    { title: "Wikimedia Commons: Ulriksbanen Ulriken Bergen.jpg", url: "https://commons.wikimedia.org/wiki/File:Ulriksbanen_Ulriken_Bergen.jpg" },
    { title: "Wikimedia Commons: Ulriksbanen Ulriken Bergen 2.jpg", url: "https://commons.wikimedia.org/wiki/File:Ulriksbanen_Ulriken_Bergen_2.jpg" },
  ],
  "proc-vehicle-cd-814": [
    { title: "Wikipedia (cs): Motorova jednotka 814", url: "https://cs.wikipedia.org/wiki/%C4%8CD_%C5%99ada_814" },
    { title: "Wikipedia (de): CD-Baureihe 814", url: "https://de.wikipedia.org/wiki/%C4%8CD-Baureihe_814" },
    { title: "Wikipedia: CD Class 814", url: "https://en.wikipedia.org/wiki/%C4%8CD_Class_814" },
  ],
  "proc-vehicle-cd-y-coach": [
    { title: "Tillig: dining car WRRm of the CSD", url: "https://shop.tillig.com/en/tt-model-railways/tt-passenger-coaches/4-axle/dining-car-wrrm-csd.html" },
  ],
  "proc-vehicle-cta-5000": [
    { title: "Wikipedia: 5000-series (CTA)", url: "https://en.wikipedia.org/wiki/5000-series_(CTA)" },
  ],
  "proc-vehicle-rah-tank-wagon": [
    { title: "Wikimedia Commons: W7716042-3356 stat Brniste2012.jpg", url: "https://commons.wikimedia.org/wiki/File:W7716042-3356_stat_Brniste2012.jpg" },
    { title: "Wikimedia Commons: W7716021-3354 stat Nymburk2012.jpg", url: "https://commons.wikimedia.org/wiki/File:W7716021-3354_stat_Nymburk2012.jpg" },
    { title: "Wikimedia Commons: W7916037-3354 stat Decin2011-09.jpg", url: "https://commons.wikimedia.org/wiki/File:W7916037-3354_stat_Decin2011-09.jpg" },
    { title: "Wikimedia Commons: W7917095-3354 stat Nymburk2010.jpg", url: "https://commons.wikimedia.org/wiki/File:W7917095-3354_stat_Nymburk2010.jpg" },
    { title: "Wikimedia Commons: \u010cSD Class Zagkks group 11", url: "https://commons.wikimedia.org/wiki/Category:%C4%8CSD_Class_Zagkks_group_11" },
  ],
  "proc-vehicle-dr-vt1816": [
    { title: "Wikipedia: DR-Baureihe VT 18.16", url: "https://de.wikipedia.org/wiki/DR-Baureihe_VT_18.16" },
    { title: "Wikimedia Commons: DR Class VT 18.16", url: "https://commons.wikimedia.org/wiki/Category:DR_Class_VT_18.16" },
  ],
  "proc-vehicle-eas-open-wagon": [
    { title: "Rail Cargo Group: Eanos 5376, 5377, 5380 fact sheet", url: "https://www.railcargo.com/sl/dam/jcr:747382af-3b8d-4176-8b9e-7e337c8d3ac2/eanos-fs.pdf" },
    { title: "Wikimedia Commons: Open railway wagons Eanos", url: "https://commons.wikimedia.org/wiki/Category:Open_railway_wagons_Eanos" },
    { title: "Zdopravy.cz: CD Cargo buys 700 wagons for coal and timber", url: "https://zdopravy.cz/cd-cargo-koupi-700-vagonu-na-uhli-a-drevo-pujde-o-kombinaci-ojetych-a-novych-vozu-7736/" },
  ],
  "proc-vehicle-emd-f7": [
    { title: "Wikipedia: EMD F7", url: "https://en.wikipedia.org/wiki/EMD_F7" },
    { title: "The Diesel Shop: EMD F7 data", url: "https://www.thedieselshop.us/Data%20EMD%20F7.HTML" },
  ],
  "proc-vehicle-emd-gp9": [
    { title: "Wikipedia: EMD GP9", url: "https://en.wikipedia.org/wiki/EMD_GP9" },
    { title: "The Diesel Shop: EMD GP9 data", url: "https://www.thedieselshop.us/Data%20EMD%20GP9.HTML" },
  ],
  "proc-vehicle-emd-sd40-2": [
    { title: "Wikipedia: EMD SD40-2", url: "https://en.wikipedia.org/wiki/EMD_SD40-2" },
    { title: "The Diesel Shop: EMD SD40-2 data", url: "https://www.thedieselshop.us/Data%20EMD%20SD40-2.HTML" },
  ],
  "proc-vehicle-emd-sd70ace": [
    { title: "Wikipedia: EMD SD70 series", url: "https://en.wikipedia.org/wiki/EMD_SD70_series" },
    { title: "The Diesel Shop: EMD SD70ACe data", url: "https://www.thedieselshop.us/Data%20EMD%20SD70ACe.HTML" },
  ],
  "proc-vehicle-emd-f40ph": [
    { title: "Wikipedia: EMD F40PH", url: "https://en.wikipedia.org/wiki/EMD_F40PH" },
  ],
  "proc-vehicle-ge-es44ac": [
    { title: "Wikipedia: GE Evolution Series", url: "https://en.wikipedia.org/wiki/GE_Evolution_Series" },
    { title: "American-Rails: GE ES44AC", url: "https://american-rails.com/es44ac.html" },
  ],
  "proc-vehicle-ge-p42dc": [
    { title: "Wikipedia: GE Genesis", url: "https://en.wikipedia.org/wiki/GE_Genesis" },
    { title: "The Diesel Shop: GE P40DC/P42DC data", url: "https://www.thedieselshop.us/Data%20P40_42DC.HTML" },
  ],
  "proc-vehicle-hankyu-9000": [
    { title: "Wikipedia: Hankyu 9000 series", url: "https://en.wikipedia.org/wiki/Hankyu_9000_series" },
  ],
  "proc-vehicle-jnr-103": [
    { title: "Wikipedia: 103 series", url: "https://en.wikipedia.org/wiki/103_series" },
  ],
  "proc-vehicle-jnr-485": [
    { title: "Wikipedia: 485 series", url: "https://en.wikipedia.org/wiki/485_series" },
  ],
  "proc-vehicle-jnr-c62": [
    { title: "Wikipedia: JNR Class C62", url: "https://en.wikipedia.org/wiki/JNR_Class_C62" },
  ],
  "proc-vehicle-jnr-d51": [
    { title: "Wikipedia: JNR Class D51", url: "https://en.wikipedia.org/wiki/JNR_Class_D51" },
  ],
  "proc-vehicle-jnr-dd51": [
    { title: "Wikipedia: JNR Class DD51", url: "https://en.wikipedia.org/wiki/JNR_Class_DD51" },
  ],
  "proc-vehicle-jnr-ef66": [
    { title: "Wikipedia: JNR Class EF66", url: "https://en.wikipedia.org/wiki/JNR_Class_EF66" },
  ],
  "proc-vehicle-jr-e235": [
    { title: "Wikipedia: E235 series", url: "https://en.wikipedia.org/wiki/E235_series" },
  ],
  "proc-vehicle-jr-e259": [
    { title: "Wikipedia: E259 series", url: "https://en.wikipedia.org/wiki/E259_series" },
  ],
  "proc-vehicle-kintetsu-hinotori": [
    { title: "Wikipedia: Kintetsu 80000 series", url: "https://en.wikipedia.org/wiki/Kintetsu_80000_series" },
  ],
  "proc-vehicle-nyc-hudson": [
    { title: "Wikipedia: New York Central Hudson", url: "https://en.wikipedia.org/wiki/New_York_Central_Hudson" },
  ],
  "proc-vehicle-nyc-r160": [
    { title: "Wikipedia: R160 (New York City Subway car)", url: "https://en.wikipedia.org/wiki/R160_(New_York_City_Subway_car)" },
  ],
  "proc-vehicle-obb-1110": [
    { title: "Wikipedia (de): ÖBB 1110", url: "https://de.wikipedia.org/wiki/%C3%96BB_1110" },
    { title: "Wikipedia (de): ÖBB 1010", url: "https://de.wikipedia.org/wiki/%C3%96BB_1010" },
    { title: "Wikimedia Commons: ÖBB 1110.505 in Jenbach.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1110.505_in_Jenbach.jpg" },
    { title: "Wikimedia Commons: 1110 003-9 1994-08-18 St Michael.jpg", url: "https://commons.wikimedia.org/wiki/File:1110_003-9_1994-08-18_St_Michael.jpg" },
    { title: "Wikimedia Commons: 1110 028-6 1994-09-09 Poeckau.jpg", url: "https://commons.wikimedia.org/wiki/File:1110_028-6_1994-09-09_Poeckau.jpg" },
    { title: "Wikimedia Commons: ÖBB Class 1110.JPG", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_Class_1110.JPG" },
    { title: "Wikimedia Commons: 101010 Graz.jpg", url: "https://commons.wikimedia.org/wiki/File:101010_Graz.jpg" },
    { title: "Wikimedia Commons: Bregenz Bahnhof 1964 OS 0137-0016.webp", url: "https://commons.wikimedia.org/wiki/File:Bregenz_Bahnhof_1964_OS_0137-0016.webp" },
  ],
  "proc-vehicle-obb-1116": [
    { title: "Wikipedia: OBB 1016/1116 (German)", url: "https://de.wikipedia.org/wiki/%C3%96BB_1016/1116" },
    { title: "Wikimedia Commons: OBB 1116 005 Penzing.jpg", url: "https://commons.wikimedia.org/wiki/File:OBB_1116_005_Penzing.jpg" },
    { title: "Wikimedia Commons: 4 OEBB 1116 038 Basel SBB 151216 EN470.jpg", url: "https://commons.wikimedia.org/wiki/File:4_OEBB_1116_038_Basel_SBB_151216_EN470.jpg" },
    { title: "Wikimedia Commons: CAT 1116 + rote 1116.jpg", url: "https://commons.wikimedia.org/wiki/File:CAT_1116_%2B_rote_1116.jpg" },
    { title: "Wikimedia Commons: RJ 568.jpg", url: "https://commons.wikimedia.org/wiki/File:RJ_568.jpg" },
  ],
  "proc-vehicle-odakyu-gse": [
    { title: "Wikipedia: Odakyu 70000 series GSE", url: "https://en.wikipedia.org/wiki/Odakyu_70000_series_GSE" },
  ],
  "proc-vehicle-pioneer-zephyr": [
    { title: "Wikipedia: Pioneer Zephyr", url: "https://en.wikipedia.org/wiki/Pioneer_Zephyr" },
  ],
  "proc-vehicle-prague-metro-m1": [{ title: "Wikipedia (cs): Souprava metra M1", url: "https://cs.wikipedia.org/wiki/Souprava_metra_M1" }, { title: "Wikimedia Commons: Siemens M1 in Prague", url: "https://commons.wikimedia.org/wiki/Category:Siemens_M1_in_Prague" }],
  "proc-vehicle-prr-gg1": [
    { title: "Wikipedia: Pennsylvania Railroad class GG1", url: "https://en.wikipedia.org/wiki/Pennsylvania_Railroad_class_GG1" },
  ],
  "proc-vehicle-prague-metro-81-71m": [
    { title: "Wikipedia (cs): Souprava metra 81-71M", url: "https://cs.wikipedia.org/wiki/Souprava_metra_81-71M" },
    { title: "Skoda Group: Modernized metro 81-71M", url: "https://www.skodagroup.com/reference/modernized-metro-81-71m" },
  ],
  "proc-vehicle-prr-k4s": [
    { title: "Wikipedia: Pennsylvania Railroad class K4", url: "https://en.wikipedia.org/wiki/Pennsylvania_Railroad_class_K4" },
  ],
  "proc-vehicle-sf-cable-car": [
    { title: "Wikipedia: San Francisco cable car system", url: "https://en.wikipedia.org/wiki/San_Francisco_cable_car_system" },
  ],
  "proc-vehicle-shinkansen-100": [
    { title: "Wikipedia: 100 Series Shinkansen", url: "https://en.wikipedia.org/wiki/100_Series_Shinkansen" },
  ],
  "proc-vehicle-shinkansen-500": [
    { title: "Wikipedia: 500 Series Shinkansen", url: "https://en.wikipedia.org/wiki/500_Series_Shinkansen" },
  ],
  "proc-vehicle-shinkansen-700": [
    { title: "Wikipedia: 700 Series Shinkansen", url: "https://en.wikipedia.org/wiki/700_Series_Shinkansen" },
    { title: "Wikipedia: Doctor Yellow", url: "https://en.wikipedia.org/wiki/Doctor_Yellow" },
  ],
  "proc-vehicle-shinkansen-e4": [
    { title: "Wikipedia: E4 Series Shinkansen", url: "https://en.wikipedia.org/wiki/E4_Series_Shinkansen" },
  ],
  "proc-vehicle-shinkansen-e5": [
    { title: "Wikipedia: E5 and H5 Series Shinkansen", url: "https://en.wikipedia.org/wiki/E5_and_H5_Series_Shinkansen" },
  ],
  "proc-vehicle-shinkansen-e6": [
    { title: "Wikipedia: E6 Series Shinkansen", url: "https://en.wikipedia.org/wiki/E6_Series_Shinkansen" },
  ],
  "proc-vehicle-shinkansen-n700s": [
    { title: "Wikipedia: N700S Series Shinkansen", url: "https://en.wikipedia.org/wiki/N700S_Series_Shinkansen" },
  ],
  "proc-vehicle-siemens-alc42": [
    { title: "Wikipedia: Siemens Charger", url: "https://en.wikipedia.org/wiki/Siemens_Charger" },
  ],
  "proc-vehicle-solaris-urbino-15": [
    { title: "Wikipedia (cs): Solaris Urbino 15", url: "https://cs.wikipedia.org/wiki/Solaris_Urbino_15" },
    { title: "Wikimedia Commons: Bus SolarisUrbino15 Plzen.501.jpg", url: "https://commons.wikimedia.org/wiki/File:Bus_SolarisUrbino15_Plzen.501.jpg" },
    { title: "Wikimedia Commons: Solaris Urbino 15III, -309, PKM Sosnowiec", url: "https://commons.wikimedia.org/wiki/File:Solaris_Urbino_15III,_-309,_PKM_Sosnowiec_(16992219839).jpg" },
    { title: "Wikimedia Commons: Chlumec, autobus DPMUL", url: "https://commons.wikimedia.org/wiki/File:Chlumec_(UL),_%C3%9Asteck%C3%A1,_autobusov%C3%A9_stanovi%C5%A1t%C4%9B,_autobus_DPM%C3%9AL.jpg" },
    { title: "Wikimedia Commons: Plzen, Autobusove nadrazi, Solaris Urbino.jpg", url: "https://commons.wikimedia.org/wiki/File:Plze%C5%88,_Autobusov%C3%A9_n%C3%A1dra%C5%BE%C3%AD,_Solaris_Urbino.jpg" },
    { title: "Wikimedia Commons: Solaris Urbino 15 CNG, -1205, DP Bratislava", url: "https://commons.wikimedia.org/wiki/File:Solaris_Urbino_15_CNG,_-1205,_DP_Bratislava_(27928996957).jpg" },
  ],
  "proc-vehicle-ice-1": [
    { title: "Wikipedia (de): ICE 1", url: "https://de.wikipedia.org/wiki/ICE_1" },
    { title: "Wikimedia Commons: Offenburg ICE Triebkopf 401 584-8", url: "https://commons.wikimedia.org/wiki/File:2007_07_29_Offenburg_ICE_Triebkopf_401_584-8.jpg" },
    { title: "Wikimedia Commons: Bf Leipzig Hbf, 401 xxx.jpg", url: "https://commons.wikimedia.org/wiki/File:J23_662_Bf_Leipzig_Hbf,_401_xxx.jpg" },
    { title: "Wikimedia Commons: DB ICE1 401 585 Dresden Hauptbahnhof", url: "https://commons.wikimedia.org/wiki/File:DB_ICE1_401_585_Dresden_Hauptbahnhof_11_25.jpg" },
    { title: "Wikimedia Commons: Bordrestaurant.jpg", url: "https://commons.wikimedia.org/wiki/File:Bordrestaurant.jpg" },
    { title: "Wikimedia Commons: Stromabnehmer ICE 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Stromabnehmer_ICE_1.jpg" },
  ],
  "proc-vehicle-tgv": [
    { title: "Wikipedia: TGV Sud-Est", url: "https://en.wikipedia.org/wiki/SNCF_TGV_Sud-Est" },
    { title: "Wikipedia: TGV Atlantique", url: "https://en.wikipedia.org/wiki/SNCF_TGV_Atlantique" },
    { title: "Wikimedia Commons: 1991-09-09 Frankreich Grenoble Gare de Grenoble b.jpg", url: "https://commons.wikimedia.org/wiki/File:1991-09-09_Frankreich_Grenoble_Gare_de_Grenoble_b.jpg" },
    { title: "Wikimedia Commons: 1991-09-09 Frankreich Grenoble Gare de Grenoble c.jpg", url: "https://commons.wikimedia.org/wiki/File:1991-09-09_Frankreich_Grenoble_Gare_de_Grenoble_c.jpg" },
    { title: "Wikimedia Commons: TGV 53, Cite du train, Mulhouse", url: "https://commons.wikimedia.org/wiki/File:TGV_n%C2%B0_53_(motrice_N%C2%B0_23105).jpg" },
    { title: "Wikimedia Commons: TGV 04 at Chambery", url: "https://commons.wikimedia.org/wiki/File:TGV-04_%C3%A0_Chamb%C3%A9ry.jpg" },
    { title: "Wikimedia Commons: TGV 16 at Praha hl.n., 2022", url: "https://commons.wikimedia.org/wiki/File:TGV_Praha-Hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD_2022.jpg" },
    { title: "Wikimedia Commons: Rame TGV Sud Est 16 en gare de Rennes.jpg", url: "https://commons.wikimedia.org/wiki/File:Rame_TGV_Sud_Est_16_en_gare_de_Rennes.jpg" },
    { title: "Wikimedia Commons: TGV 330.jpg", url: "https://commons.wikimedia.org/wiki/File:TGV_330.jpg" },
    { title: "Wikimedia Commons: TGV Atlantique en gare de Quimper (avril 2009).JPG", url: "https://commons.wikimedia.org/wiki/File:TGV_Atlantique_en_gare_de_Quimper_(avril_2009).JPG" },
  ],
  "proc-vehicle-up-big-boy": [
    { title: "Wikipedia: Union Pacific Big Boy", url: "https://en.wikipedia.org/wiki/Union_Pacific_Big_Boy" },
  ],
  "proc-vehicle-us-boxcar": [
    { title: "Wikipedia: Boxcar", url: "https://en.wikipedia.org/wiki/Boxcar" },
  ],
  "proc-vehicle-us-caboose": [
    { title: "Wikipedia: Caboose", url: "https://en.wikipedia.org/wiki/Caboose" },
  ],
  "proc-vehicle-metrans-sggmrss": [
    { title: "Wikipedia (cs): Metrans", url: "https://cs.wikipedia.org/wiki/Metrans" },
    { title: "Tatravagonka: Sggmrss 90' type sheet", url: "https://orlov.creanet.sk/wagons/sggmrss-90-3/?lang=en" },
    { title: "Wikimedia Commons: Sggmrss Liben 2011 1.jpg", url: "https://commons.wikimedia.org/wiki/File:Sggmrss_Libe%C5%88_2011_1.jpg" },
    { title: "Wikimedia Commons: Sggmrss Liben 2011 3.jpg", url: "https://commons.wikimedia.org/wiki/File:Sggmrss_Libe%C5%88_2011_3.jpg" },
  ],
  "proc-vehicle-us-well-car": [
    { title: "Wikipedia: Well car", url: "https://en.wikipedia.org/wiki/Well_car" },
  ],
  "proc-vehicle-db-628": [
    { title: "Wikipedia: DB-Baureihe 628 (German)", url: "https://de.wikipedia.org/wiki/DB-Baureihe_628" },
    { title: "Wikimedia Commons: DBAG 628 305 (1) in Andernach", url: "https://commons.wikimedia.org/wiki/File:DBAG_628_305_(1)_in_Andernach.jpg" },
    { title: "Wikimedia Commons: DBAG 629 305 (2) in Andernach", url: "https://commons.wikimedia.org/wiki/File:DBAG_629_305_(2)_in_Andernach.jpg" },
    { title: "Wikimedia Commons: Baureihe 628 318 Steuerwagen (928)", url: "https://commons.wikimedia.org/wiki/File:Baureihe_628_318_Steuerwagen_(928)_-_Bad_S%C3%A4ckingen.jpg" },
    { title: "Wikimedia Commons: 31.07.87 Kiel Hbf 628306", url: "https://commons.wikimedia.org/wiki/File:31.07.87_Kiel_Hbf_628306.jpg" },
  ],
  "proc-vehicle-vectron": [{ title: "Wikipedia: Siemens Vectron", url: "https://en.wikipedia.org/wiki/Siemens_Vectron" }],
  "proc-vehicle-cd-380": [
    { title: "Wikipedia: CD-Baureihe 380 (German)", url: "https://de.wikipedia.org/wiki/%C4%8CD-Baureihe_380" },
    { title: "Wikimedia Commons: CZ Class 380", url: "https://commons.wikimedia.org/wiki/Category:CZ_Class_380" },
    { title: "Wikimedia Commons: SK Class 381", url: "https://commons.wikimedia.org/wiki/Category:SK_Class_381" },
  ],
  // the eight countries' trains (docs/specs/2026-11-05-trains-of-eight-countries.md): the class's article and the photographs' Commons pages
  "proc-vehicle-br-9f": [{ title: "Wikipedia: BR Standard Class 9F", url: "https://en.wikipedia.org/wiki/BR_Standard_Class_9F" }, { title: "Wikimedia Commons: 92203 at Toddington on the Gloucestershire and Warwickshire Railway (3).jpg", url: "https://commons.wikimedia.org/wiki/File:92203_at_Toddington_on_the_Gloucestershire_and_Warwickshire_Railway_(3).jpg" }, { title: "Wikimedia Commons: Hugh llewelyn 92203 (6633834295).jpg", url: "https://commons.wikimedia.org/wiki/File:Hugh_llewelyn_92203_(6633834295).jpg" }, { title: "Wikimedia Commons: IMG BR Standard Class 9F 92203 - 8685715031.jpg", url: "https://commons.wikimedia.org/wiki/File:IMG_BR_Standard_Class_9F_92203_-_8685715031.jpg" }, { title: "Wikimedia Commons: Evening Star at Didcot (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Evening_Star_at_Didcot_(2).jpg" }, { title: "Wikimedia Commons: Evening Star at Didcot.jpg", url: "https://commons.wikimedia.org/wiki/File:Evening_Star_at_Didcot.jpg" }, { title: "Wikimedia Commons: BR Standard Class 9F 92220 Evening Star National Railway Museum.jpg", url: "https://commons.wikimedia.org/wiki/File:BR_Standard_Class_9F_92220_Evening_Star_National_Railway_Museum.jpg" }, { title: "Wikimedia Commons: BR Standard Class 9F 92220 'Evening Star' (24624588280).jpg", url: "https://commons.wikimedia.org/wiki/File:BR_Standard_Class_9F_92220_%27Evening_Star%27_(24624588280).jpg" }, { title: "Wikimedia Commons: BR Class 9F 2-10-0 '92220' 'Evening Star'.jpg", url: "https://commons.wikimedia.org/wiki/File:BR_Class_9F_2-10-0_%E2%80%9892220%E2%80%99_%E2%80%98Evening_Star%E2%80%99.jpg" }, { title: "Wikimedia Commons: 92203 \"Black Prince\" BR Standard 9F 2-10-0.jpg", url: "https://commons.wikimedia.org/wiki/File:92203_%22Black_Prince%22_BR_Standard_9F_2-10-0.jpg" }, { title: "Wikimedia Commons: 92203 at Toddington on the Gloucestershire and Warwickshire Railway (5).jpg", url: "https://commons.wikimedia.org/wiki/File:92203_at_Toddington_on_the_Gloucestershire_and_Warwickshire_Railway_(5).jpg" }, { title: "Wikimedia Commons: Hugh llewelyn 92203 (6633832397).jpg", url: "https://commons.wikimedia.org/wiki/File:Hugh_llewelyn_92203_(6633832397).jpg" }],
  "proc-vehicle-br-class-142": [{ title: "Wikipedia: British Rail Class 142", url: "https://en.wikipedia.org/wiki/British_Rail_Class_142" }],
  "proc-vehicle-br-class-158": [{ title: "Wikipedia: British Rail Class 158", url: "https://en.wikipedia.org/wiki/British_Rail_Class_158" }],
  "proc-vehicle-br-class-37": [
    { title: "Wikipedia: British Rail Class 37", url: "https://en.wikipedia.org/wiki/British_Rail_Class_37" },
    { title: "Wikimedia Commons: D6712 at Liverpool Street, 1963", url: "https://commons.wikimedia.org/wiki/File:D6712_-_liverpool_street_-_1963.jpg" },
    { title: "Wikimedia Commons: 37 263 at Didcot", url: "https://commons.wikimedia.org/wiki/File:37_263_at_Didcot.jpg" },
    { title: "Wikimedia Commons: 37 019 at Tinsley, 1990", url: "https://commons.wikimedia.org/wiki/File:37019_Tinsley_1990.jpg" },
    { title: "Wikimedia Commons: 37 048 at Saltley", url: "https://commons.wikimedia.org/wiki/File:37048_at_Saltley_Depot.jpg" },
  ],
  "proc-vehicle-br-class-390": [{ title: "Wikipedia: British Rail Class 390", url: "https://en.wikipedia.org/wiki/British_Rail_Class_390" }],
  "proc-vehicle-br-class-47": [{ title: "Wikipedia: British Rail Class 47", url: "https://en.wikipedia.org/wiki/British_Rail_Class_47" }],
  "proc-vehicle-br-class-55": [
    { title: "Wikipedia: British Rail Class 55", url: "https://en.wikipedia.org/wiki/British_Rail_Class_55" },
    { title: "Wikimedia Commons: D9009 Alycidon at Ropley", url: "https://commons.wikimedia.org/wiki/File:Class_55_%22Deltic%22_D9009_%22Alycidon%22_at_Ropley_-_another_close-up.jpg" },
    { title: "Wikimedia Commons: the roof of D9009", url: "https://commons.wikimedia.org/wiki/File:Roof_of_Class_55_%22Deltic%22_D9009_%22Alycidon%22_from_footbridge_at_Ropley.jpg" },
    { title: "Wikimedia Commons: 55 019 at Minehead", url: "https://commons.wikimedia.org/wiki/File:Minehead_-_55019_outside_the_shed.JPG" },
    { title: "Wikimedia Commons: 55 019 at Kidderminster", url: "https://commons.wikimedia.org/wiki/File:Kidderminster_Diesel_Depot_-_55019.JPG" },
  ],
  "proc-vehicle-br-class-66": [{ title: "Wikipedia: British Rail Class 66", url: "https://en.wikipedia.org/wiki/British_Rail_Class_66" }],
  "proc-vehicle-br-class-800": [{ title: "Wikipedia: British Rail Class 800", url: "https://en.wikipedia.org/wiki/British_Rail_Class_800" }],
  "proc-vehicle-br-class-86": [
    { title: "Wikipedia: British Rail Class 86", url: "https://en.wikipedia.org/wiki/British_Rail_Class_86" },
    { title: "Wikimedia Commons: 86 261 at Wolverhampton", url: "https://commons.wikimedia.org/wiki/File:86261_%22Driver_John_Axon_G.C.%22_at_Wolverhampton.jpg" },
    { title: "Wikimedia Commons: 86228 at Stafford", url: "https://commons.wikimedia.org/wiki/File:86228_%22Vulcan_Heritage%22_at_Stafford_-_51230115644.jpg" },
    { title: "Wikimedia Commons: 86228 at Stafford, the pantograph end", url: "https://commons.wikimedia.org/wiki/File:86228_%22Vulcan_Heritage%22_at_Stafford.jpg" },
    { title: "Wikimedia Commons: 86213 at Crewe Works", url: "https://commons.wikimedia.org/wiki/File:86213_%27Lancashire_Witch%27_at_Crewe_Works.JPG" },
  ],
  "proc-vehicle-br-hst": [
    { title: "Wikipedia: InterCity 125", url: "https://en.wikipedia.org/wiki/InterCity_125" },
    { title: "Wikimedia Commons: St Philip's Marsh - GWR 43002 Sir Kenneth Grange.JPG", url: "https://commons.wikimedia.org/wiki/File:St_Philip%27s_Marsh_-_GWR_43002_Sir_Kenneth_Grange.JPG" },
    { title: "Wikimedia Commons: 43002 at Bristol Parkway station in Intercity Swallow livery.jpg", url: "https://commons.wikimedia.org/wiki/File:43002_at_Bristol_Parkway_station_in_Intercity_Swallow_livery.jpg" },
    { title: "Wikimedia Commons: IC125@40 - TS 42210 at York.JPG", url: "https://commons.wikimedia.org/wiki/File:IC125@40_-_TS_42210_at_York.JPG" },
  ],
  "proc-vehicle-br-ic225": [{ title: "Wikipedia: InterCity 225", url: "https://en.wikipedia.org/wiki/InterCity_225" }],
  "proc-vehicle-br-mk1-coach": [{ title: "Wikipedia: British Rail Mark 1", url: "https://en.wikipedia.org/wiki/British_Rail_Mark_1" }, { title: "Wikimedia Commons: BR Mk1 coach 1st class interior.jpg", url: "https://commons.wikimedia.org/wiki/File:BR_Mk1_coach_1st_class_interior.jpg" }],
  "proc-vehicle-cd-cargo-habbillns": [
    { title: "parostroj.net: Habbillns data sheet", url: "https://www.parostroj.net/katalog/nv/formular.php3?ind=52" },
    { title: "parostroj.net: Novy nakladni vuz CD rady Habbillnss", url: "https://www.parostroj.net/katalog/nv/clanky/Habbillnss/Habbillnss.php3" },
    { title: "Wikimedia Commons: Cd Hbbillnss.jpg", url: "https://commons.wikimedia.org/wiki/File:Cd_Hbbillnss.jpg" },
    { title: "Wikimedia Commons: W2780000-3154 stat CTrebova2006-11.jpg", url: "https://commons.wikimedia.org/wiki/File:W2780000-3154_stat_CTrebova2006-11.jpg" },
  ],
  "proc-vehicle-ciwl-car": [{ title: "Wikipedia: Compagnie Internationale des Wagons-Lits", url: "https://en.wikipedia.org/wiki/Compagnie_Internationale_des_Wagons-Lits" }, { title: "Wikimedia Commons: CIWL-Logo-bleu.jpg", url: "https://commons.wikimedia.org/wiki/File:CIWL-Logo-bleu.jpg" }],
  "proc-vehicle-cp-2500": [{ title: "Wikipedia (pt): S\u00e9rie 2500 da CP", url: "https://pt.wikipedia.org/wiki/S%C3%A9rie_2500_da_CP" }, { title: "Wikipedia: CP Class 2500", url: "https://en.wikipedia.org/wiki/CP_Class_2500" }],
  "proc-vehicle-cp-3400": [{ title: "Wikipedia (pt): S\u00e9rie 3400 da CP", url: "https://pt.wikipedia.org/wiki/S%C3%A9rie_3400_da_CP" }, { title: "CP: As automotoras da s\u00e9rie CP 3400", url: "https://www.cp.pt/info/w/as-automotoras-serie-cp-3400" }],
  "proc-vehicle-cp-3500": [{ title: "Wikipedia (pt): S\u00e9rie 3500 da CP", url: "https://pt.wikipedia.org/wiki/S%C3%A9rie_3500_da_CP" }, { title: "Wikipedia (pt): Fertagus", url: "https://pt.wikipedia.org/wiki/Fertagus" }],
  "proc-vehicle-lisbon-metro-ml95": [{ title: "Wikipedia (pt): Material circulante do Metropolitano de Lisboa", url: "https://pt.wikipedia.org/wiki/Material_circulante_do_Metropolitano_de_Lisboa" }, { title: "Wikipedia: Lisbon Metro", url: "https://en.wikipedia.org/wiki/Lisbon_Metro" }, { title: "Wikimedia Commons: Trains of the Lisbon Metro (ML95)", url: "https://commons.wikimedia.org/wiki/Category:Trains_of_the_Lisbon_Metro_(ML95)" }],
  "proc-vehicle-cp-2300": [{ title: "Wikipedia (pt): Série 2300 da CP", url: "https://pt.wikipedia.org/wiki/S%C3%A9rie_2300_da_CP" }, { title: "Wikipedia (pt): Série 2400 da CP", url: "https://pt.wikipedia.org/wiki/S%C3%A9rie_2400_da_CP" }],
  "proc-vehicle-cr-china-star": [{ title: "Wikipedia: China Railway DJJ2", url: "https://en.wikipedia.org/wiki/China_Railway_DJJ2" }],
  "proc-vehicle-cr-blue-arrow": [{ title: "Wikipedia: China Railway DJJ1", url: "https://en.wikipedia.org/wiki/China_Railway_DJJ1" }],
  "proc-vehicle-cr-cr200j": [{ title: "Wikipedia: China Railway CR200J", url: "https://en.wikipedia.org/wiki/China_Railway_CR200J" }],
  "proc-vehicle-cr-cr300af": [{ title: "Wikipedia: China Railway CR300AF", url: "https://en.wikipedia.org/wiki/China_Railway_CR300AF" }],
  "proc-vehicle-cr-cr400af": [{ title: "Wikipedia: China Railway CR400AF", url: "https://en.wikipedia.org/wiki/China_Railway_CR400AF" }],
  "proc-vehicle-cr-cr400bf": [{ title: "Wikipedia: China Railway CR400BF", url: "https://en.wikipedia.org/wiki/China_Railway_CR400BF" }],
  "proc-vehicle-cr-crh2a": [{ title: "Wikipedia: China Railway CRH2", url: "https://en.wikipedia.org/wiki/China_Railway_CRH2" }],
  "proc-vehicle-cr-crh380a": [{ title: "Wikipedia: China Railway CRH380A", url: "https://en.wikipedia.org/wiki/China_Railway_CRH380A" }],
  "proc-vehicle-cr-crh380am": [{ title: "Wikipedia (zh): CRH380AM-0204", url: "https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E9%93%81%E8%B7%AF%E9%AB%98%E9%80%9F%E7%BB%BC%E5%90%88%E6%A3%80%E6%B5%8B%E5%88%97%E8%BD%A6" }],
  "proc-vehicle-cr-crh380b": [{ title: "Wikipedia: China Railway CRH3 (CRH380B/BL)", url: "https://en.wikipedia.org/wiki/China_Railway_CRH3#CRH380B/BL" }],
  "proc-vehicle-cr-crh380cl": [{ title: "Wikipedia: China Railway CRH3 (CRH380CL)", url: "https://en.wikipedia.org/wiki/China_Railway_CRH3#CRH380CL" }],
  "proc-vehicle-cr-crh380d": [{ title: "Wikipedia: Bombardier Zefiro (CRH380D)", url: "https://en.wikipedia.org/wiki/Bombardier_Zefiro" }],
  "proc-vehicle-cr-crh3c": [{ title: "Wikipedia: China Railway CRH3", url: "https://en.wikipedia.org/wiki/China_Railway_CRH3" }],
  "proc-vehicle-cr-crh5a": [{ title: "Wikipedia: China Railway CRH5", url: "https://en.wikipedia.org/wiki/China_Railway_CRH5" }],
  "proc-vehicle-cr-crh5g": [{ title: "Wikipedia: China Railway CRH5", url: "https://en.wikipedia.org/wiki/China_Railway_CRH5" }],
  "proc-vehicle-cr-crh2g": [{ title: "Wikipedia: China Railway CRH2 (CRH2G)", url: "https://en.wikipedia.org/wiki/China_Railway_CRH2#CRH2G" }],
  "proc-vehicle-cr-crh2e": [{ title: "Wikipedia: China Railway CRH2", url: "https://en.wikipedia.org/wiki/China_Railway_CRH2#CRH2E" }],
  "proc-vehicle-cr-cr450af": [{ title: "Wikipedia: China Railway CR450AF", url: "https://en.wikipedia.org/wiki/China_Railway_CR450AF" }],
  "proc-vehicle-cr-crh6a": [{ title: "Wikipedia: China Railway CRH6", url: "https://en.wikipedia.org/wiki/China_Railway_CRH6" }],
  "proc-vehicle-cr-crh1e": [{ title: "Wikipedia: China Railway CRH1", url: "https://en.wikipedia.org/wiki/China_Railway_CRH1#CRH1E" }],
  "proc-vehicle-cr-crh1a": [{ title: "Wikipedia: China Railway CRH1", url: "https://en.wikipedia.org/wiki/China_Railway_CRH1" }],
  "proc-vehicle-cr-crh6f": [{ title: "Wikipedia: China Railway CRH6", url: "https://en.wikipedia.org/wiki/China_Railway_CRH6" }],
  "proc-vehicle-cr-cr450bf": [{ title: "Wikipedia: China Railway CR450BF", url: "https://en.wikipedia.org/wiki/China_Railway_CR450BF" }],
  "proc-vehicle-cr-cr300bf": [{ title: "Wikipedia: CR300BF", url: "https://en.wikipedia.org/wiki/CR300BF" }],
  "proc-vehicle-cr-crh3a": [{ title: "Wikipedia: China Railway CRH3", url: "https://en.wikipedia.org/wiki/China_Railway_CRH3" }],
  "proc-vehicle-cr-df11": [{ title: "Wikipedia: China Railways DF11", url: "https://en.wikipedia.org/wiki/China_Railways_DF11" }],
  "proc-vehicle-cr-df4": [{ title: "Wikipedia: China Railways DF4", url: "https://en.wikipedia.org/wiki/China_Railways_DF4" }],
  "proc-vehicle-cr-df12": [{ title: "Wikipedia: DF12 (Chinese)", url: "https://zh.wikipedia.org/wiki/%E4%B8%9C%E9%A3%8E12%E5%9E%8B%E6%9F%B4%E6%B2%B9%E6%9C%BA%E8%BD%A6" }],
  "proc-vehicle-cr-df8b": [{ title: "Wikipedia: China Railways DF8B", url: "https://en.wikipedia.org/wiki/China_Railways_DF8B" }],
  "proc-vehicle-cr-hxd1": [{ title: "Wikipedia: China Railways HXD1", url: "https://en.wikipedia.org/wiki/China_Railways_HXD1" }],
  "proc-vehicle-cr-hxd2": [{ title: "Wikipedia: China Railways HXD2", url: "https://en.wikipedia.org/wiki/China_Railways_HXD2" }],
  "proc-vehicle-cr-hxd3d": [{ title: "Wikipedia: China Railways HXD3D", url: "https://en.wikipedia.org/wiki/China_Railways_HXD3D" }],
  "proc-vehicle-cr-hxd3c": [{ title: "Wikipedia: China Railways HXD3C", url: "https://en.wikipedia.org/wiki/China_Railways_HXD3C" }],
  "proc-vehicle-cr-hxn5": [{ title: "Wikipedia: China Railways HXN5", url: "https://en.wikipedia.org/wiki/China_Railways_HXN5" }],
  "proc-vehicle-cr-js": [{ title: "Wikipedia: China Railways JS", url: "https://en.wikipedia.org/wiki/China_Railways_JS" }, { title: "Wikimedia Commons: JS-5151 (Xi'ang).jpg", url: "https://commons.wikimedia.org/wiki/File:JS-5151_(Xi%27ang).jpg" }],
  "proc-vehicle-cr-qj": [{ title: "Wikipedia: China Railways QJ", url: "https://en.wikipedia.org/wiki/China_Railways_QJ" }, { title: "Wikimedia Commons: China Railways QJ 6200(2).JPG", url: "https://commons.wikimedia.org/wiki/File:China_Railways_QJ_6200(2).JPG" }],
  "proc-vehicle-cd-842": [
    { title: "Wikipedia (cs): Motorovy vuz 842", url: "https://cs.wikipedia.org/wiki/Motorov%C3%BD_v%C5%AFz_842" },
    { title: "loco-info.com: CD 842", url: "https://loco-info.com/view.aspx?id=10532" },
    { title: "Wikimedia Commons: CZ Class 842", url: "https://commons.wikimedia.org/wiki/Category:CZ_Class_842" },
  ],
  "proc-vehicle-cr-ss1": [{ title: "Wikipedia: China Railways SS1", url: "https://en.wikipedia.org/wiki/China_Railways_SS1" }],
  "proc-vehicle-cr-ss4": [{ title: "Wikipedia: China Railways SS4", url: "https://en.wikipedia.org/wiki/China_Railways_SS4" }],
  "proc-vehicle-cr-ss8": [{ title: "Wikipedia: China Railways SS8", url: "https://en.wikipedia.org/wiki/China_Railways_SS8" }],
  "proc-vehicle-cr-sy": [{ title: "Wikipedia: China Railways SY", url: "https://en.wikipedia.org/wiki/China_Railways_SY" }, { title: "Wikimedia Commons: SY1721 at Tangshan Works.jpg", url: "https://commons.wikimedia.org/wiki/File:SY1721_at_Tangshan_Works.jpg" }],
  "proc-vehicle-csd-433-0": [
    { title: "Wikipedia (cs): Lokomotiva 433.0", url: "https://cs.wikipedia.org/wiki/Lokomotiva_433.0" },
    { title: "Wikimedia Commons: Mouchnice - vlak 5.jpg", url: "https://commons.wikimedia.org/wiki/File:Mouchnice_-_vlak_5.jpg" },
    { title: "Wikimedia Commons: Zeleznicni muzeum Luzna u Rakovnika (49).jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%BDelezni%C4%8Dn%C3%AD_muzeum_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_(49).jpg" },
    { title: "Wikimedia Commons: Zeleznicni muzeum Luzna u Rakovnika (52).jpg", url: "https://commons.wikimedia.org/wiki/File:%C5%BDelezni%C4%8Dn%C3%AD_muzeum_Lu%C5%BEn%C3%A1_u_Rakovn%C3%ADka_(52).jpg" },
    { title: "Wikimedia Commons: Locomotive 433 001 in Brno.jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_433_001_in_Brno.jpg" },
    { title: "Wikimedia Commons: Parni lokomotiva v Malomericich (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Parn%C3%AD_lokomotiva_v_Malom%C4%9B%C5%99ic%C3%ADch_(2).jpg" },
  ],
  "proc-vehicle-csd-456-0": [
    { title: "Wikipedia (de): CSD-Baureihe 456.0", url: "https://de.wikipedia.org/wiki/%C4%8CSD-Baureihe_456.0" },
  ],
  "proc-vehicle-csd-477-0": [
    { title: "Wikipedia (cs): Lokomotiva 477.0", url: "https://cs.wikipedia.org/wiki/Lokomotiva_477.0" },
    { title: "Wikimedia Commons: Locomotive 477 043 (9016).jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9016).jpg" },
    { title: "Wikimedia Commons: Locomotive 477 043 (9013).jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9013).jpg" },
    { title: "Wikimedia Commons: Locomotive 477 043 (9015).jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9015).jpg" },
    { title: "Wikimedia Commons: Locomotive 477 043 (9020).jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_477_043_(9020).jpg" },
    { title: "Wikimedia Commons: Luzna museum CSD 477-043 1 2017-06-25.jpg", url: "https://commons.wikimedia.org/wiki/File:Luzna_museum_CSD_477-043_1_2017-06-25.jpg" },
  ],
  "proc-vehicle-csd-498-1": [
    { title: "Wikipedia (cs): Lokomotiva 498.1", url: "https://cs.wikipedia.org/wiki/Lokomotiva_498.1" },
    { title: "Wikimedia Commons: Schnittzeichnung-BR498-1.png", url: "https://commons.wikimedia.org/wiki/File:Schnittzeichnung-BR498-1.png" },
    { title: "Wikimedia Commons: CSD 498106 NTMChomutov 2015.jpg", url: "https://commons.wikimedia.org/wiki/File:CSD_498106_NTMChomutov_2015.jpg" },
    { title: "Wikimedia Commons: Lokomotiva 498.106 (001).jpg", url: "https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_(001).jpg" },
    { title: "Wikimedia Commons: Lokomotiva 498.106 (005).jpg", url: "https://commons.wikimedia.org/wiki/File:Lokomotiva_498.106_(005).jpg" },
    { title: "Wikimedia Commons: 498-106 Praha Masarykovo 1995 01.jpg", url: "https://commons.wikimedia.org/wiki/File:498-106_Praha_Masarykovo_1995_01.jpg" },
  ],
  "proc-vehicle-csd-556-0": [
    { title: "Wikipedia (cs): Lokomotiva 556.0", url: "https://cs.wikipedia.org/wiki/Lokomotiva_556.0" },
    { title: "Wikimedia Commons: 556 0506 Praha-Smichov 2019-04-05 02.jpg", url: "https://commons.wikimedia.org/wiki/File:556_0506_Praha-Smichov_2019-04-05_02.jpg" },
    { title: "Wikimedia Commons: 556 0506 Praha Vrsovice 2019-05-02 01.jpg", url: "https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_01.jpg" },
    { title: "Wikimedia Commons: 556 0506 Praha Vrsovice 2019-05-02 08.jpg", url: "https://commons.wikimedia.org/wiki/File:556_0506_Praha_Vrsovice_2019-05-02_08.jpg" },
    { title: "Wikimedia Commons: Gm\u00fcnd CSD Skoda 556 0506 04 (4702969747).jpg", url: "https://commons.wikimedia.org/wiki/File:Gm%C3%BCnd_CSD_Skoda_556_0506_04_(4702969747).jpg" },
    { title: "Wikimedia Commons: 22.8-15 190 Years of the Railway in Bujanov 017 (20172177384).jpg", url: "https://commons.wikimedia.org/wiki/File:22.8-15_190_Years_of_the_Railway_in_Bujanov_017_(20172177384).jpg" },
  ],
  "proc-vehicle-csd-636": [
    { title: "Wikipedia: M\u00c1V Class 601", url: "https://en.wikipedia.org/wiki/M%C3%81V_Class_601" },
    { title: "Wikimedia Commons: M\u00c1V Class 601 steam engine.jpg", url: "https://commons.wikimedia.org/wiki/File:M%C3%81V_Class_601_steam_engine.jpg" },
    { title: "Wikimedia Commons: M\u00c1V 601.jpg", url: "https://commons.wikimedia.org/wiki/File:M%C3%81V_601.jpg" },
    { title: "Wikimedia Commons: JZ class 32 Mallet locomotive in Split ca 1952.jpg", url: "https://commons.wikimedia.org/wiki/File:JZ_class_32_Mallet_locomotive_in_Split_ca_1952.jpg" },
    { title: "Wikimedia Commons: MalletJZ32-015.jpg", url: "https://commons.wikimedia.org/wiki/File:MalletJZ32-015.jpg" },
    { title: "Wikimedia Commons: Split JZ engine shed ca 1952.jpg", url: "https://commons.wikimedia.org/wiki/File:Split_JZ_engine_shed_ca_1952.jpg" },
  ],
  "proc-vehicle-db-101": [{ title: "Wikipedia: DB Class 101", url: "https://en.wikipedia.org/wiki/DB_Class_101" }, { title: "Wikimedia Commons: DB 101 115 in Hannover Hbf (2025).jpg", url: "https://commons.wikimedia.org/wiki/File:DB_101_115_in_Hannover_Hbf_(2025).jpg" }, { title: "Wikimedia Commons: DB 101 104-8 abgebügelt in Singen (Hohentwiel).jpg", url: "https://commons.wikimedia.org/wiki/File:DB_101_104-8_abgeb%C3%BCgelt_in_Singen_(Hohentwiel).jpg" }, { title: "Wikimedia Commons: 101 009 Intercity.jpg", url: "https://commons.wikimedia.org/wiki/File:101_009_Intercity.jpg" }, { title: "Wikimedia Commons: L02 428 Bf Leipzig Hbf, 101 013.jpg", url: "https://commons.wikimedia.org/wiki/File:L02_428_Bf_Leipzig_Hbf,_101_013.jpg" }],
  "proc-vehicle-db-103": [{ title: "Wikipedia: DB Class 103", url: "https://en.wikipedia.org/wiki/DB_Class_103" }, { title: "Wikimedia Commons: 103 184 DB nahe Ostermünchen - Bayern (1).JPG", url: "https://commons.wikimedia.org/wiki/File:103_184_DB_nahe_Osterm%C3%BCnchen_-_Bayern_(1).JPG" }, { title: "Wikimedia Commons: DB 103 226 7.JPG", url: "https://commons.wikimedia.org/wiki/File:DB_103_226_7.JPG" }, { title: "Wikimedia Commons: 103-113-7 München Hbf.jpg", url: "https://commons.wikimedia.org/wiki/File:103-113-7_M%C3%BCnchen_Hbf.jpg" }, { title: "Wikimedia Commons: 103 113 Luetzel 03042010.jpg", url: "https://commons.wikimedia.org/wiki/File:103_113_Luetzel_03042010.jpg" }],
  "proc-vehicle-db-120": [{ title: "Wikipedia: DB Class 120", url: "https://en.wikipedia.org/wiki/DB_Class_120" }, { title: "Wikimedia Commons: 120 207-6 Köln, Rhein-Sieg-Express 2013-07-23-01.jpg", url: "https://commons.wikimedia.org/wiki/File:120_207-6_K%C3%B6ln,_Rhein-Sieg-Express_2013-07-23-01.jpg" }, { title: "Wikimedia Commons: Blass - WRS (ex-DB) 120 154 in Karlsruhe Hbf (2025).jpg", url: "https://commons.wikimedia.org/wiki/File:Blass_-_WRS_(ex-DB)_120_154_in_Karlsruhe_Hbf_(2025).jpg" }, { title: "Wikimedia Commons: BR 120 003 1985.jpg", url: "https://commons.wikimedia.org/wiki/File:BR_120_003_1985.jpg" }, { title: "Wikimedia Commons: Lokomotiven der DB-Baureihe 120 im Ausbesserungswerk Freimann (1988)", url: "https://commons.wikimedia.org/wiki/File:Lokomotiven-der-db-baureihe-120-im-ausbesserungswerk-freimann--1988-07-27--picture-by-ulrich-steuber--pd.jpg" }, { title: "Wikimedia Commons: DB 120 134.JPG", url: "https://commons.wikimedia.org/wiki/File:DB_120_134.JPG" }, { title: "Wikimedia Commons: 120 102-9 Oldenburg.jpg", url: "https://commons.wikimedia.org/wiki/File:120_102-9_Oldenburg.jpg" }, { title: "Wikimedia Commons: 120-149-Frankfurt.jpg", url: "https://commons.wikimedia.org/wiki/File:120-149-Frankfurt.jpg" }, { title: "Wikimedia Commons: InterCity Bartelsgrabentalbrücke.jpg", url: "https://commons.wikimedia.org/wiki/File:InterCity_Bartelsgrabentalbr%C3%BCcke.jpg" }],
  "proc-vehicle-db-218": [{ title: "Wikipedia: DB Class 218", url: "https://en.wikipedia.org/wiki/DB_Class_218" }, { title: "Wikimedia Commons: DB Baureihe 218 400-0 in München.JPG", url: "https://commons.wikimedia.org/wiki/File:DB_Baureihe_218_400-0_in_M%C3%BCnchen.JPG" }, { title: "Wikimedia Commons: Meiningen Bahnhof DB-Baureihe 218 - 2026-06-26 HBP.jpg", url: "https://commons.wikimedia.org/wiki/File:Meiningen_Bahnhof_DB-Baureihe_218_-_2026-06-26_HBP.jpg" }, { title: "Wikimedia Commons: Baureihe 218 416-6 der Deutschen Bundesbahn (DB).jpg", url: "https://commons.wikimedia.org/wiki/File:Baureihe_218_416-6_der_Deutschen_Bundesbahn_(DB).jpg" }, { title: "Wikimedia Commons: DB 218 209-5 1.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_218_209-5_1.jpg" }, { title: "Wikimedia Commons: Clp 20140819 2531 92 80 1218 137-8 D-DB DB-Museum Koblenz.jpg", url: "https://commons.wikimedia.org/wiki/File:Clp_20140819_2531_92_80_1218_137-8_D-DB_DB-Museum_Koblenz.jpg" }, { title: "Wikimedia Commons: Hindenburgdamm, 218 315-0 mit dem Sylt Shuttle.jpg", url: "https://commons.wikimedia.org/wiki/File:Hindenburgdamm,_218_315-0_mit_dem_Sylt_Shuttle.jpg" }],
  "proc-vehicle-db-423": [{ title: "Wikipedia: DBAG Class 423", url: "https://en.wikipedia.org/wiki/DBAG_Class_423" }, { title: "Wikimedia Commons: Pantograph of a DBAG Class 423.JPG", url: "https://commons.wikimedia.org/wiki/File:Pantograph_of_a_DBAG_Class_423.JPG" }, { title: "Wikimedia Commons: DB 423 S-Bahn Munich S8 Herrsching-Airport (16225832969).jpg", url: "https://commons.wikimedia.org/wiki/File:DB_423_S-Bahn_Munich_S8_Herrsching-Airport_(16225832969).jpg" }, { title: "Wikimedia Commons: 423 449 Main-Weser-Bahn Gross Karben.jpg", url: "https://commons.wikimedia.org/wiki/File:423_449_Main-Weser-Bahn_Gross_Karben.jpg" }, { title: "Wikimedia Commons: DB 423 256.JPG", url: "https://commons.wikimedia.org/wiki/File:DB_423_256.JPG" }, { title: "Wikimedia Commons: DB 423 408 S-Bahn Rhein-Main Frankfurt 190127.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_423_408_S-Bahn_Rhein-Main_Frankfurt_190127.jpg" }, { title: "Wikimedia Commons: S7 zwischen Hohenbrunn und Waechterhof.JPG", url: "https://commons.wikimedia.org/wiki/File:S7_zwischen_Hohenbrunn_und_W%C3%A4chterhof.JPG" }, { title: "Wikimedia Commons: 423seite.png", url: "https://commons.wikimedia.org/wiki/File:423seite.png" }],
  "proc-vehicle-hha-dt3": [{ title: "Wikipedia: Hamburg U-Bahn Type DT3", url: "https://en.wikipedia.org/wiki/Hamburg_U-Bahn_Type_DT3" }, { title: "Wikipedia (de): HHA Typ DT3", url: "https://de.wikipedia.org/wiki/HHA_Typ_DT3" }, { title: "Wikimedia Commons: Hamburg U-Bahn HHA Typ DT3 at Landungsbr\u00fccken (2009)", url: "https://commons.wikimedia.org/wiki/File:Hamburg-_U-Bahn-Station_Landungsbr%C3%BCcke-_auf_Bahnsteig_Richtung_M%C3%BCmmelmannsberg-_Richtung_Barmbek-_U-Bahn_HHA_Typ_DT3_9.4.2009.JPG" }, { title: "Wikimedia Commons: Saarlandstra\u00dfe - Hamburg (13284980545).jpg", url: "https://commons.wikimedia.org/wiki/File:Saarlandstra%C3%9Fe_-_Hamburg_(13284980545).jpg" }],
  "proc-vehicle-db-472": [{ title: "Wikipedia (de): DB-Baureihe 472", url: "https://de.wikipedia.org/wiki/DB-Baureihe_472" }, { title: "Wikipedia: DB Class 472", url: "https://en.wikipedia.org/wiki/DB_Class_472" }],
  "proc-vehicle-hha-dt4": [{ title: "Wikipedia: Hamburg U-Bahn Type DT4", url: "https://en.wikipedia.org/wiki/Hamburg_U-Bahn_Type_DT4" }, { title: "Wikipedia (de): HHA-Typ DT4", url: "https://de.wikipedia.org/wiki/HHA-Typ_DT4" }, { title: "Wikimedia Commons: DT4 U-Bahn U4 \u00dcberseequartier - 3928-df3.jpg", url: "https://commons.wikimedia.org/wiki/File:DT4_U-Bahn_U4_%C3%9Cberseequartier_-_3928-df3.jpg" }, { title: "Wikimedia Commons: Clp 20060902 DT4 Jungfernstieg.jpg", url: "https://commons.wikimedia.org/wiki/File:Clp_20060902_DT4_Jungfernstieg.jpg" }, { title: "Wikimedia Commons: Dt4-hc.JPG", url: "https://commons.wikimedia.org/wiki/File:Dt4-hc.JPG" }],
  "proc-vehicle-db-474": [{ title: "Wikipedia (de): DB-Baureihe 474", url: "https://de.wikipedia.org/wiki/DB-Baureihe_474" }, { title: "Wikimedia Commons: Type 474 HH-Diebsteich.jpg", url: "https://commons.wikimedia.org/wiki/File:Type_474_HH-Diebsteich.jpg" }, { title: "Wikimedia Commons: Neukloster S-Bahn-Tw 4140 S3 Stade-Altona 7165 Torsten Baetge.jpg", url: "https://commons.wikimedia.org/wiki/File:Neukloster_S-Bahn-Tw_4140_S3_Stade-Altona_7165_Torsten_Baetge.jpg" }],
  "proc-vehicle-db-642": [{ title: "Wikipedia: Siemens Desiro", url: "https://en.wikipedia.org/wiki/Siemens_Desiro" }, { title: "Wikimedia Commons: DBAG-642-RB-73-Pfronten-2022.jpg", url: "https://commons.wikimedia.org/wiki/File:DBAG-642-RB-73-Pfronten-2022.jpg" }, { title: "Wikimedia Commons: DBAG Class 642-control panel.JPG", url: "https://commons.wikimedia.org/wiki/File:DBAG_Class_642-control_panel.JPG" }, { title: "Wikipedia (de): DB-Baureihe 642", url: "https://de.wikipedia.org/wiki/DB-Baureihe_642" }, { title: "Wikimedia Commons: Liesel 28-11-10 642 055-8 im Bahnhof Scharfenstein.JPG", url: "https://commons.wikimedia.org/wiki/File:Liesel_28-11-10_642_055-8_im_Bahnhof_Scharfenstein.JPG" }, { title: "Wikimedia Commons: DB 642 620 in Augsburg Hbf (2014).jpg", url: "https://commons.wikimedia.org/wiki/File:DB_642_620_in_Augsburg_Hbf_(2014).jpg" }, { title: "Wikimedia Commons: I12 576 Hp Paunsdorf, 642 847.jpg", url: "https://commons.wikimedia.org/wiki/File:I12_576_Hp_Paunsdorf,_642_847.jpg" }],
  "proc-vehicle-db-650": [{ title: "Wikipedia: Stadler Regio-Shuttle RS1", url: "https://en.wikipedia.org/wiki/Stadler_Regio-Shuttle_RS1" }, { title: "Wikimedia Commons: Stadler RS1 railcar driving cab.jpg", url: "https://commons.wikimedia.org/wiki/File:Stadler_RS1_railcar_driving_cab.jpg" }, { title: "Wikimedia Commons: Bwegt SWEG 511 -Stadler Regio-Shuttle RS1 in Offenburg.jpg", url: "https://commons.wikimedia.org/wiki/File:Bwegt_SWEG_511_-Stadler_Regio-Shuttle_RS1_in_Offenburg.jpg" }, { title: "Wikimedia Commons: Regio-ShuttleRS1.jpg", url: "https://commons.wikimedia.org/wiki/File:Regio-ShuttleRS1.jpg" }, { title: "Wikimedia Commons: Stadler Regio-Shuttle als DB-Baureihe 650 in Radolfzell.jpg", url: "https://commons.wikimedia.org/wiki/File:Stadler_Regio-Shuttle_als_DB-Baureihe_650_in_Radolfzell.jpg" }, { title: "Wikimedia Commons: 650DB (650 077 A W).jpg", url: "https://commons.wikimedia.org/wiki/File:650DB_(650_077_A_W).jpg" }, { title: "Wikimedia Commons: ODEG VT 650.62 in Berlin-Lichtenberg", url: "https://commons.wikimedia.org/wiki/File:Berlin-_Bahnhof_Berlin-Lichtenberg-_auf_Bahnsteig_zu_Gleis_16-_Stadler_Regio-Shuttle_RS1_(VT_650.62_Amt_Schlaubetal)_von_ODEG_31.7.2012.JPG" }, { title: "Wikimedia Commons: ODEG Regio-Shuttle.jpg", url: "https://commons.wikimedia.org/wiki/File:ODEG_Regio-Shuttle.jpg" }],
  "proc-vehicle-db-ic-coach": [{ title: "Wikipedia: Intercity (Deutsche Bahn)", url: "https://en.wikipedia.org/wiki/Intercity_(Deutsche_Bahn)" }, { title: "Wikipedia (de): Avmz 111", url: "https://de.wikipedia.org/wiki/Avmz_111" }, { title: "Wikipedia (de): TEE/IC-Wagen (DB)", url: "https://de.wikipedia.org/wiki/TEE/IC-Wagen_(DB)" }, { title: "Wikimedia Commons: AKE Avmz 56 80 19-94 011-9 D-AKE Domodossola 280316.jpg", url: "https://commons.wikimedia.org/wiki/File:AKE_Avmz_56_80_19-94_011-9_D-AKE_Domodossola_280316.jpg" }, { title: "Wikimedia Commons: HKX 1804 - Avmz - Harburg 16-07-13.JPG", url: "https://commons.wikimedia.org/wiki/File:HKX_1804_-_Avmz_-_Harburg_16-07-13.JPG" }, { title: "Wikimedia Commons: DB Avmz109-5 61 80 19-91 508-0 BerlinHbf 190313.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_Avmz109-5_61_80_19-91_508-0_BerlinHbf_190313.jpg" }, { title: "Wikimedia Commons: Bpmz Stralsund 15062013.JPG", url: "https://commons.wikimedia.org/wiki/File:Bpmz_Stralsund_15062013.JPG" }, { title: "Wikimedia Commons: DB Bpmz.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_Bpmz.jpg" }, { title: "Wikimedia Commons: Intercity ozeanblau-beige Jenbach 1979.jpg", url: "https://commons.wikimedia.org/wiki/File:Intercity_ozeanblau-beige_Jenbach_1979.jpg" }],
  "proc-vehicle-db-ice-t": [{ title: "Wikipedia: ICE T", url: "https://en.wikipedia.org/wiki/ICE_T" }, { title: "Wikipedia (de): DB-Baureihe 411", url: "https://de.wikipedia.org/wiki/DB-Baureihe_411" }, { title: "Wikimedia Commons: ICE-T Kinding.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE-T_Kinding.jpg" }, { title: "Wikimedia Commons: ICE T TZ 1163 -Osteebad Binz-, Frankfurt (LRM 20200520 124004-hdr).jpg", url: "https://commons.wikimedia.org/wiki/File:ICE_T_TZ_1163_-Osteebad_Binz-,_Frankfurt_(LRM_20200520_124004-hdr).jpg" }, { title: "Wikimedia Commons: ICE-T, Ribnitz-Damgarten (LRM 20200219 155154).jpg", url: "https://commons.wikimedia.org/wiki/File:ICE-T,_Ribnitz-Damgarten_(LRM_20200219_155154).jpg" }],
  "proc-vehicle-db-ice2": [{ title: "Wikipedia: ICE 2", url: "https://en.wikipedia.org/wiki/ICE_2" }, { title: "Wikipedia (de): ICE 2", url: "https://de.wikipedia.org/wiki/ICE_2" }, { title: "Wikimedia Commons: ICE-2-Halbzug Radbruch.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE-2-Halbzug_Radbruch.jpg" }, { title: "Wikimedia Commons: ICE2 007 Koeln Bonn Airport Steuerwagen.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE2_007_K%C3%B6ln_Bonn_Airport_Steuerwagen.jpg" }, { title: "Wikimedia Commons: Baureihe 402 ICE2 (9778170426).jpg", url: "https://commons.wikimedia.org/wiki/File:Baureihe_402_ICE2_(9778170426).jpg" }, { title: "Wikimedia Commons: Trein Hamm.JPG", url: "https://commons.wikimedia.org/wiki/File:Trein_Hamm.JPG" }, { title: "Wikimedia Commons: ICE2 Garmisch.JPG", url: "https://commons.wikimedia.org/wiki/File:ICE2_Garmisch.JPG" }, { title: "Wikimedia Commons: ICE2 Koeln-Bonn Airport.JPG", url: "https://commons.wikimedia.org/wiki/File:ICE2_K%C3%B6ln-Bonn_Airport.JPG" }, { title: "Wikimedia Commons: ICE 2 auf Linie 10.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE_2_auf_Linie_10.jpg" }, { title: "Wikimedia Commons: ICE2 Hilpodrom.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE2_Hilpodrom.jpg" }],
  "proc-vehicle-db-ice3": [{ title: "Wikipedia: ICE 3", url: "https://en.wikipedia.org/wiki/ICE_3" }, { title: "Wikimedia Commons: Amsterdam ICE 3M 001.JPG", url: "https://commons.wikimedia.org/wiki/File:Amsterdam_ICE_3M_001.JPG" }, { title: "Wikimedia Commons: ICE 3 Oberhaider-Wald-Tunnel.jpg", url: "https://commons.wikimedia.org/wiki/File:ICE_3_Oberhaider-Wald-Tunnel.jpg" }],
  "proc-vehicle-db-ice4": [{ title: "Wikipedia: ICE 4", url: "https://en.wikipedia.org/wiki/ICE_4" }, { title: "Wikipedia (de): DB-Baureihe 412", url: "https://de.wikipedia.org/wiki/DB-Baureihe_412" }, { title: "Wikimedia Commons: Buttenheim DBAG Class 412-20230407-RM-162955.jpg", url: "https://commons.wikimedia.org/wiki/File:Buttenheim_DBAG_Class_412-20230407-RM-162955.jpg" }, { title: "Wikimedia Commons: Fulda Bahnhof DBAG Class 412-20230716-RM-162021.jpg", url: "https://commons.wikimedia.org/wiki/File:Fulda_Bahnhof_DBAG_Class_412-20230716-RM-162021.jpg" }, { title: "Wikimedia Commons: J40 336 Bf Muenchen Hbf, 812.jpg", url: "https://commons.wikimedia.org/wiki/File:J40_336_Bf_M%C3%BCnchen_Hbf,_812.jpg" }, { title: "Wikimedia Commons: DB ICE4 9230 Berlin Ostbahnhof 11 25.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_ICE4_9230_Berlin_Ostbahnhof_11_25.jpg" }, { title: "Wikimedia Commons: Wahnebergen- ICE 4.jpg", url: "https://commons.wikimedia.org/wiki/File:Wahnebergen-_ICE_4.jpg" }, { title: "Wikimedia Commons: 412 002 Koeln-Kalk-Nord 2015-11-09-01.JPG", url: "https://commons.wikimedia.org/wiki/File:412_002_K%C3%B6ln-Kalk-Nord_2015-11-09-01.JPG" }],
  "proc-vehicle-db-v200": [{ title: "Wikipedia: DB Class V 200", url: "https://en.wikipedia.org/wiki/DB_Class_V_200" }, { title: "Wikimedia Commons: DB V 200 007.jpg", url: "https://commons.wikimedia.org/wiki/File:DB_V_200_007.jpg" }, { title: "Wikimedia Commons: 220 026 at Stade.jpg", url: "https://commons.wikimedia.org/wiki/File:220_026_at_Stade.jpg" }, { title: "Wikimedia Commons: Hamburg, German Railways DB Class V 200 red-black and blue-white (SIK 03-018387).jpg", url: "https://commons.wikimedia.org/wiki/File:Hamburg,_German_Railways_DB_Class_V_200_red-black_and_blue-white_(SIK_03-018387).jpg" }],
  "proc-vehicle-db-vt98": [{ title: "Wikipedia: Uerdingen railbus", url: "https://en.wikipedia.org/wiki/Uerdingen_railbus" }, { title: "Wikimedia Commons: Uerdinger Schienenbus Moselweinbahn DB Rheinland-Pfalz.jpg", url: "https://commons.wikimedia.org/wiki/File:Uerdinger_Schienenbus_Moselweinbahn_DB_Rheinland-Pfalz.jpg" }, { title: "Wikimedia Commons: Heidelberg Bahnbetriebswerk Uerdinger Schienenbusse.jpg", url: "https://commons.wikimedia.org/wiki/File:Heidelberg_Bahnbetriebswerk_Uerdinger_Schienenbusse.jpg" }],
  "proc-vehicle-dhr-b-class": [{ title: "Wikipedia: DHR B Class", url: "https://en.wikipedia.org/wiki/DHR_B_Class" }, { title: "Wikimedia Commons: DHR 792 with School Train 05-02-23 02.jpeg", url: "https://commons.wikimedia.org/wiki/File:DHR_792_with_School_Train_05-02-23_02.jpeg" }],
  "proc-vehicle-dmrc-rs1": [{ title: "Wikipedia: Delhi Metro", url: "https://en.wikipedia.org/wiki/Delhi_Metro" }],
  "proc-vehicle-dr-52": [{ title: "Wikipedia: DRB Class 52", url: "https://en.wikipedia.org/wiki/DRB_Class_52" }, { title: "Wikimedia Commons: 52 1360 in Blankenheim (8670435045) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:52_1360_in_Blankenheim_(8670435045)_(cropped).jpg" }, { title: "Wikimedia Commons: DR 52 8177 Berlin Johannisstift 15.03.08.jpg", url: "https://commons.wikimedia.org/wiki/File:DR_52_8177_Berlin_Johannisstift_15.03.08.jpg" }, { title: "Wikimedia Commons: 52 8154 Delitzsch 30.08.08 (1).JPG", url: "https://commons.wikimedia.org/wiki/File:52_8154_Delitzsch_30.08.08_(1).JPG" }, { title: "Wikipedia (de): DR-Baureihe 52.80", url: "https://de.wikipedia.org/wiki/DR-Baureihe_52.80" }],
  "proc-vehicle-drg-01": [{ title: "Wikipedia: DRG Class 01", url: "https://en.wikipedia.org/wiki/DRG_Class_01" }, { title: "Wikimedia Commons: DRG 01 519 der Eisenbahnfreunde Zollernalb in Konstanz 2022.jpg", url: "https://commons.wikimedia.org/wiki/File:DRG_01_519_der_Eisenbahnfreunde_Zollernalb_in_Konstanz_2022.jpg" }, { title: "Wikimedia Commons: DRG BR 01 Sonderzug mit BLS-Wagen.jpg", url: "https://commons.wikimedia.org/wiki/File:DRG_BR_01_Sonderzug_mit_BLS-Wagen.jpg" }, { title: "Wikimedia Commons: BR 01 005, Seitenansicht.png", url: "https://commons.wikimedia.org/wiki/File:BR_01_005,_Seitenansicht.png" }, { title: "Wikimedia Commons: 01118 Koenigstein.jpg", url: "https://commons.wikimedia.org/wiki/File:01118_Koenigstein.jpg" }, { title: "Wikimedia Commons: 01 118 Frontal.jpg", url: "https://commons.wikimedia.org/wiki/File:01_118_Frontal.jpg" }, { title: "Wikimedia Commons: 01 118 Koenigstein 28052007 02.JPG", url: "https://commons.wikimedia.org/wiki/File:01_118_Koenigstein_28052007_02.JPG" }, { title: "Wikimedia Commons: 2005 10 01 002 R\u00e4der.jpg", url: "https://commons.wikimedia.org/wiki/File:2005_10_01_002_R%C3%A4der.jpg" }, { title: "Wikimedia Commons: 01 118 Koenigstein 28052007 03.JPG", url: "https://commons.wikimedia.org/wiki/File:01_118_Koenigstein_28052007_03.JPG" }, { title: "Wikimedia Commons: 01 118 1.jpg", url: "https://commons.wikimedia.org/wiki/File:01_118_1.jpg" }, { title: "Wikimedia Commons: 01118+Wasserkran DDM.jpg", url: "https://commons.wikimedia.org/wiki/File:01118%2BWasserkran_DDM.jpg" }],
  "proc-vehicle-drg-e18": [{ title: "Wikipedia: DRG Class E 18", url: "https://en.wikipedia.org/wiki/DRG_Class_E_18" }],
  "proc-vehicle-drg-e94": [{ title: "Wikipedia: DRG Class E 94", url: "https://en.wikipedia.org/wiki/DRG_Class_E_94" }, { title: "Wikimedia Commons: German Class 194 279.JPG", url: "https://commons.wikimedia.org/wiki/File:German_Class_194_279.JPG" }],
  "proc-vehicle-drg-svt877": [{ title: "Wikipedia: DRG Class SVT 877", url: "https://en.wikipedia.org/wiki/DRG_Class_SVT_877" }, { title: "Wikimedia Commons: Fliegender Hamburger 03.JPG", url: "https://commons.wikimedia.org/wiki/File:Fliegender_Hamburger_03.JPG" }, { title: "Wikimedia Commons: Dieseltriebwagen der Baureihe 877 Der neue Brockhaus 1938.jpg", url: "https://commons.wikimedia.org/wiki/File:Dieseltriebwagen_der_Baureihe_877_Der_neue_Brockhaus_1938.jpg" }],
  "proc-vehicle-eir-fairy-queen": [{ title: "Wikipedia: Fairy Queen (locomotive)", url: "https://en.wikipedia.org/wiki/Fairy_Queen_(locomotive)" }, { title: "Wikimedia Commons: The Queen in a somewhat dilapidated condition. Nevertheless, my tenth visit was of worth^^ - Flickr - Dr. Santulan Mahanta (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:The_Queen_in_a_somewhat_dilapidated_condition._Nevertheless,_my_tenth_visit_was_of_worth%5E%5E_-_Flickr_-_Dr._Santulan_Mahanta_(cropped).jpg" }],
  "proc-vehicle-eurostar-373": [{ title: "Wikipedia: British Rail Class 373", url: "https://en.wikipedia.org/wiki/British_Rail_Class_373" }],
  "proc-vehicle-glacier-express": [{ title: "Wikipedia: Glacier Express", url: "https://en.wikipedia.org/wiki/Glacier_Express" }, { title: "Wikimedia Commons: CH Landwasser 2.jpg", url: "https://commons.wikimedia.org/wiki/File:CH_Landwasser_2.jpg" }],
  "proc-vehicle-gwr-castle": [{ title: "Wikipedia: GWR 4073 Class", url: "https://en.wikipedia.org/wiki/GWR_4073_Class" }, { title: "Wikimedia Commons: At Didcot Railway Centre 2024 060 - Pendennis Castle.jpg", url: "https://commons.wikimedia.org/wiki/File:At_Didcot_Railway_Centre_2024_060_-_Pendennis_Castle.jpg" }, { title: "Wikimedia Commons: GWR 4073 Class 4079 Pendennis Castle Severn Valley Railway.jpg", url: "https://commons.wikimedia.org/wiki/File:GWR_4073_Class_4079_Pendennis_Castle_Severn_Valley_Railway.jpg" }, { title: "Wikimedia Commons: GWR 4073 Class 4079 Pendennis Castle Severn Valley Railway (1).jpg", url: "https://commons.wikimedia.org/wiki/File:GWR_4073_Class_4079_Pendennis_Castle_Severn_Valley_Railway_(1).jpg" }, { title: "Wikimedia Commons: GWR 4073 Class 4079 Pendennis Castle Locomotive Didcot Railway Centre (1).jpg", url: "https://commons.wikimedia.org/wiki/File:GWR_4073_Class_4079_Pendennis_Castle_Locomotive_Didcot_Railway_Centre_(1).jpg" }, { title: "Wikimedia Commons: GWR 4079 Pendennis Castle Gloucestershire Warwickshire Railway.jpg", url: "https://commons.wikimedia.org/wiki/File:GWR_4079_Pendennis_Castle_Gloucestershire_Warwickshire_Railway.jpg" }],
  "proc-vehicle-ir-icf-coach": [{ title: "Wikipedia: ICF coach", url: "https://en.wikipedia.org/wiki/ICF_coach" }],
  "proc-vehicle-ir-lhb-coach": [{ title: "Wikipedia: LHB coach", url: "https://en.wikipedia.org/wiki/LHB_coach" }, { title: "Wikimedia Commons: LHB AC 3 tier coach of Golden Temple Mail.jpg", url: "https://commons.wikimedia.org/wiki/File:LHB_AC_3_tier_coach_of_Golden_Temple_Mail.jpg" }],
  "proc-vehicle-ir-memu": [{ title: "Wikipedia: MEMU", url: "https://en.wikipedia.org/wiki/MEMU" }],
  "proc-vehicle-ir-mumbai-emu": [{ title: "Wikipedia: Mumbai Suburban Railway", url: "https://en.wikipedia.org/wiki/Mumbai_Suburban_Railway" }],
  "proc-vehicle-ir-vande-bharat": [{ title: "Wikipedia: Vande Bharat Express", url: "https://en.wikipedia.org/wiki/Vande_Bharat_Express" }],
  "proc-vehicle-ir-wag12b": [{ title: "Wikipedia: Indian locomotive class WAG-12", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WAG-12" }],
  "proc-vehicle-ir-wam4": [{ title: "Wikipedia: Indian locomotive class WAM-4", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WAM-4" }],
  "proc-vehicle-ir-wap4": [{ title: "Wikipedia: Indian locomotive class WAP-4", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WAP-4" }],
  "proc-vehicle-ir-wap5": [{ title: "Wikipedia: Indian locomotive class WAP-5", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WAP-5" }],
  "proc-vehicle-ir-wap7": [{ title: "Wikipedia: Indian locomotive class WAP-7", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WAP-7" }],
  "proc-vehicle-ir-wdg4g": [{ title: "Wikipedia: Indian locomotive class WDG-4G", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WDG-4G" }],
  "proc-vehicle-ir-wdm2": [{ title: "Wikipedia: Indian locomotive class WDM-2", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WDM-2" }],
  "proc-vehicle-ir-wdp4d": [{ title: "Wikipedia: Indian locomotive class WDP-4", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WDP-4" }],
  "proc-vehicle-ir-wg": [{ title: "Wikipedia: Indian locomotive class WG", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WG" }, { title: "Wikimedia Commons: 745 IndiaBareilly 19931227.jpg", url: "https://commons.wikimedia.org/wiki/File:745_IndiaBareilly_19931227.jpg" }],
  "proc-vehicle-ir-wp": [{ title: "Wikipedia: Indian locomotive class WP", url: "https://en.wikipedia.org/wiki/Indian_locomotive_class_WP" }, { title: "Wikimedia Commons: 682 IndiaDelhiMuseum 19931226.jpg", url: "https://commons.wikimedia.org/wiki/File:682_IndiaDelhiMuseum_19931226.jpg" }],
  "proc-vehicle-iryo-s109": [{ title: "Wikipedia: Frecciarossa 1000", url: "https://en.wikipedia.org/wiki/Frecciarossa_1000" }],
  "proc-vehicle-kpev-p8": [{ title: "Wikipedia: Prussian P 8", url: "https://en.wikipedia.org/wiki/Prussian_P_8" }, { title: "Wikimedia Commons: Prussian Steam Locomotive P 8, 1921.jpg", url: "https://commons.wikimedia.org/wiki/File:Prussian_Steam_Locomotive_P_8,_1921.jpg" }, { title: "Wikimedia Commons: Prussian P 8 locomotive at Camp Williams, Is-sur-Tille, France, 9 June 1919 (111-SC-159680).jpg", url: "https://commons.wikimedia.org/wiki/File:Prussian_P_8_locomotive_at_Camp_Williams,_Is-sur-Tille,_France,_9_June_1919_(111-SC-159680).jpg" }],
  "proc-vehicle-lms-black-five": [{ title: "Wikipedia: LMS Stanier Class 5 4-6-0", url: "https://en.wikipedia.org/wiki/LMS_Stanier_Class_5_4-6-0" }, { title: "Wikimedia Commons: 45163 LMS Stanier 5MT \"Black Five\" 4-6-0.jpg", url: "https://commons.wikimedia.org/wiki/File:45163_LMS_Stanier_5MT_%22Black_Five%22_4-6-0.jpg" }, { title: "Wikimedia Commons: LMS Black Five 45305.jpg", url: "https://commons.wikimedia.org/wiki/File:LMS_Black_Five_45305.jpg" }, { title: "Wikimedia Commons: 45407 The Lancashire Fusilier at Wakefield Kirkgate Station.jpg", url: "https://commons.wikimedia.org/wiki/File:45407_The_Lancashire_Fusilier_at_Wakefield_Kirkgate_Station.jpg" }, { title: "Wikimedia Commons: Pathfinder Tours, The York, Moors And Scarborough Explorer 24.jpg", url: "https://commons.wikimedia.org/wiki/File:Pathfinder_Tours,_The_York,_Moors_And_Scarborough_Explorer_24.jpg" }, { title: "Wikimedia Commons: Pathfinder Tours, The York, Moors And Scarborough Explorer 09.jpg", url: "https://commons.wikimedia.org/wiki/File:Pathfinder_Tours,_The_York,_Moors_And_Scarborough_Explorer_09.jpg" }, { title: "Wikimedia Commons: Black Five 5428.jpg", url: "https://commons.wikimedia.org/wiki/File:Black_Five_5428.jpg" }, { title: "Wikimedia Commons: 45407 loco coach movement 26636169980.jpg", url: "https://commons.wikimedia.org/wiki/File:45407_loco_coach_movement_26636169980.jpg" }],
  "proc-vehicle-lner-a3": [{ title: "Wikipedia: LNER Gresley Classes A1 and A3", url: "https://en.wikipedia.org/wiki/LNER_Gresley_Classes_A1_and_A3" }, { title: "Wikimedia Commons: LNER Pacific 4474 on King's Cross turntable (CJ Allen, Steel Highway, 1928).jpg", url: "https://commons.wikimedia.org/wiki/File:LNER_Pacific_4474_on_King%27s_Cross_turntable_(CJ_Allen,_Steel_Highway,_1928).jpg" }, { title: "Wikimedia Commons: LNER Class A3 No. 4472 Flying Scotsman.jpg", url: "https://commons.wikimedia.org/wiki/File:LNER_Class_A3_No._4472_Flying_Scotsman.jpg" }, { title: "Wikimedia Commons: 60103 Flying Scotsman at York NRM (27371103453).jpg", url: "https://commons.wikimedia.org/wiki/File:60103_Flying_Scotsman_at_York_NRM_(27371103453).jpg" }],
  "proc-vehicle-lner-a4": [{ title: "Wikipedia: LNER Class A4", url: "https://en.wikipedia.org/wiki/LNER_Class_A4" }, { title: "Wikimedia Commons: Up Capitals Limited express on the ECML at Wymondley, south of Hitchin 2282866.jpg", url: "https://commons.wikimedia.org/wiki/File:Up_Capitals_Limited_express_on_the_ECML_at_Wymondley,_south_of_Hitchin_2282866.jpg" }, { title: "Wikimedia Commons: Number 4468 Mallard in York.jpg", url: "https://commons.wikimedia.org/wiki/File:Number_4468_Mallard_in_York.jpg" }, { title: "Wikimedia Commons: 60022 Stoke Bank 090662.jpg", url: "https://commons.wikimedia.org/wiki/File:60022_Stoke_Bank_090662.jpg" }, { title: "Wikimedia Commons: Gresley 5,000 gll tender.jpg", url: "https://commons.wikimedia.org/wiki/File:Gresley_5,000_gll_tender.jpg" }, { title: "Wikimedia Commons: Ferryhill turntable, May 2019.jpg", url: "https://commons.wikimedia.org/wiki/File:Ferryhill_turntable,_May_2019.jpg" }],
  "proc-vehicle-lu-1938-stock": [{ title: "Wikipedia: London Underground 1938 Stock", url: "https://en.wikipedia.org/wiki/London_Underground_1938_Stock" }],
  "proc-vehicle-mgb-hge442": [{ title: "Wikipedia: HGe 4/4 II", url: "https://en.wikipedia.org/wiki/HGe_4/4_II" }],
  "proc-vehicle-mtr-airport-express": [{ title: "Wikipedia: MTR Adtranz-CAF EMU", url: "https://en.wikipedia.org/wiki/MTR_Adtranz-CAF_EMU" }],
  "proc-vehicle-ncrtc-namo-bharat": [{ title: "Wikipedia: Namo Bharat", url: "https://en.wikipedia.org/wiki/Namo_Bharat" }],
  "proc-vehicle-ns-1100": [{ title: "Wikipedia: NS Class 1100", url: "https://en.wikipedia.org/wiki/NS_Class_1100" }, { title: "Wikimedia Commons: NS locomotive 1147 at Eindhoven in 1985, hauling an InterCity train.jpg", url: "https://commons.wikimedia.org/wiki/File:NS_locomotive_1147_at_Eindhoven_in_1985,_hauling_an_InterCity_train.jpg" }],
  "proc-vehicle-ns-1200": [{ title: "Wikipedia: NS Class 1200", url: "https://en.wikipedia.org/wiki/NS_Class_1200" }],
  "proc-vehicle-ns-1300": [{ title: "Wikipedia: NS Class 1300", url: "https://en.wikipedia.org/wiki/NS_Class_1300" }, { title: "Wikimedia Commons: E-loc 1312.jpg", url: "https://commons.wikimedia.org/wiki/File:E-loc_1312.jpg" }],
  "proc-vehicle-ns-1700": [{ title: "Wikipedia: NS Class 1700", url: "https://en.wikipedia.org/wiki/NS_Class_1700" }, { title: "Wikimedia Commons: Bad Bentheim NSI 1744 IC 144 Amsterdam Centraal (52912417034).jpg", url: "https://commons.wikimedia.org/wiki/File:Bad_Bentheim_NSI_1744_IC_144_Amsterdam_Centraal_(52912417034).jpg" }],
  "proc-vehicle-ns-2200": [{ title: "Wikipedia (nl): NS 2200", url: "https://nl.wikipedia.org/wiki/NS_2200" }, { title: "Wikimedia Commons: SHD 2205, Amersfoort (15585871532).jpg", url: "https://commons.wikimedia.org/wiki/File:SHD_2205,_Amersfoort_(15585871532).jpg" }],
  "proc-vehicle-ns-3700": [{ title: "Wikipedia: NS 3700", url: "https://en.wikipedia.org/wiki/NS_3700" }],
  "proc-vehicle-ns-ddz": [{ title: "Wikipedia: NS DDZ", url: "https://en.wikipedia.org/wiki/NS_DDZ" }, { title: "Wikimedia Commons: Olst DDZ 7618 vertrekt als IC 3636 naar Zwolle (36050809785).jpg", url: "https://commons.wikimedia.org/wiki/File:Olst_DDZ_7618_vertrekt_als_IC_3636_naar_Zwolle_(36050809785).jpg" }],
  "proc-vehicle-ns-de1": [{ title: "Wikipedia: Blue Angel (train)", url: "https://en.wikipedia.org/wiki/Blue_Angel_(train)" }],
  "proc-vehicle-ns-flirt": [{ title: "Wikipedia: NS FLIRT", url: "https://nl.wikipedia.org/wiki/NS_FLIRT" }, { title: "Wikipedia: Stadler FLIRT", url: "https://en.wikipedia.org/wiki/Stadler_FLIRT" }, { title: "Wikimedia Commons: Hulten NS 2203-2523 Sprinter 6638 Nijmegen (53713653206).jpg", url: "https://commons.wikimedia.org/wiki/File:Hulten_NS_2203-2523_Sprinter_6638_Nijmegen_(53713653206).jpg" }],
  "proc-vehicle-ns-icm": [{ title: "Wikipedia: NS Intercity Materieel", url: "https://en.wikipedia.org/wiki/NS_Intercity_Materieel" }, { title: "Wikimedia Commons: Alphen aan den Rijn ICMm 4024 (36649803356).jpg", url: "https://commons.wikimedia.org/wiki/File:Alphen_aan_den_Rijn_ICMm_4024_(36649803356).jpg" }, { title: "Wikimedia Commons: NS 4011 intercity 1533 -- Assel 20180919.jpg", url: "https://commons.wikimedia.org/wiki/File:NS_4011_intercity_1533_--_Assel_20180919.jpg" }, { title: "Wikimedia Commons: 13-06-27-gouda-by-RalfR-169.jpg", url: "https://commons.wikimedia.org/wiki/File:13-06-27-gouda-by-RalfR-169.jpg" }, { title: "Wikimedia Commons: ICM Koploper 4064 Utrecht Centraal.JPG", url: "https://commons.wikimedia.org/wiki/File:ICM_Koploper_4064_Utrecht_Centraal.JPG" }],
  "proc-vehicle-ns-icng": [{ title: "Wikipedia: NS Intercity Nieuwe Generatie", url: "https://en.wikipedia.org/wiki/NS_Intercity_Nieuwe_Generatie" }, { title: "Wikimedia Commons: ICNG 3110.jpg", url: "https://commons.wikimedia.org/wiki/File:ICNG_3110.jpg" }],
  "proc-vehicle-ns-icr-coach": [{ title: "Wikipedia (nl): Intercityrijtuig", url: "https://nl.wikipedia.org/wiki/Intercityrijtuig" }, { title: "Wikimedia Commons: ICR 2e klasse Amsterdam 2017.jpg", url: "https://commons.wikimedia.org/wiki/File:ICR_2e_klasse_Amsterdam_2017.jpg" }],
  "proc-vehicle-obb-4020": [{ title: "Wikipedia (de): OBB 4020", url: "https://de.wikipedia.org/wiki/%C3%96BB_4020" }, { title: "Wikimedia Commons: OBB 4020 in Traismauer.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4020_in_Traismauer.jpg" }, { title: "Wikimedia Commons: 4020 254-1, Wien Meidling.jpg", url: "https://commons.wikimedia.org/wiki/File:4020_254-1,_Wien_Meidling.jpg" }, { title: "Wikimedia Commons: 4020 Lackierungen.jpg", url: "https://commons.wikimedia.org/wiki/File:4020_Lackierungen.jpg" }],
  "proc-vehicle-noevog-himmelstreppe": [{ title: "Wikipedia (de): NOVOG ET1-ET9", url: "https://de.wikipedia.org/wiki/N%C3%96VOG_ET1%E2%80%93ET9" }, { title: "Wikimedia Commons: Himmelstreppe1.JPG", url: "https://commons.wikimedia.org/wiki/File:Himmelstreppe1.JPG" }, { title: "Wikimedia Commons: Mariazellerbahn Himmelstreppe St. Poelten 20150711.JPG", url: "https://commons.wikimedia.org/wiki/File:Mariazellerbahn_Himmelstreppe_St._P%C3%B6lten_20150711.JPG" }, { title: "Wikimedia Commons: 2014.06.04 - NOVOG - Bahnhof Laubenbachmuehle - 02.jpg", url: "https://commons.wikimedia.org/wiki/File:2014.06.04_-_N%C3%96VOG_-_Bahnhof_Laubenbachm%C3%BChle_-_02.jpg" }],
  "proc-vehicle-ns-mat46": [{ title: "Wikipedia (nl): Mat '46", url: "https://nl.wikipedia.org/wiki/Mat_%2746" }],
  "proc-vehicle-ns-mat54": [{ title: "Wikipedia: NS Mat '54", url: "https://en.wikipedia.org/wiki/NS_Mat_%2754" }, { title: "Wikimedia Commons: Hondekop 386.jpg", url: "https://commons.wikimedia.org/wiki/File:Hondekop_386.jpg" }],
  "proc-vehicle-ns-plan-v": [{ title: "Wikipedia (nl): Mat '64", url: "https://nl.wikipedia.org/wiki/Mat_%2764" }, { title: "Wikimedia Commons: Treinstel type Mat'64 station Haarlem.jpg", url: "https://commons.wikimedia.org/wiki/File:Treinstel_type_Mat%2764_station_Haarlem.jpg" }],
  "proc-vehicle-ns-sgm": [{ title: "Wikipedia: Stadsgewestelijk Materieel", url: "https://en.wikipedia.org/wiki/Stadsgewestelijk_Materieel" }],
  "proc-vehicle-ns-slt": [{ title: "Wikipedia: Sprinter Lighttrain", url: "https://en.wikipedia.org/wiki/Sprinter_Lighttrain" }, { title: "Wikimedia Commons: NS2463 -- 't Harde 20180908.jpg", url: "https://commons.wikimedia.org/wiki/File:NS2463_--_%27t_Harde_20180908.jpg" }],
  "proc-vehicle-ns-sng": [{ title: "Wikipedia: Sprinter New Generation", url: "https://en.wikipedia.org/wiki/Sprinter_New_Generation" }, { title: "Wikimedia Commons: Zutphen SNG (CAF) 2710 - Flickr - Rob Dammers (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Zutphen_SNG_(CAF)_2710_-_Flickr_-_Rob_Dammers_(2).jpg" }],
  "proc-vehicle-ns-v250": [{ title: "Wikipedia: AnsaldoBreda V250", url: "https://en.wikipedia.org/wiki/AnsaldoBreda_V250" }, { title: "Wikimedia Commons: TI ETR 700 002 Desenzano 20240406.jpg", url: "https://commons.wikimedia.org/wiki/File:TI_ETR_700_002_Desenzano_20240406.jpg" }],
  "proc-vehicle-ns-virm": [{ title: "Wikipedia: NS VIRM", url: "https://en.wikipedia.org/wiki/NS_VIRM" }, { title: "Wikimedia Commons: Horst-Sevenum IRM 9585 IC 13553 Venlo (32524093940) (2).jpg", url: "https://commons.wikimedia.org/wiki/File:Horst-Sevenum_IRM_9585_IC_13553_Venlo_(32524093940)_(2).jpg" }],
  "proc-vehicle-ratp-mi09": [{ title: "Wikipedia: MI 09", url: "https://en.wikipedia.org/wiki/MI_09" }, { title: "Wikimedia Commons: Ligne de Nanterre a Sartrouville - Viaduc de Nanterre - MI09 - Avril 2012 (4) cropped.jpg", url: "https://commons.wikimedia.org/wiki/File:Ligne_de_Nanterre_a_Sartrouville_-_Viaduc_de_Nanterre_-_MI09_-_Avril_2012_(4)_cropped.jpg" }],
  "proc-vehicle-renfe-141f": [{ title: "Wikimedia Commons: RENFE 141F-2295 FOTO 110.jpg", url: "https://commons.wikimedia.org/wiki/File:RENFE_141F-2295_FOTO_110.jpg" }, { title: "Wikimedia Commons: Museo del Ferrocarril (3664629895).jpg", url: "https://commons.wikimedia.org/wiki/File:Museo_del_Ferrocarril_(3664629895).jpg" }],
  "proc-vehicle-renfe-242f": [{ title: "Wikipedia (de): RENFE-Baureihe 242F", url: "https://de.wikipedia.org/wiki/RENFE-Baureihe_242F" }, { title: "Wikimedia Commons: Museo Ferroviario Delicias - 49785885738.jpg", url: "https://commons.wikimedia.org/wiki/File:Museo_Ferroviario_Delicias_-_49785885738.jpg" }],
  "proc-vehicle-renfe-252": [{ title: "Wikipedia: Renfe Class 252", url: "https://en.wikipedia.org/wiki/Renfe_Class_252" }],
  "proc-vehicle-renfe-269": [{ title: "Wikipedia: Renfe Class 269", url: "https://en.wikipedia.org/wiki/Renfe_Class_269" }],
  "proc-vehicle-renfe-319": [{ title: "Wikipedia: Renfe Class 319", url: "https://en.wikipedia.org/wiki/Renfe_Class_319" }],
  "proc-vehicle-renfe-333": [{ title: "Wikipedia: Renfe Class 333", url: "https://en.wikipedia.org/wiki/Renfe_Class_333" }],
  "proc-vehicle-renfe-354": [{ title: "Wikipedia: Renfe Class 354", url: "https://en.wikipedia.org/wiki/Renfe_Class_354" }],
  "proc-vehicle-renfe-440": [{ title: "Wikipedia (de): Renfe-Baureihe 440", url: "https://de.wikipedia.org/wiki/Renfe-Baureihe_440" }],
  "proc-vehicle-renfe-446": [{ title: "Wikipedia: Renfe Class 446", url: "https://en.wikipedia.org/wiki/Renfe_Class_446" }],
  "proc-vehicle-renfe-592": [{ title: "Wikipedia: Renfe Class 592", url: "https://en.wikipedia.org/wiki/Renfe_Class_592" }],
  "proc-vehicle-renfe-civia": [{ title: "Wikipedia: Civia", url: "https://en.wikipedia.org/wiki/Civia" }],
  "proc-vehicle-renfe-s100": [{ title: "Wikipedia: Renfe Class 100", url: "https://en.wikipedia.org/wiki/Renfe_Class_100" }],
  "proc-vehicle-renfe-s102": [{ title: "Wikipedia: Renfe Class 102", url: "https://en.wikipedia.org/wiki/Renfe_Class_102" }],
  "proc-vehicle-renfe-s103": [{ title: "Wikipedia: Renfe Class 103", url: "https://en.wikipedia.org/wiki/Renfe_Class_103" }],
  "proc-vehicle-renfe-s106": [{ title: "Wikipedia: Talgo AVRIL", url: "https://en.wikipedia.org/wiki/Talgo_AVRIL" }],
  "proc-vehicle-renfe-s120": [{ title: "Wikipedia: Renfe Class 120 / 121", url: "https://en.wikipedia.org/wiki/Renfe_Class_120_/_121" }],
  "proc-vehicle-renfe-s130": [{ title: "Wikipedia: Renfe Class 130", url: "https://en.wikipedia.org/wiki/Renfe_Class_130" }],
  "proc-vehicle-rhb-allegra": [{ title: "Wikipedia: Rhaetian Railway ABe 8/12", url: "https://en.wikipedia.org/wiki/Rhaetian_Railway_ABe_8/12" }, { title: "Wikimedia Commons: RhB ABe 8-12 Allegra in Pontresina.jpg", url: "https://commons.wikimedia.org/wiki/File:RhB_ABe_8-12_Allegra_in_Pontresina.jpg" }],
  "proc-vehicle-rhb-ge443": [{ title: "Wikipedia: Rhaetian Railway Ge 4/4 III", url: "https://en.wikipedia.org/wiki/Rhaetian_Railway_Ge_4/4_III" }, { title: "Wikimedia Commons: RhB Ge 4-4 Nr. 647 \"Grüsch\" in St. Moritz.jpg", url: "https://commons.wikimedia.org/wiki/File:RhB_Ge_4-4_Nr._647_%22Gr%C3%BCsch%22_in_St._Moritz.jpg" }, { title: "Wikimedia Commons: Samedan RhB-647 20210211E277.jpg", url: "https://commons.wikimedia.org/wiki/File:Samedan_RhB-647_20210211E277.jpg" }, { title: "Wikimedia Commons: SBB Historic - FRE SLM 00466 - Bastelbogen Ge 4 4 III.tif", url: "https://commons.wikimedia.org/wiki/File:SBB_Historic_-_FRE_SLM_00466_-_Bastelbogen_Ge_4_4_III.tif" }],
  "proc-vehicle-rhb-ge66": [{ title: "Wikipedia: Rhaetian Railway Ge 6/6 I", url: "https://en.wikipedia.org/wiki/Rhaetian_Railway_Ge_6/6_I" }, { title: "Wikimedia Commons: Ge 6-6 I N° 414 in Untervaz (25.05.2008).jpg", url: "https://commons.wikimedia.org/wiki/File:Ge_6-6_I_N%C2%B0_414_in_Untervaz_(25.05.2008).jpg" }, { title: "Wikimedia Commons: 415, Bergün-Bravuogn, 2014 (04).JPG", url: "https://commons.wikimedia.org/wiki/File:415,_Berg%C3%BCn-Bravuogn,_2014_(04).JPG" }],
  "proc-vehicle-rocket": [{ title: "Wikipedia: Stephenson's Rocket", url: "https://en.wikipedia.org/wiki/Stephenson%27s_Rocket" }, { title: "Wikimedia Commons: Stephenson's Rocket drawing.jpg", url: "https://commons.wikimedia.org/wiki/File:Stephenson%27s_Rocket_drawing.jpg" }],
  "proc-vehicle-sbb-ae66": [{ title: "Wikipedia: SBB Ae 6/6", url: "https://en.wikipedia.org/wiki/SBB_Ae_6/6" }, { title: "Wikimedia Commons: Ae 6-6 Portrait.jpg", url: "https://commons.wikimedia.org/wiki/File:Ae_6-6_Portrait.jpg" }],
  "proc-vehicle-sbb-ae814": [{ title: "Wikipedia: SBB Ae 8/14", url: "https://en.wikipedia.org/wiki/SBB_Ae_8/14" }],
  "proc-vehicle-sbb-ce68": [{ title: "Wikipedia: SBB Ce 6/8 II", url: "https://en.wikipedia.org/wiki/SBB_Ce_6/8_II" }, { title: "Wikimedia Commons: SBB Ce 6-8 II.JPG", url: "https://commons.wikimedia.org/wiki/File:SBB_Ce_6-8_II.JPG" }, { title: "Wikimedia Commons: Elektrolokomotive Ce 6-8 II der Schweizerischen Bundesbahnen pic1.jpg", url: "https://commons.wikimedia.org/wiki/File:Elektrolokomotive_Ce_6-8_II_der_Schweizerischen_Bundesbahnen_pic1.jpg" }],
  "proc-vehicle-sbb-ew4-coach": [{ title: "Wikipedia (de): Einheitswagen (Schweiz, Normalspur)", url: "https://de.wikipedia.org/wiki/Einheitswagen_(Schweiz,_Normalspur)" }],
  "proc-vehicle-sbb-flirt": [{ title: "Wikipedia: Stadler FLIRT", url: "https://en.wikipedia.org/wiki/Stadler_FLIRT" }, { title: "Wikimedia Commons: FLIRT-523-021.jpg", url: "https://commons.wikimedia.org/wiki/File:FLIRT-523-021.jpg" }],
  "proc-vehicle-sbb-fv-dosto": [{ title: "Wikipedia (de): SBB RABe 502", url: "https://de.wikipedia.org/wiki/SBB_RABe_502" }, { title: "Wikimedia Commons: SBB RABDe 502 009.jpg", url: "https://commons.wikimedia.org/wiki/File:SBB_RABDe_502_009.jpg" }],
  "proc-vehicle-sbb-giruno": [{ title: "Wikipedia: Stadler SMILE", url: "https://en.wikipedia.org/wiki/Stadler_SMILE" }, { title: "Wikimedia Commons: EC250 \"Giruno\" on test run.jpg", url: "https://commons.wikimedia.org/wiki/File:EC250_%22Giruno%22_on_test_run.jpg" }],
  "proc-vehicle-sbb-ic2000": [{ title: "Wikipedia: IC 2000", url: "https://en.wikipedia.org/wiki/IC_2000" }, { title: "Wikimedia Commons: IC2000 Zürich - Luzern.jpg", url: "https://commons.wikimedia.org/wiki/File:IC2000_Z%C3%BCrich_-_Luzern.jpg" }],
  "proc-vehicle-sbb-icn": [{ title: "Wikipedia: SBB RABDe 500", url: "https://en.wikipedia.org/wiki/SBB_RABDe_500" }, { title: "Wikimedia Commons: RABDe 500 ICN EMU - 54826117727.jpg", url: "https://commons.wikimedia.org/wiki/File:RABDe_500_ICN_EMU_-_54826117727.jpg" }, { title: "Wikimedia Commons: RABDe ICN 500 001 \"Jean Piaget\"", url: "https://commons.wikimedia.org/wiki/File:RABDe_ICN_500_001_%22Jean_Piaget%22_(16841136881).jpg" }, { title: "Wikimedia Commons: Faltenbalg zwischen 2 SBB-ICN-Wagen (2026)", url: "https://commons.wikimedia.org/wiki/File:Faltenbalg_zwischen_2_SBB-ICN-Wagen_(2026).jpg" }],
  "proc-vehicle-sbb-kiss": [{ title: "Wikipedia: Stadler KISS", url: "https://en.wikipedia.org/wiki/Stadler_KISS" }, { title: "Wikimedia Commons: SŽ 313 018 (53348571407).jpg", url: "https://commons.wikimedia.org/wiki/File:S%C5%BD_313_018_(53348571407).jpg" }],
  "proc-vehicle-sbb-rae-tee": [{ title: "Wikipedia: SBB RAe TEE II", url: "https://en.wikipedia.org/wiki/SBB_RAe_TEE_II" }],
  "proc-vehicle-sbb-re420": [{ title: "Wikipedia: SBB Re 420", url: "https://en.wikipedia.org/wiki/SBB_Re_420" }, { title: "Wikimedia Commons: DSF Re 4 4 II 11173.jpg", url: "https://commons.wikimedia.org/wiki/File:DSF_Re_4_4_II_11173.jpg" }],
  "proc-vehicle-sbb-re460": [{ title: "Wikipedia: SBB Re 460", url: "https://en.wikipedia.org/wiki/SBB_Re_460" }, { title: "Wikimedia Commons: SBB CFF FFS Re 460 014-4 (16486409645).jpg", url: "https://commons.wikimedia.org/wiki/File:SBB_CFF_FFS_Re_460_014-4_(16486409645).jpg" }],
  "proc-vehicle-sbb-re620": [{ title: "Wikipedia: SBB Re 620", url: "https://en.wikipedia.org/wiki/SBB_Re_620" }, { title: "Wikimedia Commons: Re66 11646.jpg", url: "https://commons.wikimedia.org/wiki/File:Re66_11646.jpg" }, { title: "Wikimedia Commons: SBB-Re-6-6-11611.jpg", url: "https://commons.wikimedia.org/wiki/File:SBB-Re-6-6-11611.jpg" }],
  "proc-vehicle-sbb-roter-pfeil": [{ title: "Wikipedia: Red Arrow (Swiss train)", url: "https://en.wikipedia.org/wiki/Red_Arrow_(Swiss_train)" }, { title: "Wikimedia Commons: Churchill-Red-Arrow.JPG", url: "https://commons.wikimedia.org/wiki/File:Churchill-Red-Arrow.JPG" }],
  "proc-vehicle-sncf-141r": [{ title: "Wikipedia: SNCF Class 141R", url: "https://en.wikipedia.org/wiki/SNCF_Class_141R" }, { title: "Wikimedia Commons: 141-R-568-a.jpg", url: "https://commons.wikimedia.org/wiki/File:141-R-568-a.jpg" }],
  "proc-vehicle-sncf-241p": [{ title: "Wikipedia: SNCF Class 241P", url: "https://en.wikipedia.org/wiki/SNCF_Class_241P" }, { title: "Wikimedia Commons: SNCF Class 241 P.jpg", url: "https://commons.wikimedia.org/wiki/File:SNCF_Class_241_P.jpg" }, { title: "Wikimedia Commons: Festival Vapeur 2023 AJECTA-73.jpg", url: "https://commons.wikimedia.org/wiki/File:Festival_Vapeur_2023_AJECTA-73.jpg" }],
  "proc-vehicle-sncf-bb22200": [{ title: "Wikipedia: SNCF Class BB 22200", url: "https://en.wikipedia.org/wiki/SNCF_Class_BB_22200" }, { title: "Wikimedia Commons: BB22394-Antibes.jpg", url: "https://commons.wikimedia.org/wiki/File:BB22394-Antibes.jpg" }],
  "proc-vehicle-sncf-bb27000": [{ title: "Wikipedia: SNCF Class BB 27000", url: "https://en.wikipedia.org/wiki/SNCF_Class_BB_27000" }, { title: "Wikimedia Commons: SNCF 427020 p1.JPG", url: "https://commons.wikimedia.org/wiki/File:SNCF_427020_p1.JPG" }],
  "proc-vehicle-sncf-bb67400": [{ title: "Wikipedia: SNCF Class BB 67400", url: "https://en.wikipedia.org/wiki/SNCF_Class_BB_67400" }, { title: "Wikimedia Commons: BB 67611 et sa livrée Capitole à Daours (80).jpg", url: "https://commons.wikimedia.org/wiki/File:BB_67611_et_sa_livr%C3%A9e_Capitole_%C3%A0_Daours_(80).jpg" }],
  "proc-vehicle-sncf-bb9200": [{ title: "Wikipedia: SNCF Class BB 9200", url: "https://en.wikipedia.org/wiki/SNCF_Class_BB_9200" }],
  "proc-vehicle-sncf-cc40100": [{ title: "Wikipedia: SNCF CC 40100", url: "https://en.wikipedia.org/wiki/SNCF_CC_40100" }, { title: "Wikimedia Commons: Locomotive CC-40110.jpg", url: "https://commons.wikimedia.org/wiki/File:Locomotive_CC-40110.jpg" }],
  "proc-vehicle-sncf-cc6500": [{ title: "Wikipedia: SNCF Class CC 6500", url: "https://en.wikipedia.org/wiki/SNCF_Class_CC_6500" }, { title: "Wikimedia Commons: CC-6572 Mulhouse FRA 001.JPG", url: "https://commons.wikimedia.org/wiki/File:CC-6572_Mulhouse_FRA_001.JPG" }],
  "proc-vehicle-sncf-cc7100": [{ title: "Wikipedia: SNCF Class CC 7100", url: "https://en.wikipedia.org/wiki/SNCF_Class_CC_7100" }, { title: "Wikimedia Commons: SNCF CC 7102 Pk42 Le Mee sur Seine.jpg", url: "https://commons.wikimedia.org/wiki/File:SNCF_CC_7102_Pk42_Le_Mee_sur_Seine.jpg" }],
  "proc-vehicle-sncf-cc72000": [{ title: "Wikipedia: SNCF Class CC 72000", url: "https://en.wikipedia.org/wiki/SNCF_Class_CC_72000" }, { title: "Wikimedia Commons: Longueau-ftdurail2013-cc 72084.JPG", url: "https://commons.wikimedia.org/wiki/File:Longueau-ftdurail2013-cc_72084.JPG" }],
  "proc-vehicle-sncf-corail-coach": [{ title: "Wikipedia: Corail", url: "https://en.wikipedia.org/wiki/Corail" }],
  "proc-vehicle-sncf-grand-confort": [{ title: "Wikipedia: Voiture Grand Confort", url: "https://fr.wikipedia.org/wiki/Voiture_Grand_Confort" }, { title: "Wikimedia Commons: Voiture Grand Confort", url: "https://commons.wikimedia.org/wiki/Category:Voiture_Grand_Confort" }],
  "proc-vehicle-sncf-regio2n": [{ title: "Wikipedia: Regio 2N", url: "https://en.wikipedia.org/wiki/Regio_2N" }, { title: "Wikimedia Commons: Regio2N 003XL en gare de Longueau.jpg", url: "https://commons.wikimedia.org/wiki/File:Regio2N_003XL_en_gare_de_Longueau.jpg" }],
  "proc-vehicle-sncf-regiolis": [{ title: "Wikipedia: Régiolis", url: "https://en.wikipedia.org/wiki/R%C3%A9giolis" }, { title: "Wikimedia Commons: B84549 à Montreuil-Bellay (2) par Cramos.JPG", url: "https://commons.wikimedia.org/wiki/File:B84549_%C3%A0_Montreuil-Bellay_(2)_par_Cramos.JPG" }],
  "proc-vehicle-sncf-tgv-m": [{ title: "Wikipedia: Avelia Horizon", url: "https://en.wikipedia.org/wiki/Avelia_Horizon" }, { title: "Wikimedia Commons: TGM M à gare de Lyon (3) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:TGM_M_%C3%A0_gare_de_Lyon_(3)_(cropped).jpg" }, { title: "Wikimedia Commons: TGV-M 1402 in Tournai - nose", url: "https://commons.wikimedia.org/wiki/File:TGV-M_1402_in_Tournai_-_nose_(55145447085).jpg" }],
  "proc-vehicle-sncf-x3800": [{ title: "Wikipedia: SNCF Class X 3800", url: "https://en.wikipedia.org/wiki/SNCF_Class_X_3800" }, { title: "Wikimedia Commons: Mine museum diesel locomotive autorail Picasso X4042 at Petite-Rosselle pic-005.JPG", url: "https://commons.wikimedia.org/wiki/File:Mine_museum_diesel_locomotive_autorail_Picasso_X4042_at_Petite-Rosselle_pic-005.JPG" }],
  "proc-vehicle-sncf-x73500": [{ title: "Wikipedia: A TER", url: "https://en.wikipedia.org/wiki/A_TER" }, { title: "Wikimedia Commons: Moreuil - X73595 en gare.jpg", url: "https://commons.wikimedia.org/wiki/File:Moreuil_-_X73595_en_gare.jpg" }],
  "proc-vehicle-sncf-z20500": [{ title: "Wikipedia: SNCF Class Z 20500", url: "https://en.wikipedia.org/wiki/SNCF_Class_Z_20500" }, { title: "Wikimedia Commons: Z 20500 IDF Mobilités Ligne P.jpg", url: "https://commons.wikimedia.org/wiki/File:Z_20500_IDF_Mobilit%C3%A9s_Ligne_P.jpg" }],
  "proc-vehicle-talgo-iii": [{ title: "Wikipedia: Talgo", url: "https://en.wikipedia.org/wiki/Talgo" }],
  "proc-vehicle-cd-640": [{ title: "Wikipedia (cs): RegioPanter", url: "https://cs.wikipedia.org/wiki/RegioPanter" }, { title: "Wikimedia Commons: Blansko (DSC00283).jpg", url: "https://commons.wikimedia.org/wiki/File:Blansko_(DSC00283).jpg" }, { title: "Wikimedia Commons: Skoda 7Ev CD 640 005 Innotrans 2014.JPG", url: "https://commons.wikimedia.org/wiki/File:%C5%A0koda_7Ev_CD_640_005_Innotrans_2014.JPG" }, { title: "Wikimedia Commons: 640.008 Hodonin.jpg", url: "https://commons.wikimedia.org/wiki/File:640.008_Hodon%C3%ADn.jpg" }, { title: "Wikipedia (cs): InterPanter", url: "https://cs.wikipedia.org/wiki/InterPanter" }, { title: "Wikimedia Commons: Brno - viadukt pres Svratku s Regiopanterem.jpg", url: "https://commons.wikimedia.org/wiki/File:Brno_-_viadukt_p%C5%99es_Svratku_s_Regiopanterem.jpg" }, { title: "Wikimedia Commons: InterPanter 660 002-7 Brno.jpg", url: "https://commons.wikimedia.org/wiki/File:InterPanter_660_002-7_Brno.jpg" }, { title: "Wikimedia Commons: Blansko (DSC00552).jpg", url: "https://commons.wikimedia.org/wiki/File:Blansko_(DSC00552).jpg" }, { title: "Wikimedia Commons: CD Class 641 in Adamov.JPG", url: "https://commons.wikimedia.org/wiki/File:%C4%8CD_Class_641_in_Adamov.JPG" }, { title: "Wikimedia Commons: Two coupled RegioPanters in Vranovice.jpg", url: "https://commons.wikimedia.org/wiki/File:Two_coupled_RegioPanters_in_Vranovice.jpg" }],
  "proc-vehicle-obb-1144": [{ title: "Wikipedia (de): ÖBB 1044", url: "https://de.wikipedia.org/wiki/%C3%96BB_1044" }, { title: "Wikimedia Commons: ÖBB 1044.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1044.jpg" }, { title: "Wikimedia Commons: 2017-10-12 (288) ÖBB 1144 259-9 at Wiener Neustadt Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:2017-10-12_(288)_%C3%96BB_1144_259-9_at_Wiener_Neustadt_Hauptbahnhof.jpg" }, { title: "Wikimedia Commons: ÖBB 1144 268 Wien Stadlau.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1144_268_Wien_Stadlau.jpg" }, { title: "Wikimedia Commons: ÖBB 1144 092 in Graz Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1144_092_in_Graz_Hauptbahnhof.jpg" }, { title: "Wikimedia Commons: 30.07.85 Munchen Hbf ÖBB 1044.20", url: "https://commons.wikimedia.org/wiki/File:30.07.85_Munchen_Hbf_%C3%96BB_1044.20_(12488955244).jpg" }, { title: "Wikimedia Commons: ÖBB 1144 040 in Don Bosco.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1144_040_in_Don_Bosco.jpg" }],
  "proc-vehicle-obb-4744": [{ title: "Wikipedia (de): OBB 4744", url: "https://de.wikipedia.org/wiki/%C3%96BB_4744" }, { title: "Wikipedia: Siemens Desiro ML", url: "https://en.wikipedia.org/wiki/Siemens_Desiro_ML" }, { title: "Wikimedia Commons: Eisenbahn O BB 4744 065-5.jpg", url: "https://commons.wikimedia.org/wiki/File:Eisenbahn_%C3%96_BB_4744_065-5.jpg" }, { title: "Wikimedia Commons: OBB 4744 053.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4744_053.jpg" }, { title: "Wikimedia Commons: Class 4744 Desiro EMU.jpg", url: "https://commons.wikimedia.org/wiki/File:Class_4744_Desiro_EMU.jpg" }],
  "proc-vehicle-obb-4024": [
    { title: "Wikipedia (de): OBB 4023/4024/4124", url: "https://de.wikipedia.org/wiki/%C3%96BB_4023/4024/4124" },
    { title: "Wikipedia: Bombardier Talent", url: "https://en.wikipedia.org/wiki/Bombardier_Talent" },
    { title: "Wikimedia Commons: Bombardier Talent im Ennstal.jpg", url: "https://commons.wikimedia.org/wiki/File:Bombardier_Talent_im_Ennstal.jpg" },
    { title: "Wikimedia Commons: Judenburg, OBB 4024 103-6 (Donaustadt), 0366.JPG", url: "https://commons.wikimedia.org/wiki/File:Austria_(%C3%96sterreich),_Judenburg._A-%C3%96BB_BDET_93_81_4024_103-6_(Donaustadt),_0366.JPG" },
    { title: "Wikimedia Commons: Judenburg, OBB 4024 103-6 (Donaustadt), 0367.JPG", url: "https://commons.wikimedia.org/wiki/File:Austria_(%C3%96sterreich),_Judenburg._A-%C3%96BB_BDET_93_81_4024_103-6_(Donaustadt),_0367.JPG" },
    { title: "Wikimedia Commons: Judenburg, OBB 4024 103-6 (Donaustadt), 0368.JPG", url: "https://commons.wikimedia.org/wiki/File:Austria_(%C3%96sterreich),_Judenburg._A-%C3%96BB_BDET_93_81_4024_103-6_(Donaustadt),_0368.JPG" },
    { title: "Wikimedia Commons: Judenburg, OBB 4024 103-6 (Donaustadt), 0370.JPG", url: "https://commons.wikimedia.org/wiki/File:Austria_(%C3%96sterreich),_Judenburg._A-%C3%96BB_BDET_93_81_4024_103-6_(Donaustadt),_0370.JPG" },
    { title: "Wikimedia Commons: 20240413 OeBB 4024062.jpg", url: "https://commons.wikimedia.org/wiki/File:20240413_OeBB_4024062.jpg" },
    { title: "Wikimedia Commons: Bahnhof Wien Hernals 2024 3.jpg", url: "https://commons.wikimedia.org/wiki/File:Bahnhof_Wien_Hernals_2024_3.jpg" },
    { title: "Wikimedia Commons: OBB 4024 039 in Graz Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4024_039_in_Graz_Hauptbahnhof.jpg" },
    { title: "Wikimedia Commons: OBB 4024-076 near Seefeld in Tirol.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4024-076_near_Seefeld_in_Tirol,_Mittenwaldbahn,_20.02.2017.jpg" },
    { title: "Wikimedia Commons: OBB 4024-006, Trattenbach.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4024-006,_Trattenbach,_23.09.2016.jpg" },
    { title: "Wikimedia Commons: 4124 013 Cityjet Goe.jpg", url: "https://commons.wikimedia.org/wiki/File:4124_013_Cityjet_Goe.jpg" },
    { title: "Wikimedia Commons: MAV 425 002 Hegyeshalom.jpg", url: "https://commons.wikimedia.org/wiki/File:M%C3%81V_425_002_Hegyeshalom_vas%C3%BAt%C3%A1llom%C3%A1s_9200.jpg" },
  ],
  "proc-vehicle-obb-railjet": [{ title: "Wikipedia: Railjet", url: "https://en.wikipedia.org/wiki/Railjet" }, { title: "Wikipedia (de): Railjet 1. Generation", url: "https://de.wikipedia.org/wiki/Railjet_1._Generation" }, { title: "Wikimedia Commons: RJ 596 near Pfarrwerfen, 13.12.2016.jpg", url: "https://commons.wikimedia.org/wiki/File:RJ_596_near_Pfarrwerfen,_13.12.2016.jpg" }, { title: "Wikimedia Commons: 8090 727 RJ Guntramsdorf.jpg", url: "https://commons.wikimedia.org/wiki/File:8090_727_RJ_Guntramsdorf.jpg" }, { title: "Wikimedia Commons: Class A - Afmpz 80-90 control car - 80-90.721 arriving in Landeck.jpg", url: "https://commons.wikimedia.org/wiki/File:Class_A_-_Afmpz_80-90_control_car_-_80-90.721_arriving_in_Landeck.jpg" }, { title: "Wikimedia Commons: L03 088 Bf Wien Hbf, 80-90 728.jpg", url: "https://commons.wikimedia.org/wiki/File:L03_088_Bf_Wien_Hbf,_80-90_728.jpg" }, { title: "Wikimedia Commons: 2018-06-15 (102) OBB Railjet 73 81 22-90 553-7 Bmpz at train station St. Valentin, Austria.jpg", url: "https://commons.wikimedia.org/wiki/File:2018-06-15_(102)_%C3%96BB_Railjet_73_81_22-90_553-7_Bmpz_at_train_station_St._Valentin,_Austria.jpg" }, { title: "Wikimedia Commons: Railjet bei Marchtrenk.jpg", url: "https://commons.wikimedia.org/wiki/File:Railjet_bei_Marchtrenk.jpg" }, { title: "Wikimedia Commons: 9 CD Afmpz890 73 54 80-91 005-9 Graz Hbf 030316.jpg", url: "https://commons.wikimedia.org/wiki/File:9_CD_Afmpz890_73_54_80-91_005-9_Graz_Hbf_030316.jpg" }, { title: "Wikimedia Commons: CD-RJ als EC 73.jpg", url: "https://commons.wikimedia.org/wiki/File:CD-RJ_als_EC_73.jpg" }],
  "proc-vehicle-obb-5022": [
    { title: "Wikipedia (de): OBB 5022", url: "https://de.wikipedia.org/wiki/%C3%96BB_5022" },
    { title: "Wikipedia: Siemens Desiro Classic", url: "https://en.wikipedia.org/wiki/Siemens_Desiro_Classic" },
    { title: "Wikimedia Commons: 5022007 graz.jpg", url: "https://commons.wikimedia.org/wiki/File:5022007_graz.jpg" },
    { title: "Wikimedia Commons: Uebersbach Thermenbahn Bhf Ausfahrt.JPG", url: "https://commons.wikimedia.org/wiki/File:%C3%9Cbersbach_Thermenbahn_Bhf_Ausfahrt.JPG" },
    { title: "Wikimedia Commons: OBB 5022 051 in Pachern.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_5022_051_in_Pachern.jpg" },
    { title: "Wikimedia Commons: OBB 5022 045 in Graz Ostbahnhof-Messe.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_5022_045_in_Graz_Ostbahnhof-Messe.jpg" },
    { title: "Wikimedia Commons: J35 682 Bf Graz Hbf, 5022 056.jpg", url: "https://commons.wikimedia.org/wiki/File:J35_682_Bf_Graz_Hbf,_5022_056.jpg" },
  ],
  "proc-vehicle-obb-4010": [{ title: "Wikipedia (de): ÖBB 4010", url: "https://de.wikipedia.org/wiki/%C3%96BB_4010" }, { title: "Wikimedia Commons: 4010027 wien west.jpg", url: "https://commons.wikimedia.org/wiki/File:4010027_wien_west.jpg" }, { title: "Wikimedia Commons: K00 001 Bf Salzburg Hbf, 4010 008.jpg", url: "https://commons.wikimedia.org/wiki/File:K00_001_Bf_Salzburg_Hbf,_4010_008.jpg" }, { title: "Wikimedia Commons: K00 002 Bf Salzburg Hbf, 6010 008.jpg", url: "https://commons.wikimedia.org/wiki/File:K00_002_Bf_Salzburg_Hbf,_6010_008.jpg" }, { title: "Wikimedia Commons: ÖBB 4010 021 selzthal 1993-02-20.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_4010_021_selzthal_1993-02-20.jpg" }, { title: "Wikimedia Commons: Leoben Hbf 4010 002.jpg", url: "https://commons.wikimedia.org/wiki/File:Leoben_Hbf_4010_002.jpg" }],
  "proc-vehicle-cd-841": [{ title: "Wikipedia: CD Class 840 and 841", url: "https://en.wikipedia.org/wiki/%C4%8CD_Class_840_and_841" }, { title: "Wikimedia Commons: 840 010 Tanvald 1.jpg", url: "https://commons.wikimedia.org/wiki/File:840_010_Tanvald_1.jpg" }, { title: "Wikimedia Commons: Ceska Trebova, motorak 841 (05).jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8Cesk%C3%A1_T%C5%99ebov%C3%A1,_motor%C3%A1k_841_(05).jpg" }, { title: "Wikimedia Commons: 20240210 Ceske drahy 841005.jpg", url: "https://commons.wikimedia.org/wiki/File:20240210_%C4%8Cesk%C3%A9_dr%C3%A1hy_841005.jpg" }, { title: "Wikimedia Commons: RS1 841 216 31. 10. 2023.jpg", url: "https://commons.wikimedia.org/wiki/File:RS1_841_216_31._10._2023.jpg" }],
  "proc-vehicle-obb-5047": [{ title: "Wikipedia (de): OBB 5047", url: "https://de.wikipedia.org/wiki/%C3%96BB_5047" }, { title: "Wikimedia Commons: OBB 5047-011 Gross Schweinbarth 2016-11-04.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_5047-011_Gro%C3%9F_Schweinbarth_2016-11-04.jpg" }, { title: "Wikimedia Commons: OBB 5047001 Kienberg.jpg", url: "https://commons.wikimedia.org/wiki/File:OBB_5047001_Kienberg.jpg" }, { title: "Wikimedia Commons: Austria 5047 hermagor.jpg", url: "https://commons.wikimedia.org/wiki/File:Austria_5047_hermagor.jpg" }, { title: "Wikimedia Commons: OBB Class 5047 in Vienna Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_Class_5047_in_Vienna_Hauptbahnhof.jpg" }, { title: "Wikimedia Commons: OBB 5047 001.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_5047_001.jpg" }, { title: "Wikimedia Commons: 2018-03-01 (702) OBB 5047 001-2 at Bahnhof Poechlarn.jpg", url: "https://commons.wikimedia.org/wiki/File:2018-03-01_(702)_%C3%96BB_5047_001-2_at_Bahnhof_P%C3%B6chlarn.jpg" }, { title: "Wikimedia Commons: 2018-04-12 (205) OBB 5047 012-9 at Bahnhof Krems an der Donau.jpg", url: "https://commons.wikimedia.org/wiki/File:2018-04-12_(205)_%C3%96BB_5047_012-9_at_Bahnhof_Krems_an_der_Donau.jpg" }],
  "proc-vehicle-westbahn-kiss": [{ title: "Wikipedia (de): Stadler KISS", url: "https://de.wikipedia.org/wiki/Stadler_KISS" }, { title: "Wikipedia: WESTbahn", url: "https://en.wikipedia.org/wiki/WESTbahn" }, { title: "Wikimedia Commons: WESTbahn 4010 008 Melk.jpg", url: "https://commons.wikimedia.org/wiki/File:WESTbahn_4010_008_Melk.jpg" }, { title: "Wikimedia Commons: LR24 KISS WESTBahn Stuttgart Hbf.jpg", url: "https://commons.wikimedia.org/wiki/File:LR24_KISS_WESTBahn_Stuttgart_Hbf.jpg" }, { title: "Wikimedia Commons: WESTbahn 4010 003-0, Wien Westbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:WESTbahn_4010_003-0,_Wien_Westbahnhof.jpg" }, { title: "Wikimedia Commons: 20250519 Westbahn 4010023.jpg", url: "https://commons.wikimedia.org/wiki/File:20250519_Westbahn_4010023.jpg" }, { title: "Wikimedia Commons: 2017-09-12 (223) WESTbahn 4110 at Hauptbahnhof St. Pölten, Austria.jpg", url: "https://commons.wikimedia.org/wiki/File:2017-09-12_(223)_WESTbahn_4110_at_Hauptbahnhof_St._P%C3%B6lten,_Austria.jpg" }, { title: "Wikimedia Commons: Stadler Kiss2 Westbahn Nr 116 Dresden Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:Stadler_Kiss2_Westbahn_Nr_116_Dresden_Hauptbahnhof.jpg" }, { title: "Wikimedia Commons: Westbahn Stadler Kiss bei Starkregen.jpg", url: "https://commons.wikimedia.org/wiki/File:Westbahn_Stadler_Kiss_bei_Starkregen.jpg" }],
  "proc-vehicle-leo-express-480": [{ title: "Wikipedia (cs): LEO Express", url: "https://cs.wikipedia.org/wiki/LEO_Express" }, { title: "Wikipedia (de): Stadler FLIRT", url: "https://de.wikipedia.org/wiki/Stadler_FLIRT" }, { title: "Railway Gazette: First Leo Express train handed over", url: "https://www.railwaygazette.com/passenger/first-leo-express-train-handed-over/36652.article" }, { title: "Wikimedia Commons: 480 001 Cerhenice1.jpg", url: "https://commons.wikimedia.org/wiki/File:480_001_Cerhenice1.jpg" }, { title: "Wikimedia Commons: 480 001 Cerhenice2.jpg", url: "https://commons.wikimedia.org/wiki/File:480_001_Cerhenice2.jpg" }, { title: "Wikimedia Commons: 480 001 Cerhenice3.jpg", url: "https://commons.wikimedia.org/wiki/File:480_001_Cerhenice3.jpg" }, { title: "Wikimedia Commons: Praha, hlavní nádraží, Leo Express (4).jpg", url: "https://commons.wikimedia.org/wiki/File:Praha,_hlavn%C3%AD_n%C3%A1dra%C5%BE%C3%AD,_Leo_Express_(4).jpg" }],
  "proc-vehicle-obb-1142": [{ title: "Wikipedia (de): ÖBB 1042", url: "https://de.wikipedia.org/wiki/%C3%96BB_1042" }, { title: "Wikimedia Commons: ÖBB 1142 668 in Graz Hauptbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1142_668_in_Graz_Hauptbahnhof.jpg" }, { title: "Wikimedia Commons: ÖBB 1142.621-0, Hauptbahnhof Passau.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1142.621-0,_Hauptbahnhof_Passau.jpg" }, { title: "Wikimedia Commons: Tfz 1142 694 080502.jpg", url: "https://commons.wikimedia.org/wiki/File:Tfz_1142_694_080502.jpg" }, { title: "Wikimedia Commons: 1142602 selzthal.jpg", url: "https://commons.wikimedia.org/wiki/File:1142602_selzthal.jpg" }, { title: "Wikimedia Commons: ÖBB 1142 679 bei der Lagergasse.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1142_679_bei_der_Lagergasse.jpg" }, { title: "Wikimedia Commons: 14.02.92 Leoben Hbf 1042.517 (6755429947).jpg", url: "https://commons.wikimedia.org/wiki/File:14.02.92_Leoben_Hbf_1042.517_(6755429947).jpg" }, { title: "Wikimedia Commons: StB 1142.jpg", url: "https://commons.wikimedia.org/wiki/File:StB_1142.jpg" }, { title: "Wikimedia Commons: 1142 579 im September 2023 in Wien Westbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:1142_579_im_September_2023_in_Wien_Westbahnhof.jpg" }],
  "proc-vehicle-cd-cargo-744": [{ title: "Wikipedia (cs): Lokomotiva 744.1", url: "https://cs.wikipedia.org/wiki/Lokomotiva_744.1" }, { title: "CZ LOKO: EffiShunter 1000", url: "https://www.czloko.cz/produkty/lokomotivy/effishunter-1000.htm" }, { title: "Wikimedia Commons: 744 111-6 Smrčná (3) (cropped).jpg", url: "https://commons.wikimedia.org/wiki/File:744_111-6_Smr%C4%8Dn%C3%A1_(3)_(cropped).jpg" }, { title: "Wikimedia Commons: Rail Business Days 2022, lokomotiva 744.1 ČD Cargo.jpg", url: "https://commons.wikimedia.org/wiki/File:Rail_Business_Days_2022,_lokomotiva_744.1_%C4%8CD_Cargo.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.01.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.01.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.03.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.03.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.04.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.04.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.06.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.06.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.11.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.11.jpg" }, { title: "Wikimedia Commons: CZ Cargo 744 113 - 2 a 744 110 - 8 obr.12.jpg", url: "https://commons.wikimedia.org/wiki/File:CZ_Cargo_744_113_-_2_a_744_110_-_8_obr.12.jpg" }, { title: "Wikimedia Commons: Nové lokomotivy LOKO - ČD Cargo 04.jpg", url: "https://commons.wikimedia.org/wiki/File:Nov%C3%A9_lokomotivy_LOKO_-_%C4%8CD_Cargo_04.jpg" }, { title: "Wikimedia Commons: InnoTrans 2016 (159) Travelarz.JPG", url: "https://commons.wikimedia.org/wiki/File:InnoTrans_2016_(159)_Travelarz.JPG" }, { title: "Wikimedia Commons: Czech Raildays 2017 – 05.jpg", url: "https://commons.wikimedia.org/wiki/File:Czech_Raildays_2017_%E2%80%93_05.jpg" }],
  "proc-vehicle-cd-750": [{ title: "Wikipedia (cs): Lokomotiva 753.7", url: "https://cs.wikipedia.org/wiki/Lokomotiva_753.7" }, { title: "Atlas lokomotiv: 753.7", url: "https://www.atlaslokomotiv.net/loko-7537.html" }, { title: "Wikimedia Commons: 753 777 CZ-CDC Chalupki.jpg", url: "https://commons.wikimedia.org/wiki/File:753_777_CZ-CDC_Chalupki.jpg" }, { title: "Wikimedia Commons: CD 753 778 Liberec.jpg", url: "https://commons.wikimedia.org/wiki/File:CD_753_778_Liberec.jpg" }, { title: "Wikimedia Commons: Dieselová lokomotiva 753.762-4 - Liberec.JPG", url: "https://commons.wikimedia.org/wiki/File:Dieselov%C3%A1_lokomotiva_753.762-4_-_Liberec.JPG" }, { title: "Wikimedia Commons: Hostivice, lokomotiva 753-759 ČD Cargo.JPG", url: "https://commons.wikimedia.org/wiki/File:Hostivice%2C_lokomotiva_753-759_%C4%8CD_Cargo.JPG" }, { title: "Wikimedia Commons: ČDC 753752 NovyBor.jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8CDC_753752_NovyBor.jpg" }],
  "proc-vehicle-obb-2043": [{ title: "Wikipedia (de): ÖBB 2043", url: "https://de.wikipedia.org/wiki/%C3%96BB_2043" }, { title: "Wikimedia Commons: ÖBB 2043.54 Waldviertel.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_2043.54_Waldviertel.jpg" }, { title: "Wikimedia Commons: OBB 2043 70.JPG", url: "https://commons.wikimedia.org/wiki/File:OBB_2043_70.JPG" }, { title: "Wikimedia Commons: Diesel locomotive ÖBB 2043 at Eisenbahnmuseum Strasshof file 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Diesel_locomotive_%C3%96BB_2043_at_Eisenbahnmuseum_Strasshof_file_01.jpg" }, { title: "Wikimedia Commons: 2043 005 Kritzendorf.jpg", url: "https://commons.wikimedia.org/wiki/File:2043_005_Kritzendorf.jpg" }, { title: "Wikimedia Commons: Br 2043-Lokomotiven in Wels.jpg", url: "https://commons.wikimedia.org/wiki/File:Br_2043-Lokomotiven_in_Wels.jpg" }, { title: "Wikimedia Commons: ÖBB 2043 005 in Kötschach-Mauthen.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_2043_005_in_K%C3%B6tschach-Mauthen.jpg" }, { title: "Wikimedia Commons: Lok 2043-5.jpg", url: "https://commons.wikimedia.org/wiki/File:Lok_2043-5.jpg" }, { title: "Wikimedia Commons: Lok 2043-5-4.jpg", url: "https://commons.wikimedia.org/wiki/File:Lok_2043-5-4.jpg" }],
  "proc-vehicle-obb-nightjet": [
    { title: "Wikipedia (de): Nightjet", url: "https://de.wikipedia.org/wiki/Nightjet" },
    { title: "Wikipedia: Nightjet", url: "https://en.wikipedia.org/wiki/Nightjet" },
    { title: "Wikimedia Commons: 20260601 ÖBB DANI 8091721 Wbf side view.jpg", url: "https://commons.wikimedia.org/wiki/File:20260601_%C3%96BB_DANI_8091721_Wbf_side_view.jpg" },
    { title: "Wikimedia Commons: Steuerwagen Siemens Viaggio Next Level ÖBB nightjet 2023-12 - 03.jpg", url: "https://commons.wikimedia.org/wiki/File:Steuerwagen_Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_2023-12_-_03.jpg" },
    { title: "Wikimedia Commons: Siemens Viaggio Next Level ÖBB nightjet unit 13 at Hamburg Hbf 2023-12 - 46.jpg", url: "https://commons.wikimedia.org/wiki/File:Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_unit_13_at_Hamburg_Hbf_2023-12_-_46.jpg" },
    { title: "Wikimedia Commons: Exterior of the seated coaches of Siemens Viaggio Next Level ÖBB nightjet 2023-12 - 04.jpg", url: "https://commons.wikimedia.org/wiki/File:Exterior_of_the_seated_coaches_of_Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_2023-12_-_04.jpg" },
    { title: "Wikimedia Commons: Siemens Viaggio Next Level ÖBB nightjet 2023-12 - 05.jpg", url: "https://commons.wikimedia.org/wiki/File:Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_2023-12_-_05.jpg" },
    { title: "Wikimedia Commons: Couchette and mini cabin coach of Siemens Viaggio Next Level ÖBB nightjet 2023-12 - 07.jpg", url: "https://commons.wikimedia.org/wiki/File:Couchette_and_mini_cabin_coach_of_Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_2023-12_-_07.jpg" },
    { title: "Wikimedia Commons: Mini cabin coach of Siemens Viaggio Next Level ÖBB nightjet 2023-12 - 06.jpg", url: "https://commons.wikimedia.org/wiki/File:Mini_cabin_coach_of_Siemens_Viaggio_Next_Level_%C3%96BB_nightjet_2023-12_-_06.jpg" },
    { title: "Wikimedia Commons: NJ2 Schlafwagen WLAmz, Ende.jpg", url: "https://commons.wikimedia.org/wiki/File:NJ2_Schlafwagen_WLAmz,_Ende.jpg" },
  ],
  "proc-vehicle-cd-comfortjet": [
    { title: "Wikipedia: ComfortJet", url: "https://en.wikipedia.org/wiki/ComfortJet" },
    { title: "Wikipedia (cs): ComfortJet", url: "https://cs.wikipedia.org/wiki/ComfortJet" },
    { title: "Wikipedia (de): ComfortJet", url: "https://de.wikipedia.org/wiki/ComfortJet" },
    { title: "Wikimedia Commons: Afmpz880 Sedlec.jpg", url: "https://commons.wikimedia.org/wiki/File:Afmpz880_Sedlec.jpg" },
    { title: "Wikimedia Commons: CD ComfortJet control car, Decin hl.n.jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8CD_ComfortJet_control_car,_D%C4%9B%C4%8D%C3%ADn_hl.n.jpg" },
    { title: "Wikimedia Commons: CD ComfortJet coach, Decin hl.n.jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8CD_ComfortJet_coach,_D%C4%9B%C4%8D%C3%ADn_hl.n.jpg" },
    { title: "Wikimedia Commons: L04 873 Innotrans 2024, Steuerwagen 80-90 019.jpg", url: "https://commons.wikimedia.org/wiki/File:L04_873_Innotrans_2024,_Steuerwagen_80-90_019.jpg" },
    { title: "Wikimedia Commons: InnoTrans 2024, Berlin (P1200424).jpg", url: "https://commons.wikimedia.org/wiki/File:InnoTrans_2024,_Berlin_(P1200424).jpg" },
  ],
  "proc-vehicle-obb-1189": [{ title: "Wikipedia (de): BBÖ 1100", url: "https://de.wikipedia.org/wiki/BB%C3%96_1100" }, { title: "Wikimedia Commons: 1100102petrzalka1998a.jpg", url: "https://commons.wikimedia.org/wiki/File:1100102petrzalka1998a.jpg" }, { title: "Wikimedia Commons: 110002petrzalka1998b.jpg", url: "https://commons.wikimedia.org/wiki/File:110002petrzalka1998b.jpg" }, { title: "Wikimedia Commons: 1189 09 2012 Ampflwang.JPG", url: "https://commons.wikimedia.org/wiki/File:1189_09_2012_Ampflwang.JPG" }, { title: "Wikimedia Commons: 1189.09 Ampflwang 2013.jpg", url: "https://commons.wikimedia.org/wiki/File:1189.09_Ampflwang_2013.jpg" }, { title: "Wikimedia Commons: ÖBB Baureihe 1189.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_Baureihe_1189.jpg" }, { title: "Wikimedia Commons: SBB Historic - E 89 002 in Zurich (1947)", url: "https://commons.wikimedia.org/wiki/File:SBB_Historic_-_F_108_01_03102_-_In_der_Werkstaette_Zuerich_revidierte_Krokodillokomotive_E_89_002_der_oesterreichischen_Bundesbahnen_oeBB.tif" }],
  "proc-vehicle-bbo-214": [
    { title: "Wikipedia (de): BBÖ 214", url: "https://de.wikipedia.org/wiki/BB%C3%96_214" },
    { title: "Wikimedia Commons: Strasshof 2007 12.10.jpg", url: "https://commons.wikimedia.org/wiki/File:Strasshof_2007_12.10.jpg" },
    { title: "Wikimedia Commons: Oebb1210.jpg", url: "https://commons.wikimedia.org/wiki/File:Oebb1210.jpg" },
    { title: "Wikimedia Commons: ÖBB 12.10 Wien 1980.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_12.10_Wien_1980.jpg" },
    { title: "Wikimedia Commons: 006b 12.10 TMW 09.12.20.jpg", url: "https://commons.wikimedia.org/wiki/File:006b_12.10_TMW_09.12.20.jpg" },
    { title: "Wikimedia Commons: CFR 142.050 Werkfoto.jpg", url: "https://commons.wikimedia.org/wiki/File:CFR_142.050_Werkfoto.jpg" },
  ],
  "proc-vehicle-regiojet-astra-coach": [
    { title: "Wikipedia (cs): RegioJet", url: "https://cs.wikipedia.org/wiki/RegioJet" },
    { title: "Wikimedia Commons: Bmpz Astra Regiojet", url: "https://commons.wikimedia.org/wiki/Category:Bmpz_Astra_Regiojet" },
    { title: "Railvolution: RegioJet's first ASTRA-built carriage on test in Faurei", url: "https://www.railvolution.net/news/regiojet-s-first-astra-built-carriage-on-test-in-faurei" },
  ],
  "proc-vehicle-obb-cityshuttle-dd": [
    { title: "Wikipedia (de): OBB Nahverkehrs-Doppelstockwagen", url: "https://de.wikipedia.org/wiki/%C3%96BB_Nahverkehrs-Doppelstockwagen" },
    { title: "Wikimedia Commons: 2018-07-14 AT Wien 12 Meidling, Wien Meidling, OBB 86-33 102-3 (49104473828).jpg", url: "https://commons.wikimedia.org/wiki/File:2018-07-14_AT_Wien_12_Meidling,_Wien_Meidling,_%C3%96BB_86-33_102-3_(49104473828).jpg" },
    { title: "Wikimedia Commons: Cityjet-Dosto neben Wiesel-Dosto.jpg", url: "https://commons.wikimedia.org/wiki/File:Cityjet-Dosto_neben_Wiesel-Dosto.jpg" },
    { title: "Wikimedia Commons: OBB 8633 beim Ostbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_8633_beim_Ostbahnhof.jpg" },
    { title: "Wikimedia Commons: REX 2116 in Gmund NO.JPG", url: "https://commons.wikimedia.org/wiki/File:REX_2116_in_Gm%C3%BCnd_N%C3%96.JPG" },
    { title: "Wikimedia Commons: 2018-07-14 AT Wien 12 Meidling, Wien Meidling, OBB 86-33 031-4 (49108847991).jpg", url: "https://commons.wikimedia.org/wiki/File:2018-07-14_AT_Wien_12_Meidling,_Wien_Meidling,_%C3%96BB_86-33_031-4_(49108847991).jpg" },
    { title: "Wikimedia Commons: OBB 26-33.203 'OBB'.JPG", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_26-33.203_%22%C3%96BB%22.JPG" },
    { title: "Wikimedia Commons: 2018-03-01 (421) OBB 50 81 86-33 033-0 at Bahnhof Krems an der Donau.jpg", url: "https://commons.wikimedia.org/wiki/File:2018-03-01_(421)_%C3%96BB_50_81_86-33_033-0_at_Bahnhof_Krems_an_der_Donau.jpg" },
    { title: "Wikimedia Commons: OBB 8633 116 in Wien Westbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_8633_116_in_Wien_Westbahnhof.jpg" },
    { title: "Wikimedia Commons: OBB 8633 113 in Peggau.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_8633_113_in_Peggau.jpg" },
    { title: "Wikimedia Commons: Wiesel 5914.JPG", url: "https://commons.wikimedia.org/wiki/File:Wiesel_5914.JPG" },
  ],
  "proc-vehicle-obb-2016": [{ title: "Wikipedia (de): ÖBB 2016", url: "https://de.wikipedia.org/wiki/%C3%96BB_2016" }, { title: "Wikimedia Commons: ÖBB 2016-061 in Puchberg am Schneeberg (Bild 1).jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_2016-061_in_Puchberg_am_Schneeberg_(Bild_1).jpg" }, { title: "Wikimedia Commons: 2017-06-03 AT Wien 02 Leopoldstadt & Wien 03 Landstraße & Wien 11 Simmering, Ostbahnbrücke, ÖBB 2016 100 (50645001198).jpg", url: "https://commons.wikimedia.org/wiki/File:2017-06-03_AT_Wien_02_Leopoldstadt_%26_Wien_03_Landstra%C3%9Fe_%26_Wien_11_Simmering,_Ostbahnbr%C3%BCcke,_%C3%96BB_2016_100_(50645001198).jpg" }, { title: "Wikimedia Commons: Austria 2016 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Austria_2016_01.jpg" }, { title: "Wikimedia Commons: ER20-1.jpg", url: "https://commons.wikimedia.org/wiki/File:ER20-1.jpg" }, { title: "Wikimedia Commons: Beacon Rail ER 20-014.jpg", url: "https://commons.wikimedia.org/wiki/File:Beacon_Rail_ER_20-014.jpg" }, { title: "Wikimedia Commons: RTS 2016 905 (Siemens ER20).jpg", url: "https://commons.wikimedia.org/wiki/File:RTS_2016_905_(Siemens_ER20).jpg" }, { title: "Wikimedia Commons: GKB 2016 922 im Graz Köflacherbahnhof.jpg", url: "https://commons.wikimedia.org/wiki/File:GKB_2016_922_im_Graz_K%C3%B6flacherbahnhof.jpg" }],
  "proc-vehicle-obb-1099": [{ title: "Wikipedia (de): NÖLB E", url: "https://de.wikipedia.org/wiki/N%C3%96LB_E" }, { title: "Wikimedia Commons: ÖBB 1099 011 Mariazell 2004-12-19.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_1099_011_Mariazell_2004-12-19.jpg" }, { title: "Wikimedia Commons: ÖBB 109902 Mariazell 2002-12-14.jpg", url: "https://commons.wikimedia.org/wiki/File:%C3%96BB_109902_Mariazell_2002-12-14.jpg" }, { title: "Wikimedia Commons: Mariazellerbahn 01.jpg", url: "https://commons.wikimedia.org/wiki/File:Mariazellerbahn_01.jpg" }, { title: "Wikimedia Commons: 2018-05-21 (205) Front of 1099.06 at Bahnhof Kirchberg an der Pielach", url: "https://commons.wikimedia.org/wiki/File:2018-05-21_(205)_Front_of_1099.06_at_Bahnhof_Kirchberg_an_der_Pielach,_Austria.jpg" }, { title: "Wikimedia Commons: 2020-05-03 ÖBB109906 Kirchber an der Pielach railway-station.jpg", url: "https://commons.wikimedia.org/wiki/File:2020-05-03_%C3%96BB109906_Kirchber_an_der_Pielach_railway-station.jpg" }, { title: "Wikimedia Commons: NÖVOG E10 Neulack Gold-braun im Bahnhof Mariazell.jpg", url: "https://commons.wikimedia.org/wiki/File:N%C3%96VOG_E10_Neulack_Gold-braun_im_Bahnhof_Mariazell.jpg" }],
  "proc-vehicle-cd-844": [
    { title: "Wikipedia: CD Class 844", url: "https://en.wikipedia.org/wiki/%C4%8CD_Class_844" },
    { title: "Wikipedia (de): Pesa Link", url: "https://de.wikipedia.org/wiki/Pesa_Link" },
    { title: "Wikimedia Commons: CZ Class 844 of CD in Najbrt livery", url: "https://commons.wikimedia.org/wiki/Category:CZ_Class_844_of_%C4%8CD_in_Najbrt_livery" },
    { title: "Wikimedia Commons: Stanice Rumburk, motorovy vuz CD 844.JPG", url: "https://commons.wikimedia.org/wiki/File:Stanice_Rumburk,_motorovy_vuz_CD_844.JPG" },
    { title: "Wikimedia Commons: 844 001 CD Cerhenice2.jpg", url: "https://commons.wikimedia.org/wiki/File:844_001_%C4%8CD_Cerhenice2.jpg" },
  ],
  "proc-vehicle-cd-847": [
    { title: "Wikipedia (cs): Motorova jednotka 847", url: "https://cs.wikipedia.org/wiki/Motorov%C3%A1_jednotka_847" },
    { title: "Wikimedia Commons: CZ Class 847 of CD in Najbrt livery", url: "https://commons.wikimedia.org/wiki/Category:CZ_Class_847_of_%C4%8CD_in_Najbrt_livery" },
    { title: "Wikimedia Commons: Tabor, vlaky.jpg", url: "https://commons.wikimedia.org/wiki/File:T%C3%A1bor,_vlaky.jpg" },
    { title: "Wikimedia Commons: 20250809 847 026 Znojmo.jpg", url: "https://commons.wikimedia.org/wiki/File:20250809_847_026_Znojmo.jpg" },
    { title: "Wikimedia Commons: CD class 847 on approach.jpg", url: "https://commons.wikimedia.org/wiki/File:%C4%8CD_class_847_on_approach.jpg" },
    { title: "Wikimedia Commons: Krizanov (81671).jpg", url: "https://commons.wikimedia.org/wiki/File:K%C5%99i%C5%BEanov_(81671).jpg" },
    { title: "Wikimedia Commons: RegioFox Coupler (detail).jpg", url: "https://commons.wikimedia.org/wiki/File:RegioFox_Coupler_(detail).jpg" },
    { title: "Wikimedia Commons: Mlade Buky, vlak 02.jpg", url: "https://commons.wikimedia.org/wiki/File:Mlad%C3%A9_Buky,_vlak_02.jpg" },
    { title: "Wikimedia Commons: Jakobsuv podvozek.jpg", url: "https://commons.wikimedia.org/wiki/File:Jakobsuv_podvozek.jpg" },
  ],
  // the world fleet: its articles and its photographs' Commons pages (docs/models/world-fleet.md)
  ...FLEET_LINKS,
};

/** A model's web links; empty when it has none. */
export function linksOf(id: string, table: Readonly<Record<string, readonly ModelLink[]>> = MODEL_LINKS): readonly ModelLink[] {
  return table[id] ?? [];
}

/**
 * What is wrong with the table, one line per problem: a link of a model that does
 * not exist, an empty title, a URL that is not https, or the same URL twice on one model.
 */
export function linkTableProblems(ids: Iterable<string>, table: Readonly<Record<string, readonly ModelLink[]>> = MODEL_LINKS): string[] {
  const known = new Set(ids);
  const out: string[] = [];
  for (const [id, links] of Object.entries(table)) {
    if (!known.has(id)) out.push(`${id}: no such model`);
    const seen = new Set<string>();
    for (const l of links) {
      if (!l.title.trim()) out.push(`${id}: a link without a title (${l.url})`);
      let ok = false;
      try {
        ok = new URL(l.url).protocol === "https:";
      } catch {
        ok = false;
      }
      if (!ok) out.push(`${id}: "${l.url}" is not an https URL`);
      if (seen.has(l.url)) out.push(`${id}: "${l.url}" is listed twice`);
      seen.add(l.url);
    }
  }
  return out;
}
