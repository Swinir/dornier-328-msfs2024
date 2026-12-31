/** The brain's plan and navigation data in the simulator: Microsoft's avionics framework, npm package
 * @microsoft/msfs-sdk, https://github.com/microsoft/msfs-avionics-mirror. Its licence (MIT with an addendum) allows its
 * use in Microsoft Flight Simulator only. No other file of ours loads it, and only the page fms.js holds it.
 *
 * The plan lives in the framework's FlightPlan with whole legs, as its guidance will want them (issue #16). What the
 * pages need beside that goes into its user data. */
import { AirportFacilityDataFlags, AltitudeRestrictionType, EventBus, FacilityLoader, FacilityRepository,
  FacilitySearchType, FacilityUtils, FlightPlan, FlightPlanner, FlightPlanSegmentType, ICAO, LegDefinitionFlags, LegType,
  RunwayUtils, SpeedRestrictionType, UserFacilityType } from "@microsoft/msfs-sdk";
import type { Icao, Listener } from "../kit/facilities.ts";
import { FEET } from "../kit/planned.ts";
import { course, type Spot } from "../kit/geo.ts";
import { type Base, EMPTY, type Facility, type Keeper, type Leg, type Part, type Plan,
  type Runway } from "./fms_base.ts";
import { Brain } from "./fms_brain.ts";
import type { Shelf } from "./fms_stored.ts";
import { Planned } from "./fms_tablet.ts";

declare function GetStoredData(key: string): string | null;
declare function SetStoredData(key: string, words: string): unknown;
/** The framework's types ask for its own names of things that the simulator gives us as they are. */
type Any = any;
const METRES = 1852;
/** Places of one name, at most: the framework's own number. */
const MANY = 40;
/** Airports, VORs, NDBs, waypoints and the pilot's own places. */
const KINDS = /^[AVNWU]$/;
const value = ({ type, region, airport, ident }: Icao): Any => ICAO.value(type, region, airport, ident);

class SimBase implements Base {
  private readonly repository: FacilityRepository;
  private readonly loader: FacilityLoader;
  private airports: Any;

  constructor(bus: EventBus) {
    this.repository = FacilityRepository.getRepository(bus);
    this.loader = new FacilityLoader(this.repository);
  }

  async find(ident: string, near?: Spot): Promise<readonly Facility[]> {
    const names = await this.loader.searchByIdentWithIcaoStructs(FacilitySearchType.AllExceptVisual, ident, MANY);
    // the search gives longer names too
    const found = await this.loader.getFacilities(names.filter(one => one.ident.trim() === ident
      && KINDS.test(one.type)),
      AirportFacilityDataFlags.Minimal), far = (one: Facility) => near ? course(near, one).distance : 0;
    return (found.filter(Boolean) as Any as Facility[]).sort((a, b) => far(a) - far(b));
  }

  async load(icao: Icao): Promise<Facility | undefined> {
    const one = value(icao), airport = icao.type === "A";
    // beacons too are asked for as what they are: their place is the same
    const found = ICAO.isValueFacility(one)
      ? await this.loader.tryGetFacility(ICAO.getFacilityTypeFromValue(one) as Any,
      one, airport ? AirportFacilityDataFlags.All : undefined) : null;
    return found as Any ?? undefined;
  }

  async airway(name: string, from: Icao): Promise<readonly Facility[] | undefined> {
    const found = await this.loader.tryGetAirway(name, 0 as Any, value(from)).catch(() => null);
    return found?.waypoints as Any ?? undefined;
  }

  async airport({ lat, lon }: Spot, miles: number): Promise<Facility | undefined> {
    this.airports ??= await this.loader.startNearestSearchSessionWithIcaoStructs(FacilitySearchType.Airport);
    const { added } = await this.airports.searchNearest(lat, lon, miles * METRES, 1);
    return added[0] && this.load(added[0]);
  }

  runways(airport: Facility): readonly Runway[] {
    return RunwayUtils.getOneWayRunwaysFromAirport(airport as Any)
      .map(({ designation, latitude: lat, longitude: lon, course }) => ({ name: "RW" + designation, lat, lon,
        course }));
  }

  variation(place: Facility): number {
    return FacilityUtils.getMagVar(place as Any);
  }

  own(ident: string, { lat, lon }: Spot): Icao {
    const icaoStruct = ICAO.value("U", "", "", ident);
    this.repository.add({ icao: ICAO.valueToStringV1(icaoStruct), icaoStruct, name: ident, lat, lon, region: "",
      city: "",
      isTemporary: true, userFacilityType: UserFacilityType.LAT_LONG } as Any);
    return icaoStruct;
  }
}

const SEGMENTS: Readonly<Record<Part, FlightPlanSegmentType>> = {
  origin: FlightPlanSegmentType.Departure, departure: FlightPlanSegmentType.Departure,
  enroute: FlightPlanSegmentType.Enroute, arrival: FlightPlanSegmentType.Arrival,
  approach: FlightPlanSegmentType.Approach, destination: FlightPlanSegmentType.Destination,
  missed: FlightPlanSegmentType.MissedApproach,
};
const LIMITS = { at: AltitudeRestrictionType.At, above: AltitudeRestrictionType.AtOrAbove,
  below: AltitudeRestrictionType.AtOrBelow } as const;
/** Our own leg beside each of the framework's, and the rest of the plan beside its own. */
const LEG = "do328_leg", REST = "do328_plan";

class SimKeeper implements Keeper {
  private readonly planner: FlightPlanner;

  constructor(bus: EventBus) {
    // The framework's calculator of flown paths comes with the guidance: without it the page is a third smaller.
    const calculator: Any = { calculateFlightPath: async () => {} };
    this.planner = FlightPlanner.getPlanner("do328", bus, { calculator });
    this.planner.createFlightPlan(0);
  }

  read(): Plan {
    const plan = this.planner.getFlightPlan(0), legs = [...plan.legs()].map(leg => leg.userData[LEG] as Leg);
    if (!legs.length) return { ...EMPTY, ...plan.getUserData<object>(REST) };
    return { ...plan.getUserData<object>(REST), origin: plan.originAirportIcao,
      destination: plan.destinationAirportIcao,
      legs, active: Math.max(1, plan.activeLateralLeg) };
  }

  write({ legs, active, ...rest }: Plan): void {
    const plan = this.planner.getFlightPlan(0), batch = plan.openBatch("do328");
    for (let i = plan.segmentCount - 1; i >= 0; i--) plan.removeSegment(i);
    if (rest.origin) plan.setOriginAirport(value(rest.origin));
    else plan.removeOriginAirport();
    if (rest.destination) plan.setDestinationAirport(value(rest.destination));
    else plan.removeDestinationAirport();
    this.procedures(plan, rest);
    let last: Leg | undefined, segment = -1;
    legs.forEach((leg, i) => {
      const other = !last || SEGMENTS[last.part] !== SEGMENTS[leg.part] || last.via !== leg.via;
      if (other) plan.insertSegment(++segment, SEGMENTS[leg.part], leg.via);
      plan.addLeg(segment, this.leg(leg, i === 0), undefined, leg.part === "missed" ? LegDefinitionFlags.MissedApproach
        : LegDefinitionFlags.None);
      plan.setLegUserData(i, LEG, leg);
      if (leg.feet || leg.speed) {
        plan.setLegVerticalData(i, { ...(leg.feet && { altDesc: LIMITS[leg.limit ?? "at"],
          altitude1: leg.feet / FEET }),
          ...(leg.speed && { speed: leg.speed, speedDesc: SpeedRestrictionType.AtOrBelow }) });
      }
      last = leg;
    });
    plan.setUserData(REST, rest);
    if (legs.length) {
      plan.setLateralLeg(active);
      plan.setCalculatingLeg(active);
    }
    plan.closeBatch(batch);
  }

  /** What the guidance and other parts of the framework want to know of the procedures. */
  private procedures(plan: FlightPlan, { origin, destination, ...rest }: Omit<Plan, "legs" | "active">): void {
    const { departure, arrival, approach } = rest;
    if (origin && departure) {
      plan.setDeparture(value(origin), departure.index, departure.transitionIndex, departure.runwayIndex);
    } else plan.setDeparture();
    if (destination && arrival) {
      plan.setArrival(value(destination), arrival.index, arrival.transitionIndex, arrival.runwayIndex);
    } else plan.setArrival();
    if (destination && approach) plan.setApproach(value(destination), approach.index, approach.transitionIndex);
    else plan.setApproach();
  }

  private leg({ raw, icao, gap, at }: Leg, first: boolean): Any {
    if (gap) return FlightPlan.createLeg({ type: LegType.Discontinuity });
    if (raw) return FlightPlan.createLeg(raw);
    return FlightPlan.createLeg({ type: first ? LegType.IF : LegType.TF, fixIcaoStruct: icao && value(icao), ...at });
  }
}

/** The simulator's store for words that outlive a flight. Its calls come with /JS/dataStorage.js, which the page loads:
 * as the framework's own cockpits do. */
const PLANS = "DO328_FMS_PLANS";
const SHELF: Shelf = {
  read: () => typeof GetStoredData === "function" ? GetStoredData(PLANS) || null : null,
  write: words => { if (typeof SetStoredData === "function") SetStoredData(PLANS, words); },
};

/** The brain for the page of the simulator. The bus of events stays within the page: the other screens read plain
 * variables (fms_send.ts). `routes` is the listener of the planned route, of which a page may have one only. */
export function simBrain(routes: () => Promise<Listener>): Brain {
  const bus = new EventBus((() => ({ sendSyncedEvent: () => {} })) as Any, false);
  return new Brain(new SimBase(bus), new SimKeeper(bus), new Planned(routes), SHELF);
}
