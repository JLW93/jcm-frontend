// Contact form handler: emails each submission to the business Gmail inbox.
// Served by Netlify at /api/sendmail (see `config` below).
//
// Required environment variable (Netlify > Site configuration > Environment variables):
//   GMAIL_APP_PASSWORD  - the Gmail app password for the business account
// Optional:
//   GMAIL_USER          - defaults to jcmlawnservices.ky@gmail.com

import nodemailer from 'nodemailer';

export const config = { path: '/api/sendmail' };

const GMAIL_USER = process.env.GMAIL_USER || 'jcmlawnservices.ky@gmail.com';

// Created once and reused while the function instance stays warm.
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
});

const SUBJECTS = {
    quote: '[QUOTE] Customer Contact Request',
    schedule_service: '[SERVICE] Customer Contact Request',
};

const LIMITS = { first_name: 15, last_name: 15, email: 30, message: 200 };

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Returns cleaned form data, or null if the submission is invalid.
function validate(body) {
    const data = {
        first_name: text(body.first_name),
        last_name: text(body.last_name),
        email: text(body.email),
        phone: text(body.phone).replace(/\D/g, ''),
        date: text(body.date),
        desired_service: text(body.desired_service),
        message: text(body.message),
        type_of_service: (Array.isArray(body.type_of_service) ? body.type_of_service : [])
            .map(text)
            .filter(Boolean)
            .slice(0, 10),
    };

    const tooLong = Object.entries(LIMITS).some(([key, max]) => data[key].length > max);
    const validEmail = !data.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email);

    if (
        !data.first_name ||
        tooLong ||
        !validEmail ||
        data.phone.length !== 10 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
        !SUBJECTS[data.desired_service] ||
        data.type_of_service.some((s) => s.length > 50)
    ) {
        return null;
    }
    return data;
}

const formatPhone = (digits) => `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;

function buildEmail(data) {
    const e = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, escapeHtml(Array.isArray(value) ? value.join(', ') : value)]),
    );
    return {
        from: GMAIL_USER,
        to: GMAIL_USER,
        replyTo: data.email || undefined,
        subject: SUBJECTS[data.desired_service],
        html: `
            <h1>Name: ${e.first_name} ${e.last_name}</h1>
            <h2>Phone Number: ${formatPhone(data.phone)}</h2>
            <h3>Email Address: ${e.email}</h3>
            <h3>Requested date of service: ${e.date}</h3>
            <h3>Service(s) requested: ${e.type_of_service}</h3>
            <p><strong>Message:</strong> ${e.message}</p>
        `,
    };
}

export default async (req) => {
    if (req.method !== 'POST') {
        return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
    }

    let body;
    try {
        body = await req.json();
    } catch {
        return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    // Honeypot: real visitors never see or fill the "company" field; bots usually do.
    // Pretend it worked so the bot doesn't retry.
    if (text(body?.company)) {
        return Response.json({ success: true });
    }

    const data = validate(body ?? {});
    if (!data) {
        return Response.json({ error: 'Invalid form data' }, { status: 400 });
    }

    try {
        await transporter.sendMail(buildEmail(data));
        return Response.json({ success: true });
    } catch (error) {
        console.error('sendMail failed:', error.message);
        return Response.json({ error: 'Internal Server Error' }, { status: 500 });
    }
};
