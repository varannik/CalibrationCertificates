# Register seed

`register.csv` holds the 126 Holcim instruments from the calibration register. `make seed ENV=<env> SITE=holcim`
uploads it and upserts on (site, tag); every created or changed row is written to the history.

| Column | Meaning |
|---|---|
| tag, unit, area, type, description, make, range, units, serial | As in the register; `unit` is Carbon Capture or Liquefaction. Empty serial means not recorded. |
| class | Audit risk class: S1 gas detection, S2 pressure relief, M CO2 accounting (Coriolis meters), Q product quality (humidity, dissolved oxygen), A analysers (pH), P process transmitters, I indication only (gauges). |
| interval_months | Calibration interval; 12 for every instrument in the current register. |
| last_calibrated, due_on | YYYY-MM-DD. Empty means unknown, which counts as overdue. |

The class was assigned from the instrument type and description (for example, Promass flow meters on CO2 product lines
are class M). Review it with the quality engineer before the first audit plan.
