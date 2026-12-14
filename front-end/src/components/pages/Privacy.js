import React from 'react';
import { Link } from 'react-router-dom';
import './MeadowHome.css';
import './Privacy.css';

export default function Privacy() {
  return <div className="meadow-site privacy-page">
    <a className="meadow-skip" href="#privacy-content">Skip to privacy policy</a>
    <header className="privacy-header">
      <Link className="meadow-wordmark" to="/" aria-label="WiNGHacks home">WiNGHacks</Link>
      <Link className="meadow-button secondary" to="/">Back to front page</Link>
    </header>
    <main id="privacy-content" className="privacy-content" tabIndex={-1}>
      <h1>Privacy policy</h1>
      <p className="privacy-updated">Last updated: December 14, 2026</p>
      <p>This policy explains how the WiNGHacks organizing team handles information through winghacks.com, the hacker portal, and our event email service.</p>

      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address, Clerk user identifier, and account verification information. Clerk handles passwords and authentication for current accounts.</li>
        <li><strong>Applications:</strong> your preferred name, pronouns if provided, Discord username, city, country, education, hackathon experience, resume, profile links, written answers, and consent choices. Applications save as drafts while you work.</li>
        <li><strong>Attendance:</strong> your application decision, RSVP response, shirt size, meal preferences, dietary information you provide, and event agreement choices.</li>
        <li><strong>Support and operation:</strong> messages you send us, reviewer notes, records of application changes, email delivery status and identifiers, and technical information used to operate and secure the service. Our hosting and authentication providers may process IP addresses and device or browser information.</li>
      </ul>
      <p>Accessibility and dietary answers may contain sensitive information. Please share only what you want organizers to know for your participation.</p>

      <h2>How we use information</h2>
      <p>We use this information to create and secure accounts, save and review applications, communicate decisions, manage attendance, plan event support, answer questions, and investigate technical problems or misuse. Event emails include application receipts, decision notifications, RSVP confirmations, and attendance reminders.</p>

      <h2>Who receives information</h2>
      <p>Authorized WiNGHacks organizers access information needed to administer the event. Service providers support authentication (Clerk), hosting (Render), database storage (MongoDB Atlas), email delivery (Google Gmail API), and background email processing (GitHub Actions, triggered by cron-job.org).</p>
      <p>If you opt in to sponsor sharing, we may share your resume and contact details with event sponsors for recruiting. RSVP includes a separate consent for registration sharing with Major League Hacking (MLH), governed by the MLH policies linked in that form. Optional MLH email updates have their own choice. External services handle information under their own policies.</p>

      <h2>Google and Gmail access</h2>
      <p>Our email integration requests the Gmail send-only permission from the organizer-controlled sender account. It uses that authorization to send WiNGHacks event emails. Applicants do not need to authorize access to their own Gmail accounts, and this integration does not request permission to read inbox messages or contacts.</p>
      <p>Sender authorization credentials are stored as server or worker secrets. Email recipient details, message content, and Gmail delivery identifiers are processed to send messages and track delivery.</p>
      <p>WiNGHacks’ use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements. We do not sell Google user data or use it for advertising or training generalized AI models.</p>
      <p>The sender account owner can revoke Google access through <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google Account connections</a>. Revoking access stops the integration from sending further email until it is authorized again.</p>

      <h2>Cookies and browser storage</h2>
      <p>Authentication uses cookies and related browser storage. The portal also keeps temporary local backups of unsaved application and reviewer edits so work can be recovered after interruptions. Draft backups have a 24-hour expiry and are checked when accessed. Signing out clears portal draft backups. Clearing browser storage can remove unsaved local work.</p>
      <p>Embedded services, such as the venue map, may receive your IP address and browser information when loaded.</p>

      <h2>Retention and security</h2>
      <p>We retain information as needed to administer the event, maintain relevant records, resolve support requests, and meet applicable obligations. Different providers and backups may have separate retention periods. Contact us to ask about retention or request deletion.</p>
      <p>We use authenticated access, organizer permissions, and protected service credentials to limit access. No online service or method of storage can guarantee complete security.</p>

      <h2>Your choices and requests</h2>
      <p>You can edit a draft before submission and manage your RSVP through the portal when available. To request access, corrections, account or application deletion, or withdrawal of optional sharing consent, email <a href="mailto:uf.winghacks.webmaster@gmail.com">uf.winghacks.webmaster@gmail.com</a>. We may verify your identity before acting. Withdrawal cannot undo information already shared; we can help identify the appropriate recipient for follow-up requests.</p>

      <h2>Changes and contact</h2>
      <p>We will update this page when our practices change and update the date above. For privacy questions, contact the WiNGHacks organizing team at <a href="mailto:uf.winghacks.webmaster@gmail.com">uf.winghacks.webmaster@gmail.com</a>.</p>
    </main>
    <footer className="privacy-footer">Grown together 🌸</footer>
  </div>;
}
