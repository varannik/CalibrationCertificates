// An adjusted or failed calibration is reviewed by a quality engineer at that site who did not record it
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"ReviewCalibration",
  resource is Calibration::CalibrationReview
) when { principal.sites.contains(resource.site) && resource.recordedBy != principal };
