
import mongoose from 'mongoose';

const connectDB = async ()=> {
    try{
        mongoose.connection.on("connected",()=>console.log("Database Is Connected"));
        await mongoose.connect(`${process.env.MONGODB_URL}/flipzon`);
    }catch(error){
        console.error(error.message)
    }
}
export default connectDB;