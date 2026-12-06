# Calibration Certificates Never Expire; Intervals Do

A calibration certificate has no built-in validity period. ISO/IEC 17025:2017 treats it as a dated record of as-found and as-left results with their measurement uncertainty. Clause 7.8.4.3 even forbids the lab from recommending a recalibration interval unless the customer has agreed to one. ILAC-G24:2022 and ISO 9001 clause 7.1.5.2 put the interval on the instrument owner, who must justify it by risk and revise it using as-found data. UAE law works the same way. Cabinet Resolution No. 15 of 2026 names CO2 as an industrial gas and requires "valid" periodic calibration certificates from ENAS-accredited bodies, but it sets no period, so "valid" means "inside the interval your own documented programme assigns."

Judged against the evidence, the blanket "1 Year" interval on all 126 Holcim instruments is wrong in both directions:

- **Too long** for the two CO2 and four O2 gas detectors. The manufacturer says calibrate every 6 months, the German code sets a 4-month maximum, and both expect monthly response tests. It is also too long for the two pH analysers, which need monthly two-point field calibration.
- **About right as a ceiling** for the three Promass 300 Coriolis meters used for CO2 accounting. Isometric requires calibration "no less than annual".
- **Conservative but defensible** for the ten PSVs, where API 510 practice allows up to 5 years once a clean as-found history exists.

The register also has a scheduling cliff. All 75 Carbon Capture instruments calibrated in December 2025 fall due between 4 and 18 December 2026, and 22 of them were due on 4 December. On the date of this report those 22 are already overdue, unless they were recalibrated and the register was not updated. The fix has four parts:

- a policy that sets intervals by instrument class;
- intermediate checks between calibrations;
- intervals adjusted step by step from recorded as-found errors;
- a written out-of-tolerance procedure that looks back to the last known-good check.

## A certificate records one day; the owner decides how long it counts

ISO/IEC 17025:2017 lists what an accredited calibration certificate must contain:

- the measurement uncertainty;
- the environmental conditions that influenced the result;
- a statement of metrological traceability;
- "the results before and after any adjustment or repair, if available".

**Nothing on that list is an expiry, validity or due date.** Clause 7.8.4.3 says the opposite of what many plant registers assume: "A calibration certificate or calibration label shall not contain any recommendation on the calibration interval, except where this has been agreed with the customer" ([ISO/IEC 17025:2017](https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.17025.2017.pdf)). The standard uses the phrase "period of validity" only for equipment and reference materials, not for certificates (clauses 6.4.8 and 6.4.13 f).

Accreditation bodies apply the rule strictly. UKAS LAB 5 (Edition 5, January 2025) requires any due date printed on a certificate to be marked as a "Customer requested calibration due date" ([UKAS LAB 5](https://www.ukas.com/wp-content/uploads/2021/11/LAB-5-Reporting-Calibration-Results.pdf)). NIST's certificate procedure allows a recommended interval only "when required for legal applications or where requested and agreed to by the customer" ([NIST SOP 1](https://www.nist.gov/document/sop-1-calibration-certificate-preparation-20190506docx)). Fluke normally leaves the due date blank, stating that "the customer (instrument owner) is responsible for determining calibration intervals" ([Fluke](https://www.fluke.com/en-us/learn/blog/temperature-calibration/establishing-correct-calibration-intervals)).

A due date on a UAE lab certificate is therefore, at most, information the customer supplied. It is not the lab vouching for the result until that date.

ILAC-G24:2022 / OIML D 10:2022 is the joint international guidance on recalibration intervals. ILAC approved it in December 2022 and the International Committee of Legal Metrology in October 2022, replacing the 2007 edition. It makes the party that controls the equipment responsible for choosing an interval method and for "the consequences of the choice". Its scope covers "other parties… that utilise measuring equipment", which includes an industrial plant. It states that "there is no universally applicable single best practice" and that "fixed recalibration intervals are not recommended unless the interval has been specified in a normative document" ([ILAC-G24:2022](https://www.oiml.org/en/files/pdf_d/d010-e22.pdf)). A full-text search of G24 finds no use of "expiry" at all.

**"Certificates have no inherent validity" is therefore an inference from how 17025 and G24 are built, not a sentence either one contains.** But it is the only reading consistent with both.

ISO 9001:2015 clause 7.1.5.2 supplies the only timing language in the quality-management standard. Equipment must be "calibrated or verified, or both, at specified intervals, or prior to use". It must be identified for status and safeguarded against "adjustments, damage or deterioration that would invalidate the calibration status". When equipment is found unfit, the organisation "shall determine if the validity of previous measurement results has been adversely affected" ([ISO 9001 clause reproduction](https://sites.google.com/view/pspiqms-001/qp-4-0-support/qp-4-2-calibration/as9100-calibration)). ISO 9001:2026 was reported as published on 16 September 2026 ([Acribi](https://acribi.com/standards/iso-9001-7-1-5/)), and the CQI briefing says the clause's "substantive meaning remains the same" ([CQI](https://knowledge.quality.org/system/files/content_slice/attachments/2026/07/Briefing%20Note%20ISO%209001_2026.pdf)). I could not check that against the published text.

ISO 10012:2026 replaced the 2003 edition in February 2026 ([ISO](https://www.iso.org/standard/85864.html)). Its draft text points to G24 and NCSLI RP-1 for interval methods and requires the methods to be documented. It also recognises "abeyance", meaning the interval starts at first use. It limits abeyance to time-stable mechanical gauges and warns that it must not be applied to equipment "which degrades with time such as electronic indicators" ([ISO/DIS 10012:2024](https://www.instmc.org/_userfiles/pages/groupfiles/measurement/iso_dis_10012_e_1.pdf)).

The 12-month habit has a mundane origin. Fluke designs its instruments "to conform to a one-year specification", and most users simply copy that period ([Fluke](https://www.fluke.com/en-us/learn/blog/temperature-calibration/establishing-correct-calibration-intervals)). As one consultancy summary puts it, "Annual calibration is a habit, not a requirement" ([Acribi](https://acribi.com/standards/iso-9001-7-1-5/)). NIST "does not require or recommend any set recalibration interval" ([NIST](https://www.nist.gov/calibrations/recommendedcalibrationinterval)). Its GMP 11 rejects "as needed" without qualification and gives a model statement: annual calibration that "may be extended based on demonstrated control… but will not exceed five years" ([NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)).

**The certificate itself never lapses. What lapses is the instrument's calibration status, and that can happen before any due date.** ISO/IEC 17025 clause 6.4.9 takes equipment out of service after overloading, mishandling or questionable results. G24 notes that after an adjustment "the measuring system must usually be recalibrated" ([ILAC-G24:2022](https://www.oiml.org/en/files/pdf_d/d010-e22.pdf)).

The only element with a genuine expiry date is the lab's accreditation. For example, ENAS calibration lab NAL-151 was accredited on 19 January 2026 with expiry on 23 January 2027 ([ENAS NAL-151](https://www.moiat.gov.ae/-/media/site/moiat/accreditation-cabs-folder/nal-151.ashx)). Scope PDFs still online for other UAE labs show dates that have already passed: 28 April 2025 for NAL 130 and 17 April 2026 for NAL 110 ([NAL 130](https://moiat.gov.ae/-/media/site/moiat/accreditation-cabs-folder/accreditation-scope-nal130--2022.ashx); [NAL 110](https://moiat.gov.ae/-/media/site/moiat/accreditation-cabs-folder/accreditation-scope-nal110--in6.ashx)). The right check is whether the lab was accredited for that parameter and range on the calibration date. The register's wording should change to match: "calibration current" or "calibration overdue", not "certificate expired". Likewise, a "days to expiry" field should become "days to calibration due".

## Risk sets the first interval, and as-found data should move it

G24 §5.1 bases the initial interval on a risk assessment covering 14 factors ([ILAC-G24:2022](https://www.oiml.org/en/files/pdf_d/d010-e22.pdf)). Among them are:

- the required uncertainty;
- the risk of exceeding the maximum permissible error (MPE);
- the manufacturer's recommendation;
- the tendency to wear and drift;
- the severity of use;
- climatic and vibration environment;
- the effect of the measured quantity on the instrument itself;
- pooled data on similar devices;
- the frequency and results of intermediate checks;
- transport risk;
- staff training;
- legal requirements.

Competent staff must make the decision, and new equipment "should be calibrated more frequently to identify any trend". ENAS imposes the same duty on accredited UAE labs through ETR 01: "It is an obligation of the CAB to justify the need (or no need) for calibration". It points to ILAC-G24 for interval guidance ([ENAS ETR 01 Rev 3](https://www.moiat.gov.ae/-/media/site/moiat/microsite/enas/publications/technical-requirements/etr-01-on-metrological-traceability-rev-3.ashx)).

For smart pressure transmitters, a stability specification can be turned into an interval by calculation. Emerson's method has five steps ([Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)):

1. Set the required installed accuracy.
2. Define the operating conditions.
3. Combine reference accuracy with ambient-temperature and static-pressure effects into a Total Probable Error (TPE).
4. Look up the drift (stability) specification.
5. Interval = (required accuracy − TPE) ÷ drift rate.

Emerson's worked example gives **104 months** for a 3051S Ultra and 71, 47 and 20 months for progressively less stable models in the same duty. It also caps any result at the published stability period. Emerson's suggested accuracy targets by service class are 0.5% of span for safety duty, 1.0% for regulatory control, 1.5% for supervisory control and 2.0% for monitoring.

Turndown (how far the calibrated span sits below the sensor's upper range limit, URL) dominates the answer. Take the Cerabar PMP51 drift of 0.1% of URL per year ([PMP51 datasheet copy](https://invertwell.com/content/20230704/pdf/PMP51-AA12IA1HGBGRJA1.pdf)), a ±0.5% of span requirement and an assumed TPE of 0.2% of span. That gives roughly three years when the span equals the URL, but only about nine months at 4:1 turndown. This is an illustrative calculation, not a vendor figure. Either way, the register should record each tag's URL and calibrated span.

After the first interval, G24 offers five ways to review it:

| Method | How it works | Reliability / effort (G24 Table 1) | Fit for this project |
|---|---|---|---|
| Staircase (calendar) | Extend if as-found is within a set fraction of the MPE (G24 2007 gives 80% as an example); shorten if outside | Medium / low | Default for most transmitters; runs in any CMMS |
| Control chart | Plot drift over time and calculate the optimum interval | High / high | Reference standards only |
| In-use time | Interval in operating hours | Medium / medium | Dead-weight testers, high-temperature thermocouples |
| In-service "black box" | Frequent check of critical parameters; full calibration only if the check fails | High / low | Coriolis meters with Heartbeat, remote wellpad transmitters |
| Other statistical (NCSLI RP-1) | Group reliability targets across identical devices | Medium / high | The 41 temperature and 33 pressure transmitters, by model |

Sources: [ILAC-G24:2022](https://www.oiml.org/en/files/pdf_d/d010-e22.pdf); [OIML D10:2007](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf).

NIST sets reliability targets of **99% in-tolerance at the end of the interval for critical parameters and 95% for secondary ones** ([NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)). Fluke designs its specifications so that more than 95% of a model population is still in spec at the end of the published interval ([Fluke](https://www.fluke.com/en-in/learn/blog/temperature-calibration/establishing-calibration-intervals-fluke-products)).

Practitioner rules of thumb are to extend by no more than 25–50% at a time, and only after two or more consecutive in-tolerance as-found results, and to shorten immediately after an out-of-tolerance result ([CASRAI](https://casrai.org/guides/calibration-interval); [Beamex](https://blog.beamex.com/how-often-to-calibrate-update)). These numbers are conventions; no standard mandates them. NIST also lists reasons that do not justify a longer interval, including "lack of funding" and having no due-date tracking system ([NIST GMP 11](https://www.nist.gov/document/gmp-11-calibration-intervals-20190506pdf)).

**As-found data matters most when an instrument fails.** Every framework requires a backward-looking check:

- ISO/IEC 17025 clause 7.10.1 c) requires "an impact analysis on previous results" ([ISO/IEC 17025:2017](https://law.resource.org/pub/us/cfr/ibr/inc/iec/iec.17025.2017.pdf)).
- ISO 9001 requires the organisation to determine whether earlier results were "adversely affected".
- The ISO 10012 draft states the reverse case: a pass at the end of an interval "means that all measurements provided by the instrument… since the last calibration are reliable" ([ISO/DIS 10012:2024](https://www.instmc.org/_userfiles/pages/groupfiles/measurement/iso_dis_10012_e_1.pdf)).

So a passing as-found result vindicates a whole year of data, and a failing one puts that whole year in doubt. G24 warns that very long intervals risk "withdrawing large numbers of reported measurement results" ([ILAC-G24:2022](https://www.oiml.org/en/files/pdf_d/d010-e22.pdf)).

Two practical consequences follow. First, purchase orders must require labs to report as-found values before any adjustment, which clause 7.8.4.1 d) supports. Second, intermediate checks shorten the period that has to be investigated after a failure.

## Typical intervals span one month to five years by instrument

Most process-instrument makers publish stability specifications rather than intervals. Emerson says DP-transmitter manufacturers "generally don't explicitly recommend calibration intervals" ([Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)). Ashcroft says "no organization sets calibration intervals" for gauges ([Ashcroft](https://blog.ashcroft.com/pressure-gauge-calibration-interval)).

The evidence for the instrument types in the Holcim register is summarised below.

| Instrument type (Holcim count) | Evidence-based interval | Basis and status |
|---|---|---|
| Smart pressure / DP transmitters (33 PT, 1 DPT) | 20–104 months calculated, depending on model and duty; much shorter at high turndown | Manufacturer method ([Emerson TN](https://www.emerson.com/documents/automation/technical-note-how-to-calculate-pressure-transmitter-calibration-intervals-en-7432098.pdf)) |
| Bourdon pressure gauges (12) | 12 months "typically suggested"; low-cost gauges are replaced, not recalibrated | Convention ([Ashcroft](https://blog.ashcroft.com/pressure-gauge-calibration-interval); [WIKA](https://blog.wika.com/us/knowhow/pressure-gauge-calibration/)) |
| Temperature transmitters / RTDs (41) | 18–24 months optimum for ±0.5% of span RTD transmitters with consistent drift | Vendor example ([Beamex](https://blog.beamex.com/optimal-calibration-parameters-for-process-instrumentation)) |
| Thermal mass flow (4 Sierra devices, 12 tags) | Annual factory return "recommended by most manufacturers"; Sierra publishes no interval | Industry claim ([Sage](https://sagemetering.com/applications/gas-type/thermal-mass-flow-meter-calibrations/); [Sierra](https://www.sierrainstruments.com/userfiles/file/wp-sierra-in-situ.pdf)) |
| Vortex and other flow (IFM, Messtechnik) | Verification hierarchy; wet calibration only if checks fail | Manufacturer ([Emerson 8800D](https://d1-live.emerson.com/documents/automation/technical-note-calibration-verification-practices-vortex-flowmeters-hart-protocol-model-8800d-rosemount-en-87720.pdf)) |
| Coriolis (3 Promass 300) | 6-monthly wet calibration becomes 2.5-yearly with bi-monthly Heartbeat checks | Vendor claim ([E+H WP01040L](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf)) |
| Dew point (Panametrics VeriDri) | "Six to twelve months depending on application", typically annual | Manufacturer ([Panametrics](https://irp.cdn-website.com/bd9e5636/files/uploaded/HygroPro-XP-Datasheet-English-1.pdf)) |
| pH (Forbes Marshall, Rosemount) | Monthly two-point buffer calibration; weekly where regulated | Manufacturer ([Yokogawa](https://yokogawa.com/us/library/resources/faqs/ph-calibration-best-practice-thursdaytip-8)); regulator ([NJ DEP](https://www.nj.gov/dep/enforcement/oqa/docs/Continuous%20pH%20calibration.pdf)) |
| Optical DO (Haffmans OGM) | No interval published; "no need for frequent calibration" | Marketing only ([Pentair](https://xflow.pentair.com/content/ift/foodandbeverage/en/products/haffmans-in-line-optical-o2-meter-ogm.html)) |
| Fixed CO2 / O2 detectors (2 + 4) | Calibration every 4–6 months; monthly response test; annual alarm system check | Code and manufacturer (see below) |
| PSVs (10) | Up to 5 years in typical service, 10 years in clean service; 5-year bench test for CO2 storage-tank relief valves | Secondary API summary; industry gas code (see below) |

A pH electrode drifts over days to weeks, so an annual certificate on the sensor itself means little. The meaningful records are the logged field calibrations made with certified, in-date buffers, plus an annual loop check of the transmitter.

Mettler-Toledo warns that alkaline buffers absorb CO2 from the air, which matters on a CO2 plant. It also treats a slope below about 92% as a sign the sensor is near the end of its life ([Mettler-Toledo](https://www.mt.com/my/en/home/library/know-how/process-analytics/calibration-of-in-line-ph-sensor.html)).

Dew-point probes are the opposite case. They need factory or lab recalibration, not just field adjustment. Because moisture control ahead of liquefaction protects product quality, the 6-month end of Panametrics' range is the prudent starting point.

### PSVs tolerate long intervals only after clean pop-test history

Under API 510 (read here through secondary study material, because the API text is paywalled), the default maximum interval for inspecting and testing a pressure-relief device is **5 years in typical process service and 10 years in clean, non-fouling, non-corrosive service**. Risk-based inspection under API 580/581 can lengthen or shorten either figure. The 10-year interval requires documented clean, dry service and a consistent history of as-received pop tests. Severe service suggests 1–2 years. If the as-received pop pressure deviates from set pressure by more than ±10%, the guidance calls for root-cause analysis and a shorter interval for that valve and for identical valves in the same service ([Open Exam Prep, API 510/576](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)).

The industrial-gas code that explicitly covers CO2 storage is AIGA 046/08, adopted from EIGA Doc 119/04. It recommends inspecting relief devices on insulated storage tanks "regularly" and bench-testing primary tank relief valves **every 5 years**. Visual checks must confirm "freedom from blockage of vent by ice formation". National practice it surveyed ranged from annual checks in Italy to 3 years in Belgium, 4 in the Netherlands and 5 in Spain ([AIGA 046/08](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)).

CO2 adds a hazard that general PSV codes do not resolve: dry ice forming in the relief path. SIGTTO's 2026 CO2 guidance quotes API 520: "No uniformly accepted method has been established for reducing the possibility of plugging". Because impurities in captured CO2 are poorly understood, it adds that "more frequent inspections may be considered". It also confirms that CO2 is not required as the test fluid for in-service testing ([SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)). In the UK, no fixed number applies: a competent person's Written Scheme of Examination sets each device's maximum interval ([HSE INDG178](https://hse.gov.uk/Pubns/indg178.htm)).

The register lists ten PSVs:

- seven Seetru Bristol valves on the CO2 compressor, condenser and storage tank, set between 4 and 25 bar;
- an Anderson Greenwood Crosby valve and a Tubefit valve, both at 7 bar, on the capture side;
- a Vanaz valve at 400 mmWC on the gas washer.

For these valves, 12 months is more frequent than API 510 requires. That is defensible for the first few cycles, because the plant has no pop-test history and its captured CO2 carries uncharacterised impurities. **The real gap is evidence, not frequency.** A PSV certificate that shows only the as-left set pressure cannot support any later extension under risk-based inspection. Every test report must record the as-found pop pressure before the valve is touched.

### Gas detectors need checks every four to six months, not yearly

**Riken Keiki and its US affiliate RKI both call for gas calibration roughly every six months on fixed infrared CO2 detectors.** RKI's manual for its fixed IR CO2 detector sets three routines: a daily check that the reading shows background CO2, a monthly response test with calibration gas, and "Calibrate the CO2 detector every six months". It gives 6–12 months as the typical range ([RKI 71-0145RK](https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf)). The SD-1 family manual recommends "regular maintenance and gas calibration… every six months" ([Riken Keiki SD-1](https://manuals.online/riken-keiki/gas-detector/sd-1gh/user-manual/13ulu)). Another Riken detector-head manual states that "inspection every 6 months or more is mandatory" ([Riken GD-F3A](https://manualshive.com/en/manual/riken-keiki/gd-f3a-1/1461461?page=15)). I could not retrieve the maintenance chapter specific to the SD-1RI model.

The most concrete published code is BG RCI T 023 (October 2023). It applies EN 60079-29-2 to fixed detectors for flammable gases and oxygen, so it governs the O2 monitors directly. It sets these maximum intervals ([BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)):

- monthly visual check;
- **functional check every 4 months**, meaning zero and test gas with calibration and adjustment if needed;
- yearly system check that triggers the alarms and executive actions;
- records review every 3 years.

Without prior experience, T 023 requires "two functional checks… at four-week intervals after commissioning", then checks every two months, before the maximum intervals apply. For CO2 as a toxic gas, the matching framework is EN 45544-4; I could not verify its intervals.

The terms need defining in the site procedure. OSHA describes a bump test as qualitative. A calibration check is quantitative, comparing readings against a known concentration. A full calibration adjusts the reading to that concentration ([OSHA SHIB](https://osha.gov/publications/shib093013)). T 023's "functional check" includes calibration, whereas the US "function check" means only a bump test.

**O2 monitors cannot stand in for CO2 detection.** NIOSH sets the CO2 exposure limit at 5,000 ppm as a time-weighted average and 30,000 ppm short-term, with an IDLH of 40,000 ppm ([NIOSH](https://www.cdc.gov/niosh/npg/npgd0103.html)). A UK university guidance note warns that "a low oxygen sensor will not detect a carbon dioxide release before the workplace exposure limit… is exceeded" ([Swansea University](https://hwb.swansea.ac.uk/media/HSA-10122-08_Monitoring-Detection-Ventilation-and-Alarms---Control-Measure_v1_04-09-2024.pdf)). The arithmetic shows why: 4% CO2 dilutes oxygen from 20.9% to only about 20.1%, still above the usual 19.5% deficiency alarm ([OHS Online](https://ohsonline.com/Articles/2003/11/Calibration-Requirements-for-Confined-Space-Gas-Detectors.aspx)).

The register records the two Riken Keiki SD-1RI(EX) CO2 detectors with a **range of 0–1,000 ppm**. That is below the 5,000 ppm limit, and a retailer lists the SD-1RI as a 0–20 vol% detector ([PK Safety](https://pksafety.com/products/rki-sd-1ri-co2-0-20-vol-ir-detector-with-4-20ma-transmitter)). T 023 expects test gas at mid-range or above the main alarm set point. The range entry is therefore either a register error or a configuration that cannot alarm at exposure-limit concentrations, and it needs to be checked.

## UAE law demands "valid" certificates without defining the period

ENAS is the federal accreditation body, run by the Ministry of Industry and Advanced Technology (MoIAT). Through its APAC membership, its ISO/IEC 17025 accreditations sit within the ILAC MRA ([MoIAT ENAS](https://moiat.gov.ae/en/programs/enas)). Its traceability rule, ETR 01 Rev. 03, works as follows ([ENAS ETR 01](https://www.moiat.gov.ae/-/media/site/moiat/microsite/enas/publications/technical-requirements/etr-01-on-metrological-traceability-rev-3.ashx)):

- Accredited bodies must "establish, review and adjust a calibration programme", supported by "suitable calibration intervals". Guidance is in ILAC-G24.
- Accepted traceability comes from national metrology institutes, or from **any** lab accredited under the ILAC arrangement, foreign labs included.
- Non-accredited labs are "a last resort only".
- ETR 01 contains **no fixed interval and no rule on due dates**.

Lab scopes are checked through the ENAS directory on MoIAT's open-data site ([ENAS Directory](https://moiat.gov.ae/en/open-data/national-accreditation-department?page=14)).

**The most directly relevant binding rule is Cabinet Resolution No. 15 of 2026 on safety requirements in industrial gas facilities**, issued on 18 March 2026 under Federal Decree-Law 20/2020:

- **Scope.** Article 1 lists carbon dioxide among industrial gases. "Facility" covers production and storage of liquid or cryogenic gases. Article 2 applies the resolution across the State, including free zones, and excludes only petroleum-gas and natural-gas facilities.
- **Article 14(6)** (my translation): all measuring equipment, devices and meters used in producing, filling and unloading industrial gases "shall be subject to periodic calibration and shall hold **valid** periodic calibration certificates from calibration bodies accredited in accordance with the National Accreditation System".
- **Article 14(5)** requires pressure-relief and safety valves to carry conformity certificates from an accredited conformity-assessment body.
- **Annex 4, item 11.16** requires "a planned preventive maintenance system for the periodic inspection and calibration of pressure gauges, temperature indicators… and all other control or alarm devices".
- **The only numeric calibration interval** in the 110-page text is annual calibration of torque wrenches at cylinder test centres.
- **Article 28** gives facilities 365 days to comply, extendable once by up to another 365 days.

Source for all of the above: [CR 15/2026, official Arabic PDF](https://dmpmedia.dm.gov.ae/uploads/2026/07/قرار-مجلس-الوزراء-رقم-15-لسنة-2026-في-شأن-النظام-الإماراتي-لمتطلبات-السلامة-في-منشآت-الغازات-الصناعية.pdf). A secondary site gives 1 April 2026 as the date of entry into force ([LEXAI](https://lexaidxb.com/en/legislations/uae-4228)), which would put the compliance deadline around 1 April 2027 unless extended. The Official Gazette date is unconfirmed.

Two uncertainties matter. First, the definitions refer to gases produced "for industrial or commercial uses" and to "packaged" gases. Whether the resolution reaches CO2 captured purely for injection is therefore arguable. A conservative operator treats the liquefaction, cryogenic storage and tanker-loading sections as in scope and asks MoIAT to confirm.

Second, Article 14(6) literally names the national accreditation system, which is ENAS. Under ETR 01 a foreign ILAC-MRA certificate is technically equivalent, but it is legally uncertain under this wording. That includes a European factory calibration of a Promass meter. Article 18(2) uses looser wording ("accredited per ISO/IEC 17025"), which shows the drafters did not apply one standard throughout.

Legal metrology does not reach process instruments. Federal Decree-Law 20/2020 and its resolutions require periodic verification only for instruments used in trade, health, safety or other legally controlled uses. Cabinet Resolution 105/2024 on legal measuring instruments took effect on 15 March 2025. It covers dynamic measuring systems for liquids other than water, but its notified draft excludes instruments for "special industrial purposes" ([TÜV summary](https://tuv.com/ae-en/market-access-services/regulations-and-standards/uae-technical-regulation-for-legal-measuring-instruments-18199); [UAE legislation portal](https://uaelegislation.gov.ae/ar/legislations/2596)). The only numeric verification interval I found anywhere in this family is annual verification of EV chargers ([CR 175/2025](https://uaelegislation.gov.ae/en/legislations/3941/download)). Liquid CO2 would enter legal metrology only if it were sold on metered or weighbridge quantities, and even then CR 105/2024's application to cryogenic CO2 is unconfirmed. The UAE's national metrology institute, the Emirates Metrology Institute, signed the CIPM MRA in 2016 ([BIPM](https://www.bipm.org/en/countries/ae)).

The fixed UAE numbers that do exist are Dubai's, and they bind only in Dubai:

- Dubai Municipality guideline DM-HSD-GU47 (V4, May 2024) requires boilers and pressure vessels to be inspected at installation "and at regular intervals of 12 months thereafter". The vessel's pressure gauge is compared with a test gauge and calibrated if necessary ([Dubai Municipality](https://www.dm.gov.ae/wp-content/uploads/2024/07/DM-HSD-GU47-ECBPV2_Examination-and-Certification-of-Boilers-and-Pressure-Vessels_V4.pdf)).
- EIAC's requirements for accredited pressure-equipment inspection bodies set a **yearly functionality test and a 10-year integrity test for unfired and cryogenic vessels**. Safety accessories, including safety valves, are inspected "with the same frequency" as the equipment they protect, and inspection certificates carry a one-year currency ([EIAC-RQ-IB-004](https://eiac.gov.ae/wp-content/uploads/2025/08/EIAC-RQ-IB-004-Pressure-Equipment.pdf)).

For a Fujairah injection site, or a capture site outside Dubai, these are benchmarks, not law.

ADNOC engineering and HSE standards are not public and bind only by contract. ADNOC partnered 44.01 on the earlier Fujairah mineralisation pilot ([Gulf News](https://gulfnews.com/business/energy/adnoc-expands-carbon-to-rock-project-in-fujairah-after-successful-pilot-1.1730788290613)), so project contracts may import them.

The Fujairah Environment Authority regulates and inspects facilities, but I found no calibration-specific rule from it ([Redlog](https://www.redlogenv.com/general/hse-regulatory-requirements-across-the-gcc-part-4a-uae-competent-authorities)).

The federal climate law, Federal Decree-Law 11/2024, has been in force since 30 May 2025 and requires measurement, reporting and verification (MRV) of greenhouse-gas emissions ([ESGweise](https://www.esgweise.com/insights/uae-federal-decree-law-11-2024/)). It sets no national calibration interval that I could find. Abu Dhabi's environment agency (EAD) expects facilities to meet per-tier uncertainty thresholds, and says monitoring reports "should describe calibration and maintenance" ([EAD Technical Guidance v8](https://facilitymrv.ead.ae/appDocuments/20260227%20-%20Technical%20Guidance%20v8.pdf); [EAD workshop](https://facilitymrv.ead.ae/appDocuments/20260312_EAD%20MRV_%20Workshop%20Presentation.pdf)). That guidance applies only in Abu Dhabi.

**The practical UAE test of a "valid" certificate therefore has three parts:**

1. The lab was ENAS-accredited for that parameter and range on the calibration date.
2. The calibration falls inside the interval set by the facility's written programme.
3. The facility can show how it justified that interval.

An inspector enforcing CR 15/2026 will read the plant's own procedure, so the procedure has to exist.

## Carbon-removal registries cap MRV meter intervals at twelve months

Holcim and 44.01 launched the UAE cement sector's first CO2 mineralisation pilot in Fujairah in December 2025. It captures about 5 t of CO2 a day from cement production and injects it into peridotite, under environmental guidance from the Fujairah Environment Authority ([S&P Global](https://www.spglobal.com/energy/en/news-research/latest-news/metals/121025-holcim-4401-launch-first-co2-mineralization-pilot-for-cement-sector-in-uae)).

Three Promass 300 meters in the register carry the CO2 accounting:

- FTM-ST-01, on the CO2 supply to the liquefier (0–500 kg/h);
- FTM-CL-01, on the condenser purge line, which measures a loss stream (0–300 kg/h);
- FTM-CP-05, on the tank-to-tanker line (0–25,000 kg/h).

Two crediting methodologies clearly fit dissolved-CO2 injection into ultramafic rock: Isometric's In-situ Mineralization module and Puro's Geologically Stored Carbon methodology. Verra's storage module and Gold Standard's Tool 3 cover saline aquifers and hydrocarbon reservoirs ([Verra VM0049](https://verra.org/methodologies/vm0049-carbon-capture-and-storage-v1-0/); [Gold Standard Tool 3](https://globalgoals.goldstandard.org/standards/451_V1.0_TOOL-3-Geological-Storage.pdf)). The EU's CRCF ties storage to the EU CCS Directive, so it appears unavailable for UAE storage. That is my reading of the scope clauses, not a ruling.

| Framework | Calibration interval rule | Accuracy / uncertainty | Consequence of missed or failed calibration |
|---|---|---|---|
| Isometric In-situ Mineralization v1.2 | Per manufacturer, "but which in any case must be no less than annual"; traceable to national standards | Meters specified at 2% of full scale; factory calibration for the expected gas composition | VVB, proponent and Isometric must agree a "conservative" estimate for the gap; data gaps beyond 30 min not creditable; total gaps capped at 5% ([Isometric](https://registry.isometric.com/module/in-situ-mineralization)) |
| Puro GSC 2024 v6 (approved 5 Nov 2026) | Per manufacturer or industry consensus standard; instruments "adequately calibrated at all times"; CO2 composition at least quarterly | Calibration error ≤5%; uncertainty assessed and updated at least annually | Audit non-conformity; conservative quantification so credits are "not overstated" ([Puro GSC](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)) |
| EU MRR 2018/2066 | "Regular intervals" (Art. 60); uncertainty check "at least once a year and after each calibration" (Art. 28) | Highest tier for transferred CO2; Tier 4 = ±2.5% | Corrective action and notification of the authority; conservative surrogate data ([EUR-Lex MRR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:02018R2066-20250101); [IEAGHG](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)) |
| EU CRCF delegated act (3 Feb 2026) | Imports MRR Arts. 42 and 60 | No adjustment below ±2.5% total uncertainty | Credits cut by the uncertainty above ±2.5%; none issued above ±20% ([Council ST 6272/26](https://data.consilium.europa.eu/doc/document/ST-6272-2026-ADD-1/en/pdf)) |
| US EPA 40 CFR 98 (incl. Subpart RR) | Subpart, manufacturer or consensus frequency; NIST-traceable; may defer to the next outage if documented | Calibration error ≤5.0% at each point | Data "invalid, beginning with the hour of the failed calibration" ([40 CFR 98.3](https://www.law.cornell.edu/cfr/text/40/98.3); [98.444](https://www.law.cornell.edu/cfr/text/40/98.444)) |
| Custody / fiscal practice | No CO2 code; Porthos: within 2 years of start-up, then every 4–6 years if drift <0.3%; Norway ≈5 years | EU measuring-instruments class 1.5 for liquefied CO2 (±1.5% system, ±1% meter) | Contractual ([IEAGHG](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)) |

Isometric is the binding constraint. **As long as credits are claimed under its in-situ module, no quantification meter can go more than 12 months between calibrations.** A missed calibration puts the whole gap into a negotiated conservative estimate. Puro's ≤5% error limit and Isometric's 2% full-scale specification are easy for Coriolis meters, which are typically far more accurate. The hard part is documentation.

Puro also requires leaks between the injection meter and the wellhead to be quantified unless the meter sits on the wellhead. The Fujairah injection meters, the downhole pressure and temperature gauges and any CO2 composition analyser therefore belong in the same accounting class, even though they do not appear in the Holcim register ([Puro GSC](https://7518557.fs1.hubspotusercontent-na1.net/hubfs/7518557/Geologically_Stored_Carbon_2024_6.pdf)).

**Heartbeat verification extends wet-calibration intervals in vendor practice, but no CO2 registry has accepted it as a substitute.** Endress+Hauser's Heartbeat is TÜV-certified as a traceable verification under ISO 9001 clause 7.1.5.2 a). E+H's white paper shows 6-monthly wet calibration replaced by bi-monthly verification plus a wet calibration "once every 2.5 years" ([E+H WP01040L](https://www.us.endress.com/_storage/asset/2439142/storage/master/file/47932896/download/WP01040L24EN0116-Process%20Instrumentation%20Calibration%20in%20the%20Life%20Sciences%20Industries.pdf)). Yet E+H's own Heartbeat manual concedes that "compliance with the flow specification with 100% test coverage can only be obtained by… recalibration or proving". It also states that the user remains responsible for the verification interval ([E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)). The IEAGHG review of CO2 flow metering calls non-flow verification "in no way a substitution for traditional flow calibration" ([IEAGHG TR 2025-07](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)). Emerson claims its equivalent, Smart Meter Verification, has been "accepted" by the US EPA and the American Gas Association, but that is a vendor statement ([Emerson](https://d1-live.emerson.com/documents/automation/white-paper-allow-smart-meter-verification-to-reduce-your-proving-proof-test-costs-micro-motion-en-65138.pdf)).

In G24 terms, Heartbeat is an in-service "black-box" check. Its proper role here is a monthly intermediate check: it shrinks the window a failed annual calibration would put in doubt from twelve months to one. It does not replace the annual calibration unless Isometric and the verifier agree in writing beforehand.

Calibration infrastructure is a constraint in its own right. According to a Coventry paper, there are "no accredited flow calibration facilities anywhere in the world which use CO2 as the fluid medium and which can fully replicate CCUS conditions" ([Coventry/SSRN](https://pure.coventry.ac.uk/ws/files/56004658/SSRN_id4197582.pdf)). IEAGHG reports that calibrating Coriolis meters on a substitute fluid such as water and transferring the result to liquid CO2 looks achievable. Turbine meters, by contrast, showed water-to-CO2 differences of up to 2.3% ([IEAGHG](https://publications.ieaghg.org/technicalreports/2025-07%20CO2%20Flow%20Metering%20Technologies.pdf)).

The realistic route is an accredited water calibration with a documented transfer uncertainty. If no ENAS-accredited lab in the UAE has the needed flow scope, that calibration will have to be done abroad, which runs into the CR 15/2026 accreditation wording above.

Verifiers will expect the following for every quantification instrument:

- a certificate that covers the whole reporting period;
- as-found error within the acceptance limit;
- an interval that matches the monitoring plan;
- data-gap logs;
- an uncertainty budget that cites the certificates;
- a reconciliation of capture-side, tanker and receiving measurements, following the logic of EU verification rule Art. 17(4): differences must be "explained by the uncertainty of the measurement systems" ([EUR-Lex AVR](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32018R2067)).

## A seven-class policy should replace the blanket one-year rule

The evidence supports classifying each instrument by the consequence of a wrong reading. That follows the approaches of Beamex ([Beamex WP](https://www.isa.org/getmedia/1b63f303-b44b-4499-a5c7-63c2f29d590e/Beamex-White-Paper-How-often-should-instruments-be-calibrated.pdf)), Emerson's service classes and NIST's 99%/95% reliability targets. Each instrument then gets an interval equal to the shortest of three limits: the manufacturer's figure, any regulatory or methodology maximum, and the risk-derived calculation.

The interval should run from the calibration date, not from first use, for every electronic transmitter, analyser and detector, because these drift on the shelf. Abeyance (starting at first use) suits only mechanical spares stored under documented conditions, which is not a given in a UAE warehouse.

The class intervals below are my synthesis of the sources cited earlier, not quotations. Together they account for all 126 register entries.

| Class | Holcim register instruments | Starting interval | Intermediate checks | Ceiling after clean history |
|---|---|---|---|---|
| S1 – Gas detection (life safety) | 2 Riken Keiki SD-1RI(EX) CO2; 4 Respo O2 | Zero/span calibration with certified gas: restart the T 023 sequence (two checks 4 weeks apart, then every 2 months), settling at 4 months | Monthly visual and response test; annual system check that proves alarms, beacons and ventilation or trips; test-gas certificates in date | 6 months (manufacturer) |
| S2 – Pressure relief | 10 PSVs (7 Seetru, AGC, Tubefit, Vanaz) | 12 months bench pop test, with as-found recorded before any work | Routine visual check of vents and discharge lines for ice, intact seals, leak check with a portable CO2 detector | Stepwise to 24 then 36 months under risk-based inspection after ≥2 clean as-found tests; absolute cap 5 years; storage-tank valves no longer than the vessel's inspection cycle |
| M – MRV quantification | 3 Promass 300; P/T used for density; CO2 analysers; Fujairah injection meters; weighbridges | 12 months accredited calibration | Heartbeat verification monthly and after upsets; zero check at stable no-flow; reconciliation each period | 12 months while crediting under Isometric; otherwise Porthos-style 24 months, then 4–6 years if drift <0.3% |
| Q – Product-quality analysers | Panametrics VeriDri dew point; Honeywell HSH humidity; Haffmans OGM DO | Dew point 6 months, factory or accredited lab; humidity 12 months; DO per manufacturer manual, starting at 6-monthly verification | Field validation against a portable reference or the dryer outlet condition | Dew point 12 months (manufacturer's upper figure) |
| A – Electrochemical pH | Forbes Marshall Aquatrans; Rosemount AT-0101 | Monthly two-point buffer calibration with slope and offset logged; annual mA loop check with a traceable calibrator | Buffers certified and in date, protected from CO2 | Shorten to weekly if fouling occurs or slope falls below ~92% |
| P – Process-control transmitters | 33 PT, 1 DPT, 41 TT, 6 LT, 9 other flow (4 Sierra devices carrying 12 tags, 3 Messtechnik, 2 IFM) | 12 months; any transmitter in a safety instrumented function at no more than its proof-test interval | Comparison with redundant or DCS readings | 24 months; up to the stability-derived figure (24–48+ months) for low-turndown smart pressure transmitters |
| I – Indication only | 12 pressure gauges; Danfoss refrigeration transmitters if not used for protection | 12 months | None | 24 months functional comparison, or replace on failure, once a risk assessment confirms no safety, MRV or quality use |

Some points behind the classes:

- **Sierra devices (class P).** The four Sierra devices each appear three times in the register, as flow, pressure and temperature tags with the same serial number. One certificate should be linked to all three tags.
- **Safety instrumented functions (class P).** IEC 61511 derives the proof-test interval from the target probability of failure on demand. A transmitter in such a function must never be extended beyond that interval ([E+H SIS WP](https://www.us.endress.com/_storage/asset/9298527/storage/master/file/47932763/download/EH-SISchemicalWP20.pdf)). E+H also notes that SIL mode must be disabled to run Heartbeat ([E+H SD01642D](https://bdih-download.endress.com/file/005056A5E3831EED839CD57D0142EBF1/SD01642DEN_0622-00.pdf)).
- **Gauges (class I).** A gauge that operators use to confirm isolation or depressurisation is a safety decision point and stays at 12 months.

### Data moves intervals in both directions

Interval changes should follow a single written rule applied to the as-found error, measured against the plant's own tolerance rather than the lab's. The thresholds below are practitioner conventions consistent with G24's staircase method ([OIML D10](https://www.oiml.org/en/files/pdf_d/d010-e07.pdf); [CASRAI](https://casrai.org/guides/calibration-interval)).

| As-found result vs. plant tolerance | Action |
|---|---|
| ≤50% on three consecutive calibrations, no trend | Extend 25–50%, at most double per review, never beyond the class ceiling |
| 50–80%, or an adjustment was needed | Keep the interval |
| 80–100% | Keep, flag the trend; shorten if it happens twice in a row |
| >100% (fail) | Halve the interval or revert to the starting interval; run the impact assessment; find the root cause; check identical instruments in the same service |

Shortening an interval never needs justification, but extending one always does. Classes with many identical devices, such as the 22 Honeywell temperature transmitters, 17 WIKA pressure transmitters and 8 Cerabar PMP51s, should be reviewed as populations against a 95% end-of-period reliability target. Safety classes S1 and S2 should use 99%.

### A failed as-found result reaches back to the last good check

When an as-found result fails, the procedure should work through these steps:

1. Label the instrument out of service, as ISO/IEC 17025 clause 6.4.9 requires of labs.
2. Fix the exposure window. It runs back to the last known-good point, which is the last passing calibration or intermediate check. This is where monthly Heartbeat records or bump tests pay for themselves.
3. Assess the impact by consequence:
   - **Gas detector:** review alarm history for missed exposures.
   - **PSV:** an as-found pop pressure outside ±10% of set pressure triggers root-cause analysis and a shorter interval for every identical valve in that service.
   - **MRV meter:** notify the verifier (VVB) and Isometric, agree a conservative estimate for the window, and recompute the uncertainty budget that Puro requires. If the project ever falls under CRCF-style rules, the larger uncertainty would directly cut issued units.
   - **Product-quality analyser:** check shipped CO2 against the customer specification.
4. Record the decision (no impact, correct, re-measure, notify or recall). ISO 9001 auditors ask specifically "What happened the last time something failed?" ([Acribi](https://acribi.com/standards/iso-9001-7-1-5/)).
5. Feed the result into the interval rule above.

### The register needs fixes before the December cluster lands

Certificate acceptance should check five things:

1. ENAS accreditation that was current on the calibration date and covers the parameter and range. Scopes distinguish permanent-lab work from client-site work.
2. As-found and as-left values.
3. Uncertainty small enough relative to the plant tolerance.
4. A traceability statement.
5. Any due date marked as customer-requested.

The register should add fields that store numbers, not just "✔ AVAILABLE":

- class;
- interval basis;
- tolerance;
- as-found error;
- pass/fail;
- adjusted flag;
- lab accreditation number;
- date and type of the last intermediate check.

Due dates should be computed from the owner's interval. Indication-only instruments need their own status, so they do not show as "overdue". For MRV meters, the register should flag any data window that falls outside a current calibration.

Against the snapshot as of 5 December 2026, five items need action now:

- **December cluster.** All 75 Carbon Capture instruments calibrated in December 2025 fall due between 4 and 18 December 2026. Twenty-two of them were due on 4 December. Pulling some class P calibrations earlier, which needs no justification, would stagger future campaigns. G24 itself flags workload balancing as a weakness of uniform intervals.
- **Gas detectors.** The two CO2 detectors were last calibrated on 18 April 2026. That is past the manufacturer's six-month point of mid-October and T 023's four-month maximum of mid-August. The four O2 monitors were last calibrated on 8 December 2025. All six need calibration now, unless intermediate functional checks were carried out and simply not logged.
- **pH logs.** Monthly field-calibration logs for both pH analysers need to be located, because the annual certificate alone does not cover them.
- **PSV serial numbers.** Valves RB-V-06/15 and CP-3-V-04/15 share serial number 486633. A PSV certificate is evidence only for the valve whose serial it carries, so one of these entries is wrong.
- **Missing serials and detector range.** Fourteen records have no serial number, and the 0–1,000 ppm range on the CO2 detectors needs confirming.

## Conclusion

The question "how long is a certificate valid?" turns out to be the wrong one. The useful question is how long the owner can defend relying on an instrument, and the answer comes from the owner's own data. A blanket one-year rule has two costs. It under-protects the instruments that matter most for life safety. Worse, as long as certificates record only that a calibration happened, the plant never collects the as-found numbers that would let any interval move, so a uniform interval never improves.

The financial exposure is concentrated in three Coriolis meters. Under Isometric, a single failed annual as-found result on FTM-ST-01 or FTM-CP-05 could put a full year of creditable tonnes into a negotiated conservative estimate. Monthly Heartbeat checks costing minutes would shrink that exposure to weeks.

Three uncertainties should be resolved in writing:

- whether CR 15/2026 applies to CO2 captured for injection, and whether it accepts foreign ILAC-MRA certificates;
- whether Isometric or Puro will accept Heartbeat records toward their calibration requirement;
- whether an ENAS-accredited lab can calibrate liquid-CO2 Coriolis meters at all.

The CR 15/2026 compliance window, which closes around April 2027 if the reported entry-into-force date holds, is the natural deadline for having the written interval procedure, the class register and the out-of-tolerance procedure in place.
