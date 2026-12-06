// History and certificate versions are never deleted, by anyone
forbid (
  principal,
  action in [Calibration::Action::"DeleteEvent", Calibration::Action::"DeleteCertificateVersion"],
  resource
);
