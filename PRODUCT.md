# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
Next.js App Router, TypeScript, MongoDB, and LINE LIFF. The user specified this stack.

## Users
- Primary: people with heart failure who record daily health measurements and symptoms, often on a phone.
- Secondary: nurses who review today's submissions and each patient's history.

## Product Purpose
Provide a daily health diary and a nurse dashboard for reviewing patient submissions.

## Capabilities and Constraints
- Patients sign in with LINE. A LINE account without a patient profile is directed to registration.
- Registered patients can reopen the personal information page and update their profile.
- Registration collects first name, last name, Thai phone number (10 digits beginning with 09, 08, or 06), sex (male/female), and age (1–120).
- A patient can save or edit one entry per Thailand calendar day. Each entry records weight, swelling, breathlessness, sleep, blood pressure, pulse, diuretic doses, and notes about activities or other symptoms.
- The patient dashboard shows the latest three weights and status summaries based on the rules in the supplied brief.
- Nurses sign in with the configured admin username and password, see which patients have submitted today, and open each patient's history.
- The interface should be readable and easy to use for older adults. No hospital identity or visual guidelines were supplied.
- The interface is in Thai. Dates use Asia/Bangkok.

## Product Principles
- Make daily recording straightforward on a phone.
- Keep patient records tied to the authenticated LINE account.
- Give nurses a clear view of today's submissions and patient history.

## Accessibility & Inclusion
Use large readable type, clear contrast, generous touch targets, and plain Thai labels suitable for older adults.
