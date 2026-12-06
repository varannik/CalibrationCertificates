// Quality engineers and managers accept or dismiss the audit recommendation for their sites
permit (
  principal,
  action == Calibration::Action::"DecideRecommendation",
  resource is Calibration::Recommendation
) when {
  (principal in Calibration::Role::"quality" || principal in Calibration::Role::"manager") &&
  principal.sites.contains(resource.site)
};
