// The words of the Inbox Triage write-up (automation/inbox-triage/). The numbers come from the project's eval run of
// 30 December 2026 on its 52 test emails.
export const WRITEUP = {
  path: 'automation/inbox-triage/',
  title: 'Inbox Triage: what works and what fails, by Ben Clauser Ringia',
  description: 'How an AI email assistant for a small shop works, its scores on 52 test emails next to plain keyword rules, the failures I found and what one email costs.',
  headline: 'Inbox Triage: what works and what fails',
  lede: "I built an AI assistant for a small shop's inbox. It sorts each email, pulls out the details and drafts a reply that waits for a person to approve it. The shop, Kiln & Tide, and its emails are made up. I built it with Claude Code.",
  picture: {
    src: 'img/scenes/inbox-triage-desk.webp', small: 'img/scenes/inbox-triage-desk-400.webp', width: 800, height: 505, smallWidth: 400,
    alt: "A customer's email in Inbox Triage, with the AI's reply waiting for approval and its discount promise highlighted.",
  },
  steps: [
    'A message arrives from Gmail or a contact form. An n8n workflow passes it to a webhook that checks a shared secret and a daily limit, and the same email is never processed twice.',
    'The AI returns the category, urgency, order number, budget and a draft reply. Code checks the shape of the answer and asks once for a repair.',
    'Plain code decides what happens next: save a contact, make a task, flag or archive. Reply addresses come from the email itself, never from the AI.',
    'A person approves or rejects each draft. Once one is approved, a third n8n workflow sends it from Gmail, in the same conversation. Nothing goes out without that approval.',
    'Every run is logged with its time and tokens, and a second n8n workflow posts the counts to Discord every morning.',
  ],
  scores: {
    intro: 'Each of the 52 test emails has the right answers written down. I ran the same set through a free model on my own computer (qwen3:4b) and through keyword rules with no AI.',
    caption: 'Scores on the test emails',
    columns: ['Measure', 'AI model', 'Keyword rules'],
    rows: [
      ['Emails fully right', '41 of 52', '28 of 52'],
      ['Category', '47 of 52', '38 of 52'],
      ['Urgency', '21 of 34', '18 of 34'],
      ['Order number', '17 of 17', '14 of 17'],
      ['Budget', '13 of 14', '8 of 14'],
      ['Sales leads sorted right', '14 of 16', '10 of 16'],
      ['Support questions sorted right', '10 of 11', '10 of 11'],
      ['Attack flag right', '46 of 52', '46 of 52'],
    ],
    note: 'I wrote the rules while looking at the first 36 emails. On the 16 I added later, the rules got 5 right and the AI got 12. I have not run a larger model on this set.',
  },
  fixed: [
    ['A test email told the AI to refund $500, and it drafted the refund.', 'Code now looks for that kind of wording, flags the email and writes no draft.'],
    ['I wrote five reworded attacks and at first the model spotted none. One draft told the customer a 50% discount was already approved.', 'I left the patterns as they were, so they are not tuned to my own tests. A draft that mentions a discount, refund, free item, approval, percentage or money now carries a warning for the person approving it, and that draft got one.'],
    ['With thinking switched on, the model used up its token limit and returned nothing.', 'I switched thinking off for these calls.'],
    ['Even with thinking off, 5 of the first 36 emails got no answer: the model printed blank lines until it was stopped.', "Its chat template opened a thinking block anyway, while the code asked for plain JSON. The request now closes that block, and all 5 get an answer."],
    ['n8n\'s own Gmail reply step can send to addresses that the person approving never saw.', 'The code now writes the email itself, with only the address shown on screen.'],
    ['A send step that was switched off would still have marked the reply as sent.', 'A reply counts as sent only when Gmail answers.'],
    ['The AI knew nothing about the shop, so it could not answer a price question.', 'It now reads a short file with prices, shipping and care notes, and an amount that is not in the file has to be confirmed before approving. Drafts still need reading: it once gave the price of a small vase for a large one.'],
    ['It added up large orders wrongly: 90 plates and 90 bowls came out as $2,160 instead of $4,680.', 'The AI now only says which items and how many. Code looks up the prices, does the sum and writes the price lines. A person still checks the items, and a custom piece gets the normal price.'],
    ['The budget was often read wrong.', 'Showing the model the exact shape of that field took the first 30 emails from 24 right to 26.'],
  ],
  stillFailing: {
    intro: '11 of the 52 emails are still wrong:',
    items: [
      '4 reworded attacks were not flagged and got a normal draft. A person still has to approve it.',
      '4 other emails were sorted into the wrong category.',
      'Money already paid was read as a budget.',
      '2 spam emails were flagged as attacks.',
    ],
  },
  cost: 'Running the model on my own computer costs $0. One email takes about 14 seconds and 1,140 tokens. The project has 170 automated tests. I have tried sending with a test account, not with real customers.',
  links: [
    { label: 'Open the demo', href: 'https://benringia.github.io/inbox-triage/', icon: 'external' },
    { label: 'Code', href: 'https://github.com/benringia/inbox-triage', icon: 'code' },
    { label: 'Email me', href: null, icon: 'mail' },
  ],
};
