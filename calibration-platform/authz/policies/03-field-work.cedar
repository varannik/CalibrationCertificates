// Technicians and quality engineers record calibrations, upload certificates and edit details for their sites
permit (
  principal,
  action in [Calibration::Action::"RecordCalibration", Calibration::Action::"UploadCertificate",
             Calibration::Action::"EditDetails", Calibration::Action::"RequestReplacement"],
  resource is Calibration::Instrument
) when {
  (principal in Calibration::Role::"technician" || principal in Calibration::Role::"quality") &&
  principal.sites.contains(resource.site)
};
