// Rejecting a replacement follows the approval rule: a quality engineer at that site who did not upload the file
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"RejectReplacement",
  resource is Calibration::CertificateVersion
) when { principal.sites.contains(resource.site) && resource.uploadedBy != principal };
