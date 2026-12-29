/** Event date and venue shown under the invitation copy.
 *  Leave both empty to hide the line on the card. */
export const eventInfo = {
  date: "",
  venue: "",
} as const;

export const eventLine = [eventInfo.date, eventInfo.venue]
  .map((part) => part.trim())
  .filter(Boolean)
  .join(" · ");
