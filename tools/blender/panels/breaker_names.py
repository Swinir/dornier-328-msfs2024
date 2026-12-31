"""What stands at every place of the breaker panels: names and amperes, facts read in the turboprop's operating manual,
AOM volume 2, PDF pages 231 to 236 (and 280, 288-296 for what the breakers feed).

A place is `first line~second line|amperes`; a star after the amperes stands for the white collar, a place without
amperes has a name but no breaker, "-" is an empty one. The ceiling's rows run from the rear (A) to the front (E), and
its places from left to right; those of the walls and of the panel behind
the first officer's seat (S to Z) from the top to the bottom and from left to right.

The owner's close photo of a turboprop's ceiling shows the same amperes at A5 to A23, B5 to B23, C5 to C24, D5 to D25
and E4 to E25, except at the three places of the head-up display (HGS), which are closed by caps as here.
"""
ROWS = {
    "A": ("STBY~ATT|2; STBY~ALT/ASI|2; STBY~INST LTS|2; CLOCK~1|1; EM~PWR|15; GCU~2|10; RMU1~PRI(A23)|5; "
          "DAU~CH 1B|1*; DAU~CH 1A|1; DAU~CH 2A|1; PFD~1|15*; MFD~1|15*; EICAS|15*; IAC~1|10*; ADC~1|1*; "
          "FD/AP&DISP~CTL1|3*; TONE~GEN1|1*; BACK-UP~BATT|15*; AOA/STALL~WARN LH|3; DC TIE~IND|3; TRU|7\u00bd; "
          "INV~1|15; RMU1~AUX(A7)|5; RMU2~AUX(U1)|5; AHRS 1~AUX(F1)|5; -; PFD~2|15*; MFD~2|15*"),
    "B": ("COM~2|10*; ADF~1|2; AUDIO~3|2; FMS~CDU|5*; STBY RUD~LIMIT(B12)|5; STBY AIL~TRIM(B10)|3; "
          "STBY ELEV~TRIM(B9)|3; -; ELEV~TRIM(B7)|3; AIL~TRIM(B6)|3; RUDDER~TRIM|3; RUDDER~LIMIT(B5)|5; "
          "GND~SPOILERS; FLAPS|7\u00bd; HGS~OHU; HGS~HCP; HGS~COMP; RAD~ALT 1|2; CLR DLY~HEAD|1; "
          "NAV~1|5; DME~1|2; ATC~1|5; COM~1|10; PAX~BRIEF; PAX~ADDRESS|7\u00bd; AUDIO~1|2; IAC~2|10*; ADC~2|1*"),
    "C": ("REFUEL~RH|3; BRAKE~PRSS IND|3; A-SKID~PRI(W3)|5; NWS|5; AP~SERVO|7\u00bd; YD~SERVO|3; NAV~LTS|3; "
          "WARN PANEL~PRI(C9)|3; WARN PANEL~AUX(C8)|3; GEAR~RETRACT|3; GEAR~EXTEND|3; -; FUEL~XFEED LH|3; "
          "ELPMP~LH|15*; JETPMP~LH|2; FUEL~SOV LH|1; FIRE~DET LH|3; FIRE~BOT LH|3; APU~FIRE DET|3; APU~FIRE BOT|2; "
          "FIRE~DET RH|3; FIRE~BOT RH|3; FUEL~SOV RH|1; JETPMP~RH|2; ELPMP~RH|15*; FUEL~XFEED RH|3; DAU~CH 2B|1*; "
          "AHRS 2~PRI(F2)|5*"),
    "D": ("LDG~LTS LH1|3; LDG~LTS LH2|20; DIMMER~AUX(V5)|15; -; CAB PRSS~PRI(X6)|3; ENG TQ LH~PRI(D12)|3; "
          "HYD STBY~PMP MAN|3; HYD SUB~BUS1|7\u00bd; HYD STBY~PMP AUTO|3; HYD SUB~ESS|7\u00bd; HYD~PRSS IND|3; "
          "ENG TQ LH~AUX(D6)|3; OIL~PRSS LH|1; FEATHER~LH|3; ECU LH~AUX(I1)|3*; IGN~LH|5; START~LH|5; PROP~SYNC|5; "
          "START~RH|5; IGN~RH|5; ECU RH~AUX(R4)|3*; FEATHER~RH|3; OIL~PRSS RH|1; ENG TQ RH~AUX(W1)|3; "
          "CAB PRSS~DUMP|3; CAB PRSS~BACKUP|1; LDG~LTS RH1|3*; LDG~LTS RH2|20*"),
    "E": ("ENG~BLEED LH|5; ECS~PACK LH|2; FLOW MODE~PRI(X2)|2; CAB~TEMP CTL|2; OXYG|3; ICE PROT~AIRF CYCLE|2; "
          "WIPER~LH|10; WS HEAT~SIDE LH|2; ICE PROT~PROP LH|2; ICE PROT~INTAKE LH|2; AOA~HEAT LH|10; "
          "EL-HORN LH~RUD-HORN|2; PITOT~HEAT LH|10*; DE ICE~PRSS LH|2; BLEED LEAK~DET LH|1; XBLEED~AUX(X3)|2; "
          "BLEED LEAK~DET RH|1; DE ICE~PRSS RH|2; ICE~DET|2; ICE PROT~AIRF SGL|2; PROXI~A|5; PROXI~C|5; "
          "TAT~HEAT|15*; WS HEAT~FRONT LH|2; WS HEAT~SIDE RH|2; -; ICE PROT~INTAKE RH|2; ICE PROT~PROP RH|2"),
    "F": ("AHRS1~PRI(A25)|5; AHRS2~AUX(C28)|5; -; ACARS; WX~RDR|7\u00bd; DATA~LOAD|1; NON ESS~1 IND|3; -; -"),
    "G": ("COM3; SELCAL; -; -; -; GPS~1|1; VLF~OMEGA; MLS1; RAD~ALT1|2"),
    "H": ("-; -; -; -; -; -; -; -; -"),
    "I": ("ECU LH~PRI(D15)|3; PROP OVSP~TEST LH|2; -; -; -; -; -; -; -"),
    "K": ("EM ECS LTS~PRI(Q1)|5; TAXI~LTS LH|7\u00bd; COCKPIT~READ LTS|3; PAX READ~LTS LH|10; CAB LTS~DIM CTL|3; "
          "CAB LTS~CENT|15; CAB LTS~LH-RH|15; PAX~SIGNS|3; LAVAT~SIGNS|3"),
    "L": ("EFIS~FAN|10; HX~FAN LH|2; REC~FAN AFT|1; GND~VENT FAN; ECS AIR~DIST VLV|2; -; -; -; -"),
    "M": ("-; -; -; -; -; -; NON ESS~2 IND|3; -; INV~2|15"),
    "N": ("CLOCK2|1; TON~GEN2|1; DISP~CTL2|1; -; AOA/STALL~WARN RH|3; -; -; PUSHER~PWR|20; PUSHER~CTL|3"),
    "O": ("-; ATC2|2; HF1; ENT-MENT|2; -; -; -; -; -"),
    "P": ("NAV2|5; DME2|2; ADF2|2; MLS2; RAD~ALT2|2; -; LORAN; -; -"),
    "Q": ("EM ECS LTS~AUX(K1)|5; -; TAXI~LTS RH|7\u00bd; LOGO~LTS|10; SERVICE~LTS|3; CKPT~CONS LTS|3; OBSERV~LTS|3; "
          "-; PAX READ~LTS RH|15"),
    "R": ("REC~FAN FNT|1; HX~FAN RH|2; AVIONIC~FAN|1; ECU RH~PRI(D21)|3; PROP OVSP~TEST RH|2; GALLEY~EQUIP|3; "
          "GALLEY~PWR|15; PITOT~HEAT RH|10; AOA~HEAT RH|10"),
    "S": ("ELV TRIM~IND LH|1; AIL TRIM~IND|1; -; -; GPWS|1; -; TCAS|2; -"),
    "T": ("ELV TRIM~IND RH|1; RUDDER~TRIM IND|1; -; -; FDR|1; CVR|1; HGS~DEU; -"),
    "U": ("RMU2~PRI(A24)|5; AUDIO~2|2; GPWS~IND|1; -; ACCEL|1; -; -; -"),
    "V": ("ANTI COLL~LTS|3; STROBE~LTS|5; WING~INSP LTS|10; BOARD~LTS|5; DIMMER~PRI(D3)|15; -; PROXI~B|5; PROXI~D|5"),
    "W": ("ENG TQ RH~PRI(D24)|3; -; A-SKID~SEC(C3)|5; -; WS HEAT~FRONT RH|2; STBY~PITOT HEAT|10; WIPER~RH|10; "
          "EL-HORN~RH|2"),
    "X": ("ECS PACK~RH|2; FLOW MODE~AUX(E3)|2; X-BLEED~PRI(E16)|2; CKPT~TEMP CTL|2; ENG BLEED~RH|5; "
          "CAB PRSS~AUX(D5)|3; -; -"),
    "Y": ("APU~START|3; APU~ECU|10; APU~GCU|10; APU~PWR|5; APU~BLEED|2; APU BLEED~LEAK DET|1; -; -"),
    "Z": ("AC~EXT|5; GCU~1|10; -; WATER~WASTE|3; -; REFUEL~LH|3; -; SMOKE DET~LAVAT|1"),
}
HEADINGS = {                                                 # beside each row: at its left end, at its right end
    "A": ("AVIONICS\nELEC", "AVIONICS\nELEC"), "B": ("AVIONICS\nCOM NAV", "AVIONICS\nCOM NAV"),
    "C": ("FUEL LDG\nAP LTS", "AVIONICS\nFUEL FIRE"), "D": ("LTS HYD\nCPCS ENG", "LTS\nCPCS ENG"),
    "E": ("ECS OXY\nICE PROT", "ECS PROXI\nICE PROT"), "F": ("AVIONIC\nELEC", ""), "G": ("COM\nNAV", ""), "H": ("", ""),
    "I": ("ENG", ""), "K": ("LTS", ""), "L": ("ECS", ""), "M": ("ELEC", ""), "N": ("AVIONIC\nSTALL", ""),
    "O": ("COM", ""), "P": ("NAV", ""), "Q": ("LTS", ""), "R": ("ECN EN\nICE PROT", ""),
    "S": ("INV 1", "INV 1"), "T": ("INV 2", "INV 2"), "U": ("AVIONIC", "AVIONIC"), "V": ("LTS\nPROXI", "LTS\nPROXI"),
    "W": ("ICE\nENG LDG", "LTS\nENG LDG"), "X": ("ECS\nCPCS", "ECS\nCPCS"), "Y": ("APU", "APU"),
    "Z": ("ELEC\nMISC", "ELEC\nMISC")}
UNSURE = {"A8", "A9", "A10", "E28", "G6", "G9", "M9", "O2", "U3"}   # the scan leaves a letter or figure open


def places(row):
    """The places of a row: (name in lines, amperes or "", has a collar)."""
    found = []
    for place in ROWS[row].split("; "):
        name, _, amperes = place.partition("|")
        found.append(("" if name == "-" else name.replace("~", "\n"), amperes.rstrip("*"), amperes.endswith("*")))
    return found
