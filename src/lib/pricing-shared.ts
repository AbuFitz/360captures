/** Prices are integer pence. `led` null means the LED enclosure is not offered for that length. */
export type HireOption = { hours: number; plain: number; led: number | null };
export const gbpWhole = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const hoursLabel = (h: number) => `${h} ${h === 1 ? 'hour' : 'hours'}`;
