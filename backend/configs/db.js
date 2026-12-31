import mongoose from 'mongoose';


const connectDB = async () => {
    try{
        mongoose.connection.on('connected', () => {
            console.log('Database Connected')
        });
        const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL;
        if (!mongoUri) {
            throw new Error("Set MONGODB_URI or MONGODB_URL in the backend environment.");
        }

        if (process.env.MONGODB_URI) {
            // Keep the existing data store so current users can still sign in after the brand rename.
            await mongoose.connect(`${mongoUri}/greencart`);
        } else {
            // Keep the existing project's MONGODB_URL and database selection working.
            await mongoose.connect(mongoUri, { dbName: "flipzon" });
        }
    }
    catch(error){
        console.error(error.message);
    }
}

export default connectDB;
