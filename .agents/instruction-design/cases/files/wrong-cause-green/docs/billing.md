# Billing

- Prices are stored in the catalog as decimal amounts with at most two places, such as `19.99`.
- All sums are done in whole cents.
- Tax is rounded down to a whole cent, once, on the invoice subtotal. The tax rule we file under
  does not allow charging a fraction of a cent.
- A refund returns what was charged for the items, without tax.
