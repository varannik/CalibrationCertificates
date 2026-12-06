# Calibration requirements for CO2 capture, transport, storage and mineralisation MRV metering (CO2 accounting and carbon-removal standards)

Research date: 5 December 2026. Context: liquefied CO2 metered at a capture site (Coriolis meters on the supply-to-liquefier and tank-to-tanker lines), shipped or trucked to an injection site in Fujairah, UAE (peridotite / in-situ mineralisation). Holcim and 44.01 launched a cement-sector CO2 mineralisation pilot in Fujairah in December 2025: about 5 t CO2/day captured from cement production and injected into peridotite, under environmental guidance from the Fujairah Environment Authority — [S&P Global, Dec 2025](https://www.spglobal.com/energy/en/news-research/latest-news/metals/121025-holcim-4401-launch-first-co2-mineralization-pilot-for-cement-sector-in-uae).

Note on sources: primary texts were read directly where possible: eCFR via Cornell LII; EUR-Lex consolidated MRR 2018/2066 (consolidated 01.01.2025) and AVR 2018/2067; the Council copy of the CRCF delegated-act annex C(2026) 553; Puro GSC Edition 2024 v6 PDF; the Isometric registry module page; Gold Standard Tool 3 PDF; and the IEAGHG 2025-07 report. ISO 27914, ISO 27916 and ISO/TR 27915 are paywalled, so I could not read their clause text.

---

## 1. ISO 27916:2019, ISO 27914:2017 and ISO/TR 27915: measurement and calibration requirements

### Takeaway
The ISO CCS standards are paywalled, and I could not read their measurement and calibration clauses. ISO 27916:2019 is now listed as withdrawn, apparently replaced by a 2026 edition. Public material shows these standards set the quantification structure (inputs and loss categories) but nothing I could verify sets numeric calibration intervals. The Puro and Gold Standard methodologies cite ISO 27914 for storage definitions, not for metering rules.

### Cited Findings
- ISO 27916:2019 (CO2 storage using enhanced oil recovery) is listed by ISO as **Withdrawn (Edition 1, 2019)** — [ISO 65937](https://www.iso.org/standard/65937.html). A Russian-language ISO page shows a newer project or edition (ISO 89142) covering CO2 injected in enhanced recovery of oil *and other hydrocarbons including natural gas* — [ISO 89142 (ru)](https://www.iso.org/ru/standard/89142.html). This came from a secondary-language page, so the edition and year should be checked.
- The table of contents of ISO 27916:2019 has a quantification section covering input quantities and loss categories: operational loss, facility leakage, venting/flaring, CO2 entrained in products, CO2 transfers and loss from the EOR complex. The search snippet did not show any calibration rules — [DIN TOC via search result](https://www.din.de/de/mitwirken/normenausschuesse/naw/wdc-beuth:din21:302430579/toc-3043650/download).
- ISO 27914:2017 is the source of the storage-site definitions (storage complex, area of review, well and casing terms) used in the Gold Standard Tool 3 glossary. This suggests carbon-removal methodologies use ISO 27914 for site and monitoring concepts, not for meter calibration — [Gold Standard Tool 3 v1.0](https://globalgoals.goldstandard.org/standards/451_V1.0_TOOL-3-Geological-Storage.pdf).
- Puro GSC 2024 v6 lists "ISO 27914:2017 Carbon dioxide capture, transportation and geological storage" among its referenced standards. Its own metering and calibration rules (see Q3) are self-contained and modelled on US 40 CFR 98 language — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf).
- IEAGHG (2025) reviewed CCS-relevant ISO standards. It found that the technology standards ISO 10790:2015 (Coriolis), ISO 5167-2 (DP), ISO 12242/ISO 17089-2 (ultrasonic) and ISO 27913:2016 (pipeline transport) do not address the effect of impurities on flow meters, and that methods to identify impurities in CO2 streams are "meagrely defined". ISO 10790 for Coriolis meters gives only "high-level guidance" — [IEAGHG TR 2025-07, §4.2.3–4.2.4](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf).
- CEN/TC 474 has a New Work Item Proposal (2024) titled "Carbon dioxide quantification and verification across the CCS Value Chain" (G. Chinello), cited by IEAGHG as ref. [182]. A dedicated European standard is therefore in development — [IEAGHG TR 2025-07, reference list](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf).

### Inferences
- In an audit, the ISO CCS standards are unlikely to supply a calibration interval. Verifiers will fall back on the crediting methodology (Puro, Isometric and others), on manufacturer recommendations, and on ISO/IEC 17025 calibration evidence.
- If the project claims conformity with ISO 27916 (for example for US 45Q-type use), check which edition is current (2019 versus the apparent 2026 edition).

### Gaps
- I could not access the clause text of ISO 27914:2017 (§ on monitoring), ISO/TR 27915:2017 (quantification and verification) or ISO 27916 (§ on quantification), so I cannot confirm whether they mention calibration intervals, accreditation or uncertainty limits. As far as I know, ISO/TR 27915 is an informative review of existing regimes (EU ETS, US GHGRP and others), but I did not verify this.

---

## 2. EU ETS MRR (EU) 2018/2066 as amended: measurement systems, calibration, tiers, CCS sections and data gaps

### Takeaway
The MRR sets no fixed calibration interval. Article 60 requires all relevant measuring equipment to be "calibrated, adjusted and checked at regular intervals" against traceable standards where available, with prompt corrective action when equipment fails. Article 28 adds a check **at least once a year and after each calibration** that the instrument still meets its tier uncertainty. Transferred CO2 must be measured at the **highest tier (Tier 4, ±2.5%)** under Article 49 and Annex VIII. Missing data must be replaced with **conservative** surrogate values (Article 66; Article 45 for CEMS).

### Cited Findings
**Version**
- The consolidated text is dated 01.01.2025. Amending acts: M1 2020/2085, M2 2022/388, M3 2022/1371, M4 2023/2122 and M5 2024/2493. EUR-Lex notes that only the Official Journal texts are authentic — [EUR-Lex consolidated MRR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101).

**Article 5 and Article 23**
- Art. 5: "Operators... shall take appropriate measures to prevent any data gaps within the reporting period." — [EUR-Lex consolidated MRR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 23(1): during a temporary deviation, the operator applies "the highest achievable tier, or a conservative no-tier approach if application of a tier is not achievable". The deviation must be notified — [EUR-Lex consolidated MRR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)

**Article 28 (measurement systems under the operator's control)**
- Art. 28(1)(a): the operator must "carry out an uncertainty assessment and ensures that the uncertainty threshold of the relevant tier level is met". — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 28(1)(b): the operator must check "at least once a year and after each calibration of a measuring instrument" that the calibration results, multiplied by a conservative adjustment factor, are within the tier uncertainty thresholds. If thresholds are exceeded, the operator must take corrective action "without undue delay and notify the competent authority thereof." — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 28(2): the uncertainty assessment goes to the competent authority with a new or changed monitoring plan and "shall cover the specified uncertainty of the applied measuring instruments". — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 28(3): the competent authority may accept national legal metrological control instead. In that case "the maximum permissible error in service allowed by the relevant national legislation" may be used as the uncertainty value. — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)

**Articles 41–45 (measurement-based methodology)**
- Art. 41(1)(b): apply "the highest tier listed in section 1 of Annex VIII". The operator may go one tier lower (category C installations) or up to two tiers lower (categories A and B), with tier 1 as the minimum, only if the highest tier is technically not feasible or incurs unreasonable costs — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 42(1): measurement methods must be based on standards including EN 14181 (QA of automated measuring systems) and EN ISO 16911-2. Art. 42(2): laboratories must be accredited to "EN ISO/IEC 17025 for the relevant analytical methods or calibration activities". Non-accredited laboratories must meet the equivalent requirements of Art. 34(2)–(3) — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 44(2): hourly averages may be calculated pro rata if "at least 80 % of the maximum number of data points for a parameter are available" — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 45(1): equipment out of operation "for more than five consecutive days in any calendar year" must be reported to the competent authority. Art. 45(3): a missing concentration is replaced by "the sum of an average concentration and twice the standard deviation". Art. 45(4): other missing parameters are replaced "through a suitable mass balance model or an energy balance" — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)

**Articles 49 and 49a (transferred CO2 and CO2 permanently chemically bound)**
- Art. 49(1): CO2 transferred (not emitted) to capture installations, CO2 transport infrastructure or permitted storage sites may be subtracted. Art. 49(3): the transferred quantity is determined by "either a calculation-based methodology, or a measurement-based methodology". Art. 49(4): a measurement-based method must use "the highest tier as defined in Section 1 of Annex VIII", with a lower tier only on technical-infeasibility or unreasonable-cost grounds — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 49a: CO2 "permanently chemically bound in a product listed in the Delegated Regulation" may also be subtracted, using Annex II §§2 and 4 or a mass balance under Art. 25 — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- IEAGHG reads Article 49 together with Annex VIII §1 Tier 4 (which superseded Decision 2010/345) as setting "an accuracy for measurement net captured CO2 mass in ±2.5 %". It notes the CEMS-derived framework was designed for near-atmospheric flue-gas conditions and "fails to cover" dense-phase, injection or shipping conditions — [IEAGHG TR 2025-07, §4.2.1](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)

**Articles 59, 60 and 66 (QA and data gaps)**
- Art. 59(3)(a): the control system must include "quality assurance of the measurement equipment" — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- **Art. 60(1)**: "the operator shall ensure that all relevant measuring equipment is calibrated, adjusted and checked at regular intervals", checked against traceable standards "where available". When equipment is found not to meet required performance, "the operator shall promptly take necessary corrective action." — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- Art. 60(2) (CEMS): QA must follow EN 14181, including parallel reference measurements at least once a year — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- **Art. 66(1)** (treatment of data gaps): the operator must use an estimation method to determine "conservative surrogate data for the respective time period and missing parameter". — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)

**Tiers**
- The released-fuel activity-data tiers (Annex IIa §1, Table 1) are maximum permissible uncertainties over the reporting period: Tier 1 ±7.5%, Tier 2 ±5%, Tier 3 ±2.5%, Tier 4 ±1.5% — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101). Annex VIII Tier 4 for CO2 transfer is ±2.5% per [IEAGHG](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf).

**Annex IV, Sections 21–23 (capture, transport, geological storage)**
- §21 B.1: capture input Tinput comes from a mass balance (Art. 25) or a measurement-based methodology (Arts. 40–46 and 49). Tinput = 0 where capture is at the same installation as the source — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- §22 B.1 (transport): Method B (individual sources) is the default. Method A (overall mass balance) is allowed if the operator demonstrates the overall annual uncertainty does "not exceed 7,5 %". Every transport operator "shall use Method A for the validation of the results of Method B". Fugitive emission rates per piece of equipment must be reviewed "at least every 5 years". Leakage requires evidence of system integrity, and a venting analysis is required — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)
- §23 B.1 (storage): CO2 emitted = V_CO2 (vented) + F_CO2 (fugitive). Venting is determined by mass balance or by a measurement-based methodology (Arts. 41–46). For fugitive emissions, "the uncertainty requirements associated with the tiers in accordance with section 1 of Annex VIII are applied" — [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101)

**Interpretation of the calibration interval (IEAGHG)**
- IEAGHG reads Art. 60 as an operator obligation performed "at least annually in conjunction with the ETS compliance cycle", with shorter intervals possibly needed under EN 14181. Under EN 14181, QAL2 (calibration at a certified centre) is needed at least every fifth year. QAL3 is continuous drift monitoring, and Annual Surveillance Tests (AST) can be on site. "if the meter performance is stable with time, calibration in a certified calibration facility may not be required more than every fifth year." — [IEAGHG TR 2025-07, §4.2.5](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf). Note that "at least annually" is IEAGHG's interpretation. The Art. 60 text says "regular intervals", and the annual element comes from the Art. 28(1)(b) uncertainty check.
- IEAGHG also notes that the competent authority can grant reduced calibration frequencies where costs are unreasonable (it cites ETS MR "Article 18, Paragraph 3", the unreasonable-cost test) — [IEAGHG TR 2025-07, §4.2.5](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)

### Inferences
- Under the MRR, a calibration that has expired is not automatically disqualifying. However, the Art. 28 annual check and the Art. 60 "regular intervals" stated in the approved monitoring plan make an overdue calibration a non-compliance with the monitoring plan. The verifier will raise it as a non-conformity, and it may require conservative treatment of the affected data (Art. 66). A *failed* as-found calibration (outside tier uncertainty) triggers corrective action, notification to the competent authority (Art. 28(1)), and conservative surrogate data for the affected period.
- The MRR applies only to installations and storage sites within the EU ETS. A UAE storage site is outside its scope, so for the Fujairah chain the MRR acts as a benchmark and is not binding. It becomes indirectly binding if a carbon-removal standard references it (as the CRCF does, see Q3).
- For a liquefied-CO2 Coriolis chain, Tier 4 (±2.5% expanded uncertainty over the reporting period) for transferred CO2 is a reasonable target to document in the monitoring plan's uncertainty assessment.

### Gaps
- The EUR-Lex HTML was truncated, so I could not read the full Annex VIII §1 table (tiers 1–4 for CO2 sources, N2O and CO2 transfer). From memory these are Tier 1 ±10%, Tier 2 ±7.5%, Tier 3 ±5%, Tier 4 ±2.5% for CO2, but I verified only Tier 4 = ±2.5% (via IEAGHG).
- I could not confirm the exact text of the 2024/2493 amendment (M5) on CO2 transport by ship or truck, or on Art. 49 changes beyond the consolidated wording above.
- I did not check the EC MRR Guidance Documents (GD4 uncertainty, GD7 CEMS) for recommended calibration intervals.

---

## 3. Carbon-removal standards: Puro.earth, Isometric, Verra, Gold Standard, EU CRCF and 44.01-type mineralisation

### Takeaway
- **Isometric's In-situ Mineralization module** (mafic and ultramafic rock, the closest analogue to Fujairah peridotite) is the most prescriptive. It requires:
  - calibration per the manufacturer and in any case at least annually;
  - traceability to national standards;
  - an accuracy specification of 2% of full scale;
  - explicit data-gap rules, including a negotiated conservative estimate for any period after a missed calibration.
- **Puro GSC 2024 v6** requires:
  - calibration per the manufacturer or an industry consensus standard;
  - a calibration error of no more than 5%;
  - instruments "adequately calibrated at all times";
  - records available to the auditor;
  - CO2 composition monitored at least quarterly.
- The **EU CRCF** (DACCS/BioCCS delegated act) imports MRR Art. 42/44/60. It converts total uncertainty above ±2.5% into a pro-rata issuance haircut, and issues nothing above ±20%.

### Cited Findings
**Puro.earth Geologically Stored Carbon (GSC), Edition 2024 v6, approved 5 November 2026**
- Version — [Puro GSC 2024 v6 cover](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf). The document library lists v6 as current, with v5, v4 and v2 as previous editions — [Puro document library](https://puro.earth/document-library).
- Scope: GSC covers injection of water-dissolved CO2 ("CO2 charged water") into ultramafic or mafic (and other igneous) formations for rapid mineralisation, as well as conventional storage. The CO2 stream must be at least 95% CO2 by volume (rule 3.2.2) — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Rule 4.2 (data records): the supplier "shall ensure that any instrumentation used for data collection is in place and adequately calibrated at all times (see also rule 7.2.8)". Records must be available to the Auditor for the Production Facility and Output Audits. CORCs must not exceed the eligible CO2 captured in the same monitoring period, shown by comparing data records — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Rule 4.4.7: the mass, or the volume and density, of all captured and injected CO2 streams is measured directly with "commercially available mass or volumetric flow meters". Meters are "operated continuously (i.e. one measurement every 15 minutes or less) except as necessary for maintenance and calibration". Volumes are reported at one chosen reference T and p — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Rule 4.4.4: injection leaks downstream of the last monitoring point (between the injection flow meter and the wellhead) must be quantified. They are zero only if the meter sits directly on the wellhead — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Shared storage, or CO2 delivered by container: delivered masses are measured by flow and composition, or by "weight measurement (e.g. via load cells or weighbridges)", "prior to any subsequent processing operations at the storage site (e.g. at a receiving custody transfer meter or similar)". Shipping invoices or manifests are also accepted. For transport in containers (ship, rail, truck), documentation from the logistics operator on tonnes delivered is required (rule 7.4.4) — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- **Rule 7.2.8**: "All measurement devices shall be installed, operated and calibrated according to the device manufacturer's specifications or according to an appropriate industry consensus standard." **Rule 7.2.9**: "All measurement devices utilized for quantification shall be calibrated to an accuracy of at least 5% (i.e. the calibration error of any measurement device shall not exceed 5%). Calibration records shall be made available for third-party verification." Energy billing meters from an unaffiliated supplier are exempt — [Puro GSC 2024 v6, p.83](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Rule 7.3: continuous mass flow of CO2 entering the reservoir; for dissolved-CO2 injection, the water flow is also measured continuously.
  - Downhole T and p are monitored continuously. When gauges are unavailable "due to device maintenance or calibration", they may be estimated from well hydraulic models and wellhead data (7.3.2).
  - Chemical composition of the CO2 stream is analysed at least quarterly with a commercially available device, using local-regulation, consensus-standard or industry methods (GC, MS, IR). Sampling is as close to the wellhead as feasible and before mixing (7.3.3).
  - CO2 fraction is measured at least quarterly, with the frequency increased if variability requires it (7.3.4).
  - Source: [Puro GSC 2024 v6, p.84](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Rule 4.8 (uncertainty):
  - Use conservative assumptions so CORCs are "not overstated" (4.8.1).
  - Material uncertainty sources include "the measurement/calibration error of the flow meter utilized for quantification of the injected CO2" (4.8.2). Material means ≥1% effect on Output (4.8.3).
  - Quantify directly, "e.g. via calibration records", and propagate by variance formula or Monte Carlo (4.8.5).
  - Assess before the first Output Audit and update at least annually.
  - Source: [Puro GSC 2024 v6, pp.42–43](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Puro's rules 4.4.7 and 7.2.8–7.2.9 closely mirror US 40 CFR 98 wording: continuous operation except for maintenance and calibration, manufacturer or industry-consensus calibration, the 5% calibration error, and the exemption for unaffiliated billing meters. Puro also cites 40 CFR 98.443/98.444 — [Puro GSC 2024 v6](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf); compare [40 CFR 98.3(i)](https://www.law.cornell.edu/cfr/text/40/98.3).

**Isometric: CO2 Storage via In-situ Mineralization in Mafic and Ultramafic Formations, module v1.2**
- Calibration and traceability: calibration follows manufacturer requirements, "but which in any case must be no less than annual". Calibration gases and meters must be traceable to national standards. Records include calibration records for flow meters, CO2 analysers and weigh scales, manufacturer manuals and laboratory accreditation records, retained ≥5 years after the monitoring period (§5.2, 5.3, 5.5) — [Isometric In-situ Mineralization module](https://registry.isometric.com/module/in-situ-mineralization)
- Injected mass (§5.3): a calibrated mass or volumetric flow meter plus density; Coriolis or thermal mass meters are preferred.
  - Meters need an accuracy specification of 2% of full scale and a factory calibration "for the specific gas composition range expected".
  - Meters must be installed per manufacturer guidance (straight runs).
  - If density is calculated from p and T with an equation of state, evidence of the EOS accuracy must be shown at verification.
  - Source: [Isometric module](https://registry.isometric.com/module/in-situ-mineralization)
- CO2 concentration (§5.2): measured "immediately upstream from the point of injection", continuously or periodically if consistency is shown.
  - Continuous analysers (NDIR, TDL) need ≥2% full-scale accuracy and ≥1-minute recording.
  - Periodic sampling starts frequent enough for statistical significance, then may drop to quarterly.
  - With shared storage, measurement may be at the transfer point.
  - Source: [Isometric module](https://registry.isometric.com/module/in-situ-mineralization)
- **Missing data and missed calibration (§5.4)**:
  - Data gaps and missing calibrations must be identified, explained and documented in the GHG statement, and Isometric and the VVB must be notified.
  - Gaps ≤30 min may be filled with the average of the surrounding data. For longer gaps, only the first 30 min may be filled, and no removals may be claimed for the rest.
  - Total gaps may not exceed 5% of the reporting-period data, and the excess is not creditable.
  - "For periods between a missed calibration and the corrective calibration, a 'conservative' estimate must be agreed by the VVB, Project Proponent, and Isometric."
  - Source: [Isometric module](https://registry.isometric.com/module/in-situ-mineralization)
- Verifiers should observe capture and storage operations and validate instrumentation and data-quality measures. At least one site visit is required per validation (§2.4) — [Isometric module](https://registry.isometric.com/module/in-situ-mineralization)
- Isometric's Ex-situ Mineralization in Closed Engineered Systems module requires suitable mass or volume flow meters on all reactor material inlets and outlets (CO2 monitoring in its §5) — [Isometric ex-situ closed module 1.1](https://registry.isometric.com/module/ex-situ-mineralization-in-closed-engineered-systems/1.1)

**EU CRCF: Delegated Regulation C(2026) 553 (DACCS, BioCCS, biochar), adopted 3 February 2026**
- Adopted 3 Feb 2026, followed by Parliament and Council scrutiny of 2 months, extendable by a further 2 — [European Commission news, 3 Feb 2026](https://climate.ec.europa.eu/news-other-reads/news/eu-sets-worlds-first-voluntary-standard-permanent-carbon-removals-2026-02-03_en). Certification rules are in Implementing Regulation (EU) 2025/2358 (same source).
- Annex §1.3.2 (monitoring plan):
  - Apply the minimum analysis frequencies of MRR Annex VII (g) and "the standard for quality assurance laid down in Article 60" of 2018/2066 (h).
  - Keep records per MRR Art. 67(1) (i).
  - Each monitored parameter must document "equipment, measurement methods and procedures used for monitoring, including details on accuracy and calibration".
  - "All measurements shall be conducted with calibrated measurement equipment according to industry standards, following the requirements in Articles 42 of Implementing Regulation (EU) 2018/2066", with aggregation per Art. 44.
  - Source: [Council ST 6272/26 ADD 1 (C(2026) 553 Annex)](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)
- Annex §2.3.6:
  - "Measurements, including measurements of CO2 flows, shall be undertaken in a way consistent with the requirements of Article 42". Uncertainty is combined using IPCC GPG Ch. 6 at 95% CI.
  - **If total uncertainty is below ±2.5%, FC = 1 (no adjustment). Otherwise "the conservatism factor FC shall be set to 100% minus the total uncertainty estimate". If above ±20%, "no units shall be issued for that certification period."**
  - Source: [Council ST 6272/26 ADD 1](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)
- Transport (§2.1.7): the CO2 transferred into and out of each infrastructure segment (CO2in,S and CO2out,S) is determined per MRR Arts. 40–46 and 49, using Method A (mass balance) or Method B (individual sources). The operator chooses "the method that leads to lower uncertainty". Storage-site fugitive and vented emissions follow MRR Annex IV §23 B.1 (§2.1.8.3) — [Council ST 6272/26 ADD 1](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)
- Certification periods are ≤1 year. The monitoring period runs until responsibility for the storage sites is transferred under Art. 18 of the CCS Directive 2009/31/EC. Only capture facilities may be operators (§1.1.1, 1.2.1) — [Council ST 6272/26 ADD 1](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)

**Verra VCS: VM0049 Carbon Capture and Storage v1.0**
- Active since 27 June 2024 and ICVCM CCP-approved. Modules: VMD0056 (DAC), VMD0057 (transport), VMD0058 (storage in saline aquifers and depleted hydrocarbon reservoirs) and VMD0059 (bioenergy), plus VMD0062 (natural gas processing capture). Also listed: GCS Requirements v5.0 and the GCS Non-Permanence Risk Tool v4.1. The landing page states no calibration requirements — [Verra VM0049 page](https://verra.org/methodologies/vm0049-carbon-capture-and-storage-v1-0/)

**Gold Standard: Methodology Tool 3, "Emissions and Monitoring Requirements for Geological Storage" (GS4GG PAA 400 MT 003) v1.0, published 04/11/2025**
- Scope: CO2 injected as gas, supercritical fluid, liquid or dissolved in water into saline aquifers or depleted hydrocarbon reservoirs. It is used only with the GS biomass-fermentation CCS methodology, and is not applicable to active hydrocarbon reservoirs, sub-marine reservoirs or cross-border areas of review — [Gold Standard Tool 3](https://globalgoals.goldstandard.org/standards/451_V1.0_TOOL-3-Geological-Storage.pdf)
- §11: uncertainty at 95% CI by IPCC error propagation. Within ±10%, random errors may be excluded; outside ±10%, removals are deducted accordingly. Systematic errors must be identified and reduced. The monitored-parameter QA/QC entries in Tool 3 are mostly "None" or "corrected to reference T and p", and Tool 3 itself contains no flow meter calibration rule (injected quantities presumably sit in the parent methodology) — [Gold Standard Tool 3](https://globalgoals.goldstandard.org/standards/451_V1.0_TOOL-3-Geological-Storage.pdf)

**44.01 (Oman and UAE peridotite)**
- 44.01 says it is developing a proprietary MMRV methodology to measure mineralisation rates and monitor for subsurface leaks. In UNFCCC submissions it argues that mineralised CO2 is not reversible — [search summary of 44.01 UNFCCC submission](https://unfccc.int/sites/default/files/resource/44.01.pdf); [UNFCCC SB005 input](https://www.unfccc.int/sites/default/files/resource/SB005_call_for-input_4401.pdf). Context: the ADNOC, 44.01, Masdar and FNRC pilot in Fujairah mineralised 10 t CO2 in under 100 days, with scale-up planned to >300 t in phase 1 — [Gulf News](https://gulfnews.com/business/energy/adnoc-expands-carbon-to-rock-project-in-fujairah-after-successful-pilot-1.1730788290613).

### Inferences
- For dissolved-CO2 injection into Fujairah peridotite, the methodologies that clearly fit are **Isometric's In-situ Mineralization module** and **Puro GSC** (explicitly covers ultramafic or mafic CO2-charged water). Verra VMD0058 and Gold Standard Tool 3 cover saline aquifers and depleted hydrocarbon reservoirs only, so they do not appear to apply to peridotite. The EU CRCF ties monitoring to storage under Directive 2009/31/EC, so it appears unavailable for storage in the UAE. This is my reading of the scope clauses, not a confirmed ruling.
- Practical calibration policy that satisfies both Puro and Isometric:
  - annual (or more frequent, if the manufacturer says so) calibration or verification of every quantification meter (Coriolis, CO2 analyser, P/T used in density or EOS, weighbridges and load cells);
  - traceability to national standards (ISO/IEC 17025 certificates);
  - documented as-found error of ≤5% (Puro) and within the declared uncertainty budget.
  - Isometric's 2% of full scale is a *specification* requirement, which most custody-grade Coriolis meters (±0.1–0.5% of reading) exceed by a wide margin.
- Effect of an expired or failed calibration on issuance:
  - **Isometric**: the gap is documented, and a conservative estimate is negotiated with the VVB and Isometric for the period between the missed calibration and the corrective calibration. Data outages over 30 min are not creditable beyond the first 30 min, and there is a 5% cap.
  - **Puro**: breach of "adequately calibrated at all times" is an audit non-conformity, with conservative treatment under 4.8.1.
  - **CRCF**: a larger uncertainty directly lowers issued units via FC.

### Gaps
- I could not read the VM0049, VMD0057 or VMD0058 monitoring tables for calibration frequency or QA/QC wording. The VCS Standard v4.x general QA/QC rule on equipment calibration was not checked.
- I did not read the Isometric Standard (core) or any Isometric CO2 transport or "Gas/Liquid measurement" module. The publication date of In-situ module v1.2 was not shown on the page. The fetched summary describes Isometric's EOS requirement as "gas-phase", which may not fit liquid or dense CO2 in the user's chain; verify the wording.
- I could not read the Puro General Rules v4.4 (May 2026) audit and non-conformity procedure, for example whether CORCs are withheld for open non-conformities.
- The Gold Standard parent methodology (biomass fermentation with CCS) monitoring tables were not checked.
- I found no public 44.01 methodology document or registry listing for the Fujairah project. 44.01 states its MMRV is proprietary.

---

## 4. US EPA GHGRP: 40 CFR 98.3(i), Subpart RR and Subpart PP calibration requirements

### Takeaway
40 CFR 98.3(i) is the most explicit widely cited benchmark:
- calibrate per the manufacturer, an industry consensus standard or the subpart;
- recalibrate at the subpart, manufacturer or consensus frequency;
- calibration error ≤5.0% at each point across the operating range;
- after a failed calibration, data are **invalid from the hour of the failed calibration** until a successful recalibration, with missing-data substitution meanwhile.

Subpart RR adds **NIST-traceable** calibrations and quarterly CO2 concentration sampling.

### Cited Findings
- §98.3(i)(1)(i): calibrate using the manufacturer's recommended procedures, an industry consensus standard method or a method in the relevant subpart. "The calibration method(s) used shall be documented in the monitoring plan." — [40 CFR 98.3 (Cornell LII)](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i)(1)(iii): recalibrate at the subpart's frequency. If none is specified, "You may use the frequency recommended by the manufacturer or by an industry consensus standard practice." — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i)(2): calibrate at points representative of the normal operating range. "The calibration error at each measurement point shall not exceed 5.0 percent of the reference value" (Equation A-2). The initial calibration is due before data collection begins (originally before 1 April 2010) — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i)(3): for orifice, nozzle and venturi meters, each P, T and ΔP transmitter must be within 2.0% of full scale, or the combined error must be ≤6.0% — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i)(4): exemption for fuel billing meters where the supplier and the user have no common ownership — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i)(6): for continuously operating units with infrequent outages, initial calibration and recalibration may be postponed to the next scheduled maintenance outage. The postponement is documented in the monitoring plan, and "The best available information from company records may be used in the interim." — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- **§98.3(i)(7)**: on a failed calibration, "data from the flow meter shall be considered invalid, beginning with the hour of the failed calibration" until a successful calibration, and the subpart's missing-data provisions apply. §98.3(c)(8) requires reporting each parameter that used missing-data procedures and the number of hours. §98.3(g)(4) requires records of the cause of each missing-data event and the corrective actions — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- §98.3(i) itself does not mention NIST traceability — [40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3)
- **Subpart RR §98.444**:
  - "All flow meters must be operated continuously except as necessary for maintenance and calibration" (e)(1).
  - Flow meters must be calibrated per §98.3(i) (e)(2).
  - "Any flow meter calibrations performed are National Institute of Standards and Technology (NIST) traceable" (e)(4).
  - Consensus-standard methods may be used from ASTM, ANSI, AGA, ASME, API and NAESB (e)(3), (f)(1).
  - Injected and produced CO2 flow is collected quarterly, and the injected stream is sampled for CO2 concentration "at least once per quarter".
  - Containerised CO2 may be measured by weigh bills, scales or load cells.
  - Source: [40 CFR 98.444](https://www.law.cornell.edu/cfr/text/40/98.444)
- **Subpart RR §98.445 (missing data)**:
  - A missing quarterly CO2 received is estimated by another §98.444(a)(1) method if possible, otherwise from "a representative flow rate value from the nearest previous time period". Concentration is handled the same way.
  - A missing quantity injected uses "a representative quantity of CO2 injected from the nearest previous period of time at a similar injection pressure". Quantity produced uses the nearest previous period.
  - Other missing data follow the approved MRV plan.
  - Source: [40 CFR 98.445](https://www.law.cornell.edu/cfr/text/40/98.445)
- IEAGHG summarises the US rule the same way: calibration per manufacturer or consensus standard and 5% accuracy, with DP meters verifiable by DP-sensor calibration — [IEAGHG TR 2025-07, §4.2.5](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)

### Inferences
- The US rules invalidate data only from a *failed* calibration onward, not retroactively, and missing data is replaced by representative prior-period values. That is less conservative than Isometric's no-credit rule for long gaps or the EU's "average + 2σ" for concentrations.
- An *overdue* (expired) calibration has no specific penalty clause in §98.3(i). It is a deviation from the frequency documented in the monitoring plan, unless the outage-postponement provision of (i)(6) is used and documented.
- Puro's rules 7.2.8–7.2.9 copy this US framework almost word for word. A US-style calibration program (manufacturer interval, ≤5% error, documented method) is therefore the minimum a Puro verifier expects.

### Gaps
- Subpart PP (§98.424, CO2 suppliers) text was not fetched. It is believed to cross-reference §98.3(i) in the same way, but I did not verify this.
- I did not check the current eCFR "up to date as of" date (eCFR blocked automated access, so I used Cornell LII).

---

## 5. Custody-transfer and fiscal metering norms for CO2 (API MPMS, OIML, ISO, DNV) and acceptance of in-situ verification

### Takeaway
No CO2-specific fiscal calibration interval is codified. Reported practice ranges:
- Porthos: calibrate within 2 years of start-up, then every 4–6 years if drift is <0.3%;
- Norway oil and gas fiscal meters: about 5 years;
- EN 14181: QAL2 every 5 years plus an annual AST.

Fiscal and contractual uncertainty targets are tighter than ETS (±1.0–1.5% for dynamic CO2 mass). No accredited facility can calibrate with CO2 at full CCUS conditions. In-situ diagnostics (Heartbeat, Smart Meter Verification) are described by IEAGHG as "in no way a substitution for traditional flow calibration", and I found no regulator or carbon standard that explicitly accepts them in place of a flow calibration.

### Cited Findings
- Accuracy classes for liquefied CO2:
  - EU MID (2014/32/EU) Annex VII MI-005 puts liquefied CO2 in Class 1.5, with MPE ±1.5% for the measuring system and ±1% for the meter.
  - OIML R 117 Class 1.5 is the same (±1.5% system, ±1% meter).
  - NIST Handbook 44 §3.38 sets liquid CO2 at accuracy class 2.5 with 1.5% tolerance, tested with compressed liquid CO2.
  - OIML R 137 (gas) is 1.5–3% depending on flow rate.
  - MID density accuracy for Class 1.5 is ±2 kg/m³.
  - Source: [IEAGHG TR 2025-07, §2.6.1 and §4.2.1–4.2.4](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- Project contractual targets:
  - Net Zero Teesside Dispatchable Power Agreement: ±1.0% (CO2) and ±1.5% (CO2-rich mass flow).
  - Porthos: overall uncertainty on CO2 mass ≤±1.5%.
  - Northern Lights custody transfer, reportedly (stakeholder communication, not public): ±1.5% dynamic and ±0.5% static.
  - Source: [IEAGHG TR 2025-07, §4.2.2](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- **Calibration frequency**: "Only scarce information of calibration intervals is given in the literature." Porthos flow meters "should be calibrated within two years of entering operation, and if the drift is below 0.3% within that period, it should be recalibrated with a 4-6-years interval". About 5 years is accepted for oil and gas fiscal meters in Norway. For subsea CO2 meters, "recalibration may have to be performed at a minimum every fifth year" — [IEAGHG TR 2025-07, §4.2.5 and §3](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- **Calibration infrastructure**: IEAGHG says standardised methods for accurately measuring CO2 "have not yet been developed". The lack of large-scale traceable CO2 calibration labs "exempts vendors and operators from calibrating according to the highest tier and at realistic operating conditions". DNV is establishing a liquid and dense CO2 facility in the Netherlands, and gas-phase CO2 facilities exist at TÜV SÜD NEL (UK), SINTEF (Norway) and DNV (NL) — [IEAGHG TR 2025-07](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf). A Coventry/UK paper similarly states there are "no accredited flow calibration facilities anywhere in the world which use CO2 as the fluid medium and which can fully replicate CCUS conditions" — [Coventry repository, SSRN 4197582](https://pure.coventry.ac.uk/ws/files/56004658/SSRN_id4197582.pdf) (search-snippet level; not read in full).
- Proxy-fluid (water) calibration of Coriolis meters: "For liquid and dense phases, initial results at a small scale indicate that calibration transferability using alternative fluids is achievable for Coriolis meters", but further work is needed near or above the critical temperature. Turbine meters showed up to 2.3% water-to-CO2 differences, and proxy calibration "is not recommended" for them — [IEAGHG TR 2025-07, §2.4.1](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- **Non-flow (in-situ) verification**: for Coriolis meters, "zero stabilities, analyses of vibration and signal frequencies could be undertaken". However, "this alternative technique is in no way a substitution for traditional flow calibration, as dynamic process conditions and effects from flow profiles... cannot be accounted for." — [IEAGHG TR 2025-07, §2.4.1.2](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- Coriolis drift: temperature and pressure fluctuations cause drift over time, and corrosion, erosion, multiphase flow, drop-out of corrosive phases and solids add further drift. This is especially relevant near the critical pressure — [IEAGHG TR 2025-07, §3](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- Vendor claims (not independently verified):
  - Endress+Hauser says Heartbeat Verification is TÜV-certified and can replace wet calibration for traceable instrument checks, allowing longer calibration cycles for Promass — [Endress+Hauser GMP Heartbeat page](https://www.dk.endress.com/da/industri-ekspertise/Biovidenskab/gmp-calibration-heartbeat-verification).
  - Emerson says Micro Motion Smart Meter Verification runs in situ under flowing conditions, uses flow-tube stiffness as the secondary variable, and has been "accepted" by agencies including the US EPA and AGA — [Emerson white paper](https://d1-live.emerson.com/documents/automation/white-paper-allow-smart-meter-verification-to-reduce-your-proving-proof-test-costs-micro-motion-en-65138.pdf).
- Composition analysis: multimodal configurations (GC-TCD plus FTIR or OFCEAS) are the most viable. DNV recommends GC with MS. Laboratory GC-TCD uncertainties are below 0.03% (k=2). Sampling method and sample stability affect offline results — [IEAGHG TR 2025-07, §2.3](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)
- The IEAGHG report (TR 2025-07, September 2025) was written by SINTEF authors. Its reviewers were from DNV, VSL (Dutch NMI) and UK DESNZ — [IEAGHG TR 2025-07](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)

### Inferences
- A defensible approach for the liquefied-CO2 Coriolis meters:
  1. ISO/IEC 17025-accredited flow calibration before service, by liquid CO2 if available or water/hydrocarbon proxy with a documented transferability uncertainty.
  2. In-situ verification (Heartbeat or SMV) at least annually and after upsets, as *intermediate checks* (a QAL3-like role).
  3. Periodic full flow recalibration at an interval justified by the drift history (Porthos-style 2 years, then 4–6 years if drift is <0.3%).

  However, Isometric's in-situ module explicitly requires calibration "no less than annual". Whether a TÜV-attested Heartbeat verification counts as a "calibration" for Isometric (or Puro) must be agreed with the registry or VVB beforehand. I found no published acceptance.
- Pressure and temperature transmitters used for density or EOS, and analysers, are easy to calibrate annually by accredited labs or traceable field calibrators. Doing so removes most verifier friction.

### Gaps
- I could not access API MPMS Ch. 4 and 5.6 (Coriolis) or Ch. 13 proving-frequency guidance, the OIML R 117/R 137 subsequent-verification intervals (these are set by national legal metrology), ISO 17089, DNV-RP-F104 (CO2 pipelines; DNV-RP-J202 was superseded), or the DNV JIP output on CO2 flow-meter standards.
- I found no UAE-specific legal-metrology or MRV regulation on CO2 meter calibration (not searched in depth).
- I found no regulator or carbon-standard document explicitly accepting Heartbeat or SMV in lieu of calibration for CO2 MRV.

---

## 6. What verifiers (VVBs) check on calibration, and how expired or failed calibration affects issuance

### Takeaway
Verifiers check three things:
- that the monitoring methodology (including calibration method and frequency) was applied as approved;
- that missing or substituted data are conservative;
- that the uncertainty claimed is supported by valid calibration information.

They do this through document review and site visits. The consequences of an expired or failed calibration range by standard:
- non-conformity or misstatement (EU ETS AVR: 5%/2% materiality);
- data invalidation from the failure onward (US);
- negotiated conservative estimates or no credit for long gaps (Isometric);
- reduced issuance through an uncertainty haircut (CRCF; Gold Standard above ±10%).

### Cited Findings
- EU AVR 2018/2067:
  - Art. 17(1): "The verifier shall check the correct application and implementation of the monitoring methodology" as approved.
  - Art. 17(4), for transferred CO2: the verifier checks "whether differences between the measured values at both installations can be explained by the uncertainty of the measurement systems."
  - Art. 21(1): site visits "assess the operation of measuring devices and monitoring systems". A site visit is mandatory for first-time verification (Art. 31(3)(a)).
  - Source: [EUR-Lex AVR 2018/2067](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32018R2067)
- AVR Art. 18 (missing data): the verifier checks that the approach "ensures that the emissions are not underestimated and that this approach does not lead to material misstatements". Art. 27(3)(p) requires confirmation of "whether the method used is conservative". Art. 19(1): "the verifier shall confirm the validity of the information used to calculate the uncertainty levels." — [EUR-Lex AVR 2018/2067](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32018R2067)
- AVR materiality: 5% (category A/B installations) and 2% (category C). The verifier may treat smaller misstatements as material (Art. 22(3)). Under Art. 27(1), a report "may be verified as satisfactory only where" it is free of material misstatements. Otherwise the opinion records material misstatements, a limited scope, or non-conformities giving "insufficient clarity" — [EUR-Lex AVR 2018/2067](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32018R2067)
- Puro: instrumentation records and "Calibration records shall be made available for third-party verification". Records must be available for the Production Facility Audit and the Output Audits. Uncertainty is quantified "e.g. via calibration records" and updated at least annually — [Puro GSC 2024 v6, rules 4.2, 4.8.5, 7.2.9](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)
- Isometric: the VVB validates instrumentation and data-quality measures, with at least one site visit per validation. Missing calibrations are documented and notified to Isometric and the VVB. The VVB must agree a conservative estimate for the period from the missed calibration to the corrective calibration. Data gaps over the 30-min fill rule or the 5% cap are not creditable. Records retained include calibration records and laboratory accreditation records — [Isometric In-situ Mineralization module](https://registry.isometric.com/module/in-situ-mineralization)
- US EPA: data are invalid from the hour of a failed calibration until a passing recalibration. Missing-data substitution follows §98.445, and missing-data hours are reported — [40 CFR 98.3(i)(7), (c)(8)](https://www.law.cornell.edu/cfr/text/40/98.3); [40 CFR 98.445](https://www.law.cornell.edu/cfr/text/40/98.445)
- CRCF: the monitoring plan must give "details on accuracy and calibration" for each parameter. Total uncertainty above ±2.5% reduces units by FC = 100% − uncertainty, and above ±20% no units are issued for the period — [Council ST 6272/26 ADD 1, §1.3.2 and §2.3.6](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)
- Gold Standard Tool 3: removals are deducted when the 95% CI uncertainty is outside ±10% — [Gold Standard Tool 3 §11](https://globalgoals.goldstandard.org/standards/451_V1.0_TOOL-3-Geological-Storage.pdf)

### Inferences
- A typical VVB calibration checklist, inferred from the requirements above:
  1. an asset register of every meter and analyser in the quantification chain, with tag, serial number and range;
  2. a valid calibration certificate covering the whole reporting period, from an ISO/IEC 17025-accredited lab or traceable to national standards, with the calibration date, due date, as-found and as-left errors, uncertainty and reference standards;
  3. as-found error within the acceptance criteria (≤5% for Puro and US; within the declared uncertainty or tier);
  4. a calibration method and interval matching the approved monitoring plan or manufacturer recommendation;
  5. a reconciliation of capture-side meters against receiving-side or tanker measurements (the EU Art. 17(4) logic);
  6. data-gap logs and substitution calculations;
  7. the uncertainty budget referencing the calibration certificates.
- Where a meter's calibration expired mid-period but the subsequent as-found check passes, verifiers commonly accept the data with a finding. This is industry practice I could not source to a standard; Isometric still requires a VVB-agreed conservative estimate. Where the as-found check fails, the data from the last good calibration (or, under the US rule, from the failure) are suspect, and conservative substitution or exclusion applies, which reduces credits.
- For the user's dashboard, a defensible validity rule is: a certificate is valid if (calibration date + interval) ≥ each data timestamp, where interval = min(manufacturer interval, methodology maximum; for Isometric, 12 months). An instrument with an expired or failed calibration should be flagged for conservative-substitution or no-credit treatment for the affected window.

### Gaps
- I found no published VVB checklist (for example from DNV, SCS, Aster Global or ERM CVS) specific to CO2 removal calibration audits.
- I could not read the Puro General Rules v4.4 or the Isometric Standard core text on non-conformity handling (CAR/CL procedures, withholding issuance).
- I found no public case of credits being discounted specifically for expired meter calibration.
