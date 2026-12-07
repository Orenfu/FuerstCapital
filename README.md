# Fuerst Capital

Static one-page site for fuerstcapital.com. Everything is in `index.html`; there is no build step.

- `CNAME` points GitHub Pages at fuerstcapital.com.
- The inquiry form posts to `api/contact.js`, a Vercel function that emails the inquiry through Resend. It needs the `RESEND_API_KEY` environment variable in the Vercel project.
