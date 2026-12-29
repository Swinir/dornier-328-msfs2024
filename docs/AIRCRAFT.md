<!-- Written by tools/make_aircraft_doc.py from data/do328-110.json. Do not edit by hand. -->
# The real Dornier 328-110 in numbers

Every number the project knows about the real aircraft, each with its source. Tools and tests read them from
`data/do328-110.json` through `tools/datasheet.py`; this page is that file made readable.

Confidence, best first: **type certificate** (the authority's data sheet), **manufacturer**, **secondary** (a
book or article quoting them), **estimate** (our own, with how it was made).

## Geometry

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| length | 21.28 m (69.8 ft) | secondary | `janes` | 21.23 m according to `support-sheet`. |
| wingspan | 20.98 m (68.8 ft) | secondary | `janes` |  |
| height | 7.24 m (23.8 ft) | secondary | `janes` | 7.05 m according to `support-sheet`. |
| wing area | 40 m2 (430.6 ft2) | secondary | `janes` |  |
| aspect ratio | 11 ratio | secondary | `janes` |  |
| airfoil | Do A-5 name | secondary | `airfoils` |  |

## Weights

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| empty | 8920 kg (19665.2 lb) | secondary | `janes` |  |
| max takeoff | 13990 kg (30842.7 lb) | secondary | `janes` |  |
| max payload | 3450 kg (7605.9 lb) | manufacturer | `support-sheet` |  |
| fuel capacity | 4268 L (1127.5 gal) | secondary | `janes` |  |

## Cabin

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| seats | 32 count | manufacturer | `support-sheet` | 30 to 33 seats, three abreast. |

## Powerplant

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| engines | 2 count | secondary | `janes` |  |
| engine model | Pratt & Whitney Canada PW119B name | secondary | `janes` |  |
| takeoff power | 1625 kW (2179.2 hp) | secondary | `janes` | The two figures are probably different ratings of the same engine. 1400 kW according to `support-sheet`. |

## Propeller

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| model | Hartzell HD-E6C-3B name | secondary | `janes` |  |
| blades | 6 count | secondary | `janes` |  |
| diameter | 3.6 m (11.8 ft) | secondary | `janes` |  |

## Performance

| What | Value | Confidence | Source | Notes |
|---|---|---|---|---|
| max cruise speed | 620 km/h (334.8 kt) | secondary | `janes` | True airspeed at 6,100 m. |
| service ceiling | 9450 m (31003.9 ft) | manufacturer | `support-sheet` | 9492 m according to `janes`. |
| range | 1852 km | secondary | `janes` | Jane's: at 9,450 m with reserves for a 100 nm diversion and a 45 min hold. The support sheet's figure is with 32 passengers. 1310 km according to `support-sheet`. |

## Sources

- `janes`: [Jane's All the World's Aircraft 1999-2000, pp. 145-146, as quoted by Wikipedia (EN), Dornier 328](https://en.wikipedia.org/wiki/Dornier_328)
- `support-sheet`: [328 Support Services GmbH, Dornier 328-100TP fact sheet (2013), as quoted by Wikipedia (DE), Dornier 328](https://de.wikipedia.org/wiki/Dornier_328)
- `airfoils`: [D. Lednicer, The Incomplete Guide to Airfoil Usage](https://m-selig.ae.illinois.edu/ads/aircraft.html)
