// Managers also enter or change the audit date of their own sites. A separate policy, because Verified
// Permissions cannot change the principal in the scope of an existing one (policy 08)
permit (
  principal in Calibration::Role::"manager",
  action == Calibration::Action::"SetAuditDate",
  resource is Calibration::Site
) when { principal.sites.contains(resource.site) };
