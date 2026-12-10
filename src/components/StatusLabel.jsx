import { t } from '../strings/index.js';

// Seat status as a label with a word and a shape, never color alone (design/refresh "Status
// label"): a solid square for Open, an outlined square for Waitlist, no square for Full.
// seats: seatStatus(section). A full section says whether its waitlist is full too.
export default function StatusLabel({ seats, section }) {
  const detail =
    seats.tone === 'full' && section ? (section.seats?.waitCapacity > 0 ? t.format.waitlistFull : t.format.noWaitlist) : seats.detail;
  return (
    <span className={`status status--${seats.tone}`}>
      {seats.tone !== 'full' && <span className="status__shape" aria-hidden="true" />}
      {seats.label}
      {detail && `${t.format.sep}${detail}`}
    </span>
  );
}
