import mongoose from "mongoose";

const connectDB = async () => {

    mongoose.connection.on('connected', () => console.log("Database Connected"))
    // database name comes from DB_NAME (default kept as before so existing data is found)
    const dbName = process.env.DB_NAME || 'prescripto'
    await mongoose.connect(`${process.env.MONGODB_URI}/${dbName}`)

}

export default connectDB;
