// No one locks themselves out: the super admin cannot reset the password or authenticator of, sign out, disable or
// delete their own account from the People page. Their own role and sites they may change
forbid (
  principal,
  action in [
    Calibration::Action::"ResetPassword", Calibration::Action::"ResetAuthenticator", Calibration::Action::"SignOutPerson",
    Calibration::Action::"DisablePerson", Calibration::Action::"DeletePerson"
  ],
  resource is Calibration::Person
) when { resource.user == principal };
