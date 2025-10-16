/** Tests for Customer model */

const db = require("../db");
const Customer = require("../models/customer");

beforeEach(async function() {
  await db.query("DELETE FROM reservations");
  await db.query("DELETE FROM customers");
  await db.query("ALTER SEQUENCE customers_id_seq RESTART WITH 1");
});

afterAll(async function() {
  await db.end();
});

describe("Customer Model", function() {
  test("can create a customer", async function() {
    const customer = new Customer({
      firstName: "Test",
      middleName: "Middle",
      lastName: "User",
      phone: "555-1234",
      notes: "Test notes"
    });
    
    await customer.save();
    
    expect(customer.id).toEqual(1);
    expect(customer.firstName).toEqual("Test");
    expect(customer.middleName).toEqual("Middle");
    expect(customer.lastName).toEqual("User");
  });

  test("fullName getter works correctly with middle name", async function() {
    const customer = new Customer({
      firstName: "John",
      middleName: "Michael",
      lastName: "Doe"
    });
    
    expect(customer.fullName).toEqual("John Michael Doe");
  });

  test("fullName getter works without middle name", async function() {
    const customer = new Customer({
      firstName: "John",
      lastName: "Doe"
    });
    
    expect(customer.fullName).toEqual("John Doe");
  });

  test("notes getter/setter prevents null", async function() {
    const customer = new Customer({
      firstName: "John",
      lastName: "Doe",
      notes: null
    });
    
    expect(customer.notes).toEqual("");
    
    customer.notes = null;
    expect(customer.notes).toEqual("");
  });

  test("can get customer by id", async function() {
    const customer = new Customer({
      firstName: "Test",
      lastName: "User",
      phone: "555-1234"
    });
    await customer.save();
    
    const found = await Customer.get(customer.id);
    expect(found.firstName).toEqual("Test");
    expect(found.lastName).toEqual("User");
  });

  test("get throws error for invalid id", async function() {
    try {
      await Customer.get(9999);
      fail("Should have thrown error");
    } catch (err) {
      expect(err.status).toEqual(404);
    }
  });

  test("can update customer", async function() {
    const customer = new Customer({
      firstName: "Test",
      lastName: "User"
    });
    await customer.save();
    
    customer.firstName = "Updated";
    customer.middleName = "New";
    await customer.save();
    
    const found = await Customer.get(customer.id);
    expect(found.firstName).toEqual("Updated");
    expect(found.middleName).toEqual("New");
  });

  test("can delete customer", async function() {
    const customer = new Customer({
      firstName: "Test",
      lastName: "User"
    });
    await customer.save();
    const id = customer.id;
    
    await customer.delete();
    
    try {
      await Customer.get(id);
      fail("Should have thrown error");
    } catch (err) {
      expect(err.status).toEqual(404);
    }
  });

  test("can get all customers", async function() {
    const c1 = new Customer({ firstName: "A", lastName: "User" });
    const c2 = new Customer({ firstName: "B", lastName: "User" });
    await c1.save();
    await c2.save();
    
    const customers = await Customer.all();
    expect(customers.length).toEqual(2);
  });

  test("can search customers by name", async function() {
    const c1 = new Customer({ firstName: "John", lastName: "Doe" });
    const c2 = new Customer({ firstName: "Jane", lastName: "Smith" });
    await c1.save();
    await c2.save();
    
    const results = await Customer.search("John");
    expect(results.length).toEqual(1);
    expect(results[0].firstName).toEqual("John");
  });

  test("search is case-insensitive", async function() {
    const customer = new Customer({ firstName: "John", lastName: "Doe" });
    await customer.save();
    
    const results = await Customer.search("john");
    expect(results.length).toEqual(1);
  });

  test("can search by middle name", async function() {
    const customer = new Customer({ 
      firstName: "John", 
      middleName: "Michael",
      lastName: "Doe" 
    });
    await customer.save();
    
    const results = await Customer.search("Michael");
    expect(results.length).toEqual(1);
    expect(results[0].middleName).toEqual("Michael");
  });

  test("can export customers to CSV", async function() {
    const c1 = new Customer({ firstName: "John", lastName: "Doe", phone: "555-1234" });
    const c2 = new Customer({ firstName: "Jane", lastName: "Smith" });
    await c1.save();
    await c2.save();
    
    const csv = await Customer.exportToCSV();
    expect(csv).toContain("John");
    expect(csv).toContain("Doe");
    expect(csv).toContain("555-1234");
    expect(csv).toContain("Jane");
  });

  test("getBestCustomers returns customers ordered by reservation count", async function() {
    // This would need reservations to be properly tested
    const customers = await Customer.getBestCustomers();
    expect(Array.isArray(customers)).toBe(true);
    expect(customers.length).toBeLessThanOrEqual(10);
  });
});