import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";
import * as ses from "aws-cdk-lib/aws-ses";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { publishValue } from "../constructs/published-value";
import { nag } from "../nag";

export interface IdentityStackProps extends StackProps {
  cfg: EnvConfig;
  appUrl: string;
  authCertificate?: acm.ICertificate;
}

/** `make web` runs the Next.js app here; dev's Cognito client accepts it (Cognito allows plain http only for localhost). */
export const LOCAL_WEB_ORIGIN = "http://localhost:3000";

/** Roles a person can hold; with sites they become the app_roles and app_sites claims. */
export const ROLES = ["viewer", "technician", "quality", "manager"] as const;

/**
 * Cognito user pool (Plus plan) federated to Entra ID with SAML. Entra app roles such as "calib.role.quality" and
 * "calib.site.holcim" become claims in the access token, which the API and Verified Permissions read.
 */
export class IdentityStack extends Stack {
  readonly userPool: cognito.IUserPool;
  readonly webClient: cognito.IUserPoolClient;
  /** Host name of the sign-in pages, e.g. "calib-dev-625239230739.auth.eu-west-2.amazoncognito.com". */
  readonly authDomain: string;

  constructor(scope: Construct, id: string, props: IdentityStackProps) {
    super(scope, id, props);
    const { cfg, appUrl } = props;
    const p = prefix(cfg);

    const preToken = new AppFunction(this, "PreToken", {
      cfg,
      shortName: "pre-token",
      entry: "services/workers/pre-token.ts",
      memorySize: 256,
      timeout: Duration.seconds(5),
      environment: { SITES: cfg.sites.join(",") },
    });
    nag.lambdaBasicRole(preToken);
    nag.grantWildcards(preToken, "X-Ray PutTraceSegments has no resource-level permissions");

    // The company sender: the deploy creates the SES identity and SES emails a verification link to it. Cognito switches
    // to it only when senderReady is set, because Cognito refuses a sender SES has not verified.
    if (cfg.senderEmail) new ses.EmailIdentity(this, "Sender", { identity: ses.Identity.email(cfg.senderEmail) });

    const pool = new cognito.UserPool(this, "Users", {
      userPoolName: `${p}-users`,
      featurePlan: cognito.FeaturePlan.PLUS, // threat protection and access-token customisation
      standardThreatProtectionMode: cognito.StandardThreatProtectionMode.FULL_FUNCTION,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      mfa: cognito.Mfa.REQUIRED, // for people created directly in Cognito; Entra enforces MFA for federated users
      mfaSecondFactor: { otp: true, sms: false },
      passwordPolicy: { minLength: 14, requireDigits: true, requireLowercase: true, requireUppercase: true, requireSymbols: true },
      accountRecovery: cfg.entraMetadataUrl ? cognito.AccountRecovery.NONE : cognito.AccountRecovery.EMAIL_ONLY,
      customAttributes: { app_roles: new cognito.StringAttribute({ mutable: true, maxLen: 2048 }) },
      ...(cfg.senderReady && cfg.senderEmail
        ? { email: cognito.UserPoolEmail.withSES({ fromEmail: cfg.senderEmail, fromName: "44.01 Calibration", sesRegion: this.region }) }
        : {}),
      deletionProtection: cfg.prod,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });
    pool.addTrigger(cognito.UserPoolOperation.PRE_TOKEN_GENERATION_CONFIG, preToken, cognito.LambdaVersion.V2_0);

    // The welcome email for people added with `make user`: their temporary password and a link to the log-in page
    const customMessage = new AppFunction(this, "CustomMessage", {
      cfg,
      shortName: "custom-message",
      entry: "services/workers/custom-message.ts",
      memorySize: 256,
      timeout: Duration.seconds(5),
      environment: { APP_URL: appUrl },
    });
    nag.lambdaBasicRole(customMessage);
    nag.grantWildcards(customMessage, "X-Ray PutTraceSegments has no resource-level permissions");
    pool.addTrigger(cognito.UserPoolOperation.CUSTOM_MESSAGE, customMessage);
    this.userPool = pool;

    // Groups give the same claims to people created in Cognito (dev and test, or before Entra is connected)
    for (const role of ROLES) new cognito.CfnUserPoolGroup(this, `Role-${role}`, { userPoolId: pool.userPoolId, groupName: `calib.role.${role}` });
    for (const site of [...cfg.sites, "all"]) new cognito.CfnUserPoolGroup(this, `Site-${site}`, { userPoolId: pool.userPoolId, groupName: `calib.site.${site}` });
    // The environment's super admins, up to three: they manage people on the People page and hold every role at every
    // site. Only `make admin` puts anyone in it.
    new cognito.CfnUserPoolGroup(this, "SuperAdmin", {
      userPoolId: pool.userPoolId,
      groupName: "calib.admin",
      description: "Super admins, up to three: manage people on the People page, every role at every site. Set with make admin; the app never changes it.",
    });

    const providers: cognito.UserPoolClientIdentityProvider[] = [];
    let entra: cognito.UserPoolIdentityProviderSaml | undefined;
    if (cfg.entraMetadataUrl) {
      entra = new cognito.UserPoolIdentityProviderSaml(this, "Entra", {
        userPool: pool,
        name: "EntraID",
        metadata: cognito.UserPoolIdentityProviderSamlMetadata.url(cfg.entraMetadataUrl),
        attributeMapping: {
          email: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"),
          givenName: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname"),
          familyName: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname"),
          custom: { "custom:app_roles": cognito.ProviderAttribute.other("http://schemas.microsoft.com/ws/2008/06/identity/claims/role") },
        },
      });
      providers.push(cognito.UserPoolClientIdentityProvider.custom(entra.providerName));
    } else {
      providers.push(cognito.UserPoolClientIdentityProvider.COGNITO);
    }

    // Where sign-in may return to. In dev only, also the laptop address that `make web` runs the app on.
    const webOrigins = cfg.name === "dev" ? [appUrl, LOCAL_WEB_ORIGIN] : [appUrl];
    const client = pool.addClient("Web", {
      userPoolClientName: `${p}-web`,
      generateSecret: false, // PKCE authorisation code flow, run server-side by the Next.js app
      // The app's own sign-in screens post to its server, which calls Cognito with USER_PASSWORD_AUTH and keeps the
      // tokens in HttpOnly cookies. SRP stays on for tools. 15 minutes per step leaves time to install an authenticator.
      authFlows: { userPassword: true, userSrp: true },
      authSessionValidity: Duration.minutes(15),
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: webOrigins.map((o) => `${o}/api/auth/sign-in-callback`),
        logoutUrls: webOrigins.map((o) => `${o}/api/auth/sign-out-callback`),
      },
      supportedIdentityProviders: providers,
      accessTokenValidity: Duration.minutes(60),
      idTokenValidity: Duration.minutes(60),
      refreshTokenValidity: Duration.hours(12),
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
    });
    if (entra) client.node.addDependency(entra);
    this.webClient = client;

    if (cfg.domain && props.authCertificate) {
      const domain = pool.addDomain("Domain", {
        customDomain: { domainName: cfg.domain.authHost, certificate: props.authCertificate },
      });
      const zone = route53.HostedZone.fromHostedZoneAttributes(this, "Zone", {
        hostedZoneId: cfg.domain.hostedZoneId,
        zoneName: cfg.domain.zoneName,
      });
      new route53.ARecord(this, "AuthA", {
        zone,
        recordName: cfg.domain.authHost,
        target: route53.RecordTarget.fromAlias(new targets.UserPoolDomainTarget(domain)),
      });
      this.authDomain = cfg.domain.authHost;
    } else {
      pool.addDomain("Domain", { cognitoDomain: { domainPrefix: `${p}-${cfg.account}` } });
      this.authDomain = `${p}-${cfg.account}.auth.${this.region}.amazoncognito.com`;
    }

    publishValue(this, "UserPoolIdParam", cfg, "auth/user-pool-id", pool.userPoolId);
    publishValue(this, "ClientIdParam", cfg, "auth/web-client-id", client.userPoolClientId);
    publishValue(this, "AuthDomainParam", cfg, "auth/domain", this.authDomain);
    new CfnOutput(this, "UserPoolId", { value: pool.userPoolId });
    new CfnOutput(this, "SignInDomain", { value: this.authDomain });
  }
}
