import mongoose from "mongoose";

let connectPromise = null;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) return;
    if (connectPromise) return connectPromise;

    mongoose.connection.on('connected', () => console.log("Database Connected"));
    // database name comes from DB_NAME (default kept as before so existing data is found)
    const dbName = process.env.DB_NAME || 'prescripto';
    connectPromise = mongoose.connect(process.env.MONGODB_URI, { dbName }).catch((err) => {
        connectPromise = null;
        throw err;
    });
    await connectPromise;
}

export default connectDB;
