# 0004 Next.js on Fargate behind CloudFront with a VPC origin

**Status:** accepted, 2026-12-06

**Decision.** The Next.js 16.5 app runs as a standalone Node.js server in a container on ECS Fargate (ARM64). The load
balancer is internal; CloudFront reaches it through a VPC origin, with WAF in front. Sign-in runs server-side (Amplify's
Next.js adapter, authorisation code with PKCE); tokens stay in HTTP-only cookies.

**Why.** Serverless adapters for Next.js trail its releases; a container runs every Next.js 16 feature unchanged.
Nothing in the web tier is reachable from the internet except through CloudFront.

**Consequences.** NAT gateways are needed for the tasks to reach Cognito and the API. The app URL is fixed in the
network stack, before identity, so Cognito can register the callback URLs.
