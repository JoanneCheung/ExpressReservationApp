UPDATE_GUIDE.md

# Lunchly - Further Study Features Implemented ✅

## Overview
All further study features have been successfully implemented:
1. ✅ **Search Functionality** - Search customers by name
2. ✅ **Best Customers** - Top 10 by reservation count
3. ✅ **Getters/Setters** - Property validation throughout
4. ✅ **Edit Reservations** - Full CRUD for reservations

---

## 1. Search Functionality 🔍

### Implementation
**Location:** `models/customer.js`, `routes.js`, `templates/base.html`, `templates/customer_list.html`

### Features
- Search bar in navigation (available on all pages)
- Case-insensitive search using PostgreSQL `ILIKE`
- Searches both first name and last name
- Shows results count and search term
- "Clear Search" button to return to full list

### Usage
1. Type customer name in search bar (navbar)
2. Press "Search" or hit Enter
3. See filtered results
4. Click "Clear Search" to see all customers

### Technical Details
```javascript
// In Customer model
static async search(searchTerm) {
  const results = await db.query(
    `SELECT id, first_name AS "firstName", last_name AS "lastName", 
     phone, notes FROM customers
     WHERE first_name ILIKE $1 OR last_name ILIKE $1
     ORDER BY last_name, first_name`,
    [`%${searchTerm}%`]
  );
  return results.rows.map(c => new Customer(c));
}
```

### Test It
```bash
# Visit homepage
http://localhost:3000

# Search for "John"
http://localhost:3000/?search=John

# Search for "Smith"
http://localhost:3000/?search=Smith
```

---

## 2. Best Customers 🏆

### Implementation
**Location:** `models/customer.js`, `routes.js`, `templates/best_customers.html`

### Features
- Shows top 10 customers by reservation count
- SQL-based counting (efficient, not in JavaScript)
- Displays rank with medals (🥇🥈🥉) for top 3
- Shows total reservation count per customer
- Includes customers with zero reservations
- Link directly to customer details

### Usage
1. Click "Best Customers" in navbar
2. View ranked list with reservation counts
3. Click on any customer name to see details

### Technical Details
```javascript
// In Customer model
static async getBestCustomers() {
  const results = await db.query(
    `SELECT c.id, c.first_name AS "firstName", 
     c.last_name AS "lastName", c.phone, c.notes,
     COUNT(r.id) AS "reservationCount"
     FROM customers c
     LEFT JOIN reservations r ON c.id = r.customer_id
     GROUP BY c.id
     ORDER BY "reservationCount" DESC
     LIMIT 10`
  );
  return results.rows.map(c => new Customer(c));
}
```

### Test It
```bash
# View best customers
http://localhost:3000/best/

# Add more reservations to a customer to see rankings change
# Customer with most reservations will be #1
```

---

## 3. Getters/Setters with Validation ⚡

### Implementation
**Location:** `models/customer.js`, `models/reservation.js`

### Customer Model - Getters/Setters

#### `fullName` (Getter)
- **Before:** `customer.fullName()` (method with parentheses)
- **After:** `customer.fullName` (getter, no parentheses!)
- **Benefit:** Cleaner syntax, looks like a property

```javascript
get fullName() {
  return `${this.firstName} ${this.lastName}`;
}

// Usage:
console.log(customer.fullName);  // ✅ Clean!
// NOT: customer.fullName()
```

#### `notes` (Getter/Setter)
- **Validation:** Prevents `null` or `undefined` values
- **Default:** Empty string if no value provided
- **Benefit:** Consistent data, no null errors

```javascript
get notes() {
  return this._notes;
}

set notes(val) {
  this._notes = val || '';
}

// Usage:
customer.notes = null;  // Automatically becomes ''
console.log(customer.notes);  // '' (not null)
```

### Reservation Model - Getters/Setters

#### `numGuests` (Getter/Setter)
- **Validation:** Must be at least 1
- **Error:** Throws error if less than 1
- **Benefit:** Data integrity, prevents invalid reservations

```javascript
get numGuests() {
  return this._numGuests;
}

set numGuests(val) {
  if (val < 1) {
    throw new Error("Reservation must have at least 1 guest");
  }
  this._numGuests = val;
}

// Usage:
reservation.numGuests = 0;  // ❌ Throws error!
reservation.numGuests = 5;  // ✅ Works fine
```

#### `startAt` (Getter/Setter)
- **Validation:** Must be a valid Date object
- **Auto-convert:** Converts strings to Date objects
- **Error:** Throws error for invalid dates
- **Benefit:** Type safety, consistent date handling

```javascript
get startAt() {
  return this._startAt;
}

set startAt(val) {
  if (!(val instanceof Date) && isNaN(Date.parse(val))) {
    throw new Error("startAt must be a valid date");
  }
  this._startAt = val instanceof Date ? val : new Date(val);
}

// Usage:
reservation.startAt = "2025-10-15";  // ✅ Auto-converts to Date
reservation.startAt = new Date();     // ✅ Works
reservation.startAt = "invalid";      // ❌ Throws error!
```

#### `customerId` (Getter/Setter)
- **Validation:** Cannot be changed after initial assignment
- **Error:** Throws error on reassignment attempt
- **Benefit:** Prevents accidental data corruption

```javascript
get customerId() {
  return this._customerId;
}

set customerId(val) {
  if (this._customerId && this._customerId !== val) {
    throw new Error("Cannot change customer ID of existing reservation");
  }
  this._customerId = val;
}

// Usage:
reservation.customerId = 5;   // ✅ First assignment
reservation.customerId = 10;  // ❌ Throws error! Can't change
```

#### `notes` (Getter/Setter)
- **Validation:** Prevents `null` or `undefined` values
- **Default:** Empty string
- **Benefit:** Consistent data handling

```javascript
get notes() {
  return this._notes;
}

set notes(val) {
  this._notes = val || '';
}
```

### Testing Validation

```javascript
// Test in Node REPL or routes
const { Customer, Reservation } = require('./models');

// Customer tests
let customer = new Customer({firstName: 'John', lastName: 'Doe'});
console.log(customer.fullName);  // "John Doe" (no parentheses!)
customer.notes = null;
console.log(customer.notes);     // "" (empty string, not null)

// Reservation tests
let reservation = new Reservation({
  customerId: 1,
  numGuests: 2,
  startAt: new Date(),
  notes: 'Test'
});

// Try invalid operations
try {
  reservation.numGuests = 0;  // Should throw error
} catch (e) {
  console.log(e.message);  // "Reservation must have at least 1 guest"
}

try {
  reservation.customerId = 999;  // Should throw error
} catch (e) {
  console.log(e.message);  // "Cannot change customer ID..."
}

try {
  reservation.startAt = "not a date";  // Should throw error
} catch (e) {
  console.log(e.message);  // "startAt must be a valid date"
}
```

---

## 4. Edit Reservations ✏️

### Implementation
**Location:** `routes.js`, `templates/reservation_edit_form.html`, `templates/customer_detail.html`

### Features
- Edit button on each reservation (customer detail page)
- Dedicated edit form with current values pre-filled
- Validation (same as adding reservations)
- Can update date/time, guest count, and notes
- Cannot change customer ID (protected by setter)
- Redirects back to customer page after save

### Routes Added

#### GET `/reservations/:id/edit/`
- Shows edit form for a specific reservation
- Displays customer name and current values
- Has Cancel button to return without saving

#### POST `/reservations/:id/edit/`
- Processes the edit form
- Updates reservation in database
- Uses getters/setters for validation
- Redirects to customer detail page

### Usage
1. Go to any customer detail page
2. Find a reservation in the list
3. Click "Edit" button next to the reservation
4. Update any fields (date/time, guests, notes)
5. Click "Save Changes" or "Cancel"

### Technical Details
```javascript
// GET edit form
router.get("/reservations/:id/edit/", async function(req, res, next) {
  const reservation = await Reservation.get(req.params.id);
  const customer = await Customer.get(reservation.customerId);
  return res.render("reservation_edit_form.html", { reservation, customer });
});

// POST edit form
router.post("/reservations/:id/edit/", async function(req, res, next) {
  const reservation = await Reservation.get(req.params.id);
  reservation.startAt = new Date(req.body.startAt);
  reservation.numGuests = req.body.numGuests;
  reservation.notes = req.body.notes;
  await reservation.save();
  return res.redirect(`/${reservation.customerId}/`);
});
```

### Test It
```bash
# 1. Go to a customer with reservations
http://localhost:3000/1/

# 2. Click "Edit" on any reservation
# 3. Change the number of guests or date
# 4. Save and see updated reservation

# Test validation:
# - Try setting guests to 0 (should fail)
# - Try invalid date format (should fail)
```

---

## Complete Route List 🗺️

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | List all customers (with optional search) |
| GET | `/add/` | Show add customer form |
| POST | `/add/` | Create new customer |
| GET | `/:id/` | Show customer details & reservations |
| GET | `/:id/edit/` | Show edit customer form |
| POST | `/:id/edit/` | Update customer |
| POST | `/:id/add-reservation/` | Add reservation for customer |
| GET | `/best/` | Show top 10 customers |
| GET | `/reservations/:id/edit/` | Show edit reservation form |
| POST | `/reservations/:id/edit/` | Update reservation |

---

## Updated File Structure 📁

```
lunchly/
├── app.js
├── server.js
├── routes.js                    # ✨ Updated with new routes
├── db.js
├── data.sql
├── package.json
├── models/
│   ├── customer.js              # ✨ Added search, bestCustomers, getters/setters
│   └── reservation.js           # ✨ Added get(), getters/setters with validation
└── templates/
    ├── base.html                # ✨ Added search form and Best Customers link
    ├── customer_list.html       # ✨ Added search results display
    ├── customer_detail.html     # ✨ Added Edit buttons on reservations
    ├── customer_new_form.html
    ├── customer_edit_form.html
    ├── best_customers.html      # ✨ NEW - Top 10 customers page
    ├── reservation_edit_form.html  # ✨ NEW - Edit reservation form
    └── error.html
```

---

## Testing Checklist ✅

### Search Functionality
- [ ] Search for existing customer by first name
- [ ] Search for existing customer by last name
- [ ] Search with partial name (e.g., "Jo" finds "John")
- [ ] Search for non-existent customer (shows empty results)
- [ ] Clear search to see all customers again
- [ ] Case-insensitive search works (e.g., "JOHN" finds "John")

### Best Customers
- [ ] View best customers page
- [ ] See top 10 customers ranked by reservations
- [ ] Verify medals show for top 3
- [ ] Click on customer name goes to detail page
- [ ] Add more reservations and see rankings update

### Getters/Setters - Customer
- [ ] Access `customer.fullName` without parentheses
- [ ] Set notes to null, verify it becomes empty string
- [ ] Templates display fullName correctly

### Getters/Setters - Reservation
- [ ] Try setting numGuests to 0 (should error)
- [ ] Try setting numGuests to negative (should error)
- [ ] Try changing customerId after creation (should error)
- [ ] Set startAt with string date (should auto-convert)
- [ ] Try setting invalid startAt (should error)
- [ ] Set notes to null (should become empty string)

### Edit Reservations
- [ ] Click Edit on a reservation
- [ ] See current values pre-filled
- [ ] Update date/time successfully
- [ ] Update number of guests successfully
- [ ] Update notes successfully
- [ ] Cancel returns to customer page
- [ ] Save redirects to customer page with updated data
- [ ] Try invalid data (0 guests) - should show error

---

## Key Benefits of Implementation 🎯

### 1. Better User Experience
- ✅ Fast customer lookup with search
- ✅ Easy identification of best customers
- ✅ Full CRUD operations on reservations
- ✅ Intuitive navigation and forms

### 2. Data Integrity
- ✅ Validation prevents invalid data
- ✅ Type safety with Date conversions
- ✅ Protection against null/undefined
- ✅ Immutable customer IDs on reservations

### 3. Code Quality
- ✅ Cleaner syntax with getters (no parentheses!)
- ✅ SQL-based aggregations (fast, efficient)
- ✅ Consistent error handling
- ✅ Reusable model methods

### 4. Maintainability
- ✅ Validation logic in one place (models)
- ✅ Clear separation of concerns
- ✅ Easy to add more validations
- ✅ Well-documented code

---

## Quick Start with New Features 🚀

```bash
# 1. Make sure all updated files are in place
# (Copy from artifacts: customer.js, reservation.js, routes.js, all templates)

# 2. Restart server
npm start

# 3. Test search
# Visit http://localhost:3000
# Type "John" in search bar → Search

# 4. Test best customers
# Click "Best Customers" in navbar

# 5. Test edit reservation
# Go to any customer → Click "Edit" on a reservation

# 6. Test getters/setters validation
# Try creating reservation with 0 guests (should fail)
# Try editing and setting invalid data
```

---

## Common Issues & Solutions 🔧

### Error: "Cannot read property 'fullName' of undefined"
**Solution:** Make sure you updated templates to use `customer.fullName` (no parentheses)

### Error: "Reservation must have at least 1 guest"
**Expected!** This is validation working. Don't try to create/edit with 0 or negative guests.

### Error: "Cannot change customer ID"
**Expected!** This protection prevents data corruption. Create new reservation instead.

### Search returns no results
- Check database has matching customers
- Search is case-insensitive but requires partial match
- Clear search to see all customers

### Best customers page empty
- Add some reservations first
- Page shows up to 10 customers (even with 0 reservations)
- Check database connection

---

## What's Next? 🎨

You can continue enhancing Lunchly with:

1. **Middle name support**
   - Add optional middle_name column
   - Update fullName getter to include middle name

2. **Delete reservations**
   - Add DELETE route and button
   - Add confirmation dialog

3. **Delete customers**
   - Add CASCADE delete or prevent if has reservations
   - Add confirmation dialog

4. **Advanced search**
   - Search by phone number
   - Search by notes content
   - Date range filter for reservations

5. **Statistics dashboard**
   - Total customers
   - Total reservations
   - Average party size
   - Most popular time slots

6. **Export data**
   - Export customer list to CSV
   - Export reservations to CSV
   - Generate printable reports

7. **Tests**
   - Write Jest tests for models
   - Write Supertest tests for routes
   - Test validation errors

---

**All further study features complete! 🎉**

Need help with anything else or want to add more features?