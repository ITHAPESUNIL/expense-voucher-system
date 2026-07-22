const mysql = require("mysql2/promise");

async function test() {
  try {
    const conn = await mysql.createConnection({
      host: "localhost",
      port: 3307,
      user: "root",
      password: "",
      database: "expense_voucher_db",
    });

    console.log("Connected Successfully");
    await conn.end();
  } catch (err) {
    console.error(err);
  }
}

test();