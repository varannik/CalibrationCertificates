// No one locks themselves or another super admin out: a super admin cannot reset the password or authenticator of,
// sign out, disable or delete their own account or another super admin's from the People page. Super admins are
// added, removed and locked out only with make. Role and sites, their own included, they may change
forbid (
  principal,
  action in [
    Calibration::Action::"ResetPassword", Calibration::Action::"ResetAuthenticator", Calibration::Action::"SignOutPerson",
    Calibration::Action::"DisablePerson", Calibration::Action::"DeletePerson"
  ],
  resource is Calibration::Person
) when { resource.user == principal || resource.admin };
