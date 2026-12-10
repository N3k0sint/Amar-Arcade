// Context-matched real-world Malaysian anti-corruption & campus integrity takeaways
// Displayed as a compact 1-line "Integrity Intel" debrief on ResultCard after each run.

export const INTEGRITY_FACTS = {
  audit_run: [
    {
      tag: 'MACC ACT 2009 • SEC 18',
      text: 'Submitting false receipts, inflated claims, or fake invoices is a criminal offence—even when handling small club or event budgets.',
    },
    {
      tag: 'AUDIT BASICS',
      text: 'Always keep itemized official receipts with vendor details and dates; vague "miscellaneous" claims are a top audit red flag.',
    },
    {
      tag: 'PROCUREMENT ETHICS',
      text: 'Splitting a large purchase into smaller orders to dodge approval limits is a classic procurement violation known as "split purchasing".',
    },
    {
      tag: 'TRANSPARENCY',
      text: 'Publishing a simple post-event financial summary to club members builds trust and deters hidden markups.',
    },
    {
      tag: 'MACC ACT 2009 • SEC 25',
      text: 'Anyone offered a bribe has a legal duty under Section 25 to report the offer to SPRM at the earliest opportunity.',
    },
    {
      tag: 'AMAR MISSION',
      text: 'Integrity starts on campus—transparent student organizations train the ethical leaders Malaysia needs tomorrow.',
    },
  ],
  approve_reject: [
    {
      tag: 'MACC ACT 2009 • SEC 17',
      text: 'Both offering and accepting "duit kopi" or kickbacks carry penalties of up to 20 years imprisonment and a fine of 5× the bribe value.',
    },
    {
      tag: 'MACC ACT 2009 • SEC 17A',
      text: 'Under Section 17A (Corporate Liability), organizations themselves can be held liable if staff pay bribes to win contracts.',
    },
    {
      tag: 'TENDER INTEGRITY',
      text: 'Collecting at least 3 independent vendor quotations helps prevent rigged tenders and phantom contractor markups.',
    },
    {
      tag: 'ZERO TOLERANCE',
      text: 'Small "facilitation payments" normalize corruption—saying no early protects your career and reputation.',
    },
    {
      tag: 'MACC ACT 2009 • SEC 16',
      text: 'Soliciting, receiving, or agreeing to receive any gratification—cash, gifts, or favors—in exchange for an official decision is bribery.',
    },
    {
      tag: 'PUBLIC ACCOUNTABILITY',
      text: 'Protecting whistleblowers and honest interns ensures corrupt actors cannot operate unchecked behind closed doors.',
    },
  ],
  integrity_swipe: [
    {
      tag: 'CONFLICT OF INTEREST',
      text: 'Always declare if a vendor, sponsor, or candidate is a close friend or relative—recusing yourself protects both you and your team.',
    },
    {
      tag: 'MACC ACT 2009 • SEC 23',
      text: 'Using your official position or office to award a contract or favor to yourself or a relative is an abuse-of-power offence.',
    },
    {
      tag: 'CAMPUS INTEGRITY',
      text: 'Signing attendance for an absent friend or forging a club advisor signature undermines fairness and can trigger disciplinary action.',
    },
    {
      tag: 'NO-GIFT POLICY',
      text: 'Many Malaysian institutions enforce a strict "No-Gift Policy" so vendor hampers or meals never influence procurement decisions.',
    },
    {
      tag: 'ETHICAL LEADERSHIP',
      text: 'True leadership means doing what is right even when it costs short-term popularity—integrity compounds over your entire career.',
    },
    {
      tag: 'DIGITAL TRAIL',
      text: 'Keep approvals, quotes, and club fund transfers in writing rather than verbal backroom promises.',
    },
  ],
  whistleblower: [
    {
      tag: 'ACT 711 • WHISTLEBLOWER',
      text: 'Under the Whistleblower Protection Act 2010 (Act 711), your identity is legally protected when reporting misconduct in good faith to an enforcement agency like SPRM.',
    },
    {
      tag: 'SAFE REPORTING',
      text: 'To keep legal protection under Act 711, report directly to an authorized enforcement agency first—before posting details on social media.',
    },
    {
      tag: 'EVIDENCE MATTERS',
      text: 'Clear dates, invoices, and written records help investigators verify corruption cases faster and protect honest reporters.',
    },
    {
      tag: 'ANTI-RETALIATION',
      text: 'Act 711 shields good-faith whistleblowers from detrimental action such as unfair termination, demotion, or harassment.',
    },
    {
      tag: 'SPRM CHANNELS',
      text: 'Real-world corruption reports in Malaysia can be submitted confidentially through official SPRM channels at sprm.gov.my.',
    },
    {
      tag: 'COURAGE & INTEGRITY',
      text: 'Speaking up when you witness fraud or kickbacks protects public funds, campus resources, and honest colleagues.',
    },
  ],
};

export function getIntegrityFact(gameKey) {
  const pool = INTEGRITY_FACTS[gameKey] || INTEGRITY_FACTS.audit_run;
  return pool[Math.floor(Math.random() * pool.length)];
}
