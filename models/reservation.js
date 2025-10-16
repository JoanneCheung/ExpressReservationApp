/** Reservation for Lunchly */

const moment = require("moment");
const db = require("../db");

/** A reservation for a party */

class Reservation {
  constructor({ id, customerId, numGuests, startAt, notes }) {
    this.id = id;
    this._customerId = customerId;
    this._numGuests = numGuests;
    this._startAt = startAt;
    this._notes = notes || '';
  }

  /** Getter/Setter for customerId - prevents reassignment after initial set */
  get customerId() {
    return this._customerId;
  }

  set customerId(val) {
    if (this._customerId && this._customerId !== val) {
      throw new Error("Cannot change customer ID of existing reservation");
    }
    this._customerId = val;
  }

  /** Getter/Setter for numGuests - must be at least 1 */
  get numGuests() {
    return this._numGuests;
  }

  set numGuests(val) {
    if (val < 1) {
      throw new Error("Reservation must have at least 1 guest");
    }
    this._numGuests = val;
  }

  /** Getter/Setter for startAt - must be a Date object */
  get startAt() {
    return this._startAt;
  }

  set startAt(val) {
    if (!(val instanceof Date) && isNaN(Date.parse(val))) {
      throw new Error("startAt must be a valid date");
    }
    this._startAt = val instanceof Date ? val : new Date(val);
  }

  /** Getter/Setter for notes - ensures notes is never null/undefined */
  get notes() {
    return this._notes;
  }

  set notes(val) {
    this._notes = val || '';
  }

  /** Formatter for startAt */

  getformattedStartAt() {
    return moment(this.startAt).format('MMMM Do YYYY, h:mm a');
  }

  /** Get reservations for a specific customer. */

  static async getReservationsForCustomer(customerId) {
    const results = await db.query(
      `SELECT id, 
           customer_id AS "customerId", 
           num_guests AS "numGuests", 
           start_at AS "startAt", 
           notes AS "notes"
         FROM reservations 
         WHERE customer_id = $1
         ORDER BY start_at`,
      [customerId]
    );

    return results.rows.map(row => new Reservation(row));
  }

  /** Get a reservation by ID. */

  static async get(id) {
    const results = await db.query(
      `SELECT id, 
           customer_id AS "customerId", 
           num_guests AS "numGuests", 
           start_at AS "startAt", 
           notes AS "notes"
         FROM reservations 
         WHERE id = $1`,
      [id]
    );

    const reservation = results.rows[0];

    if (reservation === undefined) {
      const err = new Error(`No such reservation: ${id}`);
      err.status = 404;
      throw err;
    }

    return new Reservation(reservation);
  }

  /** Save this reservation. */

  async save() {
    if (this.id === undefined) {
      const result = await db.query(
        `INSERT INTO reservations (customer_id, num_guests, start_at, notes)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
        [this.customerId, this.numGuests, this.startAt, this.notes]
      );
      this.id = result.rows[0].id;
    } else {
      await db.query(
        `UPDATE reservations SET num_guests=$1, start_at=$2, notes=$3
             WHERE id=$4`,
        [this.numGuests, this.startAt, this.notes, this.id]
      );
    }
  }
  /** Delete this reservation */

  async delete() {
    await db.query('DELETE FROM reservations WHERE id = $1', [this.id]);
  }

  /** Export all reservations to CSV format */
  
  static async exportToCSV() {
    const results = await db.query(`
      SELECT r.id, r.customer_id, c.first_name, c.last_name,
             r.start_at, r.num_guests, r.notes
      FROM reservations r
      JOIN customers c ON r.customer_id = c.id
      ORDER BY r.start_at
    `);
    
    let csv = 'ID,Customer ID,Customer Name,Date & Time,Guests,Notes\n';
    
    for (let row of results.rows) {
      const customerName = `${row.first_name} ${row.last_name}`;
      const dateTime = new Date(row.start_at).toLocaleString();
      csv += `${row.id},${row.customer_id},"${customerName}","${dateTime}",${row.num_guests},"${(row.notes || '').replace(/"/g, '""')}"\n`;
    }
    
    return csv;
  }
}

module.exports = Reservation;