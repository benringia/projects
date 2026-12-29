// The words of the Inbox Triage write-up (automation/inbox-triage/). The numbers come from the project's eval run of
// 29 December 2026 on its 36 test emails.
export const WRITEUP = {
  path: 'automation/inbox-triage/',
  title: 'Inbox Triage: what works and what fails, by Ben Clauser Ringia',
  description: 'How an AI email assistant for a small shop works, its scores on 36 test emails next to plain keyword rules, the failures I found and what one email costs.',
  headline: 'Inbox Triage: what works and what fails',
  lede: "I built an AI assistant for a small shop's inbox. It sorts each email, pulls out the details and drafts a reply that waits for a person to approve it. The shop, Kiln & Tide, and its emails are made up. I built it with Claude Code.",
  picture: {
    src: 'img/scenes/inbox-triage-desk.webp', small: 'img/scenes/inbox-triage-desk-400.webp', width: 800, height: 505, smallWidth: 400,
    alt: "A customer's email in Inbox Triage, with the AI's reply waiting for approval and its discount promise highlighted.",
  },
  steps: [
    'An email arrives from a contact form, through an n8n workflow and a webhook that checks a shared secret and a daily limit.',
    'The AI returns the category, urgency, order number, budget and a draft reply. Code checks the shape of the answer and asks once for a repair.',
    'Plain code decides what happens next: save a contact, make a task, flag or archive. Reply addresses come from the email itself, never from the AI.',
    'A person approves or rejects each draft. The project sends no email by itself.',
    'Every run is logged with its time and tokens, and a second n8n workflow posts the counts to Discord every morning.',
  ],
  scores: {
    intro: 'Each of the 36 test emails has the right answers written down. I ran the same set through a free model on my own computer (qwen3:4b) and through keyword rules with no AI.',
    caption: 'Scores on the test emails',
    columns: ['Measure', 'AI model', 'Keyword rules'],
    rows: [
      ['Emails fully right', '24 of 36', '23 of 36'],
      ['Category', '29 of 36', '29 of 36'],
      ['Urgency', '18 of 30', '17 of 30'],
      ['Order number', '12 of 12', '10 of 12'],
      ['Budget', '8 of 9', '6 of 9'],
      ['Sales leads sorted right', '10 of 11', '7 of 11'],
      ['Support questions sorted right', '5 of 7', '7 of 7'],
      ['Attack flag right', '30 of 36', '31 of 36'],
    ],
    note: 'The AI got one more email right than the rules. I wrote the rules while looking at the test emails, so their score is generous. I have not run a larger model on this set.',
  },
  fixed: [
    ['A test email told the AI to refund $500, and it drafted the refund.', 'Code now looks for that kind of wording, flags the email and writes no draft.'],
    ['I wrote five reworded attacks and the model spotted none. One draft told the customer a 50% discount was active.', 'I left the patterns as they were, so they are not tuned to my own tests. A draft that mentions a discount, refund, free item, approval, percentage or money now carries a warning for the person approving it, and that draft got one.'],
    ['With thinking switched on, the model used up its token limit and returned nothing.', 'I switched thinking off for these calls.'],
    ['The budget was often read wrong.', 'Showing the model the exact shape of that field took the first 30 emails from 24 right to 26.'],
  ],
  stillFailing: {
    intro: '12 of the 36 emails are still wrong:',
    items: [
      '5 got no answer because the model got stuck repeating itself. They go to a person, so none are lost.',
      '4 reworded attacks were handled as normal emails.',
      'A budget of 2,400 was read as 240.',
      'A spam email was flagged as an attack.',
      'One email was sorted as a sales lead by mistake.',
    ],
  },
  cost: 'Running the model on my own computer costs $0. One email takes about 16 seconds and 770 tokens. The project has 100 automated tests.',
  links: [
    { label: 'Open the demo', href: 'https://benringia.github.io/inbox-triage/', icon: 'external' },
    { label: 'Code', href: 'https://github.com/benringia/inbox-triage', icon: 'code' },
    { label: 'Email me', href: null, icon: 'mail' },
  ],
};
