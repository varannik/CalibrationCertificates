// Only quality engineers change a calibration interval
permit (
  principal in Calibration::Role::"quality",
  action == Calibration::Action::"ChangeInterval",
  resource is Calibration::Instrument
) when { principal.sites.contains(resource.site) };
