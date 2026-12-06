import { Logger } from "@aws-lambda-powertools/logger";

/** Structured JSON logs with the function name, request ID and cold-start flag on every line. */
export const logger = new Logger();
