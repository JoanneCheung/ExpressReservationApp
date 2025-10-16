/** Tests for routes with Supertest */

const request = require("supertest");
const app = require("../app");
const db = require("../db");
const Customer = require("../models/customer");
const Reservation = require("../models/reservation");

let testCustomer;

beforeEach(async function() {
  await db.query("DELETE FROM reservations");
  await db.query("DELETE FROM customers");
  await db.query("ALTER SEQUENCE customers_id_seq RESTART WITH 1");
  await db.query("ALTER SEQUENCE reservations_id_seq RESTART WITH 1");
  
  // Create test customer
  testCustomer = new Customer({
    firstName: "Test",
    lastName: "User",
    phone: "555-1234",
    notes: "Test customer"
  });
  await testCustomer.save();
});

afterAll(async function() {
  await db.end();
});

describe("Customer Routes", function() {
  test("GET / returns customer list", async function() {
    const resp = await request(app).get("/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Test User");
  });

  test("GET / with search parameter", async function() {
    const resp = await request(app).get("/?search=Test");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Test User");
  });

  test("GET /add/ shows add customer form", async function() {
    const resp = await request(app).get("/add/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Add New Customer");
  });

  test("POST /add/ creates new customer", async function() {
    const resp = await request(app)
      .post("/add/")
      .send({
        firstName: "New",
        middleName: "Middle",
        lastName: "Customer",
        phone: "555-9999",
        notes: "New customer"
      });
    
    expect(resp.statusCode).toEqual(302);
    
    const customers = await Customer.all();
    expect(customers.length).toEqual(2);
  });

  test("GET /:id/ shows customer detail", async function() {
    const resp = await request(app).get(`/${testCustomer.id}/`);
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Test User");
  });

  test("GET /:id/ with invalid id returns 404", async function() {
    const resp = await request(app).get("/9999/");
    expect(resp.statusCode).toEqual(404);
  });

  test("GET /:id/edit/ shows edit form", async function() {
    const resp = await request(app).get(`/${testCustomer.id}/edit/`);
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Edit");
    expect(resp.text).toContain("Test");
  });

  test("POST /:id/edit/ updates customer", async function() {
    const resp = await request(app)
      .post(`/${testCustomer.id}/edit/`)
      .send({
        firstName: "Updated",
        middleName: "New",
        lastName: "Name",
        phone: "555-0000",
        notes: "Updated notes"
      });
    
    expect(resp.statusCode).toEqual(302);
    
    const updated = await Customer.get(testCustomer.id);
    expect(updated.firstName).toEqual("Updated");
    expect(updated.middleName).toEqual("New");
  });

  test("POST /:id/delete/ deletes customer", async function() {
    const resp = await request(app)
      .post(`/${testCustomer.id}/delete/`);
    
    expect(resp.statusCode).toEqual(302);
    
    try {
      await Customer.get(testCustomer.id);
      fail("Should have thrown error");
    } catch (err) {
      expect(err.status).toEqual(404);
    }
  });

  test("GET /best/ shows best customers", async function() {
    const resp = await request(app).get("/best/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Best Customers");
  });

  test("GET /stats/ shows statistics", async function() {
    const resp = await request(app).get("/stats/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Statistics");
    expect(resp.text).toContain("Total Customers");
  });

  test("GET /search/advanced/ shows search form", async function() {
    const resp = await request(app).get("/search/advanced/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Advanced Search");
  });

  test("POST /search/advanced/ performs search", async function() {
    const resp = await request(app)
      .post("/search/advanced/")
      .send({ name: "Test" });
    
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Test User");
  });

  test("GET /export/customers/ returns CSV", async function() {
    const resp = await request(app).get("/export/customers/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.headers['content-type']).toContain('text/csv');
    expect(resp.text).toContain("Test");
    expect(resp.text).toContain("User");
  });

  test("GET /reports/print/ shows printable report", async function() {
    const resp = await request(app).get("/reports/print/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Lunchly Restaurant");
  });
});

describe("Reservation Routes", function() {
  test("POST /:id/add-reservation/ creates reservation", async function() {
    const resp = await request(app)
      .post(`/${testCustomer.id}/add-reservation/`)
      .send({
        startAt: "2025-12-25T18:00",
        numGuests: "4",
        notes: "Birthday"
      });
    
    expect(resp.statusCode).toEqual(302);
    
    const reservations = await testCustomer.getReservations();
    expect(reservations.length).toEqual(1);
    expect(reservations[0].numGuests).toEqual(4);
  });

  test("POST /:id/add-reservation/ with invalid data fails", async function() {
    const resp = await request(app)
      .post(`/${testCustomer.id}/add-reservation/`)
      .send({
        startAt: "2025-12-25T18:00",
        numGuests: "0",  // Invalid!
        notes: "Test"
      });
    
    expect(resp.statusCode).toEqual(500); // Should error due to validation
  });

  test("GET /reservations/:id/edit/ shows edit form", async function() {
    const reservation = new Reservation({
      customerId: testCustomer.id,
      numGuests: 2,
      startAt: new Date("2025-12-25"),
      notes: "Test"
    });
    await reservation.save();
    
    const resp = await request(app).get(`/reservations/${reservation.id}/edit/`);
    expect(resp.statusCode).toEqual(200);
    expect(resp.text).toContain("Edit Reservation");
  });

  test("POST /reservations/:id/edit/ updates reservation", async function() {
    const reservation = new Reservation({
      customerId: testCustomer.id,
      numGuests: 2,
      startAt: new Date("2025-12-25"),
      notes: "Original"
    });
    await reservation.save();
    
    const resp = await request(app)
      .post(`/reservations/${reservation.id}/edit/`)
      .send({
        startAt: "2025-12-26T19:00",
        numGuests: "5",
        notes: "Updated"
      });
    
    expect(resp.statusCode).toEqual(302);
    
    const updated = await Reservation.get(reservation.id);
    expect(updated.numGuests).toEqual(5);
    expect(updated.notes).toEqual("Updated");
  });

  test("POST /reservations/:id/delete/ deletes reservation", async function() {
    const reservation = new Reservation({
      customerId: testCustomer.id,
      numGuests: 2,
      startAt: new Date("2025-12-25")
    });
    await reservation.save();
    const id = reservation.id;
    
    const resp = await request(app)
      .post(`/reservations/${id}/delete/`);
    
    expect(resp.statusCode).toEqual(302);
    
    try {
      await Reservation.get(id);
      fail("Should have thrown error");
    } catch (err) {
      expect(err.status).toEqual(404);
    }
  });

  test("GET /export/reservations/ returns CSV", async function() {
    const reservation = new Reservation({
      customerId: testCustomer.id,
      numGuests: 4,
      startAt: new Date("2025-12-25"),
      notes: "Test"
    });
    await reservation.save();
    
    const resp = await request(app).get("/export/reservations/");
    expect(resp.statusCode).toEqual(200);
    expect(resp.headers['content-type']).toContain('text/csv');
    expect(resp.text).toContain("Test");
    expect(resp.text).toContain("User");
  });
});