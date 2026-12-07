// Receives the inquiry form and emails it to the site owner through Resend.
const TO = 'oren@fuerstech.com';
const FROM = 'Fuerst Capital Website <forms@fuerstech.com>';
const FIELDS = [
  ['name', 'Full name', 200, true],
  ['email', 'Email', 200, true],
  ['institution', 'Institution', 200, false],
  ['country', 'Country of residence', 100, true],
  ['investorType', 'Investor type', 100, true],
  ['message', 'Message', 4000, false],
];
const clean = (v, max) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max);
const oneLine = (v) => v.replace(/[\n\t]+/g, ' ');

module.exports = async (req, res) => {
  const wantsJson = (req.headers['content-type'] || '').includes('application/json');
  const done = (status, ok, msg) => {
    if (wantsJson) return res.status(status).json({ ok, message: msg });
    res.statusCode = 303;
    res.setHeader('Location', ok ? '/?sent=1#contact' : '/?sent=0#contact');
    return res.end();
  };
  if (req.method !== 'POST') return done(405, false, 'Method not allowed.');

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (clean(body.company_site, 200)) return done(200, true, 'Thank you.'); // honeypot: pretend success

  const data = {};
  for (const [key, label, max, required] of FIELDS) {
    data[key] = clean(body[key], max);
    if (required && !data[key]) return done(400, false, label + ' is required.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return done(400, false, 'Please enter a valid email address.');
  if (!body.qualified) return done(400, false, 'Please confirm that you are a qualified investor.');
  if (!process.env.RESEND_API_KEY) return done(500, false, 'The form is not configured yet. Please try again later.');

  const text = FIELDS.map(([key, label]) => label + ': ' + (data[key] || '-')).join('\n')
    + '\nQualified investor confirmation: Confirmed\n\nSent from the inquiry form on fuerstcapital.com';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: data.email,
        subject: 'Fuerst Capital: investor inquiry from ' + oneLine(data.name),
        text,
      }),
    });
    if (!r.ok) {
      console.error('Resend error', r.status, await r.text());
      return done(502, false, 'We could not send your request. Please try again in a few minutes.');
    }
  } catch (e) {
    console.error('Resend request failed', e);
    return done(502, false, 'We could not send your request. Please try again in a few minutes.');
  }
  return done(200, true, 'Thank you. Your request was sent and we will reply personally.');
};
