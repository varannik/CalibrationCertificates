# Calibration / Verification Intervals by Instrument Type and Risk-Based Interval Setting (CO2 capture & liquefaction plant)

Research date: December 2026. Status labels used below: **[MFR]** = manufacturer document; **[STD]** = standard / guidance body; **[REG]** = regulation; **[CONV]** = industry convention or vendor marketing figure (not a requirement); **[SNIPPET]** = taken from a search-result summary of the page, not read in full, so treat as lower confidence.

## 1. What intervals do manufacturers recommend, and what do long-term stability specs imply?

### Takeaway
Most process-instrument manufacturers do **not** publish a fixed recalibration interval. Instead they publish long-term stability specs and leave the interval to the user. Emerson states this outright for DP transmitters and gives a method for turning a stability spec into an interval. The exceptions with explicit numbers are: Panametrics moisture/dew-point probes (6–12 months, typically annual); Endress+Hauser's illustration of Heartbeat-verified Coriolis meters (wet calibration about every 2.5 years instead of every 6 months); and a de facto 12-month convention for gauges, temperature instruments and thermal mass meters. Modern smart pressure transmitters (0.1–0.2 % URL drift over 5–15 years) can support intervals of 2–8+ years when the turndown is low. The interval shrinks quickly at high turndown.

### Cited Findings

**Table-ready summary (interval figures with source and status)**

| Instrument class (plant examples) | Interval / figure found | Status | Source |
|---|---|---|---|
| DP / pressure transmitters, general | "Manufacturers of differential pressure transmitters generally don't explicitly recommend calibration intervals"; the interval can be extrapolated from specs | [MFR] | [Emerson TN 00840-1900-4801 (2021)](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf) |
| Rosemount 3051S Ultra / 3051S Classic / 3051C / 2051C | Calculated intervals of 104 / 71 / 47 / 20 months, for stability classes of 15 / 15 / 10 / 5 years. Worked case: ±0.5 % of span requirement, 250 inH2O span on a 1000 inH2O URL sensor, 1400 psig static, ±50 °F ambient | [MFR] (application-specific example) | [Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf) |
| Rosemount 3051 stability | 0.2 % of URL over 10 years | [MFR][SNIPPET] | [Rosemount 3051 PDS](https://d1-live.emerson.com/documents/automation/product-data-sheet-rosemount-3051-pressure-transmitter-en-73134.pdf) |
| E+H Cerabar PMP51(B) stability | 0.1 % URL/year; 0.2 % URL/5 years; 0.25 % URL/10 years (PMP51B datasheet hosted by a third party) | [MFR][SNIPPET] | [PMP51 datasheet copy](https://invertwell.com/content/20230704/pdf/PMP51-AA12IA1HGBGRJA1.pdf) |
| E+H Cerabar PMC51B (sibling, ceramic) | 0.10 % URL/year; 0.25 % URL/5 years; 0.40 % URL/10 years. Conflicts with the PMP51B multi-year figures above. Verify against the official TI01508P | [MFR][SNIPPET] | [E+H PMC51B page](https://www.nz.endress.com/en/field-instruments-overview/pressure/pressure-transmitter-cerabar-pmc51b) |
| Cerabar M PMC51/PMP51 (2012 launch) | 0.1 % URL/year and 0.25 % URL/5 years | [MFR][SNIPPET] | [Automation.com launch article](https://www.automation.com/article/endresshauser-introduces-cerabar-m-pressure-transm) |
| WIKA calibration service (pressure) | Electrical and mechanical pressure measuring instruments listed at 1 year; pressure balances at 5 years (appears to be a service-lab recommendation) | [MFR][SNIPPET] | [WIKA US calibration service](https://www.wika.com/en-us/calibration_service_for_pressure_measuring_instruments.WIKA) |
| Bourdon-tube gauges | "no organization sets calibration intervals"; "Typically, the suggested time to check instrument calibration is once every 12 months" | [CONV] (Ashcroft, a gauge manufacturer) | [Ashcroft blog](https://blog.ashcroft.com/pressure-gauge-calibration-interval) |
| Bourdon-tube gauges (WIKA) | Customer designates the interval. Gauges that exceed spec within an interval should move to a shorter interval after repair. Gauges with non-removable rings and low-cost gauges are not intended for recalibration | [MFR][SNIPPET] | [WIKA blog – pressure gauge calibration](https://blog.wika.com/us/knowhow/pressure-gauge-calibration/) |
| Temperature instruments (WIKA) | Recommended calibration interval for temperature instruments is one year | [CONV][SNIPPET] (marketing blog; exact page not confirmed) | [WIKA blog – drift detection](https://blog.wika.com/us/products/temperature-products/temperature-assemblies-that-detect-sensor-drift/); [WIKA T38 blog](https://blog.wika.com/products/temperature-products/temperature-transmitter-t38-doesnt-give-drift-a-chance/) |
| RTD temperature transmitters | Beamex example: for ±0.50 % of span RTD transmitters with consistent drift, the optimum interval is 18–24 months | [CONV][SNIPPET] | [Beamex blog – optimal calibration parameters](https://blog.beamex.com/optimal-calibration-parameters-for-process-instrumentation) |
| Coriolis (E+H Promass 300 with Heartbeat) | Illustration: 6-monthly wet calibration "based on the manufacturer's recommendation" versus bi-monthly Heartbeat verification plus wet calibration "only once every 2.5 years"; "extend calibration cycles by a factor of five or higher" | [MFR] vendor claim | [E+H WP01040L (2016)](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf) |
| Thermal mass (Sierra) | No Sierra interval found. Sierra says that if a thermal sensor drifts it must return to the factory, and that its "dry" sensor design minimises drift. Industry claim: "most manufacturers recommend… returned to the factory annually" | [MFR] / [CONV][SNIPPET] | [Sierra in-situ white paper](https://www.sierrainstruments.com/userfiles/file/wp-sierra-in-situ.pdf); [Sage Metering](https://sagemetering.com/applications/gas-type/thermal-mass-flow-meter-calibrations/) |
| Vortex (generic; Rosemount 8800 as reference) | No fixed interval. Uses a stepwise verification hierarchy (electronics check with the internal signal generator, then sensor checks), with wet calibration as a last resort; "no moving parts that require routine maintenance" | [MFR][SNIPPET] | [Emerson 8800D calibration-verification TN](https://d1-live.emerson.com/documents/automation/technical-note-calibration-verification-practices-vortex-flowmeters-hart-protocol-model-8800d-rosemount-en-87720.pdf) |
| Moisture / dew point (Panametrics) | "recalibration every six to twelve months depending on application"; "The typical recalibration cycle is once a year"; older PM880 manual: recalibrate "approximately once a year, regardless of the probe's condition" | [MFR][SNIPPET] | [HygroPro XP datasheet](https://irp.cdn-website.com/bd9e5636/files/uploaded/HygroPro-XP-Datasheet-English-1.pdf); [Panametrics field-validation WP](https://dam.bakerhughes.com/asset/55b5a86a-8dbc-43c8-8389-7732c406c250/The-Proper-Mechanisms-for-Field-Validating-Moisture-Analyzers-White-Paper.pdf); [PM880 manual](https://www.manualslib.com/manual/2010755/Ge-Pm880.html?page=192) |
| pH (online) | Yokogawa: "Once a month", always two-point (pH 7 then pH 4) | [MFR] | [Yokogawa pH calibration best practice](https://yokogawa.com/us/library/resources/faqs/ph-calibration-best-practice-thursdaytip-8) |
| DO (Pentair Haffmans optical) | Marketing only: OGM in-line meter has "no need for frequent calibration"; portable o-DGM "No regular calibration required"; calibration beaker supplied. No interval published | [MFR] marketing [SNIPPET] | [Pentair Haffmans OGM page](https://xflow.pentair.com/content/ift/foodandbeverage/en/products/haffmans-in-line-optical-o2-meter-ogm.html); [Haffmans o-DGM page](https://goyenmecair.pentair.com/content/ift/foodandbeverage/en/products/haffmans-portable-optical-o2-tpo-meter-o-dgm.html) |
| Calibrators / general Fluke products | "The most common time interval is one year". Specs are designed so that ">95 percent of the population… will meet all specifications" at the end of the published interval | [MFR] | [Fluke – establishing intervals](https://www.fluke.com/en-in/learn/blog/temperature-calibration/establishing-calibration-intervals-fluke-products) |

**Emerson method for turning a stability spec into an interval** ([Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf))
- Five steps: (1) set the required installed performance; (2) define operating conditions (ambient temperature swing, static pressure); (3) calculate Total Probable Error, TPE = √(reference accuracy² + ambient temperature effect² + static-pressure effect²); (4) find the stability spec; (5) interval = (required performance − TPE) ÷ stability drift per unit time, in consistent engineering units.
- Worked example: required ±1.25 inH2O, TPE ±0.387 inH2O, drift ±0.00833 inH2O/month (±0.15 % URL over 15 years on a 1000 inH2O URL, i.e. 1.5 inH2O) → (1.25 − 0.387)/0.00833 = **104 months**.
- Cap: when the span is at or near URL, the calculation can exceed the published stability period. In that case "the calibration interval should be limited to the stability specification shown."
- Regulatory hook relevant to CO2: Emerson notes that 40 CFR Part 98 (US Mandatory GHG Reporting) recommends recalibrating DP transmitters used in flow applications "annually or at the minimum frequency specified by the manufacturer." This is a secondary citation of the regulation via Emerson.

**Heartbeat / Coriolis specifics** ([E+H SD01642D, Promass 300 Heartbeat, 2022](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)) – see Q3 for detail.

### Inferences
- **Turndown dominates the stability-derived interval.** The following is my own calculation using Emerson's method and illustrative assumptions, not a vendor figure. Take a PMP51 with 0.1 % URL/yr drift, a ±0.5 % of span requirement, and an assumed TPE of 0.2 % of span:
  - At span = URL (1:1): margin 0.3 % span, drift 0.1 %/yr, interval ≈ 3 years.
  - At 4:1 turndown: drift becomes 0.4 % of span/yr, interval ≈ 9 months.
  - Plants should therefore record URL and calibrated span in the calibration database so the interval can be justified per tag.
- Typical interval set for a CO2 capture/liquefaction plant, synthesised from the table above. These are starting points to be adjusted by as-found data, not requirements:

| Class | Typical starting interval |
|---|---|
| Smart pressure / DP transmitters | 12–24 months (critical); 24–48+ months (stable, low turndown) |
| Bourdon gauges | 12 months [CONV]; indication-only gauges may be functional check or replace |
| Temperature transmitters / RTDs | 12–24 months |
| Thermocouples | Shorter, or in-use-time based (OIML D10 Method 3, see Q6) |
| Coriolis with Heartbeat | Periodic Heartbeat verification (monthly to annual), with wet calibration extended to multi-year where risk allows |
| Thermal mass | 12 months [CONV] |
| Vortex | Verification-based |
| Turbine | Wear-driven, typically annual (convention, not verified) |
| Dew point | 6–12 months [MFR] |
| pH | Weekly to monthly field 2-point calibration, plus periodic transmitter/loop check |
| Optical DO | Periodic verification per manufacturer; low drift claimed |

- Danfoss MBS 3000/AKS 3000 are low-cost OEM/refrigeration transmitters. They are likely to be treated as "replace on failure / functional check" rather than recalibrated. This is an inference; no Danfoss source was found.

### Gaps
- No manufacturer interval was found for: Danfoss MBS 3000/AKS 3000, Honeywell pressure or humidity transmitters, General Gauges, Radix temperature products, "Messtechnik" vortex/turbine meters, Forbes Marshall pH, or Sierra thermal mass meters (Sierra service pages give no interval).
- "Deltabar PMD50" does not appear to be a current E+H model name. It may be PMD55/PMD55B or PMD75. Its stability spec was not retrieved.
- The official E+H TI00436P / TI01508P long-term stability tables were not read directly. The PMP51B multi-year values conflict between sources.
- The Pentair Haffmans in-line DO manual was not found. A document named "iom-hf-dox" on watts.com could not be parsed, and its relation to Haffmans is unknown.

## 2. What do industry practices, standards and guides say? (ILAC-G24/OIML D10, NIST, Beamex/Fluke/Emerson, IEC 61511, API MPMS, OIML R117/R137)

### Takeaway
No standard mandates a universal interval for process instruments. ILAC-G24/OIML D10 states "There appears to be no universally applicable single best practice." It requires the initial interval to be based on the manufacturer's recommendation, use severity, environment, required uncertainty and pooled data, and then reviewed using data, not "engineering intuition." For SIS loops, IEC 61511 derives the proof-test interval from the PFDavg target. Annual is common but not mandated. Custody-transfer (API MPMS) frequencies are set by contract or regulation and were not found in open sources.

### Cited Findings
- **ILAC-G24 / OIML D 10:2007**, factors for interval determination: required uncertainty; risk of exceeding MPE; cost of correction if the instrument was wrong for a long period; instrument type; tendency to wear and drift; manufacturer's recommendation; extent and severity of use; environment (climate, vibration); trend data from previous calibrations; maintenance history; cross-check frequency; frequency and quality of intermediate checks; transport; personnel training — [ILAC-G24/OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- ILAC-G24/OIML D10, initial interval: "based on… the instrument manufacturer's recommendation; expected extent and severity of use; the influence of the environment; the required uncertainty… maximum permissible errors (e.g. by legal metrology authorities)… influence of the measured quantity (e.g. high temperature effect on thermocouples); and pooled or published data about the same or similar devices" — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- ILAC-G24/OIML D10: "'engineering intuition' which fixed the initial calibration intervals, and a system which maintains fixed intervals without review, are not considered as being sufficiently reliable and are therefore not recommended" — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- ILAC-G24/OIML D10, independently of the interval: "the laboratory should have an appropriate system to ensure the proper functioning and calibration status… between calibrations." This is the basis for intermediate checks — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- A 2022 revision (ILAC-G24:2022 / OIML D 10:2022) exists. Its wording was not verified here — [CAI copy, ILAC-G24:2022](https://www.cai.cz/wp-content/uploads/2023/09/01_08-P030-ILAC-G24_2022_20230915.pdf) [SNIPPET]
- ISO 9001 clause 7.6 (2000/2008), quoted in OIML D10: "Where necessary to ensure valid results, measuring equipment shall: a) be calibrated or verified at specified intervals, or prior to use, against measurement standards traceable to international or national measurement standards" — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf); also [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- ISO 9001:2008 7.6 also requires the organization to "assess and record the validity of the previous measuring results when the equipment is found not to conform" — [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- **NIST GMP 11 (2019)**, for lab standards:
  - "as needed" intervals "are not acceptable alone".
  - Acceptable model statement: "calibrations are conducted on an annual basis and may be extended based on demonstrated control… but will not exceed five years".
  - Legal-metrology lab intervals may not exceed 10 years without exceptional analysis.
  - Example initial intervals for lab standards: 100 Ω PRTs 12 months; SPRT 36 months; hygrometer 24 months; barometer 12 months; digital thermometer 12 months.
  - New liquid-in-glass thermometers are to be checked monthly at the ice point for the first six months.
  - Source: [NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)
- **Beamex survey (March 2010, all sectors):** 56 % of respondents calibrated no more than once a year. In pharma, 59 % calibrated once a year and 30 % twice a year — [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- Beamex (updated blog): the "once a year" rule "may not be fit for all purposes". The manufacturer's recommendation is an "easy and good starting point". Process tolerances should come from process requirements; using the transmitter's spec as the tolerance everywhere is bad practice — [Beamex blog update](https://blog.beamex.com/how-often-to-calibrate-update)
- Fluke: the customer, not the lab, sets the interval. Under ISO/IEC 17025 a lab may not recommend an interval unless the customer agrees. Fluke recommends NCSL RP-1 "Establishment and Adjustment of Calibration Intervals" — [Fluke blog](https://www.fluke.com/en-in/learn/blog/temperature-calibration/establishing-calibration-intervals-fluke-products)
- Emerson, customer-reported required installed performance by service class: Safety & Plant Efficiency Control 0.5 %; Regulatory Control 1.0 %; Supervisory Control 1.5 %; Monitoring & Optimization 2.0 % of calibrated span — [Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)
- **IEC 61511 (SIS)** [SNIPPET]:
  - The proof-test interval is calculated from the PFDavg target (PFDavg ≈ λDU × PTI/2 plus diagnostic terms) — [E+H SIS chemical WP](https://www.us.endress.com/_storage/asset/9298527/storage/master/file/47932763/download/EH-SISchemicalWP20.pdf); [Texas A&M thesis](https://oaktrust.library.tamu.edu/bitstream/1969.1/193524/1/Goteti%2c%20Prasad.pdf)
  - Proof-test coverage below 100 % reduces the effective interval — [Emerson proof-testing paper](https://www.emerson.com/documents/automation/ensuring-safety-compliance-optimized-proof-testing-en-725846.pdf)
  - Partial proof tests should overlap so that together they test all SIF functionality — [Control Global](https://www.controlglobal.com/articles/2019/how-to-develop-sif-proof-tests/)
  - E+H notes that users must set calibration-verification intervals alongside proof-test intervals — [E+H SIS WP](https://www.us.endress.com/_storage/asset/9298527/storage/master/file/47932763/download/EH-SISchemicalWP20.pdf)
- E+H Promass 300: "In the case of measuring devices that are used in safety-related applications according to IEC 61508, the SIL mode must be disabled in order to use the Heartbeat Verification feature" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- **API MPMS** [SNIPPET]:
  - Ch. 4.8 covers operation of proving systems — [Emerson prover WP](https://emerson.com/documents/automation/white-paper-guidelines-for-selection-operation-of-provers-micro-motion-elite-coriolis-flow-meters-en-3845090.pdf)
  - Ch. 5.6 covers Coriolis meters for liquid hydrocarbons, using a pulse scaling factor rather than a fixed K-factor — [Emerson prover troubleshooting guide](https://emerson.com/documents/automation/guide-guidelines-for-troubleshooting-operation-of-provers-elite-coriolis-flow-meters-micro-motion-en-3845086.pdf)
  - US example of event-based reproving: 43 CFR 3174.11 requires proving after initial installation, after Coriolis meter zeroing and after changes in mounting conditions, and bars composite meter factors on Coriolis meters — [eCFR 3174.11](https://ecfr.io/Title-43/Section-3174.11)
- E+H Promass 300: Heartbeat Verification "can be used without restriction on a custody-transfer (CT) measuring device in the custody transfer mode" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)

### Inferences
- For a CO2 plant, the defensible position is a documented procedure that does the following, in line with OIML D10 and ISO 9001:
  1. Assigns initial intervals per class from manufacturer data and convention.
  2. Records as-found/as-left results.
  3. Reviews intervals on data, using staircase or control-chart methods.
- SIF transmitters should have a calibration/proof-test interval no longer than the PTI in the SRS. Annual (often aligned with turnarounds) is common practice, but it is a design output, not a standard default.
- CO2 custody-transfer or fiscal meters (if any, e.g. sales of liquefied CO2, or CCS/ETS MRV reporting) fall under contract and national legal metrology or emissions-reporting rules, which usually override plant-internal risk methods.

### Gaps
- The full text of IEC 61511-1 clause 16 and of API MPMS Ch. 4.8 / 5.6 was not accessible. Their specific proving or reproving frequencies (e.g. per-batch, monthly, or volume-based) could not be confirmed.
- OIML R 117 (dynamic measuring systems for liquids) and OIML R 137 (gas meters) were not researched. No in-service verification periods were found. In practice these are usually set by national legal-metrology law (unverified).
- UK HSE OG-00054 (proof testing) returned 404.
- No ISA-published interval table was found.

## 3. Endress+Hauser Heartbeat Technology: can in-situ verification extend or replace wet calibration?

### Takeaway
Heartbeat Verification is TÜV-certified as a traceable verification under ISO 9001:2015 §7.1.5.2 a). E+H positions it as able to extend wet-calibration intervals substantially, by roughly 5× in its illustrative example. E+H's own manual states that it does **not** fully replace flow calibration: "Confirmation of compliance with the flow specification with 100 % test coverage can only be obtained by verifying the primary measured variable (flow) by means of recalibration or proving." The user remains responsible for specifying the verification interval.

### Cited Findings
- Certification: "Traceable verification according to DIN EN ISO 9001:2015, Section 7.1.5/7.1.5.2 a)"; certification by an independent body; test results with total test coverage (TTC) specified. "According to the standard, the user is responsible for specifying the verification interval" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- TTC = (λTOT − λdu)/λTOT, calculated by FMEDA per IEC 61508. The TTC value is given in the product-specific TÜV certificate and depends on configuration (e.g. 4–20 mA HART output, min/max alarm recognised, factory diagnostic settings) — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- Heartbeat Verification checks "device-internal parameters that are correlated with flow measurement (secondary measured variables)" against factory reference values. A flow calibration "assesses the flow measuring performance directly (primary measured variable)" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- "Confirmation of compliance with the flow specification with 100 % test coverage can only be obtained by verifying the primary measured variable (flow) by means of recalibration or proving" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- The calibration factor and zero point shown on the report "must correspond to those from the last calibration or repeat calibration in order to comply with factory specifications" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- The Flow Verification DTM trend analysis "can be used for assessment purposes, e.g. to be able to extend recalibration intervals" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- If verification fails twice, the remedies include "Check the calibration or calibrate the measuring device… the 'as found' measuring device state is recorded and the actual measured error is determined" — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- Practical details:
  - Standard verification takes about 60 s; the device keeps measuring and outputs are unaffected.
  - The device stores 8 results FIFO, so archive them via DTM from the 9th onward.
  - E+H recommends an initial verification at commissioning.
  - Current-output limits are ±1 % / ±100 µA for standard verification. For extended verification they are 4 mA ±1 % and 20 mA ±0.5 %, using external meter recommendations of ±0.2 % DC current uncertainty.
  - The report is valid only if Heartbeat is activated and the verification is performed by an operator the customer has tasked with it, or by E+H or an authorised provider.
  - Source: [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- Heartbeat Monitoring parameters (HBSI ±4 % range, oscillation damping, signal asymmetry, frequency fluctuation) detect build-up, corrosion/abrasion and multiphase flow. HBSI cycle time is 0.5–4320 h, default 12 h — [E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)
- E+H white paper:
  - "These qualitative verification results have the same value as a wet calibration and can be used in an equal manner to prove the device under test is still fit for the defined operation."
  - Self-diagnostic coverage "of 94% or higher (in accordance with IEC 61508)".
  - Example: wet calibration every 6 months becomes bi-monthly verification plus wet calibration "once every 2.5 years", with "80% savings on maintenance cost".
  - "Performing regular verification… can extend calibration cycles by a factor of five or higher."
  - Vendor claims: [E+H WP01040L](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf)
- E+H web pages claim at least 80 % time saving versus wet calibration and longer calibration cycles for Promass 100/300/500 [SNIPPET] — [E+H GMP Heartbeat page](https://www.de.endress.com/en/industry-expertise/life-sciences/gmp-calibration-heartbeat-verification)
- Comparable approaches from other vendors: Emerson's 8800D vortex verification hierarchy, with wet calibration only if the earlier steps indicate it [SNIPPET] — [Emerson 8800D TN](https://d1-live.emerson.com/documents/automation/technical-note-calibration-verification-practices-vortex-flowmeters-hart-protocol-model-8800d-rosemount-en-87720.pdf). OIML D10's Method 4 "black-box" in-service checking (full calibration only when the check fails) — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)

### Inferences
- Heartbeat fits OIML D10's Method 4 (in-service "black-box" checking). OIML D10 rates this method's reliability as "high", with the caveat that "the instrument may be failing on some parameter not measured by the 'black box'". That caveat maps to the TTC < 100 % and to the zero-point and process effects (wet gas, two-phase flow) that Heartbeat does not fully cover.
- Suggested position for Promass 300 in CO2 service:
  - Treat a Heartbeat "Passed" report as the routine periodic verification record (e.g. every 1–6 months, or before critical campaigns).
  - Keep a longer-interval wet calibration or proving, e.g. 3–5 years for process/control duty (this is my extrapolation from E+H's 5× claim).
  - Custody transfer, fiscal/ETS reporting or SIL duty may require more.
  - Trigger an unscheduled wet calibration on any repeated "Failed" or an HBSI trend.
  - Also do periodic zero checks at stable no-flow conditions, since zero is affected by installation.

### Gaps
- No independent (non-E+H) field study quantifying Heartbeat-extended intervals was found.
- No regulator or notified-body statement was found on accepting Heartbeat in place of proving for custody transfer.
- No Heartbeat SD was retrieved for Cerabar/Deltabar B-series pressure transmitters, so whether pressure Heartbeat carries the same TÜV claim is unverified.

## 4. pH and dissolved-oxygen analysers (and dew point): frequent field calibration vs formal annual certificate

### Takeaway
For electrochemical pH, the industry norm is frequent **user field calibration** against certified buffers: monthly per Yokogawa, weekly where regulations require it, and more often in fouling service. This is fundamentally different from an annual third-party certificate. The sensor is a consumable and drifts in days to weeks, so an annual certificate on the sensor is of limited value. Formal periodic calibration applies to the transmitter electronics/loop and to the reference buffers (which carry their own certificates). Optical DO (Haffmans) is marketed as low-drift with infrequent calibration. Dew-point probes are the opposite case: they need **factory or lab recalibration every 6–12 months**, with field validation in between.

### Cited Findings
- Yokogawa: calibrate "Once a month"; "Always do a two-point calibration", starting with the pH 6.86/7.0 buffer and then pH 4.01. "More frequent calibration could indicate: increased frequency of cleaning is needed; the wrong reference system is used in the application" — [Yokogawa](https://yokogawa.com/us/library/resources/faqs/ph-calibration-best-practice-thursdaytip-8)
- New Jersey DEP (regulatory example for continuous pH monitors, water/wastewater): calibrate weekly at minimum, with at least two points about 3 pH units apart [SNIPPET] — [NJ DEP continuous pH calibration](https://www.nj.gov/dep/enforcement/oqa/docs/Continuous%20pH%20calibration.pdf)
- Mettler-Toledo: the interval depends on process conditions, sensor type and criticality. Slope below about 92 % indicates the sensor is near end of life. Alkaline buffers absorb CO2 from air, which is relevant in a CO2 plant [SNIPPET] — [Mettler-Toledo in-line pH calibration](https://www.mt.com/my/en/home/library/know-how/process-analytics/calibration-of-in-line-ph-sensor.html)
- Emerson/Rosemount: two-point buffer calibration is "the best way" for accuracy; the transmitter recalculates slope and offset. A customer extended its calibration-check interval by using HART diagnostics viewed at the operator station [SNIPPET] — [Emerson pH case study](https://d1-live.emerson.com/documents/automation/case-study-automation-team-slashes-ph-maintenance-costs-using-rosemount-analytical-sensor-solutions-en-70618.pdf)
- Beamex: a temperature sensor can get a one-point ice-bath check between full recalibrations. This shows the same principle of intermediate checks between formal calibrations — [Beamex blog update](https://blog.beamex.com/how-often-to-calibrate-update)
- Pentair Haffmans optical O2: "minimal maintenance with no need for frequent calibration" (OGM); "No regular calibration required" (o-DGM); calibration beaker included. A 2008 Brauwelt evaluation of Haffmans c-DGM noted "low calibration need" [SNIPPET] — [Pentair OGM](https://xflow.pentair.com/content/ift/foodandbeverage/en/products/haffmans-in-line-optical-o2-meter-ogm.html); [Brauwelt evaluation](https://brauwelt.com/en/topics/raw-materials/622433-evaluation-of-a-new-optical-sensor-for-measuring-dissolved-oxygen-by-comparison-with-standard-analytical-methods)
- YSI (field DO meters, environmental sampling): calibrate or verify daily before sampling; "Calibration frequency is determined by the user and the importance of the data" [SNIPPET] — [YSI DO FAQ](https://www.ysi.com/File%20Library/Documents/FAQs/FAQs-Dissolved-Oxygen-Measurement.pdf)
- Panametrics moisture: 6–12 month recalibration, typically annual; a sensor exchange program exists; field validation is covered in a dedicated white paper [SNIPPET] — [HygroPro XP datasheet](https://irp.cdn-website.com/bd9e5636/files/uploaded/HygroPro-XP-Datasheet-English-1.pdf); [Panametrics field-validation WP](https://dam.bakerhughes.com/asset/55b5a86a-8dbc-43c8-8389-7732c406c250/The-Proper-Mechanisms-for-Field-Validating-Moisture-Analyzers-White-Paper.pdf); [Moisture Sensor Exchange Program](https://dam.bakerhughes.com/m/5140c24c10f832d6/original/Moisture-Sensor-Exchange-Program.pdf)
- NIST GMP 11: hygrometers used as lab environmental standards have an initial interval of 24 months. This is for lab ambient RH, not process trace-moisture — [NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)

### Inferences
- Recommended two-tier structure for analysers:

| Tier | pH | DO | Dew point / moisture |
|---|---|---|---|
| (a) Routine user calibration or verification, logged with as-found slope/offset | Weekly to monthly 2-point with certified, in-date buffers; adjust frequency by slope/offset drift | Air or zero check per OEM manual (frequency not published by Haffmans) | Periodic field validation against a portable reference or the dryer outlet condition |
| (b) Annual formal check | Transmitter/loop (mA output) with a traceable calibrator, plus buffer-certificate traceability | Transmitter/loop | **Factory or accredited lab recalibration every 6–12 months**, or sensor exchange |

- An "annual calibration certificate" on a pH electrode itself is not meaningful practice, because electrode drift dwarfs a 12-month interval. Auditors normally accept the logged field calibrations plus traceable buffer certificates as the calibration record. This is an inference based on the drift behaviour described above, not a cited regulator statement.
- In CO2 liquefaction, moisture/dew-point measurement upstream of dehydration and liquefaction is often product-quality critical (ISO 27913 / customer CO2 specs). It should sit in the "quality-critical" class with the tighter OEM 6-month end of the range. This is an inference; the CO2 specs were not checked.

### Gaps
- No Forbes Marshall pH manual or Haffmans DO manual with an explicit user-calibration frequency was found.
- No Honeywell humidity/dew-point interval was found.
- No published guidance specifically covering pH buffer CO2 absorption in CO2-plant environments was found beyond Mettler's general warning.

## 5. How do plants classify instruments (critical / safety / quality / indicative) and assign intervals per class?

### Takeaway
Plants classify instruments by the impact of a wrong reading on safety, product quality, environment/regulatory reporting and production cost. Each class then gets a tolerance and interval. Critical classes get tighter tolerances and shorter intervals, often with a higher reliability target. Non-critical, indication-only instruments get wider tolerances, longer intervals, or no periodic calibration. Published examples range from pharma's GAMP critical/non-critical scheme, to Emerson's four service classes with required accuracy, to NIST's 99 % vs 95 % reliability targets by contribution to uncertainty.

### Cited Findings
- Beamex:
  - Non-critical locations "can be calibrated less frequently" with a looser tolerance.
  - Critical locations need "more frequent calibration and tighter tolerances", which may be tighter than the transmitter spec.
  - Increase frequency where the sensor is in a critical process area, in an area of high economic importance, where a faulty sensor could cause costly downtime, or where a false measurement could lead to inferior batches or a safety issue.
  - Decrease frequency if the instrument is "deemed to be non-critical or in a low priority location".
  - Sources: [Beamex blog update](https://blog.beamex.com/how-often-to-calibrate-update); [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- Beamex WP: in resource-constrained plants, critical instruments receive regular checks, while those "deemed less critical to production" are "calibrated less frequently or not at all" — [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- Emerson service classes and required installed accuracy (% of calibrated span): Safety & Plant Efficiency Control 0.5; Regulatory Control 1.0; Supervisory Control 1.5; Monitoring & Optimization 2.0 — [Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)
- NIST GMP 11: components contributing >25 % of measurement uncertainty are "critical parameters", with intervals set to meet a **99 % reliability target**. Components contributing 1–25 % are "secondary parameters", with a **95 % reliability target** — [NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)
- Pharma risk-based calibration (ISPE GAMP-aligned): instruments are classified "critical" or "non-critical" based on the impact of their failure on business operations, safety or the environment. The risk assessment team is Process/System Engineer, Calibration/Metrology Specialist and QA [SNIPPET; full article paywalled] — [Pharmaceutical Online 2024](https://www.pharmaceuticalonline.com/doc/implementing-a-risk-based-approach-to-calibration-0001)
- An industry slide deck notes that instruments in non-critical and utility classes mostly "provide indications of general equipment conditions and for troubleshooting". Instruments that monitor, control or record parameters used to determine product quality warrant "critical" classification [SNIPPET] — [Biopharmaceutical instrument classification slides](https://es.slideshare.net/walthers/biopharmaceutical-manufacturing-instrument-classification)
- The ISPE GAMP Good Practice Guide: Calibration Management (2nd ed.) covers instrument risk assessment, calibration programme management and non-conformance handling (TOC only reviewed) — [ISPE GAMP Calibration Mgmt TOC](https://Ispe.org/sites/default/files/pdfs/ISPE-GAMP-CalibrationMgmt2ndEd-TOC.pdf)
- E+H: "The criticality of the process parameter helps define the maximum acceptable risk level." The average deviation between calibrations must stay below that level — [E+H WP01040L](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf)
- ILAC-G24/OIML D10 includes "cost of necessary correction measures when it is found that the instrument was not appropriate over a long period of time" as a key factor. This is the consequence axis of a criticality matrix — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)

### Inferences
Example criticality matrix for a CO2 capture and liquefaction plant. This synthesis is my own; the intervals are starting points, and the class logic follows Beamex, Emerson, NIST and GAMP above.

| Class | Typical tags in a CO2 plant | Tolerance basis | Starting interval | Reliability target / review |
|---|---|---|---|---|
| A – Safety (SIF / SIS, ESD, high-pressure trips) | PT/DPT on SIF, TT on SIF, LT for overfill | ≤0.5 % span (Emerson "safety" class) | Proof-test interval from the SRS (often 12 months, aligned with turnaround) | Never extend beyond the PTI; any failure triggers SIF review |
| B – Custody / fiscal / regulatory reporting (CO2 sales, ETS/MRV, GHG) | Coriolis on product, DP flow used for emissions reporting | Contract / regulation | Per contract or law (e.g. 40 CFR 98: annual or manufacturer minimum for DP flow) | Heartbeat/proving as required |
| C – Product-quality critical | Dew point/moisture, O2/DO, product purity analysers, pH on scrubber/amine where it affects product | Product spec | Analysers: OEM (6–12 months lab) plus weekly/monthly field checks; transmitters 12 months | 99 % (NIST "critical" analogue) |
| D – Process control / efficiency | Control-loop PT/TT/FT/LT | 1.0–1.5 % span | 12–24 months, extendable with data | 95 % |
| E – Monitoring / indication only | Local gauges, local TIs, non-alarmed DCS indications | 2 % span or "functional" | 24–48 months, or functional check / replace on failure | Spot checks; "no calibration required" if justified (see Q7) |

### Gaps
- The full ISPE GAMP Calibration Management guide was not accessible, so its exact category names (e.g. "critical / non-critical / reference-only") and any default intervals could not be confirmed.
- No published criticality matrix specific to CO2 capture or liquefaction plants was found.

## 6. How to extend or shorten intervals using as-found data (rules of thumb)

### Takeaway
The accepted methods are ILAC-G24/OIML D10 "staircase", control-chart, in-use-time, black-box and statistical (NCSL RP-1) methods. The simplest rule is the staircase: extend if as-found is within about 80 % of the maximum permissible error (MPE), shorten if it is out of tolerance. Practitioner rules of thumb are to extend only after 2–3 consecutive in-tolerance as-found results with no drift trend, by about 25–50 % per step, and to shorten immediately after an out-of-tolerance result. Always record as-found before adjustment, and cap the interval at the manufacturer stability period.

### Cited Findings
- OIML D10 Method 1 (staircase): "the subsequent interval is extended if it is found to be within e.g. 80 % of the maximum permissible error… or reduced if it is found to be outside this maximum permissible error". "It would be inappropriate to take an interval to extremes using this method" — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- OIML D10 Method 2 (control chart): plot significant calibration points over time, calculate dispersion and drift, and derive the optimum interval. Rated high reliability but high effort — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- OIML D10 Method 3 (in-use time): the interval is expressed in operating hours. Examples are thermocouples used at extreme temperatures and instruments subject to mechanical wear — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- OIML D10 Method 4 (in-service "black-box" checking): critical parameters are checked frequently (daily or more), with full calibration only if the check fails. Examples include Pt-resistance thermometers "in combination with calendar-time methods" and resonance density meters — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- OIML D10 Table 1 comparison:

| Method | Reliability | Effort |
|---|---|---|
| Staircase | Medium | Low |
| Control chart | High | High |
| In-use | Medium | Medium |
| Black-box | High | Low |
| Statistical | Medium | High |

  Source: [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- Beamex:
  - Record As Found and As Left so that adjustment does not hide drift.
  - Lengthen only after several consistent passes ("a few recalibrations"), not after one good result.
  - Shorten immediately after a failed recalibration, depending on how far it failed and how critical the measurement is.
  - Intermediate checks can extend the period.
  - Use a documented quality-system procedure with defined responsibilities.
  - Source: [Beamex blog update](https://blog.beamex.com/how-often-to-calibrate-update)
- Beamex WP, decrease frequency: "If the instrument has performed to specification and the drift has been insignificant compared to its specified tolerance". Increase frequency: "If the sensor has drifted outside of its specified tolerances" — [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- Rule of thumb (secondary source): extend by no more than 25–50 % at a time after two or more consecutive in-tolerance as-found results; shorten immediately after out-of-tolerance, or when readings trend toward the limit [CONV][SNIPPET] — [CASRAI calibration interval guide](https://casrai.org/guides/calibration-interval)
- Vendor-blog example: three consecutive in-tolerance as-found results with no drift trend support the current interval. Out-of-tolerance, relocation or changed conditions trigger a review [CONV][SNIPPET] — [atek.io](https://atek.io/en/blog/sensor-calibration-intervals-environmental-monitoring/)
- NIST GMP 11: adjustment must be "based on adequate data, valid technical and statistical analysis, and documentation". Factors: calibration history, measurement-assurance data, population data for similar equipment, statistical methods, manufacturer's recommendations. Inadequate reasons for extending include "lack of funding" and lack of a due-date tracking system — [NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)
- Emerson: calculated intervals "can also be compared with field calibration data and serve as justification for extending calibration intervals". Limit the interval to the published stability period — [Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)
- Fluke: specs are designed so that >95 % of a model population is in spec at the end of the published interval. Users should evaluate their own recalibration data against their reliability requirements; NCSL RP-1 is recommended — [Fluke](https://www.fluke.com/en-in/learn/blog/temperature-calibration/establishing-calibration-intervals-fluke-products)
- WIKA: gauges that exceed spec during a normal interval should go to a shorter interval after repair and be monitored for drift [SNIPPET] — [WIKA blog](https://blog.wika.com/us/knowhow/pressure-gauge-calibration/)
- Ashcroft: recalibrate immediately if the pointer is off zero or outside the zero box; "When in doubt, check sooner" — [Ashcroft blog](https://blog.ashcroft.com/pressure-gauge-calibration-interval)
- E+H: a failed as-found result "has to be further investigated for possible impact on product quality". A substantial number of FDA warning letters cite insufficient remedial action — [E+H WP01040L](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf)

### Inferences
- A practical, auditable rule set synthesised from OIML D10, Beamex and CASRAI:

| Condition | Action |
|---|---|
| As-found ≤ 50 % of tolerance (no adjustment needed) on 3 consecutive calibrations | Extend by 25–50 %, capped at 2× the initial interval per review and at the OEM stability period. Class A (SIS) intervals are never extended beyond the PTI |
| As-found 50–80 % of tolerance, or adjusted | Keep the interval |
| As-found 80–100 % of tolerance | Keep the interval but flag the trend; shorten if 2 in a row |
| As-found > 100 % (fail) | Shorten by 50 % (or revert to the initial interval); impact assessment on data, product or safety since the last good calibration (ISO 9001 requirement); root cause |
| Model-population data (≥ ~10 identical devices) | Apply group-level control charts or statistics (OIML D10 Methods 2/5) |

- Calibration-management software or a simple database must store as-found values (not just pass/fail) for any of this to work. The plant's existing certificate tracking should capture as-found error, tolerance and adjustment flag per calibration.

### Gaps
- NCSL RP-1 (current edition) was not accessed. Its reliability-target algorithms (e.g. A3 / S1–S3 methods) and default end-of-period reliability targets are not quoted here.
- The specific numeric rules above (25–50 %, 3 passes, 50 % shortening) are practitioner conventions. No standard was found that mandates them.

## 7. Is "calibration not required / verify only" accepted for indication-only instruments?

### Takeaway
Yes, conditionally. ISO 9001 requires calibration or verification only "where necessary to ensure valid results". Pharma practice (GAMP/USP/ECA) explicitly allows categories such as "no user calibration required" or functional verification for non-critical, indication-only devices. This is accepted when the designation is the output of a documented risk assessment showing the reading is not used for safety, product quality, environmental/regulatory reporting or custody transfer. Such instruments are usually labelled ("for indication only / not calibrated") and still get a functional or zero check, or replacement on failure.

### Cited Findings
- ISO 9001 clause 7.6 (2000/2008): measuring equipment shall be calibrated or verified at specified intervals "where necessary to ensure valid results"; "where no such standards exist, the basis used for calibration or verification shall be recorded" — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf); [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- ISO/IEC 17025:2005 cl. 5.5.2 (quoted in OIML D10): "Calibration programs shall be established for key quantities or values of the instruments where these properties have a significant effect on the results". Calibration is tied to significance, not applied to every device — [OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf)
- Beamex describes plants where less critical sensors are "calibrated less frequently or not at all" — [Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)
- The ECA Analytical Quality Control Group guide (Nov 2023) contains a category titled "A2: No User Calibration Required" (heading only seen). USP <1058>-style Group A covers simple equipment where "conformance to the specification is achieved visually with no further qualification required" [SNIPPET] — [ECA AIQSV guide](https://www.gmp-navigator.com/files/guidemgr/ECA-AQCG-AIQSV-Guide-November2023-Version1.pdf)
- Non-critical / utility instruments "provide indications of general equipment conditions and for troubleshooting" [SNIPPET] — [Biopharmaceutical instrument classification slides](https://es.slideshare.net/walthers/biopharmaceutical-manufacturing-instrument-classification)
- WIKA: low-cost gauges are generally not intended for recalibration, and gauges with non-removable front rings cannot be recalibrated. Replacement is the implied maintenance strategy [SNIPPET] — [WIKA blog](https://blog.wika.com/us/knowhow/pressure-gauge-calibration/)
- NIST GMP 11 (lab context): "as needed" is "not acceptable alone without additional qualifications". Even a non-periodic designation needs a documented basis — [NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)

### Inferences
- For the plant's calibration-certificate validity tracking, model a distinct status for indication-only instruments rather than leaving them "overdue". Suggested status names: "No periodic calibration – indication only (risk-assessed)" or "Verify/functional check only". Record:
  - the risk-assessment reference;
  - the check type (zero check, comparison against an adjacent calibrated transmitter, visual);
  - the check frequency;
  - a field label.
- Indication-only status should be refused for:
  - any instrument used by operators to make a safety decision (e.g. local PG used for isolation/depressurisation confirmation);
  - any instrument used for permit or emissions reporting;
  - any instrument used for product release.
- This is a common conservative interpretation; it was not found stated in a primary standard.
- Initial factory certificates for indication-only devices (e.g. EN 10204 3.1 for gauges) are often kept as receipt records with no expiry. This is an inference/convention and was not verified with a source.

### Gaps
- The exact GAMP Calibration Management wording for "non-critical / no calibration required" categories was not obtained.
- No regulator guidance specific to process-industry (non-pharma) indication-only instruments was found.
- The ISO 9001:2015 wording (clause 7.1.5.2) was cited only indirectly via the E+H Heartbeat document, which refers to "7.1.5.2 a)". The full 2015 clause text was not retrieved.
