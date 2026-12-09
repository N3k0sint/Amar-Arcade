export const INITIAL_STATS = {
  integrity: 50,
  budget: 50,
  reputation: 50,
  popularity: 50,
};

export const GAME_OVER_REASONS = {
  integrity: {
    headline: 'Caught by MACC!',
    detail:
      'Your shady shortcuts finally caught up with you—an audit raid ended your campus career.',
  },
  budget: {
    headline: 'Club Bankrupt!',
    detail:
      'The treasury hit RM 0.00! All club events are cancelled and your account is frozen.',
  },
  reputation: {
    headline: 'Campus Scandal!',
    detail:
      'Your credibility collapsed overnight and the university administration removed you from office.',
  },
  popularity: {
    headline: 'Voted Out!',
    detail:
      'Everyone stopped backing you—your own committee staged a walkout at the AGM.',
  },
};

export const SCENARIOS = [
  {
    id: 'sc-01',
    character: 'Faris',
    role: 'Best Friend • Final Year',
    accent: 'emerald',
    prompt:
      '"Bro, I overslept! Sign my lecture attendance sheet today and I’ll treat you to Nasi Lemak Ayam Berempah."',
    leftChoice: {
      label: 'Sign it for free lunch',
      effects: { integrity: -15, budget: 5, reputation: -10, popularity: 15 },
      outcome: 'Free nasi lemak, but a classmate saw you forge his signature.',
    },
    rightChoice: {
      label: 'Refuse & tell him to come',
      effects: { integrity: 12, budget: 0, reputation: 8, popularity: -10 },
      outcome: 'Faris grumbled, but your integrity stayed spotless.',
    },
  },
  {
    id: 'sc-02',
    character: 'Mr. Chong',
    role: 'Corporate Sponsor Rep',
    accent: 'amber',
    prompt:
      '"We’ll sponsor RM 5,000 cash for your TechFest—just skip the open vendor tender and award the booth contract to my cousin."',
    leftChoice: {
      label: 'Take the cash & skip tender',
      effects: { integrity: -20, budget: 25, reputation: -15, popularity: 10 },
      outcome: 'Big budget boost, though rumors of a rigged deal are spreading.',
    },
    rightChoice: {
      label: 'Insist on open tender',
      effects: { integrity: 15, budget: -12, reputation: 12, popularity: -5 },
      outcome: 'He walked away, leaving funding tight—but your process stayed clean.',
    },
  },
  {
    id: 'sc-03',
    character: 'Dr. Azman',
    role: 'Faculty Lecturer',
    accent: 'sky',
    prompt:
      '"Help wash my car and pick up my dry cleaning before Friday, and I might look more kindly on your coursework marks."',
    leftChoice: {
      label: 'Do the personal errands',
      effects: { integrity: -18, budget: -5, reputation: -12, popularity: -5 },
      outcome: 'Unethical favoritism—word got out in the student group chat.',
    },
    rightChoice: {
      label: 'Decline & report to Dean',
      effects: { integrity: 18, budget: 0, reputation: 15, popularity: 8 },
      outcome: 'Courageous stand! The Integrity Unit opened an official inquiry.',
    },
  },
  {
    id: 'sc-04',
    character: 'Nadia',
    role: 'Club Logistics Lead',
    accent: 'rose',
    prompt:
      '"I lost the RM 80 Grab receipt for event supplies, so I edited a PDF to claim RM 130 instead to cover my coffee too."',
    leftChoice: {
      label: 'Approve the edited PDF',
      effects: { integrity: -18, budget: -12, reputation: -10, popularity: 10 },
      outcome: 'Nadia thanked you, but falsified claims bleed the club dry.',
    },
    rightChoice: {
      label: 'Reject & ask for real proof',
      effects: { integrity: 14, budget: 8, reputation: 10, popularity: -10 },
      outcome: 'Strict audit! She found her real e-wallet receipt for RM 80.',
    },
  },
  {
    id: 'sc-05',
    character: 'Kevin',
    role: 'Senior Tutor',
    accent: 'amber',
    prompt:
      '"Psst—someone leaked tomorrow’s final exam paper in our Telegram group. Want me to forward it to your study circle?"',
    leftChoice: {
      label: 'Forward it to everyone',
      effects: { integrity: -22, budget: 0, reputation: -18, popularity: 18 },
      outcome: 'Instant hero for a night—until the exam board flagged identical answers.',
    },
    rightChoice: {
      label: 'Alert the Exam Unit',
      effects: { integrity: 18, budget: 0, reputation: 15, popularity: -15 },
      outcome: 'The paper was swapped in time. A few seniors are mad, faculty respects you.',
    },
  },
  {
    id: 'sc-06',
    character: 'Encik Hafiz',
    role: 'Banner Printing Vendor',
    accent: 'rose',
    prompt:
      '"Pick our RM 900 banner quote over the RM 500 competitor and I’ll slip RM 200 ‘duit kopi’ straight into your e-wallet."',
    leftChoice: {
      label: 'Accept the RM 200 kickback',
      effects: { integrity: -22, budget: -15, reputation: -12, popularity: 0 },
      outcome: 'Club overpaid by RM 400 and your audit trail looks shady.',
    },
    rightChoice: {
      label: 'Blacklist vendor & pick RM 500',
      effects: { integrity: 16, budget: 15, reputation: 12, popularity: 5 },
      outcome: 'Saved RM 400 for the club and sent a clear anti-bribery message!',
    },
  },
  {
    id: 'sc-07',
    character: 'Siti',
    role: 'Club Vice-Treasurer',
    accent: 'emerald',
    prompt:
      '"We have RM 350 leftover from Orientation Day. Should we hide it as ‘petty cash’ for committee karaoke night?"',
    leftChoice: {
      label: 'Fund secret karaoke night',
      effects: { integrity: -16, budget: -15, reputation: -10, popularity: 18 },
      outcome: 'Fun night out, but misusing student fees is a major audit red flag.',
    },
    rightChoice: {
      label: 'Log & return to club account',
      effects: { integrity: 14, budget: 15, reputation: 10, popularity: -12 },
      outcome: 'Committee sighed, yet the annual financial report is 100% clean.',
    },
  },
  {
    id: 'sc-08',
    character: 'Ms. Brenda',
    role: 'Internship Supervisor',
    accent: 'sky',
    prompt:
      '"Our safety inspection was 2 weeks late. Backdate this compliance form to last month so we don’t lose our ISO certificate."',
    leftChoice: {
      label: 'Backdate the form',
      effects: { integrity: -20, budget: 10, reputation: -16, popularity: 8 },
      outcome: 'You pleased your boss, but falsifying compliance records is illegal.',
    },
    rightChoice: {
      label: 'Enter today’s true date',
      effects: { integrity: 18, budget: -8, reputation: 14, popularity: -10 },
      outcome: 'Tense meeting, yet the external auditor commended your honesty.',
    },
  },
  {
    id: 'sc-09',
    character: 'Daniel',
    role: 'Rival Club President',
    accent: 'rose',
    prompt:
      '"Give my club the prime foyer booth for Club Fair without entering the ballot, and I’ll endorse your election campaign."',
    leftChoice: {
      label: 'Rig the booth slot',
      effects: { integrity: -16, budget: 0, reputation: -14, popularity: 16 },
      outcome: 'You gained votes, but smaller clubs protested the unfair allocation.',
    },
    rightChoice: {
      label: 'Keep the public ballot fair',
      effects: { integrity: 14, budget: 0, reputation: 12, popularity: -8 },
      outcome: 'Fair draw! Smaller clubs cheered even though Daniel withdrew support.',
    },
  },
  {
    id: 'sc-10',
    character: 'Aiman',
    role: 'Hostel Roommate',
    accent: 'emerald',
    prompt:
      '"Lend me your staff-linked club access card so I can sneak my outside friends into the campus gym for free all month."',
    leftChoice: {
      label: 'Hand over the access card',
      effects: { integrity: -12, budget: 0, reputation: -12, popularity: 12 },
      outcome: 'Security flagged the double tap-in under your name!',
    },
    rightChoice: {
      label: 'Say no—buy a guest pass',
      effects: { integrity: 10, budget: 0, reputation: 8, popularity: -10 },
      outcome: 'Awkward silence in the dorm, but your security record is clean.',
    },
  },
  {
    id: 'sc-11',
    character: 'DJ Ray',
    role: 'Campus Event Emcee',
    accent: 'amber',
    prompt:
      '"Pay me RM 600 in cash tonight with no official receipt or IC copy—I’ll give you a RM 100 discount off my normal rate."',
    leftChoice: {
      label: 'Pay off-the-books cash',
      effects: { integrity: -15, budget: 12, reputation: -12, popularity: 5 },
      outcome: 'Saved RM 100 now, but the missing voucher failed the year-end audit.',
    },
    rightChoice: {
      label: 'Require official invoice',
      effects: { integrity: 12, budget: -8, reputation: 12, popularity: -4 },
      outcome: 'Cost RM 100 more, yet every ringgit is cleanly documented.',
    },
  },
  {
    id: 'sc-12',
    character: 'Pak Cik Karim',
    role: 'Catering Supplier',
    accent: 'amber',
    prompt:
      '"Put 150 pax on the claim form instead of 100 pax—I’ll deliver 2 extra VIP trays of satay for your committee!"',
    leftChoice: {
      label: 'Inflate headcount for satay',
      effects: { integrity: -18, budget: -16, reputation: -10, popularity: 14 },
      outcome: 'Delicious satay, terrible embezzlement of student club funds.',
    },
    rightChoice: {
      label: 'Bill exact 100 pax only',
      effects: { integrity: 14, budget: 14, reputation: 10, popularity: -8 },
      outcome: 'Budget protected! Every student got a fair meal without waste.',
    },
  },
  {
    id: 'sc-13',
    character: 'Uncle Rahman',
    role: 'HR Director • Family Relative',
    accent: 'sky',
    prompt:
      '"Don’t bother with the technical test for our grad-trainee program—I’ll just move your CV straight to the final offer pile."',
    leftChoice: {
      label: 'Take the nepotism shortcut',
      effects: { integrity: -18, budget: 10, reputation: -16, popularity: -5 },
      outcome: 'Fast offer, but coworkers quickly noticed you skipped the assessment.',
    },
    rightChoice: {
      label: 'Sit the test like everyone',
      effects: { integrity: 16, budget: 0, reputation: 16, popularity: 6 },
      outcome: 'You earned the spot on merit—zero whispers of favoritism!',
    },
  },
  {
    id: 'sc-14',
    character: 'Zul',
    role: 'Club President',
    accent: 'rose',
    prompt:
      '"Our advisor Dr. Faridah is overseas and the venue booking closes at 5 PM. Just paste her scanned PNG signature on the form!"',
    leftChoice: {
      label: 'Paste her PNG signature',
      effects: { integrity: -22, budget: 5, reputation: -18, popularity: 10 },
      outcome: 'Document forgery! Dr. Faridah was furious when she found out.',
    },
    rightChoice: {
      label: 'Email Deputy Dean for sign-off',
      effects: { integrity: 15, budget: -5, reputation: 14, popularity: -8 },
      outcome: 'Tighter deadline and extra paperwork, but 100% authorized.',
    },
  },
  {
    id: 'sc-15',
    character: 'Mei Ling',
    role: 'Group Assignment Teammate',
    accent: 'emerald',
    prompt:
      '"I didn’t do my part of the ethics report at all, sorry! Put my name on the cover and I’ll buy the whole group boba tea."',
    leftChoice: {
      label: 'Cover for her for boba',
      effects: { integrity: -14, budget: 5, reputation: -10, popularity: 12 },
      outcome: 'Sweet brown sugar milk tea, sour academic dishonesty.',
    },
    rightChoice: {
      label: 'Log honest contribution split',
      effects: { integrity: 14, budget: 0, reputation: 10, popularity: -12 },
      outcome: 'Tough call, but fair grading matters for everyone who worked hard.',
    },
  },
  {
    id: 'sc-16',
    character: 'Jason',
    role: 'Merchandise Coordinator',
    accent: 'amber',
    prompt:
      '"We have 25 leftover free sponsor tote bags. Can I sell them on Carousell and split the profit 50/50 with you?"',
    leftChoice: {
      label: 'Split the side-hustle cash',
      effects: { integrity: -18, budget: 10, reputation: -15, popularity: 5 },
      outcome: 'A sponsor spotted their promo bags on Carousell and pulled funding!',
    },
    rightChoice: {
      label: 'Donate them to student welfare',
      effects: { integrity: 14, budget: 0, reputation: 14, popularity: 10 },
      outcome: 'The sponsor loved the goodwill post and students got free bags!',
    },
  },
  {
    id: 'sc-17',
    character: 'Hana',
    role: 'Campus News Editor',
    accent: 'sky',
    prompt:
      '"We uncovered a RM 2,000 missing fund in your friend’s society. Should we publish the audit findings or quietly bury it?"',
    leftChoice: {
      label: 'Bury the story for a friend',
      effects: { integrity: -20, budget: 0, reputation: -16, popularity: 12 },
      outcome: 'Cover-up! Another blog leaked it anyway and trashed your credibility.',
    },
    rightChoice: {
      label: 'Publish verified facts fairly',
      effects: { integrity: 18, budget: 0, reputation: 16, popularity: -10 },
      outcome: 'Transparent journalism forced the missing funds to be returned.',
    },
  },
  {
    id: 'sc-18',
    character: 'Vendor Sam',
    role: 'T-Shirt Supplier',
    accent: 'rose',
    prompt:
      '"Before your committee votes on the 500-shirt tender tomorrow, please accept this brand-new RM 400 wireless powerbank!"',
    leftChoice: {
      label: 'Keep the "free sample"',
      effects: { integrity: -16, budget: 0, reputation: -14, popularity: 6 },
      outcome: 'Conflict of interest! Accepting gifts before a vote compromises neutrality.',
    },
    rightChoice: {
      label: 'Decline per No-Gift Policy',
      effects: { integrity: 16, budget: 5, reputation: 14, popularity: -4 },
      outcome: 'Clean procurement! The committee voted purely on fabric quality & price.',
    },
  },
  {
    id: 'sc-19',
    character: 'Arif',
    role: 'Junior Committee Member',
    accent: 'emerald',
    prompt:
      '"My PTPTN loan is delayed—can I ‘borrow’ RM 150 from the club cashbox for a week? I promise I’ll put it back!"',
    leftChoice: {
      label: 'Lend him club cashbox money',
      effects: { integrity: -16, budget: -16, reputation: -10, popularity: 14 },
      outcome: 'Personal loans from club funds are misappropriation—even if temporary.',
    },
    rightChoice: {
      label: 'Refuse & link to Welfare Aid',
      effects: { integrity: 14, budget: 10, reputation: 10, popularity: -6 },
      outcome: 'You kept club funds safe and helped him apply for official student aid.',
    },
  },
  {
    id: 'sc-20',
    character: 'Datuk K.',
    role: 'Wealthy Alumni Donor',
    accent: 'amber',
    prompt:
      '"I’ll donate RM 10,000 to your club scholarship fund—on one condition: guarantee the award goes to my nephew."',
    leftChoice: {
      label: 'Guarantee it to his nephew',
      effects: { integrity: -20, budget: 24, reputation: -18, popularity: -6 },
      outcome: 'Deserving B40 scholars lost out, sparking a campus petition.',
    },
    rightChoice: {
      label: 'Insist on merit & need criteria',
      effects: { integrity: 18, budget: -10, reputation: 18, popularity: 10 },
      outcome: 'He reduced his gift, but students praised your fairness and backbone!',
    },
  },
  {
    id: 'sc-21',
    character: 'Site Manager Lim',
    role: 'First-Job Engineering Boss',
    accent: 'sky',
    prompt:
      '"Sign off on this cheaper batch of safety helmets so we hit our quarterly cost KPI—nobody inspects the lab test anyway."',
    leftChoice: {
      label: 'Sign off to hit KPI',
      effects: { integrity: -24, budget: 18, reputation: -20, popularity: 5 },
      outcome: 'Dangerous negligence! A surprise DOSH check halted the entire project.',
    },
    rightChoice: {
      label: 'Refuse & demand SIRIM gear',
      effects: { integrity: 20, budget: -12, reputation: 18, popularity: -8 },
      outcome: 'Cost more upfront, yet you protected workers’ lives and company honor.',
    },
  },
  {
    id: 'sc-22',
    character: 'Freelance Client',
    role: 'Startup Founder',
    accent: 'rose',
    prompt:
      '"For the RM 500 poster design you made, invoice me RM 2,000 instead and refund me RM 1,500 cash so I can claim company tax relief."',
    leftChoice: {
      label: 'Issue the fake RM 2,000 bill',
      effects: { integrity: -22, budget: 12, reputation: -18, popularity: 0 },
      outcome: 'Tax fraud & money laundering! Never inflate invoices for kickbacks.',
    },
    rightChoice: {
      label: 'Invoice exact RM 500 only',
      effects: { integrity: 16, budget: -5, reputation: 14, popularity: 4 },
      outcome: 'Clean books! You kept your freelance reputation squeaky clean.',
    },
  },
];

export function shuffleScenarios() {
  const copy = [...SCENARIOS];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
