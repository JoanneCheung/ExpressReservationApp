/** Routes for Lunchly */

const express = require("express");
const router = new express.Router();

const Customer = require("./models/customer");
const Reservation = require("./models/reservation");

/** Homepage: show list of customers. */

router.get("/", async function(req, res, next) {
  try {
    const searchTerm = req.query.search;
    let customers;
    
    if (searchTerm) {
      customers = await Customer.search(searchTerm);
    } else {
      customers = await Customer.all();
    }
    
    return res.render("customer_list.html", { customers, searchTerm });
  } catch (err) {
    return next(err);
  }
});

/** Advanced search page */


router.get("/stats/", async function(req, res, next) {
  try {
    const stats = await Customer.getStatistics();
    return res.render("statistics.html", { stats });
  } catch (err) {
    return next(err);
  }
});

/** Export customers to CSV */

router.get("/export/customers/", async function(req, res, next) {
  try {
    const csv = await Customer.exportToCSV();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=customers.csv');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

/** Export reservations to CSV */

router.get("/export/reservations/", async function(req, res, next) {
  try {
    const csv = await Reservation.exportToCSV();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=reservations.csv');
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

/** Form to add a new customer. */

router.get("/add/", async function(req, res, next) {
  try {
    return res.render("customer_new_form.html");
  } catch (err) {
    return next(err);
  }
});

/** Handle adding a new customer. */

router.post("/add/", async function(req, res, next) {
  try {
    const firstName = req.body.firstName;
    const middleName = req.body.middleName || null;
    const lastName = req.body.lastName;
    const phone = req.body.phone;
    const notes = req.body.notes;

    const customer = new Customer({ firstName, middleName, lastName, phone, notes });
    await customer.save();

    return res.redirect(`/${customer.id}/`);
  } catch (err) {
    return next(err);
  }
});

/** Show best customers page */

router.get("/best/", async function(req, res, next) {
  try {
    const customers = await Customer.getBestCustomers();
    return res.render("best_customers.html", { customers });
  } catch (err) {
    return next(err);
  }
});

/** Show a customer, given their ID. */

router.get("/:id/", async function(req, res, next) {
  try {
    const customer = await Customer.get(req.params.id);
    const reservations = await customer.getReservations();

    return res.render("customer_detail.html", { customer, reservations });
  } catch (err) {
    return next(err);
  }
});

/** Form to edit a customer. */

router.get("/:id/edit/", async function(req, res, next) {
  try {
    const customer = await Customer.get(req.params.id);

    res.render("customer_edit_form.html", { customer });
  } catch (err) {
    return next(err);
  }
});

/** Handle editing a customer. */

router.post("/:id/edit/", async function(req, res, next) {
  try {
    const customer = await Customer.get(req.params.id);
    customer.firstName = req.body.firstName;
    customer.middleName = req.body.middleName || null;
    customer.lastName = req.body.lastName;
    customer.phone = req.body.phone;
    customer.notes = req.body.notes;
    await customer.save();

    return res.redirect(`/${customer.id}/`);
  } catch (err) {
    return next(err);
  }
});

/** Delete a customer (with confirmation handled by frontend) */

router.post("/:id/delete/", async function(req, res, next) {
  try {
    const customer = await Customer.get(req.params.id);
    await customer.delete();

    return res.redirect("/");
  } catch (err) {
    return next(err);
  }
});

/** Handle adding a new reservation. */

router.post("/:id/add-reservation/", async function(req, res, next) {
  try {
    const customerId = req.params.id;
    const startAt = new Date(req.body.startAt);
    const numGuests = req.body.numGuests;
    const notes = req.body.notes;

    const reservation = new Reservation({
      customerId,
      startAt,
      numGuests,
      notes
    });
    await reservation.save();

    return res.redirect(`/${customerId}/`);
  } catch (err) {
    return next(err);
  }
});

/** Form to edit a reservation */

router.get("/reservations/:id/edit/", async function(req, res, next) {
  try {
    const reservation = await Reservation.get(req.params.id);
    const customer = await Customer.get(reservation.customerId);
    
    return res.render("reservation_edit_form.html", { reservation, customer });
  } catch (err) {
    return next(err);
  }
});

/** Handle editing a reservation */

router.post("/reservations/:id/edit/", async function(req, res, next) {
  try {
    const reservation = await Reservation.get(req.params.id);
    reservation.startAt = new Date(req.body.startAt);
    reservation.numGuests = req.body.numGuests;
    reservation.notes = req.body.notes;
    await reservation.save();

    return res.redirect(`/${reservation.customerId}/`);
  } catch (err) {
    return next(err);
  }
});

/** Delete a reservation (with confirmation handled by frontend) */

router.post("/reservations/:id/delete/", async function(req, res, next) {
  try {
    const reservation = await Reservation.get(req.params.id);
    const customerId = reservation.customerId;
    await reservation.delete();

    return res.redirect(`/${customerId}/`);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;


