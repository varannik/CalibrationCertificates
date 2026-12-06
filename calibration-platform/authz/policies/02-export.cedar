// Every role may export the register of its own sites
permit (
  principal,
  action == Calibration::Action::"Export",
  resource is Calibration::Site
) when { principal.sites.contains(resource.site) };
