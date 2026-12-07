// Only quality engineers enter or change a site's audit date
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"SetAuditDate",
  resource is Calibration::Site
) when { principal.sites.contains(resource.site) };
