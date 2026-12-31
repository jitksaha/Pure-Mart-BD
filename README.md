# Pure Mart BD — Ghorer Bazar Style E-Commerce Platform, Mobile App & Shopify-Style Admin Panel

**Pure Mart BD** is a full-stack, production-ready e-commerce ecosystem modeled after **Ghorer Bazar** (grocery, organic food & daily essentials), featuring a high-converting Next.js storefront, a **Shopify-style Admin Console**, **Customer & Business Mobile Apps (Expo / React Native)**, **Point of Sale (POS)**, **Multi-Vendor Marketplace**, and **AI-Powered Commerce Tools**.

> **Commercial Licensing Notice:**  
> To use, deploy, or operate this software commercially, you must obtain a valid commercial license from **[jitksaha.com](https://jitksaha.com)** or **[dynime.agency](https://dynime.agency)** under **[dynimegroup.com](https://dynimegroup.com)**. See [LICENSE](./LICENSE) for full terms.

---

## Key Features

### 1. Ghorer Bazar-Inspired E-Commerce Storefront (`Storify-main-app-v3.0`)
- **Modern Responsive Storefront:** Custom Pure Mart BD theme with compact header, category mega menu, Offer Zone & Brands showcase, and responsive mobile bottom navigation.
- **AI Visual Image Search:** Customers can upload or capture a product photo to search matching catalog items in real time.
- **Unified Smart Authentication:** Single `Mobile Number or Email` input with automatic detection — **SMS OTP** & Password login/registration for phone numbers, plus Email & Password / OAuth.
- **Guest & Logged-In Checkout:** Configurable guest checkout from Admin Panel, localStorage checkout persistence, dynamic Inside/Outside Dhaka shipping rates, coupon support, and unified Order Tracking (`/track-order`) by order ID, phone, or email.
- **Bilingual & Multi-Currency:** Seamless `EN / BN` language switching and `BDT / USD / EUR` currency switcher.
- **Structured Policy Center:** Parent `/policy` hub and `/p/[slug]` sub-pages with sticky sidebar navigation covering Terms & Conditions, Privacy Policy, Return & Refund, Shipping & Delivery, Cancellation, Exchange & Replacement, Warranty, Payment, Cookie, and Disclaimer policies.

### 2. Shopify-Style Admin Panel & Isolated Admin Console
- **Dedicated Admin Console Subdomain (`adminconsole.<domain>`):** Isolated operator portal where only **Admin, Staff, and Seller** accounts can sign in; `/admin` and admin login attempts on the public storefront domain are blocked (`404` / rejected).
- **Visual Storefront Builders:** Header Studio, Theme Customizer, Sliders, Dynamic Mega Menu, Footer Builder, and One-Click Cache Clear.
- **Order, Inventory & Finance Management:** Full order lifecycle, returns/refunds, quotes, abandoned checkouts, expenses, receivables, and analytics.
- **AI Sales Agent & AI Studio:** Built-in conversational AI sales assistant and AI product content/media authoring.
- **POS & Multi-Vendor Mode:** Toggleable multi-vendor marketplace and built-in Point of Sale system.

### 3. Payment & Courier Integrations
- **Payment Gateways:** Cash on Delivery (COD), **SSLCommerz** (server-to-server verification), **Stripe**, and bKash support.
- **Courier & Shipping:** **Steadfast Courier** (Packzy v1 API) one-click order dispatch, Shippo, and Shiprocket support.
- **Omnichannel Notifications:** SMS OTP & order alerts, Email/SMTP, Web Push, WhatsApp, and Messenger integrations.

### 4. Mobile Applications
- **Customer Mobile App (`storify-customer-app`):** Native iOS & Android shopping app built with Expo / React Native.
- **Business / Vendor / POS App (`storify-business-app`):** Mobile store management, order fulfillment, and POS companion app.

---

## Repository Structure

```text
├── Storify-main-app-v3.0/   # Next.js 16 + MongoDB Web Storefront, Admin Console & APIs
├── storify-customer-app/    # Expo / React Native Customer Mobile App
├── storify-business-app/    # Expo / React Native Business & Vendor Mobile App
├── Documentation/           # Setup and architecture documentation
├── LICENSE                  # Commercial Proprietary License
└── README.md
```

---

## Tech Stack
- **Web & API:** Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS, Better Auth
- **Database:** MongoDB 7 + Mongoose
- **Mobile:** Expo / React Native
- **Deployment:** Docker, Docker Compose, Nginx Reverse Proxy, Cloudflare DNS/SSL

---

## Commercial License & Support
This project is proprietary software. **Commercial use requires obtaining a license from:**
- **Website:** [https://jitksaha.com](https://jitksaha.com)
- **Agency:** [https://dynime.agency](https://dynime.agency)
- **Parent Group:** [https://dynimegroup.com](https://dynimegroup.com)

---

*Pure Mart BD — Quality Products | Trusted Service | Customer First*
