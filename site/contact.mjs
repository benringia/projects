// Reads the text of site/contact.json. Every message is fixed: it never holds the file's text.
const PLAIN_EMAIL = /^[^\s@<>"'&]+@[^\s@<>"'&]+\.[a-z]{2,}$/i;

export const parseContact = (text) => {
  let contact;
  try {
    contact = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('site/contact.json is not valid JSON (text not shown)');
  }
  const email = contact?.email;
  if (typeof email !== 'string' || !PLAIN_EMAIL.test(email)) {
    throw new Error('site/contact.json needs a plain email address in "email" (value not shown)');
  }
  return { email };
};
