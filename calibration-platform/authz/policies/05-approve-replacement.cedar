// Approval needs a quality engineer at that site who did not upload the file (four-eyes rule)
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"ApproveReplacement",
  resource is Calibration::CertificateVersion
) when { principal.sites.contains(resource.site) && resource.uploadedBy != principal };
