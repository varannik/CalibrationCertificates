import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { transaction } from "../shared/db";
import { logger } from "../shared/logger";
import { addDays, allSites, todayInDubai } from "../shared/sites";

const ses = new SESv2Client({});

interface DueRow extends Record<string, unknown> {
  site_id: string;
  tag: string;
  type: string;
  area: string | null;
  due_on: string | null;
}

/** Daily at 06:00 Gulf time: overdue and due-in-30-days lists per site, e-mailed when a sender is configured. */
export const handler = async () => {
  const sites = allSites();
  const today = todayInDubai();
  const horizon = addDays(today, 30);

  const rows = await transaction(
    (db) =>
      db.query<DueRow>(
        `select site_id, tag, type, area, to_char(due_on, 'YYYY-MM-DD') as due_on
           from instrument where due_on is null or due_on <= cast(:horizon as date)
          order by site_id, due_on nulls first, tag`,
        { horizon },
      ),
    { sites },
  );

  const summary = sites.map((site) => {
    const mine = rows.filter((r) => r.site_id === site);
    const overdue = mine.filter((r) => !r.due_on || r.due_on < today);
    const soon = mine.filter((r) => r.due_on && r.due_on >= today);
    return { site, overdue, soon };
  });
  logger.info("Due check", { today, counts: summary.map((s) => ({ site: s.site, overdue: s.overdue.length, dueIn30: s.soon.length })) });

  const sender = process.env.SENDER_EMAIL;
  const recipients = (process.env.RECIPIENTS ?? "").split(",").filter(Boolean);
  if (!sender || recipients.length === 0) return { sent: false, today };

  const line = (r: DueRow) => `  ${r.tag.padEnd(18)} ${r.type.padEnd(28)} ${r.due_on ?? "no date"}`;
  const body = summary
    .map((s) => [`${s.site.toUpperCase()}: ${s.overdue.length} overdue, ${s.soon.length} due in the next 30 days`, "", "Overdue:", ...s.overdue.map(line), "", "Due in 30 days:", ...s.soon.map(line)].join("\n"))
    .join("\n\n");

  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: sender,
      Destination: { ToAddresses: recipients },
      Content: { Simple: { Subject: { Data: `Calibration due list ${today}` }, Body: { Text: { Data: body } } } },
    }),
  );
  return { sent: true, today };
};
