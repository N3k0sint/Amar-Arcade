// Context-matched, 1-line Malaysian anti-corruption & campus integrity takeaways.
// Uses a per-game shuffle-bag cycle so players never see repeats until all 12 facts rotate.

export const INTEGRITY_FACTS = {
  audit_run: [
    { tag: 'MACC SEC 18', text: 'Submitting fake or inflated club receipts is a criminal offence.' },
    { tag: 'AUDIT BASICS', text: 'Always demand itemized receipts—never approve vague "misc" claims.' },
    { tag: 'PROCUREMENT', text: 'Splitting one big purchase to bypass approval limits is illegal.' },
    { tag: 'TRANSPARENCY', text: 'Share post-event financial summaries so club members trust your budget.' },
    { tag: 'MACC SEC 25', text: 'Under Section 25, you must report any bribe offer to SPRM.' },
    { tag: 'RED FLAG', text: 'Check invoice dates—backdated receipts often hide unauthorized spending.' },
    { tag: 'DUAL CONTROL', text: 'Two sign-offs on every club claim stop silent fund leaks.' },
    { tag: 'BENCHMARKING', text: 'Compare market prices before approving any campus catering quote.' },
    { tag: 'PAPER TRAIL', text: 'Never pay club vendors in cash without an official signed voucher.' },
    { tag: 'ACCOUNTABILITY', text: 'Every ringgit of student activity fees belongs to the whole campus.' },
    { tag: 'AUDIT CHECK', text: 'Verify goods were actually delivered before releasing vendor payment.' },
    { tag: 'AMAR SPIRIT', text: 'Integrity starts on campus—small honest habits build ethical leaders.' },
  ],
  approve_reject: [
    { tag: 'MACC SEC 17', text: 'Offering or taking "duit kopi" carries up to 20 years jail.' },
    { tag: 'MACC SEC 17A', text: 'Organizations can be charged if staff pay bribes for contracts.' },
    { tag: 'MACC SEC 16', text: 'Cash, gifts, or favors traded for official decisions count as bribery.' },
    { tag: '3-QUOTE RULE', text: 'Always collect at least 3 independent vendor quotes for tenders.' },
    { tag: 'PHANTOM VENDOR', text: 'Verify company registration (SSM) to spot fake shell contractors.' },
    { tag: 'ZERO TOLERANCE', text: 'Small facilitation payments quickly normalize major corruption.' },
    { tag: 'PENALTY', text: 'Bribery fines reach 5× the bribe value or RM10,000, whichever is higher.' },
    { tag: 'RIGGED TENDER', text: 'Leaking competitor bids to a favored vendor is a serious offence.' },
    { tag: 'CLEAN HANDS', text: 'Refusing a kickback early protects your license and future career.' },
    { tag: 'HOLD FIRE', text: 'Protect honest interns and staff who flag shady vendor deals.' },
    { tag: 'FAIR PLAY', text: 'Award contracts on merit and value—never on backroom commissions.' },
    { tag: 'PUBLIC TRUST', text: 'One rigged tender drains funds meant for students and communities.' },
  ],
  integrity_swipe: [
    { tag: 'CONFLICT', text: 'Declare immediately if a vendor or sponsor is your friend or relative.' },
    { tag: 'MACC SEC 23', text: 'Using your office to award deals to family is abuse of power.' },
    { tag: 'NO-GIFT RULE', text: 'Decline vendor hampers or meals so your decisions stay unbiased.' },
    { tag: 'ATTENDANCE', text: 'Signing attendance for an absent friend breaks academic integrity.' },
    { tag: 'SIGNATURES', text: 'Never forge a club advisor or treasurer signature—even in a rush.' },
    { tag: 'LEADERSHIP', text: 'Real leadership chooses fairness over short-term campus popularity.' },
    { tag: 'WRITTEN RECORD', text: 'Keep club approvals and quotes in writing, not verbal promises.' },
    { tag: 'SPONSOR ETHICS', text: 'Never let a sponsor bypass university rules for extra funding.' },
    { tag: 'RECUSAL', text: 'Step out of voting whenever you have a personal stake in the result.' },
    { tag: 'CLUB FUNDS', text: 'Never mix personal bank accounts with student society money.' },
    { tag: 'NEPOTISM', text: 'Select committee members by merit, not favors or close cliques.' },
    { tag: 'SPEAK UP', text: 'Quietly questioning a shady shortcut can save your entire club.' },
  ],
  whistleblower: [
    { tag: 'ACT 711', text: 'Whistleblower Protection Act 2010 legally shields your identity.' },
    { tag: 'SAFE CHANNEL', text: 'Report to SPRM first—posting online first can void Act 711 protection.' },
    { tag: 'SPRM PORTAL', text: 'Report corruption confidentially in Malaysia via sprm.gov.my.' },
    { tag: 'ANTI-RETALIATION', text: 'Act 711 protects good-faith reporters from unfair dismissal or bullying.' },
    { tag: 'GOOD FAITH', text: 'Legal protection applies when reporting truthful evidence in good faith.' },
    { tag: 'KEEP PROOF', text: 'Save dates, invoices, and chats—clear proof speeds up investigations.' },
    { tag: 'CONFIDENTIAL', text: 'Revealing a protected whistleblower’s identity is itself an offence.' },
    { tag: 'EARLY ACTION', text: 'Reporting fraud early stops minor leaks from becoming scandals.' },
    { tag: 'MACC HOTLINE', text: 'SPRM accepts anonymous tips online, in person, or via official hotline.' },
    { tag: 'IMMUNITY', text: 'Protected whistleblowers are shielded from civil or criminal liability.' },
    { tag: 'STAND FIRM', text: 'One courageous report can protect thousands of students and taxpayers.' },
    { tag: 'INTEGRITY', text: 'Silence protects corruption—responsible reporting protects everyone.' },
  ],
};

// Per-game shuffle-bag decks so facts never repeat until the full 12-item cycle finishes
const decks = {};

function refillDeck(gameKey, lastText) {
  const pool = INTEGRITY_FACTS[gameKey] || INTEGRITY_FACTS.audit_run;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Avoid repeating the exact same fact across deck boundary
  if (lastText && copy.length > 1 && copy[copy.length - 1].text === lastText) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy;
}

const lastShown = {};

export function getIntegrityFact(gameKey) {
  const key = INTEGRITY_FACTS[gameKey] ? gameKey : 'audit_run';
  if (!decks[key] || decks[key].length === 0) {
    decks[key] = refillDeck(key, lastShown[key]);
  }
  const next = decks[key].pop();
  lastShown[key] = next.text;
  return next;
}
