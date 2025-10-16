/** Customer for Lunchly */

const db = require("../db");
const Reservation = require("./reservation");

/** Customer of the restaurant. */

class Customer {
  constructor({ id, firstName, middleName, lastName, phone, notes }) {
    this.id = id;
    this.firstName = firstName;
    this.middleName = middleName;
    this.lastName = lastName;
    this.phone = phone;
    this._notes = notes || '';
  }

  /** Getter/Setter for notes - ensures notes is never null/undefined */
  get notes() {
    return this._notes;
  }

  set notes(val) {
    this._notes = val || '';
  }

  /** Getter for fullName - includes middle name if present */
  get fullName() {
    if (this.middleName) {
      return `${this.firstName} ${this.middleName} ${this.lastName}`;
    }
    return `${this.firstName} ${this.lastName}`;
  }

  /** Find all customers. */

  static async all() {
    const results = await db.query(
      `SELECT id, 
         first_name AS "firstName",
         middle_name AS "middleName",
         last_name AS "lastName", 
         phone, 
         notes
       FROM customers
       ORDER BY last_name, first_name`
    );
    return results.rows.map(c => new Customer(c));
  }

  /** Get a customer by ID. */

  static async get(id) {
    const results = await db.query(
      `SELECT id, 
         first_name AS "firstName",
         middle_name AS "middleName",
         last_name AS "lastName", 
         phone, 
         notes 
        FROM customers WHERE id = $1`,
      [id]
    );

    const customer = results.rows[0];

    if (customer === undefined) {
      const err = new Error(`No such customer: ${id}`);
      err.status = 404;
      throw err;
    }

    return new Customer(customer);
  }

  /** Get all reservations for this customer. */

  async getReservations() {
    return await Reservation.getReservationsForCustomer(this.id);
  }

  /** Save this customer. */

  async save() {
    if (this.id === undefined) {
      const result = await db.query(
        `INSERT INTO customers (first_name, middle_name, last_name, phone, notes)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
        [this.firstName, this.middleName, this.lastName, this.phone, this.notes]
      );
      this.id = result.rows[0].id;
    } else {
      await db.query(
        `UPDATE customers SET first_name=$1, middle_name=$2, last_name=$3, phone=$4, notes=$5
             WHERE id=$6`,
        [this.firstName, this.middleName, this.lastName, this.phone, this.notes, this.id]
      );
    }
  }

  /** Delete this customer (will cascade to reservations) */

  async delete() {
    await db.query('DELETE FROM customers WHERE id = $1', [this.id]);
  }

  /** Check if customer has reservations */
  /** Search for customers by name */
  
  static async search(searchTerm) {
    const results = await db.query(
      `SELECT id, 
         first_name AS "firstName",
         middle_name AS "middleName",
         last_name AS "lastName", 
         phone, 
         notes
       FROM customers
       WHERE first_name ILIKE $1 OR middle_name ILIKE $1 OR last_name ILIKE $1
       ORDER BY last_name, first_name`,
      [`%${searchTerm}%`]
    );
    return results.rows.map(c => new Customer(c));
  }

  /** Get top 10 customers by reservation count */
  
  static async getBestCustomers() {
    const results = await db.query(
      `SELECT c.id, 
         c.first_name AS "firstName",
         c.middle_name AS "middleName",
         c.last_name AS "lastName", 
         c.phone, 
         c.notes,
         COUNT(r.id) AS "reservationCount"
       FROM customers c
       LEFT JOIN reservations r ON c.id = r.customer_id
       GROUP BY c.id
       ORDER BY "reservationCount" DESC
       LIMIT 10`
    );
    return results.rows.map(c => new Customer(c));
  }

  /** Get statistics about all customers */
  
  static async getStatistics() {
    const customerCount = await db.query('SELECT COUNT(*) FROM customers');
    const reservationCount = await db.query('SELECT COUNT(*) FROM reservations');
    const avgPartySize = await db.query('SELECT AVG(num_guests) FROM reservations');
    const popularTimes = await db.query(`
      SELECT 
        EXTRACT(HOUR FROM start_at) as hour,
        COUNT(*) as count
      FROM reservations
      GROUP BY hour
      ORDER BY count DESC
      LIMIT 5
    `);

    return {
      totalCustomers: parseInt(customerCount.rows[0].count),
      totalReservations: parseInt(reservationCount.rows[0].count),
      avgPartySize: parseFloat(avgPartySize.rows[0].avg || 0).toFixed(2),
      popularTimes: popularTimes.rows
    };
  }

  /** Export all customers to CSV format */
  
  static async exportToCSV() {
    const customers = await Customer.all();
    let csv = 'ID,First Name,Middle Name,Last Name,Phone,Notes\n';
    
    for (let customer of customers) {
      csv += `${customer.id},"${customer.firstName}","${customer.middleName || ''}","${customer.lastName}","${customer.phone || ''}","${customer.notes.replace(/"/g, '""')}"\n`;
    }
    
    return csv;
  }
}

module.exports = Customer;
