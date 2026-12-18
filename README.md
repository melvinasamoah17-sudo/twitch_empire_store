# Twitchempire Store: setup guide

> **This is the Tailwind CSS version** (branch `tailwind`). It uses the same Firebase project, products, accounts and orders as the original site on `main`.
>
> **Styles:** the pages use Tailwind CSS classes. `src/app.css` holds the theme (TEHCS blue and orange, fonts) and shared pieces such as buttons and cards. It is built into `css/app.css`, which is committed, so Vercel needs no build step.
> After changing classes in `index.html`, `admin.html` or `js/store.js`, rebuild the CSS once and commit both:
>
> ```
> npm install      # first time only
> npm run build    # or: npm run watch while editing
> ```
>
> The store's code is in `js/store.js`.

A plain website (no build step). Products, photos and the owner login use Firebase; the site is hosted on Vercel.

- `index.html`: showroom, location picker and order page (sends the order to WhatsApp)
- `admin.html`: owner page to add, edit and delete products
- `config.js`: the only file you need to edit
- `firestore.rules`, `storage.rules`: security rules to paste into Firebase

Until `config.js` has your Firebase details the site runs in **demo mode**: products are saved only in the browser you use, which is handy for trying it out.

## 1. Firebase (about 10 minutes)

1. Go to console.firebase.google.com and open or create a project.
2. **Add a web app:** Project settings > General > Your apps > the `</>` icon. Copy the `firebaseConfig` values into `firebase: { ... }` in `config.js`.
3. **Owner login:** Build > Authentication > Get started > Sign-in method > enable **Email/Password**. Then Users > **Add user** with your email and a strong password. Copy the **User UID** shown next to it.
4. **Products database:** Build > Firestore Database > Create database (production mode; pick a region near your customers, such as `europe-west2` London). Open the **Rules** tab, paste in `firestore.rules` (it already lists the admin UIDs), and press Publish.
5. **Photos:** Photo storage needs the **Blaze** plan, and the plan is set per Firebase project. If this store has its own project, upgrade it: click **Upgrade** next to the plan name at the bottom of the left menu and choose the billing account you already use for your other app. When Storage asks for a location, pick `europe-west2` (London), the same as the database, so photos load quickly in the UK and Ghana. Google Cloud's free storage allowance covers only some US regions, so London storage is billed from the start, but product photos for a small store cost pennies a month. To avoid surprise charges, set a low budget alert at console.cloud.google.com > Billing > Budgets & alerts. Then go to Build > Storage > Get started. Open **Rules**, paste in `storage.rules`, and Publish.

## 2. Vercel

Either:
- **With GitHub:** put this folder in a GitHub repository, then in Vercel choose Add New > Project, import the repository, set Framework Preset to **Other**, leave the build command empty, and Deploy.
- **Without GitHub:** install Node.js, open a terminal in this folder and run `npx vercel` then `npx vercel --prod`.

After it deploys, copy your site's domain (for example `twitchempire-store.vercel.app`) into Firebase > Authentication > Settings > **Authorized domains**.

## 3. Start selling

1. Open `https://<your-site>/admin` (the owner page; `/admin.html` redirects there), sign in with the email and password from step 1.3, and add your products. Only the name and the GH₵ price are required:
   - **£ price** blank: UK customers see "UK price on request" and an **Ask** button that opens WhatsApp, and can't add it to their cart.
   - **Stock** blank: shown as "In stock" with no limit. Type `0` to show it as sold out.
   - **On offer?** Open "Add the old price" on a product and enter its old price. It shows crossed out with a "−%" badge, and the product appears under **Deals** on the home page. Clear it when the offer ends.
   - **Add many products at once** (under the form) takes one product per line: `Category | Name | GH₵ price | £ price | Sold per`. Names already in the shop are skipped. Add photos afterwards with **Edit**.
2. Share `https://<your-site>/` with customers.
3. Orders arrive on WhatsApp: Ghana customers go to +233 50 510 8071, everyone else to +44 7448 468070 (change these in `config.js`).

Stock does not go down by itself, because sales are confirmed on WhatsApp. Update quantities on the owner page after each sale.

**Customer reviews.** Signed-in customers rate the shop (1–5 stars) and write a review from their profile page (the "Write a review" button on the home page goes there). Each customer has one review, which they can edit or delete. New and edited reviews wait in the **Reviews** tab of `/admin`, where the number waiting is shown. Set a review to **Published** to show it on the home page, or **Hidden** to keep it off. The home page shows the average rating of the published reviews. Reviews are stored in the `reviews` collection, one document per customer, and `firestore.rules` checks every field. You can also add reviews by hand in `reviews` in `config.js`: real ones only, with the customer's permission.

## Adding another admin

1. In Firebase > Authentication > Users, click **Add user** with the new admin's email and a password, and copy their **User UID**.
2. Add that UID to the admin list in both `firestore.rules` and `storage.rules` (one line each, with a comma after the previous UID).
3. Publish both rule files again (in the console's **Rules** tabs, or with `firebase deploy --only firestore:rules,storage` from this folder).

## Customer accounts and orders

- Customers can create a profile on the **You** page (email and password, or Google). Signed-in customers see their orders and saved addresses there, and **Order again** puts a past order back in the cart at today's prices. Checkout and the order-sent page invite guests to sign in or create a profile.
- Orders always go to you on WhatsApp. Orders from signed-in customers are also saved, and appear on the owner page under **Orders**, where you set their status (New, Confirmed, On the way, Delivered, Cancelled). Customers see the status on their account page.
- Orders from customers who are not signed in are not saved; they arrive on WhatsApp only.
- Prices in a saved order come from the customer's browser, so always confirm the total on WhatsApp before taking payment.
- **Google sign-in:** add your site's domain (for example `twitchempirestore.vercel.app`) in Firebase > Authentication > Settings > **Authorized domains**.
- After changing `firestore.rules`, publish it again (`firebase deploy --only firestore:rules`).
