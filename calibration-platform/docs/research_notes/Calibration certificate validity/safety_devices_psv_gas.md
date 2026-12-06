# Test and calibration intervals for safety devices (PSVs, fixed CO2 and O2 gas detectors) at a UAE CO2 capture and liquefaction plant and injection site

Research date: 5 December 2026. Many primary standards (API 510/576/580/581, NBIC, IEC 60079-29-2, EN 45544-4, EN 50104, HSE L122) are paywalled. Where I could not read the primary text, the finding says the source is secondary. Edition years are given only where a source confirmed them.

---

## Q1. PSVs: API 510 / API RP 576 maximum intervals, and how RBI (API 580/581) sets them

### Takeaway
Under API 510 (and API RP 576 practice), the default maximum interval between shop inspection and testing of a pressure-relief device is 5 years in typical process service. It can go to 10 years in clean (non-fouling), non-corrosive service. Corrosive or fouling service shortens the interval. RBI (API 580/581) is the formal route for lengthening or shortening any of these intervals, so neither figure works as a fixed certificate validity.

### Cited Findings
- API 510 sets PRD inspection and test intervals of no more than 5 years for typical process service and 10 years for clean (non-fouling), non-corrosive service. This comes from secondary summaries of API 510 Sec. 6.6, an API 576 study-note summary ("normal frequency for inspection and shop maintenance is 5 years (max.)") and an exam-prep guide. — [Open Exam Prep: API 510 PRD intervals](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks); [Scribd: API 576 important notes](https://www.scribd.com/document/712680569/API-576-important-notes)
- The exam-prep summary says the 10-year interval needs documented clean, dry, non-fouling, non-corrosive service. It also needs consistent as-received pop-test history for the valve, or for a statistically valid group of identical valves in identical service. For severe, corrosive or fouling service it suggests 1–2 years or every turnaround. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks) (secondary; not checked against the API text)
- The same source says RBI under API RP 580 methodology and API 510 Sec. 6.6.3 can extend or shorten PRD intervals, based on probability of failure on demand and consequence modelling. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)
- A 2016 AIChE Global Congress on Process Safety paper calls ten years the maximum span between shop inspections and overhaul. — [AIChE 2016, paper 167b "Pressure Relief Valve Inspection, Testing and Maintenance Intervals"](https://aiche.org/conferences/aiche-spring-meeting-and-global-congress-on-process-safety/2016/proceeding/paper/167b-pressure-relief-valve-inspection-testing-and-maintenance-intervals) (abstract only, seen through the search snippet)
- API RP 576 covers how to inspect and repair automatic pressure-relieving devices. It does not set intervals; those sit in API 510 (vessels) and API 570 (piping). — [search-summarised sources incl. Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)
- Records: each PRD should have a permanent record file holding:
  - the master specification (tag, serial, stamped set pressure, backpressure, ASME UV data)
  - the as-received shop test (as-found pop pressure, test medium, simmer, seat tightness)
  - maintenance data
  - the as-left certification (cold differential test pressure (CDTP), API 527 seat-tightness bubble count, stamped test tag, wire-sealed adjustment)

  The source cites API 510 Sec. 6.6 and API RP 576 Sec. 7. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)
- The same source says that if as-received pop pressure deviates from set pressure or CDTP by more than ±10%, root-cause analysis follows, and the interval is shortened for that valve and identical valves in the same service. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks) (secondary; check against API 576/510)
- Rupture disks cannot be reused once removed. The secondary source gives a typical replacement every 2–5 years or each turnaround. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)
- Industry articles on refinery practice treat PRV reliability as a risk-management question. — [Inspectioneering Journal 2021, "Reliability and Risk Management of Pressure Relief Valves in Oil Refineries"](https://inspectioneering.com/journal/2021-08-26/9790/reliability-and-risk-management-of-pressure-relief-valves-in-oil-refineries) (title only; not read)

### Inferences
- A PSV interval is set by the owner's inspection programme (API 510 plus RBI) and is tied to each valve's service and its as-found test history. A PSV "certificate" is not a 1-year document by default. In clean, dry CO2 service a 5-year interval is plausible under API 510. A 10-year interval would need documented clean-service history and pop-test data. A new CCS plant has no such history, so 10 years is unlikely to be justified at first.
- The as-found (as-received) pop test is the key data point. It is what justifies keeping or changing the interval, so a test certificate that shows only as-left values is weak evidence for RBI.

### Gaps
- I could not read the primary API 510 or API RP 576 text. Clause numbers (6.6, 6.6.3) and the ±10% pop-test trigger come from a secondary study guide.
- Edition years were not confirmed by any source fetched. From training knowledge (unverified here): API 510 11th ed. (2022), API RP 576 4th ed. (2017), API RP 580 4th ed. (2023), API RP 581 4th ed. (2025 addenda?). Check these against the API catalogue.
- A deferral rule (due date not pushed back by more than 10% of the interval or 6 months, whichever is less) appeared in search summaries. I could not trace it to a specific primary source.

---

## Q2. PSVs: NBIC Part 2/4, ASME VIII/XIII, ISO 4126, UK PSSR; what a test certificate contains and whether it expires

### Takeaway
ASME VIII/XIII and ISO 4126 are design and manufacturing standards. They govern initial set-pressure and capacity certification, not in-service retest intervals. NBIC (Part 2 2.5.8, and Part 4 3.2.6 since 2015) gives recommended in-service frequencies, mainly for boilers and pressure vessels. UK PSSR has no fixed number: a competent person's Written Scheme of Examination (WSE) sets each protective device's maximum interval. A PSV test certificate records a test on a date. Its "next due" date comes from the WSE, the inspection programme or the regulator, not from the certificate.

### Cited Findings
- The NBIC Pressure Relief Device Inspection Guide (National Board, 2010 draft) points to NBIC Part 2, 2.5.8 for recommended inspection and test frequencies, and to Part 2, 2.5.4 and 2.5.7 for detailed testing guidance. — [National Board, NBIC PRD Inspection Guide (1-19-10)](https://www.nationalboard.org/SiteDocuments/NBIC/NBIC%20Pressure%20Relief%20Device%20Inspection%20Guide%201-19-10.pdf)
- The same guide says inspectors should:
  - check that nameplate set pressure does not exceed vessel MAWP
  - check that the manufacturer's or repairer's seals are intact ("evidence of the seal mechanism being broken… could indicate tampering")
  - check that the discharge is piped to a safe location

  — [NBIC PRD Inspection Guide](https://www.nationalboard.org/SiteDocuments/NBIC/NBIC%20Pressure%20Relief%20Device%20Inspection%20Guide%201-19-10.pdf)
- The guide notes that lifting a test lever is often impractical on pressure vessels with hazardous contents. In those cases "the vessel owner/user should have a testing procedure in place which will ensure documented inspection and testing of the device at regular intervals." Non-Section IV valves need at least 75% of set pressure under the disc before the lever is lifted. — [NBIC PRD Inspection Guide](https://www.nationalboard.org/SiteDocuments/NBIC/NBIC%20Pressure%20Relief%20Device%20Inspection%20Guide%201-19-10.pdf)
- In the 2015 NBIC edition the recommended-frequency content was copied and moved to Part 4, para. 3.2.6. A 2023 National Board committee agenda shows ongoing work on that paragraph, including deferral of due dates. — [search summary of National Board documents](https://www.nationalboard.org/SiteDocuments/July%202023%20SC%20PRD%20Agenda.pdf); [NBIC Part 4 cross reference](https://www.nationalboard.org/SiteDocuments/NBIC%20Part%204%20Cross%20Reference.pdf)
- Secondary summaries of the NBIC boiler entries give:
  - Power boilers under 400 psig: manual check every 6 months, pressure test annually.
  - Boilers over 400 psi: pressure test every 3 years.
  - Low-pressure heating boilers: quarterly manual test and annual pressure test.

  — [TÜV SÜD relief valve page](https://www.tuvsud.com/en-us/services/inspection/relief-valve); [Cal/OSHA-hosted NBIC PRD deck](https://dir.ca.gov/dosh/pressure-vessels/documents/PRD-Inspection-NBIC.pdf)
- UK PSSR 2000 requires a suitable WSE before operation, and examination in line with it. The WSE names the parts to examine (protective devices included) and the maximum interval between examinations. A competent person prepares or certifies it. — [HSE PSSR page](https://hse.gov.uk/pressure-systems/pssr.htm); [HSE INDG178 Written schemes of examination](https://hse.gov.uk/Pubns/indg178.htm); [Munich Re HSB WSE page](https://www.munichre.com/hsbeil/en/services/engineering-consultancy-services/uk/supplementary-inspection-services/written-schemes-of-examination.html)
- Industry-baseline periods from SAFed PSG 01 "Guidelines on Periodicity of Examinations", as reproduced by NHS Lothian:
  - Compressed air receiver (>250 bar·L): 26 months
  - Pressure reducing station "complete with safety valve": 26 months
  - Packaged refrigeration unit (>25 kW): 48 months
  - Compressed air/oil receiver: 60 months
  - Fixed gas storage vessel: "as per written scheme"

  The periods "may be reduced or extended at the discretion of the Competent Person." — [NHS Lothian Pressure Equipment Summary (SAFed PSG 01 table)](https://policyonline.nhslothian.scot/wp-content/uploads/2023/03/Pressure%20Equipment%20Summary.pdf)
- SAFed's safety-valve guidance is PEC 13 (in-service and out-of-service examination of safety valves), to be read with PSG 23 on relief systems. — [search summary citing IHS listings](https://cis.ihs.com//CIS/document/329429)
- In the EIGA/AIGA survey of European practice for cryogenic vessels, the UK entry is "Written scheme of examination, prepared by the competent person, that specifies the examination frequency and procedure." — [AIGA 046/08 (from EIGA IGC Doc 119/04), Table 3](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
- ISO 4126 is cited as the recognised standard for calculating PRV capacity (alongside API 520), not for in-service intervals. — [SIGTTO, Carbon Dioxide Pressure Relief System (2026)](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- PSV test certificates carry the set pressure and a next test date. A NSW regulator alert told operators to check each valve against its certificate before installation, and not to install a valve if the certificate notes any performance irregularity. — [SafeWork NSW safety alert: compromised pressure relief on cryogenic tank containers](https://www.safework.nsw.gov.au/safety-alerts/safety-alerts/risk-of-compromised-pressure-relief-on-cryogenic-tank-containers)

### Inferences
- A PSV "test certificate" usually records:
  - valve identification (tag, serial, make/model, size, orifice)
  - nameplate set pressure or CDTP
  - test medium
  - as-found pop or simmer pressure
  - work done
  - as-left set pressure
  - seat-leak result (API 527)
  - seal number, test bench and gauge calibration reference
  - date, technician and organisation (e.g. a National Board "VR"-stamped repairer)
  - often a next-due date

  The next-due date comes from the owner's interval (WSE, API 510/RBI or local rule). The certificate itself is only valid as a record of that test.
- ASME Section VIII Div. 1 / Section XIII and ISO 4126 deal with new-valve certification (capacity certification, production set-pressure test, UV/CE marks). They do not make a PSV "expire". In-service intervals come from NBIC, API 510, the WSE or national rules.

### Gaps
- I did not obtain the actual NBIC Part 2 2.5.8 / Part 4 3.2.6 frequency table for pressure vessels in air, gas, steam, refrigerant or LPG service. I recall figures such as 3 years for air/gas, but they are unverified and not included.
- I did not read the primary text of ASME Section XIII (relief-device rules moved there from Section VIII in the 2021 edition, per training knowledge, unverified here), ISO 4126-1, or HSE L122.
- SAFed PEC 13's actual safety-valve interval was not found.

---

## Q3. PSVs in CO2 service: dry ice, low temperature, LCO2 storage tanks, refrigerant PSVs in liquefaction packages

### Takeaway
In CO2 service the main extra risk is dry ice forming in the relief path, along with impurities from capture sources. API 520 admits there is "no uniformly accepted method" to prevent dry-ice plugging. Industry gas guidance (EIGA/AIGA) recommends a bench test of primary tank relief valves every 5 years for static insulated storage tanks, which covers CO2, plus regular visual checks for ice blockage. SIGTTO's 2026 CO2 guidance suggests more frequent inspection because impurities are poorly understood.

### Cited Findings
- SIGTTO's "Carbon Dioxide Pressure Relief System" (first published 2026, Witherby) quotes API 520 Part I Sec. 5.21.2: "Some fluids (e.g. carbon dioxide and wet propane) can form solids when they are discharged through the relieving device. No uniformly accepted method has been established for reducing the possibility of plugging." It also states that the dry-ice concern "is not sufficiently addressed by these IMO or [API] standards." — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- SIGTTO notes that only low- and medium-pressure gas relief is expected to stay gaseous (ISO 27929 tank categories: low ~0.7 MPa, medium ~1.7 MPa, high ~7.0 MPa). High-pressure gas, two-phase and liquid relief are expected to make dry ice. "PRV manufacturers and system designers should always consider the potential for dry ice formation in any design." — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- SIGTTO also says:
  - Pop-action pilot-operated relief valves (PORVs) open fully, giving maximum flow, "which may reduce the likelihood of dry ice plugging in the discharge line".
  - Each PRV should have its own outlet to atmosphere.
  - The standard 13 × 13 mm outlet mesh should not be fitted on CO2 PRVs (IGC Code 17.21.3).
  - Back-pressure can stop solidification in vapour-line PRVs.

  — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- SIGTTO's PRV testing recommendations:
  - 6.1 "CO2 should be used for prototype testing of relief valves."
  - 6.2 Capacity may be tested with air and calculated per API 520 or ISO 4126.
  - 6.3 "For in-service testing and maintenance, CO2 is not required as the test fluid."
  - 6.4 "More frequent inspections may be considered because of the uncertainties about cargo impurities."
  - 7.5 PRV leakage can be found with a CO2 detector at the discharge outlet; portable detection is an acceptable alternative.

  — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- SIGTTO notes that LCO2 from industrial capture may contain impurities. These can shift the triple point and phase behaviour and attack materials, so inspection regimes "should be conservative because of uncertainty." Dry-ice particles can also generate static electricity (see NFPA 12, CGA SB-33). — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)
- AIGA 046/08 (adopted from EIGA IGC Doc 119/04, "Periodic inspection of static cryogenic vessels") covers vacuum-insulated vessels for refrigerated liquefied gases and "also includes carbon dioxide and nitrous oxide." Its Table 4 recommendation for relieving devices on vacuum-insulated storage tanks is "Inspect regularly (All). Test every 5 years (only for primary tank relief valves)." — [AIGA 046/08](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
- AIGA 046/08 distinguishes three checks:
  - Visual inspection in situ: seat tightness, "freedom from blockage of vent by ice formation", corrosion, damage, correct valve, seal intact.
  - Lift test in situ: by lever or by raising pressure.
  - Bench test: valve removed, fully examined, "final check that the valve lifts at its correct pressure setting".

  Where defects such as ice blockage are found, devices "shall be bench tested or replaced". A report should be issued after any lift or bench test. "Bursting discs are not normally fitted to carbon dioxide vessels." — [AIGA 046/08](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
- National practice for cryogenic-vessel relief valves differed widely as of January 2003:
  - Belgium: lift test every 3 years
  - Netherlands: lift every 4 years
  - Spain: safety-valve check every 5 years
  - Italy: annual safety-valve check
  - UK: per WSE

  — [AIGA 046/08, Table 3](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
- EN 13458-3 covers operational requirements, including periodic inspection, for static vacuum-insulated cryogenic vessels. — [AIGA 046/08](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
- Other CO2-specific codes exist but I did not read them:
  - BCGA CP 26, "Bulk liquid carbon dioxide storage at users' premises" (Rev 3, 2012), covers the vessel "together with the control equipment and safety devices". — [Scribd copy of BCGA CP26](https://www.scribd.com/document/526617803/CP26)
  - CGA G-6.1 (8th ed., 2022) covers large insulated LCO2 systems at user sites. — [CGA G-6.1](https://www.cganet.com/?p=9813)
  - CGA G-6.7 includes figures on incorrect and preferred relief-device installation to avoid dry-ice plugging. — [ANSI preview of CGA G-6.7-2009](https://webstore.ansi.org/preview-pages/CGA/preview_CGA+G-6.7-2009.pdf)
- For CO2 (R744) refrigeration systems, relief-valve placement is governed largely by ASHRAE 15 and IIAR CO2 standards. — [ACHR News](https://www.achrnews.com/articles/154295-the-importance-of-pressure-relief-valves-on-co-refrigeration-systems)
- A NSW incident on a cryogenic (LN2) tank container: PSVs failed, most likely from an ice blockage in the inlet pipe. The regulator recommended acceptance testing to confirm PSV pipework is clear and allows full flow. — [SafeWork NSW](https://www.safework.nsw.gov.au/safety-alerts/safety-alerts/risk-of-compromised-pressure-relief-on-cryogenic-tank-containers)

### Inferences
- For a CO2 liquefaction plant and LCO2 storage, reasonable baselines would be:
  - Bench-test primary tank PSVs at no more than 5 years (EIGA/AIGA baseline). Shorten this where capture-source impurities (amines, H2O, SOx/NOx, O2) or past ice and fouling findings justify it, as SIGTTO suggests.
  - Visually inspect regularly for ice in vents and discharge lines.
  - Leak-check outlets, for example with a portable CO2 detector.
- A 10-year API 510 interval for clean service would be hard to justify early in life for impure, captured CO2.
- Refrigerant PSVs in a liquefaction package (e.g. NH3, or CO2/R744 cascade) would normally follow the package OEM manual and refrigeration codes (ASHRAE 15/IIAR, EN 378), not API 510. Many refrigeration codes and practices replace these valves rather than recertify them. This is unverified and not sourced here.
- CO2's triple point is about 5.18 bar(a) and −56.6 °C (standard physical property; not separately sourced in this search). Any relief to atmosphere from liquid or high-pressure vapour therefore passes through the solid region. That is the physical basis for SIGTTO's dry-ice findings.

### Gaps
- I found no OEM-specific recertification intervals for Seetru, Emerson Anderson Greenwood Crosby, or Vanaz CO2-service valves. Searches surfaced no Seetru/Vanaz CO2 maintenance-interval documents, and OEM manuals were not reached.
- I did not read EIGA's current (post-2004) revision of Doc 119, EIGA Doc 66 (refrigerated CO2 storage at users' premises), or the CO2-specific sections of BCGA CP 26 / CGA G-6.1.
- No source was found on CO2 injection-wellhead PSV or pipeline relief intervals.

---

## Q4. PSVs: UAE requirements (Civil Defence, ADNOC, MoIAT, Dubai Municipality, Abu Dhabi, Fujairah)

### Takeaway
I found no single federal UAE rule that fixes a PSV retest interval. Dubai has an emirate-level regime: the Dubai Municipality technical guideline DM-HSD-GU47 requires periodic third-party examination and certification of boilers and pressure vessels, and DAC requirements say safety accessories must be in good operating condition. In Abu Dhabi (OSHAD-SF / ADNOC) and Fujairah I could not find the specific PSV interval text. Site intervals will most likely come from ADNOC-style company standards or API 510/RBI programmes, applied through third-party inspection bodies.

### Cited Findings
- Dubai Municipality, "Technical Guidelines for Examination and Certification of Boilers and Pressure Vessels". V4.0 (DM-HSD-GU47-ECBPV2) is dated 9 May 2024 and superseded the 17/08/2020 issue. It covers boilers, compressor air receivers and other pressure vessels, and applies to all establishments in the Emirate of Dubai. A later revision (5.0, dated 20/01/2026) is published in Arabic. — [DM-HSD-GU47 V4 PDF](https://www.dm.gov.ae/wp-content/uploads/2024/07/DM-HSD-GU47-ECBPV2_Examination-and-Certification-of-Boilers-and-Pressure-Vessels_V4.pdf); [DM-HSD-GU47 rev 5 (Arabic, 2026)](https://dmpmedia.dm.gov.ae/uploads/2026/02/DM-HSD-GU47-ECBPV1-دليل-الإرشادات-الفنية-بشأن-فحص-وإصدار-الشهادات-الخاصة-بالغلايات-وأوعية-الضغط.pdf) (body text not retrieved; the PDF link redirected)
- The Dubai Municipality boiler guidance (as summarised) tests a safety valve by raising pressure until it pops. A valve that fails to open or close properly takes the boiler out of service until the valve is repaired or replaced. — [search summary of DM-HSD-GU47](https://www.dm.gov.ae/wp-content/uploads/2024/07/DM-HSD-GU47-ECBPV2_Examination-and-Certification-of-Boilers-and-Pressure-Vessels_V4.pdf)
- Dubai Accreditation Department (DAC) inspection-body requirements:
  - Safety valves are "devices for direct pressure limitation" (safety accessories).
  - Safety accessories must be "in good operating condition for continued operation".
  - Inspection intervals are set in an annex.
  - Certificates come from DAC-accredited inspection bodies.

  — [Scribd copy of DAC REQ 08](https://www.scribd.com/document/555102174/DACREQ08I1R0) (secondary copy)
- Trakhees (PCFC) publishes a list of approved third-party companies for testing and certifying lifting and pressure equipment in its free zones. — [Trakhees EHS approved companies PDF](https://www.pcfc.ae/en/Rules%20and%20Regulations/Trakhees/Environment,%20Health%20&%20Safety/Freezone%20Industrial%20Operations/Third%20Party%20Agencies/EHS%20%e2%80%93%20Approved%20Companies%20for%20Testing%20Certification%20of%20Lifting%20Equipment%20Pressure%20Equipment.pdf) (not opened)
- ADNOC publishes engineering specifications, including a Pressure Vessel Specification covering "minimum requirements covering material, fabrication, inspection, testing". I did not read their relief-valve in-service content. — [ADNOC Pressure Vessel Specification](https://www.adnoc.ae/-/media/Adnoc-v2/Files/Specs/2021/Engineering-Standards-and-Specifications-October14th/Pressure-Vessel-Specification.ashx)
- MoIAT runs ECAS/EQM product conformity. SGS says ECAS certificates are valid for one year and renewed annually; this is product-conformity validity, not calibration. Ministerial Decree No. 137 of 2024 updated the marks. — [SGS on ECAS/EQM](https://www.sgs.com/en-ae/news/2024/06/pca-2024-q2-navigating-uae-product-conformity-understanding-ecas-and-eqm-certification); [SGS on Ministerial Resolution 137/2024](https://www.sgs.com/en-sa/news/2024/11/moiat-announces-new-logo-and-conformity-marks-under-ministerial-resolution-no-137-of-2024)
- A search summary mentioned a UAE Cabinet resolution on industrial gas facilities (No. 15 of 2026) that cross-references conformity-assessment and Ex-equipment resolutions. I could not open it (HTTP 403) and could not confirm which URL holds it. — [uaelegislation.gov.ae legislation 4228](https://uaelegislation.gov.ae/en/legislations/4228/download) (unverified)

### Inferences
- For the Holcim site and Fujairah, PSV intervals will in practice be set by:
  1. the operator's pressure-equipment integrity programme (API 510/576 plus RBI, or a WSE-type scheme)
  2. any emirate-level certification regime, such as the Dubai DM/DAC third-party regime, Abu Dhabi OSHAD-SF/ADNOC for ADNOC-linked CCS such as the Al Reyadah model, or Fujairah authorities
  3. the insurer
- An annual third-party "certificate" in the UAE is more likely a regulatory certification of the vessel or equipment than proof that each PSV was bench-tested that year.

### Gaps
- I could not read DM-HSD-GU47 or the DAC annex, so the actual Dubai frequency table (for example, annual certification of vessels or safety valves) is unknown.
- No OSHAD-SF (Abu Dhabi) code of practice on pressure systems was found. No Fujairah regulatory text was found.
- UAE Civil Defence material found concerned fire and life safety, not PSV testing.
- The status and content of a possible MoIAT pressure-equipment technical regulation, and of the 2026 Cabinet resolution on industrial gas facilities, are unconfirmed.

---

## Q5. Gas detectors: OEM intervals (Riken Keiki SD-1RI and related, RKI IR CO2 detectors, others)

### Takeaway
Riken Keiki and RKI manuals for fixed gas-detector heads, including the infrared CO2 detectors, recommend gas calibration about every 6 months. Some models make inspection at least every 6 months mandatory, add a monthly response (bump) test, and include daily checks of the reading. The RKI IR CO2 manual gives 6–12 months as the typical range and says it depends on the application. I could not retrieve the SD-1RI-specific maintenance chapter.

### Cited Findings
- The Riken Keiki SD-1 (fixed gas-detector head) manual says: because it is a safety unit, "regular maintenance and gas calibration are recommended every six months in accordance with the regulations." — [manuals.online: Riken Keiki SD-1 series manual](https://manuals.online/riken-keiki/gas-detector/sd-1gh/user-manual/13ulu) (search-snippet level; SD-1 family, not confirmed for SD-1RI)
- The Riken Keiki GD-F3A detector-head manual says "inspection every 6 months or more is mandatory to ensure the safety." — [manualshive: Riken Keiki GD-F3A-1](https://manualshive.com/en/manual/riken-keiki/gd-f3a-1/1461461?page=15)
- The Riken Keiki RI-557 (portable IR CO2) manual recommends gas calibration every 6 months and zero adjustment about monthly. — [manuals.online: RI-557](https://manuals.online/riken-keiki/monitor/ri-557/user-manual/1b42c) (search snippet)
- Riken Keiki SD-series manuals say built-in sensors have a validity period and must be replaced regularly, and that gas calibration with standard gas is needed after sensor replacement. The SD-1DRI (explosion-proof IR) manual has a "Gas calibration method" section. — [manualshive SD-1DGH](https://manualshive.com/en/manual/riken-keiki/sd-1dgh/1461506?page=47); [manualshive SD-1DRI](https://manualshive.com/en/manual/riken-keiki/sd-1dri/1461512?page=3)
- RKI Instruments (Riken Keiki's US affiliate) manual 71-0145RK for the 61-1004RK/61-0191RK fixed infrared CO2 detector (ranges 0–5,000 ppm up to 0–100 vol%):
  - Daily: verify the controller reads background CO2 (~200–400 ppm on low ranges).
  - Monthly: a response test with CO2 calibration gas.
  - Biannually: "Calibrate the CO2 detector every six months."
  - "Under normal circumstances, the detector requires calibration once every six months. Some applications may require a more frequent calibration schedule."
  - Cover note: "Typical calibration frequencies for most applications are between 6 and 12 months, but can be required more often or less often based on your usage."

  — [RKI 71-0145RK CO2 Detector Operator's Manual](https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf)
- A retailer lists the RKI SD-1RI as a "CO2 0–20 vol% IR Detector with 4–20 mA Transmitter". — [PK Safety listing](https://pksafety.com/products/rki-sd-1ri-co2-0-20-vol-ir-detector-with-4-20ma-transmitter)
- Industry practice is wide. A patent background cites a minimum full-calibration interval of 90 days (30 days for higher-risk uses), and a Cross Co. guide says most industrial users calibrate every 30–90 days. A fixed-detector procedure quotes manufacturer intervals of 180 or 360 days. An ISHN article says many manufacturers recommend monthly function tests and calibration at least quarterly. — [Cross Co. guide](https://www.crossco.com/resources/technical/gas-detector-calibration-a-practical-guide-for-industry-professionals/); [Scribd fixed gas detector calibration procedure](https://www.scribd.com/document/664458206/Fixed-Gas-Detectors-Calibration-Procedure); [ISHN "A paradigm shift in maintenance"](https://ishn.com/articles/87630-a-paradigm-shift-in-maintenance)
- MSA describes calibration as a two-step zero-and-span procedure against a known-concentration gas, but gives no interval. — [MSA blog, 20 Jul 2023](https://blog.msasafety.com/fgfd-gas-detectors-the-importance-of-calibrating-fixed-gas-detectors-for-safety/)

### Inferences
- For an SD-1RI (IR CO2) head, the most defensible OEM-based plan is:
  - gas calibration (zero and span) every 6 months
  - a monthly response test
  - routine reading checks
  - IR source/sensor replacement at the end of its rated life, followed by gas calibration

  The "in accordance with the regulations" wording in Riken Keiki's Japanese-origin manuals probably refers to Japanese rules, such as the High Pressure Gas Safety Act inspections; this is unconfirmed.
- A 1-year calibration certificate on its own does not meet the Riken Keiki/RKI recommendation of about 6 months.

### Gaps
- I did not obtain the SD-1RI operating manual's maintenance chapter (manualshive blocked automated access; the Riken Keiki Malaysia maintenance page returned 403). Its exact interval and sensor life are unconfirmed.
- I found no data on "Respo" oxygen-deficiency monitors. Fixed-detector intervals from Dräger and Honeywell were not retrieved.

---

## Q6. Gas detectors: standards (IEC/EN 60079-29-2, EN 45544-4, EN 50104), German DGUV/BG RCI codes, HSE, ISEA/OSHA

### Takeaway
IEC/EN 60079-29-2 (Ed. 2.0, 2015; still current alongside the new IEC 60079-29-0:2025) leaves the interval to the user, based on experience and risk. The most concrete published implementation is the BG RCI Code of Practice T 023 (Oct 2023 English edition), which applies EN 60079-29-2 to fixed flammable-gas and O2 detection:
- monthly visual check
- functional check (zero and test gas, i.e. calibration and adjustment) at most every 4 months
- system check including alarms and actions every year
- records review every 3 years

For portable instruments, ISEA (2010) and the OSHA SHIB (current version 11-26-2024) say to bump test or calibration-check before each day's use and to fully calibrate per the manufacturer.

### Cited Findings
- IEC 60079-29-2 Ed. 2.0 (2015), "Gas detectors – Selection, installation, use and maintenance of detectors for flammable gases and oxygen", superseded EN 60079-29-2:2007 and covers commissioning, use, calibration and maintenance. — [BSI Knowledge](https://knowledge.bsigroup.com/products/explosive-atmospheres-gas-detectors-selection-installation-use-and-maintenance-of-detectors-for-flammable-gases-and-oxygen-1); [iTeh IEC 60079-29-2:2015](https://standards.iteh.ai/catalog/standards/iec/4cf38ba9-a4a5-4aa4-bd84-bc2e380bf91f/iec-60079-29-2-2015)
- IEC 60079-29-0:2025 (BS EN IEC 60079-29-0:2026) replaces 60079-29-1:2016 and 60079-29-4, with the superseded BS ENs withdrawn by 31 Jan 2029. It does not replace 60079-29-2, which remains a separate standard. — [iTeh IEC 60079-29-0:2025](https://standards.iteh.ai/catalog/standards/iec/2b0f5c1d-5cf5-49f4-90de-116a45d1811f/iec-60079-29-0-2025); [VDE preview 60079-29-0](https://www.vde-verlag.de/iec-normen/preview-pdf/info_iec60079-29-0{ed1.0}en.pdf)
- BG RCI Code of Practice T 023e, "Gas Detection Equipment for Explosion Protection" (Edition October 2023), covers design, commissioning, use, maintenance, checks and repair of Group II detectors for flammable gases and oxygen. It refers to EN 60079-29-2 for further information. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- T 023 §7.3.3.1, recommended maximum intervals for fixed equipment:

  | Check | Maximum interval |
  |---|---|
  | Visual check | 1 month |
  | Functional check | 4 months (up to 1 year with qualifying self-test routines per §7.3.5) |
  | System check | 1 year |
  | Inspection of records | 3 years |

  — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- T 023 §7.3.3, setting intervals without prior experience: "two functional checks shall be carried out at four-week intervals after commissioning". If no readjustment is needed, checks follow "every two months", and only then can the maximum intervals apply. If adjustment is needed within the first eight weeks, intervals must be shorter. Intervals from the BetrSichV risk assessment take precedence. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- T 023 §8.3.3.1, portable equipment:
  - visual check and display test before each work shift
  - functional check every 4 months
  - system check every year
  - records every 3 years
  - after more than two months unchecked, at least one functional check before use

  — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- T 023 says who does each check: visual checks by a "Trained Person", and system checks and records inspection by a "Competent Person (Gas Detection Equipment)". Records of system checks and records inspections are kept 10 years. The system check is to be done after installation, and functional or system checks before recommissioning after repair. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- A sister Code of Practice T 021 (toxic gases/oxygen) is referenced in T 023. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- UK guidance points to the EN standards (BS EN 50073 / EN 60079-29-2) and *The CoGDEM Guide to Gas Detection* for check frequency, and says fixed detectors belong in the plant maintenance schedule. — [Scribd "Gas Detector" guidance (UK, origin unconfirmed)](https://www.scribd.com/doc/312459425/Gas-Detector); [CoGDEM comment, Envirotech 2016](https://envirotech-online.com/news/gas-detection/8/cogdem/cogdem-comment-nbspcogdem-presentation-at-the-2016-bcga-conference/38890)
- ISEA position statement (2010, file dated 4 Mar 2010): "Conduct a full calibration at regular intervals, according to the manufacturer's instructions." "Conduct a bump test or calibration check of portable gas monitors before each day's use." On failure, "you must fully calibrate the monitor before further use. Otherwise you must remove it from service." — [NY State DOL fact sheet P222 (9/16)](https://dol.ny.gov/calibration-and-bump-testing-portable-gas-monitors-p-222), linking to [ISEA statement PDF](https://safetyequipment.org/wp-content/uploads/2015/09/calibration_statement-2010-Mar4.pdf)
- OSHA's SHIB on calibrating and testing direct-reading portable gas monitors now appears as version 11-26-2024, which updates the 09-30-2013 bulletin. It quotes ISEA: verify "before each day's use in accordance with the manufacturer's instructions". It states: "This Safety and Health Information Bulletin is not a standard or regulation, and it creates no new legal obligations." — [OSHA SHIB](https://osha.gov/publications/shib093013)
- NY DOL notes that not following the manufacturer's maintenance instructions "may result in the issuance of a violation", decided case by case. — [NY DOL P222](https://dol.ny.gov/calibration-and-bump-testing-portable-gas-monitors-p-222)
- Secondary sources say ISEA allows less frequent testing under some conditions, but the interval "should never exceed 30 days". — [ISHN articles](https://www.ishn.com/articles/87576-verifying-testing-gas-monitoring-instruments) (secondary; the 30-day cap was not found in the NY DOL or OSHA 2024 text read here)

### Inferences
- For fixed CO2 (IR) and O2 detectors at a CCS site, a defensible schedule is:
  - functional check (zero and span with certified test gas) every 4–6 months: T 023 says at most 4 months; Riken Keiki/RKI say 6 months; use the shorter where risk justifies it
  - monthly visual or response check
  - annual system check proving alarms and executive actions (ventilation, shutdown, beacons)
  - extra functional checks after sensor replacement, repair, or exposure to over-range gas or poisons
- CO2 is not flammable, so EN 60079-29-2/T 023 apply strictly only to the O2 part. For CO2 as a toxic gas, EN 45544-4 (or BG RCI T 021) is the matching framework; I did not verify its intervals here (see Gaps). The T 023 structure is the best published analogue.
- For a CO2 detector, a "1-year calibration certificate" covers at most the annual system-check element. It does not show the 4–6-monthly functional checks that standards and OEMs expect.

### Gaps
- I did not read the primary text of EN 45544-4 (toxic gas detectors: selection, installation, use, maintenance), EN 50104 (oxygen detector performance), IEC 60079-29-2 §11 (maintenance), or BG RCI T 021.
- No HSE UK document setting fixed-detector intervals was found. HSE generally defers to manufacturer and EN guidance; this is not confirmed here.
- Edition years: EN 45544-4 (believed 2016) and EN 50104 (believed 2019+A1) are unverified.

---

## Q7. Bump test vs functional check vs full calibration: definitions and typical frequencies

### Takeaway
A bump test is a qualitative check that sensors respond and alarms trigger. A calibration check is quantitative: readings are compared against a traceable concentration, within the OEM tolerance. A full calibration adjusts zero and span to match a traceable gas. A system check (T 023 term) adds proof of alarms and executive actions. Typical frequencies:
- portable bump test: daily
- fixed functional check or calibration: about every 1–6 months (T 023 max 4 months; Riken Keiki/RKI 6 months)
- system check: annual

### Cited Findings
- OSHA SHIB 11-26-2024 definitions:
  - Bump test: "a qualitative function check in which a challenge gas is passed over the sensor(s)".
  - Calibration check: "verifies that the sensor(s) and alarms respond within the manufacturer's acceptable limits".
  - Full calibration: "adjusts the instrument's reading to coincide with a known concentration".

  — [OSHA SHIB](https://osha.gov/publications/shib093013)
- NY DOL / ISEA definitions:
  - Full Calibration: "Adjusting the sensor's response to match the desired value compared to a known traceable concentration of test gas".
  - Calibration Check: "Using a known traceable concentration of test gas to show that the sensors and alarms respond to the gas within manufacturer's acceptable limits".
  - Bump Test (Function Check): "Passing a known concentration of gas over the sensors at a level and exposure time strong enough to activate all alarms".

  — [NY DOL P222](https://dol.ny.gov/calibration-and-bump-testing-portable-gas-monitors-p-222)
- BG RCI T 023 definitions:
  - Functional check: a visual check plus "Application of zero gas and test gas for checking and assessing the measured value (calibration) and correction of the indication (adjustment), if necessary", plus response time and sampling-system checks. Switching functions need not be triggered.
  - System check: the functional check plus "Checking all safety functions including the triggering of switching functions (e.g., starting technical ventilation…)", parameter and alarm set-point verification, and the reporting and recording devices.

  — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- T 023 calibration practice: "Always adjust zero first, then the sensitivity… check zero again". The test gas should generally match the target gas, at about mid-range or at least above the main alarm set point. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
- RKI IR CO2 manual frequencies: daily reading check, monthly response test (a bump test with calibration gas), and calibration every 6 months. — [RKI 71-0145RK](https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf)

### Inferences
- In UK/EU usage, "functional check" (T 023 sense) includes calibration and adjustment. In US/ISEA usage, "function check" means bump test. A site procedure should define these terms clearly so that a "monthly functional test" is not read as a bump only.

### Gaps
- No primary EN 45544-4 or EN 60079-29-2 definitions were read; terms there may differ slightly.

---

## Q8. CO2 asphyxiation/toxicity and O2-deficiency context; UAE monitoring requirements (OSHAD-SF, Dubai Municipality, Fujairah)

### Takeaway
CO2 is toxic at concentrations where O2 is still near normal. An O2-deficiency sensor alone will not warn before CO2 exposure limits are exceeded, so CO2 storage, compressor and confined areas need dedicated CO2 detection, often with O2 detection in addition. UAE regulatory texts on detector calibration intervals were not found. The guidance found (Dubai Municipality confined-space guideline, ADNOC standard, international codes) defers to manufacturer calibration requirements.

### Cited Findings
- Carbon dioxide exposure limits:
  - NIOSH REL: TWA 5,000 ppm (9,000 mg/m³), ST 30,000 ppm (54,000 mg/m³)
  - OSHA PEL: TWA 5,000 ppm
  - IDLH: 40,000 ppm
  - 1 ppm = 1.80 mg/m³

  — [NIOSH Pocket Guide: Carbon dioxide](https://www.cdc.gov/niosh/npg/npgd0103.html)
- The UK WEL for CO2 is 5,000 ppm (0.5%) 8-h TWA and 15,000 ppm (1.5%) 15-min. A UK university guidance note warns that "a low oxygen sensor will not detect a carbon dioxide release before the workplace exposure limit (WEL) is exceeded." — [Swansea University HSA-10122-08 (2024)](https://hwb.swansea.ac.uk/media/HSA-10122-08_Monitoring-Detection-Ventilation-and-Alarms---Control-Measure_v1_04-09-2024.pdf)
- Oxygen-deficient atmospheres are commonly defined as below 19.5% O2, with a common upper (enrichment) alarm at 23.5%. — [OHS Online, calibration requirements for confined-space detectors](https://ohsonline.com/Articles/2003/11/Calibration-Requirements-for-Confined-Space-Gas-Detectors.aspx); [EU-OSHA OSHwiki: gases](https://oshwiki.osha.europa.eu/en/themes/gases)
- Dubai Municipality publishes DM-HSD-GU39 "Technical Guidelines for Confined Spaces Entry" (V3, 26-04-2024). Its first principle is to avoid confined-space work where it can be done from outside. — [DM-HSD-GU39 V3](https://www.dm.gov.ae/wp-content/uploads/2025/01/DM-HSD-GU39-CSE2_Technical-Guidelines-for-Confined-Spaces-Entry_V3-26-04-2024.pdf) (body text not retrievable; redirected)
- An ADNOC confined-space operations safety standard (HSE-OS-ST08) has a section on atmospheric testing. — [Scribd copy of ADNOC HSE-OS-ST08](https://www.scribd.com/document/727948673/HSE-OS-ST08-Confined-Space) (secondary; content not read)
- International confined-space codes say atmospheric-testing instruments should be "calibrated as per manufacturers' requirements" and that calibration records should be kept. — [Ontario confined-spaces guideline: atmospheric testing](https://ontario.ca/document/guideline-working-confined-spaces/atmospheric-testing)
- MoIAT-accredited (ISO/IEC 17025) calibration bodies in Abu Dhabi list gas-analyser calibration scopes. — [MoIAT accreditation certificate NAL-139](https://qc.moiat.gov.ae/-/media/site/moiat/accreditation-cabs-folder/nal-139-(1).ashx) (search-level)
- SIGTTO (2026) states that "filter-type respirators do not offer protection" against CO2 releases. It recommends dispersion/CFD studies, because CO2 vapour and dry ice from PRV discharges collect at low level. — [SIGTTO 2026](https://www.sigtto.org/media/4453/sigtto-carbon-dioxide-pressure-relief-system_23-7-26.pdf)

### Inferences
- Simple displacement arithmetic: 4% CO2 (IDLH) lowers O2 from 20.9% by only about 0.84 points, to about 20.1%. That is above a 19.5% O2 alarm. So O2 monitors cannot stand in for CO2 detectors at CO2 compressor houses, LCO2 tank bunds, pits and analyser shelters, injection wellhead cellars, or containers.
- CO2 is denser than air and dry-ice discharge sublimates at low level. Detectors should be placed low, with alarm set points tied to the WEL/TLV (e.g. 5,000 ppm low and 15,000–30,000 ppm high). That reinforces the need for frequent functional checks.

### Gaps
- OSHAD-SF (Abu Dhabi) codes of practice on confined spaces, hazardous materials (CoP 1.0) and gas monitoring were not retrieved; their calibration wording is unknown.
- No Fujairah-specific (Fujairah Municipality or Environment Authority) or UAE federal requirement on fixed CO2 or O2 detector calibration was found.
- The adopted UAE occupational exposure limit for CO2 (ACGIH TLV vs. local list) was not confirmed.

---

## Q9. How these intervals differ from a generic "1-year calibration certificate"

### Takeaway
Neither device class has a single "1-year validity" set by its governing codes:
- PSVs: in-service test intervals run from about 1 year to 5 years (10 years in proven clean service). They are set by the owner's API 510/RBI or WSE programme and any local regulator, and supported by each test's as-found data.
- Fixed gas detectors: they need functional checks (calibration) every 4–6 months, more frequent visual or response checks, and an annual system check of alarms and actions.

A 1-year certificate therefore under-covers gas detectors. For PSVs it may be more frequent than needed, or simply the wrong kind of evidence.

### Cited Findings
- PSV intervals:
  - 5 years maximum in typical service and 10 years in clean service under API 510, adjustable by RBI. — [Open Exam Prep](https://open-exam-prep.com/study-guides/api-510/pressure-relieving-devices-api-576/prd-intervals-records-rupture-disks)
  - 5-year bench test for primary relief valves on insulated storage tanks, including CO2. — [AIGA 046/08](https://asiaiga.org/uploaded_docs/AIGA%20046_08%20Periodic%20inspection%20os%20static%20cryogenic%20vessels.pdf)
  - In the UK, the WSE sets the period. — [HSE INDG178](https://hse.gov.uk/Pubns/indg178.htm)
- Gas-detector intervals:
  - Functional check every 4 months and system check every year. — [BG RCI T 023e](https://res.jedermann.de/data/downloads/T023e_Gesamtdokument.pdf)
  - Calibration every 6 months and a monthly response test for IR CO2. — [RKI 71-0145RK](https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf)
  - Daily bump test for portables. — [OSHA SHIB](https://osha.gov/publications/shib093013)
- UAE ECAS product-conformity certificates are valid for one year. This is a product-marketing approval, not evidence of calibration. — [SGS](https://www.sgs.com/en-ae/news/2024/06/pca-2024-q2-navigating-uae-product-conformity-understanding-ecas-and-eqm-certification)

### Inferences
- A calibration-certificate register at the site should hold the following.

  For each PSV:
  - set pressure and CDTP
  - as-found and as-left results
  - test date
  - the interval basis: API 510/RBI, WSE, or regulator (e.g. a Dubai third-party certificate)
  - next-due date
  - seal number
  - CO2-service flag, which triggers shorter or visual ice checks

  For each gas detector:
  - last functional check or calibration (with the test-gas cylinder certificate and expiry)
  - last bump or response test
  - last system/alarm test
  - sensor install date and rated life
  - next-due dates per OEM and site risk assessment
- Test-gas cylinders carry their own expiry dates, which feeds into the validity of a detector calibration (inferred from RKI noting "out-dated" cylinders as a cause of calibration failure). — [RKI 71-0145RK](https://www.site.jjstech.com/pdf/RKI-Instruments-pdf/71-0145RK.pdf)

### Gaps
- No UAE source was found that defines how long a PSV or gas-detector calibration certificate is valid. Site and company procedures and third-party inspection-body practice probably set this.
