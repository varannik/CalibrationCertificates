// Everyone with a role reads the register, certificates, history and plans of the sites they belong to
permit (
  principal,
  action == Calibration::Action::"Read",
  resource
) when { principal.sites.contains(resource.site) };
