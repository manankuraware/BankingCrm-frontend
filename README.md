# Banking CRM — Frontend (Group D4)

A 4-tier hierarchical Banking CRM frontend built with **React.js**, **Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)**, **Tailwind CSS v4** (Orange theme), **Framer Motion**, and **Aceternity UI**-inspired components.

## Authentication

- Managed via Redux (`src/store/slices/authSlice.js`).
- Master login credentials:
  - **Name / Username**: `admin`
  - **Password**: `admin`
- Supports Customer account registration (`registerAccount` thunk) as well as role-based switching across all 4 tiers for the master account.

## Run Locally

```bash
npm install
npm run dev
```
