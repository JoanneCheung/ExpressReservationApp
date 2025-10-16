DROP DATABASE IF EXISTS lunchly;

CREATE DATABASE lunchly;

\c lunchly

DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS customers;

CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    last_name TEXT NOT NULL,
    phone TEXT,
    notes TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reservations (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    start_at TIMESTAMP NOT NULL,
    num_guests INTEGER NOT NULL CHECK (num_guests >= 1),
    notes TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better search performance
CREATE INDEX idx_customers_name ON customers(first_name, last_name);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_reservations_customer ON reservations(customer_id);
CREATE INDEX idx_reservations_date ON reservations(start_at);

-- Sample customer data with middle names
INSERT INTO customers (first_name, middle_name, last_name, phone, notes)
VALUES 
    ('John', 'Michael', 'Doe', '555-1234', 'Prefers window seating'),
    ('Jane', NULL, 'Smith', '555-5678', 'Allergic to peanuts'),
    ('Bob', 'William', 'Johnson', '555-9012', 'VIP customer'),
    ('Alice', 'Marie', 'Williams', '555-3456', 'Birthday party regular'),
    ('Charlie', NULL, 'Brown', '555-7890', 'Vegetarian options please'),
    ('Diana', 'Rose', 'Davis', '555-2468', 'Gluten-free meals'),
    ('Edward', 'James', 'Miller', '555-1357', 'Likes spicy food'),
    ('Fiona', NULL, 'Wilson', '555-8642', 'Brings large groups'),
    ('George', 'Thomas', 'Moore', '555-9753', 'Regular Tuesday lunch'),
    ('Hannah', 'Elizabeth', 'Taylor', '555-1593', 'Corporate account');

-- Sample reservation data
INSERT INTO reservations (customer_id, start_at, num_guests, notes)
VALUES 
    (1, '2025-10-15 18:00:00', 2, 'Anniversary dinner'),
    (1, '2025-10-20 19:00:00', 4, 'Family gathering'),
    (2, '2025-10-16 12:30:00', 3, 'Business lunch'),
    (3, '2025-10-17 20:00:00', 2, 'Date night'),
    (3, '2025-10-22 18:30:00', 6, 'Birthday celebration'),
    (4, '2025-10-18 19:00:00', 8, 'Birthday party'),
    (5, '2025-10-19 13:00:00', 2, 'Quick lunch'),
    (6, '2025-10-21 18:00:00', 4, 'Dinner with friends'),
    (7, '2025-10-23 19:30:00', 2, 'Romantic dinner'),
    (8, '2025-10-24 17:00:00', 10, 'Team outing'),
    (9, '2025-10-15 12:00:00', 1, 'Solo lunch'),
    (10, '2025-10-16 13:30:00', 5, 'Client meeting'),
    (1, '2025-11-01 18:00:00', 2, 'Regular dinner'),
    (3, '2025-11-05 19:00:00', 4, 'Friends gathering'),
    (4, '2025-11-10 20:00:00', 6, 'Special occasion');