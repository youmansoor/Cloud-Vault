const express = require('express');
const cors = require('cors');
require('dotenv').config();

const loadRoute = (modulePath) => {
    const mod = require(modulePath);
    return mod.default || mod;
};

const connectdb = require('./config/db');
const userroutes = loadRoute('./routers/userroutes');
const authroutes = loadRoute('./routers/authroutes');
const fileroutes = loadRoute('./routers/fileroutes');
const folderroutes = loadRoute('./routers/folder.routes');
const shareLinkroutes = loadRoute('./routers/shareLinkroutes');
const healthroutes = loadRoute('./routers/healthroutes');

const app = express();
const PORT = process.env.PORT || 3000;

connectdb();

app.use(cors());
app.use(express.json());

app.use('/api/users', userroutes);
app.use('/api/auth', authroutes);
app.use('/api/files', fileroutes);
app.use('/api/folders', folderroutes);
app.use('/api/sharelinks', shareLinkroutes);
app.use('/api/health', healthroutes);

app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

app.listen(PORT, () => {
    console.log(`Backend Server is Running on http://localhost:${PORT}`);
});