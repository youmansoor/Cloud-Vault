const mongoose = require('mongoose');

const connectdb = async () => {
    try {
        await mongoose.connect(process.env.MongoDB_URL);
        console.log('MongoDB Connected Successfully');
    }
    catch(error){
        console.error('MongoDB Connection Failed', error.message);
        process.exit(1);
    }
};
module.exports = connectdb;