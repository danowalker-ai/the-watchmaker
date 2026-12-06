// Printed matter of L'Atelier du Temps: envelope, ticket (SVG); letter, receipt, note (HTML styled in game.css).
export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const vine = (x, y, flip = 1) => `<path d="M ${x} ${y} c ${18 * flip} -10 ${28 * flip} 6 ${44 * flip} -4 s ${22 * flip} -14 ${36 * flip} 0" fill="none" stroke="#5B1F28" stroke-opacity=".5" stroke-width="1.4"/>`
  + `<path d="M ${x + 20 * flip} ${y - 4} q ${6 * flip} -10 ${12 * flip} -2 q ${-6 * flip} 6 ${-12 * flip} 2 z" fill="#7E9274" opacity=".7"/>`;

export function envelopeSVG(job) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 210" class="envelope" data-part="envelope">
  <defs><linearGradient id="ev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6d0"/><stop offset="1" stop-color="#ddd0b2"/></linearGradient>
  <radialGradient id="wax" cx=".4" cy=".35"><stop offset="0" stop-color="#8a3442"/><stop offset="1" stop-color="#4a1720"/></radialGradient>
  <filter id="esh"><feDropShadow dx="0" dy="5" stdDeviation="6" flood-opacity=".45"/></filter></defs>
  <g filter="url(#esh)"><rect x="6" y="6" width="308" height="198" rx="6" fill="url(#ev)"/>
  <path class="flap" d="M 6 12 L 160 118 L 314 12" fill="none" stroke="#b8a682" stroke-width="1.5"/>
  <rect x="16" y="16" width="288" height="178" rx="4" fill="none" stroke="#B58E47" stroke-opacity=".55"/>
  ${vine(26, 182)}${vine(294, 182, -1)}
  <text x="160" y="160" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="13" fill="#3a2a22">L’Atelier du Temps</text>
  <text x="160" y="178" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="9.5" font-style="italic" fill="#5d5b57">from ${esc(job.customer)}</text>
  <g class="seal" data-part="seal"><circle cx="160" cy="114" r="22" fill="url(#wax)"/><circle cx="160" cy="114" r="15" fill="none" stroke="#2a0b10" stroke-opacity=".5"/>
  <text x="160" y="121" text-anchor="middle" font-family="'Iowan Old Style', Georgia, serif" font-size="20" fill="#E8C773" opacity=".85">W</text></g></g></svg>`;
}

export function ticketSVG(job, number) {
  const n = String(number).padStart(4, '0');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" class="ticket" data-part="ticket">
  <defs><filter id="tsh2"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-opacity=".4"/></filter></defs>
  <g filter="url(#tsh2)"><path d="M 4 4 h 232 v 142 h -232 v -60 a 10 10 0 0 0 0 -22 z" fill="#E6DCC3"/>
  <rect x="12" y="10" width="218" height="130" fill="none" stroke="#2E5D54" stroke-opacity=".6"/>
  <text x="24" y="30" font-family="'Iowan Old Style', Georgia, serif" font-size="12" fill="#1F3B3A">Repair Ticket</text>
  <text x="220" y="30" text-anchor="end" font-family="'Iowan Old Style', Georgia, serif" font-size="11" fill="#A4483A">No. ${n}</text>
  <line x1="24" y1="38" x2="220" y2="38" stroke="#B58E47" stroke-opacity=".6"/>
  <text x="24" y="58" font-family="Georgia, serif" font-size="9" fill="#5d5b57">CLIENT</text><text x="80" y="58" font-family="'Iowan Old Style', Georgia, serif" font-size="11" fill="#1c1a19">${esc(job.customer)}</text>
  <text x="24" y="78" font-family="Georgia, serif" font-size="9" fill="#5d5b57">WATCH</text><text x="80" y="78" font-family="'Iowan Old Style', Georgia, serif" font-size="11" fill="#1c1a19">${esc(job.watch.maker)} ${esc(job.watch.model)}</text>
  <text x="24" y="98" font-family="Georgia, serif" font-size="9" fill="#5d5b57">WORK</text><text x="80" y="98" font-family="'Iowan Old Style', Georgia, serif" font-size="11" fill="#1c1a19">${esc(job.ticket.work)}</text>
  <text x="80" y="116" font-family="'Iowan Old Style', Georgia, serif" font-size="9.5" font-style="italic" fill="#5d5b57">${esc(job.ticket.notes)}</text>
  <g class="stamp-mark" opacity="0"><circle cx="196" cy="112" r="20" fill="none" stroke="#A4483A" stroke-width="2"/><text x="196" y="110" text-anchor="middle" font-family="Georgia, serif" font-size="7" fill="#A4483A">L’ATELIER</text><text x="196" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="7" fill="#A4483A">COMPLETED</text></g></g></svg>`;
}

const paras = text => esc(text).split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');

export function letterHTML(job) {
  return `<article class="paper letter" data-part="letter"><div class="ornament"></div>${paras(job.letter)}</article>`;
}

export function receiptHTML(job, number) {
  return `<article class="paper receipt" data-part="receipt"><h3>L’Atelier du Temps</h3><div class="rule"></div>
  <p class="row"><span>Receipt</span><span>No. ${String(number).padStart(4, '0')}</span></p>
  <p class="row"><span>${esc(job.ticket.work)}</span><span>${job.pay} fr.</span></p>
  <p class="small">With thanks, from the bench.</p></article>`;
}

export function noteHTML(job) {
  return `<article class="paper note" data-part="note"><p>${esc(job.thanks)}</p></article>`;
}
