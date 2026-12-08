import type { APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import type { Principal } from "../shared/principal";

export type Result = APIGatewayProxyStructuredResultV2;

export interface Ctx {
  who: Principal;
  params: Record<string, string>;
  query: Record<string, string | undefined>;
  body: () => Record<string, unknown>;
}

export type Handler = (ctx: Ctx) => Promise<Result>;

/** Method, path pattern (named groups become params) and handler. */
export type Route = [string, RegExp, Handler];
