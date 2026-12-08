// Quality engineers and managers enter or change the audit date of their own sites
permit (
  principal,
  action == Calibration::Action::"SetAuditDate",
  resource is Calibration::Site
) when {
  (principal in Calibration::Role::"quality" || principal in Calibration::Role::"manager") &&
  principal.sites.contains(resource.site)
};
