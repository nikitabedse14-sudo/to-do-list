require("dotenv").config();
const mongoose = require("mongoose");

const USER_ID = "6b28b447cc9a471598aae41e";

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    const col = mongoose.connection.collection("tasks");
    const res = await col.updateMany(
      { userId: { $in: [null, ""] } },
      { $set: { userId: USER_ID } }
    );
    const missingRes = await col.updateMany(
      { userId: { $exists: false } },
      { $set: { userId: USER_ID } }
    );
    console.log("Updated:", res.modifiedCount + missingRes.modifiedCount);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });