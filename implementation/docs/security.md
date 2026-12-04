# Security Architecture & Best Practices

## 1. Authentication & Tokens
- **Access Tokens**: Short-lived JWTs (2 hours) signed with server secret (`JWT_SECRET`).
- **Refresh Tokens**: Long-lived tokens (7 days) signed with separate secret (`JWT_REFRESH_SECRET`) stored safely.
- **Passwords**: Hashed with `bcryptjs` using 10 rounds of salt generation. Passwords are never returned in responses.

## 2. Server-Authoritative Integrity
- Prices received from the browser are never trusted; pricing is verified against the database during cart calculation and order placement.
- Stock is validated atomically before order creation to prevent overselling.
- Role-based authorization (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `STAFF`, `CUSTOMER`) is verified server-side on every restricted route.

## 3. Payment Safety
- Raw credit card numbers and CVV codes are never stored in the database.
- Uses Stripe Payment Intent tokens and client secrets.
