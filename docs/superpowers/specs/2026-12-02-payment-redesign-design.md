# Step 1: Stripe Checkout, delivery address, thank-you page

Decision (author): replace the on-site card form with Stripe's hosted Checkout page.
Note: the workshop brief mentions a Stripe Elements form; the author chose Checkout anyway.

- `POST /orders/checkout` recomputes the total from the cart, creates a Checkout Session and a
  `pending` order, returns the Stripe `url`.
- Stripe collects delivery address and phone; the webhook stores them on the order.
- `checkout.session.completed` (paid) marks the order `paid` (from `pending` or `failed`);
  `checkout.session.expired` marks it `failed`. Declined cards are retried on Stripe's page.
- `/confirmation/:id` is the thank-you page.
