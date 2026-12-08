// Technicians and quality engineers add instruments to the register of their own sites, each placed in one of the site's
// areas on the plant model (the API checks the area against web/lib/layout.ts)
permit (
  principal,
  action == Calibration::Action::"AddInstrument",
  resource is Calibration::Site
) when {
  (principal in Calibration::Role::"technician" || principal in Calibration::Role::"quality") &&
  principal.sites.contains(resource.site)
};
