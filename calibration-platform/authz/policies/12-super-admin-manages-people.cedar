// The environment's one super admin (Cognito group calib.admin, set only with `make admin`) manages people:
// lists them, invites, changes role and sites, resets passwords and authenticators, signs out, disables, enables
// and deletes, and reads the access log. The admin's own account is limited by policy 13
permit (
  principal in Calibration::Role::"admin",
  action in [
    Calibration::Action::"ListPeople", Calibration::Action::"InvitePerson", Calibration::Action::"ReadAccessLog",
    Calibration::Action::"ChangeAccess", Calibration::Action::"ResetPassword", Calibration::Action::"ResetAuthenticator",
    Calibration::Action::"SignOutPerson", Calibration::Action::"DisablePerson", Calibration::Action::"EnablePerson",
    Calibration::Action::"DeletePerson"
  ],
  resource
);
