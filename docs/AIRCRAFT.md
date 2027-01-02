<!-- Written by tools/make_aircraft_doc.py from data/do328-110.json. Do not edit by hand. -->
# The real Dornier 328-110 in numbers

Every number the project knows about the real aircraft, each with its source. Tools and tests read them from
`data/do328-110.json` through `tools/datasheet.py`; this page is that file made readable.

Confidence, best first: **type certificate** (the authority's data sheet), **manufacturer**, **secondary** (a
book or article quoting them), **estimate** (our own, with how it was made).

## Geometry

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| length | 21.284 m (69.8 ft) | type certificate | `easa-tcds` | The model uses the type certificate figure; the others are rounded or measured differently. 21.28 m according to `janes`. 21.23 m according to `support-sheet`. 21.11 m according to `skybrary`. |
| wingspan | 20.976 m (68.8 ft) | type certificate | `easa-tcds` | 20.98 m according to `janes`. |
| height | 7.234 m (23.7 ft) | type certificate | `easa-tcds` | The model uses the type certificate figure. The FAA database figure is the tail height at operating empty weight. 7.24 m according to `janes`. 7.05 m according to `support-sheet`. 7.07 m according to `faa-acdb`. |
| wing area | 40 m2 (430.6 ft2) | type certificate | `easa-tcds` | Total wing area. |
| aspect ratio | 11 ratio | secondary | `janes` | Agrees with the type certificate: 20.976 m squared / 40.00 m2. |
| mean geometric chord | 1.907 m (6.3 ft) | estimate | estimate: wing area 40.00 m2 / wingspan 20.976 m |  |
| mac length | 2.037 m (6.7 ft) | type certificate | `easa-tcds` | Mean aerodynamic chord; 80.20 in. The FAA data sheet agrees. |
| mac leading edge station | 9.378 m (30.8 ft) | type certificate | `faa-tcds` | Where 0 % of the mean aerodynamic chord lies, aft of the datum (station 9378 mm, 369.213 in). |
| nose station | 1.5 m (4.9 ft) | manufacturer | `aom-2` | The tip of the nose lies this far aft of the datum. Section 02-01-00, page 4, as all of this source's sizes. |
| datum ahead of frame 23 | 9.535 m (31.3 ft) | type certificate | `faa-tcds` | The reference datum is 375.39 in ahead of fuselage frame 23, on the aircraft's centre line. |
| datum below fuselage centreline | 2.5 m (8.2 ft) | type certificate | `faa-tcds` | 98.425 in. |
| airfoil | Do A-5 | secondary | `airfoils` |  |
| wing planform | High wing, nearly straight, of high aspect ratio; the profile family of the Dornier 228 wing, enlarged. | secondary | `flight-1995` |  |
| wing taper ratio outer | 0.6 ratio | secondary | `training-06-300` | One source only, and not read first-hand: a search summary of the 328-300 manual lists taper 1.00 and 0.60, read here as a constant-chord inner wing and an outer wing tapering to 0.60. The 328-300 has the same wing. |
| horizontal tail span | 6.7 m (22 ft) | manufacturer | `aom-2` | 6.7 m according to `training-06-300`. |
| horizontal tail area | 9.03 m2 (97.2 ft2) | manufacturer | `aom-2` |  |
| horizontal tail root chord | 1.81 m (5.9 ft) | manufacturer | `aom-2` |  |
| horizontal tail tip chord | 0.905 m (3 ft) | manufacturer | `aom-2` |  |
| horizontal tail height | 6.511 m (21.4 ft) | manufacturer | `aom-2` | Above the ground; about, it depends on the load. |
| vertical tail area | 11.06 m2 (119 ft2) | manufacturer | `aom-2` | Without the dorsal fin. |
| vertical tail root chord | 3.449 m (11.3 ft) | manufacturer | `aom-2` |  |
| vertical tail tip chord | 1.702 m (5.6 ft) | manufacturer | `aom-2` |  |
| vertical tail aspect ratio | 1.69 ratio | manufacturer | `aom-2` |  |
| dorsal fin area | 2.09 m2 (22.5 ft2) | manufacturer | `aom-2` |  |
| engine axes distance | 7.112 m (23.3 ft) | manufacturer | `aom-2` | Between the two propellers' axes. |
| propeller to fuselage | 0.685 m (2.2 ft) | manufacturer | `aom-2` |  |
| propeller ground clearance | 1.05 m (3.4 ft) | manufacturer | `aom-2` | About, it depends on the load. |
| spinner behind nose | 5 m (16.4 ft) | estimate | estimate: the spinner's tip, solved from photos by tools/fit_airframe.py: data/airframe-shape.json |  |
| fin details | The -110 standard added a dorsal extension ahead of the fin and ventral strakes; two vortex generators sit near the top front of the fin. | secondary | `flight-1995` |  |
| passenger door height | 1.7 m (5.6 ft) | type certificate | `easa-tcds` | One door; it is also a Type II emergency exit. |
| passenger door width | 0.7 m (2.3 ft) | type certificate | `easa-tcds` |  |
| service door height | 1.25 m (4.1 ft) | type certificate | `easa-tcds` | One door. |
| service door width | 0.508 m (1.7 ft) | type certificate | `easa-tcds` |  |
| emergency exit height | 0.916 m (3 ft) | type certificate | `easa-tcds` | Type III exits. |
| emergency exit width | 0.508 m (1.7 ft) | type certificate | `easa-tcds` |  |
| emergency exits type iii | 2 count | type certificate | `easa-tcds` |  |
| cockpit hatch length | 0.494 m (1.6 ft) | type certificate | `easa-tcds` | Emergency exit in the cockpit roof, 0.494 m by 0.522 m; which side runs fore and aft was not noted. |
| cockpit hatch width | 0.522 m (1.7 ft) | type certificate | `easa-tcds` |  |
| door positions | Passenger door with built-in stairs forward on the left; service door at the rear of the cabin; outside baggage door at the rear; two plug-type cabin exits; a hatch in the cockpit roof. | secondary | `jetav` | Frame positions were not found; left or right is to be checked on photos. |
| main gear fairings | Fairings on the fuselage sides hold the main gear and, behind large doors, the batteries and the oxygen. | secondary | `flight-1995` |  |
| tail cone | Titanium when an APU is fitted, composite when not. | secondary | `flight-1995` |  |
| structure materials | About three quarters aluminium; composites for the rear pressure bulkhead, tail cone, empennage, top fuselage fairing, main gear fairings and most of the nacelles. | secondary | `jetav` | Described for the 328-120. |

## Cabin

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| seats | 32 count | manufacturer | `support-sheet` | 30 to 33 seats, three abreast. |
| max seats | 33 count | type certificate | `easa-tcds` |  |
| layout | Three abreast, two seats and one; overhead bins on the right side only. | secondary | `flight-1995` |  |
| seat pitch | 0.787 m (2.6 ft) | secondary | `airport-technology` | 31 in, with 30 to 32 seats. |
| length | 10.34 m (33.9 ft) | secondary | `airport-technology` | 10.33 m according to `jetav`. |
| max width | 2.18 m (7.2 ft) | secondary | `airport-technology` | 2.19 m according to `jetav`. |
| floor width | 1.8 m (5.9 ft) | secondary | `jetav` | One source only. |
| height | 1.88 m (6.2 ft) | secondary | `airport-technology` | In the aisle. 1.89 m according to `flight-1995`. |
| aisle width min | 0.43 m (1.4 ft) | secondary | `flight-1995` |  |
| aisle width body level | 0.46 m (1.5 ft) | secondary | `flight-1995` |  |
| volume | 33.5 m3 | secondary | `airport-technology` | One source only. |
| baggage volume | 6.49 m3 | type certificate | `easa-tcds` | Rear compartment, Class D, also reached from the cabin in flight. 6.39 m3 according to `airport-technology`. 6.29 m3 according to `jetav`. |
| overhead bin volume | 0.98 m3 | type certificate | `easa-tcds` |  |
| overhead bin max load | 157 kg (346.1 lb) | type certificate | `easa-tcds` |  |

## Weights

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| max ramp | 14070 kg (31019 lb) | type certificate | `easa-tcds` | Mod 10, 20 and 30. |
| max takeoff | 13990 kg (30842.7 lb) | type certificate | `easa-tcds` | Mod 10, 20 and 30. The original 328-100 (Mod 00) had 13,640 kg. 13990 kg according to `janes`. |
| max landing | 13230 kg (29167.2 lb) | type certificate | `easa-tcds` |  |
| max zero fuel | 12610 kg (27800.3 lb) | type certificate | `easa-tcds` | Mod 10, 20 and 30. |
| min flight | 9400 kg (20723.5 lb) | type certificate | `faa-tcds` | Mod 10 and 20. |
| empty | 8920 kg (19665.2 lb) | secondary | `janes` | The flugzeuginfo figure is given for the 328-120. 8810 kg according to `flugzeuginfo`. |
| operating empty | 9160 kg (20194.3 lb) | estimate | estimate: max zero fuel weight 12,610 kg - max payload 3,450 kg of the support company's sheet | No operating empty weight was found in a public source. |
| max payload | 3450 kg (7605.9 lb) | manufacturer | `support-sheet` | The model uses this one: it fits the max zero fuel weight. Airport Technology gives 2,538 kg and 7,800 lb, which do not agree with each other. DLR's figure is for its research aircraft. 3000 kg according to `dlr`. |
| baggage max | 750 kg (1653.5 lb) | type certificate | `easa-tcds` | Rear baggage compartment. |
| baggage forward max | 400 kg (881.8 lb) | type certificate | `easa-tcds` | Forward part of the rear baggage compartment. |
| baggage aft max | 350 kg (771.6 lb) | type certificate | `easa-tcds` | Aft part of the rear baggage compartment. |
| baggage floor loading max | 366 kg/m2 | type certificate | `faa-tcds` | 75 lb/ft2. |
| wing loading mtow | 349.8 kg/m2 | estimate | estimate: max take-off weight 13,990 kg / wing area 40.00 m2 |  |
| power loading mtow | 4.3 kg/kW | estimate | estimate: max take-off weight 13,990 kg / (2 x 1,625 kW) | 7.07 lb/shp. |

## Payload

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| passenger winter | 85.7 kg (188.9 lb) | manufacturer | `aom-1` | 189 lb, in winter. PDF page 384. |
| passenger summer | 83.5 kg (184.1 lb) | manufacturer | `aom-1` | 184 lb, in summer. PDF page 384. |
| rows 1 2 seats | 5 count | manufacturer | `aom-1` | PDF page 384. |
| rows 3 4 seats | 6 count | manufacturer | `aom-1` | PDF page 384. |
| rows 5 8 seats | 12 count | manufacturer | `aom-1` | PDF page 384. |
| rows 9 11 seats | 7 count | manufacturer | `aom-1` | PDF page 384. |
| rows 12 seats | 2 count | manufacturer | `aom-1` | PDF page 384. Only with 32 seats. |
| jump seat arm | 4.633 m (15.2 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.7 ft. |  |
| rows 1 2 arm | 6.187 m (20.3 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.3 ft. |  |
| rows 3 4 arm | 7.833 m (25.7 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.3 ft. |  |
| rows 5 8 arm | 10.119 m (33.2 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to nothing: the disc's zero. |  |
| rows 9 11 arm | 12.832 m (42.1 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.3 ft. |  |
| rows 12 arm | 14.783 m (48.5 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.5 ft. |  |
| baggage front arm | 15.758 m (51.7 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.5 ft. |  |
| baggage rear arm | 16.947 m (55.6 ft) | estimate | estimate: Aft of the datum, worked out from the angles of the airline's loading disc, AOM volume 1 PDF page 384; good to 0.7 ft. |  |

## Fuel

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| usable | 3416 kg (7531 lb) | type certificate | `easa-tcds` | Filled by gravity or by manual pressure refuelling. The model uses this as full tanks. |
| usable auto pressure refuel | 3311.3 kg (7300.2 lb) | type certificate | `easa-tcds` | Filled by automatic pressure refuelling. 3310 kg according to `flight-1995`. |
| density | 0.796 kg/L | type certificate | `easa-tcds` | The density the type certificate uses, at ISA. |
| usable volume | 4291 L (1133.6 gal) | estimate | estimate: usable fuel 3,416 kg / density 0.796 kg/L | 4268 L according to `janes`. |
| usable volume auto pressure refuel | 4160 L (1099 gal) | estimate | estimate: usable fuel 3,311.3 kg / density 0.796 kg/L |  |
| tank inner wing | 990 kg (2182.6 lb) | type certificate | `easa-tcds` | Each wing. |
| tank outer wing | 633 kg (1395.5 lb) | type certificate | `easa-tcds` | Each wing. |
| tank feeder | 85 kg (187.4 lb) | type certificate | `easa-tcds` | Each wing. |
| tanks per wing total | 1708 kg (3765.5 lb) | type certificate | `easa-tcds` | Inner, outer and feeder tank of one wing together. |
| approved fuels | Jet A, Jet A-1 and Jet B. | type certificate | `faa-tcds` | The data sheet also lists a Jet A-2. |
| refuelling | Single-point pressure refuelling under the right wing with a preselected load, or by gravity through ports on the wing. | secondary | `flight-1995` |  |
| refuel time | 10 min | secondary | `jetav` | Less than this. |
| quantity logic | In flight the remaining fuel is worked out from the fuel flow; a manual entry can stand in for a failed tank sensor. | secondary | `flight-1995` |  |

## Cg

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| forward limit flight light | 14 percent MAC | type certificate | `faa-tcds` | Up to 11,000 kg. Mod 10 and 20. Straight lines between the points. |
| forward limit flight light weight | 11000 kg (24250.8 lb) | type certificate | `faa-tcds` | Up to this weight the forward limit in flight is constant. |
| forward limit flight at mzfw | 16.9 percent MAC | type certificate | `faa-tcds` | At 12,610 kg. |
| forward limit flight at mlw | 17.9 percent MAC | type certificate | `faa-tcds` | At 13,230 kg. |
| forward limit flight at mtow | 18.9 percent MAC | type certificate | `faa-tcds` | At 13,990 kg. |
| forward limit takeoff landing light | 16 percent MAC | type certificate | `faa-tcds` | Up to 10,712 kg. Mod 10 and 20. Straight lines between the points. |
| forward limit takeoff landing light weight | 10712 kg (23615.9 lb) | type certificate | `faa-tcds` | Up to this weight the forward limit for take-off and landing is constant. |
| forward limit takeoff landing at mzfw | 20.2 percent MAC | type certificate | `faa-tcds` | At 12,610 kg. |
| forward limit takeoff landing at mlw | 21.3 percent MAC | type certificate | `faa-tcds` | At 13,230 kg. |
| forward limit takeoff landing at mtow | 22.5 percent MAC | type certificate | `faa-tcds` | At 13,990 kg. |
| forward limit takeoff landing at max ramp | 22.7 percent MAC | type certificate | `faa-tcds` | At 14,070 kg. |
| aft limit takeoff landing | 40 percent MAC | type certificate | `faa-tcds` |  |
| aft limit flight | 44 percent MAC | type certificate | `faa-tcds` |  |
| percent mac to arm | Arm aft of the datum = geometry.mac_leading_edge_station + percent / 100 x geometry.mac_length. | type certificate | `faa-tcds` |  |

## Engine

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| count | 2 count | type certificate | `easa-tcds` |  |
| model | Pratt & Whitney Canada PW119B | type certificate | `easa-tcds` | Mod 00 and Mod 10. The 328-120 and -130 have the PW119C. |
| layout | Three shafts: a low and a high pressure centrifugal compressor, each on its own turbine, and a free two-stage power turbine that drives the propeller through a reduction gearbox. Electronic engine control with a hydro-mechanical backup. | type certificate | `easa-engine-tcds` |  |
| takeoff power | 1625 kW (2179.2 hp) | type certificate | `easa-engine-tcds` | Maximum take-off rating, 2,180 shp at sea level, static: 100 % torque at 100 % Np. The model uses this. The support company's lower figure is close to the normal take-off rating. 1625 kW according to `janes`. 1400 kW according to `support-sheet`. |
| takeoff power flat rated to | 31 degC | type certificate | `easa-engine-tcds` | Outside air temperature up to which take-off power is available. |
| takeoff time limit | 5 min | type certificate | `easa-engine-tcds` |  |
| takeoff time limit one engine | 10 min | type certificate | `easa-engine-tcds` | With one engine inoperative. |
| normal takeoff power | 1380 kW (1850.6 hp) | type certificate | `easa-engine-tcds` | 1,851 shp. |
| normal takeoff power flat rated to | 48 degC | type certificate | `easa-engine-tcds` |  |
| max continuous power | 1380 kW (1850.6 hp) | type certificate | `easa-engine-tcds` | 1,851 shp. Wikipedia's 1,941 equivalent shp for the PW119B seems to be this rating with the jet thrust added. |
| max continuous power flat rated to | 48 degC | type certificate | `easa-engine-tcds` |  |
| max climb power | 1293 kW (1733.9 hp) | manufacturer | `pwc-training` | 1,734 shp: the most for climb and for cruise. PDF page 143. |
| max climb power flat rated to | 54.8 degC | manufacturer | `pwc-training` | PDF page 143. |
| length | 2.046 m (6.7 ft) | type certificate | `easa-engine-tcds` |  |
| width | 0.635 m (2.1 ft) | type certificate | `easa-engine-tcds` |  |
| dry mass | 411.4 kg (907 lb) | type certificate | `easa-engine-tcds` |  |
| oil tank capacity | 17.7 L (4.7 gal) | type certificate | `easa-tcds` | Each engine; the oil system also serves the propeller. |
| oil usable | 2.84 L (0.8 gal) | type certificate | `easa-tcds` | Between the marks of the sight glass. |
| oil system total | 21 L (5.5 gal) | type certificate | `easa-tcds` | Each engine. |
| torque max takeoff | 100 percent | type certificate | `faa-tcds` | At 100 % Np, for 5 min. Mod 10 and 20. |
| itt max takeoff | 800 degC | type certificate | `faa-tcds` |  |
| itt max continuous | 800 degC | type certificate | `faa-tcds` |  |
| torque max continuous at 100 np | 85 percent | type certificate | `faa-tcds` |  |
| torque max continuous at 85 np | 100 percent | type certificate | `faa-tcds` | At 85 % Np or less. |
| nh max | 102.7 percent | type certificate | `faa-tcds` | Take-off and max continuous. |
| nl max | 104.4 percent | type certificate | `faa-tcds` | Take-off and max continuous. |
| np max | 102.5 percent | type certificate | `faa-tcds` | Take-off and max continuous. |
| oil pressure min | 379.2 kPa (55 psi) | type certificate | `faa-tcds` | 55 psid, take-off and max continuous. |
| oil pressure max | 448.2 kPa (65 psi) | type certificate | `faa-tcds` | 65 psid, take-off and max continuous. |
| oil temp min | 0 degC | type certificate | `faa-tcds` | Take-off and max continuous. |
| oil temp max | 115 degC | type certificate | `faa-tcds` |  |
| oil temp max 20 min | 125 degC | type certificate | `faa-tcds` | For 20 min at most. |
| oil temp min icing | 45 degC | type certificate | `faa-tcds` | In icing, because engine oil de-ices the intake strut. |
| oil temp min start | -54 degC | type certificate | `faa-tcds` | Also the lower limit at ground idle. |
| nh min ground idle | 64 percent | type certificate | `faa-tcds` |  |
| oil pressure min ground idle | 275.8 kPa (40 psi) | type certificate | `faa-tcds` | 40 psid, up to 75 % NH only. |
| itt max start | 950 degC | type certificate | `faa-tcds` |  |
| itt start above 850 time limit | 5 s | type certificate | `faa-tcds` | ITT may be between 850 and 950 degC for this long during a start. |
| oil pressure max start | 1379 kPa (200 psi) | type certificate | `faa-tcds` | 200 psid. |
| transient time limit | 20 s | type certificate | `faa-tcds` | For the transient limits below. |
| torque max transient | 120 percent | type certificate | `faa-tcds` |  |
| itt max transient | 850 degC | type certificate | `faa-tcds` |  |
| nh max transient | 104.2 percent | type certificate | `faa-tcds` |  |
| nl max transient | 105.9 percent | type certificate | `faa-tcds` |  |
| np max transient | 110 percent | type certificate | `faa-tcds` | Also allowed after a propeller or governor fault, with torque held to engine.torque_max_with_propeller_fault. |
| torque max with propeller fault | 75 percent | type certificate | `faa-tcds` |  |
| oil pressure min transient | 275.8 kPa (40 psi) | type certificate | `faa-tcds` | 40 psid. |
| oil pressure max transient | 689.5 kPa (100 psi) | type certificate | `faa-tcds` | 100 psid. |
| output shaft speed max | 1339 rpm | type certificate | `easa-engine-tcds` |  |
| output shaft speed max transient | 1430 rpm | type certificate | `easa-engine-tcds` |  |
| hp spool speed max | 34200 rpm | type certificate | `easa-engine-tcds` |  |
| hp spool speed max transient | 34700 rpm | type certificate | `easa-engine-tcds` |  |
| lp spool speed max | 28900 rpm | type certificate | `easa-engine-tcds` |  |
| lp spool speed max transient | 29340 rpm | type certificate | `easa-engine-tcds` |  |
| output torque max | 12324 Nm | type certificate | `easa-engine-tcds` |  |
| output torque max transient | 14331 Nm | type certificate | `easa-engine-tcds` |  |
| torque 100 percent | 11937 Nm | estimate | estimate: 1,625 kW / (1,300 rpm x 2 pi / 60) | Cross-check: the transient limit 14,331 Nm / 120 % = 11,943 Nm. |
| nh 100 percent | 33300 rpm | estimate | estimate: HP spool limit 34,200 rpm / 102.7 % |  |
| nl 100 percent | 27680 rpm | estimate | estimate: LP spool limit 28,900 rpm / 104.4 % |  |
| gearbox ratio | 15.38 ratio | manufacturer | `pwc-training` | Page 4.2, for the PW118 and PW119: two stages, 4.01 and 3.85 to 1. So the power turbine turns at 20,000 rpm at 100 % NP. |
| sfc takeoff | 0.332 kg/kWh | manufacturer | `aom-1` | 1,190 lb/h at 100 % torque, a straight line through the planning table for one engine: PDF page 286. That aircraft had the PW119C. The PW119B's own figure is for the test bed, without the aircraft's bleed: 0.490 lb per equivalent shp and hour at 2,288 eshp, PDF page 143 of the engine maker's training manual. 0.313 kg/kWh according to `pwc-training`. |
| torque ground idle | 5 percent | secondary | `flight-1995` | After start. |
| np ground idle | 66 percent | secondary | `flight-1995` | After start. |
| itt ground idle | 465 degC | secondary | `flight-1995` | After start. |
| nh ground idle | 75 percent | secondary | `flight-1995` | After start. |
| fuel flow ground idle | 120 kg/h | secondary | `flight-1995` | Each engine, 265 lb/h: read in flight test 1995 after the start, so it is taken. The operating manual, volume 1, PDF page 321, plans taxiing with 6.6 lb a minute for both engines, 198 lb/h each: an allowance for planning that names no lever settings. 90 kg/h according to `aom-1`. |
| torque flight idle | 20 percent | secondary | `aerossurance-5ndox` | About this, on final. |
| torque ground idle selected max | 10 percent | secondary | `aerossurance-5ndox` | Torque falls below this after ground idle is selected on landing. |
| start fuel on nh | 10 percent | secondary | `flight-1995` | About: where the condition lever is moved to open the fuel. |
| starter cutout time | 15 s | secondary | `flight-1995` | About, after the start is begun. |
| itt peak start typical | 640 degC | secondary | `flight-1995` | Seen on one start. |
| start | Electric starter-generators, with the start switches on the overhead panel. Normally from one battery; from both, with the DC bus tie closed, when cold. After light-up the condition lever goes on to un-feather. | secondary | `flight-1995` |  |
| slam acceleration time | 6 s | secondary | `flight-1995` | Flight idle to full power. |
| torque climb 25000ft | 66 percent | secondary | `flight-1995` | The torque bug at 25,000 ft. |
| nh climb | 96 percent | secondary | `flight-1995` |  |
| itt climb | 700 degC | secondary | `flight-1995` |  |
| fuel flow climb 12500ft | 380 kg/h | secondary | `flight-1995` | Each engine. |
| fuel flow climb 30000ft | 225 kg/h | secondary | `flight-1995` | Each engine. |
| fuel flow cruise 20000ft | 320 kg/h | secondary | `flight-1995` | Each engine, as written in the article, at 237 kt indicated and 85.5 % torque, about 11 t. |
| torque cruise 20000ft | 85.5 percent | secondary | `flight-1995` |  |
| fuel flow cruise 31000ft | 230 kg/h | secondary | `flight-1995` | Each engine, at 190 kt indicated, ISA, about 11 t. |
| autofeather | Used for take-off only. The take-off configuration warning sounds when it is not armed. | manufacturer | `training-73` | Page 73-16. Armed: its button is in, both power levers are in the take-off range and both torques are high. It goes off when one of these ends, and once it has feathered a propeller, so it never feathers both. The configuration warning is from flight-1995. |
| autofeather torque arm | 50.4 percent | manufacturer | `training-73` | Both engines above this, within 5.1 %. |
| autofeather torque trigger | 19.4 percent | manufacturer | `training-73` | One engine below this, within 5.1 %, while the other is above the arming torque. |
| autofeather delay | 0.5 s | manufacturer | `training-73` | Then the propeller feathers, the feathering pump runs and the engine's NP governing is cancelled. |
| nh overspeed cutoff | 103 percent | manufacturer | `training-73` | Page 73-15: here the electronic control switches itself off. |
| eec awake nh | 25 percent | manufacturer | `training-73` | The electronic control is off below this and resets itself above it at the start. |
| np governing max | 105 percent | manufacturer | `training-73` | Above 100 % NP the electronic control takes fuel away to stay within this; active above 80 % NP. |
| fuel flow min stop | 40.8 kg/h | manufacturer | `training-73` | 90 lb/h, the lower stop of the metering valve. |
| fuel flow max stop | 612.3 kg/h | manufacturer | `training-73` | 1,350 lb/h, the upper stop of the metering valve. |
| starter cutout nh | 45 percent | manufacturer | `aom-2` | PDF page 264. training-24 gives 5,400 rpm, within 100, of the starter generator. |
| power uptrim | None. | estimate | estimate: The engine data sheet's list of models with an automatic power increase leaves out the PW119B and PW119C, and the aircraft data sheet gives one take-off rating of 100 % torque. |  |
| eec failure | If the electronic control fails, the hydro-mechanical control takes over with a preset fuel schedule. | secondary | `flight-1995` |  |

## Propeller

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| model | Hartzell HD-E6C-3B | type certificate | `easa-tcds` | Blade E13890( )K. Mod 10, 20 and 30. |
| blades | 6 count | type certificate | `easa-tcds` | 6 count according to `janes`. |
| blade material | Composite, carbon fibre. | secondary | `airport-technology` |  |
| diameter | 3.6 m (11.8 ft) | type certificate | `faa-tcds` | Mod 10 and 20. The Mod 00 propeller (HD-E6C-3A) had 3.5 m. The flight test's 760 mm larger than before is taken as a misprint. 3.6 m according to `janes`. |
| rpm 100 percent | 1300 rpm | type certificate | `easa-tcds` | The propeller's maximum speed; the flight test's 1,100 rpm as 84.6 % confirms it is 100 % Np. |
| max power | 1677.8 kW (2250 hp) | type certificate | `easa-tcds` | 2,250 shp, max continuous. |
| np max feathered | 26.9 percent | type certificate | `easa-tcds` | On the ground. |
| np avoid band 1 low | 26.9 percent | type certificate | `easa-tcds` | On the ground. No steady running in this band, whatever the wind: AOM volume 1, PDF page 86. The certificate's wording can be read to tie it to the wind as well. |
| np avoid band 1 high | 46.2 percent | type certificate | `easa-tcds` |  |
| np avoid band 2 low | 57.7 percent | type certificate | `easa-tcds` | On the ground, no steady running in this band when the wind comes from behind the propeller disc at more than propeller.np_avoid_band_wind. |
| np avoid band 2 high | 71.2 percent | type certificate | `easa-tcds` |  |
| np avoid band wind | 25 kt | type certificate | `easa-tcds` |  |
| np min governing | 80.7 percent | secondary | `flight-1995` | Condition levers at their lowest governing position: 1,050 rpm. The NTSB report says about 80 %. |
| blade angle flight idle | 15.5 deg | secondary | `bfu-dctob` |  |
| blade angle beta annunciation | 12.5 deg | secondary | `bfu-dctob` | Below this the EICAS shows BETA. |
| blade angle ground idle | -5.1 deg | secondary | `bfu-dctob` |  |
| blade angle feather | 77 deg | manufacturer | `hartzell-159` | Within 0.5, at the 54 in station, as the reverse angle. |
| blade angle reverse | -15.1 deg | manufacturer | `hartzell-159` |  |
| control unit | A Hartzell propeller control unit, moved by the power and condition levers, changes the blade pitch with engine oil. | secondary | `aerossurance-5ndox` |  |

## Limits

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| vmo | 270 kt | type certificate | `easa-tcds` | Indicated, from sea level to 20,000 ft. |
| vmo altitude max | 6096 m (20000 ft) | type certificate | `easa-tcds` | 20,000 ft: above it the Mach limit applies. |
| mmo | 0.59 mach | type certificate | `easa-tcds` | From 20,000 ft to 31,000 ft. |
| vmo fuel | 225 kt | manufacturer | `qrh` | VMO while a wing's low level sensors have failed and its feeder tank is low. PDF page 153. |
| mmo fuel | 0.49 mach | manufacturer | `qrh` | MMO in the same case. PDF page 153. |
| vd | 324 kt | type certificate | `easa-tcds` | Design dive speed, up to 16,800 ft. |
| vd altitude max | 5120.64 m (16800 ft) | type certificate | `easa-tcds` | 16,800 ft. |
| md | 0.66 mach | type certificate | `easa-tcds` | Design dive Mach number, above 16,800 ft. |
| va | 180 kt | type certificate | `easa-tcds` | Manoeuvring speed, Mod 10 and 20. Mod 00: 170 kt. |
| vfe flaps 12 | 200 kt | type certificate | `easa-tcds` |  |
| vfe flaps 20 | 180 kt | type certificate | `easa-tcds` |  |
| vfe flaps 32 | 160 kt | type certificate | `easa-tcds` |  |
| vlo | 200 kt | type certificate | `easa-tcds` | Landing gear operation. |
| vle | 200 kt | type certificate | `easa-tcds` | Landing gear extended. |
| vra below 15000ft | 185 kt | type certificate | `easa-tcds` | Rough air speed. |
| vra 15000 to 22000ft | 200 kt | type certificate | `easa-tcds` | Rough air speed. |
| mra above 22000ft | 0.46 mach | type certificate | `easa-tcds` | Rough air Mach number, 22,000 ft to 31,000 ft. |
| tyre speed max | 165 kt | type certificate | `easa-tcds` | Ground speed; 190 mph. |
| wiper speed max | 166 kt | type certificate | `faa-tcds` |  |
| max operating altitude | 9448.8 m (31000 ft) | type certificate | `easa-tcds` | 31,000 ft. The flight test calls it an optional ceiling on the -110; older summaries give 25,000 ft as standard. |
| max operating altitude long flight | 8229.6 m (27000 ft) | manufacturer | `aom-1` | FL270, for flights of 3 hours or more. PDF page 68. |
| all weather | Approaches down to Category II. | type certificate | `easa-tcds` |  |
| steep approach | Certified for steep approaches. | type certificate | `easa-tcds` | Shown on a 6 deg approach in the flight test. |
| runway surface | The manufacturer advertises operation from grass and gravel; no certified limit was found. | manufacturer | `deutsche-aircraft` |  |
| touchdown pitch max | 8 deg | manufacturer | `aom-1` | The most that the crew may use, or the tail may touch. PDF page 175. |
| tail strike pitch | 9 deg | secondary | `flight-1995` | The tail strikes at this attitude. |
| takeoff landing altitude max | 3657.6 m (12000 ft) | manufacturer | `aom-1` | 12,000 ft pressure altitude; the lowest is -1,000 ft. The page says it of the take-off. PDF page 68. |
| takeoff temperature min | -40 degC | manufacturer | `aom-1` | For take-off. PDF page 68. |
| takeoff temperature max above isa | 35 degC | manufacturer | `aom-1` | For take-off: this far above the standard atmosphere. PDF page 68. |
| gear flap altitude max | 5486.4 m (18000 ft) | manufacturer | `aom-1` | 18,000 ft, for gear operation and flaps extended. PDF pages 67 and 82. |
| tailwind max | 10 kt | manufacturer | `aom-1` | Take-off and landing. PDF page 66. |
| crosswind demonstrated | 21 kt | manufacturer | `aom-1` | Dry and wet runway. PDF page 66. |
| taxi wind demonstrated | 40 kt | manufacturer | `aom-1` | The most wind shown in taxiing. PDF page 67. |
| taxi gust max without gust lock | 52 kt | manufacturer | `aom-1` | Above gusts of this, taxi only with the gust lock. PDF page 67. |
| runway slope max | 2 percent | manufacturer | `aom-1` | Up or down. PDF page 66. |
| load factor max flaps up | 2.7 g | manufacturer | `aom-1` | PDF page 67. |
| load factor min flaps up | -1 g | manufacturer | `aom-1` | PDF page 67. |
| load factor max flaps extended | 2 g | manufacturer | `aom-1` | PDF page 67. |
| load factor min flaps extended | 0 g | manufacturer | `aom-1` | PDF page 67. |

## Performance

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| max cruise speed | 335 kt | secondary | `flight-1995` | True airspeed at 20,000 ft and 95 % of max take-off weight, Dornier's figure for production aircraft. The model uses this; Jane's 620 km/h is the same. 334.8 kt according to `janes`. 331 kt according to `airport-technology`. 348 kt according to `dlr`. |
| max cruise speed altitude | 6096 m (20000 ft) | secondary | `flight-1995` | 20,000 ft. |
| typical cruise speed | 300 kt | manufacturer | `aom-1` | True airspeed: the normal flight of the planning tables at FL170 to FL310, propellers at 80.8 %. Worked out from PDF page 330. |
| typical cruise mach | 0.54 mach | secondary | `skybrary` | One source only. |
| cruise 20000ft ias | 237 kt | secondary | `flight-1995` | Measured at about 11 t and 85.5 % torque. |
| cruise 20000ft mach | 0.52 mach | secondary | `flight-1995` |  |
| cruise 20000ft tas | 322 kt | secondary | `flight-1995` |  |
| cruise 31000ft ias | 190 kt | secondary | `flight-1995` | Measured at about 11 t, ISA. |
| cruise 31000ft mach | 0.53 mach | secondary | `flight-1995` |  |
| cruise 31000ft tas | 307 kt | secondary | `flight-1995` |  |
| cruise pitch | 2.5 deg | secondary | `flight-1995` | Nose up. |
| service ceiling | 9448.8 m (31000 ft) | type certificate | `easa-tcds` | The max operating altitude, 31,000 ft. 9450 m according to `support-sheet`. 9492 m according to `janes`. |
| range | 1852 km | secondary | `janes` | Jane's: at 9,450 m with reserves for a 100 nm diversion and a 45 min hold. The support sheet's figure is with 32 passengers. The manufacturer's page says typically 800 nm. 1310 km according to `support-sheet`. |
| endurance | 6 h | secondary | `dlr` | Up to this, for the research aircraft. One source only. |
| stall speed clean mtow | 113 kt | secondary | `flight-1995` | At max take-off weight. |
| stall speed flaps 32 mtow | 91 kt | secondary | `flight-1995` | At max take-off weight. Agrees with Vref 109 kt at 13,200 kg / 1.23 = about 89 kt. |
| stall speed drop at 11000kg | 10 kt | secondary | `flight-1995` | About this much lower at 11,000 kg. |
| vmca | 105 kt | secondary | `flight-1995` | With the propeller feathered. |
| v1 test flight | 112 kt | secondary | `flight-1995` | Flaps 12, ramp weight 11,710 kg. |
| vr test flight | 117 kt | secondary | `flight-1995` | Flaps 12, ramp weight 11,710 kg. |
| v2 test flight | 119 kt | secondary | `flight-1995` | Flaps 12, ramp weight 11,710 kg. |
| v2 mtow | 133 kt | secondary | `flight-1995` | Flaps 12, at max take-off weight. |
| test flight ramp weight | 11710 kg (25816.1 lb) | secondary | `flight-1995` | The weight of the flight test's figures. |
| test flight fuel | 2040 kg (4497.4 lb) | secondary | `flight-1995` |  |
| test flight cg | 25.5 percent MAC | secondary | `flight-1995` |  |
| vref flaps 32 11000kg | 101 kt | secondary | `flight-1995` |  |
| vref flaps 32 13200kg | 109 kt | secondary | `bfu-dctob` | From the flight manual's graph, as the report quotes it; the operator's card said 110 kt. 110 kt according to `faa-acdb`. |
| vref steep approach | 109 kt | secondary | `flight-1995` | For all landing weights. |
| approach speed flaps 20 | 121 kt | secondary | `aaib-tfcsb` | One landing; the weight is not stated. |
| takeoff distance mtow | 1090 m (3576.1 ft) | secondary | `flight-1995` | At max take-off weight, ISA, sea level. 1088 m according to `airport-technology`. |
| takeoff distance test flight | 870 m (2854.3 ft) | secondary | `flight-1995` | About, at 11.7 t. |
| landing field length mlw | 1166 m (3825.5 ft) | secondary | `airport-technology` | One source only. |
| landing distance 13200kg | 650 m (2132.5 ft) | secondary | `bfu-dctob` | About, from 50 ft: flaps 32, 306 ft elevation, no wind, dry, ground idle, ground spoilers and full braking. |
| landing distance required factor | 1.43 ratio | secondary | `bfu-dctob` | Required distance = actual distance x this. |
| ground spoiler landing gain | 150 m (492.1 ft) | secondary | `flight-1995` | About: how much the ground spoilers shorten the landing. |
| rate of climb sea level mtow | 10.4648 m/s (2060 ft/min) | secondary | `flugzeuginfo` | 2,060 ft/min at max take-off weight. SKYbrary: 2,000 ft/min up to 5,000 ft. 10.16 m/s according to `skybrary`. |
| rate of climb 15000ft | 8.89 m/s (1750 ft/min) | secondary | `flight-1995` | 1,750 ft/min, after a take-off at about 11.7 t. |
| rate of climb 22000ft | 7.874 m/s (1550 ft/min) | secondary | `flight-1995` | 1,550 ft/min, same flight. |
| rate of climb 31000ft | 5.08 m/s (1000 ft/min) | secondary | `flight-1995` | More than 1,000 ft/min nearing 31,000 ft, same flight. |
| time to 31000ft | 24 min | secondary | `flight-1995` | From take-off at about 11.7 t. |
| climb pitch normal min | 5 deg | secondary | `flight-1995` | At 200 kt. |
| climb pitch normal max | 6 deg | secondary | `flight-1995` | At 200 kt. |
| climb pitch performance min | 7 deg | secondary | `flight-1995` | In the performance climb. |
| climb pitch performance max | 8 deg | secondary | `flight-1995` | In the performance climb. |
| single engine climb speed min | 122 kt | secondary | `flight-1995` | Clean, at light weight. |
| single engine climb speed max | 137 kt | secondary | `flight-1995` | Clean, at heavy weight. |
| roll reversal 30 deg time | 4 s | secondary | `flight-1995` | From 30 deg of bank to 30 deg the other way, at 200 kt. |
| roll to 60 deg time | 5 s | secondary | `flight-1995` | At Mach 0.60. |
| emergency descent | No air brakes and no need for the gear: the propellers at flight idle give the drag. | secondary | `flight-1995` |  |
| noise | 76.9 EPNdB | secondary | `jetav` | For the 328-120; the source does not say at which measuring point. One source only. |
| one engine level | {'ft': [5000, 10000, 15000, 20000], 'kg': [12000, 12000, 10500, 11500], 'torque': [84.6, 84.6, 83.0, 71.1], 'kt': [216, 226, 240, 225]} kt | manufacturer | `aom-1` | Level on one engine, clean, ISA, NP 100 %, max continuous torque in %, air conditioning high: true airspeed, PDF pages 355 to 362. The manual's tables are for the 328-120 with the PW119C; on a standard day they hold for the PW119B too (issue #10). |
| one engine ceiling | {'kg': [11000, 12000, 13000, 14000], 'ft': [22100, 19460, 16900, 14390], 'kt': [122.1, 127.2, 132.5, 137.7]} ft | manufacturer | `aom-1` | Ceiling on one engine, ISA, and the speed of the best climb: PDF pages 332 and 333. The manual's tables are for the 328-120 with the PW119C; on a standard day they hold for the PW119B too (issue #10). |
| one engine ceiling climb left | 1.524 m/s (300 ft/min) | estimate | estimate: The manual does not say which rate of climb is left at its ceiling on one engine. Taken as 300 ft/min, with 100 to 500 allowed: a drift down that levels off there. |  |
| takeoff climb limit example | {'ft': 2205, 'degC': 42, 'torque': 80.5, 'lb': 30721} lb | manufacturer | `aom-1` | The most take-off weight that the climb on one engine allows at a field at 2,205 ft and 42 degrees C, flaps 12, no wind, at 80.5 % torque: PDF page 315. |
| takeoff climb gradient one engine | 2.4 percent | manufacturer | `aom-1` | What that weight still climbs on one engine, gear up, flaps 12, at V2: the rule 14 CFR 25.121 that the manual's limit follows, not a figure printed in it. |

## Gear

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| type | Retractable, nose wheel type, two wheels on each leg; the main legs fold into fairings on the fuselage sides. | type certificate | `easa-tcds` |  |
| wheels per leg | 2 count | type certificate | `easa-tcds` |  |
| main tyre diameter | 0.61 m (2 ft) | type certificate | `easa-tcds` | Nominal: tyre 24 x 7.7, 14 ply rating, 10 in rim, tubeless. |
| main tyre width | 0.196 m (0.6 ft) | type certificate | `easa-tcds` | Nominal: 7.7 in. |
| main tyre pressure | 122 psi | manufacturer | `aom-1` | Loaded. PDF page 82. |
| nose tyre diameter | 0.495 m (1.6 ft) | type certificate | `easa-tcds` | Nominal: tyre 19.5 x 6.75-8, 10 ply rating, 8 in rim, tubeless. |
| nose tyre width | 0.171 m (0.6 ft) | type certificate | `easa-tcds` | Nominal: 6.75 in. |
| nose tyre pressure | 65 psi | manufacturer | `aom-1` | Loaded. PDF page 82. |
| wheelbase | 7.413 m (24.3 ft) | manufacturer | `aom-2` | The FAA database's figure is rounded. 7.62 m according to `faa-acdb`. |
| main gear width outer | 4.54 m (14.9 ft) | secondary | `faa-acdb` | 14.9 ft, between the outer edges of the main tyres. One source only. |
| track | 3.22 m (10.6 ft) | manufacturer | `aom-2` | Between the middles of the two main legs' wheel pairs. The flight test's is an about. 4 m according to `flight-1995`. |
| main wheels behind nose | 9.275 m (30.4 ft) | estimate | estimate: solved from side views of parked aircraft; the nose wheels, measured by themselves, agree to 0.03 m |  |
| cockpit to main gear | 7.62 m (25 ft) | secondary | `faa-acdb` | 25 ft. One source only. |
| wingtip turning radius | 14.78 m (48.5 ft) | manufacturer | `aom-1` | A circle of 97 ft across. PDF page 49. 15 m according to `flight-1995`. 14.78 m according to `airport-technology`. |
| min pavement width 180 turn | 14.48 m (47.5 ft) | manufacturer | `aom-1` | 47.5 ft. PDF page 49. 14.5 m according to `flight-1995`. |
| nose wheel turning radius | 8.53 m (28 ft) | manufacturer | `aom-1` | 28 ft. PDF page 49. |
| nose steering pedals | 10 deg | manufacturer | `aom-2` | Each way, through the rudder pedals. PDF page 727. |
| nose steering tiller | 60 deg | manufacturer | `aom-2` | Each way, through the tiller. PDF page 727. |
| nose steering towing | 100 deg | manufacturer | `aom-2` | Each way, when towed with the steering arm connected. PDF page 727. |
| nose steering enable delay | 0.5 s | secondary | `aaib-gbwir` | After the nose leg takes weight. |
| nose steering | Hydraulic. The tiller, on the left side console, is pushed forward and down to engage. It works only with the condition levers at HIGH TAXI or further back and is cut off with them at MAX. Steering is off with the gear up or after a fault, which the EICAS reports. | secondary | `aaib-gbwir` |  |
| standby extension | Free fall, released with a telescopic lever under a cover at the rear of the centre pedestal. | secondary | `flight-1995` |  |
| antiskid min speed | 30 kt | secondary | `flight-1995` | Anti-skid works above this. |
| brake overheat warning | 135 degC | manufacturer | `aom-2` | The EICAS warns above this. PDF pages 713 and 714. |
| parking brake | The emergency and parking brake lever, on the right of the centre console, brakes all four main wheels together without anti-skid, as hard as it is pulled. | secondary | `bfu-dctob` | AOM volume 2, PDF page 723. Pulled hard on a rolling aircraft it locks the wheels; how hard that is, and the two stops on the way to MAX, are ours. |

## Autopilot

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| min height ils | 24.384 m (80 ft) | manufacturer | `aom-1` | PDF page 74: 80 ft above ground on a coupled ILS. A rule for the crew, as all of these heights: nothing says that the autopilot goes off by itself there. 30.48 m according to `jet-cards`. |
| depth below mda max | 15.24 m (50 ft) | manufacturer | `aom-1` | PDF page 74: on a non-precision approach and a back course, the autopilot may go 50 ft below the minimum descent altitude. The jet's cards have a height of 200 ft instead. |
| min height other | 152.4 m (500 ft) | manufacturer | `aom-1` | PDF page 74: 500 ft above ground in climb, cruise and descent. 152.4 m according to `jet-cards`. |
| min height ils one attitude | 30.48 m (100 ft) | manufacturer | `qrh` | 100 ft above the field with one attitude source left. PDF pages 250, 262, 263 and 278, as the next two. |
| min height non precision one attitude | 60.96 m (200 ft) | manufacturer | `qrh` | 200 ft above the field. Volume 1 has 50 ft below the minimum descent altitude: the higher one counts. |
| min height other one attitude | 304.8 m (1000 ft) | manufacturer | `qrh` | 1,000 ft above the field. Volume 1 has 200 ft, which would be lower than the normal 500 ft. |
| min height attitude compare | 152.4 m (500 ft) | manufacturer | `qrh` | 500 ft in every case, with a compare warning of the attitudes on the PFD or a reversion chosen. PDF pages 249 to 252 and 265. |
| min height one engine | 152.4 m (500 ft) | manufacturer | `qrh` | With one engine the autopilot is off by 500 ft. Quick reference handbook, PDF page 26. |
| trim max | 25 percent | manufacturer | `aom-1` | Aileron and rudder trim at most, with the autopilot on. PDF pages 74, 75 and 80. |
| bank max | 35 deg | manufacturer | `aom-2` | PDF page 160. A steeper bank is brought back to this. |
| bank heading | 27 deg | manufacturer | `aom-2` | PDF page 160. With the BANK button: see the next one. |
| bank heading low | 17 deg | manufacturer | `aom-2` | PDF page 160. In heading mode only. |
| roll hold bank min | 6 deg | manufacturer | `aom-2` | PDF page 159. Below it, without a lateral mode, the wings are levelled. |
| heading hold bank | 3 deg | manufacturer | `aom-2` | PDF page 159. Under this bank for autopilot.heading_hold_time the heading is held. |
| heading hold time | 10 s | manufacturer | `aom-2` | PDF page 159. |
| takeoff pitch | 8 deg | manufacturer | `aom-2` | PDF pages 539 and 540, of the flight director's bars. |
| go around pitch | 8 deg | manufacturer | `aom-1` | PDF pages 438 and 440, and the handbook's page 27. Volume 2 says 10 on page 171: open. 10 deg according to `aom-2`. |
| altitude capture error | 7.62 m (25 ft) | manufacturer | `aom-2` | PDF page 169: 25 ft. Under it, and under the next one, the capture becomes altitude hold. |
| altitude capture rate | 1.524 m/s (300 ft/min) | manufacturer | `aom-2` | PDF page 169: 5 ft/s. |
| altitude late capture | 76.2 m (250 ft) | manufacturer | `aom-2` | PDF page 169: 250 ft. An altitude passed by no more than this is captured at once. |
| self test ground | 60 s | manufacturer | `aom-2` | PDF page 159, about. |
| self test flight | 20 s | manufacturer | `aom-2` | PDF page 159, about. |
| reset after trim failure | 20 s | manufacturer | `qrh` | PDF pages 238 and 241, about. |
| height loss failure | 37.4904 m (123 ft) | manufacturer | `aom-1` | PDF pages 74, 75 and 80: 123 ft, what a failure in cruise cost in the certification flights. |
| compare pitch | 5 deg | manufacturer | `aom-2` | PDF page 548: the comparator of the PFDs trips at this difference, as at the next four. |
| compare roll | 6 deg | manufacturer | `aom-2` | PDF page 548. |
| compare heading | 10 deg | manufacturer | `aom-2` | PDF page 548. |
| compare altitude | 60.96 m (200 ft) | manufacturer | `aom-2` | PDF page 548: 200 ft. |
| compare airspeed | 20 kt | manufacturer | `aom-2` | PDF page 548. |
| bank vor capture | 24 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 49. |
| bank vor track | 14 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 49. Over the station too. |
| bank vor approach capture | 30 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 49. |
| roll rate max | 7.5 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 21. |
| roll rate heading | 4 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 43. In a VOR mode too, page 49. |
| roll rate heading low | 2 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 43. |
| roll rate localizer capture | 7 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 33. In a VOR approach's capture too, page 49. |
| roll rate localizer track | 5.5 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 33. |
| pitch max | 20 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 25. |
| pitch max tcs | 30 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 25. With the TCS button held. |
| pitch rate hold | 3 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 25. In pitch hold. |
| pitch rate | 0.644 deg/s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 25. In every other vertical mode. |
| pitch wheel load max | 0.3 g | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Page 25. |
| yaw damper bank max | 45 deg | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Pages 27 to 29. |
| yaw damper fade | 3 s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Pages 27 to 29. |
| capture armed min | 3 s | secondary | `training-22-jet` | Jet only: a first guess for the turboprop. Pages 33 and 34. No beam is captured sooner after its mode was armed. |

## Controls

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| aileron up | 30 deg | type certificate | `faa-tcds` |  |
| aileron down | 25 deg | type certificate | `faa-tcds` |  |
| elevator up | 30 deg | type certificate | `faa-tcds` |  |
| elevator down | 25 deg | type certificate | `faa-tcds` |  |
| elevator trim up | 15 deg | manufacturer | `aom-2` | Of the tabs on both elevators. PDF page 644. |
| elevator trim down | 5 deg | manufacturer | `aom-2` | PDF page 644. |
| rudder right | 24 deg | type certificate | `faa-tcds` | Mod 10 and 20. Mod 00: 18 deg. |
| rudder left | 20 deg | type certificate | `faa-tcds` | Mod 10 and 20. Mod 00: 16 deg. |
| stabiliser | Fixed, on top of the fin; pitch trim is on the elevator. | type certificate | `faa-tcds` |  |
| flaps position 1 | 12 deg | type certificate | `easa-tcds` | Take-off and approach. |
| flaps position 2 | 20 deg | type certificate | `easa-tcds` | Landing and approach climb. |
| flaps position 3 | 32 deg | type certificate | `easa-tcds` | Landing. From Mod 10 on. |
| flaps | Hydraulic trailing-edge flaps. The aircraft balloons as they go to 12 deg; the nose drops about 3 deg at 20 deg and 3 deg more at 32 deg. | secondary | `flight-1995` |  |
| pitch and yaw | Direct mechanical linkages without power, from the columns to the elevators and from the pedals to the rudder; a spring tab helps the rudder at low speed. | secondary | `aaib-gbwir` |  |
| roll | The columns move the ailerons directly; hydraulic roll spoilers, outboard on the wing, help once an aileron is far enough up. | secondary | `aaib-gbwir` |  |
| roll spoiler aileron threshold | 4 deg | manufacturer | `aom-2` | A roll spoiler opens once its aileron is more than this up. PDF page 353. |
| roll spoiler max | 68 deg | manufacturer | `aom-2` | Reached at full aileron, with hydraulic power. Only one side works at a time. PDF page 353. |
| tabs | Ailerons and rudder have servo tabs. | secondary | `jetav` | Described for the 328-120. |
| rudder tab helps below | 155 kt | manufacturer | `aom-2` | Below this the rudder's spring tab helps the pilot. PDF page 355. |
| rudder limiter speed | 160 kt | manufacturer | `aom-2` | Above this the rudder's spring tab is locked: the pilot moves the rudder without help and gets less of it. No stop comes in. Below 155 kt the tab helps. PDF page 355. |
| trim | Pitch trim with a double rocker switch on the control wheel; electric rudder trim with two coaxial knobs on the centre console. | secondary | `flight-1995` |  |
| stall protection | A stick shaker with a bell-like sound, then a stick pusher. The autopilot disconnects at the shaker. | secondary | `flight-1995` |  |
| ground spoilers | An option on the -110: the inboard pairs of spoilers on each wing open fully when the power levers pass ground idle towards reverse. | secondary | `bfu-dctob` |  |
| power levers | From maximum to flight idle the lever sets torque while the propeller speed is governed. At the flight idle stop a latch on each lever must be lifted to go further back; there the lever sets the blade angle directly. A resistance marks ground idle, with reverse behind it. Latches lifted too early jam the levers above flight idle. | secondary | `bfu-dctob` |  |
| power lever angle approach | 40 deg | secondary | `ntsb-n335ph` | About. |
| power lever angle flight idle | 35 deg | secondary | `ntsb-n335ph` |  |
| power lever angle ground idle | 20 deg | secondary | `ntsb-n335ph` |  |
| power lever angle reverse start | 16 deg | secondary | `ntsb-n335ph` | About. |
| power lever angle full reverse | 0 deg | secondary | `ntsb-n335ph` |  |
| power lever latch alert | A sound warns when the latches are lifted before the flight idle stop, or below flight idle in the air. | manufacturer | `deutsche-aircraft-csi` | Added by service bulletin SB 328-76-486, required by EASA AD 2009-0196. |
| condition levers | MAX gives 100 % Np, for take-off and the landing roll. The lowest governing position gives about 80 % Np, for cruise and approach, with the climb setting between. A HIGH TAXI position lies ahead of the idle detents. Behind them are the feather and fuel shut-off positions used at start. | secondary | `ntsb-n335ph` |  |

## Systems

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| dc voltage | 28 V | secondary | `flight-1995` |  |
| electrical | DC from the two engine starter-generators and, if fitted, the APU generator; inverters make the AC. | secondary | `flight-1995` |  |
| dc generator current | 400 A | manufacturer | `training-24` | Each of two starter generators, 12 kW; 600 A for 2 min, 800 A for 8 s. Regulated to 28.5 V. |
| apu generator current | 400 A | secondary | `jet-cards` | From study cards for the 328JET, which shares the airframe: one source only, to be checked for the turboprop. |
| ac alternator voltage | 115 V | manufacturer | `training-24` | 115/200 V in three phases, 290 to 440 Hz with the propeller's speed. |
| ac alternator rating | 20 kVA | manufacturer | `training-24` | Each of two, page 24-13. The jet's have 30 kVA. |
| ac alternator current | 58 A | manufacturer | `training-24` | In each phase; 87 A for 2 min, 116 A for 5 s. |
| deice alternators | Separate alternators of varying frequency feed the electric de-icing, with the propeller heater mats. | secondary | `flight-1995` |  |
| batteries | 2 count | secondary | `flight-1995` | Nickel-cadmium, in the front of the main gear fairings. |
| battery capacity | 40 Ah | manufacturer | `aom-2` | Each, at 24 V: PDF page 265. So page 24-41 of the training manual; its drawing on page 24-65 says 27 Ah. 27 Ah according to `training-24`. |
| battery overheat | 71 degC | manufacturer | `training-24` | The warning comes on. |
| generator overheat | 165.5 degC | manufacturer | `training-24` | In the winding; the warning goes out again at 149.5 degrees. |
| battery endurance ifr | 30 min | secondary | `flight-1995` | After the loss of all generators, once about two dozen marked circuit breakers are pulled. So the QRH, PDF page 84; page 83 has 80 min while the rectifier has the essential bus. |
| battery endurance vfr | 30 min | secondary | `flight-1995` | A further 30 min after the IFR time. |
| hydraulics | One main system. An electric AC pump feeds it from AC bus 1, or from AC bus 2 when that one fails; a DC pump with its own reservoir stands by, and can be kept for the roll spoilers alone by the priority valve. A hand pump with a third reservoir makes the auxiliary system. | manufacturer | `aom-2` | PDF pages 399 to 410. Accumulators: main system, normal brakes, emergency and park brake. |
| hydraulic pressure normal min | 1813 psi | manufacturer | `aom-2` | PDF page 405: below this the readout is amber. |
| hydraulic pressure normal max | 3191 psi | manufacturer | `aom-2` | PDF page 405: above this the readout is amber. The working pressure itself is not in the pages read. |
| hydraulic standby on | 1958 psi | manufacturer | `aom-2` | PDF page 399: at AUTO the DC pump starts below this. |
| hydraulic standby off | 2888 psi | manufacturer | `aom-2` | PDF page 399: and stops from this on. |
| hydraulic low warning | 1740 psi | manufacturer | `aom-2` | PDF page 400, 120 bar: HYD MAIN PRSS LOW. |
| hydraulic fluid | MIL-H-5606 | secondary | `jet-cards` | From study cards for the 328JET, which shares the airframe: one source only, to be checked for the turboprop. |
| hydraulic consumers | Landing gear, wheel brakes, nose-wheel steering, flaps and roll spoilers. | manufacturer | `aom-2` | PDF page 409. Ground spoilers where they are fitted: aaib-gbwir. |
| pressurisation max differential | 46.5 kPa (6.7 psi) | secondary | `flight-1995` | 0.465 bar, 6.75 psi. |
| cabin altitude at ceiling | 2438.4 m (8000 ft) | secondary | `flight-1995` | 8,000 ft in the cabin at 31,000 ft. |
| air conditioning | Bleed air from the engines or from the APU feeds the air conditioning. | secondary | `flight-1995` |  |
| ice protection airframe | Pneumatic boots on the leading edges of the wings and the tail and on the engine air inlets; on the -110 the junction of fin top and stabiliser is de-iced too. | secondary | `flight-1995` |  |
| ice protection electric | Electric heat for the propeller blades and for the elevator and rudder horns. | secondary | `flight-1995` |  |
| ice protection engine | Engine oil de-ices the intake strut. | type certificate | `faa-tcds` | Hence engine.oil_temp_min_icing. |
| stall warning shift horn heat | 10 kt | secondary | `flight-1995` | With horn heat on, the stall warning comes this much earlier. |
| icing temperature max | 9 degC | secondary | `jet-cards` | Icing conditions: this or colder, with visible moisture. From study cards for the 328JET, which shares the airframe: one source only, to be checked for the turboprop. |
| boots min temperature | -40 degC | manufacturer | `aom-2` | PDF page 442: the boots are not used below this, nor above 55 degrees. |
| oxygen | Stored in the main gear fairings. | secondary | `flight-1995` | One cylinder in the operating manual's option 350-001. |
| oxygen capacity | 2180 L (575.9 gal) | manufacturer | `aom-2` | 77 cubic feet of gas at 1,850 psi, PDF page 943; a valve lowers it to 70 psi for the masks. |
| apu model | AlliedSignal (Garrett) 36-150DD | type certificate | `easa-tcds` |  |
| apu | An option, in the tail cone; it can supply bleed air and electricity in flight. | secondary | `flight-1995` |  |
| apu start altitude max | 6096 m (20000 ft) | manufacturer | `qrh` | 20,000 ft, PDF page 56. |
| apu operating altitude max | 9144 m (30000 ft) | manufacturer | `qrh` | 30,000 ft, PDF page 56. |
| proximity sensors | Two sensor subsystems, A and B, share the door switches, the weight-on-wheels and gear position sensors, the ground spoiler sensors and the hydraulic low-quantity sensors. | secondary | `jet-cards` | From study cards for the 328JET, which shares the airframe: one source only, to be checked for the turboprop. |
| takeoff configuration warning | A pulsing horn and a red light; the EICAS names the cause, such as autofeather not armed or condition levers not at MAX. | secondary | `flight-1995` |  |
| noise treatment | Tuned engine mounts, mass dampers on the frames near the propeller plane, damping patches on skin panels and insulation, tuned to the propeller speeds of climb and cruise. | secondary | `flight-1995` |  |

## Avionics

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| suite | Honeywell Primus 2000 | secondary | `flight-1995` |  |
| displays | 5 count | secondary | `flight-1995` |  |
| display width | 0.2 m (0.7 ft) | secondary | `flight-1995` | 8 in; the screens are 8 in by 7 in. |
| display height | 0.165 m (0.5 ft) | secondary | `flight-1995` | 7 in. |
| display arrangement | Five identical colour CRT displays in one row: PFD, MFD, EICAS in the centre, MFD, PFD. | secondary | `flight-1995` |  |
| soft keys per display | 6 count | secondary | `flight-1995` | Along the bottom of each MFD and of the EICAS; the PFDs have none. |
| computers | Two integrated avionics computers (IC-800), each able to drive all five displays; the first also holds the FMS and the flight guidance computer. | secondary | `flight-1995` |  |
| sensors | Two air data computers, two attitude and heading reference systems, two radio altimeters, one DME, a Mode S transponder and a Primus 650 colour weather radar. TCAS and GPWS were options. | secondary | `flight-1995` |  |
| radios | Two Primus II integrated radios, tuned through two radio management units (RMU). | secondary | `flight-1995` |  |
| rmu stored frequencies | 12 count | secondary | `flight-1995` | Com frequencies in each RMU, and as many nav frequencies. |
| fms | Honeywell FMZ-2000 with lateral and vertical navigation; its control unit is on the centre pedestal ahead of the power levers. GPS was an option. | secondary | `sust-dcsue` |  |
| pfd | Attitude with flight director; speed tape with a trend vector and a red low-speed bar that moves with the flap setting; altitude tape with a trend bar; vertical speed; radio altitude and minimums; V-speed bugs. | secondary | `flight-1995` |  |
| pfd speed trend time | 10 s | secondary | `flight-1995` |  |
| pfd altitude trend time | 6 s | secondary | `flight-1995` |  |
| pfd vertical speed scale max | 15.24 m/s (3000 ft/min) | secondary | `flight-1995` | 3,000 ft/min; digits beyond. |
| pfd declutter bank | 65 deg | secondary | `flight-1995` | The PFD drops detail beyond this bank. |
| pfd declutter pitch up | 30 deg | secondary | `flight-1995` |  |
| pfd declutter pitch down | 20 deg | secondary | `flight-1995` |  |
| mfd | A route map above a vertical profile; a weather radar overlay set on each side by itself; a preview of the VOR or ILS course; system pages, among them flight control positions, engine systems and doors. | secondary | `flight-1995` |  |
| mfd vertical constraints max | 5 count | secondary | `flight-1995` | Shown on the vertical profile. |
| radar tilt max | 15 deg | secondary | `flight-1995` | Up or down. |
| eicas | The centre display, with the engine gauges and the crew alerts. For each engine: torque with a computed torque bug, Np with bugs and a small boxed B for beta, ITT, NH and fuel flow. The value of NL is on the engine systems page. | secondary | `flight-1995` | No document confirms the order and place of the gauges: read them off the cockpit photos. |
| crew alerting | Red warnings above the EICAS display, with a triple chime; amber cautions, with a single chime, and blue status messages at the top right of the EICAS. | secondary | `flight-1995` |  |
| v speed entry | The take-off speeds are set with the soft keys of the EICAS. | secondary | `flight-1995` |  |
| propeller sync cue | The Np bugs are white, blue when synchronisation is armed and green when both propellers are inside the climb or cruise range. | secondary | `flight-1995` |  |
| guidance panel | In the centre of the glareshield, with plain push-buttons, between the two pilots' display controllers. The go-around buttons are on the power levers. | secondary | `flight-1995` | The names of the mode buttons were not found. Lateral and vertical navigation modes and an altitude preselect knob are confirmed by the Swiss report. |
| autopilot | Digital autopilot and flight director with yaw damper, inside the avionics computers. | secondary | `flight-1995` |  |
| standby instruments | A standby attitude indicator above a combined airspeed indicator and altimeter, left of the EICAS and above the left RMU. | secondary | `flight-1995` |  |
| rmu reversion | The left RMU can show a navigation display and the right one the engine indications with a few caution captions, for use after the loss of all main displays. | secondary | `flight-1995` |  |
| overhead panel | A compact systems panel with the engine start switches; the main circuit breaker panel is behind it. | secondary | `flight-1995` | Its sections were not found: take them from photos. |
| centre pedestal | From the front: FMS control unit, power levers with latches and go-around buttons, condition levers, rudder trim knobs; the parking brake lever on the right; the standby gear lever under a cover at the rear. | secondary | `flight-1995` |  |
| side consoles | The nose-wheel tiller is on the left console only. | secondary | `flight-1995` |  |
| windscreen panels | 4 count | secondary | `flight-1995` |  |
| upgrades | In service some aircraft got LCD displays (DU-875), Primus Elite, a newer FMS and ADS-B Out, so a cockpit of today can differ from photos of the 1990s. | manufacturer | `honeywell` |  |

## Operations

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| variant | The type certificate knows one model, the 328-100, in the standards Mod 00, 10, 20 and 30. The 328-110 is Mod 10; the 328-120 is Mod 20 and the 328-130 Mod 30. | secondary | `flight-1995` |  |
| min flight crew | 2 count | type certificate | `easa-tcds` |  |
| flaps takeoff | 12 deg | type certificate | `easa-tcds` |  |
| flaps landing | 32 deg | secondary | `bfu-dctob` | 20 deg is also a landing setting. |
| takeoff torque example | 95.4 percent | secondary | `flight-1995` | The computed torque bug on the day of the flight test. |
| propeller rpm takeoff | 1300 rpm | secondary | `flight-1995` | Condition levers at MAX, 100 % Np; also for the landing roll. |
| propeller rpm climb | 1100 rpm | secondary | `flight-1995` | 84.6 % Np. 100 % torque at this speed is just the max continuous power. |
| propeller rpm cruise | 1050 rpm | secondary | `flight-1995` | 80.7 % Np. |
| propeller np approach | 80 percent | secondary | `ntsb-n335ph` | About: the condition levers stay at their lowest governing position. |
| climb power height | 121.92 m (400 ft) | secondary | `flight-1995` | 400 ft radio height: the torque bugs fall to the climb value, and the propellers are then set to climb speed. |
| flap retraction speed | 140 kt | secondary | `flight-1995` | After take-off. |
| climb speed | 200 kt | secondary | `flight-1995` | Normal climb, indicated. |
| climb mach | 0.4 mach | secondary | `flight-1995` | Normal climb above 15,000 ft. |
| climb mach altitude | 4572 m (15000 ft) | secondary | `flight-1995` | 15,000 ft. |
| performance climb speed | 155 kt | secondary | `flight-1995` | Indicated. |
| performance climb mach | 0.38 mach | secondary | `flight-1995` | Above 25,000 ft. |
| performance climb mach altitude | 7620 m (25000 ft) | secondary | `flight-1995` | 25,000 ft. |
| descent speed below fl100 | 250 kt | secondary | `bfu-dctob` | A speed restriction named by a captain in the report. |
| gear down height | 609.6 m (2000 ft) | secondary | `bfu-dctob` | 2,000 ft radio height: one operator's rule. |
| approach torque min | 20 percent | secondary | `flight-1995` |  |
| approach torque max | 25 percent | secondary | `flight-1995` |  |
| approach torque one engine min | 35 percent | secondary | `flight-1995` |  |
| approach torque one engine max | 40 percent | secondary | `flight-1995` |  |
| approach speed additive max | 15 kt | secondary | `bfu-dctob` | One operator: half the crosswind component plus the gust, up to this. |
| stabilised speed margin max | 20 kt | secondary | `bfu-dctob` | One operator: stabilised between Vref and Vref plus this plus the wind correction. |
| stabilised sink rate max | 5.08 m/s (1000 ft/min) | secondary | `bfu-dctob` | 1,000 ft/min: one operator's rule. |
| reverse min speed | 60 kt | secondary | `bfu-dctob` | Reverse is not used below this. |
| condition levers back speed | 60 kt | secondary | `ntsb-n335ph` | About: on the landing roll the condition levers come back from MAX, which gives the tiller back. |
| example takeoff weight | 13931 kg (30712.6 lb) | secondary | `bfu-dctob` | An airline flight from Berlin to Mannheim. |
| example fuel | 2200 kg (4850.2 lb) | secondary | `bfu-dctob` | On board at take-off, same flight. |
| example trip fuel | 747 kg (1646.9 lb) | secondary | `bfu-dctob` | Trip and taxi, same flight. |
| example landing weight | 13214 kg (29131.9 lb) | secondary | `bfu-dctob` | Planned, same flight. |
| fleet built | 107 count | secondary | `flugzeuginfo` | Turboprops. AirlineGeeks' 217 is probably the whole family with the jets; neither figure is confirmed. 217 count according to `airlinegeeks`. |
| fleet in service 2019 | 58 count | secondary | `wikipedia-en` | Turboprops, August 2019. |
| fleet stored 2019 | 19 count | secondary | `wikipedia-en` | Turboprops, August 2019. |

## Planner

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| cruise normal fuel | {'ft': [17000, 21000, 25000, 29000, 31000], 'lb/h': [1313, 1170, 1065, 983, 953]} lb/h | estimate | estimate: Worked out from the trip tables, PDF pages 326 to 330: both engines, at about 25,000 lb, standard day; good to about 2 %. The speed is performance.typical_cruise_speed at every height. |  |
| cruise weight growth | {'ft': [17000, 31000], 'percent': [0.6, 2.0]} percent | estimate | estimate: What the cruise burns more for each 1,000 lb, from the 600 nm trips at 24,000 and 31,000 lb, PDF pages 326 to 330. Straight between the two heights. |  |
| climb | {'ft': [10000, 17000, 21000, 25000, 29000, 31000], 'lb': [24000, 28000, 30843], 'min': [[4.4, 7.8, 9.8, 12.3, 15.5, 17.3], [5.3, 9.5, 12.0, 15.3, 19.7, 22.1], [6.1, 10.9, 13.8, 17.8, 23.4, 26.7]], 'fuel_lb': [[143, 245, 298, 353, 411, 440], [174, 298, 364, 435, 515, 557], [198, 341, 418, 504, 607, 663]]} min | estimate | estimate: No table in the manual. From sea level, worked out with the model of tools/performance/, its two proposed values of issue #10 and the manual's fuel by height. The 1995 flight test took up to a fifth longer. |  |
| descent fuel | {'ft': [17000, 21000, 25000, 29000, 31000], 'lb': [340, 380, 425, 460, 480]} lb | estimate | estimate: What is left of the trip tables, PDF pages 326 to 330, after climb and cruise; good to about 50 lb. |  |
| descent rate | 1500 ft/min | estimate | estimate: A 3 degree path is 1,590 ft/min at 300 kt and 1,330 at 250 kt. |  |
| descent speed above fl100 | 265 kt | manufacturer | `aom-1` | PDF pages 321 to 330. |
| descent mach | 0.57 mach | manufacturer | `aom-1` | PDF pages 321 to 330. |
| trips | {'nm': [150, 300, 600, 1000], 'ft': [17000, 25000, 25000, 31000], 'lb': [900, 1430, 2500, 3630], 'min': [34, 65, 125, 207]} lb | manufacturer | `aom-1` | Trip fuel and time after a take-off at 28,000 lb, both engines, standard day: PDF pages 326 to 330. The 150 nm trip's height is our assumption. |
| landing distance flaps 32 | {'kg': [10000, 12000, 13000, 13600], 'sea level': [610, 655, 690, 715], '4000 ft': [645, 710, 755, 780]} m | manufacturer | `aom-1` | From 50 ft, no wind, level, not factored: curves on PDF pages 368 and 369, read to 10 m. |

## Aero

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| avl derivatives | {'name': ['CLa', 'Cma', 'CLq', 'Cmq', 'CYb', 'Clb', 'Cnb', 'Clp', 'Cnp', 'Clr', 'Cnr', 'CLd_elevator', 'Cmd_elevator', 'Cld_aileron', 'Cnd_aileron', 'Cnd_rudder', 'e', 'Xnp'], 'with_fuselage': [5.9774, -2.7085, 12.1096, -57.467, -0.63, -0.1009, 0.1332, -0.5749, -0.0141, 0.1927, -0.3035, 0.010403, -0.058757, -0.003537, 6.5e-05, 0.003825, 0.9812, 10.8102], 'without_fuselage': [5.7834, -4.3979, 15.2224, -60.6102, -0.6239, -0.0687, 0.2916, -0.5773, -0.0154, 0.1762, -0.3159, 0.010458, -0.058953, -0.003527, 5.6e-05, 0.003849, 0.9696, 11.4362]} per rad | estimate | estimate: Worked out by tools/run_avl.py with AVL 3.52 (vortex lattice) at a lift coefficient of 0.5: no viscosity, no stall, no propeller wash, and the fuselage only roughly, so both runs are given. Stability axes, about 25 % MAC; per rad, those of a control per degree; e is the span efficiency, Xnp the neutral point in m behind the datum. |  |

## Operators

Of the turboprop, past and present. A year is one in which a source shows the operator flying it.

| Operator | Country | Years | Notes | Source |
|---|---|---|---|---|
| Air Engiadina | Switzerland | 1993 | First operator: into service on 13 October 1993. | `airport-technology` |
| Horizon Air | USA | 1995 | Ordered 35 in May 1991; flying the type in August 1995. | `ntsb-n335ph` |
| Air Wisconsin | USA | not given |  | `wikipedia-en` |
| Lone Star Airlines | USA | not given |  | `wikipedia-en` |
| Mountain Air Express | USA | not given |  | `wikipedia-en` |
| PSA Airlines | USA | not given | As US Airways Express. | `wikipedia-en` |
| Atlantic Coast | USA | not given |  | `wikipedia-en` |
| Loganair and its predecessors | United Kingdom | about 1995 to 2019 | The Suckling and ScotAirways line; 24 years, ended 17 April 2019; five aircraft in all. | `ch-aviation` |
| City Star Airlines | Iceland and United Kingdom | 2006 |  | `aaib-tfcsb` |
| Minerva Airlines | Italy | 1999 | Flying for Alitalia; a 328-110. | `wikipedia-en` |
| Cirrus Airlines | Germany | 2008 |  | `bfu-dctob` |
| Welcome Air | Austria | 2006 | A 328-110. | `flugzeuginfo` |
| Sun-Air of Scandinavia | Denmark | 2019 | 12 aircraft, turboprops and jets together, in August 2019. | `wikipedia-en` |
| Private Wings | Germany | 2018 to 2024 | 9 or 10 aircraft in 2018 and 2019; still flying in 2024. | `sust-dcsue` |
| Rhein-Neckar Air / MHS Aviation | Germany | 2018 to 2019 | 3 aircraft; MHS took two that had flown for Loganair. | `wikipedia-en` |
| Eagle Air | Iceland | 2018 | One aircraft, received in 2018. | `airlinegeeks` |
| Central Mountain Air | Canada | 2018 to 2019 | 3 aircraft. | `wikipedia-en` |
| Dornier Aviation Nigeria | Nigeria | 2019 | 4 aircraft. | `wikipedia-en` |
| Xpress Air | Indonesia | 2019 | 6 turboprops. | `airlinegeeks` |
| SEAir International | Philippines | 2018 to 2019 | Once South East Asian Airlines; 2 aircraft. | `wikipedia-en` |
| Medavia | Malta | not given | One aircraft. | `wikipedia-en` |
| Avex Air Transport | South Africa | not given | One aircraft. | `wikipedia-en` |
| Paspaley Aviation | Australia | not given |  | `wikipedia-en` |
| People's | Austria and Switzerland | 2026 | Announced in October 2026. | `wikipedia-en` |
| AeroRescue | Australia | from 2006 | Search and rescue for the maritime safety authority: five aircraft, taken into use from April 2006 to February 2007, later replaced. | `wikipedia-en` |
| US Air Force, Special Operations Command | USA | not given | As the C-146A Wolfhound: 20 aircraft that had flown for airlines. | `wikipedia-en` |
| Botswana Defence Force Air Wing | Botswana | not given | One aircraft. | `wikipedia-en` |
| DLR | Germany | current in 2026 | Research aircraft D-CUPL, called UpLift. | `dlr` |

## Drawings and photos

Links only: nothing is copied from them.

- [Side view line drawing of the 328 and the 328JET (SVG, Wikimedia Commons)](https://commons.wikimedia.org/wiki/File:Dornier_Do_328_and_Fairchild_Dornier_328JET_profile_line_drawing.svg)
- [Photos from all sides, by registration and variant (Wikimedia Commons category)](https://commons.wikimedia.org/wiki/Category:Dornier_328)
- [Three-view drawing on the-blueprints.com (small preview without an account)](https://the-blueprints.com/blueprints/modernplanes/dornier-modern/73581/view/dornier_328)
- [Three-view drawing on the-blueprints.com, second sheet (small preview without an account)](https://the-blueprints.com/blueprints/modernplanes/dornier-modern/49796/view/dornier_328)
- [The manufacturer's page of the turboprop, with photos and a form to ask for its data sheet](https://www.deutscheaircraft.com/products/d328-turboprop)
- [Cockpit photo of a turboprop in flight, looking forward (Wikimedia Commons)](<https://commons.wikimedia.org/wiki/File:Aerocardal_(9318864545).jpg>)
- [Cockpit photo of the turboprop CC-ACG (Wikimedia Commons)](<https://commons.wikimedia.org/wiki/File:CC-ACG_Dornier_Do.328_Aerocardal_(8185491122).jpg>)
- [Cockpit photos (Wikimedia Commons category; some show the 328JET, with the same displays but other engine levers and engine pages)](https://commons.wikimedia.org/wiki/Category:Cockpits_of_Dornier_328)

## Sources

- `avl`: [AVL 3.52 by M. Drela and H. Youngren, run on our own description of the aircraft](https://web.mit.edu/drela/Public/web/avl/)
- `training-24`: Dornier 328-100 Mod 10 training manual, ATA chapter 24, electrical power, January 1996
- `training-73`: Dornier 328-100 Mod 10 training manual, ATA chapter 73, engine fuel and control, August 1995
- `pwc-training`: Pratt & Whitney Canada, small PW100 series training manual, August 2006
- `easa-tcds`: [EASA Type-Certificate Data Sheet EASA.A.096, Dornier 328 Series, Issue 09, 1 March 2023](https://www.easa.europa.eu/en/downloads/7337/en)
- `faa-tcds`: [FAA Type Certificate Data Sheet A45NM, Dornier 328-100, Revision 9, 10 February 2022 (copy hosted by Deutsche Aircraft)](https://assets.website-files.com/6100188f47c8fa044a609d7a/635144421e83f167ce7dfe85_TCDS%20FAA%20A45NM_Do328-100_Rev%209_2022-02-10.pdf)
- `easa-engine-tcds`: [EASA Type-Certificate Data Sheet IM.E.041, PW100 series engines, Issue 07, 20 December 2023](https://www.easa.europa.eu/en/downloads/7725/en)
- `flight-1995`: [H. Hopkins, A better pace-setter, Flight International flight test of the 328-110 with Dornier's chief test pilot, November 1995](https://www.flightglobal.com/a-better-pace-setter/12038.article)
- `bfu-dctob`: [BFU investigation report 1X001-08, Dornier 328-100 D-CTOB, Mannheim 2008 (in German), quoting the flight manual and the flight recorder](https://www.baaa-acro.com/sites/default/files/2021-06/D-CTOB.pdf)
- `aaib-gbwir`: [AAIB Bulletin 2/2006, Dornier 328-100 G-BWIR](https://assets.publishing.service.gov.uk/media/5422f348e5274a1317000473/Dornier_328-100__G-BWIR_2-06.pdf)
- `aaib-tfcsb`: [AAIB Bulletin 1/2008, Dornier 328-100 TF-CSB (copy hosted by the Icelandic investigation board)](https://www.rnsa.is/media/1411/m-04106_aig-21_tf-csb__lokaskyrsla_aaib_uk.pdf)
- `ntsb-n335ph`: [NTSB final report SEA95FA170, Dornier 328-100 N335PH, August 1995](https://asn.flightsafety.org/reports/1995/19950803_D328_N335PH.pdf)
- `sust-dcsue`: [Swiss Transportation Safety Investigation Board, report on Dornier 328-100 D-CSUE (2024)](https://www.sust.admin.ch/inhalte/AV-berichte/D-CSUE_SB_e.pdf)
- `aerossurance-5ndox`: [Aerossurance, summary of the investigation of the runway excursion of Dornier 328-100 5N-DOX (January 2019)](https://aerossurance.com/air-accidents-incidents/dornier-328-100-crossed-apron-during-runway-excursion/)
- `deutsche-aircraft-csi`: [Deutsche Aircraft, Customer Service Information CSI-328TP-2009-02, Engine Control Box Product Improvement](https://cdn.prod.website-files.com/6100188f47c8fa044a609d7a/6401aff6b6c95fce7a6c2ba0_CSI-328TP-2009-02%20Engine%20Control%20Box%20Product%20Improvement.pdf)
- `deutsche-aircraft`: [Deutsche Aircraft, D328 turboprop product page (read 2026-12-29)](https://www.deutscheaircraft.com/products/d328-turboprop)
- `support-sheet`: [328 Support Services GmbH, Dornier 328-100TP fact sheet (2013), as quoted by Wikipedia (DE), Dornier 328](https://de.wikipedia.org/wiki/Dornier_328)
- `honeywell`: [Honeywell Aerospace, Primus 2000 product page (read 2026-12-29)](https://aerospace.honeywell.com/en/learn/products/cockpit-systems-and-displays/primus-2000)
- `janes`: [Jane's All the World's Aircraft 1999-2000, pp. 145-146, as quoted by Wikipedia (EN), Dornier 328](https://en.wikipedia.org/wiki/Dornier_328)
- `wikipedia-en`: [Wikipedia (EN), Dornier 328: operators and fleet (read 2026-12-29)](https://en.wikipedia.org/wiki/Dornier_328)
- `wikipedia-pw100`: [Wikipedia (EN), Pratt & Whitney Canada PW100 (read 2026-12-29)](https://en.wikipedia.org/wiki/Pratt_%26_Whitney_Canada_PW100)
- `airfoils`: [D. Lednicer, The Incomplete Guide to Airfoil Usage](https://m-selig.ae.illinois.edu/ads/aircraft.html)
- `airport-technology`: [Airport Technology, Fairchild Dornier 328 project page (read 2026-12-29)](https://www.airport-technology.com/projects/fairchild-dornier-328/)
- `jetav`: [JetAv, Fairchild Dornier Do 328-120 description (read 2026-12-29)](https://jetav.com/fairchild-dornier-do-328-120/)
- `faa-acdb`: [FAA Aircraft Characteristics Database, for airport design (read 2026-12-29)](https://www.faa.gov/airports/engineering/aircraft_char_database/aircraft_data)
- `skybrary`: [SKYbrary, aircraft page D328 (read 2026-12-29)](https://skybrary.aero/aircraft/d328)
- `flugzeuginfo`: [flugzeuginfo.net, Dornier 328 data page (read 2026-12-29)](https://www.flugzeuginfo.net/acdata_php/acdata_do328_en.php)
- `dlr`: [DLR, research aircraft UpLift, Dornier 328-100 D-CUPL (read 2026-12-29)](https://www.dlr.de/en/research-and-transfer/research-infrastructure/research-aircraft-fleet/uplift-dornier-328-100)
- `jet-cards`: [Dornier 328JET pilot study flashcards, flashcardmachine.com (read 2026-12-29)](https://www.flashcardmachine.com/dornier-328j-studyflashcards.html)
- `training-06-300`: Dornier 328-300 training manual, ATA 06 Dimensions and areas: only a public abstract was seen, the pages were not read
- `aom-2`: Dornier 328-100 Airplane Operating Manual, Volume 2, issue of 25 October 1999 (read as a scan 2026-12-29)
- `aom-1`: Dornier 328 Airplane Operating Manual, Volume 1, Vision Airlines, January 2008 (pages are those of the PDF)
- `qrh`: Do328-100 Quick Reference Handbook, Vision Airlines, January 2008 (pages are those of the PDF)
- `training-22-jet`: Dornier 328-300 training manual, ATA chapter 22, autoflight, August 1999: the jet, not the turboprop
- `hartzell-159`: [Hartzell propeller application guide 159, entry of the HD-E6C-3B on the Dornier 328-110 (read 2026-12-29)](https://hartzellprop.com/MANUALS/159-0000-A.pdf)
- `ch-aviation`: [ch-aviation, Scotland's Loganair ends Do328 operations (2019)](https://www.ch-aviation.com/news/77582-scotlands-loganair-ends-do328-operations)
- `airlinegeeks`: [AirlineGeeks, Dornier Disappearing: The Remaining J328 Operators, 12 December 2019](https://airlinegeeks.com/2019/12/12/dornier-disappearing-the-remaining-j328-operators/)

## Not found

- Wing root chord, tip chord, sweep, dihedral and incidence, and a first-hand taper ratio: to be estimated from the span, the area and the three-view drawings.
- Fuselage outer width and height: measured from photos, data/airframe-shape.json.
- Door positions by frame or station: to be taken from photos and the side view.
- A certified operating empty weight and a max payload the sources agree on: the model uses 9,160 kg, the max zero fuel weight less a 3,450 kg payload.
- Tables of take-off torque for the PW119B: those of volume 1 of the operating manual (PDF pages 280 to 294) are the PW119C's, so upper bounds for ours.
- The time limits and the duty cycle of the engine start.
- Long-range cruise speed and fuel flow tables, single-engine rate of climb and ceiling, take-off speeds by weight and landing distance tables: to be worked out from the few measured points.
- The working pressure of the hydraulics between its two amber limits.
- The order and place of the EICAS gauges, the names of the guidance panel's buttons, the keys of the display controllers and the RMUs and the sections of the overhead panel: to be read off the cockpit photos.
- The manufacturer's data sheet of the 328-100 (behind a contact form on the manufacturer's page) and the 1991 Flight International description: the owner can ask the manufacturer for the first.
