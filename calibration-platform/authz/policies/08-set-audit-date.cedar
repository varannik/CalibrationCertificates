// Quality engineers enter or change the audit date of their own sites (managers: policy 11)
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"SetAuditDate",
  resource is Calibration::Site
) when { principal.sites.contains(resource.site) };
