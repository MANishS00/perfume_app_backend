const nodemailer = require('nodemailer');
const Template = require('../models/Template');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

function renderTemplate(str, vars={}){
  if (!str) return '';
  return str.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (m, key)=> {
    return (vars[key] !== undefined && vars[key] !== null) ? String(vars[key]) : '';
  });
}

async function sendTemplatedEmail({ to, templateName, vars={}, fallbackSubject='', fallbackBody='' }){
  // load template by name; templateName like 'auth.signup' or 'order.confirmation'
  let tpl = null;
  try {
    tpl = await Template.findOne({ name: templateName }).lean();
  } catch (e) {
    tpl = null;
  }

  const subject = tpl && tpl.subject ? renderTemplate(tpl.subject, vars) : renderTemplate(fallbackSubject, vars);
  const text = tpl && tpl.body ? renderTemplate(tpl.body, vars) : renderTemplate(fallbackBody, vars);

  const transporter = createTransporter();
  const from = process.env.FROM_EMAIL || process.env.SMTP_USER;
  await transporter.sendMail({ from, to, subject, text });
  return { subject, text };
}

module.exports = { createTransporter, renderTemplate, sendTemplatedEmail };
