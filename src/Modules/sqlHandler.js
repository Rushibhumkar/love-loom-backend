import db from "../config/db.js";

export const query = async (sqlQuery) => {
  try {
    if (!sqlQuery) {
      throw new Error("Validation Error: sqlQuery is required");
    }

    const [results] = await db.query(sqlQuery);
    return results;

  } catch (error) {
    console.error("\n=-=-=-=-=-=-=-\nSQLHandlerError\n", error.message, "\n=-=-=-=-=-=-=-\n");
    throw error;
  }
};

/**
 * Query with params (recommended)
 */
export const sqlQuery = async (query, params = []) => {
  try {
    const [results] = await db.query(query, params);
    return results;

  } catch (error) {
    console.error("SQL Query Error:", error.message);
    throw error;
  }
};