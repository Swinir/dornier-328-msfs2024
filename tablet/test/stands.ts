/** Made-up stands for the page about the ground: what the simulator says about the parked aircraft. */
const ON = { GROUND_STANDS: 1, GROUND_BRAKE: 1, GROUND_TUG_THERE: 1, GROUND_TIME: 1000 };

export const STANDS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  shut: ON,
  served: { ...ON, GROUND_DOOR_0: 100, GROUND_DOOR_GOAL_0: 100, GROUND_DOOR_1: 40, GROUND_DOOR_GOAL_1: 100,
    GROUND_DOOR_2: 30, GROUND_POWER_THERE: 1, GROUND_POWER_ON: 1, GROUND_TUG_ATTACHED: 1 },
  taxi: { ...ON, GROUND_BRAKE: 0, GROUND_SPEED: 12, GROUND_TUG_THERE: 0, GROUND_DOOR_1: 100, GROUND_DOOR_GOAL_1: 100,
    GROUND_ENGINE_1: 1, GROUND_ENGINE_2: 1 },
  broken: { FAIL_GEN_LH: 2, FAIL_INV_1: 1, FAIL_TRU: 5, FAIL_PACK_RH: 2, FAIL_RATE: 1 },
};
