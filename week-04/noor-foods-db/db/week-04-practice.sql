\echo 'CRUD practice in an isolated temporary table'
BEGIN;

CREATE TEMP TABLE fde_sql_practice (
    practice_id integer PRIMARY KEY,
    item_name text NOT NULL,
    quantity integer NOT NULL CHECK (quantity >= 0),
    attributes jsonb NOT NULL DEFAULT '{}'::jsonb
) ON COMMIT DROP;

INSERT INTO fde_sql_practice (practice_id, item_name, quantity, attributes)
VALUES
    (1, 'Basmati rice', 12, '{"unit": "kg", "origin": "Pakistan"}'),
    (2, 'Red lentils', 4, '{"unit": "kg", "origin": "Pakistan"}'),
    (3, 'Sunflower oil', 0, '{"unit": "litre"}');

SELECT practice_id, item_name, quantity, attributes
FROM fde_sql_practice
ORDER BY practice_id;

UPDATE fde_sql_practice
SET quantity = quantity + 5
WHERE practice_id = 2;

SELECT practice_id, item_name, quantity
FROM fde_sql_practice
WHERE quantity >= 5
ORDER BY quantity DESC, practice_id;

DELETE FROM fde_sql_practice
WHERE quantity = 0;

SELECT count(*) AS rows_after_delete
FROM fde_sql_practice;

ROLLBACK;

\echo 'Filtering, sorting, and bounded pagination'
SELECT product_id, name, unit_price, stock_quantity
FROM products
WHERE is_discontinued IS FALSE
  AND stock_quantity < 30
ORDER BY stock_quantity, product_id
LIMIT 10;

SELECT order_id, ordered_at, status
FROM orders
ORDER BY order_id DESC
LIMIT 10 OFFSET 10;

WITH first_page AS (
    SELECT order_id
    FROM orders
    ORDER BY order_id DESC
    LIMIT 10
)
SELECT order_id, ordered_at, status
FROM orders
WHERE order_id < (SELECT min(order_id) FROM first_page)
ORDER BY order_id DESC
LIMIT 10;

\echo 'Grouping, aggregation, and joins'
SELECT
    category.name AS category_name,
    count(product.product_id) AS product_count,
    round(avg(product.unit_price), 2) AS average_price,
    coalesce(sum(product.stock_quantity), 0) AS units_in_stock
FROM categories AS category
LEFT JOIN products AS product
    ON product.category_id = category.category_id
GROUP BY category.category_id, category.name
ORDER BY product_count DESC, category.name;

SELECT
    product.product_id,
    product.name AS product_name,
    category.name AS category_name,
    supplier.name AS supplier_name
FROM products AS product
INNER JOIN categories AS category
    ON category.category_id = product.category_id
INNER JOIN suppliers AS supplier
    ON supplier.supplier_id = product.supplier_id
ORDER BY product.product_id
LIMIT 10;

SELECT
    customer.customer_id,
    customer.full_name,
    count(orders.order_id) AS order_count
FROM customers AS customer
LEFT JOIN orders
    ON orders.customer_id = customer.customer_id
GROUP BY customer.customer_id, customer.full_name
HAVING count(orders.order_id) = 0
ORDER BY customer.customer_id
LIMIT 10;

\echo 'JSONB inspection and extraction'
SELECT
    product.product_id,
    product.name,
    attribute.key,
    attribute.value
FROM products AS product
CROSS JOIN LATERAL jsonb_each_text(product.attributes) AS attribute
ORDER BY product.product_id, attribute.key
LIMIT 20;
